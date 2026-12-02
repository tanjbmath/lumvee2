import test from 'node:test';
import assert from 'node:assert/strict';
import {newSettlement,decodeSettlement,settleLesson,stepSettlement,occupied} from '../src/settlement/simulation.js';
import {createCitizens} from '../src/settlement/citizens.js';
import {fishingReward,fishingPhases,fishingPlan,fishingMotion,fishingAtBank,fishingWithCargo} from '../src/settlement/fishing.js';
import {sectors,riverAt,riverHalfWidth} from '../src/settlement/definitions.js';
import {makeNavigation} from '../src/settlement/layout.js';
function lesson(state,sector,id,roll=.999){
  state.gold=10000;state.districts[sector].resource=10000;
  return settleLesson(state,{id,sector,activity:'arithmetic-practice'},{score:100,difficulty:'hard'},()=>roll);
}
function finish(state,job){assert.ok(job?.pose);job.elapsed=job.duration;stepSettlement(state,0);}
test('fishing is gated by granary, farm recruitment and a dry accessible river bank',()=>{
  const state=newSettlement();
  assert.equal(fishingPlan(occupied(state),state.ownedPlots),null);
  finish(state,lesson(state,'agriculture','mill',0));
  const field=lesson(state,'agriculture','field',0);assert.equal(field.pose.kind,'secondField');finish(state,field);
  assert.equal(lesson(state,'agriculture','hire',0).type,'recruitment');
  for(let round=0;round<3;round++)for(const sector of Object.keys(sectors)){
    if(sector==='agriculture')continue;
    finish(state,lesson(state,sector,`town-${round}-${sector}`));
  }
  const granary=lesson(state,'agriculture','granary');assert.equal(granary.pose.kind,'granary');finish(state,granary);
  assert.ok(state.buildings.some(p=>p.kind==='granary'));
  const plan=fishingPlan(occupied(state),state.ownedPlots);
  assert.ok(plan);
  assert.ok(plan.bank.x-riverAt(plan.bank.z)>riverHalfWidth(plan.bank.z));
  assert.ok(Math.abs(plan.water.x-riverAt(plan.water.z))<riverHalfWidth(plan.water.z));
  assert.ok(makeNavigation(occupied(state),state.ownedPlots).route(plan.bank,plan.destination));
  let reward;
  for(let i=0;i<8&&!state.discoveries.includes(fishingReward);i++){
    reward=lesson(state,'agriculture',`fish-${i}`,0);
    if(reward.pose)finish(state,reward);
  }
  assert.equal(reward.type,'fishing',JSON.stringify({discoveries:state.discoveries,agriculture:state.buildings.filter(p=>p.sector==='agriculture').map(p=>p.kind),recruits:state.recruits,plan:!!fishingPlan(occupied(state),state.ownedPlots)}));
  assert.ok(state.recruits.agriculture);
  const id=state.lessons.at(-1).id;
  assert.equal(settleLesson(state,{id,sector:'agriculture',activity:'arithmetic-practice'},{score:100,difficulty:'hard'},()=>assert.fail('Reroll')),null);
  const village=createCitizens(state,()=>1),sorrel=village.people.find(p=>p.id==='recruit-agriculture');
  const seen=new Set();
  let persisted=false;
  for(let i=0;i<6000;i++){
    village.step(.08);stepSettlement(state,.08);seen.add(sorrel.phase);
    if(fishingAtBank.includes(sorrel.phase)){
      assert.ok(Math.hypot(sorrel.x-village.fishPlan.bank.x,sorrel.z-village.fishPlan.bank.z)<.035);
      assert.ok(sorrel.x-riverAt(sorrel.z)>riverHalfWidth(sorrel.z));
    }
    if(sorrel.phase==='fishWait'&&!persisted){
      village.snapshot();
      const restored=createCitizens(decodeSettlement(JSON.stringify(state)),()=>1).people.find(p=>p.id===sorrel.id);
      assert.equal(restored.phase,sorrel.phase);assert.equal(restored.elapsed,sorrel.elapsed);
      persisted=true;
    }
    if(sorrel.phase==='fishCarry')assert.equal(village.visual(sorrel).tool,'fishBarrel');
    if(seen.has('fishDrop')&&seen.has('harvest')&&sorrel.phase==='idle')break;
  }
  for(const phase of [...fishingPhases,'harvest'])assert.ok(seen.has(phase),phase);
  assert.ok(persisted);
  assert.equal(state.discoveries.filter(x=>x===fishingReward).length,1);
});
test('cast, wait, reel and packing use bounded deterministic movement',()=>{
  assert.equal(fishingMotion('fishCast',0,1.2).reach,0);
  assert.equal(fishingMotion('fishCast',1.2,1.2).reach,1);
  assert.equal(fishingMotion('fishWait',3,5.4).reach,1);
  assert.ok(Math.abs(fishingMotion('fishReel',1.8,1.8).reach-.2)<1e-8);
  assert.equal(fishingWithCargo('fishPack',.3),false);
  assert.equal(fishingWithCargo('fishPack',.8),true);
  assert.equal(fishingWithCargo('fishDrop',.8),false);
});
