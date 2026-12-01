// Бумажная ферма в стиле ван Гога (версия 0.5): большая карта, ничьи участки, этапы земли, фермер и вороны в мазках.
// Движок papercraft (MIT): harness.js, lib/. Стиль: vg.js. Фермер — бумажная модель из примера движка, перекрашенная мазками.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { boxHouse } from 'papercraft/examples/built-ground.js';
import { createHarness } from './harness.js';
import { VG, flow, strokes, outline, groundStrokes, impasto, OPT } from './vg.js';

const D = P2.draw2;
const rng = P2.rng(5150);
// ---- 1. карта: река слева, тропинка, сетка участков 3×3 ----
const riverX = (z) => -32 - z * 0.12 + Math.sin(z * 0.2) * 2.4;
const pathX = (z) => 2 + z * 0.5 + Math.sin(z * 0.18 + 1) * 2.4;
const PL = { x0: 7, z0: -22, w: 7, d: 5, gap: 1.6, cols: 3, rows: 3 };
const PLOTS = Array.from({ length: PL.cols * PL.rows }, (_, i) => {
  const c = i % PL.cols, r = Math.floor(i / PL.cols);
  return { i, x: PL.x0 + c * (PL.w + PL.gap) + PL.w / 2, z: PL.z0 + r * (PL.d + PL.gap) + PL.d / 2, owned: false, st: 'wild', fert: false, wet: false, thirsty: false, crop: null, t: 0, hs: [], weeds: [], soil: null, work: null };
});
const HOME = PLOTS[3];   // левый в среднем ряду — рядом с домом, уже свой и вспаханный
const inPlot = (x, z, m = 0) => PLOTS.some((p) => Math.abs(x - p.x) < PL.w / 2 + m && Math.abs(z - p.z) < PL.d / 2 + m);
const WHEAT = [{ x0: 34, x1: 46, z0: -38, z1: -26 }, { x0: -24, x1: -12, z0: 4, z1: 14 }, { x0: 30, x1: 44, z0: 2, z1: 12 }];
const inWheat = (x, z, m = 0) => WHEAT.some((w) => x > w.x0 - m && x < w.x1 + m && z > w.z0 - m && z < w.z1 + m);
const START = [10.5, -1.6];

const H = createHarness({ ground: '#6f8f4a', view: { yaw: 34, pitch: 44, dist: 70, target: [18, 1.5, -11], follow: [-2.4, -3.6] }, bounds: { x0: -48, x1: 52, z0: -48, z1: 24 },
  play: true, walkArea: { x0: -40, x1: 46, z0: -42, z1: 18 }, camBox: { x0: 4, x1: 32, z0: -24, z1: 0 }, focus: [19, 0.4, -12],
  light: { key: '#fff1d6', fill: '#d6e2f2', leak: '#2a3a7a' },
  lens: { greenDesat: 0, saturation: 1.04, contrast: 1.12, tint: [1.0, 1.0, 1.0], shadowTint: '#1a2460', aoTint: '#1f2a66', haze: '#bfd0e8', edgeLineColor: '#2a3570', focusBand: 0.62, ramp: 0.5, maxBlur: 7 } });
const { flags } = H;

// ---- 2. печатная земля: мазки, завитки, тропинка, река, пшеница, светлые межи вокруг участков ----
const SW = [[-20, -30, 8, 1], [6, -38, 9, -1], [30, -40, 7, 1], [44, -14, 7, -1], [-34, -6, 7, 1], [-10, 14, 8, -1], [22, 14, 9, 1], [-28, -36, 7, -1], [46, 16, 6, 1]];
H.printGround((ctx) => {
  const B = H.bounds, gs = Math.max(0.8, OPT.size) / OPT.size;   // земля: мазок не мельче 0.8 — иначе печать долгая
  const G = (o) => groundStrokes(ctx, { x0: B.x0, x1: B.x1, z0: B.z0, z1: B.z1, ...o, len: (o.len || 0.6) * gs, width: (o.width || 0.17) * gs });
  G({ colors: [VG.sap, VG.olive, VG.emerald, VG.viridian, VG.mint, VG.sap, VG.emerald, VG.ochre], flow: flow.swirls(SW), len: 0.6, width: 0.17, density: 1.05, curl: 0.9 });
  G({ colors: [VG.lemon, VG.sky], flow: flow.swirls(SW), len: 0.4, width: 0.12, density: 0.06, curl: 0.9 });
  for (const w of WHEAT) groundStrokes(ctx, { ...w, colors: [VG.chrome, VG.lemon, VG.ochre, VG.orange], flow: flow.wave(0.8, 0.35), len: 0.7 * gs, width: 0.18 * gs, density: 1.6 });
  // межи: светлая полоса вокруг каждого участка — видно, где чей кусок земли
  G({ inside: (x, z) => inPlot(x, z, 0.6) && !inPlot(x, z, 0.05), colors: [VG.ochre, VG.olive, VG.cream, VG.sap], flow: (x, z) => { const p = PLOTS.find((q) => Math.abs(x - q.x) < PL.w / 2 + 1 && Math.abs(z - q.z) < PL.d / 2 + 1); return p && Math.abs(Math.abs(z - p.z) - PL.d / 2) < 0.9 ? 0 : Math.PI / 2; }, len: 0.6, width: 0.17, density: 1.5, curl: 0.2, jitter: 0.2 });
  G({ inside: (x, z) => Math.abs(x - pathX(z)) < 1.5, colors: [VG.cream, VG.white, VG.lemon, VG.ochre], flow: (x, z) => Math.atan2(1, 0.5) + 0.25 * Math.sin(z), len: 0.6, width: 0.17, density: 2.2 });
  G({ inside: (x, z) => Math.abs(x - riverX(z)) < 3.0, colors: [VG.cobalt, VG.ultra, VG.sky, VG.night, VG.ice], flow: flow.swirls([[-26, -44, 3, 1], [-29, -30, 3, -1], [-31, -16, 3, 1], [-33, -2, 3, -1], [-34, 12, 3, 1]]), len: 0.6, width: 0.17, density: 2.4, curl: 1.0 });
  G({ inside: (x, z) => { const d = Math.abs(x - riverX(z)); return d > 2.7 && d < 3.4; }, colors: [VG.ink, VG.cobalt], flow: () => Math.PI / 2, len: 0.5, width: 0.13, density: 2.5, shadow: false });
}, { ppu: 22 });

// ---- 3. фигурки мира (свои, мазками) ----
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
  cabbage: card((g) => { D.ell(g, 0, 0.55, 0.95, 0.6); D.ell(g, -0.55, 0.4, 0.45, 0.4); D.ell(g, 0.55, 0.4, 0.45, 0.4); D.rect(g, -0.9, 0, 1.8, 0.3); }, 2.1, 1.2, 'cabbage'),
  pumpkin: card((g) => { D.ell(g, 0, 0.62, 1.05, 0.62); D.rect(g, -0.08, 1.1, 0.16, 0.35); D.rect(g, -0.95, 0, 1.9, 0.3); }, 2.2, 1.5, 'pumpkin'),
  crow: card((g) => { D.poly(g, [[-0.9, 0.35], [-0.2, 0.75], [0.25, 1.35], [0.45, 0.8], [0.95, 0.7], [0.55, 0.4], [0.2, 0.0], [-0.3, 0.1]]); D.poly(g, [[-0.95, 0.62], [-1.35, 0.52], [-0.95, 0.45]]); }, 2.4, 1.5, 'crow'),
};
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
  cabbage: (P) => { P.fill(VG.emerald); strokes(P, { colors: [VG.mint, VG.emerald, VG.sap, '#b8d89a', VG.sky], flow: flow.swirls([[0, 0.55, 1, 1], [-0.55, 0.4, 0.6, -1], [0.55, 0.4, 0.6, -1]]), len: 0.22, width: 0.07, density: 1.6, curl: 1 }); outline(P); },
  pumpkin: (P) => { P.fill(VG.orange); strokes(P, { colors: [VG.orange, '#f29a3a', VG.rust, VG.chrome], flow: (x) => Math.PI / 2 + x * 0.9, region: { y1: 1.15 }, len: 0.24, width: 0.07, density: 1.7, curl: 0.3 });
    P.layer((g) => { D.rect(g, -0.08, 1.1, 0.16, 0.35); }, VG.sap, { depth: 0.6 }); outline(P); },
  crow: (P) => { P.fill(VG.ink); strokes(P, { colors: [VG.ink, VG.night, '#2a2a3a', VG.violet, VG.ultra], flow: flow.slope(0.5), len: 0.22, width: 0.07, density: 1.6 });
    P.layer((g) => { D.poly(g, [[-0.95, 0.62], [-1.35, 0.52], [-0.95, 0.45]]); }, VG.chrome, { depth: 0.5 });
    P.layer((g) => { D.ell(g, -0.55, 0.75, 0.09, 0.09); }, VG.lemon, { depth: 0.5 }); outline(P, '#0c0f2a'); },
};
const FACE = 34 * Math.PI / 180;   // плоские фигурки повёрнуты лицом к камере (она смотрит наискосок)
const piece = (k, x, z, o = {}) => H.popup(SH[k], PAINT[k], { x, z, ...o, yaw: FACE + (o.yaw || 0) });

// ---- 4. фермер: бумажная модель из примера движка, каждая деталь перекрашена мазками (impasto) ----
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

// ---- 5. мир: дом, соседи, кипарисы, сады, подсолнухи, стога, кусты — не на участках, тропинке и реке ----
const taken = [];
const clear = (x, z, r) => !inPlot(x, z, r + 0.8) && Math.abs(x - pathX(z)) > 2.2 + r && Math.abs(x - riverX(z)) > 3.8 + r && taken.every(([tx, tz, tr]) => Math.hypot(x - tx, z - tz) > tr + r)
  && Math.hypot(x - START[0], z - START[1]) > 3 + r && x > H.bounds.x0 + 2 && x < H.bounds.x1 - 2 && z > H.bounds.z0 + 2 && z < H.bounds.z1 - 2;
const put = (k, x, z, r, o = {}) => { if (!clear(x, z, r)) return null; taken.push([x, z, r]); return piece(k, x, z, o); };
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
function build(kind, x, z, r, { yaw = 0, w, d, wallH, roofH, seed }) {
  if (!clear(x, z, r)) return null; taken.push([x, z, r]);
  const barn = kind === 'barn';
  const node = boxHouse({ w, d, wallH, roofH, seed, paper: H.paper, chimney: !barn, colors: { wall: VG.cream, roof: VG.rust, window: VG.lemon, door: VG.cobalt, ink: VG.ink },
    paints: { front: houseFront(w, wallH, barn), gable: houseGable(wallH, barn), roof: houseRoof(barn), chimney: (P) => { P.fill(VG.rust); strokes(P, { colors: [VG.rust, VG.orange, VG.umber], flow: flow.flame(1), len: 0.2, width: 0.07 }); outline(P); } } });
  const h = H.popup(null, null, { node, height: wallH + roofH, x, z, yaw, solid: Math.min(w, d) * 0.5 });
  if (node.userData.chimneyTop) LIFE.chimneys.push(node.userData.chimneyTop);
  H.glowing(h.group); return h;
}
const LIFE = { chimneys: [] };
const S = 1.8;   // фигурки мира крупнее (как в пробнике)
build('house', -2, -15, 4.2, { yaw: 0.55, w: 5.2, d: 4.2, wallH: 3.6, roofH: 2.6, seed: 71 });
build('barn', 0, -26, 5.4, { yaw: 0.35, w: 8, d: 5.6, wallH: 3.8, roofH: 2.8, seed: 81 });
build('barn', 38.5, -14, 5.2, { yaw: -0.9, w: 7.4, d: 5.2, wallH: 3.6, roofH: 2.6, seed: 83 });
build('house', -18, -30, 4, { yaw: 0.3, w: 4.8, d: 4, wallH: 3.4, roofH: 2.4, seed: 73 });
build('house', 21, 7, 4, { yaw: 0.2, w: 4.6, d: 3.8, wallH: 3.3, roofH: 2.4, seed: 75 });
build('house', 42, -32, 4, { yaw: -0.4, w: 4.8, d: 3.9, wallH: 3.4, roofH: 2.4, seed: 77 });
const scatter = (k, n, r, o = () => ({}), where = () => true) => { let made = 0; for (let t = 0; t < n * 30 && made < n; t++) { const x = H.bounds.x0 + rng() * (H.bounds.x1 - H.bounds.x0), z = H.bounds.z0 + rng() * (H.bounds.z1 - H.bounds.z0); if (!where(x, z) || inWheat(x, z, r)) continue; if (put(k, x, z, r, o(x, z))) made++; } };
// кипарисы стоят рядами вдоль межей и у домов — как на юге Франции
for (const [x, z] of [[4.5, -24], [4.5, -18], [-7, -12], [-9, -18], [33.5, -20], [33.5, -8], [-20, -24], [36, -22]]) put('cypress', x, z, 1.4, { scale: S * (0.85 + rng() * 0.3), sway: 0.5 });
scatter('cypress', 18, 1.4, () => ({ scale: S * (0.8 + rng() * 0.35), sway: 0.5 }));
scatter('tree', 26, 2.6, () => ({ scale: S * (0.85 + rng() * 0.3), cross: true, sway: 0.6 }));
for (const w of WHEAT) for (let k = 0; k < 3; k++) { const x = w.x0 + 1.5 + rng() * (w.x1 - w.x0 - 3), z = w.z0 + 1.5 + rng() * (w.z1 - w.z0 - 3); taken.push([x, z, 1.6]); piece('hay', x, z, { scale: S * (0.8 + rng() * 0.3), yaw: (rng() - 0.5) * 0.6 }); }
for (const [x, z] of [[-1, -4], [-5, -2], [26, 2], [9, 2], [38, -4]]) put('sunflowers', x, z, 1.8, { scale: S, yaw: (rng() - 0.5) * 0.4, sway: 0.5 });
scatter('sunflowers', 10, 1.8, () => ({ scale: S, yaw: (rng() - 0.5) * 0.4, sway: 0.5 }));
scatter('bush', 30, 1.5, () => ({ scale: S * (0.75 + rng() * 0.4), yaw: (rng() - 0.5) * 0.5 }), (x, z) => z > -2 && x > -14 && x < 46);
scatter('tree', 8, 2.6, () => ({ scale: S * (0.85 + rng() * 0.3), cross: true, sway: 0.6 }), (x, z) => z > -2 && x > -14 && x < 46);
scatter('bush', 70, 1.5, () => ({ scale: S * (0.75 + rng() * 0.4), yaw: (rng() - 0.5) * 0.5 }));

// ---- 6. фермер, участки ----
const doll = heroDoll(), heroH = popup(null, null, { node: doll, height: 3.1, x: START[0], z: START[1], sway: 0.2, scale: 1.9 });
H.setHero(heroH, { stride: doll.userData.stride });
const weedsOn = (p) => { p.weeds = [-2.3, -0.8, 0.8, 2.3].map((dx, k) => piece('weeds', p.x + dx + (rng() - 0.5) * 0.4, p.z + (k % 2 ? 0.9 : -0.6), { scale: 1.4 + rng() * 0.3, yaw: (rng() - 0.5) * 0.5, sway: 0.7 })); };
for (const p of PLOTS) if (p !== HOME) weedsOn(p);

H.noFoldTap = true;
H.start();
// всё встаёт волной от огорода за ~3 с (а не по одной детали — при 200 фигурках это 15 с)
for (const h of H.hinges) { const q = h.group.position; H.fold(h, true, 0.3 + Math.hypot(q.x - 19, q.z + 12) * 0.045 + rng() * 0.25); }

// ---- 7. почва: плоские карточки на земле, своя печать на каждый этап (печатаются один раз, дальше — клоны) ----
const SOIL = {
  cleared: (P) => { P.fill('#9a7444'); strokes(P, { colors: [VG.ochre, VG.umber, '#a8844a', VG.olive, '#7a5a34'], flow: flow.wave(1.5, 0.8), len: 0.4, width: 0.12, density: 1.3, relief: false }); },
  plowed: (P) => { P.fill('#5a3a2a'); strokes(P, { colors: [VG.umber, VG.violet, VG.rust, '#3a2440', '#6a4a3a'], flow: flow.slope(0), len: 0.5, width: 0.14, density: 1.6, curl: 0.15, jitter: 0.1, relief: false }); },
  fert: (P) => { SOIL.plowed(P); strokes(P, { colors: ['#2a1a10', '#3f2a18', VG.olive], flow: flow.wave(3, 1), len: 0.12, width: 0.1, density: 0.5, relief: false }); },
  sown: (P) => { SOIL.fert(P); strokes(P, { colors: [VG.cream, VG.lemon], flow: flow.slope(0), len: 0.08, width: 0.07, density: 0.25, relief: false }); },
  wet: (P) => { P.fill('#3a2a34'); strokes(P, { colors: ['#3a2440', VG.night, VG.umber, '#4a3048', VG.violet], flow: flow.slope(0), len: 0.5, width: 0.14, density: 1.6, curl: 0.15, jitter: 0.1, relief: false });
    strokes(P, { colors: [VG.sky, VG.ice, VG.cobalt], flow: flow.slope(0.2), len: 0.2, width: 0.07, density: 0.18, relief: false }); },
};
const soilPts = [[-PL.w / 2, -PL.d / 2], [PL.w / 2, -PL.d / 2], [PL.w / 2, PL.d / 2], [-PL.w / 2, PL.d / 2]];
const soilBase = {};
const soilMesh = (st) => {
  if (!soilBase[st]) { soilBase[st] = makeCard(soilPts, { paint: SOIL[st], paper: H.paper, thickness: 0.04, edgeWidth: 0.03, pxPerUnit: 36, seed: 77, back: false, folds: [] });
    soilBase[st].traverse((o) => { o.castShadow = false; o.receiveShadow = true; }); }
  const m = soilBase[st].clone(); m.rotation.x = -Math.PI / 2; return m;
};
function setSoil(p, st) {
  if (p.soil) { H.scene.remove(p.soil); p.soil = null; }
  if (!st) return;
  p.soil = soilMesh(st); p.soil.position.set(p.x, 0.035, p.z); H.scene.add(p.soil);
}

// ---- 8. игра ----
const CROP = {
  carrot: { name: 'морковь', emo: '🥕', cost: 2, gain: 7, grow: 14 },
  cabbage: { name: 'капуста', emo: '🥬', cost: 4, gain: 13, grow: 18 },
  pumpkin: { name: 'тыква', emo: '🎃', cost: 6, gain: 21, grow: 24 },
};
const WORK = { buy: 0.3, clear: 2.5, plow: 3, fert: 1.5, sow: 2, water: 1.5, harvest: 2 };
const F = window.__farm = { coins: 20, harvest: 0, seed: 'carrot', crows: [], plots: PLOTS, target: null, goal: 400, won: false, skin: 'day' };
const $ = (id) => document.getElementById(id);
const say = (t) => { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => el.classList.remove('on'), 2400); };
const price = () => 8 + 4 * PLOTS.filter((p) => p.owned).length;
const hud = () => { $('coins').textContent = F.coins; $('harv').textContent = F.harvest; $('land').textContent = PLOTS.filter((p) => p.owned).length + '/' + PLOTS.length;
  for (const b of document.querySelectorAll('#bar button')) b.classList.toggle('on', b.dataset.s === F.seed); };
for (const b of document.querySelectorAll('#bar button')) b.addEventListener('pointerdown', (e) => { e.stopPropagation(); F.seed = b.dataset.s; hud(); });
HOME.owned = true; HOME.st = 'plowed'; setSoil(HOME, 'plowed'); hud();

const rise = (k, x, z, o = {}) => { const h = piece(k, x, z, o); H.fold(h, true, o.delay || 0); return h; };
const drop = (h) => { h.dead = true; H.fold(h, false, 0); setTimeout(() => { h.group.parent && h.group.parent.remove(h.group); const k = H.hinges.indexOf(h); if (k >= 0) H.hinges.splice(k, 1); }, 1500); };
const rows = (p, kind) => { const out = []; for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) out.push(rise(kind, p.x - 2.4 + c * 1.6 + (r ? 0.5 : 0), p.z - 0.9 + r * 1.7, { yaw: 0, delay: (r * 4 + c) * 0.06, scale: kind === 'sprout' ? 2.6 : 2.3 })); return out; };
const clearCrop = (p) => { p.hs.forEach(drop); p.hs = []; };
// что сделает фермер на участке — следующий этап «как в жизни»
const next = (p) => !p.owned ? 'buy' : p.st === 'wild' ? 'clear' : p.st === 'cleared' ? 'plow' : p.st === 'plowed' ? 'fert' : p.st === 'fert' ? 'sow' : p.st === 'sown' ? 'water' : p.st === 'grow' ? (p.thirsty ? 'water' : null) : p.st === 'ripe' ? 'harvest' : null;
const LABEL = { buy: () => `🔒 ${price()}🪙`, clear: () => '🌿 чистить', plow: () => '⛏ пахать', fert: () => '💩 удобрить', sow: () => '🌱 сеять', water: () => '💧 полить', harvest: () => '🧺 собрать' };
function start(p) {
  const a = next(p);
  if (!a) return say(p.st === 'grow' ? `${CROP[p.crop].emo} растёт…` : 'Тут пока нечего делать');
  if (a === 'buy' && F.coins < price()) return say(`Участок стоит ${price()} 🪙 — не хватает`);
  if (a === 'fert' && F.coins < 1) return say('Не хватает 🪙 на удобрение');
  if (a === 'sow' && F.coins < CROP[F.seed].cost) return say(`Не хватает 🪙 на семена: ${CROP[F.seed].name}`);
  p.work = { a, t: 0 };
}
function finish(p, a) {
  if (a === 'buy') { F.coins -= price(); p.owned = true; say('Участок твой! Теперь расчисти его'); }
  else if (a === 'clear') { p.weeds.forEach(drop); p.weeds = []; p.st = 'cleared'; setSoil(p, 'cleared'); say('Расчищено. Дальше — вспахать'); }
  else if (a === 'plow') { p.st = 'plowed'; setSoil(p, 'plowed'); say('Вспахано. Дальше — удобрить'); }
  else if (a === 'fert') { F.coins -= 1; p.st = 'fert'; p.fert = true; setSoil(p, 'fert'); say('Удобрено: урожай будет больше. Дальше — посеять'); }
  else if (a === 'sow') { const c = CROP[F.seed]; F.coins -= c.cost; p.crop = F.seed; p.st = 'sown'; p.t = 0; setSoil(p, 'sown'); say(`Посеяно: ${c.name} ${c.emo}. Теперь полей`); }
  else if (a === 'water') { if (p.st === 'sown') { p.st = 'grow'; p.hs = rows(p, 'sprout'); } p.thirsty = false; p.wet = true; setSoil(p, 'wet'); say('Полито 💧 — растёт'); }
  else if (a === 'harvest') { const c = CROP[p.crop], g = Math.round(c.gain * (p.fert ? 1.5 : 1)); F.coins += g; F.harvest++; clearCrop(p); p.crop = null; p.st = 'cleared'; p.fert = false; p.wet = false; setSoil(p, 'cleared');
    say(`+${g} 🪙 — ${c.name}${p.fert ? '' : ''}. Землю снова пахать`); }
  hud();
}
// тап: ворона рядом — прогнать; участок — идти туда работать
const ray = new H.THREE.Raycaster(), ground = new H.THREE.Plane(new H.THREE.Vector3(0, 1, 0), 0), hit = new H.THREE.Vector3(), tmp = new H.THREE.Vector3();
let down = null;
H.renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
H.renderer.domElement.addEventListener('pointerup', (e) => { if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return; down = null;
  const r = H.renderer.domElement.getBoundingClientRect(); tapAt((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1, r); });
function tapAt(nx, ny, r = H.renderer.domElement.getBoundingClientRect()) {
  for (const c of F.crows) { if (c.st === 'flee') continue; tmp.copy(c.h.group.position); tmp.y += 1; tmp.project(H.camera);
    if (Math.hypot((tmp.x - nx) * r.width / 2, (tmp.y - ny) * r.height / 2) < 46) { c.st = 'flee'; say('Кыш!'); } }
  ray.setFromCamera({ x: nx, y: ny }, H.camera); if (!ray.ray.intersectPlane(ground, hit)) return;
  const p = PLOTS.find((q) => Math.abs(hit.x - q.x) < PL.w / 2 + 0.4 && Math.abs(hit.z - q.z) < PL.d / 2 + 0.4);
  if (p && p.work) return;
  for (const q of PLOTS) if (q.work && q !== p) q.work = null;   // ушёл — бросил работу
  F.target = p ? { x: p.x, z: p.z + PL.d / 2 + 0.9, p } : { x: hit.x, z: hit.z, p: null };
}
F.tapAt = tapAt; window.__H = H;
setTimeout(() => $('hint')?.classList.add('gone'), 9000);   // подсказка уходит сама
F.project = (x, y, z) => { tmp.set(x, y, z).project(H.camera); return [tmp.x, tmp.y]; };
F.heroPos = () => { const q = H.hero.group.position; return [q.x, q.z]; };
// ярлычки над участками: что дальше / прогресс
const tags = PLOTS.map(() => { const el = document.createElement('div'); el.className = 'tag paper'; document.body.appendChild(el); return el; });
function updateTags() {
  const r = H.renderer.domElement.getBoundingClientRect();
  PLOTS.forEach((p, i) => { const el = tags[i]; tmp.set(p.x, 0.6, p.z - PL.d / 2 - 0.2).project(H.camera);   // над дальней межой: не закрывает посевы
    if (tmp.z > 1 || Math.abs(tmp.x) > 1.1 || Math.abs(tmp.y) > 1.1) { el.style.display = 'none'; return; }
    let t;
    if (p.work) t = `⏳ ${Math.min(99, Math.round(p.work.t / WORK[p.work.a] * 100))}%`;
    else if (F.crows.some((c) => c.pl === p && c.st === 'peck')) t = '🐦 ворона!';
    else if (p.st === 'grow' && !p.thirsty) t = `${CROP[p.crop].emo} ${Math.round(p.t / CROP[p.crop].grow * 100)}%`;
    else { const a = next(p); t = a ? LABEL[a]() : ''; }
    el.style.display = t ? 'block' : 'none'; el.textContent = t; el.classList.toggle('mine', p.owned);
    el.style.left = (r.left + (tmp.x + 1) / 2 * r.width) + 'px'; el.style.top = (r.top + (1 - tmp.y) / 2 * r.height) + 'px'; });
}
let crowT = 25, body = doll.children[0];
H.onStep((t, dt) => {
  // фермер идёт к участку
  if (F.target && H.hero) { const q = H.hero.group.position, dx = F.target.x - q.x, dz = F.target.z - q.z, d = Math.hypot(dx, dz);
    F.target.tries = (F.target.tries || 0) + dt;
    if (d > 1.0 && F.target.tries < 12 && !(d < 1.8 && F.target.tries > 3)) window.__papercraft.steer(dx, dz);
    else { window.__papercraft.steer(null); if (F.target.p) start(F.target.p); F.target = null; } }
  // работа: фермер кланяется земле, пока идёт этап
  let working = false;
  for (const p of PLOTS) if (p.work) { working = true; p.work.t += dt; if (p.work.t >= WORK[p.work.a]) { const a = p.work.a; p.work = null; finish(p, a); } }
  if (body) body.rotation.x = working ? 0.22 + 0.16 * Math.sin(t * 9) : body.rotation.x * 0.8;
  // рост: только политое; на полпути земля сохнет — полей снова, иначе стоит
  for (const p of PLOTS) if (p.st === 'grow' && !p.thirsty) { const g = CROP[p.crop]; const was = p.t; p.t += dt;
    if (was < g.grow / 2 && p.t >= g.grow / 2) { p.thirsty = true; p.wet = false; setSoil(p, 'sown'); }
    if (p.t >= g.grow) { p.st = 'ripe'; clearCrop(p); p.hs = rows(p, p.crop); setSoil(p, 'plowed'); } }
  // вороны: к посевам и урожаю; клюют 7 с — и посев пропал
  crowT -= dt; const prey = PLOTS.filter((p) => ['sown', 'grow', 'ripe'].includes(p.st) && !F.crows.some((c) => c.pl === p));
  if (crowT <= 0 && prey.length) { crowT = 12 + Math.random() * 10; const pl = prey[Math.floor(Math.random() * prey.length)], sx = pl.x + (Math.random() < 0.5 ? -22 : 22);
    const h = piece('crow', sx, pl.z - 8, { yaw: 0, scale: 1.4 }); H.fold(h, true, 0); F.crows.push({ h, pl, st: 'fly', t: 0, y: 8 }); }
  for (const c of F.crows) { const g = c.h.group.position; c.t += dt;
    if (c.st === 'fly') { const tx = c.pl.x + 0.8, tz = c.pl.z - 0.3, dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz); g.x += dx / Math.max(d, 1e-3) * Math.min(d, 9 * dt); g.z += dz / Math.max(d, 1e-3) * Math.min(d, 9 * dt); c.y = Math.max(0.05, Math.min(8, d * 0.45)); if (d < 0.1) { c.st = 'peck'; c.t = 0; } }
    else if (c.st === 'peck') { c.y = 0.05 + Math.abs(Math.sin(c.t * 9)) * 0.18; const p = c.pl;
      if (!['sown', 'grow', 'ripe'].includes(p.st)) c.st = 'flee';
      else if (c.t > 7) { clearCrop(p); p.crop = null; p.st = 'plowed'; p.fert = false; p.thirsty = false; setSoil(p, 'plowed'); say('Ворона склевала посев!'); c.st = 'flee'; } }
    else { g.x += 11 * dt; g.z -= 7 * dt; c.y += 6 * dt; }
    g.y = c.y; }
  for (const c of F.crows.filter((c) => c.st === 'flee' && c.y > 12)) { drop(c.h); F.crows.splice(F.crows.indexOf(c), 1); }
  if (!F.won && F.coins >= F.goal) { F.won = true; say(`🏆 ${F.goal} 🪙! Дальше — соседи и захват участков`); }
  updateTags();
});

// ---- 9. скины: свет мира; при смене всё складывается и раскладывается заново ----
const SKINS = { day: { name: 'День', mood: 'day' }, golden: { name: 'Закат', mood: 'golden' }, dusk: { name: 'Сумерки', mood: 'dusk' }, night: { name: 'Звёздная ночь', mood: 'night' } };
let skinBusy = false;
function setSkin(k) {
  if (skinBusy || k === F.skin || !SKINS[k]) return; skinBusy = true;
  const from = SKINS[F.skin].mood, to = SKINS[k].mood; F.skin = k; skinUI();
  const hs = H.hinges.filter((h) => !h.dead && h !== H.hero), maxO = Math.max(0, ...hs.map((h) => h.order));
  for (const h of hs) H.fold(h, false, 0.05 + (maxO - h.order) * 0.02 + (h.jit || 0) * 0.3);
  const t0 = performance.now(), T = 1.4;
  const tick = () => { const k2 = Math.min(1, (performance.now() - t0) / 1000 / T); H.mixMood(from, to, k2 * k2 * (3 - 2 * k2));
    if (k2 < 1) return requestAnimationFrame(tick);
    for (const h of H.hinges.filter((h) => !h.dead && h !== H.hero)) H.fold(h, true, 0.05 + h.order * 0.05 + (h.jit || 0));
    setTimeout(() => { skinBusy = false; }, 1200); };
  setTimeout(tick, 600); say(`Скин: ${SKINS[k].name}`);
}
F.setSkin = setSkin;
const skinBox = $('skins');
function skinUI() { for (const b of skinBox.querySelectorAll('button')) b.classList.toggle('on', b.dataset.k === F.skin); }
for (const [k, s] of Object.entries(SKINS)) { const b = document.createElement('button'); b.className = 'paper'; b.dataset.k = k; b.textContent = s.name;
  b.addEventListener('pointerdown', (e) => { e.stopPropagation(); setSkin(k); skinBox.classList.remove('open'); }); skinBox.appendChild(b); }
$('skinBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); skinBox.classList.toggle('open'); });
skinUI();
