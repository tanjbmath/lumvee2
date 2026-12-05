import {sectors} from './definitions.js';
import {hasIndustrialModel,hasModernModel,hasSpaceModel,isIndustrialOrLater,isModernOrLater,modernEra,spaceEra} from './building-eras.js';
import {modernDiscoveries} from './modern-discoveries.js';
import {spaceLandmarks} from './space-landmarks.js';

export const chapterShowGoal=3;
const eras=[modernEra,spaceEra];
const districtIds=Object.keys(sectors);
const chapterKey=(era,sector)=>era+':'+sector;
const keys=eras.flatMap(era=>districtIds.map(sector=>chapterKey(era,sector)));
export function landmarkPlanSpec(kind){
  if(Object.hasOwn(modernDiscoveries,kind))return {sector:modernDiscoveries[kind].sector,era:modernEra};
  if(Object.hasOwn(spaceLandmarks,kind))return {sector:spaceLandmarks[kind].sector,era:spaceEra};
  return null;
}
export function restoreLandmarkPlans(raw,state){
  if(!Array.isArray(raw))return [];
  const sites=[...state.buildings,...state.storedBuildings,...state.jobs.map(j=>j.pose)];
  const kinds=new Set(sites.map(p=>p.kind)), ids=new Set(sites.map(p=>p.id));
  const result=[];
  for(const plan of raw.slice(0,24)){
    const {kind,id,duration}=plan??{}, spec=landmarkPlanSpec(kind);
    if(!spec||typeof id!=='string'||!/^building-[1-9]\d{0,14}$/.test(id)
      ||Number(id.slice(9))>=state.nextId||ids.has(id)||kinds.has(kind)
      ||!Number.isFinite(duration)||duration<10||duration>90)continue;
    ids.add(id);kinds.add(kind);result.push({id,kind,duration});
  }
  return result;
}
export function landmarkPlanPose(plan){
  const {sector,era}=landmarkPlanSpec(plan.kind), [x,z]=sectors[sector].badge;
  return {id:plan.id,kind:plan.kind,sector,era,x,z,angle:0,level:1};
}

const ordinary=(kind,era)=>era===modernEra
  ? hasModernModel(kind)&&hasIndustrialModel(kind)
  : hasSpaceModel(kind);
export function chapterRebuildGoal(state,sector,era){
  if(!eras.includes(era)||!Object.hasOwn(sectors,sector))return null;
  const list=[...state.buildings,...(state.storedBuildings??[])].filter(p=>p.sector===sector);
  // Modern chapters are not re-announced after that district enters Space.
  if(era===modernEra&&list.some(p=>p.era===spaceEra&&hasSpaceModel(p.kind)))return null;
  const current=new Set(list.filter(p=>p.era===era&&ordinary(p.kind,era)).map(p=>p.kind));
  const older=state.buildings.some(p=>p.sector===sector&&!current.has(p.kind)&&ordinary(p.kind,era)
    && (era===modernEra?isIndustrialOrLater(p.era)&&!isModernOrLater(p.era):p.era===modernEra));
  return {current:current.size,older,status:state.chapterShows?.[chapterKey(era,sector)]??null};
}
export function restoreChapterShows(raw){
  return Object.fromEntries(keys.filter(k=>['waiting','seen'].includes(raw?.[k])).map(k=>[k,raw[k]]));
}
export function registerChapterShow(state,oldEra,pose){
  const {sector,era,kind}=pose;
  if(oldEra===era||!eras.includes(era)||!ordinary(kind,era))return;
  if(era===spaceEra&&state.chapterShows?.[chapterKey(modernEra,sector)]==='waiting')
    delete state.chapterShows[chapterKey(modernEra,sector)];
  const goal=chapterRebuildGoal(state,sector,era);
  if(goal?.older&&goal.current>=chapterShowGoal&&!goal.status)
    (state.chapterShows??={})[chapterKey(era,sector)]='waiting';
}
export const chapterShowKey=chapterKey;
