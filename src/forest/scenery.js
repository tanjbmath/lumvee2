import { bounds, caches, clearings, distance, distanceToPaths, encounters, resourceNodes, riverDistance, sites, snowCover, spawn } from './map.js';

import { inHomestead, territorySite } from '../game/territory.js';

function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

const landmarks = [
  { model: 'inn', ...sites.guild, size: 6.8, turn: 0.18 },
  { model: 'cabin', x: -12.5, z: 23, size: 5.0, turn: 0.56, radius: 2.0 },
  { model: 'cabin', x: 7.2, z: 24, size: 4.8, turn: -0.55, radius: 1.9 },
  { model: 'bench', ...sites.bench, size: 2.4, turn: -0.3 },
  { model: 'wood', x: 0.8, z: 17.5, size: 1.26, turn: -.24, radius: 0.65 },
  { model: 'flame', x: 0.8, z: 17.5, size: 1.15 },
  ...[0.2, 1.45, 2.55, 3.7, 4.8, 5.65].map(turn => ({ model: 'rock', x: 0.8 + Math.cos(turn) * 0.65,
    z: 17.5 + Math.sin(turn) * 0.65, size: 0.44, turn })),
  { model: 'crate', x: -5.3, z: 17.5, size: 0.97, turn: 0.5, radius: 0.36 },
  { model: 'crate', x: 10, z: 17.5, size: 0.8, turn: 0.2, radius: 0.3 },
  { model: 'fence', x: -6, z: 8.4, size: 3.1, turn: -0.28, radius: 0.8 },
  { model: 'fence', x: 6.2, z: 9.4, size: 2.8, turn: 0.22, radius: 0.7 },
  { model: 'pine', x: -12.3, z: 3.3, size: 8, radius: 1.4 },
  { model: 'treeLarge', x: 9.5, z: 2.2, size: 7.8, turn: 0.9, radius: 1.2 },
  { model: 'rockTall', x: -7.8, z: -13.6, size: 4.7, turn: 0.6, radius: 1.5 },
  { model: 'rockTall', x: 34.2, z: 7.4, size: 4.8, turn: 1.7, radius: 1.3 },
  { model: 'rockTall', x: 40.5, z: 0.5, size: 5.8, turn: 0.3, radius: 1.6 },
  { model: 'rock', x: 23.4, z: 6, size: 2.5, turn: -0.3, radius: 0.85 },
  { model: 'rockTall', x: -19, z: 13, size: 4.1, turn: -0.5, radius: 1.25 },
  { model: 'rockTall', x: -17.2, z: -25, size: 4.85, turn: 0.8, radius: 1.2 },
  { model: 'rockTall', x: -12.6, z: -24, size: 3.7, turn: -0.65, radius: 0.9 },
  { model: 'rock', x: -16.2, z: -22.4, size: 2.45, radius: 0.72 },
  { model: 'waystone', ...sites.altar, size: 2.0, turn: 0.25 },
  { model: 'beacon', ...sites.beacon, size: 4.0, turn: 0.25 },
  { model: 'pillar', x: 1.3, z: -74.2, size: 3.3, turn: -.3, radius: 0.45 },
  { model: 'pillar', x: 6.9, z: -74.7, size: 3.65, turn: .4, radius: 0.5 },
  { model: 'banner', x: -6.3, z: 14.5, size: 2.35, turn: -.18 },
  { model: 'mountain', x: -42, z: -83, size: 27.5, turn: -.52, radius: 7.9, sink: 1.15, tint: '#d9e8e8' },
  { model: 'mountain', x: 44, z: -84, size: 29.5, turn: .37, radius: 8.2, sink: 1.6, tint: '#bdd7df' },
  { model: 'mountain', x: -27, z: -97, size: 24, turn: .8, radius: 8.0, sink: 1.4, tint: '#d9e8e8' },
  { model: 'mountain', x: 35, z: -101, size: 29, turn: 1.2, radius: 8.0, sink: 1.3, tint: '#dce8ef' },
  { model: 'rockTall', x: -16, z: -65, size: 5.2, turn: .6, radius: 1.4, tint: '#d0dfdf' },
  { model: 'rockTall', x: 11.5, z: -66, size: 5.8, turn: 1.7, radius: 1.5, tint: '#c0d2e0' },
  { model: 'rockTall', x: 22, z: -83, size: 4.6, turn: 0.4, radius: 1.25, tint: '#d2e1e8' },
  { model: 'rockTall', x: 8.1, z: -92.6, size: 3.5, turn: -.35, radius: .9, tint: '#cadce7' },
  { model: 'fence', x: 2.1, z: -3.7, size: 2.1, turn: Math.PI / 2 },
  { model: 'fence', x: -2.1, z: -3.7, size: 2.1, turn: Math.PI / 2 },
  ...[[-5.7,-1.4],[-7.5,2.8],[-5.0,6.7],[0.7,7.4],[5.5,6.2],[7.7,2.2],[6.3,-2.5],[3.0,-6.7],[-2.0,-7.1]].map(([x,z], index) => ({
    model: index % 3 === 0 ? 'pillar' : 'rockTall', x: 14 + x, z: -39 + z, size: index % 3 === 0 ? 3.7 : 2.8 - index % 4 * 0.19,
    turn: index * 0.6, radius: index % 3 === 0 ? 0.45 : 0.75,
  })),
];

export function scenery() {
  const random = randomSource(21072);
  const objects = [...landmarks];
  const reserved = [spawn, ...Object.values(sites), ...encounters, ...caches, ...resourceNodes];
  const inClearing = (x, z) => clearings.some(([cx, cz, w, d]) => ((x - cx) / w) ** 2 + ((z - cz) / d) ** 2 < 1);
  const forestClusters = [
    [-44, 16, 12, 24, 46], [-25, 29, 19, 13, 36], [-26, -2, 25, 12, 28],
    [35, 25, 19, 18, 39], [18, 22, 13, 18, 32], [18, -1, 14, 12, 24],
    [-39, -33, 18, 22, 72], [-13, -47, 23, 16, 67], [36, -45, 19, 22, 66],
    [1, -36, 11, 10, 25], [-5, -17, 11, 6, 18], [44, -12, 10, 11, 24],
    [-32, -61, 18, 15, 46], [24, -60, 20, 15, 45], [-20, -74, 14, 13, 30], [30, -77, 14, 10, 25],
  ];
  for (const [cx, cz, width, depth, amount] of forestClusters) {
    for (let i = 0; i < amount; i++) {
      const angle = random() * Math.PI * 2;
      const spread = Math.sqrt(random());
      const x = cx + Math.cos(angle) * spread * width;
      const z = cz + Math.sin(angle) * spread * depth;
      const snow = snowCover(x, z);
      if (Math.abs(x) > 55 || z > 47 || z < -86 || riverDistance(x, z) < 1.65 || inClearing(x, z)
        || distanceToPaths(x, z) < 1.75 || reserved.some(site => distance(site, { x, z }) < 3.05)
        || objects.some(site => site.radius && distance(site, { x, z }) < Math.max(2.25, site.radius + 1))) continue;
      const kind = random();
      if (snow > 0.8 && kind < 0.72) continue;
      const model = snow > 0.18 ? 'pine' : kind > 0.64 ? 'pine' : kind > 0.35 ? 'treeLarge' : kind > 0.11 ? 'treeSmall' : 'deadTree';
      const size = ((model === 'treeSmall' ? 4.1 : 5.7) + random() * 2.95) * (1 - snow * 0.22);
      objects.push({ model, x, z, size, turn: random() * 6.28, radius: 0.65 + size * 0.05, tint: snow > 0.3 ? '#b7d5cb' : undefined });
    }
  }
  for (let i = 0; i < 1420; i++) {
    const x = bounds.minX - 4 + random() * 110;
    const z = bounds.minZ - 5 + random() * 148;
    const bank = riverDistance(x, z);
    if (bank < 0.45 || distanceToPaths(x, z) < 0.35 || reserved.some(site => distance(site, { x, z }) < 1.9)
      || landmarks.some(site => site.radius && distance(site, { x, z }) < site.radius + 0.6)) continue;
    const kind = random();
    const snow = snowCover(x, z);
    if (snow > 0.65 && kind < 0.86) continue;
    const model = snow > 0.45 ? 'rock' : kind > 0.80 ? 'bush' : kind > 0.69 ? 'rock' : kind > 0.60 ? 'flowers' : 'grass';
    const size = model === 'rock' ? 0.5 + random() * 1.3 : 0.35 + random() * (model === 'bush' ? 1.3 : 0.85);
    objects.push({ model, x, z, size, turn: random() * 6.28, tint: snow > 0.45 ? '#b8cce0' : undefined });
  }
  // Preserve the authored landmarks and random layout outside the new clearing.
  return [...objects.filter((item, index) => index < landmarks.length || (!inHomestead(item.x, item.z, item.radius ? 2.1 : 0.5) && distance(item, territorySite) > 3.8)),
    { model: 'banner', x: territorySite.x, z: territorySite.z, size: 2.3, turn: 0.25 }];
}
