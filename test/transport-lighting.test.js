import assert from 'node:assert/strict';
import test from 'node:test';
import {newSettlement,decodeSettlement,settleLesson,stepSettlement} from '../src/settlement/simulation.js';
import {advanceTrade,cartPosition,horsePosition,horseMotion,travelTime,stockMarket,marketCapacity,shipmentValue} from '../src/settlement/trade.js';
import {tuning} from '../src/settlement/definitions.js';
import {placementProblem} from '../src/settlement/layout.js';

const result={score:100,difficulty:'hard'};
function lesson(state,sector,id,random=()=>0){
  state.gold=10000;state.districts[sector].resource=10000;
  return settleLesson(state,{id,sector,activity:'arithmetic-practice'},result,random);
}
function finish(state,job){assert.ok(job?.pose);job.elapsed=job.duration;stepSettlement(state,0);return job.pose;}
function fill(state){while(state.trade.stock.length<marketCapacity(state))assert.ok(stockMarket(state,'timber'));}

test('horse transport changes only future shipments, preserves cargo and settles payment once',()=>{
  const state=newSettlement();
  finish(state,lesson(state,'commerce','weigh',()=>.999));
  assert.equal(lesson(state,'commerce','recruit').type,'recruitment');
  finish(state,lesson(state,'commerce','third'));
  fill(state);advanceTrade(state,.1);
  const old=state.trade.cart;
  assert.equal(travelTime(old),tuning.trade.travelTime);
  assert.equal(lesson(state,'commerce','horse').type,'transport');
  assert.ok(state.trade.horseUnlocked);
  assert.equal(state.trade.cart,old);
  assert.equal(travelTime(old),tuning.trade.travelTime);
  assert.equal(settleLesson(state,{id:'horse',sector:'commerce',activity:'arithmetic-practice'},result,()=>assert.fail('Reroll')),null);
  advanceTrade(state,travelTime(old));
  while(old.phase==='loading')advanceTrade(state,tuning.trade.loadTime);
  const before=state.gold,value=shipmentValue(state,old.cargo);
  advanceTrade(state,travelTime(old));
  assert.equal(state.gold,before+value);
  assert.equal(state.trade.cart,null);
  fill(state);advanceTrade(state,.1);
  const saved=decodeSettlement(JSON.stringify(state)), cart=saved.trade.cart;
  assert.equal(cart.horse,true);
  assert.ok(travelTime(cart)<tuning.trade.travelTime);
  assert.equal(horseMotion(cart,true),'Gallop');
  assert.equal(horseMotion(cart,false),'Idle');
  const pose=cartPosition(cart), horse=horsePosition(pose);
  assert.ok(Math.abs(Math.hypot(horse.x-pose.x,horse.z-pose.z)-2.85)<1e-8);
  advanceTrade(saved,travelTime(cart));
  assert.equal(horseMotion(cart,true),'Idle');
  while(cart.phase==='loading')advanceTrade(saved,tuning.trade.loadTime);
  assert.equal(horseMotion(cart,true),'Walk');
  const balance=saved.gold,earned=shipmentValue(saved,cart.cargo);
  advanceTrade(saved,travelTime(cart));
  assert.equal(saved.gold,balance+earned);
  advanceTrade(saved,travelTime(cart));
  assert.equal(saved.gold,balance+earned);
  assert.equal(saved.trade.cart,null);
  assert.ok(lesson(saved,'commerce','next')?.pose);
});

test('residential lantern is a one-time affordable surprise, with safe movable placement and reload',()=>{
  const state=newSettlement();
  const constructionDraw = () => {
    const rolls = [.999,0,0];
    return () => rolls.shift();
  };
  finish(state,lesson(state,'residential','cottage'));
  assert.equal(lesson(state,'residential','recruit').type,'recruitment');
  finish(state,lesson(state,'residential','blue',constructionDraw()));
  const well=finish(state,lesson(state,'residential','well',constructionDraw()));
  assert.equal(well.kind,'well');
  const lamp=lesson(state,'residential','lamp');
  assert.equal(lamp.pose.kind,'lanternPost');
  const pending=decodeSettlement(JSON.stringify(state));
  const placed=finish(pending,pending.jobs.find(job=>job.id===lamp.id));
  assert.equal(placementProblem(placed,pending.buildings,pending.ownedPlots),'');
  assert.equal(pending.buildings.filter(p=>p.kind==='lanternPost').length,1);
  const restored=decodeSettlement(JSON.stringify(pending));
  assert.deepEqual(restored.buildings,pending.buildings);
  const next=lesson(restored,'residential','next',constructionDraw());
  assert.notEqual(next.pose.kind,'lanternPost');
  assert.equal(settleLesson(restored,{id:'lamp',sector:'residential',activity:'arithmetic-practice'},result,()=>assert.fail('Reroll')),null);
});
