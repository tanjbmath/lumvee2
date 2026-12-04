import { clamp, freightRail, tradeRoad, tradeYard, tuning } from './definitions.js';
import { isIndustrialOrLater } from './building-eras.js';

const rules = tuning.trade;
// The first three levels keep their original rewards. With capacity growing as
// well, continuing to double the rate at every level overwhelms the price curve.
const stableTrade = { version: 1, earlyCommerce: 3, matureRateStep: 1.25, earlySource: 5, matureSourceGrowth: .06 };
export const exportsByRole = { chop: 'timber', joiner: 'timber', mine: 'stone', farm: 'produce' };
const goods = {
  timber: { sector: 'industry', gold: 56 },
  stone: { sector: 'industry', gold: 64 },
  produce: { sector: 'agriculture', gold: 48 },
};

export const newTrade = () => ({ stock: [], cart: null, staffed: true });
export const travelTime = cart => cart.rail ? rules.railTravelTime : cart.horse ? rules.horseTravelTime : rules.travelTime;
export const railServiceOpen = state => state.buildings.some(pose=>pose.id==='coppercross-market' && isIndustrialOrLater(pose.era));
export const freightYard = state => (state.trade.cart ? state.trade.cart.rail : railServiceOpen(state))
  ? freightRail.stock : tradeYard;
export const marketOpen = state => state.trade.staffed && state.districts.commerce.activity >= rules.minActivity;
export const marketCapacity = state => Math.min(rules.stockLimit,rules.baseCapacity + state.districts.commerce.level - 1);
export const marketFull = state => state.trade.stock.length >= marketCapacity(state);
export const marketHasRoom = state => !marketFull(state);
export const collectionReady = state => !state.trade.cart && marketFull(state);

// The cart itself is the durable acknowledgement. A request is idempotent,
// even if the market is temporarily unstaffed; movement still waits for marketOpen.
export function requestCollection(state) {
  if (!collectionReady(state)) return false;
  const transport = railServiceOpen(state) ? {rail:true} : state.trade.horseUnlocked ? {horse:true} : {};
  state.trade.cart = { phase:'inbound',elapsed:0,capacity:marketCapacity(state),order:0,cargo:[],rateVersion:stableTrade.version,...transport };
  return true;
}

const isCargo = (cargo, limit) => Array.isArray(cargo) && cargo.length <= limit
  && cargo.every(item=>typeof item === 'string' && Object.hasOwn(goods,item));
export function validTrade(trade) {
  if (!trade || !isCargo(trade.stock,rules.stockLimit) || (trade.staffed != null && typeof trade.staffed !== 'boolean')) return false;
  if (trade.horseUnlocked != null && typeof trade.horseUnlocked !== 'boolean') return false;
  const { cart } = trade;
  return cart === null || (cart && ['inbound','loading','outbound'].includes(cart.phase)
    && (cart.rateVersion === undefined || cart.rateVersion === stableTrade.version)
    && (cart.horse == null || typeof cart.horse === 'boolean')
    && (cart.rail == null || typeof cart.rail === 'boolean')
    && !(cart.rail && cart.horse)
    && (!cart.horse || trade.horseUnlocked === true)
    && Number.isFinite(cart.elapsed) && cart.elapsed >= 0
    && Number.isSafeInteger(cart.capacity) && cart.capacity >= rules.baseCapacity && cart.capacity <= rules.stockLimit
    && Number.isSafeInteger(cart.order) && cart.order >= 0 && cart.order <= cart.capacity
    && isCargo(cart.cargo,cart.order));
}

export function stockMarket(state,item) {
  if (!Object.hasOwn(goods,item) || !marketHasRoom(state)) return false;
  state.trade.stock.push(item);
  return true;
}

export function shipmentValue(state,cargo,rateVersion=stableTrade.version) {
  const commerce = clamp(state.districts.commerce.level,1,rules.maxRateLevel);
  const legacy = rateVersion !== stableTrade.version;
  const early = Math.min(commerce,stableTrade.earlyCommerce);
  const rate = legacy ? 2 ** (commerce-1) : 2 ** (early-1) + (commerce-early)*stableTrade.matureRateStep;
  const value = cargo.reduce((sum,item) => {
    const { sector,gold } = goods[item];
    const source = Math.min(state.districts[sector].level-1,20);
    const earlySource = Math.min(source,stableTrade.earlySource-1);
    const growth = legacy ? source*rules.sourceGrowth
      : earlySource*rules.sourceGrowth + (source-earlySource)*stableTrade.matureSourceGrowth;
    return sum + gold * (1 + growth);
  },0);
  return Math.round(value * rate);
}

export function advanceTrade(state,dt) {
  if (dt <= 0 || !marketOpen(state)) return;
  const trade = state.trade;
  const { cart, stock } = trade;
  if (!cart) {
    requestCollection(state);
    return;
  }
  cart.elapsed += dt;
  if (cart.phase === 'inbound' && cart.elapsed >= travelTime(cart)) {
    cart.phase = 'loading';
    cart.order = Math.min(stock.length,cart.capacity);
    cart.elapsed = 0;
  } else if (cart.phase === 'loading' && cart.elapsed >= rules.loadTime) {
    if (stock.length && cart.cargo.length < cart.order) cart.cargo.push(stock.shift());
    cart.elapsed -= rules.loadTime;
    if (cart.cargo.length >= cart.order || !stock.length) {
      cart.phase = 'outbound';
      cart.elapsed = 0;
    }
  } else if (cart.phase === 'outbound' && cart.elapsed >= travelTime(cart)) {
    state.gold = Math.min(tuning.goldLimit,state.gold + shipmentValue(state,cart.cargo,cart.rateVersion ?? 0));
    trade.cart = null;
  }
}

export function cartPosition(cart) {
  const dock = 46.4, exit = tradeRoad.at(-1)[0];
  const duration = travelTime(cart);
  const progress = clamp(cart.elapsed / duration,0,1);
  const turning = cart.horse ? 1.65 : .85;
  const outward = clamp((cart.elapsed - turning) / (duration - turning),0,1);
  const x = cart.phase === 'inbound' ? exit + (dock - exit) * progress
    : cart.phase === 'outbound' ? dock + (exit - dock) * outward : dock;
  const i = tradeRoad.findIndex(([end])=>end >= x);
  const [end,endZ] = tradeRoad[Math.max(1,i)], [start,startZ] = tradeRoad[Math.max(0,i - 1)];
  const z = startZ + (endZ - startZ) * (x - start) / (end - start);
  const turn = Math.atan2(end - start,endZ - startZ);
  const heading = cart.phase === 'outbound' ? clamp(1 - cart.elapsed / turning,0,1) : 1;
  const distance = cart.phase === 'outbound' ? exit - dock + x - dock : exit - x;
  return { x,z,angle:turn + Math.PI * heading,distance };
}

export function trainPosition(cart) {
  const {dock,exit,z} = freightRail;
  const progress = clamp(cart.elapsed / travelTime(cart),0,1);
  const ease = progress*progress*(3-2*progress);
  const remaining = cart.phase === 'inbound' ? 1-ease : cart.phase === 'outbound' ? ease : 0;
  return {x:dock+(exit-dock)*remaining,z,angle:Math.PI/2};
}

// Horse and driver ride with the same saved shipment, not independently moving cargo.
export function horsePosition(pose) {
  const offset=2.85;
  return {x:pose.x+Math.sin(pose.angle)*offset,z:pose.z+Math.cos(pose.angle)*offset,angle:pose.angle};
}
export function horseMotion(cart,operating) {
  if(!operating || cart.phase==='loading') return 'Idle';
  return cart.phase==='outbound' && cart.elapsed<1.65 ? 'Walk' : 'Gallop';
}
