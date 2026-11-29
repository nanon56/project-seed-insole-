import { test } from 'node:test';
import assert from 'node:assert/strict';
import { movementScore, zoneOf, lowestPart } from './score.js';

const goals = { steps: 7000, activeMin: 45 };

test('perfect day scores 100 and is green', () => {
  const s = movementScore({ steps: 9000, activeMin: 60, evenness: 100, leftShare: 50, posture: 100 }, goals);
  assert.equal(s.total, 100);
  assert.equal(zoneOf(s.total), 'green');
});

test('missing balance (one insole offline) is re-weighted, not zeroed', () => {
  const s = movementScore({ steps: 7000, activeMin: 45, evenness: 80, leftShare: null, posture: 80 }, goals);
  assert.equal(s.parts.balance, null);
  assert.equal(s.total, Math.round((100 * 0.35 + 80 * 0.25 + 80 * 0.2) / 0.8));
});

test('lowest part drives the suggestion', () => {
  const s = movementScore({ steps: 5840, activeMin: 52, evenness: 78, leftShare: 51, posture: 68 }, goals);
  assert.equal(lowestPart(s.parts), 'posture');
  assert.equal(zoneOf(49), 'boost');
  assert.equal(zoneOf(60), 'building');
});
