import {test} from 'node:test';
import assert from 'node:assert/strict';
import {network,routeBetween} from '../public/network.js';
import {localDatabase} from '../scripts/db.mjs';
import {ensureNetwork} from '../server/seed.js';
import {getCatalog} from '../server/catalog.js';

const codes = 'A01 S02 S03 S04 S05 S06 S07 S08 S09 S10 S11 S12 S13 S14 S15 S16 S17 S18 S19 S20 S30 S31'.split(' ');
const names = 'PSR-A|Permatang Damar Laut|Penang International Airport|Sungai Tiram|FIZ South|FIZ North|Jalan Tengah|SPICE|Bukit Jambul|Sungai Nibong|Sungai Dua|Batu Uban|Jalan Universiti|Gelugor|Penang Waterfront|East Jelutong|Sungai Pinang|Bandar Sri Pinang|Macallum|KOMTAR|Jalan Bagan Luar|Penang Sentral'.split('|');

test('2026 PML codes, official names, provisional sites and compatible links',()=>{
  assert.deepEqual(network.map(s=>s.code),codes);
  assert.deepEqual(network.map(s=>s.name),names);
  assert.equal(new Set(network.map(s=>s.id)).size,22);
  assert.deepEqual(network.filter(s=>s.provisional).map(s=>s.code),['A01','S30']);
  for (const [id,code] of Object.entries({komtar:'S20',macallum:'S19','sri-pinang':'S18',jelutong:'S16',usm:'S13','bayan-baru':'S07'})) {
    assert.equal(network.find(s=>s.id===id).code,code);
  }
});

test('all 484 ordered station pairs use only the planned 21 links, in order',()=>{
  const links=new Set(codes.slice(1).map((code,i)=>(code==='S30'?'S19':codes[i])+'-'+code));
  const byId = new Map(network.map(s=>[s.id,s.code]));
  for (const a of network) for (const b of network) {
    const path=routeBetween(a.id,b.id).map(id=>byId.get(id));
    assert.equal(path[0],a.code);
    assert.equal(path.at(-1),b.code);
    assert.equal(new Set(path).size,path.length);
    for (let i=1;i<path.length;i++) assert.ok(links.has(path.slice(i-1,i+1).sort().join('-')));
  }
  assert.deepEqual(routeBetween('komtar','penang-sentral'),['komtar','macallum','bagan-luar','penang-sentral']);
  assert.deepEqual(routeBetween('gelugor','usm'),['gelugor','usm']);
  assert.equal(routeBetween('airport','penang-sentral').includes('komtar'),false);
  assert.deepEqual(routeBetween('invalid','airport'),[]);
});

test('old catalog upgrades twice without changing a staff notice, event or road association',async t=>{
  const db=localDatabase(':memory:');
  t.after(()=>db.close());
  const old={station:'sri-pinang',title:'Manually edited',road:'Jalan Jelutong'};
  await db.prepare("INSERT INTO catalog VALUES('stations','usm','{}'),('notices','n6',?)").bind(JSON.stringify(old)).run();
  await db.prepare("INSERT INTO events(id,title,location,starts_at,ends_at,agenda,capacity,station) VALUES('persist','Test','USM','2027-01-01T10:00','2027-01-01T11:00','Talk',8,'usm')").run();
  await ensureNetwork(db);
  const data=await getCatalog(db);
  assert.deepEqual(data.stations,network);
  assert.deepEqual(data.notices,[{...old,id:'n6'}]);
  for (const s of network) assert.ok(data.roads.some(r=>r.station===s.id&&r.name===s.road));
  assert.equal(new Set(data.roads.map(r=>r.station+'|'+r.name)).size,data.roads.length);
  await ensureNetwork(db);
  assert.deepEqual(await getCatalog(db),data);
  assert.equal(await db.prepare("SELECT station FROM events WHERE id='persist'").first('station'),'usm');
});
