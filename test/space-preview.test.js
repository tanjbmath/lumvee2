import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { snapshot } from '../preview/modern/fixture.js';
import { flagships, installSpaceFlagship, spaceSites, installSpaceBuilding } from '../preview/space/models.js';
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

test('the expanded Space preview replaces all 48 ordinary Modern footprints with distinct geometry',()=>{
  const town=snapshot('modern'), observed=new Set(), shapes=new Set();
  const before=JSON.stringify(town);
  for(const pose of town.buildings){
    const root=new THREE.Group(), anim=installSpaceBuilding(pose,root);
    assert.equal(typeof anim,'function',pose.kind);
    observed.add(pose.kind);anim(.22);
    const bounds=new THREE.Box3().setFromObject(root), size=bounds.getSize(new THREE.Vector3());
    const spec=buildings[pose.kind];
    assert.ok(size.x<=spec.width+1e-4 && size.z<=spec.depth+1e-4,`${pose.kind}: ${size.toArray()}`);
    assert.ok(bounds.min.y>=-.085 && bounds.min.y<=.012,`${pose.kind} does not meet grade: ${bounds.min.y}`);
    assert.ok(size.x<spec.width*.9 || size.z<spec.depth*.9,`${pose.kind} has no margins for natural ground`);
    let draws=0, total=0, key=[];
    root.traverse(o=>{if(o.isMesh){
      const p=o.geometry.getAttribute('position');draws++;total+=p.count;
      key.push(p.count,p.array.reduce((sum,v,i)=>sum+v*v*(i%13+1),0).toFixed(3));
    }});
    assert.ok(draws<=5 && total<22_000,pose.kind);
    shapes.add(key.join('/'));
  }
  assert.equal(observed.size,48);
  assert.equal(shapes.size,48);
  assert.deepEqual([...observed].sort(),Object.keys(spaceSites).sort());
  assert.equal(JSON.stringify(town),before);
});
