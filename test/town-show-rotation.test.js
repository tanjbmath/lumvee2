import test from 'node:test';
import assert from 'node:assert/strict';
import {fullReserveTown} from '../preview/reserves/full-town.js';
import {townShowFixture} from '../preview/town-shows/fixture.js';
import {showPools,townShows} from '../src/settlement/town-show-catalog.js';
import {activeTownShow,restoreTownShow,showGroundClear,stageTownShow,tryTownShow} from '../src/settlement/town-shows.js';

const candidateIds=(state,era)=>[...showPools.shared,...showPools[era]]
  .filter(s=>stageTownShow(state,s.id,13)).map(s=>s.id);
function attempt(state,serial){
  state.time+=220;
  tryTownShow(state,{seed:222,serial,nextAt:state.time+45},200,false);
  return activeTownShow(state);
}

test('a full Space town visits all 36 viable scenes before replaying, then keeps showing them',()=>{
  const state=fullReserveTown(true),eligible=candidateIds(state,'space');
  assert.equal(eligible.length,36);
  const events=[],late=[];
  for(let serial=0;serial<180;serial+=2){
    const event=attempt(state,serial);
    if(!event)continue;
    if(events.length<eligible.length)assert.ok(!events.includes(event.id),event.id);
    assert.ok(!events.slice(-5).includes(event.id),event.id);
    assert.ok(showGroundClear(state,event));
    events.push(event.id);
    if(serial>=120)late.push(event.id);
  }
  assert.deepEqual(new Set(events),new Set(eligible));
  assert.ok(late.length>=15,'the last 30 slots used to produce zero scenes');
  assert.equal(state.buildings.length,72);
});

test('a blocked show stays unseen and gains priority when its district has room again',()=>{
  const dense=fullReserveTown(true);
  const eligible=candidateIds(dense,'space');
  const seen=Object.fromEntries(['shared','space'].map(pool=>[pool,eligible.filter(id=>townShows[id].era===pool)]));
  const moreRoom=townShowFixture('space');
  const newIds=candidateIds(moreRoom,'space').filter(id=>!eligible.includes(id));
  assert.equal(newIds.length,4);
  moreRoom.townShow=restoreTownShow({serial:70,seen,recent:eligible.slice(-5)},moreRoom.time);
  const next=[];
  for(let serial=72;serial<100&&next.length<newIds.length;serial+=2){
    const event=attempt(moreRoom,serial);
    if(event)next.push(event.id);
  }
  assert.deepEqual(new Set(next),new Set(newIds));
});

test('tiny venue pools leave a quiet slot and replay the least recently shown viable scene',()=>{
  const state=townShowFixture('forest');
  state.buildings=state.buildings.filter(p=>p.sector==='healthcare');
  const viable=candidateIds(state,'forest');
  assert.ok(viable.length>1&&viable.length<=5);
  const seen=Object.fromEntries(['shared','forest'].map(pool=>[pool,viable.filter(id=>townShows[id].era===pool)]));
  const recent=viable.slice().reverse();
  state.townShow=restoreTownShow({serial:20,seen,recent},state.time);
  assert.equal(state.townShow.lastShownSerial,20);
  assert.equal(attempt(state,22),null);
  assert.equal(state.townShow.lastShownSerial,20);
  state.townShow=restoreTownShow(state.townShow,state.time);
  let replay;
  for(let serial=24;serial<=44&&!replay;serial+=2)replay=attempt(state,serial);
  assert.equal(replay?.id,viable[0]);
  assert.equal(new Set(state.townShow.recent).size,recent.length);
  assert.equal(attempt(state,state.townShow.lastShownSerial+2),null);
});

test('no safe venue keeps the slot quiet without losing history or inventing a scene',()=>{
  const state=townShowFixture('forest');
  state.buildings=[];
  state.townShow={serial:4,lastShownSerial:2,seen:{forest:['firefly-hollow']},recent:['firefly-hollow'],event:null};
  for(let i=6;i<=24;i+=2)assert.equal(attempt(state,i),null);
  assert.deepEqual(state.townShow.seen.forest,['firefly-hollow']);
  assert.equal(state.townShow.lastShownSerial,2);
});
