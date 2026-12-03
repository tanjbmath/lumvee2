import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {installMedievalSunmeadow,medievalSunmeadowKind,sunmeadowHasMedievalDressing} from '../src/settlement/medieval-sunmeadow.js';
import {buildings} from '../src/settlement/definitions.js';
import {eraModel,hasMedievalModel,industrialOpenSite} from '../src/settlement/building-eras.js';
import {decodeSettlement,newSettlement} from '../src/settlement/simulation.js';
import {entrance,fieldSpots} from '../src/settlement/layout.js';

const farm=[{kind:'field',sector:'agriculture'},{kind:'secondField',sector:'agriculture'},{kind:'pasture',sector:'agriculture'}];

test('dressing comes from a completed Sunmeadow conversion, not other districts or construction jobs',()=>{
  const s=newSettlement(),field=s.buildings.find(x=>x.kind==='field');
  s.buildings.find(x=>x.kind==='cabin').era='medieval';
  s.jobs.push({pose:{kind:'mill',sector:'agriculture',era:'medieval'}});
  assert.equal(sunmeadowHasMedievalDressing(s.buildings),false);
  assert.equal(medievalSunmeadowKind(field,false),undefined);
  s.buildings.push({kind:'mill',sector:'agriculture',era:'medieval'});
  assert.equal(sunmeadowHasMedievalDressing(s.buildings),true);
  assert.deepEqual(farm.map(p=>medievalSunmeadowKind(p,true)),
    ['stone-edged-field','woven-field','stone-pasture']);
  assert.equal(medievalSunmeadowKind({kind:'orchard',sector:'environment'},true),undefined);
});

test('cosmetic dressing leaves the conversion queue, crop rows, entrances and save format unchanged',()=>{
  const s=newSettlement(), field=s.buildings.find(x=>x.kind==='field');
  const before=JSON.stringify(s), slots=fieldSpots(field),gate=entrance(field);
  assert.equal(medievalSunmeadowKind(field,true),'stone-edged-field');
  assert.deepEqual(fieldSpots(field),slots);assert.deepEqual(entrance(field),gate);
  assert.equal(JSON.stringify(s),before);
  assert.deepEqual(decodeSettlement(before).buildings,s.buildings);
  for(const pose of farm){
    assert.equal(hasMedievalModel(pose.kind),false);
    const later={...pose,era:'industrial'};
    assert.equal(medievalSunmeadowKind(later,true),undefined);
    assert.equal(eraModel(later),'industrial/open');
    assert.ok(industrialOpenSite(later));
  }
});

test('each open site uses one trimmed mesh, inside its footprint, with no geometry in crop walk rows',()=>{
  for(const pose of farm){
    const group=new THREE.Group();
    const m=installMedievalSunmeadow(pose,group,medievalSunmeadowKind(pose,true));
    assert.equal(group.children.length,1);
    assert.equal(m.userData.ownsGeometry,true);
    const geo=m.geometry, bounds=new THREE.Box3().setFromObject(m,true);
    const {width,depth}=buildings[pose.kind];
    assert.ok(bounds.min.x>=-width/2-.035&&bounds.max.x<=width/2+.035,`${pose.kind} width ${bounds.min.x}, ${bounds.max.x}`);
    assert.ok(bounds.min.z>=-depth/2-.035&&bounds.max.z<=depth/2+.035,`${pose.kind} depth ${bounds.min.z}, ${bounds.max.z}`);
    assert.ok(geo.attributes.position.count<16000,`${pose.kind} geometry budget`);
    const points=geo.attributes.position;
    for(let i=0;i<points.count;i++){
      if(pose.kind==='pasture'){
        // The original gate at +z is over two world units wide, and the
        // central cow walk loop stays clear of the shelter and fences.
        assert.ok(!(points.getZ(i)>1.54&&Math.abs(points.getX(i))<1));
        assert.ok(!(Math.abs(points.getZ(i))<1.46&&Math.abs(points.getX(i))<1.56));
      }else assert.ok(Math.abs(points.getX(i))>(pose.kind==='field'?2.86:2.28));
    }
    m.geometry.dispose();m.material.dispose();
  }
});
