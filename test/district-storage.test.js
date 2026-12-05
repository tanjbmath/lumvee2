import assert from 'node:assert/strict';
import test from 'node:test';
import {createCitizens} from '../src/settlement/citizens.js';
import {districtReserves} from '../src/settlement/district-reserves.js';
import {buildAreas} from '../src/settlement/definitions.js';
import {buyStoreItem,decodeSettlement,editBuildingPose,newSettlement,placeStoreItem,restoreStoredBuilding,settleLesson,
  stepSettlement,storageBlockReason,storeBuilding,storeBuildSites,storedBuildSites,townBonuses,validateStoredPlacement} from '../src/settlement/simulation.js';

const result={score:100,difficulty:'easy'};
const request=(sector,id)=>({id,sector,activity:'arithmetic-practice'});
function upgrade(state,sector,id,roll=.99){
  state.gold=10000;
  state.districts[sector].resource=10000;
  return settleLesson(state,request(sector,id),result,()=>roll);
}
function finish(state,job){job.elapsed=job.duration;stepSettlement(state,0);return job.pose;}
function noCoreSpace(sector,fn){
  const spec=buildAreas[sector], original=spec.buildBounds;
  // Fixture: simulated unavailable development area; no live bounds change.
  spec.buildBounds=[spec.bounds[0],spec.bounds[0]+.1,spec.bounds[2],spec.bounds[2]+.1];
  try{return fn();}finally{if(original)spec.buildBounds=original;else delete spec.buildBounds;}
}

test('v7 towns migrate unchanged and starter service buildings cannot be stored',()=>{
  const state=newSettlement(), v7={...state,version:7};
  delete v7.storedBuildings;delete v7.reserveTiers;
  const restored=decodeSettlement(JSON.stringify(v7));
  assert.deepEqual(restored,state);
  assert.match(storageBlockReason(restored,'shop'),/needed/);
  assert.equal(storeBuilding(restored,'shop'),null);
});

test('stored district identity, level and finish survive reload; no duplicate commissions',()=>{
  const state=newSettlement();
  const project=upgrade(state,'residential','first-home',0);
  assert.equal(project.pose.kind,'cottageBlue');
  const home=finish(state,project);
  home.level=4;
  const saved=structuredClone(home), balance=state.gold;
  assert.deepEqual(storeBuilding(state,home.id),saved);
  const restored=decodeSettlement(JSON.stringify(state));
  assert.equal(restored.gold,balance);
  assert.deepEqual(restored.storedBuildings,[saved]);
  assert.equal(restored.buildings.some(b=>b.id===home.id),false);
  assert.equal(validateStoredPlacement(restored,home.id,{...home,sector:'education'}),null);
  assert.notEqual(upgrade(restored,'residential','second-home',0).pose?.kind,home.kind);
  const legal=storedBuildSites(restored,home.id)[0];
  const result=restoreStoredBuilding(restored,home.id,legal);
  assert.equal(result.id,saved.id);
  assert.equal(result.level,4);
  assert.equal(result.finish,saved.finish);
  assert.equal(restoreStoredBuilding(restored,home.id,legal),null);
  assert.deepEqual(decodeSettlement(JSON.stringify(restored)),restored);
});

test('browsing a needed reserve does not open it; confirmed restoration opens only the next one',()=>{
  const state=newSettlement();
  const home=finish(state,upgrade(state,'residential','earn-home',0));
  assert.equal(storeBuilding(state,home.id).id,home.id);
  const [tier1,tier2]=districtReserves.residential;
  assert.equal(storedBuildSites(state,home.id)[0].reserve,undefined);
  assert.equal(validateStoredPlacement(state,home.id,{...home,x:tier1.site[0],z:tier1.site[1]}),null);
  noCoreSpace('residential',()=>{
    const next=storedBuildSites(state,home.id)[0];
    assert.equal(next.reserve,1);
    assert.deepEqual(state.reserveTiers,{});
    assert.equal(validateStoredPlacement(state,home.id,{...home,x:tier2.site[0],z:tier2.site[1]}),null);
    assert.equal(restoreStoredBuilding(state,home.id,next).reserve,1);
    assert.equal(state.reserveTiers.residential,1);
  });
  const restored=decodeSettlement(JSON.stringify(state));
  assert.equal(restored.reserveTiers.residential,1);
  assert.equal(editBuildingPose(restored,{...home,sector:'education'}),null);
  assert.equal(editBuildingPose(restored,home)?.reserve,undefined);
});

test('a quiz can commission in the next reserve only when no candidate fits existing land',()=>{
 const state=newSettlement();
 const job=noCoreSpace('residential',()=>upgrade(state,'residential','crowded',0));
 assert.ok(job);
 assert.equal(job.upgrade,false);
 assert.equal(job.pose.reserve,1);
 assert.equal(state.reserveTiers.residential,1);
 assert.deepEqual(state.ownedPlots,[]);
 const restored=decodeSettlement(JSON.stringify(state));
 assert.equal(restored.jobs[0].pose.reserve,1);
 assert.equal(settleLesson(restored,request('residential','crowded'),result),null);
});

test('Gold Store storage deactivates perks, restores without paying, and never opens a reserve',()=>{
 const state=newSettlement();state.gold=100000;
 assert.ok(buyStoreItem(state,'irrigationWheel'));
 const area=storeBuildSites(state,'irrigationWheel').find(p=>p.sector==='residential');
 const placed=placeStoreItem(state,'irrigationWheel',area);
 assert.ok(placed);
 assert.ok(townBonuses(state).crops>1);
 const gold=state.gold;
 assert.ok(storeBuilding(state,placed.id));assert.equal(townBonuses(state).crops,1);
 const restored=decodeSettlement(JSON.stringify(state));
 assert.equal(buyStoreItem(restored,'irrigationWheel'),false);
 const site=storedBuildSites(restored,placed.id).find(p=>p.sector==='entertainment');
 assert.ok(restoreStoredBuilding(restored,placed.id,site));
 assert.equal(restored.gold,gold);
 assert.deepEqual(restored.reserveTiers,{});
});

test('putting away an occupied optional site returns the citizen safely to play',()=>{
 const state=newSettlement();
 const home=finish(state,upgrade(state,'residential','earn-occupied-home',0));
 const town=createCitizens(state,()=>1);
 const citizen=town.people.find(p=>p.role==='home');
 Object.assign(citizen,{placeId:home.id,phase:'inside',x:home.x,z:home.z});
 assert.ok(storeBuilding(state,home.id));
 town.rebuild(home.id);
 assert.equal(citizen.placeId,null);
 assert.equal(citizen.phase,'idle');
 assert.doesNotThrow(()=>town.step(.05));
});
