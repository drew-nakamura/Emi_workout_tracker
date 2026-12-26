import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as S from '../public/js/store.js';
import { version, stamped } from '../tools/stamp.js';

const done = (start, w, r, unit = 'lb') => ({ id: start, name: 'A', unit, start, end: start, exercises: [{ name: 'Squat', sets: [{ w, r }] }] });

test('numbers', () => {
  assert.equal(S.num('12,5'), 12.5); assert.equal(S.num(''), null); assert.equal(S.num('abc'), null); assert.equal(S.num('-3'), null);
});
test('last time uses the newest workout and converts units', () => {
  const s = S.fresh();
  s.workouts = [done('2026-02-02T10:00:00.000Z', 20, 8, 'kg'), done('2026-01-01T10:00:00.000Z', 10, 5)];
  assert.deepEqual(S.lastSets(s, ' squat ', 'lb'), [{ w: 44, r: 8 }]);
});
test('ticking an empty set repeats last time; with no history it needs reps', () => {
  const s = S.fresh();
  s.workouts = [done('2026-01-01T10:00:00.000Z', 50, 8)];
  S.startWorkout(s, { name: 'A', exercises: ['Squat', 'New'] });
  assert.equal(S.toggleSet(s, s.active.exercises[0], 0), true);
  assert.deepEqual(s.active.exercises[0].sets[0], { w: '50', r: '8', done: true });
  assert.equal(S.toggleSet(s, s.active.exercises[1], 0), false);
});
test('finishing keeps typed sets, drops blanks, and refuses an empty workout', () => {
  const s = S.fresh();
  S.startWorkout(s, { name: 'A', exercises: ['Squat', 'Row'] });
  assert.equal(S.finishWorkout(s), null);
  assert.ok(s.active);
  s.active.exercises[0].sets[1].r = '10';
  assert.deepEqual(S.finishWorkout(s).exercises, [{ name: 'Squat', sets: [{ w: null, r: 10 }] }]);
  assert.equal(s.active, null);
});
test('week is Monday to Sunday, local time', () => {
  const s = S.fresh(), sunday = new Date(2026, 2, 8, 23, 30);
  s.workouts = [done(new Date(2026, 2, 2, 0, 5).toISOString(), 1, 1)];
  const w = S.week(s, sunday);
  assert.equal(w[0].date.getDate(), 2); assert.ok(w[0].done); assert.ok(w[6].today);
});
test('a backup survives a round trip and other files are refused', () => {
  const s = S.fresh(); s.workouts = [done('2026-01-01T10:00:00.000Z', 50, 8)]; S.startWorkout(s, s.routines[0]);
  assert.deepEqual(S.normalise(JSON.parse(JSON.stringify(s))), s);
  assert.throws(() => S.normalise({})); assert.throws(() => S.normalise(null));
});
test('offline file list is real and the version is stamped', () => {
  const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  for (const [, f] of sw.match(/FILES = \[(.*)\]/)[1].matchAll(/'([^']+)'/g)) assert.ok(existsSync(new URL('../public/' + f, import.meta.url)), f);
  assert.equal(stamped(), version(), 'run: npm run stamp');
});
