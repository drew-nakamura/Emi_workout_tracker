import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import * as S from '../public/js/store.js';
import { PLAN, WEIGHTS } from '../public/js/plan.js';
import { FIGURES, problems } from '../public/js/figures.js';
import { version, stamped } from '../tools/stamp.js';

const did = (plan, d) => ({ id: plan, plan, name: 'A', start: d.toISOString(), end: d.toISOString(), total: 1, steps: [{ name: 'x', detail: '', weight: null }] });

test('the plan matches the document: 14, 14, 14 and 16 sets', () => {
  assert.deepEqual(PLAN.map(p => p.steps.reduce((n, s) => n + (s.sets || 0), 0)), [14, 14, 14, 16]);
  const doc = readFileSync(new URL('../docs/workout-plan.md', import.meta.url), 'utf8');
  for (const p of PLAN) {
    assert.equal(new Set(p.steps.map(s => s.id)).size, p.steps.length);
    for (const s of p.steps.filter(x => x.kind === 'exercise')) {
      const row = doc.split('\n').find(l => l.startsWith(`| ${s.name} |`));
      assert.ok(row, s.name);
      const [, , alt, sets, reps, rest] = row.split('|').map(x => x.trim());
      if (s.alt) assert.ok(alt.toLowerCase().includes(s.alt.toLowerCase()), s.alt); else assert.match(alt, /^(Same|—)/);
      assert.equal(Number(sets), s.sets); assert.ok(reps.startsWith(s.reps), s.name); assert.equal(rest, `${s.rest} sec`);
    }
  }
});
test('every exercise and swap has a picture, and no pose bends the body wrong', () => {
  for (const s of PLAN.flatMap(p => p.steps).filter(x => x.kind === 'exercise')) for (const n of [s.name, s.alt]) if (n) assert.ok(FIGURES[n], n);
  assert.deepEqual(problems, []);
});
test('calendar is last week and this week, Sunday to Saturday', () => {
  const s = S.fresh(), tue = new Date(2026, 2, 3, 23, 30); // crosses a month
  s.workouts = [did('lower-a', new Date(2026, 1, 22, 0, 5))];
  const w = S.twoWeeks(s, tue);
  assert.equal(w[0].date.toDateString(), new Date(2026, 1, 22).toDateString()); assert.ok(w[0].done); assert.equal(w[0].workouts[0].plan, 'lower-a');
  assert.equal(w[13].date.toDateString(), new Date(2026, 2, 7).toDateString());
  assert.ok(w[9].today); assert.ok(!w[9].future); assert.ok(w[10].future);
});
test('check, swap, next step and finish', () => {
  const s = S.fresh(); S.startWorkout(s, 'lower-a');
  S.toggle(s, 'rdl'); S.swap(s, 'leg-press'); S.toggle(s, 'leg-press');
  assert.equal(S.nextOpen(s.active, 1), 3); assert.equal(S.nextOpen(s.active, 6), 7);
  assert.deepEqual(S.finishWorkout(s).steps.map(x => x.name), ['Dumbbell goblet squat', 'Romanian deadlift']);
});
test('finishing with nothing checked counts, but forgetting an untouched one does not', () => {
  const s = S.fresh(), mon = new Date(2026, 2, 2, 18);
  S.startWorkout(s, 'lower-a', mon); S.settle(s, new Date(2026, 2, 4)); assert.equal(s.workouts.length, 0); assert.equal(s.active, null);
  S.startWorkout(s, 'lower-a', mon); S.finishWorkout(s, mon);
  assert.equal(s.workouts[0].steps.length, 0); assert.deepEqual(S.normalise(JSON.parse(JSON.stringify(s))), s);
});
test('weights: unchanged, changed, emptied and swapped', () => {
  const s = S.fresh(), day = n => new Date(2026, 2, n, 18);
  const go = (n, type, swap) => { S.startWorkout(s, 'lower-a', day(n)); if (swap) S.swap(s, 'leg-press'); Object.assign(s.active.weights, type); S.toggle(s, 'leg-press'); return S.finishWorkout(s, day(n)).steps[0].weight; };
  assert.equal(go(1, {}), null); // nothing yet, left blank
  assert.equal(go(2, { 'Leg press': '92,5' }), 92.5);
  assert.equal(go(3, {}), 92.5); assert.equal(go(4, { 'Leg press': '92.5' }), 92.5); assert.equal(go(5, { 'Leg press': '' }), 92.5);
  assert.equal(go(6, { 'Leg press': '100' }), 100);
  assert.equal(go(7, { 'Dumbbell goblet squat': '25' }, true), 25); // the swap keeps its own
  assert.equal(S.lastWeight(s, 'Leg press'), 100);
  s.workouts.reverse(); assert.equal(S.lastWeight(s, 'Leg press'), 100); // newest by date, not by order
  assert.equal(S.num('1.2.3'), null); assert.equal(S.num('-5'), null); assert.equal(S.num('0'), 0);
});
test('weight boxes belong to real exercises, and data saved before weights still loads', () => {
  const names = PLAN.flatMap(p => p.steps).flatMap(x => [x.name, x.alt]);
  for (const n of Object.keys(WEIGHTS)) assert.ok(names.includes(n), n);
  const t = '2026-03-01T10:00:00.000Z';
  const d = S.normalise({ v: 2, workouts: [{ id: 'a', plan: 'lower-a', name: 'Q', start: t, end: t, total: 7, steps: [{ name: 'Leg press', detail: '' }] }], active: { id: 'b', plan: 'lower-a', start: t, last: t, done: { warmup: true }, swap: {}, at: 1 } });
  assert.equal(d.workouts.length, 1); assert.deepEqual(d.active.weights, {}); assert.equal(S.lastWeight(d, 'Leg press'), null);
});
test('a custom workout keeps its title and note, counts on the calendar, and leaves the plan alone', () => {
  const s = S.fresh(), day = new Date(2026, 2, 3, 18);
  s.draft = { title: 'Cardio', note: 'x' };
  assert.equal(S.logCustom(s, '  ', 'x', day), false); assert.ok(s.draft);
  assert.deepEqual(S.normalise(JSON.parse(JSON.stringify(s))), s);
  assert.equal(S.logCustom(s, ' Cardio Day ', '45 min StairMaster\n20 min bike', day), true); assert.equal(s.draft, undefined);
  assert.deepEqual(S.normalise(JSON.parse(JSON.stringify(s))), s);
  assert.equal(S.twoWeeks(s, day)[9].workouts[0].name, 'Cardio Day');
  assert.ok(S.easing(s, new Date(2026, 5, 1))); // the two-week start counts from her first plan workout
});
test('adding a workout to an earlier day: right day, right weights, and later weights stay the latest', () => {
  const s = S.fresh(), now = new Date(2026, 2, 12, 9), log = (key, w) => {
    const a = S.pastWorkout('lower-a', key, now), step = S.planOf('lower-a').steps.find(x => WEIGHTS[x.name]);
    if (w) a.weights[step.name] = w; assert.equal(S.logPast(s, a), true); return step.name;
  };
  const name = log('2026-03-10', '50'); log('2026-03-01', '30'); log('2026-03-05');
  const on = key => s.workouts.find(w => S.dayKey(new Date(w.start)) === key);
  assert.equal(on('2026-03-05').steps.find(x => x.name === name).weight, 30); // from the 1st, not the 10th
  assert.equal(S.lastWeight(s, name), 50); assert.equal(on('2026-03-10').steps.length, on('2026-03-10').total);
  const none = S.pastWorkout('lower-a', '2026-03-02', now); none.done = {}; assert.equal(S.logPast(s, none), false);
  S.logCustom(s, 'Hike', '', S.timeOn('2025-12-31', now)); assert.equal(on('2025-12-31').name, 'Hike');
  assert.equal(S.timeOn('2026-03-12', now), now);
  s.draft = { title: 'x', note: '', day: '2026-03-03' }; assert.deepEqual(S.normalise(JSON.parse(JSON.stringify(s))), s);
});
test('the big calendar has every day of last year and this year, or back to her first workout', () => {
  const s = S.fresh(), now = new Date(2028, 1, 28, 9), m = S.months(s, now);
  assert.equal(m.length, 24); assert.equal(m[0].key, '2027-01'); assert.equal(m[13].days.length, 29);
  assert.equal(m.flatMap(x => x.days).filter(d => d.today).length, 1); assert.deepEqual(m[13].days.map(d => d.future).slice(26), [false, false, true]);
  s.workouts.push(did('lower-a', new Date(2025, 5, 9, 18))); assert.equal(S.months(s, now)[5].days[8].done, true);
});
test('a forgotten workout is saved on the day it happened', () => {
  const s = S.fresh(), mon = new Date(2026, 2, 2, 18);
  S.startWorkout(s, 'upper-b', mon); S.toggle(s, 'warmup', mon);
  assert.equal(S.settle(s, new Date(2026, 2, 2, 20)), false);
  assert.equal(S.settle(s, new Date(2026, 2, 4, 9)), true);
  assert.equal(s.active, null); assert.equal(s.workouts[0].end, mon.toISOString());
});
test('two sets for the first two weeks, then the full plan', () => {
  const s = S.fresh(), step = PLAN[0].steps[1], now = new Date(2026, 2, 20);
  assert.equal(S.setsFor(step, S.easing(s, now)), 2);
  s.workouts = [did('lower-a', new Date(2026, 2, 10))]; assert.ok(S.easing(s, now));
  s.workouts = [did('lower-a', new Date(2026, 2, 2))]; assert.equal(S.setsFor(step, S.easing(s, now)), 3);
});
test('backups round trip, version 1 converts, other files are refused', () => {
  const s = S.fresh(); s.workouts = [did('lower-a', new Date())]; S.startWorkout(s, 'upper-a'); S.toggle(s, 'plank');
  assert.deepEqual(S.normalise(JSON.parse(JSON.stringify(s))), s);
  const t = '2026-01-01T10:00:00.000Z', old = { v: 1, unit: 'lb', routines: [], workouts: [{ id: 'a', name: 'Legs', unit: 'lb', start: t, end: t, exercises: [{ name: 'Squat', sets: [{ w: 40, r: 10 }, { w: null, r: 8 }] }] }], active: { id: 'b', name: 'Up', unit: 'kg', start: t, exercises: [{ name: 'Row', sets: [{ w: '5', r: '9', done: true }, { w: '', r: '', done: false }] }] } };
  assert.deepEqual(S.normalise(old).workouts.map(w => w.steps), [[{ name: 'Squat', detail: '40 lb × 10, 8 reps', weight: null }], [{ name: 'Row', detail: '5 kg × 9', weight: null }]]);
  assert.throws(() => S.normalise({})); assert.throws(() => S.normalise(null));
});
test('every script is available offline and the version is stamped', () => {
  const list = [...readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8').match(/FILES = \[(.*)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  for (const f of list) assert.ok(existsSync(new URL('../public/' + f, import.meta.url)), f);
  for (const f of readdirSync(new URL('../public/js', import.meta.url))) assert.ok(list.includes('./js/' + f), f);
  assert.equal(stamped(), version(), 'run: npm run stamp');
});
