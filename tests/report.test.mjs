import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {localDatabase} from '../scripts/db.mjs';
import {practiceSlot} from '../scripts/practice.mjs';

const window={};
vm.runInNewContext(readFileSync(new URL('../public/briefing-ui.js',import.meta.url),'utf8'),{window});
const ui=window.briefingUI({});
const ended={title:'Past',startsAt:'2026-01-01T10:00',open:false,checkinOpen:false,capacity:50,
  confirmed:50,waiting:0,checkedIn:46,ratingCount:45,ratingSum:205,avgRating:4.6,groups:[20,15,10,5,0]};
const future={...ended,title:'Future',open:true,capacity:5,confirmed:1,checkedIn:0,
  ratingCount:0,ratingSum:0,avgRating:null,groups:[1,0,0,0,0]};

test('New bookings and live admissions never change completed attendance in dashboard, CSV or print',()=>{
  const live={...future,checkinOpen:true,checkedIn:1};
  for(const list of [[ended],[ended,future],[ended,future,live]]){
    const a=ui.totals(list).attendance;
    assert.equal(a.rate,'92.0');
    assert.equal(a.checked,46);
    assert.equal(a.confirmed,50);
    const {total}=ui.report(list,[]);
    assert.equal(total[3],49+list.length);
    assert.equal(total[6],a.rate);
    assert.equal(total[9],'4.6/5 (45)');
    assert.equal(total[16],50);
    assert.equal(total[17],46);
  }
  const {rows,total}=ui.report([future,live],[]);
  assert.equal(rows[0][6],'');
  assert.equal(rows[1][6],'100.0');
  assert.equal(total[6],'');
  assert.equal(ui.totals([]).attendance.rate,'');
  assert.equal(ui.totals([ended,{...ended,confirmed:10,checkedIn:3}]).attendance.rate,'81.7');
});

test('Rehearsal reuses an open session and creates a fresh slot without moving an expired reservation',async t=>{
  const db=localDatabase(':memory:');
  t.after(()=>db.close());
  const time=Date.parse('2026-12-31T23:50+08:00');
  const prior=await practiceSlot(db,time);
  assert.equal(await practiceSlot(db,time+60000),prior);
  await db.prepare("INSERT INTO users VALUES('u','test@example.test','citizen','s',1,'d',0)").run();
  await db.prepare("INSERT INTO event_registrations(event_id,user_id,name,code) VALUES(?,'u','Sample','DEMO')").bind(prior).run();
  assert.equal(await practiceSlot(db,time+120000),prior);
  const next=await practiceSlot(db,time+86400000);
  assert.notEqual(next,prior);
  assert.equal((await db.prepare("SELECT event_id FROM event_registrations WHERE code='DEMO'").first()).event_id,prior);
  await db.prepare("INSERT INTO event_registrations(event_id,user_id,name,code,checked_in_at) VALUES(?,'u','Sample','IN',CURRENT_TIMESTAMP)").bind(next).run();
  assert.notEqual(await practiceSlot(db,time+86400000),next);
});
