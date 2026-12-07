import { guildActivities, quizUrl, readMiniStepMessage } from '../game/ministep.js';

const categories = {
  words: ['word-match', 'word-detective', 'sentence-builder'],
  pictures: ['picture-pal'],
  arithmetic: ['arithmetic-practice'],
};
const ranks = { easy: 'easy', standard: 'easy', 'year-one': 'easy', '1': 'easy', medium: 'medium', hard: 'hard', '2': 'hard' };

export function chooseLesson(category, history, random = Math.random) {
  const eligible = categories[category];
  if (!eligible) throw new Error('Unknown MiniSTEP category');
  const recent = history.filter(entry => eligible.includes(entry.activity)).slice(-2).map(entry => entry.activity);
  const fresh = eligible.filter(activity => !recent.includes(activity));
  const options = fresh.length ? fresh : eligible.filter(activity => activity !== recent.at(-1));
  const pool = options.length ? options : eligible;
  return pool[Math.floor(random() * pool.length)];
}

export function launchLesson(activity) {
  return { title: guildActivities[activity].name, url: quizUrl(activity) };
}

export function lessonMessage(event, frame, activity) {
  const result = readMiniStepMessage(event, frame, activity);
  if (result?.type !== 'completion') return result;
  return { type: 'completion', score: event.data.score, difficulty: ranks[event.data.tier], language: event.data.language };
}
