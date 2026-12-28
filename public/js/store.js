// All data logic. No DOM in here, so it can be tested with plain Node.
import { PLAN, WEIGHTS } from './plan.js';

export const KEY = 'emi-workouts';
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const fresh = () => ({ v: 2, workouts: [], active: null });
export const planOf = id => PLAN.find(p => p.id === id);

// "12,5" and "12.5" both work. Blank, nonsense or over 2000 is null.
export function num(x) {
  const s = String(x ?? '').trim().replace(',', '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(s) && Number(s) <= 2000 ? Math.round(Number(s) * 100) / 100 : null;
}
const str = x => String(x ?? '').slice(0, 80);
const list = x => (Array.isArray(x) ? x : []);
const date = x => { const t = new Date(x); if (!x || isNaN(t)) throw new Error('Bad date'); return t.toISOString(); };

// Version 1 logged weights and reps. Keep them as text next to each exercise.
function fromV1(d) {
  const old = w => ({
    id: w.id, name: w.name, start: w.start, end: w.end || w.start,
    steps: list(w.exercises).map(e => {
      const sets = list(e.sets).filter(s => Number(String(s.r).replace(',', '.')) > 0);
      return { name: e.name, detail: sets.map(s => (s.w ? `${s.w} ${w.unit} × ${s.r}` : `${s.r} reps`)).join(', ') };
    }).filter(s => s.detail),
  });
  const running = d.active ? [old(d.active)].filter(w => w.steps.length) : [];
  return { v: 2, workouts: [...list(d.workouts).map(old), ...running], active: null };
}

// Rebuilds saved or imported data field by field. Throws if it is not ours.
export function normalise(d) {
  if (d?.v === 1 && Array.isArray(d.workouts)) d = fromV1(d);
  if (d?.v !== 2 || !Array.isArray(d.workouts)) throw new Error('Not a workout backup');
  const flags = (o, plan) => Object.fromEntries(plan.steps.filter(s => o?.[s.id] === true).map(s => [s.id, true]));
  const a = d.active, plan = a && planOf(a.plan);
  return {
    v: 2,
    workouts: d.workouts.map(w => ({
      id: str(w.id) || uid(), plan: planOf(w.plan)?.id ?? null, name: str(w.name) || 'Workout',
      start: date(w.start), end: date(w.end || w.start), total: Number(w.total) || list(w.steps).length,
      steps: list(w.steps).map(s => ({ name: str(s.name), detail: String(s.detail ?? '').slice(0, 300), weight: num(s.weight) })),
      ...(w.custom === true ? { custom: true, note: String(w.note ?? '').slice(0, 2000) } : {}),
    })),
    ...(d.draft ? { draft: { title: String(d.draft.title ?? '').slice(0, 40), note: String(d.draft.note ?? '').slice(0, 2000), ...(/^\d{4}-\d\d-\d\d$/.test(d.draft.day) ? { day: d.draft.day } : {}) } } : {}),
    active: plan ? {
      id: str(a.id) || uid(), plan: plan.id, start: date(a.start), last: date(a.last || a.start),
      done: flags(a.done, plan), swap: flags(a.swap, plan),
      weights: Object.fromEntries(Object.entries(a.weights ?? {}).filter(([n]) => Object.hasOwn(WEIGHTS, n)).map(([n, w]) => [n, String(w ?? '').slice(0, 7)])),
      at: Math.min(Math.max(Math.trunc(Number(a.at)) || 0, 0), plan.steps.length),
    } : null,
  };
}

export function startWorkout(state, id, now = new Date()) {
  const t = now.toISOString();
  state.active = { id: uid(), plan: id, start: t, last: t, done: {}, swap: {}, weights: {}, at: 0 };
}
// Anything outside the plan: her own title and a few words. Needs a title, since the calendar shows it.
export function logCustom(state, title, note, now = new Date()) {
  const name = title.trim().slice(0, 40), t = now.toISOString();
  if (!name) return false;
  state.workouts.push({ id: uid(), plan: null, name, start: t, end: t, total: 0, steps: [], custom: true, note: note.trim().slice(0, 2000) });
  delete state.draft;
  return true;
}
export const doneCount = a => planOf(a.plan).steps.filter(s => a.done[s.id]).length;
export const nameOf = (step, a) => (a.swap[step.id] && step.alt) || step.name;

// The newest recorded weight for this exercise, from workouts finished up to `before`. Null if there is none.
export function lastWeight(state, name, before = '~') {
  let best = null;
  for (const w of state.workouts) {
    const s = w.steps.find(x => x.name === name && x.weight != null);
    if (s && w.start <= before && (!best || w.start > best.start)) best = { start: w.start, weight: s.weight };
  }
  return best ? best.weight : null;
}
// What the "This time" box holds: what she typed, or last time's weight if she left it alone.
export const thisWeight = (state, name, a = state.active) => a.weights[name] ?? String(lastWeight(state, name, a.before) ?? '');
// What gets recorded. An emptied box counts as unchanged.
const recorded = (state, name, a) => (Object.hasOwn(WEIGHTS, name) ? num(thisWeight(state, name, a)) ?? lastWeight(state, name, a.before) : null);

export function toggle(state, stepId, now = new Date()) {
  const a = state.active;
  if (a.done[stepId]) delete a.done[stepId]; else a.done[stepId] = true;
  a.last = now.toISOString();
  return !!a.done[stepId];
}
export function swap(state, stepId) {
  const s = state.active.swap;
  if (s[stepId]) delete s[stepId]; else s[stepId] = true;
}
// Where to go after ticking a step: the next open one, else the finish card.
export function nextOpen(a, from) {
  const steps = planOf(a.plan).steps, i = steps.findIndex((s, n) => n > from && !a.done[s.id]);
  return i < 0 ? steps.length : i;
}
function record(state, a, end) {
  const plan = planOf(a.plan);
  return {
    id: a.id, plan: plan.id, name: plan.name, start: a.start, end, total: plan.steps.length,
    steps: plan.steps.filter(s => a.done[s.id]).map(s => ({ name: nameOf(s, a), detail: '', weight: recorded(state, nameOf(s, a), a) })),
  };
}
export function finishWorkout(state, now = new Date()) {
  const w = record(state, state.active, now.toISOString());
  state.workouts.push(w);
  state.active = null;
  return w;
}
// A workout left open for 12 hours is over: keep what was ticked, on the day it happened.
export function settle(state, now = new Date()) {
  const a = state.active;
  if (!a || now - new Date(a.last) < 12 * 3600e3) return false;
  if (doneCount(a)) finishWorkout(state, new Date(a.last)); else state.active = null;
  return true;
}

// The plan starts with 2 sets of everything for the first two weeks.
export function easing(state, now = new Date()) {
  const first = state.workouts.filter(w => w.plan).map(w => w.start).sort()[0];
  return !first || now - new Date(first) < 14 * 864e5;
}
export const setsFor = (step, easy) => (easy ? Math.min(step.sets, 2) : step.sets);

// Days as "2026-12-17", in the phone's own time zone.
export const dayKey = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
export const dayOf = key => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12); };
// When a workout added to this day counts as done: now for today, midday for an earlier day.
export const timeOn = (key, now = new Date()) => (!key || key === dayKey(now) ? now : dayOf(key));

function calendar(state, now) {
  const by = {}, today = dayKey(now);
  for (const w of [...state.workouts].sort((a, b) => a.start.localeCompare(b.start))) (by[dayKey(new Date(w.start))] ??= []).push(w);
  return (y, m, n) => {
    const date = new Date(y, m, n), key = dayKey(date), workouts = by[key] || [];
    return { date, key, today: key === today, future: date > now, done: workouts.length > 0, workouts };
  };
}
// Last week and this week, Sunday to Saturday.
export function twoWeeks(state, now = new Date()) {
  const day = calendar(state, now), first = now.getDate() - now.getDay() - 7;
  return Array.from({ length: 14 }, (_, i) => day(now.getFullYear(), now.getMonth(), first + i));
}
// Every month from last January (or her first workout, if earlier) to the end of this year.
export function months(state, now = new Date()) {
  const day = calendar(state, now), year = now.getFullYear();
  const from = Math.min(year - 1, ...state.workouts.map(w => new Date(w.start).getFullYear()));
  return Array.from({ length: (year - from + 1) * 12 }, (_, i) => {
    const y = from + Math.floor(i / 12), m = i % 12;
    return { key: dayKey(new Date(y, m, 1)).slice(0, 7), date: new Date(y, m, 1), days: Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, n) => day(y, m, n + 1)) };
  });
}

// One of the four workouts, filled in afterwards. It starts with everything checked.
export function pastWorkout(id, key, now = new Date()) {
  const start = timeOn(key, now).toISOString();
  return { id: uid(), plan: id, day: key, start, before: start, done: Object.fromEntries(planOf(id).steps.map(s => [s.id, true])), swap: {}, weights: {} };
}
export function logPast(state, a) {
  if (!doneCount(a)) return false;
  state.workouts.push(record(state, a, a.start));
  return true;
}
