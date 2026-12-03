import {distance,sectors,tuning} from './definitions.js';
import {makeNavigation} from './layout.js';

export const townMoments=Object.freeze({
  fiddler:Object.freeze({window:50,scene:15}),
  star:Object.freeze({window:32,scene:4}),
});
export const owlcrestSky=Object.freeze({x:sectors.education.badge[0],z:sectors.education.badge[1]});
const firstDelay=325, rest=145;
const kindAt=ordinal=> ordinal%2 ? 'star' : 'fiddler';

export function restoreTownMoment(raw,time){
  if(!raw||!Number.isInteger(raw.ordinal)||raw.ordinal<0||raw.ordinal>1e7
    ||!Number.isFinite(raw.nextAt)||raw.nextAt<0||raw.nextAt>time+firstDelay)return null;
  const {ordinal,nextAt,startedAt,invitedAt}=raw;
  if(startedAt==null)return {ordinal,nextAt,startedAt:null,invitedAt:null};
  if(!Number.isFinite(startedAt)||startedAt<nextAt||startedAt>time)return null;
  const {window}=townMoments[kindAt(ordinal)];
  if(invitedAt!=null&&(!Number.isFinite(invitedAt)||invitedAt<startedAt||invitedAt>time||invitedAt>=startedAt+window))return null;
  return {ordinal,nextAt,startedAt,invitedAt:invitedAt??null};
}

export function activeTownMoment(state){
  const active=state.townMoment;
  if(active?.startedAt==null)return null;
  const kind=kindAt(active.ordinal), spec=townMoments[kind];
  const end=active.invitedAt==null?active.startedAt+spec.window:active.invitedAt+spec.scene;
  return state.time<end ? {...active,kind} : null;
}

export function inviteTownMoment(state,kind,startedAt){
  const active=activeTownMoment(state);
  if(!active||active.kind!==kind||active.startedAt!==startedAt||active.invitedAt!=null)return false;
  state.townMoment={...state.townMoment,invitedAt:state.time};
  return true;
}

export function advanceTownMoment(state){
  const previous=state.townMoment;
  if(!previous){
    if(state.santaVisit)state.townMoment={ordinal:0,nextAt:state.time+firstDelay,startedAt:null,invitedAt:null};
    return;
  }
  if(previous.startedAt!=null){
    if(!activeTownMoment(state))state.townMoment={ordinal:previous.ordinal+1,nextAt:state.time+rest,startedAt:null,invitedAt:null};
    return;
  }
  if(state.time<previous.nextAt)return;
  const kind=kindAt(previous.ordinal);
  const phase=(state.time % tuning.dayLength)/tuning.dayLength;
  if(kind==='star'&&(phase<.63||phase>.74))return;
  if(kind==='fiddler'&&phase>.52)return;
  const {window,scene}=townMoments[kind], availableUntil=state.time+window+scene;
  // Preserve the existing Santa/duckling cadence. The new events choose an
  // empty slot, never postpone an existing visit and never stack markers.
  for(const visit of [state.santaVisit,state.ducklingVisit]){
    if(visit&&(visit.startedAt!=null||visit.nextAt<availableUntil))return;
  }
  state.townMoment={...previous,startedAt:state.time};
}

export function fiddlerClearing(state){
  const placements=[...state.buildings,...state.jobs.filter(job=>!job.upgrade).map(job=>job.pose)];
  // Reserve clearance around the short stroll as well as the small dance pair.
  const nav=makeNavigation(placements,state.ownedPlots,2.6);
  for(const [x,z] of [[9.1,6.7],[11.1,7.5],[7,5.8],[14.2,6.5],[18.5,4.5],[22,8.5],[5.15,13.2],[12.2,17],[20,17.5],[23,19]]){
    const a={x:x-.8,z:z-.7},b={x:x+.75,z:z+.75};
    if(nav.lineClear(a,b))return {a,b};
  }
  return null;
}

export function fiddlerPose(path,visit,time){
  if(!path||!visit)return null;
  const {a,b}=path, age=(visit.invitedAt??time)-visit.startedAt;
  const meters=distance(a,b), walking=meters/1.05, spacing=1.4, loop=2*(walking+spacing);
  const t=age%loop, fromA=t<walking+spacing;
  const legTime=fromA?t:t-walking-spacing;
  const moving=visit.invitedAt==null&&legTime<walking;
  const progress=Math.min(1,legTime/walking), amount=fromA?progress:1-progress;
  return {x:a.x+(b.x-a.x)*amount,z:a.z+(b.z-a.z)*amount,moving,
    facing:!moving?.43:Math.atan2(b.x-a.x,b.z-a.z)+(fromA?0:Math.PI)};
}
