import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newSettlement,decodeSettlement} from '../src/settlement/simulation.js';
import {snapshot} from '../preview/modern/fixture.js';
import {createCitizens} from '../src/settlement/citizens.js';
import {flowers,mysterySeedPrice,flowersUnlocked,openGarden,chooseBloom,buyFlowerSeed,sowFlower,findFernBed,
  flowerRipe,flowerDay,finishFlowerPlanting,pluckFlower,findFlowerSpot,placeFlower,storeFlower,duplicateFlowerGold,
  maintainGarden} from '../src/settlement/flowers.js';

const at=1700000000000;
const zodiac=Object.values(flowers).filter(f=>f.zodiac).map(f=>f.id);
const horse=()=>.95+.05*(zodiac.indexOf('zodiac-horse')+.5)/24;
test('one seed can grow any of 74 blooms; the 24 Zodiac blooms share 5% equally',()=>{
 assert.equal(Object.keys(flowers).length,74);
 assert.equal(Object.values(flowers).filter(f=>!f.zodiac).length,50);
 assert.equal(zodiac.length,24);
 const found=new Map();
 for(let i=0;i<24000;i++){
   const id=chooseBloom((i+.5)/24000);
   found.set(id,(found.get(id)??0)+1);
 }
 assert.equal(found.size,74);
 for(const id of zodiac)assert.equal(found.get(id),50);
 assert.equal(zodiac.reduce((n,id)=>n+found.get(id),0),1200);
 assert.equal(chooseBloom(.949999999).startsWith('zodiac-'),false);
 assert.equal(chooseBloom(.95),zodiac[0]);
});
test('late Modern unlocks the Mystery Seed with one free starter',()=>{
 const state=newSettlement();assert.equal(flowersUnlocked(state),false);assert.equal(openGarden(state),null);
 assert.equal(buyFlowerSeed(state),false);
 const town=snapshot('modern');assert.ok(flowersUnlocked(town));
 const total=town.gold;
 const g=openGarden(town);
 assert.deepEqual(g.seeds,{mystery:1});
 assert.ok(buyFlowerSeed(town));assert.equal(town.gold,total-mysterySeedPrice);
 assert.deepEqual(g.seeds,{mystery:2});
 assert.deepEqual(decodeSettlement(JSON.stringify(town)).garden.seeds,{mystery:2});
});
test('legacy stock and unused gift convert once; existing bed results and timestamps are preserved',()=>{
 const town=snapshot('modern');
 const garden=openGarden(town);
 const site=findFernBed(town);assert.ok(site);
 Object.assign(garden,{seeds:{sunbell:2,'zodiac-horse':3,poppy:4},gift:true,
   beds:[{id:'flower-1',seed:'zodiac-horse',bloom:'zodiac-horse',x:site.x,z:site.z,plantedAt:at}]});
 const loaded=decodeSettlement(JSON.stringify(town));
 assert.deepEqual(loaded.garden.seeds,{mystery:10});
 assert.equal(loaded.garden.beds[0].seed,'mystery');
 assert.equal(loaded.garden.beds[0].bloom,'zodiac-horse');
 assert.equal(loaded.garden.beds[0].plantedAt,at);
 const again=decodeSettlement(JSON.stringify(loaded));
 assert.deepEqual(again.garden.seeds,{mystery:10});
 assert.deepEqual(again.garden.beds,loaded.garden.beds);
});
test('a real Fern task digs, plants and waters before the full real-world day starts',()=>{
 const town=snapshot('modern'),people=createCitizens(town,()=>.7);
 openGarden(town);
 const site=findFernBed(town,p=>people.canReachFernBed(p));assert.ok(site);
 const b=sowFlower(town,site,()=>.02);
 assert.equal(b.plantedAt,null);
 assert.equal(pluckFlower(town,b.id,at+flowerDay),null);
 const fern=people.people.find(p=>p.id==='fern');
 const phases=new Set();
 for(let i=0;i<950&&b.plantedAt===null;i++){
   town.time+=.17;people.step(.17);phases.add(fern.phase);
 }
 for(const phase of ['treeCarry','treeDig','treeSet','treeWater'])assert.ok(phases.has(phase),phase);
 assert.ok(b.plantedAt!==null);
 assert.equal(flowerRipe(b,b.plantedAt+flowerDay-1),false);
 assert.equal(flowerRipe(b,b.plantedAt+flowerDay),true);
 const loaded=decodeSettlement(JSON.stringify(town));
 assert.equal(loaded.garden.beds[0].bloom,b.bloom);assert.equal(loaded.garden.beds[0].plantedAt,b.plantedAt);
 assert.equal(pluckFlower(loaded,b.id,b.plantedAt+flowerDay).kind,'sunbell');
 assert.equal(loaded.garden.seeds.mystery,1);
});
test('duplicate Zodiac pays only at pluck and counts one kept either placed or stored',()=>{
 const town=snapshot('modern');const kind='zodiac-horse';assert.ok(buyFlowerSeed(town));const total=town.gold;
 const grow=(target=town)=>{
  const b=sowFlower(target,findFernBed(target),horse);assert.ok(b);
  assert.ok(finishFlowerPlanting(target,b.id,at));return b;
 };
 const a=grow();assert.equal(pluckFlower(town,a.id,at+flowerDay).gold,0);
 const position=findFlowerSpot(town,{x:7,z:12});
 const placed=placeFlower(town,kind,{...position,angle:1});assert.ok(placed);
 const d=grow();assert.equal(town.gold,total);assert.equal(pluckFlower(town,d.id,at+flowerDay-1000),null);
 const saved=decodeSettlement(JSON.stringify(town));assert.equal(pluckFlower(saved,d.id,at+flowerDay).gold,duplicateFlowerGold);
 assert.equal(pluckFlower(saved,d.id,at+flowerDay),null);assert.equal(saved.gold,total+duplicateFlowerGold);
 assert.equal(saved.garden.placed.filter(p=>p.kind===kind).length,1);
 assert.ok(storeFlower(saved,placed.id));assert.equal(saved.garden.stored[kind],1);
 const e=grow(saved);assert.equal(pluckFlower(saved,e.id,at+flowerDay).gold,duplicateFlowerGold);
 assert.equal(saved.garden.stored[kind],1);
});
test('ordinary blooms stack; relocation and town construction never change the bloom',()=>{
 const town=snapshot('modern');openGarden(town);
 for(let i=0;i<2;i++){
  const b=sowFlower(town,findFernBed(town),()=>.01);
  finishFlowerPlanting(town,b.id,at);assert.equal(pluckFlower(town,b.id,at+flowerDay).gold,0);
 }
 assert.equal(town.garden.stored.sunbell,2);
 const p=findFlowerSpot(town,{x:7,z:12});assert.ok(placeFlower(town,'sunbell',{...p,angle:0}));
 assert.equal(town.garden.stored.sunbell,1);
 assert.equal(placeFlower(town,'sunbell',{x:150,z:0,angle:0}),null);
 town.townTrees.push({x:p.x,z:p.z,at:0,shape:0});
 assert.ok(maintainGarden(town,at+flowerDay));
 assert.equal(town.garden.stored.sunbell,2);assert.equal(town.garden.placed.length,0);
 const restored=decodeSettlement(JSON.stringify(town));assert.equal(restored.garden.stored.sunbell,2);
});
test('Plant sends an idle Fern to the reserved patch without interrupting an existing task',()=>{
 const town=snapshot('modern'),people=createCitizens(town,()=>.6);
 const fern=people.people.find(p=>p.id==='fern');
 openGarden(town);
 const site=findFernBed(town,p=>people.canReachFernBed(p));assert.ok(site);
 const bed=sowFlower(town,site,()=>.2);assert.ok(bed);
 fern.phase='travel';
 assert.equal(people.offerFlowerWork(),false);
 assert.equal(fern.phase,'travel');
 fern.phase='idle';
 assert.equal(people.offerFlowerWork(),true);
 assert.equal(fern.phase,'treeCarry');
 assert.equal(fern.treeSite.flower,bed.id);
 assert.deepEqual(fern.treeSite.point,{x:bed.x,z:bed.z});
 assert.equal(people.offerFlowerWork(),false);
 assert.equal(bed.plantedAt,null);
});
