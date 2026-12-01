import test from 'node:test';
import assert from 'node:assert/strict';
import { sites } from '../src/forest/map.js';
import { decodeProgress, freshProgress, inventory } from '../src/forest/progression.js';
import { classes, freshGuildKnowledge, guildCost } from '../src/game/classes.js';
import { miniStepOrigin, quizUrl, readMiniStepMessage } from '../src/game/ministep.js';
import { Expedition } from '../src/game/play.js';

test('first class is free, while each guild change requires fresh practice and gold', () => {
  const progress = freshProgress();
  progress.knowledgePoints = 500;
  let saved;
  const game = new Expedition(progress, [], { save: data => { saved = JSON.stringify(data); }, tell() {} });
  assert.equal(game.chooseStartingClass('scout'), true);
  assert.equal(game.chooseStartingClass('mage'), false);
  assert.equal(game.requestClassChange('mage'), false);
  Object.assign(game.player, { x: sites.guild.x, z: sites.guild.z + 3.7 });
  assert.equal(game.requestClassChange('mage'), true);
  const first = progress.classChange;
  assert.equal(freshGuildKnowledge(first), 0);
  assert.equal(game.confirmClassChange(), false);
  const currentPractice = { requestId: first.id, id: 'arithmetic-practice:easy:en', completedAt: first.startedAt + 1, points: 10 };
  assert.equal(game.acceptGuildPractice({ ...currentPractice, completedAt: first.startedAt - 1 }), false);
  assert.equal(game.acceptGuildPractice({ ...currentPractice, requestId: 'older request' }), false);
  assert.equal(game.acceptGuildPractice(currentPractice), true);
  assert.equal(game.acceptGuildPractice(currentPractice), false);
  assert.equal(freshGuildKnowledge(decodeProgress(saved).classChange), 10);
  assert.equal(game.confirmClassChange(), false);
  assert.equal(game.acceptGuildPractice({ ...currentPractice, id: 'word-match:standard:en', points: 6 }), true);
  assert.equal(game.confirmClassChange(), false);
  progress.defeated.push('moss-warden', 'east-scout', 'ridge-scout');
  const goldBefore = inventory(progress).gold;
  assert.equal(game.confirmClassChange(), true);
  assert.equal(game.classId, 'mage');
  assert.equal(game.player.health, classes.mage.health);
  assert.equal(progress.knowledgePoints, 500);
  assert.equal(decodeProgress(saved).classId, 'mage');
  assert.equal(inventory(progress).gold, goldBefore - guildCost.gold);
  assert.equal(game.requestClassChange('guardian'), true);
  assert.equal(freshGuildKnowledge(progress.classChange), 0);
  assert.equal(game.acceptGuildPractice(currentPractice), false);
});

test('MiniSTEP bridge accepts only complete results from the active trusted frame', () => {
  const activity = 'arithmetic-practice';
  const frame = {};
  const data = { channel: 'lumvee-learning-house', type: 'entry-result', completed: true, language: 'en', score: 80, tier: 'hard' };
  const message = { isTrusted: true, origin: miniStepOrigin, source: frame, data };
  assert.equal(new URL(quizUrl(activity)).searchParams.get('entry'), '1');
  assert.deepEqual(readMiniStepMessage(message, frame, activity), { type: 'completion', id: 'arithmetic-practice:hard:en', points: 13 });
  assert.equal(readMiniStepMessage({ ...message, origin: 'https://example.test' }, frame, activity), null);
  assert.equal(readMiniStepMessage({ ...message, isTrusted: false }, frame, activity), null);
  assert.equal(readMiniStepMessage(message, {}, activity), null);
  for (const change of [{ completed: false }, { tier: 'unknown' }, { score: 101 }, { score: null }]) {
    assert.deepEqual(readMiniStepMessage({ ...message, data: { ...data, ...change } }, frame, activity), { type: 'incomplete' });
  }
});

test('each starting class has distinct reach and health without replacing quest progress', () => {
  for (const id of Object.keys(classes)) {
    const progress = freshProgress();
    progress.stage = 3;
    const game = new Expedition(progress, [], { save() {}, tell() {} });
    game.chooseStartingClass(id);
    const sentry = game.enemies[0];
    Object.assign(game.player, { x: sentry.x, z: sentry.z + 4.5, facing: Math.PI });
    game.attack();
    assert.equal(game.player.health, classes[id].health);
    assert.equal(game.stage, 3);
    assert.equal(sentry.health, sentry.stats.health - (id === 'mage' ? classes.mage.kitDamage : 0));
  }
});
