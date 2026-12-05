import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {districtReserves, distanceToReserveSegment, openReserveLots, reserveBounds, reserveRoads, reserveTierAt} from '../src/settlement/district-reserves.js';
import {freightRail,landPlots,sectors,settlementBounds,shoreline} from '../src/settlement/definitions.js';
import {reserveRoadCoat} from '../src/settlement/era-roads.js';
import {ridgeGrade} from '../src/settlement/highlands.js';
import {elevation,landscapeDecor} from '../src/settlement/landscape.js';
import {branchRoadPaths,fixedBranchIndices,makeNavigation,placementProblem,roadPaths} from '../src/settlement/layout.js';
import {installLocalLaneVisual} from '../src/settlement/local-lane-view.js';
import {localLaneNetwork} from '../src/settlement/local-lanes.js';
import {newSettlement} from '../src/settlement/simulation.js';
import {fullReserveTown} from '../preview/reserves/full-town.js';

const all=Object.fromEntries(Object.keys(sectors).map(id=>[id,2]));
const overlaps=([l,r,t,b],[L,R,T,B])=>Math.min(r,R)>Math.max(l,L)&&Math.min(b,B)>Math.max(t,T);
const segments=path=>path.slice(1).map((p,i)=>[path[i],p]);
test('all 16 independent reserve lots stay clear of other districts and paid land',()=>{
  assert.deepEqual(openReserveLots(),[]);
  assert.equal(openReserveLots(all).length,16);
  assert.deepEqual(Object.keys(districtReserves).sort(),Object.keys(sectors).sort());
  const lots=openReserveLots(all);
  for(const lot of lots){
    const [l,r,t,b]=lot.bounds;
    assert.ok(l>=settlementBounds.left&&r<=settlementBounds.right&&t>=settlementBounds.top&&b<=settlementBounds.bottom,lot.id);
    assert.ok(![...Object.values(sectors),...Object.values(landPlots),...lots.filter(p=>p!==lot)].some(area=>
      overlaps(lot.bounds,area.bounds)),lot.id);
    assert.equal(reserveTierAt(lot.sector,...lot.site),lot.tier);
    assert.equal(reserveBounds({sector:lot.sector,reserve:lot.tier}),lot.bounds);
  }
  assert.equal(reserveBounds({sector:'residential',reserve:3}),null);
  assert.equal(reserveTierAt('residential',0,0),0);
});
test('every commissioned reserve path joins the network and stays clear of protected terrain and rail',()=>{
  const app=reserveRoads(all),m=new Map(app.map(p=>[p.id,p]));
  const stable=[...roadPaths,...fixedBranchIndices.map(i=>branchRoadPaths[i])].flatMap(segments);
  assert.equal(m.size,app.length);
  const shared=reserveRoads({education:1,residential:1});
  assert.equal(shared.filter(path=>path.id==='north-homes').length,1);
  for(const [sector,tier] of Object.entries(all))for(let n=1;n<=tier;n++){
    const paths=reserveRoads({[sector]:n});
    let connected=stable.slice();
    for(const {points,id} of paths){
      assert.ok(connected.some(([a,b])=>distanceToReserveSegment(...points[0],a,b)<.4),id+' has a public tie-in');
      connected.push(...segments(points));
    }
  }
  const placed=fullReserveTown();
  const nav=makeNavigation(placed.buildings,[],.48);
  for(const {id,points} of app)for(const [[x,z],[u,v]] of segments(points)){
    for(let n=0;n<=8;n++){
      const px=x+(u-x)*n/8,pz=z+(v-z)*n/8;
      assert.ok(nav.clear({x:px,z:pz}),id+' remains walkable with every current site built');
      assert.ok(ridgeGrade(px,pz)<.42&&pz<shoreline(px)-1,id+' avoids steep or submerged ground');
      assert.ok(px<freightRail.start-.5||px>freightRail.exit+.5||Math.abs(pz-freightRail.z)>1.25,id+' avoids the railway');
    }
  }
});

test('all 72 district projects fit at once and all 24 reserve entries have connected visible lanes',()=>{
  const town=fullReserveTown(), overflow=town.buildings.filter(p=>p.reserve);
  assert.equal(town.buildings.length,72);
  assert.equal(new Set(town.buildings.map(p=>p.kind)).size,72);
  assert.equal(overflow.length,24);
  for(const pose of overflow){
    assert.equal(placementProblem(pose,town.buildings,[]),'',pose.kind);
    assert.equal(reserveTierAt(pose.sector,pose.x,pose.z),pose.reserve,pose.kind);
    assert.ok(placementProblem({...pose,reserve:undefined},town.buildings,[]),pose.kind+' cannot be built outside its active clearing');
  }
  const graph=localLaneNetwork(town,landscapeDecor());
  for(const {id,kind} of overflow)assert.ok(graph.routes[id]?.length>1,kind+' has a physical lane to its doorway');
});

test('reserve road reveal is queued during Design and remains after storing a building',()=>{
  const scene=new THREE.Scene(), state=newSettlement();
  const roadApi={revision:0,surfaceAt:p=>reserveRoadCoat(p.reservePaint??{stage:0})};
  const layers=installLocalLaneVisual(scene,[],elevation,roadApi);
  assert.equal(layers.sync(state,true,null),true);
  state.reserveTiers={industry:1};
  assert.equal(layers.sync(state,true,null,true),false);
  assert.equal(layers.busy(),false);
  assert.equal(layers.sync(state,true,null,false),true);
  assert.equal(layers.busy(),true);
  assert.ok(layers.step(.9,false).some(Boolean),'a crew works after Play');
  assert.equal(layers.sync(state,true,null,true),false);
  layers.step(8,false);
  assert.equal(layers.busy(),false);
  const network=localLaneNetwork(state);
  assert.ok(network.zones['approach:west-bank'].edges.size>10,'empty reserve keeps access');
  assert.equal(reserveRoadCoat({stage:1}).stones.length,3);
  assert.notEqual(reserveRoadCoat({stage:3}).color.getHex(),reserveRoadCoat({stage:4}).color.getHex());
});
