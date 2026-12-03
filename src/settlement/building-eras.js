import { buildings, goldStore } from './definitions.js';

export const medievalEra = 'medieval';
export const industrialEra = 'industrial';
const industrialModels = {
  joinery:'mill', workshop:'depot', sawmill:'depot', forge:'foundry', brassForge:'foundry', mine:'depot',
};
const industrialNames = {
  joinery:'Timberworks Steam Sawmill', workshop:'Timber Dispatch Depot', sawmill:'Alder Timber Works',
  forge:'Flint Foundry', brassForge:'Brassleaf Foundry', mine:'Stonegate Loading Works',
};
export const hasIndustrialModel = kind => Object.hasOwn(industrialModels,kind);
export const buildingName = pose => (pose?.era===industrialEra && industrialNames[pose.kind]) || buildings[pose?.kind]?.name;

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
  if (pose.era === industrialEra && pose.sector === 'industry' && hasIndustrialModel(pose.kind)) {
    return `industrial/${industrialModels[pose.kind]}`;
  }
  if (pose.era !== medievalEra || !hasMedievalModel(pose.kind)) return null;
  const model = medievalModels[pose.kind];
  return model === 'gardenGazebo' || model === 'stonePath' ? model : `medieval/${model}`;
}
