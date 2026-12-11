const CACHE = 'noor-app-v12';
const SHELL = [
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./css/app.css",
  "./fonts/fonts.css",
  "./js/admin.js",
  "./js/app.js",
  "./js/audio.js",
  "./js/core.js",
  "./js/db.js",
  "./js/mushaf.js",
  "./js/ui.js",
  "./data/quran.json",
  "./data/tafsir.json",
  "./data/similar.json",
  "./data/niyyat-adab.json",
  "./data/nawawi.json",
  "./js/learn.js",
  "./js/path.js",
  "./js/avatars.js",
  "./js/wird.js",
  "./js/scene.js",
  "./js/voice.js",
  "./js/deeds.js"
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(SHELL.map(u => c.add(u).catch(err => console.warn('precache miss', u)))))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== 'noor-audio-1').map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => {
      if (hit) {
        fetch(e.request).then(r => { if (r && r.ok) caches.open(CACHE).then(c => c.put(e.request, r.clone())); }).catch(() => {});
        return hit;
      }
      return fetch(e.request).then(r => {
        if (r && r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return r;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
