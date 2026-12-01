import { caches, districts, encounters, resourceNodes } from './map.js';
import { freshTerritory, decodeTerritory, constructionCost } from '../game/territory.js';
import { decodeClassChange, isClass } from '../game/classes.js';

export const supplies = { wood: 4, stone: 4 };
export const chipGoal = 2;
export const yieldPerNode = 2;

export const journal = [
  { title: 'First Light', detail: 'Talk to Rowan by the campfire.' },
  { title: 'Tools for the Trail', detail: 'Chop trees in Alder Grove for lumber and mine rocks at Flint Ridge for flint. Take both to the camp workbench.' },
  { title: 'Across the Alder', detail: 'Fit the brace at Alder Crossing. Your upgraded gear will help on the far bank.' },
  { title: 'Signs of the Warden', detail: 'Recover rune chips from any two Moss Sentries. Dodge when a sentry raises its weapon.' },
  { title: 'The Moss Warden', detail: 'Follow the upper trail into the ring. Watch for the Warden’s wide sweep and strike while it recovers.' },
  { title: 'Kindle Heartwood', detail: 'Follow Pinebreak Pass into the snowy mountains and carry the seal to Heartwood Beacon.' },
  { title: 'Heartwood Rekindled', detail: 'The beacon is lit. The Eastbank Footbridge is open for the trip home.' },
];

export function freshProgress() {
  return { version: 1, stage: 0, gathered: [], defeated: [], found: [], salvesUsed: 0, explored: [], classId: null, classChange: null, goldSpent: 0, territory: freshTerritory() };
}

export function decodeProgress(raw) {
  if (raw === null) return freshProgress();
  const data = JSON.parse(raw);
  if (data?.version !== 1 || !Number.isInteger(data.stage) || data.stage < 0 || data.stage >= journal.length) {
    throw new Error('Unsupported Forest Epoch save');
  }
  const uniqueIds = (field, allowed) => {
    if (!Array.isArray(field)) throw new Error('Incomplete Forest Epoch save');
    return [...new Set(field.filter(id => allowed.includes(id)))];
  };
  const found = uniqueIds(data.found, caches.map(cache => cache.id));
  const classId = isClass(data.classId) ? data.classId : null;
  return {
    version: 1, stage: data.stage,
    gathered: uniqueIds(data.gathered, resourceNodes.map(node => node.id)),
    defeated: uniqueIds(data.defeated, encounters.map(enemy => enemy.id)),
    found,
    salvesUsed: Number.isInteger(data.salvesUsed) ? Math.min(found.length, Math.max(0, data.salvesUsed)) : 0,
    explored: uniqueIds(data.explored ?? [], districts.map(district => district.name)),
    classId, classChange: classId ? decodeClassChange(data.classChange, classId) : null,
    goldSpent: Number.isSafeInteger(data.goldSpent) ? Math.max(0, data.goldSpent) : 0,
    territory: decodeTerritory(data.territory, resourceNodes.map(node => node.id)),
  };
}

export function inventory(progress) {
  let wood = 0;
  let stone = 0;
  for (const node of resourceNodes) {
    if (!progress.gathered.includes(node.id)) continue;
    if (node.kind === 'wood') wood += yieldPerNode;
    else stone += yieldPerNode;
  }
  const crafted = progress.stage >= 2;
  return {
    wood: Math.max(0, wood - (crafted ? supplies.wood : 0) + (progress.territory?.earned.wood ?? 0) - constructionCost(progress.territory, 'wood')),
    stone: Math.max(0, stone - (crafted ? supplies.stone : 0) + (progress.territory?.earned.stone ?? 0) - constructionCost(progress.territory, 'stone')),
    chips: progress.stage >= 4 ? 0 : collectedChips(progress),
    kit: crafted,
    brace: progress.stage === 2,
    seal: progress.stage === 5,
    salve: progress.found.length - progress.salvesUsed,
    gold: Math.max(0, goldEarned(progress) - progress.goldSpent),
  };
}

function goldEarned(progress) {
  return collectedChips(progress) * 9 + (progress.defeated.includes('moss-warden') ? 26 : 0)
    + progress.found.length * 10 + (progress.stage >= 6 ? 22 : 0);
}

export function collectedChips(progress) {
  return encounters.filter(enemy => enemy.type === 'sentry' && progress.defeated.includes(enemy.id)).length;
}

export function canCraft(progress) {
  const bag = inventory(progress);
  return progress.stage === 1 && bag.wood >= supplies.wood && bag.stone >= supplies.stone;
}
