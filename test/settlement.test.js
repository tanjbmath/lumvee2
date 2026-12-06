import assert from 'node:assert/strict';
import test from 'node:test';
import { eraModel } from '../src/settlement/building-eras.js';
import { advise } from '../src/settlement/advisor.js';
import { createCitizens } from '../src/settlement/citizens.js';
import { developmentTier, developmentWeights, recruitmentChance } from '../src/settlement/rarity.js';
import { goldStore, healthClinic, landPlots, riverAt, sectors, tuning } from '../src/settlement/definitions.js';
import { entrance, makeNavigation, placementProblem } from '../src/settlement/layout.js';
import { chooseLesson, lessonMessage } from '../src/settlement/lessons.js';
import {
  buyPlot, buyStoreItem, canReachPlot, canUpgrade, conditions, decodeSettlement, energize, healthcareConditions, newSettlement, occupied,
  placeStoreItem, plotNeighbors, plotPrice, saveKey, settleLesson, settlementMilestone, startPlotBuilding, stepSettlement, storeBuildSites,
  townBonuses, upgradeCost,
} from '../src/settlement/simulation.js';
import { advanceTrade, cartPosition, marketCapacity, marketFull, shipmentValue, stockMarket } from '../src/settlement/trade.js';

const ample = () => {
  const state = newSettlement();
  state.gold = 2000;
  for (const district of Object.values(state.districts)) district.resource = 400;
  return state;
};

const request = (sector, id = 'round-1') => ({ sector, id, activity: 'arithmetic-practice' });
const result = { score: 80, difficulty: 'medium' };
const noIllness = () => 1;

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
  const village = createCitizens(state,noIllness);
  const phases = tick(state,village,105);
  assert.ok(state.gold > 34);
  assert.equal(state.districts.industry.activity,0);
  assert.ok(phases.moss.has('homeRest'));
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
  const village = createCitizens(state,noIllness);
  tick(state,village,10);
  village.snapshot();
  const restored = decodeSettlement(JSON.stringify(state));
  assert.deepEqual(restored.jobs,state.jobs);
  const elapsed = restored.jobs[0].elapsed;
  const phases = tick(restored,createCitizens(restored,noIllness),30);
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
  const village = createCitizens(state,noIllness);
  const phases = tick(state,village,56);
  for (const [id, expected] of [
    ['moss',['work','pick','carry','drop','inside','exit']],
    ['fenn',['work','pick','exportCarry','exportDrop']],
    ['poppy',['farmApproach','till','plant','water','grow','harvest','leaveField','exportCarry','exportDrop']],
    ['briar',['door','enter','inside','homeRest','homeExit']],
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
  for (const id of ['education','commerce','environment','healthcare']) delete legacy.districts[id];
  legacy.buildings = legacy.buildings.filter(pose => Object.hasOwn(legacy.districts,pose.sector));
  legacy.buildings[0].x = -9.3;
  legacy.citizens = [{ id: 'moss', x: -12, z: -7, phase: 'carry', elapsed: 4, duration: 0, round: 3, facing: .4 }];
  legacy.jobs = [{
    id: 'project-1', pose: { id: 'building-1', sector: 'industry', kind: 'sawmill', x: -6, z: -12, level: 1, angle: 0 },
    duration: 25, elapsed: 21, upgrade: false,
  }];
  legacy.nextId = 2;
  const restored = decodeSettlement(JSON.stringify(legacy));
  assert.equal(restored.version,8);
  assert.equal(restored.time,legacy.time);
  assert.equal(restored.gold,legacy.gold);
  assert.deepEqual(restored.buildings.slice(0,legacy.buildings.length),legacy.buildings);
  assert.deepEqual(restored.jobs,legacy.jobs);
  assert.equal(createCitizens(restored).people[0].phase,'carry');
  assert.equal(restored.districts.education.energizedAt,legacy.time);
  assert.equal(restored.buildings.length,legacy.buildings.length + 4);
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
  const phases = tick(state,createCitizens(state,noIllness),60);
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

test('project costs rise across all districts while the quiz discount still settles once', () => {
  const state = newSettlement();
  for (const sector of Object.keys(state.districts)) {
    assert.deepEqual(upgradeCost(state,sector),{ gold: 110, resource: 54 });
    state.districts[sector].level = 3;
    assert.deepEqual(upgradeCost(state,sector),{ gold: 166, resource: 86 });
  }
  state.gold = 166;
  state.districts.healthcare.resource = 85;
  assert.equal(canUpgrade(state,'healthcare'),false);
  state.districts.healthcare.resource = 86;
  const job = settleLesson(state,request('healthcare'),{ score:100,difficulty:'easy' },() => 0);
  assert.equal(job.pose.kind,'apothecary');
  assert.equal(166 - state.gold,Math.floor(166 * .78));
  assert.equal(86 - state.districts.healthcare.resource,Math.floor(86 * .78));
  assert.equal(canUpgrade(state,'healthcare'),false);
});

test('seven-district saves add Willowrest without replacing paid work or resetting progress', () => {
  const prior = ample();
  prior.version = 2;
  prior.time = 178;
  prior.forestMilestoneFloor = 2;
  delete prior.districts.healthcare;
  prior.buildings = prior.buildings.filter(pose=>pose.id !== healthClinic.id);
  prior.buildings.find(pose=>pose.id === 'home-east').x += .8;
  // A version 2 save already paid for this project at its then-current price.
  const job = { id:'project-1', pose:{ id:'building-1', sector:'industry', kind:'sawmill', x:-6,z:-12,angle:0,level:1 },
    elapsed:15, duration:25, upgrade:false };
  prior.jobs = [job];
  prior.lessons = [{ id:'finished-quiz', activity:'arithmetic-practice' }];
  prior.citizens = [{ id:'moss', x:-12,z:-7,facing:.4,phase:'carry',elapsed:4,duration:0,round:3 }];
  prior.nextId = 2;
  const restored = decodeSettlement(JSON.stringify(prior));
  assert.equal(restored.version,8);
  assert.equal(restored.gold,prior.gold);
  assert.equal(restored.time,prior.time);
  assert.equal(restored.forestMilestoneFloor,prior.forestMilestoneFloor);
  assert.deepEqual(restored.jobs,prior.jobs);
  assert.deepEqual(restored.citizens,prior.citizens);
  assert.deepEqual(restored.lessons,prior.lessons);
  assert.deepEqual(restored.buildings,[...prior.buildings,{ ...healthClinic,level:1 }]);
  assert.equal(restored.districts.healthcare.level,1);
  assert.deepEqual(decodeSettlement(JSON.stringify(restored)),restored);
});

test('industrial productivity raises illness risk and healthcare improves prevention and recovery', () => {
  const state = newSettlement();
  state.districts.industry.activity = 20;
  const quiet = healthcareConditions(state);
  state.districts.industry.activity = 100;
  assert.ok(healthcareConditions(state).illnessRate > quiet.illnessRate);
  state.districts.industry.level = 6;
  const busy = healthcareConditions(state);
  assert.ok(busy.illnessRate > quiet.illnessRate * 3);
  state.districts.healthcare.level = 5;
  const supported = healthcareConditions(state);
  assert.ok(supported.illnessRate < busy.illnessRate / 4);
  assert.ok(supported.restSeconds < busy.restSeconds);
});

test('unwell citizens stop work, visit Willowrest, and recover across a reload and clinic move', () => {
  const state = newSettlement();
  state.time = 100;
  const village = createCitizens(state,() => 0);
  const moss = village.people.find(person=>person.id === 'moss');
  moss.wellUntil = 0;
  village.step(.1);
  assert.equal(village.visual(moss).motion,'sitDown');
  assert.equal(village.visual(moss).unwell,true);
  assert.match(village.details(moss).activity,/Feeling unwell/);
  const phases = tick(state,village,45);
  assert.ok(phases.moss.has('careTravel'));
  assert.ok(phases.moss.has('careRest'));
  assert.equal(moss.phase,'careRest');
  assert.ok(phases.sage.has('carePour'));
  village.snapshot();

  const restored = decodeSettlement(JSON.stringify(state));
  const reloaded = createCitizens(restored,() => 0);
  const patient = reloaded.people.find(person=>person.id === moss.id);
  assert.equal(patient.phase,'careRest');
  assert.equal(patient.elapsed,moss.elapsed);
  assert.ok(reloaded.visual(patient).unwell);
  const clinic = restored.buildings.find(pose=>pose.id === healthClinic.id);
  const moved = { ...clinic, x:clinic.x + 3.8,angle:1.2 };
  assert.equal(placementProblem(moved,occupied(restored)),'');
  Object.assign(clinic,moved);
  reloaded.rebuild(clinic.id);
  assert.notEqual(patient.x,moss.x);
  assert.equal(patient.elapsed,moss.elapsed);
  const recovered = tick(restored,reloaded,tuning.healthcare.restSeconds + 3);
  assert.ok(recovered.moss.has('careRise'));
  assert.equal(reloaded.visual(patient).unwell,false);
  assert.ok(patient.wellUntil > restored.time);
  assert.ok(reloaded.people.filter(person=>person.careSlot != null).length <= tuning.healthcare.capacity);
});

test('woodland expansion requires a shared edge and charges Gold only once', () => {
  const state = ample();
  state.gold = 200_000;
  assert.equal(canReachPlot(state,'bridgewood'),true);
  assert.equal(canReachPlot(state,'eastgate'),true);
  assert.equal(canReachPlot(state,'beach'),true);
  assert.equal(buyPlot(state,'heronWood'),false);
  assert.equal(buyPlot(state,'pineRidge'),false);
  assert.equal(state.gold,200_000);
  assert.equal(plotPrice(state),5_000);
  assert.equal(buyPlot(state,'bridgewood'),true);
  assert.equal(buyPlot(state,'bridgewood'),false);
  assert.equal(state.gold,195_000);
  assert.equal(plotPrice(state),10_000);
  assert.deepEqual(plotNeighbors('mossGrove'),['heronWood','birchHollow']);
  assert.equal(buyPlot(state,'mossGrove'),false);
  const [x,z] = landPlots.heronWood.badge;
  const start = { x:0,z:0 };
  assert.equal(makeNavigation(occupied(state),state.ownedPlots).route(start,{x,z}),null);
  assert.equal(buyPlot(state,'heronWood'),true);
  assert.equal(plotPrice(state),20_000);
  assert.equal(buyPlot(state,'mossGrove'),true);
  assert.equal(canReachPlot(state,'fernGlade'),false);
  assert.equal(buyPlot(state,'eastgate'),true);
  assert.equal(buyPlot(state,'pineRidge'),false);
  assert.equal(buyPlot(state,'fernGlade'),true);
  assert.equal(canReachPlot(state,'pineRidge'),true);
  assert.equal(plotPrice(state),160_000);
  const nav = makeNavigation(occupied(state),state.ownedPlots);
  assert.deepEqual(nav.route(start,{x,z}).at(-1),{x,z});
  assert.equal(nav.clear({ x:riverAt(-6),z:-6 }),false);
  assert.equal(nav.clear({ x:riverAt(.72),z:.72 }),true);
});

test('beach ownership, paid construction and the permanent rest effect survive reload', () => {
  const legacy = ample();
  legacy.version = 3;
  delete legacy.ownedPlots;
  const state = decodeSettlement(JSON.stringify(legacy));
  state.gold = 6000;
  assert.deepEqual(state.ownedPlots,[]);
  state.districts.industry.level = 4;
  const stress = conditions(state).stressTarget;
  assert.equal(startPlotBuilding(state,'beach'),null);
  assert.equal(buyPlot(state,'beach'),true);
  assert.equal(conditions(state).stressTarget,stress);
  const project = startPlotBuilding(state,'beach');
  assert.equal(project.pose.kind,'beachPavilion');
  assert.equal(startPlotBuilding(state,'beach'),null);
  assert.equal(state.gold,780);
  assert.equal(conditions(state).stressTarget,stress);
  const loaded = decodeSettlement(JSON.stringify(state));
  assert.deepEqual(loaded.jobs,state.jobs);
  assert.deepEqual(loaded.ownedPlots,['beach']);
  const village = createCitizens(loaded,noIllness);
  const phases = tick(loaded,village,tuning.plotBuildSeconds + 1);
  assert.ok(phases.ash.has('build'));
  assert.equal(loaded.jobs.length,0);
  assert.equal(loaded.buildings.filter(pose=>pose.kind === 'beachPavilion').length,1);
  assert.equal(loaded.discoveries.length,0);
  assert.ok(conditions(loaded).stressTarget < stress);
  const moved = { ...project.pose,x:project.pose.x + 1,angle:.2 };
  assert.equal(placementProblem(moved,occupied(loaded),loaded.ownedPlots),'');
  assert.match(placementProblem({ ...moved,z:55 },occupied(loaded),loaded.ownedPlots),/clearing/);
  assert.deepEqual(decodeSettlement(JSON.stringify(loaded)),loaded);
});

test('Coppercross pays only when a loaded cart leaves and a paused market preserves the shipment', () => {
  const state = newSettlement();
  const before = state.gold;
  const cargo = ['timber','stone','produce'];
  state.districts.commerce.activity = 0;
  for (const item of cargo) assert.equal(stockMarket(state,item),true);
  for (let i=0;i<95;i++) stepSettlement(state,1);
  assert.equal(state.gold,before);
  assert.equal(state.trade.cart,null);
  assert.deepEqual(state.trade.stock,cargo);
  assert.equal(energize(state,'commerce'),true);
  advanceTrade(state,.1);
  const initialX = cartPosition(state.trade.cart).x;
  advanceTrade(state,tuning.trade.travelTime);
  assert.ok(cartPosition(state.trade.cart).x < initialX);
  assert.equal(state.trade.cart.phase,'loading');
  for (let i=0;i<cargo.length;i++) advanceTrade(state,tuning.trade.loadTime);
  assert.equal(state.trade.cart.phase,'outbound');
  assert.equal(state.gold,before);
  assert.deepEqual(state.trade.cart.cargo,cargo);
  assert.deepEqual(state.trade.stock,[]);
  const restored = decodeSettlement(JSON.stringify(state));
  restored.districts.commerce.activity = 0;
  advanceTrade(restored,tuning.trade.travelTime);
  assert.equal(restored.trade.cart.elapsed,0);
  assert.equal(restored.gold,before);
  energize(restored,'commerce');
  restored.trade.staffed = false;
  advanceTrade(restored,tuning.trade.travelTime);
  assert.equal(restored.trade.cart.elapsed,0);
  assert.equal(restored.gold,before);
  restored.trade.staffed = true;
  advanceTrade(restored,tuning.trade.travelTime);
  assert.equal(restored.gold,before + shipmentValue(restored,cargo));
  assert.equal(restored.trade.cart,null);
  advanceTrade(restored,tuning.trade.travelTime);
  assert.equal(restored.gold,before + shipmentValue(restored,cargo));
});

test('early commerce doubles shipment value before the mature rate, with plots and balances carried forward', () => {
  const prior = newSettlement();
  prior.version = 4;
  prior.ownedPlots = ['beach','bridgewood'];
  prior.gold = 27_000;
  delete prior.trade;
  const restored = decodeSettlement(JSON.stringify(prior));
  assert.deepEqual(restored.ownedPlots,prior.ownedPlots);
  assert.deepEqual(restored.trade,{stock:[],cart:null,staffed:true});
  assert.equal(restored.gold,prior.gold);
  assert.equal(plotPrice(restored),20_000);
  const low = shipmentValue(restored,['timber','produce']);
  restored.districts.commerce.level = 4;
  const mature=Math.round(5.25 * low);
  assert.equal(shipmentValue(restored,['timber','produce']),mature);
  restored.districts.agriculture.level = 4;
  assert.ok(shipmentValue(restored,['timber','produce']) > mature);
});

test('a Coppercross upgrade adds storage and the cart waits until the expanded store fills', () => {
  const state = ample();
  assert.equal(marketCapacity(state),3);
  stockMarket(state,'produce');
  stockMarket(state,'timber');
  const project = settleLesson(state,request('commerce'),result,() => 0);
  assert.ok(project);
  project.elapsed = project.duration;
  stepSettlement(state,0);
  assert.equal(marketCapacity(state),4);
  assert.equal(stockMarket(state,'stone'),true);
  assert.equal(marketFull(state),false);
  advanceTrade(state,1);
  assert.equal(state.trade.cart,null);

  const gold = state.gold;
  assert.equal(stockMarket(state,'produce'),true);
  assert.equal(marketFull(state),true);
  assert.equal(stockMarket(state,'produce'),false);
  advanceTrade(state,1);
  assert.equal(state.trade.cart.phase,'inbound');
  assert.equal(state.trade.cart.capacity,4);
  assert.equal(state.gold,gold);
  advanceTrade(state,tuning.trade.travelTime);
  advanceTrade(state,tuning.trade.loadTime);
  assert.equal(marketFull(state),false);
  assert.equal(state.trade.stock.length,3);
  assert.equal(state.gold,gold);
});

test('all eight districts can reveal a new model and keep the rolled finish across a save', () => {
  const state = ample();
  for (const [id,spec] of Object.entries(sectors)) {
    const job = settleLesson(state,request(id,id),{score:96,difficulty:'hard'},() => .9999);
    assert.equal(job.pose.kind,spec.developments.at(-1),id);
    assert.ok(Number.isInteger(job.pose.finish),id);
  }
  const loaded = decodeSettlement(JSON.stringify(state));
  assert.deepEqual(loaded.jobs,state.jobs);
  for (const job of loaded.jobs) job.elapsed = job.duration;
  stepSettlement(loaded,0);
  for (const job of state.jobs) assert.equal(loaded.buildings.find(p=>p.id===job.pose.id).finish,job.pose.finish);

  const first = ample(), second = ample();
  const firstDraws = [0,.02], secondDraws = [0,.98];
  const firstJob = settleLesson(first,request('industry'),result,() => firstDraws.shift());
  const secondJob = settleLesson(second,request('industry'),result,() => secondDraws.shift());
  assert.equal(firstJob.pose.kind,secondJob.pose.kind);
  assert.notEqual(firstJob.pose.finish,secondJob.pose.finish);
});

test('an established district can draw construction, recruitment or an in-place improvement', () => {
  const state = ample();
  const score = { score:100, difficulty:'hard' };
  const foundation = settleLesson(state,request('industry','foundation'),score,() => 0);
  foundation.elapsed = foundation.duration;
  stepSettlement(state,0);
  const checkpoint = JSON.stringify(state);

  const builds = decodeSettlement(checkpoint);
  const construction = settleLesson(builds,request('industry','construction'),score,() => .99);
  assert.equal(construction.upgrade,false);
  assert.notEqual(construction.pose.kind,foundation.pose.kind);
  assert.ok(sectors.industry.developments.includes(construction.pose.kind));

  const hires = decodeSettlement(checkpoint);
  const recruitment = settleLesson(hires,request('industry','recruitment'),score,() => 0);
  assert.equal(recruitment.type,'recruitment');
  assert.equal(hires.recruits.industry,foundation.pose.id);

  const improves = decodeSettlement(checkpoint);
  const improvement = settleLesson(improves,request('industry','improvement'),score,() => .6);
  const original = state.buildings.find(pose => pose.id === improvement.pose.id);
  assert.equal(improvement.upgrade,true);
  assert.deepEqual(improvement.pose,{ ...original, level:original.level + 1, finish:improvement.pose.finish });
  assert.notEqual(improvement.pose.finish,original.finish);
  const restored = decodeSettlement(JSON.stringify(improves));
  restored.jobs[0].elapsed = improvement.duration;
  assert.equal(stepSettlement(restored,0).length,1);
  assert.equal(restored.buildings.length,state.buildings.length);
  assert.deepEqual(restored.buildings.find(pose => pose.id === original.id),improvement.pose);
  assert.equal(restored.districts.industry.level,state.districts.industry.level + 1);
});

test('the Gold store allows district land and saves paid landmarks until placement', () => {
  const state = ample();
  state.gold = 24000;
  const districtSites = storeBuildSites(state,'trailStone');
  assert.deepEqual(districtSites.map(pose=>pose.sector),Object.keys(sectors));
  assert.equal(state.gold,24000);
  assert.equal(buyPlot(state,'beach'),true);
  assert.equal(buyPlot(state,'bridgewood'),true);
  const village = createCitizens(state,noIllness);
  const trailSites = storeBuildSites(state,'trailStone');
  const trail = trailSites.find(pose=>pose.sector === 'beach');
  assert.deepEqual(trailSites.map(pose=>pose.sector),['beach','bridgewood',...Object.keys(sectors)]);
  assert.equal(state.gold,9000);
  assert.deepEqual(village.bonuses,{walking:1,crops:1});
  assert.equal(placeStoreItem(state,'trailStone',trail),null);
  assert.equal(buyStoreItem(state,'trailStone'),true);
  assert.equal(buyStoreItem(state,'trailStone'),false);
  assert.equal(state.gold,9000 - goldStore.trailStone.price);
  assert.deepEqual(townBonuses(state),{walking:1,crops:1});
  const restored = decodeSettlement(JSON.stringify(state));
  assert.deepEqual(restored.unplacedLandmarks,['trailStone']);
  assert.equal(placeStoreItem(restored,'trailStone',{...trail,sector:'residential',x:12.2,z:-7.4}),null);
  assert.equal(placeStoreItem(restored,'trailStone',{...trail,sector:'pineRidge'}),null);
  assert.equal(placeStoreItem(restored,'trailStone',{...trail,x:500}),null);
  assert.deepEqual(placeStoreItem(restored,'trailStone',trail),trail);
  assert.equal(placeStoreItem(restored,'trailStone',trail),null);
  assert.equal(restored.gold,state.gold);
  assert.deepEqual(restored.unplacedLandmarks,[]);
  assert.equal(conditions(restored).stressTarget,conditions(state).stressTarget);

  const wheel = storeBuildSites(restored,'irrigationWheel').find(pose=>pose.sector === 'bridgewood');
  assert.equal(buyStoreItem(restored,'irrigationWheel'),true);
  assert.deepEqual(placeStoreItem(restored,'irrigationWheel',wheel),wheel);
  const after = decodeSettlement(JSON.stringify(restored));
  const afterVillage = createCitizens(after,noIllness);
  assert.deepEqual(afterVillage.bonuses,{walking:1.08,crops:1.2});
  assert.equal(after.buildings.find(pose=>pose.id===trail.id).sector,'beach');
  assert.equal(after.discoveries.length,0);
  assert.equal(after.districts.agriculture.level,1);
  assert.equal(after.districts.residential.level,1);
  const farmer = afterVillage.people.find(person=>person.id === 'poppy');
  farmer.phase = 'water';
  farmer.duration = farmer.elapsed = 0;
  afterVillage.step(.01);
  assert.equal(farmer.phase,'grow');
  assert.ok(farmer.duration < 3.5);
});

test('existing landmarks keep their saved placements and can be moved onto extra land', () => {
  const prior = ample();
  prior.version = 5;
  delete prior.unplacedLandmarks;
  const landmark = { id:'store-trailStone',kind:'trailStone',sector:'residential',x:17.9,z:-11.8,angle:0,level:1 };
  prior.buildings.push(landmark);
  const state = decodeSettlement(JSON.stringify(prior));
  assert.deepEqual(state.buildings.at(-1),landmark);
  assert.equal(townBonuses(state).walking,1.08);
  assert.equal(buyStoreItem(state,'trailStone'),false);
  assert.ok(storeBuildSites(state,'trailStone').some(pose=>pose.sector==='residential'));
  state.ownedPlots.push('eastgate');
  assert.equal(storeBuildSites(state,'trailStone')[0].sector,'eastgate');
});

test('recruitment is a paid, permanent surprise outcome with a real workplace and no duplicate worker', () => {
  const state = ample();
  const first = settleLesson(state,request('industry','build-first'),result,() => 0);
  assert.equal(first.pose.kind,'sawmill');
  first.elapsed = first.duration;
  stepSettlement(state,0);
  state.gold = 2000;
  state.districts.industry.resource = 400;
  const village = createCitizens(state,noIllness);
  const originalCount = village.people.length;
  const gold = state.gold;
  const reward = settleLesson(state,request('industry','hire-first'),result,() => 0);
  assert.deepEqual(reward,{type:'recruitment',sector:'industry'});
  assert.equal(state.recruits.industry,first.pose.id);
  assert.ok(state.gold < gold);
  assert.equal(state.jobs.length,0);
  assert.equal(state.districts.industry.level,3);
  assert.ok(state.discoveries.includes('workforce-industry'));
  assert.equal(settleLesson(state,request('industry','hire-first'),result,() => assert.fail('Duplicate roll')),null);
  village.rebuild();
  village.rebuild();
  assert.equal(village.people.length,originalCount+1);
  const phases = tick(state,village,60);
  assert.ok(phases['recruit-industry'].has('inside'));
  assert.ok(phases['recruit-industry'].has('exit'));
  village.snapshot();
  const restored = decodeSettlement(JSON.stringify(state));
  const loaded = createCitizens(restored,noIllness);
  assert.equal(loaded.people.filter(p=>p.id==='recruit-industry').length,1);
  assert.equal(loaded.details(loaded.people.find(p=>p.id==='recruit-industry')).occupation,'Artisan');
  restored.recruits.industry = 'invalid';
  assert.throws(()=>decodeSettlement(JSON.stringify(restored)));
});

test('a new farmer works a separate completed field and harvests crops', () => {
  const state = ample();
  const mill = settleLesson(state,request('agriculture','mill'),result,() => 0);
  mill.elapsed = mill.duration;
  stepSettlement(state,0);
  const field = settleLesson(state,request('agriculture','field'),result,() => 0);
  assert.equal(field.pose.kind,'secondField');
  field.elapsed = field.duration;
  stepSettlement(state,0);
  const reward = settleLesson(state,request('agriculture','hire'),result,() => 0);
  assert.equal(reward.type,'recruitment');
  const village = createCitizens(state,noIllness);
  const phases = tick(state,village,95);
  assert.ok(phases['recruit-agriculture'].has('till'));
  assert.ok(phases['recruit-agriculture'].has('water'));
  assert.ok(phases['recruit-agriculture'].has('harvest'));
  assert.ok(Object.values(state.crops[field.pose.id] ?? []).some(value=>value !== null));
});

test('rarity odds increase with difficulty and accuracy for every eligible district pool', () => {
  const difficulties = ['easy','medium','hard'];
  const ratio = (weights,tiers,minimum) => weights.reduce((sum,w,i)=>sum+(tiers[i]>=minimum?w:0),0)
    / weights.reduce((sum,w)=>sum+w,0);
  for (const [sector,spec] of Object.entries(sectors)) {
    const catalog = [...spec.developments,spec.mature].map(kind=>({kind}));
    // Every nonempty eligibility subset, including pools depleted of common rewards.
    for (let mask=1; mask < (1<<catalog.length); mask++) {
      const pool = catalog.filter((_,i)=>mask & (1<<i));
      const tiers = pool.map(({kind})=>developmentTier(sector,kind));
      for (const minimum of [1,2]) {
        if (!tiers.some(t=>t>=minimum) || !tiers.some(t=>t<minimum)) continue;
        const odds = difficulties.map(difficulty=>ratio(developmentWeights(sector,pool,{score:80,difficulty}),tiers,minimum));
        assert.ok(odds[0] > 0 && odds[0] < odds[1] && odds[1] < odds[2],sector);
        for (const difficulty of difficulties) {
          const scores = [10,50,100].map(score=>ratio(developmentWeights(sector,pool,{score,difficulty}),tiers,minimum));
          assert.ok(scores[0] < scores[1] && scores[1] < scores[2],sector);
        }
      }
    }
  }
  for (const score of [10,50,100]) {
    const odds = difficulties.map(difficulty=>recruitmentChance({score,difficulty}));
    assert.ok(odds[0] > 0 && odds[0] < odds[1] && odds[1] < odds[2] && odds[2] < 1);
  }
  for (const difficulty of difficulties) assert.ok(recruitmentChance({score:10,difficulty}) < recruitmentChance({score:100,difficulty}));
});

test('difficulty changes actual surprise selection without bypassing eligibility', () => {
  const fresh = ample();
  const initial = settleLesson(fresh,request('industry','initial'),{score:100,difficulty:'hard'},()=>.999);
  assert.equal(initial.pose.kind,sectors.industry.developments.at(-1));
  assert.notEqual(initial.pose.kind,sectors.industry.mature);
  initial.elapsed=initial.duration;
  stepSettlement(fresh,0);
  const source = JSON.stringify(fresh);
  for (const difficulty of ['easy','medium','hard']) {
    const state=decodeSettlement(source);
    const reward=settleLesson(state,request('industry','next'),{score:80,difficulty},()=>.20);
    assert.equal(reward.type === 'recruitment',difficulty !== 'easy');
    if (reward.type === 'recruitment') {
      const saved=decodeSettlement(JSON.stringify(state));
      assert.equal(saved.recruits.industry,initial.pose.id);
      assert.equal(settleLesson(saved,request('industry','next'),{score:100,difficulty:'hard'},()=>assert.fail('Reroll')),null);
      const subsequent=settleLesson(saved,request('industry','another'),{score:100,difficulty:'hard'},()=>0);
      assert.ok(subsequent?.pose);
    }
  }
});


test('all forty Gold Store landmarks keep their models and persist after purchase and placement', () => {
  assert.equal(Object.keys(goldStore).length,40);
  assert.ok(Object.values(goldStore).every(({price})=>price>=3500));
  for (const kind of Object.keys(goldStore)) {
    const state = ample();
    state.ownedPlots.push('beach');
    state.gold=100000;
    const [site] = storeBuildSites(state,kind);
    assert.ok(site,kind);
    assert.ok(buyStoreItem(state,kind),kind);
    assert.equal(buyStoreItem(state,kind),false);
    const restored = decodeSettlement(JSON.stringify(state));
    const placed = placeStoreItem(restored,kind,site);
    assert.deepEqual(placed,site);
    assert.equal(eraModel({...placed,era:'medieval'}),null);
    assert.deepEqual(decodeSettlement(JSON.stringify(restored)).buildings.at(-1),site);
  }
});


test('saved jobs cannot overwrite a different building or complete twice', () => {
  const state = ample();
  const project = settleLesson(state,request('industry'),result,()=>0);
  const copy = () => structuredClone(state);
  const duplicate = copy();
  duplicate.jobs.push({...project,id:'project-900'});
  assert.throws(()=>decodeSettlement(JSON.stringify(duplicate)),/Invalid Forest Epoch save/);
  const mismatched = copy();
  mismatched.jobs[0].upgrade = true;
  mismatched.jobs[0].pose.id = 'shop';
  assert.throws(()=>decodeSettlement(JSON.stringify(mismatched)),/Invalid Forest Epoch save/);
  mismatched.jobs[0].upgrade = false;
  assert.throws(()=>decodeSettlement(JSON.stringify(mismatched)),/Invalid Forest Epoch save/);
});
