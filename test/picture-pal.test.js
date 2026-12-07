import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chooseLesson, launchLesson, lessonMessage } from '../src/settlement/lessons.js';
import { miniStepOrigin, readMiniStepMessage } from '../src/game/ministep.js';

test('Picture Pal uses the same live MiniSTEP game and leaves the other rotations intact', () => {
  const activity = chooseLesson('pictures', []);
  const lesson = launchLesson(activity);
  const url = new URL(lesson.url);
  assert.equal(lesson.title, 'Picture Pal');
  assert.equal(url.origin, miniStepOrigin);
  assert.equal(url.pathname, '/assets/picture-pals/index.html');
  assert.equal(url.searchParams.get('embed'), 'lumvee');
  assert.equal(chooseLesson('arithmetic', []), 'arithmetic-practice');
  assert.deepEqual([0, .45, .9].map(n => chooseLesson('words', [], () => n)), ['word-match','word-detective','sentence-builder']);
});
test('Complete Picture Pal rounds carry an Easy project score and reject partial or mismatched results', () => {
  const frame = {};
  const data = { channel:'lumvee-learning-house', type:'entry-result', activity:'picture-pal', language:'ms', tier:'year-one', completed:true, answered:5, score:90 };
  const event = { isTrusted:true, source:frame, origin:miniStepOrigin, data };
  assert.deepEqual(lessonMessage(event, frame, 'picture-pal'), { type:'completion', score:90, difficulty:'easy', language:'ms' });
  assert.equal(readMiniStepMessage(event,frame,'picture-pal').points,4);
  for(const patch of [{answered:4},{activity:'word-match'},{score:49},{score:99},{completed:false},{tier:'hard'}]){
    assert.deepEqual(lessonMessage({...event,data:{...data,...patch}},frame,'picture-pal'), {type:'incomplete'});
  }
  assert.equal(lessonMessage({...event,source:{}},frame,'picture-pal'),null);
});
