import { sectors, startingBuildings } from './definitions.js';
import { hasIndustrialModel, hasMedievalModel, hasModernModel, isIndustrialOrLater, medievalEra, modernEra } from './building-eras.js';
import { sawReward } from './carpentry.js';
import { modernDiscoveries, modernDiscoveryKind } from './modern-discoveries.js';
import { barrowReward } from './logistics.js';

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

export function timberworksProgress(state) {
  const sites = state.buildings.filter(pose=>pose.sector==='industry' && hasIndustrialModel(pose.kind));
  const converted = sites.filter(pose=>isIndustrialOrLater(pose.era)).length;
  const medievalNeighbors = districtIds.filter(id=>{
    if (id==='industry') return false;
    const neighbors=state.buildings.filter(pose=>pose.sector===id && hasMedievalModel(pose.kind));
    return neighbors.length>0 && neighbors.every(pose=>pose.era===medievalEra || isIndustrialOrLater(pose.era));
  }).length;
  const mill = sites.find(pose=>pose.kind==='joinery');
  const medievalSites = sites.filter(pose=>hasMedievalModel(pose.kind));
  const goals = [
    {label:'Timberworks Joinery',current:Number(Boolean(mill)),target:1},
    {label:'Timberworks sites rebuilt for the Medieval era',current:medievalSites.filter(pose=>pose.era===medievalEra || isIndustrialOrLater(pose.era)).length,target:medievalSites.length},
    {label:'Other districts rebuilt for the Medieval era',current:medievalNeighbors,target:3},
    {label:'Hand saw and wheelbarrow discoveries',current:[sawReward,barrowReward].filter(id=>state.discoveries.includes(id)).length,target:2},
  ];
  return {sites,mill,converted,goals,ready:met(goals)};
}

const industrialDistrictLevel = 6;
const firstIndustrialSite = {
  residential:'cabin', agriculture:'field', entertainment:'camp', education:'school',
  commerce:'tradeStall', environment:'nursery', healthcare:'clinic',
};

export function districtIndustrialProgress(state,sector,timberworks = timberworksProgress(state)) {
  if (sector==='industry') return {...timberworks, first:timberworks.mill};
  const sites = state.buildings.filter(pose=>pose.sector===sector && hasIndustrialModel(pose.kind));
  const converted = sites.filter(pose=>isIndustrialOrLater(pose.era)).length;
  const older = sites.filter(pose=>hasMedievalModel(pose.kind) && pose.era!==medievalEra && !isIndustrialOrLater(pose.era));
  const ready = timberworks.converted>0 && timberworks.converted===timberworks.sites.length
    && state.districts[sector].level>=industrialDistrictLevel && sites.length>0 && !older.length;
  return {sites,converted,ready,first:sites.find(pose=>pose.kind===firstIndustrialSite[sector]) ?? sites[0]};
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
  const converted = sites.filter(pose=>pose.era===modernEra).length;
  const goals = [
    {label:'Modern-ready site',current:Number(sites.length>0),target:1},
    {label:'District sites rebuilt for the Industrial era',current:industrialCount,target:industry.length},
  ];
  return {sites,converted,ready:met(goals),first:sites.find(pose=>pose.era!==modernEra),goals};
}

// Count distinct ordinary upgrades, not repeats, cosmetic purchases or a
// lucky early discovery. A steady player gets a guaranteed local reveal.
export function modernDiscoveryProgress(state,sector,local=districtModernProgress(state,sector)) {
  const kind=modernDiscoveryKind[sector];
  if(!kind || local.first || !local.converted || state.buildings.some(p=>p.kind===kind)
    || state.jobs.some(job=>job.pose.kind===kind))return null;
  const localTypes=new Set(local.sites.filter(p=>p.era===modernEra).map(p=>p.kind));
  const advanced=modernDiscoveries[kind].advanced===true;
  if(localTypes.size<(advanced?4:3))return null;
  const modernSites=state.buildings.filter(p=>p.era===modernEra && hasIndustrialModel(p.kind));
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
