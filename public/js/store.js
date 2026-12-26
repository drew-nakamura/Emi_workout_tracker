// All data logic. No DOM in here, so it can be tested with plain Node.
export const KEY = 'emi-workouts';
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const starter = () => [
  { id: 'legs', name: 'Legs & glutes', exercises: ['Goblet squat', 'Hip thrust', 'Romanian deadlift', 'Walking lunge'] },
  { id: 'upper', name: 'Upper body', exercises: ['Dumbbell press', 'Lat pulldown', 'Shoulder press', 'Seated row'] },
  { id: 'full', name: 'Full body', exercises: ['Goblet squat', 'Push-up', 'Dumbbell row', 'Plank (seconds)'] },
];
export const fresh = () => ({ v: 1, unit: 'lb', routines: starter(), workouts: [], active: null });

// "12,5" and "12.5" both work. Blank or nonsense is null.
export function num(x) {
  const s = String(x ?? '').trim().replace(',', '.');
  return /^\d+(\.\d*)?$|^\.\d+$/.test(s) ? Number(s) : null;
}
export function convert(w, from, to) {
  if (w == null || from === to) return w;
  return Math.round((to === 'lb' ? w * 2.20462 : w / 2.20462) * 2) / 2;
}

// Rebuilds saved or imported data field by field. Throws if it is not ours.
export function normalise(d) {
  if (!d || typeof d !== 'object' || d.v !== 1 || !Array.isArray(d.workouts) || !Array.isArray(d.routines)) {
    throw new Error('Not a workout backup');
  }
  const str = x => String(x ?? '').slice(0, 80);
  const unit = x => (x === 'kg' ? 'kg' : 'lb');
  const date = x => { const t = new Date(x); if (!x || isNaN(t)) throw new Error('Bad date'); return t.toISOString(); };
  const list = x => (Array.isArray(x) ? x : []);
  const workout = (w, live) => ({
    id: str(w.id) || uid(), name: str(w.name) || 'Workout', unit: unit(w.unit), start: date(w.start),
    ...(live ? {} : { end: date(w.end || w.start) }),
    exercises: list(w.exercises).map(e => ({
      name: str(e.name),
      sets: list(e.sets).map(s => live ? { w: str(s.w), r: str(s.r), done: !!s.done } : { w: num(s.w), r: num(s.r) }),
    })),
  });
  return {
    v: 1, unit: unit(d.unit),
    routines: d.routines.map(r => ({ id: str(r.id) || uid(), name: str(r.name), exercises: list(r.exercises).map(str) })),
    workouts: d.workouts.map(w => workout(w, false)),
    active: d.active ? workout(d.active, true) : null,
  };
}

// The sets from the most recent workout that had this exercise.
export function lastSets(state, name, unit) {
  const key = name.trim().toLowerCase();
  const past = [...state.workouts].sort((a, b) => b.start.localeCompare(a.start));
  for (const w of past) {
    const e = w.exercises.find(x => x.name.trim().toLowerCase() === key && x.sets.length);
    if (e) return e.sets.map(s => ({ w: convert(s.w, w.unit, unit), r: s.r }));
  }
  return [];
}
const blank = () => ({ w: '', r: '', done: false });
export function newExercise(state, name, unit = state.unit) {
  return { name, sets: Array.from({ length: lastSets(state, name, unit).length || 3 }, blank) };
}
export function startWorkout(state, routine, now = new Date()) {
  state.active = {
    id: uid(), name: routine?.name || 'Workout', unit: state.unit, start: now.toISOString(),
    exercises: (routine?.exercises || []).map(n => newExercise(state, n)),
  };
}
export function addSet(ex) { ex.sets.push(blank()); }

// Ticking an empty box means "same as last time".
export function toggleSet(state, ex, i) {
  const s = ex.sets[i];
  if (!s.done) {
    const p = lastSets(state, ex.name, state.active.unit)[i];
    if (s.r === '' && p?.r != null) s.r = String(p.r);
    if (s.w === '' && p?.w != null) s.w = String(p.w);
    if (num(s.r) == null) return false; // reps are needed
  }
  s.done = !s.done;
  return true;
}
// Keeps every set that has reps, ticked or not, so nothing typed is lost.
export function finishWorkout(state, now = new Date()) {
  const a = state.active;
  const exercises = a.exercises
    .map(e => ({ name: e.name, sets: e.sets.filter(s => num(s.r) > 0).map(s => ({ w: num(s.w), r: num(s.r) })) }))
    .filter(e => e.sets.length);
  if (!exercises.length) return null;
  const done = { id: a.id, name: a.name, unit: a.unit, start: a.start, end: now.toISOString(), exercises };
  state.workouts.push(done);
  state.active = null;
  return done;
}

// Monday to Sunday in the phone's own time zone.
export function week(state, now = new Date()) {
  const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
    const day = d.toDateString();
    return { date: d, today: day === now.toDateString(), done: state.workouts.some(w => new Date(w.start).toDateString() === day) };
  });
}
