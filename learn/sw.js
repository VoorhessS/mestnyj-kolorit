// офлайн для «Учим код»: сначала сеть (всегда свежая версия), без сети — из кэша
const CACHE = 'learn-v2';
const FILES = ['./', './index.html', './js/', './js/index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './icon-mask.png', './draw.webmanifest', './draw-180.png', './draw-192.png', './draw-512.png', './draw-mask.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('./js/'))));
});
