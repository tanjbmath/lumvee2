import { buildings } from './definitions.js';

// One additional worker per district in the initial implementation. A completed,
// compatible workplace is required; no extra worker shares the original mining/tree station.
export const recruitSpecs = {
  industry: { name:'Aster', occupation:'Artisan', task:'Crafting goods', kinds:['sawmill','forge','mine','brassForge'], model:'guardian', tint:'#f1c391' },
  agriculture: { name:'Sorrel', occupation:'Farmer', task:'Growing crops', kinds:['secondField'], model:'keeper', tint:'#d4e9a4' },
  residential: { name:'Robin', occupation:'Housekeeper', task:'Looking after the household', kinds:['cottageRed','cottageBlue','roseCottage','guestHouse'], model:'hero', tint:'#efd4c3' },
  entertainment: { name:'Sunny', occupation:'Entertainer', task:'Preparing performances', kinds:['lodge','hearthHall'], model:'keeper', tint:'#efc5ed' },
  education: { name:'Ivy', occupation:'Researcher', task:'Studying and researching', kinds:['studyTower','readingRoom','school','owlArchive','mapmakersTower'], model:'hero', tint:'#bfdcf3' },
  commerce: { name:'Reed', occupation:'Merchant', task:'Preparing merchandise', kinds:['tradersHall','weighHouse'], model:'guardian', tint:'#f0d5a2' },
  environment: { name:'Willow', occupation:'Ranger', task:'Preparing conservation supplies', kinds:['rangersLodge'], model:'hero', tint:'#c4e7bd' },
  healthcare: { name:'Rue', occupation:'Herbalist', task:'Preparing remedies', kinds:['apothecary','birchInfirmary','recoveryLodge'], model:'keeper', tint:'#e1edbf' },
};
export function recruitSite(state, sector) {
  const spec = recruitSpecs[sector];
  if (!spec || state.recruits?.[sector]) return null;
  return state.buildings.find(pose => pose.sector === sector && pose.id.startsWith('building-')
    && spec.kinds.includes(pose.kind) && (sector === 'agriculture' || buildings[pose.kind].indoor)) ?? null;
}
export function validRecruits(state, recruits) {
  return recruits && typeof recruits === 'object' && !Array.isArray(recruits)
    && Object.entries(recruits).every(([sector,id]) => {
      const spec = Object.hasOwn(recruitSpecs,sector) && recruitSpecs[sector];
      return spec && typeof id === 'string' && state.buildings.some(pose => pose.id === id
        && pose.id.startsWith('building-') && pose.sector === sector && spec.kinds.includes(pose.kind)
        && (sector === 'agriculture' || buildings[pose.kind].indoor));
    });
}
