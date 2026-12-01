export const classes = Object.freeze({
  scout: { name: 'Scout', model: 'hero', role: 'Fast close-range fighter', detail: 'Quicker steps and dodges. Opens with a knife.',
    health: 95, speed: 6.25, reach: 2.65, startingDamage: 15, kitDamage: 30, attackTime: 0.44, dodgeTime: 0.72, kit: 'Trail axe' },
  guardian: { name: 'Guardian', model: 'guardian', role: 'Sturdy shield bearer', detail: 'More health and heavier hits. Opens with a sword and shield.',
    health: 115, speed: 5.35, reach: 2.95, startingDamage: 20, kitDamage: 36, attackTime: 0.60, dodgeTime: 1.02, kit: 'Tempered sword' },
  mage: { name: 'Mage', model: 'keeper', role: 'Ranged spell caster', detail: 'Casts at a distance. Opens with a staff and has less health.',
    health: 85, speed: 5.6, reach: 5.5, startingDamage: 18, kitDamage: 28, attackTime: 0.67, dodgeTime: 0.88, kit: 'Focused staff' },
});

export const guildCost = { gold: 30, knowledge: 12 };

export function isClass(value) {
  return typeof value === 'string' && Object.hasOwn(classes, value);
}

export function currentClass(progress) {
  return classes[progress.classId ?? 'scout'];
}

export function decodeClassChange(saved, current) {
  if (!saved || !isClass(saved.target) || saved.target === current || typeof saved.id !== 'string'
    || !Number.isSafeInteger(saved.startedAt) || !Array.isArray(saved.completions)) return null;
  const completions = new Map();
  for (const item of saved.completions) {
    if (typeof item?.id === 'string' && Number.isSafeInteger(item.points) && item.points > 0) {
      completions.set(item.id, { id: item.id, points: Math.min(guildCost.knowledge, item.points) });
    }
  }
  return { id: saved.id, startedAt: saved.startedAt, target: saved.target, completions: [...completions.values()] };
}

export function freshGuildKnowledge(request) {
  return request ? Math.min(guildCost.knowledge, request.completions.reduce((sum, item) => sum + item.points, 0)) : 0;
}

// Call only with a completion validated by the MiniSTEP integration for this player and request.
export function creditGuildPractice(request, completion) {
  if (!request || completion.requestId !== request.id || !Number.isSafeInteger(completion.completedAt)
    || completion.completedAt < request.startedAt || typeof completion.id !== 'string' || !completion.id
    || !Number.isSafeInteger(completion.points) || completion.points < 1
    || freshGuildKnowledge(request) >= guildCost.knowledge || request.completions.some(item => item.id === completion.id)) return false;
  request.completions.push({ id: completion.id, points: Math.min(guildCost.knowledge, completion.points) });
  return true;
}
