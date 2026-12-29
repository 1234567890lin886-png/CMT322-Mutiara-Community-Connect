import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync, readdirSync, readFileSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {localDatabase} from '../scripts/db.mjs';
import {handle,prepare} from '../server/api.js';

const api = db => handle(new Request('http://localhost/api/events'), {LOCAL:true,DB:db});
const baseline = readFileSync(new URL('../drizzle/0000_mutiara.sql',import.meta.url),'utf8');

test('Fresh SQLite and offline migration SQL both serve mapped briefings', async () => {
  const db=localDatabase(':memory:');
  try {
    await prepare({DB:db});
    const res=await api(db);
    assert.equal(res.status,200);
    const {events}=await res.json();
    assert.deepEqual(events.map(e=>e.station),['komtar','usm','bayan-baru']);
  } finally {db.close();}
  const scratch=new DatabaseSync(':memory:');
  try {
    scratch.exec(baseline);
    scratch.exec(readFileSync(new URL('../drizzle/0001_station.sql',import.meta.url),'utf8'));
    scratch.exec(readFileSync(new URL('../drizzle/0002_briefings.sql',import.meta.url),'utf8'));
    scratch.prepare('SELECT speaker,station,details FROM events');
    scratch.prepare('SELECT profile FROM event_registrations');
    scratch.prepare('SELECT kind FROM event_messages');
    scratch.prepare('SELECT rating FROM event_feedback');
  } finally {scratch.close();}
});

for (const version of ['original','review','enhanced']) {
  test(version+': restart preserves passes, attendance, venue and feedback', async t=>{
    const dir=mkdtempSync(join(tmpdir(),'mutiara-p0-'));
    t.after(()=>rmSync(dir,{recursive:true,force:true}));
    const file=join(dir,'demo.sqlite');
    const old=new DatabaseSync(file);
    old.exec(version==='enhanced' ? baseline :
      baseline.split('CREATE TABLE IF NOT EXISTS event_feedback')[0].replace(/^\s*speaker TEXT.*$/m,''));
    old.exec(`INSERT INTO setup VALUES('base-v1');
      INSERT INTO users VALUES('u','student@example.test','citizen','s',1,'d',1);
      INSERT INTO catalog VALUES('stations','macallum','{"name":"Macallum"}');
      INSERT INTO events(id,title,location,starts_at,ends_at,agenda,capacity)
        VALUES('komtar','Existing title','Room B','2020-01-01T09:00','2020-01-01T12:00','Agenda',10);
      INSERT INTO event_registrations(id,event_id,user_id,name,code,checked_in_at)
        VALUES(1,'komtar','u','Test User','PASS-UNCHANGED','2020-01-01 03:00:00');`);
    if(version==='review')old.exec(`ALTER TABLE events ADD COLUMN details TEXT DEFAULT '{}';
      UPDATE events SET details='{"station":"macallum","speaker":"Venue team"}';
      CREATE TABLE event_reviews(registration_id INTEGER PRIMARY KEY,score INTEGER,comment TEXT);
      INSERT INTO event_reviews VALUES(1,4,'Good');`);
    if(version==='enhanced')old.exec(`UPDATE events SET speaker='Venue team';
      INSERT INTO event_feedback(id,event_id,user_id,rating,comment) VALUES('f','komtar','u',4,'Good');`);
    old.close();
    for(let round=0;round<2;round++){
      const db=localDatabase(file);
      try {
        await prepare({DB:db});
        const res=await api(db);
        assert.equal(res.status,200);
        const {events}=await res.json();
        assert.equal(events.length,1);
        const e=events[0];
        assert.equal(e.title,'Existing title');
        assert.equal(e.station,round ? '' : version==='review'?'macallum':'komtar');
        assert.equal(e.speaker,version==='original'?'':'Venue team');
        assert.equal(e.ratingCount,version==='original'?0:1);
        if(version!=='original')assert.equal(e.avgRating,round?5:4);
        const pass=await db.prepare('SELECT code,checked_in_at FROM event_registrations').first();
        assert.equal(pass.code,'PASS-UNCHANGED');
        assert.equal(pass.checked_in_at,'2020-01-01 03:00:00');
        await db.prepare("UPDATE events SET station=''").run();
        await db.prepare("UPDATE event_feedback SET rating=5").run();
      } finally {db.close();}
    }
    const copies=readdirSync(dir).filter(f=>f.includes('.before-upgrade-'));
    assert.equal(copies.length,1);
    const snapshot=new DatabaseSync(join(dir,copies[0]),{readOnly:true});
    try {
      assert.equal(snapshot.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
      assert.equal(snapshot.prepare('SELECT code FROM event_registrations').get().code,'PASS-UNCHANGED');
      assert.equal(snapshot.prepare("SELECT 1 FROM pragma_table_info('events') WHERE name='station'").get(),undefined);
    } finally {snapshot.close();}
  });
}

test('P0 upgrade persists forms, alerts and a valid pass across a second launch',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'mutiara-p1-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const file=join(dir,'p0.sqlite');
  const p0=new DatabaseSync(file);
  p0.exec(baseline);
  p0.exec(readFileSync(new URL('../drizzle/0001_station.sql',import.meta.url),'utf8'));
  p0.exec(`INSERT INTO setup VALUES('base-v1');
    INSERT INTO users VALUES('uid','visitor@example.test','citizen','s',1,'d',1);
    INSERT INTO events(id,title,location,starts_at,ends_at,agenda,capacity)
      VALUES('park','Meeting','Park','2099-05-01T10:00','2099-05-01T12:00','Discussion',2);`);
  p0.close();
  const first=localDatabase(file);
  try {
    await prepare({DB:first});
    await first.prepare("UPDATE events SET details=? WHERE id='park'").bind(JSON.stringify({fields:{area:'required'}})).run();
    await first.prepare("INSERT INTO event_registrations(event_id,user_id,name,code,profile) VALUES('park','uid','Test','FIXED',?)")
      .bind(JSON.stringify({area:'Gelugor'})).run();
    await first.prepare("UPDATE events SET announcement='Gate B' WHERE id='park'").run();
  }finally{first.close();}
  const second=localDatabase(file);
  try {
    await prepare({DB:second});
    assert.equal((await (await api(second)).json()).events[0].details.fields.area,'required');
    const result=await second.prepare('SELECT code,profile FROM event_registrations').first();
    assert.equal(result.code,'FIXED');
    assert.equal(JSON.parse(result.profile).area,'Gelugor');
    const inbox=await second.prepare('SELECT kind FROM event_messages ORDER BY id').all();
    assert.deepEqual(inbox.results.map(v=>v.kind),['confirmed','changed']);
  }finally{second.close();}
});
