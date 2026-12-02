import { clamp, sectors, tuning } from './definitions.js';

// These are internal balancing tiers, not a player-facing loot table.
export function developmentTier(sector, kind) {
  const spec = sectors[sector], { developmentTiers, matureTier } = tuning.rewardRarity;
  if (kind === spec.mature) return matureTier;
  return developmentTiers[spec.developments.indexOf(kind)] ?? 0;
}

export function developmentWeights(sector, candidates, result) {
  const { baseWeights, difficultyBoost } = tuning.rewardRarity;
  const accuracy = clamp(result.score / 100,0,1);
  const boost = 1 + difficultyBoost[result.difficulty] * (.25 + .75 * accuracy);
  // For an unchanged eligible pool, increasing the boost increases the
  // relative odds of every higher tier over every lower tier.
  return candidates.map(({kind}) => {
    const tier = developmentTier(sector,kind);
    return baseWeights[tier] * boost ** tier;
  });
}

export function recruitmentChance(result) {
  const [low,high] = tuning.rewardRarity.recruitment[result.difficulty];
  return low + (high-low) * clamp(result.score / 100,0,1);
}
