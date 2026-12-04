import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import { spacePreviewLesson, finishPreviewJob, spaceSnapshot } from '../preview/space/fixture.js';
import { createCitizens } from '../src/settlement/citizens.js';
import { buildingName, spaceLandmark, spaceSite } from '../src/settlement/building-eras.js';
import { landmarkRoadClear, placementProblem } from '../src/settlement/layout.js';
import { districtSpaceProgress, spaceLandmarkProgress, townSpaceProgress } from '../src/settlement/progression.js';
import { decodeSettlement } from '../src/settlement/simulation.js';
import { spaceLandmarkChance, spaceLandmarkKinds, spaceLandmarks, spaceLandmarksByDistrict } from '../src/settlement/space-landmarks.js';
import { installSpaceBuilding } from '../src/settlement/space-art/models.js';
import { decodeScene, publicScene } from '../src/settlement/visit-protocol.js';
import { sectors } from '../src/settlement/definitions.js';

test('each district has two optional landmarks; difficulty and mastery improve the chance without requiring Hard',()=>{
  assert.equal(spaceLandmarkKinds.length,16);
  assert.equal(placementProblem({id:'test-cloud',kind:'cloudcatcher',sector:'environment',x:39.2,z:5.4,angle:0},[]),'Keep the landmark clear of the road.');
  assert.deepEqual(Object.keys(spaceLandmarksByDistrict).sort(),Object.keys(sectors).sort());
  for(const kinds of Object.values(spaceLandmarksByDistrict))assert.equal(kinds.length,2);
  const earlier=spaceSnapshot('modern');
  for(const sector of Object.keys(sectors))assert.deepEqual(spaceLandmarkProgress(earlier,sector),[]);
  for(const tier of [1,2]){
    const chance=(score,difficulty)=>spaceLandmarkChance({score,difficulty},tier);
    assert.ok(chance(30,'easy')>0 && chance(70,'easy')>chance(30,'easy'));
    assert.ok(chance(80,'hard')>chance(80,'medium') && chance(80,'medium')>chance(80,'easy'));
  }
  assert.ok(spaceLandmarkChance({score:85,difficulty:'medium'},2)<spaceLandmarkChance({score:85,difficulty:'medium'},1));
});

test('a fully developed Space town can build all 16 with ordinary Easy quizzes, preserving usual routes and save/visit formats',()=>{
  const state=spaceSnapshot('landmarks');
  const ordinary=state.buildings.filter(spaceSite), rare=state.buildings.filter(spaceLandmark);
  assert.equal(ordinary.length,48);
  assert.equal(rare.length,16);
  assert.equal(townSpaceProgress(state).goals[0].current,48);
  for(const p of rare){
    assert.equal(placementProblem(p,state.buildings,state.ownedPlots),'',p.kind);
    assert.ok(landmarkRoadClear(p,state.ownedPlots),p.kind);
    assert.equal(buildingName(p),spaceLandmarks[p.kind].name);
  }
  for(const sector of Object.keys(sectors)){
    assert.deepEqual(spaceLandmarkProgress(state,sector),[]);
    assert.equal(districtSpaceProgress(state,sector).converted,ordinary.filter(p=>p.sector===sector).length);
  }
  const visit=decodeScene(publicScene(state,createCitizens(state,()=>.31),true));
  assert.equal(visit?.state.buildings.filter(spaceLandmark).length,16);
  const invalid=structuredClone(state);
  invalid.buildings.find(spaceLandmark).era='modern';
  assert.throws(()=>decodeSettlement(JSON.stringify(invalid)),/Invalid/);
  const duplicate=structuredClone(state);
  duplicate.buildings.push({...duplicate.buildings.find(spaceLandmark),id:'extra-landmark'});
  assert.throws(()=>decodeSettlement(JSON.stringify(duplicate)),/Invalid/);
});

test('pending rare projects survive reload unrevealed, do not duplicate, and permit a normal next project',()=>{
  const s=spaceSnapshot();
  for(let i=0;i<3;i++){
    const candidate=spacePreviewLesson(s,'education');
    assert.ok(candidate?.pose);
    if(!spaceLandmark(candidate.pose)){finishPreviewJob(s,candidate);continue;}
    assert.ok(!candidate.upgrade);
    assert.equal(s.buildings.some(p=>p.kind===candidate.pose.kind),false);
    const restored=decodeSettlement(JSON.stringify(s));
    assert.equal(restored.jobs[0].pose.kind,candidate.pose.kind);
    assert.equal(spacePreviewLesson(restored,'education'),null);
    finishPreviewJob(restored,restored.jobs[0]);
    const next=spacePreviewLesson(restored,'education');
    assert.notEqual(next?.pose.kind,candidate.pose.kind);
    return;
  }
  assert.fail('Mature district should have found a rare landmark without a lucky roll.');
});

test('all 16 landmark models are distinct, grounded, and fit their collision bounds throughout motion',()=>{
  const shapes=new Set();
  for(const [kind,spec] of Object.entries(spaceLandmarks)){
    const group=new T.Group();
    const animate=installSpaceBuilding({kind,sector:spec.sector},group);
    assert.equal(typeof animate,'function',kind);
    const parts=[];
    group.traverse(o=>{if(o.isMesh)parts.push(o.geometry.getAttribute('position').count);});
    assert.ok(parts.length>=2&&parts.length<=4,kind);
    assert.ok(parts.reduce((a,b)=>a+b,0)<24_000,kind);
    const initial=group.children[0].children.map(o=>o.rotation.toArray().slice(0,3));
    for(let i=0;i<14;i++){
      animate(.4);
      const {min,max}=new T.Box3().setFromObject(group,true);
      assert.ok(min.y>=-.08 && min.y<.03 && max.y>.4,kind);
      assert.ok(Math.max(Math.abs(min.x),Math.abs(max.x))<spec.width/2&&Math.max(Math.abs(min.z),Math.abs(max.z))<spec.depth/2,kind);
    }
    assert.notDeepEqual(group.children[0].children.map(o=>o.rotation.toArray().slice(0,3)),initial);
    shapes.add(parts.join(','));
  }
  assert.equal(shapes.size,16);
});
