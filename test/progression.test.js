import assert from 'node:assert/strict';
import test from 'node:test';
import { createCitizens } from '../src/settlement/citizens.js';
import { sectors } from '../src/settlement/definitions.js';
import { forestProgress, forestReadiness } from '../src/settlement/progression.js';
import { decodeSettlement, newSettlement, settleLesson, stepSettlement } from '../src/settlement/simulation.js';

const districtIds = Object.keys(sectors);

function commission(state, sector, id = state.nextId, choose = .30) {
  state.gold = 10000;
  state.districts[sector].resource = 10000;
  return settleLesson(state,{ id:String(id),sector,activity:'arithmetic-practice' },
    { score:80,difficulty:'medium' },()=>choose);
}

function finish(state, job) {
  job.elapsed = job.duration;
  assert.deepEqual(stepSettlement(state,0),[job]);
}

test('a long watch and unfinished construction preserve the starter milestone', () => {
  const state = newSettlement();
  state.time = 86400;
  state.gold = 99999;
  state.districts.industry.activity = 100;
  const job = commission(state,'industry');
  assert.equal(forestProgress(state).stage.title,'First settlement');
  assert.equal(forestProgress(state).projects,0);
  assert.equal(forestProgress(state).ready,false);
  finish(state,job);
  assert.equal(forestProgress(state).projects,1);
  assert.equal(forestProgress(state).ready,false);
});

test('existing village titles, layouts and discoveries survive loading into the new milestones', () => {
  const state = newSettlement();
  delete state.forestMilestoneFloor;
  const cottage = state.buildings.find(building=>building.id === 'home-east');
  cottage.x += 1.8;
  for (const id of districtIds.slice(0,4)) state.districts[id].level = 4;
  state.discoveries = districtIds.slice(0,4).flatMap(id=>sectors[id].developments);
  const restored = decodeSettlement(JSON.stringify(state));
  const progress = forestProgress(restored);
  assert.equal(progress.stage.title,'Thriving town');
  assert.equal(progress.ready,false);
  assert.deepEqual(restored.buildings,state.buildings);
  assert.deepEqual(restored.discoveries,state.discoveries);
  assert.deepEqual(decodeSettlement(JSON.stringify(restored)),restored);
});

test('normal projects reach the Forest milestones in order and readiness still needs every district', () => {
  const state = newSettlement(), stages = new Set();
  for (let i = 0; i < forestReadiness.projects; i++) {
    const district = districtIds[i % districtIds.length];
    const before = forestProgress(state);
    assert.equal(before.ready,false);
    stages.add(before.stage.title);
    const job = commission(state,district);
    assert.ok(job);
    if (before.stageIndex < 2) assert.ok(job.pose.kind !== sectors[district].mature);
    finish(state,job);
  }
  const complete = forestProgress(state);
  assert.deepEqual([...stages],['First settlement','Woodland village','Growing township','Thriving town']);
  assert.equal(complete.ready,true);
  assert.equal(complete.projects,forestReadiness.projects);
  assert.equal(forestProgress(decodeSettlement(JSON.stringify(state))).ready,true);

  const weakDistrict = districtIds.at(-1);
  const missing = state.districts[weakDistrict].level - 3;
  state.districts[weakDistrict].level = 3;
  state.districts.industry.level += missing;
  assert.equal(forestProgress(state).projects,complete.projects);
  assert.equal(forestProgress(state).ready,false);
});

test('completed township buildings bring new routines and those citizens survive reload', () => {
  const state = newSettlement();
  const village = createCitizens(state,() => 1);
  for (let round = 0; round < 3; round++) {
    for (const sector of districtIds) finish(state,commission(state,sector,undefined,.999));
  }

  assert.ok(state.buildings.some(pose=>pose.kind === 'joinery'));
  assert.ok(state.buildings.some(pose=>pose.kind === 'storyPavilion'));
  assert.ok(!village.people.some(person=>person.id === 'wren' || person.id === 'lark'));
  village.rebuild();
  village.rebuild();
  const lark = village.people.find(person=>person.id === 'lark');
  const wren = village.people.find(person=>person.id === 'wren');
  assert.ok(lark && wren);
  assert.equal(village.people.filter(person=>person.id === 'lark').length,1);
  const tasks = { lark:new Set(), wren:new Set() };
  for (let i = 0; i < 1500; i++) {
    village.step(.05);
    stepSettlement(state,.05);
    tasks.lark.add(lark.phase);
    tasks.wren.add(wren.phase);
  }
  assert.ok(tasks.lark.has('social'));
  assert.ok(tasks.wren.has('craft'));
  assert.ok(tasks.wren.has('inside'));
  village.snapshot();
  const reloaded = createCitizens(decodeSettlement(JSON.stringify(state)));
  assert.equal(reloaded.people.find(person=>person.id === 'lark').phase,lark.phase);
  assert.equal(reloaded.people.find(person=>person.id === 'wren').placeId,wren.placeId);
});

test('mixed building and recruitment rewards preserve the route to epoch readiness', () => {
  const state = newSettlement();
  let hires = 0;
  for (let i = 0; i < 80 && !forestProgress(state).ready; i++) {
    const district = districtIds[i % districtIds.length];
    const before = forestProgress(state);
    const job = commission(state,district,`mixed-${i}`,i % 2 ? .05 : .999);
    assert.ok(job);
    if (job.type === 'recruitment') hires++;
    else if (job.pose) finish(state,job);
    assert.equal(forestProgress(state).projects,before.projects+1);
  }
  assert.ok(hires > 0);
  assert.ok(hires <= districtIds.length);
  assert.equal(forestProgress(state).ready,true);
  assert.equal(forestProgress(decodeSettlement(JSON.stringify(state))).ready,true);
});

test('districts rebuild their existing buildings before drawing new developments', () => {
  const state = newSettlement();
  state.districts.industry.level = 20;
  for (const sector of districtIds.filter(id => id !== 'industry')) state.districts[sector].level = 4;
  state.discoveries = districtIds.flatMap(id => [...sectors[id].developments,sectors[id].mature]);
  const second = {
    id:'building-100', kind:'forge', sector:'industry', x:-6, z:-12, angle:.25, level:1,
  };
  state.buildings.push(second);
  assert.ok(forestProgress(state).ready);

  finish(state,commission(state,'education','research-first',.999));
  finish(state,commission(state,'residential','housing-next',.999));
  const neighbors=structuredClone(state.buildings.filter(pose=>pose.sector!=='industry'));
  const shop = state.buildings.find(pose => pose.id === 'shop');
  const first = commission(state,'industry','rebuild-shop',0);
  assert.equal(first.upgrade,true);
  assert.deepEqual(first.pose,{ ...shop, era:'medieval', level:shop.level + 1 });
  assert.equal(shop.era,undefined);
  assert.equal(commission(state,'industry','busy'),null);

  const restored = decodeSettlement(JSON.stringify(state));
  finish(restored,restored.jobs[0]);
  const following = commission(restored,'industry','rebuild-forge',.999);
  assert.equal(following.upgrade,true);
  assert.deepEqual(following.pose,{ ...second, era:'medieval', level:second.level + 1 });
  assert.equal(restored.recruits.industry,undefined);
  finish(restored,following);

  const addition = commission(restored,'industry','new-site',.999);
  assert.equal(addition.upgrade,false);
  assert.equal(addition.pose.era,'medieval');
  assert.deepEqual(restored.buildings.filter(pose=>pose.sector!=='industry'),neighbors);
});
