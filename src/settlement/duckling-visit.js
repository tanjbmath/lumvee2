import {clamp,distance,riverAt,riverHalfWidth} from './definitions.js';
import {makeNavigation} from './layout.js';

const firstDelay=210, windowSeconds=100, cadence=650, reunionSeconds=23;

export function restoreDucklingVisit(raw,time){
  if(!raw || !Number.isFinite(raw.nextAt) || raw.nextAt<0 || raw.nextAt>time+cadence)return null;
  const {nextAt,startedAt,helpedAt}=raw;
  if(startedAt==null)return {nextAt,startedAt:null,helpedAt:null};
  if(!Number.isFinite(startedAt)||startedAt<0||startedAt>time||nextAt!==startedAt+cadence)return null;
  if(helpedAt!=null&&(!Number.isFinite(helpedAt)||helpedAt<startedAt||helpedAt>time||helpedAt>=startedAt+windowSeconds))return null;
  return {nextAt,startedAt,helpedAt:helpedAt??null};
}

export function activeDucklingVisit(state){
  const visit=state.ducklingVisit;
  if(visit?.startedAt==null)return null;
  const until=visit.helpedAt==null ? visit.startedAt+windowSeconds : visit.helpedAt+reunionSeconds;
  return state.time<until ? visit : null;
}

export function advanceDucklingVisit(state){
  const visit=state.ducklingVisit;
  if(!visit){
    if(state.santaVisit)state.ducklingVisit={nextAt:state.time+firstDelay,startedAt:null,helpedAt:null};
  }else if(visit.startedAt!=null){
    if(!activeDucklingVisit(state))state.ducklingVisit={nextAt:visit.nextAt,startedAt:null,helpedAt:null};
  }else if(state.time>=visit.nextAt){
    const santa=state.santaVisit;
    // Leave breathing room for one visitor at a time, even in a resumed save.
    if(santa&&(santa.startedAt!=null||santa.nextAt<state.time+windowSeconds+reunionSeconds))return;
    state.ducklingVisit={nextAt:state.time+cadence,startedAt:state.time,helpedAt:null};
  }
}

export function helpDuckling(state,startedAt){
  const visit=activeDucklingVisit(state);
  if(!visit||visit.startedAt!==startedAt||visit.helpedAt!=null)return false;
  state.ducklingVisit={...visit,helpedAt:state.time};
  return true;
}

const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
const facing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const length=points=>points.slice(1).reduce((total,p,i)=>total+distance(points[i],p),0);

function along(points,meters){
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],span=distance(a,b);
    if(!span)continue;
    if(meters<=span||i===points.length-1)
      return {...mix(a,b,clamp(meters/span,0,1)),facing:facing(a,b)};
    meters-=span;
  }
  return {...points.at(-1),facing:0};
}

export function ducklingRoute(state){
  const sites=[...state.buildings,...state.jobs.filter(job=>!job.upgrade).map(job=>job.pose)];
  const nav=makeNavigation(sites,state.ownedPlots);
  for(const z of [8.4,5.5,11.3,-6.8,14.2,-9.5]){
    const bank={x:riverAt(z)+riverHalfWidth(z)+.63,z};
    if(!nav.clear(bank))continue;
    for(const x of [-12.7,-14.3,-10.9,-16.1]){
      const perch={x,z:z-1.25},far={x:x+.55,z:z+1.25};
      if(!nav.lineClear(perch,far))continue;
      const path=nav.route(perch,bank);
      if(!path)continue;
      const dry=[perch,...path];
      const meters=length(dry);
      if(meters<14.5)return {perch,far,bank,dry,meters};
    }
  }
  return null;
}

function searching(route,age){
  const beat=age%7;
  if(beat<2.5)return {...mix(route.perch,route.far,beat/2.5),facing:facing(route.perch,route.far),moving:true};
  if(beat<3.5)return {...route.far,facing:.4,moving:false};
  if(beat<6)return {...mix(route.far,route.perch,(beat-3.5)/2.5),facing:facing(route.far,route.perch),moving:true};
  return {...route.perch,facing:-.35,moving:false};
}
const inRiver=(z,offset=.1)=>({x:riverAt(z)+offset,z});

export function ducklingPose(route,visit,time){
  if(!route||!visit)return null;
  const {startedAt,helpedAt}=visit, z=route.bank.z;
  const start=searching(route,(helpedAt??time)-startedAt);
  if(helpedAt==null)return {child:start,family:null,reunited:false};
  const elapsed=time-helpedAt;
  // The lost duck goes back along its search track before using the clear river path.
  const returnDistance=distance(start,route.perch);
  const walkLength=returnDistance+route.meters;
  const walkTime=walkLength/2.08;
  const shore=inRiver(z,.58), reunion=inRiver(z+1.6,.20);
  const swimAge=elapsed-walkTime, reuniteAt=4.35;
  const drift=Math.max(0,swimAge-reuniteAt-2.2)*.62;
  let child;
  if(swimAge<0)child={...along([start,...route.dry],elapsed*2.08),moving:true};
  else if(swimAge<2.1)child={...mix(route.bank,shore,swimAge/2.1),facing:facing(route.bank,shore),moving:true,swim:clamp((swimAge-.65)/1.25,0,1)};
  else if(swimAge<reuniteAt)child={...mix(shore,reunion,(swimAge-2.1)/(reuniteAt-2.1)),facing:facing(shore,reunion),moving:true,swim:1};
  else child={...inRiver(z+1.6+drift,.20),facing:drift>0?.15:1.07,moving:drift>0,swim:1};
  const family=[inRiver(z+3.02+drift,-.77),inRiver(z+1.56+drift,-1.58),inRiver(z+2.17+drift,1.24)]
    .map((p,i)=>({...p,swim:1,moving:drift>0,facing:drift>0?.13:1.08+i*.17}));
  return {child,family,reunited:swimAge>=reuniteAt};
}
