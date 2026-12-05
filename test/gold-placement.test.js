import assert from 'node:assert/strict';
import test from 'node:test';
import {buildings, goldStore, sectors} from '../src/settlement/definitions.js';
import {districtReserves} from '../src/settlement/district-reserves.js';
import {placementProblem} from '../src/settlement/layout.js';
import {buyStoreItem, decodeSettlement, goldPosition, newSettlement, occupied, placeStoreItem, storeBuildSites, townBonuses} from '../src/settlement/simulation.js';

test('a Gold Store item can be bought and saved with no land purchase',()=>{
  const kind='trailStone', state=newSettlement();
  state.gold=10000;
  assert.deepEqual(storeBuildSites(state,kind).map(p=>p.sector),Object.keys(sectors));
  assert.equal(buyStoreItem(state,kind),true);
  assert.equal(buyStoreItem(state,kind),false);
  assert.equal(state.gold,10000-goldStore[kind].price);
  assert.equal(townBonuses(state).walking,1);
  const loaded=decodeSettlement(JSON.stringify(state));
  const pose=storeBuildSites(loaded,kind).find(p=>p.sector==='education');
  assert.deepEqual(placeStoreItem(loaded,kind,pose),pose);
  assert.equal(placeStoreItem(loaded,kind,pose),null);
  assert.equal(townBonuses(loaded).walking,1.08);
  const again=decodeSettlement(JSON.stringify(loaded));
  const move=storeBuildSites(again,kind).find(p=>p.sector==='commerce');
  assert.deepEqual(goldPosition(again,kind,move,{moving:true}),move);
  assert.equal(goldPosition(again,kind,move),null);
  assert.equal(again.gold,loaded.gold);
});

test('Gold Store sites never expose a locked reserve or an unowned land plot',()=>{
  const state=newSettlement();
  const kind='trailStone';
  state.gold=20000;
  assert.equal(buyStoreItem(state,kind),true);
  const [l,r,t,b]=districtReserves.residential[0].bounds;
  const center={sector:'residential',x:(l+r)/2,z:(t+b)/2,angle:0,reserve:1};
  assert.ok(!storeBuildSites(state,kind).some(p=>p.reserve));
  assert.equal(placeStoreItem(state,kind,center),null);
  assert.equal(placeStoreItem(state,kind,{...center,reserve:undefined}),null,'Locked even without the reserve flag');
  assert.equal(placeStoreItem(state,kind,{sector:'bridgewood',x:-39,z:0,angle:0}),null);
  state.reserveTiers={residential:1};
  const option=storeBuildSites(state,kind).find(p=>p.sector==='residential'&&p.reserve===1);
  assert.ok(option);
  assert.deepEqual(placeStoreItem(state,kind,{...option,reserve:undefined}),option);
  assert.deepEqual(decodeSettlement(JSON.stringify(state)).buildings.at(-1),option);
});

test('a landmark cannot be placed on a doorstep or in the through road',()=>{
  const state=newSettlement();
  const pose={id:'store-trailStone',kind:'trailStone',sector:'residential',x:7,z:-2.99,angle:0,level:1};
  assert.match(placementProblem(pose,occupied(state),state.ownedPlots),/road|inside/);
  const existing=state.buildings.find(p=>p.id==='home-west');
  pose.x=existing.x;
  pose.z=existing.z;
  assert.match(placementProblem(pose,occupied(state),state.ownedPlots),/Leave room/);
  assert.ok(buildings.trailStone.width>0);
});
