import {landmarkExpansion} from './store-expansion.js';

// Placed landmarks give bounded village-wide perks; none directly award Gold
// or sector currency. The catalog has a strictly higher
// standalone perk budget (sum of percentage points) at each step. This is
// a tuning guide across categories, not a claim that every pricier landmark
// is better for every village. Preserve the original Waystone and Waterwheel.
export const storePerks = {
  trailStone: { walking:8 },
  giantsTea: { clinicRest:8, stress:4 },
  irrigationWheel: { crops:20 },
  runawayBarrow: { construction:21 },
  hayThrone: { clinicRest:14, stress:8 },
  moonbellHall: { stress:23 },
  prizeCarrot: { crops:24 },
  giantJournal: { construction:25 },
  greatBell: { stress:26 },
  dancingHen: { stress:27 },
  stargazingGazebo: { stress:23, clinicRest:8 },
  jesterCorner: { stress:26, clinicRest:12 },
  scarecrowCouncil: { crops:18, construction:21 },
  enchantedCauldron: { clinicRest:25, illness:15 },
  appleFortress: { construction:22, crops:19 },
  festivalBeacon: { construction:25, stress:18 },
  silverStag: { illness:22, stress:24 },
  squirrelCastle: { construction:30, clinicRest:20 },
  paradePony: { walking:20, construction:31 },
  skyFish: { crops:26, illness:30 },
  ...Object.fromEntries(Object.entries(landmarkExpansion).map(([kind,{perks}])=>[kind,perks])),
};

export const storePerkCaps = {
  walking:22, crops:35, construction:32, stress:35, clinicRest:30, illness:35,
};

const effectLabel = {
  walking: n => `Citizens walk ${n}% faster outdoors`,
  crops: n => `Crops grow and regrow ${n}% faster`,
  construction: n => `Construction progresses ${n}% faster`,
  stress: n => `Busy workplaces cause ${n}% less stress`,
  clinicRest: n => `Clinic recovery time is ${n}% shorter`,
  illness: n => `Citizens are ${n}% less likely to fall ill`,
};

export const storeEffectText = kind => Object.entries(storePerks[kind])
  .map(([effect,amount]) => effectLabel[effect](amount) + '.').join(' ');

export function placedStorePerks(buildings) {
  const result = { walking:0, crops:0, construction:0, stress:0, clinicRest:0, illness:0 };
  let counted;
  for (const pose of buildings) {
    if (!Object.hasOwn(storePerks,pose.kind) || pose.id !== `store-${pose.kind}` || counted?.has(pose.kind)) continue;
    (counted ??= new Set()).add(pose.kind);
    for (const [effect, amount] of Object.entries(storePerks[pose.kind])) {
      // Every additional landmark gives its fraction of the remaining
      // headroom, so the bonus is order-independent and never hits the cap.
      const cap = storePerkCaps[effect], active = result[effect];
      result[effect] = active === 0 ? amount : active + amount * (1 - active / cap);
    }
  }
  return result;
}
