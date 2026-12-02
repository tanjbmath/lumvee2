import test from 'node:test';
import assert from 'node:assert/strict';
import {newSettlement,decodeSettlement,settleLesson,stepSettlement} from '../src/settlement/simulation.js';
import {createCitizens} from '../src/settlement/citizens.js';
import {sawReward,sawStroke,sawCutProgress} from '../src/settlement/carpentry.js';
import {barrowReward} from '../src/settlement/logistics.js';
import {sectors} from '../src/settlement/definitions.js';
function lesson(state,sector,id,roll=.999){
  state.gold=10000;state.districts[sector].resource=10000;
  return settleLesson(state,{id,sector,activity:'arithmetic-practice'},{score:100,difficulty:'hard'},()=>roll);
}
function finish(state,job){assert.ok(job?.pose);job.elapsed=job.duration;stepSettlement(state,0);}
test('carpentry is an additive, one-time equipment discovery and preserves earlier transport',()=>{
  const state=newSettlement();
  for(let round=0;round<3;round++)for(const sector of Object.keys(sectors))finish(state,lesson(state,sector,`town-${round}-${sector}`));
  assert.ok(state.buildings.some(p=>p.kind==='joinery'));
  let reward;
  for(let i=0;i<8&&!state.discoveries.includes(sawReward);i++){
    reward=lesson(state,'industry',`tools-${i}`,0);
    if(reward.pose)finish(state,reward);
  }
  assert.equal(reward.type,'equipment');
  assert.ok(state.discoveries.includes(barrowReward));
  assert.equal(state.discoveries.filter(x=>x===sawReward).length,1);
  assert.equal(settleLesson(state,{id:state.lessons.at(-1).id,sector:'industry',activity:'arithmetic-practice'},{score:100,difficulty:'hard'},()=>assert.fail('Reroll')),null);
  const village=createCitizens(state,()=>1),wren=village.people.find(p=>p.id==='wren');
  const seen=new Set();
  for(let i=0;i<5500;i++){
    village.step(.08);stepSettlement(state,.08);seen.add(wren.phase);
    if(wren.phase==='saw'){
      assert.equal(village.visual(wren).tool,'handSaw');
      assert.equal(village.visual(wren).motion,'saw');
    }
    if(wren.phase==='sawPick'&&wren.elapsed>.62)assert.equal(village.visual(wren).tool,'wood');
    if(seen.has('sawPick')&&seen.has('barrowPush')&&seen.has('craft')&&seen.has('inside'))break;
  }
  for(const phase of ['saw','sawPick','barrowPush','craft','inside'])assert.ok(seen.has(phase),phase);
  village.snapshot();
  const restored=decodeSettlement(JSON.stringify(state));
  assert.equal(restored.discoveries.filter(x=>x===sawReward).length,1);
  const reloaded=createCitizens(restored,()=>1).people.find(p=>p.id==='wren');
  assert.equal(reloaded.phase,wren.phase);
  assert.equal(reloaded.joinerCycles,wren.joinerCycles);
});
test('saw stroke is reciprocal and cut progress is bounded',()=>{
  assert.ok(sawStroke(.18)>.18);
  assert.ok(sawStroke(.54)<-.18);
  assert.ok(Math.abs(sawStroke(.72))<1e-8);
  assert.deepEqual([-1,0,2,4,8].map(x=>sawCutProgress(x,4)),[0,0,.5,1,1]);
});
