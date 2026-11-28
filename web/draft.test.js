import test from 'node:test';
import assert from 'node:assert/strict';
import { isDay, preview } from './draft.js';

test('post dates must be real days', () => {
  assert.ok(isDay('2026-12-01'));
  assert.ok(!isDay('2026-02-31'));
  assert.ok(!isDay('2026-1-1'));
  assert.ok(!isDay(''));
  assert.ok(!isDay(5));
});

test('preview flattens a Tiptap doc', () => {
  const doc = { type: 'doc', content: [{ type: 'heading', content: [{ type: 'text', text: 'Hook' }] }, { type: 'paragraph', content: [{ type: 'text', text: 'Stop saying um.' }] }] };
  assert.equal(preview(JSON.stringify(doc)), 'Hook Stop saying um.');
  assert.equal(preview('not json'), 'Empty draft');
});
