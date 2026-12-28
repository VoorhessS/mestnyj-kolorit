import theme from '../themes/babka/theme.js?v=5';
import { COLS, ROWS, PAYS, SCATTER, JAR, SCATTER_PAY, FREE, RETRIGGER, RETRIGGER_FROM, BUY_COST, MAX_WIN, SHELF_MAX, CRACKS_MAX, GOLD, GOLD_STEPS, GOLD_LEVELS } from './math.js?v=5';
import { UI } from './i18n.js?v=5';
import { sfx, snd, unlock, apply, mood } from './audio.js?v=5';
import { BETS, wallet, save, play as getRound, START } from './source.js?v=5';
import { STATS } from './stats.js?v=5';

const $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search), cv = $('cv'), main = cv.getContext('2d'); let g = main;
const BASE = `themes/${theme.id}/`, INK = '#1d2440', CELL = 160;
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
let lang = q.get('lang') || store.get('slot-lang') || (/^(ru|be|uk|kk)/.test(navigator.language) ? 'ru' : 'en'); if (!UI[lang]) lang = 'en';
let L = UI[lang], TX = theme.text[lang];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, back = (x) => { x = clamp(x) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };
const lerp = (a, b, k) => a + (b - a) * k, pick = (a) => a[Math.floor(Math.random() * a.length)], frame = () => new Promise((ok) => setTimeout(ok, 16));
const num = (x) => (Math.round(x * 100) / 100).toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-US', { maximumFractionDigits: 2 });

// ---------- pictures ----------
const IM = {};
await Promise.all(theme.images.map((n) => new Promise((ok) => { const i = new Image(); i.onload = i.onerror = ok; i.src = `${BASE}${n}.webp?v=5`; IM[n] = i; })));
await Promise.all([document.fonts.load('80px Ruslan', 'БАБКА'), document.fonts.load('80px Ruslan', 'ABC'), document.fonts.load('900 60px Rubik', 'Банка'), document.fonts.load('900 60px Rubik', 'ABC ×2')]);

// ---------- layout: a stage in its own units, fitted to the window ----------
const S = { w: 1080, h: 1920, k: 1, x: 0, y: 0, land: false, dpr: 1 }; let P = {};
function place(id, x, y, w) { const e = $(id); e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.width = w ? w + 'px' : ''; }
function layout() {
  const W = innerWidth, H = innerHeight; S.dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(W * S.dpr); cv.height = Math.round(H * S.dpr); S.land = W / H > 1.02; $('bet').style.transformOrigin = '0 0';
  if (!S.land) {
    S.w = 1080; S.h = clamp(1080 * H / W, 1800, 2340); const e = S.h - 1800, fy = 424 + e * 0.44;
    P = { fx: 0, fy, sc: 1, hero: [250, fy + 96, 0.86 + e * 0.0003], logo: [716, fy - 118 - e * 0.1, Math.min(1.1, 0.84 + e * 0.0007)], bub: [600, 158 + e * 0.1] };
    const by = fy + 984 + e * 0.05; place('winbox', 60, by, 960); place('ctl', 0, by + 124 + e * 0.14); $('top').style.left = 'auto'; $('top').style.right = '30px'; $('top').style.top = '24px';
    place('bSpin', 425, -4); place('bBuy', 44, 0); place('bAuto', 322, 146); place('bTurbo', 700, 146); place('bet', 700, 6); $('bet').style.transform = 'scale(.86)'; place('bal', 44, 154, 262);
  } else {
    S.h = 1080; S.w = clamp(1080 * W / H, 1440, 2340); const side = (S.w - 1004) / 2, m = side, z = Math.min(1, m / 560);
    P = { fx: m, fy: 40, sc: 0.93, hero: [m * 0.5, 1030, z], logo: [m * 0.5, 225, z * 0.8], bub: [m * 0.5, 970 - 640 * z] };
    const c = S.w - m / 2 + 4, bz = Math.min(0.78, (m - 20) / 440); place('winbox', m + 30, 958, 944); place('ctl', 0, 0); $('top').style.left = '24px'; $('top').style.right = 'auto'; $('top').style.top = '20px';
    place('bSpin', c - 115, 400); place('bBuy', c - 135, 210); place('bAuto', c - 116, 680); place('bTurbo', c + 12, 680); place('bet', c - 215 * bz, 816); $('bet').style.transform = `scale(${bz})`; place('bal', c - 120, 950, 240);
  }
  S.k = Math.min(W / S.w, H / S.h); S.x = (W - S.w * S.k) / 2; S.y = (H - S.h * S.k) / 2; $('stage').style.transform = `translate(${S.x}px,${S.y}px) scale(${S.k})`; $('stage').style.width = S.w + 'px'; $('stage').style.height = S.h + 'px'; draws();
}
addEventListener('resize', layout);
const cellXY = (c, r) => [60 + c * CELL + CELL / 2, 110 + r * CELL + CELL / 2];   // inside the cabinet

// ---------- state ----------
let grid = [], parts = [], pops = [], flyers = [], jarsFly = [], coins = [], banner = null, bub = null, time = 0, shake = 0, night = 0, nightTo = 0, heroPose = 0, heroUntil = 0, heroHop = 0;
let busy = false, fast = false, turbo = false, auto = 0, dry = 0, free = null, multShow = null, shown = 0, capText = '', skipWait = null, tease = 0, teaseAt = 0, lastDrop = 0, scCount = 0;
const sp = () => (fast ? 0.42 : turbo ? 0.6 : 1);
const wait = (ms) => new Promise((ok) => { let id = 0; const done = () => { clearTimeout(id); skipWait = null; ok(); }; id = setTimeout(done, ms * sp()); skipWait = ms > 700 ? done : null; });
const hero = (p, ms = 1500) => { heroPose = p; heroUntil = time + ms / 1000; heroHop = 1; };
function say(key, ms = 1700, force) { if (!force && Math.random() < 0.45) return; bub = { text: pick(TX.say[key]), t: time, till: time + ms / 1000 }; hero(key === 'dry' ? 3 : key === 'big' || key === 'bonus' ? 2 : 1, ms); }
const newCell = (sym, jar, r, fromY, delay) => ({ sym, jar, y: fromY, ty: r, v: 0, delay, sc: 1, hit: 0, land: 0, a: 1 });
for (let c = 0; c < COLS; c++) { grid.push([]); for (let r = 0; r < ROWS; r++) grid[c].push(newCell([0, 5, 2, 7, 4, 1, 8, 3, 6][(c * 4 + r * 7 + (c >> 1)) % 9], 0, r, r, 0)); }

// ---------- drawing ----------
// anything that does not change every frame is drawn once at the real pixel size and then only copied
const cache = new Map(); const draws = () => cache.clear();
function layer(key, w, h, scale, fn) { let c = cache.get(key); if (!c) { c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * scale)); c.height = Math.max(1, Math.ceil(h * scale)); const keep = g; g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.scale(c.width / w, c.height / h); fn(); g = keep; cache.set(key, c); } return c; }
const px = () => S.k * S.dpr;
function text(str, x, y, size, col, o = {}) { g.font = `${o.w || 900} ${size}px ${o.f || 'Rubik'}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (o.st !== 0) { g.lineWidth = o.st || size * 0.2; g.strokeStyle = INK; g.strokeText(str, x, y); } g.fillStyle = col; g.fillText(str, x, y); }
function rrect(x, y, w, h, r, fill, lw, st) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = st; g.stroke(); }
const fit = (s, z, w = 940) => { g.font = `900 ${z}px Rubik`; return Math.min(z, z * w / Math.max(1, g.measureText(s).width)); };
function sprite(cell, x, y, size) {
  const jar = cell.sym === JAR, sc = cell.sym === SCATTER, im = IM[jar ? theme.jars[theme.jarTier(cell.jar)] : 's' + cell.sym], sq = cell.land > 0 ? Math.sin((1 - cell.land) * Math.PI) * 0.13 * cell.land : 0;
  const k = size * cell.sc * (sc ? 1.02 + 0.04 * Math.sin(time * 5) : 1); g.save(); g.translate(x, y); g.globalAlpha *= cell.a; if (cell.hit) g.rotate(Math.sin(time * 16) * 0.06); g.scale(1 + sq, 1 - sq);
  if (cell.hit) { g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(layer('glow', 220, 220, 0.5, () => { const gr = g.createRadialGradient(110, 110, 8, 110, 110, 108); gr.addColorStop(0, 'rgba(255,220,110,.75)'); gr.addColorStop(1, 'rgba(255,180,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 220, 220); }), -k * 0.7, -k * 0.7, k * 1.4, k * 1.4); g.restore(); }
  g.drawImage(layer(`s${cell.sym}:${cell.jar}`, 160, 160, P.sc * px(), () => {
    g.drawImage(im, 0, 0, 160, 160); if (jar) { const s = '×' + cell.jar; text(s, 80, 103, s.length > 3 ? 38 : s.length > 2 ? 46 : 54, cell.jar >= 50 ? '#b01e1e' : INK, { st: 0 }); } if (sc) text(TX.scatter, 80, 132, 25, '#fff', { st: 3 }); }), -k / 2, -k / 2, k, k); g.restore();
}
function drawBub(x, y) {
  if (!bub || time > bub.till) return; const k = Math.min(1, (time - bub.t) / 0.18, (bub.till - time) / 0.14); g.save(); g.translate(x, y); g.scale(back(k), back(k)); g.font = '800 38px Rubik'; const w = g.measureText(bub.text).width + 60, o = S.land ? 0 : -w / 2 + 60;
  g.beginPath(); g.roundRect(-w / 2, -46, w, 84, 30); g.moveTo(o - 14, 34); g.lineTo(o - (S.land ? 6 : 44), 78); g.lineTo(o + 22, 34); g.closePath(); g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#fff'; g.fill(); text(bub.text, 0, -2, 38, INK, { st: 0, w: 800 }); g.restore();
}
const SHELF_Y = 128, shelfPos = (i, n) => [(i - (n - 1) / 2) * Math.min(74, 500 / Math.max(1, n - 1)), SHELF_Y - 34];   // jar i of n, in panel units
function panel(x, y, k) {
  g.save(); g.translate(x, y); g.scale(k, k); rrect(-290, -132, 580, 100, 32, INK, 8, '#ffd23a'); const a = `${L.free}: ${free.left}`, b = `×${Math.max(1, free.mult)}`; text(a, -88, -80, fit(a, 44, 340), '#fff', { st: 0 }); text(b, 190, -79, fit(b, 74, 170), '#ffd23a', { st: 0 });
  const q = free.shelf, fall = free.fall ? time - free.fall : 0, wob = free.cracks > 2 ? Math.sin(time * 22) * (free.cracks - 2) * 0.006 : 0;
  g.save(); g.rotate(wob); const half = (d) => { g.save(); g.beginPath(); g.rect(d < 0 ? -340 : 0, SHELF_Y - 40, 340, 160); g.clip(); g.drawImage(IM[theme.shelf], -320, SHELF_Y, 640, 90); g.restore(); };
  if (fall) for (const d of [-1, 1]) { g.save(); g.globalAlpha = clamp(1.4 - fall); g.translate(d * 60 * fall, 900 * fall * fall); g.rotate(-d * fall * 1.3); half(d); g.restore(); } else { half(-1); half(1); }
  if (!fall) for (let i = 0; i < free.cracks; i++) { const cx = [0, -130, 140, -220, 230][i % 5]; g.beginPath(); g.moveTo(cx, SHELF_Y + 14); g.lineTo(cx + 12, SHELF_Y + 26); g.lineTo(cx - 8, SHELF_Y + 36); g.lineTo(cx + 7, SHELF_Y + 52); g.lineWidth = 13; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#fff0d0'; g.stroke(); }
  if (!fall) text(`${q.length}/${SHELF_MAX}`, 272, SHELF_Y + 34, 34, q.length >= SHELF_MAX - 1 ? '#ff7a5a' : '#ffe27a', { st: 8 });   // how full the shelf is
  if (!q.length && !fall) text(TX.shelfName, 0, SHELF_Y - 28, 40, 'rgba(255,226,122,.75)', { st: 6 });
  q.forEach((v, i) => { const [px0, py0] = shelfPos(i, q.length); g.save(); g.translate(px0 + (fall ? (i - 3) * 90 * fall : 0), py0 + (fall ? 1500 * fall * fall - 260 * fall : 0)); if (fall) { g.rotate(fall * (i % 2 ? 5 : -5)); g.globalAlpha = clamp(1.6 - fall * 1.4); } sprite({ sym: JAR, jar: v, sc: 1, hit: free.blow > i ? 1 : 0, land: 0, a: 1 }, 0, 0, 96); g.restore(); }); g.restore(); g.restore();
}
const steps = () => GOLD_STEPS[Math.min(free.level, GOLD_LEVELS - 1)], pipX = (i) => { const n = steps(); return n > 5 ? 390 : 390 + (i - (n - 1) / 2) * Math.min(40, 128 / n); };   // up to 5 dots, then a number
function scale() {   // golden scale on the cornice: 3 golden symbols remove the next cheap one
  const y = 58, full = free.level >= GOLD_LEVELS; rrect(540 - 330, y - 46, 660, 92, 30, INK, 7, '#ffd23a'); g.drawImage(IM.s11, 540 - 322, y - 41, 82, 82);
  const n = steps(), num0 = full ? '★' : `${free.gold}/${n}`; if (n > 5) text(num0, 390, y + 2, 50 * (free.pip > time ? 1 + (free.pip - time) : 1), '#ffd23a', { st: 0 }); else for (let i = 0; i < n; i++) { const on = full || i < free.gold, p = on && free.pip > time && i === free.gold - 1 ? 1 + (free.pip - time) : 1; g.beginPath(); g.arc(pipX(i), y, (n > 3 ? 11 : 15) * p, 0, 7); g.fillStyle = on ? '#ffd23a' : '#3a4468'; g.fill(); g.lineWidth = 5; g.strokeStyle = on ? '#fff3b0' : '#6a749a'; g.stroke(); }
  g.beginPath(); g.moveTo(462, y - 13); g.lineTo(480, y); g.lineTo(462, y + 13); g.lineWidth = 8; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#ffd23a'; g.stroke();
  for (let i = 0; i < GOLD_LEVELS; i++) { const x = 542 + i * 86, out = i < free.level, k = i === free.level ? 78 + 5 * Math.sin(time * 5) : 68; g.save(); g.globalAlpha = out ? 0.38 : 1; g.drawImage(IM['s' + (8 - i)], x - k / 2, y - k / 2, k, k); g.restore(); if (out) { g.beginPath(); g.moveTo(x - 24, y - 24); g.lineTo(x + 24, y + 24); g.moveTo(x + 24, y - 24); g.lineTo(x - 24, y + 24); g.lineWidth = 14; g.strokeStyle = INK; g.stroke(); g.lineWidth = 7; g.strokeStyle = '#ff5a4a'; g.stroke(); } }
}
const toStage = (x, y) => [P.fx + x * P.sc, P.fy + y * P.sc], panelAt = () => (S.land ? [P.hero[0], 890, P.hero[2] * 0.86] : [P.logo[0] - 6, P.logo[1] - 24, 0.98 * Math.min(1, P.logo[2] + 0.06)]);
function drawBanner() {
  const k = back((time - banner.t) * 3.4), z = k * (S.land ? 0.8 : 1), ls = banner.title.split('\n'), n = ls.length, v = banner.val == null ? null : num(banner.val);
  g.save(); g.fillStyle = `rgba(16,10,36,${0.66 * clamp((time - banner.t) * 4)})`; g.fillRect(-S.x / S.k - 60, -S.y / S.k - 60, innerWidth / S.k + 120, innerHeight / S.k + 120); g.translate(S.w / 2, S.h * 0.44); g.scale(z, z);
  g.save(); g.rotate(time * 0.25); g.globalAlpha = 0.3; for (let i = 0; i < 14; i++) { g.rotate(Math.PI / 7); g.beginPath(); g.moveTo(0, 0); g.lineTo(-90, -900); g.lineTo(90, -900); g.closePath(); g.fillStyle = i % 2 ? '#ffd23a' : '#ff7a3a'; g.fill(); } g.restore();
  ls.forEach((l, i) => text(l, 0, (i - (n - 1) / 2) * 130 - (v ? 150 : 40), fit(l, 124), i % 2 ? '#fff' : '#ffd23a', { st: 26 })); if (v) text(v, 0, 60, fit(v, 190), '#fff', { st: 32 }); if (banner.sub) text(banner.sub, 0, n * 65 + (v ? 130 : 110), fit(banner.sub, 46), '#ffe9a0', { w: 700, st: 10 }); g.restore();
}
function fire(x, y, w, h, k) {   // the column where the next granny may land is on fire
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalAlpha = k; const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,90,20,.25)'); gr.addColorStop(0.5, 'rgba(255,110,20,.55)'); gr.addColorStop(1, 'rgba(255,190,40,.95)'); g.fillStyle = gr; g.fillRect(x, y, w, h);
  for (const [col, size, sp0, n] of [['#e8401a', 1, 5, 4], ['#ff8a1e', 0.74, 7, 4], ['#ffd94a', 0.46, 9, 3]]) { g.fillStyle = col; g.beginPath(); g.moveTo(x - 10, y + h + 10); for (let i = 0; i < n; i++) { const a = x + w * i / n, b = x + w * (i + 1) / n, top = y + h - k * h * size * (0.5 + 0.22 * Math.sin(time * sp0 + i * 2.1 + size * 9) + 0.1 * Math.sin(time * sp0 * 2.3 + i)); g.lineTo(a, y + h - 60 * size); g.quadraticCurveTo(a, (top + y + h) / 2, (a + b) / 2 + Math.sin(time * sp0 + i) * 16, top); g.quadraticCurveTo(b, (top + y + h) / 2, b, y + h - 60 * size); } g.lineTo(x + w + 10, y + h + 10); g.closePath(); g.fill(); }
  g.fillStyle = '#fff0a0'; for (let i = 0; i < 12; i++) { const q = (time * (0.7 + (i % 4) * 0.2) + i * 0.37) % 1; g.globalAlpha = k * (1 - q); g.beginPath(); g.arc(x + w * ((i * 0.31 + 0.08 * Math.sin(time * 4 + i)) % 1), y + h - q * h, 6 * (1 - q) + 2, 0, 7); g.fill(); } g.restore();
}
function draw() {
  g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); const W = innerWidth, H = innerHeight, m = Math.max(W, H), wall = (n) => layer(n, W, H, S.dpr, () => g.drawImage(IM[n], (W - m) / 2, (H - m) / 2, m, m)); if (night < 0.99) g.drawImage(wall('bg'), 0, 0, W, H); if (night > 0.01) { g.globalAlpha = night < 0.99 ? night : 1; g.drawImage(wall('bgBonus'), 0, 0, W, H); g.globalAlpha = 1; }
  g.translate(S.x + Math.sin(time * 91) * shake * S.k, S.y + Math.cos(time * 77) * shake * S.k); g.scale(S.k, S.k);
  if (free && !S.land) panel(...panelAt()); else { const z = P.logo[2], f = lang === 'ru' ? 124 : 108; g.drawImage(layer('logo', 800, 300, z * px(), () => { text(TX.title[0], 400, 92, f, '#e84a3e', { f: 'Ruslan', w: 400, st: 26 }); text(TX.title[1], 400, 208, f, '#ffffff', { f: 'Ruslan', w: 400, st: 26 }); }), P.logo[0] - 400 * z, P.logo[1] - 150 * z, 800 * z, 300 * z); }
  // the hero stands behind the cabinet
  const hk = P.hero[2], br = Math.sin(time * 2.2) * 0.008; g.save(); g.translate(P.hero[0], P.hero[1] - Math.sin(heroHop * Math.PI) * 26); g.scale(hk * (1 - br), hk * (1 + br)); const hi = theme.hero[time < heroUntil ? heroPose : 0]; g.drawImage(layer(hi, 620, 700, hk * px(), () => g.drawImage(IM[hi], 0, 0, 620, 700)), -310, -640, 620, 700); g.restore(); if (S.land && free) panel(...panelAt());
  // the cabinet and the symbols
  g.save(); g.translate(P.fx, P.fy); g.scale(P.sc, P.sc); g.drawImage(layer('back', 960, 800, P.sc * px(), () => g.drawImage(IM.back, 0, 0, 960, 800)), 60, 110, 960, 800); if (night > 0.01) { g.globalAlpha = night * 0.35; g.fillStyle = '#7a1f6a'; g.fillRect(60, 110, 960, 800); g.globalAlpha = 1; }
  if (tease) fire(60 + (tease - 1) * CELL, 110, CELL, 800, clamp((time - teaseAt) * 5));
  const each = (f) => grid.forEach((c, ci) => c.forEach((k) => f(k, 60 + ci * CELL + CELL / 2, 110 + k.y * CELL + CELL / 2)));
  g.save(); g.beginPath(); g.rect(56, 106, 968, 808); g.clip(); each((k, x, y) => { if (!k.hit && k.y > -1.2 && k.y < ROWS + 0.4) sprite(k, x, y, 150); }); g.restore();
  if (tease) { const x = 60 + (tease - 1) * CELL, k = clamp((time - teaseAt) * 5); g.save(); g.globalAlpha = k * (0.75 + 0.25 * Math.sin(time * 18)); g.beginPath(); g.roundRect(x + 4, 114, CELL - 8, 792, 12); g.lineWidth = 16; g.strokeStyle = '#ff6a1e'; g.stroke(); g.lineWidth = 7; g.strokeStyle = '#ffe27a'; g.stroke(); g.restore(); }
  g.drawImage(layer('frame', 1080, 970, P.sc * px(), () => g.drawImage(IM.frame, 0, 0, 1080, 970)), 0, 0, 1080, 970); each((k, x, y) => { if (k.hit) sprite(k, x, y, 150 * (1 + 0.1 * Math.min(1, k.hit))); });
  if (free) scale(); const cap = free ? '' : `${L.upTo} ×${num(MAX_WIN / 10)}`; if (cap !== capText) { capText = cap; cache.delete('cap'); } g.drawImage(layer('cap', 700, 60, P.sc * px(), () => text(cap, 350, 30, 36, '#ffe27a', { st: 7 })), 190, 32, 700, 60);
  for (const p of parts) { g.save(); g.globalAlpha = Math.min(1, p.l * 2.4); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); if (p.sq) g.roundRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2, 4); else g.arc(0, 0, p.r, 0, 7); g.fill(); g.stroke(); g.restore(); }
  for (const p of pops) { const k = (time - p.t) / p.d; if (k < 0 || k > 1) continue; g.save(); g.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1; g.translate(p.x, p.y - k * 60); const z = back(k * 5); g.scale(z, z); if (p.im) { g.drawImage(p.im, -p.size / 2, -p.size / 2, p.size, p.size); const r = p.size * 0.42 * clamp((k - 0.15) * 6); g.beginPath(); g.moveTo(-r, -r); g.lineTo(r, r); g.moveTo(r, -r); g.lineTo(-r, r); g.lineCap = 'round'; g.lineWidth = 40; g.strokeStyle = INK; g.stroke(); g.lineWidth = 22; g.strokeStyle = '#ff5a4a'; g.stroke(); } else text(p.s, 0, 0, p.size, '#fff'); g.restore(); }
  for (const f of flyers) { const k = ease((time - f.t) / f.d); text(f.s, lerp(f.x, f.tx, k), lerp(f.y, f.ty, k) - Math.sin(k * Math.PI) * 130, lerp(74, 60, k), '#ffd23a'); }
  if (multShow) { const z = back((time - multShow.t) * 5) * (1 + 0.05 * Math.sin(time * 10)); g.save(); g.translate(540, 470); g.scale(z, z); text(`×${multShow.v}`, 0, 0, 210, '#ffd23a', { st: 34 }); g.restore(); }
  g.restore(); drawBub(P.bub[0] + (S.land ? 0 : 60), P.bub[1]);
  for (const f of jarsFly) { const k = ease((time - f.t) / f.d); if (time < f.t || k >= 1) continue; g.save(); g.translate(lerp(f.x, f.tx, k), lerp(f.y, f.ty, k) - Math.sin(k * Math.PI) * f.up); g.rotate(f.rot * k); if (f.im) g.drawImage(f.im, -f.size / 2, -f.size / 2, f.size, f.size); else sprite({ sym: JAR, jar: f.v, sc: 1, hit: 0, land: 0, a: 1 }, 0, 0, lerp(f.size, f.size2, k)); g.restore(); }
  if (banner) drawBanner(); for (const c of coins) { g.save(); g.translate(c.x, c.y); g.scale(Math.cos(c.a) || 0.05, 1); g.drawImage(c.im, -c.r, -c.r, c.r * 2, c.r * 2); g.restore(); }
}
let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000), G = 46 / (sp() * sp()); last = now; time += dt;
  for (let c = 0; c < COLS; c++) for (const k of grid[c]) { if (k.delay > 0) { k.delay -= dt; continue; } if (k.y !== k.ty) { k.v += (k.slow ? G * 0.13 : G) * dt; k.y += k.v * dt; if (k.y >= k.ty) { k.y = k.ty; k.v = 0; k.land = 1; if (!k.out) landed(c, k); } } if (k.land > 0) k.land = Math.max(0, k.land - dt * 4.5); }
  for (const p of parts) { p.l -= dt; p.v += 1500 * dt; p.x += p.u * dt; p.y += p.v * dt; p.a += p.w * dt; } parts = parts.filter((p) => p.l > 0); pops = pops.filter((p) => time - p.t < p.d); flyers = flyers.filter((f) => time - f.t < f.d); jarsFly = jarsFly.filter((f) => time - f.t < f.d);
  for (const c of coins) { c.v += 1300 * dt; c.x += c.u * dt; c.y += c.v * dt; c.a += c.w * dt; } coins = coins.filter((c) => c.y < S.h + 200 + S.y / S.k);
  shake = Math.max(0, shake - dt * 60); heroHop = Math.max(0, heroHop - dt * 3.5); night += (nightTo - night) * Math.min(1, dt * 3); draw(); requestAnimationFrame(tick);
}
function landed(c, k) {
  if (k.sym === SCATTER) { scCount++; sfx.scatter(Math.min(scCount, 6)); shake = 7; const [x, y] = cellXY(c, k.ty); burst(x, y, '#ffd23a', 10, 380); } else if (time - lastDrop > 0.045) { lastDrop = time; sfx.drop(c); }
  if (k.sym === JAR && k.jar >= 10) { const [x, y] = cellXY(c, k.ty); burst(x, y, '#ff8a4a', 10, 380); }
}
function burst(x, y, col, n, v) { if (parts.length > 260) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = v * (0.4 + Math.random() * 0.8); parts.push({ x, y, u: Math.cos(a) * s, v: Math.sin(a) * s - 180, a, w: (Math.random() - 0.5) * 14, r: 7 + Math.random() * 9, l: 0.45 + Math.random() * 0.35, c: col, sq: Math.random() < 0.4 }); } }
function rain(n, items) { for (let i = 0; i < n; i++) coins.push({ x: Math.random() * S.w, y: -100 - Math.random() * 1400, u: (Math.random() - 0.5) * 120, v: 200 + Math.random() * 300, a: Math.random() * 6, w: 3 + Math.random() * 6, r: 38 + Math.random() * 24, im: items ? IM['s' + Math.floor(Math.random() * 9)] : IM.coin }); }
const settled = async () => { const t = performance.now(); while (grid.some((c) => c.some((k) => k.y !== k.ty)) && performance.now() - t < 6000) await frame(); };

// ---------- playing a round back ----------
const setWin = (v) => { shown = v; $('win').textContent = num(v); $('winbox').classList.toggle('hot', v > 0); };
let countId = 0, tag = '';
async function countTo(v, ms) { const me = ++countId, a = shown, t = performance.now(), d = ms * sp(); for (let n = 0; me === countId; n++) { const k = Math.min(1, (performance.now() - t) / d); setWin(k === 1 ? v : Math.round((a + (v - a) * k) * 10) / 10); if (n % 4 === 0) sfx.count(); if (k === 1) return; await frame(); } }
async function reveal(ev) {
  scCount = 0; for (let c = 0; c < COLS; c++) for (const k of grid[c]) { k.ty = ROWS + 6; k.delay = c * 0.035 * sp(); k.out = 1; k.v = 4; } await wait(330);
  const ng = [], marks = [], from = free ? RETRIGGER_FROM - 1 : 3; let sc = 0, next = 0;   // one granny short of the bonus (or of extra spins): the next columns burn and fall slowly
  for (let c = 0; c < COLS; c++) {
    let at = c * 0.07; const slow = sc >= from; if (slow) { at = next || (c - 1) * 0.07 + 0.72; next = at + 1.32; marks.push([c, at]); }
    ng.push(ev.grid[c].map((s, r) => { const k = newCell(s, ev.jars[c][r], r, r - ROWS - 0.6, (at + (ROWS - 1 - r) * 0.028) * sp()); k.slow = slow; return k; })); sc += ev.grid[c].filter((s) => s === SCATTER).length;
  }
  grid = ng; if (marks.length) { say('tease', 2200, 1); let p = 0; for (const [c, t] of marks) { await wait((t - p) * 1000); tease = c + 1; teaseAt = time; sfx.tease(c); p = t; } } await settled(); tease = 0; await wait(110);
}
async function winStep(ev, bet, n) {
  const syms = new Set(ev.wins.map((w) => w.sym)), t0 = time; if (syms.has(0)) syms.add(GOLD); for (const c of grid) for (const k of c) if (syms.has(k.sym)) k.hit = 0.01; sfx.win(n); if (n >= 2) say('chain'); else if (ev.sum >= 15) say('win');
  const up = setInterval(() => { for (const c of grid) for (const k of c) if (k.hit) k.hit = clamp((time - t0) * 5, 0.01, 1); }, 30);
  for (const w of ev.wins) { let x = 0, y = 0, m = 0; grid.forEach((c, ci) => c.forEach((k) => { if (k.sym === w.sym || (k.sym === GOLD && w.sym === 0)) { const [a, b] = cellXY(ci, k.ty); x += a; y += b; m++; } })); pops.push({ x: clamp(x / m, 220, 860), y: y / m, s: '+' + num(w.pay * bet / 10), t: time + 0.05, d: 1.15 * sp(), size: 78 }); }
  countTo(shown + ev.sum * bet / 10, 420); await wait(720); clearInterval(up); let i = 0; grid.forEach((c, ci) => c.forEach((k) => { if (k.hit) { const [x, y] = cellXY(ci, k.ty); burst(x, y, theme.burst[k.sym % GOLD], 7, 460); if (i++ % 3 === 0) sfx.pop(i); } })); shake = Math.min(10, 3 + n * 2); grid = grid.map((c) => c.filter((k) => !k.hit)); await wait(130);
}
async function tumble(ev) {
  for (let c = 0; c < COLS; c++) { const add = ev.fill[c]; grid[c].forEach((k, i) => { k.ty = add.length + i; k.delay = c * 0.02 * sp(); }); grid[c] = add.map((s, r) => newCell(s, ev.jars[c][r], r, r - add.length - 0.5, (c * 0.02 + 0.05 + (add.length - 1 - r) * 0.03) * sp())).concat(grid[c]); }
  await settled(); await wait(90);
}
async function jars(ev, bet, before) {
  const list = []; let i = 0; if (ev.jars.length && !ev.shelf.length) say('jar', 1600, 1); grid.forEach((c, ci) => c.forEach((k) => { if (k.sym === JAR) list.push([ci, k]); }));
  for (const [ci, k] of list) { const [x, y] = cellXY(ci, k.ty); k.hit = 1; await wait(150); sfx.jar(i++); shake = 12; burst(x, y, ['#c8f09a', '#ffd23a', '#ff6a4a'][theme.jarTier(k.jar)], 16, 620); flyers.push({ x, y, tx: 540, ty: 470, s: '×' + k.jar, t: time, d: 0.42 * sp() }); k.a = 0.28; k.hit = 0; await wait(190); }
  if (ev.shelf.length) {   // the whole shelf goes off at once
    say('boom', 1700, 1); for (let n = 1; n <= ev.shelf.length; n++) { free.blow = n; sfx.clink(n); await wait(70); } await wait(260); const [px0, py0, pk] = panelAt(), [tx, ty] = toStage(540, 470), n = ev.shelf.length;
    ev.shelf.forEach((v, i) => { const [a, b] = shelfPos(i, n); jarsFly.push({ x: px0 + a * pk, y: py0 + b * pk, tx, ty, v, t: time + i * 0.035 * sp(), d: 0.42 * sp(), up: 60, rot: (i % 2 ? 1 : -1) * 5, size: 96 * pk, size2: 170 }); }); free.shelf = []; free.blow = 0; free.cracks = 0; await wait(400 + n * 35); sfx.boom(); shake = 24; for (const c of ['#c8f09a', '#ffd23a', '#ff6a4a', '#7ed957']) burst(540, 470, c, 22, 1000);
  } else if (free) free.cracks = 0;
  if (list.length) await wait(330); multShow = { v: ev.mult, t: time }; if (free) free.mult = ev.mult; sfx.mult(); await wait(430); await countTo(before + ev.total * bet / 10, 700); await wait(350); multShow = null;
}
async function stash(ev) {   // no win: the jars go to the shelf, the shelf cracks
  const [px0, py0, pk] = panelAt(), old = free.shelf.slice(), n = ev.shelf.length; let i = 0;
  for (let c = 0; c < COLS; c++) for (const k of grid[c]) if (k.sym === JAR) { const [a, b] = toStage(...cellXY(c, k.ty)), [u, w] = shelfPos(old.length + i, n); jarsFly.push({ x: a, y: b, tx: px0 + u * pk, ty: py0 + w * pk, v: k.jar, t: time + i * 0.12 * sp(), d: 0.5 * sp(), up: 120, rot: 0, size: 150 * P.sc, size2: 96 * pk }); k.a = 0; i++; }
  if (i) { await wait(480 + i * 120); free.shelf = ev.shelf.slice(); sfx.clink(i); } free.cracks = ev.cracks; sfx.crack(ev.cracks); shake = 3 + ev.cracks * 2; if (ev.cracks >= CRACKS_MAX - 2 && !ev.crash && ev.jars.length) say('crack', 1500, 1); await wait(280);
  if (ev.crash) await crash();
}
async function crash() {   // the shelf falls, everything on it is lost
  const [px0, py0, pk] = panelAt(); say('crash', 2200, 1); heroPose = 3; await wait(320); free.fall = time; sfx.crash(); shake = 22; const [x, y] = toStage(540, 300); burst((px0 - P.fx) / P.sc, (py0 + SHELF_Y * pk - P.fy) / P.sc, '#c98248', 26, 700); pops.push({ x: (x - P.fx) / P.sc, y: (y - P.fy) / P.sc, s: L.lost, t: time, d: 1.5 * sp(), size: 150 }); await wait(1250); free.fall = 0; free.shelf = []; free.cracks = 0;
}
async function gold(ev) {   // golden symbols fly to the scale, a full scale removes the cheapest symbol
  const fresh = []; grid.forEach((c, ci) => c.forEach((k) => { if (k.sym === GOLD && !k.done) fresh.push([ci, k]); })); say('gold', 1500, 1); let lv = free.level;
  for (const [ci, k] of fresh) { k.done = 1; const [x, y] = cellXY(ci, k.ty), [a, b] = toStage(x, y), [u, w] = toStage(pipX(free.gold), 58); burst(x, y, '#ffd23a', 14, 520); jarsFly.push({ x: a, y: b, tx: u, ty: w, im: IM.s11, t: time, d: 0.6 * sp(), up: 90, rot: 6.28, size: 120 * P.sc }); await wait(600); free.gold++; free.pip = time + 0.35; sfx.gold(free.gold * 2); await wait(260);
    if (lv < GOLD_LEVELS && free.gold >= GOLD_STEPS[lv]) { free.gold = 0; lv++; free.level = lv; sfx.gone(); shake = 12; say('gone', 1900, 1); const s = 9 - lv; pops.push({ x: 540, y: 430, im: IM['s' + s], t: time, d: 1.6 * sp(), size: 250 }, { x: 540, y: 620, s: L.gone, t: time, d: 1.6 * sp(), size: 72 }); burst(540, 430, theme.burst[s], 24, 800); await wait(1350); if (lv >= GOLD_LEVELS) break; } }
  free.gold = ev.have; free.level = ev.level;
}
async function slipper(ev) {   // granny sweeps the grid with a slipper
  say('slipper', 1700, 1); await wait(420); sfx.throw(); const [tx, ty] = toStage(560, 500), keep = new Set(ev.keep); jarsFly.push({ x: P.hero[0], y: P.hero[1] - 420 * P.hero[2], tx, ty, im: IM[theme.thrown], t: time, d: 0.46 * sp(), up: 180, rot: 12.6, size: 330 * P.sc }); await wait(450); sfx.slap(); shake = 20;
  grid.forEach((c, ci) => c.forEach((k) => { if (k.sym < 9 && !keep.has(k.sym)) { const [x, y] = cellXY(ci, k.ty); burst(x, y, theme.burst[k.sym], 5, 700); k.hit = 1; } })); await wait(90); grid = grid.map((c) => c.filter((k) => !k.hit)); await wait(260);
}
async function show(title, sub, val, ms) {
  const me = { title, sub, val: val == null ? null : 0, t: time }; banner = me;
  if (val != null) { const t = performance.now(), d = Math.min(2600, 900 + val * 2) * sp(); for (let n = 0; performance.now() - t < d; n++) { me.val = Math.round(val * ease((performance.now() - t) / d)); if (n % 3 === 0) sfx.count(); await frame(); } me.val = val; }
  await wait(ms); banner = null;
}
async function bigWin(x, val) { const lv = x >= 200 ? 2 : x >= 50 ? 1 : 0; sfx.big(); say('big', 3000, 1); rain(40 + lv * 45, lv > 0); shake = 14; await show(TX.big[lv], '', val, 1500); }
async function run(mode) {
  if (busy) { fast = true; if (skipWait) skipWait(); return; }
  const bet = wallet.bet, cost = bet * (mode === 'buy' ? BUY_COST : 1); if (wallet.bal < cost) { auto = 0; buttons(); if (mode === 'buy' || wallet.bal < BETS[0]) empty(); else lower(); return; }
  busy = true; fast = false; const round = await getRound(mode), paid = round.payout * bet / 10; wallet.bal = Math.round((wallet.bal - cost + paid) * 100) / 100; save(); bal(wallet.bal - paid); countId++; setWin(0); $('winlab').textContent = L.good; buttons(); sfx.spin(); heroHop = 1;
  let n = 0, start = 0;
  for (const ev of round.events) {
    tag = ev.type;
    if (ev.type === 'reveal') { n = 0; start = shown; await reveal(ev); }
    if (ev.type === 'win') { $('winlab').textContent = L.win; await winStep(ev, bet, n++); }
    if (ev.type === 'tumble') await tumble(ev);
    if (ev.type === 'mult') { countId++; await jars(ev, bet, start); }
    if (ev.type === 'bonus') { grid.forEach((c) => c.forEach((k) => { if (k.sym === SCATTER) k.hit = 1; })); sfx.bonus(); say('bonus', 2600, 1); $('winlab').textContent = L.win; countTo(ev.total * bet / 10, 500); await wait(1300); grid.forEach((c) => c.forEach((k) => { k.hit = 0; })); nightTo = 1; mood.bonus = true; free = { left: ev.spins, mult: 0, shelf: [], cracks: 0, blow: 0, fall: 0, gold: 0, level: 0, pip: 0 }; fast = false; rain(24, true); await show(L.fsTitle(ev.spins), L.fsSub, null, 2600); }
    if (ev.type === 'stash') { if (n && !ev.crash) say('nojar', 1700, 1); await stash(ev); }
    if (ev.type === 'gold') await gold(ev);
    if (ev.type === 'slipper') await slipper(ev);
    if (ev.type === 'burn') { await wait(350); await crash(); }
    if (ev.type === 'free') { free.left = ev.left; fast = false; await wait(260); }
    if (ev.type === 'retrigger') { sfx.bonus(); free.left = ev.left; rain(14, true); await show(L.more(ev.add), '', null, 1100); }
    if (ev.type === 'bonusEnd') { await wait(500); fast = false; sfx.end(); rain(ev.win > 500 ? 110 : 45, false); hero(2, 4000); await show(L.end, L.ended, ev.win * bet / 10, 1800); free = null; nightTo = 0; mood.bonus = false; }
    if (ev.type === 'final') { countId++; setWin(paid); if (ev.capped) await show(L.cap, '', paid, 2500); else if (!round.triggered && ev.total >= 200) await bigWin(ev.total / 10, paid); if (!ev.total) $('winlab').textContent = L.lose; if (ev.total) dry = 0; else if (++dry % 5 === 0) say('dry', 1700, 1); }
  }
  bal(wallet.bal); busy = false; fast = false; if (auto > 0) auto--; buttons(); if (auto > 0) { await wait(round.payout ? 500 : 180); if (auto > 0 && !busy) run('base'); }
}

// ---------- controls ----------
const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`, F = 'fill="currentColor"';
const I = { menu: svg('<path d="M4 6h16M4 12h16M4 18h16"/>'), on: svg(`<path d="M4 9v6h4l5 4V5L8 9z" ${F}/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12"/>`), off: svg(`<path d="M4 9v6h4l5 4V5L8 9z" ${F}/><path d="M17 9l5 6M22 9l-5 6"/>`), turbo: svg(`<path d="M13 2L5 13h6l-1 9 8-12h-6z" ${F}/>`), auto: svg(`<path d="M20 12a8 8 0 1 1-2.6-5.9M20 3v4.5h-4.5"/><path d="M10 9l5 3-5 3z" ${F}/>`), spin: svg('<path d="M20 12a8 8 0 0 1-14.2 5M4 12a8 8 0 0 1 14.2-5"/><path d="M18.6 2.6V7.2H14M5.4 21.4V16.8H10"/>'), skip: svg(`<path d="M4 5l8 7-8 7zM12 5l8 7-8 7z" ${F}/>`) };
const bal = (v) => { $('balv').textContent = num(v); };
function buttons() { $('bSound').innerHTML = snd.on ? I.on : I.off; $('bTurbo').classList.toggle('on', turbo); $('bAuto').classList.toggle('on', auto > 0); $('bAuto').innerHTML = auto > 0 ? `<b style="font-size:44px">${auto}</b>` : I.auto; $('bSpin').innerHTML = busy ? I.skip : I.spin; for (const b of ['bMinus', 'bPlus', 'bBuy']) $(b).disabled = busy || auto > 0; $('betv').textContent = num(wallet.bet); $('bBuy').innerHTML = `<i>${L.buy}</i><b>${num(wallet.bet * BUY_COST)}</b>`; }
function words() { L = UI[lang]; TX = theme.text[lang]; draws(); document.documentElement.lang = lang; document.title = TX.name; $('demo').textContent = L.demo; $('betlab').textContent = L.bet; $('ballab').textContent = L.bal; if (!busy) $('winlab').textContent = L.good; $('bMenu').innerHTML = I.menu; $('bTurbo').innerHTML = I.turbo; if (!busy) bal(wallet.bal); buttons(); }
function modal(html, on) { $('card').innerHTML = html; $('card').scrollTop = 0; $('modal').hidden = false; for (const [k, f] of Object.entries(on)) $('card').querySelectorAll(`[data-a="${k}"]`).forEach((b) => { b.onclick = () => { unlock(); sfx.click(); f(b); }; }); }
const shut = () => { $('modal').hidden = true; }, row = (...b) => `<div class="row">${b.map(([a, t, c, v]) => `<button data-a="${a}" class="${c || ''}" data-v="${v || ''}">${t}</button>`).join('')}</div>`;
function empty() { modal(`<h2>${L.empty}</h2><p>${L.emptyText}</p>${row(['go', L.refill, 'go'])}`, { go: () => { wallet.bal += START; save(); bal(wallet.bal); shut(); } }); }
function lower() { wallet.bet = [...BETS].reverse().find((b) => b <= wallet.bal); save(); buttons(); }
function rules() {
  const b = wallet.bet, pay = (p) => `<b>${num(p * b / 10)}</b>`, tr = (a, v) => `<tr><td>${a}</td><td>${v}</td></tr>`;
  modal(`<h2>${TX.name}</h2><p>${L.r1}</p><h3>${L.paysT}: ${num(b)}</h3><div class="pay">${PAYS.map((p, i) => `<div><img src="${BASE}s${i}.webp" alt="">${TX.names[i]}<br>12+ ${pay(p[2])}<br>10-11 ${pay(p[1])}<br>8-9 ${pay(p[0])}</div>`).join('')}</div>
  <h3>${L.jarT}</h3><div class="pay">${theme.jars.map((j) => `<div><img src="${BASE}${j}.webp" alt=""></div>`).join('')}</div><p>${L.jar(TX)}</p><h3>${L.scT}</h3><p>${L.sc(TX, FREE, RETRIGGER, RETRIGGER_FROM)}</p><h3>${L.shT}</h3><p>${L.sh(SHELF_MAX, CRACKS_MAX)}</p><h3>${L.goT}</h3><p><img src="${BASE}s11.webp" alt="" style="width:64px;float:left;margin:0 10px 4px 0">${L.go(TX, GOLD_STEPS)}</p><h3 style="clear:both">${L.slT}</h3><p>${L.sl}</p><table>${Object.entries(SCATTER_PAY).map(([n, p]) => tr(`${n} × ${TX.scatterName}`, num(p * b / 10))).join('')}</table>
  <h3>${L.info}</h3><table>${tr(L.rtp, num(STATS.rtp) + '%')}${tr(L.rtpBuy, num(STATS.rtpBuy) + '%')}${tr(L.max, '×' + num(MAX_WIN / 10))}${tr(L.hit, L.one(num(STATS.hit)))}${tr(L.bon, L.one(num(STATS.bonus)))}</table><p>${L.keys}</p><p><small>${L.disc}</small></p>${row(['music', `${L.music}: ${snd.music ? '✓' : '✕'}`], ['lang', L.lang], ['x', L.close, 'go'])}`,
  { x: shut, music: () => { snd.music = !snd.music; apply(); prefs(); rules(); $('card').scrollTop = 1e6; }, lang: () => { lang = lang === 'ru' ? 'en' : 'ru'; store.set('slot-lang', lang); words(); rules(); } });
}
const prefs = () => store.set('slot-snd', JSON.stringify(snd)); try { Object.assign(snd, JSON.parse(store.get('slot-snd')) || {}); } catch { /* first visit */ }
const click = (id, f) => { $(id).onclick = () => { unlock(); f(); }; }, step = (d) => { if (busy) return; wallet.bet = BETS[clamp(BETS.indexOf(wallet.bet) + d, 0, BETS.length - 1)]; save(); sfx.click(); buttons(); };
click('bSpin', () => run('base')); click('bMenu', () => { sfx.click(); rules(); }); click('bSound', () => { snd.on = !snd.on; apply(); prefs(); buttons(); }); click('bTurbo', () => { turbo = !turbo; sfx.click(); buttons(); }); click('bMinus', () => step(-1)); click('bPlus', () => step(1));
click('bBuy', () => { if (busy) return; sfx.click(); modal(`<h2>${L.buyAsk(num(wallet.bet * BUY_COST))}</h2><p>${L.buyText(FREE)}</p>${row(['x', L.cancel], ['go', L.yes, 'go'])}`, { x: shut, go: () => { shut(); run('buy'); } }); });
click('bAuto', () => { sfx.click(); if (auto) { auto = 0; buttons(); return; } modal(`<h2>${L.autoAsk}</h2><p>${L.autoText}</p>${row(['n', '10', '', 10], ['n', '25', '', 25], ['n', '50', '', 50], ['n', '100', '', 100])}${row(['x', L.cancel])}`, { x: shut, n: (b) => { const n = +b.dataset.v; modal(`<h2>${L.autoGo(n)}</h2>${row(['x', L.cancel], ['go', L.start, 'go'])}`, { x: shut, go: () => { shut(); auto = n; buttons(); if (!busy) run('base'); } }); } }); });
cv.onpointerdown = () => { unlock(); if (busy) { fast = true; if (skipWait) skipWait(); } }; $('modal').onclick = (e) => { if (e.target.id === 'modal') shut(); };
addEventListener('keydown', (e) => { if (e.code === 'Escape') shut(); if (e.code === 'Space' && $('modal').hidden) { e.preventDefault(); if (!e.repeat) { unlock(); run('base'); } } }); addEventListener('keyup', (e) => { if (e.code === 'Space' && $('modal').hidden) e.preventDefault(); });
layout(); words(); if (wallet.bal < BETS[0]) empty(); requestAnimationFrame(tick); setTimeout(() => say('hello', 2600, 1), 500);
window.__slot = { run, wallet, get busy() { return busy; }, get shown() { return shown; }, get free() { return free; }, get tag() { return tag; }, get tease() { return tease; } };
