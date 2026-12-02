import assert from 'node:assert/strict';
import test from 'node:test';
import { sectors } from '../src/settlement/definitions.js';
import { newCow } from '../src/settlement/husbandry.js';
import { makeNavigation } from '../src/settlement/layout.js';
import { animalPose, animalRewards, animalRoutes } from '../src/settlement/roaming-animals.js';
import { decodeSettlement, newSettlement, occupied, settleLesson } from '../src/settlement/simulation.js';

test('animal discoveries are paid once and remain after reload', () => {
  const state = newSettlement();
  state.gold = 99999;
  const build = (kind,sector,x,z) => {
    const id = `building-${state.nextId++}`;
    state.buildings.push({id,kind,sector,x,z,angle:0,level:1});
    return id;
  };
  state.recruits.environment = build('rangersLodge','environment',47.5,18.1);
  state.recruits.residential = build('cottageBlue','residential',14.6,-12.8);
  state.recruits.agriculture = build('secondField','agriculture',-16.6,12.9);
  state.cropField = state.recruits.agriculture;
  build('farmWell','agriculture',-5.6,12.5);
  build('pasture','agriculture',-7.2,18.5);
  state.cow = newCow();
  const result = {score:100,difficulty:'hard'};
  for (const reward of animalRewards) {
    const {id,sector} = reward;
    const request = {id,sector,activity:'arithmetic-practice'};
    state.districts[sector].resource = 9999;
    const {gold} = state;
    assert.deepEqual(settleLesson(state,request,result,()=>0),{type:'animals',sector,discovery:id});
    assert.ok(state.gold < gold);
    assert.equal(settleLesson(state,request,result,()=>assert.fail('Paid twice')),null);
  }
  const restored = decodeSettlement(JSON.stringify(state));
  for (const reward of animalRewards) {
    assert.ok(restored.discoveries.includes(reward.id));
    const layout = occupied(restored);
    const nav = makeNavigation(layout,restored.ownedPlots,reward.size*.44);
    const [left,right,top,bottom] = sectors[reward.sector].bounds;
    const routes = animalRoutes(reward,layout,restored.ownedPlots);
    assert.equal(routes.length,reward.homes.length);
    for (const [index,route] of routes.entries()) {
      const clips = new Set();
      for (let time=0; time<90; time+=.25) {
        const pose = animalPose(reward,route,time,index);
        clips.add(pose.clip);
        assert.ok(nav.clear(pose));
        assert.ok(pose.x >= left && pose.x <= right && pose.z >= top && pose.z <= bottom);
      }
      assert.ok(clips.has('Walk'));
      assert.ok(clips.has('Idle'));
    }
  }
});
