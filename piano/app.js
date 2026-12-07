// Пианино-радуга. Ноты — числа MIDI: 60 = до первой октавы, +1 = соседняя клавиша.
const $ = (id) => document.getElementById(id);
const NAMES = ['До', 'До♯', 'Ре', 'Ре♯', 'Ми', 'Фа', 'Фа♯', 'Соль', 'Соль♯', 'Ля', 'Ля♯', 'Си'];
// семь нот — семь цветов радуги, чёрные клавиши розовые
const COL = ['#ff4d4d', '#ff8fd0', '#ff9a2e', '#ff8fd0', '#ffd92e', '#3ed160', '#ff8fd0', '#45ccff', '#ff8fd0', '#4b7dff', '#ff8fd0', '#b266ff'];
const isBlack = (p) => [1, 3, 6, 8, 10].includes(p % 12);
const color = (p) => COL[p % 12];

/* ---------- звук ---------- */
// два инструмента: рояль и домашнее пианино; грузится только выбранный
const SETS = { up: { dir: 'snd/up/', list: [45, 49, 53, 57, 61, 65, 69, 73, 77, 81, 85, 89, 93, 97] }, grand: { dir: 'snd/', list: [48, 51, 54, 57, 60, 63, 66, 69, 72, 75, 78, 81, 84, 87, 90, 93, 96] } };
let ac = null, master = null, kind = 'up'; try { if (localStorage.getItem('piano-sound') === 'grand') kind = 'grand'; } catch {}
function fetchSet(k) { const s = SETS[k]; if (s.raw) return; s.raw = {}; s.buf = {}; for (const m of s.list) s.raw[m] = fetch(`${s.dir}${m}.mp3`).then((r) => r.ok ? r.arrayBuffer() : null).catch(() => null); }
function decodeSet(k) {
  const s = SETS[k]; fetchSet(k); if (s.ready) return s.ready;
  return s.ready = Promise.all(s.list.map((m) => s.raw[m].then((a) => a && ac.decodeAudioData(a)).then((b) => {
    if (!b) return; const d = b.getChannelData(0); let peak = 0.001, on = 0;
    for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
    while (on < d.length && Math.abs(d[on]) < peak * 0.03) on++; // тишина в начале mp3 дала бы задержку
    s.buf[m] = { b, off: Math.max(0, on / b.sampleRate - 0.002), g: k === 'up' ? 1 : 0.5 / peak }; // громкость пианино выровнена в самих файлах
  }).catch(() => {})));
}
fetchSet(kind);
function audio() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master = ac.createGain(); master.gain.value = 0.9; master.connect(comp); comp.connect(ac.destination);
    decodeSet(kind);
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
function sound(p, vol = 1) { // возвращает функцию «отпустить клавишу»
  audio(); const t = ac.currentTime, g = ac.createGain(); g.connect(master);
  const S = SETS[kind], near = S.list.reduce((a, m) => Math.abs(m - p) < Math.abs(a - p) ? m : a), s = S.buf[near]; let src;
  if (s) { src = ac.createBufferSource(); src.buffer = s.b; src.playbackRate.value = 2 ** ((p - near) / 12); g.gain.value = s.g * vol; src.connect(g); src.start(t, s.off); }
  else { src = ac.createOscillator(); src.type = 'triangle'; src.frequency.value = 440 * 2 ** ((p - 69) / 12); g.gain.setValueAtTime(0.4 * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.8); src.connect(g); src.start(t); src.stop(t + 1.9); }
  src.onended = () => g.disconnect(); let off = false;
  return (fade = 0.22) => { if (off) return; off = true; const n = ac.currentTime; try { g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, fade); src.stop(n + fade * 6); } catch {} };
}

/* ---------- рояль или пианино ---------- */
const markKind = () => { for (const b of document.querySelectorAll('#kind button')) b.setAttribute('aria-pressed', b.dataset.k === kind); };
for (const b of document.querySelectorAll('#kind button')) b.onclick = () => {
  const k = kind = b.dataset.k; try { localStorage.setItem('piano-sound', k); } catch {} markKind(); audio();
  decodeSet(k).then(() => { if (kind === k) [60, 64, 67, 72].forEach((p, i) => setTimeout(() => { if (kind === k && !$('home').hidden) { const off = sound(p); setTimeout(off, 900); } }, i * 170)); }); // сразу дать послушать
};
markKind();

/* ---------- звёзды ---------- */
let best = {}; try { best = JSON.parse(localStorage.getItem('piano-stars') || '{}') || {}; } catch {}
const starsHtml = (n) => '<em>' + '★'.repeat(n) + '</em>' + '★'.repeat(3 - n);

/* ---------- главный экран ---------- */
let SONGS = [];
function home() {
  const f = $('free'); if (!f.querySelector('i')) for (let i = 0; i < 14; i++) {
    const w = 100 / 14, k = document.createElement('i'); k.style.cssText = `left:${i * w}%;width:${w}%;background:linear-gradient(#fff 45%, ${COL[[0, 2, 4, 5, 7, 9, 11][i % 7]]})`; f.prepend(k);
    if (![2, 6].includes(i % 7)) { const b = document.createElement('b'); b.style.cssText = `left:${(i + 0.7) * w}%;width:${w * 0.6}%`; f.insertBefore(b, f.querySelector('span')); }
  }
  $('songs').innerHTML = '';
  for (const s of SONGS) {
    const b = document.createElement('button'); b.className = 'song';
    b.innerHTML = `<span class="pic">${s.pic}</span><span class="nm">${s.name}</span><span class="st" aria-label="Звёзд: ${best[s.id] || 0}">${starsHtml(best[s.id] || 0)}</span><canvas width="440" height="60"></canvas>`;
    b.onclick = () => open(s); $('songs').append(b);
    const c = b.querySelector('canvas').getContext('2d'), ps = s.notes.map((n) => n.p), lo = Math.min(...ps), hi = Math.max(...ps), L = Math.min(s.end, 32);
    for (const n of s.notes) if (n.t < L) { c.fillStyle = color(n.p); c.beginPath(); c.roundRect(n.t / L * 440, 48 - (n.p - lo) / (hi - lo) * 46, Math.max(4, n.d / L * 440 - 4), 9, 4); c.fill(); }
  }
}

/* ---------- экран игры ---------- */
const cv = $('cv'), g = cv.getContext('2d');
let song = null, mode = 'free', running = false, W = 0, H = 0, keys = [], keyTop = 0, octave = 60;
let idx = 0, pos = 0, miss = 0, hits = 0, done = false, st = [], fx = [], last = 0, autoOff = [], wake = null;
const down = new Map(); // палец → {p, off}
const flash = {};       // клавиша → {t, bad}
const stars = Array.from({ length: 50 }, () => [Math.random(), Math.random(), 0.6 + Math.random() * 1.4]);

function layout() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return;
  cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  let whites = [];
  if (song) {
    const ps = song.notes.map((n) => n.p); let lo = Math.min(...ps), hi = Math.max(...ps); if (isBlack(lo)) lo--; if (isBlack(hi)) hi++;
    const count = () => { let k = 0; for (let p = lo; p <= hi; p++) if (!isBlack(p)) k++; return k; };
    const want = Math.max(7, Math.min(12, Math.floor(W / 115))); let right = true;
    while (count() < want) { if (right) { hi++; if (isBlack(hi)) hi++; } else { lo--; if (isBlack(lo)) lo--; } right = !right; }
    for (let p = lo; p <= hi; p++) if (!isBlack(p)) whites.push(p);
  } else {
    const n = Math.max(7, Math.min(15, Math.floor(W / (W < 600 ? 48 : 78))));
    for (let p = octave; whites.length < n; p++) if (!isBlack(p)) whites.push(p);
  }
  const w = W / whites.length, kh = Math.max(H * 0.34, Math.min(w * 3.6, H * (song ? 0.46 : 0.72))); keyTop = H - kh; keys = [];
  whites.forEach((p, i) => keys.push({ p, x: i * w, w, h: kh }));
  whites.forEach((p, i) => { if (i < whites.length - 1 && isBlack(p + 1)) keys.push({ p: p + 1, x: (i + 1) * w - w * 0.3, w: w * 0.6, h: kh * 0.58, black: true }); });
}
const keyOf = (p) => keys.find((k) => k.p === p);
function keyAt(x, y) { if (y < keyTop) return null; let r = null; for (const k of keys) if (x >= k.x && x < k.x + k.w && y < keyTop + k.h) r = k; return r; }

function open(s) {
  song = s; audio(); $('home').hidden = true; $('play').hidden = false; $('modes').hidden = !s; $('oct').hidden = !!s;
  if (history.state !== 'play') history.pushState('play', '');
  navigator.wakeLock?.request('screen').then((w) => { if (running) wake = w; else w.release(); }).catch(() => {});
  if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  start(s ? 'learn' : 'free');
}
function start(m) {
  mode = m; idx = 0; pos = -3; miss = 0; hits = 0; done = false; fx = []; st = song ? song.notes.map(() => 0) : [];
  silence(); $('fin').hidden = true;
  for (const b of $('modes').children) b.setAttribute('aria-pressed', b.dataset.m === m);
  layout();
}
function silence() { for (const a of autoOff) a.off(); autoOff = []; for (const d of down.values()) d.off(); down.clear(); for (const k in flash) delete flash[k]; }
function close() { running = false; silence(); wake?.release().catch(() => {}); wake = null; song = null; $('play').hidden = true; $('home').hidden = false; home(); }
window.onpopstate = () => { if (running) close(); };
$('back').onclick = () => history.back();
$('free').onclick = () => open(null);
$('modes').onclick = (e) => { const b = e.target.closest('button'); if (b) start(b.dataset.m); };
$('oct').onclick = (e) => { const b = e.target.closest('button'); if (b) { silence(); octave = Math.max(48, Math.min(72, octave + Number(b.dataset.o))); layout(); } };
$('again').onclick = () => start(mode);
$('next').onclick = () => { if (mode === 'listen') start('learn'); else { song = SONGS[(SONGS.indexOf(song) + 1) % SONGS.length]; start('learn'); } };

function finish() {
  if (done) return; done = true; const n = song.notes.length; let s = 0;
  if (mode === 'learn') s = miss <= Math.max(1, n * 0.06) ? 3 : miss <= n * 0.3 ? 2 : 1;
  if (mode === 'tempo') s = hits >= n * 0.88 ? 3 : hits >= n * 0.6 ? 2 : 1;
  if (s > (best[song.id] || 0)) { best[song.id] = s; try { localStorage.setItem('piano-stars', JSON.stringify(best)); } catch {} }
  $('finStars').innerHTML = s ? starsHtml(s) : song.pic;
  $('finText').textContent = s ? ['', 'Получилось!', 'Здорово!', 'Супер!'][s] : 'Теперь ты!';
  $('next').textContent = mode === 'listen' ? 'Учить' : 'Следующая песня';
  const cur = song, m = mode; setTimeout(() => { if (done && song === cur && mode === m) $('fin').hidden = false; }, 900);
  if (s) for (let i = 0; i < 70; i++) fx.push({ x: Math.random() * W, y: -Math.random() * H * 0.4, vx: (Math.random() - 0.5) * 60, vy: 160 + Math.random() * 200, r: 5 + Math.random() * 6, c: COL[[0, 2, 4, 5, 7, 9, 11][i % 7]], life: 3 });
}
function spark(k, c) { if (k) for (let i = 0; i < 12; i++) fx.push({ x: k.x + k.w / 2, y: keyTop, vx: (Math.random() - 0.5) * 320, vy: -80 - Math.random() * 260, r: 3 + Math.random() * 4, c, life: 0.6, grav: 700 }); }

const late = (n, bps) => Math.max(0.35 * bps, n.d); // сколько долей после линии ноту ещё можно взять
function press(p) {
  const now = performance.now(); let good = true;
  if (song && !done && mode === 'learn') {
    if (song.notes[idx].p === p) { st[idx] = 1; idx++; hits++; spark(keyOf(p), color(p)); if (idx >= song.notes.length) finish(); }
    else { good = false; miss++; }
  } else if (song && !done && mode === 'tempo') {
    // засчитываем чуть раньше линии (но не ближе к прошлой такой же ноте) и пока полоска ещё идёт через линию; лишний удар не наказываем
    const bps = song.bpm * 0.8 / 60; let b = -1, bd = 9, prev = -99;
    song.notes.forEach((n, i) => { if (n.p !== p) return; const early = Math.min(0.45 * bps, (n.t - prev) * 0.6), d = pos < n.t ? n.t - pos : Math.max(0, pos - n.t - n.d * 0.6); prev = n.t; if (!st[i] && pos > n.t - early && pos < n.t + late(n, bps) && d < bd) { b = i; bd = d; } });
    if (b >= 0) { st[b] = 1; hits++; spark(keyOf(p), color(p)); }
  }
  flash[p] = { t: now, bad: !good }; return sound(p, good ? 1 : 0.45);
}
const at = (e) => { if (cv.clientWidth !== W || cv.clientHeight !== H) layout(); const r = cv.getBoundingClientRect(); return keyAt(e.clientX - r.left, e.clientY - r.top); };
const up = (e) => { const d = down.get(e.pointerId); if (d) { d.off(); down.delete(e.pointerId); } };
cv.addEventListener('pointerdown', (e) => { e.preventDefault(); if (mode === 'listen') return; const k = at(e); if (!k) return; up(e); down.set(e.pointerId, { p: k.p, off: press(k.p) }); });
cv.addEventListener('pointermove', (e) => { const d = down.get(e.pointerId); if (!d || song) return; const k = at(e); if (k && k.p !== d.p) { d.off(); down.set(e.pointerId, { p: k.p, off: press(k.p) }); } });
window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
cv.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('resize', () => { if (running) layout(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { silence(); ac?.suspend(); } else if (running) { last = performance.now(); ac?.resume(); navigator.wakeLock?.request('screen').then((w) => { if (running) wake = w; else w.release(); }).catch(() => {}); }
});

function step(dt) {
  if (!song) return;
  const bps = song.bpm / 60 * (mode === 'listen' ? 1 : 0.8), N = song.notes;
  if (mode === 'learn') {
    if (idx > 0 && pos < N[idx - 1].t) pos += (N[idx - 1].t - pos) * Math.min(1, dt * 14); // нажали раньше — догоняем
    pos = idx < N.length ? Math.min(Math.max(pos, Math.min(pos + dt * bps, N[idx].t)), N[idx].t) : pos + dt * bps;
  } else {
    pos += dt * bps;
    if (mode === 'listen') {
      while (idx < N.length && N[idx].t <= pos) { const n = N[idx]; st[idx++] = 1; flash[n.p] = { t: performance.now() }; spark(keyOf(n.p), color(n.p)); autoOff.push({ end: n.t + n.d * 0.95, p: n.p, off: sound(n.p) }); }
      autoOff = autoOff.filter((a) => { if (a.end <= pos) a.off(); return a.end > pos; });
    } else N.forEach((n, i) => { if (!st[i] && pos > n.t + late(n, bps)) st[i] = 2; });
    if (pos >= song.end) finish();
  }
}
function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function draw(now, dt) {
  g.fillStyle = '#1c1740'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#8f84d6'; for (const [x, y, r] of stars) { g.beginPath(); g.arc(x * W, y * keyTop, r, 0, 7); g.fill(); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (song) {
    g.fillStyle = 'rgba(160,145,240,.13)'; for (const k of keys) if (!k.black) g.fillRect(k.x, 0, 1, keyTop);
    const ppb = Math.max(54, keyTop / 5.2); g.save(); g.beginPath(); g.rect(0, 0, W, keyTop); g.clip();
    song.notes.forEach((n, i) => {
      if (st[i] === 1 && (mode !== 'listen' || pos > n.t + n.d)) return; // сыгранная полоска сразу исчезает
      const k = keyOf(n.p), y1 = keyTop - (n.t - pos) * ppb, h = n.d * ppb - 5, y0 = y1 - h; if (!k || y1 < -10 || y0 > keyTop) return;
      const w = Math.min(k.w * 0.82, 96), x = k.x + (k.w - w) / 2; g.fillStyle = st[i] === 2 ? '#5b5490' : color(n.p);
      rr(x, y0, w, h, Math.min(14, h / 2, w / 2)); g.fill();
      if (mode === 'learn' && i === idx) { g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); }
      const fs = Math.min(22, w * (k.black ? 0.3 : 0.36), h * 0.7); if (fs > 8) { g.fillStyle = '#1c1740'; g.font = `800 ${fs}px Rubik`; g.fillText(NAMES[n.p % 12], x + w / 2, h < fs * 2.2 ? y0 + h / 2 + 1 : y1 - 5 - fs * 0.9); }
    });
    g.restore();
  } else { g.fillStyle = '#c3b9f0'; g.font = `700 ${Math.min(26, W / 17)}px Rubik`; if (keyTop > 130) g.fillText('Нажимай и води пальцем!', W / 2, (keyTop + 70) / 2); }
  const target = song && mode === 'learn' && !done ? song.notes[idx]?.p : null, held = new Set([...down.values()].map((d) => d.p).concat(autoOff.map((a) => a.p)));
  for (const k of keys) {
    const f = flash[k.p], age = f ? (now - f.t) / 1000 : 9, lit = held.has(k.p) || age < 0.14, bad = f?.bad && lit, c = color(k.p), y = keyTop;
    g.fillStyle = bad ? '#a9a3c4' : lit ? c : k.black ? '#1c1740' : '#fffdf7'; rr(k.x + 1, y, k.w - 2, k.h - (k.black ? 0 : 2), [0, 0, 10, 10]); g.fill();
    if (k.black) { g.lineWidth = 2; g.strokeStyle = '#463c8c'; g.stroke(); }
    if (k.p === target && !lit) { g.globalAlpha = 0.6 + 0.35 * Math.sin(now / 170); g.fillStyle = c; g.fill(); g.globalAlpha = 1; }
    
    if (!k.black) { const r = Math.min(34, k.w * 0.42), ly = y + k.h - r - 10, nm = NAMES[k.p % 12]; g.fillStyle = c; g.beginPath(); g.arc(k.x + k.w / 2, ly, r, 0, 7); g.fill(); g.fillStyle = '#1c1740'; g.font = `800 ${r * (nm.length > 2 ? 0.66 : 0.8)}px Rubik`; g.fillText(nm, k.x + k.w / 2, ly + 1); }
  }
  g.fillStyle = '#ffd23f'; g.fillRect(0, keyTop - 4, W, 4);
  fx = fx.filter((p) => { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.grav) p.vy += p.grav * dt; g.globalAlpha = Math.max(0, Math.min(1, p.life * 2.5)); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); g.globalAlpha = 1; return p.life > 0; });
}
function frame(now) { if (!running) return; if (cv.clientWidth !== W || cv.clientHeight !== H) { layout(); scrollTo(0, 0); } const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; step(dt); draw(now, dt); requestAnimationFrame(frame); }

/* ---------- секретный код ---------- */
async function unlock(code) {
  const box = await fetch('songs.enc.json').then((r) => { if (!r.ok) throw new Error('net'); return r.json(); }).catch(() => { throw new Error('net'); });
  SONGS = (await openSongs(box, code)).map((s) => Object.assign(s, parseSong(s)));
  try { localStorage.setItem('piano-code', code); } catch {}
  $('gate').hidden = true; $('home').hidden = false; home();
}
$('gate').onsubmit = (e) => { e.preventDefault(); const c = $('code').value.trim().toLowerCase(); if (!c) return; $('gateMsg').textContent = 'Открываю…'; unlock(c).catch((x) => { $('gateMsg').textContent = x.message === 'net' ? 'Нет интернета. Подключись и попробуй ещё раз.' : 'Код не подошёл. Проверь буквы и цифры.'; }); };
let code = decodeURIComponent(location.hash.slice(1)).trim().toLowerCase(); try { code = code || localStorage.getItem('piano-code') || ''; } catch {}
history.replaceState(null, '', location.pathname);
if (code) unlock(code).catch((x) => { $('gate').hidden = false; $('gateMsg').textContent = x.message === 'net' ? 'Нет интернета. Подключись и открой ещё раз.' : 'Код не подошёл. Введи его ещё раз.'; }); else $('gate').hidden = false;
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
