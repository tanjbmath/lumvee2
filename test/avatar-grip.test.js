import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {prepareAsset} from '../src/view/models.js';
import {bindAvatarGrip} from '../src/settlement/avatar-grip.js';

for(const [model,point,center,size] of [
  ['mug',[.281,.010,0],[.07,.04,0],.51],
  ['openJournal',[.405,-.297,-.005],[0,-.05,.10],.70],
  ['wardrobeLantern',[0,.817,0],[0,.42,0],.62],
]){
  test(`${model} grip stays on the animated socket through a swing and turn`,()=>{
    const world=new THREE.Group(),avatar=new THREE.Group(),skeleton=new THREE.Group(),hand=new THREE.Bone();
    world.add(avatar);avatar.add(skeleton);skeleton.scale.setScalar(.67);skeleton.add(hand);
    hand.position.set(.1,.3,-.3);
    const modelScene=new THREE.Group();
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(1.1,.9,.8));
    mesh.position.fromArray(center);modelScene.add(mesh);
    const asset=prepareAsset({scene:modelScene});
    const grip=bindAvatarGrip(avatar,hand,asset,model,size);
    const rawPoint=new THREE.Vector3(...point);
    for(const swing of [-.7,0,.7]){
      avatar.rotation.y=swing;
      hand.rotation.set(swing,-swing*.8,swing*.25);
      grip.update();
      const gripOrigin=hand.getWorldPosition(new THREE.Vector3());
      const anchor=grip.held.children[0].localToWorld(rawPoint.clone());
      assert.ok(anchor.distanceTo(gripOrigin)<1e-7,'the physical grip point follows the socket');
      const up=new THREE.Vector3(0,1,0).applyQuaternion(grip.held.getWorldQuaternion(new THREE.Quaternion()));
      assert.ok(up.y>.94,'the item must not flip as the arm swings');
    }
  });
}
test('empty hands never mounts a model',()=>{
  const hand=new THREE.Bone();
  assert.equal(bindAvatarGrip(new THREE.Group(),hand,null,null,0),null);
  assert.equal(hand.children.length,0);
});
