export const miniStepOrigin = 'https://ministep.web.app';

const easy = 1;
const medium = 1.3;
const hard = 1.65;
export const guildActivities = Object.freeze({
  'arithmetic-practice': { name: 'Arithmetic Practice', tiers: { easy, medium, hard } },
  'sentence-builder': { name: 'Sentence Builder', tiers: { '1': easy, '2': medium } },
  'word-match': { name: 'Word Match', tiers: { standard: easy } },
  'word-detective': { name: 'Word Detective', tiers: { easy, medium, hard } },
  'picture-pal': { name: 'Picture Pal', tiers: { 'year-one': 0.5 } },
});

export function quizUrl(activity) {
  if (activity === 'picture-pal') {
    const picturePal = new URL('/assets/picture-pals/index.html', miniStepOrigin);
    picturePal.searchParams.set('embed', 'lumvee');
    return picturePal.href;
  }
  const url = new URL('/lumvee-quiz.html', miniStepOrigin);
  url.searchParams.set('game', activity);
  url.searchParams.set('entry', '1');
  return url.href;
}

export function readMiniStepMessage(event, frame, activity) {
  if (!event.isTrusted || event.origin !== miniStepOrigin || event.source !== frame || event.data?.channel !== 'lumvee-learning-house') return null;
  const result = event.data;
  if (result.type === 'ready' || result.type === 'close') return { type: result.type };
  if (!Object.hasOwn(guildActivities, activity) || result.type !== 'entry-result') return null;
  const { tiers } = guildActivities[activity];
  if (result.completed !== true || !Number.isFinite(result.score) || result.score < 0 || result.score > 100
    || !['en', 'ms', 'zh'].includes(result.language) || typeof result.tier !== 'string' || !Object.hasOwn(tiers, result.tier)) {
    return { type: 'incomplete' };
  }
  if (activity === 'picture-pal' && (result.activity !== activity || result.answered !== 5 ||
    !Number.isInteger(result.score) || result.score < 50 || result.score % 10 !== 0)) return { type: 'incomplete' };
  return { type: 'completion', id: `${activity}:${result.tier}:${result.language}`, points: Math.floor(result.score / 10 * tiers[result.tier]) };
}
