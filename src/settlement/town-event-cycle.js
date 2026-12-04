import {tuning} from './definitions.js';
import {activeSantaVisit,startSantaVisit} from './santa-visit.js';
import {activeDucklingVisit,startDucklingVisit,ducklingRoute} from './duckling-visit.js';
import {activeTownShow,tryTownShow} from './town-shows.js';
import {activeModernTownEvent,tryModernTownEvent} from './modern-town-events.js';
import {activeTownMoment,inviteTownMoment,startTownMoment,fiddlerClearing} from './town-moments.js';

const kinds=Object.freeze(['santa','duckling','fiddler','star']);
const first=[75,125],later=[150,255];
const maxSerial=8_000_000;
export const fiddlerLeadIn=4;
export const meteorFlights=Object.freeze([3,13,23]);

function mix(value){
  value=Math.imul(value^(value>>>16),0x45d9f3b);
  value=Math.imul(value^(value>>>16),0x45d9f3b);
  return (value^(value>>>16))>>>0;
}
const salt=(seed,cycle)=> mix((seed^Math.imul(cycle+1,0x9e3779b1))>>>0);
const delay=(seed,serial,[min,max])=>min+salt(seed^0xa98d6,serial+13)%(max-min+1);

export function townEventKind(seed,serial){
  const round=Math.floor(serial/kinds.length), shuffle=salt(seed,round);
  const first=shuffle%4, nextFirst=salt(seed,round+1)%4;
  const rest=kinds.filter((_,i)=>i!==first);
  let value=shuffle>>>4;
  for(let i=rest.length-1;i>0;i--){
    const j=value%(i+1);
    [rest[i],rest[j]]=[rest[j],rest[i]];
    value=Math.floor(value/(i+1));
  }
  if(rest[2]===kinds[nextFirst])[rest[2],rest[0]]=[rest[0],rest[2]];
  return [kinds[first],...rest][serial%4];
}

export function restoreTownEventCycle(raw,time){
  if(!raw||!Number.isInteger(raw.seed)||raw.seed<0||raw.seed>0xffffffff
    ||!Number.isInteger(raw.serial)||raw.serial<0||raw.serial>=maxSerial
    ||!Number.isFinite(raw.nextAt)||raw.nextAt<0||raw.nextAt>time+later[1])return null;
  return {seed:raw.seed,serial:raw.serial,nextAt:raw.nextAt};
}

export function advanceTownEventCycle(state,random=Math.random){
  const moment=activeTownMoment(state);
  if(moment?.kind==='fiddler'&&moment.invitedAt==null&&state.time-moment.startedAt>=fiddlerLeadIn)
    inviteTownMoment(state,'fiddler',moment.startedAt);
  const cycle=state.townEventCycle;
  if(!cycle){
    if(!state.lessons.length||!Object.values(state.districts).some(d=>d.level>1))return;
    const seed=Math.floor(random()*2**32)>>>0;
    state.townEventCycle={seed,serial:0,nextAt:state.time+delay(seed,0,first)};
    return;
  }
  // Active legacy encounters finish uninterrupted. No event stacks on them.
  const legacyActive=Boolean(moment||activeSantaVisit(state)||activeDucklingVisit(state));
  if(state.time<cycle.nextAt){
    const gap=delay(cycle.seed,cycle.serial,cycle.serial?later:first);
    tryModernTownEvent(state,cycle,gap,legacyActive||Boolean(activeTownShow(state)));
    tryTownShow(state,cycle,gap,legacyActive||Boolean(activeModernTownEvent(state)));
    return;
  }
  if(legacyActive||activeTownShow(state)||activeModernTownEvent(state))return;
  const {seed,serial}=cycle, next=(serial+1)%maxSerial;
  let kind=townEventKind(seed,serial);
  // If a heavily edited layout has no walkable route, use a sky encounter.
  if((kind==='duckling'&&!ducklingRoute(state))||(kind==='fiddler'&&!fiddlerClearing(state)))kind='star';
  const phase=(state.time % tuning.dayLength)/tuning.dayLength;
  if(kind==='star'&&(phase<.63-1e-7||phase>.74)){
    // Do not recompute layout paths on each frame while waiting for night.
    const start=state.time-state.time%tuning.dayLength;
    const nextNight=start+(phase>.74?1.63:.63)*tuning.dayLength;
    state.townEventCycle={...cycle,nextAt:nextNight};
    return;
  }
  state.townEventCycle={seed,serial:next,nextAt:state.time+delay(seed,next,later)};
  if(kind==='santa')startSantaVisit(state);
  if(kind==='duckling')startDucklingVisit(state);
  if(kind==='fiddler'||kind==='star')startTownMoment(state,kind,Math.floor(serial/4));
}
