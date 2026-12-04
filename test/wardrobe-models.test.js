import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {makeNovelHat,makeFieldApron,makeLantern} from '../src/settlement/wardrobe-models.js';
import {avatarGoods,chooseAvatarGood,avatarLook} from '../src/settlement/avatar-profile.js';
import {newSettlement,decodeSettlement} from '../src/settlement/simulation.js';

test('original wardrobe pieces use fitted lightweight mesh geometry',()=>{
  const hats=['mushroom','ducky','teacup','soup'].map(makeNovelHat);
  const parts=[...hats,makeFieldApron(),makeLantern().scene];
  for(const part of parts){
    assert.ok(part.children.length>5);
    let triangles=0;
    part.traverse(mesh=>{
      if(!mesh.isMesh)return;
      assert.equal(mesh.userData.avatarGeometry,true);
      triangles+=(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3;
    });
    assert.ok(triangles<6500,`${part.name} should stay mobile-friendly: ${triangles}`);
  }
  const sizes=hats.map(hat=>new THREE.Box3().setFromObject(hat).getSize(new THREE.Vector3()).toArray().map(x=>x.toFixed(2)).join('/'));
  assert.equal(new Set(sizes).size,4);
  assert.equal(makeNovelHat('unknown'),null);
});

test('new gear mixes with existing unlocked looks and stays equipped across reload',()=>{
  const state=newSettlement();state.gold=50000;
  const ids=['moonpoint-hat','duck-cap','field-apron','petal-mantle','copper-waylamp','sunburst'];
  for(const id of ids)assert.equal(chooseAvatarGood(state,id).price,avatarGoods[id].price);
  const restored=decodeSettlement(JSON.stringify(state));
  assert.equal(avatarLook(restored.avatar).headwear,'duck-cap');
  assert.equal(avatarLook(restored.avatar).handheld,'copper-waylamp');
  assert.equal(chooseAvatarGood(restored,'moonpoint-hat').price,0);
});
