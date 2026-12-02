import test from 'node:test';
import assert from 'node:assert/strict';
import {newSettlement,decodeSettlement,settleLesson,stepSettlement} from '../src/settlement/simulation.js';
import {createCitizens} from '../src/settlement/citizens.js';
import {smithYard,smithPoint,smithPhases} from '../src/settlement/smithing.js';
import {entrance,placementProblem} from '../src/settlement/layout.js';
function lesson(state,id,random=()=>0){
  state.gold=10000;state.districts.industry.resource=10000;
  return settleLesson(state,{id,sector:'industry',activity:'arithmetic-practice'},{score:100,difficulty:'hard'},random);
}
function finish(state,job){assert.ok(job?.pose);job.elapsed=job.duration;stepSettlement(state,0);}
test('smithing yard is a one-time gated surprise and preserves old buildings',()=>{
  const state=newSettlement();
  finish(state,lesson(state,'sawmill'));
  assert.equal(lesson(state,'hire').type,'recruitment');
  const forge=lesson(state,'forge');
  assert.equal(forge.pose.kind,'forge');finish(state,forge);
  const old=state.buildings.map(p=>({...p}));
  const job=lesson(state,'yard');assert.equal(job.pose.kind,'smithYard');
  assert.equal(smithYard(state),undefined);
  const pending=decodeSettlement(JSON.stringify(state));
  finish(pending,pending.jobs[0]);
  assert.deepEqual(pending.buildings.slice(0,old.length),old);
  const yard=smithYard(pending);
  assert.equal(placementProblem(yard,pending.buildings,pending.ownedPlots),'');
  assert.equal(lesson(pending,'yard',()=>assert.fail('Reroll')),null);
  assert.notEqual(lesson(pending,'next').pose.kind,'smithYard');
  assert.equal(smithYard(decodeSettlement(JSON.stringify(pending))).id,yard.id);
});
test('artisan completes outdoor smithing, pickup and workshop delivery, then resumes indoor tasks',()=>{
  const state=newSettlement();
  finish(state,lesson(state,'sawmill'));
  lesson(state,'hire');
  finish(state,lesson(state,'forge'));
  finish(state,lesson(state,'yard'));
  const village=createCitizens(state,()=>1), person=village.people.find(p=>p.id==='recruit-industry');
  const seen=new Set();
  let resumed=false;
  for(let i=0;i<3000;i++){
    village.step(.08);stepSettlement(state,.08);
    seen.add(person.phase);
    if(person.phase==='smithStrike'){
      const target=smithPoint(smithYard(state));
      assert.ok(Math.hypot(person.x-target.x,person.z-target.z)<.01);
      assert.equal(village.visual(person).motion,'hammer');
      assert.equal(village.visual(person).tool,'mallet');
    }
    if(person.phase==='smithCarry')assert.equal(village.visual(person).tool,'crate');
    if(person.phase==='inside'&&seen.has('smithDrop')){resumed=true;break;}
  }
  for(const phase of smithPhases)assert.ok(seen.has(phase),phase);
  assert.ok(resumed);
  village.snapshot();
  const saved=decodeSettlement(JSON.stringify(state));
  const loaded=createCitizens(saved,()=>1).people.find(p=>p.id===person.id);
  assert.equal(loaded.phase,person.phase);
  assert.equal(loaded.round,person.round);
});
