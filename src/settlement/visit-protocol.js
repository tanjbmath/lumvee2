import { newSettlement, decodeSettlement } from './simulation.js';
import { validRecord } from './citizens.js';
import { buildings, sectors, landPlots, settlementBounds } from './definitions.js';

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
const poseKeys=['id','kind','sector','x','z','angle','level','finish','era'];
const personKeys=['id','x','z','facing','phase','elapsed','duration','round','placeId','projectId','row','resume','careSlot','moving'];
const cowKeys=['x','z','facing','phase','elapsed','round','feedUntil'];
const clone=x=>JSON.parse(JSON.stringify(x));
export function publicScene(state,village,running){
  // Explicit allowlist. Never send the save itself, lesson IDs, gold, resource
  // balances, account identifiers, health timers, or private profile metadata.
  return clone({
    time:state.time,running:!!running,
    districts:Object.fromEntries(Object.keys(sectors).map(id=>[id,pick(state.districts[id],['activity','level'])])),
    buildings:state.buildings.map(p=>pick(p,poseKeys)),
    jobs:state.jobs.map(j=>({...pick(j,['id','elapsed','duration','upgrade']),pose:pick(j.pose,poseKeys)})),
    discoveries:state.discoveries.filter(s=>typeof s==='string'),
    recruits:{...state.recruits},ownedPlots:[...state.ownedPlots],
    trade:{stock:[...state.trade.stock],staffed:state.trade.staffed,horseUnlocked:state.trade.horseUnlocked,
      cart:state.trade.cart?pick(state.trade.cart,['phase','elapsed','capacity','order','cargo','horse','rail']):null},
    crops:state.crops,cropField:state.cropField,cow:state.cow?pick(state.cow,cowKeys):null,felledAt:state.felledAt,
    citizens:village.people.map(p=>Object.fromEntries(personKeys.map(k=>[k,p[k]??null]))),
  });
}
const pointOK=p=>p&&finite(p.x,settlementBounds.left-20,settlementBounds.right+30)&&finite(p.z,settlementBounds.top-20,settlementBounds.bottom+20);
const poseOK=p=>pointOK(p)&&safeId(p.id)&&Object.hasOwn(buildings,p.kind)&&
  (Object.hasOwn(sectors,p.sector)||Object.hasOwn(landPlots,p.sector))&&finite(p.angle,-100,100)&&Number.isSafeInteger(p.level)&&p.level>=1&&p.level<=100000;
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
    const base=newSettlement();
    const data={...base,time:raw.time,
      districts:Object.fromEntries(Object.keys(sectors).map(id=>[id,{...base.districts[id],activity:raw.districts[id].activity,level:raw.districts[id].level,resource:0}])),
      gold:0,buildings:raw.buildings.map(p=>pick(p,poseKeys)),jobs:raw.jobs.map(j=>({...pick(j,['id','elapsed','duration','upgrade']),pose:pick(j.pose,poseKeys)})),
      discoveries:raw.discoveries,recruits:raw.recruits,ownedPlots:raw.ownedPlots,
      trade:raw.trade,crops:raw.crops,cropField:raw.cropField,cow:raw.cow,felledAt:raw.felledAt,
      citizens:raw.citizens.map(p=>pick(p,personKeys)),
    };
    return {state:decodeSettlement(JSON.stringify(data)),running:raw.running};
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
  return JSON.stringify([state.buildings,state.jobs.map(j=>[j.id,j.pose]),state.recruits,state.ownedPlots,state.discoveries]);
}
