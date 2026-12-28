# Emi's workout tracker

A personal workout tracker for one person, Emi, on her iPhone. It is a PWA: hosted as a static site, then added to the Home Screen from Safari. Drew builds it by chatting with an agent, previews it in the chat, then tests the hosted version.

## Keep it simple

- Plain HTML, CSS and JavaScript modules. No framework, build step, dependencies, accounts or backend unless Drew asks.
- One user, one phone. Prefer fewer taps over more features.
- Talk to Drew in plain words and make sensible choices without a long list of questions.

## Layout

- `public/` is the whole app, and the only folder to host.
  - `js/plan.js`: the four workouts. Content only; `docs/workout-plan.md` is the source, and a test compares them
  - `js/store.js`: all data logic, no DOM
  - `js/app.js`: screens and events
  - `sw.js`: offline cache. New files must be added to its `FILES` list.
- `tests/`: `store.test.js` (logic) and `smoke.cjs` (real browser, phone size, offline)
- `tools/`: version stamp and icon drawing

## Every change

1. Edit the app. Logic goes in `store.js` with a test.
2. `npm run stamp`, always after the last edit in `public/`. Without it her phone keeps the old version.
3. `npm test && npm run smoke`. `SHOTS=<folder> npm run smoke` saves screenshots; look at them after a visual change.
4. Republish the chat preview from the files in `public/`.
5. Commit and push to `main`. No pull requests unless Drew asks.

## Rules that protect her data

- Workouts live only in `localStorage` under `emi-workouts`. Never rename that key.
- Old saved data and old backups must always load. If the shape changes, raise `v` and convert the old one in `normalise`, with a test.
- Optional new fields, like `weight`, do not need a new `v`, but data without them must load. A test covers this.
- Weights are matched by exercise name, so renaming an exercise needs old workouts converted too.
- Never commit her real workouts or backups.
- Changing the hosted address loses her data, because storage belongs to the address. Export a backup first.

## iPhone details

- Safari and the Home Screen app have separate storage. She should add it to the Home Screen before logging anything.
- Inputs stay at 16px or larger (or iOS zooms in), tap targets at 44px or larger, and edges respect `env(safe-area-inset-*)`.
- An update downloads when the app is opened or brought back to the front, then the app reloads itself on the home screen (`refresh` in `app.js`). It waits while a workout is under way.

## Chat preview limits

The preview runs in a sandboxed frame: no service worker, downloads, share sheet or `window.confirm`. Use the in-page `ask()` box. Offline, install and backup files are tested by the smoke test and on the hosted version. Preview data is separate from the phone's.

## How it works now

- Home: calendar of last week and this week (Sunday to Saturday), with the workout's `short` name inside each day she trained, then the four workouts named by focus, then "Something Else". The four look equal, because Drew wants her to choose freely. Only one in progress stands out, marked "Continue".
- Workout: a strip of squares on top, scrolled left to right, previews every step and doubles as navigation. It follows the current step. Below it, one swipeable card per step: warm-up, exercises, cardio, finish. Each shows sets, reps and rest, a swap for when the gym is packed, and one big check-off button.
- Look: Emi chose a pink hydrangea picture with sage leaves and gold outlines (`public/img/flowers.jpg`). It is one light palette, set at the top of `app.css`. Drew wants the colors kept apart, so text never sits straight on the flowers.
- Font: Emi asked for Garamond. EB Garamond is bundled in `public/fonts/` so it works offline.
- Mascot: a chibi common myna in a sweatband and sneakers, in `js/mascot.js`. It naps until she has worked out that week, then cheers. Emi loves it and asked for its gold outline. The app icon uses the same drawing (`npm run icons`). Drew had an earlier cat removed.
- Exercise pictures are in `js/figures.js`, keyed by exercise name: stick figures from joint positions, start and finish, or one for a hold. A new or renamed exercise or swap needs one, and a test checks. `npm run figures` puts them all on one sheet; look at it after any change.
- Figure notes from Drew: arms stay straight on deadlifts, lateral raises and anything hanging. Hyperextension arms hang down, or hold a plate at the chest once weights are added. The prone bent-knee hip extension picture is unclear; Drew will come back to it.
- "Something Else", under the four workouts, is a free-form log, for today or an earlier day picked on a calendar: her own title and a short summary (`custom` and `note` on the saved workout). The title shows on the calendar and in History. Text is kept as `draft` until saved.
- Calendar tab: every month from January last year (or her first workout, if earlier) to December this year, scrolled up and down, opening on this month. Days look the same as on Home (`cell` in `app.js`).
- Tapping a past day or today, on Home or in the Calendar tab, opens the `#day` panel: what she did, then "Add workout" with the four workouts and "Something Else". A plan workout is filled in on a short checklist (`log`) with everything checked and weights from before that day. It is saved at midday of that day. Future days cannot be tapped.
- Weights: two boxes per weighted exercise, "Last time" (read from finished workouts) and "This time", which starts with the same number. One weight per exercise, not per set. The machine and its swap each keep their own. `WEIGHTS` in `plan.js` lists which have a box. Pounds are an assumption; "lb each" means per dumbbell.
- Drew does not want heel-slide hamstring curls. They are left out of `docs/workout-plan.md`.
- Names: Emi sees only muscle names, in title case. The plan's own names are for editors: Lower A = Quads & Hamstrings, Upper A (push) = Chest, Shoulders & Core, Lower B = Glutes, Abductors & Calves, Upper B (pull) = Back & Core.
- Drew asked for check-off only for now. No set-by-set logging, timers or routine editor.
- The plan's beginner weeks are built in: 2 sets of everything until 14 days after her first workout.
- She can finish at any point. If steps are open, `ask()` checks first; even with nothing checked it counts as a workout day.
- A workout left for 12 hours closes itself and keeps what was checked.
- Saved data is version 2. Version 1 (weights and reps) converts in `normalise`.

## Status

- Hosting: GitHub Pages at https://drew-nakamura.github.io/Emi_workout_tracker/. `.github/workflows/pages.yml` tests and deploys `public/` on every push to `main`, so a push reaches Emi's phone. It needs the repo to be public and Pages set to "GitHub Actions". Live since December 2026. After a push, check that the run passed and the live `sw.js` has the new version.
- The repo is meant to be public: never commit private details. Do not rename it, because that changes the address and she would lose her data.
