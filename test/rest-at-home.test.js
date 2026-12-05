import test from 'node:test';
import assert from 'node:assert/strict';
import {createCitizens,isRestHome} from '../src/settlement/citizens.js';
import {entrance,makeNavigation} from '../src/settlement/layout.js';
import {newSettlement,decodeSettlement} from '../src/settlement/simulation.js';
import {publicScene,decodeScene} from '../src/settlement/visit-protocol.js';

const worker=(v,id)=>v.people.find(p=>p.id===id);
const close=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<.002;
function go(v,p,phase,limit=100){
  for(let i=0;i<limit*10&&p.phase!==phase;i++)v.step(.1);
  assert.equal(p.phase,phase,p.id);
}
function tiredWorker(era){
  const state=newSettlement();
  for(const pose of state.buildings.filter(isRestHome))pose.era=era;
  state.districts.industry.activity=0;
  const village=createCitizens(state,()=>1),moss=worker(village,'moss');
  Object.assign(moss,{phase:'idle',duration:0,round:2});
  return {state,village,moss};
}

test('a tired worker follows a visible walk, enters a home and rests offscreen in every era',()=>{
  for(const era of [undefined,'medieval','industrial','modern','space']){
    const {state,village,moss}=tiredWorker(era);
    const nav=makeNavigation(state.buildings);
    go(village,moss,'homeTravel');
    const place=state.buildings.find(b=>b.id===moss.placeId);
    assert.ok(isRestHome(place));
    assert.ok(moss.path.every(p=>nav.clear(p)));
    village.step(.1);
    assert.equal(village.visual(moss).motion,'walk');
    const start={x:moss.x,z:moss.z};
    go(village,moss,'homeEnter');
    assert.ok(!close(start,moss));
    assert.ok(close(moss,entrance(place)));
    assert.equal(village.visual(moss).hidden,false);
    go(village,moss,'homeRest');
    assert.equal(village.visual(moss).restingHome,place);
    assert.equal(village.visual(moss).hidden,true);
    assert.ok(close(village.followPoint(moss),entrance(place)));
    go(village,moss,'homeExit');
    assert.equal(village.visual(moss).hidden,false);
    go(village,moss,'idle');
    assert.ok(close(moss,entrance(place)));
  }
});
test('workers at home can be called out by a district tap and save in the middle of a rest',()=>{
  const {state,village,moss}=tiredWorker();
  go(village,moss,'homeRest');
  village.step(.7);
  village.snapshot();
  const refreshed=decodeSettlement(JSON.stringify(state));
  const loaded=createCitizens(refreshed,()=>1),person=worker(loaded,'moss');
  assert.equal(person.phase,'homeRest');assert.equal(person.elapsed,moss.elapsed);
  assert.equal(loaded.visual(person).hidden,true);
  loaded.wakeDistrict('industry');
  assert.equal(person.phase,'homeExit');
  go(loaded,person,'idle');
});
test('co-op visitors see a household rest without breaking older public scene readers',()=>{
  const {state,village,moss}=tiredWorker();
  go(village,moss,'homeRest');
  const publicFrame=publicScene(state,village,true);
  const record=publicFrame.citizens.find(p=>p.id==='moss');
  assert.equal(record.phase,'inside');assert.equal(record.restingHome,true);
  const decoded=decodeScene(publicFrame);
  const viewed=worker(createCitizens(decoded.state,()=>1),'moss');
  assert.equal(viewed.phase,'homeRest');
  record.placeId='shop';
  assert.equal(decodeScene(publicFrame).state.citizens.find(p=>p.id==='moss').phase,'inside');
});
test('rest stays separate from housing output and normal clinic and active construction tasks',()=>{
  const state=newSettlement(),village=createCitizens(state,()=>1);
  const house=state.buildings.find(b=>b.id==='home-west'),briar=worker(village,'briar');
  Object.assign(briar,{...entrance(house,-.9),placeId:house.id,phase:'inside',elapsed:7,duration:7});
  const homes=state.districts.residential;
  const before=homes.resource;
  village.step(.1);
  const after=homes.resource;
  assert.equal(briar.phase,'homeRest');assert.ok(after>before);
  go(village,briar,'idle');
  assert.equal(homes.resource,after);
  const fenn=worker(village,'fenn');
  Object.assign(fenn,{phase:'careRest',careSlot:0,placeId:'willowrest-clinic',duration:25,elapsed:0});
  village.wakeDistrict('industry');
  assert.equal(fenn.phase,'careRest');
});
test('a home moved in Design carries its resting occupants, while lost housing recovers the worker',()=>{
  const {state,village,moss}=tiredWorker();
  go(village,moss,'homeRest');
  const place=state.buildings.find(b=>b.id===moss.placeId);
  const elapsed=moss.elapsed;
  place.angle+=.1;
  village.rebuild(place.id);
  assert.equal(moss.phase,'homeRest');assert.equal(moss.elapsed,elapsed);
  assert.ok(close(moss,entrance(place,-.9)));
  state.buildings=state.buildings.filter(p=>p.id!==place.id);
  village.rebuild();
  assert.equal(moss.phase,'idle');
  assert.equal(village.visual(moss).hidden,false);
});

test('a builder does not abandon a project and can leave a home for a new assignment',()=>{
  const state=newSettlement(),village=createCitizens(state,()=>1),ash=worker(village,'ash');
  Object.assign(ash,{phase:'idle',elapsed:0,duration:0,round:2});
  go(village,ash,'homeRest');
  const place=state.buildings.find(b=>b.id===ash.placeId);
  const job={id:'test-project',pose:{id:'new-site',sector:'residential',kind:'cabin',x:18,z:-8,angle:0},
    upgrade:false,elapsed:0,duration:30,supplied:false};
  state.jobs.push(job);
  village.step(.1);assert.equal(ash.phase,'homeExit');
  go(village,ash,'idle');
  assert.ok(close(ash,entrance(place)));
  go(village,ash,'prepare');
  assert.equal(ash.projectId,job.id);
  village.wakeDistrict('industry');
  assert.equal(ash.phase,'prepare');assert.equal(ash.projectId,job.id);
});
