import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { snapshot } from '../preview/modern/fixture.js';
import { flagships, installSpaceFlagship } from '../preview/space/models.js';
import { buildings, sectors } from '../src/settlement/definitions.js';

test('Space preview fits eight distinct district concepts on their existing plots without touching a save',()=>{
  const town=snapshot('modern'), before=JSON.stringify(town), signature=new Set();
  assert.deepEqual(Object.values(flagships).map(({sector})=>sector).sort(),Object.keys(sectors).sort());
  for(const kind of Object.keys(flagships)){
    const pose=town.buildings.find(p=>p.kind===kind), root=new THREE.Group();
    const animate=installSpaceFlagship(pose,root);
    assert.equal(typeof animate,'function',kind);
    animate(.3);
    const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new THREE.Vector3());
    assert.ok(size.x<=buildings[kind].width && size.z<=buildings[kind].depth,kind);
    assert.ok(size.toArray().every(Number.isFinite)&&size.y>.8,kind);
    let draw=0;root.traverse(o=>{if(o.isMesh){draw++; assert.equal(o.userData.ownsGeometry,true);}});
    assert.ok(draw<=5,kind);
    signature.add(size.toArray().map(x=>x.toFixed(2)).join(','));
    assert.equal(installSpaceFlagship({...pose,sector:'elsewhere'},new THREE.Group()),null);
  }
  assert.equal(signature.size,8);
  assert.equal(JSON.stringify(town),before);
});
