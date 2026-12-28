import * as S from './store.js';
import { PLAN, WEIGHTS } from './plan.js';
import { FIGURES } from './figures.js';
import { mascot } from './mascot.js';

const $ = s => document.querySelector(s);
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const main = $('main');
let view = 'home', open = null, back = 'home', day = null, past = null, canSave = true, state;

function load() {
  let raw = null;
  try { raw = localStorage.getItem(S.KEY); } catch { canSave = false; }
  if (!raw) return S.fresh();
  try {
    const d = JSON.parse(raw), next = S.normalise(d);
    if (d.v === 1) try { localStorage.setItem(S.KEY + '-v1', raw); } catch { /* the converted copy still works */ }
    return next;
  } catch {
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

const check = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5 9-11"/></svg>';
const framed = self !== top;

const long = d => d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
const title = w => S.planOf(w.plan)?.name || w.name;
const names = days => `<div class="names" aria-hidden="true">${days.map(d => `<span>${d.date.toLocaleDateString([], { weekday: 'narrow' })}</span>`).join('')}</div>`;
// One calendar day, on Home and in the Calendar tab. Tapping it opens the day panel.
function cell(d) {
  const w = d.workouts, label = w.length ? (S.planOf(w[0].plan)?.short || (w[0].custom ? w[0].name : 'Workout')).replace('& ', '&\u00a0') : '';
  return `<li class="${d.done ? 'done' : ''} ${d.today ? 'now' : ''} ${d.future ? 'later' : ''}"><button data-do="day" data-day="${d.key}" ${d.future ? 'disabled' : ''} aria-label="${esc([long(d.date), ...w.map(title)].join(', '))}"><b>${d.date.getDate()}${w.length > 1 ? `<sup>+${w.length - 1}</sup>` : ''}</b><small${label.split(/\s/).some(x => x.length > 8) ? ' class="long"' : ''}>${esc(label)}</small></button></li>`;
}
function calendar() {
  const week = S.twoWeeks(state).slice(0, 7);
  return `<section class="months"><h1>Calendar</h1>${S.months(state).map(m => {
    const n = m.days.filter(d => d.done).length;
    return `<section id="m-${m.key}"><h2>${m.date.toLocaleDateString([], { month: 'long', year: 'numeric' })}${n ? `<span>${n} workout day${n > 1 ? 's' : ''}</span>` : ''}</h2>
<div class="cal">${names(week)}<ol style="--first:${m.date.getDay() + 1}">${m.days.map(cell).join('')}</ol></div></section>`;
  }).join('')}</section>`;
}
// The panel for one day: what she did, and a way to add something she forgot to log.
function dayPanel(key, adding) {
  const done = state.workouts.filter(w => S.dayKey(new Date(w.start)) === key).sort((a, b) => a.start.localeCompare(b.start));
  $('#day').innerHTML = `<h2 tabindex="-1" autofocus>${long(S.dayOf(key))}</h2>${adding
    ? PLAN.map(p => `<button class="pick" data-do="past" data-id="${p.id}" data-day="${key}"><b>${esc(p.name)}</b></button>`).join('') + `<button class="pick own" data-do="write" data-day="${key}"><b>Something Else</b></button>`
    : (done.map(w => `<button class="did-it" data-do="show" data-id="${esc(w.id)}"><b>${esc(title(w))}</b><small>See details</small></button>`).join('') || '<p class="soft">No workout on this day.</p>')
      + `<button class="main" data-do="add" data-day="${key}">Add workout</button>`}<button class="text wide" data-do="close">Close</button>`;
}

function home() {
  const days = S.twoWeeks(state), n = days.slice(7).filter(d => d.done).length, a = state.active;
  return `<section class="hero"><div class="hello"><h1>${n ? 'Nice work, Emi' : 'Ready, Emi?'}</h1>
<p>${n ? `${n} workout day${n > 1 ? 's' : ''} this week` : 'Pick a workout to start your week'}</p></div>${mascot(n > 0)}
<div class="cal">${names(days.slice(0, 7))}
<ol aria-label="Last week">${days.slice(0, 7).map(cell).join('')}</ol><ol aria-label="This week">${days.slice(7).map(cell).join('')}</ol></div></section>
<section class="pad"><h2>Pick a workout</h2>${PLAN.map(p => {
    const on = a?.plan === p.id, tag = on ? 'Continue' : '';
    return `<button class="pick ${tag ? 'hot' : ''}" data-do="pick" data-id="${p.id}"><span><b>${esc(p.name)}</b>
<small>${on ? `${S.doneCount(a)} of ${p.steps.length} done` : `${p.steps.length - 2} exercises`}</small></span>${tag ? `<em>${tag}</em>` : ''}</button>`;
  }).join('')}
<button class="pick own" data-do="write"><span><b>Something Else</b><small>${state.draft ? 'Finish writing it down' : 'Write down anything you did'}</small></span></button>
<details class="tips"><summary>Tips from the plan</summary><ul>
<li>Pick a weight that leaves 2–3 more reps in you. Start light while learning.</li>
<li>Lift for 1–2 seconds, lower for 2–3.</li>
<li>For the first two weeks, do 2 sets of everything. Then do the full sets if you feel recovered.</li>
<li>When every set hits the top number of reps with good form, go up by the smallest weight.</li>
<li>On one-sided moves, do both sides and then rest.</li>
<li>Check bands for damage and anchor them securely.</li>
<li>Stop if anything causes sharp pain, dizziness or unusual discomfort.</li></ul></details></section>`;
}

function workout() {
  const p = S.planOf(state.active.plan);
  return `<header class="bar"><button class="back" data-do="home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Home</button><p class="count"></p><button data-do="finish">Finish</button></header>
<section class="preview"></section>
<div class="pager" aria-label="Workout steps">${p.steps.map(() => '<article></article>').join('')}<article></article></div>`;
}
function preview() {
  const a = state.active, p = S.planOf(a.plan);
  return `<h1>${esc(p.name)}</h1><ol>${p.steps.map((s, i) => `<li><button data-do="jump" data-i="${i}" class="${a.done[s.id] ? 'ok' : ''}" ${i === a.at ? 'aria-current="step"' : ''} aria-label="${esc(S.nameOf(s, a))}${a.done[s.id] ? ', done' : ''}">
<i>${a.done[s.id] ? check : i + 1}</i><span>${esc(s.kind === 'cardio' ? 'Cardio' : S.nameOf(s, a))}</span></button></li>`).join('')}</ol>`;
}
const pics = name => `<div class="pics">${(FIGURES[name] || []).map(p => `<figure>${p.svg}<figcaption>${esc(p.caption)}</figcaption></figure>`).join('')}</div>`;
// Last recorded weight next to an editable box that starts with the same number.
function weights(name, i) {
  const unit = WEIGHTS[name], last = S.lastWeight(state, name);
  return unit ? `<div class="weights"><div><small>Last time</small><b>${last == null ? 'None yet' : `${last} <span>${unit}</span>`}</b></div>
<label for="w-${i}"><small>This time</small><b><input id="w-${i}" data-w="${esc(name)}" inputmode="decimal" enterkeyhint="done" autocomplete="off" maxlength="7" value="${esc(S.thisWeight(state, name))}" aria-label="${esc(name)} weight this time, ${unit}"> <span>${unit}</span></b></label></div>` : '';
}
const stats = x => `<dl class="stats">${x.map(([big, small]) => `<div><dd>${big}</dd><dt>${small}</dt></div>`).join('')}</dl>`;
function card(i) {
  const a = state.active, steps = S.planOf(a.plan).steps, s = steps[i];
  if (!s) {
    const left = steps.filter(x => !a.done[x.id]), n = steps.length - left.length;
    return `<div class="what end">${mascot(n > 0)}<h2>${left.length ? `${n} of ${steps.length} done` : 'All done!'}</h2>
<p>${left.length ? `Still open: ${esc(left.map(x => S.nameOf(x, a)).join(', '))}.` : 'Everything is checked off.'}</p></div>
<button class="main" data-do="finish">Finish workout</button><button class="text" data-do="discard">Discard workout</button>`;
  }
  const swapped = !!a.swap[s.id] && !!s.alt, other = swapped ? s.name : s.alt, done = !!a.done[s.id];
  let body, option = '';
  if (s.kind === 'warmup') {
    body = `<ul class="moves">${s.moves.map(([m, n]) => `<li><span>${esc(m)}</span><b>${n}</b></li>`).join('')}</ul><p class="soft">${esc(s.practice)}</p>`;
  } else if (s.kind === 'cardio') {
    body = stats(swapped ? [['30', 'minutes'], ['1–3', 'level']] : [['30', 'minutes'], ['2–3', 'mph'], ['0–3%', 'incline']]) + `<p class="soft">${esc(s.note)}</p>`;
  } else {
    const sets = S.setsFor(s, S.easing(state));
    body = stats([[sets, 'sets'], [s.reps, swapped ? s.altPer : s.per], [s.rest, 'sec rest']]) + weights(S.nameOf(s, a), i)
      + (sets < s.sets ? `<p class="soft easy">${sets} sets for your first two weeks, then ${s.sets}.</p>` : '')
      + (swapped && s.note ? `<p class="soft">${esc(s.note)}</p>` : '') + pics(S.nameOf(s, a));
  }
  if (other) {
    const why = s.kind === 'cardio' ? 'Or do this instead' : swapped ? 'Or go back to' : s.why || 'Gym packed? Try this';
    option = `<div class="other"><div><small>${why}</small><b>${esc(other)}</b></div><button data-do="swap" data-i="${i}" aria-label="Swap to ${esc(other)}">Swap</button></div>`;
  } else if (s.kind === 'exercise') option = `<div class="other"><div><small>Gym packed?</small><b>All you need is ${s.needs || 'a yoga mat'}</b></div></div>`;
  return `<div class="what"><h2>${esc(S.nameOf(s, a))}</h2>${body}</div>${option}
<button class="main ${done ? 'ok' : ''}" data-do="check" data-i="${i}" aria-pressed="${done}">${check}${done ? 'Done' : 'Check off'}</button>`;
}
// Redraws the workout in place, so the swipe position is never lost.
function paint() {
  const x = $('.preview ol')?.scrollLeft || 0;
  $('.preview').innerHTML = preview();
  $('.preview ol').scrollLeft = x;
  $('.count').textContent = `${S.doneCount(state.active)} of ${S.planOf(state.active.plan).steps.length} done`;
  [...$('.pager').children].forEach((el, i) => { el.innerHTML = card(i); el.inert = i !== state.active.at; });
}
const step = () => { const c = $('.pager').children; return c[1].offsetLeft - c[0].offsetLeft; };
const glide = smooth => (smooth && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'instant');
// Keeps the current square in the middle of the strip.
function center(i, smooth = true) {
  const ol = $('.preview ol'), li = ol.children[Math.min(i, ol.children.length - 1)];
  ol.scrollTo({ left: li.offsetLeft - (ol.clientWidth - li.offsetWidth) / 2, behavior: glide(smooth) });
}
function slide(i, smooth = true) {
  $('.pager').scrollTo({ left: i * step(), behavior: glide(smooth) });
}
main.addEventListener('scroll', e => {
  if (!e.target.matches?.('.pager') || !state.active) return;
  const i = Math.max(0, Math.min(e.target.children.length - 1, Math.round(e.target.scrollLeft / step())));
  if (i === state.active.at) return;
  state.active.at = i; save();
  [...e.target.children].forEach((el, n) => { el.inert = n !== i; });
  document.querySelectorAll('.preview li button').forEach((b, n) => (n === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
  center(i);
}, true);
let turning;
addEventListener('resize', () => {
  if (view !== 'workout') return;
  const at = turning ?? state.active.at; turning = at;
  requestAnimationFrame(() => { if (view === 'workout') { slide(at, false); center(at, false); } turning = undefined; });
});

// A free-form workout. What she types is kept as a draft until she saves it.
function write() {
  const d = state.draft || { title: '', note: '' };
  return `<section class="pad"><h1>Something Else</h1>${day ? `<p class="when">${long(S.dayOf(day))}</p>` : ''}<form id="own">
<label for="own-title">Title</label><input id="own-title" maxlength="40" autocomplete="off" enterkeyhint="next" value="${esc(d.title)}" placeholder="Cardio Day">
<label for="own-note">What did you do?</label><textarea id="own-note" rows="6" maxlength="2000" placeholder="45 minutes of StairMaster, then 20 minutes of bike">${esc(d.note)}</textarea>
<button class="main">Save workout</button></form></section>`;
}
// One of the four workouts for an earlier day: a short checklist, with everything checked to begin with.
function log() {
  const a = past, p = S.planOf(a.plan);
  return `<section class="pad"><h1>${esc(p.name)}</h1><p class="when">${long(S.dayOf(a.day))}</p><p class="soft">Uncheck anything you skipped.</p>
<ul class="log">${p.steps.map((s, i) => {
    const name = S.nameOf(s, a), unit = WEIGHTS[name], on = !!a.done[s.id], other = s.alt && (a.swap[s.id] ? s.name : s.alt);
    return `<li class="${on ? '' : 'off'}"><button class="tick" data-do="tick" data-id="${s.id}" aria-pressed="${on}"><i>${on ? check : ''}</i><b>${esc(name)}</b></button>${unit && on
      ? `<label for="p-${i}"><input id="p-${i}" data-w="${esc(name)}" inputmode="decimal" enterkeyhint="done" autocomplete="off" maxlength="7" value="${esc(S.thisWeight(state, name, a))}" aria-label="${esc(name)} weight, ${unit}"><span>${unit}</span></label>` : ''}${other && on
      ? `<button class="text" data-do="tick-swap" data-id="${s.id}">Swap to ${esc(other)}</button>` : ''}</li>`;
  }).join('')}</ul><button class="main" data-do="save-past">Save workout</button></section>`;
}
function history() {
  const all = [...state.workouts].sort((a, b) => b.start.localeCompare(a.start));
  return `<section class="pad"><h1>History</h1>${all.length ? all.map(w => `<details class="past" data-id="${esc(w.id)}" ${open === w.id ? 'open' : ''}>
<summary><b>${esc(title(w))}</b><span>${new Date(w.start).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}${w.custom ? '' : `, ${w.steps.length} of ${w.total} done`}</span></summary>
${w.note ? `<p class="note">${esc(w.note)}</p>` : ''}<ul>${w.steps.map(s => `<li>${esc(s.name)}${s.weight != null ? ` <b>${s.weight} ${WEIGHTS[s.name] || 'lb'}</b>` : ''}${s.detail ? `<span class="soft"> ${esc(s.detail)}</span>` : ''}</li>`).join('')}</ul>
<button class="text" data-do="drop-workout" data-id="${esc(w.id)}">Delete workout</button></details>`).join('')
    : `<div class="empty">${mascot(false)}<p>Finished workouts will show up here.</p></div>`}
<h2>Backup</h2><p class="soft">Workouts are saved only on this phone. Deleting the app deletes them, so save a backup now and then.</p>
${framed ? '<p class="soft">Saving a backup works in the installed app, not in this preview.</p>' : '<button class="wide" data-do="export">Save a backup</button>'}
<label class="file" for="restore">Restore from a backup<input id="restore" type="file" accept=".json,application/json"></label></section>`;
}
function render() {
  if (view === 'workout' && !state.active) view = 'home';
  document.body.classList.toggle('lift', view === 'workout');
  main.innerHTML = { home, calendar, history, workout, write, log }[view]();
  if (view === 'workout') { const at = state.active.at; paint(); slide(at, false); center(at, false); }
  document.querySelectorAll('nav button').forEach(b => b.toggleAttribute('aria-current', b.dataset.view === view));
}
const go = v => {
  if (v) view = v;
  render(); scrollTo(0, 0);
  if (view === 'calendar') $(`#m-${S.dayKey(day ? S.dayOf(day) : new Date()).slice(0, 7)}`)?.scrollIntoView();
  refresh();
};
const saved = () => { save(); go(back); toast(canSave ? 'Workout saved' : 'Could not save on this phone'); };
// A new version has been downloaded: switch to it, but only from the home screen with no workout under way.
let stale = false;
function refresh() { if (stale && view === 'home' && !state.active && !$('dialog[open]')) location.reload(); }

const does = {
  day(d) { dayPanel(d.day); $('#day').showModal(); },
  add(d) { dayPanel(d.day, true); $('#day h2').focus(); },
  close() { $('#day').close(); },
  show(d) { $('#day').close(); open = d.id; go('history'); $('.past[open]')?.scrollIntoView({ block: 'center' }); },
  // From the day panel this has a day. From Home it is for today, or for the day of an unfinished note.
  write(d) {
    $('#day').close(); back = view;
    day = d.day ? (d.day === S.dayKey(new Date()) ? null : d.day) : state.draft?.day ?? null;
    if (state.draft) { const { day: _, ...text } = state.draft; state.draft = day ? { ...text, day } : text; save(); }
    go('write');
  },
  past(d) {
    $('#day').close(); back = view; day = d.day;
    if (past?.plan !== d.id || past.day !== d.day) past = S.pastWorkout(d.id, d.day);
    go('log');
  },
  tick(d) { if (past.done[d.id]) delete past.done[d.id]; else past.done[d.id] = true; render(); $(`.tick[data-id="${d.id}"]`).focus({ preventScroll: true }); },
  'tick-swap'(d) { if (past.swap[d.id]) delete past.swap[d.id]; else past.swap[d.id] = true; render(); $(`[data-do=tick-swap][data-id="${d.id}"]`).focus({ preventScroll: true }); },
  'save-past'() {
    const bad = [...document.querySelectorAll('.log input')].find(x => x.value.trim() && S.num(x.value) == null);
    if (bad) { toast('That weight does not look right'); bad.focus(); return; }
    if (!S.logPast(state, past)) { toast('Check at least one thing first'); return; }
    past = null; saved();
  },
  home() { if (!S.doneCount(state.active) && !Object.keys(state.active.weights).length) { state.active = null; save(); } go('home'); }, // just looking
  async pick(d) {
    const a = state.active;
    if (a?.plan !== d.id) {
      if (a && S.doneCount(a)) {
        if (!await ask(`${S.planOf(a.plan).name} is still going. Save it as is and start this one?`, 'Save and start')) return;
        S.finishWorkout(state);
      }
      S.startWorkout(state, d.id); save();
    }
    go('workout');
  },
  jump(d) { slide(+d.i); },
  check(d) {
    const i = +d.i, box = document.getElementById(`w-${i}`);
    if (box?.value.trim() && S.num(box.value) == null) { toast('That weight does not look right'); box.focus(); return; }
    const on = S.toggle(state, S.planOf(state.active.plan).steps[i].id);
    save(); paint();
    if (on) slide(S.nextOpen(state.active, i)); else $('.pager').children[i].querySelector('.main').focus({ preventScroll: true });
  },
  swap(d) {
    S.swap(state, S.planOf(state.active.plan).steps[d.i].id); save(); paint();
    $('.pager').children[d.i].querySelector('[data-do=swap]').focus({ preventScroll: true });
  },
  async finish() {
    const n = S.doneCount(state.active), left = S.planOf(state.active.plan).steps.length - n;
    const text = n ? `Not everything is done yet: ${left} ${left > 1 ? 'steps are' : 'step is'} still open. Are you sure you want to finish?`
      : 'Nothing is checked off yet. Are you sure you want to finish? Today will still count as a workout day.';
    if (left && !await ask(text, 'Finish anyway')) return;
    S.finishWorkout(state); save(); go('home'); toast(canSave ? 'Workout saved' : 'Could not save on this phone');
  },
  async discard() { if (await ask('Discard this workout? It will not be saved.', 'Discard')) { state.active = null; save(); go('home'); } },
  async 'drop-workout'(d) {
    if (!await ask('Delete this workout for good?', 'Delete')) return;
    state.workouts = state.workouts.filter(w => w.id !== d.id); save(); render();
  },
  async export() {
    const file = new File([JSON.stringify(state, null, 1)], `workouts-${S.dayKey(new Date())}.json`, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  },
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.view) { day = null; go(b.dataset.view); } else if (b.dataset.do) does[b.dataset.do](b.dataset);
});
main.addEventListener('input', e => {
  const name = e.target.dataset.w; if (!name) return;
  e.target.value = e.target.value.replace(/[^\d.,]/g, '');
  if (view === 'log') past.weights[name] = e.target.value; else { state.active.weights[name] = e.target.value; save(); }
});
main.addEventListener('input', e => {
  if (!e.target.closest('#own')) return;
  const title = $('#own-title').value, note = $('#own-note').value;
  if (title || note) state.draft = { title, note, ...(day ? { day } : {}) }; else delete state.draft;
  save();
});
main.addEventListener('submit', e => {
  e.preventDefault();
  if (!S.logCustom(state, $('#own-title').value, $('#own-note').value, S.timeOn(day))) { toast('Give it a title first'); $('#own-title').focus(); return; }
  saved();
});
main.addEventListener('keydown', e => { if (e.target.id === 'own-title' && e.key === 'Enter') { e.preventDefault(); $('#own-note').focus(); } });
$('#day').addEventListener('click', e => { if (e.target.id === 'day') e.target.close(); }); // a tap outside the panel
main.addEventListener('focusin', e => { if (e.target.dataset.w) e.target.select(); });
main.addEventListener('focusout', e => { if (e.target.dataset.w && view === 'workout') scrollTo(0, 0); }); // iPhones can leave the page shifted after the keyboard closes
main.addEventListener('keydown', e => { if (e.target.dataset.w && e.key === 'Enter') e.target.blur(); });
main.addEventListener('change', async e => {
  if (e.target.id !== 'restore' || !e.target.files[0]) return;
  let next;
  try { next = S.normalise(JSON.parse(await e.target.files[0].text())); } catch { toast('That file is not a workout backup'); return render(); }
  if (await ask(`Replace everything on this phone with this backup (${next.workouts.length} workouts)?`, 'Replace')) { state = next; S.settle(state); save(); toast(canSave ? 'Backup restored' : 'Could not save on this phone'); }
  render();
});
main.addEventListener('toggle', e => {
  if (e.target.open) open = e.target.dataset.id; else if (open === e.target.dataset.id) open = null;
}, true);

state = load();
S.settle(state);
save();
if (state.active) view = 'workout'; // back to where she was
render();

// Coming back to the front: refresh the calendar and close a forgotten workout.
let reg;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  reg?.update().catch(() => {});
  if (S.settle(state)) { save(); render(); } else if (view === 'home' || view === 'calendar') render();
});
if (!framed && 'serviceWorker' in navigator) {
  if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { stale = true; refresh(); });
  navigator.serviceWorker.register('./sw.js').then(r => { reg = r; }).catch(() => {});
  navigator.storage?.persist?.().catch(() => {});
}
