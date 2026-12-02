import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import {newSettlement,decodeSettlement,settleLesson,stepSettlement,occupied} from '../src/settlement/simulation.js';
import {createCitizens} from '../src/settlement/citizens.js';
import {barrowReward,barrowPhases,barrowLoaded,planBarrow,barrowPose} from '../src/settlement/logistics.js';
import {splitBarrowGeometry} from '../src/settlement/wheelbarrow-rig.js';
import {sectors} from '../src/settlement/definitions.js';

function lesson(state,sector,id,roll=.999){
  state.gold=10000;state.districts[sector].resource=10000;
  return settleLesson(state,{id,sector,activity:'arithmetic-practice'},{score:100,difficulty:'hard'},()=>roll);
}
function finish(state,job){assert.ok(job?.pose);job.elapsed=job.duration;stepSettlement(state,0);}
function township(){
  const state=newSettlement();
  for(let round=0;round<3;round++)for(const sector of Object.keys(sectors))finish(state,lesson(state,sector,`town-${round}-${sector}`));
  assert.ok(state.buildings.some(p=>p.kind==='joinery'));
  return state;
}
test('actual indexed wheelbarrow geometry is separated without losing triangles',()=>{
  const buf=readFileSync(new URL('../src/assets/settlement/wheelbarrow.glb',import.meta.url));
  const n=buf.readUInt32LE(12), json=JSON.parse(buf.subarray(20,20+n).toString('utf8'));
  const base=n+28, p=json.meshes[0].primitives[0];
  const geo=new THREE.BufferGeometry();
  for(const [semantic,key,size] of [['POSITION','position',3],['NORMAL','normal',3],['TEXCOORD_0','uv',2]]){
    const a=json.accessors[p.attributes[semantic]],v=json.bufferViews[a.bufferView],arr=new Float32Array(a.count*size);
    for(let i=0;i<arr.length;i++)arr[i]=buf.readFloatLE(base+(v.byteOffset??0)+(a.byteOffset??0)+i*4);
    geo.setAttribute(key,new THREE.BufferAttribute(arr,size));
  }
  const a=json.accessors[p.indices],v=json.bufferViews[a.bufferView],indices=[];
  for(let i=0;i<a.count;i++)indices.push(buf.readUInt16LE(base+(v.byteOffset??0)+(a.byteOffset??0)+i*2));
  geo.setIndex(indices);
  const split=splitBarrowGeometry(geo);
  assert.equal(split.body.index.count+split.rotating.index.count,geo.index.count);
  assert.ok(split.rotating.index.count>0&&split.body.index.count>0);
  assert.ok(Math.abs(split.radius-.07)<.001);
  assert.ok(split.center.z>.15);
  assert.equal(split.rotating.getAttribute('uv').count,split.rotating.getAttribute('position').count);
});
test('wheelbarrow unlock is gated, saved once, and the joiner delivers and returns',()=>{
  const state=township();
  const plan=planBarrow(occupied(state),state.ownedPlots);
  assert.ok(plan,'default town has a clear cart route');
  // Recruitment precedes equipment where a suitable vacancy exists.
  let reward=lesson(state,'industry','hire-or-tools',0);
  if(reward.type==='recruitment')reward=lesson(state,'industry','smith-or-tools',0);
  if(reward.pose){finish(state,reward);reward=lesson(state,'industry','tools',0);}
  assert.equal(reward.type,'equipment');
  assert.ok(state.discoveries.includes(barrowReward));
  const lessonId=state.lessons.at(-1).id;
  assert.equal(settleLesson(state,{id:lessonId,sector:'industry',activity:'arithmetic-practice'},{score:100,difficulty:'hard'},()=>assert.fail('Reroll')),null);
  const village=createCitizens(state,()=>1), wren=village.people.find(p=>p.id==='wren');
  const seen=new Set();
  let completed=false;
  for(let i=0;i<4200;i++){
    village.step(.08);stepSettlement(state,.08);
    seen.add(wren.phase);
    if(wren.phase==='barrowPush'||wren.phase==='barrowReturn'){
      assert.ok(village.barrowPlan.nav.clear(wren));
      const pose=barrowPose(wren,wren.facing);
      assert.ok(Math.abs(Math.hypot(pose.x-wren.x,pose.z-wren.z)-.75)<1e-8);
      assert.equal(barrowLoaded(wren.phase,wren.elapsed),wren.phase==='barrowPush');
    }
    if(wren.phase==='inside'&&seen.has('barrowPark')){completed=true;break;}
  }
  for(const phase of barrowPhases)assert.ok(seen.has(phase),phase);
  assert.ok(completed);
  village.snapshot();
  const saved=decodeSettlement(JSON.stringify(state));
  assert.equal(saved.discoveries.filter(x=>x===barrowReward).length,1);
  assert.equal(createCitizens(saved,()=>1).people.find(p=>p.id==='wren').phase,wren.phase);
});
