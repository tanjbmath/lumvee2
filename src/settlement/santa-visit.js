import {tuning} from './definitions.js';

export const santaGiftTuning=Object.freeze({minimum:160, share:.04, maximum:2000});
export function santaGiftGold(treasury){
  const {minimum,share,maximum}=santaGiftTuning;
  const gift=Math.min(maximum,Math.max(minimum,Math.round(treasury*share)));
  return Math.max(0,Math.min(gift,Math.floor(tuning.goldLimit-treasury)));
}
const firstDelay=60, visitDuration=110, repeatDelay=9*60;
export const santaGiftSeconds=4;

export function restoreSantaVisit(value,time){
  if(!value || !Number.isFinite(value.nextAt) || value.nextAt<0 || value.nextAt>time+repeatDelay+visitDuration)return null;
  if(value.startedAt==null)return {nextAt:value.nextAt,startedAt:null,claimedAt:null};
  if(!Number.isFinite(value.startedAt) || value.startedAt<0 || value.startedAt>time
    || value.nextAt!==value.startedAt+visitDuration+repeatDelay)return null;
  const claimedAt=value.claimedAt;
  if(claimedAt!=null && (!Number.isFinite(claimedAt)||claimedAt<value.startedAt
    || claimedAt>time||claimedAt>=value.startedAt+visitDuration))return null;
  return {nextAt:value.nextAt,startedAt:value.startedAt,claimedAt:claimedAt??null};
}

const departure = visit => Math.max(visit.startedAt+visitDuration,(visit.claimedAt??-Infinity)+santaGiftSeconds);

export function advanceSantaVisit(state){
  if(!state.santaVisit){
    // Do not interrupt the starter loop or replace the first shipment.
    if(state.lessons.length===0 || !Object.values(state.districts).some(d=>d.level>1))return;
    state.santaVisit={nextAt:state.time+firstDelay,startedAt:null,claimedAt:null};
    return;
  }
  const event=state.santaVisit;
  if(event.startedAt!==null){
    if(state.time>=departure(event)){
      state.santaVisit={nextAt:event.nextAt,startedAt:null,claimedAt:null};
    }
  }else if(state.time>=event.nextAt){
    const startedAt=state.time;
    state.santaVisit={nextAt:startedAt+visitDuration+repeatDelay,startedAt,claimedAt:null};
  }
}

export function activeSantaVisit(state){
  const visit=state.santaVisit;
  return visit?.startedAt!=null && state.time < departure(visit) ? visit : null;
}

export function acceptSantaGift(state,startedAt){
  const visit=activeSantaVisit(state);
  if(!visit || visit.startedAt!==startedAt || visit.claimedAt!==null)return null;
  const gold=santaGiftGold(state.gold);
  if(!gold)return {full:true};
  state.santaVisit={...visit,claimedAt:state.time};
  state.gold+=gold;
  return {gold};
}
