import {goldStore} from './definitions.js';
import {landmarkExpansion} from './store-expansion.js';

// Shelf placement follows the model and its real-world purpose, not its bonus:
// sculpture/display, civic amenity, performance venue, or farm structure and equipment.
export const landmarkCategories = [
  { id:'artwork', label:'Artwork', icon:'spark',
    kinds:['giantsTea','hayThrone','prizeCarrot','giantJournal','greatBell','dancingHen','silverStag','squirrelCastle','paradePony','skyFish'] },
  { id:'facilities', label:'Facilities', icon:'home',
    kinds:['trailStone','moonbellHall','stargazingGazebo','enchantedCauldron'] },
  { id:'entertainment', label:'Entertainment', icon:'music',
    kinds:['jesterCorner','festivalBeacon'] },
  { id:'farming', label:'Farming', icon:'wheat',
    kinds:['irrigationWheel','runawayBarrow','scarecrowCouncil','appleFortress'] },
].map(category=>({
  ...category,
  kinds:[...category.kinds,...Object.keys(landmarkExpansion).filter(kind=>landmarkExpansion[kind].category===category.id)],
}));

export function groupedLandmarks(catalog = goldStore) {
  return landmarkCategories.map(({kinds,...category}) => ({
    ...category,
    items:kinds.map(kind => [kind,catalog[kind]]).sort(([,a],[,b])=>a.price-b.price),
  }));
}
