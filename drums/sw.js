// офлайн: сначала сеть (свежая версия), без сети — из кэша. Звуки сразу из кэша.
const CACHE = 'drums-v4';
const SND = [...'kshotufcdrxn', 'pm40', 'pm45', 'pm50', 'pm55', 'g40', 'g45', 'g50', 'g55', 'g64', 'g69', 'b28', 'b36'].map((m) => `./snd/${m}.mp3`);
const FILES = ['./', './index.html', './lib.js', './beat.js', './app.js', './tracks.enc.json', './manifest.webmanifest', './rubik-cyr.woff2', './rubik-lat.woff2', './ruslan-cyr.woff2', './icon-180.png', './icon-192.png', './icon-512.png', './icon-mask.png', ...SND];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('drums-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const cached = () => caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true }));
  const net = () => fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; });
  e.respondWith(e.request.url.includes('/snd/') ? cached().then((r) => r || net()) : net().catch(() => cached()));
});
