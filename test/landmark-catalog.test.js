import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildings,goldStore} from '../src/settlement/definitions.js';
import {groupedLandmarks,landmarkCategories} from '../src/settlement/landmark-catalog.js';

test('the landmark categories show every existing store item exactly once',()=>{
  const ids=landmarkCategories.flatMap(group=>group.kinds);
  assert.deepEqual([...ids].sort(),Object.keys(goldStore).sort());
  assert.equal(new Set(landmarkCategories.map(group=>group.id)).size,landmarkCategories.length);
  for(const group of landmarkCategories) assert.ok(group.kinds.length);
});

test('each category uses the original item, price and perk, cheapest first',()=>{
  for(const {items} of groupedLandmarks()){
    const prices=items.map(([,item])=>item.price);
    assert.deepEqual(prices,[...prices].sort((a,b)=>a-b));
    for(const [kind,item] of items){
      assert.equal(item,goldStore[kind]);
      assert.ok(buildings[kind].name);
    }
  }
});

test('categories describe the structure or site rather than its bonus',()=>{
  const categoryOf=kind=>landmarkCategories.find(group=>group.kinds.includes(kind))?.id;
  for(const kind of ['moonbellHall','stargazingGazebo','trailStone']) assert.equal(categoryOf(kind),'facilities');
  for(const kind of ['dancingHen','prizeCarrot','paradePony']) assert.equal(categoryOf(kind),'artwork');
  for(const kind of ['irrigationWheel','scarecrowCouncil','runawayBarrow']) assert.equal(categoryOf(kind),'farming');
  for(const kind of ['jesterCorner','festivalBeacon']) assert.equal(categoryOf(kind),'entertainment');
});

test('all four Gold Store shelves stock exactly ten structures',()=>{
  assert.deepEqual(groupedLandmarks().map(({label,items})=>[label,items.length]),[
    ['Artwork',10],['Facilities',10],['Entertainment',10],['Farming',10],
  ]);
});
