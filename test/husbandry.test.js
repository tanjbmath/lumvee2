import test from 'node:test';
import assert from 'node:assert/strict';
import { newSettlement,decodeSettlement,settleLesson,stepSettlement } from '../src/settlement/simulation.js';
import { createCitizens } from '../src/settlement/citizens.js';
import { pastureOf,cowWorld,cropStage } from '../src/settlement/husbandry.js';
import { entrance,placementProblem } from '../src/settlement/layout.js';

function lesson(state,id,random=()=>0){
  state.gold=10000;state.districts.agriculture.resource=10000;
  return settleLesson(state,{id,sector:'agriculture',activity:'arithmetic-practice'},{score:100,difficulty:'hard'},random);
}
function finish(state,job){assert.ok(job?.pose);job.elapsed=job.duration;stepSettlement(state,0);}
function setup(){
  const state=newSettlement();
  finish(state,lesson(state,'mill'));
  finish(state,lesson(state,'second-field'));
  assert.equal(lesson(state,'recruit').type,'recruitment');
  return state;
}
test('carrot cultivation is an eligible one-time surprise and uses four distinct crop stages',()=>{
  const state=setup();
  const crop=lesson(state,'carrots');
  assert.equal(crop.type,'crop');
  assert.equal(crop.field,state.recruits.agriculture);
  assert.equal(state.cropField,crop.field);
  assert.deepEqual([0,.1,.3,.6,.9,1].map(cropStage),[-1,0,1,2,3,3]);
  assert.equal(lesson(state,'carrots',()=>assert.fail('Reroll')),null);
  const saved=decodeSettlement(JSON.stringify(state));
  assert.equal(saved.cropField,crop.field);
  const job=lesson(saved,'next');
  assert.ok(job.pose);
  saved.cropField='bad';
  assert.throws(()=>decodeSettlement(JSON.stringify(saved)));
});
test('pasture completes with a bounded animated cow, real caretaker feed cycle and persistent state',()=>{
  const state=setup();
  lesson(state,'carrots');
  const well=lesson(state,'well');
  assert.equal(well.pose.kind,'farmWell');
  finish(state,well);
  const project=lesson(state,'pasture');
  assert.equal(project.pose.kind,'pasture');
  assert.equal(state.cow,null);
  finish(state,project);
  assert.ok(state.cow);
  const pasture=pastureOf(state);
  assert.equal(placementProblem(pasture,state.buildings,state.ownedPlots),'');
  const village=createCitizens(state,()=>1);
  const seen=new Set(), motions=new Set();
  for(let i=0;i<1600;i++){
    village.step(.08);stepSettlement(state,.08);
    const farmer=village.people.find(p=>p.id==='poppy');
    seen.add(farmer.phase);motions.add(state.cow.phase);
    assert.ok(Math.abs(state.cow.x)<=1.5 && Math.abs(state.cow.z)<=1.4);
  }
  assert.ok(seen.has('feedTravel')&&seen.has('feedCow'));
  assert.ok(motions.has('walk')&&motions.has('eat'));
  assert.ok(state.cow.feedUntil>0);
  village.snapshot();
  const saved=decodeSettlement(JSON.stringify(state));
  assert.deepEqual(saved.cow,state.cow);
  const old=cowWorld(pasture,state.cow), moved=cowWorld({...pasture,x:pasture.x+2},state.cow);
  assert.ok(Math.abs(moved.x-old.x-2)<1e-8);
  saved.cow.x=999;
  assert.throws(()=>decodeSettlement(JSON.stringify(saved)));
});
