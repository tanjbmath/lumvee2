import { goldStore } from './definitions.js';

export const medievalEra = 'medieval';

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
  if (pose.era !== medievalEra || pose.id?.startsWith('store-') || Object.hasOwn(goldStore,pose.kind)
    || !hasMedievalModel(pose.kind)) return null;
  const model = medievalModels[pose.kind];
  return model === 'gardenGazebo' || model === 'stonePath' ? model : `medieval/${model}`;
}
