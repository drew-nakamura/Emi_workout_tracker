import * as S from './store.js';

const $ = s => document.querySelector(s);
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const main = $('main');
let view = 'today', draft = null, open = null, canSave = true, state;

function load() {
  let raw = null;
  try { raw = localStorage.getItem(S.KEY); } catch { canSave = false; }
  if (!raw) return S.fresh();
  try { return S.normalise(JSON.parse(raw)); } catch {
    // Never overwrite data we could not read: put it aside first.
    try { localStorage.setItem(S.KEY + '-unreadable-' + Date.now(), raw); } catch { canSave = false; }
    return S.fresh();
  }
}
function save() {
  try { localStorage.setItem(S.KEY, JSON.stringify(state)); canSave = true; } catch { canSave = false; }
  $('#warn').hidden = canSave;
}
let timer;
function toast(t) {
  $('#toast').textContent = t; $('#toast').classList.add('on');
  clearTimeout(timer); timer = setTimeout(() => $('#toast').classList.remove('on'), 2600);
}
// The page's own yes/no box. window.confirm is blocked in the chat preview.
function ask(text, yes) {
  return new Promise(res => {
    const d = $('#ask');
    d.returnValue = '';
    $('#ask p').textContent = text; $('#ask .yes').textContent = yes;
    d.addEventListener('close', () => res(d.returnValue === 'yes'), { once: true });
    d.showModal();
  });
}

const buddy = happy => `<svg class="buddy" viewBox="0 0 220 220" aria-hidden="true">
<ellipse cx="112" cy="207" rx="82" ry="9" fill="#a8321a"/>
<path d="M70 92C48 20 172 20 150 92" fill="none" stroke="#2b1230" stroke-width="24" stroke-linecap="round"/>
<path d="M72 70C74 34 128 26 143 52" fill="none" stroke="#6b4673" stroke-width="5" stroke-linecap="round"/>
<path d="M110 74c50 0 78 32 78 72 0 30-18 58-36 58H68c-18 0-36-28-36-58 0-40 28-72 78-72z" fill="#2b1230"/>
<path d="M48 128c6-22 22-34 42-38" fill="none" stroke="#6b4673" stroke-width="8" stroke-linecap="round"/>
<circle cx="110" cy="148" r="43" fill="#ffd9e2"/>
${happy ? '<circle cx="95" cy="142" r="5" fill="#2b1230"/><circle cx="125" cy="142" r="5" fill="#2b1230"/><path d="M97 156q13 16 26 0z" fill="#2b1230"/>'
    : '<path d="M88 142q7 6 14 0M118 142q7 6 14 0M104 161h12" fill="none" stroke="#2b1230" stroke-width="4" stroke-linecap="round"/>'}
<circle cx="83" cy="156" r="6" fill="#ff9c9c"/><circle cx="137" cy="156" r="6" fill="#ff9c9c"/></svg>`;

function today() {
  const days = S.week(state), n = days.filter(d => d.done).length;
  return `<section class="hero"><div><h1>${n ? 'Nice work, Emi' : 'Ready, Emi?'}</h1>
<p>${n ? `${n} workout day${n > 1 ? 's' : ''} this week` : 'A fresh week to fill in'}</p></div>${buddy(n > 0)}
<ol class="week" aria-label="This week">${days.map(d => `<li class="${d.done ? 'done' : ''} ${d.today ? 'now' : ''}"
aria-label="${d.date.toLocaleDateString([], { weekday: 'long' })}${d.done ? ', worked out' : ''}"><span>${d.date.toLocaleDateString([], { weekday: 'narrow' })}</span><b>${d.date.getDate()}</b></li>`).join('')}</ol></section>
<section class="pad"><h2>Pick a workout</h2>${state.routines.map(r => `<div class="routine">
<button class="go" data-do="start" data-id="${esc(r.id)}"><b>${esc(r.name)}</b><span>${esc(r.exercises.join(', ') || 'No exercises yet')}</span></button>
<button class="text" data-do="edit" data-id="${esc(r.id)}" aria-label="Edit ${esc(r.name)}">Edit</button></div>`).join('')}
<div class="row"><button data-do="start">Empty workout</button><button data-do="new">New routine</button></div></section>`;
}
function active() {
  const a = state.active;
  return `<section class="pad"><h1>${esc(a.name)}</h1><p class="soft">Started ${new Date(a.start).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}. Grey numbers are from last time; tick to repeat them.</p>
${a.exercises.map((e, i) => {
    const last = S.lastSets(state, e.name, a.unit);
    return `<div class="ex"><header><h2>${esc(e.name)}</h2><button class="text" data-do="drop-ex" data-i="${i}" aria-label="Remove ${esc(e.name)}">Remove</button></header>
<div class="set head"><span>Set</span><span>${a.unit}</span><span>Reps</span><span>Done</span></div>
${e.sets.map((s, j) => `<div class="set ${s.done ? 'ok' : ''}"><span>${j + 1}</span>
${['w', 'r'].map(k => `<input id="${k}-${i}-${j}" data-i="${i}" data-j="${j}" data-k="${k}" inputmode="decimal" autocomplete="off" maxlength="6" value="${esc(s[k])}" placeholder="${esc(last[j]?.[k] ?? '')}" aria-label="${esc(e.name)} set ${j + 1} ${k === 'w' ? 'weight' : 'reps'}">`).join('')}
<button id="t-${i}-${j}" class="tick" data-do="tick" data-i="${i}" data-j="${j}" aria-pressed="${s.done}" aria-label="Set ${j + 1} done"><svg viewBox="0 0 24 24"><path d="M5 13l5 5 9-11"/></svg></button></div>`).join('')}
<div class="row"><button id="add-${i}" data-do="add-set" data-i="${i}">Add set</button><button data-do="drop-set" data-i="${i}" ${e.sets.length < 2 ? 'disabled' : ''}>Remove last set</button></div></div>`;
  }).join('')}
<form id="add-ex" class="add"><input id="ex-name" list="names" maxlength="80" placeholder="Add an exercise" aria-label="Exercise name" autocomplete="off"><button>Add</button></form>
<datalist id="names">${[...new Set([...state.routines.flatMap(r => r.exercises), ...state.workouts.flatMap(w => w.exercises.map(e => e.name))])].map(n => `<option value="${esc(n)}">`).join('')}</datalist>
<button class="main" data-do="finish">Finish workout</button><button class="text wide" data-do="discard">Discard workout</button></section>`;
}
function editor() {
  return `<section class="pad"><h1>${draft.id ? 'Edit routine' : 'New routine'}</h1><form id="routine">
<label for="r-name">Name</label><input id="r-name" maxlength="80" value="${esc(draft.name)}" placeholder="Leg day">
<label for="r-ex">Exercises, one per line</label><textarea id="r-ex" rows="8" placeholder="Goblet squat&#10;Hip thrust">${esc(draft.text)}</textarea>
<button class="main">Save routine</button></form><button class="text wide" data-do="cancel">Cancel</button>
${draft.id ? '<button class="text wide" data-do="drop-routine">Delete routine</button>' : ''}</section>`;
}
function history() {
  const all = [...state.workouts].sort((a, b) => b.start.localeCompare(a.start));
  return `<section class="pad"><h1>History</h1>${all.length ? all.map(w => `<details class="past" data-id="${esc(w.id)}" ${open === w.id ? 'open' : ''}>
<summary><b>${esc(w.name)}</b><span>${new Date(w.start).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}, ${w.exercises.reduce((n, e) => n + e.sets.length, 0)} sets</span></summary>
<dl>${w.exercises.map(e => `<dt>${esc(e.name)}</dt><dd>${e.sets.map(s => s.w ? `${s.w} ${w.unit} × ${s.r}` : `${s.r} reps`).join(', ')}</dd>`).join('')}</dl>
<button class="text" data-do="drop-workout" data-id="${esc(w.id)}">Delete workout</button></details>`).join('')
    : `<div class="empty">${buddy(false)}<p>Finished workouts will show up here.</p></div>`}</section>`;
}
const framed = self !== top;
function settings() {
  return `<section class="pad"><h1>Settings</h1><h2>Weights in</h2><div class="row">${['lb', 'kg'].map(u => `<button data-do="unit" data-u="${u}" aria-pressed="${state.unit === u}">${u}</button>`).join('')}</div>
<p class="soft">Used for new workouts. Old ones keep the unit they were logged in.</p>
<h2>Backup</h2><p>Workouts are saved only on this phone. Deleting the app deletes them, so save a backup now and then.</p>
${framed ? '<p class="soft">Saving a backup file works in the installed app, not in this preview.</p>' : '<button class="main" data-do="export">Save a backup</button>'}
<label class="file" for="restore">Restore from a backup<input id="restore" type="file" accept=".json,application/json"></label></section>`;
}
function render(focus) {
  main.innerHTML = view === 'history' ? history() : view === 'settings' ? settings() : draft ? editor() : state.active ? active() : today();
  document.querySelectorAll('nav button').forEach(b => b.toggleAttribute('aria-current', b.dataset.view === view));
  if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
}
const go = () => { render(); scrollTo(0, 0); };

const does = {
  start(d) { S.startWorkout(state, state.routines.find(r => r.id === d.id)); save(); go(); },
  new() { draft = { id: '', name: '', text: '' }; go(); },
  edit(d) { const r = state.routines.find(x => x.id === d.id); draft = { id: r.id, name: r.name, text: r.exercises.join('\n') }; go(); },
  cancel() { draft = null; go(); },
  async 'drop-routine'() {
    if (!await ask('Delete this routine? Past workouts stay.', 'Delete')) return;
    state.routines = state.routines.filter(r => r.id !== draft.id); draft = null; save(); go();
  },
  tick(d) {
    if (!S.toggleSet(state, state.active.exercises[d.i], +d.j)) { toast('Add the reps first'); document.getElementById(`r-${d.i}-${d.j}`).focus(); return; }
    save(); render(`t-${d.i}-${d.j}`);
  },
  'add-set'(d) { S.addSet(state.active.exercises[d.i]); save(); render(`add-${d.i}`); },
  async 'drop-set'(d) {
    const sets = state.active.exercises[d.i].sets, s = sets.at(-1);
    if ((s.r || s.w) && !await ask('Remove the last set and its numbers?', 'Remove')) return;
    sets.pop(); save(); render(`add-${d.i}`);
  },
  async 'drop-ex'(d) {
    const e = state.active.exercises[d.i];
    if (e.sets.some(s => s.r || s.w) && !await ask(`Remove ${e.name} and its sets?`, 'Remove')) return;
    state.active.exercises.splice(d.i, 1); save(); render();
  },
  finish() {
    if (!S.finishWorkout(state)) return toast('Log at least one set first');
    save(); go(); toast(canSave ? 'Workout saved' : 'Could not save on this phone');
  },
  async discard() { if (await ask('Discard this workout? It will not be saved.', 'Discard')) { state.active = null; save(); go(); } },
  async 'drop-workout'(d) {
    if (!await ask('Delete this workout for good?', 'Delete')) return;
    state.workouts = state.workouts.filter(w => w.id !== d.id); save(); render();
  },
  unit(d) { state.unit = d.u; save(); render(); },
  async export() {
    const now = new Date(), day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');
    const file = new File([JSON.stringify(state, null, 1)], `workouts-${day}.json`, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  },
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.view) { view = b.dataset.view; go(); } else if (b.dataset.do) does[b.dataset.do](b.dataset);
});
main.addEventListener('input', e => {
  const { i, j, k } = e.target.dataset;
  if (k) { state.active.exercises[i].sets[j][k] = e.target.value; save(); }
  if (e.target.id === 'r-name') draft.name = e.target.value;
  if (e.target.id === 'r-ex') draft.text = e.target.value;
});
main.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'add-ex') {
    const name = $('#ex-name').value.trim(); if (!name) return;
    state.active.exercises.push(S.newExercise(state, name, state.active.unit)); save(); render('ex-name');
  } else {
    const name = draft.name.trim(), exercises = draft.text.split('\n').map(x => x.trim().slice(0, 80)).filter(Boolean);
    if (!name || !exercises.length) return toast('Add a name and at least one exercise');
    const old = state.routines.find(r => r.id === draft.id);
    if (old) Object.assign(old, { name, exercises }); else state.routines.push({ id: S.uid(), name, exercises });
    draft = null; save(); go();
  }
});
main.addEventListener('change', async e => {
  if (e.target.id !== 'restore' || !e.target.files[0]) return;
  let next;
  try { next = S.normalise(JSON.parse(await e.target.files[0].text())); } catch { toast('That file is not a workout backup'); return render(); }
  if (await ask(`Replace everything on this phone with this backup (${next.workouts.length} workouts)?`, 'Replace')) { state = next; draft = null; save(); toast(canSave ? 'Backup restored' : 'Could not save on this phone'); }
  render();
});
main.addEventListener('toggle', e => {
  if (e.target.open) open = e.target.dataset.id; else if (open === e.target.dataset.id) open = null;
}, true);

state = load();
save();
render();

// Re-check the week when the app comes back to the front, unless she is mid-entry.
let reg;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  reg?.update().catch(() => {});
  if (view === 'today' && !state.active && !draft) render();
});
if (!framed && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').then(r => { reg = r; }).catch(() => {});
  navigator.storage?.persist?.().catch(() => {});
}
