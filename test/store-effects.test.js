import test from 'node:test';
import assert from 'node:assert/strict';
import { goldStore, tuning } from '../src/settlement/definitions.js';
import { buyStoreItem, conditions, decodeSettlement, healthcareConditions, newSettlement,
  placeStoreItem, startPlotBuilding, stepSettlement, storeBuildSites, townBonuses } from '../src/settlement/simulation.js';
import { placedStorePerks, storeEffectText, storePerkCaps, storePerks } from '../src/settlement/store-effects.js';

const placement = kind => ({id:`store-${kind}`,kind});
const baseline = placedStorePerks([]);
const workload = () => {
  const state = newSettlement();
  state.districts.industry.level = 3;
  return state;
};
const near = (actual,expected) => assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} expected to be ${expected}`);

test('each Gold Store landmark has a gameplay effect, taking effect only after valid placement and surviving reload', () => {
  assert.deepEqual(Object.keys(storePerks).sort(),Object.keys(goldStore).sort());
  for (const [kind,{price,effect}] of Object.entries(goldStore)) {
    const state = newSettlement();
    state.gold = 100000;
    state.ownedPlots = ['pineRidge','eastgate','bridgewood','beach'];
    assert.equal(effect, storeEffectText(kind));
    assert.ok(effect.length > 0);
    assert.equal(buyStoreItem(state,kind),true,kind);
    assert.equal(state.gold,100000 - price);
    assert.deepEqual(placedStorePerks(state.buildings),baseline);
    assert.deepEqual(placedStorePerks(decodeSettlement(JSON.stringify(state)).buildings),baseline);
    const site = storeBuildSites(state,kind)[0];
    assert.ok(placeStoreItem(state,kind,site),kind);
    const expected = {...baseline,...storePerks[kind]};
    assert.deepEqual(placedStorePerks(state.buildings),expected);
    assert.deepEqual(placedStorePerks(decodeSettlement(JSON.stringify(state)).buildings),expected);
    assert.equal(buyStoreItem(state,kind),false);
    assert.equal(state.gold,100000 - price);
  }
});

test('standalone budgets increase with price; every stack adds value without reaching its ceiling', () => {
  const byPrice = Object.keys(goldStore).sort((a,b) => goldStore[a].price - goldStore[b].price);
  let previousBudget = 0;
  const placed = [];
  for (const kind of byPrice) {
    const budget = Object.values(storePerks[kind]).reduce((sum,n) => sum + n,0);
    assert.ok(budget > previousBudget, `${kind} must improve on cheaper landmarks`);
    previousBudget = budget;
    const before = placedStorePerks(placed);
    placed.push(placement(kind));
    const after = placedStorePerks(placed);
    for (const [effect,amount] of Object.entries(storePerks[kind])) {
      assert.ok(after[effect] > before[effect], `${kind} must add ${effect}`);
      assert.ok(after[effect] < storePerkCaps[effect]);
      if (before[effect] > 0) assert.ok(after[effect] < before[effect] + amount);
    }
  }
  const forward = placedStorePerks(placed), backward = placedStorePerks(placed.reverse());
  for (const effect of Object.keys(forward)) near(forward[effect],backward[effect]);
});

test('legacy movement and crop rates remain intact, and duplicate or non-store poses do not stack', () => {
  const state = newSettlement();
  state.buildings.push(placement('trailStone'),placement('irrigationWheel'));
  assert.deepEqual(townBonuses(state),{walking:1.08,crops:1.2});
  assert.deepEqual(placedStorePerks([{id:'other-id',kind:'skyFish'}]),baseline);
  assert.equal(placedStorePerks([placement('skyFish'),placement('skyFish')]).crops,26);
  state.buildings.push(placement('paradePony'),placement('prizeCarrot'));
  near(townBonuses(state).walking,1 + (8 + 20 * (1 - 8/22)) / 100);
  near(townBonuses(state).crops,1 + (20 + 24 * (1 - 20/35)) / 100);
});

test('recreation landmarks reduce workload pressure without immediately changing Gold or passive output', () => {
  const standard = workload(), festival = workload();
  festival.buildings.push(placement('dancingHen'));
  const standardStress = conditions(standard).stressTarget;
  near(conditions(festival).stressTarget,.1 + (standardStress - .1) * .73);
  stepSettlement(standard,1);
  stepSettlement(festival,1);
  assert.ok(festival.stress < standard.stress);
  assert.equal(festival.gold,standard.gold);
  assert.deepEqual(festival.districts,standard.districts);
});

test('premium clinic landmarks reduce risk and clinic recovery duration without disabling illness', () => {
  const standard = workload(), withPerks = workload();
  withPerks.buildings.push(placement('enchantedCauldron'),placement('silverStag'));
  const baseline = healthcareConditions(standard), improved = healthcareConditions(withPerks);
  near(improved.illnessRate,baseline.illnessRate * (1 - (15 + 22 * (1 - 15/35)) / 100));
  near(improved.restSeconds,baseline.restSeconds * .75);
  withPerks.districts.healthcare.level = 10;
  const lateGame = healthcareConditions(withPerks);
  assert.ok(lateGame.illnessRate > 0);
  assert.equal(lateGame.restSeconds,tuning.healthcare.shortestRest);
});

test('construction perks speed up a saved job without changing duration or duplicating completion', () => {
  const improved = newSettlement();
  improved.ownedPlots = ['beach','eastgate','bridgewood'];
  improved.gold = 100000;
  const job = startPlotBuilding(improved,'beach');
  assert.ok(job);
  job.elapsed = job.duration - 1.2;
  const standard = decodeSettlement(JSON.stringify(improved));
  for (const kind of ['squirrelCastle','giantJournal']) {
    assert.equal(buyStoreItem(improved,kind),true);
    assert.ok(placeStoreItem(improved,kind,storeBuildSites(improved,kind)[0]));
  }
  const restored = decodeSettlement(JSON.stringify(improved));
  assert.deepEqual(stepSettlement(restored,0),[]);
  assert.equal(restored.jobs[0].elapsed,job.duration - 1.2);
  assert.deepEqual(stepSettlement(standard,1),[]);
  const [completed] = stepSettlement(restored,1);
  assert.equal(completed.duration,job.duration);
  near(completed.elapsed,job.duration - .2 + (30 + 25 * (1 - 30/32)) / 100);
  assert.equal(restored.jobs.length,0);
  assert.equal(restored.buildings.filter(pose=>pose.id === job.pose.id).length,1);
  assert.deepEqual(stepSettlement(restored,1),[]);
});
