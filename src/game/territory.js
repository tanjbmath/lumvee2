// Forest homestead: small, data-driven, fixed plots keep placement accessible on touch.
export const territorySite = { name: 'My homestead', x: 11, z: 32, range: 4, icon: 'hammer', labelHeight: 2.6 };
export const plots = Array.from({ length: 6 }, (_, id) => ({
  id, x: 16 + (id % 3) * 7, z: 29 + Math.floor(id / 3) * 7,
}));
export const buildings = Object.freeze({
  cottage: { name: 'Cottage', model: 'cabin', size: 4.8, radius: 2.35, wood: 6, stone: 2, unique: true, detail: 'Rest and restore health.' },
  workshop: { name: 'Workshop', model: 'bench', size: 2.7, radius: 1.5, wood: 4, stone: 4, unique: true, detail: 'Unlocks fences and supply crates.' },
  fence: { name: 'Wooden fence', model: 'fence', size: 3.1, radius: 1.65, wood: 2, stone: 0, requires: 'workshop', detail: 'Decorate your homestead.' },
  crate: { name: 'Supply crate', model: 'crate', size: 1.6, radius: 0.85, wood: 2, stone: 0, requires: 'workshop', detail: 'Decorative supplies.' },
});
export const regrowMs = 30000;
const cap = 1000000;
export function freshTerritory() {
  return { version: 1, earned: { wood: 0, stone: 0 }, cooldowns: {}, placed: [] };
}
export function decodeTerritory(data, resourceIds) {
  if (data == null) return freshTerritory();
  if (data.version !== 1 || !Array.isArray(data.placed)) throw new Error('Unsupported homestead save');
  const result = freshTerritory();
  for (const kind of ['wood', 'stone']) {
    const n = data.earned?.[kind];
    if (!Number.isSafeInteger(n) || n < 0 || n > cap) throw new Error('Invalid homestead materials');
    result.earned[kind] = n;
  }
  for (const id of resourceIds) {
    const until = data.cooldowns?.[id];
    if (Number.isSafeInteger(until) && until >= 0) result.cooldowns[id] = until;
  }
  for (const item of data.placed) {
    if (!item || !Number.isInteger(item.slot) || !plots[item.slot] || !Object.hasOwn(buildings, item.kind)
      || result.placed.some(other => other.slot === item.slot || (buildings[item.kind].unique && other.kind === item.kind))) {
      throw new Error('Invalid homestead placement');
    }
    result.placed.push({ slot: item.slot, kind: item.kind });
  }
  if (result.placed.some(item => buildings[item.kind].requires && !result.placed.some(other => other.kind === buildings[item.kind].requires))) throw new Error('Missing homestead prerequisite');
  return result;
}
export function constructionCost(territory, kind) {
  return (territory?.placed ?? []).reduce((total, item) => total + buildings[item.kind][kind], 0);
}
export function canBuild(territory, bag, slot, kind) {
  if (!Number.isInteger(slot) || !plots[slot] || !Object.hasOwn(buildings, kind) || territory.placed.some(item => item.slot === slot)) return false;
  const spec = buildings[kind];
  return bag.wood >= spec.wood && bag.stone >= spec.stone
    && (!spec.unique || !territory.placed.some(item => item.kind === kind))
    && (!spec.requires || territory.placed.some(item => item.kind === spec.requires));
}
export function hasBuilding(territory, kind) {
  return territory.placed.some(item => item.kind === kind);
}
export function placedObjects(territory) {
  return territory.placed.map(({ slot, kind }) => ({ ...plots[slot], ...buildings[kind], slot, kind }));
}
export function resourceAvailable(progress, node, now = Date.now()) {
  if (!progress.gathered.includes(node.id)) return true;
  return progress.stage >= 2 && (progress.territory?.cooldowns[node.id] ?? 0) <= now
    && (progress.territory?.earned[node.kind] ?? 0) <= cap - 2;
}
export function gatherResource(progress, node, amount, now = Date.now()) {
  if (!resourceAvailable(progress, node, now)) return false;
  if (!progress.gathered.includes(node.id)) progress.gathered.push(node.id);
  else progress.territory.earned[node.kind] += amount;
  if (progress.stage >= 2) progress.territory.cooldowns[node.id] = now + regrowMs;
  return true;
}
export function inHomestead(x, z, margin = 0) {
  return x >= 12 - margin && x <= 34 + margin && z >= 25.5 - margin && z <= 40 + margin;
}
