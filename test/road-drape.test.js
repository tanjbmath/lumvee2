import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createRoadDraper} from '../src/settlement/road-drape.js';
import {addLandscape,elevation,landscapeDecor,terrainRoadDraper} from '../src/settlement/landscape.js';
import {installEraRoads} from '../src/settlement/era-roads.js';
import {installLocalLaneVisual} from '../src/settlement/local-lane-view.js';
import {newSettlement} from '../src/settlement/simulation.js';
import {landPlots} from '../src/settlement/definitions.js';
import {fullReserveTown} from '../preview/reserves/full-town.js';

function checkMesh(mesh, ground, clearance){
  const p=mesh.geometry.getAttribute('position'),index=mesh.geometry.index;
  for(let i=0;i<(index?.count??p.count);i+=3){
    for(const weights of [[.333,.333,.334],[.71,.14,.15]]){
      const at=axis=>weights.reduce((sum,w,j)=>sum+w*p[axis](index?index.getX(i+j):i+j),0);
      const x=at('getX'),y=at('getY'),z=at('getZ');
      assert.ok(y>=ground.height(x,z)+clearance,`${mesh.name||mesh.parent.name} at ${x}, ${z}: ${y-ground.height(x,z)}`);
    }
  }
  return p.count;
}
test('road polygons are split at visible terrain edges with no buried strip or raised bridge',()=>{
  const position=new T.Float32BufferAttribute([0,0,0,1,1,0,1,1,1,2,0,0,2,0,1,0,0,1],3);
  const index=new T.Uint16BufferAttribute([0,1,2,0,2,5,1,3,4,1,4,2],1);
  const ground=createRoadDraper(position,index,()=>0);
  const vertices=[];
  ground.triangle([[.1,.06,.105],[1.9,.13,.105],[1.8,.87,.105]],(x,y,z)=>vertices.push(x,y,z));
  assert.ok(vertices.length>9,'a triangle spanning a ridge must be split');
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  assert.ok(ground.height(1,.25)>.99);
  checkMesh({geometry:g,name:'ridge'},ground,.10499);
  assert.ok(vertices.filter((_,i)=>i%3===1).every(y=>y<=1.105001));
});

test('base roads, upgraded surfaces, purchased approaches and reserves stay above visible terrain',()=>{
  const drape=terrainRoadDraper(),scene=new T.Scene();
  addLandscape(scene);
  const newGround=landscapeDecor(),lanes=installEraRoads(scene);
  const local=installLocalLaneVisual(scene,newGround,elevation,lanes);
  const bare=scene.children.filter(o=>o.isMesh&&['bd9863','b3a064'].includes(o.material?.color?.getHexString()));
  assert.equal(bare.length,7);
  for(const mesh of bare)checkMesh({...mesh,name:'base road'},drape,mesh.material.color.getHexString()==='b3a064'?.07799:.08499);
  let sum=0;
  const all=fullReserveTown();
  all.ownedPlots=Object.keys(landPlots);
  for(const era of ['forest','medieval','industrial','modern','space']){
    for(const b of all.buildings)b.era=era==='forest'?undefined:era;
    lanes.sync(all);
    local.sync(all,false);
    for(const mesh of scene.getObjectByName('Era road surfaces').children)sum+=checkMesh(mesh,drape,.08);
    for(const mesh of scene.getObjectByName('Alderbrook doorstep lanes').children)sum+=checkMesh(mesh,drape,.059);
  }
  assert.ok(sum<390_000,`geometry budget for five fully populated eras: ${sum} vertices`);
});
