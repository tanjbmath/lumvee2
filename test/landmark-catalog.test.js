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
