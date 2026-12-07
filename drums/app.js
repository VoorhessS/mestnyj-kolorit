// Две бочки: барабаны для металкора
const $ = (id) => document.getElementById(id);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('drums-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('drums-' + k, JSON.stringify(v)); } catch {} } };
const COL = { k: '#efe6d6', s: '#ff4b3a', h: '#ffc933', o: '#ffc933', r: '#ffc933', t: '#4aa3ff', u: '#4aa3ff', f: '#4aa3ff', c: '#ff8a1f', d: '#ff8a1f', x: '#5fd38a' };
const LANES = [{ name: 'Хэт', pads: 'hor', hit: 'h' }, { name: 'Малый', pads: 's', hit: 's' }, { name: 'Томы', pads: 'tuf', hit: 'u' }, { name: 'Крэш', pads: 'cd', hit: 'c' }, { name: 'Чайна', pads: 'x', hit: 'x' }];
const laneOf = (p) => LANES.findIndex((l) => l.pads.includes(p)); // -1 = бочка
const VOL = { k: 1.0, s: 0.95, h: 0.4, o: 0.4, t: 0.8, u: 0.8, f: 0.85, c: 0.55, d: 0.55, r: 0.4, x: 0.6, n: 0.4 };

/* ---------- звук ---------- */
const FILES = [...'kshotufcdrxn', 'pm40', 'pm45', 'pm50', 'pm55', 'g40', 'g45', 'g50', 'g55', 'g64', 'g69', 'b28', 'b36'], raw = {}, buf = {};
for (const f of FILES) raw[f] = fetch(`snd/${f}.mp3`).then((r) => r.ok ? r.arrayBuffer() : null).catch(() => null);
let ac = null, drumBus, gtrBus, muteIn, songBus, loaded = null;
function audio() {
  if (!ac) {
    try { navigator.audioSession.type = 'playback'; } catch {} // айфон: звук даже в беззвучном режиме
    ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    const out = ac.createDynamicsCompressor(); out.threshold.value = -10; out.ratio.value = 6; out.attack.value = 0.002; out.release.value = 0.12; const soft = ac.createWaveShaper(), vol = ac.createGain(); vol.gain.value = 0.5; soft.curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh((i / 1024 - 1) * 1.6) / Math.tanh(1.6)); out.connect(vol); vol.connect(soft); soft.connect(ac.destination);
    const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }, filt = (type, f, to, gn = 0) => { const x = ac.createBiquadFilter(); x.type = type; x.frequency.value = f; x.gain.value = gn; x.connect(to); return x; };
    drumBus = gain(0.85, out); songBus = gain(0.75, out); gtrBus = gain(1, out);
    const sh = ac.createWaveShaper(); sh.curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh((i / 1024 - 1) * 14)); sh.oversample = '2x';
    sh.connect(filt('highpass', 85, filt('peaking', 480, filt('lowpass', 4800, gain(0.2, gtrBus)), -5))); muteIn = gain(0.9, sh); // «усилитель» для глушёных струн
    loaded = Promise.all(FILES.map((f) => raw[f].then((a) => a && ac.decodeAudioData(a)).then((b) => {
      if (!b) return; const d = b.getChannelData(0); let pk = 0.001, on = 0; for (const v of d) pk = Math.max(pk, Math.abs(v)); while (on < d.length && Math.abs(d[on]) < pk * 0.04) on++;
      buf[f] = { b, off: Math.max(0, on / b.sampleRate - 0.001), g: 0.8 / pk };
    }).catch(() => {})));
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
let live = new Set(), openHat = null;
function play(f, when, vol, bus, { rate = 1, dur = 0, pan = 0 } = {}) {
  const s = buf[f]; if (!s) return null; const src = ac.createBufferSource(), g = ac.createGain(), t = Math.max(when, ac.currentTime); src.buffer = s.b; src.playbackRate.value = rate; g.gain.setValueAtTime(s.g * vol, t); src.connect(g);
  if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(bus); } else g.connect(bus);
  src.start(t, s.off);
  if (dur) { g.gain.setValueAtTime(s.g * vol, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.025); src.stop(t + dur + 0.04); }
  const o = { src, g }; live.add(o); src.onended = () => { live.delete(o); g.disconnect(); }; return o;
}
function drum(p, when = 0, vol = 1) { if (p === 'h' && openHat) { try { openHat.g.gain.setTargetAtTime(0, Math.max(when, ac.currentTime), 0.02); } catch {} openHat = null; } const o = play(p, when, VOL[p] * vol, drumBus); if (p === 'o') openHat = o; }
const near = (list, n) => list.reduce((a, m) => Math.abs(m - n) < Math.abs(a - n) ? m : a);
function guitar(n, when, dur) {
  const root = 36 + n.n, det = (m, base, c) => 2 ** ((m - base + c / 100) / 12);
  if (n.lead) { const m = root + 24, b = near([40, 45, 50, 55, 64, 69], m); play('g' + b, when, 0.16, gtrBus, { rate: det(m, b, 0), dur: dur * 0.95 }); return; }
  for (const side of [-1, 1]) if (n.mute) { const b = near([40, 45, 50, 55], root); play('pm' + b, when, 0.5, muteIn, { rate: det(root, b, side * 6), dur: Math.min(0.2, dur * 1.1), pan: side * 0.7 }); }
    else for (const m of [root, root + 7]) { const b = near([40, 45, 50, 55, 64, 69], m); play('g' + b, when, 0.17, gtrBus, { rate: det(m, b, side * 5), dur: dur * 0.97, pan: side * 0.7 }); }
  const bm = 24 + n.n, bb = near([28, 36], bm); play('b' + bb, when, 0.34, gtrBus, { rate: det(bm, bb, 0), dur: n.mute ? Math.min(0.22, dur * 1.1) : dur * 0.97 });
}
function hush() { for (const o of live) { try { o.src.stop(); } catch {} } live.clear(); openHat = null; }

/* ---------- состояние ---------- */
const cv = $('cv'), g = cv.getContext('2d'); let W = 0, H = 0, on = false, view = 'free', last = 0, TRACKS = [], best = store.get('best', {});
let CHARTS = [], wantChart = null; const songHits = () => cur.chart ? thinChart(cur.chart, diff) : chartFromBeats(cur.beats, diff);
let cur = null, mode = 'play', notes = [], evs = [], evI = 0, startAt = 0, clock = 0, run = false, speed = store.get('speed', 0.8), diff = store.get('diff', 0.2), autoK = store.get('auto', 0), songVol = store.get('vol', 0.55), combo = 0, maxCombo = 0, hits = 0, extra = 0, word = null, songSrc = null, wake = null, loadId = 0;
const flash = {}, fingers = new Map();

/* ---------- раскладка ---------- */
let pads = [], laneTop = 0, kickTop = 0;
function layout() {
  const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; if (!W) return; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
  if (view === 'free') {
    const wide = W > H, r = wide ? Math.min(W * 0.092, H * 0.185) : Math.min(W * 0.155, H * 0.095), P = wide
      ? { c: [.22, .2, 1.1], d: [.7, .19, 1], x: [.89, .24, 1.05], t: [.4, .27, .85], u: [.56, .27, .9], o: [.09, .4, .8], h: [.16, .68, 1], s: [.36, .63, 1.1], f: [.63, .62, 1.1], r: [.83, .64, 1.1] }
      : { c: [.24, .2, 1.1], d: [.55, .15, .9], x: [.82, .22, 1.05], t: [.36, .36, .95], u: [.66, .37, 1], o: [.14, .47, .8], h: [.17, .63, 1.05], s: [.45, .55, 1.25], f: [.5, .72, 1.05], r: [.83, .59, 1.1] };
    kickTop = H * (wide ? 0.83 : 0.8); pads = Object.entries(P).map(([p, [x, y, k]]) => ({ p, x: x * W, y: y * H, r: r * k }));
  } else { kickTop = H * 0.8; laneTop = H * (W > H ? 0.55 : 0.6); }
}
function padAt(x, y) {
  if (y >= kickTop) return { p: 'k', side: x < W / 2 ? 'L' : 'R' };
  if (view === 'free') { let b = null, bd = 1.18; for (const q of pads) { const d = Math.hypot(x - q.x, y - q.y) / q.r; if (d < bd) { bd = d; b = q; } } return b && { p: b.p }; }
  if (y >= laneTop - (H * 0.06)) { const l = Math.max(0, Math.min(4, Math.floor(x / W * 5))); return { p: LANES[l].hit, lane: l }; } return null;
}

/* ---------- игра ---------- */
let calib = store.get('calib', null); const lag = () => calib ?? (ac.outputLatency || ac.baseLatency || 0);
const now = () => (ac.currentTime - startAt - lag()) * rate(); // что слышно прямо сейчас
const rate = () => cur?.song ? 1 : speed;
function hit(q) {
  flash[q.p + (q.side || '')] = performance.now();
  if (view !== 'lanes' || !run || mode !== 'play') { drum(q.p); return; }
  const t = now(), win = 0.1 * Math.max(0.8, rate()), lane = q.p === 'k' ? -1 : q.lane; let b = null, free = false;
  for (const n of notes) { if (n.t > t + win) break; if (n.auto && n.lane === lane && Math.abs(n.t - t) < win) free = true; if (!n.st && !n.auto && n.lane === lane && Math.abs(n.t - t) < win && (!b || Math.abs(n.t - t) < Math.abs(b.t - t))) b = n; }
  drum(b ? b.p : q.p);
  if (b) { b.st = 1; hits++; combo++; maxCombo = Math.max(maxCombo, combo); const e = (t - b.t) / rate(); b.err = e; word = { s: Math.abs(e) < 0.045 ? 'Точно!' : e < 0 ? 'Рано' : 'Поздно', at: performance.now() }; }
  else if (!free) extra++; // удар по тусклой полоске не ошибка
}
function begin(m) {
  audio(); stop(); mode = m; $('prep').hidden = $('fin').hidden = true; view = 'lanes'; layout(); hits = extra = combo = maxCombo = 0; word = null; const id = ++loadId;
  loaded.then(() => {
    if (id !== loadId || !cur) return; const c = cur.song ? { hits: m === 'listen' && cur.chart ? cur.chart : songHits(), gtr: [], end: cur.song.duration } : compile(cur.tr), r = rate(), lead = cur.song ? 1.5 : 4 * 60 / cur.tr.bpm / r;
    notes = c.hits.map((n) => ({ ...n, lane: laneOf(n.p), st: 0, auto: n.g || (n.p === 'k' && autoK) })); cur.end = c.end; startAt = ac.currentTime + 0.15 + lead; evs = [];
    if (!cur.song) for (let i = 4; i > 0; i--) evs.push({ t: -i * 60 / cur.tr.bpm, go: (w) => drum('n', w) });
    for (const n of c.gtr) evs.push({ t: n.t, go: (w) => guitar(n, w, n.d / r) });
    for (const n of notes) if (m === 'listen' || (n.auto && !cur.song)) evs.push({ t: n.t, go: (w) => drum(n.p, w) });
    evs.sort((a, b) => a.t - b.t); evI = 0;
    const sv = mode === 'listen' ? 1 : songVol; songBus.gain.value = 0.75 * sv; gtrBus.gain.value = sv; // песня тише, свои удары на полной громкости
    if (cur.song) { songSrc = ac.createBufferSource(); songSrc.buffer = cur.song; songSrc.connect(songBus); songSrc.start(startAt); }
    clock = now(); run = true; pump();
  });
}
function pump() { if (!run) return; while (evI < evs.length && startAt + evs[evI].t / rate() < ac.currentTime + 0.3) { const e = evs[evI++]; e.go(startAt + e.t / rate()); } }
setInterval(pump, 60);
function stop() { run = false; loadId++; if (songSrc) { try { songSrc.stop(); } catch {} songSrc = null; } if (ac) hush(); }
function finish() {
  run = false; const mine = notes.filter((n) => !n.auto);
  if (mode === 'listen') { prep(); return; }
  const pct = Math.max(0, Math.round((hits - Math.min(extra * 0.25, hits * 0.3)) / Math.max(1, mine.length) * 100));
  const bid = cur.tr?.id || cur.cid; if (bid && pct > (best[bid] || 0)) { best[bid] = pct; store.set('best', best); }
  const errs = notes.filter((n) => n.st === 1 && n.err !== undefined).map((n) => n.err).sort((a, b) => a - b), mid = errs[errs.length >> 1] || 0;
  $('pct').textContent = pct + '%'; $('finText').textContent = pct >= 95 ? 'Бери гитариста и в тур' : pct >= 80 ? 'Мощно!' : pct >= 55 ? 'Качает!' : pct >= 30 ? 'Уже похоже на бит' : 'Сбавь скорость и ещё раз';
  $('finInfo').textContent = `Попал ${hits} из ${mine.length}. Лучшая серия: ${maxCombo}.` + (errs.length > 10 && Math.abs(mid) > 0.03 ? (mid > 0 ? ' Чаще бьёшь чуть поздно.' : ' Чаще бьёшь чуть рано.') : '');
  $('fin').hidden = false;
}

/* ---------- экраны ---------- */
function show() { on = true; $('home').hidden = true; $('play').hidden = false; if (history.state !== 'play') history.pushState('play', ''); layout(); last = performance.now(); requestAnimationFrame(frame); navigator.wakeLock?.request('screen').then((w) => { if (on) wake = w; else w.release(); }).catch(() => {}); }
function leave() { on = false; stop(); cur = null; fingers.clear(); wake?.release().catch(() => {}); wake = null; $('play').hidden = $('prep').hidden = $('fin').hidden = true; $('play').hidden = true; $('home').hidden = false; home(); }
window.onpopstate = () => { if (on) leave(); };
$('back').onclick = () => { if (view === 'lanes' && cur && $('prep').hidden && !cur.busy) { stop(); prep(); } else history.back(); };
$('free').onclick = () => { audio(); view = 'free'; cur = null; $('prep').hidden = $('fin').hidden = true; if (!on) show(); };
function segs() { for (const [id, v] of [['speed', speed], ['diff', diff], ['auto', autoK], ['vol', songVol]]) for (const b of $(id).children) b.setAttribute('aria-pressed', Number(b.dataset.v) === v); }
for (const id of ['speed', 'diff', 'auto', 'vol']) $(id).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const v = Number(b.dataset.v); if (id === 'speed') speed = v; else if (id === 'diff') diff = v; else if (id === 'vol') songVol = v; else autoK = v; store.set(id, v); segs(); if (id === 'diff') about(); };
function about() { $('prepAbout').textContent = cur.tr ? cur.tr.about : cur.busy || `Бить: ${songHits().filter((h) => !h.g).length}. ` + (cur.chart ? (diff > 0.12 ? 'Тусклые полоски играют сами, их бить не надо.' : 'Здесь вся партия, бить надо всё.') : (cur.want ? 'Это другая запись, готовая партия не подошла. ' : '') + 'Расставил их на слух по песне, это не точная партия барабанщика.'); }
function prep() { stop(); notes = []; view = 'lanes'; layout(); $('fin').hidden = true; $('prep').hidden = false; $('prepName').textContent = cur.tr ? cur.tr.name : cur.name; $('speed').hidden = !cur.tr; $('diff').hidden = !!cur.tr; $('listen').hidden = !cur.tr && !cur.chart; $('tune').textContent = calib === null ? 'Подстроить звук под телефон' : `Звук подстроен: ${Math.round(calib * 1000)} мс. Изменить`; $('go').disabled = !!cur.busy; $('go').style.opacity = cur.busy ? 0.4 : 1; segs(); about(); }
// 12 щелчков, бить в такт: середина ошибок и есть задержка
let tune = null;
$('tune').onclick = () => { audio(); if (tune) return; loaded.then(() => { const t0 = ac.currentTime + 0.6; tune = { t0, d: [] }; for (let i = 0; i < 12; i++) drum('n', t0 + i * 0.6, 2.4); $('tunePad').hidden = false; $('tuneMsg').textContent = 'Бей сюда вместе со щелчками'; setTimeout(() => { const d = tune.d.sort((a, b) => a - b), m = d[d.length >> 1], ok = d.length >= 6 && d[Math.floor(d.length * 0.8)] - d[Math.floor(d.length * 0.2)] < 0.14; if (ok) { calib = Math.max(0, Math.min(0.4, m)); store.set('calib', calib); } tune = null; $('tuneMsg').textContent = ok ? 'Готово!' : 'Не получилось, попробуй ещё раз: бей ровно на каждый щелчок'; setTimeout(() => { $('tunePad').hidden = true; if (cur) prep(); }, ok ? 700 : 2200); }, 8300); }); };
$('tunePad').addEventListener('pointerdown', (e) => { e.preventDefault(); if (!tune) return; const x = ac.currentTime - tune.t0, k = Math.round((x - 0.12) / 0.6); if (k >= 2 && k < 12) tune.d.push(x - k * 0.6); $('tunePad').style.background = '#ff5a1f'; setTimeout(() => { $('tunePad').style.background = ''; }, 90); });
// ручная подстройка: каждый тап двигает полоски на 20 мс
for (const b of document.querySelectorAll('#nudge button')) b.onclick = () => { audio(); calib = Math.max(-0.2, Math.min(0.4, lag() + Number(b.dataset.v))); store.set('calib', calib); prep(); };
$('go').onclick = () => begin('play'); $('listen').onclick = () => begin('listen'); $('again').onclick = () => begin(mode); $('toPrep').onclick = prep;
// файл песни остаётся в памяти браузера на этом телефоне, чтобы не выбирать его каждый раз
const idb = (fn, wr) => new Promise((ok, no) => { const r = indexedDB.open('drums', 1); r.onupgradeneeded = () => r.result.createObjectStore('songs'); r.onerror = () => no(r.error); r.onsuccess = () => { const t = r.result.transaction('songs', wr ? 'readwrite' : 'readonly'), q = fn(t.objectStore('songs')); t.oncomplete = () => { ok(q.result); r.result.close(); }; t.onerror = t.onabort = () => no(t.error); }; });
$('file').onclick = (e) => { if (e.isTrusted) wantChart = null; };
$('file').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) openSong(f, wantChart); wantChart = null; };
async function openSong(f, want) {
  audio(); const me = cur = { name: want ? want.name : f.name.replace(/\.[^.]+$/, ''), want, busy: 'Открываю песню…' }; view = 'lanes'; if (!on) show(); prep();
  try {
    const bytes = await f.arrayBuffer(), keep = bytes.slice(0), song = await ac.decodeAudioData(bytes); if (cur !== me) return; me.busy = 'Слушаю песню…'; about();
    me.beats = await findBeats(song, (p) => { if (cur === me) { me.busy = `Слушаю песню… ${Math.round(p * 100)}%`; about(); } }); for (const c of CHARTS) { const a = alignChart(me.beats, c); if (a.ok) { me.cid = c.id; me.name = c.name; me.chart = c.hits.map((h) => ({ ...h, t: h.t + a.off })); idb((s) => s.put(new Blob([keep]), c.id), true).then(() => store.set('has-' + c.id, 1)).catch(() => {}); break; } }
    me.song = song; me.busy = ''; if (cur === me) prep();
  } catch { if (cur === me) { me.busy = 'Не получилось открыть этот файл. Нужен обычный mp3, m4a или wav. Песни из Яндекс Музыки, Apple Music и Spotify защищены, их выбрать нельзя.'; about(); } }
}
function home() {
  $('songs').innerHTML = ''; $('songsH').hidden = !CHARTS.length;
  for (const c of CHARTS) { const b = document.createElement('button'), has = store.get('has-' + c.id, 0); b.className = 'tr'; b.innerHTML = `<b>${c.name}</b><i>${best[c.id] ? best[c.id] + '%' : ''}</i><span>${c.artist}. ${has ? 'Файл уже на телефоне' : 'Нажми и выбери свой файл песни'}</span>`;
    b.onclick = async () => { audio(); const f = has && await idb((s) => s.get(c.id)).catch(() => null); if (f) openSong(f, c); else if (has) { store.set('has-' + c.id, 0); home(); } else { wantChart = c; $('file').click(); } }; $('songs').append(b); }
  $('list').innerHTML = ''; for (const t of TRACKS) { const b = document.createElement('button'); b.className = 'tr'; b.innerHTML = `<b>${t.name}</b><i>${best[t.id] ? best[t.id] + '%' : ''}</i><span>${t.about}</span><span class="lv">${['', 'легко', 'нормально', 'сложно', 'очень сложно', 'ад'][t.lvl]}</span>`; b.onclick = () => { audio(); cur = { tr: t }; view = 'lanes'; if (!on) show(); prep(); }; $('list').append(b); }
}

/* ---------- касания ---------- */
const pt = (e) => { if (cv.clientWidth !== W || cv.clientHeight !== H) layout(); const r = cv.getBoundingClientRect(); return padAt(e.clientX - r.left, e.clientY - r.top); };
cv.addEventListener('pointerdown', (e) => { e.preventDefault(); audio(); const q = pt(e); if (q) { fingers.set(e.pointerId, q); hit(q); } });
for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, (e) => fingers.delete(e.pointerId));
cv.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); cv.addEventListener('contextmenu', (e) => e.preventDefault());
const KEYS = { KeyF: 's', KeyJ: 's', KeyD: 'h', KeyK: 'x', KeyS: 'c', KeyL: 'u', Space: 'k', KeyV: 'k', KeyN: 'k' }; // клавиатура, если открыть на компьютере
window.addEventListener('keydown', (e) => { const p = KEYS[e.code]; if (!on || !p || e.repeat || !$('prep').hidden || !$('fin').hidden) return; e.preventDefault(); audio(); hit({ p, lane: laneOf(p), side: e.code === 'KeyN' ? 'R' : 'L' }); });
window.addEventListener('resize', () => on && layout());
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (run) { stop(); prep(); } ac?.suspend(); } else if (on) { ac?.resume(); navigator.wakeLock?.request('screen').then((w) => { if (on) wake = w; else w.release(); }).catch(() => {}); } });

/* ---------- рисование ---------- */
const lit = (k, t) => Math.max(0, 1 - (t - (flash[k] ?? -1e9)) / 170);
function label(s, x, y, size, c = '#14110f') { g.fillStyle = c; g.font = `800 ${size}px Rubik`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); }
function kicks(t) { for (const [i, s] of ['L', 'R'].entries()) { const a = Math.max(lit('k' + s, t), lit('k', t)), x = i * W / 2 + 4, w = W / 2 - 8, h = H - kickTop - 6; g.fillStyle = a > 0 ? '#efe6d6' : '#3a322b'; g.beginPath(); g.roundRect(x, kickTop + 3, w, h, 8); g.fill(); label('Бочка', x + w / 2, kickTop + h * 0.48, Math.min(24, h * 0.35), a > 0 ? '#14110f' : '#efe6d6'); } }
function drawFree(t) {
  const N = { h: 'Хэт', o: 'Открытый', s: 'Малый', t: 'Том', u: 'Том', f: 'Флор', c: 'Крэш', d: 'Крэш', r: 'Райд', x: 'Чайна' };
  for (const q of pads) { const a = lit(q.p, t), metal = 'hocdrx'.includes(q.p), r = q.r * (1 + a * 0.05);
    g.fillStyle = a > 0 ? '#fff' : metal ? '#c9962f' : '#efe6d6'; g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fill();
    if (metal) { g.strokeStyle = 'rgba(60,35,5,.35)'; g.lineWidth = 1.5; for (const k of [0.85, 0.7, 0.55]) { g.beginPath(); g.arc(q.x, q.y, r * k, 0, 7); g.stroke(); } g.fillStyle = a > 0 ? '#ffe9b8' : '#e0b456'; g.beginPath(); g.arc(q.x, q.y, r * 0.3, 0, 7); g.fill(); }
    else { g.strokeStyle = COL[q.p]; g.lineWidth = r * 0.12; g.beginPath(); g.arc(q.x, q.y, r * 0.94, 0, 7); g.stroke(); }
    label(N[q.p], q.x, q.y + (metal ? r * 0.02 : 0), r * (N[q.p].length > 6 ? 0.27 : 0.34)); }
}
function drawLanes(t) {
  const lw = W / 5, ap = 1.5 * Math.max(0.6, rate()), px = laneTop / ap; // ap — сколько секунд песни видно впереди
  for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#1a1613' : '#1f1a16'; g.fillRect(i * lw, 0, lw, laneTop); const a = lit(LANES[i].hit, t); if (a > 0) { g.globalAlpha = a * 0.25; g.fillStyle = COL[LANES[i].hit]; g.fillRect(i * lw, 0, lw, laneTop); g.globalAlpha = 1; } }
  g.save(); g.beginPath(); g.rect(0, 0, W, laneTop + 14); g.clip();
  for (const pass of [0, 1]) for (const n of notes) { if (n.t > clock + ap + 0.1) break; if (n.st === 1 || n.t < clock - 0.25 || (n.lane < 0) !== !pass) continue; const y = laneTop - (n.t - clock) * px; g.globalAlpha = n.st === 2 ? 0.25 : n.auto ? 0.3 : 1; g.fillStyle = COL[n.p];
    if (n.lane < 0) g.fillRect(4, y - (n.auto ? 1.5 : 3), W - 8, n.auto ? 3 : 6); else { g.beginPath(); n.auto ? g.roundRect(n.lane * lw + lw * 0.2, y - 5, lw * 0.6, 10, 4) : g.roundRect(n.lane * lw + lw * 0.1, y - 10, lw * 0.8, 20, 6); g.fill(); g.strokeStyle = '#14110f'; g.lineWidth = 2; g.stroke(); } }
  g.restore(); g.globalAlpha = 1;
  g.fillStyle = '#ff5a1f'; g.fillRect(0, laneTop - 2, W, 4);
  for (let i = 0; i < 5; i++) { const l = LANES[i], a = lit(l.hit, t), h = kickTop - laneTop - 12; g.fillStyle = a > 0 ? '#fff' : COL[l.hit]; g.beginPath(); g.roundRect(i * lw + 4, laneTop + 8, lw - 8, h, 8); g.fill(); label(l.name, i * lw + lw / 2, laneTop + 8 + h / 2, Math.min(24, lw * 0.235)); }
  if (combo > 4) label(String(combo), W / 2, laneTop * 0.36, Math.min(64, laneTop * 0.3), 'rgba(239,230,214,.5)');
  if (word && t - word.at < 450) label(word.s, W / 2, laneTop * 0.6, 22, word.s === 'Точно!' ? '#ff5a1f' : '#efe6d6');
  if (run && clock < 0 && !cur.song) { const n = Math.ceil(-clock * cur.tr.bpm / 60); if (n > 0 && n < 5) label(String(5 - n), W / 2, laneTop * 0.45, 72, '#ff5a1f'); }
  if (run) { g.fillStyle = '#ff5a1f'; g.fillRect(0, 0, W * Math.max(0, Math.min(1, clock / cur.end)), 3); }
}
function step(dt, t) {
  if (!run) return; const real = now(); clock += dt * rate(); clock += (real - clock) * (Math.abs(real - clock) > 0.08 ? 1 : 0.12); // плавно догоняем звук
  for (const n of notes) { if (n.t > clock) break; if (n.st) continue; if (mode === 'listen' || n.auto) { n.st = 1; flash[n.lane < 0 ? 'k' : LANES[n.lane].hit] = t; } else if (clock - n.t > 0.1 * Math.max(0.8, rate()) + 0.02) { n.st = 2; combo = 0; } }
  if (clock > cur.end + 0.4) finish();
}
function frame(t) { if (!on) return; if (cv.clientWidth !== W || cv.clientHeight !== H) { fingers.clear(); layout(); scrollTo(0, 0); } const dt = Math.min(0.1, Math.max(0, (t - last) / 1000)); last = t; step(dt, t); g.fillStyle = '#14110f'; g.fillRect(0, 0, W, H); if (view === 'free') drawFree(t); else drawLanes(t); kicks(t); requestAnimationFrame(frame); }

/* ---------- секретный код ---------- */
async function unlock(code) {
  const box = await fetch('tracks.enc.json').then((r) => { if (!r.ok) throw 0; return r.json(); }).catch(() => { throw new Error('net'); });
  const all = await openBox(box, code); TRACKS = all.filter((t) => t.parts); CHARTS = all.filter((t) => t.chart).map((t) => { let at = 0; return { ...t, hits: t.chart.split(' ').map((x) => { at += parseInt(x.slice(2), 36); return { t: at / 1000, p: x[0], l: Number(x[1]) }; }) }; }); store.set('code', code); $('gate').hidden = true; $('home').hidden = false; home();
}
const gateMsg = (x) => { $('gate').hidden = false; $('gateMsg').textContent = x.message === 'net' ? 'Нет интернета. Подключись и попробуй ещё раз.' : 'Код не подошёл. Проверь буквы и цифры.'; };
$('gate').onsubmit = (e) => { e.preventDefault(); const c = $('code').value.trim().toLowerCase(); if (c) { $('gateMsg').textContent = 'Открываю…'; unlock(c).catch(gateMsg); } };
const code = decodeURIComponent(location.hash.slice(1)).trim().toLowerCase() || store.get('code', '');
history.replaceState(null, '', location.pathname);
if (code) unlock(code).catch(gateMsg); else $('gate').hidden = false;
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
