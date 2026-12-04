import assert from 'node:assert/strict';
import test from 'node:test';
import { createCitizens } from '../src/settlement/citizens.js';
import { hasModernModel, modernEra } from '../src/settlement/building-eras.js';
import { makeNavigation } from '../src/settlement/layout.js';
import { modernWorkSpecs, modernWorkStation } from '../src/settlement/modern-work.js';
import { decodeSettlement, newSettlement } from '../src/settlement/simulation.js';

function modernTown() {
  const state=newSettlement();
  for (const district of Object.values(state.districts)) district.activity=100;
  state.buildings.push(
    {id:'building-1',kind:'farmWell',sector:'agriculture',x:-6,z:13,angle:0,level:2},
    {id:'building-2',kind:'secondField',sector:'agriculture',x:-13,z:15,angle:0,level:2},
  );
  state.nextId=3;
  for (const pose of state.buildings) if (hasModernModel(pose.kind)) pose.era=modernEra;
  return state;
}
function tick(state,village,dt=.15) {
  state.time+=dt;
  village.step(dt);
}

test('every Modern work site reaches all four stages, with visible contact and normal work still running',()=>{
  const state=modernTown();
  const nav=makeNavigation(state.buildings,state.ownedPlots);
  const village=createCitizens(state,()=>1);
  const seen=new Map(), ordinary=new Set();
  let commerceCarried=false, commerceSorted=false, commerceFinished=false;
  for(let i=0;i<4000;i++){
    tick(state,village);
    const used=new Set();
    for(const person of village.people){
      const visual=village.visual(person);
      const work=visual.modernWork;
      if(!work){ordinary.add(person.phase);continue;}
      assert.ok(!used.has(work.id),`station occupied twice: ${work.id}`);
      used.add(work.id);
      if (work.stage!=='approach') {
        assert.ok(nav.clear(person));
        assert.ok(Math.hypot(work.target.x-person.x,work.target.z-person.z)<.085);
        assert.equal(person.facing,Math.atan2(work.facing.x-person.x,work.facing.z-person.z));
      }
      if(!seen.has(work.kind))seen.set(work.kind,new Set());
      seen.get(work.kind).add(work.stage);
      if(work.contact){
        assert.equal(work.stage,'work');
        assert.equal(visual.motion,modernWorkSpecs[work.kind].motion);
        seen.get(work.kind).add('contact');
      }
      if(work.kind==='tradeStall'){
        commerceCarried ||= work.stage==='approach' && visual.tool==='crate';
        commerceSorted ||= work.stage==='work' && !visual.tool;
        commerceFinished ||= work.stage==='finish' && work.progress>.55 && visual.tool==='crate';
      }
    }
    if (seen.size===10 && [...seen.values()].every(phases=>phases.size===5) && commerceFinished) break;
  }
  for(const kind of Object.keys(modernWorkSpecs)){
    assert.deepEqual([...seen.get(kind)??[]].sort(),['approach','contact','finish','prepare','work'],kind);
  }
  assert.ok(commerceCarried && commerceSorted && commerceFinished);
  for(const phase of ['work','till','plant','water','harvest','inside','carePour','drop'])assert.ok(ordinary.has(phase),phase);
});

test('a Modern worker resumes contact after a save and moves to the new station when the building is relocated',()=>{
  let state=modernTown(), village=createCitizens(state,()=>1);
  const resident=()=>village.people.find(person=>person.role==='home' && person.phase==='modernWork');
  for(let i=0;i<800 && !resident();i++)tick(state,village);
  village.snapshot();
  const record=state.citizens.find(person=>person.id===resident()?.id);
  assert.ok(record);
  assert.equal(record.phase,'modernWork');
  state=decodeSettlement(JSON.stringify(state));
  village=createCitizens(state,()=>1);
  const person=village.people.find(person=>person.id===record.id);
  assert.equal(person.phase,'modernWork');
  assert.equal(village.visual(person).modernWork.id,record.placeId);
  const pose=state.buildings.find(p=>p.id===person.placeId);
  pose.angle+=Math.PI/14;
  village.rebuild(pose.id);
  assert.equal(person.phase,'modernApproach');
  for(let i=0;i<45 && person.phase==='modernApproach';i++)tick(state,village);
  assert.equal(person.phase,'modernPrepare');
  const target=modernWorkStation(pose).target;
  assert.ok(Math.hypot(target.x-person.x,target.z-person.z)<.085);
});

test('a blocked Modern station redirects to the normal indoor routine',()=>{
  const state=modernTown();
  const pose=state.buildings.find(p=>p.kind==='school');
  const target=modernWorkStation(pose).target;
  state.buildings.push({id:'building-3',kind:'farmWell',sector:'agriculture',...target,angle:0,level:2});
  const village=createCitizens(state,()=>1);
  const clover=village.people.find(person=>person.id==='clover');
  for(let i=0;i<170 && clover.phase!=='inside';i++){
    tick(state,village);
    assert.equal(village.visual(clover).modernWork,null);
  }
  assert.equal(clover.phase,'inside');
});

test('Modern cargo sorting retains the single original delivery credit and never pays gold',()=>{
  const state=modernTown();
  const village=createCitizens(state,()=>1);
  const saffron=village.people.find(person=>person.id==='saffron');
  const originalGold=state.gold;
  let storageChanges=0, sawCargoWork=false, sawDrop=false;
  let resource=state.districts.commerce.resource;
  for(let i=0;i<350;i++){
    tick(state,village);
    const work=village.visual(saffron).modernWork;
    if(work?.stage==='work')sawCargoWork=true;
    if(saffron.phase==='drop')sawDrop=true;
    if(state.districts.commerce.resource!==resource){
      assert.ok(sawDrop,'cargo sorting must not credit storage itself');
      storageChanges++;
      resource=state.districts.commerce.resource;
    }
    if(saffron.round>0)break;
  }
  assert.ok(sawCargoWork && sawDrop);
  assert.equal(storageChanges,1);
  assert.equal(state.gold,originalGold);
});
