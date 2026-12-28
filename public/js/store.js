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
    ...(d.draft ? { draft: { title: String(d.draft.title ?? '').slice(0, 40), note: String(d.draft.note ?? '').slice(0, 2000) } } : {}),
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

// The newest recorded weight for this exercise, from finished workouts. Null if there is none.
export function lastWeight(state, name) {
  let best = null;
  for (const w of state.workouts) {
    const s = w.steps.find(x => x.name === name && x.weight != null);
    if (s && (!best || w.start > best.start)) best = { start: w.start, weight: s.weight };
  }
  return best ? best.weight : null;
}
// What the "This time" box holds: what she typed, or last time's weight if she left it alone.
export const thisWeight = (state, name) => state.active.weights[name] ?? String(lastWeight(state, name) ?? '');
// What gets recorded. An emptied box counts as unchanged.
const recorded = (state, name) => (Object.hasOwn(WEIGHTS, name) ? num(thisWeight(state, name)) ?? lastWeight(state, name) : null);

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
export function finishWorkout(state, now = new Date()) {
  const a = state.active, plan = planOf(a.plan);
  const w = {
    id: a.id, plan: plan.id, name: plan.name, start: a.start, end: now.toISOString(), total: plan.steps.length,
    steps: plan.steps.filter(s => a.done[s.id]).map(s => ({ name: nameOf(s, a), detail: '', weight: recorded(state, nameOf(s, a)) })),
  };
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

// Last week and this week, Sunday to Saturday, in the phone's own time zone.
export function twoWeeks(state, now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth(), first = now.getDate() - now.getDay() - 7;
  return Array.from({ length: 14 }, (_, i) => {
    const d = new Date(y, m, first + i), key = d.toDateString();
    const workouts = state.workouts.filter(w => new Date(w.start).toDateString() === key).sort((a, b) => a.start.localeCompare(b.start));
    return { date: d, today: key === now.toDateString(), future: d > now, done: workouts.length > 0, workouts };
  });
}
