import test from 'node:test';
import assert from 'node:assert/strict';
import {newSettlement,decodeSettlement} from '../src/settlement/simulation.js';
import {activeSantaVisit,startSantaVisit} from '../src/settlement/santa-visit.js';
import {activeDucklingVisit} from '../src/settlement/duckling-visit.js';
import {activeTownMoment,inviteTownMoment} from '../src/settlement/town-moments.js';
import {advanceTownEventCycle,townEventKind,fiddlerLeadIn,meteorFlights} from '../src/settlement/town-event-cycle.js';
import {publicScene} from '../src/settlement/visit-protocol.js';

function developed(){
  const s=newSettlement();
  s.lessons.push({id:'lesson',activity:'arithmetic-practice'});s.districts.industry.level=2;
  return s;
}
const expected=['duckling','fiddler','santa','star'];
const active=s=>[activeSantaVisit(s)&&'santa',activeDucklingVisit(s)&&'duckling',activeTownMoment(s)?.kind].filter(Boolean);
function setNext(s,kind){
  const seed=1234,serial=[0,1,2,3].find(i=>townEventKind(seed,i)===kind);
  s.townEventCycle={seed,serial,nextAt:s.time};
}

test('the first natural event is gated behind a completed district upgrade, then timing varies',()=>{
  const s=newSettlement();advanceTownEventCycle(s);
  assert.equal(s.townEventCycle,null);
  s.lessons.push({id:'lesson',activity:'arithmetic-practice'});advanceTownEventCycle(s);
  assert.equal(s.townEventCycle,null);
  s.districts.industry.level=2;
  advanceTownEventCycle(s,()=>.21);
  assert.ok(s.townEventCycle.nextAt>=75&&s.townEventCycle.nextAt<=125);
  assert.deepEqual(active(s),[]);
  s.time=326;advanceTownEventCycle(s);
  if(s.townEventCycle.serial===0){s.time=s.townEventCycle.nextAt+.01;advanceTownEventCycle(s);}
  assert.equal(active(s).length,1);assert.equal(s.townEventCycle.serial,1);
});

test('saved shuffled sets include all four events with no duplicates at the boundary',()=>{
  for(const seed of [0,1,123456,0xffffffff]){
    const rolls=[];
    for(let i=0;i<400;i++)rolls.push(townEventKind(seed,i));
    for(let i=0;i<rolls.length;i+=4)assert.deepEqual(rolls.slice(i,i+4).sort(),expected);
    for(let i=1;i<rolls.length;i++)assert.notEqual(rolls[i-1],rolls[i]);
  }
});

test('one natural cycle is varied, private, free, and saves its place without stacking encounters',()=>{
  let s=developed();s.gold=7000;advanceTownEventCycle(s,()=>.67);
  s.time=s.townEventCycle.nextAt;
  for(let i=0;i<4;i++){
    const serial=s.townEventCycle.serial, want=townEventKind(s.townEventCycle.seed,serial);
    advanceTownEventCycle(s);
    if(s.townEventCycle.serial===serial){s.time=s.townEventCycle.nextAt+.01;advanceTownEventCycle(s);}
    assert.deepEqual(active(s),[want]);
    assert.equal(s.townEventCycle.serial,serial+1);
    const reopened=decodeSettlement(JSON.stringify(s));
    assert.deepEqual(reopened.townEventCycle,s.townEventCycle);
    reopened.time+=.01;advanceTownEventCycle(reopened);
    assert.deepEqual(active(reopened),[want]);
    assert.equal(reopened.townEventCycle.serial,serial+1);
    assert.equal(reopened.gold,7000);
    assert.equal(Object.hasOwn(publicScene(reopened,{people:[]},true),'townEventCycle'),false);
    s=reopened;s.time=s.townEventCycle.nextAt;
  }
});

test('Owlcrest waits for night, and opening a Sky Note neither creates nor ends the meteor',()=>{
  const s=developed();s.time=160;setNext(s,'star');
  advanceTownEventCycle(s);
  assert.deepEqual(active(s),[]);
  const reopened=decodeSettlement(JSON.stringify(s)),skyAt=reopened.townEventCycle.nextAt;
  assert.ok(Math.abs(skyAt-244.5)<1e-6);
  reopened.time=skyAt-.01;advanceTownEventCycle(reopened);
  assert.deepEqual(active(reopened),[]);
  reopened.time=skyAt;advanceTownEventCycle(reopened);
  const encounter=activeTownMoment(reopened);
  assert.equal(encounter.kind,'star');assert.equal(encounter.invitedAt,null);
  assert.ok(meteorFlights[0]>0&&meteorFlights.at(-1)<32-3.6);
  assert.ok(inviteTownMoment(reopened,'star',encounter.startedAt));
  reopened.time+=11;
  assert.equal(activeTownMoment(reopened).kind,'star');
});

test('the fiddler starts to perform after walking in, with no player interaction',()=>{
  const s=developed();s.time=300;setNext(s,'fiddler');
  advanceTownEventCycle(s);
  assert.equal(activeTownMoment(s).invitedAt,null);
  s.time+=fiddlerLeadIn-.01;advanceTownEventCycle(s);
  assert.equal(activeTownMoment(s).invitedAt,null);
  s.time+=.02;advanceTownEventCycle(s);
  const playing=activeTownMoment(s);
  assert.equal(playing.invitedAt,s.time);
  assert.equal(inviteTownMoment(s,'fiddler',playing.startedAt),false);
});

test('an old visit can finish; invalid cycle data does not invalidate the town',()=>{
  const s=developed();startSantaVisit(s);
  setNext(s,'duckling');
  s.time=80;advanceTownEventCycle(s);assert.deepEqual(active(s),['santa']);
  s.time=120;advanceTownEventCycle(s);assert.deepEqual(active(s),['duckling']);
  const wrong=decodeSettlement(JSON.stringify({...s,townEventCycle:{seed:-1}}));
  assert.equal(wrong.townEventCycle,null);
  assert.deepEqual(wrong.buildings,s.buildings);
});
