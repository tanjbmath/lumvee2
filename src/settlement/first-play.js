import { marketOpen } from './trade.js';

const outdoorRoles = new Set(['chop', 'mine', 'farm']);
const nextPhase = new Map([
  ['work', 'pick'], ['till', 'plant'], ['plant', 'water'], ['water', 'grow'], ['harvest', 'leaveField'],
]);

export function firstPlayStage(state) {
  if (state.lessons.length || state.jobs.length) return null;
  return ['worker', 'quiz'].includes(state.firstPlayGuide) ? state.firstPlayGuide : null;
}

export const isGuideWorker = person => outdoorRoles.has(person?.role);

// Watch actual work, not time spent following the worker on their way there.
export function watchFirstTask() {
  let target, phase, watched = 0;
  return (person, before, seconds) => {
    if (target !== person || phase !== before || !nextPhase.has(before)) watched = 0;
    target = person;
    phase = before;
    if (!isGuideWorker(person) || !nextPhase.has(before)) return false;
    watched += seconds;
    return watched >= .75 && nextPhase.get(before) === person.phase;
  };
}

export function firstReadyDistrict(districts, isReady, preferred) {
  if (preferred && isReady(preferred)) return preferred;
  return districts.find(isReady) ?? null;
}

// The flag exists only in new villages. Keep the lesson as the preferred next
// action; the shipment is an optional bridge, not another tutorial objective.
export function firstShipmentCart(state, readyDistrict) {
  if (readyDistrict || state.firstShipmentGuide !== true || firstPlayStage(state) !== 'quiz') return null;
  const cart = state.trade.cart;
  return cart && !cart.rail && marketOpen(state) ? cart : null;
}

export function finishFirstShipmentGuide(state, previousCart) {
  if (state.firstShipmentGuide === true && previousCart?.phase === 'outbound' && !state.trade.cart) {
    state.firstShipmentGuide = false;
    return true;
  }
  return false;
}
