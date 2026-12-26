# Emi's workout tracker

A personal workout tracker for one person, Emi, on her iPhone. It is a PWA: hosted as a static site, then added to the Home Screen from Safari. Drew builds it by chatting with an agent, previews it in the chat, then tests the hosted version.

## Keep it simple

- Plain HTML, CSS and JavaScript modules. No framework, build step, dependencies, accounts or backend unless Drew asks.
- One user, one phone. Prefer fewer taps over more features.
- Talk to Drew in plain words and make sensible choices without a long list of questions.

## Layout

- `public/` is the whole app, and the only folder to host.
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
- Never commit her real workouts or backups.
- Changing the hosted address loses her data, because storage belongs to the address. Export a backup first.

## iPhone details

- Safari and the Home Screen app have separate storage. She should add it to the Home Screen before logging anything.
- Inputs stay at 16px or larger (or iOS zooms in), tap targets at 44px or larger, and edges respect `env(safe-area-inset-*)`.
- An update downloads when she opens the app and shows the next time it fully restarts.

## Chat preview limits

The preview runs in a sandboxed frame: no service worker, downloads, share sheet or `window.confirm`. Use the in-page `ask()` box. Offline, install and backup files are tested by the smoke test and on the hosted version. Preview data is separate from the phone's.

## Status

- Style, starter routines and default pounds are first guesses. Ask Drew what Emi likes before building on them.
- Not hosted yet. The repo is private, and GitHub Pages needs a public repo on a free account. Cloudflare Pages can host a private repo for free: no build command, output folder `public`.
