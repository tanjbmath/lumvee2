import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { pickBuilding, insideFootprint, footprintAnchor, fitEditControls } from '../src/settlement/design-controls.js';

test('direct picking chooses the front visible building, not the one behind it',()=>{
  const mesh=z=>{const g=new THREE.Group();g.position.z=z;g.add(new THREE.Mesh(new THREE.BoxGeometry(2,2,2),new THREE.MeshBasicMaterial()));return g;};
  const near=mesh(4),far=mesh(0),ray=new THREE.Raycaster(new THREE.Vector3(0,0,10),new THREE.Vector3(0,0,-1));
  const candidates=[{id:'far',mesh:far},{id:'near',mesh:near}];
  assert.deepEqual(pickBuilding(ray,candidates),{id:'near',blocked:false});
  near.visible=false;
  assert.deepEqual(pickBuilding(ray,candidates),{id:'far',blocked:false});
  assert.deepEqual(pickBuilding(ray,candidates,[mesh(7)]),{id:null,blocked:true});
  ray.ray.origin.x=9;
  assert.equal(pickBuilding(ray,candidates),null);
});
test('rotated field footprint remains selectable between individual crop models',()=>{
  const pose={kind:'field',x:5,z:7,angle:Math.PI/2};
  assert.equal(insideFootprint({x:5,z:10.5},pose),true);
  assert.equal(insideFootprint({x:8,z:7},pose),false);
});
test('controls follow lower projected footprint and remain inside mobile and desktop HUD',()=>{
  const pose={kind:'field',x:10,z:10,angle:0};
  const project=(x,z)=>({x:x*10,y:z*10});
  assert.deepEqual(footprintAnchor(pose,project),{x:100,y:136});
  const viewport={width:360,height:640},controls={width:276,height:56},insets={left:8,right:70,top:80,bottom:66};
  assert.deepEqual(fitEditControls({x:180,y:250},viewport,controls,insets),{x:14,y:250});
  assert.deepEqual(fitEditControls({x:500,y:800},viewport,controls,insets),{x:14,y:518});
  assert.deepEqual(fitEditControls({x:-100,y:-20},viewport,controls,insets),{x:8,y:80});
  assert.deepEqual(fitEditControls({x:900,y:450},{width:1440,height:900},controls,insets),{x:762,y:450});
});
