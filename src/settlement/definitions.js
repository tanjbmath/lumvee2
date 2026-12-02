export const sectors = {
  industry: {
    name: 'Timberworks', short: 'Industry', currency: 'Productivity', icon: 'hammer', color: '#f4a263',
    bounds: [-21, -2.2, -16.7, -2.55], badge: [-14, -12],
    plots: [[-6, -12], [-17.5, -6], [-17.4, -13.4], [-7.1, -7.6], [-12, -13.8]],
    developments: ['sawmill', 'forge', 'mine'],
  },
  residential: {
    name: 'Hearthside', short: 'Homes', currency: 'Community', icon: 'home', color: '#eac480',
    bounds: [2.2, 20.5, -16.7, -2.55], badge: [9.8, -13.8],
    plots: [[14.6, -12.8], [17.3, -6.3], [4.8, -13.2], [11.7, -5.8], [18, -13.4]],
    developments: ['cottageRed', 'cottageBlue', 'well'],
  },
  agriculture: {
    name: 'Sunmeadow', short: 'Farms', currency: 'Growth', icon: 'wheat', color: '#c5da84',
    bounds: [-21, -2.2, 2.55, 16.7], badge: [-13, 4],
    plots: [[-5.6, 12.5], [-16.6, 12.9], [-17.7, 6.3], [-10.5, 13.8], [-4.8, 6]],
    developments: ['mill', 'secondField', 'farmWell'],
  },
  entertainment: {
    name: 'Lantern Green', short: 'Recreation', currency: 'Joy', icon: 'music', color: '#e9b0c9',
    bounds: [2.2, 20.5, 2.55, 16.7], badge: [13.5, 4.2],
    plots: [[5.6, 11], [15.5, 12.3], [16.4, 6.8], [7, 5.6], [10.5, 13.7]],
    developments: ['market', 'festivalTent', 'lodge'],
  },
};

export const buildings = {
  workshop: { name: 'Woodcutters’ shop', model: 'sawmill', size: 5.7, width: 4.6, depth: 4.2, style: 'work', indoor: true },
  sawmill: { name: 'Alder Sawmill', model: 'sawmill', size: 6.5, width: 5.2, depth: 4.7, style: 'work', indoor: true },
  forge: { name: 'Flint Forge', model: 'forge', size: 6.1, width: 5.8, depth: 5.7, style: 'work', indoor: true },
  mine: { name: 'Stonegate Mine', model: 'mine', size: 5.6, width: 4.7, depth: 5.5, style: 'work', indoor: true },
  cabin: { name: 'Greenroof Cottage', model: 'cabin', size: 4.8, width: 4.1, depth: 4.3, style: 'frame', indoor: true },
  cottageRed: { name: 'Rowan Cottage', model: 'cottageRed', size: 5.1, width: 3.6, depth: 4.35, style: 'frame', indoor: true },
  cottageBlue: { name: 'Bluebell Cottage', model: 'cottageBlue', size: 5.05, width: 4.3, depth: 4.5, style: 'frame', indoor: true },
  well: { name: 'Wishing Well', model: 'well', size: 2.8, width: 2.55, depth: 2.4, style: 'frame' },
  farmWell: { name: 'Watering Well', model: 'well', size: 2.9, width: 2.6, depth: 2.5, style: 'frame' },
  field: { name: 'Sunmeadow Field', model: 'farmCrop', size: 2.1, width: 7.4, depth: 5.4, style: 'field' },
  secondField: { name: 'Golden Barley Field', model: 'farmCrop', size: 1.65, width: 5.9, depth: 4.45, style: 'field' },
  mill: { name: 'Windwhistle Mill', model: 'mill', size: 7.3, width: 4.3, depth: 4.7, style: 'mill', indoor: true },
  camp: { name: 'Lantern Circle', model: 'tent', size: 4.5, width: 4.1, depth: 4.15, style: 'fair' },
  market: { name: 'Ribbon Market', model: 'market', size: 5.55, width: 4.8, depth: 4.2, style: 'fair' },
  festivalTent: { name: 'Festival Pavilion', model: 'tent', size: 5.15, width: 4.55, depth: 4.2, style: 'fair' },
  lodge: { name: 'Firefly Lodge', model: 'lodge', size: 6.5, width: 5.5, depth: 6, style: 'frame', indoor: true },
};

export const startingBuildings = [
  { id: 'shop', kind: 'workshop', sector: 'industry', x: -10.7, z: -8.4, angle: 0.12 },
  { id: 'home-east', kind: 'cabin', sector: 'residential', x: 12.2, z: -7.4, angle: -0.3 },
  { id: 'home-west', kind: 'cottageRed', sector: 'residential', x: 6.6, z: -8.3, angle: -0.12 },
  { id: 'barley', kind: 'field', sector: 'agriculture', x: -11.6, z: 8.9, angle: 0.1 },
  { id: 'green', kind: 'camp', sector: 'entertainment', x: 10.8, z: 8.9, angle: -0.16 },
];

export const workSites = {
  chop: { x: -17.25, z: -10, reach: 1.72, radius: 0.92 },
  mine: { x: -15.6, z: -4.0, reach: 1.45, radius: 0.9 },
  fire: { x: 14.4, z: 4.95, radius: 0.85 },
};

export const tuning = {
  dayLength: 150,
  recovery: 100,
  activityRest: 18,
  activityDecay: 1.9,
  passive: 0.43,
  baseGold: 44,
  baseResource: 18,
  goldStep: 9,
  resourceStep: 5,
  scores: { easy: 1, medium: 1.2, hard: 1.45 },
  construction: { frame: 25, field: 19, mill: 30, fair: 24, work: 26 },
};

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const sectorAt = (x, z) => Object.keys(sectors).find(id => {
  const [left, right, top, bottom] = sectors[id].bounds;
  return x >= left && x <= right && z >= top && z <= bottom;
});
