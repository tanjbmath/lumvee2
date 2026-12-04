import assert from 'node:assert/strict';
import test from 'node:test';
import { Scene } from 'three';
import { snapshot } from '../preview/modern/fixture.js';
import { buildingName, eraModel, modernEra, spaceEra } from '../src/settlement/building-eras.js';
import { createCitizens } from '../src/settlement/citizens.js';
import { installEraRoads, roadStages } from '../src/settlement/era-roads.js';
import { activeModernTownEvent, stageModernTownEvent } from '../src/settlement/modern-town-events.js';
import { modernWorkStation } from '../src/settlement/modern-work.js';
import { districtSpaceProgress, districtModernProgress, eraEntry, eraPath, modernDiscoveryProgress, townSpaceProgress } from '../src/settlement/progression.js';
import { rowanPath, rowanPathLine } from '../src/settlement/rowan-path.js';
import { decodeSettlement, settleLesson, stepSettlement } from '../src/settlement/simulation.js';
import { railServiceOpen } from '../src/settlement/trade.js';
import { decodeScene, publicScene } from '../src/settlement/visit-protocol.js';

const load=state=>decodeSettlement(JSON.stringify(state));
function quiz(state,sector,id=state.lessons.length.toString()){
  state.gold=30_000;state.districts[sector].resource=2500;
  return settleLesson(state,{id,sector,activity:'arithmetic-practice'},{score:60,difficulty:'easy'},()=>.56);
}
function complete(state,job) {
  job.elapsed=job.duration;
  assert.deepEqual(stepSettlement(state,0),[job]);
}

test('36 distinct finished ordinary Modern sites, including three per district, are required',()=>{
  const state=snapshot('modern');
  assert.equal(townSpaceProgress(state).ready,true);
  state.buildings=state.buildings.filter(p=>p.sector!=='education'||['school','readingRoom'].includes(p.kind));
  const school=state.buildings.find(p=>p.kind==='school');
  state.buildings.push({...school,id:'extra-school'}, {...school,id:'other-school'});
  state.jobs.push({pose:{...school,kind:'studyTower'}});
  assert.equal(townSpaceProgress(state).ready,false);
  assert.equal(districtSpaceProgress(state,'education').ready,false);
  assert.equal(townSpaceProgress(state).goals[1].current,7);
  assert.equal(townSpaceProgress(state).goals[0].current,45);
});

test('normal quizzes convert all 48 sites in place, starting with Owlcrest and counting only completed work',()=>{
  let state=snapshot('modern');
  const before=Object.fromEntries(state.buildings.map(p=>[p.id,[p.kind,p.sector,p.x,p.z,p.angle,p.level]]));
  assert.equal(districtSpaceProgress(state,'education').first.kind,'school');
  assert.equal(eraEntry(state,'environment',spaceEra).allowed,false);
  assert.match(rowanPathLine(rowanPath(state,'environment'),'en'),/Owlcrest \(Education\)/);
  const blocked=load(state);
  assert.equal(quiz(blocked,'residential').pose.era,modernEra);
  complete(blocked,blocked.jobs[0]);
  assert.equal(eraEntry(state,'environment',spaceEra).allowed,false);
  let job=quiz(state,'education');
  assert.equal(job.pose.kind,'school');assert.equal(job.pose.era,spaceEra);
  assert.equal(eraEntry(state,'environment',spaceEra).allowed,false);
  assert.equal(state.buildings.find(p=>p.kind==='school').era,modernEra);
  state=load(state);[job]=state.jobs;
  complete(state,job);
  assert.equal(eraEntry(state,'environment',spaceEra).allowed,true);
  assert.equal(eraEntry(state,'industry',spaceEra).allowed,false);
  for(const id of Object.keys(eraPath)){
    for(let i=0;districtSpaceProgress(state,id).first && i<12;i++){
      const job=quiz(state,id);
      assert.ok(job.upgrade);assert.equal(job.pose.era,spaceEra);
      complete(state,job);
    }
    assert.equal(districtModernProgress(state,id).first,undefined);
    assert.ok(districtSpaceProgress(state,id).sites.every(p=>p.era===spaceEra));
  }
  assert.equal(state.buildings.length,48);
  for(const p of state.buildings){
    assert.deepEqual([p.kind,p.sector,p.x,p.z,p.angle],before[p.id].slice(0,5));
    assert.ok(p.level>before[p.id][5]);
    assert.equal(eraModel(p),'space/'+p.kind);
  }
  assert.equal(state.jobs.length,0);
  assert.equal(load(state).buildings.filter(p=>p.era===spaceEra).length,48);
  assert.ok(railServiceOpen(state));
  assert.ok(modernDiscoveryProgress(state,'education')?.kind);
  const visit=decodeScene(publicScene(state,createCitizens(state,()=>.3),true));
  assert.equal(visit?.state.buildings.filter(p=>p.era===spaceEra).length,48);
});

test('Space stations work while earlier services, natural events, and Modern progress remain intact',()=>{
  const state=snapshot('modern');
  assert.ok(stageModernTownEvent(state,'prisms'));
  const old=state.buildings.find(p=>p.kind==='school');
  const record={...old,era:spaceEra};
  Object.assign(old,record);
  assert.ok(activeModernTownEvent(state));
  assert.match(buildingName(record),/Observatory/);
  assert.match(modernWorkStation(record).spec.task,/observatory/);
  assert.match(modernWorkStation({...record,era:modernEra}).spec.task,/experiment/);
  assert.equal(districtModernProgress(state,'education').first,undefined);
  assert.throws(()=>load({...state,buildings:state.buildings.map(p=>p===old?{...p,kind:'pasture'}:p)}),/Invalid/);
  assert.equal(load(state).buildings.find(p=>p.kind==='school').era,spaceEra);
});

test('Space roadwork changes only completed district surfaces and joins mixed-age roads without losing the link',()=>{
  const state=snapshot('modern'), scene=new Scene(), roads=installEraRoads(scene);
  assert.ok(roads.sync(state));
  const group=scene.children[0];
  const before=group.children.find(p=>p.name==='Era road: industry');
  const first=quiz(state,'education');first.supplied=true;
  assert.deepEqual(roadStages(state).education,{finished:3,delivered:4});
  complete(state,first);
  assert.deepEqual(roadStages(state).education,{finished:4,delivered:0});
  assert.ok(roads.sync(state,true));
  const actor=roads.step(2);
  assert.equal(actor?.stage,4);
  assert.ok(group.children.includes(before));
  roads.step(0,true);
  assert.ok(group.children.every(p=>p.geometry.attributes.color.array.every(Number.isFinite)));
});
