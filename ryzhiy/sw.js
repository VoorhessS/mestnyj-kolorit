// сначала сеть (свежая версия), без сети — из кэша: кот живёт и без интернета
const CACHE = 'ryzhiy-v1';
const FILES = ['./', './index.html', './game.js', './cat.js', './room.js', './life.js', './sound.js', './cat.json', './lib/three.module.js', './lib/three.core.js', './lib/rubik-cyr.woff2', './lib/rubik-lat.woff2', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', ...['kis1', 'kis2', 'swear1', 'swear2', 'clean1', 'clean2'].map((n) => `./snd/${n}.mp3`)];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('ryzhiy-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const cached = () => caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })), net = () => fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; });
  e.respondWith(/\/(snd|lib)\//.test(e.request.url) ? cached().then((r) => r || net()) : net().catch(cached));
});
