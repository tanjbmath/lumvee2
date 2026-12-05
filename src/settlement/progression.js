import { spaceLandmarks, spaceLandmarksByDistrict } from './space-landmarks.js';
import { sectors, startingBuildings } from './definitions.js';
import { hasIndustrialModel, hasMedievalModel, hasModernModel, hasSpaceModel, industrialEra, isIndustrialOrLater, isModernOrLater, medievalEra, modernEra, spaceEra, spaceSite } from './building-eras.js';
import { modernDiscoveries, modernDiscoveryKind } from './modern-discoveries.js';

const collectedBuildings = state => [...state.buildings,...(state.storedBuildings??[])];
const districtIds = Object.keys(sectors);
const originalDistricts = new Set(startingBuildings.map(building => building.sector));

export const forestMilestones = [
  { id: 'settlement', title: 'First settlement' },
  { id: 'village', title: 'Woodland village', projects: 4, districts: 3, districtProjects: 1, discoveries: 3 },
  { id: 'township', title: 'Growing township', projects: 11, districts: 5, districtProjects: 1, discoveries: 8 },
  { id: 'town', title: 'Thriving town', projects: 22, districts: 7, districtProjects: 2, discoveries: 15, mature: 3 },
];

export const forestReadiness = {
  title: 'Ready for a new epoch', projects: 40, districts: districtIds.length, districtProjects: 3, discoveries: 22, mature: 5,
};

export const townshipMilestone = forestMilestones.findIndex(stage => stage.id === 'township');
const matureDevelopments = new Set(Object.values(sectors).map(district => district.mature));

function districtProgress(state, id) {
  return state.districts[id].level - 1;
}

function goalsFor(projects, discoveries, mature, state, milestone) {
  const { districtProjects } = milestone;
  const districtCount = districtIds.filter(id => districtProgress(state,id) >= districtProjects).length;
  const districtGoal = districtProjects === 1 ? 'Districts with a finished project' : `Districts with ${districtProjects}+ projects`;
  const goals = [
    { label: 'Finished projects', current: projects, target: milestone.projects },
    { label: districtGoal, current: districtCount, target: milestone.districts },
    { label: 'Different developments', current: discoveries, target: milestone.discoveries },
  ];
  if (milestone.mature) {
    goals.push({ label: 'Township developments', current: mature, target: milestone.mature });
  }
  return goals;
}

const met = goals => goals.every(goal => goal.current >= goal.target);

// Match one group to open the era (all members within a group are required).
// These are only entry prerequisites; one completed site qualifies, not a queued job.
export const eraPath = Object.freeze({
  education: [],
  residential: [['education']],
  environment: [['education']],
  industry: [['residential']],
  agriculture: [['environment']],
  commerce: [['industry']],
  healthcare: [['residential','agriculture']],
  entertainment: [['agriculture'],['commerce']],
});
export const districtEras = Object.freeze([medievalEra,industrialEra,modernEra,spaceEra]);
const eraAtLeast = (pose,era) => districtEras.indexOf(pose.era) >= districtEras.indexOf(era);

export function districtEnteredEra(state,sector,era){
  return collectedBuildings(state).some(pose=>pose.sector===sector && eraAtLeast(pose,era)
    && (pose.era===medievalEra?hasMedievalModel(pose.kind):pose.era===spaceEra?spaceSite(pose):hasIndustrialModel(pose.kind)));
}

export function eraEntry(state,sector,era){
  if(districtEnteredEra(state,sector,era))return {allowed:true,missing:[]};
  const groups=eraPath[sector] ?? [];
  const missing=groups.map(group=>group.filter(id=>!districtEnteredEra(state,id,era)));
  return {allowed:!groups.length || missing.some(group=>!group.length),missing};
}

export function districtMedievalProgress(state,sector){
  const sites=state.buildings.filter(p=>p.sector===sector && hasMedievalModel(p.kind));
  const converted=collectedBuildings(state).filter(p=>p.sector===sector && hasMedievalModel(p.kind) && eraAtLeast(p,medievalEra)).length;
  const localReady=(converted>0 || forestProgress(state).ready);
  return {sites,converted,localReady,ready:localReady && eraEntry(state,sector,medievalEra).allowed,
    first:sites.find(p=>!p.era)};
}

const industrialDistrictLevel = 6;
const firstIndustrialSite = {
  industry:'joinery', residential:'cabin', agriculture:'field', entertainment:'camp', education:'school',
  commerce:'tradeStall', environment:'nursery', healthcare:'clinic',
};

export function districtIndustrialProgress(state,sector) {
  const sites = state.buildings.filter(pose=>pose.sector===sector && hasIndustrialModel(pose.kind));
  const converted = collectedBuildings(state).filter(p=>p.sector===sector && hasIndustrialModel(p.kind) && isIndustrialOrLater(p.era)).length;
  const older = sites.filter(pose=>hasMedievalModel(pose.kind) && !eraAtLeast(pose,medievalEra));
  const localReady = sites.length>0 && !older.length && state.districts[sector].level>=industrialDistrictLevel
    && districtEnteredEra(state,sector,medievalEra);
  const remaining=sites.filter(p=>!isIndustrialOrLater(p.era));
  const first=converted ? remaining[0] : remaining.find(pose=>pose.kind===firstIndustrialSite[sector]) ?? remaining[0];
  return {sites,converted,localReady,ready:converted>0 || (localReady && eraEntry(state,sector,industrialEra).allowed),first};
}

const modernSiteOrder = {
  industry:['workshop'], residential:['cabin'], agriculture:['field','farmWell','secondField'],
  entertainment:['camp'], education:['school'], commerce:['tradeStall'],
  environment:['nursery'], healthcare:['clinic'],
};

export function districtModernProgress(state,sector) {
  const order = modernSiteOrder[sector] ?? [];
  const industry = state.buildings.filter(pose=>pose.sector===sector && hasIndustrialModel(pose.kind));
  const industrialCount = industry.filter(pose=>isIndustrialOrLater(pose.era)).length;
  const supported = industry.filter(pose=>hasModernModel(pose.kind));
  const sites = [...order.flatMap(kind=>supported.filter(pose=>pose.kind===kind)),
    ...supported.filter(pose=>!order.includes(pose.kind))];
  const converted = collectedBuildings(state).filter(p=>p.sector===sector && hasModernModel(p.kind) && hasIndustrialModel(p.kind) && isModernOrLater(p.era)).length;
  const goals = [
    {label:'Modern-ready site',current:Number(sites.length>0),target:1},
    {label:'District sites rebuilt for the Industrial era',current:industrialCount,target:industry.length},
  ];
  const localReady=met(goals);
  return {sites,converted,localReady,ready:localReady && eraEntry(state,sector,modernEra).allowed,
    first:sites.find(pose=>!isModernOrLater(pose.era)),goals};
}

// Count finished types, not repeated quizzes, rare civic projects or purchases.
export const spaceReadiness = Object.freeze({townTypes:36, districtTypes:3});

export function townSpaceProgress(state) {
  const districtCounts=Object.fromEntries(districtIds.map(id=>[id,new Set()]));
  const kinds=new Set();
  for (const pose of collectedBuildings(state)) {
    if(!hasSpaceModel(pose.kind) || !isModernOrLater(pose.era) || !Object.hasOwn(districtCounts,pose.sector))continue;
    districtCounts[pose.sector].add(pose.kind);
    kinds.add(pose.kind);
  }
  const goals=[
    {label:'Different Modern sites',current:kinds.size,target:spaceReadiness.townTypes},
    {label:'Districts with three Modern sites',current:districtIds.filter(id=>districtCounts[id].size>=spaceReadiness.districtTypes).length,target:districtIds.length},
  ];
  return {goals,ready:met(goals)};
}

export function districtSpaceProgress(state,sector,town=townSpaceProgress(state)) {
  const sites=state.buildings.filter(p=>p.sector===sector && hasSpaceModel(p.kind));
  const converted=collectedBuildings(state).filter(p=>p.sector===sector && spaceSite(p)).length;
  const remaining=sites.filter(p=>p.era===modernEra);
  const anchor=modernSiteOrder[sector]?.[0];
  const localReady=sites.length>0 && (converted>0 || town.ready && sites.every(p=>isModernOrLater(p.era)));
  return {sites,converted,localReady,ready:localReady && eraEntry(state,sector,spaceEra).allowed,
    first:(converted ? undefined : remaining.find(p=>p.kind===anchor)) ?? remaining[0]};
}

export const spaceLandmarkMilestones=Object.freeze({
  1:{eligible:12,guaranteed:24}, 2:{eligible:24,guaranteed:38},
});

export function spaceLandmarkProgress(state,sector,local=districtSpaceProgress(state,sector)) {
  if(local.first || new Set(collectedBuildings(state).filter(p=>p.sector===sector && spaceSite(p)).map(p=>p.kind)).size<3)return [];
  const townTypes=new Set(collectedBuildings(state).filter(spaceSite).map(p=>p.kind)).size;
  const taken=new Set([...collectedBuildings(state).map(p=>p.kind),...state.jobs.map(j=>j.pose.kind),...(state.landmarkBlueprints??[]).map(p=>p.kind)]);
  return (spaceLandmarksByDistrict[sector]??[]).flatMap(kind=>{
    const {tier}=spaceLandmarks[kind],{eligible,guaranteed}=spaceLandmarkMilestones[tier];
    return townTypes>=eligible&&!taken.has(kind) ? [{kind,tier,guaranteed:townTypes>=guaranteed}] : [];
  });
}

// Count distinct ordinary upgrades, not repeats, cosmetic purchases or a
// lucky early discovery. A steady player gets a guaranteed local reveal.
export function modernDiscoveryProgress(state,sector,local=districtModernProgress(state,sector)) {
  const kind=modernDiscoveryKind[sector];
  if(!kind || local.first || !local.converted || collectedBuildings(state).some(p=>p.kind===kind)
    || state.jobs.some(job=>job.pose.kind===kind) || state.landmarkBlueprints?.some(p=>p.kind===kind))return null;
  const localTypes=new Set(collectedBuildings(state).filter(p=>p.sector===sector && hasModernModel(p.kind) && hasIndustrialModel(p.kind) && isModernOrLater(p.era)).map(p=>p.kind));
  const advanced=modernDiscoveries[kind].advanced===true;
  if(localTypes.size<(advanced?4:3))return null;
  const modernSites=collectedBuildings(state).filter(p=>isModernOrLater(p.era) && hasIndustrialModel(p.kind));
  const districts=new Set(modernSites.map(p=>p.sector));
  const townTypes=new Set(modernSites.map(p=>p.kind));
  // Late projects ask for broader, distinct city development, not a streak,
  // repeated quiz count, or luck with a previous rare project.
  if(districts.size<(advanced?6:4) || townTypes.size<(advanced?24:16))return null;
  return {kind,guaranteed:townTypes.size>=(advanced?32:24) && localTypes.has(sectors[sector].mature) && localTypes.size>=5};
}

export function existingMilestone(state) {
  const level = Math.min(...Array.from(originalDistricts,id=>state.districts[id].level));
  if (level >= 4 && state.discoveries.length >= 10) return 3;
  if (level >= 3) return 2;
  if (level >= 2) return 1;
  return 0;
}

export function forestProgress(state) {
  const projects = districtIds.reduce((count,id) => count + districtProgress(state,id),0);
  const discovered = new Set(state.discoveries);
  const mature = [...discovered].filter(kind => matureDevelopments.has(kind)).length;
  const goals = milestone => goalsFor(projects,discovered.size,mature,state,milestone);
  let stageIndex = state.forestMilestoneFloor ?? 0;
  while (stageIndex + 1 < forestMilestones.length && met(goals(forestMilestones[stageIndex + 1]))) stageIndex++;
  const next = forestMilestones[stageIndex + 1] ?? forestReadiness;
  const nextGoals = goals(next);
  return {
    stage: forestMilestones[stageIndex], stageIndex, next, goals: nextGoals, projects,
    ready: next === forestReadiness && met(nextGoals),
  };
}
