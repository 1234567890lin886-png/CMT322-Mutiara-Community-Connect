import test from 'node:test';
import assert from 'node:assert/strict';
import {network} from '../public/network.js';
import {sites,tracks} from '../public/geography.js';
import {project} from '../public/geo-map.js';

test('all 22 catalog codes have distinct OSM stations and project inside the Penang mosaic',()=>{
  assert.deepEqual(Object.keys(sites),network.map(s=>s.code));
  assert.equal(new Set(Object.values(sites).map(p=>p[2])).size,22);
  for(const [lon,lat,id] of Object.values(sites)){
    assert.ok(Number.isSafeInteger(id));
    assert.ok(lon>100.24&&lon<100.39&&lat>5.25&&lat<5.43);
    const [x,y]=project([lon,lat]);
    assert.ok(x>0&&x<20480&&y>0&&y<16384);
  }
  assert.deepEqual(project([100.283203125,0]),[8192,258048]);
});

test('all 21 track geometries run between the correct pins, including the S19 fork',()=>{
  assert.equal(Object.keys(tracks).length,21);
  for (const station of network.filter(s=>s.parent)) {
    const parent=network.find(s=>s.id===station.parent);
    const line=tracks[station.code];
    assert.deepEqual(line[0],sites[parent.code].slice(0,2));
    assert.deepEqual(line.at(-1),sites[station.code].slice(0,2));
    for (const point of line) {
      const [x,y]=project(point);
      assert.ok(x>0&&x<20480&&y>0&&y<16384);
    }
  }
  assert.deepEqual(tracks.S20[0],tracks.S30[0]);
  assert.ok(tracks.S30.length>20);
});
