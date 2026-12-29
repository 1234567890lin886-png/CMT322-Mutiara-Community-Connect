import test from 'node:test';
import assert from 'node:assert/strict';
import {localDatabase} from '../scripts/db.mjs';
import {events} from '../server/events.js';
import qrcode from 'qrcode-generator';
import jsQR from 'jsqr';

async function fixture(t) {
  let now=Date.parse('2099-05-20T10:00+08:00');
  const setTime = local => { now=Date.parse(local+'+08:00'); };
  t.mock.method(Date,'now',()=>now);
  const db=localDatabase(':memory:');
  t.after(()=>db.close());
  const accounts={};
  for (const [id,role] of Object.entries({sam:'citizen',lee:'citizen',ali:'citizen',committee:'reviewer',organiser:'admin'})) {
    accounts[id]={id,role,email:id+'@example.test'};
    await db.prepare('INSERT INTO users(id,role,email,salt,iterations,digest,created) VALUES(?,?,?, ?,1,?,0)')
      .bind(id,role,accounts[id].email,'test','test').run();
  }
  const call=(who, suffix='', body)=>events({
    path:'/api/events'+suffix, method:body ? 'POST':'GET', user:accounts[who] || null,
    db, body, json:x=>x, fail:(status,message)=>{throw Object.assign(new Error(message),{status});}
  });
  const details={title:'Briefing',location:'Komtar',startsAt:'2099-05-20T10:00',endsAt:'2099-05-20T11:00',
    agenda:'Answer questions',announcement:'Bring your questions.',speaker:'Traffic Liaison Team',capacity:1};
  const {id}=await call('organiser','',details);
  const post=(user,action,body)=>call(user,'/'+id+'/'+action,body);
  const row=async user=>(await call(user)).events.find(e=>e.id===id);
  return {id,call,post,row,details,db,setTime};
}

test('The queue is FIFO, promotes automatically and protects private registrations', async t=>{
  const {post,row,details}=await fixture(t);
  await assert.rejects(post(null,'register',{name:'Guest'}),{status:401});
  await assert.rejects(post('sam','register',{name:'   '}),{status:400});
  await post('sam','register',{name:'Sam'});
  await assert.rejects(post('sam','register',{name:'Sam'}),{status:409});
  await post('lee','register',{name:'Lee'});
  await post('ali','register',{name:'Ali'});
  const before=await row('sam');
  assert.equal(before.confirmed,1);
  assert.equal(before.waiting,2);
  assert.equal((await row()).registration,null);
  assert.equal((await row('committee')).registration,null);
  assert.equal((await row('lee')).registration.code,null);
  assert.equal((await row('ali')).registration.waitPosition,2);
  await post('sam','cancel',{});
  assert.equal((await row('sam')).registration,null);
  assert.equal((await row('lee')).registration.waitPosition,0);
  assert.equal((await row('ali')).registration.waitPosition,1);
  await assert.rejects(post('committee','checkin',{code:before.registration.code}),{status:404});
  await post('organiser','edit',{...details,capacity:2});
  assert.equal((await row('ali')).registration.waitPosition,0);
  await assert.rejects(post('organiser','edit',details),{status:409});
});

test('QR data is readable, scoped to one event and cannot be checked in twice', async t=>{
  const {call,post,row,details}=await fixture(t);
  await post('sam','register',{name:'Sam'});
  const {code}=(await row('sam')).registration;
  const qr=qrcode(0,'M');
  qr.addData(code);
  qr.make();
  const n=qr.getModuleCount(), scale=8, width=(n+8)*scale;
  const pixels=new Uint8ClampedArray(width*width*4).fill(255);
  for(let y=0;y<n*scale;y++) for(let x=0;x<n*scale;x++) {
    if (qr.isDark(Math.floor(y/scale),Math.floor(x/scale))) {
      const k=((y+4*scale)*width+x+4*scale)*4;
      pixels.fill(0,k,k+3);
    }
  }
  assert.equal(jsQR(pixels,width,width).data,code);
  const other=await call('organiser','',details);
  await assert.rejects(call('committee','/'+other.id+'/checkin',{code}),{status:404});
  await assert.rejects(post('sam','checkin',{code}),{status:403});
  const receipt=await post('committee','checkin',{code:code.match(/.{4}/g).join('-')});
  assert.equal(receipt.name,'Sam');
  assert.ok(receipt.checkedInAt);
  await assert.rejects(post('committee','checkin',{code}),{status:409});
  await assert.rejects(post('sam','cancel',{}),{status:409});
  assert.equal((await row('organiser')).checkedIn,1);
  assert.equal((await row('lee')).checkedIn,undefined);
});

test('Only staff can manage tasks and only administrators can publish changes', async t=>{
  const {post,call,row,details}=await fixture(t);
  await assert.rejects(post('committee','edit',details),{status:403});
  await assert.rejects(post('organiser','edit',{...details,endsAt:'2099-02-30T14:00'}),{status:400});
  await post('organiser','edit',{...details,announcement:'Updated',speaker:'Updated Team'});
  const updated=await row();
  assert.equal(updated.announcement,'Updated');
  assert.equal(updated.speaker,'Updated Team');
  const task={title:'Print maps',owner:'Transport team',due:'2099-05-19',status:'todo'};
  await assert.rejects(post('sam','tasks',task),{status:403});
  const {id}=await post('committee','tasks',task);
  assert.deepEqual((await call('sam')).tasks,[]);
  await post('organiser','tasks/'+id,{status:'done'});
  const completed=(await call('committee')).tasks.find(task=>task.id===id);
  assert.equal(completed.owner,task.owner);
  assert.equal(completed.status,'done');
});

test('Closing the briefing stops registration and check-in without losing counts', async t=>{
  const {post,row,details}=await fixture(t);
  await post('lee','register',{name:'Lee'});
  const {code}=(await row('lee')).registration;
  await post('organiser','edit',{...details,startsAt:'2000-01-01T10:00',endsAt:'2000-01-01T11:00'});
  assert.equal((await row()).open,false);
  await assert.rejects(post('sam','register',{name:'Sam'}),{status:409});
  await assert.rejects(post('lee','cancel',{}),{status:409});
  await assert.rejects(post('committee','checkin',{code}),{status:404});
  const result=await row('organiser');
  assert.equal(result.confirmed,1);
  assert.equal(result.checkedIn,0);
});

test('Only checked-in participants can rate after the event ends and update a single rating', async t=>{
  const {post,call,row,details,setTime}=await fixture(t);
  await post('organiser','edit',{...details,capacity:2});
  await post('sam','register',{name:'Sam'});
  await post('lee','register',{name:'Lee'});
  await post('ali','register',{name:'Ali'}); // waitlisted
  await assert.rejects(post('committee','rate',{rating:5}),{status:403});
  await assert.rejects(post('ali','rate',{rating:5}),{status:403});
  await assert.rejects(post('sam','rate',{rating:6}),{status:400});
  await assert.rejects(post('sam','rate',{rating:4}),{status:403});
  await post('committee','checkin',{code:(await row('sam')).registration.code});
  await assert.rejects(post('sam','rate',{rating:5}),{status:403});
  await assert.rejects(post('organiser','edit',{...details,endsAt:'2099-05-20T12:00',capacity:2}),{status:409});
  setTime(details.endsAt);
  assert.equal((await row('sam')).registration.canRate,true);
  await assert.rejects(post('lee','rate',{rating:5}),{status:403});
  await assert.rejects(post('ali','rate',{rating:3}),{status:403});
  await post('sam','rate',{rating:5,comment:'Clear detour maps.'});
  assert.equal((await row()).avgRating,5);
  await post('sam','rate',{rating:3,comment:'Updated rating.'}); // upsert
  const staffView=await call('committee');
  const item=staffView.events.find(e=>e.title==='Briefing');
  assert.equal(item.ratingCount,1);
  assert.equal(item.avgRating,3);
  assert.equal(staffView.feedback,undefined);
  assert.equal((await row('sam')).registration.myRating,3);
});

test('Map links use a validated station and allow an address-only venue', async t=>{
  const db=localDatabase(':memory:');
  t.after(()=>db.close());
  await db.prepare("INSERT INTO catalog VALUES ('stations','macallum','{}')").run();
  const call=(path,body)=>events({path:'/api/events'+path,method:body?'POST':'GET',db,body,
    user:{role:'admin',id:'a'},json:x=>x,fail:(status,message)=>{throw Object.assign(new Error(message),{status});}});
  const form={title:'Demo',location:'Room A',agenda:'Questions',startsAt:'2099-05-20T10:00',endsAt:'2099-05-20T11:00',capacity:10};
  await assert.rejects(call('',{...form,station:'unknown'}),{status:400});
  const {id}=await call('',{...form,station:'macallum'});
  const read=async()=>(await call('')).events[0];
  assert.equal((await read()).station,'macallum');
  await call('/'+id+'/edit',form);
  assert.equal((await read()).station,'macallum');
  await call('/'+id+'/edit',{...form,station:''});
  assert.equal((await read()).station,'');
});

test('Per-event requirements and agenda validation reject stale, hidden or invalid fields',async t=>{
  const {post,row,details,db,call}=await fixture(t);
  const settings={...details,participantMode:'required',areaMode:'optional',needsMode:'off',
    question:'Where?',answer:'Hall A',bio:'Local speaker',program:'10:00 Hello | Doors open\n10:40 Questions'};
  for(const invalid of [{question:''},{participantMode:'sometimes'},{program:'09:45 Too early'},
    {program:'10:10 First\n10:00 Second'},{program:'10:60 Invalid'},{program:'11:00 Late'}]){
    await assert.rejects(post('organiser','edit',{...settings,...invalid}),{status:400});
  }
  await post('organiser','edit',settings);
  assert.equal((await row()).details.program,settings.program);
  for(const input of [{},{participant:'guest'},{participant:'student',needs:'hidden'},{participant:'other',area:'a'.repeat(81)}]){
    await assert.rejects(post('sam','register',{name:'Sam',...input}),{status:400});
  }
  await post('sam','register',{name:'Sam',participant:'student',area:'Private area'});
  await post('lee','register',{name:'Lee',participant:'resident'});
  const profile=JSON.parse(await db.prepare("SELECT profile FROM event_registrations WHERE user_id='sam'").first('profile'));
  assert.deepEqual(profile,{participant:'student',area:'Private area'});
  assert.deepEqual((await row('organiser')).groups,[1,0,0,0,0]);
  for (const who of ['committee','organiser','lee',null])assert.ok(!JSON.stringify(await call(who)).includes('Private area'));
  assert.equal((await row()).groups,undefined);
  const other=await call('organiser','',{...details,needsMode:'required'});
  await assert.rejects(call('sam','/'+other.id+'/register',{name:'Sam'}),{status:400});
  await call('sam','/'+other.id+'/register',{name:'Sam',needs:'Step-free access'});
});

test('Private inbox follows cancellation, FIFO promotion, capacity changes and announcements',async t=>{
  const {post,call,row,details}=await fixture(t);
  const inbox=async who=>(await call(who)).messages.map(m=>m.kind);
  for (const who of ['sam','lee','ali']) await post(who,'register',{name:who});
  assert.deepEqual(await inbox(null),[]);
  assert.deepEqual(await inbox('committee'),[]);
  assert.deepEqual(await inbox('sam'),['confirmed']);
  assert.deepEqual(await inbox('lee'),['waiting']);
  await post('sam','cancel',{});
  assert.deepEqual(await inbox('lee'),['promoted','waiting']);
  assert.ok((await row('lee')).registration.code);
  assert.deepEqual(await inbox('ali'),['waiting']);
  await post('organiser','edit',{...details,capacity:2});
  assert.deepEqual(await inbox('ali'),['promoted','waiting']);
  await post('organiser','edit',{...details,capacity:2,announcement:'New entrance'});
  assert.deepEqual(await inbox('sam'),['cancelled','confirmed']);
  assert.equal((await inbox('lee'))[0],'changed');
  await post('committee','checkin',{code:(await row('lee')).registration.code});
  assert.equal((await inbox('lee'))[0],'checked');
});

test('All valid ratings count beyond 40 and private feedback or early ratings stay out of exports',async t=>{
  const {db,id,row,post,details,call}=await fixture(t);
  await post('organiser','edit',{...details,capacity:50,startsAt:'2020-01-01T10:00',endsAt:'2020-01-01T12:00'});
  const writes=[];
  for(let i=0;i<47;i++){
    const user='p'+i;
    writes.push(db.prepare("INSERT INTO users VALUES(?,?,'citizen','-',1,'-',1)").bind(user,user+'@example.test'),
      db.prepare('INSERT INTO event_registrations(event_id,user_id,name,code,checked_in_at,profile) VALUES (?,?,?,?,?,?)')
        .bind(id,user,'Private Name',user,i===46?null:'2020-01-01 03:00:00',JSON.stringify({participant:i<10?'student':'resident'})),
      db.prepare("INSERT INTO event_feedback(id,event_id,user_id,rating,comment,created_at) VALUES(?,?,?,?,'Private comment',?)")
        .bind(user,id,user,i<5?1:5,i===45?'2020-01-01 03:30:00':'2020-01-02 00:00:00'));
  }
  await db.batch(writes);
  const item=await row('committee');
  assert.equal(item.ratingCount,45);
  assert.equal(item.ratingSum,205);
  assert.equal(item.avgRating,4.6);
  assert.equal(item.checkedIn,46);
  assert.deepEqual(item.groups,[10,37,0,0,0]);
  assert.doesNotMatch(JSON.stringify(await call('committee')),/Private Name|Private comment/);
});

test('Check-in opens 30 minutes early in MYT, crosses midnight and closes at the exact end',async t=>{
  const {post,row,details,setTime}=await fixture(t);
  const start='2099-05-21T00:15', end='2099-05-21T01:15';
  await post('organiser','edit',{...details,capacity:2,startsAt:start,endsAt:end});
  for (const who of ['sam','lee']) await post(who,'register',{name:who});
  const ticket=async who=>({code:(await row(who)).registration.code});
  const first=await ticket('sam'),last=await ticket('lee');
  assert.equal((await row()).open,true);
  assert.equal((await row()).checkinStartsAt,'2099-05-20T23:45');
  setTime('2099-05-20T23:44:59');
  assert.equal((await row()).checkinOpen,false);
  await assert.rejects(post('committee','checkin',first),{status:409});
  assert.equal((await row('committee')).checkedIn,0);
  setTime('2099-05-20T23:45');
  assert.equal((await row()).checkinOpen,true);
  assert.equal((await post('committee','checkin',first)).checkedInAt,'2099-05-20 15:45:00');
  setTime(end);
  assert.equal((await row()).checkinOpen,false);
  await assert.rejects(post('committee','checkin',last),{status:404});
  assert.equal((await row('committee')).checkedIn,1);
});

test('Only admins can process confirmed accessibility requests, separately from attendance and exports',async t=>{
  const {id,post,row,call,details}=await fixture(t);
  await post('organiser','edit',{...details,needsMode:'optional'});
  await post('sam','register',{name:'Sam',needs:'Step-free entrance'});
  await post('lee','register',{name:'Lee',needs:'Quiet space'});
  for(const who of [null,'committee','sam','lee','organiser']){
    assert.doesNotMatch(JSON.stringify(await call(who)),/Step-free entrance|Quiet space/);
    if (who==='organiser') continue;
    assert.equal((await row(who)).requests,undefined);
    await assert.rejects(call(who,'/'+id+'/requests'),{status:who?403:401});
    await assert.rejects(post(who,'requests/1',{handled:true}),{status:who?403:401});
  }
  const list=async()=> (await call('organiser','/'+id+'/requests')).requests;
  const [req]=await list();
  assert.deepEqual(await list(),[{name:'Sam',id:req.id,request:'Step-free entrance',handled:false}]);
  assert.equal((await row('organiser')).pending,1);
  assert.equal((await row('lee')).registration.needsHandled,null);
  const other=await call('organiser','',details);
  await assert.rejects(call('organiser','/'+other.id+'/requests/'+req.id,{handled:true}),{status:404});
  await assert.rejects(post('organiser','requests/'+req.id,{handled:'yes'}),{status:400});
  await post('organiser','requests/'+req.id,{handled:true});
  assert.equal((await row('organiser')).pending,0);
  assert.equal((await row('sam')).registration.needsHandled,true);
  await post('organiser','requests/'+req.id,{handled:false});
  assert.equal((await row('sam')).registration.needsHandled,false);
  await post('sam','cancel',{});
  await assert.rejects(post('organiser','requests/'+req.id,{handled:true}),{status:404});
  assert.equal((await list())[0].request,'Quiet space');
  assert.equal((await row('lee')).registration.needsHandled,false);
});
