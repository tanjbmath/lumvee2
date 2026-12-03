import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {shootingStarFact,shootingStarFacts} from '../src/settlement/shooting-star-facts.js';
import {createShootingStarVisual,shootingStarSeconds} from '../src/settlement/shooting-star-visual.js';

const anchor={x:12,z:-33.5};

test('the meteor is a temporary inexpensive effect, with no particles or lighting to dispose',()=>{
  const scene=new THREE.Scene();
  const star=createShootingStarVisual(scene,anchor);
  assert.equal(scene.children.length,1);
  const [mesh]=scene.children;
  assert.equal(mesh.geometry.index.count,6);
  assert.equal(mesh.material.depthWrite,false);
  assert.equal(mesh.visible,false);

  star.draw(1);
  const {trailEnd}=mesh.material.uniforms;
  const earlyX=trailEnd.value.x;
  star.draw(2.1);
  assert.ok(trailEnd.value.x > earlyX);
  assert.ok(trailEnd.value.y>10);
  assert.equal(mesh.visible,true);
  star.draw(shootingStarSeconds);
  assert.equal(mesh.visible,false);
  let disposed=0;
  mesh.material.addEventListener('dispose',()=>disposed++);
  mesh.geometry.addEventListener('dispose',()=>disposed++);
  star.dispose();
  assert.equal(scene.children.length,0);
  assert.equal(disposed,2);
});

test('reduced motion keeps the meteor still and eases its visibility',()=>{
  const scene=new THREE.Scene(),star=createShootingStarVisual(scene,anchor);
  const [mesh]=scene.children,{trailEnd,trailStart,fade}=mesh.material.uniforms;
  star.draw(.8,true);
  const head=trailEnd.value.clone(),tail=trailStart.value.clone(),full=fade.value;
  star.draw(2.5,true);
  assert.ok(trailEnd.value.equals(head)&&trailStart.value.equals(tail));
  star.draw(3.4,true);
  assert.ok(fade.value>0&&fade.value<full);
  star.draw(NaN,true);
  assert.equal(mesh.visible,false);
  star.dispose();
});

test('the Owlcrest view frames the meteor at the mobile and desktop detail zoom',()=>{
  const scene=new THREE.Scene(),star=createShootingStarVisual(scene,anchor);
  const [mesh]=scene.children,{trailEnd,trailStart}=mesh.material.uniforms;
  for(const [aspect,span,defaultSpan,minWidth] of [[412/880,23,39,41],[16/9,26,41,38]]){
    const halfHeight=Math.max(span,minWidth/aspect*span/defaultSpan)/2;
    const halfWidth=aspect*halfHeight;
    const camera=new THREE.OrthographicCamera(-halfWidth,halfWidth,halfHeight,-halfHeight,.1,200);
    const yaw=.18,pitch=.77;
    const target=new THREE.Vector3(anchor.x,0,anchor.z);
    camera.position.copy(target).add(new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(68));
    camera.lookAt(target);
    camera.updateMatrixWorld();
    for(const age of [.75,1.65,2.5,3.2]){
      star.draw(age);
      for(const endpoint of [trailStart.value,trailEnd.value]){
        const {x,y}=endpoint.clone().project(camera);
        assert.ok(Math.abs(x)<.85 && y>0 && y<.93);
      }
    }
  }
  star.dispose();
});

test('three standalone meteor facts have matching Malay and Chinese translations and NASA references',()=>{
  assert.equal(shootingStarFacts.length,3);
  assert.strictEqual(shootingStarFact(-1),shootingStarFacts[0]);
  assert.strictEqual(shootingStarFact(3,'en'),shootingStarFacts[0]);
  assert.strictEqual(shootingStarFact(0,'mixed'),shootingStarFacts[0]);
  for(const [index,fact] of shootingStarFacts.entries()){
    assert.equal(new URL(fact.source).hostname,'science.nasa.gov');
    for(const language of ['ms','zh']){
      const translated=shootingStarFact(index,language);
      assert.notEqual(translated.title,fact.title);
      assert.notEqual(translated.text,fact.text);
      assert.equal(translated.source,fact.source);
    }
  }
});
