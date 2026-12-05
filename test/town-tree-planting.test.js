import assert from 'node:assert/strict';
import test from 'node:test';
import {createCitizens} from '../src/settlement/citizens.js';
import {clearTownTreesAt,finishTownTreePlanting,maxTownTrees,pointUnderBuilding} from '../src/settlement/town-trees.js';
import {buyStoreItem,decodeSettlement,editBuildingPose,newSettlement,placeStoreItem,settleLesson,stepSettlement,storeBuildSites} from '../src/settlement/simulation.js';
import {makeNavigation} from '../src/settlement/layout.js';
import {decodeScene,publicScene} from '../src/settlement/visit-protocol.js';

const seeded=()=>{let n=8900;return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);};
test('Fern walks with a sapling, digs, plants, waters, and saves exactly one tree',()=>{
  const state=newSettlement();state.nextTreeAt=0;
  const town=createCitizens(state,seeded());
  const fern=town.people.find(p=>p.id==='fern'), phases=new Map();
  const start=structuredClone(state.districts);
  for(let i=0;i<1700;i++){
    town.step(.05);stepSettlement(state,.05);
    if(fern.phase.startsWith('tree')){
      const v=town.visual(fern);
      if(fern.moving||fern.phase!=='treeCarry')phases.set(fern.phase,[v.motion,v.tool]);
    }
    if(state.townTrees.length&&fern.phase==='idle')break;
  }
  assert.deepEqual([...phases],[
    ['treeCarry',['walk','sapling']],['treeDig',['till','shovel']],
    ['treeSet',['plant','sapling']],['treeWater',['water','bucket']],
  ]);
  assert.equal(state.townTrees.length,1);
  assert.equal(state.gold,34);
  assert.equal(state.districts.environment.level,start.environment.level);
  assert.ok(state.nextTreeAt>state.time);
  town.snapshot();
  assert.deepEqual(decodeSettlement(JSON.stringify(state)).townTrees,state.townTrees);
  const scene=publicScene(state,town,true);
  assert.deepEqual(decodeScene(scene).state.townTrees,state.townTrees);
  assert.equal(Object.hasOwn(scene,'nextTreeAt'),false);
});

test('previewing a valid move leaves trees untouched; a committed footprint clears only intersecting trees',()=>{
 const state=newSettlement();
 const garden=state.buildings.find(p=>p.kind==='nursery');
 const newSite=editBuildingPose(state,{...garden,x:43.7,z:13.65,angle:0});
 assert.ok(newSite);
 const first={x:newSite.x,z:newSite.z,at:0,shape:2}, spare={x:45.5,z:6.7,at:0,shape:0};
 state.townTrees.push(first,spare);
 assert.ok(editBuildingPose(state,newSite),'Decorative trees never block a placement');
 assert.deepEqual(state.townTrees,[first,spare]);
 assert.equal(clearTownTreesAt(state,newSite),1);
 Object.assign(garden,newSite);
 assert.deepEqual(decodeSettlement(JSON.stringify(state)).townTrees,[spare]);
});

test('placing a Gold Store landmark and starting a quiz project each clear the parcel immediately',()=>{
  const state=newSettlement();state.gold=100000;
  assert.ok(buyStoreItem(state,'irrigationWheel'));
  const spot=storeBuildSites(state,'irrigationWheel').find(p=>p.sector==='education');
  state.townTrees.push({x:spot.x,z:spot.z,at:0,shape:0});
  assert.ok(placeStoreItem(state,'irrigationWheel',spot));
  assert.equal(state.townTrees.length,0);
  const make=()=>{const s=newSettlement();s.gold=99999;s.districts.agriculture.resource=99999;return s};
  const reward={score:100,difficulty:'easy'}, request={id:'construction',sector:'agriculture',activity:'arithmetic-practice'};
  const projected=settleLesson(make(),request,reward,()=>0).pose;
  const town=make();
  town.townTrees=[{x:projected.x,z:projected.z,at:0,shape:1}];
  assert.deepEqual(settleLesson(town,request,reward,()=>0).pose,projected);
  assert.equal(town.townTrees.length,0);
});

test('a planting site lost to construction is abandoned and the tree count is bounded',()=>{
 const state=newSettlement(), home=state.buildings.find(p=>p.kind==='cabin');
 const nav=makeNavigation(state.buildings);
 assert.ok(pointUnderBuilding(home,home));
 assert.equal(finishTownTreePlanting(state,{point:{x:home.x,z:home.z},shape:0},nav,[]),null);
 state.townTrees=Array.from({length:maxTownTrees},()=>({x:0,z:0,at:0,shape:0}));
 assert.equal(finishTownTreePlanting(state,{point:{x:12,z:12},shape:0},nav,[]),null);
 assert.deepEqual(decodeSettlement(JSON.stringify(state)).townTrees,[]);
});
