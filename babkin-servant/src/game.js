import { COLS, ROWS, PAYS, SCATTER, JAR, SCATTER_PAY, FREE, RETRIGGER, RETRIGGER_FROM, BUY_COST, MAX_WIN, SHELF_MAX, CRACKS_MAX, FULL_TIMES, GOLD, GOLD_STEPS, GOLD_LEVELS } from './math.js?v=34';
import { UI } from './i18n.js?v=34';
import { sfx, snd, VOL, unlock, apply, mood } from './audio.js?v=34';
import { BETS, wallet, save, play as getRound, START, again, wins, remember, link, linked } from './source.js?v=34';
import { STATS } from './stats.js?v=34';
import { makeFlame, WIDE, BACK, FRONT } from './flame.js?v=34';

const $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search), cv = $('cv'), main = cv.getContext('2d'); let g = main;
// the page names its looks (<html data-looks="a,b">); the version of this file is passed on to everything it loads
const VER = new URL(import.meta.url).search, LOOKS = (document.documentElement.dataset.looks || 'babka').split(','), CELL = 160;
const packs = {}, load = (id) => (packs[id] ||= import(`../themes/${id}/theme.js${VER}`).then(async ({ default: t }) => { const im = {}; await Promise.all(t.images.map((n) => new Promise((ok) => { const i = new Image(); i.onload = i.onerror = ok; i.src = `themes/${id}/${n}.webp${VER}`; im[n] = i; }))); return { t, im }; }));
let theme, C, INK, IM, BASE, flame = null, coldFire = null;   // flame = particles on the GPU; coldFire = the old frame strip, loaded only where there is no WebGL
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
let lang = q.get('lang') || store.get('slot-lang') || (/^(ru|be|uk|kk)/.test(navigator.language) ? 'ru' : 'en'); if (!UI[lang]) lang = 'en';
let L, TX;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, back = (x) => { x = clamp(x) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };
const lerp = (a, b, k) => a + (b - a) * k, pick = (a) => a[Math.floor(Math.random() * a.length)], frame = () => new Promise((ok) => setTimeout(ok, 16));
const num = (x) => (Math.round(x * 100) / 100).toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-US', { maximumFractionDigits: 2 });

// ---------- pictures ----------
async function dress(id) { const { t, im } = await load(id); theme = t; IM = im; C = t.c; if (t.flames) { flame ||= im.flames.width && im.coals.width ? makeFlame(im.flames, im.coals) : null; if (!flame && !coldFire) { coldFire = new Image(); coldFire.src = `themes/${id}/fire.webp${VER}`; } } INK = C.ink; BASE = `themes/${id}/`; mood.dark = !!t.dark; mood.song = t.song ? { base: [BASE + t.song.base[0] + VER, t.song.base[1]], bonus: [BASE + t.song.bonus[0] + VER, t.song.bonus[1]] } : null; mood.fx = t.fx ? { url: BASE + 'fx.mp3' + VER, map: t.fx } : null; document.body.className = (t.dark ? 'dark ' : '') + (t.mrak ? 'mrak ' : '') + id; document.querySelector('meta[name=theme-color]').content = C.sky; L = { ...UI[lang], ...(t.ui || {})[lang] }; TX = t.text[lang]; }
const want = q.get('look') || store.get('slot-look'); await dress(LOOKS.includes(want) ? want : LOOKS[0]);
await Promise.all([document.fonts.load('80px Ruslan', 'БАБКА'), document.fonts.load('80px Ruslan', 'ABC'), document.fonts.load('900 60px Rubik', 'Банка'), document.fonts.load('900 60px Rubik', 'ABC ×2')]);

// ---------- layout: a stage in its own units, fitted to the window ----------
const S = { w: 1080, h: 1920, k: 1, x: 0, y: 0, land: false, dpr: 1 }; let P = {};
function place(id, x, y, w) { const e = $(id); e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.width = w ? w + 'px' : ''; }
function layout() {
  const W = innerWidth, H = innerHeight; S.dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(W * S.dpr); cv.height = Math.round(H * S.dpr); S.land = W / H > 1.02; $('bet').style.transformOrigin = '0 0'; $('top').classList.toggle('wide', S.land);
  if (!S.land) {
    S.w = 1080; S.h = clamp(1080 * H / W, 1800, 2340); const e = S.h - 1800, fy = 424 + e * 0.44;
    P = { fx: 0, fy, sc: 1, hero: [250, fy + 96, 0.86 + e * 0.0003], logo: [716, fy - 118 - e * 0.1, Math.min(1.1, 0.84 + e * 0.0007)], bub: [600, 158 + e * 0.1] }; if (theme.heroOnlyLand) { P.logo = [540, fy - 120 - e * 0.12, Math.min(1.25, 1 + e * 0.0006)]; P.bub = [480, 172 + e * 0.12]; P.panel = [540, fy - (theme.mrak ? 148 : 226) - Math.min(40, e * 0.09), Math.min(1.2, 1 + e * 0.0005)]; P.scale = [540, fy - (theme.mrak ? 252 : 268) - e * 0.2, 1]; } else P.scale = [716, fy - 236 - e * 0.16, 0.82];
    const by = fy + 976 + e * 0.05; place('winbox', 60, by, 960); place('ctl', 0, by + 112 + e * 0.13); $('top').style.left = 'auto'; $('top').style.right = '30px'; $('top').style.top = '24px';
    place('bSpin', 425, 0); place('bBuy', 30, 49); place('fsbox', 44, 34, 300); place('bMinus', 316, 71); place('bPlus', 676, 71); place('multbox', 676, 34, 236); place('bAuto', 816, 71); place('bTurbo', 948, 71); place('bal', 44, 0); place('bet', 0, 0); for (const b of ['bal', 'bet']) $(b).style.top = Math.min(250 + e * 0.12, S.h - by - 112 - e * 0.13 - 60) + 'px'; $('bet').style.left = 'auto'; $('bet').style.right = '44px'; $('ctl').style.width = '1080px'; document.body.classList.remove('land');
  } else {
    S.h = 1080; S.w = clamp(1080 * W / H, 1440, 2340); const side = (S.w - 1004) / 2, m = side, z = Math.min(1, m / 560);
    P = { scale: [m * 0.5, 225, Math.min(1, (m - 24) / 672)], fx: m, fy: 40, sc: 0.93, hero: [m * 0.5, 1030, z], logo: [m * 0.5, 225, Math.min(z * 0.8, (m - 14) / 800)], bub: [m * 0.5, 970 - 640 * z] };
    const c = S.w - m / 2 + 4, sb = (S.w - m - 974) + 'px'; place('winbox', m + 200, 958, 604); document.body.classList.add('land'); place('ctl', 0, 0); $('top').style.left = '24px'; $('top').style.right = 'auto'; $('top').style.top = '20px'; $('top').style.setProperty('--c', c - 24 + 'px');
    $('ctl').style.width = S.w + 'px'; place('bSpin', c - 115, 410); place('bBuy', c - 135, 224); place('fsbox', c - 135, 214, 270); place('bMinus', c - 100, 690); place('bPlus', c + 12, 690); place('multbox', c - 135, 680, 270); place('bAuto', c - 100, 826); place('bTurbo', c + 12, 826); place('bal', m + 30, 960); place('bet', 0, 960); $('bet').style.left = 'auto'; $('bet').style.right = sb;
  }
  S.k = Math.min(W / S.w, H / S.h); S.x = (W - S.w * S.k) / 2; S.y = (H - S.h * S.k) / 2; $('stage').style.transform = `translate(${S.x}px,${S.y}px) scale(${S.k})`; $('stage').style.width = S.w + 'px'; $('stage').style.height = S.h + 'px'; draws();
}
addEventListener('resize', layout);
const cellXY = (c, r) => [60 + c * CELL + CELL / 2, 110 + r * CELL + CELL / 2];   // inside the cabinet

// ---------- state ----------
const SPENT = 0.42;   // a jar that has already been used stays on the grid, only dimmer (a hidden one looked like an empty cell)
let grid = [], parts = [], pops = [], flyers = [], jarsFly = [], coins = [], banner = null, bub = null, time = 0, shake = 0, night = 0, nightTo = 0, heroPose = 0, heroUntil = 0, heroHop = 0;
let lord = null;   // the hero takes aim: { t, sp, end: 0 | time, real }
let focus = 0, focusTo = 0, focusX = 540, flash = 0;   // the spotlight on the column that decides the bonus
let heat = 0;   // how high the pit burns: rises with every burnt symbol
let light = clamp(+(store.get('slot-light') ?? 50), 0, 100);   // brightness set by the player
let busy = false, fast = false, rush = false, turbo = 0, hold = false, holdId = 0, held = false, auto = 0, dry = 0, free = null, multShow = null, shown = 0, capText = '', skipWait = null, tease = 0, teaseAt = 0, playing = false, lastDrop = 0, scCount = 0;
const sp = () => Math.min(rush ? 0.05 : fast ? 0.42 : 1, [hold ? 0.6 : 1, 0.6, 0.27][turbo]);   // turbo: 0 off, 1 turbo, 2 super turbo
const waits = new Set(), wait = (ms) => new Promise((ok) => { let id = 0; const done = () => { clearTimeout(id); waits.delete(done); if (skipWait === done) skipWait = null; ok(); }; id = setTimeout(done, ms * sp()); waits.add(done); if (ms > 700) skipWait = done; });
// a tap while the reels fall makes them fall faster; a second tap, or a tap when a win is already being shown, brings the spin to its end at once
function hurry(all) { if (!busy) return; if (all || fast || ['win', 'mult', 'tumble', 'final'].includes(tag)) rush = !banner; fast = true; if (skipWait) skipWait(); if (rush) for (const f of [...waits]) f(); }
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
  const jar = cell.sym === JAR, sc = cell.sym === SCATTER, im = IM[jar ? theme.jars[theme.jarTier(cell.jar)] : 's' + cell.sym], sq = !theme.dark && cell.land > 0 ? Math.sin((1 - cell.land) * Math.PI) * 0.13 * cell.land : 0;
  if (theme.dark && cell.land > 0) { const t = 1 - cell.land; y -= t < 0.5 ? 130 * t * (0.5 - t) : t < 0.8 ? 40 * (t - 0.5) * (0.8 - t) : 0; }   // stone and metal: a short hard bounce, the shape never changes
  const k = size * cell.sc * (sc ? 1.02 + 0.04 * Math.sin(time * 5) : 1); g.save(); g.translate(x, y); g.globalAlpha *= cell.a; if (cell.hit && !cell.bt) g.rotate(Math.sin(time * 16) * 0.06); g.scale(1 + sq, 1 - sq);
  if (cell.hit && !theme.mrak) { g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(layer('glow', 220, 220, 0.5, () => { const gr = g.createRadialGradient(110, 110, 8, 110, 110, 108); gr.addColorStop(0, `rgba(${C.hot},.75)`); gr.addColorStop(1, `rgba(${C.hot},0)`); g.fillStyle = gr; g.fillRect(0, 0, 220, 220); }), -k * 0.7, -k * 0.7, k * 1.4, k * 1.4); g.restore(); }
  if (cell.bt && im && time >= cell.bt) { burning(cell, im, k); g.restore(); return; }
  const M = theme.mrak, em = M && im ? (cell.hit ? clamp(cell.hit * 1.2) * (0.85 + 0.15 * Math.sin(time * 17 + x)) : sc ? 0.5 + 0.16 * Math.sin(time * 4 + x) : cell.sym === GOLD ? 0.6 : 0) : 0;
  if (em) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= em; g.drawImage(layer('e' + (jar ? 'j' + theme.jarTier(cell.jar) : cell.sym), 240, 240, P.sc * px(), () => { const z = g.getTransform().a; g.shadowColor = sc ? '#ff4a0c' : '#e07a28'; for (const b of [30, 16, 6]) { g.shadowBlur = b * z; g.drawImage(im, 40, 40, 160, 160); } g.shadowBlur = 0; g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(48, 48, 144, 144); }), -k * 0.75, -k * 0.75, k * 1.5, k * 1.5); g.restore(); }
  const dim = !M && theme.dim && cell.sym < 9 && !cell.hit; if (dim && playing) g.globalAlpha *= 0.55;
  if (M && cell.hit) cell.gl = 0; g.drawImage(layer(`s${cell.sym}:${cell.jar}${dim || (M && cell.sym < 9 && !cell.hit) ? 'd' : ''}`, 160, 160, P.sc * px(), () => {
    if (M && cell.sym < 9 && !cell.hit) under('s' + cell.sym, 0, 0, 160, 160); else g.drawImage(im, 0, 0, 160, 160); if (jar) { const s = '×' + cell.jar; text(s, 80, theme.dark ? 98 : 103, s.length > 3 ? 38 : s.length > 2 ? 46 : 54, C.jar || (cell.jar >= 50 ? '#b01e1e' : INK), { st: theme.dark ? 11 : 0 }); } if (sc && TX.scatter) text(TX.scatter, 80, 132, 25, '#fff', { st: 3 }); if (dim) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(0,0,0,${1 - theme.dim})`; g.fillRect(0, 0, 160, 160); } }), -k / 2, -k / 2, k, k);
  if (M && cell.sym < 9 && !cell.hit) { const a = Math.min(1, (cell.gl || 0) + (theme.flames && flame ? 0.14 + 0.24 * night : 0) + (cell.ty > 2 && heat > 0.3 ? (heat - 0.3) * (cell.ty > 3 ? 0.55 : 0.22) * flick(x) : 0)); if (a > 0.02) { g.globalAlpha *= a; g.drawImage(layer(`s${cell.sym}:0`, 160, 160, P.sc * px(), () => g.drawImage(im, 0, 0, 160, 160)), -k / 2, -k / 2, k, k); } }
  if (theme.dark && !M && cell.hit && im) { g.globalCompositeOperation = 'lighter'; const n = cell.sym > 3 && cell.sym < 9 ? 2 : 1; g.globalAlpha *= clamp(cell.hit * 1.2) * (0.75 + 0.25 * Math.sin(time * 14)); const l = layer(`s${cell.sym}:${cell.jar}`, 160, 160, P.sc * px(), () => g.drawImage(im, 0, 0, 160, 160)); for (let i = 0; i < n; i++) g.drawImage(l, -k / 2, -k / 2, k, k); }
  g.restore();
}
function drawBub(x, y) {
  if (theme.dark) { if (!bub || time > bub.till) return; const k = clamp(Math.min(1, (time - bub.t) / 0.35, (bub.till - time) / 0.35)); g.save(); g.globalAlpha = k; g.font = '400 46px Ruslan'; const room = (S.land ? P.fx : 1080) - 44, size = 46 * Math.min(1, room / g.measureText(bub.text).width); text(bub.text, x, y + 6 * Math.sin(time * 2), size, C.bub, { f: 'Ruslan', w: 400, st: 12 }); g.restore(); return; }   // a whisper instead of a speech bubble
  if (!bub || time > bub.till) return; const k = Math.min(1, (time - bub.t) / 0.18, (bub.till - time) / 0.14); g.save(); g.translate(x, y); g.scale(back(k), back(k)); g.font = '800 38px Rubik'; const w = g.measureText(bub.text).width + 60, o = S.land ? 0 : -w / 2 + 60;
  g.beginPath(); g.roundRect(-w / 2, -46, w, 84, 30); g.moveTo(o - 14, 34); g.lineTo(o - (S.land ? 6 : 44), 78); g.lineTo(o + 22, 34); g.closePath(); g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#fff'; g.fill(); text(bub.text, 0, -2, 38, INK, { st: 0, w: 800 }); g.restore();
}
const SHELF_Y = 128, JAR_Z = 114, shelfPos = (i, n) => [(i - (n - 1) / 2) * Math.min(112, 440 / Math.max(1, n - 1)), SHELF_Y - 42];   // jar i of n, in panel units
// the shelf is wood and breaks like wood: it splits along the grain, bends a little more with every crack and in the end snaps in two
const seeded = (a) => () => { a = (a * 16807) % 2147483647; return a / 2147483647; }, SNAP = [[-14, -200], [-14, 0], [9, 7], [-6, 15], [14, 22], [-11, 31], [6, 38], [-16, 47], [4, 56], [4, 220]];
const SX = 420, SHW = 840, SHH = 330;   // the piece of the panel the shelf is baked in: x from -SX, y from SHELF_Y - 150
function splitWood(x, y0, y1, seed, big) {
  const R = seeded(seed), h = y1 - y0, [raw, pale, deep] = theme.wood || ['#a9713c', '#f0c48c', '#2c1626'], n = 7, L = [], Q = []; let c = x - 5 + R() * 10;
  for (let i = 0; i <= n; i++) { const w = (1.2 + 5.2 * big * (i / n)) * (0.7 + R() * 0.6); c += (i % 2 ? 1 : -1) * (4 + R() * 9); L.push([c - w, y0 + h * i / n]); Q.push([c + w, y0 + h * i / n + (R() - 0.5) * 4]); }
  const poly = (e) => { g.beginPath(); L.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a - e, b)); [...Q].reverse().forEach(([a, b]) => g.lineTo(a + e, b)); g.closePath(); };
  g.save(); g.globalCompositeOperation = 'source-atop'; g.lineJoin = 'miter';
  for (let i = 0; i < 6; i++) { const d = i % 2 ? 1 : -1, [a, b] = (d > 0 ? Q : L)[1 + Math.floor(R() * (n - 1))], l = (26 + R() * 62) * big, t = 1.6 + R() * 2.2, dy = (R() - 0.5) * 7; for (const [o, col] of [[1.8, pale], [0, deep]]) { g.fillStyle = col; g.globalAlpha = o ? 0.6 : 1; g.beginPath(); g.moveTo(a - d * 3, b - t + o); g.quadraticCurveTo(a + d * l * 0.5, b - t * 0.5 + dy * 0.4 + o, a + d * l, b + dy + o); g.quadraticCurveTo(a + d * l * 0.5, b + t * 0.6 + dy * 0.4 + o, a - d * 3, b + t + o); g.closePath(); g.fill(); } }   // splits running along the grain
  g.globalAlpha = 1; poly(5.5); g.fillStyle = raw; g.fill(); poly(3); g.fillStyle = pale; g.fill(); g.strokeStyle = raw; g.lineWidth = 0.9; for (let i = 0; i < 22; i++) { const [a, b] = L[Math.floor(R() * n)], yy = b + R() * h / n; g.beginPath(); g.moveTo(a - 7, yy); g.lineTo(a + 14, yy + (R() - 0.5) * 2); g.stroke(); }
  poly(0); g.fillStyle = deep; g.fill(); g.globalCompositeOperation = 'destination-out'; poly(-1.4); g.fill(); g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 5; i++) { const d = i % 2 ? 1 : -1, low = i > 0, [a, b] = low ? (d > 0 ? Q : L)[n] : (d > 0 ? Q : L)[0], l = (9 + R() * 13) * big, o = d * (2 + R() * 9); g.beginPath(); g.moveTo(a + o - 3, b + (low ? -5 : 5)); g.lineTo(a + o + d * (3 + R() * 7), b + (low ? l : -l * 0.5)); g.lineTo(a + o + 3, b + (low ? -5 : 5)); g.closePath(); g.fillStyle = i % 3 ? pale : raw; g.fill(); g.lineWidth = 1; g.strokeStyle = deep; g.stroke(); }   // splinters standing out
  g.restore();
}
function shelfHalf(d, n, broken, k) {
  return layer(`shelf${d}:${n}:${broken}`, SHW, SHH, k * px(), () => {
    g.translate(SX, 150 - SHELF_Y); const [ax, ay, aw, ah] = theme.shelfBox || [-320, SHELF_Y, 640, 90], [y0, y1] = theme.beam || [137, 182], cx = theme.crackX || [-130, 140, -220, 230, 60]; if (theme.mrak) under(theme.shelf, ax, ay, aw, ah); else g.drawImage(IM[theme.shelf], ax, ay, aw, ah);
    for (let i = 0; i < n; i++) splitWood(cx[i % cx.length], y0, y1, 4171 + i * 977, 0.75 + 0.09 * n);
    const edge = (on) => SNAP.forEach(([a, b], i) => g[i || on ? 'lineTo' : 'moveTo'](a, y0 + (b < 0 || b > 60 ? b : b / 56 * (y1 - y0)))); g.globalCompositeOperation = 'destination-in'; g.beginPath(); g.moveTo(d * 500, y0 - 200); edge(true); g.lineTo(d * 500, y0 + 220); g.closePath(); g.fillStyle = '#000'; g.fill();
    if (broken) { const [raw, pale] = theme.wood || ['#a9713c', '#f0c48c']; g.globalCompositeOperation = 'source-atop'; g.lineJoin = 'miter'; for (const [w, c] of [[20, raw], [10, pale]]) { g.beginPath(); edge(); g.lineWidth = w; g.strokeStyle = c; g.stroke(); } } });
}
const sagOf = () => { const j = free.jolt ? time - free.jolt : 9; return free.cracks * 0.0062 + (j < 0.9 ? Math.sin(j * 34) * Math.exp(-j * 6) * 0.014 : 0); };
function panel(x, y, k) {
  g.save(); g.translate(x, y); g.scale(k, k); 
  const q = free.shelf, fall = free.fall ? time - free.fall : 0, wob = free.cracks > 2 ? Math.sin(time * 22) * (free.cracks - 2) * 0.003 : 0, sag = fall ? 0 : sagOf(), wide = -(theme.shelfBox || [-320])[0];
  g.save(); g.rotate(wob); for (const d of [-1, 1]) { g.save(); if (fall) { g.globalAlpha = clamp(1.5 - fall); g.translate(d * wide, SHELF_Y + 20); g.rotate(d * -Math.min(1.25, fall * fall * 3.4)); g.translate(-d * wide + d * 30 * fall, -SHELF_Y - 20 + 760 * Math.max(0, fall - 0.25) ** 2); } else { g.translate(d * wide, SHELF_Y); g.rotate(-d * sag); g.translate(-d * wide, -SHELF_Y); } g.drawImage(shelfHalf(d, fall ? CRACKS_MAX : free.cracks, fall ? 1 : 0, k), -SX, SHELF_Y - 150, SHW, SHH); g.restore(); }
  if (!fall && theme.wicks) { g.save(); g.globalCompositeOperation = 'lighter'; theme.wicks.forEach(([wx, wy], i) => { const z = 74 + 12 * Math.sin(time * 9 + i * 2.1) + 8 * Math.sin(time * 21 + i * 5); g.globalAlpha = 0.6 + 0.2 * Math.sin(time * 12 + i * 3); g.drawImage(ball('flame', [0, 'rgba(255,190,90,.6)'], [0.35, 'rgba(255,120,40,.22)'], [1, 'rgba(255,80,20,0)']), wx - z / 2, SHELF_Y + wy - z / 2, z, z); }); g.restore(); }   // candles on the altar
  if (!fall) text(`${q.length}/${SHELF_MAX}`, 272, SHELF_Y + 34, 34, q.length >= SHELF_MAX - 1 ? '#ff7a5a' : C.acc, { st: 8 });   // how full the shelf is
  if (!q.some(Boolean) && !fall) text(TX.shelfName, 0, SHELF_Y - 28, 40, C.acc, { st: 6 });
  q.forEach((v, i) => { if (!v) return; const [px0, py0] = shelfPos(i, q.length); g.save(); g.translate(px0 + (fall ? (i - 3) * 90 * fall : 0), py0 + sag * Math.max(0, wide - Math.abs(px0)) + (fall ? 1500 * fall * fall - 260 * fall : 0)); if (fall) { g.rotate(fall * (i % 2 ? 5 : -5)); g.globalAlpha = clamp(1.6 - fall * 1.4); } sprite({ sym: JAR, jar: v, sc: 1, hit: free.blow > i ? 1 : 0, land: 0, a: 1 }, 0, 0, JAR_Z * (1 + 0.5 * Math.max(0, 1 - (time - (free.pulse?.[i] || -9)) / 0.4))); g.restore(); }); g.restore(); g.restore();
}
const steps = () => GOLD_STEPS[Math.min(free.level, GOLD_LEVELS - 1)], pipX = (i) => 386 + (i - (steps() - 1) / 2) * Math.min(38, 136 / steps()), turnX = (i) => 560 + i * 118;
const scaleAt = (x) => [P.scale[0] + (x - 540) * P.scale[2], P.scale[1]];
function scale() {   // golden scale over the altar: 3, then 5, then 7 golden symbols turn one more picture into the top one
  g.save(); g.translate(P.scale[0], P.scale[1]); g.scale(P.scale[2], P.scale[2]); g.translate(-540, -58); const y = 58, full = free.level >= GOLD_LEVELS; rrect(540 - 330, y - 46, 660, 92, theme.dark ? 16 : 30, INK, theme.dark ? 5 : 7, C.line); g.drawImage(IM.s11, 540 - 322, y - 41, 82, 82);
  for (let i = 0; i < steps(); i++) { const on = full || i < free.gold, p = on && free.pip > time && i === free.gold - 1 ? 1 + (free.pip - time) : 1; g.beginPath(); g.arc(pipX(i), y, (steps() > 5 ? 7 : steps() > 3 ? 10.5 : 15) * p, 0, 7); g.fillStyle = on ? C.acc : C.pip; g.fill(); g.lineWidth = steps() > 5 ? 3.5 : 5; g.strokeStyle = on ? '#fff3b0' : C.pipS; g.stroke(); }
  g.beginPath(); g.moveTo(462, y - 13); g.lineTo(480, y); g.lineTo(462, y + 13); g.lineWidth = 8; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = C.acc; g.stroke();
  for (let i = 0; i < GOLD_LEVELS; i++) { const x = turnX(i), on = i < free.level, k = on ? 82 : i === free.level ? 78 + 5 * Math.sin(time * 5) : 66; if (on) { g.save(); g.shadowColor = C.acc; g.shadowBlur = 18 * P.sc * px(); g.drawImage(IM.s0, x - k / 2, y - k / 2, k, k); g.restore(); g.beginPath(); g.roundRect(x - 40, y - 40, 80, 80, 14); g.lineWidth = 4; g.strokeStyle = C.acc; g.stroke(); } else g.drawImage(IM['s' + (3 - i)], x - k / 2, y - k / 2, k, k); }
  if (free.level) text(L.out(TX.names[0]), (turnX(0) + turnX(free.level - 1)) / 2, y + 62, 25, C.acc, { st: 7, w: 800 });
  g.restore();
}
const toStage = (x, y) => [P.fx + x * P.sc, P.fy + y * P.sc], panelAt = () => (S.land ? [P.hero[0], 890, P.hero[2] * 0.86] : P.panel || [P.logo[0] - 6, P.logo[1] - 24, 0.98 * Math.min(1, P.logo[2] + 0.06)]);
const hot = (y, z, lv = 1) => { const gr = g.createLinearGradient(0, y - z * 0.5, 0, y + z * 0.5), c = [['#e9dcc0', '#b08a5a', '#4a2a18'], ['#ffe0a8', '#e07a24', '#6a1806'], ['#fff0c0', '#ff8a24', '#8a1c06'], ['#fff4d0', '#ff6a1a', '#9a1204'], ['#fff6e0', '#ff4a14', '#8a0608'], ['#fffbe8', '#ff2a10', '#6a0008'], ['#ffffff', '#ffcf5a', '#c03008']][clamp(lv, 0, 6)]; c.forEach((q, i) => gr.addColorStop(i / 2, q)); return gr; };   // glowing metal
const drawCoins = () => { for (const c of coins) { g.save(); g.translate(c.x, c.y); g.scale(Math.cos(c.a) || 0.05, 1); g.drawImage(c.im, -c.r, -c.r, c.r * 2, c.r * 2); g.restore(); } };
function drawBanner() {
  const k = back((time - banner.t) * 3.4), z = k * (S.land ? 0.8 : 1), ls = banner.title.split('\n'), n = ls.length, v = banner.val == null ? null : num(banner.val), lv = banner.lv || 0, hit = banner.hit ? clamp(1 - (time - banner.hit) * 3) : 0, veil = (c) => { g.fillStyle = c; g.fillRect(-S.x / S.k - 60, -S.y / S.k - 60, innerWidth / S.k + 120, innerHeight / S.k + 120); };
  g.save(); veil(`rgba(${C.shade},${(theme.dark ? 0.82 : 0.66) * clamp((time - banner.t) * 4)})`); if (hit) veil(theme.mrak ? `rgba(150,34,6,${hit * hit * 0.3})` : `rgba(255,240,220,${hit * 0.3})`);
  if (theme.mrak && lv) { g.save(); g.translate(P.fx, P.fy); g.scale(P.sc, P.sc); pit(false); pit(true); g.restore(); } drawCoins();   // the fire and the falling symbols stay behind the sum
  g.translate(S.w / 2, S.h * 0.44); g.scale(z, z);
  g.save(); g.rotate(time * (0.25 + lv * 0.12)); if (theme.dark) sigil(430 + 14 * Math.sin(time * 3) + hit * 60); else { g.globalAlpha = 0.3; for (let i = 0; i < 14; i++) { g.rotate(Math.PI / 7); g.beginPath(); g.moveTo(0, 0); g.lineTo(-90, -900); g.lineTo(90, -900); g.closePath(); g.fillStyle = i % 2 ? C.acc : C.acc2; g.fill(); } } g.restore();
  g.save(); if (banner.win) { const q = 1 + 0.45 * hit * hit + 0.015 * Math.sin(time * 8) * lv; g.translate(0, -170); g.scale(q, q); g.translate(0, 170); } ls.forEach((l, i) => text(l, 0, (i - (n - 1) / 2) * 130 - (v ? 170 : 40), fit(l, banner.win && lv ? 158 : 124), theme.mrak ? hot((i - (n - 1) / 2) * 130 - (v ? 170 : 40), 150, lv) : banner.win ? STEPC[lv] : i % 2 ? '#fff' : C.acc, { st: 26 })); if (banner.top && lv) text(banner.top, 0, -300, fit(banner.top, 50), C.pale, { w: 700, st: 10 }); g.restore();
  if (v) { text(v, 0, 40, fit(v, 190), theme.mrak ? hot(40, 190, Math.max(1, lv)) : '#fff', { st: 32 }); if (banner.win) text(xs(banner.x), 0, 190, 84, C.acc, { st: 18 }); } if (banner.sub) { g.globalAlpha = banner.tap ? 0.78 + 0.22 * Math.sin(time * 5) : 1; if (banner.win) text(banner.sub, 0, 310, fit(banner.sub, 82), C.pale, { f: 'Ruslan', w: 400, st: 14 }); else text(banner.sub, 0, n * 65 + (v ? 130 : 110), fit(banner.sub, banner.tap ? 58 : 46), C.pale, { w: 700, st: 10 }); } g.restore();
}
function spotlight() {   // everything but the deciding column sinks into the dark, only the scatters that are already there stay lit
  const x0 = 60 + (tease ? tease - 1 : 0) * CELL, on = tease ? clamp((time - teaseAt) * 4) : 0; g.fillStyle = `rgba(${C.shade},${focus * 0.66})`; if (tease) { g.fillRect(56, 106, x0 - 56, 808); g.fillRect(x0 + CELL, 106, 1024 - x0 - CELL, 808); } else g.fillRect(56, 106, 968, 808);
  g.globalCompositeOperation = 'lighter'; if (tease) for (const d of [0, 1]) { g.globalAlpha = on * focus * (0.75 + 0.25 * Math.sin(time * 17 + d * 2)); g.drawImage(layer('beam', 90, 100, 0.6, () => { const gr = g.createLinearGradient(0, 0, 90, 0); [[0, 0], [0.42, 0.28], [0.5, 1], [0.58, 0.28], [1, 0]].forEach(([k, a]) => gr.addColorStop(k, `rgba(${C.hot},${a})`)); g.fillStyle = gr; g.fillRect(0, 0, 90, 100); }), x0 + d * CELL - 45, 106, 90, 808); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
// ---------- the dark looks: candle light, embers, blood ----------
const EMB = Array.from({ length: 34 }, (_, i) => [Math.random(), Math.random(), 0.03 + Math.random() * 0.06, 1 + Math.random() * 2.4, i * 1.7]);
const ball = (n, ...st) => layer(n, 200, 200, 0.6, () => { const gr = g.createRadialGradient(100, 100, 2, 100, 100, 98); st.forEach(([k, c]) => gr.addColorStop(k, c)); g.fillStyle = gr; g.fillRect(0, 0, 200, 200); });
function shadeWall(W, H) { const gr = g.createLinearGradient(0, 0, 0, H); for (const [k, a] of W > H ? [[0, 0.1], [1, 0.6]] : [[0, 0.3], [0.2, 0.05], [0.36, 0.65], [0.7, 0.75], [0.9, 0.35], [1, 0.45]]) gr.addColorStop(k, `rgba(0,0,0,${a})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
function alive(W, H, m) {
  const oy = W > H ? -m * 0.02 : (H - m) / 2, gl = ball('flame', [0, 'rgba(255,190,90,.6)'], [0.35, 'rgba(255,120,40,.22)'], [1, 'rgba(255,80,20,0)']);
  g.save(); g.globalCompositeOperation = 'lighter'; for (const [u, v, i, w] of theme.mrak ? FL.map(([a, b, r], j) => [a, b, j * 2 + 1, r]) : [[-0.155, 0.817, 1, 0.24], [0.155, 0.817, 4, 0.24]]) { const z = m * (w + 0.03 * Math.sin(time * 9 + i * 2) + 0.02 * Math.sin(time * 23 + i * 5)); g.globalAlpha = (0.45 + 0.25 * Math.sin(time * 13 + i * 3) * Math.sin(time * 5 + i)) * (theme.mrak ? 0.6 : 1); g.drawImage(gl, W / 2 + u * m - z / 2, oy + v * m - z / 2, z, z); }
  if (night > 0.02) { const z = m * (0.62 + 0.04 * Math.sin(time * 2)); g.globalAlpha = night * (0.3 + 0.15 * Math.sin(time * 2)) * (theme.mrak ? 0.26 : 1); g.drawImage(ball('red', [0, 'rgba(255,20,30,.5)'], [1, 'rgba(160,0,10,0)']), W / 2 - z / 2, oy + m * 0.16 - z / 2, z, z); }
  const n = night > 0.5 ? EMB.length : 12; for (let i = 0; i < n; i++) { const [x, y0, v, r, f] = EMB[i], k = (y0 + time * v) % 1; g.globalAlpha = Math.sin(k * Math.PI) * (0.5 + 0.5 * Math.sin(time * 7 + f)); g.fillStyle = theme.mrak ? (i % 3 ? '#c8702c' : '#e8b468') : i % 3 ? '#ff7a2a' : '#ffc060'; g.beginPath(); g.arc((x + 0.03 * Math.sin(time * 0.9 + f)) * W, H * (1.02 - k * 1.05), r * (0.7 + m / 1600) * (theme.mrak ? 0.55 : 1), 0, 7); g.fill(); } g.restore();
}
// the darkness is painted into the pictures (x-d.webp, tools/dark.py); real light = the bright picture shown weakly: around the candles, on a symbol that has just landed, or everywhere by the brightness slider
const lux = () => (light / 100) ** 2 * 0.55, flick = (i) => 0.5 + 0.28 * Math.sin(time * 7.3 + i * 2) * Math.sin(time * 2.9 + i) + 0.22 * Math.sin(time * 1.3 + i * 3);
const under = (n, ...at) => { g.drawImage(IM[n + '-d'], ...at); const a = n[0] === 's' && n !== 'shelf' ? lux() : (light / 100) ** 3 * 0.3; if (a > 0.01) { g.save(); g.globalAlpha *= a; g.drawImage(IM[n], ...at); g.restore(); } };   // the dark picture with the player's brightness baked in, once per layer
function pools(n, w, h, z, im, list) { const c = pool1(n, w, h, z, im, list), kx = c.width / w, ky = c.height / h; for (const [x, y, r] of list) { const x0 = Math.max(0, x - r), y0 = Math.max(0, y - r), x1 = Math.min(w, x + r), y1 = Math.min(h, y + r); if (x1 > x0 + 1 && y1 > y0 + 1) g.drawImage(c, x0 * kx, y0 * ky, (x1 - x0) * kx, (y1 - y0) * ky, x0, y0, x1 - x0, y1 - y0); } }   // only the spots are copied, not the whole screen
function pool1(n, w, h, z, im, list) { return layer(n, w, h, z, () => { for (const [x, y, r, a] of list) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.5, `rgba(0,0,0,${a * 0.42})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } g.globalCompositeOperation = 'source-in'; im(); }); }   // a picture seen only in pools of light
const FL = [[-0.352, 0.862, 0.2], [0.352, 0.862, 0.2], [-0.222, 0.782, 0.13], [0.222, 0.782, 0.13]], EYES = [[[0.09, 0.115], [0.91, 0.135], [0.07, 0.285], [0.94, 0.28], [0.5, 0.945], [0.14, 0.955], [0.86, 0.95]], [[0.747, 0.22], [0.75, 0.6], [0.965, 0.33], [0.97, 0.63], [0.018, 0.42], [0.262, 0.93], [0.735, 0.95]]];
const FW = 720, FH = 208, BURN = 0.62;
function pit(front) {   // the burning pit: the far strip behind the symbols, the near one in front of the bottom row
  if (flame && flame.ok) { const f = flame.cv, k = f.height / (BACK + FRONT); g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(f, 0, front ? BACK * k + 2 : 0, f.width, (front ? FRONT : BACK) * k - 2, 52, 914 - (front ? FRONT : BACK), WIDE, front ? FRONT : BACK); g.restore(); }
  else if (!front && coldFire?.width) { const h = heat * (0.94 + 0.06 * Math.sin(time * 5)); fire(52, 914, 976, 90 + 330 * h, Math.min(0.95, 0.34 + h * 0.6), 0); }
}
function fire(x, y, w, h, a, off) { const n = Math.floor(time * 13 + off) % 16, k = Math.min(1, h / (w * FH / FW)); g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(coldFire, (n % 4) * FW, (n >> 2) * FH + 1, FW, FH * k - 2, x, y - h, w, h); g.restore(); }   // a low fire is not squashed: its foot sinks behind the beam
function burning(cell, im, k) {   // eaten from below by a glowing edge; the frames are baked once per symbol
  const p = (time - cell.bt) / (BURN * sp()); if (p >= 1) return; const n = Math.min(7, Math.floor(p * 8)), sx = (n % 4) * 160, sy = (n >> 2) * 160;
  g.drawImage(layer(`b${cell.sym}:${n}`, 160, 160, P.sc * px(), () => { g.drawImage(im, 0, 0, 160, 160); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(6,2,1,${0.12 + n * 0.1})`; g.fillRect(0, 0, 160, 160); g.drawImage(IM.burnedge, sx, sy, 160, 160, 0, 0, 160, 160); g.globalCompositeOperation = 'destination-in'; g.drawImage(IM.burn, sx, sy, 160, 160, 0, 0, 160, 160); }), -k / 2, -k / 2, k, k);
  { const h = k * (0.75 + 0.6 * Math.sin(p * Math.PI)), w = k * 1.2, f = Math.floor(time * 17 + cell.fo) % 16; g.globalCompositeOperation = 'lighter'; g.globalAlpha *= 0.95 * Math.min(1, p * 6, (1 - p) * 3.2); g.drawImage(IM.tongue, (f % 4) * 176, (f >> 2) * 176, 176, 176, -w / 2, k * (0.6 - p * 0.42) - h, w, h); }
}
function ash(x, y) {   // embers go up, ash comes down into the pit
  if (parts.length > 230) return; for (let i = 0; i < 5; i++) parts.push({ x: x + (Math.random() - 0.5) * 100, y: y + (Math.random() - 0.5) * 80, u: (Math.random() - 0.5) * 70, v: -60 - Math.random() * 160, a: 0, w: 0, r: 1.2 + Math.random() * 1.9, l: 0.7 + Math.random() * 0.8, c: pick(['#d8893a', '#f0c47c', '#a8461a']), gr: -120, soft: 1 });
  for (let i = 0; i < 4; i++) parts.push({ x: x + (Math.random() - 0.5) * 100, y: y + Math.random() * 40, u: (Math.random() - 0.5) * 60, v: 20, a: Math.random() * 6, w: (Math.random() - 0.5) * 5, r: 2 + Math.random() * 3.4, l: 0.8 + Math.random() * 0.6, c: pick(['#3a312d', '#57493f', '#241d1b']), gr: 420, soft: 1, sq: 1 });
}
function dusk(W, H, m) {
  g.save(); g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
  g.globalAlpha = 1; const eyes = EYES[+S.land]; for (let i = 0; i < eyes.length; i++) { const t = (time * 0.11 + i * 0.391) % 1, a = clamp(Math.min(t / 0.03, (0.16 - t) / 0.03)), blink = Math.abs(t - 0.09) < 0.004 ? 0.1 : 1; if (a <= 0) continue; const [u, v] = eyes[i], r = m * 0.003, x = u * W, y = v * H; g.globalAlpha = a * 0.8; g.fillStyle = night > 0.5 ? '#ff2a14' : '#ff9a3a'; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(x + d * r * 3.4, y, r * 1.5, r * 0.8 * blink, d * 0.32, 0, 7); g.fill(); } }   // someone looks out of the dark
  alive(W, H, m); g.restore();
}
function runs() {   // painted runs of old blood creep out from under the beam, tip first; each has its own pace
  const c = theme.runs, z = c.z; g.save(); g.beginPath(); g.rect(40, 104, 1000, 806); g.clip(); c.at.forEach(([v, x, len], i) => { const L = c.len[v] * z, l = Math.min(L, len * clamp(night * (1.5 + (i * 0.37) % 0.6) - (i * 0.29) % 0.5) * (0.965 + 0.035 * Math.sin(time * 0.35 + i * 2))); if (l > 3) g.drawImage(IM.blood, v * 64, c.len[v] - l / z, 64, l / z, x - 32 * z, 104, 64 * z, l); });
  g.globalAlpha = clamp(night * 2); g.drawImage(IM.film, 56, 104 - c.up - (1 - clamp(night * 1.4)) * 30, 968, c.film); g.restore();
}
function drips() {   // blood runs down between the columns while the ritual lasts
  const paper = theme.logo === 'paper'; g.save(); for (let i = 0; i <= COLS * 2; i++) { const x = 60 + i * 80, side = i === 0 || i === COLS * 2, w = side ? 11 : i % 2 ? 6 : 7, len = night * (side ? 420 : i % 2 ? 26 : 150) * (0.45 + 0.55 * Math.abs(Math.sin(i * 2.7 + 1))) * (0.94 + 0.06 * Math.sin(time * 0.8 + i)); g.fillStyle = paper ? '#b01418' : '#5a0609'; g.beginPath(); g.moveTo(x - w * 2.4, 104); g.quadraticCurveTo(x - w, 108, x - w, 104 + 26 * night); g.lineTo(x - w * 0.8, 104 + len); g.arc(x, 104 + len, w * 1.15, Math.PI, 0, true); g.lineTo(x + w, 104 + 26 * night); g.quadraticCurveTo(x + w, 108, x + w * 2.4, 104); g.closePath(); g.fill(); if (!paper) { g.globalAlpha = 0.5; g.fillStyle = '#b8423c'; g.beginPath(); g.ellipse(x - w * 0.35, 104 + len, w * 0.25, w * 0.5, 0, 0, 7); g.fill(); g.globalAlpha = 1; } } g.restore();
}
function logo(s) {
  g.font = '400 178px Ruslan'; const z = Math.min(178, 178 * 740 / g.measureText(s).width), sc = g.getTransform().a, o = { f: 'Ruslan', w: 400, st: 0 };
  if (theme.logo === 'art') { const im = IM['logo' + (lang === 'ru' ? 'ru' : 'en') + (s === 'd' ? '-d' : '')], w = 780, h = w * im.height / im.width; g.shadowColor = '#000'; g.shadowBlur = 34 * sc; g.shadowOffsetY = 10 * sc; g.drawImage(im, 400 - w / 2, 150 - h / 2, w, h); g.shadowBlur = 0; g.shadowOffsetY = 0; return; }
  if (theme.logo === 'paper') { for (let i = 9; i > 0; i--) { g.save(); if (i === 9) { g.shadowColor = '#000'; g.shadowBlur = 26 * sc; g.shadowOffsetY = 12 * sc; } text(s, 400, 150 + i * 1.8, z, i > 5 ? '#4a2c18' : '#a8713e', o); g.restore(); } text(s, 400, 150, z, '#f1e4ca', o); return; }
  text(s, 400, 154, z, '#200006', { ...o, st: 30 }); for (const [b, c] of [[70, '#e00020'], [34, '#ff1030'], [12, '#ff5064']]) { g.save(); g.shadowColor = c; g.shadowBlur = b * sc; text(s, 400, 150, z, '#ffe9e6', o); g.restore(); }
}
function sigil(R) {   // turns slowly behind the big titles
  g.strokeStyle = theme.mrak ? '#8a1a08' : C.acc2; g.lineJoin = 'round'; for (const [w, a] of theme.mrak ? [[40, 0.10], [14, 0.28], [4, 0.9]] : [[46, 0.10], [24, 0.22], [9, 0.9]]) { g.lineWidth = w; g.globalAlpha = a; g.beginPath(); g.arc(0, 0, R, 0, 7); g.moveTo(R * 0.86, 0); g.arc(0, 0, R * 0.86, 0, 7); for (let i = 0; i < 4; i++) { const t = i * 2.0944 - Math.PI / 2; g[i ? 'lineTo' : 'moveTo'](Math.cos(t) * R * 0.86, Math.sin(t) * R * 0.86); } for (let i = 0; i < 24; i++) { const t = i * Math.PI / 12; g.moveTo(Math.cos(t) * R * 0.9, Math.sin(t) * R * 0.9); g.lineTo(Math.cos(t + 0.05) * R * 0.96, Math.sin(t + 0.05) * R * 0.96); } g.stroke(); }
}
function draw() {
  g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); const W = innerWidth, H = innerHeight, m = Math.max(W, H), dk = theme.mrak ? '-d' : '', wall = (n) => layer(n, W, H, S.dpr, () => { if (dk) { under(n, (W - m) / 2, W > H ? -m * 0.02 : (H - m) / 2, m, m); return; } g.drawImage(IM[n], (W - m) / 2, theme.dark && W > H ? -m * 0.02 : (H - m) / 2, m, m); if (theme.dark && !dk) shadeWall(W, H); }); if (night < 0.99) g.drawImage(wall('bg'), 0, 0, W, H); if (night > 0.01) { g.globalAlpha = night < 0.99 ? night : 1; g.drawImage(wall('bgBonus'), 0, 0, W, H); g.globalAlpha = 1; }
  if (dk) { const oy = W > H ? -m * 0.02 : (H - m) / 2, n = night > 0.5 ? 'bgBonus' : 'bg'; g.globalAlpha = (0.34 + 0.2 * flick(0)) * Math.abs(night * 2 - 1); pools('lit' + n, W, H, S.dpr * 0.6, () => g.drawImage(IM[n], (W - m) / 2, oy, m, m), [...FL.map(([u, v, r]) => [W / 2 + u * m, oy + v * m, r * m, 0.95]), [W / 2, oy + m * 0.3, m * 0.2, 0.2]]); g.globalAlpha = 1; }
  const M = theme.mrak, lit = (k) => k.hit || (M && k.sym >= 9) || (focus > 0.01 && k.sym === SCATTER); if (theme.dark && !M) alive(W, H, m);
  g.translate(S.x + Math.sin(time * 91) * shake * S.k, S.y + Math.cos(time * 77) * shake * S.k); g.scale(S.k, S.k);
  if (free && !S.land) { if (!M) panel(...panelAt()); } else if (!free) { const z = P.logo[2], f = lang === 'ru' ? 124 : 108; g.drawImage(layer('logo', 800, 300, z * px(), () => { if (theme.dark) return logo(theme.mrak ? 'd' : TX.title[0]); text(TX.title[0], 400, 92, f, '#e84a3e', { f: 'Ruslan', w: 400, st: 26 }); text(TX.title[1], 400, 208, f, '#ffffff', { f: 'Ruslan', w: 400, st: 26 }); }), P.logo[0] - 400 * z, P.logo[1] - 150 * z, 800 * z, 300 * z); if (dk) { g.save(); g.globalAlpha = Math.min(1, 0.16 + 0.2 * flick(2) + lux()); g.drawImage(layer('logolit', 800, 300, z * px(), () => logo('')), P.logo[0] - 400 * z, P.logo[1] - 150 * z, 800 * z, 300 * z); g.restore(); } }
  // the hero stands behind the cabinet
  if (!theme.heroOnlyLand || S.land) { const hk = P.hero[2], br = Math.sin(time * 2.2) * 0.008; g.save(); g.translate(P.hero[0], P.hero[1] - Math.sin(heroHop * Math.PI) * 26); g.scale(hk * (1 - br), hk * (1 + br)); const hi = theme.hero[time < heroUntil ? heroPose : 0]; g.drawImage(layer(hi, 620, 700, hk * px(), () => g.drawImage(IM[hi + dk], 0, 0, 620, 700)), theme.dark ? -300 : -310, theme.dark ? -590 : -640, theme.dark ? 600 : 620, theme.dark ? 600 : 700); if (dk) { g.globalAlpha = Math.min(1, 0.04 + 0.1 * flick(3) + lux() * 0.6); g.drawImage(layer(hi + 'lit', 620, 700, hk * px(), () => g.drawImage(IM[hi], 0, 0, 620, 700)), -300, -590, 600, 600); } g.restore(); } if (S.land && free && !M) panel(...panelAt());
  // the cabinet and the symbols
  g.save(); g.translate(P.fx, P.fy); g.scale(P.sc, P.sc); if (focus > 0.005) { const z = 1 + focus * 0.045, y = 520; g.translate(focusX, y); g.scale(z, z); g.translate(-focusX, -y); } g.drawImage(layer('back', 960, 800, P.sc * px(), () => g.drawImage(IM['back' + dk], 0, 0, 960, 800)), 60, 110, 960, 800); if (night > 0.01) { g.globalAlpha = night * (theme.mrak ? 0.05 : theme.dark ? 0.15 : 0.35); g.fillStyle = C.night; g.fillRect(60, 110, 960, 800); g.globalAlpha = 1; }
  if (tease) { const a = clamp((time - teaseAt) * 5) * (0.7 + 0.3 * Math.sin(time * 9)), gr = g.createLinearGradient(0, 110, 0, 910); gr.addColorStop(0, `rgba(${C.tease},${a * 0.16})`); gr.addColorStop(0.55, `rgba(${C.tease},${a * 0.34})`); gr.addColorStop(1, `rgba(${C.tease},${a * 0.85})`); g.fillStyle = gr; g.fillRect(60 + (tease - 1) * CELL, 110, CELL, 800); }
  if (M) pit(false);
  playing = grid.some((c) => c.some((k) => k.hit)); const each = (f) => grid.forEach((c, ci) => c.forEach((k) => f(k, 60 + ci * CELL + CELL / 2, 110 + k.y * CELL + CELL / 2)));
  g.save(); g.beginPath(); g.rect(56, 106, 968, 808); g.clip(); each((k, x, y) => { if (!lit(k) && k.y > -1.2 && k.y < ROWS + 0.4) sprite(k, x, y, 150); }); if (M) pit(true); g.restore();
  g.drawImage(layer('frame', 1080, 970, P.sc * px(), () => (dk ? under('frame', 0, 0, 1080, 970) : g.drawImage(IM.frame, 0, 0, 1080, 970))), 0, 0, 1080, 970); if (dk) { g.save(); g.globalAlpha = 0.08 + 0.14 * flick(1); pools('litframe', 1080, 970, P.sc * px() * 0.7, () => g.drawImage(IM.frame, 0, 0, 1080, 970), [[0, 970, 420, 0.9], [1080, 970, 420, 0.9]]); g.restore(); }
  if (M) { g.save(); g.globalAlpha = Math.min(1, 0.12 + heat * 0.6) * (0.7 + 0.3 * flick(5)); pools('litfloor', 1080, 970, P.sc * px() * 0.7, () => g.drawImage(IM.frame, 0, 0, 1080, 970), [[300, 950, 270, 0.85], [540, 950, 270, 0.85], [780, 950, 270, 0.85]]); g.restore(); dusk(W, H, m); }
  if (M || focus > 0.01) { g.save(); g.beginPath(); g.rect(56, 106, 968, 808); g.clip(); if (focus > 0.01) spotlight(); each((k, x, y) => { if (!k.hit && lit(k) && k.y > -1.2 && k.y < ROWS + 0.4) sprite(k, x, y, 150 * (k.sym === SCATTER && !k.fil ? 1 + 0.07 * focus * (0.5 + 0.5 * Math.sin(time * 8)) : 1)); }); if (flash > 0.01) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(${C.hot},${flash * flash * 0.75})`; g.fillRect(56, 106, 968, 808); } g.restore(); }
  each((k, x, y) => { if (k.hit) sprite(k, x, y, 150 * (1 + 0.1 * Math.min(1, k.hit))); });
  const cap = `${L.upTo} ×${num(MAX_WIN / 10)}`; if (cap !== capText) { capText = cap; cache.delete('cap'); } g.drawImage(layer('cap', 700, 60, P.sc * px(), () => text(cap, 350, 30, fit(cap, theme.mrak ? 34 : 38, 690), theme.mrak ? '#8a6238' : C.acc, { st: 7 })), 190, theme.capY || 32, 700, 60);
  if (theme.dark && night > 0.02) (theme.runs ? runs : drips)();
  for (const p of parts) { g.save(); g.globalAlpha = Math.min(1, p.l * 2.4); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.strokeStyle = INK; g.lineWidth = p.soft ? 0.01 : 3; g.beginPath(); if (p.slim) { g.moveTo(-p.r * 1.6, 0); g.lineTo(p.r * 0.4, -p.r * 0.32); g.lineTo(p.r * 1.7, p.r * 0.1); g.lineTo(p.r * 0.2, p.r * 0.3); g.closePath(); } else if (p.sq) g.roundRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2, 4); else g.arc(0, 0, p.r, 0, 7); g.fill(); g.stroke(); g.restore(); }
  for (const p of pops) { const k = (time - p.t) / p.d; if (k < 0 || k > 1) continue; g.save(); g.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1; g.translate(p.x, p.y - k * 60); const z = back(k * 5); g.scale(z, z); if (p.im) { if (p.gold) { g.save(); g.globalCompositeOperation = 'lighter'; const q = p.size * (2.1 + 0.12 * Math.sin(time * 9)); g.globalAlpha *= 0.8; g.drawImage(ball('gold', [0, 'rgba(255,215,110,.75)'], [0.4, 'rgba(255,150,40,.32)'], [1, 'rgba(255,110,20,0)']), -q / 2, -q / 2, q, q); g.restore(); } g.drawImage(p.im, -p.size / 2, -p.size / 2, p.size, p.size); } else text(p.s, 0, 0, p.size, '#fff'); g.restore(); }
  g.restore(); if (M && free) panel(...panelAt()); if (free) scale(); if (!free || S.land) drawBub(P.bub[0] + (S.land ? 0 : 60), P.bub[1]);
  const fly = (f) => { const k = ease((time - f.t) / f.d); if (time < f.t || k >= 1) return; g.save(); g.translate(lerp(f.x, f.tx, k), lerp(f.y, f.ty, k) - Math.sin(k * Math.PI) * f.up); g.rotate((f.r0 || 0) + f.rot * k); if (f.im) { const z = lerp(f.size0 || f.size, f.size, k); g.drawImage(f.im, -z / 2, -z / 2, z, z); } else sprite({ sym: JAR, jar: f.v, sc: 1, hit: 0, land: 0, a: 1 }, 0, 0, lerp(f.size, f.size2, k)); g.restore(); }; for (const f of jarsFly) if (!f.over) fly(f);
  if (lord && !banner) drawLord(); for (const f of jarsFly) if (f.over) fly(f);
  for (const f of flyers) { const q = (time - f.t) / f.d; if (q < 0) continue; const k = q * q * (3 - 2 * q), z = lerp(f.z0, f.z1, k) * (f.z0 > 110 ? 1 : 1 + 0.35 * Math.sin(Math.min(1, q * 2.2) * Math.PI)), x = lerp(f.x, f.tx, k), y = lerp(f.y, f.ty, k) - Math.sin(k * Math.PI) * f.up; text(f.s, x, y, z, theme.mrak ? hot(y, z, 2) : C.acc, { st: z * 0.17 }); }
  if (banner) drawBanner(); else drawCoins();
}
let last = performance.now(), lag = 0.016, easy = 1, easeAt = 0;   // a slow phone gets a thinner fire, not a slower game
function tick(now) {
  const raw = (now - last) / 1000, dt = Math.min(0.05, raw), G = 46 / (sp() * sp()); last = now; time += dt;
  for (let c = 0; c < COLS; c++) for (const k of grid[c]) { if (k.strip) { const t = k.strip, q = (time - t.at) / t.T; if (fast) t.at -= dt * (rush ? 12 : 1.6); if (q < 1) { k.y = k.ty - t.D * (q > 0 ? (1 - q) ** 2.3 : 1); continue; } k.y = k.ty; k.strip = null; k.land = 1; if (!k.fil) landed(c, k); continue; } if (k.delay > 0 && !rush) { k.delay -= dt; continue; } if (k.y !== k.ty) { k.v += G * dt; k.y += k.v * dt; if (k.y >= k.ty) { k.y = k.ty; k.v = 0; k.land = 1; if (!k.out) landed(c, k); } } if (k.land > 0) k.land = Math.max(0, k.land - dt * 4.5); }
  for (const p of parts) { p.l -= dt; p.v += (p.gr ?? 1500) * dt; p.x += p.u * dt; p.y += p.v * dt; p.a += p.w * dt; } parts = parts.filter((p) => p.l > 0); pops = pops.filter((p) => time - p.t < p.d); flyers = flyers.filter((f) => time - f.t < f.d); jarsFly = jarsFly.filter((f) => time - f.t < f.d);
  for (const c of coins) { c.v += 1300 * dt; c.x += c.u * dt; c.y += c.v * dt; c.a += c.w * dt; } coins = coins.filter((c) => c.y < S.h + 200 + S.y / S.k);
  if (theme.mrak) for (const c of grid) for (const k of c) if (k.gl) k.gl = Math.max(0, k.gl - dt * 1.1); { const rest = busy && free ? 0.32 : free ? 0.28 : 0.1, want = banner && banner.win && banner.lv ? Math.min(1.25, 0.5 + banner.lv * 0.2) : rest; heat += (want - heat) * Math.min(1, dt * (want > heat ? 5 : 0.75)); }
  spinRow(); shake = Math.max(0, shake - dt * 60); if (free) { const a = '' + free.left, b = '×' + Math.max(1, free.mult); if ($('fsv').textContent !== a) $('fsv').textContent = a; if ($('mv').textContent !== b) $('mv').textContent = b; } if (document.body.classList.contains('fs') !== !!free) document.body.classList.toggle('fs', !!free); heroHop = Math.max(0, heroHop - dt * 3.5); night += (nightTo - night) * Math.min(1, dt * 3);
  focus += (focusTo - focus) * Math.min(1, dt * (focusTo ? 4 : 6)); if (tease) focusX += (60 + (tease - 0.5) * CELL - focusX) * Math.min(1, dt * 5); flash = Math.max(0, flash - dt * 2);
  if (theme.flames && flame && flame.ok) { lag += (Math.min(0.2, raw) - lag) * 0.02; if (lag > 0.03 && time - easeAt > 2 && easy > 0.45) { easy -= 0.2; easeAt = time; flame.quality(easy); } flame.size(P.sc * px() * Math.min(1, 0.35 + easy * 0.65) * 0.8); flame.column(focusX - 52, CELL, tease ? clamp((time - teaseAt) * 1.5) : 0); flame.draw(dt, heat + focus * 0.12); } draw(); requestAnimationFrame(tick);
}
function landed(c, k) {
  k.gl = 0.62;   // lights up for a moment when it lands
  if (k.sym === SCATTER) { scCount++; sfx.scatter(Math.min(scCount, 6)); shake = 7; const [x, y] = cellXY(c, k.ty); burst(x, y, C.spark, 10, 380); } else if (time - lastDrop > 0.045) { lastDrop = time; sfx.drop(c); }
  if (k.sym === JAR && k.jar >= 10) { const [x, y] = cellXY(c, k.ty); burst(x, y, C.jars[1], 10, 380); }
}
const dim = (c) => /^#\w{6}$/.test(c) ? '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.62).toString(16).padStart(2, '0')).join('') : c;
function burst(x, y, col, n, v) { if (parts.length > 260) return; 
  if (theme.mrak) { const own = dim(col); for (let i = 0; i < n * 1.6; i++) { const a = Math.random() * 6.28, s = v * (0.2 + Math.random() * 0.8), hot = Math.random() < 0.6; parts.push({ x, y, u: Math.cos(a) * s, v: Math.sin(a) * s - 140, a, w: (Math.random() - 0.5) * 14, r: hot ? 1.4 + Math.random() * 2.2 : 2 + Math.random() * 3.6, l: 0.45 + Math.random() * 0.45, c: hot ? pick(['#d8893a', '#f0c47c', '#a8461a']) : own, gr: hot ? 500 : 1300, soft: 1, sq: !hot && Math.random() < 0.5 }); } return; }   // sparks and dark flecks instead of confetti
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = v * (0.4 + Math.random() * 0.8); parts.push({ x, y, u: Math.cos(a) * s, v: Math.sin(a) * s - 180, a, w: (Math.random() - 0.5) * 14, r: 7 + Math.random() * 9, l: 0.45 + Math.random() * 0.35, c: col, sq: Math.random() < 0.4 }); } }
function rain(n, items) { for (let i = 0; i < n; i++) coins.push({ x: Math.random() * S.w, y: -100 - Math.random() * 1400, u: (Math.random() - 0.5) * 120, v: 200 + Math.random() * 300, a: Math.random() * 6, w: 3 + Math.random() * 6, r: 38 + Math.random() * 24, im: items ? IM['s' + Math.floor(Math.random() * 9)] : IM.coin }); }
const settled = async () => { const t = performance.now(); while (grid.some((c) => c.some((k) => k.y !== k.ty)) && performance.now() - t < 6000) await frame(); };

// ---------- playing a round back ----------
let spinAt = 0;
const xs = (x) => '×' + num(x >= 100 ? Math.floor(x) : Math.floor(x * 10) / 10);
const put = (id, s) => { const e = $(id); if (e.textContent === s) return; e.textContent = s; e.style.setProperty('--z', Math.min(1, 9 / Math.max(1, s.length))); };   // long numbers get smaller
const spinRow = () => { const got = Math.round((shown - spinAt) * 10) / 10; put('spinv', multShow ? `${num(multShow.base)} × ${multShow.v}` : num(free && got > 0 ? got : 0)); put('winmul', multShow && !free ? `× ${multShow.v}` : ''); };
const setWin = (v) => { shown = v; put('win', num(v)); $('winbox').classList.toggle('hot', v > 0); };
let countId = 0, tag = '';
async function countTo(v, ms) { const me = ++countId, a = shown; let t = performance.now(), k = 0; for (let n = 0; me === countId; n++) { const now = performance.now(); k = Math.min(1, k + (now - t) / (ms * sp())); t = now; setWin(k === 1 ? v : Math.round((a + (v - a) * k) * 10) / 10); if (n % 4 === 0) sfx.count(); if (k === 1) return; await frame(); } }
const filler = () => { const s = Math.floor(Math.random() * 9); return free && s < 4 && s > 3 - free.level ? 0 : s; };   // symbols that only rush past on a long reel
async function reveal(ev) {
  scCount = 0; for (let c = 0; c < COLS; c++) for (const k of grid[c]) { k.ty = ROWS + 6; k.delay = c * 0.035 * sp(); k.out = 1; k.v = 4; } await wait(330);
  const ng = [], marks = [], from = free ? RETRIGGER_FROM - 1 : 3; let sc = 0, next = 0;   // one scatter short of the bonus (or of extra spins): each next column becomes a long reel that runs out slowly
  for (let c = 0; c < COLS; c++) {
    const own = ev.grid[c].filter((s) => s === SCATTER).length, at = c * 0.07, sp0 = sp();
    if (sc >= from) {
      const won = sc > from, n = marks.length, T = won ? 1.25 : 1.7 + n * 0.3, D = ROWS + (won ? 12 : 16 + n * 3), start = next || (c - 1) * 0.07 + 0.62; next = start + T + (own && !won ? 0.55 : 0.2); marks.push({ c, own, won });
      const strip = { at: time + start * sp0, T: T * sp0, D }, cell = (s, j, r) => { const k = newCell(s, j, r, r - D, 0); k.strip = { ...strip }; return k; }, odd = Math.floor((D - ROWS) * 0.6);
      ng.push(ev.grid[c].map((s, r) => cell(s, ev.jars[c][r], r)).concat(Array.from({ length: D - ROWS }, (_, i) => { const k = cell(i === odd ? SCATTER : filler(), 0, ROWS + i); k.fil = 1; return k; })));
    } else ng.push(ev.grid[c].map((s, r) => newCell(s, ev.jars[c][r], r, r - ROWS - 0.6, (at + (ROWS - 1 - r) * 0.028) * sp0)));
    sc += own;
  }
  grid = ng;
  if (marks.length) {
    say('tease', 2200, 1); let ok = false;
    for (const { c, own, won } of marks) {
      const k = grid[c][0]; while (k.strip && time < k.strip.at) await frame(); tease = c + 1; teaseAt = time; if (!focusTo) focusX = 60 + (c + 0.5) * CELL; focusTo = 1; sfx.tease(c); let was = 99;
      while (k.strip) { const left = Math.floor(k.ty - k.y); if (left < was) { was = left; if (left < 7) { sfx.drop(6 - left); shake = Math.max(shake, 1.5); } else sfx.count(); } await frame(); }
      if (own) { ok = true; flash = 1; shake = won ? 18 : 26; sfx.slap(); const [x, y] = cellXY(c, ev.grid[c].indexOf(SCATTER)); for (let i = 0; i < 3; i++) burst(x, y, C.boom[i % C.boom.length], 20, 900); if (flame) heat = Math.min(1.25, heat + 0.6); await wait(won ? 160 : 480); }
    }
    tease = 0; focusTo = 0; if (!ok && sc <= from) { heat *= 0.3; if (TX.say.miss) say('miss', 1700, 1); await wait(260); } grid = grid.map((c) => c.filter((k) => !k.fil));
  }
  await settled(); await wait(110);
}
async function winStep(ev, bet, n) {
  const syms = new Set(ev.wins.map((w) => w.sym)), t0 = time; if (syms.has(0)) syms.add(GOLD); for (const c of grid) for (const k of c) if (syms.has(k.sym)) k.hit = 0.01; if (theme.flames && flame) grid.forEach((c, ci) => c.forEach((k) => { if (k.hit) { const [x, y] = cellXY(ci, k.ty); flame.burn(x - 52, 914 - y - 78, (0.56 + BURN * 0.7) * sp()); } })); sfx.win(n); if (n >= 2) say('chain'); else if (ev.sum >= 15) say('win');
  const up = setInterval(() => { for (const c of grid) for (const k of c) if (k.hit) k.hit = clamp((time - t0) * 5, 0.01, 1); }, 30);
  for (const w of ev.wins) { let x = 0, y = 0, m = 0; grid.forEach((c, ci) => c.forEach((k) => { if (k.sym === w.sym || (k.sym === GOLD && w.sym === 0)) { const [a, b] = cellXY(ci, k.ty); x += a; y += b; m++; } })); pops.push({ x: clamp(x / m, 220, 860), y: y / m, s: '+' + num(w.pay * bet / 10), t: time + 0.05, d: 1.15 * sp(), size: 78 }); }
  countTo(shown + ev.sum * bet / 10, 420); await wait(theme.mrak ? 560 : 720); clearInterval(up); await scorch(n);
}
async function scorch(n) {   // everything marked as hit leaves the grid
  let i = 0;
  if (theme.mrak) {
    let m = 0; sfx.burn(n); grid.forEach((c, ci) => c.forEach((k) => { if (k.hit) { k.fo = Math.random() * 16; k.bt = time + (4 - k.ty) * 0.045 * sp() + Math.random() * 0.05; m++; const [x, y] = cellXY(ci, k.ty); setTimeout(() => ash(x, y), (180 + (4 - k.ty) * 45) * sp()); setTimeout(() => ash(x, y - 40), (420 + (4 - k.ty) * 45) * sp()); } }));
    heat = Math.min(1.25, heat + 0.12 + m * 0.035); shake = Math.min(8, 2 + n * 2); await wait(BURN * 1000 + 210); grid = grid.map((c) => c.filter((k) => !k.hit)); await wait(40); return;
  } grid.forEach((c, ci) => c.forEach((k) => { if (k.hit) { const [x, y] = cellXY(ci, k.ty); burst(x, y, theme.burst[k.sym % GOLD], 7, 460); if (i++ % 3 === 0) sfx.pop(i); } })); shake = Math.min(10, 3 + n * 2); grid = grid.map((c) => c.filter((k) => !k.hit)); await wait(130);
}
async function tumble(ev) {
  for (let c = 0; c < COLS; c++) { const add = ev.fill[c]; grid[c].forEach((k, i) => { k.ty = add.length + i; k.delay = c * 0.02 * sp(); }); grid[c] = add.map((s, r) => newCell(s, ev.jars[c][r], r, r - add.length - 0.5, (c * 0.02 + 0.05 + (add.length - 1 - r) * 0.03) * sp())).concat(grid[c]); }
  await settled(); await wait(90);
}
const spot = (id) => { const b = $(id).getBoundingClientRect(); return [(b.left + b.width / 2 - S.x) / S.k, (b.top + b.height / 2 - S.y) / S.k]; }, bump = (id, z = 1.45) => $(id).animate([{ transform: `scale(${z})` }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
async function jars(ev, bet, before) {   // every jar sends its number straight to the common multiplier, and the multiplier then flies to the win: nothing hangs over the grid
  const list = []; let i = 0, sum = free ? free.mult : 0; if (ev.jars.length && !ev.shelf.length) say('jar', 1600, 1); grid.forEach((c, ci) => c.forEach((k) => { if (k.sym === JAR) list.push([ci, k]); }));
  const base = Math.round((shown - before) * 10) / 10, [mx, my] = spot(free ? 'mv' : 'winmul'), way = [];
  const send = (v, x, y) => { flyers.push({ x, y, tx: mx, ty: my, s: '×' + v, t: time, d: 0.5 * sp(), z0: 78, z1: 52, up: 90 }); way.push(wait(500).then(() => { sum += v; if (free) { free.mult = sum; bump('mv'); } else { multShow = { v: sum, base }; spinRow(); bump('winmul'); } sfx.clink(Math.min(12, way.length + 2)); })); };
  for (const [ci, k] of list) { const [x, y] = cellXY(ci, k.ty); k.hit = 1; await wait(150); sfx.jar(i++); shake = 12; burst(x, y, C.jars[theme.jarTier(k.jar)], 16, 620); send(k.jar, ...toStage(x, y)); k.a = SPENT; k.hit = 0; await wait(190); }
  if (ev.shelf.length) {   // the whole shelf goes off, one after another
    const [px0, py0, pk] = panelAt(), n = ev.shelf.length; say('boom', 1700, 1); for (let m = 1; m <= n; m++) { free.blow = m; sfx.clink(m); await wait(70); } await wait(200); sfx.boom(); shake = 22;
    for (let m = 0; m < n; m++) { const [a, b] = shelfPos(m, n), x = px0 + a * pk, y = py0 + b * pk; burst((x - P.fx) / P.sc, (y - P.fy) / P.sc, C.boom[m % C.boom.length], 14, 620); send(ev.shelf[m], x, y); free.shelf[m] = 0; await wait(130); }
    await wait(120); free.shelf = []; free.blow = 0; free.cracks = 0;
  } else if (free) free.cracks = 0;
  await Promise.all(way); if (free) free.mult = ev.mult; multShow = { v: ev.mult, base }; await wait(260);
  if (free) { multShow = null; const [wx, wy] = spot('spinv'); flyers.push({ x: mx, y: my, tx: wx, ty: wy, s: '×' + ev.mult, t: time, d: 0.52 * sp(), z0: 120, z1: 70, up: 60 }); bump('mv', 1.25); await wait(500); multShow = { v: ev.mult, base }; spinRow(); bump('spinv', 1.3); await wait(420); }
  sfx.mult(); shake = 10; multShow = null; bump('win', 1.35); if (free) bump('spinv', 1.35); await countTo(before + ev.total * bet / 10, 700); await wait(350);
}
async function stash(ev) {   // no win: the jars go to the shelf, the shelf cracks
  const [px0, py0, pk] = panelAt(), old = free.shelf.slice(), n = ev.shelf.length; let i = 0;
  for (let c = 0; c < COLS; c++) for (const k of grid[c]) if (k.sym === JAR) { const [a, b] = toStage(...cellXY(c, k.ty)), [u, w] = shelfPos(old.length + i, n); jarsFly.push({ x: a, y: b, tx: px0 + u * pk, ty: py0 + w * pk, v: k.jar, t: time + i * 0.12 * sp(), d: 0.5 * sp(), up: 120, rot: 0, size: 150 * P.sc, size2: JAR_Z * pk }); k.a = SPENT; i++; }
  if (i) { await wait(480 + i * 120); free.shelf = ev.full ? ev.shelf.map((v) => v / FULL_TIMES) : ev.shelf.slice(); sfx.clink(i); } free.cracks = ev.cracks; free.jolt = time; sfx.crack(ev.cracks); shake = 3 + ev.cracks * 2; { const cx = (theme.crackX || [-130, 140, -220, 230, 60])[(ev.cracks - 1) % 5], bx = (px0 + cx * pk - P.fx) / P.sc, by = (py0 + (SHELF_Y + 30) * pk - P.fy) / P.sc; for (let j = 0; j < 9 + ev.cracks * 2; j++) parts.push({ x: bx + (Math.random() - 0.5) * 24, y: by + (Math.random() - 0.5) * 24, u: (Math.random() - 0.5) * 420, v: -80 - Math.random() * 300, a: Math.random() * 6, w: (Math.random() - 0.5) * 18, r: 3 + Math.random() * 7, l: 0.5 + Math.random() * 0.5, c: pick(theme.wood || ['#a9713c', '#f0c48c']), gr: 1300, soft: 1, sq: 1, slim: 1 }); } if (ev.cracks >= CRACKS_MAX - 2 && !ev.crash && ev.jars.length) say('crack', 1500, 1); await wait(280);
  if (ev.full) {   // the last free place is taken: everything on the shelf doubles
    await wait(200); free.pulse = []; say('full', 1700, 1); const [cx, cy] = [(px0 - P.fx) / P.sc, (py0 + (SHELF_Y - 42) * pk - P.fy) / P.sc], d = 1.7 * sp(); pops.push({ x: 540, y: 420, s: L.full(TX.shelfName), t: time, d, size: 78 }, { x: 540, y: 560, s: `×${FULL_TIMES}`, t: time, d, size: 170 });
    for (let m = 0; m < n; m++) { free.shelf[m] = ev.shelf[m]; free.pulse[m] = time; sfx.clink(4 + m * 3); shake = 9; burst(cx + shelfPos(m, n)[0] * pk / P.sc, cy, C.boom[m % C.boom.length], 14, 620); await wait(190); } sfx.mult(); await wait(900);
  }
  if (ev.crash) await crash();
}
async function crash() {   // the shelf falls, everything on it is lost
  const [px0, py0, pk] = panelAt(); say('crash', 2200, 1); heroPose = 3; await wait(320); free.fall = time; sfx.crash(); shake = 22; const [x, y] = toStage(540, 300); burst((px0 - P.fx) / P.sc, (py0 + SHELF_Y * pk - P.fy) / P.sc, C.debris, 26, 700); pops.push({ x: (x - P.fx) / P.sc, y: (y - P.fy) / P.sc, s: L.lost, t: time, d: 1.5 * sp(), size: 150 }); await wait(1250); free.fall = 0; free.shelf = []; free.cracks = 0;
}
async function gold(ev) {   // golden symbols fly to the scale, a full scale turns the next picture into the top one from the next spin on, and adds a spin
  const fresh = []; grid.forEach((c, ci) => c.forEach((k) => { if (k.sym === GOLD && !k.done) fresh.push([ci, k]); })); say('gold', 1500, 1); let lv = free.level;
  for (const [ci, k] of fresh) { k.done = 1; const [x, y] = cellXY(ci, k.ty), [a, b] = toStage(x, y), [u, w] = scaleAt(pipX(free.gold)); burst(x, y, '#ffd23a', 14, 520); jarsFly.push({ x: a, y: b, tx: u, ty: w, im: IM.s11, t: time, d: 0.6 * sp(), up: 90, rot: 6.28, size: 120 * P.sc }); await wait(600); free.gold++; free.pip = time + 0.35; sfx.gold(free.gold * 2); await wait(260);
    if (lv < GOLD_LEVELS && free.gold >= GOLD_STEPS[lv]) { const s = 3 - lv, d = 2 * sp(); pops.push({ x: 540, y: 400, im: IM['s' + s], t: time, d: 0.85 * sp(), size: 260 }); await wait(650); free.gold = 0; lv++; free.level = lv; free.left++; sfx.gone(); shake = 14; flash = 0.35; say('gone', 1900, 1); burst(540, 400, theme.burst[s], 18, 800); burst(540, 400, '#ffd23a', 22, 900); pops.push({ x: 540, y: 400, im: IM.s0, t: time, d, size: 320, gold: 1 }, { x: 540, y: 620, s: L.gone(TX.names[0]), t: time, d, size: 66 }, { x: 540, y: 704, s: L.plus, t: time, d, size: 58 }); await wait(1500); if (lv >= GOLD_LEVELS) break; } }
  free.gold = ev.have; free.level = ev.level;
}
const armAt = (c) => { const t = (time - c.t) / c.sp, e = c.end ? (time - c.end) / c.sp : -1, up = 1.35 - 1.47 * back(t / 0.5) - 0.2 * ease((t - 0.55) / 0.5) + (t > 0.5 && e < 0 ? Math.sin(time * 46) * 0.014 : 0); return e < 0 ? up : c.real ? -0.32 + 1.0 * clamp(e / 0.13) : lerp(-0.32, 1.35, ease(e / 0.5)); };
const lordK = (c) => { const t = (time - c.t) / c.sp, e = c.end ? (time - c.end) / c.sp - (c.real ? 0.22 : 0.26) : -1; return ease(Math.min(t / 0.32, 1 - e / 0.3)); };
const inField = () => theme.arm && !S.land;   // upright screens have no room beside the grid: he rises out of the fire in front of it
const handAt = () => {   // where the thrown thing leaves the hand: x, y, its angle and its size, so that the flight goes on from what was drawn
  if (!theme.arm) return [P.hero[0] - 190 * P.hero[2], P.hero[1] - 400 * P.hero[2], 0, 250 * P.hero[2]];
  const a = armAt(lord), x = 0.71 * 540, y = -0.3 * 540, u = 150 + x * Math.cos(a) - y * Math.sin(a), v = -170 + x * Math.sin(a) + y * Math.cos(a), f = inField(), [px, py] = f ? toStage(370 + u * 1.22, 960 + v * 1.22) : [P.hero[0] + u * P.hero[2], P.hero[1] + v * P.hero[2]]; return [px, py, 3.62 + a, 342 * (f ? 1.22 * P.sc : P.hero[2])];
};
function drawLord() {
  const k = clamp(lordK(lord)); if (k <= 0) return; const a = armAt(lord), gone = lord.gone, f = inField(); g.save();
  if (!theme.arm) { if (!gone) { const [x, y] = handAt(), z = 250 * P.hero[2]; g.globalAlpha = k; g.translate(x, y + (1 - k) * 160); g.rotate(-0.35 + a * 0.7); g.drawImage(IM[theme.thrown], -z / 2, -z / 2, z, z); } g.restore(); return; }
  if (f) { g.translate(P.fx, P.fy); g.scale(P.sc, P.sc); g.beginPath(); g.rect(56, 106, 968, 808); g.clip(); g.fillStyle = `rgba(${C.shade},${0.72 * k})`; g.fillRect(56, 106, 968, 808); g.translate(370, 960 + (1 - k) * 420); g.scale(1.22, 1.22); } else { g.translate(P.hero[0], P.hero[1]); g.scale(P.hero[2], P.hero[2]); }
  g.globalAlpha = f ? Math.min(1, k * 1.6) : k; const z = 540; g.save(); g.translate(150, -170); g.rotate(a); g.scale(-1, 1); if (IM.arm?.width) g.drawImage(IM[gone ? 'armo' : 'arm'], -z * 0.93, -z * 0.62, z, z); else if (!gone) { g.translate(-300, -150 + 10 * Math.sin(time * 5)); g.rotate(2.7); g.drawImage(IM[theme.thrown], -150, -150, 300, 300); } g.restore();
  g.drawImage(IM[theme.hero[0]], -300, -590, 600, 600); g.globalCompositeOperation = 'lighter'; for (const d of [-1, 1]) { const q = 90 + 26 * Math.sin(time * 21 + d); g.globalAlpha = k * clamp((time - lord.t) / lord.sp - 0.45) * 1.6; g.drawImage(ball('flame', [0, 'rgba(255,190,90,.6)'], [0.35, 'rgba(255,120,40,.22)'], [1, 'rgba(255,80,20,0)']), d * 79 - q / 2, -376 - q / 2, q, q); }   // something burns in the sockets
  g.restore(); if (f) { g.save(); g.translate(P.fx, P.fy); g.scale(P.sc, P.sc); g.beginPath(); g.rect(56, 106, 968, 808); g.clip(); pit(true); g.restore(); }
}
async function aim(real) {   // he raises the arm, holds it - and either throws or lets it down: nobody knows until the last moment
  lord = { t: time, sp: sp(), end: 0, real }; if (TX.say.aim) say('aim', 1500, 1); hero(3, 1500); sfx.tease(2); await wait(1250 + Math.random() * 350); lord.end = time;
  if (!real) { if (TX.say.spare) say('spare', 1500, 1); sfx.drop(0); await wait(620); lord = null; }
}
async function slipper(ev) {   // the hero sweeps the grid with a slipper (a knife)
  await aim(true); await wait(45); say('slipper', 1700, 1); sfx.throw(); const [tx, ty] = toStage(540, 500), [hx, hy, r0, size0] = handAt(); lord.gone = true; const keep = new Set(ev.keep); jarsFly.push({ x: hx, y: hy, tx, ty, im: IM[theme.thrown], t: time, d: 0.42 * sp(), up: 60, r0, rot: 12.57 - r0, size0, size: 330 * P.sc, over: 1 }); await wait(410); sfx.slap(); shake = 24; flash = 0.6; lord = null;
  grid.forEach((c, ci) => c.forEach((k) => { if (k.sym < 9 && !keep.has(k.sym)) { const [x, y] = cellXY(ci, k.ty); burst(x, y, theme.burst[k.sym], 5, 700); k.hit = 1; } })); await wait(90); grid = grid.map((c) => c.filter((k) => !k.hit)); await wait(260);
}
async function show(title, sub, val, ms) {
  const me = { title, sub, val: val == null ? null : 0, t: time }; banner = me;
  if (val != null) { const t = performance.now(), d = Math.min(2600, 900 + val * 2) * sp(); let cut = false; for (let n = 0; performance.now() - t < d && !cut; n++) { skipWait = () => { cut = true; }; me.val = Math.round(val * ease((performance.now() - t) / d)); if (n % 3 === 0) sfx.count(); await frame(); } skipWait = null; me.val = val; }
  await wait(ms); banner = null;
}
// the sum runs up; every time it passes a step (in bets) a new, bigger title slams in; a tap jumps to the end
const STEPS = [[20, 'BIG WIN'], [50, 'MEGA WIN'], [100, 'SUPER WIN'], [250, 'EPIC WIN'], [1000, 'INSANE WIN'], [MAX_WIN / 10, 'MAX WIN']], STEPC = ['#ffffff', '#ffe27a', '#ffb02e', '#ff7a2e', '#ff4a5a', '#ff3ad0', '#fff27a'];
function step1(me, i, st) { me.lv = i + 1; me.sub = (TX.tiers || [])[i] || ''; me.title = st[i][1]; me.hit = time; shake = 12 + i * 5; sfx.step(i); rain(26 + i * 16, i > 1); }
async function winShow(x, val, label, short) {
  const st = STEPS.filter((s) => x >= s[0]), me = { title: label.toUpperCase(), top: label.toUpperCase(), sub: '', val: 0, x: 0, t: time, win: 1, lv: 0, hit: 0 }; let skip = false, a = 0; fast = rush = false; banner = me; say('big', 3000, 1);
  const marks = st.map((s) => s[0]); if (!marks.length || marks[marks.length - 1] < x) marks.push(x);
  for (let i = 0; i < marks.length && !skip; i++) { const b = marks[i], t = performance.now(), d = (i ? 1500 + i * 120 : 1100) * (turbo === 2 ? 0.4 : turbo || hold ? 0.6 : 1) * (short ? 0.7 : 1); for (let n = 0; ; n++) { const k = (performance.now() - t) / d; if (k >= 1 || skip) break; skipWait = () => { skip = true; }; me.x = a + (b - a) * k; me.val = Math.round(val * me.x / x); if (n % 3 === 0) sfx.count(); await frame(); } if (skip) break; a = b; me.x = b; me.val = val * b / x; if (i < st.length) step1(me, i, st); }
  if (skip && me.lv < st.length) step1(me, st.length - 1, st); me.x = x; me.val = val; skipWait = null; fast = rush = false; await wait(short ? 1300 : st.length > 3 ? 3200 : 2200); banner = null;
}
const tapped = () => new Promise((ok) => { setTimeout(() => { skipWait = () => { skipWait = null; ok(); }; }, 700); });
let given = null, rep = null, quit = 0;   // a replay: nothing is paid or taken, the grid comes back afterwards
async function run(mode, w) {
  if (busy) { hurry(); return; }
  const bet = w ? w.b : wallet.bet, cost = w ? 0 : bet * (mode === 'buy' ? BUY_COST : 1); if (wallet.bal < cost) { auto = 0; letGo(); buttons(); poor(cost, mode === 'buy'); return; }
  busy = true; fast = rush = false; const was = w && grid.map((c) => c.map((k) => ({ ...k }))), round = w ? again(w) : given || await getRound(mode), paid = round.payout * bet / 10; given = null; if (w) { rep = w; quit = 0; auto = 0; letGo(); document.body.classList.add('rep'); document.body.dataset.rep = `${w.t ? L.repOf(stamp(w.t)) : L.repAlien} · ${L.bet} ${num(bet)}`; } else { wallet.bal = Math.round((wallet.bal - cost + paid) * 100) / 100; save(); } bal(wallet.bal - (w ? 0 : paid)); countId++; spinAt = 0; setWin(0); $('winlab').textContent = L.good; buttons(); if (w) $('betv').textContent = num(bet); sfx.spin(); heroHop = 1;
  let n = 0, start = 0, live = false;
  const praise = async () => { if (!live) return; live = false; const x = (shown - start) / bet; if (x >= STEPS[0][0]) { fast = rush = false; await winShow(x, shown - start, L.spinBig, true); fast = rush = false; } };   // every spin of the bonus is judged on its own
  for (const [at, ev] of round.events.entries()) {
    if (quit) break; tag = ev.type; if (['free', 'retrigger', 'bonusEnd', 'burn'].includes(ev.type)) await praise();
    if (ev.type === 'reveal') { n = 0; spinAt = start = shown; live = !!free; await reveal(ev); const nx = round.events[at + 1]; if (nx && ['final', 'free', 'stash', 'bonusEnd', 'burn'].includes(nx.type) && !hold && !w && turbo < 2 && Math.random() < (q.get('feint') ? 1 : free ? 0.07 : 0.012)) await aim(false); }   // a feint: only on an empty spin, it changes nothing
    if (ev.type === 'win') { $('winlab').textContent = free ? L.total : L.win; await winStep(ev, bet, n++); }
    if (ev.type === 'extra') free.left = ev.left;
    if (ev.type === 'tumble') await tumble(ev);
    if (ev.type === 'mult') { countId++; await jars(ev, bet, start); }
    if (ev.type === 'bonus' || ev.type === 'bonusEnd') letGo();   // a bonus is never rolled through: press again
    if (ev.type === 'bonus') { grid.forEach((c) => c.forEach((k) => { if (k.sym === SCATTER) k.hit = 1; })); sfx.bonus(); say('bonus', 2600, 1); $('winlab').textContent = L.total; countTo(ev.total * bet / 10, 500); await wait(1300); grid.forEach((c) => c.forEach((k) => { k.hit = 0; })); nightTo = 1; mood.bonus = true; free = { left: ev.spins, mult: 0, shelf: [], cracks: 0, blow: 0, fall: 0, gold: 0, level: 0, pip: 0 }; fast = rush = false; rain(24, true);
      if (auto > 0 && ap.bonus) { auto = 0; buttons(); } if (mode === 'buy' || w || auto > 0) await show(L.fsTitle(ev.spins), L.fsSub, null, 2600); else { banner = { title: L.fsTitle(ev.spins), sub: L.tap, val: null, t: time, tap: 1 }; await tapped(); sfx.click(); fast = rush = false; banner = null; } }   // a bonus that came by itself waits for a tap, in auto play too
    if (ev.type === 'stash') { if (n && !ev.crash) say('nojar', 1700, 1); await stash(ev); }
    if (ev.type === 'gold') await gold(ev);
    if (ev.type === 'slipper') await slipper(ev);
    if (ev.type === 'burn') { await wait(350); await crash(); }
    if (ev.type === 'free') { free.left = ev.left; fast = rush = false; await wait(260); }
    if (ev.type === 'retrigger') { sfx.bonus(); free.left = ev.left; rain(14, true); await show(L.more(ev.add), '', null, 1100); }
    if (ev.type === 'bonusEnd') { await wait(500); fast = rush = false; sfx.end(); rain(ev.win > 500 ? 110 : 45, false); hero(2, 4000); if (ev.win >= 200) await winShow(ev.win / 10, ev.win * bet / 10, L.ended); else await show(L.end, L.ended, ev.win * bet / 10, 1800); free = null; nightTo = 0; mood.bonus = false; }
    if (ev.type === 'final') { countId++; setWin(paid); if (!w && round.payout) remember({ s: round.seed, m: mode, b: bet, p: round.payout, f: round.triggered ? 1 : 0 }); if (!round.triggered && ev.total >= 200) await winShow(ev.total / 10, paid, L.win); if (!ev.total) $('winlab').textContent = L.lose; if (ev.total) dry = 0; else if (++dry % 5 === 0) say('dry', 1700, 1); }
  }
  if (w) {   // back to where the player was
    let next = ''; const left = quit; if (!quit) { await wait(600); if (!quit) next = await repEnd(w, paid); } clearInterval(quit); countId++; rep = null; quit = 0; free = null; nightTo = 0; mood.bonus = false; banner = multShow = lord = null; pops = []; flyers = []; jarsFly = []; coins = []; parts = []; grid = was; spinAt = 0; setWin(0); $('winlab').textContent = L.good; document.body.classList.remove('rep'); letGo(); held = false; bal(wallet.bal); busy = false; fast = rush = false; buttons(); if (next === 'again') run(mode, w); else if (next === 'list') history(tab); else if (left || quit) pops.push({ x: 540, y: 500, s: L.inGame, t: time, d: 1.5, size: 74 }); return;
  }
  bal(wallet.bal); busy = false; fast = rush = false; if (auto > 0 && auto < 1e6) auto--; if (auto > 0 && ap.win && round.payout / 10 >= ap.win) autoStop(L.whyWin(num(round.payout / 10))); else if (auto > 0 && ap.loss && apFrom - wallet.bal >= ap.loss * bet) autoStop(L.whyLoss(num(apFrom - wallet.bal))); buttons(); if (auto > 0) { await wait(round.payout ? 500 : 180); if (auto > 0 && !busy) run('base'); }
  else if (hold) { await wait(round.payout ? 420 : 120); if (hold && !busy) run('base'); }
}
// the spin button (or the space bar) held down: spins follow one another in turbo until it is let go
function letGo() { clearTimeout(holdId); hold = false; $('bSpin').classList.remove('hold'); }
function press() { letGo(); held = false; holdId = setTimeout(() => { if (!$('modal').hidden || free || banner) return; hold = held = true; $('bSpin').classList.add('hold'); if (!busy) run('base'); }, 330); }

// ---------- controls ----------
const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`, F = 'fill="currentColor"';
const I = { lamp: svg('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.5 1.5M16.9 16.9l1.5 1.5M5.6 18.4l1.5-1.5M16.9 7.1l1.5-1.5"/>'), menu: svg('<path d="M4 6h16M4 12h16M4 18h16"/>'), log: svg('<path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5M4 4v4.5h4.5M12 8v4.5l3 2"/>'), play: svg(`<path d="M7 5l12 7-12 7z" ${F}/>`), link: svg('<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'), ok: svg('<path d="M5 12.5l4.5 4.5L19 7"/>'), on: svg(`<path d="M4 9v6h4l5 4V5L8 9z" ${F}/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12"/>`), off: svg(`<path d="M4 9v6h4l5 4V5L8 9z" ${F}/><path d="M17 9l5 6M22 9l-5 6"/>`), note: svg(`<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.6" ${F}/><circle cx="17.5" cy="16" r="2.6" ${F}/>`), noteOff: svg(`<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.6" ${F}/><circle cx="17.5" cy="16" r="2.6" ${F}/><path d="M3 3l18 18"/>`), turbo: svg(`<path d="M13 2L5 13h6l-1 9 8-12h-6z" ${F}/>`), super: svg(`<path d="M9 3L2 13h5l-1 8 7-11H8z" ${F}/><path d="M18 3l-7 10h5l-1 8 7-11h-5z" ${F}/>`), auto: svg(`<path d="M20 12a8 8 0 1 1-2.6-5.9M20 3v4.5h-4.5"/><path d="M10 9l5 3-5 3z" ${F}/>`), spin: svg('<path d="M20 12a8 8 0 0 1-14.2 5M4 12a8 8 0 0 1 14.2-5"/><path d="M18.6 2.6V7.2H14M5.4 21.4V16.8H10"/>'), skip: svg(`<path d="M4 5l8 7-8 7zM12 5l8 7-8 7z" ${F}/>`) };
const bal = (v) => { $('balv').textContent = num(v); };
function buttons() { { const e = snd.on && snd.fx > 0, m = snd.music && snd.mus > 0; $('bSound').innerHTML = e || m ? I.on : I.off; $('bSound').classList.toggle('mute', !e && !m); } $('bTurbo').classList.toggle('on', turbo > 0); $('bTurbo').innerHTML = turbo === 2 ? I.super : I.turbo; $('bAuto').classList.toggle('on', auto > 0); $('bAuto').innerHTML = auto > 0 ? `<b style="font-size:${auto > 999 ? 34 : 44}px">${auto > 1e6 ? '∞' : auto}</b>` : I.auto; $('bSpin').innerHTML = busy ? I.skip : I.spin; $('bLog').disabled = busy || auto > 0; for (const b of ['bMinus', 'bPlus', 'bBuy']) $(b).disabled = busy || auto > 0; $('betv').textContent = num(wallet.bet); $('bBuy').innerHTML = `<i>${L.buy}</i><b>${num(wallet.bet * BUY_COST)}</b>`; }
function words() { L = { ...UI[lang], ...(theme.ui || {})[lang] }; TX = theme.text[lang]; draws(); $('bLook').hidden = LOOKS.length < 2; $('bLook').innerHTML = theme.look ? `${L.look}: <b>${theme.look[lang]}</b>` : ''; document.documentElement.lang = lang; document.title = TX.name; $('demo').textContent = L.demo; $('betlab').textContent = L.bet; $('fslab').textContent = L.left; $('spinlab').textContent = L.spinWin; $('mlab').textContent = L.mult; $('ballab').textContent = L.bal; if (!busy) $('winlab').textContent = L.good; $('bMenu').innerHTML = I.menu; $('bLog').innerHTML = I.log; $('bRep').innerHTML = `${L.replay} <b>✕</b>`; if (!busy) bal(wallet.bal); buttons(); }
function modal(html, on) { $('card').innerHTML = (on.x ? `<button class="cls" data-a="x" aria-label="${L.close}">✕</button>` : '') + html; $('card').scrollTop = 0; $('modal').hidden = false; for (const [k, f] of Object.entries(on)) $('card').querySelectorAll(`[data-a="${k}"]`).forEach((b) => { b.onclick = () => { unlock(); sfx.click(); f(b); }; }); }
let after = null, tab = false;   // after: who waits for the window to be closed; tab: the last opened list of wins
const shut = () => { $('modal').hidden = true; if (after) { const f = after; after = null; f(); } }, row = (...b) => `<div class="row">${b.map(([a, t, c, v]) => `<button data-a="${a}" class="${c || ''}" data-v="${v || ''}">${t}</button>`).join('')}</div>`;
function poor(cost, buy) {   // not enough coins: the game stops and asks, the bet is never changed by itself
  const less = [...BETS].reverse().find((b) => b * (buy ? BUY_COST : 1) <= wallet.bal); modal(`<h2>${L.poor}</h2><p>${(buy ? L.poorBuy : L.poorBet)(num(cost), num(wallet.bal))}</p><p>${L.poorText}</p>${row(['go', L.refill(num(START)), 'go'])}${row(...(less ? [['less', L.poorLess(num(less))]] : []), ['x', L.close])}`,
  { x: shut, less: () => { wallet.bet = less; save(); buttons(); shut(); }, go: () => { wallet.bal += START; save(); bal(wallet.bal); shut(); } });
}
// auto play: how many spins, how fast and when to stop by itself
const AUTO = { n: [10, 25, 50, 100, 250, 500, 1000, 1e9], win: [0, 10, 50, 100, 500], loss: [0, 20, 50, 100, 200] }; let ap = { n: 50, win: 0, loss: 0, bonus: 0 }, apFrom = 0;
try { const v = JSON.parse(store.get('slot-auto-2')); for (const k in AUTO) if (AUTO[k].includes(v[k])) ap[k] = v[k]; ap.bonus = v.bonus ? 1 : 0; } catch { /* the first time */ }
function autoplay() {
  const top = $('modal').hidden ? 0 : $('card').scrollTop, set = (k, l, name) => `<h3>${name}</h3><div class="chips">${l.map((v) => `<button data-a="${k}" data-v="${v}" class="${(k === 'speed' ? (ap.text ? 3 : turbo) : ap[k]) === v ? 'on' : ''}">${k === 'n' ? (v > 1e6 ? '∞' : num(v)) : k === 'speed' ? L.speeds[v] : k === 'bonus' ? (v ? L.yesStop : L.noStop) : !v ? L.never : k === 'win' ? '×' + v : num(v * wallet.bet)}</button>`).join('')}</div>`, on = { x: shut, speed: (b) => { const v = +b.dataset.v; ap.text = v === 3; if (v < 3) turbo = v; buttons(); autoplay(); }, go: () => { shut(); if (ap.text) { if (!busy) textPlay(ap.n); return; } auto = ap.n; apFrom = wallet.bal; buttons(); if (!busy) run('base'); } };
  for (const k of ['n', 'win', 'loss', 'bonus']) on[k] = (b) => { ap[k] = +b.dataset.v; store.set('slot-auto-2', JSON.stringify(ap)); autoplay(); };
  modal(`<h2>${L.autoAsk}</h2>${set('n', AUTO.n, L.autoN)}${set('speed', [0, 1, 2, 3], L.autoSpeed)}${ap.text ? `<p class="hint">${L.textHint}</p>` : ''}${set('bonus', [0, 1], L.autoBonus)}${set('win', AUTO.win, L.autoWin)}${set('loss', AUTO.loss, L.autoLoss)}<div class="stick">${row(['x', L.cancel], ['go', L.start, 'go'])}</div>`, on); $('card').scrollTop = top;
}
// text mode: no reels at all, every spin is one line. The rounds are the same as in the game and any win can be watched afterwards
async function textPlay(total) {
  const bet = wallet.bet, rows = []; let on = true, n = 0, paid = 0, top = 0, hits = 0, why = '', live = null; busy = true; $('vol').hidden = true;
  const list = () => rows.map((q) => (q.w ? `<button data-a="see" data-v="${q.n}"><i>${q.n}</i><b>×${num(q.w.p / 10)}</b><span>${num(q.w.p * bet / 10)}${q.w.f ? ' · ' + L.withBonus : ''}</span></button>` : `<div><i>${q.n}</i><b>-</b></div>`)).join('');
  const head = () => { const d = Math.round((paid - n * bet) * 100) / 100; return `<h2>${on ? L.textRun(num(n), total > 1e6 ? '∞' : num(total)) : L.textEnd(num(n))}</h2><div class="tot"><span>${L.textBet}<b>${num(n * bet)}</b></span><span>${L.textWon}<b>${num(paid)}</b></span><span>${L.textSum}<b>${d > 0 ? '+' : ''}${num(d)}</b></span><span>${L.textTop}<b>×${num(top / 10)}</b></span></div>${why ? `<p>${why}</p>` : ''}`; };
  modal(`<div class="head"></div><div class="lines"></div><div class="stick">${row(['stop', L.stop, 'go'])}</div>`, { x: () => { on = false; shut(); }, stop: () => { on = false; } });
  const box = $('card').querySelector('.head'), out = $('card').querySelector('.lines'), draw = () => { box.innerHTML = head(); out.innerHTML = list(); }; draw();
  while (on && n < total) {
    if (wallet.bal < bet) { why = L.textPoor; break; } const r = await getRound('base'); if (r.triggered && ap.bonus) { live = r; break; }   // the bonus is not spent on a line of text: it is played for real
    n++; const win = r.payout * bet / 10; wallet.bal = Math.round((wallet.bal - bet + win) * 100) / 100; save(); paid += win; top = Math.max(top, r.payout); const w = r.payout ? { s: r.seed, m: 'base', b: bet, p: r.payout, f: r.triggered ? 1 : 0, t: Date.now() } : null; if (w) { hits++; remember(w); }
    rows.unshift({ n, w }); if (rows.length > 200) rows.pop(); draw(); if (r.payout >= 100) sfx.win(3); else if (r.payout) sfx.count();
    if (ap.win && r.payout / 10 >= ap.win) { why = L.whyWin(num(r.payout / 10)); break; } if (ap.loss && n * bet - paid >= ap.loss * bet) { why = L.whyLoss(num(n * bet - paid)); break; } await new Promise((ok) => setTimeout(ok, r.payout >= 100 ? 420 : 110));
  }
  on = false; bal(wallet.bal); busy = false; buttons(); if ($('modal').hidden || !out.isConnected) return; if (live) { shut(); given = live; run('base'); return; }
  modal(`<div class="head">${head()}<p><small>${L.textTap}</small></p></div><div class="lines">${list()}</div><div class="stick">${row(why === L.textPoor ? ['fill', L.textFill] : ['more', L.textMore], ['x', L.close, 'go'])}</div>`, { x: shut, more: autoplay, fill: () => poor(bet), see: (b) => { const q = rows.find((x) => x.n === +b.dataset.v); shut(); if (!busy) run('base', q.w); } });
}
function autoStop(why) { auto = 0; pops.push({ x: 540, y: 470, s: L.autoOff, t: time, d: 1.9, size: 74 }, { x: 540, y: 560, s: why, t: time, d: 1.9, size: 50 }); buttons(); }
const stamp = (t) => new Date(t).toLocaleString(lang === 'ru' ? 'ru-RU' : 'en-GB', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
function repEnd(w, paid) {   // the end of a replay: the player chooses what comes next, the game does not come back by itself
  return new Promise((ok) => { let next = ''; const go = (k) => () => { next = k; shut(); }; after = () => ok(next); modal(`<h2>${L.repEnd}</h2><div class="sum"><b>×${num(w.p / 10)}</b><span>${L.win}: ${num(paid)}<br><small>${document.body.dataset.rep}</small></span></div><p>${L.repFree}</p>${row(['again', L.again], ...(w.t ? [['list', L.toList]] : []))}${row(['back', w.t ? L.toGame : L.playSelf, 'go'])}`, { again: go('again'), list: go('list'), back: go('') }); });
}
function history(best) { tab = best;   // the list of wins: a tap plays the round again
  const l = wins(best); modal(`<h2>${L.log}</h2><p>${l.length ? L.logText : L.logNone}</p>${row(['last', L.last, best ? '' : 'go'], ['best', L.best, best ? 'go' : ''])}<div class="log">${l.map((w, i) => `<div><button data-a="see" data-v="${i}"><b>×${num(w.p / 10)}</b><span>${num(w.p * w.b / 10)}${w.f ? ' · ' + L.withBonus : ''}<br><small>${stamp(w.t)} · ${L.bet} ${num(w.b)}</small></span><i>${I.play}</i></button><button data-a="link" data-v="${i}" aria-label="${L.share}">${I.link}</button></div>`).join('')}</div>${row(['x', L.close, 'go'])}`,
  { x: shut, last: () => history(false), best: () => history(true), see: (b) => { shut(); if (!busy) run(l[+b.dataset.v].m, l[+b.dataset.v]); }, link: async (b) => { const u = link(l[+b.dataset.v]); try { await navigator.clipboard.writeText(u); b.innerHTML = I.ok; } catch { window.prompt(L.share, u); } } });
}
function stopReplay() { if (!rep || quit) return; const push = () => hurry(true); quit = setInterval(push, 50); push(); }
function rules() {
  const b = wallet.bet, pay = (p) => `<b>${num(p * b / 10)}</b>`, tr = (a, v) => `<tr><td>${a}</td><td>${v}</td></tr>`;
  modal(`<h2>${TX.name}</h2><p>${L.r1}</p><h3>${L.paysT}: ${num(b)}</h3><div class="pay">${PAYS.map((p, i) => `<div><img src="${BASE}s${i}.webp${VER}" alt="">${TX.names[i]}<br>12+ ${pay(p[2])}<br>10-11 ${pay(p[1])}<br>8-9 ${pay(p[0])}</div>`).join('')}</div>
  <h3>${L.jarT}</h3><div class="pay">${theme.jars.map((j) => `<div><img src="${BASE}${j}.webp${VER}" alt=""></div>`).join('')}</div><p>${L.jar(TX)}</p><h3>${L.scT}</h3><p>${L.sc(TX, FREE, RETRIGGER, RETRIGGER_FROM)}</p><h3>${L.shT}</h3><p>${L.sh(SHELF_MAX, CRACKS_MAX)}</p><h3>${L.goT}</h3><p><img src="${BASE}s11.webp${VER}" alt="" style="width:64px;float:left;margin:0 10px 4px 0">${L.go(TX, GOLD_STEPS)}</p><h3 style="clear:both">${L.slT}</h3><p>${L.sl}</p><table>${Object.entries(SCATTER_PAY).map(([n, p]) => tr(`${n} × ${TX.scatterName}`, num(p * b / 10))).join('')}</table>
  <h3>${L.info}</h3><table>${tr(L.rtp, num(STATS.rtp) + '%')}${tr(L.rtpBuy, num(STATS.rtpBuy) + '%')}${tr(L.max, '×' + num(MAX_WIN / 10))}${tr(L.hit, L.one(num(STATS.hit)))}${tr(L.bon, L.one(num(STATS.bonus)))}</table><p>${L.keys}</p><p><small>${L.disc}${theme.credit ? '<br>' + theme.credit[lang] : ''}</small></p>${row(['music', `${L.music}: ${snd.music && snd.mus ? '✓' : '✕'}`], ['fx', `${L.effects}: ${snd.on && snd.fx ? '✓' : '✕'}`], ['lang', L.lang], ['x', L.close, 'go'])}`,
  { x: shut, music: () => { snd.music = !(snd.music && snd.mus); snd.mus ||= VOL.mus; apply(); prefs(); buttons(); rules(); $('card').scrollTop = 1e6; }, fx: () => { snd.on = !(snd.on && snd.fx); snd.fx ||= VOL.fx; apply(); prefs(); buttons(); rules(); $('card').scrollTop = 1e6; }, lang: () => { lang = lang === 'ru' ? 'en' : 'ru'; store.set('slot-lang', lang); words(); rules(); } });
}
// volume panel: both sliders behind the one sound button, stays open while the game goes on
const SW = { fx: 'on', mus: 'music' };
function volume() {
  const v = $('vol'); if (!v.hidden) { v.hidden = true; return; } sfx.click();
  v.innerHTML = [['mus', L.music], ['fx', L.effects], ...(theme.mrak ? [['light', L.light]] : [])].map(([k, t]) => `<div><button data-k="${k}" aria-label="${t}"></button><label><span>${t}</span><input type="range" min="0" max="100" step="5" data-k="${k}"></label><b></b></div>`).join('');
  const draw = () => { v.querySelectorAll('div').forEach((d) => { const b = d.querySelector('button'), r = d.querySelector('input'), k = r.dataset.k; if (k === 'light') { b.innerHTML = I.lamp; r.value = light; r.style.setProperty('--v', light + '%'); d.querySelector('b').textContent = light; return; } const on = snd[SW[k]] && snd[k] > 0; b.innerHTML = k === 'fx' ? (on ? I.on : I.off) : on ? I.note : I.noteOff; r.value = on ? snd[k] : 0; r.style.setProperty('--v', r.value + '%'); d.querySelector('b').textContent = r.value; }); apply(); prefs(); buttons(); };
  v.querySelectorAll('input').forEach((r) => { const k = r.dataset.k; if (k === 'light') { r.oninput = () => { light = +r.value; store.set('slot-light', light); draws(); draw(); }; r.onchange = () => r.blur(); return; } r.oninput = () => { unlock(); snd[k] = +r.value; snd[SW[k]] = snd[k] > 0; draw(); }; r.onchange = () => { r.blur(); if (k === 'fx') sfx.win(1); }; });
  v.querySelectorAll('button').forEach((b) => { const k = b.dataset.k; if (k === 'light') { b.onclick = () => { light = 50; store.set('slot-light', 50); draws(); draw(); sfx.click(); }; return; } b.onclick = () => { unlock(); const on = snd[SW[k]] && snd[k] > 0; snd[SW[k]] = !on; if (!on && !snd[k]) snd[k] = VOL[k]; draw(); sfx.click(); }; });
  v.hidden = false; const a = $('bSound').getBoundingClientRect(), w = v.offsetWidth; v.style.left = clamp(a.left + a.width / 2 - w / 2, 8, innerWidth - w - 8) + 'px'; v.style.top = a.bottom + 10 + 'px'; draw();
}
addEventListener('pointerdown', (e) => { if (!$('vol').hidden && !e.target.closest('#vol, #bSound')) $('vol').hidden = true; }, true); addEventListener('resize', () => { $('vol').hidden = true; });
const prefs = () => store.set('slot-snd', JSON.stringify({ ...snd, v: 2 })); try { const { v, ...s } = JSON.parse(store.get('slot-snd')) || {}; Object.assign(snd, s); if (!v && !snd.on) snd.music = false; /* the speaker used to mute everything */ } catch { /* first visit */ }
const click = (id, f) => { $(id).onclick = () => { unlock(); f(); }; }, step = (d) => { if (busy) return; wallet.bet = BETS[clamp(BETS.indexOf(wallet.bet) + d, 0, BETS.length - 1)]; save(); sfx.click(); buttons(); };
click('bSpin', () => { if (held) held = false; else run('base'); }); { const b = $('bSpin'); b.onpointerdown = (e) => { if (e.button) return; unlock(); try { b.setPointerCapture(e.pointerId); } catch { /* a synthetic event */ } press(); }; b.onpointerup = letGo; b.onpointercancel = () => { letGo(); held = false; }; b.oncontextmenu = (e) => e.preventDefault(); addEventListener('blur', letGo); document.addEventListener('visibilitychange', letGo); } click('bMenu', () => { sfx.click(); rules(); }); click('bSound', volume); click('bLog', () => { if (busy) return; sfx.click(); history(false); }); click('bRep', stopReplay); click('bTurbo', () => { turbo = (turbo + 1) % 3; sfx.click(); buttons(); }); click('bLook', () => { sfx.click(); look(); }); click('bMinus', () => step(-1)); click('bPlus', () => step(1));
click('bBuy', () => { if (busy) return; sfx.click(); modal(`<h2>${L.buyAsk(num(wallet.bet * BUY_COST))}</h2><p>${L.buyText(FREE[4])}</p>${row(['x', L.cancel], ['go', L.yes, 'go'])}`, { x: shut, go: () => { shut(); run('buy'); } }); });
click('bAuto', () => { sfx.click(); if (auto) { auto = 0; buttons(); return; } autoplay(); });
cv.onpointerdown = () => { unlock(); hurry(); }; $('modal').onclick = (e) => { if (e.target.id === 'modal') shut(); };
$('modal').addEventListener('click', (e) => { if (e.target === $('modal')) $('card').querySelector('.cls')?.click(); });   // a tap past the window closes it
addEventListener('keydown', (e) => { if (e.code === 'Escape') shut(); if (e.code === 'Space' && $('modal').hidden) { e.preventDefault(); if (!e.repeat) { unlock(); run('base'); press(); } } }); addEventListener('keyup', (e) => { if (e.code === 'Space') { letGo(); held = false; } if (e.code === 'Space' && $('modal').hidden) e.preventDefault(); });
async function look(id) { id = id || LOOKS[(LOOKS.indexOf(theme.id) + 1) % LOOKS.length]; await dress(id); store.set('slot-look', id); layout(); words(); }
layout(); words(); if (LOOKS.length > 1) setTimeout(() => LOOKS.forEach(load), 1500); if (wallet.bal < BETS[0]) poor(wallet.bet); requestAnimationFrame(tick); setTimeout(() => say('hello', 2600, 1), 500);
window.__slot = { run, wallet, get busy() { return busy; }, get shown() { return shown; }, get free() { return free; }, get tag() { return tag; }, get tease() { return tease; }, get banner() { return banner; }, get look() { return theme.id; }, setLook: look, winShow, aim, get now() { return time; }, get lord() { return lord; }, get grid() { return grid; } };
{ const w = linked(); if (w) modal(`<h2>${L.replay}</h2><p>${w.old ? L.replayOld : L.replayAsk(num(w.p / 10))}</p>${row(['x', w.old ? L.close : L.cancel], ...(w.old ? [] : [['see', L.watch, 'go']]))}`, { x: shut, see: () => { shut(); if (!busy) run(w.m, w); } }); }   // a link to somebody's win
