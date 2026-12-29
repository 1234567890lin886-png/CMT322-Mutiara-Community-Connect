// Fictional, isolated rehearsal. This process never opens the normal demo DB.
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {localDatabase} from './db.mjs';
import {practiceSlot} from './practice.mjs';
import {account} from '../server/auth.js';
import {prepare} from '../server/api.js';

process.umask(0o077);
const home='.data/rehearsal';
process.env.MCC_DATA=home;
process.env.PORT=process.env.PORT||'3230';
mkdirSync(home,{recursive:true});
const file=home+'/attendee.txt';
const email='attendee@example.test';
if(!existsSync(file))writeFileSync(file,email+' '+randomBytes(18).toString('base64url')+'\n',{flag:'wx',mode:0o600});
const password=readFileSync(file,'utf8').trim().split(' ')[1];
const db=localDatabase(home+'/community.sqlite');
try {
  await prepare({DB:db});
  if(!await db.prepare("SELECT 1 FROM setup WHERE name='rehearsal-v1'").first()){
    await account(db,email,password,'citizen',600000);
    const attendee=await db.prepare('SELECT id FROM users WHERE email=?').bind(email).first('id');
    const insert=(query,...values)=>db.prepare(query).bind(...values);
    const session=(id,title,start,end,capacity)=>insert(
      'INSERT INTO events(id,title,starts_at,ends_at,capacity,station,location,agenda) VALUES(?,?,?,?,?,?,?,?)',
      id,title,start,end,capacity,'komtar','Komtar, Level 2','Fictional rehearsal data for the registration and attendance walkthrough.');
    const writes=[
      session('archive','Practice · Completed briefing','2026-05-02T10:00','2026-05-02T11:00',50)
    ];
    for(let i=0;i<50;i++){
      const user=i===45?attendee:'fixture-'+i;
      // The other attendees are non-login records for aggregate reporting only.
      if(i!==45)writes.push(insert("INSERT INTO users VALUES(?,?,'citizen','fixture',600000,'disabled',0)",user,user+'@example.invalid'));
      const participant=i<20?'student':i<35?'resident':i<45?'business':'other';
      writes.push(insert(`INSERT INTO event_registrations(event_id,user_id,name,code,profile,registered_at,checked_in_at)
        VALUES('archive',?,?,?,?, '2026-05-01 00:00:00',?)`,
        user,'Practice attendee '+i,randomBytes(10).toString('hex').toUpperCase(),
        JSON.stringify({participant}),i<46?'2026-05-02 02:00:00':null));
      if(i<45)writes.push(insert(`INSERT INTO event_feedback(id,event_id,user_id,rating,comment,created_at)
        VALUES(?,'archive',?,?,'Practice feedback','2026-05-02 04:00:00')`,user,user,i<5?1:5));
    }
    writes.push(insert("INSERT INTO setup VALUES('rehearsal-v1')"));
    await db.batch(writes);
  }
  const id=await practiceSlot(db);
  console.log('One-seat practice: http://127.0.0.1:'+process.env.PORT+'/events.html#event-'+id);
} finally {db.close();}
console.log('Rehearsal only. Fictional checked-in attendee credentials: '+file);
await import('./local.mjs');
