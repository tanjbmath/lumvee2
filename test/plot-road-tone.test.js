import test from 'node:test';
import assert from 'node:assert/strict';
import {Color,Scene} from 'three';
import {installEraRoads} from '../src/settlement/era-roads.js';
import {plotRoadFeeder,plotRoads} from '../src/settlement/plot-roads.js';
import {landPlots,sectors} from '../src/settlement/definitions.js';

const ids=Object.keys(landPlots);
const eras=[null,'medieval','industrial','modern','space'];
const stateFor=(era,ownedPlots=ids)=>({
  buildings:Object.keys(sectors).map(sector=>({sector,era})),jobs:[],ownedPlots,
});
function profile(coat){return [coat.stage,coat.color.getHexString()];}
function palette(mesh){
  const attrs=mesh.geometry.getAttribute('color'),swatch=new Color();
  return new Set(Array.from({length:attrs.count},(_,i)=>swatch.fromBufferAttribute(attrs,i).getHexString()));
}

test('every purchased lane and joining link uses its shared feeder palette in all five eras',()=>{
  const scene=new Scene(),roads=installEraRoads(scene);
  const lanes=plotRoads(ids);
  for(const [stage,era] of eras.entries()){
    const state=stateFor(era);
    roads.sync(state);
    for(const [id] of lanes){
      const coat=roads.surfaceAt(plotRoadFeeder(id),false);
      assert.equal(coat.stage,stage,id);
      const lane=scene.getObjectByName('Era road: plot-'+id);
      const paint=palette(lane);
      const permitted=coat.stones?[coat.mortar,...coat.stones]:[coat.color];
      assert.ok([...paint].every(hex=>permitted.some(c=>c.getHexString()===hex)),id+' must not add mismatched curbs or prepared patches');
      if(stage===0)assert.deepEqual([...paint],['bd9863'],id);
      if(stage===1)assert.equal(paint.size,3,id);
    }
  }
});

test('mixed-era purchased connectors wait for their feeder and refresh via roadworks',()=>{
  const scene=new Scene(),roads=installEraRoads(scene);
  const state=stateFor(null,['eastgate','fernGlade','beach']);
  roads.sync(state);
  const previous=scene.getObjectByName('Era road: plot-east-south');
  state.buildings.find(p=>p.sector==='environment').era='space';
  roads.sync(state,true);
  assert.equal(roads.surfaceAt(plotRoadFeeder('fernGlade'),false).stage,0);
  assert.equal(scene.getObjectByName('Era road: plot-east-south'),previous);
  state.buildings.find(p=>p.sector==='commerce').era='modern';
  const snap=JSON.stringify(state);
  roads.sync(state,true);
  assert.equal(JSON.stringify(state),snap);
  const active=scene.getObjectByName('Era road surfaces').children.findLast(o=>o.name==='Era road: plot-fernGlade');
  assert.equal(active.geometry.drawRange.count,0);
  roads.step(8);
  assert.equal(active.geometry.drawRange.count,Infinity);
  for(const id of ['eastgate','east-south','fernGlade']){
    const mesh=scene.getObjectByName('Era road: plot-'+id);
    assert.deepEqual([...palette(mesh)],['687581']);
    assert.deepEqual(profile(roads.surfaceAt(plotRoadFeeder(id),false)),[3,'687581']);
  }
  assert.deepEqual([...palette(scene.getObjectByName('Era road: plot-beach'))],['bd9863']);
});
