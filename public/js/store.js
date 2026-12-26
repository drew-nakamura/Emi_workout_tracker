// All data logic. No DOM in here, so it can be tested with plain Node.
import { PLAN } from './plan.js';

export const KEY = 'emi-workouts';
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const fresh = () => ({ v: 2, workouts: [], active: null });
export const planOf = id => PLAN.find(p => p.id === id);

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
      steps: list(w.steps).map(s => ({ name: str(s.name), detail: String(s.detail ?? '').slice(0, 300) })),
    })),
    active: plan ? {
      id: str(a.id) || uid(), plan: plan.id, start: date(a.start), last: date(a.last || a.start),
      done: flags(a.done, plan), swap: flags(a.swap, plan),
      at: Math.min(Math.max(Math.trunc(Number(a.at)) || 0, 0), plan.steps.length),
    } : null,
  };
}

export function startWorkout(state, id, now = new Date()) {
  const t = now.toISOString();
  state.active = { id: uid(), plan: id, start: t, last: t, done: {}, swap: {}, at: 0 };
}
export const doneCount = a => planOf(a.plan).steps.filter(s => a.done[s.id]).length;
export const nameOf = (step, a) => (a.swap[step.id] && step.alt) || step.name;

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
  if (!doneCount(a)) return null;
  const w = {
    id: a.id, plan: plan.id, name: plan.name, start: a.start, end: now.toISOString(), total: plan.steps.length,
    steps: plan.steps.filter(s => a.done[s.id]).map(s => ({ name: nameOf(s, a), detail: '' })),
  };
  state.workouts.push(w);
  state.active = null;
  return w;
}
// A workout left open for 12 hours is over: keep what was ticked, on the day it happened.
export function settle(state, now = new Date()) {
  const a = state.active;
  if (!a || now - new Date(a.last) < 12 * 3600e3) return false;
  if (!finishWorkout(state, new Date(a.last))) state.active = null;
  return true;
}

// The plan starts with 2 sets of everything for the first two weeks.
export function easing(state, now = new Date()) {
  const first = state.workouts.filter(w => w.plan).map(w => w.start).sort()[0];
  return !first || now - new Date(first) < 14 * 864e5;
}
export const setsFor = (step, easy) => (easy ? Math.min(step.sets, 2) : step.sets);

// The one after whichever she did last.
export function nextUp(state) {
  const last = state.workouts.filter(w => w.plan).sort((a, b) => b.start.localeCompare(a.start))[0];
  return PLAN[last ? (PLAN.findIndex(p => p.id === last.plan) + 1) % PLAN.length : 0].id;
}
// Last week and this week, Sunday to Saturday, in the phone's own time zone.
export function twoWeeks(state, now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth(), first = now.getDate() - now.getDay() - 7;
  const worked = new Set(state.workouts.map(w => new Date(w.start).toDateString()));
  return Array.from({ length: 14 }, (_, i) => {
    const d = new Date(y, m, first + i), key = d.toDateString();
    return { date: d, today: key === now.toDateString(), future: d > now, done: worked.has(key) };
  });
}
