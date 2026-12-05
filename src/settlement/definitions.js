import {mountainPlots} from './highlands.js';
import { spaceLandmarks } from './space-landmarks.js';
import { modernDiscoveries } from './modern-discoveries.js';
import { storeLandmarks } from './store-landmarks.js';
import { storeEffectText } from './store-effects.js';

export const sectors = {
  industry: {
    name: 'Timberworks', short: 'Industry', currency: 'Productivity', icon: 'hammer', color: '#f4a263',
    bounds: [-21, -2.2, -26.5, -2.55], badge: [-14, -12],
    plots: [[-6, -12], [-17.5, -6], [-17.4, -13.4], [-7.1, -7.6], [-12, -13.8], [-5.08, -8.4]],
    extraPlots: [[-8,-22.2],[-16.3,-22.6],[-17.3,-15.8]],
    developments: ['sawmill', 'forge', 'mine', 'brassForge'], mature: 'joinery',
  },
  residential: {
    name: 'Hearthside', short: 'Homes', currency: 'Community', icon: 'home', color: '#eac480',
    bounds: [2.2, 26.5, -22.5, -2.55], badge: [9.8, -13.8],
    plots: [[14.6, -12.8], [17.3, -6.3], [4.8, -13.2], [11.7, -5.8], [18, -13.4]],
    extraPlots: [[21.2, -17.8], [10.8, -18.4]],
    developments: ['cottageRed', 'cottageBlue', 'well', 'roseCottage'], mature: 'guestHouse',
  },
  agriculture: {
    name: 'Sunmeadow', short: 'Farms', currency: 'Growth', icon: 'wheat', color: '#c5da84',
    bounds: [-21, -2.2, 2.55, 22.5], badge: [-13, 4],
    plots: [[-5.6, 12.5], [-16.6, 12.9], [-17.7, 6.3], [-10.5, 13.8], [-4.8, 6]],
    extraPlots: [[-15.5, 18.4], [-7.2, 18.5]],
    developments: ['mill', 'secondField', 'farmWell', 'cloverMill'], mature: 'granary',
  },
  entertainment: {
    name: 'Lantern Green', short: 'Recreation', currency: 'Joy', icon: 'music', color: '#e9b0c9',
    bounds: [2.2, 26.5, 2.55, 22.5], badge: [13.5, 4.2],
    plots: [[5.6, 11], [15.5, 12.3], [16.4, 6.8], [7, 5.6], [10.5, 13.7]],
    extraPlots: [[21.3, 14], [11.5, 18.6]],
    developments: ['market', 'festivalTent', 'lodge', 'hearthHall'], mature: 'storyPavilion',
  },
  education: {
    name: 'Owlcrest', short: 'Education & research', currency: 'Knowledge', icon: 'guide', color: '#b6cfef',
    bounds: [2.2, 26.5, -45, -27.2], badge: [12, -33.5], supply: [17, -24.6],
    plots: [[19.5, -35.8], [7, -39.8], [12.4, -42], [22, -41.3]],
    extraPlots: [[10.1, -32.7], [23.1, -30.6]], developments: ['studyTower', 'readingRoom', 'school', 'owlArchive'], mature: 'mapmakersTower',
  },
  commerce: {
    name: 'Coppercross', short: 'Commerce', currency: 'Commerce', icon: 'shop', color: '#f2c486',
    bounds: [31.1, 53.5, -22.5, -2.55], badge: [39.2, -11.3], supply: [40, -1.5],
    plots: [[46.2, -8.5], [46.3, -16.3], [36, -16.7], [50, -13]],
    extraPlots: [[50, -6], [41.4, -19]], developments: ['greenMarket', 'tradersHall', 'tradeStall', 'weighHouse'], mature: 'exchange',
  },
  environment: {
    name: 'Fernbank', short: 'Environment', currency: 'Nature', icon: 'sprout', color: '#a7d7a5',
    bounds: [31.1, 53.5, 2.55, 22.5], badge: [38.8, 7.25], supply: [40, 1.5],
    plots: [[46, 9.3], [38, 17.3], [47.5, 18.1], [34.6, 10.3]],
    extraPlots: [[49.7, 6.4], [48, 13.2]], developments: ['greenWell', 'rangersLodge', 'nursery', 'gardenGate'], mature: 'orchard',
  },
  healthcare: {
    name: 'Willowrest', short: 'Healthcare', currency: 'Care', icon: 'care', color: '#d4d6a7',
    bounds: [2.3, 26.5, 27.4, 45.5], badge: [10.2, 31.9], supply: [1.9, 29.5],
    plots: [[7.7, 37.7], [18.8, 32.4], [19.7, 39.1], [9.3, 42.4]],
    extraPlots: [[22.9, 42.6], [23.3, 34.6]], developments: ['apothecary', 'restGarden', 'careSpring', 'birchInfirmary'], mature: 'recoveryLodge',
  },
};

export const landPlots = {
  ...mountainPlots,
  beach: { name: 'Alder Beach', bounds: [-18,-1,42,51.5], entry: true, kind: 'beachPavilion', icon: 'waves', color: '#f4d599' },
  bridgewood: { name: 'Bridgewood', bounds: [-46,-32,-7,7], entry: true, kind: 'woodlandShelter', icon: 'land', color: '#c8dda7' },
  heronWood: { name: 'Heron Wood', bounds: [-46,-32,-21,-7], kind: 'woodlandShelter', icon: 'land', color: '#c8dda7' },
  birchHollow: { name: 'Birch Hollow', bounds: [-60,-46,-7,7], kind: 'woodlandShelter', icon: 'land', color: '#c8dda7' },
  mossGrove: { name: 'Moss Grove', bounds: [-60,-46,-21,-7], kind: 'woodlandShelter', icon: 'land', color: '#c8dda7' },
  eastgate: { name: 'Eastgate Wood', bounds: [56,70,-7,7], entry: true, kind: 'woodlandShelter', icon: 'land', color: '#c8dda7' },
  fernGlade: { name: 'Fern Glade', bounds: [56,70,7,21], kind: 'woodlandShelter', icon: 'land', color: '#c8dda7' },
  hazelGrove: { name: 'Hazel Grove', bounds: [70,84,-7,7], kind: 'woodlandShelter', icon: 'land', color: '#c8dda7' },
  pineRidge: { name: 'Pine Ridge', bounds: [70,84,7,21], kind: 'woodlandShelter', icon: 'land', color: '#c8dda7' },
};

for (const plot of Object.values(landPlots)) {
  const [left,right,top,bottom] = plot.bounds;
  plot.badge ??= [(left + right) / 2,(top + bottom) / 2];
  if (plot.kind === 'woodlandShelter') plot.buildBounds = [left + 2.1,right - 2.1,top + 2.1,bottom - 2.1];
}
export const buildAreas = { ...sectors, ...landPlots };
export const isPlotShelter = pose => Boolean(pose && landPlots[pose.sector]?.kind === pose.kind);

export const buildings = {
  ...spaceLandmarks,
  ...Object.fromEntries(Object.entries(modernDiscoveries).map(([kind,{sector:_,...spec}])=>[kind,{...spec,model:'projectBase'}])),
  ...Object.fromEntries(Object.entries(storeLandmarks).map(([kind,{name,model,size,width,depth}]) =>
    [kind,{name,model,size,width,depth,style:'fair'}])),
  workshop: { name: 'Woodcutters’ shop', model: 'sawmill', size: 5.7, width: 4.6, depth: 4.2, style: 'work', indoor: true },
  sawmill: { name: 'Alder Sawmill', model: 'sawmill', size: 6.5, width: 5.2, depth: 4.7, style: 'work', indoor: true },
  smithYard: { name: 'Open-air Smithing Yard', model: 'anvil', size: 1.45, width: 3.2, depth: 2.8, style: 'work' },
  forge: { name: 'Flint Forge', model: 'forge', size: 6.1, width: 5.8, depth: 5.7, style: 'work', indoor: true },
  mine: { name: 'Stonegate Mine', model: 'mine', size: 5.6, width: 4.7, depth: 5.5, style: 'work', indoor: true },
  cabin: { name: 'Greenroof Cottage', model: 'cabin', size: 4.8, width: 4.1, depth: 4.3, style: 'frame', indoor: true },
  cottageRed: { name: 'Rowan Cottage', model: 'cottageRed', size: 5.1, width: 3.6, depth: 4.35, style: 'frame', indoor: true },
  cottageBlue: { name: 'Bluebell Cottage', model: 'cottageBlue', size: 5.05, width: 4.3, depth: 4.5, style: 'frame', indoor: true },
  lanternPost: { name: 'Hearthside Lantern', model: 'lanternPost', size: 2.9, width: 1.8, depth: 1.8, style: 'fair' },
  well: { name: 'Wishing Well', model: 'well', size: 2.8, width: 2.55, depth: 2.4, style: 'frame' },
  farmWell: { name: 'Watering Well', model: 'well', size: 2.9, width: 2.6, depth: 2.5, style: 'frame' },
  field: { name: 'Sunmeadow Field', model: 'farmCrop', size: 2.1, width: 7.4, depth: 5.4, style: 'field' },
  pasture: { name: 'Sunmeadow Pasture', model: 'fence', size: 5.8, width: 6.2, depth: 5.6, style: 'fair' },
  secondField: { name: 'Golden Barley Field', model: 'farmCrop', size: 1.65, width: 5.9, depth: 4.45, style: 'field' },
  mill: { name: 'Windwhistle Mill', model: 'mill', size: 7.3, width: 4.3, depth: 4.7, style: 'mill', indoor: true },
  camp: { name: 'Lantern Circle', model: 'tent', size: 4.5, width: 4.1, depth: 4.15, style: 'fair' },
  market: { name: 'Ribbon Games Booth', model: 'tent', size: 4.4, width: 4.8, depth: 4.2, style: 'fair' },
  festivalTent: { name: 'Festival Pavilion', model: 'tent', size: 5.15, width: 4.55, depth: 4.2, style: 'fair' },
  school: { name: 'Owlcrest Schoolhouse', model: 'schoolhouse', size: 5.7, width: 4.15, depth: 4.9, style: 'frame', indoor: true },
  studyTower: { name: 'Stargazers’ Tower', model: 'studyTower', size: 8.1, width: 4.9, depth: 4.7, style: 'frame', indoor: true },
  readingRoom: { name: 'Birch Reading Room', model: 'cottageBlue', size: 5.35, width: 4.55, depth: 4.9, style: 'frame', indoor: true },
  tradeStall: { name: 'Coppercross Market', model: 'tradeStall', size: 5.75, width: 5.75, depth: 4.45, style: 'fair' },
  greenMarket: { name: 'Orchard Market', model: 'greenMarket', size: 5.8, width: 5.8, depth: 4.5, style: 'fair' },
  tradersHall: { name: 'Travellers’ Hall', model: 'inn', size: 6.1, width: 5.3, depth: 5.9, style: 'frame', indoor: true },
  nursery: { name: 'Fernbank Nursery', model: 'tent', size: 4.5, width: 4.5, depth: 4.5, style: 'fair' },
  greenWell: { name: 'Springwell', model: 'greenWell', size: 2.9, width: 2.55, depth: 2.8, style: 'frame' },
  rangersLodge: { name: 'Rangers’ Lodge', model: 'cabin', size: 5.2, width: 4.5, depth: 4.7, style: 'frame', indoor: true },
  joinery: { name: 'Timberworks Joinery', model: 'joinery', size: 5.85, width: 5.0, depth: 4.35, style: 'work', indoor: true },
  guestHouse: { name: 'Honeyroof Guesthouse', model: 'guestHouse', size: 5.4, width: 4.0, depth: 4.65, style: 'frame', indoor: true },
  granary: { name: 'Sunmeadow Granary', model: 'granary', size: 5.9, width: 5.0, depth: 5.7, style: 'frame', indoor: true },
  storyPavilion: { name: 'Storytellers’ Pavilion', model: 'tent', size: 4.8, width: 5.3, depth: 4.9, style: 'fair' },
  mapmakersTower: { name: 'Mapmakers’ Tower', model: 'mapmakersTower', size: 7.2, width: 4.45, depth: 4.45, style: 'frame', indoor: true },
  exchange: { name: 'Coppercross Exchange', model: 'exchange', size: 6.0, width: 5.65, depth: 4.25, style: 'fair' },
  orchard: { name: 'Fernbank Orchard', model: 'treeSmall', size: 3.0, width: 6.2, depth: 5.45, style: 'orchard' },
  lodge: { name: 'Firefly Lodge', model: 'lodge', size: 6.5, width: 5.5, depth: 6, style: 'frame', indoor: true },
  clinic: { name: 'Willowrest Clinic', model: 'clinic', size: 5.65, width: 4.65, depth: 4.95, style: 'frame', indoor: true },
  apothecary: { name: 'Herbalist’s Cottage', model: 'apothecary', size: 4.95, width: 4.3, depth: 4.45, style: 'frame', indoor: true },
  restGarden: { name: 'Willow Rest Garden', model: 'gardenGazebo', size: 4.35, width: 4.65, depth: 4.45, style: 'fair' },
  careSpring: { name: 'Willow Spring', model: 'careSpring', size: 2.85, width: 2.55, depth: 2.4, style: 'frame' },
  recoveryLodge: { name: 'Meadow Recovery Lodge', model: 'recoveryLodge', size: 6.6, width: 4.9, depth: 6.1, style: 'frame', indoor: true },
  brassForge: { name: 'Brassleaf Smithy', model: 'brassForge', size: 6.0, width: 5.7, depth: 5.65, style: 'work', indoor: true },
  roseCottage: { name: 'Rosehip Cottage', model: 'roseCottage', size: 5.15, width: 4.4, depth: 4.5, style: 'frame', indoor: true },
  cloverMill: { name: 'Cloverwind Mill', model: 'cloverMill', size: 7.15, width: 4.4, depth: 4.8, style: 'mill', indoor: true },
  hearthHall: { name: 'Fireside Hall', model: 'hearthHall', size: 6.2, width: 5.2, depth: 5.75, style: 'frame', indoor: true },
  owlArchive: { name: 'Redroof Archive', model: 'owlArchive', size: 7.05, width: 4.65, depth: 4.6, style: 'frame', indoor: true },
  weighHouse: { name: 'Coppercross Weigh House', model: 'weighHouse', size: 5.85, width: 5.6, depth: 5.5, style: 'work', indoor: true },
  gardenGate: { name: 'Fernbank Garden Gate', model: 'gardenGate', size: 4.7, width: 5.0, depth: 2.9, style: 'frame' },
  birchInfirmary: { name: 'Birch Infirmary', model: 'birchInfirmary', size: 5.05, width: 4.55, depth: 4.55, style: 'frame', indoor: true },
  trailStone: { name: 'Trailkeepers’ Waystone', model: 'tent', size: 4.75, width: 5.35, depth: 4.55, style: 'fair' },
  irrigationWheel: { name: 'Sunmeadow Waterwheel', model: 'irrigationWheel', size: 6.1, width: 5.95, depth: 5.95, style: 'frame' },
  moonbellHall: { name: 'Moonbell Hall', model: 'moonbellHall', size: 7.65, width: 6.6, depth: 6.35, style: 'frame' },
  ridgeShelter: { name:'Summit Shelter',model:'tent',size:4.5,width:4.2,depth:4.1,style:'fair',price:220 },
  ridgeStation: { name:'Stonewatch Sorting Yard',model:'mine',size:4.7,width:4.1,depth:2.35,style:'ridgeStation',price:220 },
  ridgeAnnex: { name:'Stonewatch Materials Lab',model:'projectBase',size:4.6,width:3.8,depth:3.9,style:'ridgeAnnex' },
  beachPavilion: { name: 'Beach Pavilion', model: 'tent', size: 5.4, width: 5, depth: 4.85, style: 'fair', price: 220 },
  woodlandShelter: { name: 'Woodland Shelter', model: 'tent', size: 5, width: 4.75, depth: 4.6, style: 'fair', price: 220 },
};

export const goldStore = {
  trailStone: { legacySector:'residential', price:3500, effect:storeEffectText('trailStone') },
  irrigationWheel: { legacySector:'agriculture', price:5000, effect:storeEffectText('irrigationWheel') },
  moonbellHall: { legacySector:'entertainment', price:6000, effect:storeEffectText('moonbellHall') },
  ...Object.fromEntries(Object.entries(storeLandmarks).map(([kind,{price,effect}]) => [kind,{price,effect}])),
};

export const buildingFinishes = [
  { flag:'flagYellow', accent:'flowers', tint:'#fff0b2' },
  { flag:'flagBlue', accent:'bench', tint:'#bddfff' },
  { flag:'flagRed', accent:'barrel', tint:'#ffcdc2' },
  { flag:'flagGreen', accent:'flowers', tint:'#c5efb6' },
  { flag:'banner', accent:'crate', tint:'#e2c3f3' },
  { flag:'flagBlue', accent:'bucket', tint:'#aff7df' },
];

export const startingBuildings = [
  { id: 'shop', kind: 'workshop', sector: 'industry', x: -10.7, z: -8.4, angle: 0.12 },
  { id: 'home-east', kind: 'cabin', sector: 'residential', x: 12.2, z: -7.4, angle: -0.3 },
  { id: 'home-west', kind: 'cottageRed', sector: 'residential', x: 6.6, z: -8.3, angle: -0.12 },
  { id: 'barley', kind: 'field', sector: 'agriculture', x: -11.6, z: 8.9, angle: 0.1 },
  { id: 'green', kind: 'camp', sector: 'entertainment', x: 10.8, z: 8.9, angle: -0.16 },
];

export const expansionBuildings = [
  { id: 'owlcrest-school', kind: 'school', sector: 'education', x: 13.3, z: -34.1, angle: -.15 },
  { id: 'coppercross-market', kind: 'tradeStall', sector: 'commerce', x: 39.4, z: -8.7, angle: .19 },
  { id: 'fernbank-nursery', kind: 'nursery', sector: 'environment', x: 39.3, z: 10.8, angle: -.18 },
];

export const healthClinic = { id: 'willowrest-clinic', kind: 'clinic', sector: 'healthcare', x: 12.6, z: 36.4, angle: .08 };

export const tradeRoad = [[44,.25],[51,-.35],[54,-1.05],[55.6,-4.85],[57.7,-7.1],[70,-7.1],[81,-7.1],[94,-6.4],[104,-6.25]];
export const tradeYard = { x: 44.5, z: -1.15 };
export const freightRail = {
  start:53.5, dock:63.2, exit:109.5, z:-10.55, scale:1.3, carSpacing:3.77,
  platform:{x:58,z:-9.13}, stock:{x:57.55,z:-8.5},
};

export const settlementBounds = { left: -63, right: 86, top: -57.5, bottom: 55 };

const sectorEntries = Object.entries(sectors);

export function sectorAt(x, z, margin = 0) {
  for (const [id,{ bounds }] of sectorEntries) {
    const [left,right,top,bottom] = bounds;
    if (x >= left - margin && x <= right + margin && z >= top - margin && z <= bottom + margin) return id;
  }
  return undefined;
}

export const workSites = {
  chop: { x: -17.25, z: -10, reach: 1.47, radius: 0.92 },
  mine: { x: -15.6, z: -4.0, reach: 1.45, radius: 0.9 },
  fire: { x: 14.4, z: 4.95, radius: 0.85 },
  saplings: { x: 35.5, z: 15, radius: 1.2 },
  tradeCrates: { x: 32.9, z: -4.25, radius: .62 },
};

export const orchardTrees = [[-1.65,-.85],[0,-1.1],[1.65,-.85],[-1.0,1.08],[1.0,1.08]];

export const tuning = {
  dayLength: 150,
  recovery: 100,
  activityRest: 27,
  activityDecay: 1.6,
  passive: 0.43,
  baseGold: 110,
  baseResource: 54,
  goldStep: 28,
  resourceStep: 16,
  scores: { easy: 1, medium: 1.2, hard: 1.45 },
  rewardRarity: {
    // Ordered catalogue slots: two common, one uncommon, one rare; township
    // landmark is also rare, but still requires its existing milestone.
    developmentTiers: [0,0,1,2],
    matureTier: 2,
    baseWeights: [1,.55,.18],
    difficultyBoost: { easy:.7, medium:1.6, hard:3.2 },
    improvementStart: .4,
    improvementChance: .35,
    // Conditional probability of an eligible, one-time recruit.
    recruitment: { easy:[.04,.12], medium:[.09,.26], hard:[.16,.42] },
  },
  construction: { frame: 25, field: 19, mill: 30, fair: 24, work: 26, orchard: 22 },
  plotBuildSeconds: 72,
  baseLandGold: 5000,
  goldLimit: 1_000_000_000,
  trade: {
    minActivity: 18, stockLimit: 24, baseCapacity: 3,
    travelTime: 12, horseTravelTime: 9.6, railTravelTime: 8.1, loadTime: 1.2, maxRateLevel: 14, sourceGrowth: .12,
  },
  healthcare: {
    capacity: 3, grace: 50, recoveryGrace: 75, onset: .0022, productivityRisk: .0017, workloadRisk: .0023,
    protectionPerLevel: 1.15, restSeconds: 19, shortestRest: 6, walkSpeed: .67,
  },
};

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const riverAt = z => -27 + 2.25 * Math.sin(z / 9) + 1.6 * Math.cos(z / 15);
export const riverHalfWidth = z => {
  const mouth=clamp((z-41)/13,0,1);
  return 2.65+Math.cos(z/11)*.47+2.45*mouth*mouth*(3-2*mouth);
};
export const bridgeLane = (x,z) => x >= -29.1 && x <= -21.2 && Math.abs(z - .72) < .92;
export const shoreline = x => 56 + 1.8 * Math.sin(x * .115) + 1.1 * Math.cos(x * .21);
