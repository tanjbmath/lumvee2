import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {snapshot} from '../preview/modern/fixture.js';
import {decodeSettlement,stepSettlement} from '../src/settlement/simulation.js';
import {advanceTownEventCycle,townEventKind} from '../src/settlement/town-event-cycle.js';
import {activeSantaVisit,startSantaVisit} from '../src/settlement/santa-visit.js';
import {activeTownMoment} from '../src/settlement/town-moments.js';
import {publicScene} from '../src/settlement/visit-protocol.js';
import {makeNavigation} from '../src/settlement/layout.js';
import {activeModernTownEvent,modernEventDuration,modernEventKinds,modernTownEvents,stageModernTownEvent} from '../src/settlement/modern-town-events.js';
import {createModernTownEventVisual} from '../src/settlement/modern-town-event-visual.js';

function gapSetup(era='modern',serial=1){
  const s=snapshot(era);
  s.time=68;
  s.townMoment=s.santaVisit=s.ducklingVisit=s.modernTownEvent=null;
  s.townEventCycle={seed:100,serial,nextAt:100};
  return s;
}

test('Modern events begin naturally through live ticking; they never replace the original shuffled event',()=>{
  const state=gapSetup(), before=structuredClone(state.townEventCycle);
  const gold=state.gold,rewardCount=state.discoveries.length;
  stepSettlement(state,.1);
  assert.deepEqual(state.townEventCycle,before);
  const first=activeModernTownEvent(state);
  assert.equal(first.kind,'pollinators');
  assert.equal(state.gold,gold);
  assert.equal(state.discoveries.length,rewardCount);
  state.time=first.startedAt+modernEventDuration;
  assert.equal(activeModernTownEvent(state),null);
  state.time=100;advanceTownEventCycle(state);
  assert.equal(state.townEventCycle.serial,before.serial+1);
  const kind=townEventKind(before.seed,before.serial);
  assert.equal(kind,'star');
  assert.equal(activeTownMoment(state).kind,kind);
});

test('a mature Modern district is required; a live legacy encounter reserves its slot',()=>{
  const old=gapSetup('industrial'), even=gapSetup('modern',2), busy=gapSetup();
  startSantaVisit(busy);
  for(const s of [old,even,busy]){
    const plan=structuredClone(s.townEventCycle);
    advanceTownEventCycle(s);
    assert.equal(activeModernTownEvent(s),null);
    assert.deepEqual(s.townEventCycle,plan);
  }
  assert.ok(activeSantaVisit(busy));
});

test('completed anchors unlock reachable spots for all three independent visual shows',()=>{
  const s=snapshot('modern');
  for(const kind of modernEventKinds){
    const event=stageModernTownEvent(s,kind);
    assert.ok(event,kind);
    assert.equal(activeModernTownEvent(s).kind,kind);
    assert.equal(modernTownEvents[kind].site,s.buildings.find(p=>p.id===event.siteId).kind);
    assert.equal(makeNavigation(s.buildings,s.ownedPlots,modernTownEvents[kind].radius).clear(event),true);
  }
});

test('the checkpoint survives reload without replaying a finished gap or leaking into a visit',()=>{
  const old=gapSetup();
  advanceTownEventCycle(old);
  const state=decodeSettlement(JSON.stringify(old)), event=state.modernTownEvent;
  assert.deepEqual(event,old.modernTownEvent);
  assert.ok(!Object.hasOwn(publicScene(state,{people:[]},true),'modernTownEvent'));
  state.time=event.startedAt+.2;
  const anchor=state.buildings.find(p=>p.id===event.siteId);
  anchor.x+=.1;
  assert.equal(activeModernTownEvent(state),null);
  state.time=event.startedAt+modernEventDuration+1;
  state.townEventCycle.nextAt=state.time+35;
  advanceTownEventCycle(state);
  assert.equal(state.modernTownEvent.startedAt,event.startedAt);
  const invalid=decodeSettlement(JSON.stringify({...old,modernTownEvent:{...event,x:1e6}}));
  assert.equal(invalid.modernTownEvent,null);
  assert.deepEqual(invalid.buildings,old.buildings);
});

test('all event art has unique silhouettes, bounded draws and disposes its scene objects',()=>{
  const s=snapshot('modern');
  const scene=new THREE.Scene(), sign=new Set();
  for(const kind of modernEventKinds){
    const e=stageModernTownEvent(s,kind);
    const visual=createModernTownEventVisual(scene,e,()=>0);
    visual.draw(6.8,false);
    const box=new THREE.Box3().setFromObject(scene);
    let draw=0,triangles=0;
    scene.traverse(node=>{
      if(node.geometry){
        draw++;
        assert.ok(node.geometry.attributes.position.array.every(Number.isFinite));
        if(node.isMesh)triangles+=(node.geometry.index?.count??node.geometry.attributes.position.count)/3;
      }
    });
    assert.ok(draw>1&&draw<30,kind+': '+draw);
    assert.ok(triangles>20&&triangles<14_000,kind+': '+triangles);
    sign.add(JSON.stringify([draw,Math.round(box.max.y*100)]));
    visual.draw(8,true);
    visual.dispose();
    assert.equal(scene.children.length,0);
  }
  assert.equal(sign.size,3);
});
