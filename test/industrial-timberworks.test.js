import assert from 'node:assert/strict';
import test from 'node:test';
import { eraModel, industrialEra, medievalEra, modernEra } from '../src/settlement/building-eras.js';
import { sawReward } from '../src/settlement/carpentry.js';
import { createCitizens } from '../src/settlement/citizens.js';
import { barrowReward } from '../src/settlement/logistics.js';
import { districtIndustrialProgress } from '../src/settlement/progression.js';
import { decodeSettlement, newSettlement, settleLesson, stepSettlement } from '../src/settlement/simulation.js';
import { incidentChance } from '../src/settlement/town-incidents.js';

function readyTown() {
  const state = newSettlement();
  for (const pose of state.buildings) {
    if (['industry','residential','education','commerce'].includes(pose.sector)) pose.era=medievalEra;
  }
  state.districts.industry.level=6;
  for(const pose of state.buildings)if(pose.sector==='residential')pose.era=modernEra;
  state.buildings.push({id:'building-101',kind:'joinery',sector:'industry',x:-6,z:-12,angle:0,level:2,era:medievalEra});
  state.discoveries.push(sawReward,barrowReward);
  return state;
}
function commission(state,id) {
  state.gold=10000;
  state.districts.industry.resource=10000;
  return settleLesson(state,{id,sector:'industry',activity:'arithmetic-practice'},
    {score:100,difficulty:'hard'},()=>.999);
}
function complete(state,job) {
  job.elapsed=job.duration;
  assert.deepEqual(stepSettlement(state,0),[job]);
}

test('the industrial quiz preserves placement and finishes the district in order before adding buildings',()=>{
  const state = readyTown();
  const mill = state.buildings.at(-1);
  const shop = state.buildings.find(pose=>pose.id==='shop');
  const originalShop = {...shop};
  const neighbors = structuredClone(state.buildings.filter(pose=>pose.sector!=='industry'));
  assert.ok(districtIndustrialProgress(state,'industry').ready);
  const incomplete=structuredClone(state);
  incomplete.buildings.filter(p=>p.sector==='residential').forEach(p=>p.era=medievalEra);
  assert.equal(districtIndustrialProgress(incomplete,'industry').ready,false);
  assert.notEqual(commission(incomplete,'prerequisite')?.pose?.era,industrialEra);
  const noTools=structuredClone(state);
  noTools.discoveries=[];
  assert.equal(commission(noTools,'no-tools').pose.era,industrialEra);

  const job = commission(state,'industrial-mill');
  assert.equal(job.upgrade,true);
  assert.deepEqual(job.pose,{...mill,era:industrialEra,level:mill.level+1});
  assert.equal(mill.era,medievalEra);
  assert.equal(commission(state,'busy'),null);
  const restored = decodeSettlement(JSON.stringify(state));
  complete(restored,restored.jobs[0]);
  const fireRisk = incidentChance(restored,'fire');
  const next = commission(restored,'dispatch');
  assert.deepEqual(next.pose,{...originalShop,era:industrialEra,level:shop.level+1});
  complete(restored,next);
  assert.ok(incidentChance(restored,'fire')<fireRisk);
  const repair = commission(restored,'modern-repair');
  assert.deepEqual(repair.pose,{...originalShop,era:modernEra,level:shop.level+2});
  complete(restored,repair);
  assert.ok(incidentChance(restored,'fire')<fireRisk);
  const joineryModern = commission(restored,'modern-joinery');
  assert.equal(joineryModern.upgrade,true);
  assert.equal(joineryModern.pose.kind,'joinery');
  assert.equal(joineryModern.pose.era,modernEra);
  complete(restored,joineryModern);
  const later = commission(restored,'new-industry');
  assert.equal(later.upgrade,false);
  assert.equal(later.pose.era,modernEra);
  assert.ok(eraModel(later.pose));
  assert.deepEqual(restored.buildings.filter(pose=>pose.sector!=='industry'),neighbors);
});

test('the existing joiner feeds the industrial mill and carts the cut planks after a save reload',()=>{
  const state = readyTown();
  const job = commission(state,'mill');
  complete(state,job);
  const village = createCitizens(state,()=>1);
  const wren = village.people.find(person=>person.id==='wren');
  assert.ok(village.barrowPlan);
  const phases = new Set();
  for(let i=0;i<1900;i++){
    village.step(.1);
    state.time += .1;
    phases.add(wren.phase);
    if(wren.phase==='millFeed'&&wren.elapsed<.5) assert.equal(village.visual(wren).tool,'wood');
    if(wren.phase==='barrowFetch') assert.equal(village.visual(wren).tool,'woodPlankStack');
    if(wren.phase==='barrowReturn') break;
  }
  for (const phase of ['millFeed','millCut','millCollect','millPick','barrowFetch','barrowPush','barrowUnload','barrowReturn']) {
    assert.ok(phases.has(phase),phase);
  }
  village.snapshot();
  const restored = decodeSettlement(JSON.stringify(state));
  const reloaded = createCitizens(restored,()=>1);
  const restoredWren = reloaded.people.find(person=>person.id==='wren');
  assert.equal(restoredWren.phase,'barrowReturn');
  assert.equal(reloaded.details(restoredWren).occupation,'Millwright');
});
