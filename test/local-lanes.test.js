import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sectors,landPlots} from '../src/settlement/definitions.js';
import {newSettlement,decodeSettlement,storeBuildSites} from '../src/settlement/simulation.js';
import {fixedBranchIndices,makeNavigation,placementProblem} from '../src/settlement/layout.js';
import {laneChanges,laneLayoutStamp,localLaneHalfWidth,localLaneNetwork} from '../src/settlement/local-lanes.js';
import {landscapeDecor} from '../src/settlement/landscape.js';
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
  assert.equal(delta.removed.some(part=>!part.connector&&part.users.includes(fixed.id)),false);
  assert.ok(delta.shared.some(part=>part.users.includes(fixed.id)));
  assert.deepEqual(changed.routes[fixed.id],before.routes[fixed.id],'optional joins never replace the stationary access');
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

test('with actual world scenery, valid confirmed moves reroute each district',t=>{
  const state=newSettlement(), scenery=landscapeDecor(),cache=new Map(),start=performance.now();
  let before=localLaneNetwork(state,scenery,cache), buildingCount=0;
  const initial=performance.now()-start,warm=performance.now();
  for(const id of Object.keys(sectors)){
    const site=state.buildings.find(p=>p.sector===id);
    const original={...site};
    const plans=[[.52,0],[0,-.8],[.98,.25],[-.8,.3],[0,1.1],[-1.8,-1.8],[1.8,1.8]]
      .map(([dx,dz])=>({...site,x:site.x+dx,z:site.z+dz}));
    let accepted=false;
    for(const tryPose of plans){
      if(placementProblem(tryPose,state.buildings,state.ownedPlots))continue;
      Object.assign(site,tryPose);
      const after=localLaneNetwork(state,scenery,cache);
      const delta=laneChanges(before,after).find(change=>change.id===id);
      if(!delta?.added.length||!delta?.removed.length){Object.assign(site,original);continue;}
      const nav=makeNavigation(state.buildings,state.ownedPlots,localLaneHalfWidth+.04);
      assert.ok(after.routes[site.id]?.length>=2,id+' route missing');
      assert.ok([...after.zones[id].edges.values()].every(({a,b})=>nav.lineClear(a,b)),id+' geometry clipped');
      before=after;accepted=true;buildingCount++;break;
    }
    assert.ok(accepted,id+' no move rerouted both directions');
  }
  const ms=Math.round((performance.now()-warm)/buildingCount);
  t.diagnostic('Router with real scenery: start '+Math.round(initial)+' ms; confirmed edits incl placement '+ms+' ms/area on this runner.');
});

test('a moved Gold Store landmark on purchased land keeps the plot access fixed',()=>{
  const state=newSettlement();state.ownedPlots.push('bridgewood');
  const first=storeBuildSites(state,'trailStone')[0];
  assert.ok(first);
  state.buildings.push(first);
  const existing=plotRoads(state.ownedPlots), scenery=landscapeDecor();
  const before=localLaneNetwork(state,scenery);
  assert.ok(before.routes[first.id]?.length>=2);
  let delta=null;
  for(const [dx,dz,angle] of [[.57,0,0],[-.67,0,.08],[0,.65,0],[0,-.74,0],
     [1.05,.65,.06],[-1.05,-.65,0],[0,1.23,-.02],[0,-1.35,0]]){
    const changed={...first,x:first.x+dx,z:first.z+dz,angle:first.angle+angle};
    if(placementProblem(changed,state.buildings,state.ownedPlots))continue;
    state.buildings[state.buildings.length-1]=changed;
    const after=localLaneNetwork(state,scenery);
    const plan=laneChanges(before,after).find(region=>region.id==='bridgewood');
    if(plan.added.length&&plan.removed.length){delta=plan;break;}
  }
  assert.ok(delta,'no local change survived the guard');
  assert.deepEqual(plotRoads(state.ownedPlots),existing);
});

test('nearby parallel approaches share a single safe trunk and keep both entrances',()=>{
  const state=newSettlement(), scenery=landscapeDecor();
  const east=state.buildings.find(p=>p.id==='home-east'),west=state.buildings.find(p=>p.id==='home-west');
  Object.assign(east,{x:12.2,z:-12,angle:1.4});
  Object.assign(west,{x:10.2,z:-7.3,angle:1.4});
  for(const home of [east,west])assert.equal(placementProblem(home,state.buildings,[]),'');
  const network=localLaneNetwork(state,scenery);
  const a=network.routes[east.id],b=network.routes[west.id];
  assert.deepEqual(a[0],b[0],'nearby main-road entrances consolidate into one');
  assert.notDeepEqual(a.at(-1),b.at(-1),'each home keeps a different doorstep');
  const shared=[...network.zones.residential.edges.values()].filter(part=>part.users.length===2);
  assert.ok(shared.length>4,'one shared trunk replaces the two separate approaches');
  assert.ok(Math.abs(shared.at(-1).b.z)>2);
  const nav=makeNavigation(state.buildings,[],localLaneHalfWidth+.04);
  for(const route of [a,b])for(let i=1;i<route.length;i++)assert.ok(nav.lineClear(route[i-1],route[i]));
  const qty=state.gold;
  const alternate={...west,x:9,z:-6.3};
  assert.equal(placementProblem(alternate,state.buildings,[]),'');
  Object.assign(west,alternate);
  const next=localLaneNetwork(state,scenery);
  const diff=laneChanges(network,next).find(area=>area.id==='residential');
  assert.ok(diff.shared.some(part=>part.users.includes(east.id)), 'retains unaffected access after a move');
  assert.equal(state.gold,qty);
});
