import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { handle } from '../server/api.js';
import { localDatabase } from '../scripts/db.mjs';

function environment(t, persistent = false) {
  const folder = persistent ? mkdtempSync(join(tmpdir(), 'mcc-catalog-')) : null;
  const filename = folder ? join(folder, 'test.sqlite') : ':memory:';
  const env = {
    LOCAL: false, ITERATIONS: 1000,
    ADMIN_PASSWORD: crypto.randomUUID(), REVIEWER_PASSWORD: crypto.randomUUID(),
  };
  t.after(() => {
    env.DB?.close();
    if (folder) {
      for (const suffix of ['', '-wal', '-shm']) rmSync(filename + suffix, { force: true });
      rmdirSync(folder);
    }
  });
  env.DB = localDatabase(filename);
  return {
    env,
    reopen() {
      env.DB.close();
      env.DB = null;
      env.DB = localDatabase(filename);
    },
  };
}

// Each caller has its own session. All requests pass through the normal API router.
async function session(env, role = 'guest') {
  const origin = 'https://mutiara.example.test';
  let cookie = '', csrf;
  async function request(method, path, body, expected = 200, extraHeaders = {}) {
    const headers = { Origin: origin, Cookie: cookie };
    if (method !== 'GET') {
      headers['Content-Type'] = 'application/json';
      headers['X-CSRF-Token'] = csrf;
    }
    const response = await handle(new Request(origin + '/api/' + path, {
      method, headers: { ...headers, ...extraHeaders }, body: JSON.stringify(body),
    }), env);
    const data = await response.json();
    assert.equal(response.status, expected, [method, path, response.status, data.error].join(' '));
    const next = response.headers.getSetCookie()[0];
    if (next) cookie = next.split(';', 1)[0];
    if (data.csrf) csrf = data.csrf;
    return data;
  }
  const initial = await request('GET', 'bootstrap');
  assert.equal(initial.user, null);
  if (role !== 'guest') {
    const citizen = role === 'citizen';
    const result = await request('POST', citizen ? 'register' : 'login', {
      email: citizen ? 'walker@example.test' : role + '@mutiara.test',
      password: citizen ? crypto.randomUUID() : env[role.toUpperCase() + '_PASSWORD'],
    });
    assert.equal(result.user.role, role);
  }
  return request;
}

const notice = {
  station: 'usm', road: 'Jalan Universiti', title: 'USM gate access',
  start: '2027-01-15T22:00', end: '2027-01-16T05:00', period: 'night',
  level: 'high', type: 'Night Works', people: 'Students and visitors',
  detail: 'The east gate is closed overnight.', route: ['Use the north entrance.'],
};

test('staff publish, public read, staff edit and delete survive reopening the real database', async t => {
  const { env, reopen } = environment(t, true);
  const admin = await session(env, 'admin');
  const viewer = await session(env);
  const before = await viewer('GET', 'catalog');
  const seed = before.notices.find(n => n.station === 'usm');
  assert.ok(seed);
  const { item } = await admin('POST', 'catalog/notices', {
    ...notice, id: seed.id, levelText: 'Untrusted label', role: 'admin',
  }, 201);
  assert.notEqual(item.id, seed.id);
  assert.equal(item.levelText, '高优先级');
  assert.ok(!Object.hasOwn(item, 'role'));
  const record = 'catalog/notices/' + item.id;
  const find = data => data.notices.find(n => n.id === item.id);
  assert.deepEqual(find(await viewer('GET', 'bootstrap')), item);

  const { item: edited } = await admin('PUT', record, { ...item, title: 'USM gate update', level: 'low' });
  assert.equal(edited.id, item.id);
  assert.equal(edited.title, 'USM gate update');
  assert.equal(edited.levelText, '低度影响');
  assert.deepEqual(find(await viewer('GET', 'catalog')), edited);
  reopen();
  const freshViewer = await session(env);
  assert.deepEqual(find(await freshViewer('GET', 'bootstrap')), edited);
  const newAdmin = await session(env, 'admin');
  assert.deepEqual(await newAdmin('DELETE', record), { id: item.id });
  // A deleted fixture must not be silently reinserted by a subsequent bootstrap.
  await newAdmin('DELETE', 'catalog/notices/' + seed.id);
  reopen();
  const afterRestart = await session(env);
  const after = await afterRestart('GET', 'bootstrap');
  assert.equal(find(after), undefined);
  assert.deepEqual(after.notices, before.notices.filter(n => n.id !== seed.id));
  const finalAdmin = await session(env, 'admin');
  await finalAdmin('PUT', record, notice, 404);
  await finalAdmin('DELETE', record, undefined, 404);
});

test('only administrators can change public data, and a valid session alone cannot bypass CSRF', async t => {
  const { env } = environment(t);
  const admin = await session(env, 'admin');
  const before = await admin('GET', 'catalog');
  const record = 'catalog/notices/' + before.notices[0].id;
  for (const role of ['guest', 'citizen', 'reviewer']) {
    const request = await session(env, role);
    const denied = role === 'guest' ? 401 : 403;
    await request('POST', 'catalog/notices', notice, denied);
    await request('PUT', record, notice, denied);
    await request('DELETE', record, undefined, denied);
  }
  await admin('POST', 'catalog/notices', notice, 403, { 'X-CSRF-Token': '' });
  await admin('DELETE', record, undefined, 403, { Origin: 'https://other.example.test' });
  for (const kind of ['stations', 'roads']) {
    await admin('DELETE', 'catalog/' + kind + '/' + before[kind][0].id, undefined, 404);
  }
  assert.deepEqual(await admin('GET', 'catalog'), before);
});

test('catalog checks calendar times, station/road pairing, impact level and diversion steps', async t => {
  const { env } = environment(t);
  const admin = await session(env, 'admin');
  const before = await admin('GET', 'catalog');
  for (const invalid of [
    { station: 'missing' }, { road: 'Jalan Penang' }, { start: '2026-02-30T10:00' },
    { end: notice.start }, { end: '2030-01-16T05:00' }, { level: 'invalid' },
    { route: [] }, { route: [false] }, { detail: ' ' }, { title: 'x'.repeat(161) },
  ]) {
    await admin('POST', 'catalog/notices', { ...notice, ...invalid }, 400);
  }
  assert.deepEqual(await admin('GET', 'catalog'), before);
});

test('walking routes and businesses round-trip independently through the access guide API', async t => {
  const { env } = environment(t);
  const admin = await session(env, 'admin'), reader = await session(env);
  const before = await reader('GET', 'catalog');
  for (const [kind, field] of [['pedestrian', 'accessible'], ['businesses', 'parking']]) {
    const template = before[kind][0];
    const path = 'catalog/' + kind;
    const { item } = await admin('POST', path, { ...template, place: 'Testing site' }, 201);
    assert.notEqual(item.id, template.id);
    const record = path + '/' + item.id;
    await admin('PUT', record, { ...item, [field]: '' }, 400);
    const { item: updated } = await admin('PUT', record, { ...item, [field]: 'North entrance' });
    const after = await reader('GET', 'bootstrap');
    assert.equal(updated[field], 'North entrance');
    assert.deepEqual(after[kind].find(r => r.id === item.id), updated);
    await admin('DELETE', record);
  }
  assert.deepEqual(await reader('GET', 'catalog'), before);
});

test('administrator can publish an update for every planned and provisional site',async t=>{
  const {env}=environment(t);
  const admin=await session(env,'admin'), viewer=await session(env);
  const before=await viewer('GET','catalog');
  for(const s of before.stations) {
    await admin('POST','catalog/notices',{...notice,station:s.id,road:s.road,title:s.code+' check'},201);
  }
  const after=await viewer('GET','bootstrap');
  assert.equal(after.notices.length,before.notices.length+22);
  for(const s of after.stations) assert.ok(after.notices.some(n=>n.station===s.id&&n.title===s.code+' check'));
});
