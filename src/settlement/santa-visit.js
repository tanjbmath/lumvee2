import {tuning} from './definitions.js';

export const santaGiftTuning=Object.freeze({minimum:160, share:.04, maximum:2000});
export function santaGiftGold(treasury){
  const {minimum,share,maximum}=santaGiftTuning;
  const gift=Math.min(maximum,Math.max(minimum,Math.round(treasury*share)));
  return Math.max(0,Math.min(gift,Math.floor(tuning.goldLimit-treasury)));
}
// Retain the old checkpoint span so in-progress Santa visits load unchanged.
const visitDuration=110, checkpointSpan=650;
export const santaGiftSeconds=4;

export function restoreSantaVisit(value,time){
  if(!value || !Number.isFinite(value.nextAt) || value.nextAt<0 || value.nextAt>time+checkpointSpan)return null;
  if(value.startedAt==null)return {nextAt:value.nextAt,startedAt:null,claimedAt:null};
  if(!Number.isFinite(value.startedAt) || value.startedAt<0 || value.startedAt>time
    || value.nextAt!==value.startedAt+checkpointSpan)return null;
  const claimedAt=value.claimedAt;
  if(claimedAt!=null && (!Number.isFinite(claimedAt)||claimedAt<value.startedAt
    || claimedAt>time||claimedAt>=value.startedAt+visitDuration))return null;
  return {nextAt:value.nextAt,startedAt:value.startedAt,claimedAt:claimedAt??null};
}

const departure = visit => Math.max(visit.startedAt+visitDuration,(visit.claimedAt??-Infinity)+santaGiftSeconds);

export function startSantaVisit(state){
  const startedAt=state.time;
  state.santaVisit={nextAt:startedAt+checkpointSpan,startedAt,claimedAt:null};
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
