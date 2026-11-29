// Бумажное сердце — пробная энциклопедия на papercraft (github.com/xikhar/papercraft, MIT).
// harness.js и papercraft/lib — из скилла как есть; этот файл — наш мир: грудная клетка изнутри.
//
// PAPER SPEC
// BRIEF    детская энциклопедия, один орган — сердце; всё как в «Бумажном теле»: 5 фактов с озвучкой, игра
//          «Качай кровь», тест из 3 вопросов, супер-факт. Телефон, портрет. Без эмодзи, без лиц у органов.
// SUBJECT  большое бумажное сердце на диафрагме, за ним лёгкие и трахея, по бокам рёбра; по полу бежит
//          круг кровообращения — артерия (красная) от сердца, вена (синяя) обратно, по ним катятся бумажные
//          эритроциты. Читатель сначала смотрит на сердце.
// STOCK    тёплый кремовый картон, тихое волокно
// PALETTE  пол #e9cbbd / #dcae9f, сердце #c8313d #a52331 #e15b5f, артерия #cf3a41, вена #4f6fb8 #7f9ad6,
//          лёгкие #e58f86 #f4c4b8, кость #f1e2c4 #d8c19a, жир #f0d27f, чернила #3d1a14, тень #7c2c2c
// LIGHT    тёплый ключ слева, ~55° от оси камеры и ~48° вверх, фронтальная подсветка 0.8, тень — бордовая
// LENS     fov 26, наклон 42-50, резкая полоса ~40 % кадра, размытие до 16 px
// FORMAT   телефон портрет (9:19.5), также ПК 16:9; камера на контроллере по «шотам» фактов
// GROUND   ткань: розовые размывы, жировые островки, сетка капилляров; торн-ленты артерии и вены
// LAYOUT   сердце в центре (0, 0); лёгкие x ±9, z −5; трахея за ними; диафрагма перед ними; рёбра по бокам;
//          ведущая линия — петля кровообращения к ближнему краю
// MOTION   подъём по сгибам; сердце бьётся наклоном на сгибе (толчок к камере), клапаны хлопают;
//          лёгкие дышат лёгким наклоном
// LIFE     эритроциты по петле, пузырьки кислорода от лёгких, «тук-тук» у клапанов
// TYPES    карточки и слоёные карточки (stack), сердце — карточка-коллаж на своём сгибе, клапаны на сгибах
//          на сердце, рёбра — дуги-карточки
// SOUND    шелест сгибов (harness), мягкий двойной «тук» синтезом
// BANNED   глянец, серые тени, наклейка-ореол, ровная заливка без слоёв
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { polarCameraPos } from 'papercraft/lib/paper-motion.js';
import { createHarness, MOODS } from './harness.js?v=0.5';
try { await Promise.all([document.fonts.load('800 40px Rubik'), document.fonts.load('600 40px Rubik')]); } catch (e) { /* the print falls back to Arial */ }

const C = {
  ground: '#e9cbbd', wash: '#dcae9f', washB: '#efd6c8', washC: '#d79f95',
  heart: '#c8313d', heartD: '#a52331', heartL: '#e15b5f', heartHi: '#ef8f88',
  art: '#cf3a41', artD: '#9e2430', vein: '#4f6fb8', veinL: '#7f9ad6', veinD: '#36508f',
  lung: '#e58f86', lungL: '#f4c4b8', lungD: '#c86a66', bone: '#f1e2c4', boneD: '#d8c19a', cart: '#dde3dc',
  fat: '#f0d27f', fatD: '#d9b156', ink: '#3d1a14', cream: '#fbf1dc', muscle: '#b9434a', muscleL: '#d4646a', tendon: '#efe1cc',
  oxy: '#cfe3f2',
};
const Q = new URLSearchParams(location.search);
const MOBILE = Q.has('mobile') || (!Q.has('desktop') && matchMedia('(pointer: coarse)').matches);
const H = createHarness({
  ground: C.ground, stock: '#f8efe4',
  bounds: { x0: -46, x1: 46, z0: -40, z1: 36 },
  view: { pitch: 46, dist: 60, fov: 26, target: [0, 5, 0], closer: 1.2 },
  autoOpen: false, roam: true, crossTurn: 40, pixelRatio: MOBILE ? 1.35 : 2,
  light: { leak: '#8a3434', key: '#ffd9b8', fill: '#f4d6cc', ground: '#b88a80', mapSize: Q.has('hq') ? 4096 : MOBILE ? 1024 : 2048, shadowExtent: 40 },
  lens: { taps: MOBILE ? 22 : 40, ao: MOBILE ? 0.9 : 1.2, haze: '#e2b4a6', hazeStart: 40, hazeEnd: 110, hazeAmount: 0.25, focusBand: 0.34, ramp: 0.32, maxBlur: 14, saturation: 1.0, greenDesat: 0, exposure: 0.84 },
  moods: MOODS,
});
const rnd0 = P2.rng(7);
const rnd = () => rnd0();
const between = (a, b) => a + rnd() * (b - a);

// ---------- helpers: a tube (a filled band along a polyline) for vessels, bronchi and ribs -----------------------------
function tubePoly(path, w0, w1 = w0) {
  const L = [], R = [];
  path.forEach(([x, y], i) => {
    const [ax, ay] = path[Math.max(0, i - 1)], [bx, by] = path[Math.min(path.length - 1, i + 1)];
    const tx = bx - ax, ty = by - ay, n = Math.hypot(tx, ty) || 1, w = (w0 + (w1 - w0) * i / Math.max(1, path.length - 1)) / 2;
    L.push([x - ty / n * w, y + tx / n * w]); R.push([x + ty / n * w, y - tx / n * w]);
  });
  return [...L, ...R.reverse()];
}
function fillPoly(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }
function tube(g, path, w0, w1 = w0, caps = true) {
  fillPoly(g, tubePoly(path, w0, w1));
  if (caps) { const [x0, y0] = path[0], [x1, y1] = path[path.length - 1]; g.beginPath(); g.arc(x0, y0, w0 / 2, 0, 7); g.arc(x1, y1, w1 / 2, 0, 7); g.fill(); }
}
const bez = (p0, p1, p2, p3, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, m = 1 - t; return [m * m * m * p0[0] + 3 * m * m * t * p1[0] + 3 * m * t * t * p2[0] + t * t * t * p3[0], m * m * m * p0[1] + 3 * m * m * t * p1[1] + 3 * m * t * t * p2[1] + t * t * t * p3[1]]; });
const quad = (p0, p1, p2, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, m = 1 - t; return [m * m * p0[0] + 2 * m * t * p1[0] + t * t * p2[0], m * m * p0[1] + 2 * m * t * p1[1] + t * t * p2[1]]; });
function heartPathPts() {     // anatomical-ish cartoon heart, apex down and to the body's left (the viewer's right)
  return [
    ...bez([1.6, 0.5], [-2.6, 1.9], [-5.6, 5.4], [-5.0, 8.8]),
    ...bez([-5.0, 8.8], [-4.6, 11.4], [-1.8, 12.2], [-0.4, 10.9]),
    ...bez([-0.4, 10.9], [1.0, 12.6], [5.0, 12.4], [5.6, 9.2]),
    ...bez([5.6, 9.2], [6.2, 5.6], [4.0, 2.2], [1.6, 0.5]),
  ];
}

// ---------- the printed ground ------------------------------------------------------------------------------------
const ART = P2.pathLine([[2.6, 3.2], [8.5, 7], [11.5, 13], [8, 19.5], [1.5, 22.5]]);
const VEIN = P2.pathLine([[-1.5, 22.5], [-8, 19.5], [-11.5, 13], [-8.5, 7], [-2.6, 3.2]]);
const BODY = [0, 23.5];   // the capillary bed at the near end of the loop: where blood gives oxygen to the body
H.printGround(({ g, ppu, X, Z, rnd: r, washes, torn, bandOf, line, drifts }) => {
  washes([C.wash, C.washB, C.washB, C.washC, C.wash]);
  // fat islands: torn yellow paper with a few cells printed on them
  for (let k = 0; k < 26; k++) {
    const cx = (r() - 0.5) * 86, cz = -36 + r() * 70;
    if (Math.hypot(cx, cz - 2) < 15) continue;
    const rr = 1.6 + r() * 3.2, pts = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 6.283; return [cx + Math.cos(a) * rr * (1 + 0.18 * Math.sin(a * 3 + k)), cz + Math.sin(a) * rr * 0.7 * (1 + 0.15 * Math.cos(a * 2 + k))]; });
    torn(pts, P2.rgba(C.fat, 0.85), 'rgba(255,246,226,0.8)');
    g.strokeStyle = P2.rgba(C.fatD, 0.5); g.lineWidth = 0.09 * ppu;
    for (let q = 0; q < 5; q++) { const a = r() * 6.283, d = r() * rr * 0.6; g.beginPath(); g.arc(X(cx + Math.cos(a) * d), Z(cz + Math.sin(a) * d * 0.7), (0.35 + r() * 0.3) * ppu, 0, 7); g.stroke(); }
  }
  // capillary net: fine red and blue threads gathered in drifts
  drifts((x, y) => {
    const red = r() < 0.55; g.strokeStyle = P2.rgba(red ? C.art : C.vein, 0.35); g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y);
    let px = x, py = y; for (let s = 0; s < 3; s++) { px += (r() - 0.5) * 14; py += (r() - 0.5) * 14; g.lineTo(px, py); } g.stroke();
  }, { n: 14000, inside: 0.7, outside: 0.02 });
  // the body's capillary bed where the loop turns: a pale torn patch with a dense net
  const bed = Array.from({ length: 30 }, (_, i) => { const a = i / 30 * 6.283; return [BODY[0] + Math.cos(a) * 6.5 * (1 + 0.08 * Math.sin(a * 4)), BODY[1] + Math.sin(a) * 3.2]; });
  torn(bed, P2.rgba('#f3d9cc', 0.9));
  for (let k = 0; k < 160; k++) { const a = r() * 6.283, d = Math.sqrt(r()), x = BODY[0] + Math.cos(a) * 6 * d, z = BODY[1] + Math.sin(a) * 2.8 * d; const red = x > 0;
    g.strokeStyle = P2.rgba(red ? C.art : C.vein, 0.55); g.lineWidth = 0.08 * ppu; g.beginPath(); g.moveTo(X(x), Z(z)); g.lineTo(X(x + (r() - 0.5) * 1.6), Z(z + (r() - 0.5) * 1.2)); g.stroke(); }
  // the artery and the vein: torn ribbons with a pale fringe, a darker channel and a highlight
  for (const [P, col, dark, light] of [[ART, C.art, C.artD, '#f08c86'], [VEIN, C.vein, C.veinD, C.veinL]]) {
    torn(bandOf(P.pts, 1.9), '#f6e3d6');
    torn(bandOf(P.pts, 1.45), col, 'rgba(255,240,228,0.55)');
    line(P.pts, 0.9, P2.rgba(dark, 0.45));
    line(P.pts.map(([x, z]) => [x - 0.45, z - 0.45]), 0.22, P2.rgba(light, 0.7));
  }
});

// ---------- pieces --------------------------------------------------------------------------------------------------
const HEART_Z = 1.2;
// the heart: one collage card on its own hinge, wrapped in a pump group that tilts it on each beat
const [heartPts, heartPaint] = P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.heartD); g.fillRect(0.4, 0, 2.2, 1.2);                          // a short tab at the apex: it stands on it
  g.fillStyle = ink(C.heart); fillPoly(g, heartPathPts());
  g.fillStyle = ink(C.heartD); g.beginPath(); g.ellipse(2.9, 6.2, 2.4, 3.9, -0.35, 0, 7); g.fill();     // left ventricle, in shade
  g.fillStyle = ink(C.heartL); g.beginPath(); g.ellipse(-2.9, 8.6, 1.9, 2.4, 0.3, 0, 7); g.fill();       // right atrium, lit
  g.fillStyle = ink(C.fat); fillPoly(g, tubePoly(quad([-1.2, 10.6], [0.6, 6.4], [2.2, 2.4]), 1.15, 0.6));  // the groove with fat
  g.fillStyle = ink(C.art); fillPoly(g, tubePoly(quad([-1.0, 10.4], [0.7, 6.4], [2.1, 2.7]), 0.42, 0.22)); // coronary artery
  g.fillStyle = ink(C.vein); fillPoly(g, tubePoly(quad([-0.3, 10.0], [1.3, 6.6], [2.6, 3.4]), 0.3, 0.16));
  g.fillStyle = ink(C.heartHi); fillPoly(g, tubePoly(bez([-4.7, 6.4], [-5.0, 8.6], [-4.2, 10.6], [-2.4, 11.2], 16), 0.25, 0.7));   // a lit edge
}, { w: 12.6, h: 13.2, res: 60, name: 'heart' });
const heartPrint = (P) => { heartPaint(P); P.marks('wave', { color: P2.shade(C.heartD, -0.25), alpha: 0.28, size: 0.05, angle: 0.4 }); P.rim(); };
// the great vessels behind the heart: aorta arch (red), pulmonary trunk and the two venae cavae (blue)
const [vesPts, vesPaint] = P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.vein); tube(g, [[-3.6, 4], [-3.7, 9], [-3.6, 16.5]], 2.0);                       // superior vena cava
  g.fillStyle = ink(C.artD); fillPoly(g, [...bez([0.4, 6], [0.2, 17.4], [5.6, 17.6], [5.4, 9])]);           // the arch's inside, in shade
  g.fillStyle = ink(C.art); tube(g, [...bez([0.4, 6], [0.2, 17.4], [5.6, 17.6], [5.4, 9])], 2.3);         // aorta arch
  g.fillStyle = ink(C.art); tube(g, [[1.4, 15.6], [1.0, 19]], 0.9); tube(g, [[2.9, 16.2], [2.9, 19.6]], 0.85); tube(g, [[4.3, 15.6], [4.8, 18.8]], 0.85);
  g.fillStyle = ink(C.vein); tube(g, [...bez([1.0, 7], [0.4, 12], [-1.2, 13.4], [-3.2, 13.2])], 1.9);   // pulmonary trunk to the left
  g.fillStyle = ink(C.vein); g.fillRect(-0.6, 0, 2.2, 7);                                                // a stalk the heart hides
}, { w: 18, h: 21, res: 50, name: 'vessels' });

// lungs: the right lung (viewer's left) bigger with three lobes, the left one smaller with the cardiac notch
function lungPiece(side) {
  const s = side;           // -1: viewer's left (the body's right lung), +1: viewer's right
  const big = s < 0;
  return P2.drawnPiece((g, ink) => {
    const w = big ? 4.6 : 4.0, h = big ? 13.5 : 12.6;
    g.fillStyle = ink(C.lungD);
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, a = Math.PI * t;     // outer edge: from the base out and up to the apex and back down the inside
      pts.push([s * (0.6 + Math.sin(a) * w * (1 - 0.25 * t)), Math.max(0, h * (1 - Math.cos(a)) / 2 + (t < 0.5 ? 0 : 0))]);
    }
    const outline = [[s * 0.4, 0], [s * w * 1.05, 0], ...Array.from({ length: 30 }, (_, i) => { const t = i / 29; return [s * (w * 1.05 - w * 0.75 * t * t), 0.6 + t * (h - 1.2)]; }),
      [s * 1.6, h], [s * 0.6, h - 1.4], [s * 0.5, 7], ...(big ? [[s * 0.4, 3]] : [[s * 1.6, 5.2], [s * 1.4, 2.6], [s * 0.6, 1.4]])];
    g.fillStyle = ink(C.lung); fillPoly(g, outline);
    g.fillStyle = ink(C.lungL); g.beginPath(); g.ellipse(s * (w * 0.62), h * 0.58, w * 0.3, h * 0.26, s * -0.15, 0, 7); g.fill();
    // fissures between the lobes: thin darker strips
    g.fillStyle = ink(C.lungD); fillPoly(g, tubePoly(quad([s * 0.9, h * 0.72], [s * w * 0.55, h * 0.5], [s * w * 1.0, h * 0.18]), 0.34, 0.24));
    if (big) fillPoly(g, tubePoly(quad([s * 1.2, h * 0.46], [s * w * 0.6, h * 0.44], [s * w * 1.0, h * 0.42]), 0.28, 0.2));
    // the bronchial tree in cream
    g.fillStyle = ink(C.cream);
    const root = [s * 0.4, h * 0.6];
    tube(g, [root, [s * 1.6, h * 0.55], [s * 2.4, h * 0.52]], 0.7, 0.5);
    for (const [ax, ay, bx, by] of [[2.4, 0.52, 3.3, 0.74], [2.4, 0.52, 3.6, 0.36], [1.6, 0.55, 2.0, 0.24], [3.3, 0.74, 3.0, 0.88], [3.3, 0.74, 3.9, 0.66], [3.6, 0.36, 3.2, 0.18], [3.6, 0.36, 4.0, 0.3], [2.0, 0.24, 2.6, 0.12]])
      tube(g, [[s * ax * (w / 4.6), h * ay], [s * bx * (w / 4.6), h * by]], 0.36, 0.24);
  }, { w: 11.5, h: 14.5, res: 50, name: big ? 'lungR' : 'lungL' });
}
const lungPrint = (paint) => (P) => { paint(P); P.marks('scallop', { color: P2.shade(C.lung, 0.35), alpha: 0.35, size: 0.05 }); P.marks('dot', { color: P2.shade(C.lungD, -0.2), alpha: 0.25, size: 0.04, density: 0.6 }); P.rim(); };
// trachea: a cream tube with cartilage rings, splitting into two bronchi
const [trPts, trPaint] = P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.cart); tube(g, [[0, 18.6], [0, 12.4]], 2.0, 2.2);
  g.fillStyle = ink(C.cart); tube(g, [...quad([0, 12.8], [-2.4, 11.4], [-4.8, 8.4])], 1.6, 1.2); tube(g, [...quad([0, 12.8], [2.4, 11.6], [4.4, 8.8])], 1.5, 1.1);
  g.fillStyle = ink(P2.shade(C.cart, -0.12)); g.fillRect(-0.9, 0, 1.8, 12.4);    // a stalk to the page, hidden behind
  g.fillStyle = ink('#c9d0c8', 'print');
  for (let y = 13.2; y < 18.4; y += 0.85) g.fillRect(-1.05, y, 2.1, 0.28);
}, { w: 11, h: 20.5, res: 50, name: 'trachea' });
// diaphragm: a DOUBLE dome of muscle, a hump under each lung and a dip in the middle where the heart rests on the
// pale central tendon; muscle fibres run from the rim up toward the tendon
const DIA_W = 27;
const diaProf = (x, k = 1) => { const ax = Math.abs(x), hump = Math.max(0, Math.cos(((ax - 7.2) / 6.2) * Math.PI / 2)) ** 1.3, env = Math.max(0, 1 - (ax / (DIA_W / 2)) ** 6);
  return env * (1.7 + 3.1 * hump) * k; };
const diaLine = (k, w = DIA_W) => { const p = [[-w / 2, 0], [w / 2, 0]]; for (let i = 40; i >= 0; i--) { const x = (i / 40 - 0.5) * w; p.push([x, diaProf(x * DIA_W / w, k)]); } return p; };
const [diaPts, diaPaint] = P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.muscle); fillPoly(g, diaLine(1));
  g.fillStyle = ink(C.muscleL); fillPoly(g, diaLine(0.8, DIA_W * 0.86));
  g.fillStyle = ink(C.tendon); g.beginPath();                                   // the central tendon: a pale trefoil
  for (const [cx, cy, rx, ry] of [[0.6, 0.85, 2.6, 0.95], [-1.7, 0.7, 1.7, 0.8], [2.9, 0.7, 1.7, 0.8]]) { g.moveTo(cx + rx, cy); g.ellipse(cx, cy, rx, ry, 0, 0, 7); }
  g.fill();
}, { w: DIA_W + 1, h: 5.6, res: 40, name: 'diaphragm' });
const diaPrint = (P) => { diaPaint(P);
  P.draw((g) => {                                                               // fibres: from the rim toward the tendon
    g.strokeStyle = P2.rgba(P2.shade(C.muscle, -0.4), 0.42); g.lineWidth = 0.07; g.lineCap = 'round';
    for (let i = 0; i <= 34; i++) { const x = (i / 34 - 0.5) * (DIA_W - 1.2), top = diaProf(x) * 0.94, tx = 0.6 + (x - 0.6) * 0.42;
      if (Math.abs(x) < 3.6) continue; g.beginPath(); g.moveTo(x, top); g.quadraticCurveTo(x * 0.85, top * 0.55, tx + Math.sign(x) * 2.4, 0.5); g.stroke(); }
  });
  P.rim(); };
// a rib: a curved bone band with a pale cartilage end
function ribPiece(k, side) {
  return P2.drawnPiece((g, ink) => {
    const h = 9 + k * 0.6, w = 5.2;
    const arc = quad([0, 0.4], [side * w * 1.1, h * 0.55], [side * w * 0.25, h]);
    g.fillStyle = ink(C.bone); tube(g, arc, 1.25, 1.0);
    g.fillStyle = ink(C.cart); tube(g, arc.slice(-5), 0.95, 0.9);
    g.fillStyle = ink(C.boneD); fillPoly(g, tubePoly(arc.slice(2, -6).map(([x, y]) => [x - side * 0.22, y]), 0.3, 0.22));
    g.fillStyle = ink(C.boneD); g.fillRect(-0.9, 0, 1.8, 0.9);
  }, { w: 12.5, h: 11.5, res: 50, name: 'rib' });
}
// a fat lump: lumpy yellow cluster
const fatPiece = (w) => P2.drawnPiece((g, ink) => {
  const r = w * 0.17, rows = [[3, 0], [3, 1], [2, 2], [1, 3]];
  g.fillStyle = ink(C.fatD); g.beginPath(); for (const [n, k] of rows) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * r * 1.7, y = r + k * r * 1.45; g.moveTo(x + r * 1.08, y); g.arc(x, y, r * 1.08, 0, 7); } g.fill();
  g.fillStyle = ink(C.fat); g.beginPath(); for (const [n, k] of rows.slice(1)) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * r * 1.7 - r * 0.1, y = r + k * r * 1.45 + r * 0.08; g.moveTo(x + r * 0.78, y); g.arc(x, y, r * 0.78, 0, 7); } g.fill();
  g.fillStyle = ink('#f8e7b4'); g.beginPath(); for (const [n, k] of rows.slice(2)) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * r * 1.7 - r * 0.32, y = r + k * r * 1.45 + r * 0.3; g.moveTo(x + r * 0.26, y); g.arc(x, y, r * 0.26, 0, 7); } g.fill();
  g.fillStyle = ink(C.fatD); g.fillRect(-w * 0.4, 0, w * 0.8, r * 0.6);
}, { w: w * 1.2, h: w * 1.1, res: 60, name: 'fat' });
// a vessel sprout: a small branching tuft, red or blue
const sproutPiece = (col, h) => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(col); tube(g, [[0, 0], [0.1, h * 0.55]], 0.6, 0.45);
  tube(g, [[0.1, h * 0.5], [-h * 0.35, h * 0.95]], 0.42, 0.3); tube(g, [[0.1, h * 0.5], [h * 0.38, h * 0.85]], 0.42, 0.3); tube(g, [[0.05, h * 0.3], [h * 0.3, h * 0.5]], 0.34, 0.26);
  g.fillStyle = ink(P2.shade(col, 0.3)); g.beginPath(); g.arc(-h * 0.35, h * 0.95, 0.26, 0, 7); g.arc(h * 0.38, h * 0.85, 0.26, 0, 7); g.fill();
}, { w: h * 1.1, h: h * 1.1, res: 60, name: 'sprout' });

// ---------- place the world ----------------------------------------------------------------------------------------
const pieces = { heart: null, valves: [], lungs: [], ribs: [], fill: [], signs: {} };
// the pump: a group the heart card sits in; it tilts toward the camera on each beat
const heartCard = makeCard(heartPts, { paint: heartPrint, paper: H.paper, thickness: 0.1, edgeWidth: 0.08, pxPerUnit: 52, seed: 11, back: 'kraft' });
const pump = new THREE.Group(); pump.add(heartCard);
pieces.heart = H.popup(null, null, { node: pump, height: 12, x: 0.3, z: HEART_Z, yaw: 0, order: 3, level: true });
pieces.vessels = H.popup(vesPts, (P) => { vesPaint(P); P.rim(); }, { x: -0.2, z: HEART_Z - 1.6, yaw: 0, res: 1.2, order: 3.4, level: true });
pieces.trachea = H.popup(trPts, (P) => { trPaint(P); P.rim(); }, { x: 0, z: -6.4, yaw: 0, order: 4.2 });
const [lRp, lRpaint] = lungPiece(-1), [lLp, lLpaint] = lungPiece(1);
pieces.lungs.push(H.popup(lRp, lungPrint(lRpaint), { x: -5.6, z: -4.4, yaw: 0.12, scale: 1.12, order: 3.8 }));
pieces.lungs.push(H.popup(lLp, lungPrint(lLpaint), { x: 6.2, z: -4.2, yaw: -0.12, scale: 1.12, order: 3.8 }));
const DIA_Z = HEART_Z + 3.4;
pieces.dia = H.popup(diaPts, diaPrint, { x: 0.4, z: DIA_Z, yaw: 0, order: 2.2, level: true });
// valves: two small leaflets on the heart's top edge (a deck on the card: they rise with it and snap on each beat)
const valveDeck = new THREE.Group(); valveDeck.position.set(0, 0, 0.12); heartCard.add(valveDeck);
const cusps = (n, w) => P2.drawnPiece((g, ink) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w / n; g.fillStyle = ink(i % 2 ? '#f6e6cf' : C.cream); fillPoly(g, [[x - w / n * 0.55, 0], [x + w / n * 0.55, 0], [x + w / n * 0.2, w * 0.42], [x, w * 0.55], [x - w / n * 0.2, w * 0.42]]); } }, { w: w * 1.2, h: w * 0.7, res: 80, name: 'cusps' });
const cuspA = cusps(3, 2.2), cuspB = cusps(2, 1.7);
pieces.valves.push(H.popup(cuspA[0], (P) => { cuspA[1](P); P.rim(); }, { x: 2.7, z: 0, parent: valveDeck, yaw: 0, order: 3.05 }));
pieces.valves.push(H.popup(cuspB[0], (P) => { cuspB[1](P); P.rim(); }, { x: -1.2, z: 0, parent: valveDeck, yaw: 0, order: 3.05 }));
pieces.valves[0].group.position.y = 11.0; pieces.valves[1].group.position.y = 10.4;
// ribs: four on each side, standing in a curve
for (const side of [-1, 1]) for (let k = 0; k < 4; k++) {
  const [rp, rpaint] = ribPiece(k, side), z = -13 + k * 3.4, x = side * (12.6 + Math.sin(k * 0.9) * 0.5 + k * 0.3);
  pieces.ribs.push(H.popup(rp, (P) => { rpaint(P); P.rim(); }, { x, z, yaw: side * -0.1, order: 4 + (3 - k) * 0.2 }));
}
// fill: fat lumps and vessel sprouts in groups round the edges (kept off the loop and the organs)
const nearLoop = (x, z) => Math.min(ART.dist(x, z), VEIN.dist(x, z)) < 2.6;
const clear = (x, z) => !nearLoop(x, z) && Math.hypot(x - 0.3, (z - HEART_Z) * 1.2) > 9 && !(Math.abs(x) < 10 && z < -1 && z > -9) && Math.hypot(x - BODY[0], (z - BODY[1]) * 1.6) > 7;
const fatPrints = [3.6, 3.0, 2.5].map((w) => fatPiece(w));
const sproutPrints = [[C.art, 3.4], [C.vein, 3.0], [C.art, 2.4], [C.veinL, 2.6]].map(([c, h]) => sproutPiece(c, h));
const groups = [[-20, -14], [19, -15], [-23, 2], [22, 3], [-18, 13], [18, 14], [-10, 26], [11, 27], [-27, 20], [27, 22], [-6, -16], [7, -17], [-30, -6], [30, -5]];
const placed = [];
for (const [gx, gz] of groups) {
  for (let i = 0; i < 9; i++) {
    const x = gx + (rnd() - 0.5) * 8, z = gz + (rnd() - 0.5) * 6;
    if (!clear(x, z) || placed.some(([px, pz]) => Math.hypot(px - x, pz - z) < 4.6)) continue;
    placed.push([x, z]);
    const fat = rnd() < 0.5, [pp, pnt] = fat ? fatPrints[Math.floor(rnd() * 3)] : sproutPrints[Math.floor(rnd() * 4)];
    pieces.fill.push(H.popup(pp, (P) => { pnt(P); P.rim(); }, { x, z, scale: between(0.85, 1.15), sway: fat ? 0 : 0.5, res: 0.8 }));
  }
}

// ---------- props that rise for one fact each ---------------------------------------------------------------------
const FONT = 'Rubik, Arial, sans-serif';
const text = (g, str, x, y, size, col, weight = 700) => { g.save(); g.translate(x, y); g.scale(1, -1); g.font = `${weight} ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(str, 0, 0); g.restore(); };
const SKIN = '#eab48f', SKIND = '#cf9068', SKINL = '#f6cfae';
// fact 1: a fist the size of the heart
const [fistPts, fistPaint] = P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(SKIND); g.fillRect(-2.0, 0, 4.0, 3.2);                                       // the wrist
  g.fillStyle = ink(SKIN); g.beginPath(); g.roundRect(-3.4, 2.4, 6.8, 6.2, 2.0); g.fill();         // the back of the hand
  g.fillStyle = ink(SKINL); for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(-3.3 + i * 1.66, 6.4, 1.6, 3.6, 0.8); g.fill(); }   // knuckles and fingers
  g.fillStyle = ink(SKIN); g.beginPath(); g.roundRect(-3.9, 4.0, 5.2, 2.0, 1.0); g.fill();         // the thumb across
  g.fillStyle = ink(SKIND); for (let i = 0; i < 3; i++) g.fillRect(-1.75 + i * 1.66, 7.0, 0.1, 2.6);
}, { w: 8.6, h: 10.6, res: 60, name: 'fist' });
// fact 2: a sign with the count, a sun and a moon
const signShape = (w, h) => [[-0.35, 0], [0.35, 0], [0.35, h - 0.2], [w / 2, h - 0.2], [w / 2, h + 3.4], [-w / 2, h + 3.4], [-w / 2, h - 0.2], [-0.35, h - 0.2]];
const signPaint = (lines, col, deco) => (P) => {
  const { g, box } = P;
  P.fill('#9a6a44');
  P.layer((gg) => { gg.fillRect(box.x0 - 1, box.y1 - 3.6, box.w + 2, 3.7); }, col, { rim: 0.6 });
  P.layer((gg) => { gg.fillRect(box.x0 + 0.35, box.y1 - 3.25, box.w - 0.7, 3.0); }, C.cream, {});
  if (deco) deco(P);
  P.draw(() => lines.forEach(([str, y, size, c, w]) => text(g, str, 0, box.y1 + y, size, c, w)));
  P.marks('dot', { color: '#5a3418', alpha: 0.12, size: 0.03, density: 0.3 }); P.rim();
};
const countPts = signShape(9.4, 4.2);
const countPaint = signPaint([['100 000', -1.55, 1.75, C.heartD, 800], ['ударов в день', -2.75, 0.72, C.ink, 600]], C.heart, (P) => {
  P.layer((g) => { g.beginPath(); g.arc(-3.6, P.box.y1 - 0.9, 0.5, 0, 7); g.fill(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.beginPath(); g.arc(-3.6 + Math.cos(a) * 0.78, P.box.y1 - 0.9 + Math.sin(a) * 0.78, 0.13, 0, 7); g.fill(); } }, C.fat, {});
  P.layer((g) => { g.beginPath(); g.arc(3.6, P.box.y1 - 0.9, 0.55, 0, 7); g.fill(); }, '#6f84c2', {});
  P.layer((g) => { g.beginPath(); g.arc(3.85, P.box.y1 - 0.75, 0.48, 0, 7); g.fill(); }, C.cream, { shadow: 0 });
});
// fact 3: pennants on the artery and the vein
const flagPts = [[-0.22, 0], [0.22, 0], [0.22, 5.6], [5.4, 5.6], [4.6, 6.6], [5.4, 7.6], [0.22, 7.6], [0.22, 7.9], [-0.22, 7.9]];
const flagPaint = (str, col) => (P) => { const { g } = P; P.fill('#8a5a36'); P.layer((gg) => { fillPoly(gg, [[0.22, 5.6], [5.4, 5.6], [4.6, 6.6], [5.4, 7.6], [0.22, 7.6]]); }, col, { rim: 0.5 }); P.draw(() => text(g, str, 2.55, 6.6, 0.95, C.cream, 700)); P.rim(); };
// fact 4: a paper kid with the heart printed where it is: in the middle of the chest, a little to the left
const [kidPts, kidPaint] = P2.drawnPiece((g, ink) => {
  g.fillStyle = ink('#6f84c2'); g.beginPath(); g.roundRect(-1.9, 0, 1.6, 4.2, 0.6); g.roundRect(0.3, 0, 1.6, 4.2, 0.6); g.fill();   // legs
  g.fillStyle = ink(C.fat); g.beginPath(); g.roundRect(-2.6, 3.6, 5.2, 5.4, 1.4); g.fill();                                       // shirt
  g.fillStyle = ink(SKIN); g.beginPath(); g.roundRect(-3.7, 4.6, 1.3, 4.0, 0.6); g.roundRect(2.4, 4.6, 1.3, 4.0, 0.6); g.fill();    // arms
  g.fillStyle = ink(C.fat); g.beginPath(); g.roundRect(-3.8, 7.0, 1.6, 2.2, 0.7); g.roundRect(2.2, 7.0, 1.6, 2.2, 0.7); g.fill();   // sleeves
  g.fillStyle = ink(SKIN); g.beginPath(); g.arc(0, 10.6, 1.75, 0, 7); g.fill(); g.fillRect(-0.5, 8.6, 1.0, 0.8);                  // head, neck
  g.fillStyle = ink('#7a4a2c'); g.beginPath(); g.ellipse(0, 11.5, 1.85, 1.05, 0, Math.PI, 0, true); g.fill();                      // hair
  g.fillStyle = ink('#d23a42'); g.beginPath(); g.moveTo(0.95, 5.6); g.bezierCurveTo(0.1, 6.1, -0.05, 7.0, 0.4, 7.25); g.bezierCurveTo(0.7, 7.45, 0.95, 7.2, 1.0, 7.0); g.bezierCurveTo(1.1, 7.35, 1.6, 7.4, 1.75, 7.0); g.bezierCurveTo(1.9, 6.5, 1.5, 5.9, 0.95, 5.6); g.fill();
}, { w: 8, h: 12.8, res: 60, name: 'kid' });
const kidPrint = (P) => { kidPaint(P); P.draw((g) => { g.strokeStyle = 'rgba(61,26,20,0.55)'; g.lineWidth = 0.09; g.setLineDash([0.32, 0.22]); g.beginPath(); g.moveTo(0, 3.9); g.lineTo(0, 8.7); g.stroke(); }); P.rim(); };
// fact 5: «тук» bubbles that pop on each lub and dub
const bubblePts = (w, h, tail) => { const p = []; for (let i = 0; i <= 28; i++) { const a = Math.PI * 2 * i / 28; p.push([Math.cos(a) * w / 2, h * 0.6 + Math.sin(a) * h * 0.4]); } return [[tail, 0], [tail * 0.2 + 0.5, h * 0.25], ...p.filter(([x, y]) => !(y < h * 0.3 && Math.abs(x - tail * 0.3) < 0.9)), [tail * 0.2 - 0.5, h * 0.25]]; };
const bubPaint = (str) => (P) => { const { g } = P; P.fill(C.cream); P.layer((gg) => { gg.beginPath(); gg.ellipse(0, P.box.y0 + P.box.h * 0.6, P.box.w * 0.38, P.box.h * 0.28, 0, 0, 7); gg.fill(); }, '#fff7e6', { shadow: 0.5 }); P.draw(() => text(g, str, 0, P.box.y0 + P.box.h * 0.6, 1.25, C.heartD, 800)); P.rim(); };
const props = { fist: null, count: null, flags: [], kid: null, tuk: [] };
props.fist = H.popup(fistPts, (P) => { fistPaint(P); P.rim(); }, { x: 8.8, z: 2.2, yaw: -0.08, order: 1.5, level: true });
props.count = H.popup(countPts, countPaint, { x: -9.4, z: 2.0, yaw: 0.1, order: 1.5, level: true });
const flagL = flagPts.map(([x, y]) => [-x, y]).reverse();
const flagPaintL = (str, col) => (P) => { const { g } = P; P.fill('#8a5a36'); P.layer((gg) => { fillPoly(gg, [[-0.22, 5.6], [-5.4, 5.6], [-4.6, 6.6], [-5.4, 7.6], [-0.22, 7.6]]); }, col, { rim: 0.5 }); P.draw(() => text(g, str, -2.55, 6.6, 0.95, C.cream, 700)); P.rim(); };
props.flags.push(H.popup(flagL, flagPaintL('Артерия', C.art), { x: 9.6, z: 10.5, yaw: -0.15, order: 1.5 }));   // the cloth points inward: it stays in a tall frame
props.flags.push(H.popup(flagPts, flagPaint('Вена', C.vein), { x: -9.6, z: 10.5, yaw: 0.15, order: 1.5 }));
// a pennant naming the diaphragm: low, in front of its left hump, the cloth pointing in toward the middle
const diaFlagPts = [[-0.22, 0], [0.22, 0], [0.22, 2.5], [7.0, 2.5], [6.2, 3.3], [7.0, 4.1], [0.22, 4.1], [0.22, 4.4], [-0.22, 4.4]];
props.diaFlag = H.popup(diaFlagPts, (P) => { const { g } = P; P.fill('#8a5a36'); P.layer((gg) => { fillPoly(gg, [[0.22, 2.5], [7.0, 2.5], [6.2, 3.3], [7.0, 4.1], [0.22, 4.1]]); }, C.tendon, { rim: 0.5 }); P.draw(() => text(g, 'Диафрагма', 3.35, 3.3, 0.9, C.muscle, 700)); P.rim(); },
  { x: -10.6, z: DIA_Z + 0.9, yaw: 0.06, order: 1.9, level: true });
props.kid = H.popup(kidPts, kidPrint, { x: -0.4, z: 10.5, yaw: 0, order: 1.2 });
const tukDeck = new THREE.Group(); tukDeck.position.set(0, 0, 0.14); heartCard.add(tukDeck);
const tukA = bubblePts(3.6, 2.8, 1.2), tukB = bubblePts(3.6, 2.8, -1.2);
// the bubbles flip FORWARD (toward the viewer) from their base, never back through the vessels behind the heart:
// their own pivot and spring instead of a page hinge (a page hinge folds back onto the page)
for (const [pts, x, y, seed] of [[tukA, -3.9, 12.4, 301], [tukB, 5.0, 12.9, 302]]) {
  const card = makeCard(pts, { paint: bubPaint('ТУК'), paper: H.paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: 52, seed, back: 'kraft' });
  const pivot = new THREE.Group(); pivot.position.set(x, y, 0); pivot.add(card); tukDeck.add(pivot); pivot.visible = false;
  const b = { pivot, p: 0, v: 0, target: 0, closeAt: -1, set(o) { b.target = o; } };
  props.tuk.push(b);
}
const starPts = P2.fromDrawing((g) => { g.fillRect(-0.3, 0, 0.6, 8.6); g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 1.5 : 3.4, a = (i * Math.PI) / 5; (i ? g.lineTo : g.moveTo).call(g, Math.sin(a) * r, 9.4 + Math.cos(a) * r); } g.closePath(); g.fill(); }, { w: 7.4, h: 13.2, res: 60, name: 'star' });
const starPaint = (P) => { const { g } = P; P.fill('#8a5a36');
  P.layer((gg) => { gg.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 1.5 : 3.4, a = (i * Math.PI) / 5; (i ? gg.lineTo : gg.moveTo).call(gg, Math.sin(a) * r, 9.4 + Math.cos(a) * r); } gg.closePath(); gg.fill(); }, '#f2b632', { rim: 0.5 });
  P.layer((gg) => { gg.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.8 : 1.9, a = (i * Math.PI) / 5; (i ? gg.lineTo : gg.moveTo).call(gg, Math.sin(a) * r - 0.2, 9.5 + Math.cos(a) * r); } gg.closePath(); gg.fill(); }, '#ffd866', {});
  P.rim(); };
props.star = H.popup(starPts, starPaint, { x: -7.8, z: 0.4, yaw: 0.15, order: 1.4 });
const PROP_HINGES = [props.fist, props.count, ...props.flags, props.kid, props.star];

// ---------- red blood cells along the loop ---------------------------------------------------------------------------
const cellPts = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 6.283; return [Math.cos(a) * 0.75, 0.75 + Math.sin(a) * 0.75]; });
const cellPaint = (col) => (P) => { P.fill(col); P.layer((g) => { g.beginPath(); g.ellipse(0, 0.75, 0.42, 0.36, 0, 0, 7); g.fill(); }, P2.shade(col, -0.22), { lip: 0.6 }); P.layer((g) => { g.beginPath(); g.ellipse(-0.3, 1.12, 0.18, 0.12, 0.5, 0, 7); g.fill(); }, P2.shade(col, 0.35)); P.rim(); };
const cellMatO = makeCard(cellPts, { paint: cellPaint('#d23a42'), paper: H.paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: 60, seed: 91, back: 'mirror' });
const cellMatV = makeCard(cellPts, { paint: cellPaint('#8f2f4c'), paper: H.paper, thickness: 0.08, edgeWidth: 0.06, pxPerUnit: 60, seed: 92, back: 'mirror' });
const life = new THREE.Group(); life.name = 'life'; H.scene.add(life);
const LOOP = [...ART.pts, ...VEIN.pts], loopLen = (() => { let s = 0; for (let i = 1; i < LOOP.length; i++) s += Math.hypot(LOOP[i][0] - LOOP[i - 1][0], LOOP[i][1] - LOOP[i - 1][1]); return s; })();
const artLen = (() => { let s = 0; for (let i = 1; i < ART.pts.length; i++) s += Math.hypot(ART.pts[i][0] - ART.pts[i - 1][0], ART.pts[i][1] - ART.pts[i - 1][1]); return s; })();
const loopAt = (d) => { d = ((d % loopLen) + loopLen) % loopLen; for (let i = 1; i < LOOP.length; i++) { const L = Math.hypot(LOOP[i][0] - LOOP[i - 1][0], LOOP[i][1] - LOOP[i - 1][1]); if (d <= L || i === LOOP.length - 1) { const t = L ? Math.min(1, d / L) : 0; return [LOOP[i - 1][0] + (LOOP[i][0] - LOOP[i - 1][0]) * t, LOOP[i - 1][1] + (LOOP[i][1] - LOOP[i - 1][1]) * t]; } d -= L; } return LOOP[0]; };
const cells = [];
const NCELL = 15;
for (let i = 0; i < NCELL; i++) {
  const o = cellMatO.clone(), v = cellMatV.clone();
  const g = new THREE.Group(); g.add(o, v); g.scale.setScalar(1.45); g.rotation.order = 'YXZ'; life.add(g);
  cells.push({ g, o, v, d: i / NCELL * loopLen, ph: i * 1.7 });
}
// oxygen bubbles rising from the lungs
const bub = [];
const bubMat = new THREE.MeshBasicMaterial({ color: C.oxy, transparent: true, opacity: 0.85 });
for (let i = 0; i < 10; i++) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.28 + (i % 3) * 0.08, 18), bubMat); life.add(m);
  bub.push({ m, x: (i % 2 ? 1 : -1) * (5 + (i % 4)), z: -2.2 + (i % 3) * 0.4, y0: 3 + i * 1.3, sp: 0.8 + (i % 4) * 0.15 });
}

// ---------- beating ---------------------------------------------------------------------------------------------------
const beat = { bpm: 72, flow: 1, kick: 0, kickV: 0, last: -1, on: true, manual: false, listeners: [], tuk: false };
let tukN = 0;
function thump(dub = false) {
  beat.kickV += dub ? 1.8 : 3.2;
  if (beat.tuk) { const b = props.tuk[tukN++ % 2]; b.set(1); b.closeAt = clock + 0.26; }
  for (const fn of beat.listeners) fn(dub);
}
let lastBeatN = -1, dubAt = -1;
H.onStep((t, dt) => {
  // automatic beat: lub-dub every 60/bpm s (a manual mode lets the game drive it)
  if (beat.on && !beat.manual) {
    const per = 60 / beat.bpm, n = Math.floor(t / per);
    if (n !== lastBeatN) { lastBeatN = n; thump(false); dubAt = t + 0.3; }
    if (dubAt > 0 && t >= dubAt) { dubAt = -1; thump(true); }
  }
  // spring: the pump tilts toward the camera and settles (rotation about the hinge only)
  beat.kickV += (-beat.kick * 160 - beat.kickV * 14) * dt; beat.kick += beat.kickV * dt;
  pump.rotation.x = -beat.kick * 0.05;
  pieces.valves.forEach((h, i) => { h.group.rotation.x = Math.max(0, beat.kick) * (i ? 0.5 : 0.6); });
  // lungs breathe: a slow lean
  const br = Math.sin(t * 2 * Math.PI / 4.2);
  pieces.lungs.forEach((h, i) => { h.group.rotation.z = (i ? -1 : 1) * br * 0.012; });
  // cells: along the loop, bobbing, facing the camera; oxygenated on the artery, dark on the vein
  const v = (3.2 + beat.flow * 2.4) * dt;
  for (const c of cells) {
    c.d += v + Math.max(0, beat.kick) * dt * 6;
    const [x, z] = loopAt(c.d), dd = ((c.d % loopLen) + loopLen) % loopLen, onArt = dd < artLen;
    c.g.position.set(x, 0.05 + Math.abs(Math.sin(t * 3 + c.ph)) * 0.12, z);
    c.g.rotation.y = Math.atan2(H.camera.position.x - x, H.camera.position.z - z);
    const up = Math.min(1, Math.max(0, (z - DIA_Z - 1.4) / 1.6));     // near the diaphragm the cell folds flat toward us and goes under
    c.g.rotation.x = (1 - up) * Math.PI / 2; c.g.visible = up > 0.02;
    c.o.visible = onArt; c.v.visible = !onArt;
  }
  for (const h of [...PROP_HINGES, props.diaFlag]) h.group.visible = h.p > 0.03 || h.open > 0;
  for (const b of props.tuk) {
    if (b.closeAt > 0 && t >= b.closeAt) { b.closeAt = -1; b.target = 0; }
    b.v += ((b.target - b.p) * 240 - b.v * 15) * dt; b.p = Math.max(0, Math.min(1.12, b.p + b.v * dt));
    b.pivot.rotation.x = (1 - b.p) * Math.PI / 2;          // 0: lying toward the viewer, 1: upright
    b.pivot.visible = b.p > 0.18;
  }
  for (const b of bub) { const y = b.y0 + ((t * b.sp) % 9); b.m.position.set(b.x + Math.sin(t + b.y0) * 0.3, y, b.z); b.m.quaternion.copy(H.camera.quaternion); b.m.material.opacity = 0.85 * Math.min(1, (9 - ((t * b.sp) % 9)) / 2); }
});

// ---------- camera shots ------------------------------------------------------------------------------------------------
const SHOTS = {   // 0.4: further away and higher (the friend: pictures too big, raise the camera)
  intro: { tgt: [0, 3, 3], dist: 96, pitch: 64, azim: 0 },
  overview: { tgt: [0, 4, 2], dist: 88, pitch: 56, azim: 0.04 },
  fist: { tgt: [4.0, 4.5, 2], dist: 66, pitch: 50, azim: -0.16 },
  count: { tgt: [-4.0, 4.5, 2], dist: 66, pitch: 50, azim: 0.18 },
  loop: { tgt: [0, 1, 10], dist: 82, pitch: 62, azim: -0.03 },
  place: { tgt: [0, 4, 5], dist: 86, pitch: 56, azim: 0.05 },
  valves: { tgt: [0.8, 9.5, 1], dist: 54, pitch: 44, azim: 0.14 },
  game: { tgt: [0.3, 6, 1], dist: 62, pitch: 50, azim: 0 },
  test: { tgt: [0, 4, 1], dist: 80, pitch: 56, azim: -0.1 },
};
const cam = { from: { ...SHOTS.intro }, to: { ...SHOTS.intro }, t0: 0, dur: 1.4, now: { ...SHOTS.intro } };
let clock = 0;
const ease = (u) => u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u);
function shot(name, dur = 1.6) { cam.from = { ...cam.now, tgt: [...cam.now.tgt] }; cam.to = SHOTS[name]; cam.t0 = clock; cam.dur = dur; }
// a tall phone frame puts the subject higher: the UI sheet covers the lower third
const lift = () => (H.frame.aspect < 0.8 ? 0.16 : 0.04);
H.setCameraController((t, dt, ctx) => {
  clock = t;
  const u = ease((t - cam.t0) / cam.dur), a = cam.from, b = cam.to, L = (p, q) => p + (q - p) * u;
  const c = { tgt: a.tgt.map((v, i) => L(v, b.tgt[i])), dist: L(a.dist, b.dist), pitch: L(a.pitch, b.pitch), azim: L(a.azim, b.azim) };
  cam.now = c;
  const pos = polarCameraPos({ target: c.tgt, azim: c.azim, pitchDeg: c.pitch, dist: c.dist, time: t, drift: 0.25 });
  ctx.camera.position.set(...pos);
  // look a little below the subject so it sits higher in a tall frame
  const k = lift() * c.dist * Math.tan(THREE.MathUtils.degToRad(ctx.camera.fov / 2)) * 2;
  const look = new THREE.Vector3(c.tgt[0], c.tgt[1] - k * Math.cos(THREE.MathUtils.degToRad(c.pitch)), c.tgt[2] + k * Math.sin(THREE.MathUtils.degToRad(c.pitch)) * 0.0);
  ctx.camera.lookAt(look);
  ctx.target.set(...c.tgt); ctx.setFocus(...c.tgt);
  ctx.fitShadow(ctx.lights, new THREE.Vector3(c.tgt[0], 0, c.tgt[2]));
});

// the world rises once, nearest first; the props stay flat (printed on the page) until their fact
const FACT_PROPS = [[props.fist], [props.count], props.flags, [props.kid], []];
let factNow = -1;
function setFact(i) {
  factNow = i;
  FACT_PROPS.forEach((list, k) => list.forEach((h, j) => H.fold(h, k === i, k === i ? 0.5 + j * 0.15 : 0)));
  beat.tuk = i === 4; if (i !== 4) props.tuk.forEach((h) => h.set(0));
}
let opened = false;
function open() { opened = true; H.setOpen(true); for (const h of PROP_HINGES) h.set(0); if (factNow >= 0) setFact(factNow); }
function showStar(on) { H.fold(props.star, on, on ? 0.4 : 0); }
H.onRestart(() => { opened = false; for (const b of props.tuk) { b.p = 0; b.v = 0; b.target = 0; b.closeAt = -1; b.pivot.visible = false; } });
if (Q.has('auto') || !window.__paperApp) H.cue(0.25, open);   // captures and the bare scene open by themselves; the app opens on a tap
H.start();

export const World = { H, beat, shot, SHOTS, pieces, props, thump, setFact, open, showStar, get opened() { return opened; }, get time() { return clock; } };
window.__world = World;
