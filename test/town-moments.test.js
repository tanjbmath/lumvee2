import test from 'node:test';
import assert from 'node:assert/strict';
import {newSettlement,decodeSettlement,stepSettlement} from '../src/settlement/simulation.js';
import {makeNavigation} from '../src/settlement/layout.js';
import {tuning} from '../src/settlement/definitions.js';
import {activeSantaVisit} from '../src/settlement/santa-visit.js';
import {activeDucklingVisit} from '../src/settlement/duckling-visit.js';
import {advanceTownMoment,activeTownMoment,inviteTownMoment,townMoments,fiddlerClearing,fiddlerPose} from '../src/settlement/town-moments.js';
import {publicScene} from '../src/settlement/visit-protocol.js';

function developed(){
  const s=newSettlement();
  s.districts.industry.level=2;
  s.lessons.push({id:'first-upgrade',activity:'arithmetic-practice'});
  return s;
}
function found(){
  const s=developed();
  while(s.time<900&&activeTownMoment(s)==null)stepSettlement(s,.75);
  assert.equal(activeTownMoment(s)?.kind,'fiddler');
  return s;
}
test('new events alternate around existing visitors and the star begins only at local in-game night',()=>{
  const empty=newSettlement();
  advanceTownMoment(empty);
  assert.equal(empty.townMoment,null);
  const s=developed(),kinds=[];
  let last=null;
  while(s.time<3400){
    stepSettlement(s,.75);
    const m=activeTownMoment(s);
    if(!m)continue;
    assert.equal(activeSantaVisit(s),null);
    assert.equal(activeDucklingVisit(s),null);
    if(m.startedAt===last)continue;
    last=m.startedAt;kinds.push(m.kind);
    if(m.kind==='star'){
      const phase=(m.startedAt%tuning.dayLength)/tuning.dayLength;
      assert.ok(phase>=.63&&phase<=.74);
    }
  }
  assert.ok(kinds.length>=6);
  assert.ok(kinds.every((kind,i)=>kind===(i%2?'star':'fiddler')));
});
test('a late invitation gets the full scene; duplicate invite/reload cannot repeat or award Gold',()=>{
  const s=found(),m=activeTownMoment(s),gold=s.gold;
  assert.equal(inviteTownMoment(s,'star',m.startedAt),false);
  assert.equal(inviteTownMoment(s,'fiddler',m.startedAt+1),false);
  s.time=m.startedAt+townMoments.fiddler.window-.5;
  assert.ok(inviteTownMoment(s,'fiddler',m.startedAt));
  assert.equal(inviteTownMoment(s,'fiddler',m.startedAt),false);
  const reopened=decodeSettlement(JSON.stringify(s));
  assert.deepEqual(reopened.townMoment,s.townMoment);
  assert.equal(inviteTownMoment(reopened,'fiddler',m.startedAt),false);
  assert.equal(s.gold,gold);assert.equal(reopened.gold,gold);
  const publicVisit=publicScene(reopened,{people:[]},true);
  assert.equal(Object.hasOwn(publicVisit,'townMoment'),false);
  s.time+=townMoments.fiddler.scene-.01;
  assert.ok(activeTownMoment(s));
  s.time+=.02;
  advanceTownMoment(s);
  assert.equal(activeTownMoment(s),null);
  assert.equal(s.townMoment.ordinal,1);
});
test('missing an event costs nothing and invalid optional checkpoint values preserve regular saves',()=>{
  const s=found(),m=activeTownMoment(s),gold=s.gold;
  s.time=m.startedAt+townMoments.fiddler.window+.25;
  advanceTownMoment(s);
  assert.equal(s.gold,gold);assert.equal(s.townMoment.ordinal,1);
  for(const townMoment of [undefined,{ordinal:-1,nextAt:-9},{...m,invitedAt:s.time+1},{...m,ordinal:1.5}]){
    const reopened=decodeSettlement(JSON.stringify({...s,townMoment}));
    assert.equal(reopened.townMoment,null);
    assert.deepEqual(reopened.buildings,s.buildings);
  }
});
test('fiddler walks a dry, clear stage and stops at the same spot when invited',()=>{
  const s=found(),m=activeTownMoment(s),path=fiddlerClearing(s),nav=makeNavigation(s.buildings,s.ownedPlots,2.6);
  assert.ok(path);assert.ok(nav.lineClear(path.a,path.b));
  const t=m.startedAt+1;
  const pose=fiddlerPose(path,m,t);
  const stopped=fiddlerPose(path,{...m,invitedAt:t},t+2);
  assert.ok(pose.moving);assert.ok(nav.clear(pose));
  assert.equal(stopped.moving,false);
  assert.equal(stopped.x,pose.x);assert.equal(stopped.z,pose.z);
});
