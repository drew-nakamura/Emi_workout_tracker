// Offline support. VERSION is written by `npm run stamp`; do not edit it by hand.
const VERSION = '49e6752f58';
const CACHE = 'emi-' + VERSION;
// './' and not 'index.html': hosts may redirect the latter, which breaks offline opening.
const FILES = ['./', './app.css', './js/app.js', './js/store.js', './js/plan.js', './js/figures.js', './js/mascot.js', './img/flowers.jpg', './fonts/eb-garamond.woff2', './manifest.webmanifest', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('emi-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => hit || fetch(e.request)));
});
