import assert from 'node:assert/strict';
import test from 'node:test';
import { industrialEra } from '../src/settlement/building-eras.js';
import { tuning } from '../src/settlement/definitions.js';
import { decodeSettlement, newSettlement } from '../src/settlement/simulation.js';
import { activeTownIncident, incidentChance, stepIncidents, townIncidents } from '../src/settlement/town-incidents.js';
import { advanceTrade, marketCapacity, requestCollection, shipmentValue, travelTime } from '../src/settlement/trade.js';

function tradingTown(level) {
  const state=newSettlement();
  state.districts.commerce.level=state.districts.industry.level=state.districts.agriculture.level=level;
  state.trade.stock=Array(marketCapacity(state)).fill('timber');
  return state;
}

test('early cargo prices are unchanged; mature shipments still grow without exponentially minting Gold',()=>{
  for (let level=1;level<=3;level++) {
    const state=tradingTown(level), goods=['timber','stone','produce'];
    assert.equal(shipmentValue(state,goods),shipmentValue(state,goods,0));
  }
  let previous=0;
  for (let level=1;level<=21;level++) {
    const state=tradingTown(level);
    const payout=shipmentValue(state,state.trade.stock);
    assert.ok(payout>previous);
    if (level>=5) assert.ok(payout < shipmentValue(state,state.trade.stock,0)*.45);
    previous=payout;
  }
});

function finishTrade(state) {
  const cart=state.trade.cart;
  if (cart.phase==='inbound') advanceTrade(state,travelTime(cart));
  while (cart.phase==='loading') advanceTrade(state,tuning.trade.loadTime);
  advanceTrade(state,travelTime(cart));
  advanceTrade(state,travelTime(cart));
}

test('every legacy pending shipment pays its old tariff exactly once after reload; the next shipment uses new rates',()=>{
  for (const phase of ['inbound','loading','outbound']) {
    const state=tradingTown(8);
    state.gold=4321;
    const scheduledCargo=[...state.trade.stock];
    const legacy=shipmentValue(state,scheduledCargo,0);
    const current=shipmentValue(state,scheduledCargo);
    assert.ok(legacy>current);
    assert.equal(requestCollection(state),true);
    const cart=state.trade.cart;
    delete cart.rateVersion;
    if (phase!=='inbound') advanceTrade(state,travelTime(cart));
    if (phase==='loading') advanceTrade(state,tuning.trade.loadTime);
    if (phase==='outbound') while (cart.phase==='loading') advanceTrade(state,tuning.trade.loadTime);
    assert.equal(cart.phase,phase);
    const reloaded=decodeSettlement(JSON.stringify(state));
    assert.equal(reloaded.gold,4321);
    finishTrade(reloaded);
    assert.equal(reloaded.gold,4321+legacy);
    reloaded.trade.stock=[...scheduledCargo];
    assert.equal(requestCollection(reloaded),true);
    const currentReload=decodeSettlement(JSON.stringify(reloaded));
    finishTrade(currentReload);
    assert.equal(currentReload.gold,4321+legacy+current);
  }
});

function misfortune(kind,{level=14,gold=12_000,resource=600,industrial=false}={}) {
  const state=newSettlement(), spec=townIncidents[kind];
  state.time=120;
  state.incidents={nextAt:120,lastKind:null,active:null};
  state.gold=gold;
  Object.assign(state.districts[spec.sector],{level,resource});
  if (industrial) state.buildings.find(site=>site.id===spec.site).era=industrialEra;
  const kinds=Object.keys(townIncidents);
  const roll=kinds.slice(0,kinds.indexOf(kind)).reduce((sum,k)=>sum+incidentChance(state,k),0)+incidentChance(state,kind)/2;
  stepIncidents(state,()=>roll);
  return state;
}

test('mature fire is a bigger Gold sink than a market mishap; water-only and natural recovery stay intact',()=>{
  const fire=misfortune('fire'), accident=misfortune('accident'), drought=misfortune('drought');
  const fireCost=activeTownIncident(fire).active.cost;
  assert.ok(fireCost.gold>=1000);
  assert.ok(fireCost.gold>activeTownIncident(accident).active.cost.gold);
  assert.ok(activeTownIncident(misfortune('fire',{industrial:true})).active.cost.gold>fireCost.gold);
  assert.equal(activeTownIncident(drought).active.cost.gold,0);
  assert.ok(activeTownIncident(drought).active.cost.resource>50);
  const tight=misfortune('fire',{gold:50,resource:10});
  assert.deepEqual(activeTownIncident(tight).active.cost,{gold:17,resource:3});
  const restored=decodeSettlement(JSON.stringify(fire));
  assert.equal(12_000-restored.gold,fireCost.gold);
  assert.deepEqual(activeTownIncident(restored).active.cost,fireCost);
  restored.time+=townIncidents.fire.duration;
  stepIncidents(restored,()=>0);
  assert.equal(activeTownIncident(restored),null);
  assert.equal(restored.gold,fire.gold);
  assert.equal(restored.districts.industry.resource,fire.districts.industry.resource);
});
