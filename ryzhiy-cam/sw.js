// сначала сеть, без сети — из кэша. Комната и кот берутся из папки игры
const CACHE = 'ryzhiy-cam-v13', R = '../ryzhiy/';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', ...['game.js', 'cat.js', 'room.js', 'life.js', 'sound.js', 'cat.json', 'lib/three.module.js', 'lib/three.core.js', 'lib/rubik-cyr.woff2', 'lib/rubik-lat.woff2', 'snd/clean1.mp3', 'snd/clean2.mp3', 'snd/swear1.mp3', 'snd/swear2.mp3', 'snd/kis1.mp3', 'snd/kis2.mp3'].map((f) => R + f)];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('ryzhiy-cam-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  const cached = () => caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })), net = () => fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; });
  e.respondWith(/\/(snd|lib)\//.test(e.request.url) ? cached().then((r) => r || net()) : net().catch(cached));
});
