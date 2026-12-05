import {restoreGarden} from './flowers.js';
import {landmarkPlanPose,restoreLandmarkPlans,restoreChapterShows,registerChapterShow} from './chapter-rewards.js';
import {clearTownTreesAt,restoreTownTrees} from './town-trees.js';
import { districtReserves, reserveBounds, reserveTierAt } from './district-reserves.js';
import {advanceHighland,highlandStage,restoreHighlandWorks,ridgeApron,ridgeOperational,ridgeTerraced,stonewatch} from './highlands.js';
import { spaceLandmarks, spaceLandmarkKinds, spaceLandmarkChance } from './space-landmarks.js';
import { buildings, buildingFinishes, buildAreas, clamp, expansionBuildings, goldStore, healthClinic, isPlotShelter,
  landPlots, sectors, startingBuildings, tuning } from './definitions.js';
import { eraModel, hasIndustrialModel, hasMedievalModel, hasModernModel, hasSpaceModel, industrialEra, medievalEra, modernEra, spaceEra } from './building-eras.js';
import { animalRewards, animalRoutes } from './roaming-animals.js';
import { placementProblem } from './layout.js';
import { districtIndustrialProgress, districtMedievalProgress, districtModernProgress, districtSpaceProgress, spaceLandmarkProgress, modernDiscoveryProgress, existingMilestone, forestProgress, townshipMilestone } from './progression.js';
import { advanceTrade, newTrade, railServiceOpen, validTrade } from './trade.js';
import { recruitSite, validRecruits } from './recruits.js';
import { modernDiscoveries, modernDiscoveryChance } from './modern-discoveries.js';
import { developmentWeights, recruitmentChance } from './rarity.js';
import { newCow, pastureOf, stepCow, validFarmExtras } from './husbandry.js';
import { barrowReward, planBarrow } from './logistics.js';
import { sawReward } from './carpentry.js';
import { fishingReward, fishingPlan } from './fishing.js';
import { restoreIncidents, stepIncidents } from './town-incidents.js';
import { placedStorePerks } from './store-effects.js';
import { restoreSantaVisit } from './santa-visit.js';
import { restoreDucklingVisit } from './duckling-visit.js';
import { restoreTownMoment } from './town-moments.js';
import {restoreTownShow} from './town-shows.js';
import { restoreModernTownEvent } from './modern-town-events.js';
import { advanceTownEventCycle, restoreTownEventCycle } from './town-event-cycle.js';

import { newAvatar, restoreAvatar } from './avatar-profile.js';

export const saveKey = 'lumvee-epochs:forest-settlement:v1';
export const languages = { en: 'English', ms: 'Bahasa Melayu', zh: '华文', mixed: 'Mixed' };
const storeId = kind => `store-${kind}`;
const ids = Object.keys(sectors);
const previousStarters = [...startingBuildings, ...expansionBuildings];
const allStarters = [...previousStarters, healthClinic];
const newDistrict = (time = 0) => ({ resource: 11, activity: 79, energizedAt: time, level: 1 });
const sectorMap = factory => Object.fromEntries(ids.map(id => [id, factory(id)]));
const nonnegative = n => Number.isFinite(n) && n >= 0;
const isLanguage = language => Object.hasOwn(languages, language);

export function newSettlement() {
  return {
    version: 8, time: 0, gold: 34, stress: 0.1, language: 'en', hasSeenGuide: false, firstPlayGuide: 'worker', firstShipmentGuide: true,
    districts: sectorMap(id => id === 'commerce' ? { ...newDistrict(),activity:tuning.recovery } : newDistrict()),
    buildings: allStarters.map(building => ({ ...building, level: 1 })),
    jobs: [], discoveries: [], lessons: [], recruits: {}, ownedPlots: [], unplacedLandmarks: [], storedBuildings: [], reserveTiers: {}, trade: newTrade(),
    townTrees: [], nextTreeAt: 66, landmarkBlueprints:[], chapterShows:{}, garden:null,
    nextId: 1, citizens: null, crops: {}, cropField:null, cow:null, felledAt: null, forestMilestoneFloor: 0, incidents:null, santaVisit:null, ducklingVisit:null, townMoment:null, townEventCycle:null, modernTownEvent:null, townShow:null, highlandWorks:null, avatar:newAvatar(),
  };
}

export function decodeSettlement(raw) {
  if (raw === null) return newSettlement();
  const state = JSON.parse(raw);
  const version = state?.version;
  const owned = version >= 4 ? state.ownedPlots : [];
  const unplaced = version >= 6 ? state.unplacedLandmarks : [];
  const stored = version >= 8 ? state.storedBuildings : [];
  const reserveTiers = version >= 8 ? state.reserveTiers : {};
  const allowedTiers = reserveTiers && typeof reserveTiers==='object' && !Array.isArray(reserveTiers)
    && Object.entries(reserveTiers).every(([sector,tier])=>Object.hasOwn(districtReserves,sector)
      && Number.isSafeInteger(tier) && tier >= 1 && tier <= districtReserves[sector].length);
  const validArea = item => {
    if(item.reserve!=null && (!allowedTiers || !Number.isSafeInteger(item.reserve)
      || item.reserve < 1 || item.reserve > (reserveTiers[item.sector] ?? 0)
      || reserveTierAt(item.sector,item.x,item.z)!==item.reserve))return false;
    const landmark = goldStore[item.kind];
    if (landmark) return item.id === storeId(item.kind) && (Object.hasOwn(sectors,item.sector) || owned.includes(item.sector) || (landmark.legacySector && item.sector === landmark.legacySector));
    if (Object.hasOwn(spaceLandmarks,item.kind))return item.sector===spaceLandmarks[item.kind].sector && item.era===spaceEra;
    const discovery=modernDiscoveries[item.kind];
    if (discovery && Object.hasOwn(modernDiscoveries,item.kind))return item.sector===discovery.sector && item.era===modernEra;
    if (item.kind==='lanternPost') return item.sector==='residential';
    if (item.kind==='smithYard') return item.sector==='industry';
    if(item.kind==='ridgeAnnex')return owned.includes(stonewatch)&&item.sector===stonewatch
      &&item.id===ridgeApron.id&&item.x===ridgeApron.x&&item.z===ridgeApron.z&&item.angle===ridgeApron.angle;
    if (Object.hasOwn(sectors,item.sector)) return buildings[item.kind].price == null;
    return owned.includes(item.sector) && item.id === `plot-${item.sector}` && isPlotShelter(item);
  };
  const validPose = item => item && typeof item.id === 'string' && Object.hasOwn(buildings, item.kind)
    && validArea(item)
    && (item.era == null || (Object.hasOwn(sectors,item.sector) && eraModel(item)))
    && (item.finish == null || (Number.isInteger(item.finish) && item.finish >= 0 && item.finish < buildingFinishes.length))
    && [item.x, item.z, item.angle].every(Number.isFinite)
    && Number.isSafeInteger(item.level) && item.level > 0;
  const requiredStarters = version === 1 ? startingBuildings : version === 2 ? previousStarters : allStarters;
  if (![1,2,3,4,5,6,7,8].includes(version) || ![state.time, state.gold, state.stress].every(nonnegative)
    || !Array.isArray(owned) || new Set(owned).size !== owned.length || !owned.every(id=>Object.hasOwn(landPlots,id))
    || !Array.isArray(unplaced) || new Set(unplaced).size !== unplaced.length
    || !unplaced.every(kind=>typeof kind === 'string' && Object.hasOwn(goldStore,kind))
    || !allowedTiers || !Array.isArray(stored)
    || (version >= 5 && !validTrade(state.trade))
    || !isLanguage(state.language) || !Number.isSafeInteger(state.nextId) || state.nextId < 1
    || typeof state.hasSeenGuide !== 'boolean' || !requiredStarters.every(({ sector }) => {
      const d = state.districts?.[sector];
      return d && [d.resource, d.activity, d.energizedAt].every(nonnegative) && Number.isSafeInteger(d.level) && d.level >= 1;
    })
    || !Array.isArray(state.buildings) || !state.buildings.every(validPose)
    || !stored.every(pose=>validPose(pose)&&Object.hasOwn(sectors,pose.sector)
      && !Object.hasOwn(goldStore,pose.kind) && !allStarters.some(start=>start.id===pose.id)
      && !['pasture','smithYard','joinery','storyPavilion'].includes(pose.kind))
    || state.buildings.some(item=>unplaced.includes(item.kind))
    || !requiredStarters.every(start => state.buildings.some(building => building.id === start.id && building.kind === start.kind && building.sector === start.sector))
    || new Set([...state.buildings,...stored].map(building => building.id)).size !== state.buildings.length + stored.length
    || [...state.buildings,...stored].filter(pose=>pose.kind==='lanternPost').length>1
    || state.buildings.filter(pose=>pose.kind==='smithYard').length>1
    || [...Object.keys(modernDiscoveries),...spaceLandmarkKinds].some(kind=>[...state.buildings,...stored].filter(p=>p.kind===kind).length>1)
    || (version >= 7 && !validRecruits(state,state.recruits))
    || !validFarmExtras(state)
    || !Array.isArray(state.jobs) || !state.jobs.every(job => {
      if (!job || !validPose(job.pose) || Object.hasOwn(goldStore,job.pose.kind) || typeof job.id !== 'string'
        || !nonnegative(job.elapsed) || !nonnegative(job.duration) || job.duration <= 0
        || typeof job.upgrade !== 'boolean'
        || (job.supplied !== undefined && typeof job.supplied !== 'boolean')) return false;
      const target = state.buildings.find(building => building.id === job.pose.id);
      if((Object.hasOwn(modernDiscoveries,job.pose.kind) || Object.hasOwn(spaceLandmarks,job.pose.kind))
        && (job.upgrade || [...state.buildings,...stored].some(p=>p.kind===job.pose.kind)))return false;
      return job.upgrade ? target?.kind === job.pose.kind && target.sector === job.pose.sector && target.reserve === job.pose.reserve : !target && !stored.some(p=>p.id===job.pose.id);
    })
    || new Set(state.jobs.map(job=>job.id)).size !== state.jobs.length
    || new Set(state.jobs.map(job=>job.pose.sector)).size !== state.jobs.length
    || new Set(state.jobs.map(job=>job.pose.id)).size !== state.jobs.length
    || (state.crops != null && (typeof state.crops !== 'object' || Array.isArray(state.crops)
      || !Object.values(state.crops).every(rows => Array.isArray(rows) && rows.length === 6
        && rows.every(height => height === null || nonnegative(height)))))
    || (state.felledAt != null && !nonnegative(state.felledAt))
    || !Array.isArray(state.discoveries) || !Array.isArray(state.lessons)
    || !state.lessons.every(lesson => typeof lesson?.id === 'string' && typeof lesson?.activity === 'string')
  ) throw new Error('Invalid Forest Epoch save');
  if (version < 3) {
    const additions = version === 1 ? [...expansionBuildings, healthClinic] : [healthClinic];
    for (const pose of additions) {
      state.districts[pose.sector] ??= newDistrict(state.time);
      state.buildings.push({ ...pose, level: 1 });
    }
  }
  state.ownedPlots = owned;
  state.unplacedLandmarks = unplaced;
  state.storedBuildings = stored;
  state.reserveTiers = reserveTiers;
  state.landmarkBlueprints=restoreLandmarkPlans(state.landmarkBlueprints,state);
  state.chapterShows=restoreChapterShows(state.chapterShows);
  state.trade = version >= 5 ? state.trade : newTrade();
  state.trade.staffed ??= true;
  state.recruits = version >= 7 ? state.recruits : {};
  state.version = 8;
  state.townTrees=restoreTownTrees(state.townTrees,state);
  state.garden=restoreGarden(state.garden,state);
  if(!Number.isFinite(state.nextTreeAt)||state.nextTreeAt<0||state.nextTreeAt>state.time+220)state.nextTreeAt=state.time+35;
  state.crops ??= {};
  state.cropField ??= null;
  state.cow ??= null;
  state.felledAt ??= null;
  state.incidents = restoreIncidents(state.incidents,state);
  state.avatar = restoreAvatar(state.avatar);
  state.santaVisit = restoreSantaVisit(state.santaVisit,state.time);
  state.ducklingVisit = restoreDucklingVisit(state.ducklingVisit,state.time);
  state.townMoment = restoreTownMoment(state.townMoment,state.time);
  state.townEventCycle = restoreTownEventCycle(state.townEventCycle,state.time);
  state.modernTownEvent = restoreModernTownEvent(state.modernTownEvent,state.time);
  state.townShow = restoreTownShow(state.townShow,state.time);
  state.highlandWorks = restoreHighlandWorks(state.highlandWorks,state);
  if (!Number.isInteger(state.forestMilestoneFloor) || state.forestMilestoneFloor < 0 || state.forestMilestoneFloor > 3) {
    state.forestMilestoneFloor = existingMilestone(state);
  }
  return state;
}

export function conditions(state, perks = placedStorePerks(state.buildings)) {
  const d = state.districts;
  const presence = id => d[id].level * (0.72 + 0.28 * d[id].activity / 100);
  const extra = id => Math.max(0, presence(id) - 1);
  const trade = extra('commerce'), research = extra('education'), stewardship = extra('environment');
  const demand = Math.max(0, presence('industry') - presence('entertainment') * 0.72 - 0.32);
  const food = clamp(0.83 + (presence('agriculture') - presence('residential') * 0.78) * 0.23 + stewardship * .05, 0.48, 1.22);
  const workers = clamp(0.8 + (presence('residential') - presence('industry') * 0.63) * 0.22, 0.51, 1.25);
  const restPlaces = state.buildings.filter(p=>isPlotShelter(p)&&p.kind!=='ridgeStation').length;
  return {
    food, workers, stressTarget: Math.max(.06,clamp(.1 + demand * .22 * (1 - perks.stress / 100),.06,.83) - Math.min(.12,restPlaces * .06)),
    industry: food * workers * (1 - state.stress * 0.44) * (1 + Math.min(.22,research * .055)) * (ridgeTerraced(state)?1.12:ridgeOperational(state)?1.06:1),
    agriculture: workers * clamp(0.85 + presence('industry') * 0.16 + stewardship * .05, 0.75, 1.35),
    residential: food * (1 - state.stress * 0.27),
    entertainment: clamp(0.71 + workers * 0.29 + trade * .045,.75,1.32),
    education: clamp(workers * .51 + food * .49,.50,1.25),
    commerce: clamp(food * .42 + .46 + presence('industry') * .1,.55,1.4),
    environment: clamp(.68 + workers * .28 + research * .04,.6,1.3),
    healthcare: clamp(.65 + food * .34 + research * .045,.65,1.35),
  };
}

const productivity = (district, support) =>
  (tuning.passive + (1 - tuning.passive) * district.activity / 100) * (0.92 + district.level * 0.08) * support;

export function healthcareConditions(state) {
  const { industry, healthcare } = state.districts;
  const care = tuning.healthcare;
  const protection = 1 + (healthcare.level - 1) * care.protectionPerLevel;
  const perks = placedStorePerks(state.buildings);
  const output = productivity(industry,conditions(state,perks).industry);
  const workload = (industry.level - 1) * (.45 + .55 * industry.activity / 100);
  return {
    illnessRate: (care.onset + care.productivityRisk * clamp(output,0,4)
      + care.workloadRisk * clamp(workload,0,6)) / protection * (1 - perks.illness / 100),
    restSeconds: Math.max(care.shortestRest,care.restSeconds / protection * (1 - perks.clinicRest / 100)),
  };
}

export function stepSettlement(state, seconds) {
  const dt = clamp(seconds, 0, 1);
  state.time += dt;
  for (const id of ids) {
    const d = state.districts[id];
    if (state.time - d.energizedAt > tuning.activityRest) d.activity = clamp(d.activity - dt * tuning.activityDecay, 0, 100);
  }
  const perks = placedStorePerks(state.buildings);
  const support = conditions(state,perks);
  state.stress += (support.stressTarget - state.stress) * Math.min(1, dt / 26);
  for (const id of ids) {
    const d = state.districts[id], output = productivity(d, support[id]);
    d.resource = Math.min(99999, d.resource + dt * 0.35 * output);
  }
  advanceTrade(state,dt);
  stepCow(state,dt);

  const completed = [];
  for (const job of state.jobs) {
    job.elapsed += dt * (1 + perks.construction / 100);
    if (job.elapsed < job.duration) continue;
    if (job.upgrade) {
      const previous=state.buildings.find(item=>item.id===job.pose.id),oldEra=previous.era;
      Object.assign(previous,job.pose);
      registerChapterShow(state,oldEra,job.pose);
    } else state.buildings.push(job.pose);
    if (job.pose.kind === 'pasture' && !state.cow) state.cow = newCow();
    if (Object.hasOwn(sectors,job.pose.sector)) {
      state.districts[job.pose.sector].level += 1;
      if (!state.discoveries.includes(job.pose.kind)) state.discoveries.push(job.pose.kind);
    }
    completed.push(job);
  }
  if (completed.length) state.jobs = state.jobs.filter(job => !completed.includes(job));
  if (dt > 0) {
    advanceHighland(state,pose=>!placementProblem(pose,occupied(state),state.ownedPlots));
    stepIncidents(state);
    advanceTownEventCycle(state);
  }
  return completed;
}

export function deliver(state, sector) {
  const district = state.districts[sector];
  const output = productivity(district, conditions(state)[sector]);
  district.resource = Math.min(99999, district.resource + 1.7 * output);
}

export function energize(state, sector) {
  const d = state.districts[sector];
  if (d.activity >= tuning.recovery) return false;
  d.activity = tuning.recovery;
  d.energizedAt = state.time;
  return true;
}

export function upgradeCost(state, sector) {
  const previous = state.districts[sector].level - 1;
  return {
    gold: tuning.baseGold + tuning.goldStep * previous,
    resource: tuning.baseResource + tuning.resourceStep * previous,
  };
}

export function canUpgrade(state, sector) {
  const cost = upgradeCost(state, sector);
  return state.gold >= cost.gold && state.districts[sector].resource >= cost.resource
    && !state.jobs.some(job => job.pose.sector === sector);
}

export function occupied(state) {
  return [...state.buildings, ...state.jobs.filter(job => !job.upgrade).map(job => job.pose)];
}

export function plotNeighbors(id) {
  if (!Object.hasOwn(landPlots,id)) return [];
  const plot = landPlots[id];
  const [left,right,top,bottom] = plot.bounds;
  return Object.entries(landPlots).filter(([,other]) => {
    const [a,b,c,d] = other.bounds;
    return ((right === a || left === b) && Math.min(bottom,d) > Math.max(top,c))
      || ((bottom === c || top === d) && Math.min(right,b) > Math.max(left,a));
  }).map(([key])=>key);
}

export function canReachPlot(state,id) {
  return Object.hasOwn(landPlots,id) && (landPlots[id].entry || (landPlots[id].approach&&state.ownedPlots.includes(landPlots[id].approach)) || plotNeighbors(id).some(key=>state.ownedPlots.includes(key)));
}

export const plotPrice = (state,id) => landPlots[id]?.landPrice ??
  tuning.baseLandGold * 2 ** state.ownedPlots.filter(plot=>!landPlots[plot]?.mountain).length;

export function buyPlot(state,id) {
  const price = plotPrice(state,id);
  if (!canReachPlot(state,id) || state.ownedPlots.includes(id) || state.gold < price) return false;
  state.gold -= price;
  state.ownedPlots.push(id);
  return true;
}

export function startPlotBuilding(state,id) {
  if (!Object.hasOwn(landPlots,id) || !state.ownedPlots.includes(id)) return null;
  if(id===stonewatch&&highlandStage(state)!=='ready')return null;
  const { kind,badge:[x,z] } = landPlots[id];
  const item = { id:`plot-${id}`,kind,sector:id };
  const price = buildings[kind].price;
  const placements = occupied(state);
  if (state.gold < price || placements.some(pose=>pose.id === item.id)) return null;
  const pose = findPlacement(item,[[x,z]],placements,state.ownedPlots);
  if (!pose) return null;
  const job = { id:`project-${state.nextId++}`,pose,upgrade:false,elapsed:0,duration:tuning.plotBuildSeconds };
  state.gold -= price;
  clearTownTreesAt(state,job.pose);
  state.jobs.push(job);
  return job;
}

const reserveTier = (state,sector) => state.reserveTiers?.[sector] ?? 0;
const ownsKind = (state,sector,kind) => [...occupied(state),...(state.storedBuildings??[])]
  .some(pose=>pose.sector===sector && pose.kind===kind);
const reservePose=(item,tier)=>({...item,reserve:tier});
const districtPose=(pose,sector,x,z,angle)=>{
  const {reserve:_,...original}=pose;
  const tier=reserveTierAt(sector,x,z);
  return {...original,sector,x,z,angle,...(tier?{reserve:tier}:{})};
};

function districtSite(state,item,preferred,placements,turns,spacing,range) {
  const open=reserveTier(state,item.sector);
  const areas=districtReserves[item.sector]??[];
  const first=range==='next'?open+1:0;
  const last=range==='next'?Math.min(first,areas.length):open;
  for(let tier=first;tier<=last;tier++){
    const target=tier ? reservePose(item,tier) : item;
    const candidates=tier?[areas[tier-1].site]:preferred;
    for(const angle of turns){
      const pose=findPlacement(target,candidates,placements,state.ownedPlots,angle,spacing,state.reserveTiers);
      if(pose)return pose;
    }
  }
  return null;
}

function developmentOptions(state, sector) {
  const builds = occupied(state);
  const { plots, extraPlots, developments, mature } = sectors[sector];
  const catalog = forestProgress(state).stageIndex >= townshipMilestone ? [...developments,mature] : developments;
  const taken = new Set([...builds,...(state.storedBuildings??[])].filter(item=>item.sector===sector).map(item=>item.kind));
  const id = `building-${state.nextId}`;
  const picks = catalog.filter(kind=>!taken.has(kind));
  const placement=(kind,range) => {
    const item={id,kind,sector};
    const preferred=kind===mature?[...extraPlots,...plots]:[...plots,...extraPlots];
    const choose=spacing=>districtSite(state,item,preferred,builds,[0,Math.PI/2],spacing,range);
    return choose(1.6) ?? (kind===mature || range==='next' ? choose(.64) : null);
  };
  const open=picks.map(kind=>placement(kind,'open')).filter(Boolean);
  if(open.length)return open;
  const tight=picks.map(kind=>districtSite(state,{id,kind,sector},[...plots,...extraPlots],builds,[0,Math.PI/2,Math.PI,-Math.PI/2],.64,'open')).filter(Boolean);
  return tight.length ? tight : picks.map(kind=>placement(kind,'next')).filter(Boolean);
}

function findPlacement(item,preferred,placements,ownedPlots,angle=0,spacing=1.6,reserveTiers) {
  const pose = (x,z) => ({...item,x,z,angle,level:1});
  const fits = (x,z) => !placementProblem(pose(x,z),placements,ownedPlots,reserveTiers);
  for (const [x,z] of preferred) {
    if (fits(x,z)) return pose(x,z);
  }
  const area = buildAreas[item.sector];
  const [left,right,top,bottom] = reserveBounds(item) ?? (item.sector===stonewatch&&placements.some(p=>p.kind===ridgeApron.kind)?[-19.25,-7.7,-41.3,-31.7]:area.buildBounds ?? area.bounds);
  for (let z = bottom - 2; z > top + 1; z -= spacing) {
    for (let x = left + 2; x < right - 1; x += spacing) {
      if (fits(x,z)) return pose(x,z);
    }
  }
  return null;
}

// A Gold landmark has no home district: only the chosen site's ownership
// and geometry restrict where it may go. Permanent/store IDs never change.
function goldArea(state,position) {
  const { sector,x,z } = position;
  let { reserve } = position;
  if (!Object.hasOwn(sectors,sector)) {
    if (!Object.hasOwn(landPlots,sector) || !state.ownedPlots.includes(sector) || reserve != null) return null;
    return { sector };
  }
  const reserves = districtReserves[sector] ?? [];
  // A move with point coordinates but no attached reserve still resolves
  // to the right area. An explicit reserve must match its own footprint.
  if (reserve == null && Number.isFinite(x) && Number.isFinite(z)) {
    const index = reserves.findIndex(({ bounds:[l,r,t,b] })=>x>=l && x<=r && z>=t && z<=b);
    if (index >= 0) reserve = index + 1;
  }
  if (reserve == null) return { sector };
  if (!Number.isInteger(reserve) || reserve < 1 || !reserves[reserve-1] || reserve > (state.reserveTiers?.[sector] ?? 0)) return null;
  return { sector,reserve };
}

export function goldPosition(state,kind,position,{moving=false}={}) {
  if (!position || !Object.hasOwn(goldStore,kind)) return null;
  const area = goldArea(state,position);
  if (!area) return null;
  const id = storeId(kind), placed = state.buildings.find(p=>p.id===id && p.kind===kind);
  if (Boolean(placed) !== moving) return null;
  const { x,z,angle } = position;
  const pose = { id,kind,...area,x,z,angle,level:placed?.level ?? 1 };
  if (placed?.finish != null) pose.finish=placed.finish;
  const placements=occupied(state);
  if (placements.some(item=>item.id===id && item!==placed) || placementProblem(pose,placements,state.ownedPlots,state.reserveTiers)) return null;
  return pose;
}

export function storeBuildSites(state,kind,{limit=Infinity}={}) {
  if (!Object.hasOwn(goldStore,kind)) return [];
  const id = storeId(kind);
  const placed = state.buildings.find(pose=>pose.id === id);
  const placements = occupied(state);
  const result = [];
  function add(area,preferred) {
    if (result.length >= limit) return;
    if (placed?.sector===area.sector && placed.reserve===area.reserve) {
      result.push({...placed});
      return;
    }
    const target = {id,kind,...area};
    const pose = findPlacement(target,preferred,placements,state.ownedPlots,0,1.6,state.reserveTiers)
      ?? findPlacement(target,preferred,placements,state.ownedPlots,Math.PI/2,1.6,state.reserveTiers);
    if (pose) result.push(pose);
  }
  // Keep every existing custom-plot choice at the front of the list; allow
  // players with no purchased land to build in the town itself.
  for (const sector of state.ownedPlots) add({sector},[landPlots[sector].badge]);
  for (const [sector,spec] of Object.entries(sectors)) {
    add({sector},[...spec.plots,...spec.extraPlots,spec.badge]);
    for (let reserve=1;reserve<=(state.reserveTiers?.[sector]??0);reserve++) {
      const lot=districtReserves[sector]?.[reserve-1];
      if (!lot) break;
      const [l,r,t,b]=lot.bounds;
      add({sector,reserve},[[(l+r)/2,(t+b)/2]]);
    }
    if (result.length >= limit) break;
  }
  return result;
}

export function buyStoreItem(state,kind) {
  if (!Object.hasOwn(goldStore,kind)) return false;
  const { price } = goldStore[kind];
  if (state.gold < price || state.unplacedLandmarks.includes(kind)
    || state.buildings.some(pose=>pose.id === storeId(kind)) || !storeBuildSites(state,kind,{limit:1}).length) return false;
  state.gold -= price;
  state.unplacedLandmarks.push(kind);
  return true;
}

export function placeStoreItem(state,kind,position) {
  const index = state.unplacedLandmarks.indexOf(kind);
  if (index < 0) return null;
  const pose = goldPosition(state,kind,position);
  if (!pose) return null;
  state.unplacedLandmarks.splice(index,1);
  clearTownTreesAt(state,pose);
  state.buildings.push(pose);
  return pose;
}

// Keep infrastructure that existing citizen and production routes require.
export function storageBlockReason(state,id) {
  const pose=state.buildings.find(p=>p.id===id);
  if(!pose)return 'That building is no longer here.';
  if(state.jobs.some(job=>job.pose.id===id))return 'Wait for the builders to finish first.';
  if(Object.hasOwn(goldStore,pose.kind))return '';
  if(!Object.hasOwn(sectors,pose.sector) || allStarters.some(p=>p.id===id)
    || ['joinery','smithYard','pasture','storyPavilion'].includes(pose.kind)
    || state.cropField===id || Object.values(state.recruits??{}).includes(id)
    || (pose.kind==='granary' && state.discoveries.includes(fishingReward)))
    return 'This building is needed for the town to keep working.';
  return '';
}

export function storeBuilding(state,id) {
  if(storageBlockReason(state,id))return null;
  const i=state.buildings.findIndex(p=>p.id===id);
  const [pose]=state.buildings.splice(i,1);
  if(Object.hasOwn(goldStore,pose.kind))state.unplacedLandmarks.push(pose.kind);
  else (state.storedBuildings??=[]).push(pose);
  return pose;
}

const blueprintFor=(state,id)=>(state.landmarkBlueprints??[]).find(p=>p.id===id);
const storedPose=(state,id)=>(state.storedBuildings??[]).find(p=>p.id===id)
  ?? (blueprintFor(state,id) ? landmarkPlanPose(blueprintFor(state,id)) : null);
const stashedLandmark=(state,id)=>state.unplacedLandmarks.find(kind=>storeId(kind)===id);
const restoreChecks=new WeakMap();
function restoreOptions(state,id){
  const signature=JSON.stringify([id,buildAreas[storedPose(state,id)?.sector]?.buildBounds,state.ownedPlots,state.reserveTiers,state.buildings.map(p=>[p.id,p.kind,p.x,p.z,p.angle,p.sector,p.reserve]),
    state.jobs.map(j=>[j.pose.id,j.pose.kind,j.pose.x,j.pose.z,j.pose.angle,j.pose.sector,j.pose.reserve])]);
  const cached=restoreChecks.get(state);
  if(cached?.signature===signature)return cached.sites;
  const sites=storedBuildSites(state,id);
  restoreChecks.set(state,{signature,sites});
  return sites;
}

export function storedBuildSites(state,id) {
  const landmark=stashedLandmark(state,id);
  if(landmark)return storeBuildSites(state,landmark);
  const record=storedPose(state,id);
  if(!record || blueprintFor(state,id)&&state.jobs.some(j=>j.pose.sector===record.sector))return [];
  const {reserve:_,...item}=record;
  const {plots,extraPlots}=sectors[item.sector], occupiedSites=occupied(state);
  const candidates=[[item.x,item.z],...plots,...extraPlots], angles=[...new Set([item.angle,0,Math.PI/2,Math.PI,-Math.PI/2])];
  const find=(tier)=>{
    const lot=districtReserves[item.sector]?.[tier-1];
    const draft=lot ? reservePose(item,tier) : item;
    const preferred=lot?[[item.x,item.z],lot.site,...(lot.sites??[])]:candidates;
    for(const spacing of [1.6,.64])for(const angle of angles){
      const spot=findPlacement(draft,preferred,occupiedSites,state.ownedPlots,angle,spacing,state.reserveTiers);
      if(spot)return {...spot,level:record.level};
    }
    return null;
  };
  const open=reserveTier(state,item.sector);
  const sites=Array.from({length:open+1},(_,i)=>find(i)).filter(Boolean);
  if(sites.length)return sites;
  const next=(districtReserves[item.sector]?.length??0)>open && find(open+1);
  return next?[next]:[];
}

export function validateStoredPlacement(state,id,position) {
  if(!position)return null;
  const landmark=stashedLandmark(state,id);
  if(landmark)return goldPosition(state,landmark,position);
  const record=storedPose(state,id);
  if(!record || position.sector!==record.sector || state.buildings.some(p=>p.id===id)
    || blueprintFor(state,id)&&state.jobs.some(j=>j.pose.sector===record.sector))return null;
  const {x,z,angle}=position;
  const pose=districtPose(record,record.sector,x,z,angle);
  const open=reserveTier(state,record.sector);
  if(pose.reserve>open){
    if(pose.reserve!==open+1 || !restoreOptions(state,id).some(site=>site.reserve===pose.reserve))return null;
  }
  if(placementProblem(pose,occupied(state),state.ownedPlots,state.reserveTiers))return null;
  return pose;
}

export function restoreStoredBuilding(state,id,position) {
  const pose=validateStoredPlacement(state,id,position);
  if(!pose)return null;
  const landmark=stashedLandmark(state,id);
  if(landmark)return placeStoreItem(state,landmark,pose);
  const plan=blueprintFor(state,id);
  if(pose.reserve>reserveTier(state,pose.sector))(state.reserveTiers??={})[pose.sector]=pose.reserve;
  clearTownTreesAt(state,pose);
  if(plan){
    state.landmarkBlueprints=state.landmarkBlueprints.filter(entry=>entry.id!==id);
    state.jobs.push({id:`project-${state.nextId++}`,pose,upgrade:false,elapsed:0,duration:plan.duration});
  }else{
    state.storedBuildings.splice(state.storedBuildings.findIndex(p=>p.id===id),1);
    state.buildings.push(pose);
  }
  return pose;
}

export function editBuildingPose(state,position) {
  const original=state.buildings.find(p=>p.id===position?.id);
  if(!original || state.jobs.some(job=>job.pose.id===original.id))return null;
  if(Object.hasOwn(goldStore,original.kind))return goldPosition(state,original.kind,position,{moving:true});
  if(position.sector!==original.sector || original.kind==='ridgeAnnex')return null;
  const pose=districtPose(original,original.sector,position.x,position.z,position.angle);
  if(pose.reserve>reserveTier(state,pose.sector) || placementProblem(pose,occupied(state),state.ownedPlots,state.reserveTiers))return null;
  return pose;
}

export function townBonuses(state) {
  const { walking, crops } = placedStorePerks(state.buildings);
  return { walking:1 + walking / 100, crops:1 + crops / 100 };
}

function rollFinish(strength, previous, random) {
  const options = buildingFinishes.map((_,index)=>index).filter(index=>index !== previous);
  const weight = index => 1 + index * strength / buildingFinishes.length;
  let roll = random() * options.reduce((sum,index)=>sum + weight(index),0);
  return options.find(index=>(roll -= weight(index)) < 0) ?? options.at(-1);
}

export function settleLesson(state, request, result, random = Math.random) {
  const { id, sector, activity } = request;
  if (!Object.hasOwn(sectors,sector) || !result || !Number.isFinite(result.score) || result.score < 10 || result.score > 100
    || !Object.hasOwn(tuning.scores, result.difficulty) || !canUpgrade(state, sector)
    || state.lessons.some(lesson => lesson.id === id)) return null;

  const strength = (result.score / 100) * tuning.scores[result.difficulty];
  const cost = upgradeCost(state, sector);
  const discount = 0.78 + 0.22 * (1 - clamp(strength, 0, 1));
  const medieval=districtMedievalProgress(state,sector);
  const medievalDistrict=medieval.converted>0;
  const industrial=districtIndustrialProgress(state,sector);
  const modern=districtModernProgress(state,sector);
  const space=districtSpaceProgress(state,sector);
  // Complete every earlier site in the district before branching into new rewards.
  const conversion=industrial.ready && industrial.first ? [industrial.first,industrialEra]
    : modern.ready && modern.first ? [modern.first,modernEra]
    : medieval.ready && medieval.first ? [medieval.first,medievalEra]
    : space.ready && space.first ? [space.first,spaceEra] : null;
  if(conversion){
    const [target,era]=conversion;
    return startLessonProject(state,request,{...target,era,level:target.level+1},true,strength,cost,discount);
  }

  const discovery=modernDiscoveryProgress(state,sector,modern);
  if(discovery && (discovery.guaranteed || random()<modernDiscoveryChance(result))){
    const build={id:`building-${state.nextId}`,kind:discovery.kind,sector,era:modernEra};
    const {plots,extraPlots}=sectors[sector];
    const preferred=[...extraPlots,...plots],placements=occupied(state);
    const spot=districtSite(state,build,preferred,placements,[0,Math.PI/2],1.6,'open')
      ?? districtSite(state,build,preferred,placements,[0,Math.PI/2],.64,'open')
      ?? districtSite(state,build,preferred,placements,[0,Math.PI/2],.64,'next');
    if(spot)return startLessonProject(state,request,spot,false,strength,cost,discount);
    return earnLandmarkPlan(state,request,build,strength,cost,discount);
  }

  // At most one roll per normal quiz. If it succeeds, try the rarer
  // candidate first, then any other candidate eligible for the same roll.
  const rare=spaceLandmarkProgress(state,sector,space);
  if(rare.length){
    let blocked=null;
    const roll=rare.every(candidate=>candidate.guaranteed)?0:random();
    const {plots,extraPlots}=sectors[sector], preferred=[...extraPlots,...plots];
    const placements=occupied(state);
    for(const candidate of [...rare].sort((a,b)=>b.tier-a.tier)){
      if(!candidate.guaranteed && roll>=spaceLandmarkChance(result,candidate.tier))continue;
      const draft={id:`building-${state.nextId}`,kind:candidate.kind,sector,era:spaceEra};
      const spot=districtSite(state,draft,preferred,placements,[0,Math.PI/2],1.6,'open')
        ?? districtSite(state,draft,preferred,placements,[0,Math.PI/2],.64,'open')
        ?? districtSite(state,draft,preferred,placements,[0,Math.PI/2],.64,'next');
      if(spot)return startLessonProject(state,request,spot,false,strength,cost,discount);
      blocked??=draft;
    }
    if(blocked)return earnLandmarkPlan(state,request,blocked,strength,cost,discount);
  }

  const options = developmentOptions(state, sector);
  const site = recruitSite(state,sector);
  // Only roll for a worker when a suitable finished workplace exists.
  // Rarity odds increase with difficulty and accuracy, not eligibility.
  if (site && random() < recruitmentChance(result)) {
    state.gold -= Math.floor(cost.gold * discount);
    state.districts[sector].resource -= Math.floor(cost.resource * discount);
    state.lessons.push({ id, activity });
    state.nextId++;
    state.recruits[sector] = site.id;
    state.districts[sector].level += 1;
    state.discoveries.push(`workforce-${sector}`);
    return { type:'recruitment', sector };
  }
  // New farm discoveries are one-time, gated by real facilities. They use
  // the same difficulty/accuracy-dependent rare chance as recruitment.
  if (sector === 'agriculture' && state.recruits.agriculture) {
    const field = state.buildings.find(pose=>pose.id===state.recruits.agriculture && pose.kind==='secondField');
    if (field && !state.cropField && random() < recruitmentChance(result)) {
      state.gold -= Math.floor(cost.gold * discount);
      state.districts[sector].resource -= Math.floor(cost.resource * discount);
      state.lessons.push({id,activity});
      state.nextId++;
      state.cropField=field.id;
      state.districts[sector].level++;
      state.discoveries.push('carrot-cultivation');
      return {type:'crop',sector,field:field.id};
    }
    if (state.cropField && !pastureOf(state) && !state.jobs.some(job=>job.pose.kind==='pasture')
      && state.buildings.some(pose=>pose.kind==='farmWell' && pose.sector===sector)) {
      const pose=findPlacement({id:`building-${state.nextId}`,kind:'pasture',sector},
        sectors.agriculture.extraPlots,occupied(state),state.ownedPlots);
      if(pose && random()<recruitmentChance(result)) options.unshift(pose);
      // A successfully rolled pasture is the selected reward, not another lottery.
      if(options[0]?.kind==='pasture') options.splice(1);
    }
  }
  // Transport is permanent and applies only to shipments created after the unlock.
  if (sector==='commerce' && state.recruits.commerce && state.districts.commerce.level>=4
    && !railServiceOpen(state) && !state.trade.horseUnlocked && random()<recruitmentChance(result)) {
    state.gold-=Math.floor(cost.gold*discount);
    state.districts[sector].resource-=Math.floor(cost.resource*discount);
    state.lessons.push({id,activity});
    state.nextId++;
    state.trade.horseUnlocked=true;
    state.districts[sector].level++;
    state.discoveries.push('horse-haulage');
    return {type:'transport',sector};
  }
  if (sector==='residential' && state.recruits.residential && state.districts.residential.level>=4
    && state.buildings.some(pose=>pose.kind==='well' && pose.sector===sector)
    && !ownsKind(state,sector,'lanternPost')) {
    const lamp=findPlacement({id:`building-${state.nextId}`,kind:'lanternPost',sector},
      sectors.residential.plots,occupied(state),state.ownedPlots);
    if(lamp && random()<recruitmentChance(result)) options.splice(0,options.length,lamp);
  }
  if (sector==='industry' && state.recruits.industry && state.districts.industry.level>=4
    && state.buildings.some(pose=>['forge','brassForge'].includes(pose.kind) && pose.sector===sector)
    && !ownsKind(state,sector,'smithYard')) {
    const yard=findPlacement({id:`building-${state.nextId}`,kind:'smithYard',sector},
      sectors.industry.plots,occupied(state),state.ownedPlots);
    if(yard && random()<recruitmentChance(result)) options.splice(0,options.length,yard);
  }
  if(sector==='industry' && state.buildings.some(p=>p.kind==='joinery')
    && !state.discoveries.includes(barrowReward) && options[0]?.kind!=='smithYard'
    && random()<recruitmentChance(result) && planBarrow(occupied(state),state.ownedPlots)){
    state.gold-=Math.floor(cost.gold*discount);
    state.districts[sector].resource-=Math.floor(cost.resource*discount);
    state.lessons.push({id,activity});
    state.nextId++;
    state.districts[sector].level++;
    state.discoveries.push(barrowReward);
    return {type:'equipment',sector};
  }
  if(sector==='industry' && state.buildings.some(p=>p.kind==='joinery'&&p.sector===sector)
    && !state.discoveries.includes(sawReward) && options[0]?.kind!=='smithYard'
    && random()<recruitmentChance(result)){
    state.gold-=Math.floor(cost.gold*discount);
    state.districts[sector].resource-=Math.floor(cost.resource*discount);
    state.lessons.push({id,activity});
    state.nextId++;
    state.districts[sector].level++;
    state.discoveries.push(sawReward);
    return {type:'equipment',sector};
  }
  if(sector==='agriculture' && state.recruits.agriculture && state.buildings.some(p=>p.kind==='granary'&&p.sector===sector)
    && !state.discoveries.includes(fishingReward) && options[0]?.kind!=='pasture'
    && random()<recruitmentChance(result) && fishingPlan(occupied(state),state.ownedPlots)){
    state.gold-=Math.floor(cost.gold*discount);
    state.districts[sector].resource-=Math.floor(cost.resource*discount);
    state.lessons.push({id,activity});
    state.nextId++;
    state.districts[sector].level++;
    state.discoveries.push(fishingReward);
    return {type:'fishing',sector};
  }
  const animal = animalRewards.find(reward => reward.sector === sector && !state.discoveries.includes(reward.id)
    && reward.eligible(state));
  if (animal && !['pasture','lanternPost','smithYard'].includes(options[0]?.kind)
    && random() < recruitmentChance(result) && animalRoutes(animal,occupied(state),state.ownedPlots).length) {
    state.gold -= Math.floor(cost.gold * discount);
    state.districts[sector].resource -= Math.floor(cost.resource * discount);
    state.lessons.push({id,activity});
    state.nextId++;
    state.districts[sector].level++;
    state.discoveries.push(animal.id);
    return {type:'animals',sector,discovery:animal.id};
  }
  const newDevelopment = options.length > 0;
  const specialConstruction = ['pasture','lanternPost','smithYard'].includes(options[0]?.kind);
  // Keep the first development available to establish each district. Once
  // established, roll between construction and improving an existing site.
  const roll = newDevelopment ? random() : 0;
  const { improvementStart, improvementChance } = tuning.rewardRarity;
  const improvementEnd = improvementStart + improvementChance;
  const mixed = newDevelopment && !specialConstruction && state.districts[sector].level > 1;
  const upgrade = !newDevelopment || (mixed && roll >= improvementStart && roll < improvementEnd);
  let pose;
  if (!upgrade) {
    const weighted = developmentWeights(sector,options,result);
    const buildingRoll = mixed ? (roll < improvementStart ? roll : roll - improvementChance) / (1 - improvementChance) : roll;
    let pick = buildingRoll * weighted.reduce((sum, weight) => sum + weight, 0);
    pose = options.find((_, i) => (pick -= weighted[i]) < 0) ?? options.at(-1);
    if (space.converted && hasSpaceModel(pose.kind)) pose.era = spaceEra;
    else if (modern.converted && hasModernModel(pose.kind)) pose.era = modernEra;
    else if (industrial.converted && hasIndustrialModel(pose.kind)) pose.era = industrialEra;
    else if (medievalDistrict && hasMedievalModel(pose.kind)) pose.era = medievalEra;
  } else {
    const spec = sectors[sector];
    const kinds = new Set([...spec.developments,spec.mature,...allStarters.filter(item => item.sector === sector).map(item => item.kind)]);
    const local = state.buildings.filter(item => item.sector === sector && kinds.has(item.kind));
    const lowestLevel = Math.min(...local.map(item => item.level));
    const candidates = local.filter(item => item.level === lowestLevel);
    const target = candidates[Math.floor(random() * candidates.length)];
    pose = { ...target, level: target.level + 1 };
  }
  pose.finish = rollFinish(strength,pose.finish,random);
  return startLessonProject(state,request,pose,upgrade,strength,cost,discount);
}

const lessonBuildDuration=(pose,strength)=>(tuning.construction[buildings[pose.kind].style]+(sectors[pose.sector].supply?20:0))
  *(1.13-.22*clamp(strength,0,1.45));

function spendLesson(state,{id,sector,activity},cost,discount){
  state.gold-=Math.floor(cost.gold*discount);
  state.districts[sector].resource-=Math.floor(cost.resource*discount);
  state.lessons.push({id,activity});
}

function earnLandmarkPlan(state,request,pose,strength,cost,discount){
  spendLesson(state,request,cost,discount);
  state.nextId++;
  (state.landmarkBlueprints??=[]).push({id:pose.id,kind:pose.kind,duration:lessonBuildDuration(pose,strength)});
  return {type:'blueprint',sector:pose.sector};
}

function startLessonProject(state,request,pose,upgrade,strength,cost,discount) {
  const {sector}=request;
  const job = {
    id: `project-${state.nextId++}`, pose, upgrade, elapsed: 0,
    duration:lessonBuildDuration(pose,strength),
  };
  spendLesson(state,request,cost,discount);
  if(!upgrade && pose.reserve>reserveTier(state,sector))(state.reserveTiers??={})[sector]=pose.reserve;
  clearTownTreesAt(state,job.pose);
  state.jobs.push(job);
  return job;
}

export function settlementMilestone(state) {
  return forestProgress(state).stage.title;
}
