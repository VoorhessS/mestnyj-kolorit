// Бумажная ферма 0.15 онлайн (город) (мультяшный 3D-стиль; бумажный ван Гог — скин): комната на 6 фермеров, мир и экономика на сервере (server/), карта на 100 участков.
// Движок papercraft (MIT): harness.js, lib/. Стиль: vg.js. Одинаковые фигурки печатаются один раз (materials) и копируются.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { boxHouse } from 'papercraft/examples/built-ground.js';
import { createHarness } from './harness.js';
import { VG, flow, strokes, outline, groundStrokes, impasto, OPT } from './vg.js?v=0.15';
import { model3d, hero3d, house3d, KINDS as M3D_KINDS } from './toon3d.js?v=0.16';
import { CITY, TIER, WILD, ZONE, PLOT, SITE_PLOTS, HOUSE_Z, cityLayout, blockCenter } from './city.js?v=0.15';
import { buildCity } from './city3d.js?v=0.16';
import { ICON, icon } from './icons.js?v=0.15';
import { PAPER_HOOKS } from 'papercraft/lib/paperkit-3d.js';
import { INK, inkPaper, INK_LENS } from './ink.js';
if (INK) PAPER_HOOKS.push(inkPaper);   // пробник комикс-стиля ?ink=1
const M3D = OPT.m3d;   // объёмные 3D-фигурки вместо картонок

const D = P2.draw2;
const rng = P2.rng(5150);
// ---- 0. связь с сервером: город сезона нужен раньше, чем печатается земля ----
const QS = new URLSearchParams(location.search);
const API = QS.get('api') || 'https://paper-farm.17homosapiens.workers.dev/api/';
const ROOMQ = QS.get('room') === 'test' ? 'test' : '';   // ?room=test — проверочная комната, настоящую не трогает
// вход без паролей: телефон придумывает секретный токен и хранит его у себя
const LS = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
let TOKEN = LS.get('pf_token' + ROOMQ);
if (!TOKEN) { const A = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-'; TOKEN = Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => A[b & 63]).join(''); LS.set('pf_token' + ROOMQ, TOKEN); }
const BOOT = await (async () => { for (let k = 0; k < 3; k++) { try { const r = await fetch(API + 'state', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: TOKEN, ...(ROOMQ ? { room: ROOMQ } : {}) }) }); return await r.json(); } catch (e) { await new Promise((res) => setTimeout(res, 700 * (k + 1))); } } return null; })();
const SEED = BOOT?.view?.city?.seed || 1;
const LAYOUT = cityLayout(SEED);
// ---- 1. карта: город 7×7 кварталов; в 12 кварталах — места под фермы (8 участков: огород, пастбище, стройплощадка) ----
const PL = { w: PLOT.w, d: PLOT.d };
const PLOTS = [];
LAYOUT.sites.forEach((S, si) => { const [cx, cz] = blockCenter(S.bx, S.bz);
  SITE_PLOTS.forEach((P, k) => PLOTS.push({ i: PLOTS.length, site: si, k, zone: P.zone, x: cx + P.x, z: cz + P.z, owned: false, st: 'wild', fert: false, thirsty: false, crop: null, t: 0, hs: [], soil: null, work: null, pen: null })); });
// усадьба места: дом сзади участков, фасадом к полю; амбар справа, склад слева, погреб рядом с домом
const STEAD = LAYOUT.sites.map((S) => { const [cx, cz] = blockCenter(S.bx, S.bz); return { x: cx, z: cz + HOUSE_Z, cx, cz, ring: S.ring, out: [0, -1], side: [1, 0], yaw: 0 }; });
const HX = CITY.IX / 2, HZ = CITY.IZ / 2;
const BOUNDS = { x0: -3.5 * CITY.PX - 10, x1: 3.5 * CITY.PX + 10, z0: -3.5 * CITY.PZ - 10, z1: 3.5 * CITY.PZ + 10 };
const START = [0, 0];
const inPlot = (x, z, m = 0) => PLOTS.some((p) => Math.abs(x - p.x) < PL.w / 2 + m && Math.abs(z - p.z) < PL.d / 2 + m);

// «кино» для объёмного стиля: тёплый свет, синеватые тени, мягкая глубина резкости, виньетка, спокойные цвета
// мультик: чистые цвета, без размытия и тёмных краёв, тёмные линии по краям форм
const CINE = { saturation: 1.04, contrast: 1.06, tint: [1.02, 1.0, 0.97], greenDesat: 0, shadowTint: '#3a3a80', aoTint: '#3a3a70', haze: '#dcecf6', hazeStart: 120, hazeEnd: 260, hazeAmount: 0.25,
  focusBand: 0.95, ramp: 0.9, maxBlur: 1, vignette: 0.04, vignetteColor: '#1e1a34', edgeLine: 1, edgeLinePx: 1.6, edgeLineColor: '#2a2234' };
const TOON_LENS = { saturation: 1.12, contrast: 1.04, shadowTint: '#3a3a7a', aoTint: '#3a3a7a', haze: '#d8ecff', edgeLineColor: '#2a2440', focusBand: 0.9, ramp: 0.8, maxBlur: 2, hazeStart: 110, hazeEnd: 230, ...(OPT.toon === 4 ? { contrast: 1.1, saturation: 1.08 } : {}), ...(OPT.m3d ? CINE : {}) };
const H = createHarness({ ground: OPT.m3d ? '#79a84a' : OPT.toon ? '#6cc43e' : '#6f8f4a', view: { yaw: 34, pitch: 44, dist: 64, target: [14, 1.5, -10] }, bounds: BOUNDS,
  play: true, walkArea: { x0: BOUNDS.x0 + 4, x1: BOUNDS.x1 - 4, z0: BOUNDS.z0 + 4, z1: BOUNDS.z1 - 4 },
  light: OPT.m3d ? { key: '#ffdcae', fill: '#b4c4e4', leak: '#2a3470', shadowExtent: 60 } : { key: '#fff1d6', fill: '#d6e2f2', leak: '#2a3a7a', shadowExtent: 60 },
  lens: { greenDesat: 0, saturation: 1.04, contrast: 1.12, tint: [1.0, 1.0, 1.0], shadowTint: '#1a2460', aoTint: '#1f2a66', haze: '#bfd0e8', edgeLineColor: '#2a3570', focusBand: 0.62, ramp: 0.5, maxBlur: 7, hazeStart: 70, hazeEnd: 170, ...(OPT.toon ? TOON_LENS : {}), ...(INK ? INK_LENS : {}) } });

// ---- 2. печатная земля: асфальт и разметка, тротуары, дворы кварталов, на фермах — трава и заросли целины ----
const YARD = { market: '#d8c9a8', towers: '#bdb6a6', shops: '#c9c0ac', flats: '#8fbf5a', houses: '#86b84e', factory: '#a9a59a', farm: '#79a84a' };
H.printGround((ctx) => {
  const { g, X, Z, ppu } = ctx, B = H.bounds, gs = 1 / OPT.size;
  const rect = (x0, z0, x1, z1, c) => { g.fillStyle = c; g.fillRect(X(x0), Z(z0), (x1 - x0) * ppu, (z1 - z0) * ppu); };
  rect(B.x0, B.z0, B.x1, B.z1, '#79a84a');                                                   // за городом — поля
  rect(-3.5 * CITY.PX - 2, -3.5 * CITY.PZ - 2, 3.5 * CITY.PX + 2, 3.5 * CITY.PZ + 2, '#5f6672');   // асфальт
  g.fillStyle = 'rgba(255,255,255,0.75)';                                                   // пунктир посреди улиц
  for (let k = 0; k <= CITY.N; k++) { const x = (k - 3.5) * CITY.PX, z = (k - 3.5) * CITY.PZ;
    for (let t = -3.5 * CITY.PZ; t < 3.5 * CITY.PZ; t += 4) g.fillRect(X(x - 0.12), Z(t), 0.24 * ppu, 2 * ppu);
    for (let t = -3.5 * CITY.PX; t < 3.5 * CITY.PX; t += 4) g.fillRect(X(t), Z(z - 0.12), 2 * ppu, 0.24 * ppu); }
  for (const b of LAYOUT.blocks) { const [cx, cz] = blockCenter(b.bx, b.bz);
    rect(cx - HX - 1.6, cz - HZ - 1.6, cx + HX + 1.6, cz + HZ + 1.6, '#d6cfc0');           // тротуар
    rect(cx - HX, cz - HZ, cx + HX, cz + HZ, YARD[b.kind]);
    if (b.kind === 'market') { g.fillStyle = 'rgba(160,140,110,0.35)'; for (let x = cx - HX; x < cx + HX; x += 2) for (let z = cz - HZ + ((x - cx) % 4 ? 0 : 1); z < cz + HZ; z += 2) g.fillRect(X(x), Z(z), ppu * 0.95, ppu * 0.95); }
    if (b.kind === 'farm') {   // зоны фермы: тропинки между участками, пастбище светлее, стройплощадка — гравий
      rect(cx - 19, cz - 1.4, cx - 0.1, cz + 6.6, '#8cbc58'); rect(cx + 0.1, cz - 1.4, cx + 19, cz + 6.6, '#bba984');   // пастбище и стройплощадка
      rect(cx - 19, cz - 10.4, cx + 19, cz - 1.4, '#c9b48a');                                                          // двор усадьбы
      rect(cx - 19, cz + 6.6, cx + 19, cz + 7.4, '#d8c890'); rect(cx - 0.5, cz + 7.4, cx + 0.5, cz + HZ, '#d8c890'); rect(cx - 1.4, cz + 13.8, cx + 1.4, cz + HZ, '#d8c890');   // дорожки от ворот
      g.fillStyle = '#4f8fc8'; g.beginPath(); g.ellipse(X(cx - 17.4), Z(cz - 13.3), 4.4 * ppu, 2.7 * ppu, 0, 0, 7); g.fill();   // пруд
      g.strokeStyle = '#d8c890'; g.lineWidth = 0.5 * ppu; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(X(cx - 18.4), Z(cz - 14), 1.6 * ppu, 0.6 * ppu, 0, 0, 7); g.fill(); }
  }
  // целина на участках: густые заросли (расчистил — сверху ляжет карточка почвы)
  for (const p of PLOTS) groundStrokes(ctx, { x0: p.x - PL.w / 2, x1: p.x + PL.w / 2, z0: p.z - PL.d / 2, z1: p.z + PL.d / 2, colors: [VG.olive, VG.sap, VG.emerald, '#5a6a24', VG.viridian, VG.ochre], flow: flow.flame(0.8), len: 0.45 * gs, width: 0.15 * gs, density: 1.5, curl: 0.4 });
  // за городом — трава мазками
  groundStrokes(ctx, { x0: B.x0, x1: B.x1, z0: B.z0, z1: B.z1, inside: (x, z) => Math.abs(x) > 3.5 * CITY.PX + 2 || Math.abs(z) > 3.5 * CITY.PZ + 2, colors: [VG.sap, VG.olive, VG.emerald, VG.mint], flow: flow.swirls([[0, 0, 40, 1]]), len: 0.6 * gs, width: 0.17 * gs, density: 0.6, curl: 0.9 });
}, { ppu: 7 });

// ---- 3. фигурки (мазками) ----
const card = (draw, w, h, name) => P2.fromDrawing(draw, { w, h, name });
const SH = {
  cypress: card((g) => { const N = 30, pts = []; for (let i = 0; i <= N; i++) { const t = i / N, w = 1.35 * (1 - t) ** 0.75 * Math.min(1, 0.55 + t * 3); pts.push([-w / 2 + 0.12 * Math.sin(t * 9) + 0.25 * t * t, t * 6.2]); }
    for (let i = N; i >= 0; i--) { const t = i / N, w = 1.35 * (1 - t) ** 0.75 * Math.min(1, 0.55 + t * 3); pts.push([w / 2 + 0.12 * Math.sin(t * 9 + 1) + 0.25 * t * t, t * 6.2]); } D.poly(g, pts); }, 1.8, 6.4, 'cypress'),
  tree: card((g) => { D.rect(g, -0.2, 0, 0.4, 1.8); D.ell(g, 0, 2.9, 1.55, 1.25); D.ell(g, -1.0, 2.4, 0.85, 0.7); D.ell(g, 1.05, 2.5, 0.85, 0.75); D.ell(g, 0.2, 3.7, 0.9, 0.6); }, 3.8, 4.5, 'vgtree'),
  bush: card((g) => { D.ell(g, 0, 0.55, 1.3, 0.62); D.ell(g, -0.7, 0.45, 0.6, 0.45); D.ell(g, 0.75, 0.5, 0.6, 0.5); D.rect(g, -1.4, 0, 2.8, 0.4); }, 3, 1.3, 'vgbush'),
  hay: card((g) => { D.ell(g, 0, 0.05, 1.6, 1.75); D.rect(g, -1.6, 0, 3.2, 0.1); }, 3.4, 1.9, 'hay'),
  house: card((g) => { D.rect(g, -1.6, 0, 3.2, 2.1); D.poly(g, [[-1.95, 2.0], [0, 3.7], [1.95, 2.0]]); D.rect(g, 0.75, 2.6, 0.38, 1.0); }, 4, 3.8, 'vghouse'),
  sunflowers: card((g) => { for (const [x, h] of [[-1.1, 2.0], [-0.35, 2.6], [0.4, 2.2], [1.1, 2.8]]) { D.rect(g, x - 0.06, 0, 0.12, h); D.ell(g, x, h, 0.42, 0.42); D.ell(g, x + 0.18, h * 0.5, 0.22, 0.1, 0.5); } D.rect(g, -1.3, 0, 2.6, 0.2); }, 3.2, 3.4, 'sunflowers'),
  weeds: card((g) => { D.ell(g, 0, 0.35, 1.25, 0.55); D.rect(g, -1.25, 0, 2.5, 0.35); for (const [x, h, a] of [[-0.9, 1.2, -0.35], [-0.5, 1.6, -0.12], [-0.1, 1.35, 0.05], [0.3, 1.75, 0.15], [0.75, 1.3, 0.35]]) D.poly(g, [[x - 0.22, 0.4], [x + 0.22, 0.4], [x + Math.sin(a) * h + 0.05, h], [x + Math.sin(a) * h - 0.05, h]]); }, 3, 2.0, 'weeds'),
  sprout: card((g) => { for (const [x, a] of [[-0.18, -0.6], [0, 0], [0.18, 0.6]]) { g.save(); g.translate(x, 0.05); g.rotate(-a); D.ell(g, 0, 0.32, 0.11, 0.32); g.restore(); } D.rect(g, -0.3, 0, 0.6, 0.1); }, 0.9, 0.8, 'sprout'),
  carrot: card((g) => { D.poly(g, [[-0.5, 0], [0.5, 0], [0.38, 0.55], [-0.38, 0.55]]); for (const dx of [-0.32, 0, 0.32]) D.ell(g, dx, 1.05, 0.2, 0.55); }, 1.3, 1.65, 'carrot'),
  lettuce: card((g) => { D.ell(g, 0, 0.42, 0.75, 0.42); D.ell(g, -0.5, 0.3, 0.4, 0.3); D.ell(g, 0.5, 0.3, 0.4, 0.3); D.rect(g, -0.8, 0, 1.6, 0.2); }, 1.7, 0.9, 'lettuce'),
  onion: card((g) => { D.ell(g, 0, 0.35, 0.42, 0.36); for (const a of [-0.25, 0, 0.25]) { g.save(); g.translate(0, 0.6); g.rotate(-a); D.rect(g, -0.06, 0, 0.12, 0.9); g.restore(); } D.rect(g, -0.45, 0, 0.9, 0.12); }, 1.1, 1.6, 'onion'),
  potato: card((g) => { D.ell(g, 0, 0.55, 0.85, 0.55); D.ell(g, -0.45, 0.85, 0.35, 0.3); D.ell(g, 0.45, 0.85, 0.35, 0.3); D.rect(g, -0.85, 0, 1.7, 0.3); }, 1.9, 1.3, 'potato'),
  cucumber: card((g) => { D.ell(g, 0, 0.6, 0.95, 0.6); D.rect(g, -0.06, 0, 0.12, 1.4); D.rect(g, -0.9, 0, 1.8, 0.3); }, 2.1, 1.4, 'cucumber'),
  tomato: card((g) => { D.rect(g, -0.05, 0, 0.1, 1.7); D.ell(g, 0, 1.0, 0.75, 0.65); D.rect(g, -0.75, 0, 1.5, 0.15); }, 1.7, 1.8, 'tomato'),
  pepper: card((g) => { D.rect(g, -0.05, 0, 0.1, 1.4); D.ell(g, 0, 0.85, 0.7, 0.6); D.rect(g, -0.7, 0, 1.4, 0.15); }, 1.6, 1.6, 'pepper'),
  strawberry: card((g) => { D.ell(g, 0, 0.3, 0.8, 0.32); D.ell(g, -0.35, 0.45, 0.35, 0.28); D.ell(g, 0.35, 0.45, 0.35, 0.28); D.rect(g, -0.85, 0, 1.7, 0.15); }, 1.8, 0.8, 'strawberry'),
  corn: card((g) => { D.rect(g, -0.08, 0, 0.16, 2.3); D.ell(g, 0.22, 1.3, 0.16, 0.38); for (const a of [-0.6, 0.6, -0.4, 0.4]) { g.save(); g.translate(0, 0.5 + Math.abs(a)); g.rotate(-a * 1.6); D.ell(g, 0, 0.45, 0.1, 0.5); g.restore(); } D.rect(g, -0.4, 0, 0.8, 0.1); }, 1.6, 2.5, 'corn'),
  crow: card((g) => { D.poly(g, [[-0.9, 0.35], [-0.2, 0.75], [0.25, 1.35], [0.45, 0.8], [0.95, 0.7], [0.55, 0.4], [0.2, 0.0], [-0.3, 0.1]]); D.poly(g, [[-0.95, 0.62], [-1.35, 0.52], [-0.95, 0.45]]); }, 2.4, 1.5, 'crow'),
};
Object.assign(SH, Object.fromEntries([...Array(6).keys()].map((k) => ['flag' + k, card((g) => { D.rect(g, -0.06, 0, 0.12, 3.0); D.poly(g, [[0.06, 3.0], [1.5, 2.65], [0.06, 2.25]]); }, 1.7, 3.1, 'flag')])));
SH.flagS = card((g) => { D.rect(g, -0.08, 0, 0.16, 4.6); D.rect(g, 0.08, 3.3, 2.2, 1.3); }, 2.5, 4.7, 'flagS');
Object.assign(SH, {
  fence: card((g) => { for (const x of [-1.6, -0.55, 0.55, 1.6]) D.rect(g, x - 0.1, 0, 0.2, 1.15); D.rect(g, -1.7, 0.35, 3.4, 0.16); D.rect(g, -1.7, 0.78, 3.4, 0.16); }, 3.6, 1.3, 'fence'),
  chicken: card((g) => { D.ell(g, 0, 0.55, 0.5, 0.38); D.ell(g, 0.42, 0.95, 0.2, 0.22); D.poly(g, [[0.6, 0.98], [0.78, 0.92], [0.6, 0.86]]); D.poly(g, [[-0.42, 0.6], [-0.7, 0.95], [-0.5, 0.5]]); D.rect(g, -0.06, 0, 0.05, 0.25); D.rect(g, 0.12, 0, 0.05, 0.25); D.rect(g, -0.2, 0.15, 0.5, 0.15); }, 1.7, 1.3, 'chicken'),
  cow: card((g) => { D.rect(g, -1.0, 0.75, 2.0, 0.95, 0.35); D.rect(g, 0.9, 1.25, 0.6, 0.55, 0.2); D.poly(g, [[1.2, 1.8], [1.1, 2.0], [1.3, 1.85]]); for (const x of [-0.85, -0.45, 0.45, 0.8]) D.rect(g, x - 0.1, 0, 0.2, 0.9); D.poly(g, [[-1.0, 1.5], [-1.25, 0.9], [-1.15, 0.9], [-0.95, 1.4]]); }, 3.0, 2.1, 'cow'),
  sheep: card((g) => { D.ell(g, 0, 0.95, 0.85, 0.55); for (const [x, y] of [[-0.55, 1.2], [0, 1.35], [0.5, 1.2], [-0.6, 0.75], [0.55, 0.75]]) D.ell(g, x, y, 0.32, 0.3); D.ell(g, 0.85, 1.15, 0.24, 0.2); for (const x of [-0.5, -0.2, 0.25, 0.5]) D.rect(g, x - 0.06, 0, 0.12, 0.6); }, 2.2, 1.8, 'sheep'),
  worker: card((g) => { D.rect(g, -0.28, 0, 0.22, 0.75); D.rect(g, 0.06, 0, 0.22, 0.75); D.rect(g, -0.36, 0.7, 0.72, 0.75, 0.15); D.ell(g, 0, 1.68, 0.27, 0.27); D.rect(g, -0.45, 1.88, 0.9, 0.08); D.rect(g, -0.22, 1.9, 0.44, 0.25); }, 1.1, 2.2, 'worker'),
  rock: card((g) => { D.ell(g, -0.6, 0.45, 0.7, 0.45); D.ell(g, 0.5, 0.55, 0.75, 0.55); D.ell(g, 0, 0.3, 0.6, 0.3); D.rect(g, -1.3, 0, 2.6, 0.3); }, 2.8, 1.2, 'rock'),
  trough: card((g) => { D.poly(g, [[-1.0, 0.15], [1.0, 0.15], [1.2, 0.7], [-1.2, 0.7]]); D.rect(g, -0.9, 0, 0.15, 0.2); D.rect(g, 0.75, 0, 0.15, 0.2); }, 2.6, 0.8, 'trough'),
});
const PAINT = {
  cypress: (P) => { P.fill(VG.cypress); strokes(P, { colors: [VG.viridian, VG.cypress, VG.emerald, '#2c5a3a', VG.ultra], flow: flow.flame(1), len: 0.42, width: 0.11, density: 1.4 }); outline(P); },
  tree: (P) => { P.fill(VG.sap);
    strokes(P, { colors: [VG.umber, '#3a2414', VG.rust], flow: flow.flame(0.5), region: { y1: 2.0 }, len: 0.35, width: 0.09, inside: (x) => Math.abs(x) < 0.25 });
    strokes(P, { colors: [VG.emerald, VG.sap, VG.olive, VG.mint, VG.lemon, VG.viridian], flow: flow.swirls([[0, 2.9, 1, 1], [-1.0, 2.4, 0.7, -1], [1.05, 2.5, 0.7, -1], [0.2, 3.7, 0.6, 1]]), region: { y0: 1.4 }, len: 0.4, width: 0.11, density: 1.3, curl: 0.9 }); outline(P); },
  bush: (P) => { P.fill(VG.emerald); strokes(P, { colors: [VG.emerald, VG.sap, VG.mint, VG.viridian, VG.lemon], flow: flow.swirls([[0, 0.5, 1, 1], [-0.8, 0.4, 0.6, -1], [0.8, 0.4, 0.6, -1]]), len: 0.32, width: 0.1, density: 1.3, curl: 0.9 }); outline(P); },
  hay: (P) => { P.fill(VG.ochre); strokes(P, { colors: [VG.chrome, VG.lemon, VG.ochre, VG.orange, VG.cream], flow: (x, y) => Math.atan2(-x, 1.6) * 0.8 + 0.2 * Math.sin(y * 4), len: 0.42, width: 0.1, density: 1.5 }); outline(P, VG.umber); },
  house: (P) => { P.fill(VG.cream);
    strokes(P, { colors: [VG.cream, VG.white, VG.lemon, '#e9d39a'], flow: flow.wave(2, 0.5), region: { y1: 2.1 }, len: 0.35, width: 0.1, density: 1.3 });
    strokes(P, { colors: [VG.rust, VG.orange, '#8a3a1e', VG.ochre], flow: (x) => (x < 0 ? 0.7 : -0.7), region: { y0: 2.0 }, len: 0.4, width: 0.11, density: 1.4, inside: (x, y) => y > 2.05 && y < 3.7 - Math.abs(x) * 0.87 || (x > 0.7 && x < 1.16 && y > 2.55) });
    P.layer((g) => { D.rect(g, -0.32, 0, 0.64, 1.25); }, VG.cobalt, { depth: 0.8 });
    P.layer((g) => { for (const x of [-1.15, 0.55]) D.rect(g, x, 1.0, 0.6, 0.6); }, VG.lemon, { depth: 0.6 });
    P.layer((g) => { for (const x of [-1.15, 0.55]) { D.rect(g, x - 0.22, 0.95, 0.2, 0.7); D.rect(g, x + 0.62, 0.95, 0.2, 0.7); } }, VG.cobalt, { depth: 0.7 });
    outline(P); },
  sunflowers: (P) => { P.fill(VG.sap);
    strokes(P, { colors: [VG.sap, VG.emerald, VG.olive], flow: flow.flame(0.4), len: 0.3, width: 0.08 });
    P.layer((g) => { for (const [x, h] of [[-1.1, 2.0], [-0.35, 2.6], [0.4, 2.2], [1.1, 2.8]]) for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; g.save(); g.translate(x + Math.cos(a) * 0.27, h + Math.sin(a) * 0.27); g.rotate(a); D.ell(g, 0, 0, 0.17, 0.065); g.restore(); } }, VG.chrome, { depth: 0.5 });
    P.layer((g) => { for (const [x, h] of [[-1.1, 2.0], [-0.35, 2.6], [0.4, 2.2], [1.1, 2.8]]) D.ell(g, x, h, 0.17, 0.17); }, VG.umber, { depth: 0.7 });
    P.marks('dot', { color: VG.orange, alpha: 0.6, size: 0.03 }); outline(P, VG.cypress); },
  weeds: (P) => { P.fill(VG.sap); strokes(P, { colors: [VG.olive, VG.ochre, VG.sap, VG.lemon, VG.emerald, VG.mint], flow: flow.flame(0.8), len: 0.3, width: 0.08, density: 1.5 }); outline(P, '#3a4a1a'); },
  sprout: (P) => { P.fill(VG.mint); strokes(P, { colors: [VG.mint, VG.lemon, '#c8e89a', VG.sap], flow: flow.flame(2), len: 0.16, width: 0.05, density: 1.6 }); outline(P, '#2f6a2a'); },
  carrot: (P) => { P.fill(VG.sap); strokes(P, { colors: [VG.sap, VG.emerald, VG.mint], flow: flow.flame(2), region: { y0: 0.5 }, len: 0.2, width: 0.06, density: 1.5 });
    strokes(P, { colors: [VG.orange, '#f08a2a', VG.rust, VG.chrome], flow: flow.slope(0.15), region: { y1: 0.58 }, len: 0.22, width: 0.07, density: 1.8, inside: (x, y) => y < 0.56 }); outline(P); },
  lettuce: (P) => { P.fill(VG.mint); strokes(P, { colors: [VG.mint, '#c8e89a', VG.sap, VG.lemon], flow: flow.swirls([[0, 0.42, 0.8, 1], [-0.5, 0.3, 0.4, -1], [0.5, 0.3, 0.4, -1]]), len: 0.18, width: 0.06, density: 1.6, curl: 1 }); outline(P, '#2f6a2a'); },
  onion: (P) => { P.fill(VG.sap); strokes(P, { colors: [VG.sap, VG.emerald, VG.mint], flow: flow.flame(2), region: { y0: 0.6 }, len: 0.2, width: 0.06, density: 1.5 });
    strokes(P, { colors: ['#e8c890', VG.cream, VG.ochre, '#d8a860'], flow: flow.flame(1), region: { y1: 0.72 }, len: 0.16, width: 0.06, density: 1.8, inside: (x, y) => y < 0.7 }); outline(P); },
  potato: (P) => { P.fill(VG.emerald); strokes(P, { colors: [VG.emerald, VG.sap, VG.mint, VG.olive], flow: flow.swirls([[0, 0.6, 0.8, 1], [-0.45, 0.85, 0.3, -1], [0.45, 0.85, 0.3, -1]]), len: 0.2, width: 0.07, density: 1.6, curl: 1 });
    P.marks('dot', { color: VG.white, alpha: 0.7, size: 0.04 }); outline(P); },
  cucumber: (P) => { P.fill(VG.sap); strokes(P, { colors: [VG.sap, VG.emerald, VG.mint, VG.olive], flow: flow.wave(2, 0.5), len: 0.2, width: 0.07, density: 1.6 });
    P.layer((g) => { for (const x of [-0.5, 0.1, 0.55]) D.ell(g, x, 0.35, 0.09, 0.28); }, VG.viridian, { depth: 0.6 }); P.layer((g) => { for (const x of [-0.25, 0.4]) D.ell(g, x, 0.95, 0.09, 0.09); }, VG.chrome, { depth: 0.5 }); outline(P); },
  tomato: (P) => { P.fill(VG.sap); strokes(P, { colors: [VG.sap, VG.emerald, VG.olive], flow: flow.flame(1), len: 0.2, width: 0.07, density: 1.5 });
    P.layer((g) => { for (const [x, y] of [[-0.35, 0.8], [0.3, 1.15], [0.1, 0.55], [-0.2, 1.4]]) D.ell(g, x, y, 0.2, 0.18); }, '#d8402e', { depth: 0.7 }); outline(P); },
  pepper: (P) => { P.fill(VG.sap); strokes(P, { colors: [VG.sap, VG.emerald, VG.olive], flow: flow.flame(1), len: 0.2, width: 0.07, density: 1.5 });
    P.layer((g) => { for (const [x, y] of [[-0.3, 0.6], [0.3, 0.9]]) D.ell(g, x, y, 0.16, 0.3); }, VG.rust, { depth: 0.7 }); P.layer((g) => { D.ell(g, 0, 0.5, 0.15, 0.28); }, VG.chrome, { depth: 0.7 }); outline(P); },
  strawberry: (P) => { P.fill(VG.emerald); strokes(P, { colors: [VG.emerald, VG.sap, VG.mint], flow: flow.swirls([[0, 0.35, 0.7, 1]]), len: 0.16, width: 0.06, density: 1.6, curl: 1 });
    P.layer((g) => { for (const x of [-0.5, 0, 0.5]) D.ell(g, x, 0.2, 0.15, 0.17); }, '#d83a4a', { depth: 0.7 }); P.layer((g) => { for (const x of [-0.3, 0.25]) D.ell(g, x, 0.55, 0.08, 0.08); }, VG.white, { depth: 0.5 }); outline(P); },
  corn: (P) => { P.fill(VG.sap); strokes(P, { colors: [VG.sap, VG.emerald, VG.olive, VG.mint], flow: flow.flame(2), len: 0.22, width: 0.06, density: 1.5 });
    P.layer((g) => { D.ell(g, 0.22, 1.3, 0.14, 0.34); }, VG.chrome, { depth: 0.7 }); outline(P); },
  crow: (P) => { P.fill(VG.ink); strokes(P, { colors: [VG.ink, VG.night, '#2a2a3a', VG.violet, VG.ultra], flow: flow.slope(0.5), len: 0.22, width: 0.07, density: 1.6 });
    P.layer((g) => { D.poly(g, [[-0.95, 0.62], [-1.35, 0.52], [-0.95, 0.45]]); }, VG.chrome, { depth: 0.5 });
    P.layer((g) => { D.ell(g, -0.55, 0.75, 0.09, 0.09); }, VG.lemon, { depth: 0.5 }); outline(P, '#0c0f2a'); },
};
for (let k = 0; k < 6; k++) PAINT['flag' + k] = (P) => { P.fill(SEAT_COLORS[k]); strokes(P, { colors: [SEAT_COLORS[k], VG.white, SEAT_COLORS[k]], flow: flow.wave(2, 0.5), len: 0.2, width: 0.06, density: 1.2 });
  P.layer((g) => { D.rect(g, -0.06, 0, 0.12, 3.0); }, VG.umber, { depth: 0.9 }); outline(P); };
PAINT.flagS = (P) => { P.fill(VG.lemon); strokes(P, { colors: [VG.lemon, VG.chrome, VG.cream], flow: flow.wave(2, 0.5), len: 0.2, width: 0.07, density: 1.3 });
  P.layer((g) => { D.rect(g, -0.08, 0, 0.16, 4.6); }, VG.umber, { depth: 0.9 }); P.layer((g) => { D.ell(g, 1.19, 3.95, 0.38, 0.38); }, VG.rust, { depth: 0.6 }); outline(P); };
Object.assign(PAINT, {
  fence: (P) => { P.fill(VG.ochre); strokes(P, { colors: [VG.ochre, VG.umber, '#a8844a', VG.cream], flow: (x, y) => (Math.abs(((x + 1.7) % 1.05) - 0.5) > 0.38 ? Math.PI / 2 : 0), len: 0.22, width: 0.07, density: 1.6 }); outline(P, VG.umber); },
  chicken: (P) => { P.fill(VG.white); strokes(P, { colors: [VG.white, VG.cream, VG.chrome, VG.white, VG.orange], flow: flow.swirls([[0, 0.55, 1, 1]]), len: 0.14, width: 0.05, density: 1.6, curl: 0.8 });
    P.layer((g) => { D.ell(g, 0.45, 1.16, 0.08, 0.1); D.ell(g, 0.38, 1.18, 0.07, 0.08); }, '#d23a2a', { depth: 0.4 }); P.layer((g) => { D.poly(g, [[0.6, 0.98], [0.78, 0.92], [0.6, 0.86]]); D.rect(g, -0.06, 0, 0.05, 0.25); D.rect(g, 0.12, 0, 0.05, 0.25); }, VG.orange, { depth: 0.3 });
    P.layer((g) => { D.ell(g, 0.48, 0.98, 0.04, 0.04); }, VG.ink, { depth: 0.2 }); outline(P, VG.umber); },
  cow: (P) => { P.fill(VG.cream); strokes(P, { colors: [VG.cream, VG.white, '#e9d39a', VG.ice], flow: flow.wave(2, 0.6), len: 0.22, width: 0.07, density: 1.5 });
    P.layer((g) => { D.ell(g, -0.45, 1.3, 0.35, 0.25); D.ell(g, 0.3, 1.05, 0.3, 0.2); D.ell(g, 1.15, 1.6, 0.18, 0.15); }, VG.ink, { depth: 0.5 }); P.layer((g) => { D.ell(g, 1.35, 1.35, 0.17, 0.12); }, '#e8a0a0', { depth: 0.4 });
    P.layer((g) => { D.ell(g, 1.12, 1.52, 0.05, 0.05); }, VG.ink, { depth: 0.2 }); outline(P); },
  sheep: (P) => { P.fill(VG.white); strokes(P, { colors: [VG.white, VG.cream, VG.ice, VG.lilac], flow: flow.swirls([[-0.55, 1.2, 0.4, 1], [0, 1.35, 0.4, -1], [0.5, 1.2, 0.4, 1], [-0.6, 0.75, 0.4, -1], [0.55, 0.75, 0.4, 1]]), len: 0.16, width: 0.06, density: 1.8, curl: 1 });
    P.layer((g) => { D.ell(g, 0.85, 1.15, 0.24, 0.2); for (const x of [-0.5, -0.2, 0.25, 0.5]) D.rect(g, x - 0.06, 0, 0.12, 0.6); }, '#2a2a3a', { depth: 0.4 }); outline(P, VG.ink); },
  worker: (P) => { P.fill('#4a9a3a'); strokes(P, { colors: ['#4a9a3a', '#3a8a2a', VG.sap], flow: flow.slope(1.5), len: 0.14, width: 0.05, density: 1.4 });
    P.layer((g) => { D.ell(g, 0, 1.68, 0.27, 0.27); }, '#f6d2b0', { depth: 0.5 }); P.layer((g) => { D.rect(g, -0.45, 1.88, 0.9, 0.08); D.rect(g, -0.22, 1.9, 0.44, 0.25); }, VG.chrome, { depth: 0.6 }); outline(P); },
  rock: (P) => { P.fill('#9a96a0'); strokes(P, { colors: ['#8a8692', '#b0aca8', '#7a7682', VG.cream], flow: flow.wave(2, 0.6), len: 0.22, width: 0.07, density: 1.5 }); outline(P, '#3a3840'); },
  trough: (P) => { P.fill(VG.umber); strokes(P, { colors: [VG.umber, VG.ochre, '#7a5a34'], flow: flow.slope(0), len: 0.25, width: 0.07 }); P.layer((g) => { D.poly(g, [[-1.05, 0.55], [1.05, 0.55], [1.15, 0.68], [-1.15, 0.68]]); }, VG.chrome, { depth: 0.3 }); outline(P); },
});
// одна печать на вид (и вариант) — дальше копии с теми же материалами
const FACE = 34 * Math.PI / 180;
const MATS = {};
const piece = (k, x, z, o = {}) => {
  if (M3D && M3D_KINDS.has(k)) return H.popup(null, null, { x, z, ...o, node: model3d(k, o.v || 0), height: SH[k] ? P2.bbox(SH[k]).h : 0.6, self: true, sight: false, yaw: o.abs ? o.yaw : FACE + (o.yaw || 0) });
  const key = k + (o.v || 0), m = MATS[key];
  const h = H.popup(SH[k], m ? null : PAINT[k], { x, z, effects: 1, ...o, yaw: o.abs ? o.yaw : FACE + (o.yaw || 0), materials: m || null });
  if (!m) MATS[key] = h.pivot.children[0].material;
  return h;
};

// ---- 4. фермер: модель движка, перекрашенная мазками ----
const vgPaint = (paint) => (P) => { paint(P); impasto(P, { len: 0.13, width: 0.035, density: 1.4 }); };
const popup = (pts, paint, o = {}) => H.popup(pts, paint, o);
const heroDoll = () => {
  const g = new H.THREE.Group(), body = new H.THREE.Group(); g.add(body);
  const PROFILE = -Math.PI / 2;                                       // a profile card: its +x points forward (+z)
  const T = 0.05, GAP = 0.03, SIDE = 0.01;                            // card thickness; air between layers; beside each other
  const card = ([pts, paint], seed, { x = 0, y = 0, z = 0, ry = 0, parent = body, back = 'mirror', name = '', cut = null } = {}) => {
    const m = makeCard(pts, { paint: vgPaint(paint), paper: H.paper, thickness: T, edgeWidth: 0.04, pxPerUnit: 64, seed, back: typeof back === 'function' ? vgPaint(back) : back, folds: [], geomPts: cut });
    m.position.set(x, y, z); m.rotation.y = ry; m.name = name; parent.add(m); return m;   // named: clips() reports by name
  };
  const ext = ([pts]) => pts.reduce((e, [x, y]) => ({ x0: Math.min(e.x0, x), x1: Math.max(e.x1, x), y0: Math.min(e.y0, y), y1: Math.max(e.y1, y) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
  // a profile card's z so its front edge (its outline's +x, which faces forward) stays a gap behind a front card at z0
  const behind = (piece, z0) => z0 - T / 2 - GAP - ext(piece).x1;
  const band = (pts, lo, hi, k = 1) => [[lo, 1], [hi, -1]].reduce((poly, [v, s]) => {   // keep lo <= y (k 0: x) <= hi
    const out = [], ok = (p) => s * (p[k] - v) >= 0;
    poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if (ok(a)) out.push(a); if (ok(a) !== ok(b)) { const t = (v - a[k]) / (b[k] - a[k]); out.push(k ? [a[0] + (b[0] - a[0]) * t, v] : [v, a[1] + (b[1] - a[1]) * t]); } });
    return out;
  }, pts);
  const plain = (c) => (P) => { P.gradient(P2.shade(c, 0.08), P2.shade(c, -0.1), 0.5); P.felt(); P.innerShade(P2.shade(c, -0.5), { alpha: 0.25, blurPx: 8 }); };
  const jacket = '#2f6f8a', jacketSide = '#2a6178', collar = '#efe2c4', hat = '#d9a33a', trousers = '#3c5a3a', skin = '#f1d9b8', hair = '#9a5a2a';
  // the layers, front to back: hat (z 0.16), face (0.08), jacket and arms (0), legs (-0.16); the profiles behind them
  const Z = { hat: 0.16, face: 0.08, jacket: 0, legs: -0.16 };
  // the torso: the jacket front (collar, buttons, a pocket) with its side (a seam, a side pocket) behind it; a plain back
  const jacketFront = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(jacket); D.rect(gg, -0.38, 0, 0.76, 1.28, 0.22);
    gg.fillStyle = ink(collar); D.poly(gg, [[-0.26, 1.28], [0.26, 1.28], [0.1, 1.08], [-0.1, 1.08]]);
    gg.fillStyle = ink('#245a72', 'print'); D.rect(gg, -0.3, 0.18, 0.2, 0.2, 0.04); D.rect(gg, -0.38, 0.62, 0.76, 0.04);
    gg.fillStyle = ink('#e8c25a', 'print'); D.ell(gg, 0.04, 0.95, 0.035, 0.035); D.ell(gg, 0.04, 0.75, 0.035, 0.035); D.ell(gg, 0.04, 0.45, 0.035, 0.035);
  }, { w: 0.85, h: 1.3, name: 'jacket' });
  const jacketY = 0.78, jx = ext(jacketFront), jacketTop = jacketY + jx.y1;
  card(jacketFront, 301, { y: jacketY, z: Z.jacket, back: plain(P2.shade(jacket, -0.06)), name: 'jacket' });
  const jacketSidePiece = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(jacketSide); D.rect(gg, -0.24, 0, 0.48, 1.24, 0.18);
    gg.fillStyle = ink('#1f5064', 'print'); D.rect(gg, -0.02, 0.05, 0.04, 1.1); D.rect(gg, 0.06, 0.2, 0.14, 0.16, 0.03);
  }, { w: 0.55, h: 1.3, name: 'jacket side' });
  const TORSO = 0.32;                                                 // the torso's depth: its side card trimmed to it
  const jacketSideZ = behind(jacketSidePiece, Z.jacket), jacketBack = Z.jacket - T / 2 - GAP - TORSO;
  card(jacketSidePiece, 302, { y: 0.8, z: jacketSideZ, ry: PROFILE, name: 'jacket side', cut: band(jacketSidePiece[0], jacketBack - jacketSideZ, 9, 0) });
  // legs: a frontal + a profile card per leg, from hip pivots set apart (the legs never overlap each other, nor the
  // jacket's side card) and a layer behind the jacket, deeper than the jacket's hem moves through when they swing
  const legFront = (i) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(trousers); D.rect(gg, -0.1, 0.18, 0.2, 0.8, 0.05); gg.fillStyle = ink('#4a2a18'); D.rect(gg, -0.12, 0, 0.24, 0.22, 0.07); }, { w: 0.3, h: 1.0, name: `leg ${i}` });
  const legSide = (i) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(P2.shade(trousers, -0.08)); D.rect(gg, -0.1, 0.18, 0.2, 0.8, 0.05); gg.fillStyle = ink('#4a2a18'); D.rect(gg, -0.1, 0, 0.3, 0.22, 0.08); }, { w: 0.45, h: 1.0, name: `leg ${i} side` });
  const hipX = ext(legFront(0)).x1 + T / 2 + SIDE;                       // the inner edge clears the jacket's side card
  const legs = [-hipX, hipX].map((x, i) => {
    const hip = new H.THREE.Group(); hip.position.set(x, 0.95, Z.legs); body.add(hip);
    const side = legSide(i);
    card(legFront(i), 310 + i, { y: -0.97, parent: hip, name: `leg ${i}` });
    card(side, 320 + i, { y: -0.97, z: behind(side, 0), ry: PROFILE, parent: hip, name: `leg ${i} side` });
    return hip;
  });
  // the head: a face in front of the jacket (hair printed on its back), its profile behind it, trimmed to the band
  // between the collar and the hat's brim so it shares the centre plane with neither the jacket's side nor the hat's
  const face = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(skin); D.ell(gg, 0, 0.38, 0.36, 0.38);
    gg.fillStyle = ink(hair, 'print'); D.rect(gg, -0.3, 0.5, 0.6, 0.12, 0.06);
    gg.fillStyle = ink('#2a1608', 'print'); D.ell(gg, -0.12, 0.35, 0.04, 0.05); D.ell(gg, 0.12, 0.35, 0.04, 0.05);
    gg.fillStyle = ink('#c9845a', 'print'); for (const fx of [-0.2, -0.16, 0.16, 0.2]) D.ell(gg, fx, 0.25, 0.015, 0.015);
    gg.fillStyle = ink('#8a3a22', 'print'); D.rect(gg, -0.07, 0.17, 0.14, 0.03, 0.015);
  }, { w: 0.8, h: 0.8, name: 'face' });
  card(face, 304, { y: 1.88, z: Z.face, back: plain(hair), name: 'face' });
  const hatY = 2.42, headY = 1.86;
  const headSide = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P2.shade(skin, -0.04)); D.ell(gg, 0, 0.38, 0.34, 0.38);
    gg.fillStyle = ink(hair); D.ell(gg, -0.12, 0.44, 0.24, 0.32);
    gg.fillStyle = ink('#e0b896', 'print'); D.ell(gg, 0.02, 0.36, 0.06, 0.08);
    gg.fillStyle = ink('#2a1608', 'print'); D.ell(gg, 0.22, 0.35, 0.03, 0.045);
  }, { w: 0.75, h: 0.8, name: 'head side' });
  const headSideZ = behind(headSide, Z.face), headBack = headSideZ + ext(headSide).x0;   // the back of the head (hair)
  card(headSide, 305, { y: headY, z: headSideZ, ry: PROFILE, name: 'head side',
    cut: band(headSide[0], jacketTop + GAP - headY, hatY - GAP - headY) });
  // the knitted bobble hat: a frontal crown in front of the face, a profile crown behind it, a pompom on both
  const hatPiece = (c) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(c); D.rect(gg, -0.34, 0, 0.68, 0.36, 0.16);
    gg.fillStyle = ink(P2.shade(c, -0.22)); D.rect(gg, -0.35, 0, 0.7, 0.1, 0.04);
    gg.fillStyle = ink('#c8452d', 'print'); D.rect(gg, -0.34, 0.18, 0.68, 0.05);
    gg.fillStyle = ink('#f3e6c8'); D.ell(gg, 0, 0.42, 0.13, 0.12);
  }, { w: 0.75, h: 0.6, name: 'hat' });
  card(hatPiece(hat), 306, { y: hatY, z: Z.hat, name: 'hat' });
  const hatSide = hatPiece(P2.shade(hat, -0.06));
  card(hatSide, 307, { y: hatY, z: behind(hatSide, Z.face), ry: PROFILE, name: 'hat side' });
  // arms: a frontal + a profile card each, from shoulder pivots just outside the jacket (a swinging arm never sweeps
  // through the body); the right hand carries the watering can, hung just below the hand
  const armArt = (c, name) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(c); D.rect(gg, -0.1, 0.14, 0.2, 0.66, 0.09); gg.fillStyle = ink(collar); D.rect(gg, -0.1, 0.12, 0.2, 0.09, 0.04); gg.fillStyle = ink(skin); D.ell(gg, 0, 0.08, 0.09, 0.08); }, { w: 0.3, h: 0.85, name });
  const shoulderX = jx.x1 + ext(armArt(jacket, 'arm')).x1 + SIDE;     // right against the jacket's edge, never over it
  const arms = [-shoulderX, shoulderX].map((x, i) => {
    const sh = new H.THREE.Group(); sh.position.set(x, 1.98, Z.jacket); body.add(sh);
    const side = armArt(jacketSide, `arm ${i} side`);
    card(armArt(jacket, `arm ${i}`), 330 + i, { y: -0.8, parent: sh, name: `arm ${i}` });
    card(side, 340 + i, { y: -0.8, z: behind(side, 0), ry: PROFILE, parent: sh, name: `arm ${i} side` });
    return sh;
  });
  const can = P2.drawnPiece((gg, ink) => {                           // the can, in profile: spout forward, a handle on top
    gg.fillStyle = ink('#9fb0b0'); D.rect(gg, -0.2, 0, 0.4, 0.36, 0.05); D.poly(gg, [[0.16, 0.12], [0.24, 0.16], [0.48, 0.44], [0.44, 0.48]]);
    gg.fillStyle = ink('#7c8c8c'); D.rect(gg, -0.12, 0.34, 0.24, 0.12, 0.04);
    gg.fillStyle = ink('#5f6d6d', 'print'); D.rect(gg, -0.2, 0.1, 0.4, 0.03); D.rect(gg, -0.2, 0.24, 0.4, 0.03);
  }, { w: 1.05, h: 0.55, name: 'watering can' });
  card(can, 350, { y: -0.8 - GAP - ext(can).y1, ry: PROFILE, parent: arms[1], name: 'watering can' });
  // the basket on the back: its side card right behind the torso's (a plane aside where it passes the head's profile),
  // its card behind both (seen from behind: the weave on its back); greens poke up at the shoulders
  const basket = (side) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink('#3f7a3a'); for (const [x, a] of [[-0.18, -0.3], [-0.02, 0.1], [0.14, 0.4]]) D.poly(gg, [[x - 0.05, 0.8], [x + 0.05, 0.8], [x + Math.sin(a) * 0.3 + 0.03, 1.32], [x + Math.sin(a) * 0.3 - 0.03, 1.32]]);
    gg.fillStyle = ink(side ? '#a67c40' : '#b58a4a'); D.rect(gg, side ? -0.22 : -0.32, 0, side ? 0.44 : 0.64, 0.86, 0.1);
    gg.fillStyle = ink('#8a6230', 'print'); for (let k = 0; k < 4; k++) D.rect(gg, side ? -0.22 : -0.32, 0.12 + k * 0.18, side ? 0.44 : 0.64, 0.05);
  }, { w: 0.75, h: 1.4, name: 'basket' });
  const basketSide = basket(true), bs = ext(basketSide), basketY = 0.96, DEPTH = 0.25;   // its depth: the side card trimmed
  const basketSideZ = jacketBack - GAP - bs.x1, basketZ = basketSideZ + bs.x1 - DEPTH - GAP - T / 2;
  card(basketSide, 361, { x: T + SIDE, y: basketY, z: basketSideZ, ry: PROFILE, name: 'basket side', cut: band(basketSide[0], bs.x1 - DEPTH, 9, 0) });
  card(basket(false), 360, { y: basketY, z: Math.min(basketZ, headBack - T / 2 - GAP), name: 'basket' });
  // the stride (motion.md section 8): the phase runs with the distance walked; in the stance a leg's angle is LINEAR in
  // distance, so the planted foot stays put; the swing eases forward; arms swing opposite the legs (the loaded arm
  // less); the body bobs twice per stride. Rotation only, never a scale.
  const legLen = 0.97 * 1.25, stepLen = 1.2, R = stepLen / (2 * legLen);
  const leg = (ph, gait) => { const u = (ph / Math.PI) % 2, A = gait * R; if (u >= 1) return A * (3 - 2 * u); const e = u * u * (3 - 2 * u); return A * (2 * e - 1); };
  g.userData.stride = (walked, gait) => {
    const ph = walked / stepLen * Math.PI, l0 = leg(ph, gait), l1 = leg(ph + Math.PI, gait);
    legs[0].rotation.x = -l0; legs[1].rotation.x = -l1;              // + forward = the foot toward +z
    arms[0].rotation.x = l0 * 0.7; arms[1].rotation.x = l1 * 0.7 * 0.3;   // opposite the leg on its side; the can arm swings less
    body.position.y = Math.abs(Math.sin(ph)) * 0.05 * gait;
  };
  return g;
};

// ---- 5. мир ----
const taken = [];
// объёмные постройки: коробка-складушка движка (стены, фронтоны, крыша), каждая грань расписана мазками
const houseFront = (w, H0, barn) => (P) => {
  if (barn) { P.fill(VG.rust); strokes(P, { colors: [VG.rust, '#9a3a1e', VG.orange, VG.ochre], flow: flow.flame(0.6), len: 0.45, width: 0.12, density: 1.4 });
    P.layer((g) => { D.rect(g, -w * 0.28, 0, w * 0.56, H0 * 0.78); }, VG.ultra, { depth: 0.9 });
    P.layer((g) => { g.lineWidth = 0.16; g.beginPath(); g.moveTo(-w * 0.26, 0.1); g.lineTo(w * 0.26, H0 * 0.74); g.moveTo(w * 0.26, 0.1); g.lineTo(-w * 0.26, H0 * 0.74); g.moveTo(0, 0); g.lineTo(0, H0 * 0.78); g.stroke(); }, VG.cream, { depth: 0.5 });
    P.layer((g) => { D.ell(g, 0, H0 * 0.9, 0.35, 0.35); }, VG.lemon, { depth: 0.5 }); outline(P); return; }
  P.fill(VG.cream); strokes(P, { colors: [VG.cream, VG.white, VG.lemon, '#e9d39a'], flow: flow.wave(2, 0.5), len: 0.4, width: 0.11, density: 1.3 });
  P.layer((g) => { D.rect(g, -0.45, 0, 0.9, H0 * 0.6); }, VG.cobalt, { depth: 0.9 });
  const win = (g) => { for (const x of [-w * 0.3, w * 0.3]) D.rect(g, x - 0.4, H0 * 0.42, 0.8, 0.8); };
  P.layer(win, VG.lemon, { depth: 0.6 }); P.glow(win);   // окна светятся ночью
  P.layer((g) => { for (const x of [-w * 0.3, w * 0.3]) { D.rect(g, x - 0.72, H0 * 0.38, 0.28, 0.9); D.rect(g, x + 0.44, H0 * 0.38, 0.28, 0.9); } }, VG.cobalt, { depth: 0.7 });
  outline(P);
};
const houseGable = (H0, barn) => (P) => { const b = P.box;
  P.fill(barn ? VG.rust : VG.cream);
  strokes(P, { colors: barn ? [VG.rust, '#9a3a1e', VG.orange, VG.ochre] : [VG.cream, VG.white, VG.lemon, '#e9d39a'], flow: barn ? flow.flame(0.6) : flow.wave(2, 0.5), len: 0.4, width: 0.11, density: 1.3 });
  const cx = (b.x0 + b.x1) / 2;
  P.layer((g) => { if (barn) D.ell(g, cx, H0 + 0.7, 0.4, 0.4); else D.rect(g, cx - 0.35, H0 * 0.45, 0.7, 0.7); }, VG.lemon, { depth: 0.6 });
  if (!barn) P.layer((g) => { D.rect(g, cx - 0.62, H0 * 0.42, 0.24, 0.76); D.rect(g, cx + 0.38, H0 * 0.42, 0.24, 0.76); }, VG.cobalt, { depth: 0.7 });
  outline(P);
};
const houseRoof = (barn) => (P) => { P.fill(barn ? VG.ultra : VG.rust);
  strokes(P, { colors: barn ? [VG.ultra, VG.cobalt, VG.night, VG.violet, VG.sky] : [VG.rust, VG.orange, '#8a3a1e', VG.ochre, VG.chrome], flow: flow.slope(0.15), len: 0.5, width: 0.13, density: 1.5, curl: 0.3 });
  P.draw((g) => { g.strokeStyle = barn ? 'rgba(10,16,60,0.5)' : 'rgba(80,20,10,0.45)'; g.lineWidth = 0.07; for (let y = P.box.y0 + 0.45; y < P.box.y1; y += 0.55) { g.beginPath(); g.moveTo(P.box.x0, y); g.lineTo(P.box.x1, y + 0.05); g.stroke(); } });
  outline(P); };
function buildAt(kind, x, z, { yaw = 0, w, d, wallH, roofH, seed }) {
  const barn = kind === 'barn';
  if (M3D) { const node = house3d({ w, d, wallH, roofH, barn, chimney: !barn, wall: barn ? '#b8503c' : VG.cream, roof: barn ? '#5a5470' : VG.rust, door: barn ? '#7a3a2a' : VG.cobalt });
    const h = H.popup(null, null, { node, height: wallH + roofH, x, z, yaw, solid: Math.min(w, d) * 0.5, self: true, sight: false });
    if (node.userData.chimneyTop) LIFE.chimneys.push(node.userData.chimneyTop); H.glowing(h.group); return h; }
  const node = boxHouse({ w, d, wallH, roofH, seed, paper: H.paper, chimney: !barn, colors: { wall: VG.cream, roof: VG.rust, window: VG.lemon, door: VG.cobalt, ink: VG.ink },
    paints: { front: houseFront(w, wallH, barn), gable: houseGable(wallH, barn), roof: houseRoof(barn), chimney: (P) => { P.fill(VG.rust); strokes(P, { colors: [VG.rust, VG.orange, VG.umber], flow: flow.flame(1), len: 0.2, width: 0.07 }); outline(P); } } });
  const h = H.popup(null, null, { node, height: wallH + roofH, x, z, yaw, solid: Math.min(w, d) * 0.5 });
  if (node.userData.chimneyTop) LIFE.chimneys.push(node.userData.chimneyTop);
  H.glowing(h.group); return h;
}
const LIFE = { chimneys: [] };
const S = 1.8;
// усадьбы: дом у каждого места стоит всегда; амбар, склад и погреб вырастают рядом, когда хозяин их построит
const SEAT_COLORS = ['#1f4fa8', '#b44a26', '#2f8a5a', '#8f7cc0', '#e0782a', '#16245e'];
const steadAt = (k, along, outw) => [STEAD[k].x + STEAD[k].side[0] * along + STEAD[k].out[0] * outw, STEAD[k].z + STEAD[k].side[1] * along + STEAD[k].out[1] * outw];
const STEADB = STEAD.map(() => ({ seat: -1 }));
// постройки хозяина (по данным сервера): амбар — справа от дома, большой склад — слева, погреб — рядом с домом
const STEAD_KIND = {
  barn: { along: 12.6, out: 0, o: { w: 9, d: 6.4, wallH: 4, roofH: 3 } },
  wh: { along: -12.6, out: 0, o: { w: 10, d: 6.4, wallH: 4.4, roofH: 2.8 } },
  cellar: { along: 6.2, out: 0, o: { w: 3, d: 2.6, wallH: 1.0, roofH: 1.3 } },
};
// место в городе: занято — дом с флажком хозяина и его амбар/склад/погреб; свободно — пустырь
function syncStead(k, seatIdx, seat) {
  const B = STEADB[k];
  if (B.seat !== seatIdx) { for (const key of ['house', 'flag', ...Object.keys(STEAD_KIND)]) if (B[key]) { drop(B[key]); B[key] = null; }
    B.seat = seatIdx;
    if (seatIdx >= 0) { const S0 = STEAD[k]; B.house = buildAt('house', S0.x, S0.z, { yaw: S0.yaw, w: 6.6, d: 5, wallH: 4, roofH: 3, seed: 71 + k }); H.fold(B.house, true, 0.1);
      const [fx, fz] = steadAt(k, -5, -1.2); B.flag = piece('flag' + seatIdx, fx, fz, { scale: 1.6, sway: 0.8 }); H.fold(B.flag, true, 0.3); } }
  if (seatIdx < 0) return;
  for (const [kind, K] of Object.entries(STEAD_KIND)) {
    const want = !!(seat && seat[kind]), has = B[kind];
    if (want && !has) { const [x, z] = steadAt(k, K.along, K.out); const h = buildAt(kind === 'cellar' ? 'house' : 'barn', x, z, { yaw: STEAD[k].yaw, ...K.o, seed: 90 + k * 3 + Object.keys(STEAD_KIND).indexOf(kind) }); H.fold(h, true, 0.1); B[kind] = h; }
    else if (!want && has) { drop(has); B[kind] = null; }
  }
}
// город: дома всех кварталов, кроме ферм, — одной сеткой (дым из заводских труб — как из печных)
{ const C3 = buildCity(LAYOUT, { trees: true }); H.scene.add(C3.group); C3.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  for (const [x, y, z] of C3.chimneys) { const m = new H.THREE.Object3D(); m.position.set(x, y, z); H.scene.add(m); LIFE.chimneys.push({ object: m, offset: [0, 0.1, 0] }); } }
// ---- 6. фермер ----
const doll = M3D ? hero3d() : heroDoll(), heroH = popup(null, null, { node: doll, height: 3.1, x: START[0], z: START[1], sway: 0.2, scale: 1.9, ...(M3D ? { self: true } : {}) });
H.setHero(heroH, { stride: doll.userData.stride });
H.noFoldTap = true;
H.start();
for (const h of H.hinges) { const q = h.group.position; H.fold(h, true, 0.3 + Math.hypot(q.x - 14, q.z + 10) * 0.03 + rng() * 0.25); }

// ---- 7. свободная камера: палец — ехать по карте, щипок / колесо — ближе и дальше ----
const CAM = { x: 0, z: 14, dist: 320, yaw: 34 };
const ptrs = new Map(); let pinch0 = 0, moved = 0, lastFit = new H.THREE.Vector3(1e9, 0, 0);
const cv = H.renderer.domElement;
cv.addEventListener('pointerdown', (e) => { ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = ptrs.size > 1 ? 99 : 0; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); } });
addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (ptrs.size === 1) { moved += Math.abs(dx) + Math.abs(dy);
    const k = 2 * CAM.dist * Math.tan(H.camera.fov * Math.PI / 360) / cv.clientHeight, y = CAM.yaw * Math.PI / 180, pit = pitchOf(CAM.dist) * Math.PI / 180;
    const rx = Math.cos(y), rz = -Math.sin(y), fx = -Math.sin(y), fz = -Math.cos(y);
    CAM.x -= rx * dx * k - fx * dy * k / Math.sin(pit); CAM.z -= rz * dx * k - fz * dy * k / Math.sin(pit); }
  else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], s = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0) CAM.dist *= pinch0 / s; pinch0 = s; }
  CAM.x = Math.max(BOUNDS.x0 + 8, Math.min(BOUNDS.x1 - 8, CAM.x)); CAM.z = Math.max(BOUNDS.z0 + 8, Math.min(BOUNDS.z1 - 8, CAM.z)); CAM.dist = Math.max(28, Math.min(MAXD, CAM.dist));
});
const endPtr = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = 0; };
addEventListener('pointerup', endPtr); addEventListener('pointercancel', endPtr);
cv.addEventListener('wheel', (e) => { e.preventDefault(); CAM.dist = Math.max(28, Math.min(MAXD, CAM.dist * Math.exp(e.deltaY * 0.001))); }, { passive: false });
const MAXD = 450;   // дальше — виден весь город
const pitchOf = (d) => (d <= 110 ? 38 + (d - 28) / (110 - 28) * 22 : 60 + (d - 110) / (MAXD - 110) * 18);   // ближе — ниже к земле, дальше — сверху
H.setCameraController((t, dt, { camera, target, lights, fitShadow, post }) => {
  target.set(CAM.x, 1.2, CAM.z);
  const y = CAM.yaw * Math.PI / 180, p = pitchOf(CAM.dist) * Math.PI / 180;
  camera.position.set(target.x + Math.sin(y) * Math.cos(p) * CAM.dist, target.y + Math.sin(p) * CAM.dist, target.z + Math.cos(y) * Math.cos(p) * CAM.dist);
  camera.lookAt(target);
  // издалека дымка отодвигается вместе с камерой, иначе вся карта тонет в тумане
  const f = Math.max(1, CAM.dist / 100), po = post.o; post.grade.uniforms.uHazeP.value.set(po.hazeStart * f, po.hazeEnd * f, po.hazeAmount);
  if (target.distanceTo(lastFit) > 6) { lastFit.copy(target); fitShadow(lights, target); }
});

// ---- 8. почва и загоны: плоские карточки, печать на этап одна, дальше копии ----
const SOIL = {
  cleared: (P) => { P.fill('#9a7444'); strokes(P, { colors: [VG.ochre, VG.umber, '#a8844a', VG.olive, '#7a5a34'], flow: flow.wave(1.5, 0.8), len: 0.4, width: 0.12, density: 1.3, relief: false }); },
  plowed: (P) => { P.fill('#5a3a2a'); strokes(P, { colors: [VG.umber, VG.violet, VG.rust, '#3a2440', '#6a4a3a'], flow: flow.slope(0), len: 0.5, width: 0.14, density: 1.6, curl: 0.15, jitter: 0.1, relief: false }); },
  fert: (P) => { SOIL.plowed(P); strokes(P, { colors: ['#2a1a10', '#3f2a18', VG.olive], flow: flow.wave(3, 1), len: 0.12, width: 0.1, density: 0.5, relief: false }); },
  sown: (P) => { SOIL.fert(P); strokes(P, { colors: [VG.cream, VG.lemon], flow: flow.slope(0), len: 0.08, width: 0.07, density: 0.25, relief: false }); },
  wet: (P) => { P.fill('#3a2a34'); strokes(P, { colors: [OPT.toon ? '#5e3a26' : '#3a2440', VG.night, VG.umber, '#4a3048', VG.violet], flow: flow.slope(0), len: 0.5, width: 0.14, density: 1.6, curl: 0.15, jitter: 0.1, relief: false });
    strokes(P, { colors: [VG.sky, VG.ice, VG.cobalt], flow: flow.slope(0.2), len: 0.2, width: 0.07, density: 0.18, relief: false }); },
  gravel: (P) => { P.fill('#b8a582'); strokes(P, { colors: ['#a89470', '#c8b896', '#8a7a5e', VG.cream], flow: flow.wave(3, 1), len: 0.14, width: 0.09, density: 1.4, relief: false }); },
  pasture: (P) => { P.fill('#7aa04a'); strokes(P, { colors: [VG.mint, VG.sap, VG.lemon, '#b8d89a', VG.olive], flow: flow.swirls([[0, 0, 2, 1]]), len: 0.35, width: 0.11, density: 1.4, relief: false });
    strokes(P, { colors: [VG.white, VG.lemon, VG.lilac], flow: flow.slope(0), len: 0.06, width: 0.08, density: 0.08, relief: false }); },
};
const soilPts = [[-PL.w / 2, -PL.d / 2], [PL.w / 2, -PL.d / 2], [PL.w / 2, PL.d / 2], [-PL.w / 2, PL.d / 2]];
const soilBase = {};
function setSoil(p, st) {
  if (p.soil) { H.scene.remove(p.soil); p.soil = null; }
  if (!st) return;
  if (!soilBase[st]) { soilBase[st] = makeCard(soilPts, { paint: SOIL[st], paper: H.paper, thickness: 0.04, edgeWidth: 0.03, pxPerUnit: 32, seed: 77, back: false, folds: [] });
    soilBase[st].traverse((o) => { o.castShadow = false; o.receiveShadow = true; }); }
  p.soil = soilBase[st].clone(); p.soil.rotation.x = -Math.PI / 2; p.soil.position.set(p.x, 0.035, p.z); H.scene.add(p.soil);
}

// ---- 9. игра: мир живёт на сервере (комната на 6 фермеров), здесь — показ и действия ----
SH.wheat = card((g) => { for (const [x, a] of [[-0.36, -0.2], [-0.12, -0.06], [0.12, 0.07], [0.36, 0.2]]) { const tx = x + Math.sin(a) * 1.2; D.poly(g, [[x - 0.045, 0], [x + 0.045, 0], [tx + 0.03, 1.15], [tx - 0.03, 1.15]]); D.ell(g, tx, 1.35, 0.11, 0.32); } D.rect(g, -0.45, 0, 0.9, 0.08); }, 1.3, 1.75, 'wheat');
PAINT.wheat = (P) => { P.fill(VG.ochre); strokes(P, { colors: [VG.chrome, VG.lemon, VG.ochre, VG.orange, VG.cream], flow: flow.flame(2), len: 0.16, width: 0.05, density: 1.6 }); outline(P, VG.umber); };
const CROP = {   // grow — минуты (как на сервере)
  lettuce: { name: 'салат', emo: '🥬', seed: 1, grow: 4 },
  carrot: { name: 'морковь', emo: '🥕', seed: 1, grow: 6 },
  onion: { name: 'лук', emo: '🧅', seed: 1, grow: 7 },
  cucumber: { name: 'огурцы', emo: '🥒', seed: 2, grow: 8 },
  potato: { name: 'картофель', emo: '🥔', seed: 2, grow: 10 },
  tomato: { name: 'томаты', emo: '🍅', seed: 3, grow: 12 },
  pepper: { name: 'перец', emo: '🫑', seed: 4, grow: 14 },
  strawberry: { name: 'клубника', emo: '🍓', seed: 5, grow: 16 },
  wheat: { name: 'пшеница', emo: '🌾', seed: 1, grow: 8, field: true },
  corn: { name: 'кукуруза', emo: '🌽', seed: 2, grow: 10, field: true },
};
const ANIMAL = {
  chicken: { name: 'курятник', emo: '🐔', cost: 40, n: 5, time: 8, prod: '🥚', what: 'яйца', scale: 1.8, sp: 1.4 },
  sheep: { name: 'овчарня', emo: '🐑', cost: 70, n: 3, time: 14, prod: '🧶', what: 'шерсть', scale: 1.6, sp: 0.8 },
  cow: { name: 'коровник', emo: '🐄', cost: 110, n: 2, time: 20, prod: '🥛', what: 'молоко', scale: 1.5, sp: 0.5 },
};
// переработка: загрузил сырьё со склада — через time минут забираешь товар дороже сырья
const PLANT = {
  mill: { name: 'мельница', emo: '🌀', cost: 80, time: 6, prod: '🛍', what: 'мука', need: '4 🌾', wall: VG.cream, wallC: [VG.cream, VG.white, VG.lemon, '#e9d39a'], roof: VG.ultra, roofC: [VG.ultra, VG.cobalt, VG.night, VG.sky], sym: VG.umber },
  bakery: { name: 'пекарня', emo: '🍞', cost: 120, time: 10, prod: '🍞', what: 'хлеб', need: '2 🛍 + 2 🥚', wall: VG.orange, wallC: [VG.orange, VG.ochre, VG.chrome, VG.lemon], roof: VG.rust, roofC: [VG.rust, '#8a3a1e', VG.orange, VG.umber], sym: VG.lemon, chimney: true },
  dairy: { name: 'сыроварня', emo: '🧀', cost: 100, time: 15, prod: '🧀', what: 'сыр', need: '4 🥛', wall: VG.white, wallC: [VG.white, VG.ice, VG.cream, VG.sky], roof: VG.cobalt, roofC: [VG.cobalt, VG.ultra, VG.sky, VG.ice], sym: VG.chrome, chimney: true },
  spinning: { name: 'прядильня', emo: '🧵', cost: 90, time: 12, prod: '🧵', what: 'пряжа', need: '3 🧶', wall: VG.lilac, wallC: [VG.lilac, VG.violet, VG.cream, VG.sky], roof: VG.violet, roofC: [VG.violet, VG.night, VG.ultra, VG.lilac], sym: VG.cream },
};
const UNIT = { ...ANIMAL, ...PLANT };
const EMO = { lettuce: '🥬', carrot: '🥕', onion: '🧅', cucumber: '🥒', potato: '🥔', tomato: '🍅', pepper: '🫑', strawberry: '🍓', wheat: '🌾', corn: '🌽', egg: '🥚', wool: '🧶', milk: '🥛', manure: '💩', flour: '🛍', bread: '🍞', cheese: '🧀', yarn: '🧵' };
const SPOIL = { milk: 'портится за пару часов', egg: 'портятся за полдня', lettuce: 'вянет за пару часов', carrot: 'лежит полдня', onion: 'лежит долго', cucumber: 'портится быстро', potato: 'лежит очень долго', tomato: 'портится быстро', pepper: 'лежит сутки', strawberry: 'портится очень быстро', wheat: 'лежит долго', corn: 'лежит долго', wool: 'не портится', manure: 'удобрение, не портится', flour: 'лежит долго', bread: 'черствеет за полдня', cheese: 'лежит долго', yarn: 'не портится' };
// погода комнаты (как на сервере): меняется каждые 3 часа, прогноз — в плашке справа сверху
const WX = {
  sun: { name: 'ясно', emo: '☀️', rate: 1, tip: 'обычный рост' },
  rain: { name: 'дождь', emo: '🌧', rate: 1.1, tip: 'поля поливаются сами и растут быстрее, урожай чуть дешевле' },
  heat: { name: 'засуха', emo: '🔥', rate: 0.6, tip: 'политое сейчас растёт медленнее, зато урожай дороже' },
  frost: { name: 'заморозки', emo: '❄️', rate: 0.35, tip: 'политое сейчас растёт втрое медленнее, урожай дорогой' },
};
const WORK = { clear: 2.5, plow: 3, fert: 1.5, sow: 2, water: 1.5, harvest: 2, build: 4, feed: 1.5, collect: 1.5 };
const F = window.__farm = { tool: 'carrot', crows: [], plots: PLOTS, target: null, skin: 'day', cam: CAM, v: null, vAt: 0, placed: false };
const $ = (id) => document.getElementById(id);
const say = (t) => { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => el.classList.remove('on'), 2600); };
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmt = (ms) => { ms = Math.max(0, ms); const h = Math.floor(ms / 3600e3), m = Math.floor(ms / 60e3) % 60, d = Math.floor(h / 24);
  return d ? `${d} д ${h % 24} ч` : h ? `${h} ч ${m} м` : `${m} м ${Math.floor(ms / 1e3) % 60} с`; };

async function api(kind, extra = {}) {
  const body = JSON.stringify({ token: TOKEN, ...(ROOMQ ? { room: ROOMQ } : {}), ...extra });
  for (let k = 0; k < 3; k++) {
    try { const r = await fetch(API + kind, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }); const j = await r.json(); $('hud').classList.remove('off'); if (j.view) { try { applyView(j.view); } catch (e) { console.error('applyView', e); say('Ошибка отрисовки: ' + (e.message || e)); } } return j; }
    catch (e) { await new Promise((res) => setTimeout(res, 700 * (k + 1))); }
  }
  $('hud').classList.add('off'); return { res: { ok: false, err: 'Нет связи с сервером — попробуй ещё раз' } };
}

// ---- состояние участка с сервера → бумажные фигурки ----
const PS = (p) => F.v?.plots[p.i] || { o: -1, st: 'wild' };
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const seatName = (o) => (F.v?.seats[o]?.name || 'сосед');
const rise = (k, x, z, o = {}) => { const h = piece(k, x, z, o); H.fold(h, true, o.delay || 0); return h; };
const drop = (h) => { h.dead = true; H.fold(h, false, 0); setTimeout(() => { h.group.parent && h.group.parent.remove(h.group); const k = H.hinges.indexOf(h); if (k >= 0) H.hinges.splice(k, 1); }, 1500); };
// у соседей ряд короче (3 фигурки вместо 6): карта большая, телефону легче
const rows = (p, kind, few) => { const out = [], sc = M3D ? ({ mound: 1.7, sprout: 2.2, lettuce: 1.3, carrot: 1.25, onion: 1.3, cucumber: 1.1, potato: 1.2, tomato: 1.15, pepper: 1.2, strawberry: 1.3, wheat: 1.5, corn: 1.05 }[kind] || 1.3) : kind === 'sprout' ? 2.6 : 2.3;
  if (few) { for (let c = 0; c < 3; c++) out.push(rise(kind, p.x - 2.2 + c * 2.2, p.z, { delay: c * 0.08, scale: sc })); return out; }
  for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) out.push(rise(kind, p.x - 2.2 + c * 2.2 + (r ? 0.6 : 0), p.z - 0.9 + r * 1.7, { delay: (r * 3 + c) * 0.06, scale: sc })); return out; };
const clearCrop = (p) => { p.hs.forEach(drop); p.hs = []; };
// целина: кусты или камни на участке (бурьян напечатан на земле)
const wildProps = (p, wk) => { const r = P2.rng(p.i * 13 + 5), out = [];
  for (let k = 0; k < 3; k++) out.push(rise(wk === 'stones' ? 'rock' : 'bush', p.x - 2 + k * 2 + (r() - 0.5) * 0.8, p.z - 0.8 + r() * 1.6, { delay: k * 0.06, scale: wk === 'stones' ? 1.1 : 0.9 + r() * 0.3, v: k % 3 }));
  return out; };
// животные печатаются с обеих сторон (back: 'mirror'): разворот — поворот карточки, а не зеркало (иначе видна изнанка)
const ANIM_BASE = {};
const animalNode = (k) => { if (M3D) return model3d(k); if (!ANIM_BASE[k]) ANIM_BASE[k] = makeCard(SH[k], { paint: PAINT[k], paper: H.paper, back: 'mirror', thickness: 0.06, edgeWidth: 0.05, pxPerUnit: 48, seed: 300 + k.length }); return ANIM_BASE[k].clone(); };
// загон: забор по краю, кормушка, животные бродят внутри (пастбище кладёт syncPlot)
function buildPen(p, kind, few) {
  const A = ANIMAL[kind], hs = [], hw = PL.w / 2, hd = PL.d / 2;
  for (const dx of [-1.75, 1.75]) { hs.push(rise('fence', p.x + dx, p.z - hd, { abs: true, yaw: 0, delay: 0.05 })); hs.push(rise('fence', p.x + dx, p.z + hd, { abs: true, yaw: 0, delay: 0.1 })); }
  for (const s of [-1, 1]) hs.push(rise('fence', p.x + s * hw, p.z - 0.9, { abs: true, yaw: Math.PI / 2, delay: 0.15, scale: 1 }), rise('fence', p.x + s * hw, p.z + 0.9, { abs: true, yaw: Math.PI / 2, delay: 0.2, scale: 1 }));
  hs.push(rise('trough', p.x - 1.8, p.z - 1.3, { delay: 0.3, scale: 1.2 }));
  const animals = Array.from({ length: few ? Math.min(2, A.n) : A.n }, (_, k) => { const x = p.x - 2 + rng() * 4, z = p.z - 1.2 + rng() * 2.4, h = H.popup(null, null, { node: animalNode(kind), height: P2.bbox(SH[kind]).h, x, z, yaw: FACE, scale: A.scale, ...(M3D ? { self: true, sight: false } : {}) }); H.fold(h, true, 0.4 + k * 0.1);
    return { h, tx: x, tz: z, dir: 1, wait: rng() * 2 }; });
  p.pen = { kind, ps: 'hungry', hs, animals };
}
function removePen(p) { if (!p.pen) return; p.pen.hs.forEach(drop); p.pen.animals.forEach((a) => drop(a.h)); p.pen = null; }
// цех: объёмный домик-складушка своего цвета, печатается один раз на вид и дальше копируется
const PLANT_BASE = {};
const plantFront = (w, H0, L, kind) => (P) => { P.fill(L.wall); strokes(P, { colors: L.wallC, flow: flow.wave(2, 0.5), len: 0.4, width: 0.11, density: 1.3 });
  P.layer((g) => { D.rect(g, -0.5, 0, 1.0, H0 * 0.55); }, VG.umber, { depth: 0.9 });
  P.layer((g) => { const y = H0 * 0.78;
    if (kind === 'mill') for (let k = 0; k < 4; k++) { g.save(); g.translate(0, y); g.rotate(k * Math.PI / 2 + 0.4); D.rect(g, -0.14, 0, 0.28, H0 * 0.42); g.restore(); }
    else if (kind === 'bakery') D.ell(g, 0, y, 0.7, 0.45);
    else if (kind === 'dairy') { D.ell(g, -w * 0.28, y - 0.2, 0.42, 0.42); D.ell(g, w * 0.28, y - 0.2, 0.42, 0.42); }
    else for (let k = 0; k < 3; k++) D.rect(g, -w * 0.32, y - 0.5 + k * 0.42, w * 0.64, 0.14); }, L.sym, { depth: 0.6 });
  outline(P); };
const plantSide = (L) => (P) => { P.fill(L.wall); strokes(P, { colors: L.wallC, flow: flow.wave(2, 0.5), len: 0.4, width: 0.11, density: 1.3 }); outline(P); };
const plantRoof = (L) => (P) => { P.fill(L.roof); strokes(P, { colors: L.roofC, flow: flow.slope(0.15), len: 0.5, width: 0.13, density: 1.5, curl: 0.3 }); outline(P); };
function plantBase(kind) {
  const L = PLANT[kind], w = 4.4, d = 3.2, wallH = 2.6, roofH = 1.6;
  if (M3D) return house3d({ w, d, wallH, roofH, chimney: !!L.chimney, wall: L.wall, roof: L.roof, door: VG.umber });
  if (!PLANT_BASE[kind]) PLANT_BASE[kind] = boxHouse({ w, d, wallH, roofH, seed: 90 + kind.length, paper: H.paper, chimney: !!L.chimney, colors: { wall: L.wall, roof: L.roof, window: VG.lemon, door: VG.umber, ink: VG.ink },
    paints: { front: plantFront(w, wallH, L, kind), gable: plantSide(L), roof: plantRoof(L), chimney: (P) => { P.fill(VG.rust); strokes(P, { colors: [VG.rust, VG.orange, VG.umber], flow: flow.flame(1), len: 0.2, width: 0.07 }); outline(P); } } });
  return PLANT_BASE[kind];
}
function buildPlant(p, kind) {
  const wallH = 2.6, roofH = 1.6; if (!M3D) plantBase(kind);
  const h = H.popup(null, null, { node: M3D ? plantBase(kind) : PLANT_BASE[kind].clone(), height: wallH + roofH, x: p.x, z: p.z - 0.3, yaw: 0.25, ...(M3D ? { self: true, sight: false } : {}) }); H.fold(h, true, 0.1);
  p.pen = { kind, ps: 'hungry', hs: [h], animals: [] };
}
function syncPlot(p) {
  if (p.work) return;              // фермер ещё работает тут — покажем, когда закончит
  const s = PS(p); p.tAt = performance.now();
  const soil = s.pen ? (PLANT[s.pen] ? 'gravel' : 'pasture') : s.st === 'cleared' ? ({ crop: 'cleared', pasture: 'pasture', build: 'gravel' })[p.zone] : ({ wild: null, plowed: 'plowed', fert: 'fert', sown: 'sown', grow: s.dry ? 'sown' : 'wet', ripe: 'plowed' })[s.st] ?? null;
  const items = s.pen ? 'pen:' + s.pen : s.st === 'sown' && M3D ? 'mound' : s.st === 'grow' ? 'sprout' : s.st === 'ripe' ? 'crop:' + s.crop : s.st === 'wild' && s.wk && s.wk !== 'weeds' ? 'wild:' + s.wk : '', few = !s.mine;
  if (p.vSoil !== soil) { setSoil(p, soil); p.vSoil = soil; }
  if (p.vItems !== items || p.vFew !== few) {
    clearCrop(p); removePen(p);
    if (items.startsWith('wild:')) p.hs = wildProps(p, s.wk);
    else if (items === 'sprout' || items === 'mound') p.hs = rows(p, items, few); else if (s.st === 'ripe') p.hs = rows(p, s.crop, few); else if (PLANT[s.pen]) buildPlant(p, s.pen); else if (s.pen) buildPen(p, s.pen, few);
    p.vItems = items; p.vFew = few;
  }
  if (p.pen) p.pen.ps = s.ps;
  if (p.wkr && p.vSt && p.vSt !== s.st) { const m = s.st === 'sown' ? 'sow' : s.st === 'grow' && p.vSt === 'sown' ? 'water' : s.st === 'plowed' && p.vSt === 'ripe' ? 'pick' : s.st === 'plowed' || s.st === 'cleared' ? 'dig' : null; if (m) p.wkr.job = { m, left: 3.5 }; }
  if (p.wkr && p.vPs && p.vPs !== s.ps) p.wkr.job = { m: s.ps === 'ready' ? 'pick' : 'carry', left: 3 };
  p.vSt = s.st; p.vPs = s.ps;
  const staff = s.o >= 0 && (p.zone === 'crop' ? s.st !== 'wild' : !!s.pen);
  if (staff && !p.wkr) { const v = p.zone === 'crop' ? 0 : p.zone === 'pasture' ? 1 : 2, x = p.x + PL.w / 2 - 0.9, z = p.z + PL.d / 2 - 0.7;
    const h = rise('worker', x, z, { scale: 1.5, delay: 0.3, v }); p.wkr = { h, tx: x, tz: z, wait: 1 + rng() * 3 }; }
  else if (!staff && p.wkr) { drop(p.wkr.h); p.wkr = null; }
}
// свободное место для фермера рядом с точкой: не внутри дома, столба или забора (иначе он не может сделать ни шагу)
function freeSpot(x, z) {
  const W = H.walk; if (!W?.why) return [x, z];
  for (let r = 0; r <= 8; r += 0.5) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 + Math.PI / 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    if (!W.why(px, pz, 0) && !W.why(px + 0.6, pz, 0) && !W.why(px - 0.6, pz, 0) && !W.why(px, pz + 0.6, 0) && !W.why(px, pz - 0.6, 0)) return [px, pz]; if (!r) break; }
  return [x, z + 3.5];
}
function applyView(v) {
  if (F.v && v.now < F.v.now) return;   // ответ пришёл позже свежего — старый, пропускаем
  F.v = v; F.vAt = performance.now();
  if (v.city && v.city.seed !== SEED) { if (!F.reloading) { F.reloading = true; say('🏙 Новый сезон — строится новый город…'); setTimeout(() => location.reload(), 1800); } return; }
  for (const p of PLOTS) syncPlot(p);
  (v.city?.sites || []).forEach((x, k) => syncStead(k, x.seat, x.seat >= 0 ? v.seats[x.seat] : null));
  const me = v.me;
  if (me && !me.gone && me.site >= 0 && !F.placed) { F.placed = true; const S0 = STEAD[me.site];
    if (S0) { const [x, z] = freeSpot(S0.x, S0.z + 2.2), pc = window.__papercraft; if (!pc?.place?.(x, z)) { pc?.heroPos?.set(x, 0, z); H.hero.group.position.set(x, 0.02, z); }
      CAM.x = x + 2; CAM.z = z + 2; CAM.dist = 70; } }
  if (me && !me.gone && me.site < 0) showPick(); else $('pick')?.classList.remove('open');
  if (me?.gone) showJoin(`Ты выбыл из комнаты: ${me.gone}. Можно начать заново — с подъёмными.`);
  hud(); if ($('panel').classList.contains('open')) renderPanel();
}
// оценка роста между опросами сервера (сервер — главный, клиент только тянет проценты)
const est = (p) => { const s = PS(p), m = (performance.now() - (p.tAt || 0)) / 60e3;
  if (s.st === 'grow') return s.dry ? s.g : Math.min((s.g < 0.5 ? 0.5 : 1) - 0.01, s.g + m / CROP[s.crop].grow);
  if (s.ps === 'fed') return Math.min(0.99, (s.pp || 0) + m / UNIT[s.pen].time);
  return 0; };

// ---- действия: тап по участку — меню того, что тут можно; выбрал — фермер идёт и делает, сервер проверяет ----
// сколько осталось до следующего события: роста до полива/урожая, загона/цеха до готовности
const leftMs = (p) => { const s = PS(p), m = performance.now() - (p.tAt || 0);
  if (s.st === 'wild' && s.cl > 0) return Math.max(0, s.cl - m);
  if (s.st === 'grow' && !s.dry) return Math.max(0, ((s.g < 0.5 ? 0.5 : 1) - s.g) * CROP[s.crop].grow * 60e3 / (s.rt || 1) - m);
  if (s.pen && s.ps === 'fed') return Math.max(0, (1 - (s.pp || 0)) * UNIT[s.pen].time * 60e3 - m);
  return -1; };
const clock = (ms) => { if (ms <= 0) return '…'; const t = Math.ceil(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, sec = String(t % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`; };
// короткий ярлык над участком (без кнопок внизу ярлык подсказывает, что тут дальше)
// значок над участком: картинка, цвет кружка (что делать) и кольцо-таймер; k — картинка, c — цвет, f — доля кольца, n — номер в очереди
const ACT_IC = { clear: 'clear', plow: 'plow', fert: 'manure', sow: 'seed', water: 'water', harvest: 'harvest', build: 'build', feed: 'feed', collect: 'harvest' };
const PROD = { chicken: 'egg', sheep: 'wool', cow: 'milk', mill: 'flour', bakery: 'bread', dairy: 'cheese', spinning: 'yarn' };
function tagInfo(p) { const s = PS(p);
  if (p.work) return { k: ACT_IC[p.work.a] || 'timer', c: 'wait', f: Math.min(1, p.work.t / WORK[p.work.a]) };
  const qk = F.queue.findIndex((q) => q.p === p); if (qk >= 0 || F.target?.p === p) return { k: 'walk', c: 'wait', n: qk >= 0 ? qk + 1 : 0 };
  if (!s.mine) return null;
  if (F.crows.some((c) => c.pl === p && c.st === 'peck')) return { k: 'crow', c: 'warn' };
  if (s.pen) { const pr = PROD[s.pen]; return s.ps === 'fed' ? { k: pr, c: 'wait', f: est(p) } : s.ps === 'ready' ? { k: pr, c: 'gold' } : { k: PLANT[s.pen] ? 'gear' : 'feed', c: 'go' }; }
  if (s.st === 'grow') return s.dry ? { k: 'water', c: 'wet' } : { k: s.crop, c: 'wait', f: est(p) };
  if (s.st === 'wild') { const W = WILD[s.wk] || WILD.weeds; return s.cl > 0 ? { k: 'clear', c: 'wait', f: 1 - leftMs(p) / W.time } : { k: s.wk || 'weeds', c: 'dirt' }; }
  if (s.st === 'cleared') return { k: { crop: 'plow', pasture: 'pasture', build: 'build' }[p.zone], c: 'go' };
  return { plowed: { k: 'seed', c: 'go' }, fert: { k: 'seed', c: 'go' }, sown: { k: 'water', c: 'wet' }, ripe: { k: s.crop, c: 'gold' } }[s.st] || null; }
// пункты меню участка: только то, что можно сделать здесь и сейчас
function menuFor(p) {
  const s = PS(p), me = F.v?.me || { coins: 0, store: {} }, o = []; let info = '';
  const add = (emo, name, a, cost, sub) => o.push({ emo, name, a: { i: p.i, ...a }, cost, sub, off: cost > me.coins });
  const R = F.v?.rules || {};
  const Z0 = ZONE[p.zone], T0 = TIER[STEAD[p.site].ring];
  if (!s.mine) { info = s.o >= 0 ? `${Z0.emo} ${Z0.name} фермера ${seatName(s.o)} · ${T0.emo} ${T0.name}` : `Свободное место · ${T0.emo} ${T0.name} · земля ${Math.round((s.fy ?? 1) * 100)}%`;
  } else if (s.pen) { const U = UNIT[s.pen], pl = PLANT[s.pen]; info = `${U.emo} ${U.name}`;
    if (s.ps === 'hungry') pl ? add('gear', 'загрузить', { type: 'feed' }, 0, pl.need) : add('feed', 'покормить', { type: 'feed' }, 0, 'со склада или за 💰');
    else if (s.ps === 'ready') add(PROD[s.pen], 'забрать', { type: 'collect' }, 0, U.what);
    else info += ` · ${pl ? 'делается' : 'растят'} ${U.what} · осталось ${clock(leftMs(p))}`;
  } else if (s.st === 'wild') { const W = WILD[s.wk] || WILD.weeds; info = `${Z0.emo} ${Z0.name} · целина: ${W.name}`;
    if (s.cl > 0) info += ` · расчистка, осталось ${clock(leftMs(p))}`; else add('clear', 'расчистить', { type: 'clear' }, W.cost, `${W.name} · ${Math.round(W.time / 60e3)} мин`);
  } else if (s.st === 'cleared' && p.zone === 'crop') { add('plow', 'вспахать', { type: 'plow' }, 0, 'под посев'); info = `${Z0.emo} огород · земля ${Math.round((s.fy ?? 1) * 100)}%`;
  } else if (s.st === 'cleared' && p.zone === 'pasture') { info = '🐄 пастбище: здесь держат животных';
    for (const [k, A] of Object.entries(ANIMAL)) add(k, A.name, { type: 'build', kind: k }, A.cost, A.what);
  } else if (s.st === 'cleared') { info = '🏗 стройплощадка: здесь строят цеха';
    for (const [k, A] of Object.entries(PLANT)) add(k, A.name, { type: 'build', kind: k }, A.cost, A.need + ' → ' + A.what);
  } else if (s.st === 'plowed' || s.st === 'fert') {
    const wr = WX[F.v?.weather?.now]?.rate || 1;
    for (const [k, C] of Object.entries(CROP)) add(k, C.name, { type: 'sow', crop: k }, C.seed, Math.round(C.grow / wr) + ' мин');
    if (s.st === 'plowed') add('manure', 'удобрить', { type: 'fert' }, me.store.manure >= 1 ? 0 : 3, me.store.manure >= 1 ? 'навоз со склада' : 'урожай ×1.5');
    info = `Земля ${Math.round((s.fy ?? 1) * 100)}%${s.fert ? ' · удобрено' : ''}`;
  } else if (s.st === 'sown') add('water', 'полить', { type: 'water' }, 0, 'чтобы взошло');
  else if (s.st === 'grow') { const C = CROP[s.crop]; info = `${C.emo} ${C.name}`;
    if (s.dry) add('water', 'полить', { type: 'water' }, 0, 'засохло на полпути'); else info += ` · ${clock(leftMs(p))} до ${s.g < 0.5 ? 'полива' : 'урожая'}`; }
  else if (s.st === 'ripe') add('harvest', 'собрать', { type: 'harvest' }, 0, CROP[s.crop]?.name);
  return { o, info };
}
const menuEl = $('pmenu');
function openMenu(p) {
  closeAll(); const { o, info } = menuFor(p); F.menu = p;
  menuEl.innerHTML = (info ? `<p>${esc(info)}</p>` : '') + (o.length ? `<div class="grid" style="grid-template-columns:repeat(${o.length > 8 ? Math.ceil(o.length / 2) : Math.min(4, o.length)},76px)">${o.map((x, k) => `<button class="paper" data-k="${k}" ${x.off ? 'disabled' : ''}><b>${ICON[x.emo] ? icon(x.emo) : x.emo}</b><span>${esc(x.name)}</span>${x.cost || x.sub ? `<small>${x.cost ? x.cost + '💰' : ''}${x.cost && x.sub ? ' · ' : ''}${esc(x.sub || '')}</small>` : ''}</button>`).join('')}</div>` : '');
  menuEl._o = o; menuEl.classList.add('open'); placeMenu();
}
function closeMenu() { F.menu = null; menuEl.classList.remove('open'); }
function placeMenu() {
  const p = F.menu; if (!p) return; const r = cv.getBoundingClientRect();
  tmp.set(p.x, 0.8, p.z - PL.d / 2).project(H.camera);
  const w = menuEl.offsetWidth, h = menuEl.offsetHeight;
  let x = r.left + (tmp.x + 1) / 2 * r.width - w / 2, y = r.top + (1 - tmp.y) / 2 * r.height - h - 8;
  if (y < 6) y = r.top + (1 - tmp.y) / 2 * r.height + 40;          // сверху не влезло — под участком
  x = Math.max(6, Math.min(innerWidth - w - 6, x)); y = Math.max(6, Math.min(innerHeight - h - 6, y));
  menuEl.style.left = x + 'px'; menuEl.style.top = y + 'px';
}
menuEl.addEventListener('pointerdown', (e) => e.stopPropagation());
menuEl.addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (!b || b.disabled) return; const x = menuEl._o[+b.dataset.k], p = F.menu; closeMenu();
  if (p && PS(p).mine) return byStaff(p, x.a);
  if (p) enqueue(p, x.a); });
// на своём участке дело делает его работник (или бригада на целине) — сразу, на всех участках одновременно, фермеру ходить не надо
function byStaff(p, act) {
  const me = F.v?.me; if (!me || me.gone) return showJoin();
  if (p.work) return say('Здесь уже работают — подожди');
  if (act.type === 'clear') { F.dig = null; F.queue = []; F.target = { x: p.x + PL.w / 2 + 0.5, z: p.z + 0.4, p, act, dig: true }; return say('Фермер пошёл расчищать — сейчас будет долбить'); }
  start(p, act); if (p.wkr) { const a = p.wkr; a.tx = p.x - 0.6 + rng() * 1.2; a.tz = p.z + PL.d / 2 - 1.1; a.wait = (WORK[act.type] || 2) + 0.5; }
  say(p.wkr ? 'Работник взялся за дело' : 'Бригада взялась за дело');
}
// очередь дел: фермер занят — дело встаёт в очередь, он обойдёт участки по порядку
F.queue = [];
const busy = () => !!(F.target?.act || PLOTS.some((q) => q.work));
function enqueue(p, act) {
  if (F.queue.some((q) => q.p === p) || p.work || F.target?.p === p) return say('Это дело уже в очереди');
  if (!busy() && !F.queue.length) { F.target = { x: p.x, z: p.z + PL.d / 2 + 0.8, p, act }; return; }
  if (F.queue.length >= 8) return say('В очереди уже 8 дел — подожди');
  F.queue.push({ p, act }); say(`В очереди: ${F.queue.length} · фермер сделает по порядку`);
}
function nextInQueue() { if (busy() || !F.queue.length) return; const n = F.queue.shift(); F.target = { x: n.p.x, z: n.p.z + PL.d / 2 + 0.8, p: n.p, act: n.act }; }
// окна не перекрывают друг друга: открыто только одно
function closeAll() { closeMenu(); $('panel').classList.remove('open'); $('skins').classList.remove('open'); }
function start(p, act) {
  const me = F.v?.me; if (!me || me.gone) return showJoin();
  if (p.work) return;
  p.work = { a: act.type, t: 0, act, req: api('act', { a: act }) };
}
function okMsg(w, r, p) {
  const lost = r.lost > 0 ? ` (склад полон — ${r.lost} пропало)` : '', k = w.act.kind, c = w.act.crop;
  switch (w.a) {
    case 'clear': return `Расчистка пошла: ${Math.round((r.t || 0) / 60e3)} мин`;
    case 'plow': return 'Вспахано. Тапни: семена или удобрение';
    case 'fert': return 'Удобрено: урожай будет больше';
    case 'sow': return `Посеяно: ${CROP[c].name} ${CROP[c].emo}. Теперь полей`;
    case 'water': return 'Полито 💧';
    case 'harvest': return `+${r.got} на склад${lost}. Продать — 📦`;
    case 'build': return PLANT[k] ? `Готово: ${PLANT[k].name} ${PLANT[k].emo}! Загрузи: ${PLANT[k].need}` : `Построен ${ANIMAL[k].name} ${ANIMAL[k].emo}! Покорми`;
    case 'feed': return PLANT[PS(p).pen] ? `Загружено — ${PLANT[PS(p).pen].name} работает` : 'Накормлены — корм взят со склада или куплен';
    case 'collect': return PLANT[PS(p).pen] ? `+${r.got} ${PLANT[PS(p).pen].prod} на склад${lost}` : `+${r.got} на склад${lost} и 💩 навоз`;
  } return 'Готово'; }
// тап: ворона рядом — прогнать; участок — меню; пустое место — фермер идёт туда (тап, а не протяжка камеры)
const ray = new H.THREE.Raycaster(), ground = new H.THREE.Plane(new H.THREE.Vector3(0, 1, 0), 0), groundUp = new H.THREE.Plane(new H.THREE.Vector3(0, 1, 0), -0.45), hit = new H.THREE.Vector3(), tmp = new H.THREE.Vector3();
let down = null;
cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
cv.addEventListener('pointerup', (e) => { if (!down || moved > 10 || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) { down = null; return; } down = null;
  const r = cv.getBoundingClientRect(); tapAt((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1, r); });
function tapAt(nx, ny, r = cv.getBoundingClientRect()) {
  for (const c of F.crows) { if (c.st === 'flee') continue; tmp.copy(c.h.group.position); tmp.y += 1; tmp.project(H.camera);
    if (Math.hypot((tmp.x - nx) * r.width / 2, (tmp.y - ny) * r.height / 2) < 46) { c.st = 'flee'; say('Кыш!'); return; } }
  ray.setFromCamera({ x: nx, y: ny }, H.camera); if (!ray.ray.intersectPlane(ground, hit)) return;
  const near = (h, m) => PLOTS.find((q) => Math.abs(h.x - q.x) < PL.w / 2 + m && Math.abs(h.z - q.z) < PL.d / 2 + m);
  let p = near(hit, 0.4); if (!p && ray.ray.intersectPlane(groundUp, tmp)) p = near(tmp, 0.4);   // грядки приподняты: тап по верху тоже считается
  if (!p && (F.queue.length || F.target?.act)) p = near(hit, 1.2);
  if (p) { if (F.menu === p) return closeMenu(); return openMenu(p); }
  if (F.menu || $('panel').classList.contains('open') || $('skins').classList.contains('open')) return closeAll();
  if (F.queue.length || F.target?.act) return say(F.queue.length ? `Фермер занят: в очереди ${F.queue.length}. Добавить дело — тапни по участку` : 'Фермер занят делом — подожди или тапни по другому участку');
  F.dig = null; F.target = { x: hit.x, z: hit.z, p: null };
}
F.tapAt = tapAt; window.__H = H; F.menuFor = menuFor;
F.choose = (i, k) => { openMenu(PLOTS[i]); menuEl.querySelector(`button[data-k="${k}"]`)?.click(); };
F.project = (x, y, z) => { tmp.set(x, y, z).project(H.camera); return [tmp.x, tmp.y]; };
F.heroPos = () => { const q = H.hero.group.position; return [q.x, q.z]; };
F.look = (x, z, d) => { CAM.x = x; CAM.z = z; if (d) CAM.dist = d; };
F.api = api; F.apply = applyView;
$('meBtn')?.addEventListener('pointerdown', (e) => { e.stopPropagation(); const q = H.hero.group.position; CAM.x = q.x + 4; CAM.z = q.z - 6; });
setTimeout(() => $('hint')?.classList.add('gone'), 9000);

// ---- верхняя плашка ----
function hud() {
  const v = F.v, me = v?.me; if (!me) return;
  $('coins').textContent = me.coins; $('stock').textContent = `${me.used}/${me.cap}`;
  $('place').textContent = `${v.players.findIndex((x) => x.id === me.id) + 1}/${v.players.length}`;
  const owe = me.debt + (me.loan?.left || 0); $('owe').style.display = owe ? '' : 'none'; $('owev').textContent = owe;
  $('handOn').style.display = me.hand ? '' : 'none';
  const w = v.weather; if (w) { const W = WX[w.now];
    if (F.wxNow && F.wxNow !== w.now) say(`Погода: ${W.emo} ${W.name} — ${W.tip}`);
    F.wxNow = w.now; $('wx').textContent = `${W.emo} ${clock(w.left - (performance.now() - F.vAt))}`; document.body.dataset.wx = w.now; }
}
$('wx').addEventListener('pointerdown', (e) => { e.stopPropagation(); const w = F.v?.weather; if (!w) return; const W = WX[w.now], N = WX[w.next];
  say(`Сейчас ${W.emo} ${W.name}: ${W.tip}. Через ${clock(w.left - (performance.now() - F.vAt))} — ${N.emo} ${N.name}`); });

// ---- окно: склад и рынок, банк, рейтинг, новости ----
let tab = 'store';
const openPanel = (t) => { const same = $('panel').classList.contains('open') && tab === t; closeAll(); if (same) return; tab = t; $('panel').classList.add('open'); renderPanel(); };
for (const b of document.querySelectorAll('[data-open]')) b.addEventListener('pointerdown', (e) => { e.stopPropagation(); openPanel(b.dataset.open); });
$('panel').addEventListener('pointerdown', (e) => e.stopPropagation());
$('panel').addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.t) { tab = b.dataset.t; return renderPanel(); }
  if (b.classList.contains('x')) return $('panel').classList.remove('open');
  if (b.dataset.a) { const a = JSON.parse(b.dataset.a); b.disabled = true; const j = await api('act', { a }); const r = j.res || {};
    if (!r.ok) say(r.err || 'Не вышло');
    else if (a.type === 'sell') say(`Продано ${r.n} ${EMO[a.item]} — +${r.got} 💰${r.cut ? ` (перекупщику ${r.cut})` : ''}`);
    else if (a.type === 'buyItem') say(`Куплено ${r.got} ${EMO[a.item]}`);
    else if (a.type === 'loan') say(`Банк выдал ${a.amount} 💰. Вернуть за 3 суток`);
    else if (a.type === 'repay') say(`Вернул банку ${r.pay} 💰`);
    else if (a.type === 'barn') say('🏚 Амбар больше: +40 мест');
    else if (a.type === 'warehouse') say('🏭 Большой склад построен: +150 мест');
    else if (a.type === 'cellar') say('🕳 Погреб готов: всё портится вдвое медленнее');
    else if (a.type === 'hire') say('👨‍🌾 Батрак нанят: уход за фермой на нём');
    else if (a.type === 'fire') say('Батрак уволен');
    renderPanel(); }
});
const btn = (label, a, off) => `<button class="paper sm" ${off ? 'disabled' : ''} data-a='${esc(JSON.stringify(a))}'>${label}</button>`;
function renderPanel() {
  const v = F.v, me = v?.me; for (const b of document.querySelectorAll('#panel [data-t]')) b.classList.toggle('on', b.dataset.t === tab);
  const el = $('pbody'); if (!me) { el.innerHTML = '<p>Сначала войди в комнату</p>'; return; }
  const since = performance.now() - F.vAt; let h = '';
  if (tab === 'store') {
    const R = v.rules || {}, bc = (R.barn || 60) * (me.barn + 1), bmax = me.barn >= (R.barnMax || 3);
    h += `<p>Склад: <b>${me.used}/${me.cap}</b> мест · 🏠 дом ${R.home || 20}${me.barn ? ` · 🏚 амбар ×${me.barn}` : ''}${me.wh ? ' · 🏭 склад' : ''}${me.cellar ? ' · 🕳 погреб' : ''}</p><p>`;
    h += bmax ? '' : btn(`🏚 Амбар${me.barn ? ` ур. ${me.barn + 1}` : ''} +${R.barnAdd || 40} — ${bc} 💰`, { type: 'barn' }, me.coins < bc);
    if (!me.wh) h += btn(`🏭 Склад +${R.whAdd || 150} — ${R.wh || 250} 💰${me.barn ? '' : ' (нужен амбар)'}`, { type: 'warehouse' }, !me.barn || me.coins < (R.wh || 250));
    if (!me.cellar) h += btn(`🕳 Погреб: порча ×½ — ${R.cellar || 120} 💰`, { type: 'cellar' }, me.coins < (R.cellar || 120));
    h += '</p>';
    h += '<table><tr><th></th><th>есть</th><th>цена</th><th>продать</th></tr>';
    for (const [k, m] of Object.entries(v.market).sort((a, b) => (me.store[b[0]] ? 1 : 0) - (me.store[a[0]] ? 1 : 0))) { const n = me.store[k] || 0, tr = m.price >= m.base * 1.05 ? '<i class="up">▲</i>' : m.price <= m.base * 0.95 ? '<i class="dn">▼</i>' : '';
      h += `<tr><td>${EMO[k]} ${m.name}<small>${SPOIL[k]}</small></td><td>${n ? n : '—'}</td><td>${Math.round(m.price * (1 - (me.fee || 0)) * 10) / 10} ${tr}</td><td>${btn('−1', { type: 'sell', item: k, n: 1 }, n < 1)}${btn('всё', { type: 'sell', item: k, n: Math.floor(n) }, n < 1)}</td></tr>`; }
    h += '</table>';
    h += `<p>${btn(`Купить 5 🌾 на корм — ${Math.ceil(v.market.wheat.buy * 5)} 💰`, { type: 'buyItem', item: 'wheat', n: 5 }, me.coins < v.market.wheat.buy * 5)}</p>`;
    { const T = TIER[STEAD[me.site]?.ring] || TIER[3]; h += `<p class="note">🚚 Урожай забирает перекупщик и оставляет себе <b>${Math.round((me.fee || 0) * 100)}%</b> (${T.emo} ${T.name}). Цены в таблице — уже за вычетом.</p>`; }
    h += '<p class="note">Цены ставит государство. Когда все продают одно и то же, цена падает, потом сама восстанавливается. Спрос меняется каждый час. Животные едят 🌾🥬🥕 со склада, иначе корм покупается. Переработка дороже сырья: 🌀 мельница 4 🌾 → 2 🛍 мука, 🍞 пекарня 2 🛍 + 2 🥚 → 3 хлеба, 🧀 сыроварня 4 🥛 → 2 сыра, 🧵 прядильня 3 🧶 → 2 пряжи (кнопка 🏭 внизу).</p>';
  } else if (tab === 'bank') {
    const left = me.loan?.left || 0, room = Math.max(0, me.loanMax - left);
    h += `<p>Деньги: <b>${me.coins} 💰</b> · капитал: <b>${me.nw} 💰</b></p>`;
    { const SF = v.rules?.staff || {}; h += `<p>👷 Работники: зарплата <b>${me.wageDay} 💰</b> в сутки (огородник ${SF.crop?.wage ?? 2}, скотник ${SF.pasture?.wage ?? 3}, рабочий цеха ${SF.build?.wage ?? 4}). Накоплено <b>${me.wages} 💰</b>, выплата в конце сезона. Сделали дел: <b>${me.staffDone}</b>.</p>`; }
    h += `<p>Итог сезона сейчас: ⭐ <b>${me.pts}</b> за дело + 💰 <b>${me.profit}</b> остаток (деньги − подъёмные − зарплаты − долги) = <b>${me.pts + me.profit}</b> очков</p>`;
    if (me.debt) h += `<p class="warn">Долг по налогам: ${me.debt} 💰 — гасится сам, когда появятся деньги</p>`;
    h += left ? `<p>Кредит: <b>${left} 💰</b>, вернуть через <b>${fmt(me.loan.due - (v.now + since))}</b></p>` : '<p>Кредита нет</p>';
    h += `<p>Банк даст ещё: <b>${room} 💰</b></p><p>${[50, 150, 400].map((x) => btn(`Взять ${x}`, { type: 'loan', amount: x }, x > room)).join('')}</p>`;
    if (left) h += `<p>${btn('Вернуть 50', { type: 'repay', amount: 50 }, me.coins < 1)}${btn(`Вернуть всё (${left})`, { type: 'repay', amount: left }, me.coins < 1)}</p>`;
    h += '<p class="note">👷 У каждой грядки, загона и цеха свой работник: поливает, собирает и снова сажает ту же культуру, кормит животных, загружает цеха — даже когда тебя нет. Что сажать и что строить, решаешь ты; продаёшь тоже ты.</p>';
    h += '<p class="note">Кредит: 10% в сутки, срок 3 суток. Просрочка больше суток или долги больше всего имущества — банкротство: ферму забирает государство, и ты выбываешь из комнаты.</p>';
  } else if (tab === 'top') {
    h += `<p>Сезон ${v.season.n} · до конца <b>${fmt(v.season.left - since)}</b>. Топ-3 недели получают репутацию.</p><table>`;
    v.players.forEach((x, k) => { h += `<tr class="${x.id === me.id ? 'me' : ''}"><td>${k + 1}. <i class="dot" style="background:${x.color}"></i>${esc(x.name)}${x.bot ? ' 🤖' : ''}</td><td><b>${x.score}</b> <small>⭐${x.pts} 💰${x.profit}</small></td><td>${TIER[x.ring]?.emo || '—'} ${x.plots} уч.</td><td>${x.medals?.some((m) => m) ? ['🥇', '🥈', '🥉'].map((e, k) => (x.medals[k] ? e + (x.medals[k] > 1 ? '×' + x.medals[k] : '') : '')).join('') : ''} <small>всего ${x.total}</small></td></tr>`; });
    h += '</table>';
    if (v.season.last) h += `<p>Прошлый сезон: ${v.season.last.rank.slice(0, 3).map((r, k) => `${['🥇', '🥈', '🥉'][k]} ${esc(r.name)}`).join(' ')}</p>`;
    h += '<p class="note">Очки сезона = ⭐ за дело (урожай и продукция — дороже товар, больше очков; расчистка: бурьян 2, кусты 5, камни 10; постройка +10) + 💰 остаток денег после зарплаты работникам (минус подъёмные и долги). В конце сезона работникам выплачивается зарплата, топ-3 получают медали, очки копятся в «всего». Боты держат места, пока нет людей, и уступают их новичкам. Неделю не заходил или обанкротился — выбыл, место займёт новичок.</p>';
  } else {
    h += v.log.map((x) => `<p>${new Date(x.t).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })} · ${esc(x.msg)}</p>`).join('') || '<p>Пока тихо</p>';
  }
  el.innerHTML = h;
}

// ---- выбор места в городе: наугад бесплатно, спальный район и центр — за деньги ----
function showPick() {
  const v = F.v, me = v?.me, el = $('pick'); if (!el || !me) return;
  const R = v.rules || {}, fr = v.city?.free || {}, T = R.tier || TIER, P = R.pick || {};
  const opt = (how, emo, title, sub, cost, left) => `<button class="paper" data-how="${how}" ${left && me.coins >= cost ? '' : 'disabled'}><b>${emo} ${title}</b><span>${cost ? cost + ' 💰' : 'бесплатно'} · мест: ${left}</span><small>${sub}</small></button>`;
  const html = `<h2>Где будет твоя ферма?</h2><p>Сезон ${v.season.n}: новый город. У тебя ${me.coins} 💰. Ближе к центру — перекупщик берёт меньше, но земля хуже.</p>` +
    opt('rand', '🎲', 'Наугад', `может выпасть любой район: от центра до окраины`, P.rand?.cost ?? 0, fr.rand ?? 0) +
    opt('mid', T[2].emo, 'Спальный район', `перекупщик ${Math.round(T[2].fee * 100)}% · земля средняя`, P.mid?.cost ?? T[2].cost, fr.mid ?? 0) +
    opt('top', T[1].emo, 'Центр', `перекупщик ${Math.round(T[1].fee * 100)}% · земля бедная, камни`, P.top?.cost ?? T[1].cost, fr.top ?? 0) +
    `<p class="note">${T[3].emo} Окраина (выпадает наугад): перекупщик ${Math.round(T[3].fee * 100)}%, зато чернозём.</p>`;
  if (el._h !== html) { el.querySelector('.card').innerHTML = html; el._h = html; }
  el.classList.add('open');
}
$('pick')?.addEventListener('click', async (e) => { const b = e.target.closest('button[data-how]'); if (!b || b.disabled) return;
  for (const x of $('pick').querySelectorAll('button')) x.disabled = true;
  const j = await api('act', { a: { type: 'pick', how: b.dataset.how } }); const r = j.res || {};
  if (!r.ok) { say(r.err || 'Не вышло'); $('pick')._h = null; return showPick(); }
  $('pick').classList.remove('open'); const T = TIER[r.ring]; say(`📍 Твоя ферма: ${T.emo} ${T.name}. Перекупщик берёт ${Math.round(T.fee * 100)}%. Две грядки уже вспаханы — сей!`); });
// ---- вход в комнату ----
function showJoin(msg) {
  $('join').classList.add('open'); $('jmsg').textContent = msg || 'Комната на 6 фермеров в большом городе. Каждую неделю — новый город и новый сезон. Мир живёт, даже когда ты не в игре: поля растут, налоги капают, цены плавают.';
  $('jname').value = LS.get('pf_name') || '';
}
$('jgo').addEventListener('click', async () => {
  const name = $('jname').value.trim() || 'Фермер'; LS.set('pf_name', name); $('jgo').disabled = true;
  const j = await api('join', { name }); $('jgo').disabled = false;
  if (!j.res?.ok) { $('jmsg').textContent = j.res?.err || 'Не получилось войти'; return; }
  F.placed = false; $('join').classList.remove('open'); applyView(j.view);
  say(`Привет, ${name}! Подъёмные: ${j.view?.me?.coins ?? 100} 💰. Выбери место для фермы 🏙`);
});
// ---- загрузка: пока показан экран загрузки, заранее печатаем все фигурки и почву и грузим их в видеокарту,
// чтобы в игре ничего не подтормаживало при первом появлении (как прогрев глав в «Бумажном теле») ----
async function warm() {
  const bar = $('lbar'), txt = $('ltxt'), frame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  const tex = (root) => root.traverse((o) => { for (const m of [].concat(o.material || [])) for (const k of ['map', 'normalMap', 'bumpMap', 'roughnessMap', 'alphaMap', 'emissiveMap']) if (m[k]?.isTexture) H.renderer.initTexture(m[k]); });
  const temp = (k) => { const h = piece(k, -400, -400); tex(h.group); h.group.parent?.remove(h.group); const i = H.hinges.indexOf(h); if (i >= 0) H.hinges.splice(i, 1); };
  const steps = [
    ...Object.keys(SOIL).map((st) => ['Печатаю почву', () => { const d = { x: -400, z: -400 }; setSoil(d, st); H.scene.remove(d.soil); tex(soilBase[st]); }]),
    ...['sprout', ...Object.keys(CROP)].map((k) => ['Рисую ростки и урожай', () => temp(k)]),
    ...['fence', 'trough', 'crow', 'rock', 'bush', 'worker'].map((k) => ['Ставлю заборы и кормушки', () => temp(k)]),
    ...Object.keys(ANIMAL).map((k) => ['Рисую животных', () => tex(animalNode(k))]),
    ...Object.keys(PLANT).map((k) => ['Строю цеха', () => tex(plantBase(k))]),
  ];
  for (let k = 0; k < steps.length; k++) { txt.textContent = steps[k][0] + '…'; bar.style.width = Math.round(10 + k / steps.length * 80) + '%'; await frame();
    try { steps[k][1](); } catch (e) { /* фигурка не напечаталась — напечатается в игре */ } }
  txt.textContent = 'Подключаюсь к комнате…'; bar.style.width = '94%'; await frame();
}
(async () => { await warm(); const j = await api('state'); $('lbar').style.width = '100%'; setTimeout(() => $('load').classList.add('gone'), 250); if (!j.view?.me || j.view.me.gone) showJoin(j.view?.me?.gone ? `Ты выбыл из комнаты: ${j.view.me.gone}. Можно начать заново — с подъёмными.` : undefined); })();
setInterval(() => { if (!document.hidden && F.v?.me && !F.v.me.gone) api('state'); }, 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && F.v?.me) api('state'); });

// ---- ярлычки: свои участки, соседние на продажу и метки соседей ----
const tags = PLOTS.map(() => { const el = document.createElement('div'); el.className = 'tag'; document.body.appendChild(el); return el; });
function updateTags() {
  const r = cv.getBoundingClientRect();
  PLOTS.forEach((p, i) => { const el = tags[i], s = PS(p), buy = false;
    if (!s.mine && (s.o < 0 || p.k !== 0)) { el.style.display = 'none'; return; }
    tmp.set(p.x, 0.6, p.z - PL.d / 2 - 0.2).project(H.camera);
    if (tmp.z > 1 || Math.abs(tmp.x) > 1.05 || Math.abs(tmp.y) > 1.05) { el.style.display = 'none'; return; }
    let key, html = '', own = false, ti = null;
    if (!s.mine && !buy) { own = true; key = 'o' + s.o; html = esc(seatName(s.o).replace(/^Бот /, '').slice(0, 1)); }
    else { ti = tagInfo(p); if (ti) { key = ti.k + ti.c + (ti.n || '') + (ti.f != null ? 'r' : ''); html = icon(ti.k) + (ti.n ? `<sup>${ti.n}</sup>` : ''); } }
    el.style.display = key ? 'grid' : 'none'; if (!key) return;
    if (el._k !== key) { el._k = key; el.innerHTML = html; el.className = own ? 'tag own' : `tag b ${ti.c}${ti.f != null ? ' ring' : ''}`; el.style.background = own ? (F.v.seats[s.o]?.color || '#888') : ''; }
    if (ti?.f != null) el.style.setProperty('--p', Math.max(0, Math.min(1, ti.f)).toFixed(3));
    el.style.left = (r.left + (tmp.x + 1) / 2 * r.width) + 'px'; el.style.top = (r.top + (1 - tmp.y) / 2 * r.height) + 'px'; });
}

// ---- работники: ходят шагом (ноги и руки на шарнирах), на деле — копают, сеют, поливают, собирают ----
const WMODE = { plow: 'dig', clear: 'dig', build: 'dig', fert: 'sow', sow: 'sow', water: 'water', harvest: 'pick', feed: 'carry', collect: 'pick' };
function workerStep(p, t, dt) {
  const a = p.wkr, g = a.h.group.position, node = a.h.pivot.children[0], rig = node.userData.rig;
  const jobM = p.work ? WMODE[p.work.a] || 'dig' : a.job ? a.job.m : null;
  if (a.job) { a.job.left -= dt; if (a.job.left <= 0) a.job = null; }
  if (jobM && !a.jobAt) { a.jobAt = 1; a.tx = p.x - 1.6 + rng() * 3.2; a.tz = p.z + PL.d / 2 - 1.0 - rng() * 0.8; }   // встал к грядке
  if (!jobM) a.jobAt = 0;
  const ddx = a.tx - g.x, ddz = a.tz - g.z, d = Math.hypot(ddx, ddz);
  let mode = 'walk', gait = 0;
  if (d >= 0.1) { const sp = Math.min(d, (jobM ? 1.8 : 1.1) * dt); g.x += ddx / d * sp; g.z += ddz / d * sp; a.ph = (a.ph || 0) + sp / 0.55 * Math.PI; gait = 1;
    if (node.userData.m3d) { const want = Math.atan2(-ddz, ddx) - FACE; let d0 = want - node.rotation.y; d0 = Math.atan2(Math.sin(d0), Math.cos(d0)); node.rotation.y += d0 * Math.min(1, dt * 6); } }
  else if (jobM) { mode = jobM; faceTo(node, p.x - g.x, (p.z - 0.4) - g.z, dt); }
  else if (a.idle) { mode = a.idle; a.wait -= dt; faceTo(node, p.x - g.x, p.z - g.z, dt); if (a.wait <= 0) a.idle = null; }
  else { a.wait -= dt; if (a.wait <= 0) {
      const s0 = PS(p), busy = s0.st === 'grow' || s0.st === 'ripe' || s0.st === 'sown' || !!s0.pen;
      if (busy && rng() < 0.55) { a.idle = s0.pen ? (rng() < 0.5 ? 'carry' : 'pick') : s0.st === 'grow' ? (rng() < 0.5 ? 'water' : 'pick') : s0.st === 'sown' ? 'water' : 'pick'; a.wait = 2.5 + rng() * 2.5; }
      else { const edge = p.pen && !PLANT[p.pen.kind]; a.tx = p.x + (edge ? (rng() < 0.5 ? -1 : 1) * (PL.w / 2 - 0.5) : -PL.w / 2 + 0.8 + rng() * (PL.w - 1.6)); a.tz = p.z + (edge ? -PL.d / 2 + 0.6 + rng() * (PL.d - 1.2) : PL.d / 2 - 0.5 - rng() * 1.2); a.wait = 1.5 + rng() * 3; } } }
  if (!rig) return;
  rig.pose(mode, t + (a.seed ??= rng() * 10), a.ph || 0, gait);
  // брызги из рук: земля от тяпки, семена горстью, вода из лейки, урожай в корзину
  a.fx = (a.fx || 0) - dt; if (gait || mode === 'walk' || a.fx > 0) return;
  rig.hand.getWorldPosition(FXP);
  if (mode === 'dig') { if (Math.sin((t + a.seed) * 5.5) < -0.8) { a.fx = 0.5; parts(FXP.x, 0.1, FXP.z, '#6b4426', 6, 2.2); } }
  else if (mode === 'sow') { if (Math.sin((t + a.seed) * 4) > 0.9) { a.fx = 0.6; parts(FXP.x, FXP.y, FXP.z, '#f2d36a', 7, 2.6, nodeDir(node)); } }
  else if (mode === 'water') { a.fx = 0.07; parts(FXP.x, FXP.y, FXP.z, '#6ab4f0', 2, 1.2, nodeDir(node)); }
  else if (mode === 'pick') { if (Math.sin((t + a.seed) * 5) > 0.95) { a.fx = 0.6; parts(FXP.x, 0.3, FXP.z, '#4cb648', 3, 1.4); } }
}
const FXP = new H.THREE.Vector3(), FXD = new H.THREE.Vector3();
const nodeDir = (node) => { node.getWorldDirection(FXD); FXD.set(1, 0, 0).applyQuaternion(node.getWorldQuaternion(new H.THREE.Quaternion())); return FXD.clone(); };
function faceTo(node, dx, dz, dt) { if (!node.userData.m3d || Math.hypot(dx, dz) < 0.05) return; const want = Math.atan2(-dz, dx) - FACE; let d0 = want - node.rotation.y; d0 = Math.atan2(Math.sin(d0), Math.cos(d0)); node.rotation.y += d0 * Math.min(1, dt * 6); }
// ---- частицы: кусочки земли, камня, семена, капли ----
const PARTS = [], PGEO = new H.THREE.BoxGeometry(0.1, 0.1, 0.1), PMAT = {};
function parts(x, y, z, color, n, spd, dir = null) {
  for (let k = 0; k < n; k++) { let q = PARTS.find((o) => !o.visible);
    if (!q) { if (PARTS.length > 220) return; q = new H.THREE.Mesh(PGEO, PMAT[color] ||= new H.THREE.MeshBasicMaterial({ color })); H.scene.add(q); PARTS.push(q); }
    q.material = PMAT[color] ||= new H.THREE.MeshBasicMaterial({ color }); q.visible = true; q.position.set(x, y, z);
    const ang = rng() * Math.PI * 2, r = spd * (0.4 + rng() * 0.6);
    q.userData.v = dir ? new H.THREE.Vector3(dir.x * r + (rng() - 0.5) * 0.6, 0.6 + rng() * 1.4, dir.z * r + (rng() - 0.5) * 0.6) : new H.THREE.Vector3(Math.cos(ang) * r * 0.6, 1.5 + rng() * spd, Math.sin(ang) * r * 0.6);
    q.userData.life = 1.2; const sc = 0.6 + rng() * 0.9; q.scale.set(sc, sc, sc); q.rotation.set(rng() * 3, rng() * 3, 0); }
}
function stepParts(dt) { for (const q of PARTS) if (q.visible) { const v = q.userData.v; v.y -= 9 * dt; q.position.addScaledVector(v, dt); q.rotation.x += dt * 6; q.userData.life -= dt; if (q.position.y < 0.03 || q.userData.life <= 0) q.visible = false; } }
// ---- фермер расчищает целину: стоит у участка лицом к нему и долбит лопатой, пока идёт расчистка ----
function digStep(t, dt) {
  const D = F.dig; if (!D || !H.hero) { if (doll.userData.dig != null) { doll.userData.dig = null; doll.rotation.y = 0; } return; }
  const s = PS(D.p), q = H.hero.group.position;
  if (F.target || (s.st !== 'wild' && D.t > 6) || (!(s.cl > 0) && !D.p.work && D.t > 6) || Math.hypot(D.x - q.x, D.z - q.z) > 4) { F.dig = null; return; }
  D.t += dt; doll.userData.dig = D.t;
  const par = doll.parent; par.getWorldQuaternion(DQ); DE.setFromQuaternion(DQ, 'YXZ');
  doll.rotation.y = Math.atan2(D.p.x - q.x, D.p.z + 0.4 - q.z) - DE.y;
  if (body) body.rotation.x = 0.12 + 0.18 * (1 - Math.sin(D.t * 5.5)) / 2;
  const ph = Math.sin(D.t * 5.5);
  if (ph < -0.85 && !D.hit) { D.hit = true; const wk = s.wk || 'weeds', col = wk === 'stones' ? '#9aa4aa' : wk === 'bush' ? '#4a9a3a' : '#7a5a30';
    const fx = q.x + Math.sin(doll.rotation.y + DE.y) * 1.3, fz = q.z + Math.cos(doll.rotation.y + DE.y) * 1.3;
    parts(fx, 0.15, fz, col, 7, 2.6); parts(fx, 0.1, fz, '#6b4426', 4, 1.8); if (window.__farmSnd) window.__farmSnd(wk); }
  if (ph > 0) D.hit = false;
}
const DQ = new H.THREE.Quaternion(), DE = new H.THREE.Euler();
let crowT = 40; const body = doll.children[0];
H.onStep((t, dt) => {
  if (F.target && H.hero) { const q = H.hero.group.position, dx = F.target.x - q.x, dz = F.target.z - q.z, d = Math.hypot(dx, dz);
    F.target.tries = (F.target.tries || 0) + dt;
    if (d > 1.0 && F.target.tries < 25 && !(d < 1.8 && F.target.tries > 3)) window.__papercraft.steer(dx, dz);
    else { window.__papercraft.steer(null); if (F.target.p && F.target.act && d < 3) { start(F.target.p, F.target.act); if (F.target.dig) F.dig = { p: F.target.p, t: 0, x: F.target.x, z: F.target.z }; } F.target = null; } }
  digStep(t, dt);
  let working = false;
  for (const p of PLOTS) if (p.work) { if (!p.wkr && H.hero && Math.hypot(H.hero.group.position.x - p.x, H.hero.group.position.z - p.z) < PL.w) working = true; p.work.t += dt;
    if (p.work.t >= WORK[p.work.a] && !p.work.fin) { const w = p.work; w.fin = true;
      w.req.then((j) => { const r = j.res || {}; p.work = null; say(r.ok ? okMsg(w, r, p) : (r.err || 'Не вышло')); syncPlot(p); hud(); }); } }
  if (body && !F.dig) body.rotation.x = working ? 0.22 + 0.16 * Math.sin(t * 9) : body.rotation.x * 0.8;
  stepParts(dt);
  for (const p of PLOTS) if (p.wkr) workerStep(p, t, dt);
  for (const p of PLOTS) if (p.pen) { const A = ANIMAL[p.pen.kind];
    for (const a of p.pen.animals) { const g = a.h.group.position, ddx = a.tx - g.x, ddz = a.tz - g.z, d = Math.hypot(ddx, ddz);   // животные бродят по загону
      if (d < 0.1) { a.wait -= dt; if (a.wait <= 0) { a.tx = p.x - 2.6 + rng() * 5.2; a.tz = p.z - 1.5 + rng() * 3; a.wait = 1 + rng() * 3; } }
      else { const s = Math.min(d, A.sp * (p.pen.ps === 'hungry' ? 0.5 : 1) * dt); g.x += ddx / d * s; g.z += ddz / d * s;
        const node = a.h.pivot.children[0];
        if (node.userData.m3d) { const want = Math.atan2(-ddz, ddx) - FACE; let d0 = want - node.rotation.y; d0 = Math.atan2(Math.sin(d0), Math.cos(d0)); node.rotation.y += d0 * Math.min(1, dt * 6); }   // объёмное животное поворачивается, куда идёт
        else { const dir = (ddx * Math.cos(FACE) - ddz * Math.sin(FACE)) >= 0 ? 1 : -1; node.rotation.y = dir > 0 ? 0 : Math.PI; } } } }
  // вороны прилетают только к твоим посевам, пока ты в игре: не прогнал — склюют
  crowT -= dt; const prey = PLOTS.filter((p) => PS(p).mine && ['sown', 'grow', 'ripe'].includes(PS(p).st) && !p.work && !F.crows.some((c) => c.pl === p));
  if (crowT <= 0 && prey.length) { crowT = 35 + Math.random() * 25; const pl = prey[Math.floor(Math.random() * prey.length)], sx = pl.x + (Math.random() < 0.5 ? -22 : 22);
    const h = piece('crow', sx, pl.z - 8, { scale: 1.4 }); H.fold(h, true, 0); F.crows.push({ h, pl, st: 'fly', t: 0, y: 8 }); }
  for (const c of F.crows) { const g = c.h.group.position; c.t += dt;
    if (c.st === 'fly') { const tx = c.pl.x + 0.8, tz = c.pl.z - 0.3, dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz); g.x += dx / Math.max(d, 1e-3) * Math.min(d, 9 * dt); g.z += dz / Math.max(d, 1e-3) * Math.min(d, 9 * dt); c.y = Math.max(0.05, Math.min(8, d * 0.45)); if (d < 0.1) { c.st = 'peck'; c.t = 0; } }
    else if (c.st === 'peck') { c.y = 0.05 + Math.abs(Math.sin(c.t * 9)) * 0.18; const p = c.pl;
      if (!['sown', 'grow', 'ripe'].includes(PS(p).st)) c.st = 'flee';
      else if (c.t > 7) { c.st = 'flee'; api('act', { a: { type: 'crow', i: p.i } }); say('Ворона склевала посев!'); } }
    else { g.x += 11 * dt; g.z -= 7 * dt; c.y += 6 * dt; }
    g.y = c.y; }
  for (const c of F.crows.filter((c) => c.st === 'flee' && c.y > 12)) { drop(c.h); F.crows.splice(F.crows.indexOf(c), 1); }
  nextInQueue(); updateTags(); placeMenu();
  // раз в секунду: обновить строку меню; таймер своего участка дошёл до нуля — спросить сервер сразу, не ждать опроса
  F.sec = (F.sec || 0) + dt; if (F.sec >= 1) { F.sec = 0;
    if (F.menu) { const pe = menuEl.querySelector('p'), inf = menuFor(F.menu).info; if (pe && inf) pe.textContent = inf; }
    if (F.v?.weather) $('wx').textContent = `${WX[F.v.weather.now].emo} ${clock(F.v.weather.left - (performance.now() - F.vAt))}`;
    if (F.v?.me && performance.now() - F.vAt > 2500 && PLOTS.some((p) => PS(p).mine && leftMs(p) === 0)) api('state'); }
});

// ---- 10. скины ----
const SKINS = { day: { name: 'День', mood: 'day' }, golden: { name: 'Закат', mood: 'golden' }, dusk: { name: 'Сумерки', mood: 'dusk' }, night: { name: 'Звёздная ночь', mood: 'night' } };
let skinBusy = false;
function setSkin(k) {
  if (skinBusy || k === F.skin || !SKINS[k]) return; skinBusy = true;
  const from = SKINS[F.skin].mood, to = SKINS[k].mood; F.skin = k; skinUI();
  const hs = H.hinges.filter((h) => !h.dead && h !== H.hero);
  for (const h of hs) H.fold(h, false, 0.05 + rng() * 0.4);
  const t0 = performance.now(), T = 1.4;
  const tick = () => { const k2 = Math.min(1, (performance.now() - t0) / 1000 / T); H.mixMood(from, to, k2 * k2 * (3 - 2 * k2));
    if (k2 < 1) return requestAnimationFrame(tick);
    for (const h of H.hinges.filter((h) => !h.dead && h !== H.hero)) { const q = h.group.position; H.fold(h, true, 0.05 + Math.hypot(q.x - CAM.x, q.z - CAM.z) * 0.02 + rng() * 0.2); }
    setTimeout(() => { skinBusy = false; }, 1200); };
  setTimeout(tick, 600); say(`Скин: ${SKINS[k].name}`);
}
F.setSkin = setSkin;
const skinBox = $('skins');
function skinUI() { for (const b of skinBox.querySelectorAll('button')) b.classList.toggle('on', b.dataset.k === F.skin); }
for (const [k, s] of Object.entries(SKINS)) { const b = document.createElement('button'); b.className = 'paper'; b.dataset.k = k; b.textContent = s.name;
  b.addEventListener('pointerdown', (e) => { e.stopPropagation(); setSkin(k); skinBox.classList.remove('open'); }); skinBox.appendChild(b); }
// стиль: мультик ↔ бумага — другая печать всего мира, поэтому через перезагрузку страницы (выбор запоминается)
{ const st = document.createElement('button'); st.className = 'paper'; st.textContent = OPT.m3d ? '📜 Бумажный стиль' : '🧸 Мультяшный стиль';
  st.addEventListener('pointerdown', (e) => { e.stopPropagation(); LS.set('farm-style', OPT.m3d ? 'paper' : 'toon'); const u = new URL(location.href); for (const k of ['style', 'toon', 'm3d']) u.searchParams.delete(k); location.replace(u); });
  skinBox.appendChild(st); }
$('skinBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); const was = skinBox.classList.contains('open'); closeAll(); if (!was) skinBox.classList.add('open'); });
skinUI();

// ---- 11. поворот телефона: iPhone сообщает новый размер экрана с опозданием — перепроверяем размер ещё несколько раз ----
const kick = () => dispatchEvent(new Event('resize'));
const settleSize = () => { for (const ms of [120, 350, 800, 1500]) setTimeout(kick, ms); };
addEventListener('orientationchange', settleSize); screen.orientation?.addEventListener?.('change', settleSize); visualViewport?.addEventListener('resize', settleSize);
let lastKick = '';   // холст не совпал с экраном — толкнуть один раз на каждый новый размер экрана (без вечного цикла)
setInterval(() => { const sz = innerWidth + 'x' + innerHeight; if (sz !== lastKick && (Math.abs(cv.clientWidth - innerWidth) > 4 || Math.abs(cv.clientHeight - innerHeight) > 4)) { lastKick = sz; kick(); } }, 1000);
