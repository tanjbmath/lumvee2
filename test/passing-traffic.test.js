import test from 'node:test';
import assert from 'node:assert/strict';
import {bridgeLane,riverAt,riverHalfWidth} from '../src/settlement/definitions.js';
import {roadDistance} from '../src/settlement/layout.js';
import {newSettlement} from '../src/settlement/simulation.js';
import {createPassingTraffic,passingTrafficEra,trafficPose,trafficRoutes} from '../src/settlement/passing-traffic.js';
import {snapshot} from '../preview/modern/fixture.js';
import {fullReserveTown} from '../preview/reserves/full-town.js';

test('all five eras use their last completed generation, including stored buildings',()=>{
  for(const era of ['forest','medieval','industrial','modern','space']){
    const state=era==='forest'?newSettlement():era==='space'?fullReserveTown():snapshot(era);
    assert.equal(passingTrafficEra(state),era);
    const sim=createPassingTraffic(()=>.88);
    assert.equal(sim.advance(70,state).era,era);
  }
  const state=newSettlement();
  state.jobs.push({pose:{era:'space'}});
  state.buildings.push({id:'store-test',era:'space'});
  assert.equal(passingTrafficEra(state),'forest');
  state.storedBuildings=[{id:'older-stored',era:'modern'}];
  assert.equal(passingTrafficEra(state),'modern');
});
test('traffic picks clear signed through-routes, without consecutive repeats when alternatives exist',()=>{
  const state=newSettlement(),seen=new Set(),directions=new Set();
  const before=JSON.stringify(state);
  let n=9;
  const sim=createPassingTraffic(()=>((n=Math.imul(n,1664525)+1013904223>>>0)/2**32));
  let last;
  for(let i=0;i<32;i++){
    const event=sim.advance(156,state);
    assert.ok(event);
    assert.notEqual(event.route,last);
    assert.equal(event.distance,0);
    seen.add(event.route);directions.add(event.backwards);
    last=event.route;
    assert.equal(sim.advance(65,state),null);
  }
  assert.equal(seen.size,4);
  assert.equal(directions.size,2);
  assert.equal(JSON.stringify(state),before);
});
test('pausing and reduced-motion settings do not advance or stack passersby',()=>{
  const state=newSettlement();
  const sim=createPassingTraffic(()=>0);
  assert.equal(sim.advance(90,state,false),null);
  assert.equal(sim.advance(40,state),null);
  const event=sim.advance(3,state);
  assert.ok(event);
  sim.advance(4,state);
  const d=event.distance;
  sim.advance(120,state,false);
  sim.advance(0,state);
  assert.equal(event.distance,d);
  assert.equal(sim.active,event);
  assert.equal(sim.advance(80,state),null);
  assert.equal(sim.advance(84,state),null);
  assert.ok(sim.advance(1,state));
});
test('an edited obstruction invalidates an active route; fully blocked roads do not spawn',()=>{
  const state=newSettlement();
  const sim=createPassingTraffic(()=>0);
  assert.ok(sim.advance(66,state,true,0));
  const blocked={...state.buildings[0],x:0,z:0};
  state.jobs.push({pose:blocked,upgrade:false});
  assert.equal(sim.advance(.1,state,true,1),null);
  assert.equal(sim.advance(24,state,true,1),null);
});
test('routes hug the existing streets and may cross the river only on the bridge',()=>{
  for(const route of trafficRoutes){
    const a=trafficPose(route,route.length*.37);
    const b=trafficPose(route,route.length*.63,true);
    assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.001);
    assert.ok(Math.abs(Math.cos(a.angle-b.angle)+1)<.001);
    assert.equal(trafficPose(route,0).envelope,0);
    for(const {x,z} of route.samples){
      assert.ok(roadDistance(x,z)<.66||x< -23&&Math.abs(z)<1.1);
      if(Math.abs(x-riverAt(z))<riverHalfWidth(z)-.14)assert.ok(bridgeLane(x,z));
    }
  }
});
