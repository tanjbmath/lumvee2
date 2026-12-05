import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sectors,landPlots} from '../src/settlement/definitions.js';
import {newSettlement,decodeSettlement} from '../src/settlement/simulation.js';
import {fixedBranchIndices,makeNavigation,placementProblem} from '../src/settlement/layout.js';
import {laneChanges,laneLayoutStamp,localLaneHalfWidth,localLaneNetwork} from '../src/settlement/local-lanes.js';
import {plotRoads} from '../src/settlement/plot-roads.js';
import {snapshot} from '../preview/modern/fixture.js';

test('each of the eight districts gets a thin entrance network',()=>{
  const state=newSettlement(), lanes=localLaneNetwork(state);
  assert.ok(localLaneHalfWidth<.52);
  assert.equal(Object.keys(lanes.zones).length,Object.keys(sectors).length);
  for(const [id,zone] of Object.entries(lanes.zones))
    assert.ok(zone.edges.size>0,'empty entrance network: '+id);
  const nav=makeNavigation(state.buildings,state.ownedPlots,localLaneHalfWidth+.04);
  for(const [id,route] of Object.entries(lanes.routes))
    for(let i=1;i<route.length;i++)assert.ok(nav.lineClear(route[i-1],route[i]),'blocked approach: '+id);
});

test('confirm, undo and reload derive identical geometry; a stationary mill keeps its access',()=>{
  const state=newSettlement(), fixed=state.buildings.find(p=>p.id==='shop');fixed.x=-11.35;
  const pose={id:'preview-alder-mill',kind:'sawmill',sector:'industry',angle:0,level:1,x:-5.4,z:-8.9};
  assert.equal(placementProblem(pose,state.buildings,state.ownedPlots),'');
  state.buildings.push(pose);
  const cache=new Map(), before=localLaneNetwork(state,[],cache);
  assert.ok(before.routes[pose.id]?.length>2);
  const origin={x:pose.x,z:pose.z}, editStart=laneLayoutStamp(state);
  const next={...pose,x:-7.75,z:-15.6};
  assert.equal(placementProblem(next,state.buildings,state.ownedPlots),'');
  Object.assign(pose,next);
  assert.notEqual(editStart,laneLayoutStamp(state));
  const changed=localLaneNetwork(state,[],cache), delta=laneChanges(before,changed).find(x=>x.id==='industry');
  assert.ok(delta.added.length&&delta.removed.length);
  assert.equal(delta.removed.some(part=>part.users.includes(fixed.id)),false);
  assert.ok(delta.shared.some(part=>part.users.includes(fixed.id)));
  assert.deepEqual(changed,localLaneNetwork(decodeSettlement(JSON.stringify(state))));
  Object.assign(pose,origin);
  assert.deepEqual(localLaneNetwork(state,[],cache),before);
  for(const id of Object.keys(sectors).filter(x=>x!=='industry'))
    assert.deepEqual(changed.zones[id],before.zones[id],id);
});

test('continuous modern districts retain usable doorway connections',()=>{
  const state=snapshot('modern'), lanes=localLaneNetwork(state);
  for(const id of Object.keys(sectors)){
    assert.ok(lanes.zones[id]?.edges.size>0,id);
    assert.equal(lanes.zones[id].stage,3,id);
  }
});

test('owned plot access is separate, and hills do not route off their approaches',()=>{
  const state=newSettlement();
  assert.ok(Object.hasOwn(landPlots,'stonewatchRidge'));
  const before=plotRoads(state.ownedPlots);
  assert.equal(localLaneNetwork(state).zones.stonewatchRidge,undefined);
  assert.ok(before.every(([id])=>id!=='stonewatchRidge'));
  state.ownedPlots.push('stonewatchRidge');
  const now=plotRoads(state.ownedPlots);
  assert.ok(now.some(([id])=>id==='stonewatchRidge'));
  assert.deepEqual(fixedBranchIndices,[5,7,11]);
  assert.equal(localLaneNetwork(state).zones.stonewatchRidge,undefined);
});
