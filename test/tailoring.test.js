import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {dressTailoring,isTailoredTop,isTailoredBottom,tailorMesh} from '../src/settlement/tailoring.js';
import {avatarDefaults,avatarGoods,avatarLook,chooseAvatarGood,readAvatarLook} from '../src/settlement/avatar-profile.js';
import {newSettlement,decodeSettlement} from '../src/settlement/simulation.js';

const tops=['parcel-post-jacket','moonwatch-poncho','parade-waistcoat'];
const bottoms=['puddle-waders','patch-pocket-shorts','trail-guard-trousers'];
test('all six new clothes are actual wearable shapes with independent slots',()=>{
  assert.ok(tops.every(id=>isTailoredTop(avatarGoods[id].shape)));
  assert.ok(bottoms.every(id=>isTailoredBottom(avatarGoods[id].shape)));
  assert.equal(new Set(tops.concat(bottoms).map(id=>avatarGoods[id].shape)).size,6);
  for(const [i,id] of tops.entries()){
    const state=newSettlement();state.gold=50_000;
    const bottom=bottoms[i],total=avatarGoods[id].price+avatarGoods[bottom].price;
    assert.equal(chooseAvatarGood(state,id).purchased,true);
    assert.equal(chooseAvatarGood(state,bottom).purchased,true);
    assert.equal(state.gold,50_000-total);
    const restored=decodeSettlement(JSON.stringify(state));
    assert.equal(chooseAvatarGood(restored,id).price,0);
    const expected={...avatarDefaults,outfit:id,bottom};
    assert.deepEqual(avatarLook(restored.avatar),expected);
    assert.deepEqual(readAvatarLook(expected),expected);
  }
});

test('tailored leg silhouettes clone the shared mesh and retain its skinning',()=>{
  const base=new THREE.BoxGeometry(.23,.52,.32,3,4,2);
  base.translate(.171,.26,.02);
  base.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(new Uint16Array(base.attributes.position.count*4),4));
  const originals=Array.from(base.attributes.position.array);
  const fitted=bottoms.map(id=>{
    const m=new THREE.Mesh(base);m.name='Mage_LegLeft';
    tailorMesh(m,null,avatarGoods[id].shape);
    assert.notEqual(m.geometry,base);
    assert.deepEqual(m.geometry.attributes.skinIndex.array,base.attributes.skinIndex.array);
    assert.equal(m.material.vertexColors,true);
    return Array.from(m.geometry.attributes.position.array);
  });
  assert.equal(new Set(fitted.map(v=>v.join())).size,3);
  assert.deepEqual(Array.from(base.attributes.position.array),originals);
});

test('raised details remain attached to the intended bones with a small triangle budget',()=>{
  for(const [i,top] of tops.entries()){
    const model=new THREE.Group(),rig=new THREE.Group();
    rig.name='Rig';model.add(rig);
    for(const name of ['chest','upperlegl','upperlegr','lowerlegl','lowerlegr']){
      const bone=new THREE.Bone();bone.name=name;rig.add(bone);
    }
    const parts=dressTailoring(model,avatarGoods[top].shape,avatarGoods[bottoms[i]].shape);
    assert.equal(parts.length,i===2?5:3);
    let triangles=0;
    for(const part of parts){
      assert.ok(part.parent.isBone);
      assert.match(part.parent.name,part.name.includes(avatarGoods[top].shape)?/^chest$/:/^(upper|lower)leg[lr]$/);
      const before=part.getWorldPosition(new THREE.Vector3());
      part.parent.position.y+=.25;
      assert.ok(Math.abs(part.getWorldPosition(new THREE.Vector3()).y-before.y-.25)<1e-6);
      part.traverse(m=>{if(m.isMesh)triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;});
    }
    assert.ok(triangles>500&&triangles<6500);
  }
});

test('Moonwatch uses continuous folded cloth around the shoulders',()=>{
  const model=new THREE.Group(),rig=new THREE.Group(),chest=new THREE.Bone();
  rig.name='Rig';chest.name='chest';model.add(rig);rig.add(chest);
  const [poncho]=dressTailoring(model,'moon-poncho',null);
  const cloth=poncho.getObjectByName('Woven poncho shell');
  const pos=cloth.geometry.getAttribute('position');
  const ys=[],zs=[];
  for(let i=0;i<pos.count;i++){ys.push(pos.getY(i));zs.push(pos.getZ(i));}
  assert.ok(Math.min(...zs)<-.3&&Math.max(...zs)>.3,'wrap the chest front and back');
  assert.ok(Math.max(...ys)-Math.min(...ys)>.5,'drapes down to a pointed hem');
  assert.equal(cloth.material.roughness,1);
  assert.equal(poncho.parent,chest);
});
