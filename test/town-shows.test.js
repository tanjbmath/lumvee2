import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {townShowFixture} from '../preview/town-shows/fixture.js';
import {decodeSettlement,newSettlement,stepSettlement} from '../src/settlement/simulation.js';
import {advanceTownEventCycle} from '../src/settlement/town-event-cycle.js';
import {activeSantaVisit,startSantaVisit} from '../src/settlement/santa-visit.js';
import {activeDucklingVisit} from '../src/settlement/duckling-visit.js';
import {activeTownMoment} from '../src/settlement/town-moments.js';
import {activeModernTownEvent} from '../src/settlement/modern-town-events.js';
import {publicScene} from '../src/settlement/visit-protocol.js';
import {showEras,showPools,townShows} from '../src/settlement/town-show-catalog.js';
import {activeTownShow,restoreTownShow,showGroundClear,stageTownShow,tryTownShow,showDuration} from '../src/settlement/town-shows.js';
import {createTownShowVisual} from '../src/settlement/town-show-art.js';

test('120 unique events: twenty shared in every era, and twenty local to each exact era',()=>{
  assert.equal(Object.keys(townShows).length,120);
  assert.ok(Object.values(showPools).every(pool=>pool.length===20));
  for(const era of showEras){
    const state=townShowFixture(era);
    for(const spec of Object.values(townShows)){
      const event=stageTownShow(state,spec.id);
      if(spec.era!==era&&spec.era!=='shared')assert.equal(event,null,spec.id);
      else{
        assert.equal(event?.era,era,spec.id);
        assert.ok(showGroundClear(state,event),spec.id);
      }
    }
  }
});

test('a district keeps its own era; an upgrade still under construction cannot unlock a local event',()=>{
  const state=townShowFixture('space');
  const anchor=state.buildings.find(p=>p.kind==='camp');
  anchor.era='modern';
  state.jobs.push({upgrade:true,pose:{...anchor,era:'space'}});
  assert.ok(stageTownShow(state,'pop-up-splash-pad'));
  assert.equal(stageTownShow(state,'starlight-walk'),null);
  anchor.era='space';
  assert.ok(stageTownShow(state,'starlight-walk'));
  assert.equal(stageTownShow(state,'pop-up-splash-pad'),null);
});

test('one natural show without tapping, no overlap or treasury/discovery change',()=>{
  const state=townShowFixture('modern');
  state.districts.industry.level=2;state.lessons.push({id:'demo',activity:'arithmetic-practice'});
  advanceTownEventCycle(state,()=>.218);
  const seed=state.townEventCycle.seed, seen=new Set(), originalGold=state.gold, discoveries=state.discoveries.slice();
  for(let i=0;i<1600;i++){
    state.time+=1;
    advanceTownEventCycle(state);
    const show=activeTownShow(state);
    if(!show)continue;
    seen.add(show.id);
    assert.equal(state.townEventCycle.seed,seed);
    assert.ok(!activeSantaVisit(state)&&!activeDucklingVisit(state)&&!activeTownMoment(state)&&!activeModernTownEvent(state));
  }
  assert.ok(seen.size>=2);
  assert.equal(state.gold,originalGold);
  assert.deepEqual(state.discoveries,discoveries);
  const fresh=newSettlement(); advanceTownEventCycle(fresh);
  assert.equal(fresh.townShow,null);
  const paused=state.time;
  stepSettlement(state,0);
  assert.equal(state.time,paused);
});

test('a saved shuffled pool avoids repeats, and an occupied legacy slot is left alone',()=>{
  const state=townShowFixture('forest');
  const perPool={forest:new Set(),shared:new Set()};
  for(let serial=0;serial<210;serial+=2){
    state.time+=200;
    tryTownShow(state,{seed:222,serial,nextAt:state.time+40},200,false);
    const event=activeTownShow(state);
    if(!event)continue;
    const pool=perPool[townShows[event.id].era];
    if(pool.size===20)pool.clear();
    assert.ok(!pool.has(event.id));
    pool.add(event.id);
  }
  assert.ok(Object.values(perPool).every(pool=>pool.size>0));
  const before=structuredClone(state.townShow);
  state.time+=200;startSantaVisit(state);
  state.townEventCycle={seed:222,serial:218,nextAt:state.time+38};
  advanceTownEventCycle(state);
  assert.deepEqual(state.townShow,before);
});

test('active scenes and no-repeat state survive reload, ignore malformed metadata, and stay private',()=>{
  const state=townShowFixture('space');
  const event=stageTownShow(state,'rover-graduation');
  state.townShow={serial:2,event,seen:{space:[event.id]},recent:[event.id]};
  const copy=decodeSettlement(JSON.stringify(state));
  assert.deepEqual(activeTownShow(copy),event);
  assert.deepEqual(copy.townShow.seen.space,[event.id]);
  assert.ok(!Object.hasOwn(publicScene(copy,{people:[]},true),'townShow'));
  copy.time+=showDuration;
  assert.equal(activeTownShow(copy),null);
  assert.equal(restoreTownShow({...state.townShow,event:{...event,x:999}},state.time).event,null);
  const different=decodeSettlement(JSON.stringify(state));
  different.buildings.find(p=>p.id===event.siteId).x+=.02;
  assert.equal(activeTownShow(different),null);
});

test('all 120 scenes build bounded animated geometry, respect reduced motion and release their meshes',()=>{
  const marker=()=>({visible(){},draw(){},dispose(){}});
  for(const spec of Object.values(townShows)){
    const scene=new THREE.Scene();
    const event={id:spec.id,era:spec.era==='shared'?'forest':spec.era,x:0,z:0};
    const visual=createTownShowVisual(scene,event,()=>0,marker);
    const inspect=()=>{
      const position=[];let meshes=0,triangles=0;
      scene.updateMatrixWorld(true);
      scene.traverse(m=>{
        if(!m.isMesh)return;
        meshes++;triangles+=m.geometry.attributes.position.count/3;
        assert.ok(m.matrixWorld.elements.every(Number.isFinite),spec.id);
        position.push(...m.matrixWorld.elements);
      });
      assert.ok(meshes>=2&&meshes<=15,spec.id+': '+meshes);
      assert.ok(triangles>0&&triangles<=15_000,spec.id+': '+triangles);
      return position;
    };
    visual.draw(5,false,true);const first=inspect();
    visual.draw(8,false,true);assert.notDeepEqual(inspect(),first,spec.id);
    visual.draw(5,true,true);const still=inspect();
    visual.draw(9,true,true);assert.deepEqual(inspect(),still,spec.id);
    visual.dispose();assert.equal(scene.children.length,0,spec.id);
  }
});
