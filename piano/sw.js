// офлайн: сначала сеть (свежая версия), без сети — из кэша. Звуки не меняются, их сразу из кэша.
const CACHE = 'piano-v3';
const SND = [48, 51, 54, 57, 60, 63, 66, 69, 72, 75, 78, 81, 84, 87, 90, 93, 96].map((m) => `./snd/${m}.mp3`).concat([45, 49, 53, 57, 61, 65, 69, 73, 77, 81, 85, 89, 93, 97].map((m) => `./snd/up/${m}.mp3`));
const FILES = ['./', './index.html', './songs.js', './songs.enc.json', './app.js', './manifest.webmanifest', './rubik-cyr.woff2', './rubik-lat.woff2', './icon-180.png', './icon-192.png', './icon-512.png', './icon-mask.png', ...SND];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('piano-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const cached = () => caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true }));
  const net = () => fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; });
  e.respondWith(e.request.url.includes('/snd/') ? cached().then((r) => r || net()) : net().catch(() => cached()));
});
