import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {landPlots} from '../src/settlement/definitions.js';
import {buyPlot,decodeSettlement,newSettlement} from '../src/settlement/simulation.js';
import {plotRoads} from '../src/settlement/plot-roads.js';
import {installEraRoads} from '../src/settlement/era-roads.js';

test('owned plots have one local lane each and neighboring links need both plots',()=>{
  for(const id of Object.keys(landPlots))assert.equal(plotRoads([id]).length,1,id);
  assert.deepEqual(plotRoads(['birchHollow','mossGrove']).map(road=>road[0]),
    ['birchHollow','mossGrove','wood-northwest']);
  assert.equal(plotRoads(Object.keys(landPlots)).length,17);
});

test('a real purchase progressively lays a road, without mutating the save or charging again',()=>{
  const state=newSettlement(), scene=new Scene(), view=installEraRoads(scene);
  state.gold=100_000;
  view.sync(state,true);
  assert.equal(buyPlot(state,'bridgewood'),true);
  const json=JSON.stringify(state);
  assert.equal(view.sync(state,true),true);
  const mesh=scene.children[0].children.find(obj=>obj.name==='Era road: plot-bridgewood');
  assert.equal(mesh.geometry.drawRange.count,0);
  assert.equal(view.step(.8).kind,'new');
  assert.equal(mesh.geometry.drawRange.count,0);
  const crew=view.step(2.2);
  assert.ok(crew.progress>.2);
  assert.ok(mesh.geometry.drawRange.count>0 && mesh.geometry.drawRange.count<mesh.geometry.index.count);
  view.step(7);
  assert.equal(mesh.geometry.drawRange.count,Infinity);
  assert.equal(JSON.stringify(state),json);
  const restored=installEraRoads(new Scene());
  restored.sync(decodeSettlement(json),true);
  assert.equal(restored.step(.1),null,'existing saves load finished roads without replaying work');
});

test('all three era transitions reveal a district road, and reduced motion settles it',()=>{
  const scene=new Scene(), view=installEraRoads(scene);
  const state={buildings:[{sector:'industry'}],jobs:[]};
  view.sync(state,true);
  for(const [i,era] of ['medieval','industrial','modern'].entries()){
    state.buildings[0].era=era;
    assert.ok(view.sync(state,true),era);
    const task=view.step(2.2);
    assert.equal(task.kind,'upgrade');
    assert.equal(task.stage,i+1);
    assert.ok(Number.isFinite(task.x)&&Number.isFinite(task.z));
    assert.equal(view.step(0,true),null);
    assert.equal(scene.children[0].children.length,1);
  }
});
