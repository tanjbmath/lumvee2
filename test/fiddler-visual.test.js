import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {prepareAsset} from '../src/view/models.js';
import {createFiddlerVisual} from '../src/settlement/fiddler-visual.js';

// Keep the shipped geometry, joints and clips. Only strip texture references
// so GLTFLoader can parse assets in Node without a DOM image decoder.
async function rig(path){
  const source=await readFile(new URL('../src/assets/'+path+'.glb',import.meta.url));
  const jsonLength=source.readUInt32LE(12);
  const document=JSON.parse(source.subarray(20,20+jsonLength));
  delete document.images;
  delete document.textures;
  delete document.samplers;
  for(const m of document.materials??[]){
    for(const key of ['normalTexture','occlusionTexture','emissiveTexture'])delete m[key];
    if(m.pbrMetallicRoughness){
      delete m.pbrMetallicRoughness.baseColorTexture;
      delete m.pbrMetallicRoughness.metallicRoughnessTexture;
    }
  }
  const binary=source.subarray(20+jsonLength),json=Buffer.from(JSON.stringify(document));
  const padded=(json.length+3)&~3;
  const buffer=Buffer.alloc(20+padded+binary.length,32);
  source.copy(buffer,0,0,20);
  buffer.writeUInt32LE(buffer.length,8);
  buffer.writeUInt32LE(padded,12);
  json.copy(buffer,20);
  binary.copy(buffer,20+padded);
  const contents=await new Promise((resolve,reject)=>new GLTFLoader().parse(buffer.buffer,'',resolve,reject));
  return prepareAsset(contents);
}

test('fiddler holds both props through the walking and playing poses without leaving permanent dancers',async()=>{
  const files={keeper:'forest/keeper',hero:'forest/hero',guardian:'forest/guardian',workAnimations:'settlement/workAnimations'};
  const assets=Object.fromEntries(await Promise.all(Object.entries(files).map(async ([name,path])=>[name,await rig(path)])));
  const scene=new THREE.Scene(),person={x:-.7,z:1.5,facing:.35,moving:true};
  const actor=createFiddlerVisual(scene,assets,person);
  const fiddle=actor.group.getObjectByName('walnut-fiddle'),bow=actor.group.getObjectByName('fiddle-bow');
  const left=actor.group.getObjectByName('handslotl'),right=actor.group.getObjectByName('handslotr');
  const dancers=scene.getObjectByName('fiddler-dancers');
  const point=(object,x,y,z)=>object.localToWorld(new THREE.Vector3(x,y,z));
  const anchor=(object)=>object.getWorldPosition(new THREE.Vector3());
  let firstStroke,travel=0;
  for(let frame=0;frame<125;frame++){
    const age=frame*.033,music=age>.8?age-.8:null;
    actor.draw(.033,true,age,false,music);
    assert.equal(dancers.visible,music!==null);
    assert.ok(point(fiddle,0,.177,0).distanceTo(anchor(left))<1e-6);
    assert.ok(anchor(bow).distanceTo(anchor(right))<1e-6);
    if(music>.85){
      const hair=new THREE.Line3(point(bow,0,0,0),point(bow,0,.522,0));
      const string=point(fiddle,0,-.017,.067);
      const nearby=hair.closestPointToPoint(string,true,new THREE.Vector3());
      assert.ok(string.distanceTo(nearby)<.035,'bow hair stays close to the strings');
      firstStroke??=bow.position.clone();
      travel=Math.max(travel,firstStroke.distanceTo(bow.position));
    }
  }
  assert.ok(travel>.04,'the stroke travels across the bridge');
  const pose=[];
  for(const music of [2,2.25]){
    actor.draw(.033,true,130,true,music);pose.push(bow.position.clone());
  }
  assert.ok(pose[0].distanceTo(pose[1])<.03,'reduced motion holds a still bow');
  actor.dispose();
  assert.deepEqual(scene.children,[]);
});
