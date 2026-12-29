import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../server/api.js';
import { IDLE } from '../server/auth.js';
import { localDatabase } from '../scripts/db.mjs';

// Each test gets a clean copy of the real schema and seeds via /api/bootstrap.
function environment(t) {
  const DB = localDatabase(':memory:');
  t.after(() => DB.close());
  return {
    DB, LOCAL: true, ITERATIONS: 1000,
    ADMIN_PASSWORD: crypto.randomUUID(),
    REVIEWER_PASSWORD: crypto.randomUUID(),
  };
}

// One cookie jar per simulated browser. The handler receives no test-only user.
async function browser(env) {
  const cookies = new Map();
  const origin = 'http://localhost';
  let csrf;
  const cookie = () => Array.from(cookies, ([key, value]) => key + '=' + value).join('; ');
  async function request(path, body, overrides = {}) {
    const method = body === undefined ? 'GET' : path.startsWith('tickets/') ? 'PATCH' : 'POST';
    const headers = { Cookie: cookie(), Origin: origin };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      headers['X-CSRF-Token'] = csrf;
    }
    const response = await handle(new Request(origin + '/api/' + path, {
      method, headers: { ...headers, ...overrides }, body: JSON.stringify(body),
    }), env);
    for (const line of response.headers.getSetCookie()) {
      const [key, value] = line.split(';', 1)[0].split('=');
      if (value) {
        assert.match(line, /;\s*HttpOnly/i);
        assert.match(line, /;\s*SameSite=(Lax|Strict)/i);
        cookies.set(key, value);
      } else {
        cookies.delete(key);
      }
    }
    return response;
  }
  async function json(path, body, expected = 200) {
    const response = await request(path, body);
    const data = await response.json();
    assert.equal(response.status, expected, path + ' returned ' + response.status + ': ' + (data.error || ''));
    if (data.csrf) csrf = data.csrf;
    return data;
  }
  const first = await json('bootstrap');
  assert.equal(first.user, null);
  assert.ok(csrf);
  return { request, json, cookie };
}

const account = { email: 'commuter@example.test', password: 'Test commuter 47' };
const report = {
  name: 'Test Commuter', contact: 'private@example.test', role: 'Commuter',
  station: 'usm', road: 'Jalan Universiti', landmark: 'North gate',
  incidentAt: '2026-11-02T22:15', category: '人行道受阻', urgency: '中度影响',
  description: 'The temporary footpath ends at a closed gate.', photo: '',
};
const review = { status: 1, version: 0, department: 'site', reply: 'Site inspection started.' };

test('citizens can only see their own reports and redacted public samples', async t => {
  const env = environment(t);
  const guest = await browser(env), owner = await browser(env), other = await browser(env);
  const samples = (await guest.json('tickets')).tickets;
  assert.equal(samples.length, 3);
  assert.ok(samples.every(r => r.isExample && !r.name && !r.contact && !r.photo));
  await guest.json('tickets', report, 401);
  await guest.json('register', { ...account, email: 'new@mutiara.test' }, 400);
  const registered = await owner.json('register', { ...account, role: 'admin' });
  assert.equal(registered.user.role, 'citizen');
  const second = await other.json('register', { ...account, email: 'resident@example.test' });
  const { ticket } = await owner.json('tickets', {
    ...report, id: 'LRT-2026-001', status: 3, example: 1, owner_id: second.user.id,
  }, 201);
  assert.match(ticket.id, /^LRT-\d{4}-\d+$/);
  assert.notEqual(ticket.id, 'LRT-2026-001');
  assert.equal(ticket.status, 0);
  assert.equal(ticket.isExample, false);
  for (const outsider of [guest, other]) {
    const { tickets } = await outsider.json('tickets');
    assert.ok(!tickets.some(r => r.id === ticket.id));
  }
  await other.json('tickets/' + ticket.id, review, 403);
  await owner.json('tickets/' + ticket.id, review, 403);
  await owner.json('tickets/export.csv', undefined, 403);
  // A fresh browser has no local cache and must read the record from the DB.
  const fresh = await browser(env);
  await fresh.json('login', account);
  assert.deepEqual((await fresh.json('tickets')).tickets.find(r => r.id === ticket.id), ticket);
});

test('CSRF checks and server validation protect case creation', async t => {
  const env = environment(t), citizen = await browser(env);
  await citizen.json('register', account);
  for (const headers of [{ 'X-CSRF-Token': '' }, { Origin: 'https://elsewhere.test' }]) {
    assert.equal((await citizen.request('tickets', report, headers)).status, 403);
  }
  for (const change of [
    { contact: 'invalid' }, { incidentAt: '2026-02-30T21:00' }, { station: 'missing' },
    { description: 'short' }, { role: 'admin' }, { photo: 'data:image/jpeg;base64,AAAA' },
  ]) {
    await citizen.json('tickets', { ...report, ...change }, 400);
  }
  assert.ok((await citizen.json('tickets')).tickets.every(r => r.isExample));
});

test('two staff members cannot overwrite each other, skip stages or reopen a closed case', async t => {
  const env = environment(t);
  const owner = await browser(env), reviewer = await browser(env), admin = await browser(env);
  await owner.json('register', account);
  await reviewer.json('login', { email: 'reviewer@mutiara.test', password: env.REVIEWER_PASSWORD });
  await admin.json('login', { email: 'admin@mutiara.test', password: env.ADMIN_PASSWORD });
  await reviewer.json('tickets', report, 403);
  const { ticket } = await owner.json('tickets', report, 201);
  const path = 'tickets/' + ticket.id;
  await reviewer.json(path, { ...review, status: 3 }, 400);
  await reviewer.json(path, { ...review, reply: '' }, 400);
  const competing = await Promise.all([
    reviewer.request(path, review),
    admin.request(path, { ...review, reply: 'On-site staff are investigating.' }),
  ]);
  assert.deepEqual(competing.map(r => r.status).sort(), [200, 409]);
  const winner = (await competing.find(r => r.status === 200).json()).ticket;
  assert.equal(winner.version, 1);
  await reviewer.json(path, { ...review, version: 1, department: 'traffic', reply: '' });
  await admin.json(path, { ...review, version: 2, department: 'traffic', reply: 'Inspectors have verified the closure.' });
  await reviewer.json(path, { ...review, version: 3, status: 2, department: 'traffic', reply: 'Traffic team notified.' });
  await admin.json(path, { ...review, version: 4, status: 3, department: 'traffic', reply: 'The gate has reopened.' });
  await reviewer.json(path, { ...review, version: 5, status: 3 }, 409);
  const final = (await owner.json('tickets')).tickets.find(r => r.id === ticket.id);
  assert.equal(final.status, 3);
  assert.equal(final.version, 5);
  assert.equal(final.events[1].updates[0].reply, winner.events[1].reply);
  assert.equal(final.events[3].reply, 'The gate has reopened.');
  assert.deepEqual(final.assignments.map(a => a.department), ['site', 'traffic']);
  const download = await reviewer.request('tickets/export.csv');
  assert.equal(download.status, 200);
  assert.match(download.headers.get('Content-Type'), /text\/csv/);
  const csv = await download.text();
  assert.ok(csv.includes(ticket.id) && csv.includes('Completed'));
  for (const field of ['name', 'contact', 'landmark', 'description']) assert.ok(!csv.includes(report[field]));
});

test('logout invalidates the old cookie and idle expiry removes access without waiting', async t => {
  const env = environment(t), citizen = await browser(env);
  const { user } = await citizen.json('register', account);
  const oldCookie = citizen.cookie();
  await citizen.json('logout', {});
  const oldSession = await citizen.request('bootstrap', undefined, { Cookie: oldCookie });
  assert.equal((await oldSession.json()).user, null);
  await citizen.json('bootstrap');
  await citizen.json('login', account);
  const expired = Math.floor(Date.now() / 1000) - IDLE - 1;
  await env.DB.prepare('UPDATE sessions SET last_seen = ? WHERE user_id = ?').bind(expired, user.id).run();
  await citizen.json('tickets', report, 401);
  assert.equal((await citizen.json('bootstrap')).user, null);
  assert.equal(await env.DB.prepare('SELECT user_id FROM sessions WHERE user_id = ?').bind(user.id).first(), null);
});

test('the hosted handler requires HTTPS and restricts session cookies to the host', async t => {
  const env = { ...environment(t), LOCAL: false };
  const insecure = await handle(new Request('http://portal.example.test/api/bootstrap'), env);
  assert.equal(insecure.status, 400);
  assert.equal(insecure.headers.get('Set-Cookie'), null);
  const origin = 'https://portal.example.test';
  const bootstrap = await handle(new Request(origin + '/api/bootstrap'), env);
  const { csrf } = await bootstrap.json();
  const guest = bootstrap.headers.getSetCookie()[0];
  assert.match(guest, /^__Host-guest=/);
  const login = await handle(new Request(origin + '/api/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json', Origin: origin,
      Cookie: guest.split(';', 1)[0], 'X-CSRF-Token': csrf,
    },
    body: JSON.stringify(account),
  }), env);
  assert.equal(login.status, 200);
  const session = login.headers.getSetCookie()[0];
  assert.match(session, /^__Host-mcc=/);
  for (const line of [guest, session]) {
    assert.match(line, /;\s*Secure\b/i);
    assert.match(line, /;\s*HttpOnly\b/i);
    assert.match(line, /;\s*Path=\/(;|$)/i);
    assert.doesNotMatch(line, /;\s*Domain=/i);
  }
  assert.match(login.headers.get('Strict-Transport-Security'), /max-age=[1-9]/);
  assert.match(login.headers.get('Cache-Control'), /no-store/);
});

test('Local Enhanced cookies stay separate from Review and other ports', async t => {
  const db=localDatabase(':memory:');
  t.after(()=>db.close());
  for (const port of [3229,3230]) {
    const url='http://127.0.0.1:'+port;
    const env={DB:db,LOCAL:true,ITERATIONS:1};
    const init=await handle(new Request(url+'/api/bootstrap'),env);
    const guest=init.headers.getSetCookie()[0].split(';')[0];
    assert.ok(guest.startsWith('guest-enhanced-'+port+'='));
    const login=await handle(new Request(url+'/api/register',{
      method:'POST',headers:{Origin:url,Cookie:guest,'Content-Type':'application/json',
        'X-CSRF-Token':(await init.json()).csrf},
      body:JSON.stringify({email:'student'+port+'@example.test',password:'test-only-pass'})
    }),env);
    assert.equal(login.status,200);
    const session=login.headers.getSetCookie()[0].split(';')[0];
    assert.ok(session.startsWith('mcc-enhanced-'+port+'='));
    const other=await handle(new Request('http://127.0.0.1:3228/api/bootstrap',{headers:{Cookie:session}}),env);
    assert.equal((await other.json()).user,null);
  }
});

test('Passive inbox updates never extend a session or disclose data after expiry',async t=>{
  const env=environment(t), c=await browser(env);
  const {user}=await c.json('register',account);
  const before=Math.floor(Date.now()/1000)-60;
  await env.DB.prepare('UPDATE sessions SET last_seen=?').bind(before).run();
  assert.equal((await c.json('events?watch=1')).viewer,user.id);
  assert.equal(await env.DB.prepare('SELECT last_seen FROM sessions').first('last_seen'),before);
  await env.DB.prepare('UPDATE sessions SET last_seen=?').bind(before-IDLE).run();
  const expired=await c.json('events?watch=1');
  assert.equal(expired.viewer,null);
  assert.deepEqual(expired.messages,[]);
});
