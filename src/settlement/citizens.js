import {finishFlowerPlanting,flowerSpot} from './flowers.js';
import {landscapeDecor} from './landscape.js';
import {findTownTreeSite,finishTownTreePlanting,maxTownTrees,plantingPhases} from './town-trees.js';
import {plotWalkName,plotWalkStations} from './plot-walk.js';
import { constructionMaterial, constructionReleaseTime, releaseConstructionMaterial } from './construction-material.js';
import { buildings, buildAreas, distance, freightRail, healthClinic, isPlotShelter, orchardTrees, tuning, workSites as sites } from './definitions.js';
import { entrance, fieldSpots, makeNavigation } from './layout.js';
import { deliver, energize, healthcareConditions, occupied, townBonuses } from './simulation.js';
import { exportsByRole, freightYard, marketHasRoom, stockMarket } from './trade.js';
import { recruitSpecs } from './recruits.js';
import { pastureOf } from './husbandry.js';
import { smithYard, smithPoint, smithPhases, smithLocalPhases, smithPayload } from './smithing.js';
import { barrowReward, barrowPhases, barrowMoving, planBarrow } from './logistics.js';
import { sawReward, sawPhases } from './carpentry.js';
import { fishingReward, fishingPhases, fishingAtBank, fishingWithRod, fishingWithCargo, fishingPlan } from './fishing.js';
import { buildingName, industrialEra, isIndustrialOrLater, isModernOrLater, spaceEra } from './building-eras.js';
import { millPhases, millPoint, millStations, millTimes } from './industrial-work.js';
import { industrialService, industrialServicePhases } from './industrial-services.js';
import { modernWorkPhases, modernWorkStation, modernWorkVisual } from './modern-work.js';

export const roster = [
  { id: 'moss', name: 'Moss', role: 'chop', sector: 'industry', model: 'hero', tint: '#ffe0ac', x: -15, z: -8.3, speed: 2.2 },
  { id: 'fenn', name: 'Fenn', role: 'mine', sector: 'industry', model: 'guardian', tint: '#e0d3b4', x: -13.5, z: -4, speed: 2.02 },
  { id: 'poppy', name: 'Poppy', role: 'farm', sector: 'agriculture', model: 'keeper', tint: '#ffc699', x: -11.1, z: 5.1, speed: 1.94 },
  { id: 'oat', name: 'Oat', role: 'farm', sector: 'agriculture', model: 'hero', tint: '#dbf5b4', x: -7.4, z: 8.4, speed: 2.1 },
  { id: 'briar', name: 'Briar', role: 'home', sector: 'residential', model: 'hero', tint: '#ebd3ff', x: 7.3, z: -3.7, speed: 2.04 },
  { id: 'maple', name: 'Maple', role: 'home', sector: 'residential', model: 'keeper', tint: '#ffd2c5', x: 11.8, z: -3.5, speed: 1.87 },
  { id: 'pip', name: 'Pip', role: 'play', sector: 'entertainment', model: 'guardian', tint: '#ead4ff', x: 12.4, z: 5.15, speed: 2.15 },
  { id: 'juniper', name: 'Juniper', role: 'play', sector: 'entertainment', model: 'keeper', tint: '#d1eeff', x: 15.8, z: 4.1, speed: 1.91 },
  { id: 'clover', name: 'Clover', role: 'study', sector: 'education', model: 'keeper', tint: '#ccdfff', x: 13.3, z: -29.7, speed: 1.95 },
  { id: 'saffron', name: 'Saffron', role: 'trade', sector: 'commerce', model: 'hero', tint: '#ffe1ac', x: 34.0, z: -4.65, speed: 2.3 },
  { id: 'fern', name: 'Fern', role: 'tend', sector: 'environment', model: 'hero', tint: '#d1edbd', x: 36.5, z: 12.6, speed: 2.02 },
  { id: 'ash', name: 'Ash', role: 'builder', sector: 'industry', model: 'guardian', tint: '#ffca99', x: -4, z: -2, speed: 2.95 },
  { id: 'birch', name: 'Birch', role: 'builder', sector: 'residential', model: 'hero', tint: '#e7ddb4', depot: 'home-west', x: 6.6, z: -6.5, speed: 2.68 },
  { id: 'plum', name: 'Plum', role: 'builder', sector: 'residential', model: 'keeper', tint: '#e9c6ae', depot: 'home-east', x: 12.2, z: -5.9, speed: 2.74 },
  { id: 'hazel', name: 'Hazel', role: 'builder', sector: 'industry', model: 'hero', tint: '#c8dfac', depot: 'shop', x: -10.7, z: -7.1, speed: 2.61 },
  { id: 'sage', name: 'Sage', role: 'healer', sector: 'healthcare', model: 'keeper', tint: '#d7efcc',
    ...entrance(healthClinic,1.65,2.9), speed: 2.08 },
];

const townshipRoster = [
  { id: 'lark', name: 'Lark', role: 'story', sector: 'entertainment', model: 'keeper', tint: '#ffd4b1',
    speed: 1.96, workplace: 'storyPavilion' },
  { id: 'wren', name: 'Wren', role: 'joiner', sector: 'industry', model: 'hero', tint: '#ebd593',
    speed: 2.15, workplace: 'joinery' },
];

export const animations = {
  idle: 'Idle', walk: 'Walking_A', run: 'Running_A', chop: '1H_Melee_Attack_Chop', mine: '2H_Melee_Attack_Chop',
  hammer: '1H_Melee_Attack_Chop', till: '2H_Melee_Attack_Chop',
  plant: 'PickUp', water: 'Use_Item', harvest: 'PickUp', pick: 'PickUp', drop: 'PickUp', talk: 'Interact', cheer: 'Cheer',
  play: 'Jump_Full_Short', sit: 'Sit_Floor_Idle', sitDown: 'Sit_Floor_Down', wake: 'Sit_Floor_StandUp',
  sleep: 'Lie_Idle', lieDown: 'Lie_Down', rise: 'Lie_StandUp', pour: 'Use_Item',
};

const care = tuning.healthcare;
const patientPhases = new Set(['careSit','careStand','careTravel','careRest','careRise']);
const strollPhases = new Set(['strollStart','strollLane','strollLook']);
const homePhases = new Set(['homeTravel','homeEnter','homeRest','homeExit']);
const homeKinds = new Set(['cabin','cottageRed','cottageBlue','roseCottage','guestHouse']);
export const isRestHome = pose => pose?.sector === 'residential' && homeKinds.has(pose.kind);
let plantingScenery;
const treeScenery=()=>plantingScenery??=landscapeDecor().filter(p=>['treeLarge','treeSmall','pine','mountain','rockTall','fence'].includes(p.name));
const strollTurns = {moss:1,juniper:2,ash:3};
const illnessEligible = new Set(['idle','travel','work','door','rest','homeTravel','social',...strollPhases]);
const phases = new Set(['idle', 'travel', 'work', 'pick', 'carry', 'drop', 'door', 'enter', 'inside', 'exit',
  'till', 'plant', 'water', 'grow', 'harvest', 'social', 'sitDown', 'sleep', 'lieDown', 'wake', 'rest', 'prepare', 'build',
  'standby','dispatch','return','returnInside','farmApproach','leaveField','tend','tendReturn','craft',
  'careSupplies','carePour','exportCarry','exportDrop','arrive','feedTravel','feedCow', ...smithPhases, ...barrowPhases, ...sawPhases, ...millPhases, ...industrialServicePhases, ...modernWorkPhases, ...fishingPhases, ...patientPhases, ...strollPhases, ...homePhases, 'homeLeaveWork']);
const fromArray = ([x,z]) => ({ x, z });
const loops = (list, index) => list[index % list.length];
const fieldPhases = new Set(['farmApproach','till','plant','water','grow','harvest','leaveField']);
const interiorPhases = new Set(['enter','inside','exit','standby','dispatch','returnInside','homeEnter','homeRest','homeExit','homeLeaveWork']);
const occupations = {
  chop: 'Woodcutter', mine: 'Miner', farm: 'Farmer', home: 'Resident', play: 'Villager',
  study: 'Student', trade: 'Trader', tend: 'Gardener', builder: 'Builder', story: 'Storyteller', joiner: 'Joiner', healer: 'Healer',
};
const goods = { chop: 'timber', joiner: 'timber', mine: 'stone', farm: 'crops', trade: 'trading crates', builder: 'building supplies' };
const outwardTasks = {
  chop: 'Heading to the timber grove', mine: 'Heading to the stone deposit', farm: 'Walking to the crop rows',
  trade: 'Going to collect trading crates', tend: 'Walking to the saplings', play: 'Heading to meet friends',
  story: 'Walking to the pavilion', joiner: 'Heading to the workbench',
};
const actions = {
  treeCarry:'Carrying a sapling', treeDig:'Digging a planting hole',
  treeSet:'Planting a tree', treeWater:'Watering the new tree',
  fishTravel:'Walking to the river', fishCast:'Casting the fishing line', fishWait:'Watching the float',
  fishReel:'Reeling in a fish', fishPack:'Packing the catch', fishCarry:'Carrying fish to the granary', fishDrop:'Delivering the catch',
  saw:'Sawing timber into planks', sawPick:'Collecting the cut timber',
  millFeed:'Feeding a log into the rollers', millCut:'Working the powered sawmill',
  millCollect:'Walking to the plank outlet', millPick:'Lifting cut planks from the rollers',
  barrowFetch:'Carrying timber to the wheelbarrow', barrowLoad:'Loading timber',
  barrowPush:'Pushing the loaded wheelbarrow', barrowUnload:'Unloading timber at the workshop',
  barrowReturn:'Returning the empty wheelbarrow', barrowPark:'Parking the wheelbarrow',
  smithTravel:'Walking to the smithing yard', smithApproach:'Approaching the anvil',
  smithStrike:'Hammering metal at the anvil', smithPick:'Collecting finished goods',
  smithExit:'Leaving the smithing yard', smithCarry:'Delivering crafted goods', smithDrop:'Unloading crafted goods',
  feedTravel: 'Taking feed to the pasture', feedCow: 'Feeding the cow',
  idle: 'Getting ready for the next task', farmApproach: 'Walking to a crop row',
  till: 'Preparing the soil', plant: 'Planting seeds', water: 'Watering the crop row',
  grow: 'Checking the growing crops', harvest: 'Harvesting crops', leaveField: 'Carrying crops out of the field',
  tend: 'Watering the saplings', social: 'Spending time with friends', rest: 'Finding a spot to rest',
  sitDown: 'Sitting down to rest', lieDown: 'Lying down to sleep', wake: 'Getting up',
  prepare: 'Heading to collect building supplies', dispatch: 'Leaving for a building job',
  return: 'Returning to the crew’s base', standby: 'Waiting for a building job', craft: 'Working timber at the bench',
  careSupplies: 'Getting a cup ready for a patient', carePour: 'Preparing a warm drink',
  careSit: 'Feeling unwell and taking a moment to rest', careStand: 'Getting up to visit Willowrest Clinic',
  careTravel: 'Walking to Willowrest Clinic to recover',
  careRest: 'Resting at Willowrest Clinic', careRise: 'Feeling better after a rest',
};

export function validRecord(record) {
  return record && phases.has(record.phase) && [record.x, record.z, record.facing, record.elapsed, record.duration].every(Number.isFinite)
    && record.elapsed >= 0 && record.duration >= 0 && Number.isSafeInteger(record.round) && record.round >= 0
    && (record.farmTurns == null || (Number.isSafeInteger(record.farmTurns) && record.farmTurns >= 0 && record.farmTurns <= 1))
    && (record.joinerCycles == null || (Number.isSafeInteger(record.joinerCycles) && record.joinerCycles >= 0))
    && (record.row == null || (Number.isInteger(record.row) && record.row >= 0 && record.row < 6))
    && (record.placeId == null || typeof record.placeId === 'string')
    && (record.resume == null || ['wake','rise'].includes(record.resume))
    && (record.wellUntil == null || (Number.isFinite(record.wellUntil) && record.wellUntil >= 0))
    && (!homePhases.has(record.phase) || typeof record.placeId === 'string')
    && (!patientPhases.has(record.phase) || (record.placeId === healthClinic.id
      && Number.isInteger(record.careSlot) && record.careSlot >= 0 && record.careSlot < care.capacity));
}

export function createCitizens(state, random = Math.random) {
  let nav = makeNavigation(occupied(state),state.ownedPlots);
  let millFrontages = new WeakMap(), walkStations=new Map();
  const walkStation=id=>{
    if(!state.ownedPlots.includes(id))return null;
    if(!walkStations.has(id))walkStations.set(id,plotWalkStations(nav,id));
    return walkStations.get(id);
  };
  function millFrontOpen(pose) {
    if (!millFrontages.has(pose)) {
      millFrontages.set(pose,nav.lineClear(millPoint(pose,millStations.feed),millPoint(pose,millStations.output))
        && nav.lineClear(millPoint(pose,-1.46,2.82),millPoint(pose,1.35,2.82)));
    }
    return millFrontages.get(pose);
  }
  let bonuses = townBonuses(state);
  const getBarrowPlan=()=>state.discoveries.includes(barrowReward)?planBarrow(occupied(state),state.ownedPlots):null;
  let barrowPlan=getBarrowPlan();
  const getFishingPlan=()=>state.discoveries.includes(fishingReward)?fishingPlan(occupied(state),state.ownedPlots,nav):null;
  let fishPlan=getFishingPlan();
  function citizenFrom(person, fallback) {
    const saved = Array.isArray(state.citizens) && state.citizens.find(record => record?.id === person.id);
    const hasPlace = (!interiorPhases.has(saved?.phase) || state.buildings.some(pose => pose.id === saved.placeId))
      && (!homePhases.has(saved?.phase) || state.buildings.some(p=>p.id===saved.placeId&&isRestHome(p)))
      && (!strollPhases.has(saved?.phase) || (Object.hasOwn(strollTurns,person.id) && state.ownedPlots.includes(saved.placeId)))
      && (!barrowPhases.includes(saved?.phase) || (person.id==='wren' && state.discoveries.includes(barrowReward)))
      && (!sawPhases.includes(saved?.phase) || (person.id==='wren' && state.discoveries.includes(sawReward) && state.buildings.some(p=>p.id===saved.placeId&&p.kind==='joinery')))
      && (!millPhases.includes(saved?.phase) || (person.id==='wren' && state.buildings.some(p=>p.id===saved.placeId&&p.kind==='joinery'&&isIndustrialOrLater(p.era))))
      && (!modernWorkPhases.includes(saved?.phase) || modernWorkStation(state.buildings.find(p=>p.id===saved.placeId)))
      && (!industrialServicePhases.includes(saved?.phase) || industrialService(state.buildings.find(p=>p.id===saved.placeId)))
      && (!fishingPhases.includes(saved?.phase) || (person.id==='recruit-agriculture' && state.discoveries.includes(fishingReward) && state.buildings.some(p=>p.id===saved.placeId&&p.kind==='granary')));
    const start = hasPlace && validRecord(saved) ? saved : fallback;
    return { ...person, ...start, wellUntil: start.wellUntil ?? state.time + care.grace,
      careSlot: patientPhases.has(start.phase) ? start.careSlot : null, path: null, moving: false };
  }
  const people = roster.map((person,i) => citizenFrom(person,{
    x: person.x, z: person.z, facing: 0, phase: person.depot ? 'standby' : 'idle',
    elapsed: 0, duration: .25 + i * .37, round: 0, placeId: person.depot,
  }));
  const byId = id => state.buildings.find(building => building.id === id);
  const workplace = person => state.buildings.find(pose => pose.kind === person.workplace);
  function welcomeTownshipCitizens() {
    for (const person of townshipRoster) {
      if (people.some(current=>current.id === person.id)) continue;
      const place = workplace(person);
      if (!place) continue;
      const indoor = buildings[place.kind].indoor;
      people.push(citizenFrom(person,{
        ...entrance(place,indoor ? -.9 : 1.1), facing: place.angle,
        phase: indoor ? 'exit' : 'idle', elapsed: 0, duration: 1.35, round: 0, placeId: place.id,
      }));
    }
  }
  function welcomeRecruits() {
    for (const [sector,siteId] of Object.entries(state.recruits ?? {})) {
      const id = `recruit-${sector}`;
      if (people.some(person => person.id === id)) continue;
      const site = byId(siteId), spec = recruitSpecs[sector];
      if (!site || !spec) continue;
      people.push(citizenFrom({
        id, name:spec.name, role:sector === 'agriculture' ? 'farm' : 'staff',
        sector, model:spec.model, tint:spec.tint, speed:2.03, recruitSite:siteId,
      },{
        ...nav.project(entrance(site,1.25)), facing:site.angle, phase:'arrive',
        elapsed:0, duration:0, round:0, placeId:siteId,
      }));
    }
  }
  welcomeTownshipCitizens();
  welcomeRecruits();
  const activeProject = person => {
    const available = state.jobs.filter(job => !people.some(other => other !== person && other.projectId === job.id));
    const principal = people.find(other => other.id === 'ash');
    return available[person.depot && !principal.projectId ? 1 : 0];
  };

  function snapshot() {
    state.citizens = people.map(({ id, x, z, facing, phase, elapsed, duration, round, placeId, projectId, row, resume, wellUntil, careSlot, joinerCycles, farmTurns }) =>
      (plantingPhases.includes(phase) ? {id,x,z,facing,phase:'idle',elapsed:0,duration:1,round,wellUntil} :
      { id, x, z, facing, phase, elapsed, duration, round, placeId, projectId, row, resume, wellUntil, careSlot, joinerCycles, farmTurns }));
  }
  function face(person, target) {
    person.facing = Math.atan2(target.x - person.x, target.z - person.z);
  }
  function phase(person, next, duration = 0) {
    person.phase = next;
    person.elapsed = 0;
    person.duration = duration;
    person.path = null;
  }
  function table(person) {
    const cottages = state.buildings.filter(b => b.sector === 'residential' && buildings[b.kind].indoor);
    const home = loops(cottages, person.round + Number(person.id === 'maple'));
    const shops = state.buildings.filter(b => b.sector === 'industry' && buildings[b.kind].indoor);
    const shop = loops(shops, person.round);
    const fields = state.buildings.filter(b => b.sector === 'agriculture' && buildings[b.kind].style === 'field');
    const reserved = state.recruits?.agriculture;
    const availableFields = person.recruitSite && person.role === 'farm'
      ? fields.filter(item => item.id === person.recruitSite)
      : fields.filter(item => item.id !== reserved);
    const field = fields.find(item => item.id === person.placeId) ?? loops(availableFields.length ? availableFields : fields, person.round);
    const windmills = state.buildings.filter(b => b.sector === 'agriculture' && buildings[b.kind].indoor);
    const fieldIndex = person.id === 'poppy' ? person.round * 2 % 3 : 3 + person.round * 2 % 3;
    const row = person.row ?? fieldIndex;
    const { plant, edge: fieldEdge, work: fieldWork } = fieldSpots(field)[row];
    const recreation = state.buildings.filter(b => b.sector === 'entertainment' && b.kind !== 'camp');
    const shelters = person.role === 'play' && person.round % 6 === person.id.length % 3
      ? state.buildings.filter(isPlotShelter) : [];
    const venue = shelters.length ? loops(shelters,Math.floor(person.round / 6) + Number(person.id === 'juniper'))
      : recreation.length && person.round % 2 ? loops(recreation, person.round) : byId('green');
    return { home, shop, field, plant, fieldEdge, fieldWork, row, venue, mill: loops(windmills, person.round) };
  }
  function move(person, target, dt, direct = false, navigation=nav) {
    if (!person.path) {
      if (!direct) {
        Object.assign(person, navigation.project(person));
        target = navigation.project(target);
      }
      person.path = direct ? [target] : navigation.route(person, target);
      if (!person.path) return false;
    }
    const pace = barrowMoving.includes(person.phase) ? .76 : person.phase === 'careTravel' ? care.walkSpeed
      : ['enter','exit','dispatch','returnInside','homeEnter','homeExit','homeLeaveWork'].includes(person.phase) ? .64 : direct ? 1 : bonuses.walking;
    let budget = dt * person.speed * pace;
    while (person.path.length && budget > 0) {
      const next = person.path[0], gap = distance(person, next);
      if (gap > 0.008) face(person, next);
      if (gap <= budget) {
        person.x = next.x;
        person.z = next.z;
        budget -= gap;
        person.path.shift();
      } else {
        person.x += (next.x - person.x) * budget / gap;
        person.z += (next.z - person.z) * budget / gap;
        budget = 0;
      }
    }
    person.moving = person.path.length > 0;
    return !person.moving;
  }
  const pausePoint = person => {
    if (person.recruitSite) return entrance(byId(person.recruitSite),2.4);
    if (person.workplace) return entrance(workplace(person),1.8);
    const [x, z] = { chop: [-13.7, -3.4], mine: [-12.1, -3.25], farm: person.id === 'poppy' ? [-5.8, 4.8] : [-7.8, 5.7],
      home: person.id === 'briar' ? [4.3, -3.8] : [10.3, -3.5], play: person.id === 'pip' ? [10, 3.7] : [16.3, 3.95], builder: [-5, -1.9],
      study: [11.6,-28.1], trade: [36.4,-2.9], tend: [34.1,12.0] }[person.role];
    return fromArray([x,z]);
  };
  const woodSpot = role => ({ x: sites[role].x + sites[role].reach, z: sites[role].z + 0.2 });
  const delivery = (person, t) => person.role === 'farm'
    ? (t.mill ? entrance(t.mill) : { x: -6.1, z: 2.35 })
    : entrance(t.shop, 1.13);
  const dueForRest = person => state.districts[person.sector].activity < 24 && (person.round % 3 !== (person.id.length % 3));
  const isLying = person => person.id === 'oat' || person.id === 'pip' || person.id === 'moss';
  const homeBreakDuration = person => 4 + person.id.length % 3;
  function beginHomeTravel(person) {
    const choices=state.buildings.filter(isRestHome).map(home=>{
      const door=entrance(home);
      const occupants=people.filter(p=>p!==person && homePhases.has(p.phase) && p.placeId===home.id).length;
      return {home,door,cost:distance(person,door)+occupants*2.5};
    }).sort((a,b)=>a.cost-b.cost||a.home.id.localeCompare(b.home.id));
    const start=nav.project(person);
    for(const {home,door} of choices){
      if(!nav.clear(door))continue;
      const path=nav.route(start,door);
      if(!path)continue;
      Object.assign(person,start);
      person.placeId=home.id;person.projectId=null;person.row=null;
      phase(person,'homeTravel');
      person.path=path;
      return true;
    }
    return false;
  }
  function beginHomeBreak(person) {
    person.moving=false;
    phase(person,'homeRest',homeBreakDuration(person));
  }

  const exportsThisRound = person => Object.hasOwn(exportsByRole,person.role) && marketHasRoom(state)
    && (person.round + Number(person.id === 'moss')) % 2 === 0;
  const clinic = () => byId(healthClinic.id);
  const clinicPorch = side => {
    const place = clinic(), porch = entrance(place,1.65,side);
    return nav.clear(porch) ? porch : entrance(place);
  };
  const patientSeat = person => clinicPorch((person.careSlot - (care.capacity - 1) / 2) * 1.55);

  function finish(person) {
    person.round++;
    person.placeId = null;
    person.projectId = null;
    person.row = null;
    phase(person, 'idle', 0.9);
  }

  function stepPatient(person, dt, restSeconds) {
    person.moving = false;
    person.elapsed += dt;
    if(plantingPhases.includes(person.phase)){plantingStep(person,dt);return;}
    const ready = person.elapsed >= person.duration;
    switch (person.phase) {
      case 'careSit':
        if (ready) phase(person,'careStand',.95);
        break;
      case 'careStand':
        if (ready) phase(person,'careTravel');
        break;
      case 'careTravel':
        if (move(person,patientSeat(person),dt) || (!person.path && move(person,entrance(clinic()),dt))) {
          face(person,entrance(clinic(),3,person.careSlot - 1));
          phase(person,'careRest',restSeconds);
        }
        break;
      case 'careRest':
        if (ready) phase(person,'careRise',.95);
        break;
      case 'careRise':
        if (ready) {
          person.wellUntil = state.time + care.recoveryGrace;
          person.careSlot = null;
          finish(person);
        }
        break;
    }
  }

  function startModernWork(person, pose) {
    const station = modernWorkStation(pose);
    if (!station || !nav.clear(station.target) || people.some(other => other !== person
      && other.placeId === pose.id && modernWorkPhases.includes(other.phase))) return false;
    person.placeId = pose.id;
    phase(person, 'modernApproach');
    return true;
  }
  function beginCropVisit(person, t) {
    // Let any existing farmer finish a row already in the reserved field.
    if (person.recruitSite && people.some(other => other !== person && other.role === 'farm'
      && other.placeId === person.recruitSite && other.row === t.row)) return false;
    person.placeId = t.field.id;
    person.row = t.row;
    if (person.id==='recruit-agriculture' && fishPlan) person.farmTurns=1;
    phase(person,'travel');
    return true;
  }
  function afterModernWork(person, station, completed, t) {
    switch (station.spec.after) {
      case 'wood':
        person.placeId=null;
        phase(person,'travel');
        break;
      case 'field':
        if (!beginCropVisit(person,t)) finish(person);
        break;
      case 'social':
        // Failed staging still gets the original recreation visit.
        phase(person,completed?'social':'travel',completed?4.2:0);
        break;
      default: phase(person,station.spec.after,station.spec.after==='drop'?.95:0);
    }
  }
  function beginStroll(person){
    if(!Object.hasOwn(strollTurns,person.id) || person.round%6!==strollTurns[person.id]
      || dueForRest(person) || !state.ownedPlots.length
      || people.some(p=>strollPhases.has(p.phase)))return false;
    const options=state.ownedPlots.map(id=>[id,walkStation(id)])
      .filter(([,station])=>station?.enter)
      .sort((a,b)=>distance(person,a[1].enter)-distance(person,b[1].enter));
    for(const [id,station] of options){
      if(distance(person,station.enter)>42)break;
      const path=nav.route(person,station.enter);
      if(!path)continue;
      let length=0,previous=person;
      for(const point of path){length+=distance(previous,point);previous=point;}
      if(length>48)continue;
      person.placeId=id;phase(person,'strollStart');
      person.path=path;
      return true;
    }
    return false;
  }

  function beginFlowerWork(person){
    if(person.id!=='fern')return false;
    const bed=state.garden?.beds.find(p=>p.plantedAt===null&&p.x!==null);
    if(!bed||!flowerSpot(state,bed,undefined,undefined,'environment'))return false;
    const point={x:bed.x,z:bed.z};
    for(const [dx,dz] of [[0,.89],[0,-.89],[.89,0],[-.89,0]]){
      const stand={x:point.x+dx,z:point.z+dz};
      if(!nav.clear(stand))continue;
      const origin=nav.project(person),route=nav.route(origin,stand);
      if(!route)continue;
      Object.assign(person,origin);
      person.treeSite={point,stand,route,flower:bed.id};
      phase(person,'treeCarry',78);
      person.path=route;
      return true;
    }
    return false;
  }

  function beginPlanting(person){
    if(person.id!=='fern'||state.time<(state.nextTreeAt??66) || (state.townTrees?.length??0)>=maxTownTrees)return false;
    const site=findTownTreeSite(state,nav,{x:person.x,z:person.z},treeScenery(),random);
    state.nextTreeAt=state.time+(site?76+random()*34:22);
    if(!site)return false;
    person.treeSite=site;
    phase(person,'treeCarry',78);
    person.path=site.route;
    return true;
  }
  function plantingStep(person,dt){
    const site=person.treeSite;
    if(!site){finish(person);return;}
    if(site.flower){
      const bed=state.garden?.beds.find(p=>p.id===site.flower);
      if(!bed||bed.x!==site.point.x||bed.z!==site.point.z){person.treeSite=null;finish(person);return;}
    }
    if(person.phase==='treeCarry'){
      if(move(person,site.stand,dt)){face(person,site.point);phase(person,'treeDig',2.7);}
      else if(person.elapsed>=person.duration){person.treeSite=null;finish(person);}
    }else if(person.phase==='treeDig'&&person.elapsed>=person.duration)phase(person,'treeSet',1.65);
    else if(person.phase==='treeSet'&&person.elapsed>=person.duration){
      const tree=site.flower||finishTownTreePlanting(state,site,nav,treeScenery());
      if(tree)phase(person,'treeWater',1.8);
      else {person.treeSite=null;finish(person);}
    }else if(person.phase==='treeWater'&&person.elapsed>=person.duration){
      if(site.flower)finishFlowerPlanting(state,site.flower);
      person.treeSite=null;finish(person);
    }
  }

  function stepPerson(person, dt) {
    const t = table(person), { role } = person;
    const project = role === 'builder' ? activeProject(person) : null;
    const job = person.projectId && state.jobs.find(entry => entry.id === person.projectId);
    const work = role === 'chop' || role === 'mine';
    const isBuilder = role === 'builder';
    const local = ['study','trade','tend'].includes(role)
      ? state.buildings.filter(b => b.sector === person.sector && (role !== 'study' || buildings[b.kind].indoor))
      : [];
    person.moving = false;
    person.elapsed += dt;
    if(plantingPhases.includes(person.phase)){plantingStep(person,dt);return;}
    const ready = person.elapsed >= person.duration;
    const site = role === 'farm' ? t.fieldEdge : work ? woodSpot(role) : null;
    const namedPlace = byId(person.placeId);
    const venue = namedPlace ?? t.venue;
    if (isBuilder && person.projectId && !job) {
      finish(person);
      if (person.depot) { person.placeId = person.depot; phase(person,'return'); }
      return;
    }
    switch (person.phase) {
      case 'arrive':
        if (move(person,entrance(byId(person.recruitSite),2.8),dt)) finish(person);
        break;
      case 'standby':
        if (project) {
          person.projectId = project.id;
          Object.assign(person, entrance(namedPlace,-.9));
          phase(person,'dispatch');
        } else if (!isRestHome(namedPlace) && person.elapsed >= 4 && dueForRest(person)
          && state.buildings.some(isRestHome)) {
          phase(person,'homeLeaveWork');
        }
        break;
      case 'homeLeaveWork':
        if(!namedPlace){finish(person);break;}
        if(move(person,entrance(namedPlace),dt,true)){
          if(project){person.placeId=null;person.projectId=project.id;phase(person,'prepare');}
          else if(!beginHomeTravel(person))finish(person);
        }
        break;
      case 'dispatch':
        if (move(person,entrance(namedPlace),dt,true)) phase(person,'prepare');
        break;
      case 'return':
        if (move(person,entrance(namedPlace),dt)) phase(person,'returnInside');
        break;
      case 'returnInside':
        if (move(person,entrance(namedPlace,-.9),dt,true)) phase(person,'standby');
        break;
      case 'idle':
        if (!ready) break;
        if (isBuilder && project) {
          person.projectId = project.id;
          phase(person, 'prepare');
        } else if (role === 'healer' && !dueForRest(person)) {
          person.placeId = healthClinic.id;
          if (!(person.round%2===0 && startModernWork(person,byId(healthClinic.id)))) {
            phase(person,person.round%2===0 && industrialService(byId(healthClinic.id))?'industrialApproach':'careSupplies');
          }
        } else if (person.id==='fern'&&beginFlowerWork(person)) {
          break;
        } else if (beginStroll(person)) {
          break;
        } else if (dueForRest(person) || isBuilder) {
          phase(person, 'rest');
        } else if(beginPlanting(person)){
          break;
        } else if (person.id==='recruit-agriculture' && fishPlan && person.farmTurns===1) {
          person.farmTurns=0;
          person.placeId=fishPlan.granaryId;
          phase(person,'fishTravel');
        } else if (person.id === 'poppy' && state.cow && pastureOf(state) && person.round % 3 === 0) {
          person.placeId=pastureOf(state).id;
          phase(person,'feedTravel');
        } else if (person.id==='recruit-industry' && smithYard(state) && person.round%2===0) {
          person.placeId=smithYard(state).id;
          phase(person,'smithTravel');
        } else if (role === 'staff') {
          person.placeId = person.recruitSite;
          phase(person,'door');
        } else if (person.workplace) {
          person.placeId = workplace(person).id;
          phase(person,'travel');
        } else if (role === 'study' || role === 'trade' || role === 'tend') {
          const place = loops(local,person.round);
          person.placeId = place.id;
          if (role!=='study' || !startModernWork(person,place)) {
            phase(person,role==='study' && industrialService(place) ? 'industrialApproach' : role==='study' ? 'door' : 'travel');
          }
        } else if (role === 'home') {
          person.placeId = t.home.id;
          if (!(person.round%2===0 && startModernWork(person,t.home))) {
            phase(person,person.round%2===0 && industrialService(t.home)?'industrialApproach':'door');
          }
        } else if (role === 'play') {
          person.placeId = t.venue.id;
          if (!startModernWork(person,t.venue)) phase(person, buildings[t.venue.kind].indoor ? 'door' : 'travel');
        } else {
          // Station work adds no resources and never reserves a crop row; the usual visit follows it.
          if (person.id==='moss' && person.round%5===2
            && startModernWork(person,state.buildings.find(p=>p.kind==='workshop'))) break;
          if (role==='farm' && person.round%5===2) {
            const irrigation=state.buildings.find(p=>p.kind==='farmWell');
            const inspection=person.id==='poppy' && Math.floor(person.round/5)%2===0 ? irrigation : t.field;
            if (startModernWork(person,inspection)) break;
          }
          if (role === 'farm') beginCropVisit(person,t);
          else phase(person,'travel');
        }
        break;
      case 'travel': {
        if (person.workplace) {
          const joiner = role === 'joiner';
          if (joiner && isIndustrialOrLater(namedPlace.era) && millFrontOpen(namedPlace)) {
            const feed = millPoint(namedPlace,millStations.feed);
            if (move(person,feed,dt)) {
              face(person,millPoint(namedPlace,millStations.feed,millStations.intake));
              phase(person,'millFeed',millTimes.feed);
            }
            break;
          }
          const front = entrance(namedPlace,.78,joiner ? 1.34 : 0);
          if (move(person,front,dt)) {
            face(person,joiner ? entrance(namedPlace,-.08,1.34) : entrance(namedPlace,2.9));
            // Count actual workshop visits, not rest/healthcare rounds.
            let sawing=false;
            if(joiner && !isIndustrialOrLater(namedPlace.era) && state.discoveries.includes(sawReward)){
              const visit=person.joinerCycles??0;
              sawing=visit%2===0;
              person.joinerCycles=(visit+1)%2;
            }
            phase(person,role === 'story' ? 'social' : sawing?'saw':'craft',role === 'story' ? 7.1 : sawing?5.76:5.4);
          }
          break;
        }
        if (role === 'trade' || role === 'tend') {
          if (role==='tend' && startModernWork(person,namedPlace)) break;
          if (role==='tend' && industrialService(namedPlace)) {
            phase(person,'industrialApproach');
            break;
          }
          if (role === 'tend' && namedPlace.kind === 'orchard') {
            const [treeX,treeZ] = orchardTrees.at(-1);
            if (move(person,entrance(namedPlace,.78,treeX),dt)) {
              face(person,entrance(namedPlace,treeZ - buildings.orchard.depth/2,treeX));
              phase(person,'tend',2.3);
            }
            break;
          }
          const station = role === 'trade' ? sites.tradeCrates : sites.saplings;
          const approach = { x: station.x + (role === 'trade' ? 1.28 : 1.7), z: station.z };
          if (move(person,approach,dt)) {
            face(person,station);
            phase(person,role === 'trade' ? 'pick' : 'tend',role === 'trade' ? 1 : 2.3);
          }
          break;
        }
        let destination = site;
        if (role === 'play') {
          const side = person.id === 'pip' ? -1 : 1;
          if (isIndustrialOrLater(venue.era)) destination = entrance(venue,1.12,side*1.1);
          else if (venue.id === 'green') destination = { x:sites.fire.x + side*1.5, z:sites.fire.z - .45 };
          else if (venue.kind === 'storyPavilion') destination = entrance(venue,2.5,side*1.2);
          else if (isPlotShelter(venue)) destination = entrance(venue,1.5,side*1.2);
          else destination = entrance(venue);
        }
        if (!move(person, destination, dt)) break;
        if (role === 'farm') phase(person,'farmApproach');
        else {
            const place = venue?.kind === 'storyPavilion' || isPlotShelter(venue) ? entrance(venue) : venue;
            face(person,role === 'play' ? (venue.id === 'green' && !isIndustrialOrLater(venue.era) ? sites.fire : place) : sites[role]);
          phase(person,role === 'play' ? 'social' : 'work',role === 'play' ? 5.2 : 4.95);
        }
        break;
      }
      case 'smithTravel':
        if (!namedPlace || namedPlace.kind!=='smithYard') {finish(person);break;}
        if (move(person,entrance(namedPlace),dt)) phase(person,'smithApproach');
        break;
      case 'smithApproach':
        if(move(person,smithPoint(namedPlace),dt,true)){face(person,namedPlace);phase(person,'smithStrike',5.4);}
        break;
      case 'smithStrike':
        if(ready)phase(person,'smithPick',1);
        break;
      case 'smithPick':
        if(ready)phase(person,'smithExit');
        break;
      case 'smithExit':
        if(move(person,entrance(namedPlace),dt,true)){
          person.placeId=person.recruitSite;phase(person,'smithCarry');
        }
        break;
      case 'smithCarry':
        if(move(person,entrance(namedPlace),dt)){
          face(person,namedPlace);phase(person,'smithDrop',1);
        }
        break;
      case 'smithDrop':
        if(ready){deliver(state,person.sector);finish(person);}
        break;
      case 'fishTravel':
      case 'fishCast':
      case 'fishWait':
      case 'fishReel':
      case 'fishPack':
      case 'fishCarry':
      case 'fishDrop': {
        if(!namedPlace || namedPlace.kind!=='granary'){finish(person);break;}
        // A packed catch still reaches storage if the bank becomes unavailable.
        if(person.phase==='fishCarry'){
          if(move(person,entrance(namedPlace),dt)){face(person,namedPlace);phase(person,'fishDrop',1);}
          break;
        }
        if(person.phase==='fishDrop'){
          if(ready){deliver(state,person.sector);finish(person);}
          break;
        }
        if(!fishPlan){
          if(person.phase==='fishPack')phase(person,'fishCarry');else finish(person);
          break;
        }
        if(person.phase==='fishTravel'){
          if(move(person,fishPlan.bank,dt)){face(person,fishPlan.water);phase(person,'fishCast',1.2);}
        }else if(distance(person,fishPlan.bank)>.035){
          phase(person,'fishTravel');
        }else if(ready){
          if(person.phase==='fishCast')phase(person,'fishWait',5.4);
          else if(person.phase==='fishWait')phase(person,'fishReel',1.8);
          else if(person.phase==='fishReel')phase(person,'fishPack',1.2);
          else phase(person,'fishCarry');
        }
        break;
      }
      case 'feedTravel':
        if (!namedPlace || !state.cow) {finish(person);break;}
        if (move(person,entrance(namedPlace),dt)) {
          face(person,namedPlace);
          state.cow.feedUntil=state.time+12;
          phase(person,'feedCow',2.4);
        }
        break;
      case 'feedCow':
        if (ready) {deliver(state,person.sector);finish(person);}
        break;
      case 'farmApproach':
        if (move(person,t.fieldWork,dt,true)) {
          face(person,t.plant);
          phase(person,'till',2.7);
        }
        break;
      case 'leaveField':
        if (move(person,t.fieldEdge,dt,true)) phase(person,exportsThisRound(person) ? 'exportCarry' : 'carry');
        break;
      case 'work':
        if (ready) {
          if (role === 'chop') state.felledAt = state.time;
          phase(person, 'pick', 1);
        }
        break;
      case 'till':
        if (ready) phase(person, 'plant', 1.25);
        break;
      case 'plant':
        if (ready) phase(person, 'water', 1.7);
        break;
      case 'water':
        if (ready) phase(person, 'grow', 3.5 / bonuses.crops);
        break;
      case 'grow':
        if (ready) phase(person, 'harvest', 1.65);
        break;
      case 'harvest':
        if (ready) {
          state.crops[t.field.id] ??= Array(6).fill(null);
          state.crops[t.field.id][person.row] = state.time;
          phase(person, 'leaveField');
        }
        break;
      case 'pick':
        if (ready) phase(person,exportsThisRound(person) ? 'exportCarry' : 'carry');
        break;
      case 'exportCarry': {
        const side = person.role === 'mine' ? 1 : person.id === 'poppy' ? -.9 : person.id === 'oat' ? -.35 : .35;
        const yard = freightYard(state);
        const rail = yard===freightRail.stock;
        if (person.freightRail!==rail) {
          person.path=null;
          person.freightRail=rail;
        }
        const destination = {x:yard.x + side,z:yard.z + .65};
        if (move(person,destination,dt)) {
          face(person,{x:destination.x,z:yard.z - 1});
          phase(person,'exportDrop',.95);
        }
        break;
      }
      case 'exportDrop':
        if (Math.abs(person.x-freightYard(state).x)>3) {
          phase(person,'exportCarry');
          break;
        }
        if (ready) {
          if (stockMarket(state,exportsByRole[role])) {
            deliver(state,person.sector);
            finish(person);
          } else if (role === 'joiner') {
            deliver(state,person.sector);
            phase(person,'door');
          } else phase(person,'carry');
        }
        break;
      case 'tend':
        if (ready) phase(person,'tendReturn');
        break;
      case 'tendReturn':
        if (move(person,entrance(namedPlace),dt)) {
          deliver(state,person.sector);
          finish(person);
        }
        break;
      case 'prepare': {
        const supply = buildAreas[job.pose.sector].supply;
        const stock = supply ? fromArray(supply) : { x: job.pose.x < 0 ? -2.6 : 2.6, z: job.pose.z < 0 ? -1.08 : 1.08 };
        if (move(person,stock,dt)) phase(person, 'pick', 0.95);
        break;
      }
      case 'carry': {
        const target = isBuilder ? job.pose : role === 'trade' ? namedPlace : role === 'farm' ? (t.mill ?? { x: -6.1, z: 3.7 }) : t.shop;
        const point = isBuilder || role === 'trade' ? entrance(target) : delivery(person,t);
        if (move(person,point,dt)) {
          face(person,target);
          if (role==='trade' && startModernWork(person,namedPlace)) break;
          if (role==='trade' && industrialService(namedPlace)) phase(person,'industrialApproach');
          else phase(person, 'drop', 0.95);
        }
        break;
      }
      case 'drop':
        if (isBuilder) releaseConstructionMaterial(job,person.elapsed);
        if (!ready) break;
        if (isBuilder) phase(person, 'build', 12);
        else {
          deliver(state, person.sector);
          const receiving = role === 'trade' ? (buildings[namedPlace.kind].indoor ? namedPlace : null) : role === 'farm' ? t.mill : t.shop;
          if (receiving && (person.round % 2 === 0 || receiving.id !== 'shop')) {
            person.placeId = receiving.id;
            phase(person, 'door');
          } else finish(person);
        }
        break;
      case 'build':
        if (ready) phase(person, 'prepare');
        break;
      case 'saw':
        if(ready)phase(person,'sawPick',1);
        break;
      case 'millFeed':
        if(ready)phase(person,'millCut',millTimes.cut);
        break;
      case 'millCut':
        if(ready)phase(person,'millCollect');
        break;
      case 'millCollect':
        if(move(person,millPoint(namedPlace,millStations.output),dt)){
          face(person,millPoint(namedPlace,millStations.output,millStations.intake));
          phase(person,'millPick',millTimes.pick);
        }
        break;
      case 'millPick':
        if(ready)phase(person,barrowPlan?'barrowFetch':'carry');
        break;
      case 'sawPick':
      case 'craft':
        if (ready) {
          if (exportsThisRound(person)) phase(person,'exportCarry');
          else if(person.id==='wren' && barrowPlan) phase(person,'barrowFetch');
          else {
            deliver(state,person.sector);
            phase(person,'door');
          }
        }
        break;
      case 'barrowFetch':
      case 'barrowLoad':
      case 'barrowPush':
      case 'barrowUnload':
      case 'barrowReturn':
      case 'barrowPark': {
        // An edit may block a former route. Loaded timber still uses the
        // original hand-delivery cycle; an already delivered load is not credited twice.
        const delivered=['barrowReturn','barrowPark'].includes(person.phase);
        if(!barrowPlan){
          person.placeId=workplace(person).id;
          phase(person,delivered?'door':'carry');
          break;
        }
        const {start,end,nav:wide}=barrowPlan;
        if(person.phase==='barrowFetch'){
          if(move(person,start,dt)){person.facing=start.angle;phase(person,'barrowLoad',1);}
        }else if(person.phase==='barrowLoad'){
          if(ready)phase(person,'barrowPush');
        }else if(person.phase==='barrowPush'){
          if(!person.path && !wide.route(person,end)){phase(person,'carry');break;}
          if(move(person,end,dt,false,wide))phase(person,'barrowUnload',1.1);
        }else if(person.phase==='barrowUnload'){
          if(ready){deliver(state,person.sector);phase(person,'barrowReturn');}
        }else if(person.phase==='barrowReturn'){
          if(!person.path && !wide.route(person,start)){phase(person,'door');break;}
          if(move(person,start,dt,false,wide)){person.facing=start.angle;phase(person,'barrowPark',.6);}
        }else if(ready){
          person.placeId=workplace(person).id;phase(person,'door');
        }
        break;
      }
      case 'careSupplies':
        if (move(person,clinicPorch(2.9),dt)) {
          face(person,entrance(clinic(),3,2));
          phase(person,'carePour',3);
        }
        break;
      case 'modernApproach':
      case 'modernPrepare':
      case 'modernWork':
      case 'modernFinish': {
        const station=modernWorkStation(namedPlace);
        if (!station) { finish(person); break; }
        if (!nav.clear(station.target)) { afterModernWork(person,station,false,t); break; }
        if (person.phase==='modernApproach') {
          if (person.elapsed>18) { afterModernWork(person,station,false,t); break; }
          if (move(person,station.target,dt)) {
            face(person,station.facing);
            phase(person,'modernPrepare',1.1);
          } else if (!person.path) afterModernWork(person,station,false,t);
        } else if (distance(person,station.target)>.08) {
          phase(person,'modernApproach');
        } else if (ready) {
          if (person.phase==='modernPrepare') phase(person,'modernWork',station.spec.time);
          else if (person.phase==='modernWork') phase(person,'modernFinish',1.1);
          else afterModernWork(person,station,true,t);
        }
        break;
      }
      case 'industrialApproach':
      case 'industrialService': {
        const station=industrialService(namedPlace);
        if (!station) { finish(person); break; }
        const {spec,target,facing}=station;
        const handoff = spec.after==='drop' ? .95 : 0;
        if (person.phase==='industrialService') {
          if (ready) phase(person,spec.after,handoff);
        } else if (!nav.clear(target)) {
          phase(person,spec.after,handoff);
        } else if (move(person,target,dt)) {
          face(person,facing);
          phase(person,'industrialService',spec.duration);
        } else if (!person.path) {
          phase(person,spec.after,handoff);
        }
        break;
      }
      case 'carePour':
        if (ready) phase(person,'door');
        break;
      case 'door':
        if (!namedPlace) { finish(person); break; }
        if (move(person, entrance(namedPlace), dt)) phase(person, 'enter');
        break;
      case 'enter':
        if (move(person, entrance(namedPlace, -0.90), dt, true)) phase(person, 'inside', 6.1 + (person.round + person.id.length) % 5);
        break;
      case 'inside':
        if (ready) {
          if(role==='home'&&isRestHome(namedPlace)){
            // Household work completes once; the resident can rest without
            // walking out of the same door just to turn around and re-enter.
            deliver(state,person.sector);
            beginHomeBreak(person);
          }else phase(person,'exit');
        }
        break;
      case 'exit':
        if (move(person, entrance(namedPlace), dt, true)) {
          if (['home','play','study','healer','staff'].includes(role)) deliver(state, person.sector);
          if (role === 'home') phase(person, 'rest');
          else finish(person);
        }
        break;
      case 'social':
        if (ready) {
          if (!isPlotShelter(namedPlace)) deliver(state, person.sector);
          if (person.round % 2) phase(person, 'rest');
          else finish(person);
        }
        break;
      case 'strollStart':
      case 'strollLane':
      case 'strollLook': {
        // An available builder stops sightseeing as soon as a job needs them.
        if(isBuilder && project){
          person.placeId=null;person.projectId=project.id;phase(person,'prepare');break;
        }
        const station=walkStation(person.placeId);
        if(!station?.enter || person.elapsed>32){finish(person);break;}
        if(person.phase==='strollLook'){
          if(ready)finish(person);
          break;
        }
        const target=person.phase==='strollStart'?station.enter:station.view;
        if(move(person,target,dt)){
          if(person.phase==='strollStart')phase(person,'strollLane');
          else {
            person.facing+=.8;
            phase(person,'strollLook',2.8);
          }
        }else if(!person.path)finish(person);
        break;
      }
      case 'rest':
        if (isBuilder && project) { finish(person); break; }
        if(beginHomeTravel(person))break;
        // A damaged or blocked old layout must not strand a worker. Shelter
        // is normally available; preserve a safe short rest if it isn't.
        if(role==='healer'){finish(person);break;}
        if (move(person, pausePoint(person), dt)) phase(person, isLying(person) && dueForRest(person) ? 'lieDown' : 'sitDown', 0.9);
        break;
      case 'homeTravel':
        if(isBuilder&&project){
          person.placeId=null;person.projectId=project.id;phase(person,'prepare');break;
        }
        if(!isRestHome(namedPlace)){phase(person,'rest');break;}
        if(move(person,entrance(namedPlace),dt))phase(person,'homeEnter');
        else if(!person.path&&!beginHomeTravel(person))finish(person);
        break;
      case 'homeEnter':
        if(!isRestHome(namedPlace)){finish(person);break;}
        if(move(person,entrance(namedPlace,-.90),dt,true))beginHomeBreak(person);
        break;
      case 'homeRest':
        if(!isRestHome(namedPlace)){finish(person);break;}
        if((ready&&(!dueForRest(person)||person.elapsed>=10))||(isBuilder&&project)){
          if(isBuilder&&!project&&person.depot===namedPlace.id)phase(person,'standby');
          else phase(person,'homeExit');
        }
        break;
      case 'homeExit':
        if(!isRestHome(namedPlace)){finish(person);break;}
        if(move(person,entrance(namedPlace),dt,true)){
          finish(person);
          if(isBuilder&&person.depot){
            if(project){person.projectId=project.id;phase(person,'prepare');}
            else if(byId(person.depot)){person.placeId=person.depot;phase(person,'return');}
          }
        }
        break;
      case 'sitDown':
      case 'lieDown':
        if (ready) {
          person.resume = person.phase === 'lieDown' ? 'rise' : 'wake';
          phase(person, 'sleep', 4 + person.id.length % 3);
        }
        break;
      case 'sleep':
        if ((ready && (!dueForRest(person) || person.elapsed >= 10)) || (isBuilder && project)) phase(person, 'wake', 0.95);
        break;
      case 'wake':
        if (ready) finish(person);
        break;
    }
  }
  function step(dt) {
    const { illnessRate, restSeconds } = healthcareConditions(state);
    const chance = -Math.expm1(-illnessRate * dt);
    const usedSeats = new Set(people.map(person=>person.careSlot));
    for (const person of people) {
      if (patientPhases.has(person.phase)) {
        stepPatient(person,dt,restSeconds);
        continue;
      }
      if (person.role !== 'builder' && person.role !== 'healer' && state.time >= person.wellUntil
        && illnessEligible.has(person.phase)) {
        let seat = 0;
        while (usedSeats.has(seat)) seat++;
        if (seat < care.capacity && random() < chance) {
          usedSeats.add(seat);
          person.placeId = healthClinic.id;
          person.careSlot = seat;
          person.row = null;
          person.moving = false;
          phase(person,'careSit',.9);
          continue;
        }
      }
      stepPerson(person,dt);
    }
    state.trade.staffed = people.some(person => person.role === 'trade' && !patientPhases.has(person.phase));
  }
  function rebuild(movedId) {
    nav = makeNavigation(occupied(state),state.ownedPlots);
    millFrontages = new WeakMap();
    walkStations = new Map();
    bonuses = townBonuses(state);
    barrowPlan=getBarrowPlan();
    fishPlan=getFishingPlan();
    welcomeTownshipCitizens();
    welcomeRecruits();
    for (const person of people) {
      person.path = null;
      if(plantingPhases.includes(person.phase)&&(person.phase!=='treeWater'||!state.townTrees?.some(t=>t.x===person.treeSite?.point.x&&t.z===person.treeSite?.point.z))){
        person.treeSite=null;finish(person);
      }
      if(person.placeId && !byId(person.placeId)){
        // Storage empties a site before Play resumes. Resume the citizen at
        // nearby walkable ground, without finishing the interrupted activity.
        Object.assign(person,nav.project(person));
        person.resume=null;
        finish(person);
        continue;
      }
      if(fishingPhases.includes(person.phase)){
        Object.assign(person,nav.project(person));
        if(person.phase==='fishDrop'&&movedId===person.placeId)phase(person,'fishCarry');
        else if(fishingAtBank.includes(person.phase)&&(!fishPlan||distance(person,fishPlan.bank)>.035)){
          if(person.phase==='fishPack')phase(person,'fishCarry');
          else if(fishPlan)phase(person,'fishTravel');
          else finish(person);
        }
      } else if(barrowPhases.includes(person.phase)){
        // Paused design relocation can invalidate a loading/unloading anchor.
        // Preserve whether delivery was completed; never credit the same load again.
        if(movedId || !barrowPlan || (barrowMoving.includes(person.phase) && !barrowPlan.nav.clear(person))){
          Object.assign(person,nav.project(person));
          person.placeId=workplace(person).id;
          phase(person,['barrowReturn','barrowPark'].includes(person.phase)?'door':'carry');
        }
      } else if (movedId && movedId === person.placeId && interiorPhases.has(person.phase)) {
        // Move an occupant with their building. Their indoor timer still belongs to the same visit.
        Object.assign(person, entrance(byId(movedId), -0.90));
        if (person.phase === 'enter') phase(person, 'inside', 7);
        if (person.phase === 'homeEnter') beginHomeBreak(person);
      } else if (movedId && movedId === person.placeId && person.role === 'farm' && fieldPhases.has(person.phase)) {
        Object.assign(person,table(person).fieldWork);
      } else if (smithLocalPhases.includes(person.phase)) {
        // A paused layout edit must not move the artisan through the anvil.
        if (movedId === person.placeId) {
          Object.assign(person,nav.project(person));
          phase(person,'smithTravel');
        }
      } else if (movedId && movedId === person.placeId && person.phase === 'smithDrop') {
        Object.assign(person,nav.project(person));
        phase(person,'smithCarry');
      } else if (movedId && movedId === person.placeId && person.phase === 'careRest') {
        Object.assign(person,patientSeat(person));
      } else if (movedId && movedId === person.placeId && person.phase === 'carePour') {
        phase(person,'careSupplies');
      } else if (modernWorkPhases.includes(person.phase)) {
        Object.assign(person,nav.project(person));
        if (movedId===person.placeId) phase(person,'modernApproach');
      } else if (movedId && movedId===person.placeId && industrialServicePhases.includes(person.phase)) {
        Object.assign(person,nav.project(person));
        phase(person,'industrialApproach');
      } else if (movedId && millPhases.includes(person.phase)) {
        const mill = byId(person.placeId);
        if (movedId===person.placeId || !millFrontOpen(mill)) {
          Object.assign(person,nav.project(person));
          phase(person,'travel');
        }
      } else if (!interiorPhases.has(person.phase) && !fieldPhases.has(person.phase)) {
        Object.assign(person,nav.project(person));
        if (movedId && movedId === person.placeId && ['craft','social','tend','feedTravel','feedCow',...sawPhases,...millPhases].includes(person.phase)) {
          phase(person,person.phase==='feedTravel'||person.phase==='feedCow'?'feedTravel':'travel');
        }
      }
    }
  }
  function visual(person) {
    const { phase: mode, elapsed: time, role } = person;
    const place = byId(person.placeId);
    const industrial = isIndustrialOrLater(place?.era);
    const modernWork = modernWorkVisual(place,person);
    const modernSpec = modernWork?.spec;
    const modernCargo = modernSpec?.cargo && (modernWork.stage==='approach' || (modernWork.stage==='prepare' && time<.55) || (modernWork.stage==='finish' && time>.55));
    const service = industrialServicePhases.includes(mode) ? industrialService(place)?.spec : null;
    const serviceCrate = service?.tool==='crate' && (mode==='industrialApproach' || time<.58);
    const millWorker = role==='joiner' && isIndustrialOrLater(workplace(person)?.era);
    const feedLog = millWorker && (mode==='travel' || mode==='millFeed' && time<millTimes.feed*.52);
    const carry = Boolean(modernCargo) || serviceCrate || feedLog || (mode==='millPick'&&time>millTimes.pick*.62) || fishingWithCargo(mode,time) || (mode==='sawPick'&&time>.62) || mode==='barrowFetch' || (mode==='barrowLoad'&&time<.6) || (smithPayload(mode) && (mode!=='smithDrop'||time<.55)) || mode === 'carry' || mode === 'exportCarry' || mode === 'exportDrop'
      || mode === 'treeCarry' || mode === 'leaveField' || (mode === 'drop' && time < constructionReleaseTime)
      || (['pick','harvest'].includes(mode) && time > 0.62);
    const project = role==='builder' && carry ? state.jobs.find(job=>job.id===person.projectId) : null;
    const payload = { chop: 'wood', joiner: 'wood', mine: 'flint', farm: 'sack', builder: project ? constructionMaterial(project).asset : 'crate', trade: 'crate' }[role];
    let motion = person.moving ? (role === 'builder' && !carry && !strollPhases.has(mode) ? 'run' : 'walk') : 'idle';
    let tool = carry ? (millWorker && !feedLog ? 'woodPlankStack' : payload) : null;
    if (mode === 'work') { motion = role; tool = role === 'chop' ? 'tool' : 'pickaxe'; }
    if(fishingWithRod.includes(mode)){motion='fish';tool='fishingRod';}
    if(mode==='fishPack')motion='pick';
    if(mode==='fishDrop')motion='drop';
    if(fishingWithCargo(mode,time))tool='fishBarrel';
    if(mode==='saw'){motion='saw';tool='handSaw';}
    if(mode==='sawPick'){motion='pick';tool=time>.62?'wood':null;}
    if(mode==='millFeed')motion='drop';
    if(mode==='millCut')motion=time%2.4<.85?'talk':'idle';
    if(mode==='millPick')motion='pick';
    if (mode === 'build' || mode === 'craft') { motion = 'hammer'; tool = 'mallet'; }
    if (mode === 'till') { motion = 'till'; tool = 'shovel'; }
    if (mode === 'water' || mode === 'tend') { motion = 'water'; tool = 'bucket'; }
    if (mode==='water' && industrial) { motion='talk'; tool=null; }
    if (serviceCrate) tool='crate';
    if (mode==='industrialService' && service) {
      motion=service.motion;
      tool=service.tool==='crate' ? (serviceCrate?'crate':null) : service.tool;
    }
    if(mode==='treeCarry'){motion=person.moving?'walk':'idle';tool='sapling';}
    if(mode==='treeDig'){motion='till';tool='shovel';}
    if(mode==='treeSet'){motion='plant';tool='sapling';}
    if(mode==='treeWater'){motion='water';tool='bucket';}
    if (mode === 'grow') motion = 'talk';
    if (['pick','plant','harvest','drop','sitDown','lieDown'].includes(mode)) motion = mode;
    if (mode === 'exportDrop') motion = 'drop';
    if (mode === 'wake') motion = person.resume;
    if (mode === 'sleep') motion = person.resume === 'rise' ? 'sleep' : 'sit';
    if (mode === 'careSit') motion = 'sitDown';
    if (mode === 'careRest') motion = 'sit';
    if (mode === 'careStand' || mode === 'careRise') motion = 'wake';
    if (mode === 'carePour') { motion = 'pour'; tool = 'mug'; }
    if(mode==='barrowLoad'||mode==='barrowUnload')motion='drop';
    if(barrowMoving.includes(mode)){motion=person.moving?'walk':'idle';tool=null;}
    if(mode==='smithStrike'){motion='hammer';tool='mallet';}
    if(mode==='smithPick'){motion='pick';tool=time>.62?'crate':null;}
    if(smithPayload(mode))tool=carry?'crate':null;
    if(mode==='smithDrop')motion='drop';
    if (mode === 'feedTravel') tool='sack';
    if (mode === 'feedCow') {motion='drop';tool=time<.55?'sack':null;}
    if(mode==='strollLook'&&time>.55&&time<1.45)motion='talk';
    if (mode === 'social') {
      if (isPlotShelter(byId(person.placeId))) {
        motion = 'sit';
        tool = 'mug';
      } else {
        motion = time >= 1.65 && time < 3.4 ? (person.id === 'pip' ? 'play' : 'cheer') : 'talk';
        if (role === 'play' && time > 3.4) tool = 'mug';
      }
      if (industrial && ['story','play'].includes(role)) {
        motion=time%2.7<.85?'cheer':role==='story'?'talk':'play';
        tool=null;
      }
    }
    if (modernWork) {
      const {stage} = modernWork;
      if (stage==='prepare') motion=modernSpec.prepare ?? 'pick';
      if (stage==='work') motion=modernSpec.motion;
      if (stage==='finish') motion=modernSpec.finish;
      if (modernCargo) tool='crate';
      else if (stage==='work' || (stage==='prepare' && time>.52) || (stage==='finish' && time<.52)) tool=modernSpec.tool ?? null;
    }
    const homeRest=mode==='homeRest'&&isRestHome(place)?place:null;
    return { motion, tool, modernWork, hidden: mode === 'inside' || mode === 'standby' || mode==='homeRest',
      sleeping: Boolean(homeRest) || mode === 'sleep' && dueForRest(person), restingHome:homeRest,
      unwell: person.careSlot != null && mode !== 'careRise', carry };
  }
  function details(person) {
    const { phase: mode, role } = person;
    const place = byId(person.placeId);
    const placeName = buildingName(place);
    const millwright = role==='joiner' && isIndustrialOrLater(workplace(person)?.era);
    const job = person.projectId && state.jobs.find(entry => entry.id === person.projectId);
    const district = buildAreas[patientPhases.has(mode) ? 'healthcare' : job?.pose.sector
      ?? (strollPhases.has(mode)?person.placeId:isPlotShelter(place) ? place.sector : person.sector)];
    let activity = actions[mode];
    if (industrialServicePhases.includes(mode)) {
      const service=industrialService(place);
      activity=mode==='industrialService' ? service?.spec.activity : 'Heading to the district work station';
    }
    if (modernWorkPhases.includes(mode)) {
      const station = modernWorkStation(place);
      if (station) activity = mode==='modernApproach' ? 'Heading to the district work station'
        : mode==='modernPrepare' ? 'Setting up at the district work station'
        : mode==='modernFinish' ? 'Finishing up at the district work station' : station.spec.task;
    }
    if (mode==='water' && isIndustrialOrLater(place?.era)) activity='Opening the irrigation sluice';
    switch (mode) {
      case 'strollStart':
      case 'strollLane': activity=`Taking a walk through ${plotWalkName(person.placeId)}`; break;
      case 'strollLook': activity=`Enjoying the view in ${plotWalkName(person.placeId)}`; break;
      case 'arrive': activity = 'Arriving in the village'; break;
      case 'travel': activity = outwardTasks[role]; break;
      case 'work': activity = role === 'chop' ? 'Chopping timber' : 'Mining stone'; break;
      case 'pick': activity = `Picking up ${goods[role]}`; break;
      case 'carry': activity = `Delivering ${goods[role]}`; break;
      case 'drop': activity = `Unloading ${goods[role]}`; break;
      case 'exportCarry': activity = `Carrying ${goods[role]} to Coppercross`; break;
      case 'exportDrop': activity = `Unloading ${goods[role]} at Coppercross`; break;
      case 'build': activity = 'Working on a surprise project'; break;
      case 'social':
        activity = place?.era===spaceEra ? 'Watching the constellation lights'
          : isModernOrLater(place?.era) ? 'Enjoying a show at the community court'
          : place?.era===industrialEra ? (role==='story'?'Performing at the bandstand':'Joining the bandstand performance')
          : role === 'story' ? 'Telling a story at the pavilion'
          : place?.kind === 'storyPavilion' ? 'Listening to a story'
          : isPlotShelter(place) ? `Taking a break at the ${placeName}` : actions.social;
        break;
      case 'tend': activity = place?.kind === 'orchard' ? 'Watering the orchard trees' : actions.tend; break;
      case 'door': activity = `Heading to ${placeName ?? 'the building'}`; break;
      case 'enter':
      case 'returnInside': activity = `Entering ${placeName ?? 'the building'}`; break;
      case 'inside': {
        const action = { staff: recruitSpecs[person.sector]?.task, home: 'Spending time at home', study: 'Studying', play: 'Spending time with friends', healer: 'Preparing care supplies' }[role] ?? 'Working';
        activity = placeName ? `${action} inside ${placeName}` : `${action} indoors`;
        break;
      }
      case 'homeTravel': activity = 'Heading home to rest'; break;
      case 'homeEnter': activity = `Going inside ${placeName ?? 'to rest'}`; break;
      case 'homeRest': activity = 'Resting at home'; break;
      case 'homeExit': activity = 'Leaving home after a rest'; break;
      case 'homeLeaveWork': activity = 'Leaving work for a break'; break;
      case 'exit': activity = `Leaving ${placeName ?? 'the building'}`; break;
      case 'tendReturn': activity = `Returning to ${placeName ?? 'the nursery'}`; break;
      case 'sleep': activity = person.resume === 'rise' ? 'Sleeping' : 'Resting'; break;
    }
    if (millwright && mode==='travel') activity = 'Taking logs to the steam sawmill';
    if (millwright && ['barrowFetch','barrowLoad','barrowPush','barrowUnload','carry','drop'].includes(mode)) {
      activity = (activity ?? '').replace('timber','cut planks');
    }
    return { occupation: fishingPhases.includes(mode) ? 'Fisher' : smithPhases.includes(mode) ? 'Blacksmith' : millwright ? 'Millwright' : person.recruitSite ? recruitSpecs[person.sector].occupation : occupations[role], district, activity: activity || actions.idle };
  }
  function followPoint(person) {
    const place = (person.phase === 'inside' || person.phase === 'standby' || person.phase==='homeRest') && byId(person.placeId);
    return place ? entrance(place) : person;
  }
  function wakePerson(person) {
    if (person.careSlot != null) return false;
    if(person.phase==='homeRest'){
      person.moving=false;phase(person,'homeExit');return true;
    }
    if(person.phase==='homeTravel'){
      person.moving=false;finish(person);return true;
    }
    if(person.phase !== 'sleep')return false;
    person.moving = false;
    phase(person, 'wake', 0.95);
    return true;
  }
  const wakeDistrict = sector => {
    for (const person of people) {
      if (person.sector === sector) wakePerson(person);
    }
  };
  // Direct observation is also an ordinary activity tap. Use the existing
  // capped district energy so a woken citizen does not immediately fall asleep.
  // Only the selected citizen is made to stand up immediately.
  function tapCitizen(person) {
    if (!people.includes(person) || interiorPhases.has(person.phase)) return false;
    const energized = energize(state,person.sector);
    const woke = wakePerson(person);
    return energized || woke;
  }
  const canReachFernBed=point=>{
    const fern=people.find(p=>p.id==='fern');
    return Boolean(fern&&[[0,.89],[0,-.89],[.89,0],[-.89,0]].some(([dx,dz])=>{
      const stand={x:point.x+dx,z:point.z+dz};
      return nav.clear(stand)&&nav.route(nav.project(fern),stand);
    }));
  };
  const offerFlowerWork=()=>{
    const fern=people.find(p=>p.id==='fern');
    return Boolean(fern?.phase==='idle'&&beginFlowerWork(fern));
  };
  return { people, step, snapshot, rebuild, visual, details, canReachFernBed, offerFlowerWork, followPoint, wakeDistrict, tapCitizen, millFrontOpen, get bonuses() { return bonuses; }, get barrowPlan(){return barrowPlan;}, get fishPlan(){return fishPlan;} };
}
