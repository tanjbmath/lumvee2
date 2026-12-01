export const bounds = { minX: -51, maxX: 51, minZ: -96, maxZ: 41 };
export const spawn = { x: 0, z: 23 };
export const river = {
  center: x => -9 + 2.8 * Math.sin(x * 0.085) + 1.1 * Math.sin(x * 0.19),
  halfWidth: x => 3.5 + 0.65 * Math.cos(x * 0.18),
};

export const sites = {
  rowan: { name: 'Rowan', x: -2, z: 17, icon: 'flag', labelHeight: 2.65 },
  guild: { name: 'Embercamp Guild', x: -9, z: 11.5, icon: 'book', radius: 2.8, range: 4.8, labelHeight: 4.7 },
  bench: { name: 'Camp workbench', x: 9, z: 16, icon: 'hammer', radius: 1.35 },
  bridge: { name: 'Alder Crossing', x: 0, z: -9, icon: 'hammer' },
  standingStone: { name: 'Mossward stones', x: -15, z: -26, icon: 'flag' },
  altar: { name: 'Wayfarer’s rest', x: 3, z: -19, icon: 'heart', radius: 0.8 },
  warden: { name: 'The Moss Warden', x: 14, z: -38, icon: 'sword' },
  beacon: { name: 'Heartwood Beacon', x: 4, z: -73, icon: 'flame', radius: 1.8, labelHeight: 4.35 },
  shortcut: { name: 'Eastbank Footbridge', x: 35, z: river.center(35), icon: 'flag' },
};

export const bridges = [
  { ...sites.bridge, halfWidth: 2.15, stage: 3 },
  { ...sites.shortcut, halfWidth: 1.75, stage: 6 },
];

export const paths = [
  { width: 2.2, points: [[-2, 44], [2, 29], [-0.1, 21], [-2, 15], [1.2, 6], [0, -4], [0, -14], [2, -20], [-3, -26]] },
  { width: 1.2, points: [[-2, 15], [-10, 14], [-18, 18], [-27, 18], [-35, 13], [-40, 5], [-45, 1]] },
  { width: 1.35, points: [[-2, 15], [8, 16], [15, 14], [21, 8], [30, 4], [40, 0], [44, 5]] },
  { width: 1.45, points: [[-3, -26], [-13, -26], [-23, -31], [-28, -41], [-25, -47]] },
  { width: 1.75, points: [[-3, -26], [4, -30], [15, -37], [16, -43], [12, -49], [4, -53], [-4, -59], [-5, -64], [0, -70], [4, -73]] },
  { width: 1.35, points: [[4, -73], [9, -78], [17, -82], [18, -88], [11, -92]] },
  { width: 1.15, points: [[16, -43], [26, -35], [33, -30], [39, -22], [35, -15], [35, -4], [34, 0], [30, 4]] },
];

export const clearings = [
  [-1, 17, 11, 7], [-27, 17, 13, 8], [31, 3, 13, 9], [-15, -27, 9, 7],
  [14, -38, 13, 9], [3, -19, 5, 4], [-27, -44, 7, 6], [36, -24, 9, 7], [-39, 30, 5, 5],
  [-3, -62, 7, 6], [4, -73, 9, 7], [13, -91, 7, 5],
];

export const resourceTypes = Object.freeze({
  wood: { model: 'treeLarge', size: 5.8, radius: 1.05, name: 'Lumber tree', action: 'Chop tree', material: 'lumber', labelHeight: 3.8 },
  stone: { model: 'rockTall', size: 2.8, radius: 1.0, name: 'Flint-bearing rock', action: 'Mine stone', material: 'flint', labelHeight: 2.85 },
});

export const resourceNodes = [
  { id: 'wood-east', kind: 'wood', x: -20, z: 18, turn: 0.8 },
  { id: 'wood-west', kind: 'wood', x: -28, z: 15, turn: -0.6 },
  { id: 'wood-north', kind: 'wood', x: -34, z: 10, turn: 1.7 },
  { id: 'stone-near', kind: 'stone', x: 20, z: 9, turn: 0.9 },
  { id: 'stone-east', kind: 'stone', x: 30, z: 5, turn: -1.7 },
  { id: 'stone-north', kind: 'stone', x: 37, z: 0, turn: 0.25 },
];

export const encounters = [
  { id: 'west-scout', type: 'sentry', x: -13, z: -28 },
  { id: 'ridge-scout', type: 'sentry', x: -26, z: -42 },
  { id: 'east-scout', type: 'sentry', x: 34, z: -28 },
  { id: 'moss-warden', type: 'warden', ...sites.warden },
];

export const caches = [
  { id: 'grove-cache', name: 'Alder Grove cache', x: -39, z: 30 },
  { id: 'ridge-cache', name: 'Quarry cache', x: 43, z: 5 },
  { id: 'ridge-trail-cache', name: 'Mossward cache', x: -25, z: -47 },
  { id: 'snowcap-cache', name: 'Snowcap cache', x: 11, z: -92 },
];

export const districts = [
  { name: 'Embercamp', x: 0, z: 19 },
  { name: 'Alder Grove', x: -28, z: 19 },
  { name: 'Flint Ridge', x: 31, z: 6 },
  { name: 'Mossward', x: -11, z: -28 },
  { name: 'Warden’s Ring', x: 16, z: -36 },
  { name: 'Pinebreak Pass', x: -3, z: -60 },
  { name: 'Heartwood Beacon', x: 4, z: -73 },
  { name: 'Snowcap Lookout', x: 13, z: -91 },
];

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

export function riverDistance(x, z) {
  return Math.abs(z - river.center(x)) - river.halfWidth(x);
}

export function snowCover(x, z) {
  const line = -64 + 2.6 * Math.sin(x * 0.22) + 1.8 * Math.cos(x * 0.071);
  return Math.max(0, Math.min(1, (line - z) / 8));
}

export function groundHeight(x, z) {
  const bank = riverDistance(x, z);
  const edge = Math.max(0, Math.abs(x) - 41) / 11 + Math.max(0, -z - 89, z - 35) / 11;
  const hill = (cx, cz, w, d, h) => h * Math.exp(-(((x - cx) / w) ** 2 + ((z - cz) / d) ** 2));
  const slope = 0.13 * Math.sin(x * 0.28) * Math.cos(z * 0.29)
    + hill(37, 10, 16, 11, 1.2) + hill(8, -52, 22, 10, 1.75)
    + hill(-35, -37, 15, 16, 1.0) + hill(-29, -82, 15, 30, 3.6)
    + hill(35, -85, 18, 31, 3.1) + Math.max(0, -z - 49) * 0.182 + 1.4 * edge ** 1.5;
  if (bank < 0) return Math.max(-1.45, -0.3 + bank * 0.49);
  return -0.3 + Math.min(1, bank / 2.65) * (0.65 + slope);
}

export function bridgeAt(x, z) {
  return bridges.find(bridge => Math.abs(x - bridge.x) < bridge.halfWidth && Math.abs(z - bridge.z) <= river.halfWidth(bridge.x) + 2.45);
}

export function walkingHeight(x, z, stage) {
  const bridge = bridgeAt(x, z);
  if (bridge && stage >= bridge.stage) {
    const bank = Math.abs(z - bridge.z) - river.halfWidth(bridge.x);
    const blend = Math.max(0, Math.min(1, (bank - 1.25) / 1.2));
    return 0.5 + (groundHeight(x, z) - 0.5) * blend;
  }
  return groundHeight(x, z);
}

export function isWalkable(x, z, stage, obstacles, radius = 0.36) {
  if (x < bounds.minX + radius || z < bounds.minZ + radius || x > bounds.maxX - radius || z > bounds.maxZ - radius) return false;
  const bridge = bridgeAt(x, z);
  if (riverDistance(x, z) < radius && (!bridge || stage < bridge.stage || Math.abs(x - bridge.x) > bridge.halfWidth - radius)) return false;
  return !obstacles.some(object => Math.hypot(x - object.x, z - object.z) < object.radius + radius);
}

export function distanceToPaths(x, z) {
  let nearest = Infinity;
  for (const { points, width } of paths) {
    for (let i = 1; i < points.length; i++) {
      const [startX, startZ] = points[i - 1];
      const [endX, endZ] = points[i];
      const dx = endX - startX;
      const dz = endZ - startZ;
      const t = Math.max(0, Math.min(1, ((x - startX) * dx + (z - startZ) * dz) / (dx * dx + dz * dz)));
      nearest = Math.min(nearest, Math.hypot(x - startX - t * dx, z - startZ - t * dz) - width);
    }
  }
  return nearest;
}
