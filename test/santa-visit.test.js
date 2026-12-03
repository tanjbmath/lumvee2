import test from 'node:test';
import assert from 'node:assert/strict';
import {newSettlement,stepSettlement,decodeSettlement} from '../src/settlement/simulation.js';
import {advanceSantaVisit,activeSantaVisit,acceptSantaGift,santaGiftGold} from '../src/settlement/santa-visit.js';
import {createPlayerWalker} from '../src/settlement/avatar-walker.js';
import {makeNavigation} from '../src/settlement/layout.js';
import {publicScene} from '../src/settlement/visit-protocol.js';
import {tuning} from '../src/settlement/definitions.js';

function ready(){
  const state=newSettlement();
  state.lessons.push({id:'first-build',activity:'arithmetic-practice'});
  state.districts.industry.level=2;
  return state;
}
function arrived(){
  const s=ready();advanceSantaVisit(s);
  s.time=s.santaVisit.nextAt;
  advanceSantaVisit(s);return s;
}
test('Santa does not interrupt onboarding and starts on active simulation time after the first upgrade',()=>{
  const s=newSettlement();
  for(let i=0;i<140;i++)stepSettlement(s,1);
  assert.equal(s.santaVisit,null);
  s.lessons.push({id:'test',activity:'arithmetic-practice'});
  advanceSantaVisit(s);assert.equal(s.santaVisit,null);
  s.districts.industry.level=2;advanceSantaVisit(s);
  assert.equal(activeSantaVisit(s),null);
  s.time=s.santaVisit.nextAt;advanceSantaVisit(s);
  assert.ok(activeSantaVisit(s));
});
test('the pouch is credited atomically only once through reload, without affecting visit snapshots',()=>{
  const s=arrived(),id=s.santaVisit.startedAt,before=s.gold;
  assert.equal(acceptSantaGift(s,id-1),null);
  assert.deepEqual(acceptSantaGift(s,id),{gold:santaGiftGold(before)});
  assert.equal(s.gold,before+santaGiftGold(before));
  assert.equal(acceptSantaGift(s,id),null);
  const reopened=decodeSettlement(JSON.stringify(s));
  assert.equal(reopened.gold,s.gold);assert.equal(acceptSantaGift(reopened,id),null);
  const shared=publicScene(reopened,{people:[]},true);
  assert.equal(Object.hasOwn(shared,'santaVisit'),false);
  assert.equal(Object.hasOwn(shared,'gold'),false);
});
test('a missed visit has no cost and a later visit is eligible again',()=>{
  const s=arrived(),old=s.santaVisit.startedAt,before=s.gold;
  s.time=old+111;advanceSantaVisit(s);
  assert.equal(activeSantaVisit(s),null);assert.equal(s.gold,before);
  s.time=s.santaVisit.nextAt;advanceSantaVisit(s);
  assert.notEqual(s.santaVisit.startedAt,old);
  assert.equal(acceptSantaGift(s,old),null);
  assert.deepEqual(acceptSantaGift(s,s.santaVisit.startedAt),{gold:santaGiftGold(s.gold)});
});
test('a gift accepted just before departure still has time to drop',()=>{
  const s=arrived(),start=s.santaVisit.startedAt;
  s.time=start+109;
  assert.deepEqual(acceptSantaGift(s,start),{gold:santaGiftGold(s.gold)});
  s.time=start+110;advanceSantaVisit(s);
  assert.equal(activeSantaVisit(s).claimedAt,start+109);
  s.time=start+114;advanceSantaVisit(s);
  assert.equal(activeSantaVisit(s),null);
});

test('older and malformed visit data preserve save and full treasury is capped',()=>{
  const s=arrived();
  assert.equal(decodeSettlement(JSON.stringify({...s,santaVisit:{nextAt:-1}})).santaVisit,null);
  assert.equal(decodeSettlement(JSON.stringify({...s,santaVisit:undefined})).santaVisit,null);
  s.gold=tuning.goldLimit;
  assert.deepEqual(acceptSantaGift(s,s.santaVisit.startedAt),{full:true});
  assert.equal(s.santaVisit.claimedAt,null);
  s.gold-=5;
  assert.deepEqual(acceptSantaGift(s,s.santaVisit.startedAt),{gold:5});
});
test('custom visitor profile still uses collision-aware shared village routes',()=>{
  const s=ready(),walker=createPlayerWalker(s,{profile:{id:'santa-visitor',x:1.6,z:1.1,avatarKind:'santa'},beforeWalk:0,
    routePlan:[['entertainment','Lantern Green'],['agriculture','Sunmeadow']]});
  const nav=makeNavigation(s.buildings,s.ownedPlots);
  const distinct=new Set();
  for(let i=0;i<550;i++){
    walker.step(.14);
    assert.ok(nav.clear(walker.person));
    distinct.add(walker.person.sector);
  }
  assert.equal(walker.person.avatarKind,'santa');
  assert.ok(distinct.has('entertainment')&&distinct.has('agriculture'));
});

test('Santa sizes the pouch against the treasury at collection, with floor and economy cap',()=>{
  assert.equal(santaGiftGold(0),160);
  assert.equal(santaGiftGold(5_000),200);
  assert.equal(santaGiftGold(17_500),700);
  assert.equal(santaGiftGold(100_000),2_000);
  assert.equal(santaGiftGold(tuning.goldLimit-7),7);
  const s=arrived();
  s.gold=20_000;
  assert.deepEqual(acceptSantaGift(s,s.santaVisit.startedAt),{gold:800});
  assert.equal(s.gold,20_800);
});
