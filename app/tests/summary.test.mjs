// Run: node --test app/tests
import test from 'node:test';
import assert from 'node:assert/strict';
import { weekOf, summarize, change, changeWords, withCompleted, between, balanceWords } from '../src/lib/summary.js';
import { makeDay } from '../src/data/mock.js';

test('weekOf returns Monday to Sunday, also across months', () => {
  assert.deepEqual(weekOf('2026-11-29'), { start: '2026-11-23', end: '2026-11-29' }); // Sunday
  assert.deepEqual(weekOf('2026-11-23'), { start: '2026-11-23', end: '2026-11-29' }); // Monday
  assert.deepEqual(weekOf('2026-12-02', -1), { start: '2026-11-23', end: '2026-11-29' });
});

test('summarize counts goal days and averages only days with walking', () => {
  const days = [{ steps: 8000 }, { steps: 6000 }, { steps: 0 }].map((d, i) => ({ date: `2026-11-0${i + 1}`, walkingMin: 0, briskMin: 0, cadence: null, leftShare: null, stepTimingCv: null, ...d }));
  const s = summarize(days, 7000);
  assert.equal(s.total, 14000);
  assert.equal(s.avg, 7000);
  assert.equal(s.goalDays, 1);
  assert.equal(s.activeDays, 2);
});

test('change and changeWords never return color-only meaning', () => {
  assert.equal(change(110, 100), 10);
  assert.equal(change(5, 0), null);
  assert.equal(changeWords(10), 'Up 10%');
  assert.equal(changeWords(-2), 'About the same as before');
  assert.equal(changeWords(null), 'No earlier data to compare');
});

test('completed activities add their steps once', () => {
  const day = { date: '2026-11-29', steps: 1000, walkingMin: 10, briskMin: 2, cadence: 100 };
  const acts = [{ id: 'a', addsSteps: 500, addsBrisk: 5, minutes: 5 }, { id: 'b', addsSteps: 0, addsBrisk: 3, minutes: 6 }];
  const out = withCompleted(day, ['a', 'b'], acts);
  assert.equal(out.steps, 1500);
  assert.equal(out.briskMin, 10);
  assert.equal(out.walkingMin, 15);
});

test('mock days are deterministic, sane and filter by range', () => {
  const d = new Date(2026, 10, 20);
  const a = makeDay(d, 9), b = makeDay(d, 9);
  assert.deepEqual(a, b);
  const p = a.pressure.left;
  assert.equal(p.heel + p.outer + p.ball + p.toe, 100);
  assert.equal(makeDay(d, 0, 0).steps, 0); // before any walking: empty day
  assert.equal(between([a], '2026-11-20', '2026-11-20').length, 1);
  assert.equal(balanceWords(49), 'Evenly shared');
  assert.equal(balanceWords(46), 'A little more on your right');
});
