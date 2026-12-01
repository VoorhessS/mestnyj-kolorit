// Пробник стиля «ван Гог» для бумажной фермы: свои фигурки и печатная земля из мазков (vg.html).
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { createHarness } from './harness.js';
import { VG, flow, strokes, outline, groundStrokes, OPT } from './vg.js';
const TONE = { bright: { saturation: 1.3, contrast: 1.2, exposure: 0.88 }, calm: { saturation: 0.78, contrast: 1.0, exposure: 0.84, tint: [1.03, 1.0, 0.95] } }[OPT.tone] || {};
const LABEL = [{ 1.6: 'мазки крупнее', 0.6: 'мазки мельче' }[OPT.size], { bright: 'ярче', calm: 'спокойнее' }[OPT.tone]].filter(Boolean).join(' · ') || 'как было';
document.getElementById('hint').textContent = 'ван Гог: ' + LABEL;

const D = P2.draw2;
const riverX = (z) => -17 - z * 0.45 + Math.sin(z * 0.2) * 2.2;
const pathX = (z) => 4 + z * 0.55 + Math.sin(z * 0.18 + 1) * 2.4;
const PLOTS = [[-1, -4], [4, -4], [9, -4]];
const WHEAT = { x0: 11, x1: 22, z0: -2, z1: 6 };

const H = createHarness({ ground: '#6f8f4a', view: { pitch: 52, dist: 58, target: [0, 1.5, -5], closer: 1.25 }, bounds: { x0: -34, x1: 34, z0: -34, z1: 20 },
  subject: [2, -6], light: { key: '#fff1d6', fill: '#d6e2f2', leak: '#2a3a7a' },
  lens: { greenDesat: 0, saturation: 1.04, contrast: 1.12, tint: [1.0, 1.0, 1.0], shadowTint: '#1a2460', aoTint: '#1f2a66', haze: '#bfd0e8', edgeLineColor: '#2a3570', ...TONE } });

// ---- земля: мазки во все стороны, завитки, тропинка, река, грядки, пшеница ----
const SW = [[-20, -22, 7, 1], [6, -24, 8, -1], [22, -12, 6, 1], [-6, 10, 7, -1], [24, 12, 6, 1], [-26, 2, 6, -1], [8, 2, 9, 1]];
H.printGround((ctx) => {
  const { g, X, Z, ppu } = ctx, B = H.bounds;
  groundStrokes(ctx, { x0: B.x0, x1: B.x1, z0: B.z0, z1: B.z1, colors: [VG.sap, VG.olive, VG.emerald, VG.viridian, VG.mint, VG.sap, VG.emerald, VG.ochre], flow: flow.swirls(SW), len: 0.6, width: 0.17, density: 1.1, curl: 0.9 });
  groundStrokes(ctx, { x0: B.x0, x1: B.x1, z0: B.z0, z1: B.z1, colors: [VG.lemon, VG.sky], flow: flow.swirls(SW), len: 0.4, width: 0.12, density: 0.06, curl: 0.9 });   // редкие искры жёлтого и голубого
  // пшеничное поле
  groundStrokes(ctx, { ...WHEAT, colors: [VG.chrome, VG.lemon, VG.ochre, VG.orange], flow: flow.wave(0.8, 0.35), len: 0.7, width: 0.18, density: 1.6 });
  // грядки: фиолетово-бурые борозды
  for (const [px, pz] of PLOTS) groundStrokes(ctx, { x0: px - 2, x1: px + 2, z0: pz - 1.4, z1: pz + 1.4, colors: [VG.umber, VG.violet, VG.rust, '#3a2440'], flow: flow.slope(0), len: 0.7, width: 0.18, density: 1.8, curl: 0.2, jitter: 0.12 });
  // тропинка: светлые мазки вдоль
  const onPath = (x, z) => Math.abs(x - pathX(z)) < 1.4;
  groundStrokes(ctx, { x0: B.x0, x1: B.x1, z0: B.z0, z1: B.z1, inside: onPath, colors: [VG.cream, VG.white, VG.lemon, VG.ochre], flow: (x, z) => Math.atan2(1, 0.55) + 0.25 * Math.sin(z), len: 0.6, width: 0.17, density: 2.2 });
  // река: кобальт, ультрамарин и белые завитки
  const inRiver = (x, z) => Math.abs(x - riverX(z)) < 2.6;
  groundStrokes(ctx, { x0: B.x0, x1: B.x1, z0: B.z0, z1: B.z1, inside: inRiver, colors: [VG.cobalt, VG.ultra, VG.sky, VG.night, VG.ice], flow: flow.swirls([[-14, -26, 3, 1], [-17, -14, 3, -1], [-20, -2, 3, 1], [-23, 10, 3, -1]]), len: 0.6, width: 0.17, density: 2.4, curl: 1.0 });
  groundStrokes(ctx, { x0: B.x0, x1: B.x1, z0: B.z0, z1: B.z1, inside: (x, z) => { const d = Math.abs(x - riverX(z)); return d > 2.3 && d < 3.0; }, colors: [VG.ink, VG.cobalt], flow: () => Math.atan2(1, -0.45), len: 0.7, width: 0.16, density: 2.5, shadow: false });
}, { ppu: 22 });

// ---- фигурки ----
const card = (draw, w, h, name) => P2.fromDrawing(draw, { w, h, name });
const SHAPES = {
  cypress: card((g) => { const N = 30, pts = []; for (let i = 0; i <= N; i++) { const t = i / N, w = 1.35 * (1 - t) ** 0.75 * Math.min(1, 0.55 + t * 3); pts.push([-w / 2 + 0.12 * Math.sin(t * 9) + 0.25 * t * t, t * 6.2]); }
    for (let i = N; i >= 0; i--) { const t = i / N, w = 1.35 * (1 - t) ** 0.75 * Math.min(1, 0.55 + t * 3); pts.push([w / 2 + 0.12 * Math.sin(t * 9 + 1) + 0.25 * t * t, t * 6.2]); } D.poly(g, pts); }, 1.8, 6.4, 'cypress'),
  tree: card((g) => { D.rect(g, -0.2, 0, 0.4, 1.8); D.ell(g, 0, 2.9, 1.55, 1.25); D.ell(g, -1.0, 2.4, 0.85, 0.7); D.ell(g, 1.05, 2.5, 0.85, 0.75); D.ell(g, 0.2, 3.7, 0.9, 0.6); }, 3.8, 4.5, 'vgtree'),
  bush: card((g) => { D.ell(g, 0, 0.55, 1.3, 0.62); D.ell(g, -0.7, 0.45, 0.6, 0.45); D.ell(g, 0.75, 0.5, 0.6, 0.5); D.rect(g, -1.4, 0, 2.8, 0.4); }, 3, 1.3, 'vgbush'),
  hay: card((g) => { D.ell(g, 0, 0.05, 1.6, 1.75); D.rect(g, -1.6, 0, 3.2, 0.1); }, 3.4, 1.9, 'hay'),
  house: card((g) => { D.rect(g, -1.6, 0, 3.2, 2.1); D.poly(g, [[-1.95, 2.0], [0, 3.7], [1.95, 2.0]]); D.rect(g, 0.75, 2.6, 0.38, 1.0); }, 4, 3.8, 'vghouse'),
  sunflowers: card((g) => { for (const [x, h] of [[-1.1, 2.0], [-0.35, 2.6], [0.4, 2.2], [1.1, 2.8]]) { D.rect(g, x - 0.06, 0, 0.12, h); D.ell(g, x, h, 0.42, 0.42); D.ell(g, x + 0.18, h * 0.5, 0.22, 0.1, 0.5); } D.rect(g, -1.3, 0, 2.6, 0.2); }, 3.2, 3.4, 'sunflowers'),
};
// вычисленные пиксели формы нужны paint'у, чтобы мазать по частям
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
};
const piece = (k, x, z, o = {}) => H.popup(SHAPES[k], PAINT[k], { x, z, ...o, scale: 1.8 * (o.scale || 1), solid: o.solid && o.solid * 1.8 });

// ---- раскладка ----
piece('house', -3, -10, { yaw: 0.15, solid: 1.6 });
piece('house', 6, -14, { yaw: -0.2, scale: 0.85, solid: 1.4 });
for (const [x, z, s] of [[-8, -12, 1], [-9.5, -9, 0.85], [11, -9, 1.1], [-6, -16, 0.9], [14, -16, 1]]) piece('cypress', x, z, { scale: s, sway: 0.5 });
for (const [x, z, s] of [[16, -6, 1], [-13, -16, 1.1], [2, -19, 1], [20, -12, 0.9], [-14, 2, 1]]) piece('tree', x, z, { scale: s, cross: true, sway: 0.6 });
for (const [x, z] of [[14, 1], [18, 3], [16.5, -1]]) piece('hay', x, z, { yaw: (x % 3) * 0.2 });
for (const [x, z] of [[-6, -2], [-3, 0.5], [0, -0.5]]) piece('sunflowers', x, z, { yaw: 0.1, sway: 0.5 });
for (const [x, z] of [[-11, -4], [8, -19], [-1, -14], [12, -12], [-8, 4], [3, 3], [22, -2], [-17, -10], [-4, -21]]) piece('bush', x, z, { yaw: (x * 7 % 5) * 0.1 });

H.start();
window.__vg = { H };
