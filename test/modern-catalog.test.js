import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildings,sectors,startingBuildings,expansionBuildings,healthClinic,goldStore } from '../src/settlement/definitions.js';
import { eraModel, hasIndustrialModel, hasModernModel, modernEra, modernSite, buildingName } from '../src/settlement/building-eras.js';
import { modernDiscoveries } from '../src/settlement/modern-discoveries.js';
import { installModernDistrict } from '../src/settlement/modern-district-view.js';

test('all 48 ordinary district types resolve to unique Modern models',()=>{
  const districts=[...startingBuildings,...expansionBuildings,healthClinic,
    ...Object.entries(sectors).flatMap(([sector,{developments,mature}])=>[...developments,mature].map(kind=>({kind,sector}))),
    ...[['smithYard','industry'],['lanternPost','residential'],['pasture','agriculture']].map(([kind,sector])=>({kind,sector}))];
  const types=new Map(districts.map(p=>[p.kind,p]));
  assert.equal(types.size,48);
  assert.deepEqual(Object.keys(buildings).filter(k=>hasModernModel(k)&&!Object.hasOwn(modernDiscoveries,k)).sort(),Object.keys(buildings).filter(hasIndustrialModel).sort());
  const silhouettes=new Set(), names=new Set();
  let triangles=0,draws=0;
  for(const [kind,{sector}] of types){
    const pose={id:kind,kind,sector,era:modernEra,x:0,z:0,angle:0};
    assert.equal(eraModel(pose),'modern/'+kind);
    names.add(buildingName(pose));
    const scene=new THREE.Group();
    assert.ok(installModernDistrict(pose,scene));
    assert.ok(scene.children.length>0,kind+' missing model');
    const limits=buildings[kind],bounds=new THREE.Box3().setFromObject(scene);
    assert.ok(bounds.max.x<=limits.width/2+.12 && bounds.min.x>=-limits.width/2-.12,
      kind+' exceeds allowed width: '+[bounds.min.x,bounds.max.x]);
    assert.ok(bounds.max.z<=limits.depth/2+.54 && bounds.min.z>=-limits.depth/2-.12,
      kind+' exceeds usable depth: '+[bounds.min.z,bounds.max.z]);
    const signature=[];
    scene.traverse(node=>{
      if(!node.isMesh)return;
      const g=node.geometry,a=g.attributes.position;
      triangles+=(g.index?.count??a.count)/3;draws++;
      signature.push(a.count,...Array.from(a.array.slice(0,45),v=>Math.round(v*100)));
    });
    silhouettes.add(signature.join(','));
  }
  assert.equal(names.size,48);
  assert.equal(silhouettes.size,48);
  assert.ok(triangles<120_000,triangles+' generated triangles');
  assert.ok(draws<125,draws+' generated static drawables');
  for(const kind of Object.keys(goldStore))assert.equal(modernSite({id:'store-1',kind,sector:'agriculture',era:modernEra}),undefined);
});

test('normal project queue rebuilds every crowded fixture without moving a site or losing visit state',async()=>{
  const {snapshot}=await import('../preview/modern/fixture.js');
  const {placementProblem}=await import('../src/settlement/layout.js');
  const {createCitizens}=await import('../src/settlement/citizens.js');
  const {decodeScene,publicScene}=await import('../src/settlement/visit-protocol.js');
  const before=snapshot('industrial'),after=snapshot('modern');
  assert.equal(after.jobs.length,0);
  assert.equal(after.lessons.length,48);
  assert.equal(after.buildings.length,48);
  assert.equal(placementProblem(after.buildings.at(-1),after.buildings),'');
  const received=decodeScene(publicScene(after,createCitizens(after,()=>.27),true));
  assert.equal(received.state.buildings.filter(p=>p.era===modernEra).length,48);
  for(const p of after.buildings){
    const old=before.buildings.find(x=>x.id===p.id);
    assert.deepEqual([p.kind,p.sector,p.x,p.z,p.angle],[old.kind,old.sector,old.x,old.z,old.angle]);
    assert.equal(p.level,old.level+1);
    assert.equal(p.era,modernEra);
  }
});

test('the three skyline landmarks gain real height while ordinary districts retain their local scale',()=>{
  const heights={};
  for(const [kind,sector] of [['guestHouse','residential'],['tradersHall','commerce'],
    ['mapmakersTower','education'],['cabin','residential'],['readingRoom','education'],['clinic','healthcare']]){
    const art=new THREE.Group();
    installModernDistrict({id:kind,kind,sector,era:modernEra,x:0,z:0,angle:0},art);
    heights[kind]=new THREE.Box3().setFromObject(art).max.y;
  }
  assert.ok(heights.guestHouse>5 && heights.guestHouse<5.7);
  assert.ok(heights.tradersHall>4.8 && heights.tradersHall<5.5);
  assert.ok(heights.mapmakersTower>6 && heights.mapmakersTower<6.7);
  for(const name of ['cabin','readingRoom','clinic'])assert.ok(heights[name]<3);
});
