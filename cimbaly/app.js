// Цимбалы. Движок песен общий с пианино. Ноты — числа MIDI: 60 = до первой октавы, +1 = соседняя клавиша.
const $ = (id) => document.getElementById(id);
const NAMES = ['До', 'До♯', 'Ре', 'Ре♯', 'Ми', 'Фа', 'Фа♯', 'Соль', 'Соль♯', 'Ля', 'Ля♯', 'Си'];
// семь нот — семь цветов радуги, чёрные клавиши розовые
const COL = ['#ff4d4d', '#ff8fd0', '#ff9a2e', '#ff8fd0', '#ffd92e', '#3ed160', '#ff8fd0', '#45ccff', '#ff8fd0', '#4b7dff', '#ff8fd0', '#b266ff'];
const isBlack = (p) => [1, 3, 6, 8, 10].includes(p % 12);
const color = (p) => COL[p % 12];

/* ---------- звук ---------- */
const SAMPLES = [60, 67, 72, 79, 84, 96];
let ac = null, master = null; const buf = {}, raw = {};
for (const m of SAMPLES) raw[m] = fetch(`snd/${m}.mp3`).then((r) => r.ok ? r.arrayBuffer() : null).catch(() => null);
function audio() {
  if (!ac) {
    try { navigator.audioSession.type = 'playback'; } catch {}
    ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master = ac.createGain(); master.gain.value = 0.9; master.connect(comp); comp.connect(ac.destination);
    for (const m of SAMPLES) raw[m].then((a) => a && ac.decodeAudioData(a)).then((b) => {
      if (!b) return; const d = b.getChannelData(0); let peak = 0.001, on = 0;
      for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
      while (on < d.length && Math.abs(d[on]) < peak * 0.03) on++; // тишина в начале mp3 дала бы задержку
      buf[m] = { b, off: Math.max(0, on / b.sampleRate - 0.002), g: 0.5 / peak };
    }).catch(() => {});
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
function sound(p, vol = 1) { // возвращает функцию «отпустить клавишу»
  audio(); const t = ac.currentTime, g = ac.createGain(); g.connect(master);
  const near = SAMPLES.reduce((a, m) => Math.abs(m - p) < Math.abs(a - p) ? m : a), s = buf[near]; let src;
  if (s) { src = ac.createBufferSource(); src.buffer = s.b; src.playbackRate.value = 2 ** ((p - near) / 12); g.gain.value = s.g * vol; src.connect(g); src.start(t, s.off); }
  else { src = ac.createOscillator(); src.type = 'triangle'; src.frequency.value = 440 * 2 ** ((p - 69) / 12); g.gain.setValueAtTime(0.4 * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.8); src.connect(g); src.start(t); src.stop(t + 1.9); }
  src.onended = () => g.disconnect(); let off = false;
  return (fade = 0.45) => { if (off) return; off = true; const n = ac.currentTime; try { g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, fade); src.stop(n + fade * 6); } catch {} };
}

/* ---------- звёзды ---------- */
let best = {}; try { best = JSON.parse(localStorage.getItem('cimb-stars') || '{}') || {}; } catch {}
const starsHtml = (n) => '<em>' + '★'.repeat(n) + '</em>' + '★'.repeat(3 - n);

/* ---------- главный экран ---------- */
let SONGS = [];
function home() {
  const fc = $('freeCv'), r = Math.min(devicePixelRatio || 1, 2), fw = fc.clientWidth, fh = fc.clientHeight;
  if (fw) { fc.width = fw * r; fc.height = fh * r; const c = fc.getContext('2d'); c.scale(r, r); const w = Math.min(fw, fh * 2.1); body(c, makeView((fw - w) / 2, 8, w, fh - 16, 40, 870)); }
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
let song = null, mode = 'free', running = false, W = 0, H = 0, keys = [], view = null;
let idx = 0, pos = 0, miss = 0, hits = 0, done = false, st = [], fx = [], last = 0, autoOff = [], wake = null;
const down = new Map(); // палец → {p, off}
const flash = {};       // клавиша → {t, bad}

/* ---------- инструмент ----------
   Схема нот «примы»: A. Porakh, «Muzyka» 2018/2, с. 70 (рис. 3). Координаты сняты с рисунка, игрок сидит снизу. */
const PINS_L = (y) => 545 - (y - 60) * 0.444, PINS_R = (y) => 1255 + (y - 60) * 0.369; // края, где крепятся струны
const NOTES = [];
const put = (first, list, x0, x1) => list.forEach(([x, y, p], i) => NOTES.push({ p: p ?? first + i, u: x, v: y, x0: x0(x, y), x1: x1(x, y) }));
put(60, [[1325, 836], [1307, 790], [1287, 742], [1272, 699], [1257, 655], [1240, 598], [1223, 541], [1205, 482], [1186, 425], [1166, 364], [1149, 307], [1136, 254]], (x, y) => PINS_L(y), (x) => x + 60); // правая подставка: до–си первой октавы
put(79, [[690, 615], [697, 554], [706, 500], [714, 440], [719, 382], [727, 325], [734, 267], [743, 207], [748, 144], [754, 93]], (x, y) => PINS_L(y), (x) => x + 66); // слева от средней: соль второй – ми третьей
put(72, [[858, 617], [863, 558], [871, 505], [879, 443], [886, 386], [891, 328], [900, 269], [901, 208, 89], [910, 150, 90], [915, 97, 91]], (x) => x - 72, (x, y) => y < 220 ? 1048 : PINS_R(y)); // справа от средней: до–фа♯ второй, затем фа–соль третьей
put(92, [[1000, 184], [995, 129]], () => 890, () => 1060); put(94, [[1145, 188], [1140, 131]], () => 1088, (x, y) => PINS_R(y) - 20);
put(56, [[470, 816], [490, 767], [514, 716], [536, 669]], (x) => x - 62, (x, y) => PINS_R(y)); // внизу слева: соль♯–си малой
const makeView = (x, y, w, h, v0, v1) => ({ X: (u) => x + (u - 130) / 1460 * w, Y: (v) => y + (v - v0) / (v1 - v0) * h, row: 57 / (v1 - v0) * h, col: w / 1460, w, h });
function body(c, o) { // дерево, подставки, струны
  const { X, Y } = o, poly = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(X(a), Y(b)) : c.moveTo(X(a), Y(b))); c.closePath(); c.fill(); }, line = (a, b, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(a[0]), Y(a[1])); c.lineTo(X(b[0]), Y(b[1])); c.stroke(); };
  poly([[425, 45], [1370, 45], [1588, 868], [132, 868]], '#7a3b1d'); poly([[548, 52], [1250, 52], [1552, 860], [190, 860]], '#e2a95c');
  for (const [a, b] of [[930, 230], [640, 775], [1080, 775]]) { c.fillStyle = '#5b2a14'; c.beginPath(); c.arc(X(a), Y(b), Math.max(4, o.row * 0.4), 0, 7); c.fill(); }
  for (const n of NOTES) for (const d of [-5, 0, 5]) line([n.x0, n.v + d], [n.x1, n.v + d], Math.max(0.6, o.row * 0.03), 'rgba(255,250,235,.85)');
  const bw = Math.max(3, 15 * o.col); for (const [a, b] of [[[828, 70], [776, 640]], [[1196, 235], [1390, 856]], [[1070, 98], [1076, 225]], [[474, 640], [385, 845]]]) line(a, b, bw, '#4a1f10');
}
function layout() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return;
  cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  let v0 = 30, v1 = 880; const top = H < 431 ? 56 : 74;
  if (song && H < 560) { const vs = song.notes.map((n) => NOTES.find((k) => k.p === n.p).v); v0 = Math.max(30, Math.min(...vs) - 55); v1 = Math.min(880, Math.max(...vs) + 55); if (v1 - v0 < 380) { const m = Math.min(690, Math.max(220, (v0 + v1) / 2)); v0 = m - 190; v1 = m + 190; } } // на телефоне приближаем нужные струны
  const w = Math.min(W - 8, (H - top - 8) * 2.9), h = Math.min(H - top - 8, w * (H > W ? 0.95 : 0.75)); view = makeView((W - w) / 2, top + (H - top - 8 - h) / 2, w, h, v0, v1); view.top = top;
  const r = Math.min(view.row * 0.5, 48 * view.col, 34); keys = NOTES.map((n) => ({ p: n.p, n, x: view.X(n.u), y: view.Y(n.v), r })).filter((k) => k.y > top + r * 0.4 && k.y < H + 4);
}
const keyOf = (p) => keys.find((k) => k.p === p);
function keyAt(x, y) { let b = null, bd = 1.7; for (const k of keys) { const d = Math.hypot((x - k.x) / Math.max(k.r * 2, 70 * view.col), (y - k.y) / k.r); if (d < bd) { bd = d; b = k; } } return b; }

function open(s) {
  song = s; audio(); $('home').hidden = true; $('play').hidden = false; $('modes').hidden = !s; 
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
$('again').onclick = () => start(mode);
$('next').onclick = () => { if (mode === 'listen') start('learn'); else { song = SONGS[(SONGS.indexOf(song) + 1) % SONGS.length]; start('learn'); } };

function finish() {
  if (done) return; done = true; const n = song.notes.length; let s = 0;
  if (mode === 'learn') s = miss <= Math.max(1, n * 0.06) ? 3 : miss <= n * 0.3 ? 2 : 1;
  if (mode === 'tempo') s = hits >= n * 0.88 ? 3 : hits >= n * 0.6 ? 2 : 1;
  if (s > (best[song.id] || 0)) { best[song.id] = s; try { localStorage.setItem('cimb-stars', JSON.stringify(best)); } catch {} }
  $('finStars').innerHTML = s ? starsHtml(s) : song.pic;
  $('finText').textContent = s ? ['', 'Получилось!', 'Здорово!', 'Супер!'][s] : 'Теперь ты!';
  $('next').textContent = mode === 'listen' ? 'Учить' : 'Следующая песня';
  const cur = song, m = mode; setTimeout(() => { if (done && song === cur && mode === m) $('fin').hidden = false; }, 900);
  if (s) for (let i = 0; i < 70; i++) fx.push({ x: Math.random() * W, y: -Math.random() * H * 0.4, vx: (Math.random() - 0.5) * 60, vy: 160 + Math.random() * 200, r: 5 + Math.random() * 6, c: COL[[0, 2, 4, 5, 7, 9, 11][i % 7]], life: 3 });
}
function spark(k, c) { if (k) for (let i = 0; i < 12; i++) fx.push({ x: k.x, y: k.y, vx: (Math.random() - 0.5) * 320, vy: -80 - Math.random() * 260, r: 3 + Math.random() * 4, c, life: 0.6, grav: 700 }); }

const late = (n, bps) => 0.35 * bps; // сколько долей после линии ноту ещё можно взять
function press(p) {
  const now = performance.now(); let good = true;
  if (song && !done && mode === 'learn') {
    if (song.notes[idx].p === p) { st[idx] = 1; idx++; hits++; spark(keyOf(p), color(p)); if (idx >= song.notes.length) finish(); }
    else { good = false; miss++; }
  } else if (song && !done && mode === 'tempo') {
    // засчитываем чуть раньше линии (но не ближе к прошлой такой же ноте); лишний удар не наказываем
    const bps = song.bpm * 0.8 / 60; let b = -1, bd = 9, prev = -99;
    song.notes.forEach((n, i) => { if (n.p !== p) return; const early = Math.min(0.45 * bps, (n.t - prev) * 0.6), d = pos < n.t ? n.t - pos : Math.max(0, pos - n.t - n.d * 0.6); prev = n.t; if (!st[i] && pos > n.t - early && pos < n.t + late(n, bps) && d < bd) { b = i; bd = d; } });
    if (b >= 0) { st[b] = 1; hits++; spark(keyOf(p), color(p)); }
  }
  flash[p] = { t: now, bad: !good }; return sound(p, good ? 1 : 0.45);
}
const at = (e) => { if (cv.clientWidth !== W || cv.clientHeight !== H) layout(); const r = cv.getBoundingClientRect(); return keyAt(e.clientX - r.left, e.clientY - r.top); };
const up = (e) => { const d = down.get(e.pointerId); if (d) { d.off(); down.delete(e.pointerId); } };
cv.addEventListener('pointerdown', (e) => { e.preventDefault(); if (mode === 'listen') return; const k = at(e); if (!k) return; up(e); down.set(e.pointerId, { p: k.p, off: press(k.p) }); });
cv.addEventListener('pointermove', (e) => { const d = down.get(e.pointerId); if (!d || song) return; const k = at(e); d.since = performance.now(); if (k && k.p !== d.p) { d.off(); down.set(e.pointerId, { p: k.p, off: press(k.p) }); } });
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
let bg = null, bgKey = '';
function draw(now, dt) {
  const key = [W, H, view.row, view.X(0), view.Y(0)].join(); if (key !== bgKey) { bgKey = key; bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const c = bg.getContext('2d'); c.setTransform(g.getTransform()); c.fillStyle = '#f6efe1'; c.fillRect(0, 0, W, H); body(c, view); c.fillStyle = '#f6efe1'; c.fillRect(0, 0, W, view.top - 6); }
  g.drawImage(bg, 0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
  const N = song?.notes, learn = song && mode === 'learn' && !done, bps = song ? song.bpm / 60 * (mode === 'listen' ? 1 : 0.8) : 1, held = new Set([...down.values()].map((d) => d.p).concat(autoOff.map((a) => a.p)));
  const target = learn ? N[idx]?.p : null, after = learn && N[idx + 1]?.p !== target ? N[idx + 1]?.p : null;
  for (const k of keys) {
    const f = flash[k.p], age = f ? (now - f.t) / 1000 : 9, lit = held.has(k.p) || age < 0.16, bad = f?.bad && lit, c = color(k.p), y = k.y, used = !song || N.some((n) => n.p === k.p);
    if (age < 0.7 && !f.bad) { g.strokeStyle = c; g.lineWidth = 3; g.globalAlpha = 1 - age / 0.7; g.beginPath(); for (let i = 0; i <= 40; i++) { const x = view.X(k.n.x0 + (k.n.x1 - k.n.x0) * i / 40), a = Math.sin(i / 40 * Math.PI) * Math.sin(now / 9) * 4 * (1 - age / 0.7); i ? g.lineTo(x, y + a) : g.moveTo(x, y + a); } g.stroke(); g.globalAlpha = 1; } // струна дрожит
    if (k.p === target) { const x0 = view.X(k.n.x0), x1 = view.X(k.n.x1); g.fillStyle = c; g.globalAlpha = 0.55 + 0.25 * Math.sin(now / 170); g.fillRect(x0, y - k.r * 0.28, x1 - x0, k.r * 0.56); g.globalAlpha = 1; }
    const r = k.r * (k.p === target ? 1.12 + 0.08 * Math.sin(now / 170) : lit ? 1.1 : 0.94); g.globalAlpha = used ? 1 : 0.45; g.fillStyle = bad ? '#b8aa98' : c; g.beginPath(); g.arc(k.x, y, r, 0, 7); g.fill();
    if (k.p === target || k.p === after) { g.lineWidth = k.p === target ? 4 : 3; g.strokeStyle = k.p === target ? '#fff' : 'rgba(255,255,255,.75)'; if (k.p === after) g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]); }
    const nm = NAMES[k.p % 12]; g.fillStyle = '#2a100c'; g.font = `800 ${r * (nm.length > 4 ? 0.5 : nm.length > 2 ? 0.64 : 0.8)}px Rubik`; g.fillText(nm, k.x, y + 1); g.globalAlpha = 1;
  }
  // в темпе: кольцо сжимается к струне, бить, когда сошлось
  if (mode === 'tempo' && !done) N.forEach((n, i) => { const left = (n.t - pos) / bps; if (st[i] || left > 1.3 || left < -0.35) return; const k = keyOf(n.p); if (!k) return; g.strokeStyle = '#d3272f'; g.lineWidth = 4; g.globalAlpha = Math.min(1, (1.3 - left) * 2); g.beginPath(); g.arc(k.x, k.y, k.r * (1.1 + Math.max(0, left) * 2), 0, 7); g.stroke(); g.globalAlpha = 1; });
  // лента ближайших нот
  if (song && !done) { const s = view.top - 24, x0 = 70, n = Math.max(0, Math.min(9, Math.floor((W - x0 - $('modes').offsetWidth - 24) / (s + 8)))); let i = mode === 'tempo' ? N.findIndex((q, j) => !st[j]) : idx; if (i < 0) i = N.length; for (let j = 0; j < n && i + j < N.length; j++) { const q = N[i + j], x = x0 + j * (s + 8); g.globalAlpha = j ? 0.75 : 1; g.fillStyle = color(q.p); g.beginPath(); g.roundRect(x, 12, s, s, 10); g.fill(); if (!j) { g.strokeStyle = '#2a100c'; g.lineWidth = 3; g.stroke(); } const nm = NAMES[q.p % 12]; g.fillStyle = '#2a100c'; g.font = `800 ${s * (nm.length > 2 ? 0.27 : 0.38)}px Rubik`; g.fillText(nm, x + s / 2, 12 + s / 2); g.globalAlpha = 1; } }
  else if (!song && W > 560) { g.fillStyle = '#7a4a3c'; g.font = '700 18px Rubik'; g.textAlign = 'left'; g.fillText('Бей по струнам. Держи палец: будет тремоло', 76, view.top / 2); }
  if (H > W * 1.2) { g.textAlign = 'center'; g.fillStyle = '#7a4a3c'; g.font = '700 18px Rubik'; g.fillText('Поверни экран боком, струны станут крупнее', W / 2, view.top + 34, W - 24); }
  // тремоло: палец держат дольше 0.35 с
  if (!song) for (const d of down.values()) { d.since ??= now; if (now - d.since > 350 && now - (d.last || 0) > 85) { d.last = now; d.off(0.1); d.off = sound(d.p, 0.6); flash[d.p] = { t: now }; } }
  fx = fx.filter((p) => { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.grav) p.vy += p.grav * dt; g.globalAlpha = Math.max(0, Math.min(1, p.life * 2.5)); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); g.globalAlpha = 1; return p.life > 0; });
}
function frame(now) { if (!running) return; if (cv.clientWidth !== W || cv.clientHeight !== H) { layout(); scrollTo(0, 0); } const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; step(dt); draw(now, dt); requestAnimationFrame(frame); }

/* ---------- секретный код ---------- */
async function unlock(code) {
  const box = await fetch('songs.enc.json').then((r) => { if (!r.ok) throw new Error('net'); return r.json(); }).catch(() => { throw new Error('net'); });
  SONGS = (await openSongs(box, code)).map((s) => Object.assign(s, parseSong(s)));
  for (const s of SONGS) if (s.notes.some((n) => n.p < 56)) for (const n of s.notes) n.p += 12; // соль малой октавы есть не на всех цимбалах
  try { localStorage.setItem('piano-code', code); } catch {}
  $('gate').hidden = true; $('home').hidden = false; home();
}
$('gate').onsubmit = (e) => { e.preventDefault(); const c = $('code').value.trim().toLowerCase(); if (!c) return; $('gateMsg').textContent = 'Открываю…'; unlock(c).catch((x) => { $('gateMsg').textContent = x.message === 'net' ? 'Нет интернета. Подключись и попробуй ещё раз.' : 'Код не подошёл. Проверь буквы и цифры.'; }); };
let code = decodeURIComponent(location.hash.slice(1)).trim().toLowerCase(); try { code = code || localStorage.getItem('piano-code') || ''; } catch {}
history.replaceState(null, '', location.pathname);
if (code) unlock(code).catch((x) => { $('gate').hidden = false; $('gateMsg').textContent = x.message === 'net' ? 'Нет интернета. Подключись и открой ещё раз.' : 'Код не подошёл. Введи его ещё раз.'; }); else $('gate').hidden = false;
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
