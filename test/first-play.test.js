import test from 'node:test';
import assert from 'node:assert/strict';
import { createCitizens } from '../src/settlement/citizens.js';
import { firstPlayStage, firstReadyDistrict, watchFirstTask } from '../src/settlement/first-play.js';
import { canUpgrade, decodeSettlement, newSettlement, stepSettlement } from '../src/settlement/simulation.js';

test('the first-play guide is optional and does not start in older villages', () => {
  const fresh = newSettlement();
  assert.equal(firstPlayStage(fresh), 'worker');
  for (const stage of ['worker','quiz','done']) {
    fresh.firstPlayGuide = stage;
    assert.equal(firstPlayStage(decodeSettlement(JSON.stringify(fresh))), stage === 'done' ? null : stage);
  }
  delete fresh.firstPlayGuide;
  assert.equal(firstPlayStage(decodeSettlement(JSON.stringify(fresh))), null);
  fresh.firstPlayGuide = 'quiz';
  fresh.lessons.push({ id:'first',activity:'arithmetic' });
  assert.equal(firstPlayStage(fresh), null);
});

test('following a real worker advances only when an observed action finishes', () => {
  const state = newSettlement();
  const village = createCitizens(state,() => .5);
  const person = village.people.find(person => person.id === 'moss');
  const watch = watchFirstTask();
  let finished = false;
  for (let i = 0; i < 600 && !finished; i++) {
    const before = person.phase;
    village.step(.1);
    stepSettlement(state,.1);
    finished = watch(person,before,.1);
    if (finished) assert.deepEqual([before,person.phase],['work','pick']);
  }
  assert.ok(finished);
});

test('interrupted and missed motions do not count as watched', () => {
  const watch = watchFirstTask();
  const worker = { role:'farm', phase:'harvest' };
  assert.equal(watch(worker,'harvest',.6),false);
  worker.phase = 'sleep';
  assert.equal(watch(worker,'harvest',.3),false);
  watch(null);
  worker.phase = 'leaveField';
  assert.equal(watch(worker,'harvest',.1),false);
  worker.phase = 'harvest';
  assert.equal(watch(worker,'harvest',.7),false);
  worker.phase = 'leaveField';
  assert.equal(watch(worker,'harvest',.1),true);
});

test('the cue waits for normal quiz eligibility and falls back to the first ready district', () => {
  const state = newSettlement();
  const ready = id => canUpgrade(state,id);
  const order = Object.keys(state.districts);
  assert.equal(firstReadyDistrict(order,ready,'industry'),null);
  state.gold = 110;
  state.districts.agriculture.resource = 54;
  assert.equal(firstReadyDistrict(order,ready,'industry'),'agriculture');
  state.districts.industry.resource = 54;
  assert.equal(firstReadyDistrict(order,ready,'industry'),'industry');
});
