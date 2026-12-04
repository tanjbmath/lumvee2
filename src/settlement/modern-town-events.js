import {buildings,sectors} from './definitions.js';
import {modernSiteOrLater} from './building-eras.js';
import {makeNavigation} from './layout.js';

export const modernEventKinds=Object.freeze(['kites','pollinators','prisms']);
export const modernTownEvents=Object.freeze({
  kites:Object.freeze({site:'camp',sector:'entertainment',name:'Kite Troupe',radius:1.55}),
  pollinators:Object.freeze({site:'nursery',sector:'environment',name:'Pollinator Picnic',radius:1.35}),
  prisms:Object.freeze({site:'school',sector:'education',name:'Prism Fair',radius:1.30}),
});
export const modernEventDuration=25;
const minGap=modernEventDuration+4;
const stableGround=[[0,1],[1,0],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
const inSector=(x,z,{sector,radius})=>{
  const [l,r,t,b]=sectors[sector].bounds;
  return x>=l+radius&&x<=r-radius&&z>=t+radius&&z<=b-radius;
};

export function restoreModernTownEvent(data,time){
  if(!data||!Number.isInteger(data.serial)||data.serial<0||data.serial>=8_000_000
    ||!Number.isFinite(data.startedAt)||data.startedAt<0||data.startedAt>time)return null;
  if(data.kind===null)return {serial:data.serial,startedAt:data.startedAt,kind:null};
  const spec=Object.hasOwn(modernTownEvents,data.kind)&&modernTownEvents[data.kind];
  if(!spec||typeof data.siteId!=='string'||data.siteId.length>90
    ||![data.x,data.z,data.siteX,data.siteZ,data.siteAngle].every(Number.isFinite)
    ||!inSector(data.x,data.z,spec))return null;
  const {serial,kind,siteId,x,z,siteX,siteZ,siteAngle,startedAt}=data;
  return {serial,kind,siteId,x,z,siteX,siteZ,siteAngle,startedAt};
}

export function activeModernTownEvent(state){
  const event=state.modernTownEvent;
  if(!event?.kind||state.time<event.startedAt||state.time>=event.startedAt+modernEventDuration)return null;
  const anchor=state.buildings.find(p=>p.id===event.siteId);
  // Moving the host safely ends an ambient show instead of leaving a prop
  // behind on a location the player may now be using for another building.
  return anchor&&modernSiteOrLater(anchor)===modernTownEvents[event.kind]?.site
    &&anchor.x===event.siteX&&anchor.z===event.siteZ&&anchor.angle===event.siteAngle ? event : null;
}

const occupiedForEvents=state=>[...state.buildings,...state.jobs.filter(j=>!j.upgrade).map(j=>j.pose)];
export function modernEventGroundClear(state,event){
  const spec=modernTownEvents[event.kind];
  return Boolean(spec&&makeNavigation(occupiedForEvents(state),state.ownedPlots,spec.radius).clear(event));
}

function eventSpot(state,kind){
  const spec=modernTownEvents[kind];
  if(!spec)return null;
  const pose=state.buildings.find(p=>modernSiteOrLater(p)===spec.site);
  if(!pose)return null;
  const nav=makeNavigation(occupiedForEvents(state),state.ownedPlots,spec.radius);
  const {width,depth}=buildings[pose.kind];
  const cos=Math.cos(pose.angle),sin=Math.sin(pose.angle);
  for(const [a,b] of stableGround){
    const u=a*(width*.5+spec.radius+.20),v=b*(depth*.5+spec.radius+.20);
    const x=pose.x+cos*u+sin*v,z=pose.z-sin*u+cos*v;
    if(inSector(x,z,spec)&&nav.clear({x,z}))return {x,z,siteId:pose.id,siteX:pose.x,siteZ:pose.z,siteAngle:pose.angle};
  }
  return null;
}

// Shared fixture/build helper. The live game never calls this from input:
// advanceTownEventCycle owns the one natural scheduling entry point.
export function stageModernTownEvent(state,kind,serial=0){
  const spot=eventSpot(state,kind);
  if(!spot)return null;
  state.modernTownEvent={serial,kind,...spot,startedAt:state.time};
  return state.modernTownEvent;
}

export function tryModernTownEvent(state,cycle,originalGap,legacyActive){
  const {seed,serial,nextAt}=cycle;
  if(legacyActive||!serial||serial%2===0||state.modernTownEvent?.serial===serial
    ||nextAt-state.time>originalGap-70||nextAt-state.time<minGap
    ||!state.buildings.some(p=>modernSiteOrLater(p)))return;
  const rotation=(Math.floor(serial/2)+(seed%modernEventKinds.length))%modernEventKinds.length;
  const order=modernEventKinds.map((_,i)=>modernEventKinds[(i+rotation)%modernEventKinds.length]);
  const previous=state.modernTownEvent?.kind;
  if(previous&&order[0]===previous)order.push(order.shift());
  for(const kind of order)if(stageModernTownEvent(state,kind,serial))return;
  // Crowded layouts may have no clear corner. Remember the attempted slot
  // so navigation never gets rebuilt on every simulation frame.
  state.modernTownEvent={serial,kind:null,startedAt:state.time};
}
