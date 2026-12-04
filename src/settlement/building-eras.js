import { spaceLandmarks } from './space-landmarks.js';
import { spaceSites } from './space-catalog.js';
import { buildings, expansionBuildings, goldStore, healthClinic, sectors, startingBuildings } from './definitions.js';

import { modernDiscoveries } from './modern-discoveries.js';
import { modernSupport } from './modern-catalog.js';

export const medievalEra = 'medieval';
export const industrialEra = 'industrial';
export const modernEra = 'modern';
export const spaceEra = 'space';
export const isModernOrLater = era => era===modernEra || era===spaceEra;
export const isIndustrialOrLater = era => era===industrialEra || isModernOrLater(era);
export const hasSpaceModel = kind => Object.hasOwn(spaceSites,kind);
export const spaceSite = pose => pose?.era===spaceEra && hasSpaceModel(pose.kind)
  && spaceSites[pose.kind].sector===pose.sector && !pose.id?.startsWith('store-') ? pose.kind : undefined;

// Preserve the original anchor names and use the authored catalogue for supporting sites.
const modernNames = {
  ...Object.fromEntries(Object.entries(modernDiscoveries).map(([kind,{name}])=>[kind,name])),
  ...Object.fromEntries(Object.entries(modernSupport).map(([kind,[name]])=>[kind,name])),
  workshop:'Timberworks Repair Workshop', cabin:'Hearthside Roof Garden Homes',
  field:'Sunmeadow Drip Field', secondField:'Sunmeadow Grow House',
  farmWell:'Sunmeadow Water Station', camp:'Lantern Green Community Stage',
  school:'Owlcrest Lens Lab', tradeStall:'Coppercross Dispatch Market',
  nursery:'Fernbank Rain & Reuse Yard', clinic:'Willowrest Health Centre',
};
export const hasModernModel = kind => Object.hasOwn(modernNames,kind);
const industrialModels = {
  joinery:'mill', workshop:'depot', sawmill:'depot', forge:'foundry', brassForge:'foundry', mine:'depot',
  cabin:'cottage', cottageRed:'rowhouse', cottageBlue:'villa', roseCottage:'gable', guestHouse:'hotel',
  well:'water-tower', farmWell:'water-tower', greenWell:'water-tower', careSpring:'water-tower',
  mill:'grain-mill', cloverMill:'grain-mill', granary:'warehouse',
  lodge:'hotel', hearthHall:'assembly', school:'academy', studyTower:'institute',
  readingRoom:'villa', owlArchive:'academy', mapmakersTower:'institute',
  tradersHall:'hotel', weighHouse:'warehouse', rangersLodge:'cottage',
  clinic:'clinic', apothecary:'storefront', birchInfirmary:'clinic', recoveryLodge:'hotel',
};
const industrialOpenSites = {
  field:'field', secondField:'field', pasture:'pasture', orchard:'orchard', lanternPost:'lamp', smithYard:'smith',
  camp:'bandstand', market:'booth', festivalTent:'bandstand', storyPavilion:'bandstand',
  tradeStall:'market', greenMarket:'market', exchange:'market',
  nursery:'glasshouse', gardenGate:'gate', restGarden:'garden',
};
const industrialNames = {
  joinery:'Timberworks Steam Sawmill', workshop:'Timber Dispatch Depot', sawmill:'Alder Timber Works',
  forge:'Flint Foundry', brassForge:'Brassleaf Foundry', mine:'Stonegate Loading Works',
  cabin:'Greenroof Brick Cottage', cottageRed:'Rowan Terrace', cottageBlue:'Bluebell Villa', roseCottage:'Rosehip Gables',
  well:'Hearthside Waterworks', farmWell:'Sunmeadow Pump Station', greenWell:'Fernbank Pump Station', careSpring:'Willowrest Water Tower',
  mill:'Windwhistle Roller Mill', cloverMill:'Cloverwind Roller Mill', granary:'Sunmeadow Grain Store',
  camp:'Lantern Bandstand', market:'Ribbon Fair Kiosk', festivalTent:'Festival Bandstand', storyPavilion:'Storytellers’ Bandstand',
  school:'Owlcrest Technical School', studyTower:'Owlcrest Survey Institute', mapmakersTower:'Mapmakers’ Survey Institute',
  exchange:'Coppercross Freight Exchange', nursery:'Fernbank Glasshouse', gardenGate:'Fernbank Iron Gate',
  clinic:'Willowrest District Clinic', birchInfirmary:'Birch District Infirmary',
};
export const hasIndustrialModel = kind => Object.hasOwn(industrialModels,kind) || Object.hasOwn(industrialOpenSites,kind);
export const industrialOpenSite = pose => pose.era === industrialEra ? industrialOpenSites[pose.kind] : undefined;
const districtByKind = Object.fromEntries([
  ...Object.entries(modernDiscoveries).map(([kind,{sector}])=>[kind,sector]),
  ...Object.entries(sectors).flatMap(([sector,{developments,mature}])=>[...developments,mature].map(kind=>[kind,sector])),
  ...[...startingBuildings,...expansionBuildings,healthClinic].map(({kind,sector})=>[kind,sector]),
  ['secondField','agriculture'], ['pasture','agriculture'], ['lanternPost','residential'], ['smithYard','industry'],
]);
export const modernSite = pose => pose?.era===modernEra && hasModernModel(pose.kind)
  && districtByKind[pose.kind]===pose.sector && !pose.id?.startsWith('store-') ? pose.kind : undefined;
export const spaceLandmark = pose => pose?.era===spaceEra && Object.hasOwn(spaceLandmarks,pose.kind)
  && spaceLandmarks[pose.kind].sector===pose.sector && !pose.id?.startsWith('store-') ? pose.kind : undefined;
export const modernSiteOrLater = pose => spaceSite(pose) ?? modernSite(pose);
export const buildingName = pose => spaceSites[spaceSite(pose)]?.name || spaceLandmarks[spaceLandmark(pose)]?.name || modernNames[modernSite(pose)]
  || (pose?.era===industrialEra && industrialNames[pose.kind]) || buildings[pose?.kind]?.name;

// The scene model can change while the site's kind, doors and simulation
// footprint stay fixed. Open fields and standalone props keep their own art.
const medievalModels = {
  workshop:'Sawmill', sawmill:'Sawmill', joinery:'Sawmill',
  forge:'Blacksmith', brassForge:'Blacksmith', mine:'stonePath',
  cabin:'House_1', cottageRed:'House_2', cottageBlue:'House_3', roseCottage:'House_4', guestHouse:'Inn',
  well:'Well', farmWell:'Well', greenWell:'Well', careSpring:'Well',
  mill:'Mill', cloverMill:'Mill', granary:'Stable',
  camp:'gardenGazebo', market:'gardenGazebo', festivalTent:'gardenGazebo',
  lodge:'Inn', hearthHall:'House_2', storyPavilion:'gardenGazebo',
  school:'House_2', studyTower:'PointyTower', readingRoom:'House_3',
  owlArchive:'House_4', mapmakersTower:'Bell_Tower',
  tradeStall:'MarketStand_1', greenMarket:'MarketStand_2',
  tradersHall:'Inn', weighHouse:'House_4', exchange:'MarketStand_1',
  nursery:'gardenGazebo', gardenGate:'WallEntranceBricks', rangersLodge:'House_1',
  restGarden:'stonePath', clinic:'House_2', apothecary:'House_3', birchInfirmary:'House_4', recoveryLodge:'Inn',
};

export const hasMedievalModel = kind => Object.hasOwn(medievalModels,kind);
export function eraModel(pose) {
  if (pose.id?.startsWith('store-') || Object.hasOwn(goldStore,pose.kind)) return null;
  if (spaceSite(pose) || spaceLandmark(pose)) return `space/${pose.kind}`;
  const modern = modernSite(pose);
  if (modern) return `modern/${modern}`;
  if (pose.era === industrialEra && hasIndustrialModel(pose.kind) && districtByKind[pose.kind]===pose.sector) {
    return industrialOpenSite(pose) ? 'industrial/open' : `industrial/${industrialModels[pose.kind]}`;
  }
  if (pose.era !== medievalEra || !hasMedievalModel(pose.kind)) return null;
  const model = medievalModels[pose.kind];
  return model === 'gardenGazebo' || model === 'stonePath' ? model : `medieval/${model}`;
}
