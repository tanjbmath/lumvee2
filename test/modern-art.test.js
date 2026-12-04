import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Box3, Group, Vector3} from 'three';
import {installModernDistrict} from '../src/settlement/modern-district-view.js';
import {modernWorkStation} from '../src/settlement/modern-work.js';

const sites = {
  workshop:'industry', cabin:'residential', field:'agriculture', secondField:'agriculture',
  farmWell:'agriculture', school:'education', camp:'entertainment', tradeStall:'commerce',
  nursery:'environment', clinic:'healthcare',
};

test('every approved Modern site draws finite, modest, disposable geometry and a reachable station', () => {
  for (const [kind, sector] of Object.entries(sites)) {
    const pose={id:'test',kind,sector,era:'modern',x:7,z:11,angle:.73};
    const group=new Group();
    group.position.set(pose.x,0,pose.z);
    group.rotation.y=pose.angle;
    const animate=installModernDistrict(pose,group);
    assert.equal(typeof animate,'function',kind);
    let meshes=0;
    group.traverse(node=>{
      if (!node.isMesh) return;
      meshes++;
      assert.ok(node.userData.ownsGeometry && node.userData.ownsMaterial, kind);
      assert.ok(node.geometry.attributes.position.array.every(Number.isFinite), kind);
    });
    assert.ok(meshes >= 2 && meshes <= 8, kind);
    const {facing}=modernWorkStation(pose);
    assert.ok(new Box3().setFromObject(group).containsPoint(new Vector3(facing.x,.1,facing.z)), kind);
  }
});

test('Modern response is linked to the worker contact and hides cargo while it is carried', () => {
  const pose={id:'market',kind:'tradeStall',sector:'commerce',era:'modern',x:2,z:-6,angle:-.42};
  const group=new Group();
  const person={placeId:pose.id,phase:'idle'};
  let contact=false, carry=true;
  const animate=installModernDistrict(pose,group,null,[person],()=>({
    carry, modernWork:{id:pose.id,contact},
  }));
  const response=group.getObjectByName('Modern work response');
  const cargo=group.children.find(node=>node.isGroup);
  animate(.01);
  assert.equal(response.visible,false);
  assert.equal(cargo.visible,false);
  person.phase='modernWork';
  carry=false;contact=true;
  animate(.03);
  assert.equal(response.visible,true);
  assert.equal(cargo.visible,true);
  carry=true;contact=false;
  animate(1);
  assert.equal(response.visible,false);
  assert.equal(cargo.visible,false);
});

test('Modern art does not replace previous-era buildings or store items',()=>{
  for (const pose of [
    {id:'normal',kind:'camp',sector:'entertainment',era:'industrial'},
    {id:'store-camp',kind:'camp',sector:'entertainment',era:'modern'},
    {id:'wrong-sector',kind:'camp',sector:'industry',era:'modern'},
  ]) {
    const group=new Group();
    assert.equal(installModernDistrict(pose,group),null);
    assert.equal(group.children.length,0);
  }
});
