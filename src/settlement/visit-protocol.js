import {plotWalkStations} from './plot-walk.js';
import { newSettlement, decodeSettlement } from './simulation.js';
import { isRestHome, validRecord } from './citizens.js';
import { buildings, goldStore, sectors, landPlots, settlementBounds } from './definitions.js';
import { districtReserves, openReserveLots } from './district-reserves.js';
import { makeNavigation } from './layout.js';
import { readAvatarLook } from './avatar-profile.js';

export const protocolVersion=1;
export const visitLabel='lumvee-epochs-visit-v1';
export const maxMessage=256000;
export const frameInterval=250;
export const gateway={x:81,z:-7.1};
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const safeId=x=>typeof x==='string'&&x.length>0&&x.length<=64&&/^[a-zA-Z0-9_-]+$/.test(x);
const finite=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
export function inviteCode(randomBytes){
  return Array.from(randomBytes,b=>alphabet[b%32]).join('');
}
export function normalizeCode(value){
  const code=String(value??'').toUpperCase().replace(/[\s-]/g,'');
  return /^[A-HJ-NP-Z2-9]{10}$/.test(code)?code:null;
}
export const peerId=code=>'lumvee-epochs-v1-'+code;
export function pack(type,payload={}){
  const result=JSON.stringify({v:protocolVersion,type,...payload});
  if(result.length>maxMessage)throw Error('Visit message too large');
  return result;
}
export function unpack(raw){
  if(typeof raw!=='string'||raw.length>maxMessage)return null;
  try{
    const data=JSON.parse(raw);
    return data&&data.v===protocolVersion&&typeof data.type==='string'?data:null;
  }catch{return null;}
}
const pick=(obj,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(obj??{},k)).map(k=>[k,obj[k]]));
const poseKeys=['id','kind','sector','x','z','angle','level','finish','era','reserve'];
const legacyPoseKeys=poseKeys.slice(0,-1);
const personKeys=['id','x','z','facing','phase','elapsed','duration','round','placeId','projectId','row','resume','careSlot','moving'];
const cowKeys=['x','z','facing','phase','elapsed','round','feedUntil'];
const clone=x=>JSON.parse(JSON.stringify(x));
function readArrival(raw,maxTime){
  if(!raw||Object.keys(raw).length!==3||!Number.isSafeInteger(raw.seed)||!finite(raw.seed,0,0xffffffff)
    ||!finite(raw.startedAt,0,maxTime))return null;
  const cosmetics=readAvatarLook(raw.cosmetics);
  return cosmetics?{seed:raw.seed,startedAt:raw.startedAt,cosmetics}:null;
}
export function publicScene(state,village,running,{reserveLayout=true}={}){
  // Explicit allowlist. Never send the save itself, lesson IDs, gold, resource
  // balances, account identifiers, health timers, or private profile metadata.
  const keys=reserveLayout?poseKeys:legacyPoseKeys;
  const canRender=p=>reserveLayout||!Object.hasOwn(goldStore,p.kind)
    || state.ownedPlots.includes(p.sector)||goldStore[p.kind].legacySector===p.sector;
  return clone({
    time:state.time,running:!!running,
    districts:Object.fromEntries(Object.keys(sectors).map(id=>[id,pick(state.districts[id],['activity','level'])])),
    buildings:state.buildings.filter(canRender).map(p=>pick(p,keys)),
    jobs:state.jobs.map(j=>({...pick(j,['id','elapsed','duration','upgrade','supplied']),pose:pick(j.pose,keys)})),
    discoveries:state.discoveries.filter(s=>typeof s==='string'),
    recruits:{...state.recruits},ownedPlots:[...state.ownedPlots],
    ...(reserveLayout&&Object.keys(state.reserveTiers??{}).length?{reserveTiers:state.reserveTiers}:{}),
    trade:{stock:[...state.trade.stock],staffed:state.trade.staffed,horseUnlocked:state.trade.horseUnlocked,
      cart:state.trade.cart?pick(state.trade.cart,['phase','elapsed','capacity','order','cargo','horse','rail']):null},
    highlandWorks:state.highlandWorks,
    ...(state.townTrees?.length?{townTrees:state.townTrees.map(t=>pick(t,['x','z','at','shape']))}:{}),
    crops:state.crops,cropField:state.cropField,cow:state.cow?pick(state.cow,cowKeys):null,felledAt:state.felledAt,
    citizens:village.people.map(p=>{
      const record=Object.fromEntries(personKeys.map(k=>[k,p[k]??null]));
      // Legacy peers can render the walk without knowing the new local phases.
      if(['strollStart','strollLane','strollLook'].includes(p.phase)){
        record.phase=p.moving?'travel':'idle';
        record.placeId=null;
      }
      const atHome={homeTravel:'door',homeEnter:'enter',homeRest:'inside',homeExit:'exit',homeLeaveWork:'exit'};
      if(atHome[p.phase]){
        record.phase=atHome[p.phase];
        if(p.phase==='homeRest')record.restingHome=true;
      }
      const planting={treeCarry:'travel',treeDig:'till',treeSet:'plant',treeWater:'water'};
      if(planting[p.phase]){record.phase=planting[p.phase];record.placeId=null;}
      return record;
    }),
  });
}
const pointOK=p=>p&&finite(p.x,settlementBounds.left-20,settlementBounds.right+30)&&finite(p.z,settlementBounds.top-20,settlementBounds.bottom+20);
const poseOK=p=>pointOK(p)&&safeId(p.id)&&Object.hasOwn(buildings,p.kind)&&
  (Object.hasOwn(sectors,p.sector)||Object.hasOwn(landPlots,p.sector))&&finite(p.angle,-100,100)&&Number.isSafeInteger(p.level)&&p.level>=1&&p.level<=100000;
const readReserveTiers=raw=>{
  if(raw===undefined)return {};
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const entries=Object.entries(raw);
  return entries.length<=Object.keys(districtReserves).length
    && entries.every(([sector,tier])=>Object.hasOwn(districtReserves,sector)
      && Number.isSafeInteger(tier)&&tier>=1&&tier<=districtReserves[sector].length)
    ? Object.fromEntries(entries) : null;
};
export function decodeScene(raw){
  try{
    if(!raw||typeof raw.running!=='boolean'||!finite(raw.time,0,1e12)
      ||!Array.isArray(raw.buildings)||raw.buildings.length>160||!raw.buildings.every(poseOK)
      ||!Array.isArray(raw.jobs)||raw.jobs.length>32||!raw.jobs.every(j=>j&&safeId(j.id)&&poseOK(j.pose)&&finite(j.elapsed,0,1e8)&&finite(j.duration,.001,1e8)&&typeof j.upgrade==='boolean')
      ||!Array.isArray(raw.citizens)||raw.citizens.length>40||new Set(raw.citizens.map(p=>p?.id)).size!==raw.citizens.length
      ||!raw.citizens.every(p=>pointOK(p)&&safeId(p.id)&&finite(p.facing,-100,100)&&typeof p.phase==='string'&&p.phase.length<32&&finite(p.elapsed,0,1e8)&&finite(p.duration,0,1e8)&&Number.isSafeInteger(p.round)&&p.round>=0&&typeof p.moving==='boolean'&&validRecord(p)&&(p.projectId==null||safeId(p.projectId))&&(p.placeId==null||safeId(p.placeId)))
      ||!Array.isArray(raw.discoveries)||raw.discoveries.length>256||!raw.discoveries.every(s=>safeId(s))
      ||!Array.isArray(raw.ownedPlots)||raw.ownedPlots.length>Object.keys(landPlots).length
      ||!raw.recruits||Object.keys(raw.recruits).length>Object.keys(sectors).length
      ||!raw.crops||Object.keys(raw.crops).length>160
      ||!Object.keys(sectors).every(id=>finite(raw.districts?.[id]?.activity,0,100)&&Number.isSafeInteger(raw.districts[id].level)&&raw.districts[id].level>0))return null;
    const reserveTiers=readReserveTiers(raw.reserveTiers);
    if(!reserveTiers)return null;
    const base=newSettlement();
    const data={...base,time:raw.time,
      districts:Object.fromEntries(Object.keys(sectors).map(id=>[id,{...base.districts[id],activity:raw.districts[id].activity,level:raw.districts[id].level,resource:0}])),
      gold:0,buildings:raw.buildings.map(p=>pick(p,poseKeys)),jobs:raw.jobs.map(j=>({...pick(j,['id','elapsed','duration','upgrade','supplied']),pose:pick(j.pose,poseKeys)})),
      discoveries:raw.discoveries,recruits:raw.recruits,ownedPlots:raw.ownedPlots,reserveTiers,
      trade:raw.trade,crops:raw.crops,cropField:raw.cropField,cow:raw.cow,felledAt:raw.felledAt,
      highlandWorks:raw.highlandWorks,townTrees:raw.townTrees,
      citizens:raw.citizens.map(p=>{
        const record=pick(p,personKeys);
        if(p.restingHome===true&&p.phase==='inside'&&raw.buildings.some(b=>b.id===p.placeId&&isRestHome(b))){
          record.phase='homeRest';
        }
        return record;
      }),
    };
    return {state:decodeSettlement(JSON.stringify(data)),running:raw.running,guest:readArrival(raw.guest,raw.time)};
  }catch{return null;}
}
// Host accepts only these two actions, for its own current roster/sector list.
export function allowedIntent(message,village){
  if(message?.type==='wake-sector'&&typeof message.sector==='string'&&Object.hasOwn(sectors,message.sector))
    return {type:'wake-sector',sector:message.sector};
  if(message?.type==='wake-citizen'&&safeId(message.id)){
    const person=village.people.find(p=>p.id===message.id);
    if(person&&!village.visual(person).hidden)return {type:'wake-citizen',person};
  }
  return null;
}
export function intentLimiter(interval=650){
  let last=-Infinity;
  return now=>{if(now-last<interval)return false;last=now;return true;};
}
export function layoutKey(state){
  return JSON.stringify([state.buildings,state.jobs.map(j=>[j.id,j.pose]),state.recruits,state.ownedPlots,state.discoveries,state.reserveTiers??{}]);
}

// Shared, deterministic guest walk. It is display-only: do not add guests to
// the saved worker roster or accept movement coordinates from a peer.
const walkPlacements=state=>[...state.buildings,...state.jobs.filter(j=>!j.upgrade).map(j=>j.pose)];
export function visitWalkKey(state){
  return JSON.stringify([state.ownedPlots,openReserveLots(state.reserveTiers).map(lot=>lot.id),walkPlacements(state).map(({kind,x,z,angle})=>[kind,x,z,angle])]);
}
export function createVisitWalk(state,arrival){
  // Slightly wider clearance than the regular workers for capes and packs.
  const nav=makeNavigation(walkPlacements(state),state.ownedPlots,.7);
  const nearby=(point,bounds)=>{
    const clear=p=>(!bounds||p.x>=bounds[0]&&p.x<=bounds[1]&&p.z>=bounds[2]&&p.z<=bounds[3])&&nav.clear(p);
    if(clear(point))return point;
    // District badges occasionally sit beside an expanded workshop. Try
    // nearby open points before skipping the stop, rather than scanning town.
    for(const radius of [.5,1,2,3,4,5]){
      for(let i=0;i<8;i++){
        const angle=i*Math.PI/4;
        const p={x:point.x+radius*Math.cos(angle),z:point.z+radius*Math.sin(angle)};
        if(clear(p))return p;
      }
    }
    return null;
  };
  const start=nearby(gateway);
  if(!start)return ()=>null;
  const goals=Object.values(sectors).map(s=>({x:s.badge[0],z:s.badge[1]}));
  const first=arrival.seed%goals.length;
  const plotStops=state.ownedPlots.flatMap(id=>{
    const station=plotWalkStations(nav,id);
    return !station?[]:station.enter?[{...station.enter,through:true},station.view]:[station.view];
  });
  const reserveStops=openReserveLots(state.reserveTiers).map(({site:[x,z],bounds})=>({x,z,bounds}));
  const stops=[...goals.slice(first),...goals.slice(0,first),...plotStops,...reserveStops,start];
  const legs=[];
  let point=start,clock=0;
  const walkingSpeed=2.45;
  for(const target of stops){
    const goal=nearby(target,target.bounds),path=goal&&nav.route(point,goal);
    if(!path)continue;
    let walked=false;
    for(const to of path){
      const d=Math.hypot(to.x-point.x,to.z-point.z);
      if(d<.01)continue;
      const duration=d/walkingSpeed,facing=Math.atan2(to.x-point.x,to.z-point.z);
      legs.push({from:point,to,facing,clock,duration});
      point=to;clock+=duration;walked=true;
    }
    if(walked&&target!==start&&!target.through){
      const duration=1.25,facing=legs.at(-1).facing;
      legs.push({from:point,to:point,facing,clock,duration,pause:true});
      clock+=duration;
    }
  }
  // If the route cannot close, walk back along the same reachable segments
  // instead of teleporting from the last district to the road.
  if(Math.hypot(point.x-start.x,point.z-start.z)>=.01){
    for(const leg of legs.slice().reverse()){
      legs.push({...leg,from:leg.to,to:leg.from,facing:leg.facing+Math.PI,clock});
      clock+=leg.duration;
    }
  }
  return (time,running=true)=>{
    if(!legs.length)return {...start,facing:0,moving:false,cosmetics:arrival.cosmetics};
    const at=Math.max(0,time-arrival.startedAt)%clock;
    const leg=legs.find(({clock,duration})=>at<clock+duration)??legs.at(-1);
    const t=Math.min(1,(at-leg.clock)/leg.duration);
    return {x:leg.from.x+(leg.to.x-leg.from.x)*t,z:leg.from.z+(leg.to.z-leg.from.z)*t,
      facing:leg.facing,moving:running&&!leg.pause,cosmetics:arrival.cosmetics};
  };
}
