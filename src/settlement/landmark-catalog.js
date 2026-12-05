import {goldStore} from './definitions.js';

// Display categories describe the landmark itself, not the perk it grants.
export const landmarkCategories = [
  { id:'artwork', label:'Artwork', icon:'spark',
    kinds:['giantsTea','giantJournal','greatBell','silverStag','squirrelCastle','paradePony','skyFish'] },
  { id:'facilities', label:'Facilities', icon:'hammer',
    kinds:['trailStone','runawayBarrow','enchantedCauldron'] },
  { id:'entertainment', label:'Entertainment', icon:'music',
    kinds:['hayThrone','moonbellHall','dancingHen','stargazingGazebo','jesterCorner','festivalBeacon'] },
  { id:'farming', label:'Farming', icon:'wheat',
    kinds:['irrigationWheel','prizeCarrot','scarecrowCouncil','appleFortress'] },
];

export function groupedLandmarks(catalog = goldStore) {
  return landmarkCategories.map(({kinds,...category}) => ({
    ...category,
    items:kinds.map(kind => [kind,catalog[kind]]).sort(([,a],[,b])=>a.price-b.price),
  }));
}
