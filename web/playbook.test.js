import test from 'node:test';
import assert from 'node:assert/strict';
import { dayOf, phaseOf, outlierRatio, mixFor, TASK_IDS } from './playbook.js';

test('day counter starts at 1 and stays within 1–90', () => {
  const now = new Date(2026, 10, 27);
  assert.equal(dayOf('', now), null);
  assert.equal(dayOf('2026-11-27', now), 1);
  assert.equal(dayOf('2026-11-01', now), 27);
  assert.equal(dayOf('2026-12-10', now), 1);
  assert.equal(dayOf('2026-01-01', now), 90);
  assert.equal(phaseOf(31).days[0], 31);
});

test('tools and task ids', () => {
  assert.equal(outlierRatio(50000, 10000), 5);
  assert.equal(outlierRatio(10, 0), 0);
  assert.deepEqual(mixFor(5), { expert: 3, journey: 2 });
  assert.equal(new Set(TASK_IDS).size, TASK_IDS.length);
  assert.ok(TASK_IDS.every(id => /^[a-z0-9-]+$/.test(id)));
});
