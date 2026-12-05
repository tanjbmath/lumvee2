import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newSettlement,decodeSettlement} from '../src/settlement/simulation.js';
import {snapshot} from '../preview/modern/fixture.js';
import {createCitizens} from '../src/settlement/citizens.js';
import {flowers,seedOptions,flowersUnlocked,openGarden,chooseBloom,buyFlowerSeed,sowFlower,findFernBed,
  flowerRipe,flowerDay,finishFlowerPlanting,pluckFlower,findFlowerSpot,placeFlower,storeFlower,duplicateFlowerGold,
  maintainGarden} from '../src/settlement/flowers.js';

const at=1700000000000,roll=()=>.9999;
test('keeps fifty original blooms and twenty-four equal targeted Zodiac selections',()=>{
 assert.equal(Object.keys(flowers).length,74);
 assert.equal(Object.values(flowers).filter(f=>!f.zodiac).length,50);
 const ids=Object.keys(seedOptions).filter(id=>id.startsWith('zodiac-'));
 assert.equal(ids.length,24);
 for(const id of ids){
   assert.notEqual(chooseBloom(id,.9499999),id);
   assert.equal(chooseBloom(id,.95),id);
   let count=0;
   for(let n=0;n<1000;n++)if(chooseBloom(id,(n+.5)/1000)===id)count++;
   assert.equal(count,50);
 }
});
test('late Modern unlocks both flower inventories; starter and one Zodiac seed are free',()=>{
 const state=newSettlement();assert.equal(flowersUnlocked(state),false);assert.equal(openGarden(state),null);
 assert.equal(buyFlowerSeed(state,'zodiac-horse'),false);
 const town=snapshot('modern');assert.ok(flowersUnlocked(town));
 const total=town.gold;
 assert.ok(buyFlowerSeed(town,'zodiac-horse'));assert.equal(town.gold,total);
 assert.ok(buyFlowerSeed(town,'zodiac-dragon'));assert.equal(town.gold,total-340);
 assert.equal(town.garden.seeds.sunbell,1);
 assert.equal(decodeSettlement(JSON.stringify(town)).garden.gift,false);
});
test('a real Fern task digs, plants and waters before the full real-world day starts',()=>{
 const town=snapshot('modern'),people=createCitizens(town,()=>.7);
 openGarden(town);
 const site=findFernBed(town,p=>people.canReachFernBed(p));assert.ok(site);
 const b=sowFlower(town,'sunbell',site,()=>.02);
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
 assert.equal(loaded.garden.seeds.sunbell,1);
});
test('duplicate Zodiac pays only at pluck and counts one kept either placed or stored',()=>{
 const town=snapshot('modern');const kind='zodiac-horse';assert.ok(buyFlowerSeed(town,kind));const total=town.gold;
 const grow=(target=town)=>{
  const b=sowFlower(target,kind,findFernBed(target),roll);assert.ok(b);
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
  const b=sowFlower(town,'sunbell',findFernBed(town),()=>.01);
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
