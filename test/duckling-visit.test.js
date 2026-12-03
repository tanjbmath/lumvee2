import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceDucklingVisit,activeDucklingVisit,helpDuckling,ducklingRoute,ducklingPose} from '../src/settlement/duckling-visit.js';
import {newSettlement,decodeSettlement,stepSettlement} from '../src/settlement/simulation.js';
import {makeNavigation} from '../src/settlement/layout.js';
import {riverAt,riverHalfWidth} from '../src/settlement/definitions.js';
import {publicScene} from '../src/settlement/visit-protocol.js';

function village(){
  const s=newSettlement();
  s.districts.industry.level=2;
  s.lessons.push({id:'fixture',activity:'arithmetic-practice'});
  return s;
}
function found(){
  const s=village();
  for(let i=0;i<213;i++)stepSettlement(s,1);
  assert.ok(activeDucklingVisit(s));
  return s;
}

test('Lost Duckling does not interrupt onboarding or overlap Santa, including later visits',()=>{
  const s=newSettlement();
  for(let i=0;i<550;i++)stepSettlement(s,1);
  assert.equal(s.ducklingVisit,null);
  s.lessons.push({id:'fixture',activity:'arithmetic-practice'});
  s.districts.industry.level=2;
  let meetings=0, previous=false;
  for(let i=0;i<1900;i++){
    stepSettlement(s,1);
    const active=Boolean(activeDucklingVisit(s));
    if(active&&!previous)meetings++;
    if(active)assert.equal(s.santaVisit.startedAt,null);
    previous=active;
  }
  assert.ok(meetings>=3);
});

test('help is optional, idempotent, survives reload, and does not affect Gold or public visits',()=>{
  const s=found(), gold=s.gold, start=s.ducklingVisit.startedAt;
  assert.equal(helpDuckling(s,start-1),false);
  assert.equal(helpDuckling(s,start),true);
  assert.equal(helpDuckling(s,start),false);
  assert.equal(s.gold,gold);
  const reopened=decodeSettlement(JSON.stringify(s));
  assert.deepEqual(reopened.ducklingVisit,s.ducklingVisit);
  assert.equal(helpDuckling(reopened,start),false);
  const publicVisit=publicScene(reopened,{people:[]},true);
  assert.equal(Object.hasOwn(publicVisit,'ducklingVisit'),false);
  s.time+=24;advanceDucklingVisit(s);
  assert.equal(activeDucklingVisit(s),null);
  s.time=s.ducklingVisit.nextAt;
  s.santaVisit={nextAt:s.time+600,startedAt:null,claimedAt:null};
  advanceDucklingVisit(s);
  assert.ok(activeDucklingVisit(s));
  s.time=s.ducklingVisit.startedAt+103;
  assert.equal(helpDuckling(s,s.ducklingVisit.startedAt),false);
  advanceDucklingVisit(s);
  assert.equal(s.gold,gold);
});

test('duckling follows safe dry steps and finishes a real swim with its family, even when helped late',()=>{
  const s=found(), route=ducklingRoute(s),nav=makeNavigation(s.buildings,s.ownedPlots);
  assert.ok(route);
  const {startedAt}=s.ducklingVisit;
  const lonely=ducklingPose(route,s.ducklingVisit,startedAt+1);
  assert.ok(lonely.child.moving);
  assert.equal(lonely.family,null);
  s.time=startedAt+99;
  assert.equal(helpDuckling(s,startedAt),true);
  const visit=s.ducklingVisit;
  let reunited=false, dry=false, wet=false;
  for(let elapsed=0;elapsed<22;elapsed+=.12){
    const p=ducklingPose(route,visit,s.time+elapsed);
    if(!p.child.swim&&p.child.x>route.bank.x+.02){assert.ok(nav.clear(p.child));dry=true;}
    if(p.child.swim===1){assert.ok(Math.abs(p.child.x-riverAt(p.child.z))<riverHalfWidth(p.child.z));wet=true;}
    if(p.reunited){assert.equal(p.family.length,3);reunited=true;}
  }
  assert.ok(dry&&wet&&reunited);
  assert.ok(activeDucklingVisit({...s,time:s.time+22}));
});

test('an older or malformed duckling checkpoint opens without affecting other saved data',()=>{
  const s=found();
  for(const bad of [undefined,{nextAt:-1},{...s.ducklingVisit,helpedAt:s.time+1},{...s.ducklingVisit,startedAt:s.time+100}]){
    const reopened=decodeSettlement(JSON.stringify({...s,ducklingVisit:bad}));
    assert.equal(reopened.ducklingVisit,null);
    assert.equal(reopened.gold,s.gold);
    assert.deepEqual(reopened.buildings,s.buildings);
  }
});
