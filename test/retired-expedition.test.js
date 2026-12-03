import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('the former expedition route redirects without loading the RPG or editing saves', () => {
  const redirect = read('../expedition.html');
  assert.match(redirect, /http-equiv="refresh" content="0; url=\.\/"/);
  assert.match(redirect, /href="\.\/">Continue to Alderbrook/);
  assert.doesNotMatch(redirect, /<script\b|localStorage|sessionStorage/i);
});

test('player-facing guide and recovery no longer offer a route into the expedition', () => {
  for (const path of ['../index.html', '../family.html', '../visit.html', '../src/settlement/main.js']) {
    assert.doesNotMatch(read(path), /expedition\.html|Open (?:the )?Forest Expedition/i, path);
  }
  assert.match(read('../index.html'), /id="load-retry"/);
  assert.match(read('../src/settlement/main.js'), /bind\('load-retry', \(\) => location\.reload\(\)\)/);
});
