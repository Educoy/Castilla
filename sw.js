const CACHE = 'almena-v5';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'js/engine.js', 'js/art.js', 'js/data.js', 'js/game.js', 'js/ui.js', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
// 'reload' / 'no-cache': siempre se revalida con el servidor, para no mezclar archivos de versiones distintas
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(new Request(e.request.url, { cache: 'no-cache' })).then(r => { const cp = r.clone(); if (r.ok) caches.open(CACHE).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
