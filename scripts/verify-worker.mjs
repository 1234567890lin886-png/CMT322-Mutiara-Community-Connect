// Run the built Worker against the journal alone. No network, production DB or local auto-upgrade.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {sqliteAdapter} from './db.mjs';
import worker from '../dist/server/index.js';

const read=path=>readFileSync(new URL('../drizzle/'+path,import.meta.url),'utf8');
const migrations=JSON.parse(read('meta/_journal.json')).entries.map(e=>read(e.tag+'.sql'));
const origin='https://offline.example.test';

for (const version of ['fresh','original','enhanced']) {
  test('Built Worker and pending SQL migrations on '+version+' database',async t=>{
    const sql=new DatabaseSync(':memory:');
    t.after(()=>sql.close());
    sql.exec('PRAGMA foreign_keys=ON');
    const [baseline,...later]=migrations;
    sql.exec(version==='original' ? baseline.split('CREATE TABLE IF NOT EXISTS event_feedback')[0]
      .replace(/^\s*speaker TEXT.*$/m,'') : baseline);
    if(version!=='fresh') {
      sql.exec(`INSERT INTO setup VALUES('base-v1');
        INSERT INTO catalog VALUES('stations','komtar','{"name":"Komtar"}');
        INSERT INTO users VALUES('u','example@example.test','citizen','s',1,'d',1);
        INSERT INTO events(id,title,location,starts_at,ends_at,agenda,capacity)
          VALUES('komtar','Original','Room','2027-01-09T10:00','2027-01-09T11:30','Visit',4);
        INSERT INTO event_registrations(event_id,user_id,name,code,checked_in_at)
          VALUES('komtar','u','Example','EXISTING','2027-01-09 02:00:00');`);
      if(version==='enhanced'){
        sql.exec("UPDATE events SET speaker='Previously saved'");
        sql.exec("INSERT INTO event_feedback(id,event_id,user_id,rating) VALUES('rating','komtar','u',4)");
      }
    }
    for(const migration of later) for(const statement of migration.split('--> statement-breakpoint')) sql.exec(statement);
    const env={DB:sqliteAdapter(sql),ADMIN_PASSWORD:crypto.randomUUID()};
    let token='',cookie='';
    async function request(path,body) {
      const response=await worker.fetch(new Request(origin+path,{method:body?'POST':'GET',
        headers:{'Content-Type':'application/json',Origin:origin,Cookie:cookie,'X-CSRF-Token':token},
        body:body?JSON.stringify(body):undefined}),env);
      const data=await response.json();
      assert.ok(response.ok,path+' '+response.status+' '+(data.error||''));
      token=data.csrf||token;
      cookie=response.headers.get('Set-Cookie')?.split(';')[0]||cookie;
      return data;
    }
    await request('/api/health');
    const catalog=await request('/api/catalog');
    assert.equal(catalog.stations.length,22);
    assert.deepEqual((await request('/api/bootstrap')).stations,catalog.stations);
    const list=async()=> (await request('/api/events')).events;
    const before=(await list()).find(e=>e.id==='komtar');
    assert.ok(before.details.program);
    if(version==='enhanced')assert.equal(before.speaker,'Previously saved');
    await request('/api/login',{email:'admin@mutiara.test',password:env.ADMIN_PASSWORD});
    const original=(await list()).find(e=>e.id==='komtar');
    assert.equal(original.checkedIn,version==='fresh'?0:1);
    const updated={...original,speaker:'Updated speaker'};
    await request('/api/events/komtar/edit',updated);
    const {id}=await request('/api/events',{...updated,title:'New briefing',speaker:'New speaker'});
    const after=await list();
    assert.equal(after.find(e=>e.id==='komtar').speaker,'Updated speaker');
    assert.equal(after.find(e=>e.id===id).speaker,'New speaker');
    if(version!=='fresh'){
      assert.equal(sql.prepare("SELECT checked_in_at FROM event_registrations WHERE code='EXISTING'").get().checked_in_at,'2027-01-09 02:00:00');
      assert.ok(sql.prepare("SELECT 1 FROM event_messages WHERE user_id='u' AND kind='changed'").get());
    }
    if(version==='enhanced')assert.equal(sql.prepare("SELECT rating FROM event_feedback WHERE id='rating'").get().rating,4);
    assert.equal(sql.prepare('PRAGMA foreign_key_check').all().length,0);
    assert.equal(sql.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
  });
}

test('Worker serves the self-contained geographic map and line diagram',async()=>{
  for (const asset of ['penang-osm.svg','geo-map.js','geo-map.css','geography.js','diagram.js']) {
    const response=await worker.fetch(new Request(origin+'/'+asset),{});
    assert.equal(response.status,200);
    assert.equal(await response.text(),readFileSync(new URL('../public/'+asset,import.meta.url),'utf8'));
  }
});
