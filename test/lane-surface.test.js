import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {installEraRoads} from '../src/settlement/era-roads.js';
import {installLocalLaneVisual} from '../src/settlement/local-lane-view.js';
import {localLaneNetwork} from '../src/settlement/local-lanes.js';
import {elevation,landscapeDecor} from '../src/settlement/landscape.js';
import {newSettlement} from '../src/settlement/simulation.js';

const palette = [
  [undefined,'bd9863'], ['medieval','90866e'], ['industrial','8f8272'],
  ['modern','454f59'], ['space','4a606d'],
];
function fixture(){
  const state=newSettlement();
  state.buildings[0].x=-12.6;
  state.buildings.push({id:'junction-mill',kind:'sawmill',sector:'industry',angle:.7,level:3,x:-7,z:-14});
  return state;
}
test('one junction inherits the painted through-road surface in every era',()=>{
  const scene=new THREE.Scene(),roads=installEraRoads(scene),scenery=landscapeDecor();
  const lanes=installLocalLaneVisual(scene,scenery,elevation,roads),state=fixture();
  const origin=localLaneNetwork(state,scenery).routes['junction-mill'][0];
  for(const [era,hex] of palette){
    for(const pose of state.buildings)pose.era=era;
    roads.sync(state);
    const coat=roads.surfaceAt(origin);
    assert.equal(coat.color.getHexString(),hex,era??'Forest');
    assert.ok(lanes.sync(state,false));
    const group=scene.getObjectByName('Alderbrook doorstep lanes');
    assert.ok(group.children.some(mesh=>{
      const colors=mesh.geometry.getAttribute('color'), sample=new THREE.Color();
      for(let i=0;i<colors.count;i++)if(sample.fromBufferAttribute(colors,i).getHexString()===hex)return true;
      return false;
    }),era??'Forest');
  }
});
test('a mixed-era district does not color over an unpaved junction',()=>{
  const scene=new THREE.Scene(),roads=installEraRoads(scene),state=fixture();
  state.buildings[0].era='modern';
  roads.sync(state);
  const isDirt=roads.surfaceAt({x:.35,z:8,baseRoad:'main'});
  assert.equal(isDirt.color.getHexString(),'bd9863');
  const originalSpur=roads.surfaceAt({x:39.7,z:.1,baseRoad:'branch'});
  assert.equal(originalSpur.color.getHexString(),'b3a064');
});
test('an owned plot tie-in takes its actual access lane coat, not the plot building era',()=>{
  const scene=new THREE.Scene(),roads=installEraRoads(scene),state=fixture();
  state.ownedPlots.push('eastgate');
  state.buildings.find(p=>p.sector==='commerce').era='modern';
  roads.sync(state);
  assert.ok(['454f59','4d5964'].includes(roads.surfaceAt({x:60,z:5.85,baseRoad:'plot'}).color.getHexString()));
});

test('Medieval lanes and approaches use paving, and unreached Forest roads stay earth',()=>{
  const scene=new THREE.Scene(),roads=installEraRoads(scene),state=fixture(),scenery=landscapeDecor();
  state.buildings[0].era='medieval';
  roads.sync(state);
  const alongDistrict=roads.surfaceAt({x:-.15,z:-5.2,baseRoad:'main'});
  assert.ok(alongDistrict.stones?.length,'stone surface should extend past the old short patch');
  assert.equal(roads.surfaceAt({x:2.5,z:-24.79,baseRoad:'main'}).stones,undefined);
  state.buildings.find(p=>p.sector==='education').era='medieval';
  roads.sync(state);
  assert.ok(roads.surfaceAt({x:2.5,z:-24.79,baseRoad:'main'}).stones,'join two Medieval roads');
  const lanes=installLocalLaneVisual(scene,scenery,elevation,roads);
  lanes.sync(state,false);
  const origin=localLaneNetwork(state,scenery).routes['junction-mill'][0];
  const {stones,mortar}=roads.surfaceAt(origin);
  const swatches=new Set();
  for(const mesh of scene.getObjectByName('Alderbrook doorstep lanes').children){
    const colors=mesh.geometry.getAttribute('color'),tone=new THREE.Color();
    for(let i=0;i<colors.count;i++)swatches.add(tone.fromBufferAttribute(colors,i).getHexString());
  }
  assert.ok([mortar,...stones].every(tone=>swatches.has(tone.getHexString())));
});
