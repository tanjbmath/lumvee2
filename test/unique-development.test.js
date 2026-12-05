import assert from 'node:assert/strict';
import test from 'node:test';
import { sectors } from '../src/settlement/definitions.js';
import { placementProblem } from '../src/settlement/layout.js';
import { snapshot } from '../preview/modern/fixture.js';
import { decodeSettlement, newSettlement, occupied, settleLesson, stepSettlement } from '../src/settlement/simulation.js';

const result = {score:80,difficulty:'medium'};
const quiz = (sector,id) => ({id,sector,activity:'arithmetic-practice'});
function commission(state,sector,id,roll) {
  state.gold = 999999;
  state.districts[sector].resource = 99999;
  return settleLesson(state,quiz(sector,id),result,()=>roll);
}

test('random construction excludes owned types, including starters and legacy copies', () => {
  for (const [sector,starter] of Object.entries({
    residential:'cottageRed', education:'school', commerce:'tradeStall', environment:'nursery',
  })) {
    const choices = new Set();
    for (const roll of [0,.12,.28,.58,.86,.999]) {
      const state = newSettlement();
      const original = state.buildings.find(p=>p.kind===starter && p.sector===sector);
      if (roll===.999) {
        // Older saves may contain a second copy already. Keep both, never add another.
        const copy=sectors[sector].plots.map(([x,z])=>({...original,id:'building-831',x,z,angle:0}))
          .find(p=>!placementProblem(p,state.buildings));
        assert.ok(copy,sector);
        state.buildings.push(copy);
      }
      const before = JSON.parse(JSON.stringify(state.buildings));
      const project = commission(state,sector,'new-development',roll);
      assert.equal(project.upgrade,false,sector);
      assert.ok(!before.some(p=>p.sector===sector && p.kind===project.pose.kind),sector);
      assert.deepEqual(decodeSettlement(JSON.stringify(state)).buildings,before);
      choices.add(project.pose.kind);
    }
    assert.ok(choices.size>1,sector);
  }
});

test('when no distinct development can be added, the quiz improves a current site in place', () => {
  const state = snapshot('forest');
  const sector = 'education';
  for (const district of Object.values(state.districts)) district.level=2;
  assert.ok([...sectors[sector].developments,sectors[sector].mature].every(kind=>state.buildings.some(p=>p.sector===sector && p.kind===kind)));
  const before = JSON.parse(JSON.stringify(state.buildings));
  const job = commission(state,sector,'full-district',.92);
  const original = before.find(p=>p.id===job.pose.id);
  assert.equal(job.upgrade,true);
  assert.deepEqual(job.pose,{...original,level:original.level+1,finish:job.pose.finish});
  assert.deepEqual(state.buildings,before);
  const restored = decodeSettlement(JSON.stringify(state));
  assert.deepEqual(restored.jobs,[job]);
  restored.jobs[0].elapsed=job.duration;
  const level = restored.districts[sector].level;
  assert.equal(stepSettlement(restored,0).length,1);
  assert.equal(restored.buildings.length,before.length);
  assert.equal(restored.districts[sector].level,level+1);
  assert.deepEqual(restored.buildings.find(p=>p.id===job.pose.id),job.pose);
  assert.equal(settleLesson(restored,quiz(sector,'full-district'),result,()=>assert.fail('Rerolled')),null);
  assert.deepEqual(occupied(restored),restored.buildings);
});
