import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { sectors } from '../src/settlement/definitions.js';
import { terrainRoadDraper, elevation } from '../src/settlement/landscape.js';
import { roadDistance } from '../src/settlement/layout.js';
import { installEraRoads, pavingScene, roadStages } from '../src/settlement/era-roads.js';

const site = (sector,era) => ({sector,era});
const work = (sector,era,flags={}) => ({id:`${sector}-upgrade`,pose:site(sector,era),upgrade:true,supplied:true,...flags});

test('district road frontage follows completed eras independently of undelivered, ordinary and older jobs',()=>{
  const state={
    buildings:[site('agriculture','medieval'),site('residential','industrial'),site('healthcare','modern'),site('bridgewood','modern')],
    jobs:[work('agriculture','industrial'),work('residential','modern',{supplied:false}),
      work('industry','medieval',{upgrade:false}),work('healthcare','industrial')],
  };
  const before=JSON.stringify(state);
  assert.deepEqual(roadStages(state).agriculture,{finished:1,delivered:2});
  assert.deepEqual(roadStages(state).residential,{finished:2,delivered:0});
  assert.deepEqual(roadStages(state).industry,{finished:0,delivered:0});
  assert.deepEqual(roadStages(state).healthcare,{finished:3,delivered:0});
  assert.equal(Object.hasOwn(roadStages(state),'bridgewood'),false);
  assert.equal(JSON.stringify(state),before);
});

test('delivered road prep takes one shoulder position at the existing crossroads and clears on completion',()=>{
  const state={buildings:[site('agriculture','industrial')],jobs:[work('agriculture','modern')]};
  const actor=pavingScene(state);
  assert.equal(actor.jobId,'agriculture-upgrade');
  assert.ok(actor.x< -1.35&&actor.x> -4.5);
  assert.ok(roadDistance(actor.x,actor.z)>.7&&roadDistance(actor.x,actor.z)<1.03);
  assert.ok(Number.isFinite(actor.facing));
  assert.equal(pavingScene({...state,buildings:[site('agriculture','modern')]}),null);
});

test('roads keep at most one terrain-following batch per district and only rebuild changed frontages',()=>{
  const scene=new Scene(), roads=installEraRoads(scene);
  const group=scene.children[0];
  assert.equal(roads.sync({buildings:[],jobs:[]}),false);
  assert.equal(group.children.length,0);
  const full={buildings:Object.keys(sectors).map(id=>site(id,'modern')),jobs:[]};
  assert.equal(roads.sync(full),true);
  assert.equal(group.children.length,Object.keys(sectors).length);
  assert.equal(roads.sync(full),false);
  assert.equal(new Set(group.children.map(mesh=>mesh.material)).size,1);
  for (const mesh of group.children) {
    const {position,normal,color}=mesh.geometry.attributes;
    assert.ok(position.count>0 && position.count<3100,mesh.name);
    assert.equal(position.count,color.count);
    for(let i=0;i<position.count;i++) {
      const h=position.getY(i)-terrainRoadDraper().height(position.getX(i),position.getZ(i));
      assert.ok(h>.105&&h<.195,mesh.name);
      assert.ok(normal.getY(i)>.70,mesh.name);
    }
  }
  const old=group.children.find(mesh=>mesh.name.endsWith('commerce'));
  const unaffected=group.children.find(mesh=>mesh.name.endsWith('agriculture'));
  const linked=group.children.find(mesh=>mesh.name.endsWith('environment'));
  let disposed=false; old.geometry.addEventListener('dispose',()=>disposed=true);
  assert.equal(roads.sync({...full,buildings:full.buildings.map(p=>p.sector==='commerce'?{...p,era:'industrial'}:p)}),true);
  assert.equal(disposed,true);
  assert.equal(group.children.includes(unaffected),true);
  assert.equal(group.children.includes(linked),false);
});
