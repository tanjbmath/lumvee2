// Forest homestead: legacy plots are retained only for migration and initial preview suggestions.
export const territorySite = { name: 'Construction signpost', x: 11, z: 32, range: 4, icon: 'hammer', labelHeight: 2.6 };
export const plots = Array.from({ length: 6 }, (_, id) => ({
  id, x: 16 + (id % 3) * 7, z: 29 + Math.floor(id / 3) * 7,
}));
export const buildings = Object.freeze({
  cottage: { name: 'Cottage', model: 'cabin', size: 4.8, radius: 2.35, wood: 6, stone: 2, unique: true, action: 'Rest at cottage', icon: 'heart', detail: 'Rest and restore health.' },
  workshop: { name: 'Workshop', model: 'bench', size: 2.7, radius: 1.5, wood: 4, stone: 4, unique: true, action: 'Use workshop', icon: 'hammer', detail: 'Craft fences and supply crates.' },
  fence: { name: 'Wooden fence', model: 'fence', size: 3.1, radius: 1.65, wood: 2, stone: 0, requires: 'workshop', detail: 'Decorate your homestead.' },
  crate: { name: 'Supply crate', model: 'crate', size: 1.6, radius: 0.85, wood: 2, stone: 0, requires: 'workshop', detail: 'Decorative supplies.' },
});
export const territoryBounds = Object.freeze({ minX: 12, maxX: 34, minZ: 25.5, maxZ: 40 });
export const buildingLimit = 6;
export const placementGap = 0.8;
// Conservative circular envelope covers any rotation of the actual model.
export const footprintRadius = kind => Math.max(buildings[kind].radius, buildings[kind].size * Math.SQRT1_2);
export function normalizePose(pose) {
  if (!pose || !Number.isFinite(pose.x) || !Number.isFinite(pose.z) || !Number.isFinite(pose.angle)) return null;
  return { x: Math.round(pose.x * 4) / 4, z: Math.round(pose.z * 4) / 4,
    angle: ((Math.round(pose.angle) % 360) + 360) % 360 };
}
export function withinTerritory(pose, kind) {
  const r = footprintRadius(kind), b = territoryBounds;
  return pose.x - r >= b.minX && pose.x + r <= b.maxX && pose.z - r >= b.minZ && pose.z + r <= b.maxZ;
}
export function overlapsPlacement(pose, kind, other) {
  return Math.hypot(pose.x - other.x, pose.z - other.z) < footprintRadius(kind) + footprintRadius(other.kind) + placementGap;
}
export const regrowMs = 30000;
const cap = 1000000;
export function freshTerritory() {
  return { version: 2, earned: { wood: 0, stone: 0 }, cooldowns: {}, placed: [] };
}
export function decodeTerritory(data, resourceIds) {
  if (data == null) return freshTerritory();
  if (![1, 2].includes(data.version) || !Array.isArray(data.placed) || data.placed.length > buildingLimit) throw new Error('Unsupported homestead save');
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
    const pose = normalizePose(data.version === 1 ? { ...plots[item.slot], angle: 0 } : item);
    if (!pose || !withinTerritory(pose, item.kind) || result.placed.some(other => overlapsPlacement(pose, item.kind, other))) {
      throw new Error('Invalid homestead position');
    }
    result.placed.push({ slot: item.slot, kind: item.kind, ...pose });
  }
  if (result.placed.some(item => buildings[item.kind].requires && !result.placed.some(other => other.kind === buildings[item.kind].requires))) throw new Error('Missing homestead prerequisite');
  return result;
}
export function constructionCost(territory, kind) {
  return (territory?.placed ?? []).reduce((total, item) => total + buildings[item.kind][kind], 0);
}
export function canBuild(territory, bag, kind) {
  if (!Object.hasOwn(buildings, kind) || territory.placed.length >= buildingLimit) return false;
  const spec = buildings[kind];
  return bag.wood >= spec.wood && bag.stone >= spec.stone
    && (!spec.unique || !territory.placed.some(item => item.kind === kind))
    && (!spec.requires || territory.placed.some(item => item.kind === spec.requires));
}
export function hasBuilding(territory, kind) {
  return territory.placed.some(item => item.kind === kind);
}
export function placedObjects(territory) {
  return territory.placed.map(({ slot, kind, x, z, angle }) => ({
    ...buildings[kind], x, z, angle, radius: footprintRadius(kind), slot, kind, turn: angle * Math.PI / 180,
  }));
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
  const b = territoryBounds;
  return x >= b.minX - margin && x <= b.maxX + margin && z >= b.minZ - margin && z <= b.maxZ + margin;
}
