import { clamp, tradeRoad, tuning } from './definitions.js';

const rules = tuning.trade;
export const exportsByRole = { chop: 'timber', joiner: 'timber', mine: 'stone', farm: 'produce' };
const goods = {
  timber: { sector: 'industry', gold: 56 },
  stone: { sector: 'industry', gold: 64 },
  produce: { sector: 'agriculture', gold: 48 },
};

export const newTrade = () => ({ stock: [], cart: null, staffed: true });
export const marketOpen = state => state.trade.staffed && state.districts.commerce.activity >= rules.minActivity;
export const marketCapacity = state => Math.min(rules.stockLimit,rules.baseCapacity + state.districts.commerce.level - 1);
export const marketFull = state => state.trade.stock.length >= marketCapacity(state);
export const marketHasRoom = state => !marketFull(state);

const isCargo = (cargo, limit) => Array.isArray(cargo) && cargo.length <= limit
  && cargo.every(item=>typeof item === 'string' && Object.hasOwn(goods,item));
export function validTrade(trade) {
  if (!trade || !isCargo(trade.stock,rules.stockLimit) || (trade.staffed != null && typeof trade.staffed !== 'boolean')) return false;
  const { cart } = trade;
  return cart === null || (cart && ['inbound','loading','outbound'].includes(cart.phase)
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

export function shipmentValue(state,cargo) {
  const rate = 2 ** (clamp(state.districts.commerce.level,1,rules.maxRateLevel) - 1);
  const value = cargo.reduce((sum,item) => {
    const { sector,gold } = goods[item];
    return sum + gold * (1 + rules.sourceGrowth * Math.min(state.districts[sector].level - 1,20));
  },0);
  return Math.round(value * rate);
}

export function advanceTrade(state,dt) {
  if (dt <= 0 || !marketOpen(state)) return;
  const trade = state.trade;
  const { cart, stock } = trade;
  if (!cart) {
    if (marketFull(state)) {
      const capacity = marketCapacity(state);
      trade.cart = { phase:'inbound',elapsed:0,capacity,order:0,cargo:[] };
    }
    return;
  }
  cart.elapsed += dt;
  if (cart.phase === 'inbound' && cart.elapsed >= rules.travelTime) {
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
  } else if (cart.phase === 'outbound' && cart.elapsed >= rules.travelTime) {
    state.gold = Math.min(tuning.goldLimit,state.gold + shipmentValue(state,cart.cargo));
    trade.cart = null;
  }
}

export function cartPosition(cart) {
  const dock = 46.4, exit = tradeRoad.at(-1)[0];
  const progress = clamp(cart.elapsed / rules.travelTime,0,1);
  const turning = .85;
  const outward = clamp((cart.elapsed - turning) / (rules.travelTime - turning),0,1);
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
