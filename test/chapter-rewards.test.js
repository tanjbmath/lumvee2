import test from 'node:test';
import assert from 'node:assert/strict';
import {snapshot} from '../preview/modern/fixture.js';
import {fullReserveTown} from '../preview/reserves/full-town.js';
import {activeTownShow,tryTownShow} from '../src/settlement/town-shows.js';
import {townShows} from '../src/settlement/town-show-catalog.js';
import {chapterRebuildGoal,landmarkPlanPose,registerChapterShow} from '../src/settlement/chapter-rewards.js';
import {decodeSettlement,restoreStoredBuilding,settleLesson,stepSettlement,storedBuildSites,validateStoredPlacement} from '../src/settlement/simulation.js';
import {modernDiscoveryProgress,spaceLandmarkProgress} from '../src/settlement/progression.js';
import {rowanChapterLine} from '../src/settlement/rowan-path.js';
import {sectors} from '../src/settlement/definitions.js';
import {districtReserves} from '../src/settlement/district-reserves.js';
import {publicScene} from '../src/settlement/visit-protocol.js';

const fund=(s,sector)=>{s.gold=90_000;s.districts[sector].resource=9000;};
function quiz(state,sector,id='chapter-demo'){
  fund(state,sector);
  return settleLesson(state,{sector,id,activity:'arithmetic-practice'},{score:70,difficulty:'easy'},()=>.999);
}
function finish(state,job){
  job.supplied=true;job.elapsed=job.duration;
  assert.equal(stepSettlement(state,0)[0],job);
}
function partialEra(era){
  const state=snapshot('modern');state.chapterShows={};
  const local=state.buildings.filter(p=>p.sector==='commerce');
  for(const p of local.slice(era==='modern'?2:0))p.era=era==='modern'?'industrial':'modern';
  if(era==='space'){
    for(const sector of ['education','residential','industry'])for(const p of state.buildings.filter(p=>p.sector===sector))p.era='space';
    for(const p of local.slice(0,2))p.era='space';
  }
  return state;
}
test('the third distinct rebuild earns a natural chapter surprise before the rest of the district is rebuilt',()=>{
  for(const era of ['modern','space']){
    let state=partialEra(era);
    assert.equal(chapterRebuildGoal(state,'commerce',era).current,2);
    assert.match(rowanChapterLine(state,'commerce','en'),/Coppercross \(Trade\)/);
    const job=quiz(state,'commerce');
    assert.ok(job.upgrade);
    assert.equal(job.pose.era,era);
    assert.deepEqual(state.chapterShows,{});
    finish(state,job);
    assert.equal(chapterRebuildGoal(state,'commerce',era).current,3);
    assert.equal(chapterRebuildGoal(state,'commerce',era).older,true);
    const key=era+':commerce';
    assert.equal(state.chapterShows[key],'waiting');
    state=decodeSettlement(JSON.stringify(state));
    const gold=state.gold,levels=structuredClone(state.districts);
    tryTownShow(state,{seed:222,serial:0,nextAt:state.time+44},200,true);
    assert.equal(state.chapterShows[key],'waiting');
    tryTownShow(state,{seed:222,serial:1,nextAt:state.time+44},200,false);
    assert.equal(state.chapterShows[key],'waiting');
    for(let serial=0;serial<=48&&state.chapterShows[key]==='waiting';serial+=2){
      state.time+=220;
      tryTownShow(state,{seed:222,serial,nextAt:state.time+45},200,false);
    }
    const show=activeTownShow(state);
    assert.equal(state.chapterShows[key],'seen');
    assert.equal(townShows[show?.id]?.sector,'commerce');
    assert.equal(townShows[show?.id]?.era,era);
    registerChapterShow(state,'industrial',{...job.pose,era,level:99});
    assert.equal(state.chapterShows[key],'seen');
    assert.equal(state.gold,gold);assert.deepEqual(state.districts,levels);
    assert.ok(!Object.hasOwn(publicScene(state,{people:[]},true),'chapterShows'));
  }
});

function obstruct(state,sector){
  const house=state.buildings.find(p=>p.sector===sector);
  // Saturate the candidate geometry, then remove the synthetic blockers to
  // model space becoming available again without rewriting the earned plan.
  const bounds=[sectors[sector].bounds,...districtReserves[sector].map(r=>r.bounds)];
  let n=0;
  for(const [left,right,top,bottom] of bounds)
    for(let x=left+1;x<right;x+=2.3)for(let z=top+1;z<bottom;z+=2.3)
      state.buildings.push({...house,id:'audit-blocker-'+(++n),x,z});
  return ()=>{state.buildings=state.buildings.filter(p=>!p.id.startsWith('audit-blocker-'));};
}
test('earned Modern or Space discoveries are banked when no safe footprint exists, then built without another quiz',()=>{
  for(const era of ['modern','space']){
    let state=era==='modern'?snapshot('modern'):fullReserveTown();
    const sector='commerce';
    const expected=era==='modern'?'parcelLoop':'skyhookCargo';
    if(era==='space')state.buildings=state.buildings.filter(p=>p.kind!==expected);
    const free=obstruct(state,sector);
    if(era==='modern')assert.equal(modernDiscoveryProgress(state,sector)?.guaranteed,true);
    else assert.ok(spaceLandmarkProgress(state,sector).some(p=>p.kind===expected&&p.guaranteed));
    const levels=state.districts[sector].level;
    const result=quiz(state,sector);
    assert.equal(result?.type,'blueprint');
    const [plan]=state.landmarkBlueprints;
    assert.equal(plan.kind,expected);
    assert.equal(state.jobs.length,0);
    assert.equal(state.districts[sector].level,levels);
    assert.ok(state.gold<90_000);
    assert.deepEqual(storedBuildSites(state,plan.id),[]);
    // The same quiz submission and discovery cannot grant a second plan.
    assert.equal(settleLesson(state,{sector,id:'chapter-demo',activity:'arithmetic-practice'},{score:70,difficulty:'easy'},()=>0),null);
    assert.ok(era==='modern'?!modernDiscoveryProgress(state,sector):!spaceLandmarkProgress(state,sector).some(p=>p.kind===expected));
    assert.match(rowanChapterLine(state,sector,'en'),/Building Storage/);
    assert.ok(!Object.hasOwn(publicScene(state,{people:[]},true),'landmarkBlueprints'));
    free();state=decodeSettlement(JSON.stringify(state));
    assert.deepEqual(state.landmarkBlueprints,[plan]);
    const gold=state.gold,resource=state.districts[sector].resource,layout=JSON.stringify(state.reserveTiers);
    const draft=storedBuildSites(state,plan.id)[0];assert.ok(draft);
    assert.equal(JSON.stringify(state.reserveTiers),layout);
    assert.equal(validateStoredPlacement(state,plan.id,{...draft,sector:'industry'}),null);
    assert.equal(restoreStoredBuilding(state,plan.id,draft)?.kind,expected);
    assert.equal(state.gold,gold);
    assert.equal(state.districts[sector].resource,resource);
    assert.equal(state.landmarkBlueprints.length,0);
    assert.equal(state.jobs[0].elapsed,0);assert.equal(state.jobs[0].duration,plan.duration);
    assert.equal(state.buildings.some(p=>p.kind===expected),false);
    assert.equal(restoreStoredBuilding(state,plan.id,draft),null);
    const resumed=decodeSettlement(JSON.stringify(state));finish(resumed,resumed.jobs[0]);
    assert.equal(resumed.buildings.filter(p=>p.kind===expected).length,1);
    assert.equal(resumed.districts[sector].level,levels+1);
  }
});

test('old saves and malformed plans remain safe; valid plans never reserve or occupy a plot before confirmation',()=>{
  const state=snapshot('modern');state.nextId=200;
  for(const field of ['landmarkBlueprints','chapterShows'])delete state[field];
  assert.deepEqual(decodeSettlement(JSON.stringify(state)).landmarkBlueprints,[]);
  state.landmarkBlueprints=[
    {id:'building-150',kind:'parcelLoop',duration:32},
    {id:'building-151',kind:'parcelLoop',duration:32},
    {id:'building-152',kind:'constructor',duration:20},
    {id:'building-153',kind:'verticalFarm',duration:300},
    {id:'building-900',kind:'verticalFarm',duration:33},
  ];
  const restored=decodeSettlement(JSON.stringify(state));
  assert.equal(restored.landmarkBlueprints.length,1);
  const [plan]=restored.landmarkBlueprints;
  assert.equal(landmarkPlanPose(plan).sector,'commerce');
  assert.ok(!restored.buildings.some(p=>p.id===plan.id));
  assert.deepEqual(restored.reserveTiers,state.reserveTiers);
});
