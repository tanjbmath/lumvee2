import assert from 'node:assert/strict';
import test from 'node:test';
import { bindVisibleSettlementHeight } from '../src/settlement/visible-viewport.js';

test('settlement follows the visible height at load, on resize and on page restore', () => {
  const viewport = Object.assign(new EventTarget(), { height: 596.8, scale: 1 });
  const browser = Object.assign(new EventTarget(), { visualViewport: viewport });
  const writes = [];
  bindVisibleSettlementHeight({ style: { setProperty: (...args) => writes.push(args) } }, browser);
  assert.deepEqual(writes, [['--visible-settlement-height', '596px']]);

  viewport.height = 535;
  viewport.dispatchEvent(new Event('resize'));
  browser.dispatchEvent(new Event('resize'));
  assert.equal(writes.length, 2);
  assert.equal(writes.at(-1)[1], '535px');

  viewport.height = 602;
  browser.dispatchEvent(new Event('pageshow'));
  assert.equal(writes.at(-1)[1], '602px');

  viewport.scale = 1.25;
  viewport.height = 450;
  viewport.dispatchEvent(new Event('resize'));
  assert.equal(writes.length, 3);
  viewport.scale = 1;
  viewport.height = 0;
  browser.dispatchEvent(new Event('resize'));
  assert.equal(writes.length, 3);
});

test('missing VisualViewport leaves the CSS fallback alone', () => {
  bindVisibleSettlementHeight({ style: { setProperty: () => assert.fail('unexpected style change') } }, {});
});
