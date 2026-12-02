import assert from 'node:assert/strict';
import test from 'node:test';
import { advise } from '../src/settlement/advisor.js';
import { createCitizens } from '../src/settlement/citizens.js';
import { entrance, makeNavigation, placementProblem } from '../src/settlement/layout.js';
import { chooseLesson, lessonMessage } from '../src/settlement/lessons.js';
import {
  canUpgrade, conditions, decodeSettlement, energize, newSettlement, occupied, saveKey, settleLesson,
  settlementMilestone, stepSettlement, upgradeCost,
} from '../src/settlement/simulation.js';

const ample = () => {
  const state = newSettlement();
  state.gold = 2000;
  for (const district of Object.values(state.districts)) district.resource = 400;
  return state;
};

const request = (sector, id = 'round-1') => ({ sector, id, activity: 'arithmetic-practice' });
const result = { score: 80, difficulty: 'medium' };

function tick(state, village, seconds) {
  const seen = Object.fromEntries(village.people.map(person => [person.id,new Set()]));
  for (let remaining = seconds; remaining > 0; remaining -= 0.08) {
    const dt = Math.min(0.08,remaining);
    village.step(dt);
    if (stepSettlement(state,dt).length) village.rebuild();
    for (const person of village.people) seen[person.id].add(person.phase);
  }
  return seen;
}

test('districts produce together, sleep, and recover without cancelling stress', () => {
  const state = newSettlement();
  const village = createCitizens(state);
  const phases = tick(state,village,85);
  assert.ok(state.gold > 34);
  assert.equal(state.districts.industry.activity,0);
  assert.ok(phases.moss.has('sleep'));
  const before = state.stress;
  assert.equal(energize(state,'industry'),true);
  assert.equal(energize(state,'industry'),false);
  assert.equal(state.stress,before);
  village.wakeDistrict('industry');
  assert.equal(state.districts.industry.activity,100);
  state.districts.industry.level = 4;
  const overloaded = conditions(state);
  state.districts.agriculture.level = 4;
  state.districts.residential.level = 4;
  state.districts.entertainment.level = 4;
  const balanced = conditions(state);
  assert.ok(balanced.food > overloaded.food);
  assert.ok(balanced.workers > overloaded.workers);
  assert.ok(balanced.stressTarget < overloaded.stressTarget);
});

test('lesson settlement is atomic, rolls once, and completes after reload', () => {
  const state = ample(), initialGold = state.gold;
  const cost = upgradeCost(state,'industry');
  assert.equal(settleLesson(state,request('industry'),{ ...result,score: 0 }),null);
  assert.equal(state.gold,initialGold);
  const job = settleLesson(state,request('industry'),result,() => 0);
  assert.equal(job.pose.kind,'sawmill');
  assert.equal(state.discoveries.length,0);
  assert.ok(state.gold < initialGold && state.gold >= initialGold - cost.gold);
  assert.equal(canUpgrade(state,'industry'),false);
  assert.equal(settleLesson(state,request('industry'),result,() => assert.fail('Duplicate quiz rerolled')),null);
  const village = createCitizens(state);
  tick(state,village,10);
  village.snapshot();
  const restored = decodeSettlement(JSON.stringify(state));
  assert.deepEqual(restored.jobs,state.jobs);
  const elapsed = restored.jobs[0].elapsed;
  const phases = tick(restored,createCitizens(restored),30);
  assert.ok(elapsed > 0);
  assert.deepEqual(restored.discoveries,['sawmill']);
  assert.ok(phases.ash.has('build'));
  assert.equal(restored.districts.industry.level,2);
  assert.equal(settleLesson(restored,request('industry'),result),null);
  assert.equal(restored.buildings.filter(pose => pose.id === job.pose.id).length,1);
  assert.notEqual(saveKey,'lumvee-epochs:local-expedition');
  assert.throws(() => decodeSettlement('{"version":0}'));
});

test('citizens work, transport and enter buildings, and alternate projects get their own builders', () => {
  const state = ample();
  const jobs = Object.keys(state.districts).map(sector => settleLesson(state,request(sector,sector),result,() => 0));
  assert.ok(jobs.every(Boolean));
  const village = createCitizens(state);
  const phases = tick(state,village,56);
  for (const [id, expected] of [
    ['moss',['work','pick','carry','drop','inside','exit']],
    ['fenn',['work','pick','carry','drop']],
    ['poppy',['farmApproach','till','plant','water','grow','harvest','leaveField','carry']],
    ['briar',['door','enter','inside','exit']],
    ['pip',['social','rest']],
    ['birch',['dispatch','carry','build','returnInside','standby']],
    ['plum',['dispatch','carry','build','returnInside','standby']],
    ['hazel',['dispatch','carry','build','returnInside','standby']],
  ]) {
    for (const phase of expected) assert.ok(phases[id].has(phase),`${id} never entered ${phase}`);
  }
  assert.equal(settlementMilestone(state),'Woodland village');
  assert.ok(state.crops.barley.some(at => at > 0));
  assert.ok(state.felledAt > 0);
});

test('valid rotated placements keep a full footprint and usable routes', () => {
  const state = newSettlement(), cottage = state.buildings.find(item => item.id === 'home-east');
  for (const pose of state.buildings) assert.equal(placementProblem(pose,state.buildings),'');
  const rotated = { ...cottage, x: 16, z: -9.4, angle: Math.PI / 3 };
  assert.equal(placementProblem(rotated,occupied(state)),'');
  const nearRoad = { ...rotated, x: 3, z: -9 };
  assert.match(placementProblem(nearRoad,occupied(state)),/inside/);
  const overNeighbor = { ...rotated, x: 6.6, z: -8.3 };
  assert.match(placementProblem(overNeighbor,occupied(state)),/Leave room/);
  const map = makeNavigation([...state.buildings.filter(item => item.id !== cottage.id),rotated]);
  const door = entrance(rotated), route = map.route({ x: 2, z: -6 },door);
  assert.deepEqual(route.at(-1),door);
  assert.ok(route.every(point => map.clear(point)));
});

test('citizen activity reflects their task and follows an indoor visit at the entrance', () => {
  const state = ample(), village = createCitizens(state);
  const moss = village.people.find(person => person.id === 'moss');
  moss.phase = 'work';
  assert.equal(village.details(moss).activity,'Chopping timber');
  moss.phase = 'carry';
  assert.equal(village.details(moss).activity,'Delivering timber');
  assert.equal(village.followPoint(moss),moss);
  moss.phase = 'inside';
  moss.placeId = 'shop';
  assert.match(village.details(moss).activity,/Working inside Woodcutters/);
  assert.deepEqual(village.followPoint(moss),entrance(state.buildings.find(building => building.id === 'shop')));

  const job = settleLesson(state,request('education'),result,() => 0);
  const ash = village.people.find(person => person.id === 'ash');
  ash.projectId = job.id;
  ash.phase = 'build';
  assert.equal(village.details(ash).occupation,'Builder');
  assert.equal(village.details(ash).district.name,'Owlcrest');
  assert.equal(village.details(ash).activity,'Working on a surprise project');
});

test('MiniSTEP keeps the approved origin and rotates compatible activities', () => {
  const frame = {}, topic = 'word-detective';
  const event = { isTrusted: true, origin: 'https://ministep.web.app', source: frame,
    data: { channel: 'lumvee-learning-house', type: 'entry-result', score: 70, tier: 'easy', completed: true, language: 'zh' } };
  assert.deepEqual(lessonMessage(event,frame,topic),{ type: 'completion',score: 70,difficulty: 'easy',language: 'zh' });
  assert.equal(lessonMessage({ ...event,source: {} },frame,topic),null);
  assert.equal(lessonMessage({ ...event,isTrusted: false },frame,topic),null);
  assert.equal(lessonMessage({ ...event,data: { ...event.data,completed: false } },frame,topic).type,'incomplete');
  const picked = chooseLesson('words',[{ activity: 'word-match' },{ activity: 'word-detective' }],() => 0);
  assert.equal(picked,'sentence-builder');
  const first = advise('welcome','mixed',null,() => 0);
  const second = advise('welcome','mixed',first,() => 0);
  assert.equal(first.language,'en');
  assert.equal(second.language,'ms');
});

test('the expanded map migrates existing saves with their placements, citizens and in-flight projects', () => {
  const legacy = ample();
  legacy.version = 1;
  legacy.time = 216.4;
  for (const id of ['education','commerce','environment']) delete legacy.districts[id];
  legacy.buildings = legacy.buildings.filter(pose => Object.hasOwn(legacy.districts,pose.sector));
  legacy.buildings[0].x = -9.3;
  legacy.citizens = [{ id: 'moss', x: -12, z: -7, phase: 'carry', elapsed: 4, duration: 0, round: 3, facing: .4 }];
  legacy.jobs = [{
    id: 'project-1', pose: { id: 'building-1', sector: 'industry', kind: 'sawmill', x: -6, z: -12, level: 1, angle: 0 },
    duration: 25, elapsed: 21, upgrade: false,
  }];
  legacy.nextId = 2;
  const restored = decodeSettlement(JSON.stringify(legacy));
  assert.equal(restored.version,2);
  assert.equal(restored.time,legacy.time);
  assert.equal(restored.gold,legacy.gold);
  assert.deepEqual(restored.buildings.slice(0,legacy.buildings.length),legacy.buildings);
  assert.deepEqual(restored.jobs,legacy.jobs);
  assert.equal(createCitizens(restored).people[0].phase,'carry');
  assert.equal(restored.districts.education.energizedAt,legacy.time);
  assert.equal(restored.buildings.length,legacy.buildings.length + 3);
  assert.deepEqual(decodeSettlement(JSON.stringify(restored)),restored);
});

test('expanded land supports layouts and developments beyond the original map', () => {
  const state = ample();
  const home = { ...state.buildings.find(pose => pose.id === 'home-east'), x: 22.1, z: -18.1, angle: .3 };
  assert.equal(placementProblem(home,occupied(state)),'');
  for (const sector of ['education','commerce','environment']) {
    const site = state.buildings.find(pose => pose.sector === sector);
    const nav = makeNavigation(occupied(state));
    const path = nav.route({ x: 0, z: 0 }, entrance(site));
    assert.deepEqual(path.at(-1),entrance(site));
    const job = settleLesson(state,request(sector,sector),result,() => 0);
    assert.equal(job.pose.sector,sector);
  }
  const phases = tick(state,createCitizens(state),60);
  for (const [id,expected] of [['clover','inside'],['saffron','drop'],['fern','tend']]) {
    assert.ok(phases[id].has(expected),`${id} never entered ${expected}`);
  }
  assert.equal(state.jobs.length,0);
  for (const district of ['education','commerce','environment']) assert.equal(state.districts[district].level,2);
  const before = conditions(state);
  for (const district of ['education','commerce','environment']) state.districts[district].level = 5;
  const after = conditions(state);
  assert.ok(after.industry > before.industry);
  assert.ok(after.entertainment > before.entertainment);
  assert.ok(after.agriculture > before.agriculture);
});
