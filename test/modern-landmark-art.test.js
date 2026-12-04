import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { installModernLandmark } from '../src/settlement/modern-art/landmarks.js';

import { modernDiscoveries } from '../src/settlement/modern-discoveries.js';

const sizes=Object.fromEntries(Object.entries(modernDiscoveries).map(([kind,{width,depth}])=>[kind,[width,depth]]));

test('all eight Modern landmarks fit their lots throughout their moving cycles',()=>{
  const identities=new Set();
  for(const [kind,[width,depth]] of Object.entries(sizes)){
    const root=new THREE.Group();
    const animate=installModernLandmark(kind,root,width,depth);
    assert.equal(typeof animate,'function');
    let draws=0, faces=0, signature='';
    root.traverse(node=>{
      if(!node.isMesh)return;
      assert.equal(node.userData.ownsGeometry,true);
      assert.equal(node.userData.ownsMaterial,true);
      const count=(node.geometry.index?.count??node.geometry.attributes.position.count)/3;
      draws++;
      faces+=count;
      signature+=count+':'+[...new Set(node.geometry.attributes.color.array)].length+';';
    });
    identities.add(signature);
    assert.ok(draws<=2,kind+' uses '+draws+' draws');
    assert.ok(faces>=220 && faces<=4500,kind+' uses '+faces+' triangles');
    const moving=root.children[0].children.at(-1);
    const position=moving.position.toArray(), rotation=moving.rotation.toArray();
    animate(.2,2);
    assert.notDeepEqual([moving.position.toArray(),moving.rotation.toArray()],[position,rotation],kind+' appears static');
    for(let i=0;i<30;i++){
      animate(.1,i*.57);
      const {min,max}=new THREE.Box3().setFromObject(root,true);
      assert.ok(min.y>=-.001 && max.y<=(kind==='verticalFarm'?4.4:3.3),kind+' y: '+min.y+' to '+max.y);
      assert.ok(min.x>=-width/2 && max.x<=width/2,kind+' x: '+min.x+' to '+max.x);
      assert.ok(min.z>=-depth/2 && max.z<=depth/2,kind+' z: '+min.z+' to '+max.z);
    }
  }
  assert.equal(identities.size,8);
  assert.equal(installModernLandmark('workshop',new THREE.Group(),5,5),null);
});

test('landmark motion respects reduced-motion preference and paused rendering',()=>{
  const previous=globalThis.matchMedia;
  const preference={matches:true};
  globalThis.matchMedia=()=>preference;
  try{
    const root=new THREE.Group();
    const animate=installModernLandmark('kineticGarden',root,4,3.8);
    const moving=root.children[0].children.at(-1);
    const before=moving.rotation.y;
    animate(.2,12);
    assert.equal(moving.rotation.y,before);
    preference.matches=false;
    animate(0,12);
    assert.equal(moving.rotation.y,before);
    animate(.2,12);
    assert.notEqual(moving.rotation.y,before);
  }finally{
    if (previous) globalThis.matchMedia=previous;
    else delete globalThis.matchMedia;
  }
});
