// Органы «Твоего тела», вырезанные из картона в стиле «Бумажного сердца»: каждый — 1-3 слоя (P2.drawnPiece: каждая
// заливка — свой слой бумаги, ink(c, 'print') — печать без выреза), с фактурой (marks) и кромкой (rim).
// buildOrgan(id) → { layers: [{ pts, paint, dx, dz, yaw }], h }: координаты в единицах органа, y вверх от сгиба,
// dz < 0 — слой дальше от камеры. Ширина органа ~12-16, высота ~12-20.
import * as P2 from 'papercraft/lib/paperkit-2d.js';

export const C = {
  heart: '#c8313d', heartD: '#a52331', heartL: '#e15b5f', heartHi: '#ef8f88',
  art: '#cf3a41', artD: '#9e2430', vein: '#4f6fb8', veinL: '#7f9ad6', veinD: '#36508f',
  lung: '#e58f86', lungL: '#f4c4b8', lungD: '#c86a66', bone: '#f1e2c4', boneD: '#d8c19a', boneL: '#fbf3df', cart: '#dde3dc',
  fat: '#f0d27f', fatD: '#d9b156', ink: '#3d1a14', cream: '#fbf1dc', muscle: '#b9434a', muscleL: '#d4646a', muscleD: '#8f2f36', tendon: '#efe1cc',
  brain: '#ee9fb3', brainD: '#cf7a93', brainL: '#f8c4d1', stem: '#e2a897',
  stom: '#ee9a6c', stomD: '#cf7650', stomL: '#f8c29e',
  skin: '#eab48f', skinD: '#cf9068', skinL: '#f6cfae', lip: '#d8545e', mouth: '#5a1f22', tongue: '#ef7f8d', tongueL: '#f6a9b2',
  iris: '#4f8fcf', irisD: '#2f5f9a', sclera: '#fbf6ec', hair: '#7a4a2a',
  liver: '#a0463c', liverL: '#bf5e50', liverD: '#7d3029', gall: '#7fae5a',
  kid: '#b5523f', kidL: '#cf6f58', kidD: '#8a3a2c', uri: '#f0d27f',
  gut: '#e9917d', gutL: '#f5b5a3', gutD: '#c86e5b', colon: '#d98a6c', colonD: '#b56a4f',
  nerve: '#f5c84a', nerveD: '#d9a52a', nerveL: '#fbe08c',
  germ: '#8cc56f', germD: '#5f9a48', white: '#f4f1ea', whiteD: '#d9d2c4', imm: '#9ed39a',
  moon: '#f5d36a', moonD: '#d9ac3a', night: '#6f80cc', nightD: '#4f5ea8', star: '#fbe9a6',
  thy: '#e98a6e', thyD: '#c4644c', thyL: '#f4b39c', env: '#fbf1dc', envD: '#d9c7a4', seal: '#c8313d',
  ves: '#efd3ad', vesD: '#c99f74', fluid: '#8fc6e8', ton: '#e46f7c', tonL: '#f3a3ad', tonD: '#b84a58', glass: '#fbf6ec', glassD: '#cfc6b4', mer: '#d8343f', sun: '#ffcf5a', sunD: '#e0a42c',
  air: '#cfe6f5', airD: '#9cc6e2', pollen: '#f5c84a',
  lymph: '#f0dc8c', lymphD: '#cdb35a', node: '#b7d996', nodeD: '#86b468', nodeL: '#d6ecbd',
  tooth: '#fffaf0', toothD: '#e6dcc6', gum: '#ec8f98', gumD: '#c96c78',
};

// ---------- помощники ----------
export function tubePoly(path, w0, w1 = w0) {
  const L = [], R = [];
  path.forEach(([x, y], i) => {
    const [ax, ay] = path[Math.max(0, i - 1)], [bx, by] = path[Math.min(path.length - 1, i + 1)];
    const tx = bx - ax, ty = by - ay, n = Math.hypot(tx, ty) || 1, w = (w0 + (w1 - w0) * i / Math.max(1, path.length - 1)) / 2;
    L.push([x - ty / n * w, y + tx / n * w]); R.push([x + ty / n * w, y - tx / n * w]);
  });
  return [...L, ...R.reverse()];
}
export function fillPoly(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }
export function tube(g, path, w0, w1 = w0, caps = true) {
  fillPoly(g, tubePoly(path, w0, w1));
  if (caps) { const [x0, y0] = path[0], [x1, y1] = path[path.length - 1]; g.beginPath(); g.arc(x0, y0, w0 / 2, 0, 7); g.arc(x1, y1, w1 / 2, 0, 7); g.fill(); }
}
export const bez = (p0, p1, p2, p3, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, m = 1 - t; return [m * m * m * p0[0] + 3 * m * m * t * p1[0] + 3 * m * t * t * p2[0] + t * t * t * p3[0], m * m * m * p0[1] + 3 * m * m * t * p1[1] + 3 * m * t * t * p2[1] + t * t * t * p3[1]]; });
export const quad = (p0, p1, p2, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, m = 1 - t; return [m * m * p0[0] + 2 * m * t * p1[0] + t * t * p2[0], m * m * p0[1] + 2 * m * t * p1[1] + t * t * p2[1]]; });
const ell = (g, x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); };
const circ = (g, x, y, r) => ell(g, x, y, r, r);
const blob = (cx, cy, rx, ry, k = 0.12, lobes = 7, ph = 0, n = 60) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, f = 1 + k * Math.sin(a * lobes + ph); return [cx + Math.cos(a) * rx * f, cy + Math.sin(a) * ry * f]; });
let NOSTALK = false;
const stalk = (g, ink, col, w, h, x = 0) => { if (NOSTALK) return; g.fillStyle = ink(col); g.fillRect(x - w / 2, 0, w, h); };   // ножка до сгиба; её закрывает передний слой
const finish = (paint, extra) => (P) => { paint(P); if (extra) extra(P); P.rim(); };
// деталь вырезается лениво — при первом обращении к pts/paint. Так прогрев главы режет по одной детали за шаг, а не весь орган разом (на слабом телефоне это были подвисания на секунды)
const piece = (draw, w, h, name, extra) => { let r = null; const get = () => r || (r = P2.drawnPiece(draw, { w, h, res: 32, name }));
  return { get pts() { return get()[0]; }, get paint() { return finish(get()[1], extra); } }; };
const L = (p, dx = 0, dz = 0, yaw = 0) => Object.assign(Object.create(p), { dx, dz, yaw });

// ---------- сердце (как в «Бумажном сердце») ----------
function heartPathPts() {
  return [...bez([1.6, 0.5], [-2.6, 1.9], [-5.6, 5.4], [-5.0, 8.8]), ...bez([-5.0, 8.8], [-4.6, 11.4], [-1.8, 12.2], [-0.4, 10.9]),
    ...bez([-0.4, 10.9], [1.0, 12.6], [5.0, 12.4], [5.6, 9.2]), ...bez([5.6, 9.2], [6.2, 5.6], [4.0, 2.2], [1.6, 0.5])];
}
// бумажный флажок с подписью (печать поверх выреза); y вверх, поэтому текст переворачиваем
const T = (ru, en) => (typeof ln === 'function' ? ln(ru, en) : ru);   // ln — const из index.html: в globalThis её нет
function tag(g, ink, x, y, txt, col) {
  // базовая линия обычная: Safari иначе считает 'middle' при scale(1,-1), и верх букв уходил за край таблички
  const fs = 1.15, h = 1.95;
  g.save(); g.font = `900 ${fs}px Rubik, sans-serif`; const mw = g.measureText(txt).width; g.restore();
  const w = Math.max(mw, txt.length * fs * 0.62) + 1.3;   // ширина по самому тексту: жирные буквы шире, чем «0,6 на букву»
  g.fillStyle = ink('#fbf1dc'); g.fillRect(x - w / 2, y - h / 2, w, h);
  g.save(); g.translate(x, y); g.scale(1, -1); g.font = `900 ${fs}px Rubik, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = ink(col, 'print'); g.fillText(txt, 0, fs * 0.36); g.restore();
}
function heart() {
  // слои сзади вперёд: A сосуды (полая вена, дуга аорты, лёгочные вены) → B лёгочный ствол → C предсердия → D желудочки
  const A = piece((g, ink) => {
    g.fillStyle = ink(C.vein); tube(g, [[-3.6, 9], [-3.7, 16], [-3.6, 22.4]], 2.2);
    g.fillStyle = ink('#7a1f2a'); fillPoly(g, bez([0.6, 9], [0.4, 20.6], [6.6, 20.8], [6.4, 8]));
    g.fillStyle = ink(C.art); tube(g, bez([0.6, 9], [0.4, 20.6], [6.6, 20.8], [6.4, 8]), 2.5);
    tube(g, [[1.4, 17.6], [0.9, 23]], 1.0); tube(g, [[3.4, 17.8], [3.4, 23.6]], 0.95); tube(g, [[5.2, 17.4], [5.9, 22.8]], 0.95);
    g.fillStyle = ink('#d65a5a'); tube(g, [[6.2, 11.8], [8.6, 12.8]], 0.95); tube(g, [[6.2, 10.2], [8.6, 9.8]], 0.95);
    g.fillStyle = ink(C.artD); tube(g, bez([1.0, 15.5], [1.4, 19.2], [5.4, 19.4], [5.6, 15.5], 12), 0.35);
    g.fillStyle = ink(C.heartD); g.fillRect(-3.6, 9.4, 4.6, 1.6);   // перемычка за желудочками: вена и аорта — одна вырезка
    g.fillStyle = ink(C.vein); tube(g, [[-3.6, 22], [-3.6, 23.4]], 0.5); tube(g, [[3.4, 23], [3.4, 24.4]], 0.5); tube(g, [[8.4, 11.3], [9.2, 11.3]], 0.6);
    tag(g, ink, -3.6, 24.3, T('из тела', 'from body'), '#3f5fb0'); tag(g, ink, 3.4, 25.2, T('в тело', 'to body'), '#b8202e');
    tag(g, ink, 11.0, 11.3, T('из лёгких', 'from lungs'), '#b8202e');
    stalk(g, ink, C.vein, 2.2, 9, -3.6);
  }, 31, 26.4, 'heartA', (P) => P.marks('wave', { color: P2.shade(C.artD, -0.2), alpha: 0.2, size: 0.05, angle: 1.2 }));
  const B = piece((g, ink) => {
    g.fillStyle = ink('#5d6fc0'); tube(g, [[1.6, 8], [1.8, 12], [2.0, 15]], 2.4, 2.1);
    tube(g, bez([2.0, 15], [0.8, 16.6], [-0.6, 16.2], [-2.0, 15.6], 12), 1.5, 1.2); tube(g, bez([2.0, 15], [3.8, 16.8], [5.8, 16.4], [7.4, 15.4], 12), 1.6, 1.3);
    g.fillStyle = ink('#8090d6'); fillPoly(g, tubePoly([[1.0, 9], [1.2, 12.4], [1.5, 14.4]], 0.45, 0.3));
    g.fillStyle = ink('#5d6fc0'); tube(g, [[7.2, 15.4], [8.6, 15.4]], 0.6);
    tag(g, ink, 11.2, 15.4, T('в лёгкие', 'to lungs'), '#3f5fb0');
    stalk(g, ink, '#5d6fc0', 2.0, 8, 1.6);
  }, 31, 17.6, 'heartB');
  const Cc = piece((g, ink) => {
    g.fillStyle = ink('#b73a45'); fillPoly(g, blob(-4.4, 12.2, 2.8, 2.5, 0.06, 5, 0.6));
    g.fillStyle = ink('#c9505a'); fillPoly(g, bez([-2.6, 13.8], [-1.6, 15.6], [0.2, 15.2], [-0.4, 13.2], 14));
    g.fillStyle = ink('#9c2b36'); fillPoly(g, blob(5.0, 12.6, 1.9, 1.6, 0.1, 4, 1.2));
    g.fillStyle = ink('#d9707a'); ell(g, -5.2, 13.0, 0.9, 1.1, 0.4);
    g.fillStyle = ink('#9c2b36'); g.fillRect(-4.2, 9.6, 9.2, 1.4);   // перемычка за желудочками
    stalk(g, ink, '#b73a45', 1.8, 11, -4.2); stalk(g, ink, '#9c2b36', 1.4, 12, 5.0);
  }, 15.6, 15.4, 'heartC', (P) => P.marks('wave', { color: P2.shade('#9c2b36', -0.25), alpha: 0.25, size: 0.05, angle: 0.8 }));
  const ven = [...bez([1.8, 0.6], [-2.6, 2.2], [-6.2, 6.0], [-5.6, 10.2]), ...bez([-5.6, 10.2], [-5.2, 12.4], [-1.4, 13.2], [0.6, 12.6]),
    ...bez([0.6, 12.6], [2.8, 13.4], [6.4, 13.0], [6.6, 9.6]), ...bez([6.6, 9.6], [6.8, 5.8], [4.6, 2.2], [1.8, 0.6])];
  const D = piece((g, ink) => {
    g.fillStyle = ink(C.heartD); g.fillRect(0.8, 0, 2.0, 1.4);
    g.fillStyle = ink(C.heart); fillPoly(g, ven);
    g.fillStyle = ink(C.heartD); ell(g, 3.9, 6.6, 2.5, 4.3, -0.3);
    g.fillStyle = ink(C.heartL); ell(g, -3.0, 8.2, 2.1, 2.8, 0.3);
    g.fillStyle = ink(C.fat); fillPoly(g, tubePoly(bez([-5.4, 10.6], [-2.4, 12.2], [2.6, 12.4], [6.4, 10.4], 20), 1.0, 0.8));   // венечная борозда
    g.fillStyle = ink(C.art); fillPoly(g, tubePoly(bez([-5.2, 10.6], [-2.4, 11.9], [2.4, 12.1], [6.2, 10.4], 20), 0.36, 0.28));
    g.fillStyle = ink(C.fat); fillPoly(g, tubePoly(bez([0.6, 12.0], [1.6, 8.6], [1.8, 5.0], [2.2, 1.6], 20), 1.25, 0.55));   // борозда между желудочками
    g.fillStyle = ink(C.art); fillPoly(g, tubePoly(bez([0.7, 11.8], [1.6, 8.6], [1.8, 5.0], [2.1, 1.9], 20), 0.44, 0.2));
    g.fillStyle = ink(C.vein); fillPoly(g, tubePoly(bez([1.4, 11.6], [2.3, 8.6], [2.4, 5.2], [2.7, 2.4], 20), 0.3, 0.16));
    g.fillStyle = ink(C.art); for (const [a, b, c] of [[[1.6, 9.0], [3.4, 8.6], [5.0, 7.0]], [[1.8, 6.4], [3.2, 5.6], [4.4, 3.8]], [[1.0, 9.6], [-1.0, 8.6], [-2.6, 6.4]]]) fillPoly(g, tubePoly(quad(a, b, c, 12), 0.24, 0.12));
    g.fillStyle = ink(C.heartHi); fillPoly(g, tubePoly(bez([-5.0, 6.2], [-5.4, 8.4], [-4.6, 10.0], [-3.0, 10.6], 16), 0.25, 0.7));
    g.fillStyle = ink(C.heartHi); ell(g, -1.4, 4.6, 0.5, 0.9, 0.6);
  }, 14.6, 14, 'heartD', (P) => P.marks('wave', { color: P2.shade(C.heartD, -0.25), alpha: 0.28, size: 0.05, angle: 0.4 }));
  return { layers: [L(A, 0, -2.6), L(B, 0, -1.8), L(Cc, 0, -1.0), L(D, 0.2, 0)], h: 26 };
}

// ---------- лёгкие ----------
// подробные лёгкие: A трахея с гортанью и главными бронхами → B правое (3 доли) → C левое (2 доли, вырезка под сердце) → M лупа с альвеолами → D диафрагма
// ветви бронхов (общие с pc-world.js: по ним бегут стрелки воздуха) — точки от корня лёгкого к доле
export const LUNG_BR = {
  R: [[[-1.6, 9.6], [-3.4, 12.6], [-4.8, 15.6]], [[-3.4, 12.6], [-6.6, 13.4]], [[-1.6, 9.6], [-3.0, 8.4], [-4.6, 6.4]], [[-1.6, 9.6], [-3.8, 7.6], [-6.4, 4.0]], [[-3.8, 7.6], [-7.8, 7.2]]],
  L: [[[1.8, 9.8], [3.4, 12.8], [4.6, 15.6]], [[3.4, 12.8], [6.6, 13.0]], [[1.8, 9.8], [3.6, 8.8], [5.8, 6.6]], [[1.8, 9.8], [4.6, 7.4], [6.8, 3.8]], [[4.6, 7.4], [8.0, 7.4]]],
};
function twig(g, x, y, a, len, w, d) {
  const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; fillPoly(g, tubePoly([[x, y], [x2, y2]], w, w * 0.7));
  if (d > 0) { twig(g, x2, y2, a + 0.55, len * 0.66, w * 0.72, d - 1); twig(g, x2, y2, a - 0.5, len * 0.62, w * 0.72, d - 1); }
}
function bronchTree(g, ink, br) {
  g.fillStyle = ink('#6f86c9', 'print'); for (const P of br) fillPoly(g, tubePoly(P.map(([x, y]) => [x + 0.32, y - 0.2]), 0.22, 0.14));   // артерии (кровь к альвеолам)
  g.fillStyle = ink('#d0606a', 'print'); for (const P of br) fillPoly(g, tubePoly(P.map(([x, y]) => [x - 0.3, y + 0.22]), 0.2, 0.12));   // вены (кровь с кислородом)
  g.fillStyle = ink(C.cream, 'print');
  br.forEach((P, i) => { fillPoly(g, tubePoly(P, i % 2 ? 0.42 : 0.62, 0.36)); const [x1, y1] = P[P.length - 2], [x2, y2] = P[P.length - 1]; twig(g, x2, y2, Math.atan2(y2 - y1, x2 - x1), 1.5, 0.3, 2); });
}
function lungs() {
  const A = piece((g, ink) => {
    g.fillStyle = ink(C.cart); tube(g, [[0, 11.0], [0, 21.4]], 2.2, 2.3);
    tube(g, quad([0, 11.8], [-1.8, 10.6], [-4.2, 9.2]), 1.7, 1.3); tube(g, quad([0, 11.8], [2.2, 11.0], [4.4, 9.6]), 1.6, 1.2);
    g.fillStyle = ink('#cfd6cc'); fillPoly(g, [[-1.9, 21.0], [1.9, 21.0], [2.0, 22.8], [0.6, 23.4], [0, 22.8], [-0.6, 23.4], [-2.0, 22.8]]);   // гортань (кадык)
    g.fillStyle = ink(P2.shade(C.cart, -0.14), 'print'); for (let y = 11.8; y < 20.8; y += 0.8) fillPoly(g, tubePoly(quad([-1.05, y], [0, y - 0.25], [1.05, y], 8), 0.26));   // хрящевые кольца
    for (const [x, y] of [[-1.4, 11.0], [-2.4, 10.4], [-3.3, 9.8], [1.4, 11.3], [2.5, 10.7], [3.5, 10.1]]) g.fillRect(x - 0.12, y - 0.55, 0.24, 1.1);
    g.fillStyle = ink(P2.shade(C.cart, 0.12), 'print'); g.fillRect(-0.75, 12, 0.3, 8.6);
    tag(g, ink, 0, 24.2, T('воздух', 'air'), '#3a5f8a');
    stalk(g, ink, '#8a6a4a', 0.9, 11.2);
  }, 12, 25.4, 'lungsA');
  const Rout = [...bez([-1.4, 15], [-1.6, 18.6], [-5.8, 19.0], [-7.4, 14.2]), ...bez([-7.4, 14.2], [-9.4, 9], [-9.8, 4], [-8.6, 1.6]),
    ...bez([-8.6, 1.6], [-6.4, 3.0], [-3.6, 3.4], [-1.6, 2.6]), ...bez([-1.6, 2.6], [-1.2, 6], [-1.8, 10], [-1.4, 15])];
  const B = piece((g, ink) => {
    g.fillStyle = ink(C.lung); fillPoly(g, Rout);
    g.fillStyle = ink(C.lungD); fillPoly(g, tubePoly(bez([-1.7, 3.2], [-1.3, 6.4], [-1.9, 10.2], [-1.6, 14.6], 20), 0.9, 0.5));   // тень у корня
    g.fillStyle = ink(P2.shade(C.lungD, -0.15), 'print');
    fillPoly(g, tubePoly(bez([-1.5, 10.2], [-4, 10.7], [-6.6, 10.5], [-9.0, 9.4], 20), 0.28, 0.2));    // горизонтальная щель: верхняя | средняя доля
    fillPoly(g, tubePoly(bez([-9.0, 9.4], [-7.0, 6.6], [-5.0, 4.2], [-3.0, 3.0], 20), 0.28, 0.2));     // косая щель: средняя | нижняя
    g.fillStyle = ink(C.lungD); g.fillRect(-1.8, 0, 1.4, 3.0);   // ножка-перемычка у основания
    bronchTree(g, ink, LUNG_BR.R);
  }, 21, 19.6, 'lungR', (P) => { P.marks('scallop', { color: P2.shade(C.lung, 0.35), alpha: 0.35, size: 0.05 }); P.marks('dot', { color: P2.shade(C.lungD, -0.2), alpha: 0.25, size: 0.04, density: 0.6 }); });
  const Lout = [...bez([1.4, 15], [1.6, 18.4], [5.6, 18.8], [7.0, 14.2]), ...bez([7.0, 14.2], [9.0, 9], [9.4, 4], [8.4, 1.4]),
    ...bez([8.4, 1.4], [6.6, 2.4], [4.6, 2.6], [3.4, 2.0]), ...bez([3.4, 2.0], [4.8, 4.4], [4.6, 7.4], [2.2, 8.4]), ...bez([2.2, 8.4], [1.4, 10], [1.6, 12.6], [1.4, 15])];
  const Cc = piece((g, ink) => {
    g.fillStyle = ink(C.lung); fillPoly(g, Lout);
    g.fillStyle = ink(C.lungD); fillPoly(g, tubePoly(bez([2.4, 8.4], [1.4, 10.2], [1.8, 12.6], [1.6, 14.6], 20), 0.8, 0.5)); fillPoly(g, tubePoly(bez([3.6, 2.4], [4.6, 4.4], [4.4, 7.0], [2.6, 8.1], 20), 0.7, 0.5));
    g.fillStyle = ink(P2.shade(C.lungD, -0.15), 'print'); fillPoly(g, tubePoly(bez([8.9, 10.6], [7.2, 7.6], [5.6, 4.4], [4.2, 2.4], 20), 0.28, 0.2));   // косая щель: верхняя | нижняя
    g.fillStyle = ink(C.lungD); g.fillRect(6.0, 0, 1.4, 2.6);
    bronchTree(g, ink, LUNG_BR.L);
  }, 20, 19.4, 'lungL', (P) => { P.marks('scallop', { color: P2.shade(C.lung, 0.35), alpha: 0.35, size: 0.05 }); P.marks('dot', { color: P2.shade(C.lungD, -0.2), alpha: 0.25, size: 0.04, density: 0.6 }); });
  const M = piece((g, ink) => {
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#fde8e4'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink(C.cream, 'print'); fillPoly(g, tubePoly(bez([-3.6, 10.4], [-2.4, 11.6], [-1.4, 12.4], [-0.6, 13.0], 12), 0.9, 0.6));   // веточка бронха
    const al = [[-0.4, 13.6, 1.0], [0.9, 14.6, 1.0], [-0.6, 15.3, 0.95], [1.6, 13.1, 0.9], [0.4, 16.4, 0.85], [-1.8, 14.4, 0.85], [2.2, 15.4, 0.8], [1.0, 12.0, 0.8], [-1.6, 16.4, 0.75], [2.6, 14.0, 0.7]];
    g.fillStyle = ink('#f2a0a0', 'print'); for (const [x, y, r] of al) circ(g, x, y, r);
    g.fillStyle = ink('#f8c8c4', 'print'); for (const [x, y, r] of al) circ(g, x - r * 0.3, y + r * 0.3, r * 0.45);
    g.fillStyle = ink('#c8404c', 'print'); for (const [x, y, r] of al.slice(0, 6)) fillPoly(g, tubePoly(arcPts(x, y, r * 1.02, 0.4, 2.2, 8), 0.12));
    g.fillStyle = ink('#5a72c0', 'print'); for (const [x, y, r] of al.slice(3)) fillPoly(g, tubePoly(arcPts(x, y, r * 1.02, 3.6, 5.2, 8), 0.12));
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));   // оправа лупы
    tag(g, ink, 0, 8.6, T('альвеолы', 'alveoli'), '#b8202e');
  }, 10, 18.8, 'alveoli');
  const dome = [...bez([10.6, 1.2], [7.6, 4.4], [3.2, 3.8], [0, 2.6]), ...bez([0, 2.6], [-3.4, 4.2], [-7.8, 4.8], [-10.6, 1.2])];
  const D = piece((g, ink) => {
    g.fillStyle = ink('#c9625e'); fillPoly(g, [[-10.6, 0], [10.6, 0], ...dome]);
    g.fillStyle = ink('#e8d8c8'); fillPoly(g, [...bez([-3.2, 3.2], [-1.6, 3.0], [1.6, 2.8], [3.0, 3.0], 12), [2.2, 1.6], [-2.4, 1.6]]);   // сухожильный центр
    g.fillStyle = ink(P2.shade('#c9625e', -0.18), 'print'); for (let i = -9; i <= 9; i += 1.5) if (Math.abs(i) > 2.6) fillPoly(g, tubePoly([[i * 0.9, 0.2], [i, 2.4 + Math.cos(i / 4) * 1.0]], 0.16));
    tag(g, ink, 6.6, 1.0, T('диафрагма', 'diaphragm'), '#8a2a2a');
  }, 22, 5.2, 'diaphragm');
  return { layers: [L(A, 0, -2.6), L(B, 0, -1.6), L(Cc, 0, -1.6), L(M, 12.6, -0.8), L(D, 0, 0)], h: 25 };
}

// ---------- мозг ----------
// подробный мозг сбоку (лоб слева): A мозжечок, ствол, глаз со зрительным нервом → B большой мозг из 4 долей со значками → M лупа с нейронами
// доли и пути сигналов общие с pc-world.js: доли по очереди светятся, по путям бегут сигналы
export const BRAIN = (() => {
  const S = [bez([-9.4, 11.5], [-9.4, 15.6], [-4.6, 18.2], [0, 18.0]), bez([0, 18.0], [4.6, 17.8], [9.0, 15.6], [9.6, 11.2]), bez([9.6, 11.2], [9.9, 8.8], [8.6, 7.4], [7.0, 7.2]),
    bez([7.0, 7.2], [5.0, 7.0], [3.4, 6.6], [1.6, 5.8]), bez([1.6, 5.8], [-0.6, 4.8], [-3.8, 5.0], [-5.2, 6.4]), bez([-5.2, 6.4], [-6.6, 6.6], [-7.0, 8.0], [-6.2, 8.5]),
    bez([-6.2, 8.5], [-7.4, 8.2], [-9.4, 9.0], [-9.4, 11.5])];
  const O = S.flatMap((s, i) => (i ? s.slice(1) : s)).slice(0, -1), N = O.length;   // замкнутый контур, стыки кривых — каждые 24 точки
  const arc = (i, j) => { const r = []; for (let k = i; ; k = (k + 1) % N) { r.push(O[k]); if (k === j) return r; } };
  let iPo = 24; for (let k = 24; k < 48; k++) if (Math.hypot(O[k][0] - 5.6, O[k][1] - 17.0) < Math.hypot(O[iPo][0] - 5.6, O[iPo][1] - 17.0)) iPo = k;
  const Lf = bez(O[144], [-3.6, 9.2], [-0.4, 9.8], [3.6, 11.2]), J = Lf[12];                    // боковая борозда
  const Cs = bez(O[24], [-0.4, 15.6], [-1.8, 13.0], J);                                          // центральная борозда
  const Po = bez(O[iPo], [6.6, 14.2], [5.6, 10.4], O[72]);                                       // граница затылочной доли
  let m = 0; Po.forEach(([, y], k) => { if (Math.abs(y - 10.6) < Math.abs(Po[m][1] - 10.6)) m = k; });
  const TP = quad(Lf[24], [(Lf[24][0] + Po[m][0]) / 2, (Lf[24][1] + Po[m][1]) / 2 + 0.4], Po[m], 8);
  const rev = (a) => a.slice().reverse();
  return {
    out: O, Lf, Cs, Po, TP,
    lobes: {
      fr: [...arc(144, 24), ...Cs.slice(1), ...rev(Lf.slice(1, 12))],
      pa: [...arc(24, iPo), ...Po.slice(1, m + 1), ...TP.slice(1), ...rev(Lf.slice(12, 24)), ...rev(Cs.slice(1, -1))],
      oc: [...arc(iPo, 72), ...rev(Po.slice(1, -1))],
      te: [...arc(72, 144), ...Lf.slice(1), ...rev(TP.slice(0, -1)), ...Po.slice(m + 1, -1)],
    },
    optic: [[-9.4, 7.0], [-4.2, 4.3], [1.4, 5.4]],
    axon: bez([-1.0, 14.8], [0.6, 13.8], [0.8, 12.6], [2.2, 11.6], 16),
  };
})();
const LOBE = { fr: '#f4a6b8', pa: '#f6c98a', oc: '#aebcf0', te: '#a9d9a4' };
function pip(P, x, y) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
function edgeDist(P, x, y) { let d = 1e9; for (let i = 0; i < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length], vx = bx - ax, vy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1))); d = Math.min(d, Math.hypot(x - ax - vx * t, y - ay - vy * t)); } return d; }
// извилины: волнистые бороздки внутри доли (детерминированно), не заходят на значок
function gyri(g, P, avoid, seed) {
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let n = 0, tries = 0; n < 14 && tries < 400; tries++) {
    const x = -10 + rnd() * 20, y = 5 + rnd() * 13.4, a = rnd() * Math.PI, len = 2.0 + rnd() * 1.4;
    const pts = Array.from({ length: 13 }, (_, i) => { const u = i / 12 - 0.5, w = Math.sin(u * Math.PI * 3 + seed) * 0.32; return [x + Math.cos(a) * u * len - Math.sin(a) * w, y + Math.sin(a) * u * len + Math.cos(a) * w]; });
    if (!pts.every(([px, py]) => pip(P, px, py) && edgeDist(P, px, py) > 0.45 && Math.hypot(px - avoid[0], py - avoid[1]) > 1.9)) continue;
    fillPoly(g, tubePoly(pts, 0.28, 0.12)); n++;
  }
}
const ICON = {
  fr(g, x, y) { circ(g, x, y + 0.3, 0.72); g.fillRect(x - 0.36, y - 0.75, 0.72, 0.55); g.fillRect(x - 0.26, y - 0.98, 0.52, 0.2);   // лампочка: думаю
    for (const a of [0.5, 1.57, 2.64]) fillPoly(g, tubePoly([[x + Math.cos(a) * 0.95, y + 0.3 + Math.sin(a) * 0.95], [x + Math.cos(a) * 1.25, y + 0.3 + Math.sin(a) * 1.25]], 0.14)); },
  pa(g, x, y) { ell(g, x, y - 0.35, 0.62, 0.55); for (let i = 0; i < 4; i++) tube(g, [[x - 0.45 + i * 0.3, y - 0.2], [x - 0.5 + i * 0.32, y + 0.75 - Math.abs(i - 1.5) * 0.12]], 0.22);   // ладонь: чувствую
    tube(g, [[x + 0.45, y - 0.45], [x + 0.95, y + 0.05]], 0.24); },
  oc(g, x, y, bg) { fillPoly(g, [...quad([x - 1.05, y], [x, y + 1.0], [x + 1.05, y], 10), ...quad([x + 1.05, y], [x, y - 1.0], [x - 1.05, y], 10)]);   // глаз: вижу
    g.fillStyle = bg; fillPoly(g, [...quad([x - 0.8, y], [x, y + 0.72], [x + 0.8, y], 10), ...quad([x + 0.8, y], [x, y - 0.72], [x - 0.8, y], 10)]); g.fillStyle = '#4a3050'; circ(g, x, y, 0.34); },
  te(g, x, y) { fillPoly(g, tubePoly(arcPts(x + 0.1, y + 0.2, 0.68, -0.9, 3.5, 14), 0.26)); fillPoly(g, tubePoly(arcPts(x + 0.1, y + 0.2, 0.3, 0.2, 3.3, 8), 0.2));   // ухо: слышу
    fillPoly(g, tubePoly([[x - 0.56, y - 0.1], [x - 0.1, y - 0.95]], 0.24)); },
};
const ICON_AT = { fr: [-5.4, 13.2], pa: [2.8, 14.6], oc: [7.8, 11.4], te: [-1.6, 7.3] };
function brain() {
  const Bx = BRAIN;
  const A = piece((g, ink) => {
    g.fillStyle = ink(C.nerve); tube(g, quad(Bx.optic[0], Bx.optic[1], Bx.optic[2], 16), 0.8, 0.7);          // зрительный нерв: от глаза к мозгу
    g.fillStyle = ink(C.stem); g.fillRect(1.5, 0, 2.0, 2.0); tube(g, [[2.5, 1.6], [2.4, 4.4], [2.0, 7.6]], 2.0, 2.4);   // спинной мозг и ствол
    g.fillStyle = ink(P2.shade(C.stem, 0.1)); ell(g, 1.6, 6.6, 1.5, 1.2);                                   // мост
    g.fillStyle = ink(P2.shade(C.stem, -0.18), 'print'); for (const x of [2.0, 2.9]) g.fillRect(x - 0.06, 0.4, 0.12, 4.6);
    g.fillStyle = ink(C.brainD); fillPoly(g, blob(6.6, 5.3, 3.4, 2.3, 0.04, 9, 0.5));                          // мозжечок
    g.fillStyle = ink(P2.shade(C.brainD, -0.2), 'print');
    for (let yy = 3.5; yy < 7.4; yy += 0.5) { const w = 3.4 * Math.sqrt(Math.max(0, 1 - ((yy - 5.3) / 2.3) ** 2)) * 0.86; if (w > 0.6) fillPoly(g, tubePoly(quad([6.6 - w, yy], [6.6, yy + 0.28], [6.6 + w, yy], 10), 0.13)); }
    g.fillStyle = ink(C.sclera); circ(g, -10.4, 7.2, 1.5);                                                   // глаз
    g.fillStyle = ink(C.iris, 'print'); circ(g, -11.1, 7.25, 0.72); g.fillStyle = ink('#1d1410', 'print'); circ(g, -11.35, 7.25, 0.34);
    g.fillStyle = ink('#ffffff', 'print'); circ(g, -11.25, 7.6, 0.16);
    tag(g, ink, 5.8, 1.3, T('к телу', 'to body'), '#7a4a1c');
  }, 24.6, 9.2, 'brainA');
  const B = piece((g, ink) => {
    stalk(g, ink, C.stem, 2.0, 6.4, 2.4);
    g.fillStyle = ink(C.brainD); fillPoly(g, Bx.out);
    for (const k of ['fr', 'pa', 'oc', 'te']) { g.fillStyle = ink(LOBE[k]); fillPoly(g, Bx.lobes[k]); }
    ['fr', 'pa', 'oc', 'te'].forEach((k, i) => { g.fillStyle = ink(P2.shade(LOBE[k], -0.2), 'print'); gyri(g, Bx.lobes[k], ICON_AT[k], 7 + i * 131); });
    g.fillStyle = ink(P2.shade(C.brainD, -0.25), 'print');                                                   // главные борозды
    fillPoly(g, tubePoly(Bx.Lf, 0.42, 0.3)); fillPoly(g, tubePoly(Bx.Cs, 0.36, 0.3)); fillPoly(g, tubePoly(Bx.Po, 0.3, 0.26)); fillPoly(g, tubePoly(Bx.TP, 0.24, 0.2));
    for (const k of ['fr', 'pa', 'oc', 'te']) { const [x, y] = ICON_AT[k]; g.fillStyle = ink('#fff7ea', 'print'); circ(g, x, y, 1.45); g.fillStyle = ink(P2.shade(LOBE[k], -0.5), 'print'); ICON[k](g, x, y, ink('#fff7ea', 'print')); }
  }, 20.4, 18.6, 'brainB', (P) => P.marks('scallop', { color: '#ffffff', alpha: 0.18, size: 0.045 }));
  const M = piece((g, ink) => {
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#fbe7ef'); circ(g, 0, 14, 4.2);
    const NC = '#9b6fd0', ND = '#6f4aa8';
    g.fillStyle = ink(NC, 'print');
    for (const a of [1.2, 1.9, 2.6, 3.3, 4.1]) twig(g, -1.8, 15.4, a, 1.3, 0.34, 2);                          // дендриты: ловят сигналы
    circ(g, -1.8, 15.4, 1.0);                                                                                   // тело клетки
    fillPoly(g, tubePoly(Bx.axon, 0.36, 0.3));                                                                 // аксон: передаёт дальше
    for (const a of [-0.2, -0.9, -1.6]) twig(g, 2.2, 11.6, a, 0.8, 0.24, 1);
    for (const a of [2.4, 3.0, 1.8]) twig(g, 4.0, 10.0, a, 1.1, 0.3, 1);                                      // следующая клетка
    circ(g, 4.0, 10.0, 0.95);
    g.fillStyle = ink(ND, 'print'); circ(g, -1.8, 15.4, 0.42); circ(g, 4.0, 10.0, 0.38);
    g.fillStyle = ink('#fff3d6', 'print'); for (const u of [0.2, 0.45, 0.7]) { const [x, y] = polyAtS(Bx.axon, u); ell(g, x, y, 0.42, 0.3, Math.atan2(11.6 - 14.8, 2.2 + 1.0)); }   // миелин
    g.fillStyle = ink(C.nerve, 'print'); for (const [x, y] of [[2.7, 11.0], [2.5, 10.6], [3.1, 11.3]]) circ(g, x, y, 0.16);   // искорки в синапсе
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));          // оправа лупы
    tag(g, ink, 0, 8.6, T('нейроны', 'neurons'), '#5a2a8a');
  }, 10, 18.8, 'neuron');
  return { layers: [L(A, 0, -2.0), L(B, 0, -1.0), L(M, 12.8, 0)], h: 18 };
}

// ---------- желудок ----------
// подробный желудок «в разрезе»: A пищевод и двенадцатиперстная кишка → B желудок изнутри (складки, сок, еда) → C мышечная стенка и привратник
export const STOM = {
  eso: [[-0.8, 20.2], [-0.7, 13.6]],
  duo: [[6.6, 6.0], [8.4, 6.6], [9.6, 4.2], [8.6, 1.6], [5.6, 1.1], [2.4, 1.2]],
  mix: [-2.6, 7.8, 3.2, 3.6],                    // перемешивание: центр и радиусы
  out: [[0.6, 4.0], [3.6, 4.4], [6.2, 6.0]],     // к привратнику
};
function stomach() {
  const W = '#e8836a', WD = '#c4593f', IN = '#f2a48c';
  const great = [...bez([-1.6, 13.4], [-2.0, 16.8], [-7.6, 17.4], [-8.0, 12.6]), ...bez([-8.0, 12.6], [-8.6, 6.0], [-5.4, 1.2], [0.6, 1.4]), ...bez([0.6, 1.4], [3.4, 1.5], [5.0, 3.2], [6.0, 4.8])];
  const out = [...great, [6.7, 5.2], [6.7, 6.8], ...bez([6.0, 7.0], [4.6, 8.0], [2.0, 6.4], [0.6, 7.6]), ...bez([0.6, 7.6], [-0.6, 8.6], [-0.4, 11.6], [0.2, 13.4])];
  const A = piece((g, ink) => {
    stalk(g, ink, WD, 1.0, 14, -0.9); g.fillStyle = ink(WD); g.fillRect(-0.9, 0.9, 3.6, 0.8);   // ножка и перемычка за желудком
    g.fillStyle = ink(C.stomD); tube(g, [[-0.7, 12.8], [-0.8, 16.6], [-0.9, 20.6]], 1.9, 2.0);
    g.fillStyle = ink(P2.shade(C.stomD, -0.15), 'print'); for (const x of [-1.2, -0.75, -0.3]) g.fillRect(x - 0.07, 13.4, 0.14, 7.0);
    g.fillStyle = ink('#e9a86a'); tube(g, STOM.duo, 1.7, 1.4);
    g.fillStyle = ink(P2.shade('#e9a86a', -0.18), 'print'); for (let i = 1; i < 12; i++) { const [x, y] = polyAtS(STOM.duo, i / 12); g.fillRect(x - 0.08, y - 0.5, 0.16, 1.0); }
    tag(g, ink, -0.9, 21.5, T('еда', 'food'), '#8a4a1c'); tag(g, ink, 8.6, 8.0, T('в кишку', 'to gut'), '#8a4a1c');
  }, 24, 22.6, 'stomachA');
  const B = piece((g, ink) => {
    stalk(g, ink, WD, 1.6, 1.8, 0.8);
    g.fillStyle = ink(IN); fillPoly(g, out);
    g.fillStyle = ink(P2.shade(IN, -0.12), 'print');                        // складки слизистой
    for (const k of [0.82, 0.66, 0.5, 0.34]) fillPoly(g, tubePoly(great.slice(4, -3).map(([x, y], i) => [-2.4 + (x + 2.4) * k + Math.sin(i * 0.9 + k * 9) * 0.25, 7.6 + (y - 7.6) * k]), 0.34, 0.24));
    const pool = great.filter(([, y]) => y < 4.6).map(([x, y]) => [-2.0 + (x + 2.0) * 0.93, 4.6 + (y - 4.6) * 0.8]);
    g.fillStyle = ink('#d9cf72', 'print'); fillPoly(g, [[pool[0][0], 4.6], ...pool, [pool[pool.length - 1][0], 4.6]]);   // желудочный сок
    g.fillStyle = ink('#efe7a4', 'print'); for (const [x, y, r] of [[-5.2, 3.8, 0.28], [-3.4, 3.0, 0.2], [-1.0, 3.6, 0.26], [1.6, 3.2, 0.18], [-4.4, 4.2, 0.16]]) circ(g, x, y, r);
    for (const [x, y, r, c] of [[-4.0, 3.4, 0.6, '#9a6a3a'], [-2.0, 3.0, 0.5, '#7fae5a'], [0.4, 3.6, 0.45, '#e7c27a'], [-6.0, 5.8, 0.5, '#c27a4a']]) { g.fillStyle = ink(c, 'print'); fillPoly(g, blob(x, y, r, r * 0.8, 0.18, 5, x)); }
    g.fillStyle = ink(P2.shade(IN, -0.2), 'print'); fillPoly(g, tubePoly(bez([0.2, 13.0], [-0.4, 11.6], [-0.4, 8.6], [0.8, 7.8], 16), 0.5, 0.3));   // малая кривизна изнутри
  }, 18.4, 18.0, 'stomachB');
  const Cw = piece((g, ink) => {
    stalk(g, ink, WD, 1.6, 2.0, -1.4);
    g.fillStyle = ink(W); fillPoly(g, tubePoly(great, 2.8, 1.7));
    g.fillStyle = ink(W); ell(g, -5.0, 13.8, 2.6, 2.2, 0.4);                       // дно желудка
    g.fillStyle = ink(W); tube(g, [[5.2, 4.0], [6.3, 5.6]], 1.5);                   // перемычка к привратнику
    g.fillStyle = ink(WD); ell(g, 6.3, 6.0, 0.75, 1.25, 0);                        // привратник
    g.fillStyle = ink(P2.shade(W, -0.16), 'print');                                // мышечные волокна
    for (let i = 2; i < great.length - 2; i += 2) { const [x, y] = great[i], [x2, y2] = great[i + 1], a = Math.atan2(y2 - y, x2 - x) + 0.9; fillPoly(g, tubePoly([[x - Math.cos(a) * 0.8, y - Math.sin(a) * 0.8], [x + Math.cos(a) * 0.8, y + Math.sin(a) * 0.8]], 0.14)); }
    g.fillStyle = ink(P2.shade(W, 0.25), 'print'); fillPoly(g, tubePoly(bez([-6.4, 15.6], [-7.6, 12.4], [-7.4, 7.0], [-5.0, 3.8], 18), 0.3, 0.6));   // блик
  }, 21, 19.2, 'stomachC', (P) => P.marks('wave', { color: P2.shade(WD, -0.2), alpha: 0.2, size: 0.05, angle: 0.7 }));
  return { layers: [L(A, 0, -2.4), L(B, 0, -1.2), L(Cw, 0, 0)], h: 22 };
}

// ---------- кости ----------
// подробные: A скелет целиком → R правая рука (машет) → B бедренная кость в разрезе → M лупа с костным мозгом
// пути общие с pc-world.js: в кость по артерии течёт кровь, из костного мозга по вене выходят новые клетки крови
export const BONE = (() => {
  const shaft = bez([0.15, 15.2], [0.5, 11], [-0.4, 7], [0, 3.0], 20);
  const shx = (y) => { for (let i = 1; i < shaft.length; i++) { const [x0, y0] = shaft[i - 1], [x1, y1] = shaft[i]; if (y <= y0 && y >= y1) return x0 + (x1 - x0) * (y0 - y) / (y0 - y1 || 1); } return 0; };
  const side = (d, y0, y1) => Array.from({ length: 9 }, (_, i) => { const y = y0 + (y1 - y0) * i / 8; return [shx(Math.max(3, y)) + d, y]; });   // вплотную к кости: иначе в щели остаётся бумага
  const vein = [[0.1, 10.0], [shx(9.95) + 1.4, 9.95], ...side(2.2, 9.6, 0.3)];       // вена уходит вниз, в тело
  const ves = bez([-3.5, 16.0], [-1.4, 17.6], [1.4, 17.0], [3.6, 15.2], 20);
  return {
    shoulder: [3.0, 12.75], shaft,                                                         // рука машет вокруг плеча
    cav: bez([0.15, 14.0], [0.45, 11], [-0.35, 7], [0, 4.4], 20),                   // полость с костным мозгом
    art: [...side(1.62, 0.3, 8.9), [shx(9.25) + 1.0, 9.25], [0.1, 9.3]],                           // артерия: кровь в кость
    vein,                                                                            // вена: новые клетки — в кровь
    cells: [[[0.0, 5.2], [-0.2, 7.4], ...vein], [[0.3, 13.6], [0.3, 11.6], ...vein]],
    stem: [-1.0, 13.4], ves,                                                         // лупа: клетка-мама и сосуд
    mout: [[[-1.0, 13.4], [-0.4, 15.0], [0.0, 16.85]], [[-1.0, 13.4], [1.0, 14.0], [1.86, 16.3]], [[-1.0, 13.4], [-2.2, 14.4], [-2.5, 16.55]]],
  };
})();
function bones() {
  const V = BONE, BN = C.bone, BD = C.boneD, MAR = '#c9434c';
  const skel = (g, e) => {                                                                                        // e — запас для тёмной кромки
    ell(g, 0, 17.1, 2.05 + e, 2.15 + e); g.beginPath(); g.roundRect(-1.35 - e, 13.95 - e, 2.7 + 2 * e, 1.9 + 2 * e, 0.8); g.fill();   // череп и челюсть
    tube(g, [[0, 14.2], [0, 12.9]], 0.7 + e);
    tube(g, quad([-3.0, 12.95], [0, 12.55], [3.0, 12.95], 10), 0.42 + e);                                          // ключицы
    tube(g, [[0, 13.0], [0, 6.8]], 0.75 + e);                                                                      // позвоночник
    for (let k = 0; k < 6; k++) { const y = 12.35 - k * 0.6, w = 2.3 + 0.5 * Math.sin((k + 1) / 7 * Math.PI);
      for (const s of [-1, 1]) tube(g, quad([s * 0.3, y], [s * (w + 0.5), y + 0.25], [s * w * 0.55, y - 1.25], 12), 0.34 + e, 0.28 + e); }   // рёбра
    g.beginPath(); g.roundRect(-0.35 - e, 9.7 - e, 0.7 + 2 * e, 3.0 + 2 * e, 0.3); g.fill();                        // грудина
    for (const s of [-1, 1]) fillPoly(g, blob(s * 1.55, 7.05, 1.45 + e, 1.1 + e, 0.08, 3, s > 0 ? 0.4 : 2.7));     // таз
    tube(g, [[-3.0, 12.75], [-3.45, 9.5]], 0.55 + e, 0.45 + e); circ(g, -3.45, 9.5, 0.36 + e);                      // левая рука висит
    tube(g, [[-3.3, 9.4], [-3.55, 6.75]], 0.26 + e); tube(g, [[-3.62, 9.4], [-4.0, 6.8]], 0.26 + e); circ(g, -3.8, 6.55, 0.42 + e);
    for (let i = 0; i < 4; i++) tube(g, [[-3.5 - i * 0.2, 6.4], [-3.45 - i * 0.26, 5.1 + (i === 0 || i === 3 ? 0.25 : 0)]], 0.16 + e);
    tube(g, [[-3.4, 6.5], [-3.0, 5.7]], 0.17 + e);
    circ(g, 3.0, 12.75, 0.38 + e);                                                                                 // плечо: сюда крепится правая рука
    for (const s of [-1, 1]) {                                                                                     // ноги
      tube(g, [[s * 1.45, 6.6], [s * 1.6, 3.5]], 0.62 + e, 0.5 + e); circ(g, s * 1.6, 3.4, 0.42 + e);
      tube(g, [[s * 1.5, 3.3], [s * 1.5, 0.75]], 0.42 + e); tube(g, [[s * 1.95, 3.1], [s * 1.95, 0.85]], 0.2 + e);
      fillPoly(g, [[s * (1.1 - e), 0], [s * (2.9 + e), 0], [s * (2.7 + e), 0.45 + e], [s * 1.9, 0.75 + e], [s * (1.2 - e), 0.8 + e]]);
    }
  };
  const A = piece((g, ink) => {                                                                                    // скелет: 206 костей
    g.fillStyle = ink(BD); skel(g, 0.18);
    g.fillStyle = ink(BN); skel(g, 0);
    g.fillStyle = ink(C.boneL, 'print'); ell(g, -0.8, 18.1, 0.9, 0.55, -0.4);
    g.fillStyle = ink(C.ink, 'print'); ell(g, -0.78, 16.65, 0.55, 0.62); ell(g, 0.78, 16.65, 0.55, 0.62); fillPoly(g, [[0, 15.95], [-0.3, 15.3], [0.3, 15.3]]);
    g.fillStyle = ink(BD, 'print'); for (let i = -3; i <= 3; i++) g.fillRect(i * 0.34 - 0.04, 14.15, 0.08, 0.8);     // зубы
    fillPoly(g, tubePoly([[-1.1, 14.55], [1.1, 14.55]], 0.07));
    for (let y = 7.1; y < 12.9; y += 0.5) fillPoly(g, tubePoly([[-0.36, y], [0.36, y]], 0.07));                      // позвонки
    for (const s of [-1, 1]) { ell(g, s * 1.3, 6.75, 0.36, 0.3); circ(g, s * 1.6, 3.4, 0.16); }                      // дырки в тазу и коленные чашечки
    g.fillStyle = ink('#f3c46c', 'print'); fillPoly(g, tubePoly([[1.45, 6.4], [1.6, 3.7]], 0.34, 0.26));           // бедро — оно и есть в разрезе рядом
  }, 12, 19.4, 'boneA');
  const arm = (g, e) => {
    circ(g, 3.0, 12.75, 0.4 + e); tube(g, [[3.0, 12.75], [4.35, 14.85]], 0.55 + e, 0.45 + e); circ(g, 4.4, 14.95, 0.36 + e);
    tube(g, [[4.3, 15.05], [4.55, 17.35]], 0.26 + e); tube(g, [[4.62, 14.95], [4.92, 17.3]], 0.26 + e); circ(g, 4.75, 17.55, 0.42 + e);
    for (let i = 0; i < 4; i++) tube(g, [[4.45 + i * 0.2, 17.75], [4.35 + i * 0.26, 19.0 - (i === 0 || i === 3 ? 0.25 : 0)]], 0.16 + e);
    tube(g, [[4.35, 17.5], [3.85, 18.2]], 0.17 + e);
  };
  const R = piece((g, ink) => {                                                                                    // правая рука: «привет!»
    g.fillStyle = ink(BD); arm(g, 0.18);
    g.fillStyle = ink(BN); arm(g, 0);
    g.fillStyle = ink(BD, 'print'); circ(g, 4.4, 14.95, 0.13);
  }, 12, 19.4, 'boneR');
  const femur = (g, e) => {                                                                                        // бедренная кость
    tube(g, V.shaft, 2.4 + 2 * e);
    tube(g, [[0.2, 15.0], [-1.65, 16.25]], 1.6 + 2 * e); circ(g, -1.75, 16.3, 1.4 + e);                            // шейка и головка
    fillPoly(g, blob(1.35, 16.0, 0.95 + e, 1.3 + e, 0.06, 3, 1));                                                  // большой вертел
    circ(g, -0.9, 13.8, 0.45 + e);
    fillPoly(g, tubePoly([[0, 4.6], [0, 2.2]], 2.4 + 2 * e, 3.6 + 2 * e)); circ(g, -1.15, 1.55, 1.4 + e); circ(g, 1.15, 1.55, 1.4 + e);   // мыщелки у колена
  };
  const B = piece((g, ink) => {
    stalk(g, ink, BD, 1.0, 1.2, 0);
    g.fillStyle = ink(C.art); tube(g, V.art, 0.6, 0.45);                                                          // сосуды входят в кость
    g.fillStyle = ink(C.vein); tube(g, V.vein, 0.5, 0.65);
    g.fillStyle = ink(BD); femur(g, 0.16);
    g.fillStyle = ink(BN); femur(g, 0);
    g.fillStyle = ink('#f6dcb4', 'print');                                                                         // губчатые концы
    circ(g, -1.75, 16.3, 1.05); fillPoly(g, blob(1.2, 15.7, 0.7, 0.9, 0.06, 3, 1)); fillPoly(g, tubePoly([[0.1, 15.2], [-1.4, 16.1]], 1.0));
    circ(g, -1.15, 1.6, 1.05); circ(g, 1.15, 1.6, 1.05); fillPoly(g, tubePoly([[0, 4.4], [0, 2.0]], 1.6, 2.8));
    let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const pores = (cx, cy, rx, ry, n) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd());
      g.fillStyle = ink(rnd() < 0.45 ? '#e0727a' : '#dcb083', 'print'); ell(g, cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, 0.17 + rnd() * 0.1, 0.12 + rnd() * 0.08, rnd() * 3); } };
    pores(-1.75, 16.3, 0.85, 0.85, 14); pores(1.2, 15.6, 0.55, 0.75, 7); pores(-0.6, 15.6, 0.6, 0.4, 5);
    pores(-1.15, 1.6, 0.85, 0.8, 11); pores(1.15, 1.6, 0.85, 0.8, 11); pores(0, 3.3, 1.0, 0.7, 8);
    g.fillStyle = ink(MAR, 'print'); fillPoly(g, tubePoly(V.cav, 1.15));                                          // красный костный мозг
    g.fillStyle = ink('#e77a80', 'print'); for (let i = 1; i < 20; i += 2) { const [x, y] = V.cav[i]; circ(g, x + (i % 4 ? 0.25 : -0.25), y, 0.13); }
    g.fillStyle = ink('#9fd3ec', 'print');                                                                         // зоны роста из хряща
    fillPoly(g, tubePoly(quad([-2.75, 15.45], [-1.75, 15.95], [-0.8, 16.95], 10), 0.24));
    fillPoly(g, tubePoly(quad([-2.25, 2.75], [0, 3.2], [2.25, 2.75], 12), 0.26));
  }, 7, 18, 'boneB', (P) => P.marks('hatch', { color: P2.shade(BD, -0.3), alpha: 0.12, size: 0.05, angle: 1.2 }));
  const M = piece((g, ink) => {                                                                                    // лупа: в костном мозге рождается кровь
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f6cfc8'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink(BN, 'print'); fillPoly(g, tubePoly(quad([-3.9, 12.4], [-2.4, 10.2], [-0.2, 9.9], 12), 0.9));   // перекладинка губчатой кости
    g.fillStyle = ink('#fbefd6', 'print'); for (const [x, y, r] of [[2.7, 11.9, 0.7], [-3.0, 15.2, 0.55], [3.1, 13.6, 0.5]]) circ(g, x, y, r);   // жировые клетки
    g.fillStyle = ink('#e88a8f', 'print'); fillPoly(g, tubePoly(V.ves, 1.0));                                      // сосуд: отсюда клетки уходят в кровь
    g.fillStyle = ink('#f4b0b3', 'print'); fillPoly(g, tubePoly(V.ves, 0.5));
    g.fillStyle = ink('#c9a0dc', 'print'); circ(g, V.stem[0], V.stem[1], 0.95);                                    // клетка-мама
    g.fillStyle = ink('#8e5fae', 'print'); circ(g, V.stem[0], V.stem[1], 0.5);
    for (const [x, y] of [[1.3, 12.3], [2.2, 14.6], [-2.4, 12.4], [0.3, 11.2], [-1.6, 11.4]]) {                    // красные клетки
      g.fillStyle = ink('#e5525c', 'print'); ell(g, x, y, 0.5, 0.42); g.fillStyle = ink('#f08a90', 'print'); ell(g, x, y, 0.2, 0.16); }
    for (const [x, y] of [[-2.6, 14.0], [1.0, 15.1]]) {                                                            // белые клетки
      g.fillStyle = ink('#fbf8f2', 'print'); circ(g, x, y, 0.55); g.fillStyle = ink('#9b7ac0', 'print'); ell(g, x - 0.15, y, 0.2, 0.28); ell(g, x + 0.18, y + 0.05, 0.18, 0.24); }
    g.fillStyle = ink('#f3b06a', 'print'); for (const [x, y] of [[0.2, 13.0], [-0.2, 12.1], [2.0, 13.2]]) ell(g, x, y, 0.2, 0.13, 0.6);   // пластинки
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('костный мозг', 'bone marrow'), '#8a2a1c');
  }, 10, 18.8, 'boneM');
  return { layers: [L(A, -4.6, -1.4), L(R, -4.6, -1.2), L(B, 4.4, 0), L(M, 13.8, -0.4)], h: 19.4 };
}

// ---------- мышцы ----------
// подробные: A стол, лопатка и плечевая кость → T трицепс → F предплечье с гантелей (сгибается вокруг локтя) → B бицепс → M лупа → W волокна в лупе
// пути и точки общие с pc-world.js: локоть — ось сгиба, по нервам бегут команды «сожмись»
export const MUSC = (() => {
  const E = [-2.0, 6.0], A0 = 20 * Math.PI / 180, d = [Math.cos(A0), Math.sin(A0)], n = [-d[1], d[0]];
  return {
    E, A0, P: (t, o) => [E[0] + d[0] * t + n[0] * o, E[1] + d[1] * t + n[1] * o],    // точка предплечья: t — вдоль, o — поперёк
    bTop: [-1.4, 16.4], tTop: [-3.6, 15.4],                                            // откуда растут бицепс и трицепс
    bNerve: [[-2.0, 16.9], [-0.4, 17.4], [0.7, 15.6], [0.95, 12.8]],                   // команда бицепсу: от плеча
    tNerve: [[-3.9, 17.6], [-5.4, 16.6], [-5.2, 14.6], [-4.7, 12.8]],                  // команда трицепсу
  };
})();
// мышца-веретено: толстая посередине, к сухожилиям тонкая; bulge — брюшко выпирает вбок
const spindle = (cx, y0, y1, w, bulge = 0, n = 24) => { const R = [], Lf = []; for (let i = 0; i <= n; i++) { const t = i / n, y = y0 + (y1 - y0) * t, k = Math.sin(Math.PI * t), hw = 0.12 + w * Math.pow(k, 0.7);
  R.push([cx + bulge * k + hw, y]); Lf.push([cx + bulge * k * 0.4 - hw, y]); } return [...R, ...Lf.reverse()]; };
function muscles() {
  const V = MUSC, P = V.P, MU = C.muscle, ML = C.muscleL, MD = C.muscleD, TD = C.tendon, BN = C.bone, BD = C.boneD, WOOD = '#c99a6b', WOODD = '#a5774c';
  const A = piece((g, ink) => {                                                                                  // локоть стоит на столе
    g.fillStyle = ink(WOODD); for (const x of [-5.4, 3.2]) tube(g, [[x, 0], [x, 4.4]], 0.7, 0.7, false);
    g.fillStyle = ink(WOOD); g.beginPath(); g.roundRect(-6.4, 4.3, 10.6, 0.95, 0.3); g.fill();
    g.fillStyle = ink(WOODD, 'print'); for (const y of [4.55, 4.95]) fillPoly(g, tubePoly(quad([-6.0, y], [-1, y + 0.12], [3.9, y - 0.05], 12), 0.07));
    g.fillStyle = ink(BD); fillPoly(g, blob(-4.3, 15.4, 2.2, 2.6, 0.08, 3, 0.7));                                    // лопатка
    g.fillStyle = ink(BN); tube(g, [[-2.2, 15.6], [-2.0, 6.4]], 1.0, 0.9); circ(g, -2.3, 15.8, 1.2); circ(g, -2.0, 6.0, 0.9);   // плечевая кость
    g.fillStyle = ink(C.boneL, 'print'); ell(g, -2.7, 16.2, 0.45, 0.3, -0.3); fillPoly(g, tubePoly([[-2.4, 14.0], [-2.25, 8.0]], 0.14));
    g.fillStyle = ink(C.nerve); tube(g, V.bNerve, 0.38, 0.32);                                                     // нерв к бицепсу
    g.fillStyle = ink(C.nerveL, 'print'); fillPoly(g, tubePoly(V.bNerve.map(([x, y]) => [x - 0.08, y]), 0.1));
  }, 14, 19, 'muscA');
  const Tr = piece((g, ink) => {                                                                                 // трицепс: разгибает руку
    g.fillStyle = ink(C.nerve); tube(g, V.tNerve, 0.38, 0.32);
    g.fillStyle = ink(TD); tube(g, [[-3.4, 14.6], [-3.6, 16.6]], 0.55); tube(g, [[-3.0, 7.8], [-2.6, 5.4]], 0.7, 0.55);   // сухожилия: к лопатке и к локтю
    g.fillStyle = ink(MD); fillPoly(g, spindle(-3.6, 7.2, 15.2, 1.45, -0.3));
    g.fillStyle = ink(MU); fillPoly(g, spindle(-3.6, 7.4, 15.0, 1.3, -0.3));
    g.fillStyle = ink(P2.shade(MU, 0.22), 'print'); for (let i = -2; i <= 2; i++) fillPoly(g, tubePoly(quad([-3.6 + i * 0.4, 8.0], [-3.6 + i * 0.62, 11.2], [-3.6 + i * 0.4, 14.4], 10), 0.08));
    tag(g, ink, -5.6, 15.4, T('трицепс', 'triceps'), '#7a1f26');
  }, 18, 18.4, 'muscT', (P) => P.marks('stripe', { color: P2.shade(MU, -0.3), alpha: 0.14, size: 0.04, angle: 1.5 }));
  const F = piece((g, ink) => {                                                                                  // предплечье с гантелей
    g.fillStyle = ink(BN); circ(g, ...P(-0.5, -0.1), 0.6);
    tube(g, [P(-0.4, -0.3), P(7.0, -0.25)], 0.5); tube(g, [P(0.2, 0.35), P(7.0, 0.3)], 0.5);                       // локтевая и лучевая кости
    g.fillStyle = ink(MD); ell(g, ...P(2.5, 0.05), 2.75, 1.15, V.A0);
    g.fillStyle = ink(ML); ell(g, ...P(2.5, 0.05), 2.6, 1.0, V.A0);                                                // мышцы предплечья
    g.fillStyle = ink(TD); for (const o of [0.35, -0.12]) tube(g, [P(4.6, o), P(7.1, o * 0.7)], 0.24);              // сухожилия к пальцам
    g.fillStyle = ink('#7b808a'); fillPoly(g, tubePoly([P(7.6, -2.4), P(7.6, 2.4)], 0.45));                         // гантеля
    g.fillStyle = ink('#3f4552'); for (const s of [-1, 1]) fillPoly(g, tubePoly([P(7.6, s * 1.7), P(7.6, s * 2.7)], 2.4));
    g.fillStyle = ink('#5d6472', 'print'); for (const s of [-1, 1]) fillPoly(g, tubePoly([P(7.15, s * 1.75), P(7.15, s * 2.65)], 0.18));
    g.fillStyle = ink(C.skin); circ(g, ...P(7.6, 0.05), 1.05);                                                     // кулак
    g.fillStyle = ink(C.skinD, 'print'); for (const o of [-0.45, 0, 0.45]) fillPoly(g, tubePoly([P(8.25, o), P(8.55, o)], 0.12));
    g.fillStyle = ink(P2.shade(ML, 0.25), 'print'); for (const o of [-0.4, 0, 0.4]) fillPoly(g, tubePoly([P(0.6, o * 0.6), P(2.5, o), P(4.4, o * 0.6)], 0.08));
  }, 16, 12, 'muscF', (P) => P.marks('stripe', { color: P2.shade(ML, -0.3), alpha: 0.14, size: 0.04, angle: 0.35 }));
  const B = piece((g, ink) => {                                                                                  // бицепс: сгибает руку
    g.fillStyle = ink(TD); tube(g, [V.bTop, [-0.8, 14.3]], 0.45); tube(g, [[-0.7, 7.8], [-1.2, 5.6]], 0.55, 0.45);
    g.fillStyle = ink(MD); fillPoly(g, spindle(-0.75, 7.4, 14.6, 1.55, 0.35));
    g.fillStyle = ink(ML); fillPoly(g, spindle(-0.75, 7.6, 14.4, 1.4, 0.35));
    g.fillStyle = ink(P2.shade(ML, 0.3), 'print'); for (let i = -2; i <= 2; i++) fillPoly(g, tubePoly(quad([-0.6 + i * 0.35, 7.9], [-0.6 + i * 0.6, 11.0], [-0.6 + i * 0.35, 14.1], 10), 0.08));
    g.fillStyle = ink('#f3a0a5', 'print'); ell(g, -0.1, 12.0, 0.45, 1.3, -0.1);                                   // блик
    tag(g, ink, 1.3, 15.3, T('бицепс', 'biceps'), '#7a1f26');
  }, 12, 18, 'muscB', (P) => P.marks('stripe', { color: P2.shade(ML, -0.3), alpha: 0.14, size: 0.04, angle: 1.5 }));
  const M = piece((g, ink) => {                                                                                  // лупа: мышца из волокон
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f6d0cc'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink(TD, 'print'); fillPoly(g, tubePoly([[-4.2, 14], [-3.0, 14]], 3.6));                          // сухожилие тянет за кость
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('волокна', 'fibers'), '#7a1f26');
  }, 10, 18.8, 'muscM');
  const W = piece((g, ink) => {                                                                                  // волокна: при сжатии полоски сдвигаются
    g.fillStyle = ink('#c9505a'); g.beginPath(); g.roundRect(-3.2, 12.1, 6.6, 3.8, 0.5); g.fill();
    g.fillStyle = ink('#a8343f', 'print'); for (let x = -2.75; x < 3.3; x += 0.9) g.fillRect(x - 0.2, 12.1, 0.4, 3.8);   // тёмные полоски
    g.fillStyle = ink('#f7c6c8', 'print'); for (let x = -2.3; x < 3.3; x += 0.9) g.fillRect(x - 0.04, 12.1, 0.08, 3.8);
    for (const y of [13.05, 14.0, 14.95]) g.fillRect(-3.2, y - 0.05, 6.6, 0.1);                                    // нити-миофибриллы
  }, 8, 16.2, 'muscW');
  return { layers: [L(A, 0, -1.6), L(Tr, 0, -1.2), L(F, 0, -0.8), L(B, 0, 0), L(M, 13.4, -0.6), L(W, 13.4, -0.4)], h: 19 };
}

// ---------- глаз ----------
// подробный: спереди — B лицо и белок с радужкой → P зрачок (сужается на свету) → U верхнее веко (моргает) → R луч фонарика → F фонарик;
// сбоку — O дерево → E глаз в разрезе: свет через хрусталик, перевёрнутая картинка на сетчатке, зрительный нерв в мозг
export const EYE = (() => {
  const lens = [-2.4, 9.0], ret = 3.95;
  return {
    faceDx: -5.4, eyeDx: 11.1, treeDx: 2.1, pupil: [0, 8.2], lidTop: 10.35, head: [-4.5, 4.5],
    rays: [[[-9, 9.2], lens, [ret, 6.4]], [[-9, 3.0], lens, [ret, 11.6]]],          // свет от верхушки и от ствола — крест-накрест
    nerve: [[4.2, 9.0], [5.4, 9.3], [6.6, 9.8]],
  };
})();
function eye() {
  const V = EYE, SKIN = C.skin, SD = C.skinD, SCL = C.sclera;
  const almond = (k = 1) => [...bez([-3.9, 8.2], [-2.2, 10.9], [2.2, 10.9], [3.9, 8.2], 16), ...bez([3.9, 8.2], [2.2, 5.6], [-2.2, 5.6], [-3.9, 8.2], 16).slice(1)].map(([x, y]) => [x * k, 8.2 + (y - 8.2) * k]);
  const B = piece((g, ink) => {                                                                                  // лицо: белок и радужка
    stalk(g, ink, SD, 1.6, 3.2, 0);
    g.fillStyle = ink(SD); fillPoly(g, blob(0, 8.4, 5.15, 5.55, 0.04, 5, 0.3));
    g.fillStyle = ink(SKIN); fillPoly(g, blob(0, 8.4, 5.0, 5.4, 0.04, 5, 0.3));
    g.fillStyle = ink(C.hair); fillPoly(g, tubePoly(quad([-4.0, 11.4], [0, 12.9], [4.0, 11.4], 16), 0.7, 0.4));   // бровь
    g.fillStyle = ink(SCL); fillPoly(g, almond());
    g.fillStyle = ink(C.iris); circ(g, ...V.pupil, 1.75);
    g.fillStyle = ink(C.irisD, 'print'); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; fillPoly(g, tubePoly([[Math.cos(a) * 0.95, 8.2 + Math.sin(a) * 0.95], [Math.cos(a) * 1.6, 8.2 + Math.sin(a) * 1.6]], 0.08)); }
    fillPoly(g, tubePoly(arcPts(...V.pupil, 1.7, 0, 6.3, 30), 0.12));
    g.fillStyle = ink('#e7b9ad', 'print'); for (const [a, b] of [[-3.3, 7.8], [3.2, 8.5], [-3.0, 8.7]]) fillPoly(g, tubePoly([[a, b], [a * 0.82, b + 0.25]], 0.08, 0.05));
    g.fillStyle = ink(SD, 'print'); fillPoly(g, tubePoly(bez([3.9, 8.2], [2.2, 5.6], [-2.2, 5.6], [-3.9, 8.2], 16), 0.14));   // нижнее веко
    for (let i = 1; i < 8; i++) { const [x, y] = bezAt0([3.9, 8.2], [2.2, 5.6], [-2.2, 5.6], [-3.9, 8.2], i / 8); fillPoly(g, tubePoly([[x, y - 0.05], [x * 1.06, y - 0.45]], 0.07)); }
    tag(g, ink, 0, 3.7, T('зрачок', 'pupil'), '#2f4f7a');
  }, 11.4, 14.6, 'eyeB');
  const P = piece((g, ink) => {                                                                                  // зрачок: дырочка для света
    g.fillStyle = ink('#1d1410'); circ(g, ...V.pupil, 0.85);
    g.fillStyle = ink('#ffffff', 'print'); circ(g, -0.35, 8.6, 0.22);
  }, 4, 10, 'eyeP');
  const U = piece((g, ink) => {                                                                                  // верхнее веко: в pc-world сжато в полоску, при моргании опускается
    const lid = almond(1.06);
    g.fillStyle = ink(P2.shade(SKIN, -0.04)); fillPoly(g, lid);
    g.fillStyle = ink(C.ink, 'print'); fillPoly(g, tubePoly(bez([3.9, 8.2], [2.2, 5.6], [-2.2, 5.6], [-3.9, 8.2], 16).map(([x, y]) => [x * 1.06, 8.2 + (y - 8.2) * 1.06]), 0.22));   // ресницы по краю
    g.fillStyle = ink(SD, 'print'); fillPoly(g, tubePoly(bez([-3.4, 9.2], [-1.6, 10.6], [1.6, 10.6], [3.4, 9.2], 14), 0.1));
  }, 9, 11, 'eyeU');
  const R = piece((g, ink) => {                                                                                  // луч фонарика
    g.fillStyle = ink('#fff3b0'); fillPoly(g, [[-4.9, 4.1], [-4.1, 4.9], [-2.6, 9.1], [-1.9, 6.6]]);
    g.fillStyle = ink('#ffe27a', 'print'); for (const k of [0.3, 0.6]) fillPoly(g, tubePoly([[-4.5, 4.5], [-2.6 + 0.7 * k, 9.1 - 2.5 * k]], 0.08));
  }, 10, 10, 'eyeR');
  const F = piece((g, ink) => {                                                                                  // фонарик
    stalk(g, ink, '#3a404c', 0.8, 1.0, -6.9);
    g.fillStyle = ink('#4a5160'); tube(g, [[-6.9, 1.2], [-5.2, 3.5]], 1.3);
    g.fillStyle = ink('#7b8494'); fillPoly(g, tubePoly([[-5.3, 3.4], [-4.7, 4.25]], 1.3, 2.0));
    g.fillStyle = ink('#fff3b0', 'print'); ell(g, -4.6, 4.35, 0.95, 0.42, -0.95);
    g.fillStyle = ink('#c8313d', 'print'); circ(g, -6.1, 2.35, 0.25);
  }, 15.4, 5.6, 'eyeF');
  const O = piece((g, ink) => {                                                                                  // дерево: его картинка попадёт на сетчатку
    g.fillStyle = ink('#8a5a34'); tube(g, [[0, 0], [0, 5.4]], 0.7, 0.55, false);
    g.fillStyle = ink('#5f9a48'); fillPoly(g, blob(0, 7.1, 2.15, 2.25, 0.1, 6));
    g.fillStyle = ink('#8fd47a', 'print'); for (const [x, y, r] of [[-0.8, 7.8, 0.6], [0.7, 6.6, 0.5], [0.4, 8.3, 0.35]]) circ(g, x, y, r);
  }, 5, 9.6, 'eyeO');
  const E = piece((g, ink) => {                                                                                  // глаз в разрезе
    stalk(g, ink, C.whiteD, 1.2, 5.0, 0.4);
    g.fillStyle = ink(C.nerveD); tube(g, V.nerve, 1.15, 0.95);
    g.fillStyle = ink(C.nerve); tube(g, V.nerve, 0.95, 0.75);
    g.fillStyle = ink('#bfe3f5'); circ(g, -3.0, 9.0, 2.05);                                                         // роговица
    g.fillStyle = ink(C.whiteD); circ(g, 0, 9.0, 4.45);
    g.fillStyle = ink(SCL); circ(g, 0, 9.0, 4.3);                                                                   // белок снаружи
    g.fillStyle = ink('#7a4a3a', 'print'); fillPoly(g, tubePoly(arcPts(0, 9.0, 3.9, -1.9, 1.9, 24), 0.18));          // сосудистая оболочка
    g.fillStyle = ink('#ec8f80', 'print'); fillPoly(g, tubePoly(arcPts(0, 9.0, 3.68, -1.85, 1.85, 24), 0.3));        // сетчатка
    g.fillStyle = ink('#eef7fb', 'print'); circ(g, 0, 9.0, 3.5);                                                    // прозрачное стекловидное тело
    g.fillStyle = ink('#ffe27a', 'print');                                                                         // лучи света крест-накрест
    for (const P of V.rays) fillPoly(g, tubePoly([[-3.4, 9.0 + (P[0][1] < 6 ? -0.35 : 0.35)], P[1], [P[2][0] - 0.1, P[2][1]]], 0.08));
    g.fillStyle = ink(C.iris, 'print'); for (const s of [-1, 1]) fillPoly(g, tubePoly([[-2.95, 9.0 + s * 0.75], [-2.85, 9.0 + s * 1.95]], 0.32));   // радужка, между ней зрачок
    g.fillStyle = ink('#f6f1d8', 'print'); ell(g, -2.35, 9.0, 0.6, 1.3);                                           // хрусталик
    g.fillStyle = ink('#c9bf98', 'print'); fillPoly(g, tubePoly(arcPts(-2.35, 9.0, 0.62, 0, 6.3, 20).map(([x, y]) => [x, 9.0 + (y - 9.0) * 2.1]), 0.07));
    g.fillStyle = ink('#8a5a34', 'print'); fillPoly(g, tubePoly([[3.05, 11.5], [3.05, 8.0]], 0.16));                 // перевёрнутое дерево на сетчатке
    g.fillStyle = ink('#5f9a48', 'print'); fillPoly(g, blob(3.05, 7.25, 0.62, 0.8, 0.1, 6));
    g.fillStyle = ink(C.nerveL, 'print'); fillPoly(g, tubePoly(V.nerve.slice(1).map(([x, y]) => [x, y + 0.15]), 0.14));
    tag(g, ink, 1.2, 13.6, T('сетчатка', 'retina'), '#2f4f7a');
  }, 14.8, 15, 'eyeE');
  return { layers: [L(B, V.faceDx, -0.8), L(P, V.faceDx, -0.7), L(U, V.faceDx, -0.6), L(R, V.faceDx, -0.4), L(F, V.faceDx, -0.2), L(O, V.treeDx, -0.6), L(E, V.eyeDx, 0)], h: 15 };
}
function bezAt0(p0, p1, p2, p3, t) { const m = 1 - t; return [0, 1].map((k) => m * m * m * p0[k] + 3 * m * m * t * p1[k] + 3 * m * t * t * p2[k] + t * t * t * p3[k]); }

// ---------- ухо ----------
// подробное, в разрезе: S барабан → K палочка (бьёт) → A ушная раковина, проход с серой, кость с полостью, улитка и нерв → D перепонка → O косточки
// пути общие с pc-world.js: звук от барабана — в проход, волна по улитке, сигнал по нерву в мозг
export const EAR = (() => {
  const coch = [7.2, 7.3], spiral = Array.from({ length: 49 }, (_, i) => { const t = i / 48, a = -0.4 + t * Math.PI * 5, r = 1.85 - 1.5 * t; return [coch[0] + Math.cos(a) * r, coch[1] + Math.sin(a) * r]; });
  return {
    drumDx: -9.5, drum: [0, 4.4], stick: [2.6, 7.4], drumHead: [3.15, 8.8], anvil: [4.7, 10.2], coch, spiral,
    sound: [[-9.0, 5.0], [-5.0, 7.6], [-1.2, 8.4], [3.0, 8.8]],                      // в координатах уха
    nerve: [[7.3, 7.2], [9.2, 6.9], [11.4, 6.6]],
  };
})();
function ear() {
  const V = EAR, BN = C.bone, BD = C.boneD, CO = '#f6b6a6', COD = '#d98a7a';
  const S = piece((g, ink) => {                                                                                  // барабан
    stalk(g, ink, '#8a3a34', 1.2, 1.3, 0);
    g.fillStyle = ink('#a83a36'); g.beginPath(); g.roundRect(-2.15, 1.05, 4.3, 3.5, 0.4); g.fill();
    g.fillStyle = ink('#d9534f'); g.beginPath(); g.roundRect(-2.0, 1.2, 4.0, 3.2, 0.35); g.fill();
    g.fillStyle = ink('#f3e6cf'); ell(g, ...V.drum, 2.05, 0.55);                                                    // кожа барабана
    g.fillStyle = ink('#f7d27a', 'print'); for (let i = 0; i < 6; i++) { const x = -1.7 + i * 0.68; fillPoly(g, tubePoly([[x, 1.5], [x + 0.34, 3.9]], 0.1)); fillPoly(g, tubePoly([[x + 0.34, 3.9], [x + 0.68, 1.5]], 0.1)); }
  }, 5, 5.2, 'earS');
  const K = piece((g, ink) => {                                                                                  // палочка
    g.fillStyle = ink('#8a5a34'); tube(g, [V.stick, [0.75, 5.1]], 0.3, 0.26);
    g.fillStyle = ink('#f3e6cf'); circ(g, 0.62, 4.95, 0.42);
  }, 6.2, 8, 'earK');
  const A = piece((g, ink) => {                                                                                  // раковина, проход, кость, улитка
    stalk(g, ink, BD, 1.8, 3.2, 4.6);
    g.fillStyle = ink(C.nerveD); tube(g, V.nerve.slice(1), 0.9, 0.8);
    g.fillStyle = ink(C.nerve); tube(g, V.nerve.slice(1), 0.72, 0.62);
    g.fillStyle = ink(BD); g.beginPath(); g.roundRect(-0.75, 2.85, 11.7, 10.9, 1.3); g.fill();
    g.fillStyle = ink(BN); g.beginPath(); g.roundRect(-0.6, 3.0, 11.4, 10.6, 1.2); g.fill();                       // кость черепа
    const pinna = [...bez([0.3, 4.2], [-3.0, 3.6], [-4.2, 9.6], [-2.6, 12.6], 18), ...bez([-2.6, 12.6], [-1.6, 14.2], [0.2, 13.6], [0.5, 12.2], 12).slice(1)];
    g.fillStyle = ink(C.skinD); fillPoly(g, pinna.map(([x, y]) => [x * 1.06 - 0.02, 8.6 + (y - 8.6) * 1.03]));
    g.fillStyle = ink(C.skin); fillPoly(g, pinna);                                                                 // ушная раковина
    g.fillStyle = ink(C.skinD, 'print'); fillPoly(g, tubePoly(bez([-1.4, 5.6], [-3.2, 8.4], [-2.6, 12.2], [-0.8, 12.4], 18), 0.32, 0.2));   // завиток
    g.fillStyle = ink(C.skinL, 'print'); ell(g, -1.2, 5.0, 0.9, 0.7);
    g.fillStyle = ink('#e9d2b0', 'print'); ell(g, 4.3, 9.3, 1.45, 1.85); fillPoly(g, tubePoly(quad([4.6, 7.6], [5.0, 5.4], [5.8, 3.3], 10), 0.5, 0.4));   // среднее ухо и труба к горлу
    g.fillStyle = ink('#7a4a34', 'print'); fillPoly(g, tubePoly([[-1.4, 8.4], [3.0, 8.8]], 1.35, 1.15));           // слуховой проход
    g.fillStyle = ink('#a8705a', 'print'); fillPoly(g, tubePoly([[-1.2, 8.45], [2.9, 8.8]], 0.7, 0.6));
    g.fillStyle = ink('#e8b84a', 'print'); for (const [x, y, r] of [[0.2, 8.0, 0.2], [0.9, 9.2, 0.16], [1.6, 8.2, 0.14]]) circ(g, x, y, r);   // сера ловит пыль
    g.fillStyle = ink(C.ink, 'print'); for (const x of [-0.6, 0.0, 0.6]) { fillPoly(g, tubePoly([[x, 9.05], [x + 0.25, 8.75]], 0.05)); fillPoly(g, tubePoly([[x + 0.2, 7.9], [x + 0.4, 8.2]], 0.05)); }
    g.fillStyle = ink(COD, 'print'); for (const [cx, cy, r, a0, a1] of [[6.4, 11.2, 1.05, -0.6, 3.6], [7.7, 11.3, 0.9, -1.6, 2.6], [6.9, 10.3, 0.75, 1.4, 5.6]]) fillPoly(g, tubePoly(arcPts(cx, cy, r, a0, a1, 18), 0.42));
    g.fillStyle = ink(CO, 'print'); for (const [cx, cy, r, a0, a1] of [[6.4, 11.2, 1.05, -0.6, 3.6], [7.7, 11.3, 0.9, -1.6, 2.6], [6.9, 10.3, 0.75, 1.4, 5.6]]) fillPoly(g, tubePoly(arcPts(cx, cy, r, a0, a1, 18), 0.26));   // полукружные каналы: равновесие
    g.fillStyle = ink(COD, 'print'); ell(g, 6.2, 9.0, 0.75, 0.6); fillPoly(g, tubePoly(V.spiral, 0.7, 0.35));
    g.fillStyle = ink(CO, 'print'); ell(g, 6.2, 9.0, 0.6, 0.45); fillPoly(g, tubePoly(V.spiral, 0.5, 0.2));       // улитка
    g.fillStyle = ink(C.nerve, 'print'); fillPoly(g, tubePoly([V.coch, V.nerve[1]], 0.5, 0.7));
    tag(g, ink, 7.4, 4.4, T('улитка', 'cochlea'), '#7a3a2a');
  }, 24, 15, 'earA', (P) => P.marks('dot', { color: P2.shade(BD, -0.2), alpha: 0.12, size: 0.04, density: 0.4 }));
  const D = piece((g, ink) => {                                                                                  // барабанная перепонка
    g.fillStyle = ink('#b08878'); ell(g, ...V.drumHead, 0.36, 1.42);
    g.fillStyle = ink('#e3c2b2'); ell(g, ...V.drumHead, 0.26, 1.3);
  }, 7.4, 11, 'earD');
  const O = piece((g, ink) => {                                                                                  // молоточек, наковальня, стремечко
    const bones3 = (e) => {
      tube(g, [[3.3, 8.2], [3.95, 10.0]], 0.3 + e, 0.36 + e); circ(g, 4.05, 10.35, 0.5 + e);
      fillPoly(g, blob(...V.anvil, 0.6 + e, 0.48 + e, 0.08, 3)); tube(g, [[4.85, 10.0], [5.05, 9.0]], 0.26 + e);
      fillPoly(g, tubePoly([[5.0, 9.0], [5.6, 9.15], [5.6, 7.75], [5.0, 8.6], [5.0, 9.0]], 0.18 + e)); tube(g, [[5.68, 7.7], [5.68, 9.2]], 0.24 + e);
    };
    g.fillStyle = ink(BD); bones3(0.12); g.fillStyle = ink(C.boneL); bones3(0);
  }, 12, 11, 'earO');
  return { layers: [L(S, V.drumDx, -0.6), L(K, V.drumDx, -0.4), L(A, 0, -0.8), L(D, 0, -0.5), L(O, 0, -0.3)], h: 15 };
}

// голова сбоку в разрезе, как в учебнике (общая для носа и голоса): A0 голова → A1 череп и мозг → A2 лицо и шея → A3 носовая полость и глотка → A4 раковины → A5 нёбо и язык → A6 обонятельная луковица → A7 наружный нос
// нарисована лицом налево; mir — зеркально, лицом направо
function headCut(id, mir) {
  const SK = C.skin, SD = C.skinD, CAV = '#f2a3a3', CAVD = '#d9787c', SHELF = '#e07f86', SHELFD = '#b95a62', TIS = '#eaa592', OLF = '#f3d36a', OLFD = '#c9a43a';
  const rim = (g, ink, col, pts, k, cx, cy) => { g.fillStyle = ink(col); fillPoly(g, pts.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k])); };
  const seg = (...a) => bez(...a, 10);
  const head = [...seg([0.5, 16.6], [-2.8, 16.6], [-4.6, 15.4], [-4.8, 13.4]), ...seg([-4.8, 13.4], [-4.9, 12.4], [-5.3, 11.7], [-5.1, 11.2]).slice(1),   // лоб
    ...seg([-5.1, 11.2], [-5.0, 10.9], [-4.85, 10.7], [-4.9, 10.5]).slice(1), ...seg([-4.9, 10.5], [-5.6, 9.6], [-6.6, 8.8], [-7.0, 8.25]).slice(1),   // спинка носа
    ...seg([-7.0, 8.25], [-7.2, 7.8], [-6.6, 7.4], [-5.5, 7.45]).slice(1), ...seg([-5.5, 7.45], [-5.7, 7.1], [-5.85, 6.7], [-5.6, 6.45]).slice(1), [-5.15, 6.2],   // кончик, верхняя губа
    ...seg([-5.6, 6.0], [-5.75, 5.6], [-5.5, 5.35], [-5.1, 5.25]), ...seg([-5.1, 5.25], [-5.4, 4.8], [-5.6, 4.2], [-5.0, 3.8]).slice(1),   // нижняя губа, подбородок
    ...seg([-5.0, 3.8], [-4.0, 3.3], [-2.6, 3.4], [-2.1, 2.8]).slice(1), [-2.0, 0.4], [4.0, 0.4], ...seg([4.0, 0.4], [4.0, 4.0], [4.4, 6.6], [4.4, 7.4]).slice(1),
    ...seg([4.4, 7.4], [6.2, 8.8], [6.4, 12.0], [5.6, 13.8]).slice(1), ...seg([5.6, 13.8], [4.6, 16.0], [2.6, 16.7], [0.5, 16.6]).slice(1, -1)];
  const A0 = piece((g, ink) => { if (mir) g.scale(-1, 1);                                                                                 // голова в профиль: смотрит налево, на пирожок
    stalk(g, ink, SD, 1.8, 1.0, 1.0);
    rim(g, ink, SD, head, 1.025, 0, 9); g.fillStyle = ink(SK); fillPoly(g, head);
    g.fillStyle = ink(C.hair, 'print'); fillPoly(g, tubePoly([...seg([-4.7, 14.2], [-3.6, 16.4], [-1.0, 16.7], [0.5, 16.62]), ...seg([0.5, 16.62], [2.8, 16.7], [4.8, 15.8], [5.75, 13.6]).slice(1), ...seg([5.75, 13.6], [6.2, 12.4], [6.3, 11.0], [6.1, 10.0]).slice(1)], 0.35, 0.5));   // волосы
  }, 14.8, 17.2, id + 'A0', (Pm) => Pm.marks('dot', { color: P2.shade(SD, -0.2), alpha: 0.12, size: 0.04, density: 0.4 }));
  const skull = [...seg([-4.45, 11.0], [-4.5, 15.0], [-2.6, 16.3], [0.5, 16.3]), ...seg([0.5, 16.3], [3.0, 16.3], [5.2, 15.4], [5.5, 12.6]).slice(1), ...seg([5.5, 12.6], [5.7, 10.5], [5.0, 8.6], [4.0, 8.2]).slice(1),
    [2.6, 8.5], [0.8, 9.7], [-1.0, 10.3], [-3.8, 10.3], [-4.5, 10.6]];
  const brain = [...seg([-3.9, 11.0], [-4.0, 14.6], [-2.2, 15.9], [0.5, 15.9]), ...seg([0.5, 15.9], [2.9, 15.9], [4.9, 15.0], [5.05, 12.6]).slice(1), ...seg([5.05, 12.6], [5.2, 10.8], [4.4, 9.6], [3.2, 9.8]).slice(1),
    [1.6, 10.4], [-0.6, 10.85], [-3.6, 10.85]];
  const A1 = piece((g, ink) => { if (mir) g.scale(-1, 1);                                                                                 // череп и мозг
    rim(g, ink, C.boneD, skull, 1.02, 0.6, 12.6); g.fillStyle = ink(C.bone); fillPoly(g, skull);
    g.fillStyle = ink(C.brainD); fillPoly(g, brain.map(([x, y]) => [0.6 + (x - 0.6) * 1.02, 12.8 + (y - 12.8) * 1.02]));
    g.fillStyle = ink(C.brain); fillPoly(g, brain);                                                                // большой мозг
    g.fillStyle = ink(C.brainD, 'print'); for (const P of [[[-3.0, 12.2], [-2.0, 13.6], [-2.8, 14.8]], [[-1.2, 11.6], [-0.2, 13.0], [-1.0, 15.2]], [[0.6, 11.4], [1.6, 13.2], [0.8, 15.4]], [[2.4, 11.2], [3.4, 13.0], [2.6, 15.2]], [[3.9, 11.4], [4.5, 12.8], [3.9, 14.4]], [[-3.4, 11.4], [0.4, 12.2], [3.6, 11.8]]]) fillPoly(g, tubePoly(quad(...P, 10), 0.09));   // извилины
    g.fillStyle = ink('#d88a8e', 'print'); ell(g, 3.9, 10.25, 1.15, 0.62, -0.25);                                    // мозжечок
    g.fillStyle = ink('#b8686e', 'print'); for (const d of [-0.3, 0, 0.3]) fillPoly(g, tubePoly([[3.0, 10.4 + d], [4.8, 10.0 + d]], 0.05));
    g.fillStyle = ink('#e9b9a0', 'print'); fillPoly(g, tubePoly([[2.2, 10.7], [2.9, 9.4], [3.4, 8.3]], 0.7, 0.5));      // ствол мозга — вниз, в спинной мозг
    g.fillStyle = ink('#f7e9d0', 'print'); ell(g, -4.15, 11.6, 0.2, 0.45);                                           // лобная пазуха
  }, 12.4, 17, id + 'A1');
  const face = [...head.filter(([x, y]) => y < 10.7 && !(x > 4.3 && y > 7.45)), [3.8, 8.3], [2.6, 8.55], [0.8, 9.75], [-1.0, 10.35], [-3.8, 10.35]].map(([x, y]) => [-0.5 + (x + 0.5) * 0.95, 5.4 + (y - 5.4) * 0.95]);   // до основания черепа
  const A2 = piece((g, ink) => { if (mir) g.scale(-1, 1);                                                                                 // лицо и шея в разрезе
    g.fillStyle = ink(TIS); fillPoly(g, face);
    g.fillStyle = ink(C.bone, 'print'); for (let y = 0.9; y < 7.8; y += 0.92) { g.beginPath(); g.roundRect(2.3, y, 1.25, 0.72, 0.2); g.fill(); }   // позвонки шеи
    g.fillStyle = ink('#f3e6c0', 'print'); fillPoly(g, tubePoly([[3.95, 0.7], [3.9, 6.0], [3.4, 8.2]], 0.5));             // спинной мозг
    g.fillStyle = ink(C.bone, 'print'); fillPoly(g, [[-4.85, 5.4], [-3.7, 5.3], [-3.5, 4.6], [-4.0, 3.9], [-4.75, 4.05], [-5.0, 4.6]]);   // челюсть
    g.fillStyle = ink(C.tooth, 'print'); fillPoly(g, tubePoly([[-4.75, 6.7], [-4.95, 6.2]], 0.36, 0.3)); fillPoly(g, tubePoly([[-4.7, 5.35], [-4.9, 5.9]], 0.34, 0.28));   // зубы
    g.fillStyle = ink(C.lip, 'print'); ell(g, -5.25, 6.55, 0.28, 0.32); ell(g, -5.2, 5.65, 0.28, 0.3);              // губы
    g.fillStyle = ink(C.bone, 'print'); ell(g, -2.0, 3.55, 0.32, 0.16);                                              // подъязычная кость
    g.fillStyle = ink(C.cart, 'print'); fillPoly(g, [[-1.95, 3.5], [-0.6, 3.6], [-0.55, 2.0], [-1.6, 1.9]]);         // гортань
    for (let y = 0.7; y < 1.9; y += 0.38) fillPoly(g, tubePoly([[-1.6, y], [-0.55, y]], 0.14));                        // кольца трахеи
    g.fillStyle = ink('#c9757a', 'print'); fillPoly(g, tubePoly([[0.75, 3.5], [0.75, 0.6]], 0.75));                    // пищевод
  }, 14, 11, id + 'A2');
  const cav = [[-6.0, 7.55], [-5.4, 8.7], [-4.5, 10.0], [-3.8, 10.2], [-1.0, 10.15], [0.3, 9.75], [1.9, 9.45], [2.15, 8.4], [2.0, 4.4], [1.5, 3.5], [0.4, 3.5], [-0.6, 4.1], [-0.3, 4.4],
    [0.6, 4.6], [0.75, 7.3], [0.3, 7.75], [-1.0, 7.9], [-5.2, 7.9], [-5.6, 7.45]];
  const A3 = piece((g, ink) => { if (mir) g.scale(-1, 1);                                                                                 // носовая полость и глотка
    rim(g, ink, CAVD, cav, 1.03, -1.5, 7.5); g.fillStyle = ink(CAVD); fillPoly(g, tubePoly([[-1.0, 4.0], [-1.05, 0.5]], 1.08));
    g.fillStyle = ink(CAV); fillPoly(g, cav); fillPoly(g, tubePoly([[-1.0, 4.0], [-1.05, 0.5]], 0.9));               // трахея
    g.fillStyle = ink('#e6f0b0', 'print'); fillPoly(g, tubePoly([[-5.1, 7.95], [-1.0, 7.95]], 0.12));                 // слизь
    g.fillStyle = ink(P2.shade(CAV, 0.15), 'print'); for (let i = 0; i < 16; i++) circ(g, -4.6 + (i * 37 % 60) / 10, 8.1 + (i * 53 % 18) / 10, 0.07);
    g.fillStyle = ink('#f7c6c6', 'print'); for (let y = 0.8; y < 2.0; y += 0.38) fillPoly(g, tubePoly([[-1.4, y], [-0.7, y]], 0.08));
  }, 13, 11, id + 'A3');
  const A4 = piece((g, ink) => { if (mir) g.scale(-1, 1);                                                                                 // носовые раковины: греют и увлажняют воздух
    const sh = [[[-4.4, 8.45], [-2.4, 8.75], [-0.4, 8.35], 0.62, 0.3], [[-3.6, 9.2], [-2.0, 9.45], [-0.4, 9.05], 0.5, 0.25], [[-2.5, 9.78], [-1.4, 9.92], [-0.4, 9.65], 0.34, 0.18]];
    g.fillStyle = ink(SHELFD); fillPoly(g, tubePoly([[-0.45, 8.2], [-0.45, 9.9]], 0.5)); for (const [a, b, c, w0, w1] of sh) fillPoly(g, tubePoly(quad(a, b, c, 14), w0 + 0.12, w1 + 0.1));
    g.fillStyle = ink(SHELF); fillPoly(g, tubePoly([[-0.45, 8.25], [-0.45, 9.85]], 0.32)); for (const [a, b, c, w0, w1] of sh) fillPoly(g, tubePoly(quad(a, b, c, 14), w0, w1));
    g.fillStyle = ink('#f3b0b4', 'print'); for (const [a, b, c, w0] of sh) fillPoly(g, tubePoly(quad([a[0] + 0.3, a[1] + w0 * 0.25], [b[0], b[1] + w0 * 0.3], [c[0] - 0.4, c[1] + 0.05], 10), w0 * 0.3, 0.05));
    g.fillStyle = ink(C.art, 'print'); for (const [a, b, c] of sh) fillPoly(g, tubePoly(quad([a[0] + 0.4, a[1] - 0.05], [b[0], b[1] - 0.1], [c[0] - 0.3, c[1] - 0.05], 10), 0.05));
  }, 10, 11, id + 'A4');
  const tongue = [...seg([-4.9, 6.15], [-4.2, 7.35], [-2.6, 7.6], [-1.0, 7.45]), ...seg([-1.0, 7.45], [0.4, 7.3], [0.7, 6.0], [0.5, 4.9]).slice(1), ...seg([0.5, 4.9], [0.3, 4.4], [-0.1, 4.25], [-0.4, 4.3]).slice(1),
    ...seg([-0.4, 4.3], [-1.6, 4.0], [-3.6, 4.6], [-4.9, 6.15]).slice(1, -1)];
  const A5 = piece((g, ink) => { if (mir) g.scale(-1, 1);                                                                                 // нёбо и язык
    g.fillStyle = ink(P2.shade(C.tongue, -0.22)); fillPoly(g, tongue.map(([x, y]) => [-2.0 + (x + 2.0) * 1.03, 5.9 + (y - 5.9) * 1.04]));
    g.fillStyle = ink(C.tongue); fillPoly(g, tongue);                                                              // язык
    g.fillStyle = ink(P2.shade(C.tongue, -0.12), 'print'); for (const a of [-0.9, -0.55, -0.2, 0.15]) fillPoly(g, tubePoly([[-2.4, 4.5], [-2.4 + Math.cos(a + 1.6) * 2.4, 4.5 + Math.sin(a + 1.6) * 2.6]], 0.06));   // мышцы веером
    g.fillStyle = ink(C.tongueL, 'print'); for (let i = 0; i < 9; i++) { const [x, y] = tongue[2 + i * 2]; circ(g, x, y - 0.18, 0.09); }
    g.fillStyle = ink(C.cart); fillPoly(g, tubePoly(quad([-0.35, 4.3], [0.05, 4.7], [0.2, 5.4], 8), 0.26, 0.16));    // надгортанник
    g.fillStyle = ink(C.boneD); fillPoly(g, tubePoly([[-5.15, 7.72], [-0.95, 7.68]], 0.5));
    g.fillStyle = ink(C.bone); fillPoly(g, tubePoly([[-5.1, 7.72], [-0.95, 7.68]], 0.36));                          // твёрдое нёбо
    g.fillStyle = ink('#e88a96'); fillPoly(g, tubePoly(quad([-0.95, 7.68], [0.1, 7.6], [0.6, 6.85], 10), 0.38, 0.22)); circ(g, 0.62, 6.78, 0.16);   // мягкое нёбо с язычком
  }, 12, 9, id + 'A5');
  const A6 = piece((g, ink) => { if (mir) g.scale(-1, 1);                                                                                 // обонятельная луковица и клетки запаха
    g.fillStyle = ink(OLFD); fillPoly(g, tubePoly([[-3.95, 9.98], [-1.2, 9.93]], 0.42)); fillPoly(g, tubePoly([[-3.7, 10.6], [-1.4, 10.62]], 0.62, 0.5)); fillPoly(g, tubePoly([[-1.4, 10.62], [0.6, 10.95], [1.7, 11.55]], 0.36, 0.28));
    for (const x of [-3.4, -2.9, -2.4, -1.9, -1.5]) fillPoly(g, tubePoly([[x, 10.0], [x + 0.05, 10.5]], 0.17));
    g.fillStyle = ink('#f7e39a'); fillPoly(g, tubePoly([[-3.9, 9.98], [-1.25, 9.93]], 0.3));                        // клетки запаха на потолке носа
    g.fillStyle = ink(OLF); fillPoly(g, tubePoly([[-3.65, 10.6], [-1.4, 10.62]], 0.5, 0.38)); fillPoly(g, tubePoly([[-1.4, 10.62], [0.6, 10.95], [1.7, 11.55]], 0.26, 0.18));   // луковица и тракт — в мозг
    for (const x of [-3.4, -2.9, -2.4, -1.9, -1.5]) fillPoly(g, tubePoly([[x, 10.05], [x + 0.05, 10.45]], 0.08));     // нервы через дырочки решётчатой кости
    g.fillStyle = ink(OLFD, 'print'); for (const x of [-3.3, -2.6, -1.9]) circ(g, x, 10.62, 0.09);
  }, 9, 12.4, id + 'A6');
  const A7 = piece((g, ink) => { if (mir) g.scale(-1, 1);                                                                                 // наружный нос: хрящ и кожа, ноздря с волосками
    const dors = seg([-4.95, 10.45], [-5.6, 9.6], [-6.6, 8.8], [-6.95, 8.25]);
    g.fillStyle = ink(SD); fillPoly(g, tubePoly(dors, 0.62, 0.72)); ell(g, -6.2, 7.75, 0.92, 0.6, 0.15);
    g.fillStyle = ink(SK); fillPoly(g, tubePoly(dors, 0.46, 0.56)); ell(g, -6.2, 7.75, 0.8, 0.5, 0.15);              // спинка и крыло носа
    g.fillStyle = ink('#c9b9a8', 'print'); fillPoly(g, tubePoly(dors.slice(3, 10).map(([x, y]) => [x + 0.08, y - 0.05]), 0.09));   // хрящ
    g.fillStyle = ink('#7a3a2a', 'print'); ell(g, -6.15, 7.6, 0.48, 0.22, 0.2);                                     // ноздря
    g.fillStyle = ink(C.ink, 'print'); for (const [x, a] of [[-6.45, 1.3], [-6.15, 1.55], [-5.85, 1.8]]) fillPoly(g, tubePoly([[x, 7.55], [x + Math.cos(a) * 0.4, 7.55 + Math.sin(a) * 0.4]], 0.05));   // волоски
  }, 15, 12, id + 'A7');
  return { A0, A1, A2, A3, A4, A5, A6, A7 };
}

// ---------- нос ----------
// как в учебнике: голова сбоку, разрез посередине. Слои: P пирожок → A0 голова (кожа, волосы) → A1 череп и мозг → A2 лицо и шея в разрезе (челюсть, зубы, позвонки, гортань) → A3 носовая полость и глотка → A4 три носовые раковины → A5 нёбо и язык → A6 обонятельная луковица с клетками запаха → A7 наружный нос с ноздрёй → M лупа
// пути общие с pc-world.js: на вдохе воздух идёт по носу в горло, запах поднимается к клеткам запаха, сигнал бежит по луковице в мозг
export const NOSE = {
  pieDx: -10.4, mDx: 12.2, flare: [-6.2, 7.8],
  air: [[-6.6, 6.7], [-6.1, 7.6], [-4.6, 8.0], [-2.0, 7.95], [0.2, 8.4], [1.1, 7.6], [1.2, 5.0], [0.0, 4.2], [-1.0, 3.4], [-1.05, 0.6]],   // в координатах головы
  smell: [[-7.6, 6.4], [-6.2, 7.7], [-4.8, 8.7], [-3.8, 9.5], [-2.6, 9.9]],
  dust: [[-7.2, 6.6], [-6.4, 7.5], [-6.0, 7.8]],
  signal: [[-2.4, 9.95], [-2.4, 10.6], [-1.2, 10.65], [0.6, 10.95], [1.6, 11.5]],             // от клеток запаха — в луковицу и в мозг
  cells: [-2.6, -1.3, 0, 1.3, 2.6],
};
function nose() {
  const V = NOSE, OLF = '#f3d36a', OLFD = '#c9a43a';
  const P = piece((g, ink) => {                                                                                  // пирожок: пахнет, свежий ли
    stalk(g, ink, '#cfc6b4', 0.9, 1.3, 0);
    g.fillStyle = ink('#e6e0d8'); for (const [x, k] of [[-0.9, 0], [0.4, 1.4], [1.3, 2.6]]) fillPoly(g, tubePoly(Array.from({ length: 10 }, (_, i) => [x + 0.35 * Math.sin(i * 0.9 + k), 3.0 + i * 0.42]), 0.42, 0.22));   // пар
    g.fillStyle = ink('#d9d2c4'); ell(g, 0, 1.55, 2.75, 0.55);
    g.fillStyle = ink('#f7f3ea'); ell(g, 0, 1.6, 2.6, 0.45);                                                         // тарелка
    g.fillStyle = ink('#c98a3a'); fillPoly(g, [...bez([-2.0, 1.75], [-1.9, 4.0], [1.9, 4.0], [2.0, 1.75], 16)]);
    g.fillStyle = ink('#e8a85a'); fillPoly(g, [...bez([-1.85, 1.85], [-1.75, 3.8], [1.75, 3.8], [1.85, 1.85], 16)]);   // пирожок
    g.fillStyle = ink('#f5c98a', 'print'); ell(g, -0.6, 3.0, 0.6, 0.3, 0.3);
    g.fillStyle = ink('#c98a3a', 'print'); for (const x of [-0.8, 0, 0.8]) fillPoly(g, tubePoly([[x - 0.2, 2.4], [x + 0.2, 3.1]], 0.1));
  }, 6, 7.4, 'noseP');
  const { A0, A1, A2, A3, A4, A5, A6, A7 } = headCut('nose', false);
  const M = piece((g, ink) => {                                                                                  // лупа: клетки запаха
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f7e3d4'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#e6f0b0', 'print'); fillPoly(g, [...arcPts(0, 14, 4.15, Math.PI + 0.55, 2 * Math.PI - 0.55, 20), [3.6, 12.3], [-3.6, 12.3]]);   // слизь
    g.fillStyle = ink(C.boneD, 'print'); fillPoly(g, tubePoly([[-3.6, 17.0], [3.6, 17.0]], 0.7));                 // косточка с дырочками
    g.fillStyle = ink(C.nerve, 'print'); for (const x of V.cells) fillPoly(g, tubePoly([[x, 14.8], [x, 17.9]], 0.14));   // нервы — вверх, в луковицу
    g.fillStyle = ink('#f2c9c0', 'print'); for (const x of [-1.95, -0.65, 0.65, 1.95]) ell(g, x, 14.0, 0.45, 1.2);   // клетки-помощницы
    g.fillStyle = ink(OLF, 'print'); for (const x of V.cells) ell(g, x, 14.0, 0.42, 1.0);                           // клетки запаха
    g.fillStyle = ink(OLFD, 'print'); for (const x of V.cells) { circ(g, x, 14.2, 0.18); for (const d of [-0.3, 0, 0.3]) fillPoly(g, tubePoly([[x, 13.05], [x + d, 12.1]], 0.05)); }   // реснички
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('запах', 'smell'), '#7a3a2a');
  }, 10, 18.8, 'noseM');
  return { layers: [L(P, V.pieDx, -0.4), L(A0, 0, -1.3), L(A1, 0, -1.12), L(A2, 0, -1.0), L(A3, 0, -0.88), L(A4, 0, -0.74), L(A5, 0, -0.6), L(A6, 0, -0.5), L(A7, 0, -0.3), L(M, V.mDx, -0.4)], h: 18.8 };
}

// ---------- язык ----------
// как в учебнике: язык сверху. Слои: B горло (тёмный зев) → E миндалины и надгортанник → T язык (бороздка, нитевидные и грибовидные сосочки, листовидные по краям, язычная миндалина за V-линией; лижет леденец) → C V-ряд крупных желобоватых сосочков → P леденец → S полочка «5 вкусов» → M лупа: вкусовая почка в разрезе
// пути общие с pc-world.js: сладкое с леденца переходит на язык; в лупе вкусы тают в слюне, попадают в пору почки, сигнал бежит по нервам
export const TNG = (() => {
  const hw = (y) => { const t = y < 7.4 ? (7.4 - y) / 6.1 : (y - 7.4) / 9; return 3.6 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.min(1, t), 2.2))); };   // полуширина языка на высоте y
  const vrow = Array.from({ length: 9 }, (_, i) => { const k = (i - 4) / 4; return [k * 2.9, 8.85 + Math.abs(k) * 1.5]; });
  return {
    hw, vrow, tongueDx: -7.0, popDx: -2.5, shelfDx: 3.0, mDx: 11.8, root: [0, 12.0],
    sweet: [[3.2, 2.9], [1.6, 2.5], [0.4, 3.0], [0.1, 5.2]],                                   // в координатах языка
    drops: [[[-2.2, 17.6], [-0.1, 16.5]], [[0.2, 17.9], [0, 16.5]], [[2.2, 17.5], [0.1, 16.5]]],
    dropCol: ['#ff7aa8', '#ffffff', '#f4dc4a'],
    nerves: [[[-0.6, 12.6], [-1.1, 11.6], [-1.7, 10.6]], [[0.6, 12.6], [1.1, 11.6], [1.7, 10.6]]],
  };
})();
function tongue() {
  const V = TNG, TG = C.tongue, TL = C.tongueL, TD = P2.shade(C.tongue, -0.25), hw = V.hw;
  const top = (x) => 12.9 - 0.5 * (x / 3.1) ** 2;
  const body = [];
  for (let i = 0; i <= 40; i++) { const y = 12.35 - i * (12.35 - 1.3) / 40; body.push([-hw(y), y]); }
  for (let i = 1; i <= 40; i++) { const y = 1.3 + i * (12.35 - 1.3) / 40; body.push([hw(y), y]); }
  for (let i = 1; i < 16; i++) { const x = hw(12.35) - i * 2 * hw(12.35) / 16; body.push([x, top(x)]); }
  const inBody = (x, y) => y > 1.5 && y < top(x) - 0.25 && Math.abs(x) < hw(y) - 0.25;
  const rnd = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const B = piece((g, ink) => {                                                                                  // горло: тёмный зев за корнем языка
    stalk(g, ink, '#5a1f22', 1.4, 8.6, 0);
    const arch = [[-4.4, 8.4], ...bez([-4.4, 11.0], [-4.4, 15.6], [4.4, 15.6], [4.4, 11.0], 20), [4.4, 8.4]];
    g.fillStyle = ink('#3a1214'); fillPoly(g, arch.map(([x, y]) => [x * 1.04, 8.4 + (y - 8.4) * 1.03]));
    g.fillStyle = ink(C.mouth); fillPoly(g, arch);
    g.fillStyle = ink('#2a0c0e', 'print'); ell(g, 0, 14.0, 2.0, 0.9);                                                // глотка
    g.fillStyle = ink('#7a2a2e', 'print'); for (const s of [-1, 1]) fillPoly(g, tubePoly(quad([s * 4.0, 9.0], [s * 4.2, 13.2], [s * 2.6, 14.6], 12), 0.18));   // нёбные дужки
  }, 9.4, 15.4, 'tongueB');
  const E = piece((g, ink) => {                                                                                  // нёбные миндалины и надгортанник
    for (const s of [-1, 1]) { g.fillStyle = ink('#e57a84'); fillPoly(g, tubePoly([[s * 3.3, 12.9], [s * 1.2, 13.75]], 0.42)); }   // складки к надгортаннику
    g.fillStyle = ink('#c96c78'); for (const s of [-1, 1]) ell(g, s * 3.55, 12.4, 0.88, 1.22, s * 0.25); ell(g, 0, 14.0, 1.62, 0.98);
    g.fillStyle = ink('#ec8f98'); for (const s of [-1, 1]) ell(g, s * 3.55, 12.4, 0.75, 1.1, s * 0.25);            // миндалины
    g.fillStyle = ink('#b85a66', 'print'); for (const s of [-1, 1]) for (const [dx, dy] of [[-0.2, 0.5], [0.25, 0.1], [-0.15, -0.35], [0.2, -0.7]]) ell(g, s * 3.55 + dx, 12.4 + dy, 0.14, 0.07);   // крипты
    g.fillStyle = ink('#f3c8b8'); ell(g, 0, 14.0, 1.5, 0.86);                                                       // надгортанник
    g.fillStyle = ink('#e0a898', 'print'); fillPoly(g, tubePoly(quad([-1.1, 14.2], [0, 14.6], [1.1, 14.2], 10), 0.08));
  }, 9.4, 15.4, 'tongueE');
  const Tg = piece((g, ink) => {                                                                                 // язык сверху
    g.fillStyle = ink(TD); fillPoly(g, body.map(([x, y]) => [x * 1.04, 7.0 + (y - 7.0) * 1.02]));
    g.fillStyle = ink(TG); fillPoly(g, body);
    g.fillStyle = ink(P2.shade(TG, 0.06), 'print'); fillPoly(g, body.map(([x, y]) => [x * 0.7, 6.6 + (y - 6.6) * 0.8]));   // середина чуть светлее — выпуклая
    g.fillStyle = ink(TL, 'print'); let i = 0; for (let y = 1.8; y < 12.6; y += 0.3) for (let x = -3.8; x < 3.8; x += 0.3) { i++; const xx = x + (rnd(i, 1) - 0.5) * 0.3, yy = y + (rnd(i, 2) - 0.5) * 0.3;   // нитевидные сосочки: шершавость
      if (inBody(xx, yy) && yy < 9.6 + Math.abs(xx) * 0.5) circ(g, xx, yy, 0.05); }
    g.fillStyle = ink('#d86a7a', 'print'); for (let k = 0; k < 40; k++) { const y = 10.0 + rnd(k, 3) * 2.6, x = (rnd(k, 4) - 0.5) * 2 * hw(y); if (inBody(x, y) && y > 9.8 + Math.abs(x) * 0.5) { circ(g, x, y, 0.26); } }   // язычная миндалина за V-линией
    g.fillStyle = ink('#f2a0aa', 'print'); for (let k = 0; k < 40; k++) { const y = 10.0 + rnd(k, 3) * 2.6, x = (rnd(k, 4) - 0.5) * 2 * hw(y); if (inBody(x, y) && y > 9.8 + Math.abs(x) * 0.5) circ(g, x - 0.06, y + 0.07, 0.1); }
    g.fillStyle = ink(TD, 'print'); fillPoly(g, tubePoly([[0, 2.5], [0, 5.5], [0, 8.4]], 0.08, 0.16));               // бороздка посередине
    fillPoly(g, tubePoly([[-3.4, 11.6], [0, 9.3], [3.4, 11.6]], 0.07)); circ(g, 0, 9.55, 0.14);                     // V-линия и слепое отверстие
    for (const s of [-1, 1]) for (let y = 8.2; y < 10.8; y += 0.38) fillPoly(g, tubePoly([[s * (hw(y) - 0.55), y], [s * (hw(y) + 0.02), y - 0.06]], 0.07));   // листовидные сосочки — складки по краям
    let n = 0; for (let k = 0; k < 300 && n < 60; k++) { const y = 1.7 + rnd(k, 5) * 7.0, x = (rnd(k, 6) - 0.5) * 2 * hw(y); if (!inBody(x, y) || y > 8.4 + Math.abs(x) * 0.5 || (rnd(k, 7) > 0.35 + Math.abs(x) / hw(y) * 0.6 && y > 3.5)) continue; n++;   // грибовидные: гуще на кончике и по краям
      g.fillStyle = ink('#d9475c', 'print'); circ(g, x, y, 0.15); g.fillStyle = ink('#f7a0ac', 'print'); circ(g, x - 0.04, y + 0.04, 0.06); }
    g.fillStyle = ink('#ffffff', 'print'); ell(g, -1.4, 5.2, 0.55, 0.14, 1.2); ell(g, 1.6, 6.8, 0.4, 0.1, -1.2);   // слюна блестит
  }, 8.4, 13.4, 'tongueT');
  const Cv = piece((g, ink) => {                                                                                 // желобоватые сосочки: крупные, буквой V
    g.fillStyle = ink(P2.shade(TG, -0.08)); fillPoly(g, tubePoly(V.vrow, 0.3));
    g.fillStyle = ink('#b84a5a'); for (const [x, y] of V.vrow) circ(g, x, y, 0.44);                                   // желобок вокруг
    g.fillStyle = ink('#f39aa6'); for (const [x, y] of V.vrow) circ(g, x, y, 0.31);
    g.fillStyle = ink('#fbd0d6', 'print'); for (const [x, y] of V.vrow) circ(g, x - 0.1, y + 0.1, 0.13);
  }, 7, 11.4, 'tongueC');
  const P = piece((g, ink) => {                                                                                  // леденец
    g.fillStyle = ink('#f3efe6'); tube(g, [[0, 0], [0, 1.6]], 0.3, 0.3, false);
    g.fillStyle = ink('#d94f84'); circ(g, 0, 2.9, 1.5);
    g.fillStyle = ink('#ff7aa8'); circ(g, 0, 2.9, 1.36);
    g.fillStyle = ink('#ffffff', 'print'); fillPoly(g, tubePoly(Array.from({ length: 26 }, (_, i) => { const a = i * 0.45, r = 0.14 + i * 0.045; return [Math.cos(a) * r, 2.9 + Math.sin(a) * r]; }), 0.18, 0.26));
  }, 3.4, 4.6, 'tongueP');
  const S = piece((g, ink) => {                                                                                  // полочка: пять вкусов
    g.fillStyle = ink('#a5774c'); for (const x of [-2.8, 2.8]) tube(g, [[x, 0], [x, 3.8]], 0.45, 0.45, false);
    g.fillStyle = ink('#c99a6b'); g.beginPath(); g.roundRect(-3.3, 3.55, 6.6, 0.6, 0.2); g.fill();
    g.fillStyle = ink('#ff7aa8'); ell(g, -2.55, 4.55, 0.5, 0.42); fillPoly(g, [[-3.05, 4.55], [-3.45, 4.85], [-3.45, 4.25]]); fillPoly(g, [[-2.05, 4.55], [-1.65, 4.85], [-1.65, 4.25]]);   // сладкое: конфета
    g.fillStyle = ink('#ffffff', 'print'); fillPoly(g, tubePoly([[-2.75, 4.3], [-2.35, 4.8]], 0.08));
    g.fillStyle = ink('#f4f1ea'); g.beginPath(); g.roundRect(-1.05, 4.1, 0.75, 1.25, 0.2); g.fill(); g.fillStyle = ink('#9aa3ad'); g.beginPath(); g.roundRect(-1.05, 5.15, 0.75, 0.45, 0.15); g.fill();   // солёное: солонка
    g.fillStyle = ink('#3d4250', 'print'); for (const x of [-0.85, -0.68, -0.5]) circ(g, x, 5.45, 0.05);
    g.fillStyle = ink('#e0b830'); circ(g, 0.35, 4.8, 0.7); g.fillStyle = ink('#fbe98a', 'print'); circ(g, 0.35, 4.8, 0.55);   // кислое: лимон
    g.fillStyle = ink('#e0b830', 'print'); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; fillPoly(g, tubePoly([[0.35, 4.8], [0.35 + Math.cos(a) * 0.52, 4.8 + Math.sin(a) * 0.52]], 0.05)); }
    g.fillStyle = ink('#4a2c1e'); g.beginPath(); g.roundRect(1.25, 4.05, 0.95, 1.2, 0.12); g.fill();               // горькое: тёмный шоколад
    g.fillStyle = ink('#6a442e', 'print'); fillPoly(g, tubePoly([[1.72, 4.2], [1.72, 5.2]], 0.05)); fillPoly(g, tubePoly([[1.3, 4.7], [2.15, 4.7]], 0.05));
    g.fillStyle = ink('#f4b942'); fillPoly(g, [[2.4, 4.05], [3.3, 4.05], [3.3, 5.0], [2.4, 4.6]]);                   // умами: сыр
    g.fillStyle = ink('#d99a2a', 'print'); circ(g, 2.95, 4.45, 0.12); circ(g, 3.1, 4.8, 0.08);
    tag(g, ink, 0, 2.6, T('5 вкусов', '5 tastes'), '#7a3a2a');
  }, 8, 6.2, 'tongueS');
  const M = piece((g, ink) => {                                                                                  // лупа: вкусовая почка в разрезе
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f7dcd2'); circ(g, 0, 14, 4.2);                                                              // под почкой — мягкая ткань
    g.fillStyle = ink('#e3f3fb', 'print'); fillPoly(g, [...arcPts(0, 14, 4.15, 0.62, Math.PI - 0.62, 20)]);          // слюна сверху
    g.fillStyle = ink('#f2b2b6', 'print'); fillPoly(g, [[-3.4, 16.45], [3.4, 16.45], [3.95, 12.7], [-3.95, 12.7]]);   // слизистая из клеток
    g.fillStyle = ink('#e0959c', 'print'); for (let y = 13.2; y < 16.4; y += 0.6) for (let x = -3.6 + (y * 7 % 0.8); x < 3.6; x += 0.8) if (Math.abs(x) > 1.8 || y > 16.2) fillPoly(g, tubePoly(arcPts(x, y, 0.3, 0, Math.PI * 2, 10), 0.04));
    g.fillStyle = ink('#d9a888', 'print'); ell(g, 0, 14.45, 1.7, 2.08);
    g.fillStyle = ink('#f8dcc4', 'print'); ell(g, 0, 14.45, 1.55, 1.95);                                            // вкусовая почка — как луковка
    for (const [i, x] of [-1.0, -0.5, 0, 0.5, 1.0].entries()) { g.fillStyle = ink(i % 2 ? '#f2c9c0' : '#f3d36a', 'print'); fillPoly(g, tubePoly([[x, 12.8], [x * 0.75, 14.4], [x * 0.18, 16.1]], 0.36, 0.12)); }   // вкусовые клетки (жёлтые) и клетки-помощницы
    g.fillStyle = ink('#c9a43a', 'print'); for (const x of [-1.0, 0, 1.0]) circ(g, x * 0.75, 14.2, 0.13);
    g.fillStyle = ink('#7a3a3a', 'print'); ell(g, 0, 16.42, 0.32, 0.17);                                            // вкусовая пора
    g.fillStyle = ink('#c9a43a', 'print'); for (const d of [-0.16, 0, 0.16]) fillPoly(g, tubePoly([[d * 0.5, 16.3], [d, 16.85]], 0.04));   // ворсинки ловят вкус
    g.fillStyle = ink(C.nerve, 'print'); for (const P of V.nerves) fillPoly(g, tubePoly(P, 0.22, 0.16));             // нервы
    g.fillStyle = ink('#ff7aa8', 'print'); g.save(); g.translate(-2.2, 17.6); g.rotate(0.5); g.fillRect(-0.28, -0.28, 0.56, 0.56); g.restore();   // сахар, соль, лимонный сок
    g.fillStyle = ink('#ffffff', 'print'); g.fillRect(1.95, 17.3, 0.5, 0.5);
    g.fillStyle = ink('#f4dc4a', 'print'); fillPoly(g, [...bez([0.2, 18.15], [-0.2, 17.6], [0.0, 17.25], [0.2, 17.25], 6), ...bez([0.2, 17.25], [0.4, 17.25], [0.6, 17.6], [0.2, 18.15], 6).slice(1)]);
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('вкус', 'taste'), '#7a3a2a');
  }, 10, 18.8, 'tongueM');
  return { layers: [L(B, V.tongueDx, -0.75), L(E, V.tongueDx, -0.6), L(Tg, V.tongueDx, -0.42), L(Cv, V.tongueDx, -0.3), L(P, V.popDx, -0.5), L(S, V.shelfDx, -0.6), L(M, V.mDx, -0.4)], h: 18.8 };
}

// ---------- кожа ----------
// подробная, в разрезе: A кожа (эпидермис с меланином, дерма с луковицами, железами, сосудами и датчиками, жир) → H1, H2 волоски (качаются) → F палец (нажимает) → M лупа: отпечаток пальца
// пути общие с pc-world.js: от датчика касания сигнал бежит по нерву, пот выходит из поры, старые клетки отшелушиваются
export const SKIN = (() => {
  const top = (x) => 9.8 + 0.3 * Math.sin(1.1 * x);
  return {
    top, dx: -3.0, mDx: 11.5, quill: [4.6, 16.6],
    hair: [[-4.6, top(-4.6)], [4.8, top(4.8)]],
    nerve: [[1.0, 7.9], [0.6, 6.0], [0.2, 5.0], [-3.0, 4.4], [-7.4, 4.0]],                 // от датчика касания — к мозгу
    sweat: [[-1.2, 2.8], [-1.0, 5.2], [-1.4, 7.4], [-1.1, top(-1.1)], [-1.0, top(-1.1) + 1.0]],
    flakes: [[[-2.8, top(-2.8)], [-3.4, top(-2.8) + 2.2]], [[2.6, top(2.6)], [3.4, top(2.6) + 2.0]], [[-6.0, top(-6.0)], [-6.4, top(-6.0) + 1.8]]],
    print: Array.from({ length: 90 }, (_, i) => { const a = i * 0.24, r = 0.4 + i * 0.038; return [Math.cos(a) * r, 14.2 + Math.sin(a) * r * 1.2]; }),
  };
})();
function skin() {
  const V = SKIN, W = 15, top = V.top, DER = '#f0a58f', EPI = C.skinL;
  const band = (y0f, y1f) => { const n = 30, A = [], B = []; for (let i = 0; i <= n; i++) { const x = -W / 2 + i * W / n; A.push([x, y0f(x)]); B.push([x, y1f(x)]); } return [...A, ...B.reverse()]; };
  const A = piece((g, ink) => {                                                                                  // кожа в разрезе
    g.fillStyle = ink(C.fat); fillPoly(g, band(() => 0, () => 3.5));                                               // жир: греет и смягчает удары
    g.fillStyle = ink(C.fatD, 'print'); for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(-6.9 + i * 1.25, 1.2 + (i % 2) * 1.0, 0.58, 0, 7); g.fill(); }
    g.fillStyle = ink(DER); fillPoly(g, band(() => 3.4, (x) => top(x) - 1.35));                                     // дерма
    g.fillStyle = ink(EPI); fillPoly(g, band((x) => top(x) - 1.4, top));                                            // эпидермис
    g.fillStyle = ink(C.skinD, 'print'); fillPoly(g, band((x) => top(x) - 1.45, (x) => top(x) - 1.2));
    g.fillStyle = ink('#6a3a22', 'print'); for (let x = -7.0; x < 7.2; x += 0.55) circ(g, x, top(x) - 1.3, 0.09);     // меланин: от него цвет кожи и загар
    g.fillStyle = ink(P2.shade(EPI, -0.08), 'print'); for (let x = -7.0; x < 7.2; x += 0.8) fillPoly(g, tubePoly([[x, top(x) - 0.25], [x + 0.5, top(x + 0.5) - 0.25]], 0.06));
    for (const [hx] of V.hair) {                                                                                   // волосяная луковица и сальная железа
      g.fillStyle = ink('#e88a78', 'print'); fillPoly(g, tubePoly([[hx, 2.8], [hx, top(hx)]], 0.9, 0.7)); ell(g, hx, 2.9, 0.75, 0.9);
      g.fillStyle = ink(C.hair, 'print'); fillPoly(g, tubePoly([[hx, 2.7], [hx, top(hx)]], 0.28)); ell(g, hx, 2.9, 0.4, 0.5);
      g.fillStyle = ink('#f3d97a', 'print'); fillPoly(g, blob(hx + 0.85, 6.7, 0.55, 0.75, 0.1, 4));
      g.fillStyle = ink(C.muscleL, 'print'); fillPoly(g, tubePoly([[hx + 0.4, 5.4], [hx + 1.8, 7.6]], 0.16));
    }
    g.fillStyle = ink('#6fa8d6', 'print'); fillPoly(g, blob(-1.2, 2.3, 0.85, 0.6, 0.2, 5)); fillPoly(g, tubePoly(V.sweat.slice(0, 4), 0.32, 0.24));   // потовая железа
    g.fillStyle = ink(C.art, 'print'); fillPoly(g, tubePoly(quad([-7.5, 5.0], [0, 4.3], [7.5, 5.2], 20), 0.28));    // сосуды
    g.fillStyle = ink(C.vein, 'print'); fillPoly(g, tubePoly(quad([-7.5, 4.5], [0, 3.8], [7.5, 4.7], 20), 0.28));
    g.fillStyle = ink(C.art, 'print'); for (const x of [-6.0, -2.8, 2.4, 6.2]) fillPoly(g, tubePoly([[x, 4.8], [x + 0.1, top(x) - 1.6], [x + 0.4, top(x) - 1.55], [x + 0.5, 4.5]], 0.12));
    g.fillStyle = ink(C.nerve, 'print'); fillPoly(g, tubePoly(V.nerve, 0.2, 0.3));                                 // нерв
    fillPoly(g, tubePoly([[-3.0, 4.4], [-4.0, 2.6]], 0.18));
    g.fillStyle = ink('#f6e0a8', 'print'); ell(g, 1.0, 8.05, 0.42, 0.62);                                           // датчик лёгкого касания
    g.fillStyle = ink(C.nerveD, 'print'); for (const d of [-0.3, 0, 0.3]) fillPoly(g, tubePoly([[0.7, 8.05 + d], [1.3, 8.05 + d]], 0.05));
    g.fillStyle = ink('#f6e0a8', 'print'); ell(g, -4.2, 2.0, 0.85, 0.6);                                           // датчик сильного нажатия
    g.fillStyle = ink(C.nerveD, 'print'); for (const r of [0.25, 0.5]) fillPoly(g, tubePoly(arcPts(-4.2, 2.0, r, 0, 6.3, 16).map(([x, y]) => [x, 2.0 + (y - 2.0) * 0.7]), 0.05));
  }, 15.4, 10.6, 'skinA', (P) => P.marks('dot', { color: P2.shade(C.skinD, -0.2), alpha: 0.14, size: 0.04, density: 0.4 }));
  const hair = (i) => piece((g, ink) => {                                                                        // волосок над кожей
    const [hx, hy] = V.hair[i], b = i ? 0.9 : -0.8;
    g.fillStyle = ink(C.hair); tube(g, quad([hx, hy - 0.3], [hx + b * 0.3, hy + 2.2], [hx + b * 1.2, hy + 4.2], 12), 0.3, 0.18);
  }, 12, 15, i ? 'skinH2' : 'skinH1');
  const F = piece((g, ink) => {                                                                                  // пёрышко: щекочет кожу
    const N = 20, shaft = bez(V.quill, [4.0, 14.6], [2.2, 12.0], [1.0, 10.15], N);
    const nrm = (i) => { const [x1, y1] = shaft[Math.min(N, i + 1)], [x0, y0] = shaft[Math.max(0, i - 1)], n = Math.hypot(x1 - x0, y1 - y0) || 1; return [-(y1 - y0) / n, (x1 - x0) / n]; };
    const side = (k, w) => shaft.map(([x, y], i) => { const u = i / N; if (u < 0.22) return [x, y]; const f = Math.sin(Math.PI * Math.min(1, (u - 0.22) / 0.8)) ** 0.6 * w, [nx, ny] = nrm(i); return [x + k * nx * f, y + k * ny * f]; });
    const L1 = side(1, 0.75), R1 = side(-1, 1.25), vane = [...L1, ...R1.slice().reverse()];
    g.fillStyle = ink('#a9c3d8'); fillPoly(g, vane.map(([x, y]) => [x + (x - 2.6) * 0.07, y + (y - 12.6) * 0.04]));
    g.fillStyle = ink('#f7f5ef'); fillPoly(g, vane);                                                               // опахало
    g.fillStyle = ink('#e6eef5', 'print'); fillPoly(g, [...R1.slice(6, 16), ...shaft.slice(6, 16).reverse()]);
    g.fillStyle = ink('#9fb8cc', 'print'); for (let i = 5; i < N; i++) { const [x, y] = shaft[i], d = shaft[Math.min(N, i + 2)];   // бородки — наискосок к кончику
      for (const [P, k] of [[L1, 1], [R1, -1]]) { const [ex, ey] = P[Math.min(N, i + 2)]; fillPoly(g, tubePoly([[x, y], [ex + (d[0] - x) * 0.2, ey + (d[1] - y) * 0.2]], 0.05)); } }
    g.fillStyle = ink('#f7f5ef', 'print'); for (const i of [9, 14]) { const [x, y] = shaft[i], [ex, ey] = R1[i + 1]; fillPoly(g, tubePoly([[x + (ex - x) * 0.35, y + (ey - y) * 0.35], [ex, ey]], 0.14)); }   // щёлочки
    g.fillStyle = ink('#eef2f6'); for (const [dx, dy] of [[-0.5, -0.3], [0.4, -0.45], [-0.2, -0.6], [0.6, -0.1]]) { const [x, y] = shaft[4]; tube(g, quad([x, y], [x + dx * 0.6, y + dy * 0.3], [x + dx, y + dy], 6), 0.12, 0.05); }   // пух у основания
    g.fillStyle = ink('#c9b89a'); tube(g, [[V.quill[0] + 0.45, V.quill[1] + 0.75], V.quill], 0.24, 0.2); fillPoly(g, tubePoly(shaft, 0.18, 0.05));   // стержень
  }, 12, 17.8, 'skinF');
  const M = piece((g, ink) => {                                                                                  // лупа: отпечаток пальца у каждого свой
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f2c4a2'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#c98a68', 'print'); fillPoly(g, tubePoly(V.print, 0.16));                                  // бороздки
    for (const y of [10.6, 11.1, 17.6]) fillPoly(g, tubePoly(quad([-3.4, y], [0, y + (y > 14 ? 0.7 : -0.7)], [3.4, y], 12), 0.15));
    g.fillStyle = ink('#ffffff', 'print'); for (const [x, y] of [V.print[20], V.print[44], V.print[70], V.print[85]]) circ(g, x, y, 0.1);   // поры
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('отпечаток', 'fingerprint'), '#7a3a2a');
  }, 10, 18.8, 'skinM');
  return { layers: [L(A, V.dx, -0.8), L(hair(0), V.dx, -0.9), L(hair(1), V.dx, -0.9), L(F, V.dx, -0.4), L(M, V.mDx, -0.4)], h: 18.8 };
}

// ---------- кровь ----------
// как в учебнике: сосуд разрезан вдоль. Слои: K за ним сеточка капилляров (рядом волос — капилляры тоньше) → V сосуд: стенка из трёх слоёв, внутри эритроциты, лейкоцит, тромбоциты → W ранка в стенке, её закрывает сгусток → T пробирка: кровь разделилась на плазму и клетки → M лупа: эритроцит, к нему цепляется кислород
// пути общие с pc-world.js: клетки плывут по сосуду, тромбоциты спешат к ранке, кровь бежит по капиллярам, кислород садится на эритроцит
export const BLOOD = (() => {
  const caps = [[[-5.9, 11.6], [-4.0, 11.4], [-1.6, 12.0], [1.0, 11.4], [3.4, 11.9], [4.9, 11.6]], [[-5.7, 12.8], [-3.4, 13.3], [-0.8, 12.7], [1.8, 13.2], [4.7, 12.9]],
    [[-5.5, 14.0], [-3.0, 13.8], [-0.4, 14.3], [2.2, 13.9], [4.5, 14.2]]];
  return {
    dx: -2.4, tubeDx: 7.0, mDx: 12.4, mid: [0, 7.2], caps,
    lanes: [6.0, 6.8, 7.6, 8.4].map((y, i) => [[-7.2, y], [-3.0, y + (i % 2 ? 0.15 : -0.12)], [1.0, y], [7.2, y + (i % 2 ? -0.1 : 0.1)]]),
    wbc: [[-7.2, 7.1], [0, 7.3], [7.2, 7.0]],
    plt: [[-7.2, 8.9], [-1.0, 9.0], [1.6, 9.2], [2.8, 9.7]],
    o2: [[[-3.6, 17.4], [-1.0, 14.6]], [[3.4, 17.0], [1.1, 14.4]], [[-3.8, 11.0], [-1.2, 13.4]], [[3.6, 11.4], [1.0, 13.5]]],
  };
})();
function blood() {
  const V = BLOOD, RB = '#b8262f', RM = '#d84a52', RC = '#ee8a8e', WALLO = '#e8b4a0', WALLM = '#d9606a', WALLI = '#f6c8c0';
  const rbc = (g, ink, x, y, r) => { g.fillStyle = ink(RB, 'print'); circ(g, x, y, r); g.fillStyle = ink(RM, 'print'); circ(g, x, y, r * 0.72); g.fillStyle = ink(RC, 'print'); circ(g, x - r * 0.08, y + r * 0.08, r * 0.38); };
  const side = (g, ink, x, y, r, a) => { g.fillStyle = ink(RB, 'print'); const c = Math.cos(a) * r, s = Math.sin(a) * r; fillPoly(g, tubePoly([[x - c, y - s], [x + c, y + s]], r * 0.42)); circ(g, x - c * 0.8, y - s * 0.8, r * 0.33); circ(g, x + c * 0.8, y + s * 0.8, r * 0.33); };
  const K = piece((g, ink) => {                                                                                  // сеточка капилляров
    stalk(g, ink, '#d9a898', 0.8, 11, -6.4);
    g.fillStyle = ink('#e6c2b6'); g.beginPath(); g.roundRect(-7.0, 10.4, 12.6, 5.9, 1.0); g.fill();
    g.fillStyle = ink('#f9e3dc'); g.beginPath(); g.roundRect(-6.85, 10.55, 12.3, 5.6, 0.9); g.fill();
    g.fillStyle = ink(C.art, 'print'); fillPoly(g, tubePoly([[-6.4, 10.7], [-6.0, 12.6], [-5.5, 15.0]], 0.42, 0.3));   // артериола
    g.fillStyle = ink(C.vein, 'print'); fillPoly(g, tubePoly([[4.6, 15.0], [5.0, 12.6], [5.2, 10.7]], 0.3, 0.42));      // венула
    for (const P of V.caps) { const n = P.length; P.forEach((p, i) => { if (!i) return; g.fillStyle = ink(i < n / 2 ? '#d8404a' : i < n * 0.75 ? '#a04a8a' : '#5a6ab8', 'print'); fillPoly(g, tubePoly([P[i - 1], p], 0.11)); }); }   // капилляры: красное → синее
    g.fillStyle = ink('#a04a8a', 'print'); for (const [a, b] of [[[-3.4, 11.5], [-3.2, 13.25]], [[1.0, 11.45], [1.4, 13.1]], [[-0.6, 12.75], [-0.4, 14.2]], [[3.0, 13.05], [2.8, 14.0]]]) fillPoly(g, tubePoly([a, b], 0.09));
    g.fillStyle = ink(C.hair, 'print'); fillPoly(g, tubePoly(quad([-6.6, 15.7], [-0.6, 15.15], [5.2, 15.55], 16), 0.5));   // волос: он толще капилляра
    tag(g, ink, 3.4, 16.8, T('волос', 'hair'), '#7a3a2a');
  }, 14.2, 18.2, 'bloodK');
  const V2 = piece((g, ink) => {                                                                                 // сосуд, разрезанный вдоль
    stalk(g, ink, WALLM, 1.6, 4.0, 0);
    g.fillStyle = ink('#fbe7dc'); g.fillRect(-7.0, 4.9, 14.0, 4.6);                                                 // внутри — жёлтая плазма
    g.fillStyle = ink('#f7dcc0', 'print'); for (let i = 0; i < 18; i++) circ(g, -6.6 + (i * 37 % 132) / 10, 5.2 + (i * 53 % 40) / 10, 0.06);
    for (const [y0, s] of [[3.9, 1], [10.5, -1]]) {                                                                // стенка: три слоя
      g.fillStyle = ink(WALLO); g.fillRect(-7.0, Math.min(y0, y0 + s * 1.0), 14.0, 1.0);
      g.fillStyle = ink(WALLM, 'print'); g.fillRect(-7.0, y0 + (s > 0 ? 0.25 : -0.8), 14.0, 0.55);
      g.fillStyle = ink(WALLI, 'print'); g.fillRect(-7.0, y0 + (s > 0 ? 0.8 : -1.0), 14.0, 0.2);
    }
    g.fillStyle = ink('#fbe7dc'); g.fillRect(2.3, 9.4, 1.2, 1.2);                                                    // ранка в стенке
    for (const sx of [-1, 1]) { g.fillStyle = ink(WALLO); ell(g, sx * 7.0, 7.2, 0.9, 3.3); g.fillStyle = ink(WALLM, 'print'); ell(g, sx * 7.0, 7.2, 0.72, 3.05); g.fillStyle = ink('#c02a36', 'print'); ell(g, sx * 7.0, 7.2, 0.55, 2.35); }   // срез сосуда на концах
    for (const [x, y, r] of [[-5.2, 6.1, 0.5], [-3.6, 8.1, 0.46], [-1.0, 5.8, 0.5], [1.6, 7.9, 0.46], [3.8, 6.2, 0.5], [5.2, 8.3, 0.44]]) rbc(g, ink, x, y, r);   // эритроциты
    side(g, ink, -2.2, 6.9, 0.55, 0.5); side(g, ink, 4.6, 7.3, 0.5, -0.4);
    g.fillStyle = ink('#f4eef8', 'print'); circ(g, 0.2, 7.0, 0.85);                                                  // лейкоцит — ловит микробов
    g.fillStyle = ink('#8a5ab8', 'print'); for (const [dx, dy] of [[-0.3, 0.15], [0.1, -0.2], [0.35, 0.25]]) circ(g, 0.2 + dx, 7.0 + dy, 0.3);
    g.fillStyle = ink('#b48ad0', 'print'); for (const [x, y] of [[-4.6, 9.0], [-0.8, 8.9], [2.6, 5.4], [6.0, 5.6]]) fillPoly(g, blob(x, y, 0.22, 0.15, 0.3, 3));   // тромбоциты
  }, 16.4, 11, 'bloodV');
  const W = piece((g, ink) => {                                                                                  // сгусток закрывает ранку
    g.fillStyle = ink('#c98a6a'); fillPoly(g, blob(2.9, 10.0, 0.95, 0.75, 0.18, 5));
    g.fillStyle = ink('#f0d8a0'); fillPoly(g, blob(2.9, 10.0, 0.82, 0.62, 0.18, 5));
    g.fillStyle = ink('#b48ad0', 'print'); for (const [dx, dy] of [[-0.4, -0.2], [0.1, 0.2], [0.45, -0.1], [-0.1, -0.35], [0.3, 0.35]]) circ(g, 2.9 + dx, 10.0 + dy, 0.15);   // тромбоциты слиплись
    g.fillStyle = ink('#fff6d8', 'print'); for (const [a, b] of [[[2.1, 9.7], [3.7, 10.4]], [[2.2, 10.4], [3.6, 9.6]], [[2.5, 9.4], [3.2, 10.6]]]) fillPoly(g, tubePoly([a, b], 0.05));   // нити — как сеточка
    g.fillStyle = ink(RB, 'print'); circ(g, 2.6, 10.1, 0.2); circ(g, 3.3, 9.85, 0.18);
  }, 9, 12, 'bloodW');
  const Tt = piece((g, ink) => {                                                                                 // пробирка: кровь разделилась
    stalk(g, ink, '#a5774c', 0.6, 1.2, 0);
    g.fillStyle = ink('#a5774c'); g.beginPath(); g.roundRect(-1.4, 1.0, 2.8, 0.5, 0.15); g.fill();
    g.fillStyle = ink('#cfe3ea'); g.beginPath(); g.roundRect(-0.82, 1.35, 1.64, 8.6, [0, 0, 0.82, 0.82]); g.fill();   // стекло
    g.fillStyle = ink('#9a1c28'); g.beginPath(); g.roundRect(-0.66, 1.5, 1.32, 3.6, [0, 0, 0.66, 0.66]); g.fill();      // эритроциты — снизу, они тяжелее
    g.fillStyle = ink('#f7f4ee'); g.fillRect(-0.66, 5.05, 1.32, 0.28);                                                // лейкоциты и тромбоциты
    g.fillStyle = ink('#f2d36a'); g.fillRect(-0.66, 5.3, 1.32, 3.5);                                                  // плазма — больше половины
    g.fillStyle = ink('#ffffff', 'print'); fillPoly(g, tubePoly([[-0.45, 2.2], [-0.45, 9.4]], 0.1));
    g.fillStyle = ink('#9fb8c6'); g.fillRect(-1.0, 9.8, 2.0, 0.3);
  }, 3.2, 10.6, 'bloodT');
  const M = piece((g, ink) => {                                                                                  // лупа: эритроцит
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#fbe7dc'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink(RB, 'print'); ell(g, 0, 14.0, 2.7, 1.75, -0.2);                                               // диск с ямкой посередине
    g.fillStyle = ink(RM, 'print'); ell(g, 0.05, 14.05, 2.2, 1.35, -0.2);
    g.fillStyle = ink(RC, 'print'); ell(g, 0.25, 13.95, 1.05, 0.6, -0.2);
    g.fillStyle = ink('#8e1a24', 'print'); for (let i = 0; i < 14; i++) { const a = i * 0.45, r = 1.3 + (i % 3) * 0.25; circ(g, Math.cos(a) * r * 1.15, 14.0 + Math.sin(a) * r * 0.62, 0.09); }   // гемоглобин — держит кислород
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('эритроцит', 'red cell'), '#7a3a2a');
  }, 10, 18.8, 'bloodM');
  return { layers: [L(K, V.dx, -1.0), L(V2, V.dx, -0.6), L(W, V.dx, -0.4), L(Tt, V.tubeDx, -0.5), L(M, V.mDx, -0.4)], h: 18.8 };
}


// ---------- иммунитет ----------
// как в учебнике: ткань под кожей, куда пробрались бактерии. Слои: S ткань (кожа сверху, капилляр снизу, из него выходит лейкоцит; B-лимфоцит пускает антитела) → P заноза — через неё микробы попали внутрь → R бактерия-палочка → Mf макрофаг обнимает её ложноножками, внутри переваривает другую → K кокки, облепленные антителами → M лупа: вирус
// пути общие с pc-world.js (там GERMS — GERM занят цветом): лейкоциты идут из капилляра к микробам, антитела летят от B-лимфоцита к коккам, в лупе антитела садятся на вирус
export const GERMS = {
  dx: -1.6, mDx: 12.4, rod: [-2.05, 8.45], mac: [1.0, 6.8], cocci: [4.4, 9.2],
  leuk: [[[-4.6, 3.9], [-4.2, 5.6], [-3.2, 7.4]], [[-1.6, 3.8], [-1.0, 5.2], [-0.2, 6.0]]],
  abs: [[[5.0, 5.9], [4.9, 7.2], [4.5, 8.3]], [[5.4, 5.8], [5.7, 7.4], [5.1, 8.6]], [[4.6, 5.8], [3.8, 7.0], [3.7, 8.4]]],
  vabs: [[[-3.8, 17.4], [-1.6, 15.6]], [[3.8, 17.2], [1.7, 15.5]], [[-3.6, 10.8], [-1.6, 12.5]], [[3.7, 11.0], [1.6, 12.5]]],
};
function germs() {
  const V = GERMS, GR = C.germ, GD = C.germD, TIS = '#f6d2c6', TISD = '#e3b2a4';
  const Y = (g, ink, x, y, a, s = 0.32, w = 0.09) => { const c = Math.cos(a), si = Math.sin(a), P = (u, v) => [x + c * u - si * v, y + si * u + c * v]; fillPoly(g, tubePoly([P(0, 0), P(0, s * 1.2)], w)); fillPoly(g, tubePoly([P(0, s * 1.2), P(-s * 0.8, s * 2.0)], w)); fillPoly(g, tubePoly([P(0, s * 1.2), P(s * 0.8, s * 2.0)], w)); };   // антитело — буква Y
  const S = piece((g, ink) => {                                                                                  // ткань под кожей
    stalk(g, ink, TISD, 1.4, 2.6, 0);
    g.fillStyle = ink(TISD); g.beginPath(); g.roundRect(-7.3, 2.3, 14.6, 9.5, 0.5); g.fill();
    g.fillStyle = ink(TIS); g.beginPath(); g.roundRect(-7.15, 2.45, 14.3, 9.2, 0.4); g.fill();
    g.fillStyle = ink(P2.shade(TIS, -0.06), 'print'); for (let i = 0; i < 22; i++) { const x = -6.6 + (i * 37 % 132) / 10, y = 4.6 + (i * 53 % 52) / 10; fillPoly(g, tubePoly(quad([x, y], [x + 0.6, y + 0.3], [x + 1.2, y], 6), 0.05)); }   // волокна
    g.fillStyle = ink(C.skin, 'print'); fillPoly(g, [[-7.15, 10.5], [-3.55, 10.5], [-3.3, 11.65], [-7.15, 11.65]]); fillPoly(g, [[-2.6, 10.5], [7.15, 10.5], [7.15, 11.65], [-2.85, 11.65]]);   // кожа — первая стена
    g.fillStyle = ink(C.skinD, 'print'); fillPoly(g, tubePoly([[-7.15, 10.55], [-3.55, 10.55]], 0.1)); fillPoly(g, tubePoly([[-2.6, 10.55], [7.15, 10.55]], 0.1));
    g.fillStyle = ink(C.art, 'print'); fillPoly(g, tubePoly([[-7.15, 3.5], [7.15, 3.5]], 1.0));                     // капилляр
    g.fillStyle = ink('#e0505a', 'print'); fillPoly(g, tubePoly([[-7.15, 3.5], [7.15, 3.5]], 0.7));
    g.fillStyle = ink('#b8262f', 'print'); for (const x of [-6.2, -3.2, -0.2, 2.4, 6.0]) ell(g, x, 3.5, 0.3, 0.22);
    g.fillStyle = ink('#f4eef8', 'print'); fillPoly(g, blob(-4.6, 4.0, 0.62, 0.72, 0.12, 3));                        // лейкоцит протискивается из сосуда
    g.fillStyle = ink('#8a5ab8', 'print'); circ(g, -4.75, 4.15, 0.22); circ(g, -4.45, 3.95, 0.2);
    g.fillStyle = ink('#b8d0f0', 'print'); circ(g, 5.0, 5.0, 1.0);                                                    // B-лимфоцит: делает антитела
    g.fillStyle = ink('#5a7ab8', 'print'); circ(g, 5.05, 4.95, 0.66);
    g.fillStyle = ink('#f2c94a', 'print'); for (const [x, y, a] of [[6.3, 5.6, -0.6], [3.8, 5.8, 0.7], [6.2, 4.2, -1.9]]) Y(g, ink, x, y, a);
    g.fillStyle = ink(GD, 'print'); for (const [x, y] of [[-3.1, 9.8], [-2.8, 10.2], [-5.6, 9.2]]) { fillPoly(g, tubePoly([[x - 0.3, y], [x + 0.3, y + 0.1]], 0.3)); }   // ещё микробы
    g.fillStyle = ink('#d9707a', 'print'); fillPoly(g, blob(-3.05, 10.6, 0.55, 0.3, 0.2, 4));                         // ранка краснеет
  }, 15, 12, 'germsS', (P) => P.marks('dot', { color: P2.shade(TISD, -0.2), alpha: 0.1, size: 0.04, density: 0.4 }));
  const P = piece((g, ink) => {                                                                                  // заноза
    g.fillStyle = ink('#8a5a2c'); fillPoly(g, [[-3.95, 15.2], [-3.45, 15.3], [-2.95, 9.6], [-3.1, 9.4]]);
    g.fillStyle = ink('#c9925a'); fillPoly(g, [[-3.85, 15.1], [-3.55, 15.15], [-3.05, 9.8], [-3.12, 9.65]]);
    g.fillStyle = ink(GR, 'print'); for (const [x, y] of [[-3.55, 12.2], [-3.35, 11.0], [-3.7, 13.6]]) ell(g, x, y, 0.16, 0.26);   // на ней микробы
  }, 9, 16, 'germsP');
  const R = piece((g, ink) => {                                                                                  // бактерия-палочка
    const [x, y] = V.rod;
    g.fillStyle = ink(GD); for (let k = 0; k < 3; k++) fillPoly(g, tubePoly(Array.from({ length: 9 }, (_, i) => [x - 0.6 - i * 0.22, y - 0.5 + k * 0.25 + (i ? Math.sin(i * 1.4 + k) * 0.12 : 0)]), 0.08));   // жгутики — растут из тела
    fillPoly(g, tubePoly([[x - 0.85, y - 0.2], [x + 0.85, y + 0.25]], 0.82)); circ(g, x - 0.85, y - 0.2, 0.41); circ(g, x + 0.85, y + 0.25, 0.41);
    g.fillStyle = ink(GR); fillPoly(g, tubePoly([[x - 0.85, y - 0.2], [x + 0.85, y + 0.25]], 0.66)); circ(g, x - 0.85, y - 0.2, 0.33); circ(g, x + 0.85, y + 0.25, 0.33);
    g.fillStyle = ink(P2.shade(GR, 0.25), 'print'); fillPoly(g, tubePoly([[x - 0.5, y], [x + 0.5, y + 0.28]], 0.12));
  }, 8, 12, 'germsR');
  const Mf = piece((g, ink) => {                                                                                 // макрофаг: «большой едок»
    const [cx, cy] = V.mac, body = blob(cx, cy, 2.2, 1.9, 0.1, 5, 0.8), arm1 = [[cx - 0.8, cy + 1.0], [-1.6, 9.5], [-2.9, 9.35]], arm2 = [[cx - 1.0, cy - 0.1], [-1.7, 7.15], [-2.85, 7.6]];
    g.fillStyle = ink('#c9b8d8'); fillPoly(g, body.map(([x, y]) => [cx + (x - cx) * 1.06, cy + (y - cy) * 1.06])); fillPoly(g, tubePoly(arm1, 0.95, 0.5)); fillPoly(g, tubePoly(arm2, 0.95, 0.5));
    g.fillStyle = ink('#efe6f6'); fillPoly(g, body); fillPoly(g, tubePoly(arm1, 0.75, 0.36)); fillPoly(g, tubePoly(arm2, 0.75, 0.36));   // ложноножки обнимают микроба
    g.fillStyle = ink('#8a5ab8', 'print'); fillPoly(g, blob(cx + 0.6, cy - 0.3, 0.9, 0.62, 0.2, 2, 1.2));            // ядро
    g.fillStyle = ink('#d8c8ec', 'print'); circ(g, cx - 0.3, cy + 0.6, 0.62);                                         // пузырёк, где переваривается микроб
    g.fillStyle = ink(GD, 'print'); fillPoly(g, tubePoly([[cx - 0.6, cy + 0.45], [cx - 0.05, cy + 0.75]], 0.26)); circ(g, cx - 0.2, cy + 0.35, 0.08);
    g.fillStyle = ink('#a070c8', 'print'); for (const [dx, dy] of [[0.8, 0.9], [1.4, 0.3], [0.2, -1.0], [-0.6, -0.7], [1.2, -1.1]]) circ(g, cx + dx, cy + dy, 0.12);   // пузырьки с ферментами
  }, 9, 12, 'germsMf');
  const K = piece((g, ink) => {                                                                                  // кокки, облепленные антителами
    const [x, y] = V.cocci, cs = [[-0.55, 0.0], [0.15, 0.35], [0.7, -0.15], [0.05, -0.55]];
    g.fillStyle = ink(GD); for (const [dx, dy] of cs) circ(g, x + dx, y + dy, 0.5);
    g.fillStyle = ink('#8cc26a'); for (const [dx, dy] of cs) circ(g, x + dx, y + dy, 0.4);
    g.fillStyle = ink('#f2c94a'); for (const [a, r] of [[0.3, 1.0], [1.4, 1.05], [2.4, 1.1], [3.3, 1.05], [4.4, 1.0], [5.4, 1.05]]) Y(g, ink, x + Math.cos(a) * 0.75, y + Math.sin(a) * 0.75, a - Math.PI / 2, 0.34, 0.17);   // антитела: метят чужих
  }, 12, 12, 'germsK');
  const M = piece((g, ink) => {                                                                                  // лупа: вирус
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#eef4f8'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#c25a3a', 'print'); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; fillPoly(g, tubePoly([[Math.cos(a) * 1.5, 14 + Math.sin(a) * 1.5], [Math.cos(a) * 2.35, 14 + Math.sin(a) * 2.35]], 0.13)); circ(g, Math.cos(a) * 2.4, 14 + Math.sin(a) * 2.4, 0.22); }   // шипы
    g.fillStyle = ink('#e07a5a', 'print'); circ(g, 0, 14, 1.65);
    g.fillStyle = ink('#f3a888', 'print'); for (const [x, y] of [[-0.6, 14.5], [0.5, 14.6], [0.1, 13.6], [-0.7, 13.5], [0.8, 13.7]]) circ(g, x, y, 0.2);
    g.fillStyle = ink('#9a3a2a', 'print'); fillPoly(g, tubePoly(Array.from({ length: 12 }, (_, i) => [-0.8 + i * 0.15, 14 + Math.sin(i * 1.3) * 0.35]), 0.07));   // внутри — инструкция, как делать новые вирусы
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('вирус', 'virus'), '#7a3a2a');
  }, 10, 18.8, 'germsM');
  return { layers: [L(S, V.dx, -0.8), L(P, V.dx, -0.5), L(R, V.dx, -0.55), L(Mf, V.dx, -0.42), L(K, V.dx, -0.32), L(M, V.mDx, -0.4)], h: 18.8 };
}


// ---------- кишечник ----------
// подробный кишечник спереди: A толстая кишка рамкой (кармашки, аппендикс) → B петли тонкой кишки на брыжейке → M лупа с ворсинками
// пути общие с pc-world.js: по ним волнами ползёт еда, в лупе полезное уходит в кровь
export const GUT = (() => {
  const colon = [[-7.0, 3.0], [-7.5, 6.0], [-7.6, 10.0], [-7.4, 13.8], [-6.4, 16.2], [-3.4, 17.0], [0, 16.6], [3.4, 17.0], [6.6, 16.6], [7.7, 14.4], [7.8, 10.0], [7.5, 6.0], [6.6, 3.4], [4.4, 3.0], [2.6, 3.6], [1.0, 2.6], [0.6, 1.0]];
  const rows = [14.0, 11.65, 9.3, 6.95, 4.6], small = [[-1.2, 15.6], [-2.8, 14.6]];
  rows.forEach((y, r) => {
    const dir = r % 2 ? -1 : 1, x0 = -4.8 * dir, x1 = 4.8 * dir;
    for (let i = 0; i <= 16; i++) { const x = x0 + (x1 - x0) * i / 16; small.push([x, y + Math.sin(x * 1.3 + r * 2) * 0.32]); }
    if (r < rows.length - 1) { const yn = rows[r + 1], cy = (y + yn) / 2, rr = (y - yn) / 2; for (let k = 1; k < 8; k++) { const a = Math.PI / 2 - k / 8 * Math.PI; small.push([x1 + dir * Math.cos(a) * rr * 1.0, cy + Math.sin(a) * rr]); } }
  });
  small.push([-6.0, 4.2], [-6.5, 3.8]);
  return { colon, small, villi: [-2.4, -0.8, 0.8, 2.4] };
})();
function gut() {
  const G = GUT, CL = '#d98a6c', CLD = '#b0654b', CLL = '#ecab8c';
  const A = piece((g, ink) => {
    g.fillStyle = ink(CLD); tube(g, [[0.6, 0], [0.6, 2.4]], 1.4, 1.6, false);                                   // прямая кишка до сгиба
    g.fillStyle = ink('#e7a08a'); tube(g, quad([-7.0, 1.8], [-6.6, 0.4], [-5.2, 0.9], 10), 0.7, 0.45);          // аппендикс
    g.fillStyle = ink(CL); tube(g, G.colon, 2.4, 1.6);
    g.fillStyle = ink(CL); for (let i = 0; i < 60; i++) { const [x, y] = polyAtS(G.colon, i / 60); if (y > 2.6) circ(g, x, y, i % 2 ? 1.32 : 1.45); }   // кармашки
    circ(g, -7.1, 2.8, 1.55);                                                                                     // слепая кишка
    g.fillStyle = ink(CLD, 'print'); for (let i = 1; i < 60; i += 2) { const [x, y] = polyAtS(G.colon, i / 60), [x2, y2] = polyAtS(G.colon, (i + 0.5) / 60), a = Math.atan2(y2 - y, x2 - x) + Math.PI / 2;
      if (y > 2.6) fillPoly(g, tubePoly([[x - Math.cos(a) * 1.1, y - Math.sin(a) * 1.1], [x + Math.cos(a) * 1.1, y + Math.sin(a) * 1.1]], 0.16)); }
    g.fillStyle = ink(CLL, 'print'); fillPoly(g, tubePoly(G.colon.slice(0, -2), 0.3));                           // продольная лента
    g.fillStyle = ink('#7fb6e0', 'print'); for (const [x, y] of [[-8.4, 9.0], [-8.3, 12.8], [8.6, 12.0], [8.5, 7.6], [-2.0, 18.2], [2.6, 18.2]]) fillPoly(g, [[x, y + 0.55], ...arcPts(x, y - 0.05, 0.34, 0.25, Math.PI - 0.25 - 2 * Math.PI, 10)]);   // капли воды уходят в кровь
  }, 19.4, 19.2, 'gutA', (P) => P.marks('wave', { color: P2.shade(CLD, -0.2), alpha: 0.2, size: 0.05, angle: 1.2 }));
  const B = piece((g, ink) => {
    stalk(g, ink, '#e6c27e', 1.4, 3.8, -1.6);
    g.fillStyle = ink('#f1d08e'); fillPoly(g, blob(-0.2, 9.6, 6.3, 6.4, 0.05, 6, 0.4));                       // брыжейка с жирком
    g.fillStyle = ink(C.gutD); tube(g, G.small, 1.9, 1.8);
    g.fillStyle = ink(C.gut); tube(g, G.small, 1.5, 1.4);
    g.fillStyle = ink(C.gutL, 'print'); fillPoly(g, tubePoly(G.small.map(([x, y]) => [x - 0.12, y + 0.28]), 0.32, 0.26));
    g.fillStyle = ink(P2.shade(C.gut, -0.16), 'print'); for (let i = 1; i < 90; i++) { const [x, y] = polyAtS(G.small, i / 90), [x2, y2] = polyAtS(G.small, (i + 0.3) / 90), a = Math.atan2(y2 - y, x2 - x) + Math.PI / 2;
      fillPoly(g, tubePoly([[x - Math.cos(a) * 0.6, y - Math.sin(a) * 0.6], [x + Math.cos(a) * 0.6, y + Math.sin(a) * 0.6]], 0.09)); }
    g.fillStyle = ink('#c9504e', 'print'); for (const r of [12.8, 10.5, 8.1, 5.8]) fillPoly(g, tubePoly(Array.from({ length: 12 }, (_, i) => [-3.6 + i * 0.66, r + Math.sin(i * 1.7 + r) * 0.12]), 0.12));   // сосуды брыжейки
  }, 15.4, 16.8, 'gutB', (P) => P.marks('wave', { color: P2.shade(C.gutD, -0.2), alpha: 0.22, size: 0.04 }));
  const M = piece((g, ink) => {
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#fdf0dc'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#c9504e', 'print'); g.fillRect(-4.4, 10.0, 8.8, 0.9);                                    // сосуд у основания
    g.fillStyle = ink(C.gut, 'print'); g.fillRect(-4.4, 10.9, 8.8, 0.9);                                        // стенка кишки
    for (const x of GUT.villi) { g.fillStyle = ink(C.gut, 'print'); tube(g, [[x, 11.2], [x, 15.6 - Math.abs(x) * 0.2]], 1.15, 1.0);   // ворсинка
      g.fillStyle = ink('#c9504e', 'print'); fillPoly(g, tubePoly([[x - 0.32, 11.0], [x - 0.32, 15.2 - Math.abs(x) * 0.2], [x + 0.32, 15.2 - Math.abs(x) * 0.2], [x + 0.32, 11.0]], 0.12));   // капилляр
      g.fillStyle = ink('#fff6e6', 'print'); fillPoly(g, tubePoly([[x, 11.0], [x, 14.6 - Math.abs(x) * 0.2]], 0.18)); }
    g.fillStyle = ink('#f5c84a', 'print'); for (const [x, y] of [[-1.6, 16.8], [0.2, 17.4], [1.6, 16.6], [-3.0, 15.6], [3.1, 15.2], [-0.2, 16.2]]) circ(g, x, y, 0.2);   // полезное из еды
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('ворсинки', 'villi'), '#a23a2a');
  }, 10, 18.8, 'villi');
  return { layers: [L(A, 0, -2.0), L(B, 0, -0.8), L(M, 13.0, 0)], h: 18 };
}

// ---------- зубы ----------
// подробные: U верхняя челюсть → J нижняя челюсть (жуёт вокруг сустава) → B коренной зуб в разрезе → M лупа: микробы, сахар и кислота на эмали
// пути общие с pc-world.js: кровь по каналам корней идёт в пульпу, микробы ползают, кислота капает на эмаль
export const TTH = (() => {
  const a0 = Math.asin(1.6 / 4.15);
  return {
    tmj: [-6.4, 10.4],                                                               // височно-нижнечелюстной сустав: ось жевания
    canals: [[[-1.7, 0.3], [-1.55, 1.8], [-0.7, 8.8], [-0.1, 9.6]], [[1.7, 0.3], [1.55, 1.8], [0.7, 8.8], [0.1, 9.6]]],
    enamel: [...arcPts0(0, 14, 4.15, Math.PI + a0, 2 * Math.PI - a0, 24)],
    sugar: [[-2.4, 15.8], [2.6, 16.4], [-0.4, 17.1]],
    acid: [[[-1.4, 14.6], [-1.2, 12.5]], [[1.4, 15.2], [1.0, 12.5]], [[0.2, 15.9], [0.3, 12.5]]],
  };
})();
function arcPts0(cx, cy, r, a0, a1, n = 16) { return Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }); }
function teeth() {
  const V = TTH, BN = C.bone, BD = C.boneD, TW = C.tooth, TD = C.toothD, GM = C.gum, GD = C.gumD;
  const ROW = [[-5.3, 1.25, 'm'], [-4.0, 1.25, 'm'], [-2.75, 1.2, 'm'], [-1.7, 0.95, 'p'], [-0.85, 0.9, 'p'], [0.0, 0.85, 'c'], [0.8, 0.75, 'i'], [1.45, 0.7, 'i']];
  const tooth = (g, x, w, kind, y, dir) => {                                                                      // dir = -1 растёт вниз (верхние), +1 вверх (нижние)
    const h = kind === 'c' ? 1.45 : kind === 'i' ? 1.25 : 1.05, tip = y + dir * h, lean = kind === 'i' ? 0.25 : 0;
    if (kind === 'c') fillPoly(g, [[x - w / 2, y], [x + w / 2, y], [x + w * 0.32, y + dir * h * 0.6], [x + 0.05, tip], [x - w * 0.32, y + dir * h * 0.6]]);
    else fillPoly(g, [[x - w / 2, y], [x + w / 2, y], [x + w / 2 + lean, tip - dir * 0.18], [x + w / 2 + lean - 0.18, tip], [x - w / 2 + lean + 0.18, tip], [x - w / 2 + lean, tip - dir * 0.18]]);
  };
  const cusps = (g, ink, y, dir) => { g.fillStyle = ink(TD, 'print'); for (const [x, w, k] of ROW) if (k === 'm' || k === 'p') fillPoly(g, tubePoly([[x, y + dir * 0.15], [x, y + dir * (k === 'm' ? 0.55 : 0.45)]], 0.08)); };
  const U = piece((g, ink) => {                                                                                  // верхняя челюсть
    stalk(g, ink, BD, 1.0, 9.6, -6.8);
    g.fillStyle = ink(BD); fillPoly(g, [[-7.1, 9.3], [-6.7, 11.7], [-4.0, 12.35], [0, 12.15], [2.0, 11.3], [2.25, 9.5]]);
    g.fillStyle = ink(BN); fillPoly(g, [[-6.95, 9.4], [-6.6, 11.55], [-4.0, 12.2], [0, 12.0], [1.9, 11.2], [2.1, 9.6]]);
    g.fillStyle = ink(TW); for (const [x, w, k] of ROW) tooth(g, x, w, k, 9.62, -1);
    g.fillStyle = ink(GM); g.beginPath(); g.roundRect(-6.0, 9.3, 8.1, 0.75, 0.35); g.fill();
    cusps(g, ink, 8.57, 1);
    g.fillStyle = ink(C.boneL, 'print'); fillPoly(g, tubePoly(quad([-5.6, 11.2], [-2, 11.9], [1.4, 10.9], 12), 0.14));
    g.fillStyle = ink(BD, 'print'); circ(g, -6.4, 10.4, 0.75);                                                     // ямка сустава
  }, 15.2, 12.6, 'teethU', (P) => P.marks('dot', { color: '#8a7a5a', alpha: 0.1, size: 0.04, density: 0.4 }));
  const J = piece((g, ink) => {                                                                                  // нижняя челюсть: жуёт
    g.fillStyle = ink(BD); tube(g, [[-5.9, 6.4], [-6.4, 10.2]], 1.85, 1.3); circ(g, ...V.tmj, 0.75);
    fillPoly(g, [[-6.4, 7.75], [2.1, 7.75], [2.45, 6.6], [1.7, 5.25], [-4.0, 5.45], [-6.0, 5.85]]);
    g.fillStyle = ink(BN); tube(g, [[-5.9, 6.4], [-6.4, 10.2]], 1.6, 1.1); circ(g, ...V.tmj, 0.6);
    fillPoly(g, [[-6.2, 7.6], [2.0, 7.6], [2.3, 6.6], [1.6, 5.4], [-4.0, 5.6], [-5.8, 6.0]]);
    g.fillStyle = ink(TW); for (const [x, w, k] of ROW) tooth(g, x - 0.12, w * 0.95, k === 'i' ? 'i' : k, 7.55, 1);
    g.fillStyle = ink(GM); g.beginPath(); g.roundRect(-5.9, 7.15, 7.9, 0.7, 0.35); g.fill();
    g.fillStyle = ink(BD, 'print'); fillPoly(g, tubePoly(quad([-5.0, 6.2], [-1.5, 5.9], [1.3, 6.3], 12), 0.1)); circ(g, -0.2, 6.5, 0.18);
  }, 15.2, 11.4, 'teethJ', (P) => P.marks('dot', { color: '#8a7a5a', alpha: 0.1, size: 0.04, density: 0.4 }));
  const crownL = bez([-2.3, 8.0], [-3.1, 10.6], [-2.7, 12.9], [-1.5, 12.9], 14), crownR = bez([1.5, 12.9], [2.7, 12.9], [3.1, 10.6], [2.3, 8.0], 14);
  const crown = [...crownL, ...quad([-1.5, 12.9], [-0.8, 12.0], [0, 12.4], 6).slice(1), ...quad([0, 12.4], [0.8, 12.0], [1.5, 12.9], 6).slice(1), ...crownR.slice(1)];
  const outline = [...crown, [2.4, 4.0], [1.95, 1.4], [1.2, 1.5], [0.65, 5.0], [0, 5.7], [-0.65, 5.0], [-1.2, 1.5], [-1.95, 1.4], [-2.4, 4.0]];
  const B = piece((g, ink) => {                                                                                  // коренной зуб в разрезе
    g.fillStyle = ink(BD); g.beginPath(); g.roundRect(-3.95, 0, 7.9, 6.55, 0.6); g.fill();
    g.fillStyle = ink(BN); g.beginPath(); g.roundRect(-3.8, 0, 7.6, 6.4, 0.6); g.fill();                           // кость челюсти
    g.fillStyle = ink(BD, 'print'); for (const [x, y] of [[-3.0, 1.2], [-2.8, 4.6], [3.0, 2.4], [2.9, 5.0], [0, 2.4], [-0.4, 0.8], [0.7, 3.8]]) ell(g, x, y, 0.28, 0.2, x);
    g.fillStyle = ink(GD); for (const s of [-1, 1]) fillPoly(g, [[s * 3.95, 5.3], [s * 3.95, 7.75], [s * 2.75, 8.75], [s * 2.15, 7.0], [s * 2.15, 5.3]]);
    g.fillStyle = ink(GM); for (const s of [-1, 1]) fillPoly(g, [[s * 3.8, 5.4], [s * 3.8, 7.6], [s * 2.7, 8.5], [s * 2.25, 7.0], [s * 2.25, 5.4]]);   // десна
    g.fillStyle = ink(TD); fillPoly(g, outline.map(([x, y]) => [x * 1.06, 7 + (y - 7) * 1.03]));
    g.fillStyle = ink('#ecd29c'); fillPoly(g, outline);                                                            // дентин
    g.fillStyle = ink('#ffffff', 'print'); fillPoly(g, [...crown, [2.25, 8.3], [-2.25, 8.3]]);                    // эмаль: белая шапочка сверху
    const inner = crown.map(([x, y]) => [x * 0.78, 9.6 + (y - 9.6) * 0.72]);
    g.fillStyle = ink('#c9a86a', 'print'); fillPoly(g, tubePoly(inner, 0.12));
    g.fillStyle = ink('#ecd29c', 'print'); fillPoly(g, inner);
    g.fillStyle = ink('#ef8b96', 'print'); ell(g, 0, 9.7, 1.15, 1.05);                                             // пульпа: сосуды и нерв
    for (const P of V.canals) fillPoly(g, tubePoly(P.slice(1), 0.34, 0.5));
    g.fillStyle = ink('#c8313d', 'print'); for (const P of V.canals) fillPoly(g, tubePoly(P.map(([x, y]) => [x - 0.08, y]), 0.08));
    g.fillStyle = ink(C.nerve, 'print'); for (const P of V.canals) fillPoly(g, tubePoly(P.map(([x, y]) => [x + 0.1, y]), 0.08));
    g.fillStyle = ink('#ffffff', 'print'); ell(g, -1.7, 11.6, 0.3, 0.6, 0.3);
    tag(g, ink, 3.0, 11.5, T('эмаль', 'enamel'), '#7a3a2a');
  }, 12, 13.6, 'teethB');
  const M = piece((g, ink) => {                                                                                  // лупа: микробы едят сахар и брызгают кислотой
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#fbe9e4'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#ffffff', 'print'); fillPoly(g, V.enamel);                                                  // эмаль
    g.fillStyle = ink('#e3e9ee', 'print'); for (let x = -3.4; x < 3.5; x += 0.55) fillPoly(g, tubePoly([[x, 10.2], [x + 0.1, 12.2]], 0.06));
    fillPoly(g, tubePoly([[-3.8, 12.38], [3.8, 12.38]], 0.1));
    g.fillStyle = ink('#c9b089', 'print'); ell(g, 0.6, 12.2, 0.55, 0.28);                                          // начинается дырочка
    g.fillStyle = ink('#ffffff', 'print'); for (const [x, y] of V.sugar) { g.save(); g.translate(x, y); g.rotate(x * 0.3); g.fillRect(-0.4, -0.4, 0.8, 0.8); g.restore(); }   // сахар
    g.fillStyle = ink('#d9cfc4', 'print'); for (const [x, y] of V.sugar) { g.save(); g.translate(x, y); g.rotate(x * 0.3); g.fillRect(-0.4, -0.4, 0.8, 0.12); g.fillRect(-0.4, -0.4, 0.12, 0.8); g.restore(); }
    g.fillStyle = ink(C.germ, 'print'); for (const [x, y, a] of [[-2.9, 13.2, 0.4], [2.9, 13.6, -0.5]]) ell(g, x, y, 0.62, 0.36, a);
    g.fillStyle = ink(C.germD, 'print'); for (const [x, y] of [[-2.9, 13.2], [2.9, 13.6]]) circ(g, x + 0.2, y + 0.05, 0.1);
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts0(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('микробы', 'germs'), '#7a3a2a');
  }, 10, 18.8, 'teethM');
  return { layers: [L(U, -2.2, -1.2), L(J, -2.2, -0.9), L(B, 4.8, 0), L(M, 13.2, -0.4)], h: 18.8 };
}

// ---------- нервы ----------
// как в учебнике: нейрон. Слои: N нейрон (дендриты, тело с ядром, аксон, окончания) → Y миелиновая оболочка с перехватами → F мышечное волокно (вздрагивает, когда приходит сигнал) → M лупа: синапс
// пути общие с pc-world.js: импульс бежит от дендрита через тело и аксон к мышце; в синапсе пузырьки выпускают вещество-сигнал
export const NERV = (() => {
  const axon = quad([-1.6, 8.8], [2.6, 8.95], [6.9, 7.7], 24);
  return {
    dx: -2.2, mDx: 12.4, soma: [-3.0, 9.0], axon, musc: [9.9, 7.6],
    imp: [[-5.9, 11.4], [-4.6, 10.2], [-3.0, 9.0], ...axon, [7.6, 7.65], [8.35, 7.7]],
    syn: [-1.1, 0, 1.1].map((x) => [[x, 14.4], [x * 0.9, 13.0]]),
  };
})();
function nerves() {
  const V = NERV, NV = C.nerve, NVD = C.nerveD, MY = '#f6eecd', MYD = '#d9c89a';
  const N = piece((g, ink) => {                                                                                  // нейрон
    stalk(g, ink, NVD, 0.7, 7.9, -3.0);
    const dend = [[[-3.6, 9.9], [-4.6, 10.2], [-5.9, 11.4]], [[-4.6, 10.2], [-5.4, 9.8], [-6.3, 10.1]], [[-3.2, 10.2], [-3.4, 11.4], [-2.8, 12.4]], [[-3.4, 11.4], [-4.2, 12.2]], [[-4.0, 8.4], [-5.2, 7.6], [-6.0, 7.9]], [[-5.2, 7.6], [-5.5, 6.7]], [[-2.4, 8.0], [-2.6, 6.9], [-1.9, 6.2]], [[-2.5, 9.8], [-1.4, 10.9], [-1.1, 12.0]]];
    const term = [[[6.9, 7.7], [7.6, 8.5], [8.35, 8.9]], [[6.9, 7.7], [7.6, 7.65], [8.35, 7.7]], [[6.9, 7.7], [7.5, 6.9], [8.35, 6.5]]];
    g.fillStyle = ink(NVD); for (const P of dend) fillPoly(g, tubePoly(P, 0.42, 0.14)); fillPoly(g, blob(...V.soma, 1.42, 1.3, 0.12, 5, 0.4)); fillPoly(g, tubePoly(V.axon, 0.42, 0.34)); for (const P of term) { fillPoly(g, tubePoly(P, 0.3, 0.2)); circ(g, ...P[2], 0.36); }
    g.fillStyle = ink(NV); for (const P of dend) fillPoly(g, tubePoly(P, 0.28, 0.08)); fillPoly(g, blob(...V.soma, 1.28, 1.16, 0.12, 5, 0.4)); fillPoly(g, tubePoly(V.axon, 0.28, 0.22)); for (const P of term) { fillPoly(g, tubePoly(P, 0.18, 0.12)); circ(g, ...P[2], 0.26); }
    g.fillStyle = ink('#a070c8', 'print'); circ(g, -3.1, 9.1, 0.5); g.fillStyle = ink('#5a3a8a', 'print'); circ(g, -3.0, 9.15, 0.18);   // ядро
    g.fillStyle = ink(NVD, 'print'); for (const [x, y] of [[-2.4, 9.6], [-3.6, 8.5], [-2.3, 8.4], [-3.7, 9.6]]) circ(g, x, y, 0.08);
  }, 18.4, 13, 'nervesN');
  const Y = piece((g, ink) => {                                                                                  // миелин: «изоляция» провода
    const P = V.axon, seg = [[3, 7], [8, 12], [13, 17], [18, 22]];
    g.fillStyle = ink(MYD); fillPoly(g, tubePoly(P.slice(3, 23), 0.36)); for (const [a, b] of seg) fillPoly(g, tubePoly(P.slice(a, b + 1), 0.9, 0.86));
    g.fillStyle = ink(MY); for (const [a, b] of seg) fillPoly(g, tubePoly(P.slice(a, b + 1), 0.74, 0.7));
    g.fillStyle = ink('#c9b47a', 'print'); for (const [a, b] of seg) { const [x, y] = P[(a + b) >> 1]; ell(g, x, y + 0.14, 0.3, 0.13); }   // ядра шванновских клеток
    g.fillStyle = ink(MYD, 'print'); for (const [a, b] of seg) for (let i = a + 1; i < b; i++) { const [x, y] = P[i]; fillPoly(g, tubePoly([[x, y - 0.3], [x, y + 0.3]], 0.03)); }
  }, 16, 13, 'nervesY');
  const F = piece((g, ink) => {                                                                                  // мышечное волокно
    stalk(g, ink, C.muscleD, 1.0, 5.0, 9.9);
    g.fillStyle = ink(C.muscleD); g.beginPath(); g.roundRect(8.3, 4.8, 3.2, 5.7, 1.0); g.fill();
    g.fillStyle = ink(C.muscle); g.beginPath(); g.roundRect(8.45, 4.95, 2.9, 5.4, 0.9); g.fill();
    g.fillStyle = ink(C.muscleL, 'print'); for (let y = 5.3; y < 10.1; y += 0.32) fillPoly(g, tubePoly([[8.7, y], [11.1, y]], 0.07));   // полоски
    g.fillStyle = ink(C.muscleD, 'print'); for (const [x, y] of [[10.6, 9.4], [10.2, 6.0], [10.8, 7.4]]) ell(g, x, y, 0.22, 0.12);
  }, 24, 11, 'nervesF');
  const M = piece((g, ink) => {                                                                                  // лупа: синапс
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f6ecd8'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink(NV, 'print'); fillPoly(g, [...arcPts(0, 14, 4.15, 0.55, Math.PI - 0.55, 20), ...bez([-3.55, 16.2], [-3.4, 13.4], [3.4, 13.4], [3.55, 16.2], 16)]);   // окончание нерва
    g.fillStyle = ink('#fff6d8', 'print'); for (const [x, y] of [[-1.6, 15.4], [-0.4, 16.2], [0.9, 15.5], [2.0, 16.4], [-2.4, 16.6], [0.3, 14.7], [-1.0, 14.5], [1.4, 14.6]]) { circ(g, x, y, 0.38); }   // пузырьки
    g.fillStyle = ink('#e0a030', 'print'); for (const [x, y] of [[-1.6, 15.4], [-0.4, 16.2], [0.9, 15.5], [2.0, 16.4], [-2.4, 16.6], [0.3, 14.7], [-1.0, 14.5], [1.4, 14.6]]) for (const [dx, dy] of [[-0.12, 0.05], [0.1, 0.1], [0.02, -0.12]]) circ(g, x + dx, y + dy, 0.06);
    g.fillStyle = ink(C.muscle, 'print'); fillPoly(g, [...arcPts(0, 14, 4.15, Math.PI + 0.3, 2 * Math.PI - 0.3, 20), [3.95, 12.8], [-3.95, 12.8]]);   // мышца за щелью
    g.fillStyle = ink(C.muscleL, 'print'); for (let x = -3.4; x < 3.6; x += 0.7) fillPoly(g, tubePoly([[x, 12.8], [x, 13.15]], 0.18));   // приёмники сигнала
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('синапс', 'synapse'), '#7a3a2a');
  }, 10, 18.8, 'nervesM');
  return { layers: [L(N, V.dx, -0.7), L(Y, V.dx, -0.5), L(F, V.dx, -0.6), L(M, V.mDx, -0.4)], h: 18.8 };
}


// ---------- печень ----------
export const LIV = (() => {
  const outline = [...bez([-9.0, 8.6], [-9.6, 13.0], [-4.0, 15.2], [1.0, 14.4]), ...bez([1.0, 14.4], [5.0, 13.8], [7.8, 12.8], [8.8, 11.4]).slice(1),
    ...bez([8.8, 11.4], [6.4, 10.2], [3.6, 8.8], [1.6, 7.6]).slice(1), ...bez([1.6, 7.6], [0.8, 7.2], [0.2, 6.6], [-0.4, 6.0]).slice(1), ...bez([-0.4, 6.0], [-3.2, 3.6], [-7.6, 3.6], [-9.0, 8.6]).slice(1, -1)];
  const hub = [2.2, 8.2], ivcTop = [-3.2, 14.2];
  return {
    outline, hub,
    ivc: [[-3.2, 1.0], [-3.2, 17.0]], portal: [[2.2, 0.8], [2.2, 8.6]], artery: [[4.4, 0.5], [4.4, 10.0]],
    portalBr: [quad(hub, [-1.2, 8.4], [-6.2, 6.8], 12), quad(hub, [0.6, 10.4], [-2.2, 12.0], 12), quad(hub, [4.6, 9.6], [7.2, 11.2], 12)],   // кровь от кишечника расходится по печени
    veinBr: [quad([-7.0, 9.4], [-5.4, 12.6], ivcTop, 12), quad([-1.0, 9.8], [-2.0, 12.4], ivcTop, 10), quad([5.6, 12.0], [1.0, 13.8], ivcTop, 14)],   // чистая кровь собирается к полой вене
    gall: [[0.2, 4.4], [0.7, 6.0], [1.3, 7.2]], duct: quad([1.4, 7.4], [3.2, 6.6], [3.2, 1.9], 14), hduct: [[3.5, 8.6], [3.2, 5.8]], duo: quad([0.2, 1.6], [4.4, 0.6], [8.6, 1.8], 16),
    lob: [0, 14, 3.3],   // лупа: центр дольки и радиус шестиугольника
  };
})();
function liver() {
  const V = LIV, PV = '#7d5aa6', BILE = '#6f9e3e', HEXC = P2.shade(C.liver, -0.16);
  const A = piece((g, ink) => {                                                                                  // сосуды позади печени
    g.fillStyle = ink(C.veinD); tube(g, V.ivc, 2.0, 2.0);
    g.fillStyle = ink(C.vein); tube(g, V.ivc, 1.6, 1.6);
    g.fillStyle = ink(C.veinL, 'print'); fillPoly(g, tubePoly(V.ivc.map(([x, y]) => [x - 0.35, y]), 0.3));
    g.fillStyle = ink(PV); tube(g, V.portal, 1.5, 1.5);                                                         // воротная вена: кровь от кишечника
    g.fillStyle = ink('#a487c8', 'print'); fillPoly(g, tubePoly(V.portal.map(([x, y]) => [x - 0.3, y]), 0.26));
    g.fillStyle = ink(C.art); tube(g, V.artery, 0.75, 0.7);                                                     // печёночная артерия
    g.fillStyle = ink(C.veinD); tube(g, [[-3.2, 7.6], [2.2, 8.6]], 0.5); tube(g, [[2.2, 8.6], [4.4, 9.8]], 0.4);   // перемычки за печенью: деталь держится одним куском
  }, 10.8, 18.4, 'livA');
  const B = piece((g, ink) => {
    stalk(g, ink, C.liverD, 1.6, 5.2, -5.6);
    g.fillStyle = ink(C.liver); fillPoly(g, V.outline);
    g.fillStyle = ink(C.liverL); fillPoly(g, [...bez([-8.2, 9.4], [-8.4, 12.6], [-3.6, 14.2], [0.2, 13.7]), ...bez([0.2, 13.7], [-2.6, 12.6], [-6.4, 10.8], [-8.2, 9.4]).slice(1)]);   // блик сверху
    g.fillStyle = ink(HEXC, 'print');                                                                            // дольки-шестиугольники
    for (let r = 0; r < 14; r++) for (let c = 0; c < 18; c++) { const x = -9.4 + c * 1.12 + (r % 2) * 0.56, y = 3.8 + r * 0.97;
      if (!pip(V.outline, x, y) || edgeDist(V.outline, x, y) < 0.75) continue;
      fillPoly(g, tubePoly(Array.from({ length: 7 }, (_, k) => [x + 0.5 * Math.cos(k * Math.PI / 3 + Math.PI / 6), y + 0.5 * Math.sin(k * Math.PI / 3 + Math.PI / 6)]), 0.06)); circ(g, x, y, 0.07); }
    g.fillStyle = ink(P2.shade(C.liverD, -0.1), 'print'); fillPoly(g, tubePoly(V.outline.slice(50, 112).map(([x, y]) => [x, y + 0.32]), 0.34, 0.2));   // тень по нижнему краю
    for (const P of V.veinBr) { g.fillStyle = ink('#6b7fc0', 'print'); fillPoly(g, tubePoly(P, 0.18, 0.42)); }   // печёночные вены
    for (const P of V.portalBr) { g.fillStyle = ink('#9a78c4', 'print'); fillPoly(g, tubePoly(P, 0.46, 0.16)); }
    g.fillStyle = ink('#f3d9c8', 'print'); fillPoly(g, tubePoly(quad([1.6, 14.4], [2.2, 11.4], [1.8, 8.0], 12), 0.22, 0.14));   // связка между долями
    g.fillStyle = ink(C.liverD, 'print'); circ(g, 1.8, 7.9, 0.3);
    tag(g, ink, -4.0, 5.6, T('фильтр', 'filter'), '#7d3029');
  }, 19.2, 15.4, 'livB', (P) => P.marks('dab', { color: P2.shade(C.liver, -0.3), alpha: 0.16, size: 0.05 }));
  const G = piece((g, ink) => {                                                                                  // желчный пузырь, протоки и двенадцатиперстная кишка
    stalk(g, ink, C.gutD, 1.2, 1.0, 5.2);
    g.fillStyle = ink(C.gutD); tube(g, V.duo, 2.2, 2.1);
    g.fillStyle = ink(C.gut); tube(g, V.duo, 1.8, 1.7);
    g.fillStyle = ink(C.gutL, 'print'); fillPoly(g, tubePoly(V.duo.map(([x, y]) => [x, y + 0.35]), 0.3));
    g.fillStyle = ink(BILE); tube(g, V.duct, 0.5, 0.5); tube(g, V.hduct, 0.42, 0.5);
    g.fillStyle = ink(C.gall); fillPoly(g, tubePoly(V.gall, 2.5, 0.9)); circ(g, 0.2, 4.4, 1.25);
    g.fillStyle = ink('#a8d07e', 'print'); ell(g, -0.15, 4.7, 0.35, 0.7, 0.3);                                      // блик
    g.fillStyle = ink(P2.shade(C.gall, -0.25), 'print'); fillPoly(g, tubePoly(quad([-0.6, 3.6], [0.6, 3.3], [1.2, 4.2], 8), 0.14));
    g.fillStyle = ink(P2.shade(C.gut, -0.25), 'print'); ell(g, 3.2, 1.6, 0.42, 0.3);                                 // сюда капает желчь
  }, 19.8, 8.6, 'livG', (P) => P.marks('wave', { color: P2.shade(C.gutD, -0.2), alpha: 0.18, size: 0.04 }));
  const M = piece((g, ink) => {
    const [cx, cy, R] = V.lob, hexAt = (k, r = R) => [cx + r * Math.cos(k * Math.PI / 3 + Math.PI / 6), cy + r * Math.sin(k * Math.PI / 3 + Math.PI / 6)];
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f6e4d8'); circ(g, cx, cy, 4.2);
    g.fillStyle = ink('#f2c7b6', 'print'); fillPoly(g, Array.from({ length: 6 }, (_, k) => hexAt(k)));               // долька
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; for (let r = 0.95; r < (k % 2 ? 2.9 : 2.6); r += 0.52) {   // клетки печени рядами от центра
      g.fillStyle = ink(C.liverL, 'print'); circ(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0.24);
      if ((k * 7 + Math.round(r * 3)) % 4 === 0) { g.fillStyle = ink('#f5c84a', 'print'); circ(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0.09); } } }   // запас энергии
    g.fillStyle = ink(C.liverD, 'print'); fillPoly(g, tubePoly([...Array.from({ length: 6 }, (_, k) => hexAt(k)), hexAt(0)], 0.1));
    g.fillStyle = ink(C.vein, 'print'); circ(g, cx, cy, 0.55);                                                       // центральная вена
    for (let k = 0; k < 6; k++) { const [x, y] = hexAt(k), a = k * Math.PI / 3 + Math.PI / 6, t = a + Math.PI / 2;    // в каждом углу — вена, артерия и желчный проток
      g.fillStyle = ink(PV, 'print'); circ(g, x - Math.cos(t) * 0.28, y - Math.sin(t) * 0.28, 0.24);
      g.fillStyle = ink(C.art, 'print'); circ(g, x + Math.cos(t) * 0.28, y + Math.sin(t) * 0.28, 0.17);
      g.fillStyle = ink(BILE, 'print'); circ(g, x + Math.cos(a) * 0.3, y + Math.sin(a) * 0.3, 0.15); }
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(cx, cy, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('долька', 'lobule'), '#7d3029');
  }, 10, 18.8, 'livM');
  return { layers: [L(A, 0, -2.0), L(B, 0, -1.0), L(G, 0, 0), L(M, 14.0, -0.4)], h: 18 };
}

// ---------- почки ----------
// подробные: A позвоночник, аорта и полая вена позади → B почки в разрезе (пирамидки, лоханка), мочеточники и пузырь → M лупа с нефроном-фильтром
// пути общие с pc-world.js: кровь приходит по артерии и уходит по вене, моча стекает по мочеточникам, в лупе кровь фильтруется
export const KID = (() => {
  const beanAt = (s, a) => { const [cx, cy] = s < 0 ? [-5.2, 9.8] : [5.2, 10.6], hA = s < 0 ? 0 : Math.PI;
    let d = Math.abs(((a - hA) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI); const k = 1 - 0.3 * Math.exp(-((d / 0.55) ** 2));
    return [cx + Math.cos(a) * 2.3 * k, cy + Math.sin(a) * 3.6 * k]; };
  const bean = (s) => Array.from({ length: 72 }, (_, i) => beanAt(s, i / 72 * Math.PI * 2));
  const ctr = (s) => (s < 0 ? [-5.2, 9.8] : [5.2, 10.6]);
  const hilum = (s) => { const [cx, cy] = ctr(s); return [cx - s * 1.55, cy - 0.4]; };
  return {
    bean, ctr, hilum,
    aorta: [[1.5, 17.4], [1.5, 1.0]], ivc: [[-1.6, 1.0], [-1.6, 17.4]],
    rart: [[[1.5, 10.9], [-3.6, 9.9]], [[1.5, 10.9], [3.7, 10.7]]],        // почечные артерии: кровь — в почки
    rvein: [[[-3.6, 9.0], [-1.6, 9.4]], [[3.7, 9.9], [-1.6, 9.6]]],         // почечные вены: чистая кровь — обратно
    ureter: [-1, 1].map((s) => { const [hx, hy] = hilum(s); return quad([hx, hy - 0.4], [s * 3.2, 4.6], [s * 1.0, 2.8], 14); }),
    blad: [0, 2.3],
    pyr: (s) => { const [cx, cy] = ctr(s), hA = s < 0 ? 0 : Math.PI; return [-1.7, -1.05, -0.36, 0.36, 1.05, 1.7].map((j) => hA + Math.PI + j).map((a) => ({
      base: [[cx + Math.cos(a - 0.24) * 2.3 * 0.8, cy + Math.sin(a - 0.24) * 3.6 * 0.8], [cx + Math.cos(a + 0.24) * 2.3 * 0.8, cy + Math.sin(a + 0.24) * 3.6 * 0.8]],
      tip: [cx + Math.cos(a) * 2.3 * 0.38, cy + Math.sin(a) * 3.6 * 0.38] })); },
    // лупа: клубочек в капсуле, каналец с петлёй, собирательная трубка
    glom: [-1.8, 15.8], aff: [[-4.0, 16.7], [-2.6, 16.1]], eff: quad([-2.5, 15.2], [-3.0, 12.4], [-1.0, 10.9], 14),
    tub: [...bez([-0.7, 15.0], [0.6, 16.8], [1.7, 15.2], [0.8, 14.4], 10), ...bez([0.8, 14.4], [0.2, 13.8], [0.6, 12.8], [0.6, 12.0], 8).slice(1),
      ...bez([0.6, 12.0], [0.6, 10.6], [1.8, 10.6], [1.8, 12.0], 10).slice(1), ...bez([1.8, 12.0], [1.8, 13.4], [2.2, 14.0], [2.9, 14.2], 8).slice(1)],
    cduct: [[2.9, 16.8], [2.9, 11.2]],
    back: [[[0.6, 12.9], [-1.6, 12.0]], [[0.6, 12.2], [-1.1, 11.2]]],     // вода и нужное — обратно в кровь
  };
})();
function kidneys() {
  const V = KID, URI = C.uri, BONE = C.bone, ADR = '#f2c94c';
  const A = piece((g, ink) => {                                                                                  // позвоночник и крупные сосуды
    stalk(g, ink, C.boneD, 1.6, 1.2, 0);
    const col = Array.from({ length: 171 }, (_, i) => { const y = 0.8 + i * 0.1; return [1.0 + 0.22 * Math.cos(Math.PI * 2 * (y - 1.5) / 1.45), y]; });   // позвонки: один кусок с перехватами
    g.fillStyle = ink(BONE); fillPoly(g, [...col, ...col.slice().reverse().map(([x, y]) => [-x, y])]);
    g.fillStyle = ink(C.boneD, 'print'); for (let y = 0.9; y < 17.4; y += 1.45) fillPoly(g, tubePoly([[-1.1, y + 1.28], [1.1, y + 1.28]], 0.14));
    g.fillStyle = ink(C.veinD); for (const P of V.rvein) tube(g, P, 0.85, 0.85);
    g.fillStyle = ink(C.vein); tube(g, V.ivc, 1.5, 1.5);
    g.fillStyle = ink(C.veinL, 'print'); fillPoly(g, tubePoly(V.ivc.map(([x, y]) => [x - 0.32, y]), 0.28));
    g.fillStyle = ink(C.artD); for (const P of V.rart) tube(g, P, 0.75, 0.7);
    g.fillStyle = ink(C.art); tube(g, V.aorta, 1.35, 1.35);
    g.fillStyle = ink(C.heartHi, 'print'); fillPoly(g, tubePoly(V.aorta.map(([x, y]) => [x - 0.28, y]), 0.24));
  }, 9.2, 18.6, 'kidA');
  const B = piece((g, ink) => {
    stalk(g, ink, P2.shade(URI, -0.2), 1.2, 1.6, 0);
    g.fillStyle = ink(P2.shade(URI, -0.12)); for (const P of V.ureter) tube(g, P, 0.62, 0.5);                    // мочеточники
    g.fillStyle = ink('#f2b3a3'); fillPoly(g, blob(V.blad[0], V.blad[1], 1.8, 1.35, 0.05, 3));                   // пузырь (его страница — следующая)
    g.fillStyle = ink(P2.shade(URI, 0.1), 'print'); ell(g, V.blad[0], V.blad[1] - 0.2, 1.1, 0.7);
    for (const s of [-1, 1]) {
      const [cx, cy] = V.ctr(s), [hx, hy] = V.hilum(s);
      g.fillStyle = ink(ADR); fillPoly(g, [...quad([cx - 1.6, cy + 3.0], [cx - s * 0.6, cy + 5.4], [cx + 1.6, cy + 3.1], 10), [cx, cy + 3.2]]);   // надпочечник — шапочка
      g.fillStyle = ink(C.kid); fillPoly(g, V.bean(s));
      g.fillStyle = ink(C.kidL, 'print'); fillPoly(g, V.bean(s).map(([x, y]) => [cx + (x - cx) * 0.86, cy + (y - cy) * 0.88]));   // кора
      g.fillStyle = ink(C.kid, 'print'); fillPoly(g, V.bean(s).map(([x, y]) => [cx + (x - cx) * 0.66, cy + (y - cy) * 0.7]));
      for (const p of V.pyr(s)) { g.fillStyle = ink(C.kidD, 'print'); fillPoly(g, [...p.base, p.tip]);          // пирамидки: здесь собирается моча
        g.fillStyle = ink(P2.shade(C.kidD, -0.15), 'print'); for (let k = 1; k < 4; k++) fillPoly(g, tubePoly([[p.base[0][0] + (p.base[1][0] - p.base[0][0]) * k / 4, p.base[0][1] + (p.base[1][1] - p.base[0][1]) * k / 4], p.tip], 0.06)); }
      const pc = [cx - s * 0.75, cy - 0.2];
      g.fillStyle = ink(URI, 'print'); for (const p of V.pyr(s)) fillPoly(g, tubePoly([pc, p.tip], 0.42, 0.3));     // чашечки и лоханка
      fillPoly(g, blob(pc[0], pc[1], 0.9, 1.3, 0.06, 3)); fillPoly(g, tubePoly([pc, [hx, hy - 0.3]], 0.9, 0.6));
      g.fillStyle = ink(P2.shade(C.kid, -0.3), 'print'); fillPoly(g, tubePoly([...V.bean(s), V.bean(s)[0]].slice(0, 73), 0.12));
    }
    tag(g, ink, 0, 4.3, T('моча', 'urine'), '#8a3a2c');   // табличка держится за пузырь
  }, 15.8, 15.2, 'kidB', (P) => P.marks('dab', { color: P2.shade(C.kid, -0.3), alpha: 0.14, size: 0.05 }));
  const M = piece((g, ink) => {
    const [gx, gy] = V.glom;
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#fbeee2'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#f3c9b8', 'print'); fillPoly(g, tubePoly(V.cduct, 0.9));                                     // собирательная трубка
    g.fillStyle = ink(URI, 'print'); fillPoly(g, tubePoly(V.cduct, 0.5));
    g.fillStyle = ink('#e9b9a6', 'print'); fillPoly(g, tubePoly(V.tub, 0.78));                                       // каналец
    g.fillStyle = ink('#fbe7b0', 'print'); fillPoly(g, tubePoly(V.tub, 0.42));
    g.fillStyle = ink(C.artD, 'print'); fillPoly(g, tubePoly(V.aff, 0.5)); fillPoly(g, tubePoly(V.eff, 0.4, 0.34));
    g.fillStyle = ink('#e36a6a', 'print'); fillPoly(g, tubePoly(V.aff, 0.3)); fillPoly(g, tubePoly(V.eff, 0.22, 0.18));
    g.fillStyle = ink('#e9b9a6', 'print'); circ(g, gx, gy, 1.35);                                                    // капсула
    g.fillStyle = ink('#fbe7b0', 'print'); circ(g, gx, gy, 1.1);
    g.fillStyle = ink(C.art, 'print'); for (let k = 0; k < 7; k++) { const a = k * 0.9; fillPoly(g, tubePoly(arcPts(gx + Math.cos(a) * 0.4, gy + Math.sin(a) * 0.4, 0.42, a, a + 4.2, 10), 0.18)); }   // клубочек
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('фильтр', 'filter'), '#8a3a2c');
  }, 10, 18.8, 'kidM');
  return { layers: [L(A, 0, -1.4), L(B, 0, 0), L(M, 13.0, -0.4)], h: 18 };
}

// ---------- суставы ----------
// подробные: колено-петля (A стул и бедро со смазкой → S голень с хрящом, связками и надколенником, машет вокруг колена)
// и тазобедренный шар (H бедренная кость с шаром, качается → P таз с чашкой спереди)
export const JNT = { K: [-0.4, 9.0], ball: [0, 11], fluid: [-0.35, 7.55, 1.15, 0.3], kneeDx: -3.6, hipDx: 8.8 };
function joints() {
  const V = JNT, BN = C.bone, BD = C.boneD, CART = '#e6f4f7', SYN = '#bfe3f5', WOOD = '#c99a6b', WOODD = '#a5774c';
  const A = piece((g, ink) => {                                                                                  // стул и бедро: колено — петля
    g.fillStyle = ink(WOODD); for (const x of [-5.6, -2.4]) tube(g, [[x, 0], [x, 8.2]], 0.6, 0.6, false);
    g.fillStyle = ink(WOOD); g.beginPath(); g.roundRect(-6.4, 7.95, 5.0, 0.8, 0.3); g.fill();
    g.fillStyle = ink(SYN); ell(g, ...V.fluid.slice(0, 2), 1.5, 0.6);                                              // суставная смазка
    g.fillStyle = ink(BD); tube(g, [[-6.4, 9.3], [-0.6, 9.25]], 1.45, 1.3); circ(g, -6.4, 9.5, 1.05); circ(g, ...V.K, 1.25);
    g.fillStyle = ink(BN); tube(g, [[-6.4, 9.3], [-0.6, 9.25]], 1.25, 1.1); circ(g, -6.4, 9.5, 0.9); circ(g, ...V.K, 1.1);   // бедренная кость
    g.fillStyle = ink(CART, 'print'); fillPoly(g, tubePoly(arcPts(...V.K, 0.98, -2.7, -0.45, 14), 0.26));          // хрящ на конце кости
    g.fillStyle = ink(C.boneL, 'print'); fillPoly(g, tubePoly([[-5.6, 9.5], [-1.4, 9.45]], 0.16));
    g.fillStyle = ink('#9fd3ec', 'print'); for (const [x, y] of [[-1.2, 7.4], [0.5, 7.6], [-0.3, 7.2]]) circ(g, x, y, 0.12);
    tag(g, ink, -3.0, 10.78, T('как петля', 'like a hinge'), '#6a4a1c');
  }, 17, 12, 'jointA', (P) => P.marks('hatch', { color: P2.shade(BD, -0.3), alpha: 0.12, size: 0.05, angle: 1.4 }));
  const S = piece((g, ink) => {                                                                                  // голень: сгибается только вперёд-назад
    g.fillStyle = ink(BD); tube(g, [[0.35, 6.5], [0.3, 1.6]], 0.5);
    fillPoly(g, tubePoly([[-0.4, 7.3], [-0.4, 6.0]], 2.5, 1.4)); tube(g, [[-0.4, 6.3], [-0.35, 1.3]], 1.2, 1.0); circ(g, -0.35, 1.1, 0.72);
    fillPoly(g, [[-1.25, 1.4], [-1.35, 0.1], [2.75, 0.05], [2.85, 0.62], [1.0, 1.2], [-0.2, 1.75]]);               // стопа
    g.fillStyle = ink(BN); tube(g, [[0.35, 6.5], [0.3, 1.6]], 0.36);                                               // малоберцовая
    fillPoly(g, tubePoly([[-0.4, 7.2], [-0.4, 6.05]], 2.3, 1.2)); tube(g, [[-0.4, 6.3], [-0.35, 1.3]], 1.05, 0.85); circ(g, -0.35, 1.1, 0.6);   // большеберцовая
    fillPoly(g, [[-1.1, 1.3], [-1.2, 0.2], [2.6, 0.15], [2.7, 0.5], [1.0, 1.05], [-0.2, 1.55]]);
    g.fillStyle = ink(CART, 'print'); fillPoly(g, tubePoly([[-1.45, 7.12], [0.65, 7.12]], 0.24));                  // хрящ на голени
    g.fillStyle = ink(BD, 'print'); for (const x of [1.4, 1.85, 2.3]) fillPoly(g, tubePoly([[x, 0.25], [x - 0.15, 0.75]], 0.07));
    fillPoly(g, tubePoly([[-0.38, 5.6], [-0.36, 1.8]], 0.12));
    g.fillStyle = ink(C.tendon); tube(g, [[-0.9, 7.2], [-0.05, 8.35]], 0.28); tube(g, [[0.1, 7.2], [-0.85, 8.35]], 0.28);   // связки крест-накрест
    tube(g, [[0.95, 8.6], [0.3, 6.0]], 0.5, 0.4);                                                                  // связка надколенника
    g.fillStyle = ink(BD); ell(g, 0.95, 9.3, 0.62, 0.92); g.fillStyle = ink(C.boneL); ell(g, 0.95, 9.3, 0.5, 0.8);  // надколенник
  }, 6, 10.4, 'jointS');
  const H = piece((g, ink) => {                                                                                  // бедренная кость с шаром
    g.fillStyle = ink(BD); circ(g, ...V.ball, 1.35); tube(g, [[0, 11], [1.4, 9.9]], 1.2); fillPoly(g, blob(1.8, 10.3, 0.85, 0.85, 0.05, 3));
    tube(g, [[1.5, 10.0], [1.0, 2.4]], 1.2, 1.05); circ(g, 1.0, 2.0, 0.95);
    g.fillStyle = ink(BN); circ(g, ...V.ball, 1.2); tube(g, [[0, 11], [1.4, 9.9]], 1.0); fillPoly(g, blob(1.8, 10.3, 0.7, 0.7, 0.05, 3));
    tube(g, [[1.5, 10.0], [1.0, 2.4]], 1.0, 0.85); circ(g, 1.0, 2.0, 0.8);
    g.fillStyle = ink(CART, 'print'); fillPoly(g, tubePoly(arcPts(...V.ball, 1.02, -0.6, Math.PI + 0.6, 18), 0.24));
    g.fillStyle = ink(C.boneL, 'print'); fillPoly(g, tubePoly([[1.4, 9.2], [1.05, 3.2]], 0.16));
  }, 6, 12.6, 'jointH');
  const P = piece((g, ink) => {                                                                                  // таз: шар сидит в чашке
    stalk(g, ink, BD, 1.0, 8.6, -2.0);
    g.fillStyle = ink(BD); fillPoly(g, blob(-0.6, 14.4, 2.75, 2.35, 0.1, 3, 0.5)); fillPoly(g, blob(-1.7, 9.2, 1.05, 1.55, 0.08, 3));
    fillPoly(g, tubePoly(arcPts(...V.ball, 1.5, -0.35, Math.PI + 0.35, 20), 0.8));
    g.fillStyle = ink(BN); fillPoly(g, blob(-0.6, 14.4, 2.6, 2.2, 0.1, 3, 0.5)); fillPoly(g, blob(-1.7, 9.2, 0.9, 1.4, 0.08, 3));
    fillPoly(g, tubePoly(arcPts(...V.ball, 1.5, -0.35, Math.PI + 0.35, 20), 0.6));                               // край чашки
    g.fillStyle = ink(CART, 'print'); fillPoly(g, tubePoly(arcPts(...V.ball, 1.28, -0.2, Math.PI + 0.2, 18), 0.16));
    g.fillStyle = ink(BD, 'print'); ell(g, -1.7, 9.3, 0.38, 0.6); fillPoly(g, tubePoly(quad([-2.6, 15.6], [-0.6, 16.6], [1.4, 15.4], 10), 0.1));
    tag(g, ink, -0.6, 14.4, T('шар', 'ball'), '#6a4a1c');
  }, 7.8, 17.4, 'jointP');
  return { layers: [L(A, V.kneeDx, -1.0), L(S, V.kneeDx, -0.6), L(H, V.hipDx, -0.8), L(P, V.hipDx, -0.2)], h: 17 };
}

// ---------- сон ----------
// как в учебнике: гипнограмма — круги сна за ночь. Слои: B кровать со спящим → K одеяло (дышит) → D облачко сна (растёт в быстром сне) → G доска с гипнограммой → M лупа: закрытый глаз → E глаз под веком (бегает в быстром сне)
// пути общие с pc-world.js: огонёк идёт по графику от вечера к утру; на красных ступеньках — быстрый сон: сон снится, глаза бегают
export const SLP = (() => {
  const W = 13.8, R = 13.0, Lt = 11.9, N2 = 10.9, D = 9.9;
  const seq = [[W, 0.2], [Lt, 0.3], [D, 0.6], [Lt, 0.25], [R, 0.2], [Lt, 0.3], [D, 0.45], [Lt, 0.3], [R, 0.35], [Lt, 0.4], [N2, 0.4], [Lt, 0.3], [R, 0.5], [Lt, 0.6], [R, 0.65], [Lt, 0.55], [R, 0.75], [W, 0.2]];
  const k = 9.4 / seq.reduce((a, s) => a + s[1], 0); let x = -4.6; const hyp = [], rem = [];
  for (const [y, d] of seq) { const a = [x, y]; x += d * k; hyp.push(a, [x, y]); if (y === R) rem.push([a[0], x]); }
  const x0 = hyp[0][0], span = hyp[hyp.length - 1][0] - x0, remU = rem.map(([a, b]) => [(a - x0) / span, (b - x0) / span]);
  const at = (u) => { const x = x0 + span * u; for (let i = 0; i + 1 < hyp.length; i += 2) if (x <= hyp[i + 1][0]) return [x, hyp[i][1]]; return hyp[hyp.length - 1]; };   // огонёк идёт по времени ночи
  const Z = 1.3; return { Z, bDx: -7.0, gDx: 2.4, mDx: 12.8, hyp, rem, remU, at, lv: { W, R, Lt, N2, D }, bub: [-2.5 * Z, 5.0 * Z], chest: [1.0 * Z, 1.55 * Z], eyeC: [0, -6] };
})();
function sleep() {
  const V = SLP, WOOD = '#a0683a', WOODD = '#6a4022', SKY = '#2a3560', SKYD = '#161d3a', BL = '#5b8ad6', BLD = '#3a5ea8';
  const B = piece((g, ink) => {                                                                                  // кровать и спящий
    g.scale(V.Z, V.Z);
    g.fillStyle = ink(WOODD); for (const x of [-4.9, 4.7]) g.fillRect(x - 0.05, 0, 0.5, 1.2); g.beginPath(); g.roundRect(-5.9, 0, 1.0, 5.5, [0.5, 0.5, 0, 0]); g.fill(); g.beginPath(); g.roundRect(4.95, 0, 0.85, 3.5, [0.4, 0.4, 0, 0]); g.fill(); g.fillRect(-5.2, 0.85, 10.4, 0.7);
    g.fillStyle = ink(WOOD); for (const x of [-4.9, 4.7]) g.fillRect(x + 0.05, 0, 0.3, 1.1); g.beginPath(); g.roundRect(-5.8, 0.1, 0.8, 5.3, [0.4, 0.4, 0, 0]); g.fill(); g.beginPath(); g.roundRect(5.05, 0.1, 0.65, 3.3, [0.3, 0.3, 0, 0]); g.fill(); g.fillRect(-5.1, 0.95, 10.2, 0.5);   // изголовье, изножье, рама
    g.fillStyle = ink('#d9d2c0'); g.fillRect(-5.0, 1.4, 10.0, 1.3); g.fillStyle = ink('#f6f2e8'); g.fillRect(-4.95, 1.45, 9.9, 1.15);   // матрас
    g.fillStyle = ink('#d9d2c0'); ell(g, -3.7, 3.0, 1.35, 0.62); g.fillStyle = ink('#ffffff'); ell(g, -3.7, 3.02, 1.24, 0.52);   // подушка
    g.fillStyle = ink(C.skinD); circ(g, -3.45, 3.8, 0.86); g.fillStyle = ink(C.skin); circ(g, -3.45, 3.8, 0.76);     // голова
    g.fillStyle = ink(C.hair); fillPoly(g, [...arcPts(-3.45, 3.8, 0.8, Math.PI * 0.45, Math.PI * 1.15, 12), [-3.6, 3.95]]);
    g.fillStyle = ink(C.ink, 'print'); fillPoly(g, tubePoly(quad([-3.35, 3.85], [-3.15, 3.7], [-2.95, 3.85], 6), 0.05));   // закрытый глаз
    g.fillStyle = ink('#e89a8a', 'print'); ell(g, -3.1, 3.45, 0.2, 0.1);
    g.fillStyle = ink('#c9a070', 'print'); for (let x = -5.6; x < -5.1; x += 0.25) fillPoly(g, tubePoly([[x, 0.4], [x, 5.0]], 0.03));
  }, 12 * V.Z, 5.6 * V.Z, 'sleepB');
  const K = piece((g, ink) => {                                                                                  // одеяло
    g.scale(V.Z, V.Z);
    const top = bez([-2.75, 3.3], [-0.6, 4.1], [2.6, 3.2], [3.9, 3.45], 16), tail = bez([3.9, 3.45], [4.6, 3.6], [5.1, 3.2], [5.15, 2.7], 8).slice(1);
    const P = [[-2.75, 1.5], [5.15, 1.5], ...[...top, ...tail].reverse()];
    g.fillStyle = ink(BLD); fillPoly(g, P.map(([x, y]) => [x, y < 2 ? y - 0.08 : y + 0.08]));
    g.fillStyle = ink(BL); fillPoly(g, P);
    g.fillStyle = ink('#f6f2e8', 'print'); fillPoly(g, tubePoly(bez([-2.75, 3.15], [-2.0, 3.45], [-1.4, 3.5], [-0.9, 3.45], 8), 0.22));   // край простыни
    g.fillStyle = ink('#ffe07a', 'print'); for (const [x, y] of [[-1.4, 2.4], [0.4, 2.9], [1.6, 2.1], [2.9, 2.7], [4.2, 2.2], [-0.4, 1.9]]) fillPoly(g, Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 0.09 : 0.22; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }));
  }, 12 * V.Z, 5.6 * V.Z, 'sleepK');
  const D = piece((g, ink) => {                                                                                  // облачко сна
    g.scale(V.Z, V.Z);
    const bubbles = [[-2.5, 5.0, 0.25], [-2.2, 5.4, 0.32], [-1.75, 5.95, 0.42]], cloud = [[-1.2, 7.2, 1.0], [0, 7.8, 1.3], [1.4, 7.5, 1.1], [2.3, 6.9, 0.8], [0.6, 6.6, 0.9], [-0.6, 6.6, 0.9]];
    g.fillStyle = ink('#c9cfe8'); for (const [x, y, r] of [...bubbles, ...cloud]) circ(g, x, y, r + 0.1);
    g.fillStyle = ink('#f6f8ff'); for (const [x, y, r] of [...bubbles, ...cloud]) circ(g, x, y, r);
    g.fillStyle = ink('#5a6aa8', 'print'); circ(g, 0.5, 8.5, 0.32);                                                  // во сне бегает...
    for (const P of [[[0.45, 8.15], [0.25, 7.3]], [[0.25, 7.3], [-0.3, 6.8], [-0.7, 6.95]], [[0.25, 7.3], [0.75, 6.85], [0.85, 6.3]], [[0.4, 7.95], [-0.15, 7.6], [-0.4, 7.95]], [[0.4, 7.95], [0.9, 7.75], [1.2, 8.1]]]) fillPoly(g, tubePoly(P, 0.11));
    g.fillStyle = ink('#e05a4a', 'print'); circ(g, 1.7, 7.0, 0.35);                                                  // ...за мячом
    g.fillStyle = ink('#9aa6d8', 'print'); for (const [x, y] of [[-1.0, 7.9], [-1.3, 7.4], [-0.9, 6.9]]) fillPoly(g, tubePoly([[x, y], [x - 0.5, y]], 0.05));
  }, 12 * V.Z, 9.2 * V.Z, 'sleepD');
  const G = piece((g, ink) => {                                                                                  // доска: круги сна
    stalk(g, ink, '#7a5a3a', 0.9, 8.4, 0);
    tag(g, ink, 0, 7.4, T('круги сна', 'sleep cycles'), '#2a3560');
    g.fillStyle = ink(SKYD); g.beginPath(); g.roundRect(-5.75, 8.05, 11.5, 6.8, 0.5); g.fill();
    g.fillStyle = ink(SKY); g.beginPath(); g.roundRect(-5.6, 8.2, 11.2, 6.5, 0.4); g.fill();
    g.fillStyle = ink('#3e4a7a', 'print'); for (const y of Object.values(V.lv)) fillPoly(g, tubePoly([[-4.7, y], [4.9, y]], 0.025));   // уровни
    g.fillStyle = ink('#7a8ac8', 'print'); fillPoly(g, tubePoly(V.hyp, 0.07));                                       // график
    g.fillStyle = ink('#ff6a7a', 'print'); for (const [a, b] of V.rem) fillPoly(g, tubePoly([[a, V.lv.R], [b, V.lv.R]], 0.16));   // быстрый сон
    g.fillStyle = ink('#5aa0ff', 'print'); for (let i = 0; i + 1 < V.hyp.length; i += 2) if (V.hyp[i][1] === V.lv.D) fillPoly(g, tubePoly([V.hyp[i], V.hyp[i + 1]], 0.16));   // глубокий сон
    g.fillStyle = ink('#f6e9a8', 'print'); fillPoly(g, [...arcPts(-5.0, 14.1, 0.38, -1.2, 1.2 + Math.PI, 12), ...arcPts(-4.82, 14.2, 0.3, 1.2 + Math.PI, -1.2, 12).reverse()]);   // луна — вечер
    g.fillStyle = ink('#ffc040', 'print'); circ(g, 5.05, 14.15, 0.3); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; fillPoly(g, tubePoly([[5.05 + Math.cos(a) * 0.38, 14.15 + Math.sin(a) * 0.38], [5.05 + Math.cos(a) * 0.52, 14.15 + Math.sin(a) * 0.52]], 0.05)); }   // солнце — утро
    g.fillStyle = ink('#ffffff', 'print'); for (const [x, y] of [[-3.6, 14.3], [-2.4, 14.0], [-1.0, 14.4], [0.6, 14.2], [2.0, 14.45]]) circ(g, x, y, 0.06);
  }, 12, 14.9, 'sleepG');
  const M = piece((g, ink) => {                                                                                  // лупа: закрытый глаз
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink(C.skin); circ(g, 0, 14, 4.2);
    g.fillStyle = ink(C.hair, 'print'); fillPoly(g, tubePoly(bez([-3.0, 16.6], [-1.4, 17.6], [1.4, 17.6], [3.0, 16.9], 14), 0.42, 0.18));   // бровь
    g.fillStyle = ink(C.skinD, 'print'); fillPoly(g, tubePoly(bez([-2.9, 14.2], [-1.3, 15.9], [1.3, 15.9], [2.9, 14.3], 14), 0.07));   // складка века
    g.fillStyle = ink('#5a3a2a', 'print'); const lash = bez([-2.9, 13.7], [-1.3, 12.6], [1.3, 12.6], [2.9, 13.7], 14); fillPoly(g, tubePoly(lash, 0.12));   // сомкнутые ресницы
    for (let i = 2; i < 13; i += 2) { const [x, y] = lash[i]; fillPoly(g, tubePoly([[x, y], [x + (x * 0.08), y - 0.55]], 0.05, 0.02)); }
    g.fillStyle = ink('#e89a8a', 'print'); ell(g, -2.6, 11.6, 0.6, 0.3);
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('веко', 'eyelid'), '#7a3a2a');
  }, 10, 18.8, 'sleepM');
  const E = piece((g, ink) => {                                                                                  // глаз под веком
    g.fillStyle = ink('#e6bfa2'); ell(g, 0, 14.15, 1.3, 0.56);
    g.fillStyle = ink(C.skin); ell(g, 0, 14.22, 1.22, 0.48);
    g.fillStyle = ink('#fbe8da', 'print'); ell(g, -0.3, 14.4, 0.55, 0.2);
  }, 4, 16, 'sleepE');
  return { layers: [L(B, V.bDx, -0.4), L(K, V.bDx, -0.3), L(D, V.bDx, -0.5), L(G, V.gDx, -0.85), L(M, V.mDx, -0.45), L(E, V.mDx, -0.3)], h: 18.8 };
}


// ---------- лимфоузел ----------
// как в учебнике: лимфоузел, разрезанный пополам. Слои: A приходящие лимфососуды с клапанами → N узел: капсула, кора с фолликулами, мозговое вещество, ворота → E выходящий сосуд, артерия и вена → M лупа: лимфоциты ловят микроба
// пути общие с pc-world.js: лимфа втекает в узел, обтекает его по краю и выходит из ворот; микробы застревают в фолликулах; узел припухает, когда работает
export const LYMPH = (() => {
  const c = [1.0, 9.4], RX = 5.0, RY = 3.8, rf = (a) => 1 - 0.28 * Math.exp(-(a * a) / 0.18);
  const at = (a, k = 1) => { const r = rf(Math.atan2(Math.sin(a), Math.cos(a))) * k; return [c[0] + RX * r * Math.cos(a), c[1] + RY * r * Math.sin(a)]; };
  const deg = (d) => d * Math.PI / 180, inn = (a0, a1, k, n = 10) => Array.from({ length: n + 1 }, (_, i) => at(deg(a0 + (a1 - a0) * i / n), k));
  const entries = [110, 150, 195].map((d) => at(deg(d)));
  const hub = [-6.0, 7.4];
  return {
    c, at, deg, entries, hub, dx: -2.4, mDx: 12.6,
    aff: entries.map((e) => [[-8.3, 4.4], hub, [(hub[0] + e[0]) / 2, (hub[1] + e[1]) / 2 + 0.4], e]),
    sinus: [[...inn(110, 10, 0.9)], [...inn(150, 220, 0.88), ...inn(220, 348, 0.88).slice(1)], [...inn(195, 160, 0.55), at(0, 0.45), at(0, 1)]],
    caught: [at(deg(195)), at(deg(192), 0.86), at(deg(190), 0.77)],
    eff: [at(0, 1), [7.6, 9.2], [9.4, 8.9]],
    mgerm: [[[-3.6, 17.2], [-0.6, 14.4]], [[3.6, 11.0], [0.6, 13.6]]],
  };
})();
function lymph() {
  const V = LYMPH, LY = '#d8e6a0', LYD = '#a9b86a', CAP = '#b98aa2', CTX = '#f0c8d8', FOL = '#d68aac', GC = '#f6dde8', MED = '#f6d6e2', CORD = '#d89ab4';
  const bean = (k) => Array.from({ length: 64 }, (_, i) => V.at(i / 64 * Math.PI * 2, k));
  const A = piece((g, ink) => {                                                                                  // приходящие лимфососуды
    stalk(g, ink, LYD, 1.0, 4.6, -8.0);
    for (const P of V.aff) { g.fillStyle = ink(LYD); fillPoly(g, tubePoly(P, 0.9, 0.6)); }
    for (const P of V.aff) { g.fillStyle = ink(LY); fillPoly(g, tubePoly(P, 0.68, 0.42)); }
    g.fillStyle = ink(LYD, 'print'); for (const P of V.aff) for (const u of [0.3, 0.55, 0.8]) { const [x, y] = polyAtS(P, u), [x2, y2] = polyAtS(P, u + 0.02), a = Math.atan2(y2 - y, x2 - x); for (const s of [-1, 1]) fillPoly(g, tubePoly([[x - Math.cos(a) * 0.15 + s * Math.sin(a) * -0.16, y - Math.sin(a) * 0.15 + s * Math.cos(a) * 0.16], [x + Math.cos(a) * 0.1, y + Math.sin(a) * 0.1]], 0.05)); }   // клапаны: лимфа течёт только к узлу
  }, 18.4, 14, 'lymphA');
  const N = piece((g, ink) => {                                                                                  // узел в разрезе
    stalk(g, ink, CAP, 1.4, 5.8, 1.0);
    g.fillStyle = ink(CAP); fillPoly(g, bean(1.04));                                                               // капсула
    g.fillStyle = ink(CTX); fillPoly(g, bean(0.95));                                                               // кора
    g.fillStyle = ink('#f8e6ee', 'print'); fillPoly(g, tubePoly([...bean(0.9).slice(14, 64), ...bean(0.9).slice(0, 6)], 0.14));   // краевой синус — по нему течёт лимфа
    g.fillStyle = ink('#e8b4c8', 'print'); fillPoly(g, bean(0.68));                                                // паракортекс
    g.fillStyle = ink(MED, 'print'); fillPoly(g, bean(0.48).map(([x, y]) => [x + 0.8, y]));                         // мозговое вещество
    g.fillStyle = ink(CORD, 'print'); for (const a of [130, 160, 190, 220, 250]) { const p0 = V.at(V.deg(a), 0.4), p1 = V.at(0, 0.5); fillPoly(g, tubePoly(quad([p0[0] + 0.7, p0[1]], [(p0[0] + p1[0]) / 2 + 0.4, (p0[1] + p1[1]) / 2 + 0.4], p1, 8), 0.24, 0.12)); }   // тяжи
    for (const d of [70, 110, 150, 190, 230, 270, 300]) { const [x, y] = V.at(V.deg(d), 0.77); g.fillStyle = ink(FOL, 'print'); circ(g, x, y, 0.8); g.fillStyle = ink(GC, 'print'); circ(g, x + 0.07, y + 0.07, 0.4); }   // фолликулы: тут живут и учатся лимфоциты
    g.fillStyle = ink('#8a6ac8', 'print'); for (let i = 0; i < 70; i++) { const a = i * 2.4, k = 0.6 + (i % 5) * 0.07, [x, y] = V.at(a, k); circ(g, x, y, 0.07); }
  }, 12.4, 14, 'lymphN');
  const E = piece((g, ink) => {                                                                                  // ворота: выходящий сосуд, артерия, вена
    const h = V.at(0, 1);
    g.fillStyle = ink(CAP); fillPoly(g, blob(h[0] + 0.2, h[1], 0.6, 1.0, 0.05, 3));
    g.fillStyle = ink(LYD); fillPoly(g, tubePoly(V.eff, 0.85, 0.7)); g.fillStyle = ink(LY); fillPoly(g, tubePoly(V.eff, 0.64, 0.5));
    g.fillStyle = ink(C.art); fillPoly(g, tubePoly([[h[0], h[1] + 0.6], [7.6, 10.3], [9.4, 10.6]], 0.36));
    g.fillStyle = ink(C.vein); fillPoly(g, tubePoly([[h[0], h[1] - 0.6], [7.6, 8.15], [9.4, 7.7]], 0.4));
  }, 20, 14, 'lymphE');
  const M = piece((g, ink) => {                                                                                  // лупа: лимфоциты в фолликуле
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink(GC); circ(g, 0, 14, 4.2);
    for (let i = 0; i < 26; i++) { const a = i * 2.39996, r = 0.9 + Math.sqrt(i) * 0.62, x = Math.cos(a) * r, y = 14 + Math.sin(a) * r; if (Math.hypot(x, y - 14) > 3.7) continue;   // лимфоциты: большое ядро
      g.fillStyle = ink('#c8b4e8', 'print'); circ(g, x, y, 0.5); g.fillStyle = ink('#6a4aa8', 'print'); circ(g, x + 0.04, y - 0.03, 0.36); }
    g.fillStyle = ink('#efe6f6', 'print'); fillPoly(g, blob(0, 14, 1.1, 0.95, 0.15, 5));                            // этот поймал микроба
    g.fillStyle = ink(C.germ, 'print'); fillPoly(g, tubePoly([[-0.45, 14.1], [0.4, 14.3]], 0.4));
    g.fillStyle = ink('#f2c94a', 'print'); for (const [x, y] of [[-0.6, 14.5], [0.55, 14.6], [0, 13.75]]) circ(g, x, y, 0.1);
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('лимфоцит', 'lymphocyte'), '#7a3a2a');
  }, 10, 18.8, 'lymphM');
  return { layers: [L(A, V.dx, -0.7), L(N, V.dx, -0.5), L(E, V.dx, -0.6), L(M, V.mDx, -0.4)], h: 18.8 };
}


// ---------- чих ----------
// как в учебнике: рефлекс чиха на голове в разрезе (та же, что у носа и голоса, лицом направо). Слои: голова (8 слоёв) → N нерв от носа к стволу мозга → R рука: чихаем в локоть → M лупа: реснички гонят слизь с пылью наверх
// пути общие с pc-world.js: пыльца залетает в нос → сигнал по нерву в мозг → глубокий вдох → рука поднимается → «апчхи!»: капли летят из носа и рта в локоть
export const SNZ = (() => {
  const m = (P) => P.map(([x, y]) => [-x, y]);
  const nose = m([[-6.6, 6.7], [-6.1, 7.6], [-4.6, 8.0], [-2.0, 7.95], [0.2, 8.4], [1.1, 7.6], [1.2, 5.0], [0.0, 4.2], [-1.0, 3.4], [-1.05, 0.6]]);   // снаружи — в трахею
  return {
    headDx: -6.0, mDx: 13.4, shoulder: [4.0, 0.4], elbow: [8.0, 6.45], wrist: [-0.3, 15.7], rest: 30,
    pollen: [[11.6, 12.4], [9.6, 10.6], [7.6, 8.3], [6.3, 7.7], [4.6, 8.0], [3.0, 8.5]],
    nerve: [[3.4, 8.85], [2.2, 9.55], [0.4, 10.05], [-1.6, 10.3], [-2.6, 9.9]],
    inhale: nose,
    burstN: [...nose.slice().reverse(), [7.7, 7.3], [8.1, 7.05]],
    burstM: m([[-1.05, 0.5], [-1.0, 2.0], [-1.1, 3.4], [-0.4, 4.35], [0.9, 5.0], [1.1, 6.6], [0.4, 7.25], [-1.2, 7.55], [-3.0, 7.55], [-4.6, 6.9], [-5.6, 6.25], [-7.7, 6.5], [-8.1, 6.8]]),
    mucus: [[3.6, 15.6], [1.2, 15.75], [-1.2, 15.6], [-3.6, 15.75]],
  };
})();
function sneeze() {
  const V = SNZ, SLV = '#5b8ad6', SLVD = '#3f6ab0';
  const { A0, A1, A2, A3, A4, A5, A6, A7 } = headCut('sneeze', true);
  const N = piece((g, ink) => {                                                                                  // нерв: «в носу щекотно!»
    g.fillStyle = ink(C.nerveD); fillPoly(g, tubePoly(V.nerve, 0.36, 0.3)); circ(g, ...V.nerve[V.nerve.length - 1], 0.42);
    g.fillStyle = ink(C.nerve); fillPoly(g, tubePoly(V.nerve, 0.22, 0.18)); circ(g, ...V.nerve[V.nerve.length - 1], 0.3);   // центр чиха в стволе мозга
  }, 9, 12, 'sneezeN');
  // рука: чихаем в локоть. R — плечо и локоть перед лицом (сгиб у носа и рта), Rb — предплечье и кисть заведены за голову (слой позади головы)
  const fore = () => { const el = V.elbow, wr = V.wrist; return [el, [(el[0] + wr[0]) / 2 + 0.35, (el[1] + wr[1]) / 2 + 0.2], wr]; };
  const R = piece((g, ink) => {
    const [sx, sy] = V.shoulder, el = V.elbow;
    const up = [[sx, sy], [sx + 1.8, sy + 3.1], el], fo = fore(), stub = [el, [el[0] + (fo[1][0] - el[0]) * 0.18, el[1] + (fo[1][1] - el[1]) * 0.18]];
    g.fillStyle = ink(SLVD); fillPoly(g, tubePoly(up, 2.6, 2.25)); fillPoly(g, tubePoly(stub, 2.25, 2.2)); circ(g, ...el, 1.22);
    g.fillStyle = ink(SLV); fillPoly(g, tubePoly(up, 2.4, 2.05)); fillPoly(g, tubePoly(stub, 2.05, 2.0)); circ(g, ...el, 1.1);   // рукав
    g.fillStyle = ink(P2.shade(SLV, -0.18), 'print'); fillPoly(g, tubePoly([[sx + 0.8, sy + 0.4], [sx + 2.35, sy + 3.0], [el[0] + 0.6, el[1] - 0.3]], 0.4, 0.3));   // тень вдоль рукава
    g.fillStyle = ink(SLVD, 'print'); for (const dy of [-0.42, 0.0, 0.42]) fillPoly(g, tubePoly(quad([el[0] - 1.05, el[1] + 0.25 + dy * 1.2], [el[0] - 0.65, el[1] + 0.3 + dy * 0.8], [el[0] - 0.3, el[1] + 0.25 + dy * 0.4], 8), 0.13, 0.05));   // складки в сгибе локтя
    g.fillStyle = ink(P2.shade(SLV, 0.35), 'print'); for (const [dx, dy, r] of [[-0.9, 0.9, 0.15], [-0.75, 1.2, 0.11], [-1.0, -0.1, 0.12], [-0.7, 0.4, 0.09]]) circ(g, el[0] + dx, el[1] + dy, r);   // капли остались на рукаве
  }, 25, 14.4, 'sneezeR');
  const Rb = piece((g, ink) => {
    const fo = fore(), wr = V.wrist, an = Math.atan2(wr[1] - fo[1][1], wr[0] - fo[1][0]), cx = Math.cos(an), sy = Math.sin(an);
    g.fillStyle = ink(SLVD); fillPoly(g, tubePoly(fo, 2.25, 1.85)); g.fillStyle = ink(SLV); fillPoly(g, tubePoly(fo, 2.05, 1.67));   // предплечье за головой
    g.fillStyle = ink(SLVD); fillPoly(g, tubePoly([[wr[0] - cx * 0.4, wr[1] - sy * 0.4], [wr[0] + cx * 0.15, wr[1] + sy * 0.15]], 2.0));
    g.fillStyle = ink('#7aa4e6', 'print'); fillPoly(g, tubePoly([[wr[0] - cx * 0.25, wr[1] - sy * 0.25], [wr[0] + cx * 0.05, wr[1] + sy * 0.05]], 1.82));   // манжета
    g.fillStyle = ink(C.skinD); fillPoly(g, tubePoly([wr, [wr[0] + cx * 0.7, wr[1] + sy * 0.7]], 1.25, 1.2)); g.fillStyle = ink(C.skin); fillPoly(g, tubePoly([wr, [wr[0] + cx * 0.72, wr[1] + sy * 0.72]], 1.1, 1.05));
    handTip(g, ink, wr[0] + cx * 0.5, wr[1] + sy * 0.5, an, 2.5, -1);   // кисть выглядывает из-за затылка
  }, 25, 19.6, 'sneezeRb');
  const M = piece((g, ink) => {                                                                                  // лупа: реснички в горле и бронхах
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f7e3dc'); circ(g, 0, 14, 4.2);
    for (let i = 0; i < 7; i++) { const x = -3.3 + i * 1.1; g.fillStyle = ink('#f2b6b8', 'print'); g.beginPath(); g.roundRect(x - 0.5, 10.2, 1.0, 4.0, 0.25); g.fill(); g.fillStyle = ink('#b85a6a', 'print'); ell(g, x, 11.6, 0.3, 0.42); }   // клетки
    g.fillStyle = ink('#d9707a', 'print'); for (let i = 0; i < 28; i++) { const x = -3.7 + i * 0.27, a = 0.35 * Math.sin(i * 0.9); fillPoly(g, tubePoly([[x, 14.2], [x + 0.3 * a, 14.7], [x + 0.6 * a, 15.15]], 0.06, 0.04)); }   // реснички — как щётки
    g.fillStyle = ink('#e6f0b0', 'print'); fillPoly(g, [...arcPts(0, 14, 4.15, 0.5, Math.PI - 0.5, 20).reverse(), [-3.75, 15.3], ...bez([-3.75, 15.3], [-1.2, 15.0], [1.2, 15.4], [3.75, 15.2], 12)].filter(([, y]) => y >= 15.0));   // слизь
    g.fillStyle = ink('#7a6a5a', 'print'); for (const [x, y] of [[-2.4, 15.7], [0.6, 15.6], [2.6, 15.8]]) circ(g, x, y, 0.14);   // пыль в слизи
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('реснички', 'cilia'), '#7a3a2a');
  }, 10, 18.8, 'sneezeM');
  return { layers: [L(A0, V.headDx, -1.3), L(A1, V.headDx, -1.12), L(A2, V.headDx, -1.0), L(A3, V.headDx, -0.88), L(A4, V.headDx, -0.74), L(A5, V.headDx, -0.6), L(A6, V.headDx, -0.5), L(A7, V.headDx, -0.38),
    L(N, V.headDx, -0.32), L(R, V.headDx, -0.2), L(M, V.mDx, -0.4), L(Rb, V.headDx, -1.42)], h: 18.8 };
}


// ---------- спинной мозг ----------
// как в учебнике: рефлекторная дуга. Слои: V позвонок сверху → C спинной мозг в разрезе с корешками: синий чувствительный нерв от руки, красный двигательный к бицепсу → A плечо → B бицепс → F предплечье с кистью (отдёргивается) → K свеча → M лупа: позвоночник сбоку
// пути общие с pc-world.js: «горячо!» бежит от пальцев в спинной мозг и сразу обратно к бицепсу — голову не спрашивают
export const SPN = (() => {
  const sens = [[-9.2, 4.5], [-6.6, 5.0], [-4.4, 6.4], [-3.2, 9.4], [-2.4, 12.5], [-1.0, 12.2]];
  const mot = [[-1.0, 10.6], [-2.2, 10.3], [-3.4, 8.2], [-4.4, 6.0], [-5.1, 5.55]];
  return { dx: 1.2, mDx: 12.0, cord: [0, 11.4], elbow: [-6.6, 4.3], bic: [-5.0, 4.9], wick: [-9.8, 2.5], sens, mot, arc: [...sens, [-0.5, 11.8], [-0.5, 10.9], ...mot] };
})();
function spine() {
  const V = SPN, SLEEVE0 = '#5b8ad6', SEN = '#4a7ad0', MOT = '#d9505a', GM = '#d9b0b0', WM = '#f6eecd';
  const V0 = piece((g, ink) => {                                                                                 // позвонок сверху
    stalk(g, ink, C.boneD, 1.2, 7.2, 0);
    g.fillStyle = ink(C.boneD); ell(g, 0, 8.6, 2.25, 1.75); fillPoly(g, tubePoly(arcPts(0, 11.4, 1.8, -0.35, Math.PI + 0.35, 24), 0.78)); for (const s of [-1, 1]) fillPoly(g, tubePoly([[s * 1.25, 9.6], [s * 1.75, 10.9]], 0.85)); fillPoly(g, tubePoly([[0, 12.9], [0, 15.1]], 0.85, 0.55));
    for (const s of [-1, 1]) fillPoly(g, tubePoly([[s * 1.5, 11.6], [s * 3.5, 12.3]], 0.72, 0.5));
    g.fillStyle = ink(C.bone); ell(g, 0, 8.6, 2.1, 1.6); fillPoly(g, tubePoly(arcPts(0, 11.4, 1.8, -0.35, Math.PI + 0.35, 24), 0.6)); for (const s of [-1, 1]) fillPoly(g, tubePoly([[s * 1.25, 9.6], [s * 1.75, 10.9]], 0.68));   // ножки дуги fillPoly(g, tubePoly([[0, 12.9], [0, 15.0]], 0.68, 0.42));   // тело позвонка, дуга, остистый отросток
    for (const s of [-1, 1]) fillPoly(g, tubePoly([[s * 1.5, 11.6], [s * 3.45, 12.3]], 0.56, 0.36));               // поперечные отростки
    g.fillStyle = ink('#f7e9d0', 'print'); ell(g, 0, 8.6, 1.3, 0.9);                                                // губчатая кость внутри
    g.fillStyle = ink(C.boneD, 'print'); for (let i = 0; i < 10; i++) circ(g, -1.0 + (i * 37 % 20) / 10, 8.1 + (i * 53 % 10) / 10, 0.08);
    g.fillStyle = ink('#3a2a2a', 'print'); ell(g, 0, 11.4, 1.55, 1.3);                                              // канал
  }, 8, 15.6, 'spineV');
  const Cc = piece((g, ink) => {                                                                                 // спинной мозг и нервы
    g.fillStyle = ink(P2.shade(SEN, -0.2)); fillPoly(g, tubePoly(V.sens, 0.4, 0.34)); g.fillStyle = ink(P2.shade(MOT, -0.2)); fillPoly(g, tubePoly(V.mot, 0.4, 0.34));
    g.fillStyle = ink(SEN); fillPoly(g, tubePoly(V.sens, 0.26, 0.22)); ell(g, -2.35, 12.45, 0.5, 0.36);          // чувствительный нерв и узелок
    g.fillStyle = ink(MOT); fillPoly(g, tubePoly(V.mot, 0.26, 0.22));                                              // двигательный нерв
    g.fillStyle = ink('#d9c89a'); ell(g, ...V.cord, 1.42, 1.17);
    g.fillStyle = ink(WM); ell(g, ...V.cord, 1.3, 1.05);                                                            // белое вещество
    g.fillStyle = ink(GM, 'print'); fillPoly(g, [[-0.15, 11.4], [-0.8, 12.25], [-0.55, 12.35], [-0.2, 11.8], [0.2, 11.8], [0.55, 12.35], [0.8, 12.25], [0.15, 11.4], [0.9, 10.75], [0.55, 10.55], [0, 11.05], [-0.55, 10.55], [-0.9, 10.75]]);   // серое вещество — «бабочка»
    g.fillStyle = ink('#8a6a6a', 'print'); circ(g, 0, 11.4, 0.08);
    g.fillStyle = ink('#f3d36a', 'print'); fillPoly(g, tubePoly([[-0.55, 11.95], [-0.5, 11.3], [-0.55, 10.8]], 0.08));   // вставочный нейрон
  }, 20, 14, 'spineC');
  const A = piece((g, ink) => {                                                                                  // плечо
    stalk(g, ink, C.skinD, 1.0, 4.4, -4.6);
    g.fillStyle = ink(C.skinD); fillPoly(g, tubePoly([[-3.2, 5.05], V.elbow], 1.45, 1.2)); circ(g, ...V.elbow, 0.75);
    g.fillStyle = ink(C.skin); fillPoly(g, tubePoly([[-3.2, 5.05], V.elbow], 1.3, 1.05)); circ(g, ...V.elbow, 0.62);
    g.fillStyle = ink(SLEEVE0); fillPoly(g, tubePoly([[-2.9, 5.1], [-3.9, 4.9]], 1.55));                             // рукав
  }, 16, 8, 'spineA');
  const B = piece((g, ink) => {                                                                                  // бицепс
    g.fillStyle = ink(C.muscleD); fillPoly(g, blob(-5.0, 5.2, 1.3, 0.48, 0.05, 2));
    g.fillStyle = ink(C.muscle); fillPoly(g, blob(-5.0, 5.2, 1.18, 0.38, 0.05, 2));
    g.fillStyle = ink(C.muscleL, 'print'); for (let x = -5.9; x < -4.1; x += 0.3) fillPoly(g, tubePoly([[x, 5.0], [x + 0.15, 5.4]], 0.04));
  }, 14, 8, 'spineB');
  const F = piece((g, ink) => {                                                                                  // предплечье и кисть
    g.fillStyle = ink(C.skinD); fillPoly(g, tubePoly([V.elbow, [-9.2, 4.1]], 1.18, 0.95)); fillPoly(g, blob(-9.75, 4.15, 0.78, 0.58, 0.08, 4));
    for (const [y, l] of [[4.55, 0.9], [4.2, 1.05], [3.85, 0.95]]) fillPoly(g, tubePoly([[-10.2, y], [-10.2 - l, y - 0.05]], 0.3, 0.26));
    g.fillStyle = ink(C.skin); fillPoly(g, tubePoly([V.elbow, [-9.2, 4.1]], 1.04, 0.82)); fillPoly(g, blob(-9.75, 4.15, 0.66, 0.47, 0.08, 4));   // пальцы над свечой
    for (const [y, l] of [[4.55, 0.9], [4.2, 1.05], [3.85, 0.95]]) fillPoly(g, tubePoly([[-10.2, y], [-10.2 - l, y - 0.05]], 0.2, 0.17));
  }, 24, 8, 'spineF');
  const K = piece((g, ink) => {                                                                                  // свеча
    stalk(g, ink, '#c9b89a', 0.6, 0.8, -9.8);
    g.fillStyle = ink('#d9cdb8'); g.beginPath(); g.roundRect(-10.35, 0.6, 1.1, 1.95, 0.2); g.fill();
    g.fillStyle = ink('#f6eee0'); g.beginPath(); g.roundRect(-10.25, 0.7, 0.9, 1.8, 0.16); g.fill();
    g.fillStyle = ink('#3a2a1a'); fillPoly(g, tubePoly([[-9.8, 2.45], [-9.8, 2.75]], 0.07));
    g.fillStyle = ink('#ff8a2a'); fillPoly(g, [...bez([-9.8, 2.6], [-10.35, 2.9], [-10.0, 3.4], [-9.8, 3.75], 8), ...bez([-9.8, 3.75], [-9.6, 3.4], [-9.25, 2.9], [-9.8, 2.6], 8).slice(1)]);   // огонь
    g.fillStyle = ink('#ffe07a', 'print'); ell(g, -9.8, 2.95, 0.15, 0.25);
  }, 22, 4.4, 'spineK');
  const M = piece((g, ink) => {                                                                                  // лупа: позвоночник сбоку
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f6ecd8'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#f3d36a', 'print'); fillPoly(g, tubePoly([[0.55, 10.0], [0.55, 18.0]], 0.55));               // спинной мозг
    g.fillStyle = ink('#f3d36a', 'print'); for (let i = 0; i < 4; i++) { const y = 11.3 + i * 1.75; fillPoly(g, tubePoly([[0.6, y + 0.4], [1.8, y + 0.1], [3.6, y - 0.4]], 0.14)); }   // нервы выходят между позвонками
    for (let i = 0; i < 5; i++) { const y = 10.4 + i * 1.75;
      g.fillStyle = ink(C.boneD, 'print'); g.beginPath(); g.roundRect(-2.6, y, 2.4, 1.25, 0.3); g.fill(); fillPoly(g, tubePoly([[1.2, y + 0.6], [2.6, y + 0.1]], 0.5, 0.3));
      g.fillStyle = ink(C.bone, 'print'); g.beginPath(); g.roundRect(-2.5, y + 0.08, 2.2, 1.09, 0.26); g.fill(); fillPoly(g, tubePoly([[1.2, y + 0.6], [2.6, y + 0.1]], 0.36, 0.2));   // позвонки
      g.fillStyle = ink(C.bone, 'print'); fillPoly(g, tubePoly([[-0.3, y + 0.62], [1.2, y + 0.62]], 0.36));
      g.fillStyle = ink('#9fc6e8', 'print'); g.beginPath(); g.roundRect(-2.45, y + 1.27, 2.1, 0.42, 0.2); g.fill(); }   // диски-подушки
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('позвонки', 'vertebrae'), '#7a3a2a');
  }, 10, 18.8, 'spineM');
  return { layers: [L(V0, V.dx, -0.8), L(Cc, V.dx, -0.6), L(A, V.dx, -0.5), L(B, V.dx, -0.38), L(F, V.dx, -0.44), L(K, V.dx, -0.55), L(M, V.mDx, -0.4)], h: 18.8 };
}


// ---------- гормоны ----------
// как в учебнике: железы внутренней секреции на фигурке. Слои: B тело с сосудами → P мозг с гипофизом → Th щитовидная железа → H сердце (бьётся чаще от адреналина) → K почки с надпочечниками → Pn поджелудочная → M лупа: гормон-ключ садится в рецептор-замок
// пути общие с pc-world.js: гормоны плывут с кровью к органам; при испуге надпочечники выпускают адреналин к сердцу
export const HORM = {
  dx: -1.2, mDx: 11.2, heart: [0.45, 10.0], adr: [0, 8.7],
  pit: [[0, 14.25], [0, 13.0], [-0.2, 11.6], [-0.9, 10.2], [-1.3, 9.0]],
  thy: [[-0.35, 12.0], [-1.6, 11.6], [-3.2, 11.4], [-4.0, 8.6], [-4.3, 6.6]],
  ins: [[[0.3, 7.1], [0.25, 6.0], [1.3, 4.8], [1.5, 1.2]], [[0.6, 7.3], [2.2, 9.4], [3.6, 11.4], [4.3, 6.6]]],
  adren: [[[-1.35, 8.75], [-0.4, 8.95], [0.2, 9.4], [0.45, 9.8]], [[1.35, 8.75], [0.6, 8.95], [0.3, 9.4], [0.45, 9.8]]],
  key: [[[-2.4, 17.4], [-1.6, 15.2], [-1.6, 13.9]], [[1.8, 17.6], [1.4, 15.4], [1.5, 13.9]]],
};
function hormones() {
  const V = HORM, SK = '#f3d8c4', SKD = '#d9b8a0';
  const B = piece((g, ink) => {                                                                                  // тело
    const limbs = [[[-2.8, 12.2], [-3.7, 9.4], [-4.3, 6.0]], [[2.8, 12.2], [3.7, 9.4], [4.3, 6.0]], [[-1.3, 5.0], [-1.5, 2.6], [-1.6, 0.0]], [[1.3, 5.0], [1.5, 2.6], [1.6, 0.0]]];
    g.fillStyle = ink(SKD); circ(g, 0, 15.0, 2.0); g.beginPath(); g.roundRect(-3.15, 4.5, 6.3, 8.45, 1.4); g.fill(); g.fillRect(-0.75, 12.4, 1.5, 1.2); for (const P of limbs) fillPoly(g, tubePoly(P, 1.35, 1.05));
    g.fillStyle = ink(SK); circ(g, 0, 15.0, 1.85); g.beginPath(); g.roundRect(-3.0, 4.65, 6.0, 8.15, 1.3); g.fill(); g.fillRect(-0.6, 12.4, 1.2, 1.2); for (const P of limbs) fillPoly(g, tubePoly(P, 1.2, 0.9));
    g.fillStyle = ink('#c9d6e0', 'print'); fillPoly(g, tubePoly([[0, 13.4], [0, 11.0]], 0.36));                    // трахея
    g.fillStyle = ink(C.art, 'print'); fillPoly(g, tubePoly([[0.25, 9.4], [0.2, 4.9], [-1.4, 3.0], [-1.55, 0.6]], 0.2)); fillPoly(g, tubePoly([[0.2, 4.9], [1.4, 3.0], [1.55, 0.6]], 0.16));   // аорта и сосуды
    fillPoly(g, tubePoly([[0.3, 10.6], [-0.4, 13.0], [-0.5, 14.4]], 0.12)); fillPoly(g, tubePoly([[0.6, 10.6], [2.4, 11.6], [3.7, 9.4], [4.2, 6.6]], 0.12)); fillPoly(g, tubePoly([[0.0, 10.4], [-2.4, 11.6], [-3.7, 9.4], [-4.2, 6.6]], 0.12));
    g.fillStyle = ink(C.vein, 'print'); fillPoly(g, tubePoly([[-0.25, 9.4], [-0.3, 4.9]], 0.18));
  }, 10, 17.2, 'hormB', (P) => P.marks('dot', { color: P2.shade(SKD, -0.2), alpha: 0.1, size: 0.04, density: 0.4 }));
  const P = piece((g, ink) => {                                                                                  // мозг и гипофиз — главная железа
    g.fillStyle = ink(C.brainD); fillPoly(g, blob(0, 15.45, 1.5, 0.95, 0.06, 7)); fillPoly(g, tubePoly([[0, 14.7], [0, 14.2]], 0.24)); circ(g, 0, 14.05, 0.36);
    g.fillStyle = ink(C.brain); fillPoly(g, blob(0, 15.45, 1.38, 0.84, 0.06, 7));
    g.fillStyle = ink('#e0703a'); fillPoly(g, tubePoly([[0, 14.7], [0, 14.2]], 0.12)); circ(g, 0, 14.05, 0.26);     // гипофиз — горошина
    g.fillStyle = ink(C.brainD, 'print'); for (const x of [-0.8, 0, 0.8]) fillPoly(g, tubePoly(quad([x - 0.2, 15.0], [x + 0.2, 15.5], [x - 0.1, 16.1], 6), 0.05));
  }, 4, 17, 'hormP');
  const Th = piece((g, ink) => {                                                                                 // щитовидная железа — бабочка
    g.fillStyle = ink('#a8455a'); for (const s of [-1, 1]) ell(g, s * 0.55, 12.35, 0.5, 0.72, s * 0.25); g.fillRect(-0.4, 12.05, 0.8, 0.35);
    g.fillStyle = ink('#d9607a'); for (const s of [-1, 1]) ell(g, s * 0.55, 12.35, 0.4, 0.62, s * 0.25); g.fillRect(-0.35, 12.12, 0.7, 0.22);
    g.fillStyle = ink('#f08aa0', 'print'); for (const s of [-1, 1]) ell(g, s * 0.5, 12.55, 0.14, 0.24);
  }, 4, 14, 'hormTh');
  const H = piece((g, ink) => {                                                                                  // сердце
    const [x, y] = V.heart, hp = [...bez([x, y - 0.85], [x - 1.2, y - 0.1], [x - 1.0, y + 0.85], [x - 0.45, y + 0.75], 10), ...bez([x - 0.45, y + 0.75], [x - 0.1, y + 0.7], [x, y + 0.4], [x, y + 0.4], 4).slice(1), ...bez([x, y + 0.4], [x + 0.1, y + 0.75], [x + 0.95, y + 0.95], [x + 1.0, y + 0.3], 6).slice(1), ...bez([x + 1.0, y + 0.3], [x + 1.0, y - 0.2], [x + 0.4, y - 0.5], [x, y - 0.85], 8).slice(1)];
    g.fillStyle = ink(C.heartD); fillPoly(g, hp.map(([a, b]) => [x + (a - x) * 1.1, y + (b - y) * 1.1]));
    g.fillStyle = ink(C.heart); fillPoly(g, hp);
    g.fillStyle = ink(C.heartL, 'print'); ell(g, x - 0.45, y + 0.35, 0.18, 0.12);
  }, 5, 12, 'hormH');
  const K = piece((g, ink) => {                                                                                  // почки с надпочечниками
    g.fillStyle = ink(C.art); fillPoly(g, tubePoly([[-1.3, 7.6], [1.3, 7.6]], 0.22));
    for (const s of [-1, 1]) { g.fillStyle = ink('#7a2a30'); fillPoly(g, blob(s * 1.4, 7.6, 0.58, 0.95, 0.06, 2)); g.fillStyle = ink('#a8404a'); fillPoly(g, blob(s * 1.4, 7.6, 0.48, 0.85, 0.06, 2));   // почки
      g.fillStyle = ink('#c98a2a'); fillPoly(g, [[s * 0.95, 8.4], [s * 1.35, 9.05], [s * 1.85, 8.35]]); g.fillStyle = ink('#f2b84a'); fillPoly(g, [[s * 1.05, 8.45], [s * 1.35, 8.9], [s * 1.75, 8.4]]); }   // надпочечники
  }, 6, 10, 'hormK');
  const Pn = piece((g, ink) => {                                                                                 // поджелудочная
    g.fillStyle = ink('#c9a070'); fillPoly(g, tubePoly(quad([-1.1, 6.95], [0.4, 6.7], [1.9, 7.35], 12), 0.6, 0.3));
    g.fillStyle = ink('#f0cf9a'); fillPoly(g, tubePoly(quad([-1.1, 6.95], [0.4, 6.7], [1.9, 7.35], 12), 0.46, 0.2));
    g.fillStyle = ink('#c9a070', 'print'); for (const x of [-0.7, -0.2, 0.3, 0.8, 1.3]) circ(g, x, 6.95 + (x > 0.5 ? 0.15 : 0), 0.09);
  }, 6, 9, 'hormPn');
  const M = piece((g, ink) => {                                                                                  // лупа: ключ и замок
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#eef4f8'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#f6d6c8', 'print'); fillPoly(g, [...arcPts(0, 14, 4.15, Math.PI + 0.15, 2 * Math.PI - 0.15, 20), ...bez([4.1, 13.4], [2.0, 13.9], [-2.0, 13.9], [-4.1, 13.4], 14)]);   // клетка
    g.fillStyle = ink('#a070c8', 'print'); ell(g, 0, 11.4, 1.0, 0.7);                                               // ядро получает «письмо»
    g.fillStyle = ink('#5a8ad6', 'print'); for (const x of [-1.6, 1.5]) { fillPoly(g, tubePoly([[x - 0.35, 13.5], [x - 0.35, 14.0]], 0.14)); fillPoly(g, tubePoly([[x + 0.35, 13.5], [x + 0.35, 14.0]], 0.14)); fillPoly(g, tubePoly([[x - 0.35, 13.5], [x + 0.35, 13.5]], 0.14)); }   // рецепторы-замки
    g.fillStyle = ink('#f2b84a', 'print'); circ(g, -1.6, 13.85, 0.28);                                              // гормон уже сел в замок
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('гормон', 'hormone'), '#7a3a2a');
  }, 10, 18.8, 'hormM');
  return { layers: [L(B, V.dx, -0.8), L(P, V.dx, -0.55), L(Th, V.dx, -0.5), L(H, V.dx, -0.5), L(K, V.dx, -0.6), L(Pn, V.dx, -0.45), L(M, V.mDx, -0.4)], h: 18.8 };
}


// ---------- равновесие: три полукружных канала на мешочке, за ними улитка ----------
const ring = (cx, cy, r, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI * 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
// ---------- равновесие ----------
// как в учебнике: вестибулярный аппарат. Слои: P человечек на одной ноге (покачивается) → L лабиринт: три полукружных канала с ампулами, преддверие, улитка → N вестибулярный нерв → M лупа: ампула с куполом и волосковыми клетками
// пути общие с pc-world.js: качнулся — жидкость в каналах течёт, купол гнётся, по нерву бегут сигналы в мозг
export const BAL = (() => {
  const ringE = (cx, cy, rx, ry, rot, n = 32) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry; return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]; });
  return {
    ringE, pDx: -8.2, lDx: 2.6, mDx: 12.4, foot: [0.2, 0.6],
    canals: [ringE(0.2, 12.2, 1.25, 2.3, -0.25), ringE(2.7, 10.6, 2.1, 1.15, 0.55), ringE(2.0, 9.1, 2.2, 0.62, 0.05)],
    nerve: [[0.6, 7.9], [1.6, 6.6], [3.4, 5.6], [5.0, 5.4]],
    mflow: [[-3.6, 15.6], [0, 16.0], [3.6, 15.6]],
  };
})();
function balance() {
  const V = BAL, BONE = '#f0e0c0', BONED = '#c9b48a', FL = '#a8d8f0';
  const P = piece((g, ink) => {                                                                                  // человечек на одной ноге
    g.fillStyle = ink('#3d4a8a'); fillPoly(g, tubePoly([V.foot, [0.1, 4.2]], 0.55, 0.6)); fillPoly(g, tubePoly([[0.2, 4.3], [1.4, 3.4], [1.0, 2.2]], 0.55, 0.45));   // ноги
    g.fillStyle = ink('#3a2a1a'); ell(g, 0.35, 0.55, 0.55, 0.22);
    g.fillStyle = ink('#e05a4a'); g.beginPath(); g.roundRect(-0.85, 4.0, 1.7, 3.6, 0.6); g.fill();                // кофта
    g.fillStyle = ink('#e05a4a'); fillPoly(g, tubePoly([[-0.6, 7.1], [-2.0, 7.5], [-3.2, 7.4]], 0.5, 0.4)); fillPoly(g, tubePoly([[0.6, 7.1], [2.0, 7.5], [3.2, 7.4]], 0.5, 0.4));   // руки в стороны
    g.fillStyle = ink(C.skin); circ(g, -3.35, 7.4, 0.3); circ(g, 3.35, 7.4, 0.3); circ(g, 0, 8.65, 1.05);
    g.fillStyle = ink(C.hair); fillPoly(g, [...arcPts(0, 8.75, 1.08, 0.2, Math.PI - 0.2, 12)]);
    g.fillStyle = ink(C.ink, 'print'); circ(g, -0.35, 8.55, 0.09); circ(g, 0.35, 8.55, 0.09); fillPoly(g, tubePoly(quad([-0.3, 8.1], [0, 7.95], [0.3, 8.1], 6), 0.05));
    g.fillStyle = ink('#f5c542', 'print'); circ(g, -0.95, 8.55, 0.2);                                                // ухо — там сидит равновесие
  }, 8, 10.2, 'balP');
  const Lb = piece((g, ink) => {                                                                                 // лабиринт
    stalk(g, ink, BONED, 0.9, 7.2, 0.4);
    g.fillStyle = ink(BONED); for (const R of V.canals) fillPoly(g, tubePoly(R, 0.62)); fillPoly(g, blob(0.7, 8.4, 1.25, 0.95, 0.1, 3));
    const sp = Array.from({ length: 40 }, (_, i) => { const a = i * 0.3, r = 1.5 - i * 0.032; return [-1.6 + Math.cos(a) * r, 7.2 + Math.sin(a) * r * 0.85]; });
    fillPoly(g, tubePoly(sp, 0.72, 0.3)); fillPoly(g, tubePoly([[-0.1, 7.6], [0.5, 8.2]], 0.7));
    g.fillStyle = ink(BONE); for (const R of V.canals) fillPoly(g, tubePoly(R, 0.46)); fillPoly(g, blob(0.7, 8.4, 1.1, 0.82, 0.1, 3)); fillPoly(g, tubePoly(sp, 0.56, 0.2)); fillPoly(g, tubePoly([[-0.1, 7.6], [0.5, 8.2]], 0.54));   // каналы, преддверие, улитка
    g.fillStyle = ink(FL, 'print'); for (const R of V.canals) fillPoly(g, tubePoly(R, 0.2));                        // жидкость внутри
    g.fillStyle = ink(BONE); for (const [x, y] of [[-0.35, 10.0], [1.0, 9.6], [-0.1, 9.1]]) circ(g, x, y, 0.45);   // ампулы
    g.fillStyle = ink('#e0a060', 'print'); for (const [x, y] of [[-0.35, 10.0], [1.0, 9.6], [-0.1, 9.1]]) ell(g, x, y, 0.2, 0.12);
    g.fillStyle = ink('#f6c0c4', 'print'); fillPoly(g, tubePoly(sp, 0.18, 0.06));
  }, 10, 15, 'balL');
  const N = piece((g, ink) => {                                                                                  // вестибулярный нерв — в мозг
    g.fillStyle = ink(C.nerveD); fillPoly(g, tubePoly(V.nerve, 0.5, 0.42));
    g.fillStyle = ink(C.nerve); fillPoly(g, tubePoly(V.nerve, 0.34, 0.28));
    for (const [x, y] of [[0.0, 9.4], [0.9, 9.3]]) { g.fillStyle = ink(C.nerveD); fillPoly(g, tubePoly([[x, y], [0.7, 8.0], [0.6, 7.9]], 0.22)); g.fillStyle = ink(C.nerve); fillPoly(g, tubePoly([[x, y], [0.7, 8.0], [0.6, 7.9]], 0.12)); }
  }, 12, 12, 'balN');
  const M = piece((g, ink) => {                                                                                  // лупа: ампула
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink(FL); circ(g, 0, 14, 4.2);                                                                      // жидкость
    g.fillStyle = ink('#e8b090', 'print'); fillPoly(g, [...arcPts(0, 14, 4.15, Math.PI + 0.35, 2 * Math.PI - 0.35, 16), ...bez([3.9, 12.6], [2.0, 13.4], [-2.0, 13.4], [-3.9, 12.6], 12)]);   // гребешок
    g.fillStyle = ink('#f3d36a', 'print'); for (let x = -1.6; x <= 1.6; x += 0.8) { ell(g, x, 12.9, 0.3, 0.42); fillPoly(g, tubePoly([[x, 13.2], [x + 0.15, 14.6]], 0.05)); fillPoly(g, tubePoly([[x + 0.12, 13.2], [x + 0.3, 14.4]], 0.04)); }   // волосковые клетки
    g.fillStyle = ink('#fff4d8', 'print'); fillPoly(g, [...bez([-2.3, 13.3], [-2.4, 17.2], [2.6, 17.4], [2.3, 13.3], 16)]);   // купол — гнётся, когда течёт жидкость
    g.fillStyle = ink('#e6d4a8', 'print'); fillPoly(g, tubePoly(bez([-2.3, 13.3], [-2.4, 17.2], [2.6, 17.4], [2.3, 13.3], 16), 0.08));
    g.fillStyle = ink('#f3d36a', 'print'); for (let x = -1.6; x <= 1.6; x += 0.8) fillPoly(g, tubePoly([[x + 0.1, 13.4], [x + 0.4, 15.0]], 0.04));
    g.fillStyle = ink(C.nerve, 'print'); fillPoly(g, tubePoly([[0, 12.4], [0.4, 10.4]], 0.25));
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('канал', 'canal'), '#7a3a2a');
  }, 10, 18.8, 'balM');
  return { layers: [L(P, V.pDx, -0.4), L(Lb, V.lDx, -0.6), L(N, V.lDx, -0.45), L(M, V.mDx, -0.4)], h: 18.8 };
}


// ---------- миндалины ----------
// как у врача: открытый рот, «А-а-а». Слои: A лицо и тёмное горло → B нёбо с дужками → TL, TR миндалины с ямками (опухают, когда воюют) → U язычок (качается) → G язык с нижними зубами → Lu верхняя губа и зубы → Ll нижняя губа → S шпатель прижимает язык → M лупа: миндалина в разрезе
// пути общие с pc-world.js: микробы с воздухом и едой летят к миндалинам и застревают в ямках
export const TONS = {
  dx: -2.6, mDx: 12.2, uv: [0, 10.45], tl: [-2.55, 7.7], tr: [2.55, 7.7], spat: [5.6, 2.4],
  germs: [[[0.2, 9.4], [-1.2, 8.6], [-2.3, 7.9]], [[-0.2, 9.2], [1.3, 8.5], [2.3, 7.8]], [[0.6, 9.8], [-0.8, 9.0], [-2.6, 8.2]]],
  mgerms: [[[-3.6, 17.6], [-1.3, 16.2], [-1.1, 14.2]], [[3.4, 17.6], [1.5, 16.3], [1.2, 14.4]]],
};
function tonsils() {
  const V = TONS, SK = C.skin, SD = C.skinD, DARK = '#3a1214', PAL = '#e88a96', PALD = '#c86a78', TON = '#e2707e', FOL0 = '#d68aac';
  const mouth = (rx, ry, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [Math.cos(a) * rx, 8.6 + Math.sin(a) * ry]; });
  const A = piece((g, ink) => {                                                                                  // лицо, открытый рот
    stalk(g, ink, SD, 1.8, 2.2, 0);
    g.fillStyle = ink(SD); fillPoly(g, blob(0, 8.6, 6.75, 6.9, 0.03, 5));
    g.fillStyle = ink(SK); fillPoly(g, blob(0, 8.6, 6.6, 6.75, 0.03, 5));
    g.fillStyle = ink('#f0a09a', 'print'); ell(g, -5.0, 9.4, 0.9, 0.6); ell(g, 5.0, 9.4, 0.9, 0.6);                  // щёки
    g.fillStyle = ink(SD, 'print'); fillPoly(g, tubePoly(quad([-0.9, 13.3], [0, 12.85], [0.9, 13.3], 8), 0.18)); for (const s of [-1, 1]) ell(g, s * 0.45, 13.2, 0.2, 0.12);   // нос
    g.fillStyle = ink(C.ink, 'print'); for (const s of [-1, 1]) fillPoly(g, tubePoly(quad([s * 3.4, 14.0], [s * 2.6, 14.5], [s * 1.8, 14.0], 8), 0.16));   // глаза зажмурены: «А-а-а!»
    g.fillStyle = ink(DARK); fillPoly(g, mouth(4.2, 3.6, 0, Math.PI * 2, 48));                                       // горло
    g.fillStyle = ink('#b8505a', 'print'); fillPoly(g, blob(0, 8.6, 1.9, 2.1, 0.06, 4));                               // задняя стенка горла
    g.fillStyle = ink('#d06a74', 'print'); for (const [x, y] of [[-0.8, 9.4], [0.7, 8.6], [-0.3, 7.8], [0.9, 9.8], [-1.0, 8.3]]) circ(g, x, y, 0.2);
  }, 14.6, 15.8, 'tonsA', (P) => P.marks('dot', { color: P2.shade(SD, -0.2), alpha: 0.12, size: 0.04, density: 0.4 }));
  const B = piece((g, ink) => {                                                                                  // нёбо и дужки
    const arch = (k) => [...bez([-3.9 * k, 6.4], [-3.0 * k, 10.0], [-1.3 * k, 10.9], [0, 10.75], 14), ...bez([0, 10.75], [1.3 * k, 10.9], [3.0 * k, 10.0], [3.9 * k, 6.4], 14).slice(1)];
    g.fillStyle = ink(PALD); fillPoly(g, [...mouth(4.25, 3.65, 0, Math.PI, 30), ...arch(1).slice().reverse().map(([x, y]) => [x * 1.02, y - 0.12])]);
    g.fillStyle = ink(PAL); fillPoly(g, [...mouth(4.15, 3.55, 0.05, Math.PI - 0.05, 30), ...arch(1).slice().reverse()]);   // мягкое нёбо, передняя дужка
    g.fillStyle = ink(PALD, 'print'); fillPoly(g, tubePoly(arch(0.62).filter(([, y]) => y > 6.8), 0.16));            // задняя дужка
    g.fillStyle = ink('#f3b0b8', 'print'); fillPoly(g, tubePoly(mouth(3.7, 3.1, 0.6, Math.PI - 0.6, 16), 0.12));
  }, 9.4, 13, 'tonsB');
  const ton = (s) => piece((g, ink) => {                                                                         // миндалина
    const [x, y] = s < 0 ? V.tl : V.tr;
    g.fillStyle = ink(P2.shade(TON, -0.25)); fillPoly(g, blob(x, y, 0.98, 1.42, 0.08, 5, s));
    g.fillStyle = ink(TON); fillPoly(g, blob(x, y, 0.85, 1.3, 0.08, 5, s));
    g.fillStyle = ink('#f39aa6', 'print'); ell(g, x - s * 0.2, y + 0.4, 0.3, 0.5);
    g.fillStyle = ink('#8a2a3a', 'print'); for (const [dx, dy, a] of [[-0.2, 0.7, 0.3], [0.25, 0.2, -0.4], [-0.3, -0.3, 0.6], [0.2, -0.8, -0.2], [0.0, -0.05, 0.1]]) ell(g, x + dx * s, y + dy, 0.17, 0.07, a * s);   // ямки-крипты
  }, 9, 11, s < 0 ? 'tonsTL' : 'tonsTR');
  const U = piece((g, ink) => {                                                                                  // язычок
    const P = [...bez([-0.5, 10.6], [-0.55, 9.7], [-0.45, 9.1], [0, 9.0], 10), ...bez([0, 9.0], [0.45, 9.1], [0.55, 9.7], [0.5, 10.6], 10).slice(1)];
    g.fillStyle = ink(PALD); fillPoly(g, P.map(([x, y]) => [x * 1.2, 10.6 + (y - 10.6) * 1.06]));
    g.fillStyle = ink(PAL); fillPoly(g, P);
    g.fillStyle = ink('#f3b0b8', 'print'); ell(g, -0.12, 9.6, 0.12, 0.3);
  }, 3, 12, 'tonsU');
  const G = piece((g, ink) => {                                                                                  // язык и нижние зубы
    const P = [[-4.0, 6.6], ...bez([-4.0, 6.6], [-2.8, 7.8], [2.8, 7.8], [4.0, 6.6], 20).slice(1), ...mouth(4.15, 3.55, -0.2, -Math.PI + 0.2, 24)];
    g.fillStyle = ink(P2.shade(C.tongue, -0.22)); fillPoly(g, P.map(([x, y]) => [x * 1.02, 6.4 + (y - 6.4) * 1.04]));
    g.fillStyle = ink(C.tongue); fillPoly(g, P);
    g.fillStyle = ink(P2.shade(C.tongue, -0.22), 'print'); fillPoly(g, tubePoly([[0, 7.0], [0, 5.6]], 0.1, 0.06));
    g.fillStyle = ink(C.tongueL, 'print'); for (let i = 0; i < 26; i++) { const x = -3.2 + (i * 37 % 64) / 10, y = 5.6 + (i * 53 % 17) / 10; if (y < 7.1 - Math.abs(x) * 0.25) circ(g, x, y, 0.07); }
    g.fillStyle = ink(P2.shade(C.tooth, -0.12)); for (let i = 0; i < 10; i++) { const a = -Math.PI + 0.6 + i * (Math.PI - 1.2) / 9, x = Math.cos(a) * 3.55, y = 8.6 + Math.sin(a) * 3.0; g.beginPath(); g.roundRect(x - 0.4, y - 0.2, 0.8, 0.7, 0.16); g.fill(); }
    g.fillStyle = ink(C.tooth); for (let i = 0; i < 10; i++) { const a = -Math.PI + 0.6 + i * (Math.PI - 1.2) / 9, x = Math.cos(a) * 3.55, y = 8.6 + Math.sin(a) * 3.0; g.beginPath(); g.roundRect(x - 0.34, y - 0.12, 0.68, 0.58, 0.14); g.fill(); }
  }, 9.6, 9, 'tonsG');
  const Lu = piece((g, ink) => {                                                                                 // верхняя губа и зубы
    g.fillStyle = ink(P2.shade(C.tooth, -0.12)); for (let i = 0; i < 10; i++) { const a = 0.6 + i * (Math.PI - 1.2) / 9, x = Math.cos(a) * 3.6, y = 8.6 + Math.sin(a) * 3.1; g.beginPath(); g.roundRect(x - 0.41, y - 0.62, 0.82, 0.92, 0.17); g.fill(); }
    g.fillStyle = ink(C.tooth); for (let i = 0; i < 10; i++) { const a = 0.6 + i * (Math.PI - 1.2) / 9, x = Math.cos(a) * 3.6, y = 8.6 + Math.sin(a) * 3.1; g.beginPath(); g.roundRect(x - 0.35, y - 0.55, 0.7, 0.82, 0.15); g.fill(); }
    g.fillStyle = ink(P2.shade(C.lip, -0.2)); fillPoly(g, [...mouth(4.75, 4.1, -0.12, Math.PI + 0.12, 30), ...mouth(3.95, 3.3, Math.PI + 0.12, -0.12, 30)]);
    g.fillStyle = ink(C.lip); fillPoly(g, [...mouth(4.6, 3.95, -0.1, Math.PI + 0.1, 30), ...mouth(4.05, 3.4, Math.PI + 0.1, -0.1, 30)]);   // верхняя губа
    g.fillStyle = ink(P2.shade(C.lip, 0.3), 'print'); fillPoly(g, tubePoly(mouth(4.35, 3.7, 1.1, 2.0, 10), 0.08));
  }, 10, 13.4, 'tonsLu');
  const Ll = piece((g, ink) => {                                                                                 // нижняя губа
    g.fillStyle = ink(P2.shade(C.lip, -0.2)); fillPoly(g, [...mouth(4.75, 4.1, Math.PI + 0.12, 2 * Math.PI - 0.12, 30), ...mouth(3.95, 3.3, 2 * Math.PI - 0.12, Math.PI + 0.12, 30)]);
    g.fillStyle = ink(C.lip); fillPoly(g, [...mouth(4.6, 3.95, Math.PI + 0.1, 2 * Math.PI - 0.1, 30), ...mouth(4.05, 3.4, 2 * Math.PI - 0.1, Math.PI + 0.1, 30)]);
    g.fillStyle = ink(P2.shade(C.lip, 0.3), 'print'); fillPoly(g, tubePoly(mouth(4.35, 3.7, 4.2, 5.2, 10), 0.08));
  }, 10, 9, 'tonsLl');
  const S = piece((g, ink) => {                                                                                  // шпатель врача
    g.fillStyle = ink('#c9a46a'); fillPoly(g, tubePoly([V.spat, [0.4, 6.3]], 0.95, 0.9)); circ(g, 0.4, 6.3, 0.45);
    g.fillStyle = ink('#ead2a0'); fillPoly(g, tubePoly([V.spat, [0.45, 6.25]], 0.75, 0.7)); circ(g, 0.45, 6.25, 0.36);
    g.fillStyle = ink('#c9a46a', 'print'); for (const k of [0.3, 0.55]) fillPoly(g, tubePoly([[V.spat[0] - k * 4, V.spat[1] + k * 3.6], [V.spat[0] - k * 4 - 0.8, V.spat[1] + k * 3.6 + 0.72]], 0.04));
  }, 12.4, 8, 'tonsS');
  const M = piece((g, ink) => {                                                                                  // лупа: миндалина в разрезе
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#fbe7dc'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#f2b0b8', 'print'); fillPoly(g, [...arcPts(0, 14, 4.15, Math.PI + 0.1, 2 * Math.PI - 0.1, 24), ...bez([4.0, 13.6], [2.0, 16.0], [-2.0, 16.0], [-4.0, 13.6], 16)]);   // ткань миндалины
    g.fillStyle = ink(TON, 'print'); for (const x of [-1.1, 1.2]) fillPoly(g, tubePoly([[x, 15.15], [x * 1.05, 14.1], [x * 0.9, 12.7]], 0.6, 0.25));   // крипты — глубокие ямки
    g.fillStyle = ink('#fbe7dc', 'print'); for (const x of [-1.1, 1.2]) fillPoly(g, tubePoly([[x, 15.2], [x * 1.05, 14.1], [x * 0.9, 12.8]], 0.3, 0.08));
    for (const [x, y] of [[-2.6, 13.4], [0.0, 12.6], [2.7, 13.3], [-2.3, 11.6], [2.2, 11.5], [0.1, 10.9]]) { g.fillStyle = ink(FOL0, 'print'); circ(g, x, y, 0.7); g.fillStyle = ink('#f6dde8', 'print'); circ(g, x + 0.05, y + 0.05, 0.34); }   // фолликулы с лимфоцитами
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('миндалина', 'tonsil'), '#7a3a2a');
  }, 10, 18.8, 'tonsM');
  return { layers: [L(A, V.dx, -1.0), L(B, V.dx, -0.85), L(ton(-1), V.dx, -0.75), L(ton(1), V.dx, -0.75), L(U, V.dx, -0.7), L(G, V.dx, -0.6), L(Lu, V.dx, -0.45), L(Ll, V.dx, -0.45), L(S, V.dx, -0.3), L(M, V.mDx, -0.4)], h: 18.8 };
}


// ---------- температура ----------
// как в учебнике: термостат тела. Слои: B мозг с гипоталамусом и нервами к коже → H кожа, когда жарко (сосуд расширен, пот) → C кожа, когда холодно (мурашки, сосуд сужен) → S мышца дрожит → G градусник → Q ртутный столбик (растёт при жаре)
// пути общие с pc-world.js: гипоталамус шлёт сигналы в кожу; жарко — пот выходит и уносит тепло; холодно — тепло держится внутри
export const TEMP = {
  dx: -0.6, bulb: [0, 1.9], musc: [8.2, 2.3],
  nerveL: [[-0.2, 10.9], [-2.4, 10.2], [-4.6, 9.2], [-6.4, 8.7]], nerveR: [[0.5, 10.9], [2.6, 10.2], [4.8, 9.2], [6.6, 8.7]],
  sweat: [[-7.3, 3.7], [-7.2, 5.6], [-7.4, 7.4], [-7.2, 8.5], [-7.3, 9.8], [-7.0, 11.2]],
  heat: [[[-9.6, 8.4], [-9.8, 10.2], [-9.4, 11.6]], [[-5.2, 8.4], [-5.0, 10.0], [-5.4, 11.4]]],
  cold: [[[9.6, 12.2], [9.4, 10.6], [9.2, 9.0]], [[5.4, 12.0], [5.6, 10.4], [5.4, 9.0]]],
};
function temp() {
  const V = TEMP, NV = C.nerve, NVD = C.nerveD;
  const blockHot = [-11.0, 1.4, 7.4], blockCold = [3.6, 1.4, 7.4];
  const top = (x, x0) => 8.5 + 0.12 * Math.sin((x - x0) * 1.6);
  const B = piece((g, ink) => {                                                                                  // мозг: термостат тела
    stalk(g, ink, C.brainD, 0.9, 11.0, 0);
    g.fillStyle = ink(NVD); fillPoly(g, tubePoly(V.nerveL, 0.4, 0.3)); fillPoly(g, tubePoly(V.nerveR, 0.4, 0.3));
    g.fillStyle = ink(NV); fillPoly(g, tubePoly(V.nerveL, 0.26, 0.18)); fillPoly(g, tubePoly(V.nerveR, 0.26, 0.18));   // нервы в кожу
    g.fillStyle = ink(C.brainD); fillPoly(g, blob(0, 12.9, 3.35, 2.35, 0.05, 7));
    g.fillStyle = ink(C.brain); fillPoly(g, blob(0, 12.9, 3.2, 2.2, 0.05, 7));
    g.fillStyle = ink(C.brainD, 'print'); for (const P of [[[-2.4, 12.2], [-1.6, 13.4], [-2.2, 14.4]], [[-0.8, 11.6], [0, 13.0], [-0.6, 14.8]], [[0.9, 11.8], [1.6, 13.2], [1.0, 14.7]], [[2.2, 12.2], [2.8, 13.2], [2.2, 14.2]]]) fillPoly(g, tubePoly(quad(...P, 10), 0.08));
    g.fillStyle = ink('#ff8a4a', 'print'); circ(g, 0.15, 11.25, 0.55); g.fillStyle = ink('#ffd2a0', 'print'); circ(g, 0.15, 11.25, 0.26);   // гипоталамус
  }, 15, 15.4, 'tempB');
  const skin = (x0, hot) => piece((g, ink) => {                                                                // кусочек кожи в разрезе
    const [xa, yb, w] = hot ? blockHot : blockCold, xb = xa + w, band = (f0, f1) => { const A = [], Bb = []; for (let i = 0; i <= 20; i++) { const x = xa + i * w / 20; A.push([x, f0(x)]); Bb.push([x, f1(x)]); } return [...A, ...Bb.reverse()]; };
    const T = (x) => top(x, xa);
    stalk(g, ink, C.skinD, 1.0, 1.6, xa + w / 2);
    g.fillStyle = ink(hot ? C.fat : C.muscle); fillPoly(g, band(() => yb, () => 3.3));                              // жар: жир; холод: мышца
    g.fillStyle = ink(hot ? '#f39a86' : '#eab0a0'); fillPoly(g, band(() => 3.2, (x) => T(x) - 0.9));                // дерма
    g.fillStyle = ink(hot ? '#f6b4a0' : '#f3dcd2'); fillPoly(g, band((x) => T(x) - 0.95, T));                        // эпидермис: красный / бледный
    if (hot) {
      g.fillStyle = ink(C.art, 'print'); fillPoly(g, tubePoly([[xa, 5.4], [xb, 5.4]], 0.95)); for (const x of [xa + 1.6, xa + 4.6]) fillPoly(g, tubePoly([[x, 5.6], [x + 0.2, 7.3], [x + 0.6, 7.35], [x + 0.8, 5.6]], 0.3));   // сосуд расширен — тепло уходит
      g.fillStyle = ink('#6fa8d6', 'print'); fillPoly(g, blob(-7.3, 3.7, 0.75, 0.48, 0.25, 5)); fillPoly(g, tubePoly(V.sweat.slice(0, 4), 0.26, 0.2));   // потовая железа
      g.fillStyle = ink('#9fd3ec', 'print'); fillPoly(g, [...bez([-7.2, 8.45], [-7.7, 8.9], [-7.4, 9.4], [-7.2, 9.6], 6), ...bez([-7.2, 9.6], [-7.0, 9.4], [-6.7, 8.9], [-7.2, 8.45], 6).slice(1)]);   // капля пота
      g.fillStyle = ink('#ffc23a'); circ(g, xa + 0.6, 9.6, 1.25); g.fillStyle = ink('#ffe07a', 'print'); circ(g, xa + 0.6, 9.6, 0.85);   // солнце
      g.fillStyle = ink('#ffc23a'); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; fillPoly(g, tubePoly([[xa + 0.6 + Math.cos(a) * 1.05, 9.6 + Math.sin(a) * 1.05], [xa + 0.6 + Math.cos(a) * 1.9, 9.6 + Math.sin(a) * 1.9]], 0.22)); }
    } else {
      g.fillStyle = ink(C.art, 'print'); fillPoly(g, tubePoly([[xa, 5.4], [xb, 5.4]], 0.28));                       // сосуд сужен — тепло бережём
      g.fillStyle = ink(C.muscleL, 'print'); for (let x = xa + 0.4; x < xb; x += 0.55) fillPoly(g, tubePoly([[x, 1.6], [x + 0.2, 3.1]], 0.06));
      for (const x of [xa + 1.8, xa + 4.6]) { g.fillStyle = ink('#f3dcd2'); circ(g, x, T(x), 0.42); g.fillStyle = ink(C.hair); fillPoly(g, tubePoly([[x, T(x) - 1.6], [x + 0.05, T(x) + 1.3]], 0.13)); g.fillStyle = ink(C.muscle, 'print'); fillPoly(g, tubePoly([[x + 0.1, T(x) - 1.3], [x + 1.0, T(x) - 0.6]], 0.12)); }   // мурашки: волоски встали
      g.fillStyle = ink('#bfe3ff'); const sx = xb - 0.6, sy = 9.6; for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; fillPoly(g, tubePoly([[sx - Math.cos(a) * 1.5, sy - Math.sin(a) * 1.5], [sx + Math.cos(a) * 1.5, sy + Math.sin(a) * 1.5]], 0.26)); }   // снежинка
      g.fillStyle = ink('#ffffff', 'print'); circ(g, sx, sy, 0.3);
    }
  }, 24, 12, hot ? 'tempH' : 'tempC');
  const S = piece((g, ink) => {                                                                                  // дрожащая мышца под холодной кожей
    g.fillStyle = ink(C.muscleD); fillPoly(g, tubePoly([[4.0, 2.3], [10.6, 2.3]], 1.4, 1.4));
    g.fillStyle = ink(C.muscle); fillPoly(g, tubePoly([[4.0, 2.3], [10.6, 2.3]], 1.2, 1.2));
    g.fillStyle = ink(C.muscleL, 'print'); for (let x = 4.4; x < 10.4; x += 0.5) fillPoly(g, tubePoly([[x, 1.85], [x + 0.25, 2.75]], 0.06));
  }, 24, 5, 'tempS');
  const G = piece((g, ink) => {                                                                                  // градусник
    g.fillStyle = ink('#9fb8c6'); g.beginPath(); g.roundRect(-0.58, 1.6, 1.16, 7.4, 0.58); g.fill(); circ(g, ...V.bulb, 0.95);
    g.fillStyle = ink('#e6f2f7'); g.beginPath(); g.roundRect(-0.45, 1.7, 0.9, 7.2, 0.45); g.fill(); circ(g, ...V.bulb, 0.82);
    g.fillStyle = ink('#5a6a78', 'print'); for (let i = 0; i <= 12; i++) { const y = 3.2 + i * 0.45; fillPoly(g, tubePoly([[0.18, y], [i % 2 ? 0.35 : 0.45, y]], 0.04)); }
    g.fillStyle = ink('#e05040', 'print'); fillPoly(g, tubePoly([[0.1, 5.0], [0.45, 5.0]], 0.08));                     // отметка 36,6
    tag(g, ink, -2.2, 5.0, '36,6°', '#7a3a2a');
  }, 10, 9.6, 'tempG');
  const Q = piece((g, ink) => {                                                                                  // ртутный столбик
    g.fillStyle = ink('#c8323c'); circ(g, ...V.bulb, 0.62); g.beginPath(); g.roundRect(-0.16, 1.9, 0.32, 3.1, 0.12); g.fill();
    g.fillStyle = ink('#f08a8a', 'print'); circ(g, -0.18, 2.1, 0.18);
  }, 3, 6, 'tempQ');
  return { layers: [L(B, V.dx, -0.9), L(skin(-7, true), V.dx, -0.7), L(skin(7, false), V.dx, -0.7), L(S, V.dx, -0.55), L(G, V.dx, -0.35), L(Q, V.dx, -0.25)], h: 15.4 };
}


// ---------- голос ----------
// как в учебнике: голова сбоку в разрезе (та же, что у носа, но лицом направо) → X гортань крупно: хрящевая коробочка с кадыком и связками (дрожит, когда поём) → N ноты изо рта → M лупа: гортань сверху → L и R голосовые связки (раскрываются на вдохе, смыкаются и дрожат, когда поём)
// пути общие с pc-world.js: воздух из трахеи через гортань и рот наружу, когда поём, и обратно на вдохе
export const VOX = (() => {
  const m = (P) => P.map(([x, y]) => [-x, y]);                                           // голова нарисована лицом налево, тут она зеркальная
  return {
    headDx: -5.6, notesDx: 2.2, mDx: 11.6, mouth: [-2.3, 6.2], front: [0, 16.6], lar: [1.2, 2.6],
    air: m([[-1.05, 0.3], [-1.0, 2.0], [-1.1, 3.4], [-0.4, 4.35], [0.9, 5.0], [1.1, 6.6], [0.4, 7.25], [-1.2, 7.55], [-3.0, 7.55], [-4.6, 6.9], [-5.6, 6.25], [-7.0, 6.2]]),
  };
})();
function voice() {
  const V = VOX, CART = C.cart, CARTD = P2.shade(C.cart, -0.25);
  const { A0, A1, A2, A3, A4, A5, A6, A7 } = headCut('voice', true);
  const X = piece((g, ink) => {                                                                                  // гортань: хрящевая коробочка
    const box = [[2.25, 3.85], [0.45, 3.95], [0.3, 2.6], [0.45, 1.7], [1.8, 1.65], [2.3, 2.3]];
    g.save(); g.translate(1.2, 2.3); g.scale(1.35, 1.35); g.translate(-1.2, -2.3);                                   // крупнее, чем в жизни: главная на этой странице
    g.fillStyle = ink(CARTD); fillPoly(g, box.map(([x, y]) => [1.3 + (x - 1.3) * 1.1, 2.8 + (y - 2.8) * 1.08])); fillPoly(g, tubePoly([[1.05, 1.8], [1.05, 0.75]], 1.12));
    g.fillStyle = ink(CART); fillPoly(g, box); fillPoly(g, tubePoly([[1.05, 1.8], [1.05, 0.75]], 0.94));              // щитовидный хрящ и трахея
    g.fillStyle = ink(P2.shade(CART, 0.22), 'print'); ell(g, 2.15, 3.55, 0.22, 0.34);                                // кадык
    g.fillStyle = ink(CARTD, 'print'); for (let y = 0.6; y < 1.6; y += 0.36) fillPoly(g, tubePoly([[0.62, y], [1.48, y]], 0.1));   // кольца трахеи
    g.fillStyle = ink('#e57a84', 'print'); fillPoly(g, tubePoly([[1.15, 1.75], [1.2, 3.9]], 0.62));                 // просвет гортани
    g.fillStyle = ink('#ffffff', 'print'); fillPoly(g, tubePoly([[0.55, 3.0], [1.85, 2.92]], 0.2));                 // голосовые связки
    g.fillStyle = ink('#f6c0c4', 'print'); fillPoly(g, tubePoly([[0.6, 3.38], [1.8, 3.32]], 0.12));                  // ложные связки
    g.restore(); tag(g, ink, 4.5, 1.0, T('гортань', 'larynx'), '#7a3a2a');
  }, 16, 5, 'voiceX');
  const N = piece((g, ink) => {                                                                                  // ноты: «А-а-а!»
    const wave = Array.from({ length: 30 }, (_, i) => { const u = i / 29; return [V.mouth[0] + u * 5.4, V.mouth[1] + u * 3.0 + Math.sin(u * 14) * 0.35]; });
    g.fillStyle = ink('#7f9ad6'); fillPoly(g, tubePoly(wave, 0.22, 0.32));
    for (const [x, y] of [0.3, 0.62, 0.92].map((u) => wave[Math.round(u * 29)])) {                               // ноты сидят на волне
      g.fillStyle = ink('#3d4a8a'); ell(g, x, y, 0.5, 0.38, -0.4); tube(g, [[x + 0.42, y + 0.1], [x + 0.42, y + 1.55]], 0.14);
      fillPoly(g, tubePoly(quad([x + 0.42, y + 1.55], [x + 0.95, y + 1.25], [x + 0.85, y + 0.75], 6), 0.14, 0.08));
    }
  }, 8.6, 12.4, 'voiceN');
  const M = piece((g, ink) => {                                                                                  // лупа: гортань сверху
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f2b6b8'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink(C.cart, 'print'); fillPoly(g, tubePoly(arcPts(0, 14, 3.4, 0, Math.PI * 2, 40), 0.7));          // хрящевое кольцо
    g.fillStyle = ink('#4a1a1e', 'print'); fillPoly(g, [[0, 16.9], [-2.0, 11.0], [2.0, 11.0]]);                    // щель, куда идёт воздух
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('связки', 'vocal cords'), '#7a3a2a');
  }, 10, 18.8, 'voiceM');
  const cord = (s) => piece((g, ink) => {                                                                        // голосовая связка (нарисована сомкнутой)
    g.fillStyle = ink('#e3a0a4'); fillPoly(g, tubePoly([[s * 0.1, 16.7], [s * 0.42, 11.0]], 0.5, 0.95)); circ(g, s * 0.55, 10.8, 0.6);
    g.fillStyle = ink('#fbf1ea'); fillPoly(g, tubePoly([[s * 0.06, 16.6], [s * 0.26, 11.1]], 0.26, 0.5));
    g.fillStyle = ink('#f6d0c8', 'print'); circ(g, s * 0.55, 10.8, 0.35);
  }, 4, 17.6, s < 0 ? 'voiceL' : 'voiceR');
  return { layers: [L(A0, V.headDx, -1.3), L(A1, V.headDx, -1.12), L(A2, V.headDx, -1.0), L(A3, V.headDx, -0.88), L(A4, V.headDx, -0.74), L(A5, V.headDx, -0.6), L(A6, V.headDx, -0.5), L(A7, V.headDx, -0.38),
    L(X, V.headDx, -0.26), L(N, V.notesDx, -0.4), L(M, V.mDx, -0.5), L(cord(-1), V.mDx, -0.3), L(cord(1), V.mDx, -0.3)], h: 18.8 };
}

// ---------- ногти ----------
// как в учебнике: кончик пальца в продольном разрезе. Слои: A палец (кожа, кость, сухожилия, подушечка, сосуды) → B ногтевое ложе и корень → N ногтевая пластина → F кожная складка с кутикулой → P пилочка → M лупа: ноготь сверху с лункой
// пути общие с pc-world.js: ноготь рождается в корне и ползёт к краю, кровь бежит по сосуду, пилочка стачивает край — летит пыль
export const NAIL = {
  dx: -3.2, mDx: 11.6, handle: [9.2, 13.4],
  plate: [[-2.4, 9.25], [-0.4, 9.5], [2.0, 9.6], [4.5, 9.55], [5.6, 9.3], [5.85, 9.05]],
  blood: [[-7.6, 5.55], [-2.0, 5.45], [2.4, 5.3], [3.9, 6.1], [3.4, 7.0], [1.6, 6.7]],
  dust: [[[5.9, 9.0], [6.4, 6.6], [6.7, 4.2]], [[5.8, 9.1], [5.5, 6.8], [5.9, 4.4]]],
};
function nails() {
  const V = NAIL, SK = C.skin, SD = C.skinD, INN = '#f0b8a8', PLATE = '#f7d9d2', EDGE = '#fbf3ea';
  const skin = [[-7.6, 4.3], [2.0, 4.3], ...bez([2.0, 4.3], [4.6, 4.2], [5.6, 6.2], [5.4, 8.9], 14).slice(1), [5.0, 9.15], [-0.3, 9.3], [-0.3, 9.85], [-0.8, 10.25], [-3.4, 10.3], [-7.6, 9.9]];
  const A = piece((g, ink) => {                                                                                  // палец в разрезе
    stalk(g, ink, SD, 1.4, 4.4, -4.0);
    g.fillStyle = ink(SD); fillPoly(g, skin.map(([x, y]) => [-1 + (x + 1) * 1.02, 7.2 + (y - 7.2) * 1.04]));
    g.fillStyle = ink(SK); fillPoly(g, skin);
    g.fillStyle = ink(INN, 'print'); fillPoly(g, skin.map(([x, y]) => [-1.2 + (x + 1.2) * 0.95, 7.2 + (y - 7.2) * 0.86]));   // под кожей — мягкая ткань
    g.fillStyle = ink(C.fat, 'print'); for (const [x, y, r] of [[-0.4, 5.3, 0.55], [0.8, 5.0, 0.5], [2.0, 5.2, 0.55], [3.1, 5.6, 0.5], [3.9, 6.6, 0.45], [1.4, 6.0, 0.4], [-1.6, 5.2, 0.45]]) circ(g, x, y, r);   // жировая подушечка
    g.fillStyle = ink(P2.shade(SD, -0.15), 'print'); for (let i = 0; i < 9; i++) { const x = -2.2 + i * 0.6; fillPoly(g, tubePoly(arcPts(x, 4.42, 0.22, Math.PI, 2 * Math.PI, 6), 0.08)); }   // узор пальца снизу
    g.fillStyle = ink(C.tendon, 'print'); fillPoly(g, tubePoly([[-7.6, 8.95], [-4.2, 8.85], [-2.5, 8.45]], 0.36, 0.26));   // сухожилия: разгибает и сгибает палец
    fillPoly(g, tubePoly([[-7.6, 5.15], [-3.6, 5.3], [-1.5, 5.85]], 0.36, 0.26));
    g.fillStyle = ink(C.boneD, 'print'); ell(g, -4.95, 7.2, 1.6, 1.42); fillPoly(g, [...bez([-2.75, 8.6], [0.0, 8.45], [3.4, 8.55], [3.9, 7.8], 12), ...bez([3.9, 7.8], [4.3, 6.9], [3.2, 6.7], [2.2, 6.95], 8).slice(1), ...bez([2.2, 6.95], [0.4, 6.7], [-1.4, 6.3], [-2.8, 5.95], 10).slice(1)]);
    g.fillStyle = ink(C.bone, 'print'); ell(g, -4.95, 7.2, 1.45, 1.28); fillPoly(g, [...bez([-2.6, 8.45], [0.0, 8.3], [3.3, 8.4], [3.75, 7.8], 12), ...bez([3.75, 7.8], [4.1, 7.0], [3.2, 6.85], [2.2, 7.1], 8).slice(1), ...bez([2.2, 7.1], [0.4, 6.85], [-1.4, 6.45], [-2.65, 6.1], 10).slice(1)]);   // кость кончика пальца
    g.fillStyle = ink('#e9b9a0', 'print'); fillPoly(g, tubePoly([[-3.2, 6.1], [-3.2, 8.4]], 0.26));                  // сустав
    g.fillStyle = ink('#f7e9d0', 'print'); ell(g, 0.2, 7.45, 1.6, 0.32); ell(g, -4.95, 7.2, 0.8, 0.5);             // костный мозг
    g.fillStyle = ink(C.art, 'print'); fillPoly(g, tubePoly(V.blood, 0.18));                                        // сосуд
  }, 15.8, 10.8, 'nailsA', (P) => P.marks('dot', { color: P2.shade(SD, -0.2), alpha: 0.12, size: 0.04, density: 0.4 }));
  const B = piece((g, ink) => {                                                                                  // ногтевое ложе и корень
    g.fillStyle = ink('#e88a8e'); fillPoly(g, tubePoly([[-0.4, 8.92], [2.0, 9.0], [4.95, 8.95]], 0.6));          // ложе: ноготь лежит на нём
    g.fillStyle = ink('#f6d0c6'); fillPoly(g, tubePoly([[-2.65, 8.85], [-1.5, 8.95], [-0.2, 9.05]], 0.62, 0.42));  // корень — тут рождается ноготь
    g.fillStyle = ink('#d9707a', 'print'); for (let x = 0.2; x < 4.8; x += 0.45) fillPoly(g, tubePoly([[x, 8.88], [x + 0.1, 9.18]], 0.05));   // капилляры — от них ноготь розовый
    g.fillStyle = ink('#e8b4a8', 'print'); for (const x of [-2.3, -1.8, -1.3, -0.8]) circ(g, x, 8.9, 0.1);
  }, 11, 10, 'nailsB');
  const N = piece((g, ink) => {                                                                                  // ногтевая пластина
    g.fillStyle = ink(P2.shade(PLATE, -0.25)); fillPoly(g, tubePoly(V.plate, 0.56, 0.46));
    g.fillStyle = ink(PLATE); fillPoly(g, tubePoly(V.plate, 0.42, 0.34));
    g.fillStyle = ink(EDGE, 'print'); fillPoly(g, tubePoly(V.plate.slice(3), 0.3, 0.26).filter(([x]) => x > 4.95));   // свободный край — белый
    fillPoly(g, tubePoly([[4.95, 9.55], [5.6, 9.3], [5.85, 9.05]], 0.3, 0.26));
    g.fillStyle = ink('#fff8f2', 'print'); fillPoly(g, tubePoly([[-0.35, 9.53], [0.6, 9.58]], 0.24));                 // лунка
    g.fillStyle = ink('#ffffff', 'print'); fillPoly(g, tubePoly([[1.0, 9.68], [3.4, 9.68]], 0.06));
  }, 13, 10.4, 'nailsN');
  const F = piece((g, ink) => {                                                                                  // складка кожи над корнем и кутикула
    const fold = [[-3.7, 10.38], [-0.8, 10.32], [-0.25, 9.95], [-0.2, 9.66], [-0.9, 9.62], [-2.6, 9.58], [-3.7, 9.62]];
    g.fillStyle = ink(SD); fillPoly(g, fold.map(([x, y]) => [-2 + (x + 2) * 1.04, 9.95 + (y - 9.95) * 1.2]));
    g.fillStyle = ink(SK); fillPoly(g, fold);
    g.fillStyle = ink('#f3e2d6', 'print'); fillPoly(g, tubePoly([[-0.3, 9.66], [0.35, 9.66]], 0.12, 0.06));            // кутикула
  }, 9, 11, 'nailsF');
  const P = piece((g, ink) => {                                                                                  // пилочка
    const a = [5.6, 8.85], b = V.handle;
    g.fillStyle = ink('#8f6fb8'); fillPoly(g, tubePoly([a, b], 0.8, 0.9));
    g.fillStyle = ink('#c9a7e8'); fillPoly(g, tubePoly([a, [7.9, 11.6]], 0.62, 0.66));
    g.fillStyle = ink('#a989cc', 'print'); for (let i = 0; i < 9; i++) { const t = 0.08 + i * 0.1, x = a[0] + (7.9 - a[0]) * t, y = a[1] + (11.6 - a[1]) * t; circ(g, x, y, 0.07); circ(g, x + 0.14, y - 0.1, 0.05); }
    g.fillStyle = ink('#6f4f98', 'print'); fillPoly(g, tubePoly([[8.0, 11.75], [9.05, 13.2]], 0.3));
  }, 20, 14, 'nailsP');
  const M = piece((g, ink) => {                                                                                  // лупа: ноготь сверху
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f3e6da'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink(SD, 'print'); g.beginPath(); g.roundRect(-2.75, 9.8, 5.5, 8.4, [0, 0, 2.6, 2.6]); g.fill();
    g.fillStyle = ink(SK, 'print'); g.beginPath(); g.roundRect(-2.6, 9.8, 5.2, 8.25, [0, 0, 2.5, 2.5]); g.fill();   // палец сверху
    g.fillStyle = ink(SD, 'print'); for (const y of [10.5, 10.9]) fillPoly(g, tubePoly(quad([-1.4, y], [0, y - 0.25], [1.4, y], 8), 0.05));   // морщинки сустава
    g.fillStyle = ink('#eaa8a4', 'print'); g.beginPath(); g.roundRect(-1.95, 12.1, 3.9, 5.6, [1.3, 1.3, 1.7, 1.7]); g.fill();   // ноготь
    g.fillStyle = ink(EDGE, 'print'); g.beginPath(); g.roundRect(-1.95, 16.9, 3.9, 0.95, [0, 0, 1.7, 1.7]); g.fill();   // свободный край
    g.fillStyle = ink('#fff4ee', 'print'); fillPoly(g, [...arcPts(0, 12.1, 1.4, 0, Math.PI, 16).map(([x, y]) => [x, 12.1 + (y - 12.1) * 0.7]), [-1.4, 12.1]]);   // лунка
    g.fillStyle = ink(SD, 'print'); fillPoly(g, tubePoly(quad([-1.95, 12.15], [0, 11.75], [1.95, 12.15], 12), 0.12));   // кутикула
    for (const s of [-1, 1]) fillPoly(g, tubePoly([[s * 2.0, 12.3], [s * 2.0, 16.8]], 0.08));                        // боковые валики
    g.fillStyle = ink('#ffffff', 'print'); ell(g, -0.8, 15.0, 0.22, 0.9);
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('лунка', 'lunula'), '#7a3a2a');
  }, 10, 18.8, 'nailsM');
  return { layers: [L(A, V.dx, -0.8), L(B, V.dx, -0.62), L(N, V.dx, -0.5), L(F, V.dx, -0.4), L(P, V.dx, -0.3), L(M, V.mDx, -0.4)], h: 18.8 };
}

// ---------- волосы ----------
// как в учебнике: кожа в разрезе с волосяным фолликулом. Слои: A кожа (эпидермис, дерма, жир, сосуды, ещё два волоска) → F фолликул (луковица, сосочек, сальная железа) → R мышца, поднимающая волос → S волос над кожей → U линейка «+1 см» (за месяц) → M лупа: волос с чешуйками
// пути общие с pc-world.js: кровь приносит в сосочек еду, новые клетки толкают волос вверх, сало смазывает волос; на холоде мышца сжимается и волос встаёт — «мурашки»
export const HAIR = (() => {
  const top = (x) => 10.0 + 0.15 * Math.sin(1.3 * x);
  const exit = [1.0, top(1.0)], bulb = [-1.4, 3.9];
  return {
    top, exit, bulb, dx: -2.8, rulerDx: 6.0, mDx: 12.6, musTop: [-3.2, 8.75],
    blood: [[-6.4, 2.9], [-2.4, 2.9], [-1.9, 3.15], [-1.6, 3.6], [-1.25, 3.6], [-0.95, 3.15], [-0.4, 2.9], [6.4, 2.9]],
    grow: [[-1.4, 3.9], [-0.55, 6.4], [0.25, 8.8], [1.0, 10.0], [2.0, 12.4], [3.2, 14.6], [4.4, 16.3]],
    sebum: [[-1.55, 7.55], [-0.55, 7.75], [0.4, 9.2], [1.0, 10.0], [1.4, 10.9]],
    cold: [[-6.6, 11.6], [-3.0, 11.2], [0.0, 11.6], [3.0, 11.2], [6.6, 11.5]],
    scales: Array.from({ length: 7 }, (_, i) => 11.2 + i * 0.95),
  };
})();
function hair() {
  const V = HAIR, top = V.top, W = 13.4, EPI = C.skinL, DER = '#f0a58f', HC = C.hair;
  const band = (y0f, y1f) => { const n = 30, A = [], B = []; for (let i = 0; i <= n; i++) { const x = -W / 2 + i * W / n; A.push([x, y0f(x)]); B.push([x, y1f(x)]); } return [...A, ...B.reverse()]; };
  const ax = (u) => [V.bulb[0] + (V.exit[0] - V.bulb[0]) * u, V.bulb[1] + (V.exit[1] - V.bulb[1]) * u];   // ось фолликула
  const A = piece((g, ink) => {                                                                                  // кожа в разрезе
    stalk(g, ink, C.skinD, 1.4, 1.6, 0);
    g.fillStyle = ink(C.fat); fillPoly(g, band(() => 1.5, () => 4.5));                                              // жир
    g.fillStyle = ink(C.fatD, 'print'); for (let i = 0; i < 11; i++) { g.beginPath(); g.arc(-6.1 + i * 1.22, 2.3 + (i % 2) * 1.2, 0.55, 0, 7); g.fill(); }
    g.fillStyle = ink(DER); fillPoly(g, band(() => 4.4, (x) => top(x) - 1.05));                                     // дерма
    g.fillStyle = ink(P2.shade(DER, -0.08), 'print'); for (let i = 0; i < 16; i++) { const x = -6.2 + (i * 37 % 124) / 10, y = 5.0 + (i * 53 % 34) / 10; fillPoly(g, tubePoly(quad([x, y], [x + 0.5, y + 0.25], [x + 1.0, y], 6), 0.05)); }   // волокна
    g.fillStyle = ink(EPI); fillPoly(g, band((x) => top(x) - 1.1, top));                                           // эпидермис
    g.fillStyle = ink(C.skinD, 'print'); fillPoly(g, band((x) => top(x) - 1.15, (x) => top(x) - 0.95));
    g.fillStyle = ink(P2.shade(EPI, -0.1), 'print'); for (let x = -6.4; x < 6.5; x += 0.6) circ(g, x, top(x) - 0.65, 0.12);
    g.fillStyle = ink(C.art, 'print'); fillPoly(g, tubePoly([[-6.7, 2.95], [6.7, 2.95]], 0.3));                       // артерия и вена
    g.fillStyle = ink(C.vein, 'print'); fillPoly(g, tubePoly([[-6.7, 2.4], [6.7, 2.4]], 0.3));
    g.fillStyle = ink(C.art, 'print'); for (const x of [-5.0, 3.4, 5.6]) fillPoly(g, tubePoly([[x, 3.0], [x + 0.2, top(x) - 1.3], [x + 0.5, top(x) - 1.25], [x + 0.6, 2.95]], 0.1));
    for (const [x0, h] of [[-5.4, 3.2], [4.4, 3.6]]) { g.fillStyle = ink('#e8b090', 'print'); fillPoly(g, tubePoly([[x0, top(x0) - h], [x0 + 0.9, top(x0 + 0.9)]], 0.5, 0.36)); ell(g, x0, top(x0) - h, 0.4, 0.45);   // ещё волоски: их на голове около 100 тысяч
      g.fillStyle = ink(HC, 'print'); fillPoly(g, tubePoly([[x0, top(x0) - h], [x0 + 0.9, top(x0 + 0.9)], [x0 + 1.5, top(x0 + 0.9) + 1.4]], 0.15)); }
    g.fillStyle = ink('#6fa8d6', 'print'); fillPoly(g, blob(2.8, 4.2, 0.7, 0.45, 0.25, 5)); fillPoly(g, tubePoly([[2.8, 4.5], [3.0, 6.4], [2.7, 8.2], [2.9, top(2.9)]], 0.22, 0.18));   // потовая железа
  }, W + 0.4, 11, 'hairA', (P) => P.marks('dot', { color: P2.shade(C.skinD, -0.2), alpha: 0.12, size: 0.04, density: 0.4 }));
  const F = piece((g, ink) => {                                                                                  // фолликул: «мешочек», в котором растёт волос
    const path = [ax(0.08), ax(0.5), ax(1)];
    g.fillStyle = ink('#c98a68'); fillPoly(g, tubePoly(path, 1.62, 1.12)); ell(g, ...V.bulb, 1.02, 0.98);
    g.fillStyle = ink('#f3d3c0'); fillPoly(g, tubePoly(path, 1.42, 0.95));                                        // корневое влагалище
    g.fillStyle = ink('#e8b090'); ell(g, ...V.bulb, 0.88, 0.85);                                                    // луковица — живая часть волоса
    g.fillStyle = ink('#e0707a', 'print'); fillPoly(g, [...bez([-2.0, 3.25], [-1.85, 4.3], [-0.95, 4.3], [-0.8, 3.25], 12)]);   // сосочек: сюда кровь приносит еду
    g.fillStyle = ink(C.art, 'print'); fillPoly(g, tubePoly([[-1.65, 3.25], [-1.55, 3.95], [-1.25, 3.95], [-1.15, 3.25]], 0.07));
    g.fillStyle = ink(HC, 'print'); fillPoly(g, tubePoly([ax(0.12), ax(0.5), ax(1)], 0.5, 0.42));                   // волос внутри
    g.fillStyle = ink(P2.shade(HC, 0.25), 'print'); fillPoly(g, tubePoly([ax(0.14), ax(1)], 0.1));
    g.fillStyle = ink('#f3d36a'); for (const [x, y, r] of [[-1.85, 7.5, 0.42], [-2.3, 7.05, 0.38], [-1.75, 6.75, 0.36], [-2.35, 7.75, 0.3]]) circ(g, x, y, r);   // сальная железа
    fillPoly(g, tubePoly([[-1.8, 7.5], [-0.6, 7.8]], 0.3));
    g.fillStyle = ink('#d9b53a', 'print'); for (const [x, y] of [[-1.85, 7.5], [-2.3, 7.05], [-1.75, 6.75]]) circ(g, x, y, 0.1);
  }, 9, 11, 'hairF');
  const R = piece((g, ink) => {                                                                                  // мышца, поднимающая волос
    g.fillStyle = ink(C.muscle); fillPoly(g, tubePoly([[-0.75, 6.0], [-2.0, 7.0], V.musTop], 0.3, 0.2));
    g.fillStyle = ink(C.muscleL); fillPoly(g, tubePoly([[-0.75, 6.0], [-2.0, 7.0], V.musTop], 0.2, 0.12));
    g.fillStyle = ink('#f0a0a4', 'print'); fillPoly(g, tubePoly([[-0.9, 6.1], [-2.0, 6.98], [-3.0, 8.6]], 0.04));
  }, 8, 10, 'hairR');
  const S = piece((g, ink) => {                                                                                  // волос над кожей
    const sh = bez(V.exit, [2.2, 12.8], [3.0, 14.4], [4.5, 16.4], 20);
    g.fillStyle = ink(P2.shade(HC, -0.15)); fillPoly(g, tubePoly(sh, 0.54, 0.36));
    g.fillStyle = ink(HC); fillPoly(g, tubePoly(sh, 0.42, 0.26));
    g.fillStyle = ink(P2.shade(HC, 0.3), 'print'); fillPoly(g, tubePoly(sh.slice(2, 18).map(([x, y]) => [x - 0.08, y + 0.03]), 0.07));
    g.fillStyle = ink('#f0c8b0'); ell(g, V.exit[0] + 0.05, V.exit[1] + 0.12, 0.62, 0.22);                          // бугорок кожи у волоса
  }, 11, 17.2, 'hairS');
  const U = piece((g, ink) => {                                                                                  // линейка: волос растёт на 1 см в месяц
    stalk(g, ink, '#c9a46a', 0.8, 1.0, 0);
    g.fillStyle = ink('#c9a46a'); g.beginPath(); g.roundRect(-0.75, 0.8, 1.5, 9.6, 0.25); g.fill();
    g.fillStyle = ink('#f1d9a0'); g.beginPath(); g.roundRect(-0.62, 0.92, 1.24, 9.36, 0.2); g.fill();
    g.fillStyle = ink('#5a3a24', 'print'); for (let i = 0; i <= 18; i++) fillPoly(g, tubePoly([[-0.62, 1.4 + i * 0.47], [i % 2 ? -0.3 : 0.0, 1.4 + i * 0.47]], 0.05));
    tag(g, ink, 0, 11.2, T('+1 см', '+1 cm'), '#7a3a2a');
  }, 7.6, 12.6, 'hairU');
  const M = piece((g, ink) => {                                                                                  // лупа: волос под микроскопом
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#eef4f8'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#8a5a34', 'print'); fillPoly(g, tubePoly([[0.4, 9.9], [-0.4, 18.1]], 2.3));                // волос — толстая трубка
    g.fillStyle = ink('#b07a4a', 'print'); fillPoly(g, tubePoly([[0.4, 9.9], [-0.4, 18.1]], 1.7));                  // кора
    g.fillStyle = ink('#5a3a24', 'print'); fillPoly(g, tubePoly([[0.4, 9.9], [-0.4, 18.1]], 0.45));                 // сердцевина
    g.fillStyle = ink('#c9905c', 'print'); for (const y of V.scales) { const x = 0.4 - (y - 9.9) * 0.1; fillPoly(g, tubePoly(quad([x - 1.15, y - 0.2], [x, y + 0.35], [x + 1.15, y - 0.2], 10), 0.14)); }   // чешуйки кутикулы, как черепица
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('кератин', 'keratin'), '#7a3a2a');
  }, 10, 18.8, 'hairM');
  return { layers: [L(A, V.dx, -0.8), L(F, V.dx, -0.6), L(R, V.dx, -0.45), L(S, V.dx, -0.3), L(U, V.rulerDx, -0.5), L(M, V.mDx, -0.4)], h: 18.8 };
}


// ---------- клетки ----------
// как в учебнике: клетка в разрезе. Слои: Cm оболочка и цитоплазма → Er шероховатая сеть с рибосомами → Nu ядро с ядрышком → Go комплекс Гольджи → Mi1/Mi2 митохондрии → D1/D2 деление: из одной клетки две → Dt подпись → M лупа: митохондрия в разрезе
// пути общие с pc-world.js: митохондрии отдают энергию-искорки, от Гольджи к оболочке плывут пузырьки
export const CELL = {
  dx: 0.4, dDx: -10.4, mDx: 13.2, mito: [[-3.3, 7.6, 0.5], [2.9, 12.3, -0.4]],
  spark: [[[-3.3, 7.6], [-4.3, 6.4]], [[-3.3, 7.6], [-2.2, 6.2]], [[2.9, 12.3], [3.6, 13.6]], [[2.9, 12.3], [1.6, 13.4]]],
  ves: [[[2.9, 6.6], [3.7, 5.8], [4.3, 5.4]], [[3.3, 7.3], [4.4, 7.0], [5.0, 7.2]]],
  mATP: [[[1.2, 14.2], [2.6, 15.4], [3.6, 16.6]], [[0.4, 13.4], [1.8, 12.0], [3.2, 11.0]], [[-1.0, 14.6], [-2.4, 15.8], [-3.4, 16.6]]],
};
function cells() {
  const V = CELL, MEM = '#c98aa0', CYT = '#fbe2ea', NUD = '#6a4a9a', NUC = '#b89ad8', ER = '#e07aa0', GO = '#f0b040', GOD = '#c08820', MID = '#c05030', MIC = '#f08a5a';
  const memb = Array.from({ length: 64 }, (_, i) => { const a = i / 64 * Math.PI * 2; return [Math.cos(a) * (5.6 + 0.25 * Math.sin(a * 3 + 0.6)), 9.6 + Math.sin(a) * (4.6 + 0.2 * Math.cos(a * 4))]; });
  const Cm = piece((g, ink) => {                                                                                 // оболочка и цитоплазма
    stalk(g, ink, '#a06a80', 1.0, 5.2, 0);
    g.fillStyle = ink(MEM); fillPoly(g, memb.map(([x, y]) => [x * 1.035, 9.6 + (y - 9.6) * 1.04]));
    g.fillStyle = ink(CYT); fillPoly(g, memb);
    g.fillStyle = ink('#f6ccd8', 'print'); fillPoly(g, tubePoly([...memb, memb[0]].map(([x, y]) => [x * 0.985, 9.6 + (y - 9.6) * 0.985]), 0.09));   // двойной слой оболочки
    g.fillStyle = ink('#a05a7a', 'print'); for (let i = 0; i < 46; i++) { const a = i * 2.39, r = 1.3 + (i * 37 % 40) / 10; circ(g, Math.cos(a) * r * 1.15, 9.6 + Math.sin(a) * r * 0.92, 0.07); }   // свободные рибосомы
    g.fillStyle = ink('#a8c860', 'print'); for (const [x, y] of [[-1.6, 6.2], [0.8, 6.0], [-4.2, 10.6]]) circ(g, x, y, 0.34);   // лизосомы
    g.fillStyle = ink('#7a9a40', 'print'); for (const [x, y] of [[-1.6, 6.2], [0.8, 6.0], [-4.2, 10.6]]) circ(g, x - 0.08, y + 0.06, 0.1);
    g.fillStyle = ink(MEM, 'print'); for (const [x, y] of [[-0.4, 7.2], [-0.15, 7.0]]) fillPoly(g, tubePoly([[x - 0.25, y], [x + 0.25, y + 0.1]], 0.09));   // центриоли
  }, 12.4, 14.6, 'cellsCm');
  const Er = piece((g, ink) => {                                                                                 // шероховатая сеть
    const arcs = [2.55, 3.0, 3.45].map((r) => arcPts(-0.6, 10.0, r, -1.0, 1.35, 18));
    g.fillStyle = ink(P2.shade(ER, -0.2)); for (const A of arcs) fillPoly(g, tubePoly(A, 0.26)); fillPoly(g, tubePoly([arcs[0][9], arcs[2][9]], 0.22)); fillPoly(g, tubePoly([arcs[0][2], arcs[2][2]], 0.22));
    g.fillStyle = ink(ER); for (const A of arcs) fillPoly(g, tubePoly(A, 0.16)); fillPoly(g, tubePoly([arcs[0][9], arcs[2][9]], 0.12)); fillPoly(g, tubePoly([arcs[0][2], arcs[2][2]], 0.12));
    g.fillStyle = ink('#7a2a5a', 'print'); for (const A of arcs) for (let i = 0; i < A.length; i += 2) { const [x, y] = A[i]; circ(g, x + 0.12 * Math.cos(i), y + 0.12 * Math.sin(i), 0.06); }   // рибосомы на сети
  }, 12.4, 14.6, 'cellsEr');
  const Nu = piece((g, ink) => {                                                                                 // ядро
    g.fillStyle = ink(NUD); circ(g, -0.6, 10.0, 2.05);
    g.fillStyle = ink(NUC); circ(g, -0.6, 10.0, 1.88);
    g.fillStyle = ink('#d8c4ee', 'print'); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; circ(g, -0.6 + Math.cos(a) * 1.96, 10.0 + Math.sin(a) * 1.96, 0.08); }   // поры
    g.fillStyle = ink('#8a6ab8', 'print'); for (let i = 0; i < 7; i++) { const a = i * 0.9, r = 0.6 + (i % 3) * 0.35; fillPoly(g, tubePoly(quad([-0.6 + Math.cos(a) * r, 10 + Math.sin(a) * r], [-0.6 + Math.cos(a + 0.4) * (r + 0.3), 10 + Math.sin(a + 0.4) * (r + 0.3)], [-0.6 + Math.cos(a + 0.8) * r, 10 + Math.sin(a + 0.8) * r], 6), 0.05)); }   // хроматин — нити ДНК
    g.fillStyle = ink('#4a2a7a', 'print'); circ(g, -0.25, 10.35, 0.58);                                              // ядрышко
  }, 12.4, 14.6, 'cellsNu');
  const Go = piece((g, ink) => {                                                                                 // комплекс Гольджи
    const sacs = [1.2, 1.5, 1.8, 2.1].map((r, i) => arcPts(1.4, 8.6, r, -1.55 + i * 0.05, -0.45 - i * 0.04, 12));
    g.fillStyle = ink(GOD); for (const A of sacs) fillPoly(g, tubePoly(A, 0.3, 0.2));
    g.fillStyle = ink(GO); for (const A of sacs) fillPoly(g, tubePoly(A, 0.2, 0.12));
    g.fillStyle = ink(GOD); circ(g, 2.95, 6.75, 0.26); g.fillStyle = ink(GO); circ(g, 2.95, 6.75, 0.18);
  }, 12.4, 14.6, 'cellsGo');
  const mito = (x, y, a, name) => piece((g, ink) => {                                                            // митохондрия — электростанция
    g.translate(x, y); g.rotate(a);
    g.fillStyle = ink(MID); ell(g, 0, 0, 1.15, 0.55);
    g.fillStyle = ink(MIC); ell(g, 0, 0, 1.02, 0.44);
    g.fillStyle = ink(MID, 'print'); const z = []; for (let i = 0; i <= 8; i++) z.push([-0.85 + i * 0.21, i % 2 ? 0.3 : -0.3]); fillPoly(g, tubePoly(z, 0.06));   // кристы
  }, 12.4, 14.6, name);
  const Mi1 = mito(...V.mito[0], 'cellsMi1'), Mi2 = mito(...V.mito[1], 'cellsMi2');
  const daughter = (name) => piece((g, ink) => {                                                                 // дочерняя клетка
    stalk(g, ink, '#a06a80', 0.6, 5.5, 0);
    g.fillStyle = ink(MEM); circ(g, 0, 7.2, 1.75); g.fillStyle = ink(CYT); circ(g, 0, 7.2, 1.6);
    g.fillStyle = ink(NUD); circ(g, 0, 7.3, 0.7); g.fillStyle = ink(NUC); circ(g, 0, 7.3, 0.6);
    g.fillStyle = ink('#4a2a7a', 'print'); circ(g, 0.1, 7.4, 0.2);
    g.fillStyle = ink(MID, 'print'); ell(g, -0.9, 6.5, 0.3, 0.14); ell(g, 0.8, 8.0, 0.3, 0.14);
  }, 4, 9.2, name);
  const D1 = daughter('cellsD1'), D2 = daughter('cellsD2');
  const Dt = piece((g, ink) => { stalk(g, ink, '#a06a80', 0.6, 3.0, 0); tag(g, ink, 0, 3.4, T('деление', 'division'), '#7a3a5a'); }, 10, 4.4, 'cellsDt');
  const M = piece((g, ink) => {                                                                                  // лупа: митохондрия в разрезе
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink(CYT); circ(g, 0, 14, 4.2);
    g.fillStyle = ink(MID, 'print'); ell(g, 0, 14, 3.5, 2.0); g.fillStyle = ink('#ffd0b0', 'print'); ell(g, 0, 14, 3.25, 1.78);   // наружная оболочка
    g.fillStyle = ink(MIC, 'print'); ell(g, 0, 14, 3.0, 1.55);                                                          // матрикс
    const z = []; for (let i = 0; i <= 12; i++) { const x = -2.6 + i * 0.43; z.push([x, 14 + (i % 2 ? 1 : -1) * 1.25 * Math.sqrt(Math.max(0, 1 - (x / 3.0) ** 2))]); }
    g.fillStyle = ink('#9a3018', 'print'); fillPoly(g, tubePoly(z, 0.2));                                                  // кристы — складки внутренней оболочки
    g.fillStyle = ink('#fff4c8', 'print'); for (let i = 0; i < 14; i++) circ(g, -2.4 + (i * 41 % 48) / 10, 13.2 + (i * 29 % 16) / 10, 0.07);
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('митохондрия', 'mitochondrion'), '#7a3a2a');
  }, 12, 18.8, 'cellsM');
  return { layers: [L(Cm, V.dx, -0.9), L(Er, V.dx, -0.78), L(Nu, V.dx, -0.7), L(Go, V.dx, -0.74), L(Mi1, V.dx, -0.66), L(Mi2, V.dx, -0.66), L(D1, V.dDx, -0.5), L(D2, V.dDx, -0.48), L(Dt, V.dDx, -0.3), L(M, V.mDx, -0.4)], h: 18.8 };
}


// ---------- ДНК ----------
// как в учебнике: от хромосомы к двойной спирали. Слои: Xm/Xd хромосомы от мамы и от папы → Th нить ДНК разматывается из хромосомы → Hx двойная спираль: два остова и ступеньки-пары А–Т, Г–Ц → M лупа: пары букв
// пути общие с pc-world.js: по нити бегут искорки к спирали, по остову спирали — «чтение» инструкции
export const DNA = (() => {
  const y0 = 3.2, y1 = 16.4, R = 1.8, turn = 6.6, ph = (y) => (y - y0) * Math.PI * 2 / turn;
  const strand = (s) => Array.from({ length: 81 }, (_, i) => { const y = y0 + (y1 - y0) * i / 80; return [s * R * Math.sin(ph(y)), y]; });
  const thread = Array.from({ length: 33 }, (_, i) => { const u = i / 32, x = -6.2 + 5.6 * u; return [x, 9.7 + 0.5 * Math.sin(u * Math.PI * 7) * (1 - u * 0.6) + 0.4 * u]; });
  return { y0, y1, R, ph, A: strand(1), B: strand(-1), thread, hDx: 0.8, xm: -11.0, xd: -6.6, mDx: 11.4, seq: 'АТГЦЦГТААТГЦГАТЦГТАГЦА' };
})();
function dna() {
  const V = DNA, SA = '#e08a3a', SB = '#7a5ad0', BC = { 'А': '#e0504a', 'Т': '#f2c23a', 'Г': '#4ab070', 'Ц': '#4a8ae0' }, PAIR = { 'А': 'Т', 'Т': 'А', 'Г': 'Ц', 'Ц': 'Г' };
  const chromo = (col, colD, name, lab) => piece((g, ink) => {                                                    // хромосома
    stalk(g, ink, colD, 0.6, 6.9, 0);
    const arms = [[[-1.0, 9.6], [-0.55, 8.2], [-0.28, 6.9], [-0.6, 5.4], [-1.0, 4.3]], [[1.0, 9.6], [0.55, 8.2], [0.28, 6.9], [0.6, 5.4], [1.0, 4.3]]];
    g.fillStyle = ink(colD); for (const P of arms) fillPoly(g, tubePoly(P, 0.86)); circ(g, 0, 6.9, 0.5);
    g.fillStyle = ink(col); for (const P of arms) fillPoly(g, tubePoly(P, 0.7)); circ(g, 0, 6.9, 0.36);
    g.fillStyle = ink(colD, 'print'); for (const P of arms) for (const u of [0.1, 0.22, 0.3, 0.62, 0.75, 0.88]) { const i = Math.min(3, Math.floor(u * 4)), k = u * 4 - i, x = P[i][0] + (P[i + 1][0] - P[i][0]) * k, y = P[i][1] + (P[i + 1][1] - P[i][1]) * k; fillPoly(g, tubePoly([[x - 0.32, y], [x + 0.32, y]], 0.09)); }   // полоски-гены
    tag(g, ink, 0, 2.6, lab, colD);
  }, 4.6, 10.4, name);
  const Xm = chromo('#f09ac0', '#b04a78', 'dnaXm', T('мама', 'mom')), Xd = chromo('#8ab8f0', '#2a5aa8', 'dnaXd', T('папа', 'dad'));
  const Th = piece((g, ink) => {                                                                                 // нить разматывается
    g.fillStyle = ink('#9a6ab8'); fillPoly(g, tubePoly(V.thread, 0.24, 0.16));
    g.fillStyle = ink('#c9a0e0'); fillPoly(g, tubePoly(V.thread, 0.13, 0.08));
  }, 14, 12, 'dnaTh');
  const Hx = piece((g, ink) => {                                                                                 // двойная спираль
    stalk(g, ink, '#8a6a4a', 0.7, V.y0 + 0.1, 0);
    const seg = (P, front) => { const out = []; let cur = [], prev = null; for (const p of P) { const f = Math.cos(V.ph(p[1])) * (P === V.A ? 1 : -1) >= 0; if (f === front) { if (!cur.length && prev) cur.push(prev); cur.push(p); } else if (cur.length) { cur.push(p); out.push(cur); cur = []; } prev = p; } if (cur.length) out.push(cur); return out.filter((c) => c.length > 1); };
    for (const [P, c] of [[V.A, SA], [V.B, SB]]) { g.fillStyle = ink(P2.shade(c, -0.35)); for (const S of seg(P, false)) fillPoly(g, tubePoly(S, 0.34)); }   // задние витки
    [...V.seq].forEach((b, i) => { const y = V.y0 + 0.35 + i * 0.58; if (y > V.y1 - 0.3) return; const xa = V.R * Math.sin(V.ph(y)), xb = -xa, xm = (xa + xb) / 2;
      g.fillStyle = ink(P2.shade(BC[b], -0.25)); fillPoly(g, tubePoly([[xa, y], [xm, y]], 0.3)); g.fillStyle = ink(P2.shade(BC[PAIR[b]], -0.25)); fillPoly(g, tubePoly([[xm, y], [xb, y]], 0.3));
      g.fillStyle = ink(BC[b]); fillPoly(g, tubePoly([[xa, y], [xm, y]], 0.2)); g.fillStyle = ink(BC[PAIR[b]]); fillPoly(g, tubePoly([[xm, y], [xb, y]], 0.2)); });   // ступеньки-пары
    for (const [P, c] of [[V.A, SA], [V.B, SB]]) { const S = seg(P, true); g.fillStyle = ink(P2.shade(c, -0.2)); for (const s of S) fillPoly(g, tubePoly(s, 0.42)); g.fillStyle = ink(c); for (const s of S) fillPoly(g, tubePoly(s, 0.3)); }   // передние витки
  }, 5.4, 17, 'dnaHx');
  const M = piece((g, ink) => {                                                                                  // лупа: пары букв
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f4f0fa'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink(SA, 'print'); fillPoly(g, tubePoly([[-2.9, 10.4], [-2.9, 17.6]], 0.42)); g.fillStyle = ink(SB, 'print'); fillPoly(g, tubePoly([[2.9, 10.4], [2.9, 17.6]], 0.42));   // остовы
    const lab = { 'А': 'A', 'Т': 'T', 'Г': 'G', 'Ц': 'C' };
    ['А', 'Г', 'Т', 'Ц'].forEach((b, i) => { const y = 16.4 - i * 1.6, c = PAIR[b];
      g.fillStyle = ink(BC[b], 'print'); g.beginPath(); g.roundRect(-2.75, y - 0.5, 2.7, 1.0, 0.3); g.fill(); g.fillStyle = ink(BC[c], 'print'); g.beginPath(); g.roundRect(0.05, y - 0.5, 2.7, 1.0, 0.3); g.fill();
      g.fillStyle = ink('#ffffff', 'print'); for (const x of [-0.1, 0.1]) circ(g, x, y, 0.08);
      for (const [x, ch] of [[-1.45, b], [1.45, c]]) { g.save(); g.translate(x, y); g.scale(1, -1); g.font = '900 0.95px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#ffffff', 'print'); g.fillText(T(ch, lab[ch]), 0, 0.34); g.restore(); } });
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('пары букв', 'letter pairs'), '#7a3a2a');
  }, 11, 18.8, 'dnaM');
  return { layers: [L(Xm, V.xm, -0.5), L(Xd, V.xd, -0.55), L(Th, V.hDx, -0.62), L(Hx, V.hDx, -0.7), L(M, V.mDx, -0.4)], h: 18.8 };
}


// ---------- рост ----------
// как в учебнике: кривая роста и зоны роста в кости. Слои: Bn бедренная кость с зонами роста → Rw ростомер → Kd ребёнок у ростомера (вытягивается) → Gc доска «рост по годам» → M лупа: зона роста, столбики хрящевых клеток
// пути общие с pc-world.js: огонёк идёт по кривой роста от 0 до 18 лет, ребёнок и кость растут вместе с ним
export const GRW = (() => {
  const data = [[0, 50], [1, 75], [2, 87], [4, 102], [6, 116], [8, 128], [10, 138], [11, 143], [12, 149], [13, 156], [14, 163], [15, 168], [16, 171], [17, 173], [18, 174]];
  const H = (a) => { for (let i = 1; i < data.length; i++) if (a <= data[i][0]) { const [a0, h0] = data[i - 1], [a1, h1] = data[i]; return h0 + (h1 - h0) * (a - a0) / (a1 - a0); } return 174; };
  const pt = (a) => [-4.5 + a * 0.5, 8.9 + (H(a) - 50) / 125 * 5.0];
  const ageAt = (u) => 18 * Math.min(1, u / 0.85);
  return { H, pt, ageAt, at: (u) => pt(ageAt(u)), curve: Array.from({ length: 73 }, (_, i) => pt(i / 4)), bDx: -11.4, kDx: -6.4, gDx: 2.0, mDx: 12.8, bone0: [0, 1.8] };
})();
function growth() {
  const V = GRW, BN = '#f2e6cc', BND = '#c9b48a', GP = '#7ab8e8', MR = '#f2c86a';
  const Bn = piece((g, ink) => {                                                                                 // бедренная кость в разрезе
    stalk(g, ink, BND, 0.8, 2.2, 0);
    const body = (d) => { g.fillRect(-0.62 - d, 3.4, 1.24 + 2 * d, 8.2); circ(g, 0.15, 12.55, 1.2 + d); fillPoly(g, tubePoly([[0.2, 11.4], [0.15, 12.3]], 1.5 + 2 * d, 1.6 + 2 * d)); circ(g, -0.62, 2.55, 0.86 + d); circ(g, 0.62, 2.55, 0.86 + d); g.fillRect(-1.2 - d, 2.4, 2.4 + 2 * d, 1.3); };
    g.fillStyle = ink(BND); body(0.14); g.fillStyle = ink(BN); body(0);
    g.fillStyle = ink(MR, 'print'); g.fillRect(-0.34, 4.1, 0.68, 6.8);                                               // костный мозг
    g.fillStyle = ink(BND, 'print'); for (let i = 0; i < 26; i++) { const top = i < 13, x = (i * 37 % 20) / 10 - 1.0, y = top ? 12.0 + (i * 53 % 14) / 10 : 1.9 + (i * 29 % 14) / 10; circ(g, x * (top ? 0.95 : 1.05), y, 0.11); }   // губчатая кость
    g.fillStyle = ink(GP, 'print'); fillPoly(g, tubePoly([[-0.85, 11.35], [1.05, 11.5]], 0.22)); fillPoly(g, tubePoly([[-1.3, 3.55], [1.3, 3.55]], 0.22));   // зоны роста
  }, 3.6, 14.0, 'growthBn');
  const Rw = piece((g, ink) => {                                                                                 // ростомер
    g.fillStyle = ink('#8a5a30'); g.fillRect(1.25, 0, 1.1, 10.6); g.fillStyle = ink('#e0b070'); g.fillRect(1.35, 0, 0.9, 10.5);
    g.fillStyle = ink('#5a3a1a', 'print'); for (let c = 10; c <= 190; c += 10) { const y = c / 174 * 9.6, big = c % 50 === 0; fillPoly(g, tubePoly([[1.35, y], [1.35 + (big ? 0.55 : 0.28), y]], 0.05)); }
    for (const c of [50, 100, 150]) { g.save(); g.translate(1.98, c / 174 * 9.6 + 0.18); g.scale(1, -1); g.font = '900 0.42px Rubik, sans-serif'; g.textAlign = 'center'; g.fillText(String(c), 0, 0); g.restore(); }
  }, 5.2, 10.8, 'growthRw');
  const Kd = piece((g, ink) => {                                                                                 // ребёнок у ростомера
    g.fillStyle = ink('#3a3a5a'); for (const s of [-1, 1]) fillPoly(g, tubePoly([[s * 0.42, 4.9], [s * 0.45, 0.35]], 0.62, 0.55)); for (const s of [-1, 1]) ell(g, s * 0.5, 0.22, 0.42, 0.22);   // ноги, ботинки
    g.fillStyle = ink('#4a7ad0'); g.beginPath(); g.roundRect(-1.0, 3.9, 2.0, 1.5, 0.3); g.fill();                    // шорты
    g.fillStyle = ink(C.skinD); for (const s of [-1, 1]) fillPoly(g, tubePoly([[s * 0.42, 3.95], [s * 0.45, 0.6]], 0.5, 0.44));
    g.fillStyle = ink(C.skin); for (const s of [-1, 1]) fillPoly(g, tubePoly([[s * 0.42, 3.95], [s * 0.45, 0.6]], 0.38, 0.33));
    g.fillStyle = ink('#3aa070'); g.beginPath(); g.roundRect(-1.05, 5.2, 2.1, 2.9, 0.5); g.fill();                   // футболка
    g.fillStyle = ink(C.skin); for (const s of [-1, 1]) fillPoly(g, tubePoly([[s * 1.0, 7.7], [s * 1.25, 5.2]], 0.42, 0.36)); fillPoly(g, tubePoly([[0, 8.0], [0, 8.4]], 0.5));
    g.fillStyle = ink(C.skinD); circ(g, 0, 8.95, 0.72); g.fillStyle = ink(C.skin); circ(g, 0, 8.95, 0.62);
    g.fillStyle = ink(C.hair); fillPoly(g, [...arcPts(0, 9.0, 0.7, 0.15, Math.PI - 0.15, 12)]);
    g.fillStyle = ink(C.ink, 'print'); circ(g, -0.22, 8.9, 0.07); circ(g, 0.22, 8.9, 0.07); fillPoly(g, tubePoly(quad([-0.2, 8.6], [0, 8.48], [0.2, 8.6], 6), 0.04));
  }, 3.2, 9.8, 'growthKd');
  const Gc = piece((g, ink) => {                                                                                 // доска: рост по годам
    stalk(g, ink, '#7a5a3a', 0.9, 8.0, 0);
    tag(g, ink, 0, 7.0, T('рост по годам', 'height by age'), '#2a5a3a');
    g.fillStyle = ink('#2a4a3a'); g.beginPath(); g.roundRect(-5.5, 7.95, 11.0, 7.0, 0.5); g.fill();
    g.fillStyle = ink('#3a6a50'); g.beginPath(); g.roundRect(-5.35, 8.1, 10.7, 6.7, 0.4); g.fill();
    g.fillStyle = ink('#eef4ea', 'print'); fillPoly(g, tubePoly([[-4.5, 14.3], [-4.5, 8.6], [4.8, 8.6]], 0.06));      // оси
    g.fillStyle = ink('#5a8a70', 'print'); for (let a = 2; a <= 18; a += 2) fillPoly(g, tubePoly([[-4.5 + a * 0.5, 8.6], [-4.5 + a * 0.5, 14.0]], 0.02));
    g.fillStyle = ink('#ffd36a', 'print'); fillPoly(g, tubePoly(V.curve, 0.11));                                      // кривая роста
    g.fillStyle = ink('#ff8a6a', 'print'); fillPoly(g, tubePoly(V.curve.slice(0, 5), 0.2)); fillPoly(g, tubePoly(V.curve.slice(44, 57), 0.2));   // рывки: первый год и подростки
    g.fillStyle = ink('#eef4ea', 'print'); for (const a of [0, 6, 12, 18]) { g.save(); g.translate(-4.5 + a * 0.5, 8.0); g.scale(1, -1); g.font = '900 0.5px Rubik, sans-serif'; g.textAlign = 'center'; g.fillText(String(a), 0, 0); g.restore(); }
  }, 11.6, 15.0, 'growthGc');
  const M = piece((g, ink) => {                                                                                  // лупа: зона роста
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#dbeaf6'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#e8b070', 'print'); fillPoly(g, [...arcPts(0, 14, 4.15, Math.PI + 0.62, 2 * Math.PI - 0.62, 16), [3.4, 11.6], [-3.4, 11.6]]);   // новая кость снизу
    g.fillStyle = ink('#c98a40', 'print'); for (let x = -2.4; x <= 2.4; x += 1.2) fillPoly(g, tubePoly([[x, 11.6], [x + 0.2, 10.4]], 0.18));
    g.fillStyle = ink('#7ab8e8', 'print'); for (let x = -2.4; x <= 2.4; x += 1.2) for (let j = 0; j < 6; j++) { const y = 16.8 - j * 0.86, r = 0.22 + j * 0.06; ell(g, x, y, 0.42, r); }   // столбики хрящевых клеток
    g.fillStyle = ink('#3a6a9a', 'print'); for (let x = -2.4; x <= 2.4; x += 1.2) for (let j = 0; j < 6; j++) circ(g, x, 16.8 - j * 0.86, 0.08);
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('зона роста', 'growth plate'), '#7a3a2a');
  }, 11, 18.8, 'growthM');
  return { layers: [L(Bn, V.bDx, -0.5), L(Rw, V.kDx, -0.55), L(Kd, V.kDx, -0.4), L(Gc, V.gDx, -0.8), L(M, V.mDx, -0.4)], h: 18.8 };
}


// ---------- взросление: малыш, школьник и взрослый друг за другом ----------
const person = (g, ink, x, h, col) => {
  const head = h * (h < 7 ? 0.24 : 0.15);
  g.fillStyle = ink(col); g.beginPath(); g.roundRect(x - h * 0.16, 2.4, h * 0.32, h - head * 2 + 0.4, h * 0.08); g.fill();
  g.fillStyle = ink(C.skin); circ(g, x, 2.4 + h - head, head);
  g.fillStyle = ink(C.skinD); g.fillRect(x - 0.3, 0, 0.6, 2.6);
};
// ---------- возрасты ----------
// как в учебнике: пропорции тела в разном возрасте. Слои: Bd доска с сеткой из восьми частей → F0–F4 фигуры одного роста: новорождённый, 2, 6, 12 и 25 лет (голова от ¼ до ⅛ роста) → St табличка «1 год» → Tl/Tr ножки и Tb малыш, который учится ходить
// пути общие с pc-world.js: фигуры по очереди «выходят вперёд», малыш шагает вперевалку
export const AGES = (() => {
  const H = 8.8, yb = 3.4, ages = [0, 2, 6, 12, 25], head = [1 / 4, 1 / 5, 1 / 6, 1 / 7, 1 / 8], legs = [0.36, 0.41, 0.45, 0.47, 0.5], wid = [0.19, 0.16, 0.14, 0.13, 0.14];
  return { H, yb, ages, head, legs, wid, xs: [-5.2, -2.6, 0, 2.6, 5.2], dx: -3.4, tDx: 9.8, hip: [[-0.42, 2.95], [0.42, 2.95]], waist: [0, 2.8] };
})();
function ages() {
  const V = AGES, COLS = ['#f6d06a', '#f09a6a', '#6ab0e0', '#7ac08a', '#9a7ad0'];
  const fig = (i) => piece((g, ink) => {                                                                         // фигура одного роста
    const H = V.H, y0 = V.yb, hh = H * V.head[i], lg = H * V.legs[i], w = H * V.wid[i], tr = H - hh - lg, top = y0 + H, hy = top - hh / 2, sh = top - hh - tr * 0.06, hipY = y0 + lg, col = COLS[i];
    const armL = tr * 0.82 + lg * (0.12 + i * 0.04);
    g.fillStyle = ink(C.skinD); for (const s of [-1, 1]) { fillPoly(g, tubePoly([[s * w * 0.28, hipY], [s * w * 0.3, y0 + 0.15]], w * 0.42, w * 0.32)); fillPoly(g, tubePoly([[s * w * 0.52, sh], [s * (w * 0.62 + 0.15), sh - armL]], w * 0.3, w * 0.24)); }
    ell(g, 0, hy, hh * 0.44, hh * 0.52); fillPoly(g, tubePoly([[0, hy - hh * 0.3], [0, hipY + tr * 0.85]], w * 0.36)); g.beginPath(); g.roundRect(-w / 2 - 0.08, hipY - 0.1, w + 0.16, tr * 0.98 + 0.12, w * 0.3); g.fill();
    g.fillStyle = ink(C.skin); for (const s of [-1, 1]) { fillPoly(g, tubePoly([[s * w * 0.28, hipY], [s * w * 0.3, y0 + 0.15]], w * 0.32, w * 0.24)); fillPoly(g, tubePoly([[s * w * 0.52, sh], [s * (w * 0.62 + 0.15), sh - armL]], w * 0.2, w * 0.16)); }
    ell(g, 0, hy, hh * 0.4, hh * 0.48); fillPoly(g, tubePoly([[0, hy - hh * 0.3], [0, hipY + tr * 0.85]], w * 0.26));
    g.fillStyle = ink(col); g.beginPath(); g.roundRect(-w / 2, hipY, w, tr * 0.96, w * 0.28); g.fill();                  // одежда — у каждого свой цвет
    g.fillStyle = ink(C.hair, 'print'); fillPoly(g, [...arcPts(0, hy + hh * 0.05, hh * 0.42, 0.2, Math.PI - 0.2, 12)]);
    g.fillStyle = ink(C.ink, 'print'); for (const s of [-1, 1]) circ(g, s * hh * 0.15, hy - hh * 0.04, Math.max(0.05, hh * 0.04)); fillPoly(g, tubePoly(quad([-hh * 0.1, hy - hh * 0.22], [0, hy - hh * 0.27], [hh * 0.1, hy - hh * 0.22], 5), 0.035));
  }, 3.6, 12.6, 'agesF' + i);
  const F = [0, 1, 2, 3, 4].map(fig);
  const Bd = piece((g, ink) => {                                                                                 // доска с сеткой
    stalk(g, ink, '#7a5a3a', 1.0, 2.7, 0);
    tag(g, ink, 0, 1.5, T('пропорции тела', 'body proportions'), '#5a3a24');
    g.fillStyle = ink('#c9b48a'); g.beginPath(); g.roundRect(-7.0, 2.55, 14.0, 10.6, 0.5); g.fill();
    g.fillStyle = ink('#fbf4e2'); g.beginPath(); g.roundRect(-6.85, 2.7, 13.7, 10.3, 0.4); g.fill();
    g.fillStyle = ink('#d9c8a4', 'print'); for (let k = 0; k <= 8; k++) fillPoly(g, tubePoly([[-6.4, V.yb + V.H * k / 8], [6.5, V.yb + V.H * k / 8]], k % 8 ? 0.03 : 0.06));   // восемь частей роста
    g.fillStyle = ink('#e07a5a', 'print'); for (let i = 0; i < 5; i++) { const y = V.yb + V.H * (1 - V.head[i]); fillPoly(g, tubePoly([[V.xs[i] - 1.1, y], [V.xs[i] + 1.1, y]], 0.07)); }   // где кончается голова
    g.fillStyle = ink('#8a7a5a', 'print'); for (let k = 1; k <= 8; k++) { g.save(); g.translate(-6.55, V.yb + V.H * (8 - k + 0.5) / 8 - 0.15); g.scale(1, -1); g.font = '900 0.42px Rubik, sans-serif'; g.textAlign = 'center'; g.fillText(String(k), 0, 0); g.restore(); }
    g.fillStyle = ink('#5a3a24', 'print'); V.ages.forEach((a, i) => { g.save(); g.translate(V.xs[i], 2.95); g.scale(1, -1); g.font = '900 0.52px Rubik, sans-serif'; g.textAlign = 'center'; g.fillText(i ? String(a) : '0', 0, 0); g.restore(); });
  }, 14.4, 13.4, 'agesBd');
  const St = piece((g, ink) => { stalk(g, ink, '#7a5a3a', 0.6, 1.4, -2.8); tag(g, ink, -2.8, 1.7, T('1 год', 'age 1'), '#7a3a2a'); }, 10.4, 3.4, 'agesSt');
  const leg = (s, name) => piece((g, ink) => {                                                                   // ножка малыша
    const [hx, hy] = V.hip[s > 0 ? 1 : 0];
    g.fillStyle = ink(C.skinD); fillPoly(g, tubePoly([[hx, hy], [hx + s * 0.08, 0.4]], 0.66, 0.52)); ell(g, hx + s * 0.05 + 0.2, 0.28, 0.5, 0.28);
    g.fillStyle = ink(C.skin); fillPoly(g, tubePoly([[hx, hy], [hx + s * 0.08, 0.4]], 0.54, 0.42)); ell(g, hx + s * 0.05 + 0.2, 0.28, 0.4, 0.2);
  }, 4, 4, name);
  const Tl = leg(-1, 'agesTl'), Tr = leg(1, 'agesTr');
  const Tb = piece((g, ink) => {                                                                                 // малыш учится ходить
    g.fillStyle = ink(C.skinD); circ(g, 0, 6.2, 1.25); for (const s of [-1, 1]) { fillPoly(g, tubePoly([[s * 0.75, 4.9], [s * 1.6, 5.85]], 0.46, 0.38)); circ(g, s * 1.68, 5.95, 0.32); }
    g.fillStyle = ink(C.skin); circ(g, 0, 6.2, 1.14); for (const s of [-1, 1]) { fillPoly(g, tubePoly([[s * 0.75, 4.9], [s * 1.6, 5.85]], 0.34, 0.28)); circ(g, s * 1.68, 5.95, 0.22); }   // ручки вверх — для равновесия
    g.fillStyle = ink('#f6d06a'); g.beginPath(); g.roundRect(-0.95, 3.3, 1.9, 2.0, 0.6); g.fill();                    // кофточка
    g.fillStyle = ink('#d9d2c0'); g.beginPath(); g.roundRect(-1.0, 2.55, 2.0, 1.05, 0.45); g.fill(); g.fillStyle = ink('#ffffff'); g.beginPath(); g.roundRect(-0.92, 2.62, 1.84, 0.92, 0.4); g.fill();   // подгузник
    g.fillStyle = ink(C.hair, 'print'); fillPoly(g, tubePoly(quad([-0.2, 7.3], [0.1, 7.7], [0.35, 7.35], 6), 0.08));
    g.fillStyle = ink(C.ink, 'print'); for (const s of [-1, 1]) circ(g, s * 0.38, 6.25, 0.1); g.fillStyle = ink('#d87878', 'print'); ell(g, 0, 5.75, 0.24, 0.13);
    g.fillStyle = ink('#f2a0a0', 'print'); for (const s of [-1, 1]) ell(g, s * 0.72, 5.9, 0.22, 0.13);
  }, 4.4, 7.8, 'agesTb');
  return { layers: [L(Bd, V.dx, -0.9), ...F.map((f, i) => L(f, V.dx + V.xs[i], -0.7)), L(St, V.tDx, -0.3), L(Tl, V.tDx, -0.48), L(Tr, V.tDx, -0.46), L(Tb, V.tDx, -0.42)], h: 13.4 };
}


// ---------- мочевой пузырь ----------
// подробный: A таз, мочеточники и нерв к мозгу позади → B пузырь-шарик, кольцо-сфинктер и выход → U моча внутри (уровень растёт) → M лупа со стенкой и датчиком
// пути общие с pc-world.js: моча капает по мочеточникам, пузырь надувается, от половины датчик шлёт сигнал в мозг, потом пузырь опустошается
export const BLAD = (() => {
  const wall = [...bez([0.9, 3.6], [4.4, 4.2], [5.4, 7.6], [4.6, 10.6]), ...bez([4.6, 10.6], [3.8, 13.4], [-3.8, 13.4], [-4.6, 10.6]).slice(1), ...bez([-4.6, 10.6], [-5.4, 7.6], [-4.4, 4.2], [-0.9, 3.6]).slice(1)];
  const cav = wall.map(([x, y]) => [x * 0.8, 8.4 + (y - 8.4) * 0.8]);
  return {
    wall, cav, bottom: 4.5,
    urine: cav.map(([x, y]) => [x, Math.min(y, 10.4)]),                                     // моча с ровной поверхностью
    ureter: [-1, 1].map((s) => quad([s * 3.2, 17.4], [s * 4.4, 12.0], [s * 1.2, 7.8], 14)),
    nerve: [[0.4, 9.4], [0.0, 11.6], [0.0, 17.6]],                                         // сигнал по спинному мозгу — в головной
    out: [[0, 3.6], [0, 0.4]],
    mnerve: quad([0.6, 14.6], [-0.6, 12.6], [-2.9, 11.0], 12),
  };
})();
function bladder() {
  const V = BLAD, WALL = '#f2b3a3', WALLD = '#d98a7a', URI = C.uri, BONE = C.bone;
  const A = piece((g, ink) => {                                                                                  // таз, мочеточники и нерв позади пузыря
    stalk(g, ink, C.boneD, 1.4, 2.6, 0);
    g.fillStyle = ink(BONE); for (const s of [-1, 1]) fillPoly(g, blob(s * 6.2, 7.8, 2.8, 3.3, 0.06, 3, s > 0 ? 0.6 : 2.5));   // крылья таза
    fillPoly(g, [[-2.0, 11.8], [2.0, 11.8], [0.5, 2.4], [-0.5, 2.4]]);                                             // крестец до кольца: деталь одним куском
    tube(g, quad([-6.2, 5.0], [0, -0.6], [6.2, 5.0], 16), 1.2, 1.2);                                                // кольцо снизу
    g.fillStyle = ink(C.boneD, 'print'); for (const s of [-1, 1]) fillPoly(g, tubePoly(quad([s * 4.0, 10.4], [s * 6.4, 11.4], [s * 8.4, 9.6], 10), 0.16));
    for (const y of [7.2, 8.6, 10.0, 11.2]) fillPoly(g, tubePoly([[-1.5 * (y - 2.4) / 9.4 - 0.4, y], [1.5 * (y - 2.4) / 9.4 + 0.4, y]], 0.1));
    g.fillStyle = ink(P2.shade(URI, -0.12)); for (const P of V.ureter) tube(g, P, 0.62, 0.55);                       // мочеточники: от почек
    g.fillStyle = ink(C.nerve); tube(g, V.nerve.slice(1), 0.8, 0.7); tube(g, V.nerve.slice(0, 2), 0.4, 0.5);        // нерв
    g.fillStyle = ink(C.nerveL, 'print'); fillPoly(g, tubePoly(V.nerve.slice(1).map(([x, y]) => [x - 0.18, y]), 0.16));
  }, 19.4, 18.4, 'bladA');
  const B = piece((g, ink) => {
    stalk(g, ink, WALLD, 1.0, 3.8, 0);                                                                             // выход наружу
    g.fillStyle = ink(WALLD); fillPoly(g, V.wall.map(([x, y]) => [x * 1.04, 8.4 + (y - 8.4) * 1.04]));
    g.fillStyle = ink(WALL); fillPoly(g, V.wall);
    g.fillStyle = ink('#fbe3d8', 'print'); fillPoly(g, V.cav);                                                     // внутри пусто, пока не натечёт
    g.fillStyle = ink(P2.shade(WALL, -0.16), 'print'); for (let k = 0; k < 9; k++) { const a = 0.4 + k * 0.29;    // мышечные волокна стенки
      fillPoly(g, tubePoly(quad([Math.cos(a) * 4.0, 8.4 + Math.sin(a) * 3.6], [Math.cos(a + 0.6) * 4.6, 8.4 + Math.sin(a + 0.6) * 4.6], [Math.cos(a + 1.2) * 4.1, 8.4 + Math.sin(a + 1.2) * 3.7], 10), 0.1));
      fillPoly(g, tubePoly(quad([-Math.cos(a) * 4.0, 8.4 - Math.sin(a) * 2.6], [-Math.cos(a + 0.4) * 4.7, 8.4 - Math.sin(a + 0.4) * 3.2], [-Math.cos(a + 0.8) * 4.1, 8.4 - Math.sin(a + 0.8) * 2.7], 10), 0.1)); }
    g.fillStyle = ink(P2.shade(URI, -0.2), 'print'); for (const s of [-1, 1]) circ(g, s * 1.3, 7.6, 0.3);         // устья мочеточников
    g.fillStyle = ink('#b4453c', 'print'); fillPoly(g, tubePoly([[-0.95, 3.5], [0.95, 3.5]], 0.55));                // кольцо-сфинктер
    g.fillStyle = ink('#e57a6e', 'print'); fillPoly(g, tubePoly([[-0.8, 3.6], [0.8, 3.6]], 0.16));
    tag(g, ink, 3.6, 2.1, T('сфинктер', 'sphincter'), '#8a2a1c');
  }, 15.2, 14.2, 'bladB', (P) => P.marks('dab', { color: P2.shade(WALL, -0.3), alpha: 0.14, size: 0.05 }));
  const U = piece((g, ink) => {                                                                                  // моча: в pc-world уровень растёт и падает
    g.fillStyle = ink(URI); fillPoly(g, V.urine);
    g.fillStyle = ink('#fbe6a6', 'print'); fillPoly(g, tubePoly([[-3.3, 10.15], [3.3, 10.15]], 0.3));
    g.fillStyle = ink('#fff4cc', 'print'); for (const [x, y, r] of [[-1.6, 7.0, 0.22], [1.2, 8.4, 0.16], [2.2, 6.0, 0.2], [-0.4, 9.2, 0.14]]) circ(g, x, y, r);
  }, 8, 11, 'bladU');
  const M = piece((g, ink) => {
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f6d3c8'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink(URI, 'print'); const a0 = Math.asin(1.5 / 4.15); fillPoly(g, arcPts(0, 14, 4.15, a0, Math.PI - a0, 24));   // моча внутри пузыря
    g.fillStyle = ink('#fff4cc', 'print'); for (const [x, y] of [[-1.4, 16.6], [0.8, 17.2], [2.0, 16.2]]) circ(g, x, y, 0.16);
    g.fillStyle = ink('#f7e6ee', 'print'); for (let x = -3.6; x <= 3.7; x += 1.05) ell(g, x, 15.2, 0.5, 0.38);   // клетки-«зонтики»: при растяжении сплющиваются
    g.fillStyle = ink('#b88aa0', 'print'); for (let x = -3.6; x <= 3.7; x += 1.05) circ(g, x, 15.2, 0.12);
    g.fillStyle = ink(C.muscleL, 'print'); for (const [y, o] of [[13.8, 0], [12.8, 0.6], [11.8, 0]]) for (let x = -3.4 + o; x < 3.6; x += 1.3) {   // гладкие мышцы
      if (Math.hypot(x, y - 14) > 3.6) continue; ell(g, x, y, 0.6, 0.18, 0.1); }
    g.fillStyle = ink(C.nerve, 'print'); fillPoly(g, tubePoly(V.mnerve, 0.22, 0.34));                               // нервный датчик
    for (const [dx, dy] of [[-0.6, 0.4], [0, 0.55], [0.6, 0.4]]) fillPoly(g, tubePoly([[0.6, 14.6], [0.6 + dx, 14.6 + dy]], 0.12));
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('датчик', 'sensor'), '#8a2a1c');
  }, 10, 18.8, 'bladM');
  return { layers: [L(A, 0, -1.4), L(B, 0, 0), L(U, 0, 0.3), L(M, 12.6, -0.4)], h: 18 };
}

// ---------- поджелудочная ----------
// подробная: A селезёнка и вена позади → B железа с протоком и островками → G желудок и двенадцатиперстная кишка спереди → M лупа с островком
// пути общие с pc-world.js: по протоку течёт сок в кишку, из островков инсулин уходит в кровь
export const PANC = (() => {
  const outline = [...bez([-8.6, 7.6], [-8.4, 9.8], [-5.0, 10.4], [-3.2, 9.6]), ...bez([-3.2, 9.6], [0.2, 10.2], [4.6, 11.6], [8.0, 11.8]).slice(1),
    ...bez([8.0, 11.8], [9.6, 11.8], [9.8, 9.8], [8.2, 9.6]).slice(1), ...bez([8.2, 9.6], [4.8, 9.0], [1.0, 7.2], [-2.2, 5.6]).slice(1),
    ...bez([-2.2, 5.6], [-2.4, 3.2], [-6.8, 2.6], [-8.4, 4.2]).slice(1), ...bez([-8.4, 4.2], [-9.2, 5.2], [-9.0, 6.8], [-8.6, 7.6]).slice(1, -1)];
  const duct = [...bez([8.2, 10.7], [4.2, 10.3], [0.6, 8.4], [-2.8, 7.0], 16), ...bez([-2.8, 7.0], [-5.0, 6.1], [-7.4, 5.8], [-9.0, 5.6], 10).slice(1)];
  const along = (P, u) => { const d = P.slice(1).map((q, i) => Math.hypot(q[0] - P[i][0], q[1] - P[i][1])); let r = u * d.reduce((a, b) => a + b, 0);   // polyAtS объявлен ниже по файлу
    for (let i = 0; i < d.length; i++) { if (r <= d[i] || i === d.length - 1) { const k = Math.min(1, r / d[i]); return [P[i][0] + (P[i + 1][0] - P[i][0]) * k, P[i][1] + (P[i + 1][1] - P[i][1]) * k]; } r -= d[i]; } };
  const at = (u) => along(duct, u), nrm = (u) => { const [x0, y0] = at(Math.max(0, u - 0.01)), [x1, y1] = at(Math.min(1, u + 0.01)), l = Math.hypot(x1 - x0, y1 - y0) || 1; return [-(y1 - y0) / l, (x1 - x0) / l]; };
  const islets = [[0.1, 1, 0.72], [0.27, -1, 0.66], [0.44, 1, 0.68], [0.62, -1, 0.8], [0.74, 1, 1.25], [0.86, -1, 1.25]].map(([u, s, d]) => { const [x, y] = at(u), [nx, ny] = nrm(u); return [x + nx * d * s, y + ny * d * s]; });
  const up = islets.map(([x, y]) => { let t = y; while (pip(outline, x, t + 0.1) && t < y + 6) t += 0.1; return [[x, y + 0.4], [x, t + 0.5]]; });   // инсулин — из островка в кровь
  return {
    outline, duct, islets, up,
    vein: [[9.2, 13.6], [6.0, 12.9], [3.0, 12.2], [0.0, 11.3], [-2.6, 10.3], [-5.6, 9.5]],   // селезёночная вена: вдоль железы, к печени
    spleen: [9.6, 14.8, 1.2, 2.0],
    stomach: [...bez([1.8, 18.2], [1.0, 15.6], [-1.4, 14.4], [-3.6, 13.2]), ...bez([-3.6, 11.0], [-0.4, 12.0], [3.0, 13.2], [6.0, 13.4]), ...bez([6.0, 13.4], [8.6, 13.6], [8.8, 17.6], [6.4, 19.0]).slice(1), ...bez([6.4, 19.0], [4.6, 19.8], [2.6, 19.4], [1.8, 18.2]).slice(1, -1)],
    duo: [...bez([-3.4, 12.0], [-8.6, 12.4], [-10.4, 8.2], [-9.8, 5.0], 18), ...bez([-9.8, 5.0], [-9.2, 1.8], [-4.4, 1.6], [-0.6, 3.2], 16).slice(1)],
    papilla: [-9.0, 5.5],
    isl: [-0.6, 14.4], cap: bez([-3.0, 11.0], [-1.6, 12.2], [-0.2, 15.6], [3.1, 16.9], 20), mduct: [[0.6, 12.6], [2.0, 11.8], [2.9, 11.2]],   // лупа: островок, капилляр, проточек
  };
})();
function pancreas() {
  const V = PANC, PC = '#f2c27a', PCD = '#d9a24e', PCL = '#f8dca6', ISL = '#ef8f98', DUCT = '#c98a36', SPL = '#8a4a7a', GOLD = '#f5c84a';
  const A = piece((g, ink) => {                                                                                  // селезёнка и вена позади железы
    stalk(g, ink, C.vein, 1.0, 9.8, -5.6);                                                                        // ножка прячется за головкой железы
    g.fillStyle = ink(C.vein); fillPoly(g, tubePoly(V.vein, 1.1, 1.0));
    g.fillStyle = ink(C.veinL); fillPoly(g, tubePoly(V.vein, 0.74, 0.66));
    g.fillStyle = ink('#c9d6f2', 'print'); fillPoly(g, tubePoly(V.vein.map(([x, y]) => [x, y + 0.18]), 0.14));
    const [sx, sy, rx, ry] = V.spleen; g.fillStyle = ink(SPL); ell(g, sx, sy, rx, ry, -0.25);
    g.fillStyle = ink('#a8689a', 'print'); ell(g, sx - 0.3, sy + 0.5, 0.4, 1.0, -0.25);
  }, 21.6, 17.2, 'pancA');
  const B = piece((g, ink) => {
    stalk(g, ink, PCD, 1.4, 3.6, -5.6);
    g.fillStyle = ink(PC); fillPoly(g, V.outline);
    g.fillStyle = ink(PCL, 'print'); fillPoly(g, tubePoly(V.outline.slice(2, 44).map(([x, y]) => [x, y - 0.45]), 0.42, 0.3));   // блик по верхнему краю
    for (let r = 0; r < 12; r++) for (let c = 0; c < 26; c++) { const x = -9.2 + c * 0.74 + (r % 2) * 0.37, y = 2.8 + r * 0.8;   // дольки-бугорки
      if (!pip(V.outline, x, y) || edgeDist(V.outline, x, y) < 0.45 || V.islets.some(([ix, iy]) => Math.hypot(x - ix, y - iy) < 0.95) || edgeDist(V.duct, x, y) < 0.42) continue;
      g.fillStyle = ink(P2.shade(PC, -0.12), 'print'); fillPoly(g, tubePoly(arcPts(x, y, 0.27, 0.3, Math.PI * 1.9, 10), 0.07)); }
    g.fillStyle = ink(P2.shade(PCD, -0.08), 'print'); fillPoly(g, tubePoly(V.outline.slice(75, 120).map(([x, y]) => [x, y + 0.3]), 0.32, 0.2));   // тень по нижнему краю
    g.fillStyle = ink(DUCT, 'print'); fillPoly(g, tubePoly(V.duct, 0.24, 0.42));                                  // главный проток: сок — к кишке
    for (const u of [0.12, 0.3, 0.5, 0.68, 0.82]) for (const s of [-1, 1]) { const [x, y] = polyAtS(V.duct, u); fillPoly(g, tubePoly([[x, y], [x + 0.5, y + s * 0.85]], 0.1, 0.06)); }
    for (const [x, y] of V.islets) { g.fillStyle = ink(ISL, 'print'); circ(g, x, y, 0.52);                     // островки: здесь делается инсулин
      g.fillStyle = ink('#f8c0c6', 'print'); circ(g, x - 0.14, y + 0.14, 0.24);
      g.fillStyle = ink(GOLD, 'print'); for (const [dx, dy] of [[0.22, -0.12], [-0.2, -0.22], [0.05, 0.28]]) circ(g, x + dx, y + dy, 0.08); }
    tag(g, ink, 2.6, 6.0, T('островки', 'islets'), '#a2563a');
  }, 20.0, 12.6, 'pancB', (P) => P.marks('dab', { color: P2.shade(PC, -0.3), alpha: 0.14, size: 0.05 }));
  const G = piece((g, ink) => {                                                                                  // желудок и двенадцатиперстная кишка: лежат спереди
    stalk(g, ink, C.gutD, 1.2, 1.4, -5.0);
    g.fillStyle = ink(C.gutD); tube(g, V.duo, 2.3, 2.1);
    g.fillStyle = ink(C.gut); tube(g, V.duo, 1.9, 1.7);
    g.fillStyle = ink(C.gutL, 'print'); fillPoly(g, tubePoly(V.duo.slice(2, 30).map(([x, y]) => [x + 0.3, y + 0.25]), 0.3));
    g.fillStyle = ink(C.stomD); fillPoly(g, V.stomach);
    g.fillStyle = ink(C.stom); fillPoly(g, V.stomach.map(([x, y]) => [2.6 + (x - 2.6) * 0.93, 15.6 + (y - 15.6) * 0.9]));
    g.fillStyle = ink(C.stomL, 'print'); ell(g, 5.4, 16.6, 1.2, 1.8, 0.5);
    g.fillStyle = ink(P2.shade(C.stom, -0.14), 'print'); for (const k of [0, 1, 2]) fillPoly(g, tubePoly(quad([-1.6 + k * 2.4, 13.6 + k * 0.3], [0.2 + k * 2.4, 15.2 + k * 0.4], [0.4 + k * 2.6, 17.4], 10), 0.13));   // складки
    g.fillStyle = ink(P2.shade(C.gut, -0.3), 'print'); ell(g, V.papilla[0], V.papilla[1], 0.34, 0.44);              // сосочек: сюда течёт сок
    g.fillStyle = ink('#d9f2ff', 'print'); circ(g, V.papilla[0], V.papilla[1], 0.16);
  }, 23.4, 19.8, 'pancG', (P) => P.marks('wave', { color: P2.shade(C.gutD, -0.2), alpha: 0.18, size: 0.04 }));
  const M = piece((g, ink) => {
    const [ix, iy] = V.isl;
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#fbefd6'); circ(g, 0, 14, 4.2);
    for (const [cx, cy] of [[2.2, 12.4], [2.6, 15.0], [-2.6, 16.4], [-2.8, 13.0], [0.8, 17.2], [0.4, 11.1], [-1.6, 11.0]]) {   // клетки сока розетками
      if (Math.hypot(cx, cy - 14) > 3.6) continue;
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.fillStyle = ink(PC, 'print'); circ(g, cx + Math.cos(a) * 0.5, cy + Math.sin(a) * 0.5, 0.36); }
      g.fillStyle = ink('#d9f2ff', 'print'); circ(g, cx, cy, 0.18); }
    g.fillStyle = ink(DUCT, 'print'); fillPoly(g, tubePoly(V.mduct, 0.14, 0.24));
    g.fillStyle = ink('#f7c6cc', 'print'); fillPoly(g, blob(ix, iy, 2.0, 1.8, 0.08, 6, 0.4));                      // островок
    g.fillStyle = ink(ISL, 'print'); for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) { const x = ix - 1.5 + c * 0.75 + (r % 2) * 0.37, y = iy - 1.4 + r * 0.7;
      if (Math.hypot((x - ix) / 1.8, (y - iy) / 1.6) > 1) continue; circ(g, x, y, 0.3);
      g.fillStyle = ink(GOLD, 'print'); circ(g, x + 0.08, y - 0.06, 0.09); g.fillStyle = ink(ISL, 'print'); }   // золотые зёрна — запас инсулина
    g.fillStyle = ink(C.artD, 'print'); fillPoly(g, tubePoly(V.cap, 0.66));                                           // капилляр: кровь уносит инсулин
    g.fillStyle = ink('#e36a6a', 'print'); fillPoly(g, tubePoly(V.cap, 0.46));
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('инсулин', 'insulin'), '#a2563a');
  }, 10, 18.8, 'pancM');
  return { layers: [L(A, 0, -2.0), L(B, 0, -1.0), L(G, 0, 0), L(M, 15.2, -0.4)], h: 19.6 };
}

// ---------- аппендикс ----------
// подробный: A слепая и восходящая толстая кишка, тонкая кишка справа → B аппендикс в разрезе (полезные микробы, клетки-защитники) → M лупа с микробами
// пути общие с pc-world.js: в аппендиксе и лупе плавают микробы, по кишке идёт еда
export const APP = {
  tube: bez([-1.8, 4.2], [-4.4, 1.6], [-9.0, 1.6], [-9.6, 6.8], 24),
  colon: [[-1.0, 4.6], [-1.0, 17.0]],
  ileum: [[7.8, 9.6], [4.2, 8.4], [1.3, 7.6]],
};
function microbe(g, x, y, a, len, r) { fillPoly(g, tubePoly([[x - Math.cos(a) * len / 2, y - Math.sin(a) * len / 2], [x + Math.cos(a) * len / 2, y + Math.sin(a) * len / 2]], r * 2)); circ(g, x - Math.cos(a) * len / 2, y - Math.sin(a) * len / 2, r); circ(g, x + Math.cos(a) * len / 2, y + Math.sin(a) * len / 2, r); }
function appendix() {
  const CL = '#d98a6c', CLD = '#b0654b', CLL = '#ecab8c', AW = '#e58a78', AL = '#f8cdb8';
  const A = piece((g, ink) => {
    stalk(g, ink, CLD, 2.6, 3, -1.0);
    g.fillStyle = ink(C.gutD); tube(g, quad(APP.ileum[0], APP.ileum[1], APP.ileum[2], 14), 2.1, 2.1);           // тонкая кишка
    g.fillStyle = ink(C.gut); tube(g, quad(APP.ileum[0], APP.ileum[1], APP.ileum[2], 14), 1.7, 1.7);
    g.fillStyle = ink(C.gutL, 'print'); fillPoly(g, tubePoly(quad([7.8, 9.9], [4.2, 8.7], [1.6, 7.9], 14), 0.3));
    g.fillStyle = ink(CL); tube(g, [[-1.0, 5.0], [-1.0, 16.6]], 4.0, 3.8);                                          // восходящая толстая кишка
    for (let y = 6.0; y < 17; y += 1.9) { circ(g, -2.4, y, 1.25); circ(g, 0.4, y + 0.5, 1.2); }                       // кармашки
    circ(g, -1.2, 4.6, 2.7);                                                                                          // слепая кишка
    g.fillStyle = ink(CLD, 'print'); for (let y = 6.9; y < 17; y += 1.9) fillPoly(g, tubePoly(quad([-3.4, y], [-1.0, y + 0.45], [1.4, y], 10), 0.18));
    g.fillStyle = ink(CLL, 'print'); fillPoly(g, tubePoly([[-1.2, 3.4], [-1.0, 17.4]], 0.34));
    g.fillStyle = ink(P2.shade(C.gut, -0.25), 'print'); ell(g, 1.5, 7.6, 0.35, 0.75);                                // клапан: еда из тонкой кишки
  }, 19.0, 18.6, 'appA', (P) => P.marks('wave', { color: P2.shade(CLD, -0.2), alpha: 0.2, size: 0.05, angle: 1.2 }));
  const B = piece((g, ink) => {
    stalk(g, ink, AW, 1.0, 1.6, -5.6);
    g.fillStyle = ink(AW); tube(g, APP.tube, 3.0, 2.3);                                                                // стенка
    g.fillStyle = ink(AL); tube(g, APP.tube.slice(3), 1.6, 1.2);                                                     // внутри (разрез)
    g.fillStyle = ink('#f3eefa', 'print'); for (let i = 2; i < 24; i += 2) for (const s of [-1, 1]) {                  // клетки-защитники в стенке
      const [x, y] = APP.tube[i], [x2, y2] = APP.tube[i + 1], a = Math.atan2(y2 - y, x2 - x) + Math.PI / 2, w = 1.12 - i / 24 * 0.22; circ(g, x + Math.cos(a) * w * s, y + Math.sin(a) * w * s, 0.24); }
    g.fillStyle = ink('#9a6fc8', 'print'); for (let i = 2; i < 24; i += 2) for (const s of [-1, 1]) { const [x, y] = APP.tube[i], [x2, y2] = APP.tube[i + 1], a = Math.atan2(y2 - y, x2 - x) + Math.PI / 2, w = 1.12 - i / 24 * 0.22; circ(g, x + Math.cos(a) * w * s, y + Math.sin(a) * w * s, 0.1); }
    g.fillStyle = ink(C.germD, 'print'); for (const [u, a] of [[0.3, 0.4], [0.5, 2.0], [0.68, 1.0], [0.84, 2.6]]) { const [x, y] = polyAtS(APP.tube, u); microbe(g, x, y, a, 0.6, 0.2); }
    tag(g, ink, -6.6, 8.5, T('аппендикс', 'appendix'), '#8a2a1c');   // флажок на кончике, вправо: влево орган налезал на заголовок страницы
  }, 23.0, 9.8, 'appB', (P) => P.marks('dab', { color: P2.shade(AW, -0.3), alpha: 0.16, size: 0.05 }));
  const M = piece((g, ink) => {
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#eef5e2'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink(C.germ, 'print'); for (const [x, y, a] of [[-1.6, 16.2, 0.4], [1.4, 16.8, -0.3], [2.2, 14.0, 1.2], [-2.6, 13.4, 2.0], [0.2, 12.2, 0.2]]) microbe(g, x, y, a, 1.1, 0.42);
    g.fillStyle = ink(C.ink, 'print'); for (const [x, y] of [[-1.6, 16.2], [1.4, 16.8]]) { circ(g, x - 0.22, y + 0.12, 0.09); circ(g, x + 0.22, y + 0.12, 0.09); fillPoly(g, tubePoly(arcPts(x, y + 0.05, 0.25, Math.PI * 1.15, Math.PI * 1.85, 6), 0.07)); }
    g.fillStyle = ink('#c4e3a8', 'print'); for (const [x, y] of [[-0.4, 15.0], [0.4, 15.4], [3.0, 15.8], [-3.0, 15.4], [1.0, 10.8], [-1.2, 11.0]]) circ(g, x, y, 0.32);   // шарики-кокки
    g.fillStyle = ink('#f7f3fb', 'print'); fillPoly(g, blob(-2.0, 11.2, 1.15, 1.0, 0.12, 5, 0.3));                         // клетка-защитник
    g.fillStyle = ink('#9a6fc8', 'print'); for (const [x, y] of [[-2.3, 11.4], [-1.8, 11.0], [-1.6, 11.5]]) circ(g, x, y, 0.28);
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('микробы', 'good germs'), '#3f7a2a');
  }, 11, 18.8, 'appM');
  return { layers: [L(A, 0, -1.8), L(B, 0, 0), L(M, 12.6, -0.6)], h: 18 };
}

// ---------- пупок ----------
// как в учебнике: малыш в животе у мамы. Слои: U матка с околоплодными водами → Pl плацента → Cd пуповина (две артерии и вена) → Fe малыш → B живот с пупком → M лупа: пуповина в разрезе
// пути общие с pc-world.js: по вене пуповины к малышу идут еда и кислород (красные), по артериям обратно — отработанное (синие)
export const NAV = (() => {
  const P0 = [-0.85, 9.9], C1 = [-3.4, 9.0], C2 = [-3.9, 11.6], P3 = [-2.45, 12.85];
  const cord = Array.from({ length: 25 }, (_, i) => { const u = i / 24, v = 1 - u; return [0, 1].map((k) => v ** 3 * P0[k] + 3 * v * v * u * C1[k] + 3 * v * u * u * C2[k] + u ** 3 * P3[k]); });
  return { dx: 0.6, bDx: -11.0, mDx: 11.8, cord, toBaby: [...cord].reverse(), fe: [0.6, 9.6], belly: [0, 3.2] };
})();
function navel() {
  const V = NAV, WALL = '#e88a90', WALLD = '#b0505a', FL = '#d6ecf6', PL = '#a8303a', JL = '#f0e4cc', JLD = '#c9b890';
  const U = piece((g, ink) => {                                                                                  // матка
    stalk(g, ink, WALLD, 1.0, 4.0, 0);
    g.fillStyle = ink(WALLD); ell(g, 0, 10.2, 5.05, 5.75); fillPoly(g, tubePoly([[0, 5.0], [0, 3.6]], 1.7, 1.3));
    g.fillStyle = ink(WALL); ell(g, 0, 10.2, 4.88, 5.58); fillPoly(g, tubePoly([[0, 5.0], [0, 3.7]], 1.5, 1.1));
    g.fillStyle = ink(P2.shade(WALL, -0.12), 'print'); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; fillPoly(g, tubePoly([[Math.cos(a) * 4.3, 10.2 + Math.sin(a) * 5.0], [Math.cos(a + 0.12) * 4.75, 10.2 + Math.sin(a + 0.12) * 5.45]], 0.06)); }   // мышечные волокна стенки
    g.fillStyle = ink(FL, 'print'); ell(g, 0, 10.2, 4.1, 4.8);                                                         // околоплодные воды
    g.fillStyle = ink('#b8dcee', 'print'); for (const [x, y] of [[2.6, 12.4], [2.9, 8.4], [-2.6, 7.2], [1.6, 14.2], [-3.4, 10.4]]) circ(g, x, y, 0.14);
    g.fillStyle = ink(WALLD, 'print'); fillPoly(g, tubePoly([[0, 5.3], [0, 3.8]], 0.12));                               // шейка
  }, 10.4, 16.2, 'navelU');
  const Pl = piece((g, ink) => {                                                                                 // плацента
    g.save(); g.translate(-2.65, 13.35); g.rotate(0.72);
    g.fillStyle = ink(P2.shade(PL, -0.25)); ell(g, 0, 0, 1.75, 0.82); g.fillStyle = ink(PL); ell(g, 0, 0, 1.62, 0.7);
    g.fillStyle = ink('#d05a60', 'print'); for (const x of [-1.0, -0.35, 0.35, 1.0]) ell(g, x, 0.05, 0.28, 0.4);       // дольки
    g.restore();
    g.fillStyle = ink('#d84a50', 'print'); for (const [a, b] of [[[-2.45, 12.85], [-2.9, 13.6]], [[-2.45, 12.85], [-1.9, 13.8]], [[-2.45, 12.85], [-3.3, 12.9]]]) fillPoly(g, tubePoly([a, b], 0.08, 0.03));   // сосуды плаценты
  }, 10.4, 16.2, 'navelPl');
  const Cd = piece((g, ink) => {                                                                                 // пуповина
    g.fillStyle = ink(JLD); fillPoly(g, tubePoly(V.cord, 0.52, 0.46));
    g.fillStyle = ink(JL); fillPoly(g, tubePoly(V.cord, 0.4, 0.36));
    for (const [col, ph] of [['#d04040', 0], ['#4a6ad0', 2.1], ['#4a6ad0', 4.2]]) {                                    // вена и две артерии вьются
      const S = V.cord.map(([x, y], i) => { const j = Math.min(i + 1, V.cord.length - 1), k = Math.max(i - 1, 0), dx = V.cord[j][0] - V.cord[k][0], dy = V.cord[j][1] - V.cord[k][1], l = Math.hypot(dx, dy) || 1, o = 0.13 * Math.sin(i * 1.3 + ph); return [x - dy / l * o, y + dx / l * o]; });
      g.fillStyle = ink(col, 'print'); fillPoly(g, tubePoly(S, 0.07)); }
  }, 10.4, 16.2, 'navelCd');
  const Fe = piece((g, ink) => {                                                                                 // малыш вниз головой
    const SK = '#f6c8b0', SKD = '#d8987c';
    const limbs = [[[1.3, 11.5], [-0.95, 11.95], [-0.25, 13.45]], [[0.55, 9.2], [-0.65, 8.55], [-1.15, 7.75]]];
    g.fillStyle = ink(SKD); circ(g, 0.2, 7.2, 1.62); ell(g, 0.85, 10.15, 1.85, 2.5); for (const P of limbs) fillPoly(g, tubePoly(P, 0.82, 0.62)); ell(g, -0.2, 13.55, 0.5, 0.32);
    g.fillStyle = ink(SK); circ(g, 0.2, 7.2, 1.48); ell(g, 0.85, 10.15, 1.72, 2.36); for (const P of limbs) fillPoly(g, tubePoly(P, 0.66, 0.5)); ell(g, -0.2, 13.55, 0.38, 0.22);
    for (const P of limbs) { g.fillStyle = ink(SKD, 'print'); fillPoly(g, tubePoly(P, 0.74, 0.56)); g.fillStyle = ink(SK, 'print'); fillPoly(g, tubePoly(P, 0.6, 0.44)); }   // ножка и ручка поверх тела
    g.fillStyle = ink(SKD, 'print'); ell(g, -0.2, 13.55, 0.5, 0.32); circ(g, -1.2, 7.7, 0.38); g.fillStyle = ink(SK, 'print'); ell(g, -0.2, 13.55, 0.38, 0.22); circ(g, -1.2, 7.7, 0.27);   // стопа, кулачок
    g.fillStyle = ink('#6a4030', 'print'); fillPoly(g, tubePoly(quad([-0.9, 7.1], [-0.65, 6.92], [-0.4, 7.1], 6), 0.07)); g.fillStyle = ink(SKD, 'print'); ell(g, 0.8, 7.3, 0.24, 0.34); ell(g, -1.25, 6.7, 0.14, 0.2);   // закрытый глаз, ухо, носик
    g.fillStyle = ink('#d87878', 'print'); ell(g, -0.95, 6.3, 0.2, 0.08);
  }, 10.4, 16.2, 'navelFe');
  const B = piece((g, ink) => {                                                                                  // живот с пупком — после рождения
    stalk(g, ink, '#b07860', 0.9, 3.2, 0);
    tag(g, ink, 0, 1.9, T('пупок', 'navel'), '#7a3a2a');
    g.fillStyle = ink(C.skinD); g.beginPath(); g.roundRect(-2.35, 2.95, 4.7, 7.0, 1.4); g.fill();
    g.fillStyle = ink(C.skin); g.beginPath(); g.roundRect(-2.2, 3.1, 4.4, 6.7, 1.3); g.fill();
    g.fillStyle = ink('#4a7ad0'); g.fillRect(-2.2, 3.1, 4.4, 1.3);                                                       // шорты
    g.fillStyle = ink(C.skinD, 'print'); ell(g, 0, 6.2, 0.36, 0.48); g.fillStyle = ink('#8a5040', 'print'); ell(g, 0, 6.12, 0.18, 0.3);   // впуклый пупок
    g.fillStyle = ink('#fbe0cc', 'print'); fillPoly(g, tubePoly(quad([-0.4, 6.75], [0, 6.95], [0.4, 6.75], 6), 0.06));
    g.fillStyle = ink(C.skinD, 'print'); for (const s of [-1, 1]) circ(g, s * 1.2, 8.6, 0.12);                           // соски
  }, 6.4, 10.2, 'navelB');
  const M = piece((g, ink) => {                                                                                  // лупа: пуповина в разрезе
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink(FL); circ(g, 0, 14, 4.2);
    g.fillStyle = ink(JLD, 'print'); circ(g, 0, 14, 3.1); g.fillStyle = ink(JL, 'print'); circ(g, 0, 14, 2.95);          // студенистая оболочка
    g.fillStyle = ink('#8a2020', 'print'); circ(g, -0.2, 15.0, 1.05); g.fillStyle = ink('#d04040', 'print'); circ(g, -0.2, 15.0, 0.82);   // вена: еда и кислород к малышу
    for (const [x, y] of [[-1.3, 13.0], [1.1, 13.1]]) { g.fillStyle = ink('#2a3a8a', 'print'); circ(g, x, y, 0.68); g.fillStyle = ink('#4a6ad0', 'print'); circ(g, x, y, 0.5); }   // две артерии
    g.fillStyle = ink('#ffffff', 'print'); for (const [x, y] of [[-0.45, 15.3], [-1.45, 13.2], [0.95, 13.3]]) circ(g, x, y, 0.12);
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('пуповина', 'cord'), '#7a3a2a');
  }, 10, 18.8, 'navelM');
  return { layers: [L(U, V.dx, -0.9), L(Pl, V.dx, -0.8), L(Cd, V.dx, -0.74), L(Fe, V.dx, -0.68), L(B, V.bDx, -0.4), L(M, V.mDx, -0.4)], h: 18.8 };
}


// ---------- вода ----------
// как в учебнике: водный баланс тела. Слои: Bd силуэт тела → Wt вода внутри — 60 % → Gl стакан «2 л» → Wm долька арбуза «92 %» → M лупа → E молекула воды H₂O
// пути общие с pc-world.js: вода приходит с питьём, уходит с потом и дыханием; внутри тела вода бежит с кровью
export const WAT = (() => {
  const q = (a, b, c, n) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, v = 1 - u; return [0, 1].map((k) => v * v * a[k] + 2 * v * u * b[k] + u * u * c[k]); });
  return { dx: -1.6, gDx: -11.4, wDx: -7.4, mDx: 11.8, level: 8.3,
    drink: q([-9.8, 7.8], [-5.4, 14.6], [-0.15, 11.55], 20),
    sweat: [[[0.75, 12.9], [1.35, 12.4], [1.6, 11.0]], [[2.75, 6.0], [2.95, 5.0], [3.05, 3.8]]],
    breath: [[[0.25, 11.45], [1.6, 12.2], [2.8, 13.8]]],
    blood: [[0, 9.6], [1.1, 8.0], [0.9, 5.6], [0.95, 2.0], [0.7, 0.8], [0.6, 2.4], [0.3, 5.8], [-0.9, 6.0], [-0.95, 2.0], [-0.7, 0.8], [-0.6, 2.4], [-0.3, 5.8], [-1.1, 8.0], [0, 9.6]],
    mol: [0, 14.2] };
})();
function water() {
  const V = WAT, SIL = '#eef4f8', SILD = '#9ab8d0', WB = '#5aa8e8';
  const body = (g, d) => { circ(g, 0, 12.2, 1.35 + d); fillPoly(g, tubePoly([[0, 10.4], [0, 11.2]], 1.0 + 2 * d)); g.beginPath(); g.roundRect(-1.9 - d, 5.6 - d, 3.8 + 2 * d, 5.0 + 2 * d, 1.0); g.fill();
    for (const s of [-1, 1]) { fillPoly(g, tubePoly([[s * 1.65, 10.1], [s * 2.6, 7.4], [s * 2.85, 5.3]], 0.95 + 2 * d, 0.75 + 2 * d)); fillPoly(g, tubePoly([[s * 0.9, 6.0], [s * 0.95, 0.5]], 1.35 + 2 * d, 1.05 + 2 * d)); ell(g, s * 1.05, 0.45, 0.75 + d, 0.3 + d); } };
  const Bd = piece((g, ink) => { g.fillStyle = ink(SILD); body(g, 0.13); g.fillStyle = ink(SIL); body(g, 0);
    g.fillStyle = ink('#7a8a9a', 'print'); for (const s of [-1, 1]) circ(g, s * 0.45, 12.35, 0.1); fillPoly(g, tubePoly(quad([-0.35, 11.75], [0, 11.55], [0.35, 11.75], 6), 0.05));
  }, 7.0, 13.8, 'waterBd');
  const Wt = piece((g, ink) => {                                                                                 // вода внутри
    g.save(); g.beginPath(); g.moveTo(-4, 0); g.lineTo(4, 0); for (let i = 0; i <= 24; i++) { const x = 4 - i / 3; g.lineTo(x, V.level + 0.18 * Math.sin(x * 2.4)); } g.closePath(); g.clip();
    const trunk = (d) => { g.beginPath(); g.roundRect(-1.9 - d, 5.6 - d, 3.8 + 2 * d, 5.0 + 2 * d, 1.0); g.fill(); for (const s of [-1, 1]) { fillPoly(g, tubePoly([[s * 0.9, 6.0], [s * 0.95, 0.5]], 1.35 + 2 * d, 1.05 + 2 * d)); ell(g, s * 1.05, 0.45, 0.75 + d, 0.3 + d); } };
    g.fillStyle = ink('#3a88c8'); trunk(-0.08); g.fillStyle = ink(WB); trunk(-0.2); g.restore();
    g.fillStyle = ink('#bfe2fa', 'print'); for (const [x, y] of [[-1.2, 7.2], [1.3, 6.4], [-0.6, 3.2], [0.8, 1.6]]) ell(g, x, y, 0.16, 0.26);
    g.save(); g.translate(0, 6.85); g.scale(1, -1); g.font = '900 1.2px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#ffffff', 'print'); g.fillText('60%', 0, 0.42); g.restore();
  }, 7.0, 13.8, 'waterWt');
  const Gl = piece((g, ink) => {                                                                                 // стакан
    stalk(g, ink, '#7a8a9a', 0.7, 3.3, 0);
    g.fillStyle = ink(SILD); fillPoly(g, [[-1.1, 3.1], [1.1, 3.1], [1.45, 7.6], [-1.45, 7.6]]);
    g.fillStyle = ink('#f2f8fc'); fillPoly(g, [[-0.98, 3.24], [0.98, 3.24], [1.3, 7.5], [-1.3, 7.5]]);
    g.fillStyle = ink('#7ac0ee', 'print'); fillPoly(g, [[-0.98, 3.24], [0.98, 3.24], [1.2, 6.4], [-1.2, 6.4]]);
    g.fillStyle = ink('#ffffff', 'print'); fillPoly(g, tubePoly([[-0.8, 3.6], [-1.02, 7.0]], 0.14));
    g.save(); g.translate(0.1, 4.5); g.scale(1, -1); g.font = '900 0.85px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#ffffff', 'print'); g.fillText(T('2 л', '2 L'), 0, 0.3); g.restore();
  }, 3.4, 7.8, 'waterGl');
  const Wm = piece((g, ink) => {                                                                                 // долька арбуза
    stalk(g, ink, '#3a7a3a', 0.6, 2.0, 0);
    g.fillStyle = ink('#2a7a3a'); fillPoly(g, [[-2.0, 3.7], ...arcPts(0, 3.7, 2.0, Math.PI, 2 * Math.PI, 24), [2.0, 3.7]]);
    g.fillStyle = ink('#eaf4d8'); fillPoly(g, arcPts(0, 3.7, 1.78, Math.PI, 2 * Math.PI, 24));
    g.fillStyle = ink('#e8505a'); fillPoly(g, arcPts(0, 3.7, 1.6, Math.PI, 2 * Math.PI, 24));
    g.fillStyle = ink('#2a1a1a', 'print'); for (const [x, y] of [[-0.9, 3.1], [-0.3, 2.6], [0.4, 2.7], [1.0, 3.15], [0, 3.3]]) ell(g, x, y, 0.08, 0.13);
    g.save(); g.translate(0, 2.95); g.scale(1, -1); g.font = '900 0.62px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#ffffff', 'print'); g.fillText('92%', 0, 0.2); g.restore();
  }, 4.4, 4.0, 'waterWm');
  const M = piece((g, ink) => {                                                                                  // лупа
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#d6ecf8'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#b8d8ee', 'print'); for (const [x, y, a] of [[-2.6, 16.4, 0.4], [2.7, 16.0, -0.6], [-2.8, 11.6, 2.2], [2.6, 11.8, 3.6]]) { circ(g, x, y, 0.45); for (const s of [-1, 1]) circ(g, x + Math.cos(a + s * 0.95 - Math.PI / 2) * 0.55, y + Math.sin(a + s * 0.95 - Math.PI / 2) * 0.55, 0.3); }   // соседние молекулы
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('молекула', 'molecule'), '#7a3a2a');
  }, 10, 18.8, 'waterM');
  const E = piece((g, ink) => {                                                                                  // H₂O
    const [x, y] = V.mol, H = [[x - 1.55, y - 1.25], [x + 1.55, y - 1.25]];
    g.fillStyle = ink('#a8a8b8'); for (const [a, b] of H) circ(g, a, b, 1.0); g.fillStyle = ink('#9a2a2a'); circ(g, x, y, 1.6);
    g.fillStyle = ink('#f6f6fa'); for (const [a, b] of H) circ(g, a, b, 0.88); g.fillStyle = ink('#e0504a'); circ(g, x, y, 1.48);
    g.fillStyle = ink('#ffffff', 'print'); ell(g, x - 0.5, y + 0.55, 0.35, 0.22);
    for (const [ch, a, b, c] of [['O', x, y, '#ffffff'], ['H', ...H[0], '#6a6a7a'], ['H', ...H[1], '#6a6a7a']]) { g.save(); g.translate(a, b); g.scale(1, -1); g.font = '900 0.95px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink(c, 'print'); g.fillText(ch, 0, 0.34); g.restore(); }
  }, 6, 16.4, 'waterE');
  return { layers: [L(Bd, V.dx, -0.7), L(Wt, V.dx, -0.6), L(Gl, V.gDx, -0.5), L(Wm, V.wDx, -0.4), L(M, V.mDx, -0.45), L(E, V.mDx, -0.3)], h: 18.8 };
}


// ---------- витамины ----------
// как в учебнике: откуда витамин и кому он помогает. Слои: Fd стойка с едой (морковь, апельсин, солнце) → P столбик → VA/VC/VD значки витаминов → Og стойка с органами (глаз, ранка с пластырем, кость) → M лупа: кожа делает витамин D на солнце
// пути общие с pc-world.js: от еды через значок к органу бегут точки цвета витамина
export const VIT = {
  fDx: -8.8, pDx: -2.1, oDx: 4.8, mDx: 12.8, ys: [13.2, 9.3, 5.3], cols: ['#f08a2a', '#f2c23a', '#5aa8e8'],
  lanes: [13.2, 9.3, 5.3].map((y) => [[-5.4, y], [-1.2, y], [1.2, y], [5.6, y]]),
  uv: [-2.0, 0, 2.0].map((x) => [[x + 0.6, 18.0], [x, 15.4]]), dDot: [-1.4, 0.4, 2.0].map((x) => [[x, 15.0], [x - 0.2, 12.4]]),
};
function vitamins() {
  const V = VIT;
  const Fd = piece((g, ink) => {                                                                                 // еда и солнце
    g.fillStyle = ink('#8a6a4a'); g.fillRect(-0.3, 0, 0.6, 13.0); for (const y of V.ys) g.fillRect(-0.3, y - 0.2, 1.2, 0.4);
    g.fillStyle = ink('#3a8a3a'); for (const a of [-0.6, -0.1, 0.4]) fillPoly(g, tubePoly([[1.7, 14.0], [1.7 + Math.sin(a) * 1.0, 14.0 + Math.cos(a) * 1.2]], 0.36, 0.12));   // ботва
    g.fillStyle = ink('#c05a10'); fillPoly(g, tubePoly([[1.7, 13.95], [-1.7, 12.2]], 1.3, 0.2)); g.fillStyle = ink('#f08a2a'); fillPoly(g, tubePoly([[1.65, 13.9], [-1.6, 12.25]], 1.12, 0.12));   // морковь
    g.fillStyle = ink('#c05a10', 'print'); for (const u of [0.25, 0.45, 0.65]) { const x = 1.65 - 3.15 * u, y = 13.9 - 1.45 * u; fillPoly(g, tubePoly([[x - 0.12, y + 0.3], [x + 0.08, y - 0.3]], 0.05)); }
    g.fillStyle = ink('#d07a10'); circ(g, 0, 9.3, 1.6); g.fillStyle = ink('#fbe8b0'); circ(g, 0, 9.3, 1.45); g.fillStyle = ink('#f2a030', 'print'); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; fillPoly(g, [[0, 9.3], [Math.cos(a + 0.08) * 1.3, 9.3 + Math.sin(a + 0.08) * 1.3], [Math.cos(a + Math.PI / 4 - 0.08) * 1.3, 9.3 + Math.sin(a + Math.PI / 4 - 0.08) * 1.3]]); }   // апельсин в разрезе
    g.fillStyle = ink('#e0a010'); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; fillPoly(g, tubePoly([[Math.cos(a) * 1.1, 5.3 + Math.sin(a) * 1.1], [Math.cos(a) * 1.75, 5.3 + Math.sin(a) * 1.75]], 0.26, 0.08)); }
    g.fillStyle = ink('#ffd040'); circ(g, 0, 5.3, 1.2); g.fillStyle = ink('#a06010', 'print'); for (const s of [-1, 1]) circ(g, s * 0.4, 5.45, 0.1); fillPoly(g, tubePoly(quad([-0.4, 5.0], [0, 4.75], [0.4, 5.0], 6), 0.06));   // солнышко
  }, 4.6, 15.2, 'vitFd');
  const P = piece((g, ink) => { g.fillStyle = ink('#8a6a4a'); g.fillRect(-0.3, 0, 0.6, 13.0); }, 2, 13.2, 'vitP');
  const badge = (i, ch) => piece((g, ink) => {                                                                   // значок витамина
    const y = V.ys[i], c = V.cols[i]; g.fillStyle = ink(P2.shade(c, -0.3)); circ(g, 0, y, 1.12); g.fillStyle = ink(c); circ(g, 0, y, 0.98);
    g.fillStyle = ink('#ffffff', 'print'); circ(g, 0, y, 0.72); g.save(); g.translate(0, y); g.scale(1, -1); g.font = '900 1.1px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink(P2.shade(c, -0.35), 'print'); g.fillText(ch, 0, 0.4); g.restore();
  }, 2.6, 14.6, 'vitV' + ch);
  const B = [badge(0, 'A'), badge(1, 'C'), badge(2, 'D')];
  const Og = piece((g, ink) => {                                                                                 // кому помогает
    g.fillStyle = ink('#8a6a4a'); g.fillRect(-0.3, 0, 0.6, 13.0); for (const y of V.ys) g.fillRect(-0.9, y - 0.2, 1.2, 0.4);
    const eye = [...bez([-1.9, 13.2], [-0.9, 14.5], [0.9, 14.5], [1.9, 13.2], 12), ...bez([1.9, 13.2], [0.9, 11.9], [-0.9, 11.9], [-1.9, 13.2], 12).slice(1)];
    g.fillStyle = ink('#7a5a4a'); fillPoly(g, eye.map(([x, y]) => [x * 1.08, 13.2 + (y - 13.2) * 1.15])); g.fillStyle = ink('#ffffff'); fillPoly(g, eye);   // глаз — видеть в сумерках
    g.fillStyle = ink('#4a8a5a', 'print'); circ(g, 0, 13.2, 0.62); g.fillStyle = ink('#1a1a1a', 'print'); circ(g, 0, 13.2, 0.3); g.fillStyle = ink('#ffffff', 'print'); circ(g, 0.15, 13.38, 0.1);
    g.fillStyle = ink(C.skinD); g.beginPath(); g.roundRect(-1.9, 8.2, 3.8, 2.2, 0.6); g.fill(); g.fillStyle = ink(C.skin); g.beginPath(); g.roundRect(-1.78, 8.32, 3.56, 1.96, 0.5); g.fill();   // кожа с ранкой
    g.save(); g.translate(0, 9.3); g.rotate(-0.3); g.fillStyle = ink('#e0b080', 'print'); g.beginPath(); g.roundRect(-1.4, -0.42, 2.8, 0.84, 0.4); g.fill(); g.fillStyle = ink('#f6e0c0', 'print'); g.fillRect(-0.45, -0.36, 0.9, 0.72);
    g.fillStyle = ink('#c09060', 'print'); for (const x of [-1.0, -0.7, 0.7, 1.0]) for (const y of [-0.15, 0.15]) circ(g, x, y, 0.04); g.restore();   // пластырь
    g.fillStyle = ink(C.boneD); for (const s of [-1, 1]) { circ(g, s * 1.55, 5.6, 0.5); circ(g, s * 1.55, 5.0, 0.5); } g.fillRect(-1.5, 4.95, 3.0, 0.7);
    g.fillStyle = ink(C.bone); for (const s of [-1, 1]) { circ(g, s * 1.55, 5.6, 0.38); circ(g, s * 1.55, 5.0, 0.38); } g.fillRect(-1.5, 5.06, 3.0, 0.48);   // крепкая кость
  }, 4.6, 15.2, 'vitOg');
  const M = piece((g, ink) => {                                                                                  // лупа: кожа делает витамин D
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#bfe0f8'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#f2c8a8', 'print'); fillPoly(g, [...arcPts(0, 14, 4.15, Math.PI + 0.2, 2 * Math.PI - 0.2, 20), [4.05, 15.0], [-4.05, 15.0]]);   // кожа
    g.fillStyle = ink('#e0a080', 'print'); fillPoly(g, tubePoly([[-4.0, 15.0], [4.0, 15.0]], 0.22)); fillPoly(g, tubePoly([[-3.9, 13.4], [3.9, 13.4]], 0.06));
    g.fillStyle = ink('#d04040', 'print'); fillPoly(g, tubePoly([[-3.6, 11.8], [-1.2, 12.2], [1.4, 11.7], [3.6, 12.1]], 0.32));   // сосуд уносит витамин к костям
    g.fillStyle = ink('#ffd040', 'print'); circ(g, 2.4, 17.2, 0.55);
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('витамин D', 'vitamin D'), '#7a3a2a');
  }, 10, 18.8, 'vitM');
  return { layers: [L(Fd, V.fDx, -0.6), L(P, V.pDx, -0.62), ...B.map((b) => L(b, V.pDx, -0.4)), L(Og, V.oDx, -0.6), L(M, V.mDx, -0.4)], h: 18.8 };
}


// ---------- тарелка ----------
// как в учебнике: «здоровая тарелка». Слои: Pb тарелка на подставке → Sv половина: овощи и фрукты → Sg четверть: каша и хлеб → Sp четверть: белок → Fk вилка → M лупа: белки, углеводы, жиры → Fl огонёк углеводов
// пути общие с pc-world.js: части тарелки по очереди выдвигаются, огонёк топлива горит
export const PLATEP = { dx: -1.6, fDx: -9.8, mDx: 12.8, c: [0, 9.6], R: 4.45, flame: [0, 14.0], sp: [[[0, 15.6], [0.3, 17.4]], [[0.3, 15.4], [-0.5, 17.2]]] };
function plate() {
  const V = PLATEP, [cx, cy] = V.c;
  const Pb = piece((g, ink) => {                                                                                 // тарелка
    stalk(g, ink, '#8a8a9a', 1.0, 4.4, 0);
    g.fillStyle = ink('#b8b8c8'); circ(g, cx, cy, 5.5); g.fillStyle = ink('#ffffff'); circ(g, cx, cy, 5.35);
    g.fillStyle = ink('#e6e6f0', 'print'); circ(g, cx, cy, 4.75); g.fillStyle = ink('#f6f6fa', 'print'); circ(g, cx, cy, 4.6);
    g.fillStyle = ink('#c8c8e0', 'print'); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; circ(g, cx + Math.cos(a) * 5.05, cy + Math.sin(a) * 5.05, 0.07); }
  }, 11.4, 15.2, 'plateB');
  const wedge = (a0, a1, col, colD, draw, label, name) => piece((g, ink) => {
    const m = (a0 + a1) / 2, ox = Math.cos(m) * 0.12, oy = Math.sin(m) * 0.12, P = [[cx + ox, cy + oy], ...arcPts(cx + ox, cy + oy, V.R, a0, a1, 24)];
    g.fillStyle = ink(colD); fillPoly(g, P.map(([x, y]) => [cx + (x - cx) * 1.02, cy + (y - cy) * 1.02])); g.fillStyle = ink(col); fillPoly(g, P.map(([x, y]) => [cx + (x - cx) * 0.97 + ox * 0.03, cy + (y - cy) * 0.97 + oy * 0.03]));
    draw(g, ink);
    const [lx, ly] = label[1]; g.save(); g.translate(lx, ly); g.scale(1, -1); g.font = '900 0.58px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink(P2.shade(colD, -0.3), 'print'); g.fillText(label[0], 0, 0); g.restore();
  }, 11.4, 15.2, name);
  const Sv = wedge(Math.PI / 2, Math.PI * 1.5, '#d8f0c8', '#7ab060', (g, ink) => {                               // овощи и фрукты — половина
    g.fillStyle = ink('#4a7a2a', 'print'); fillPoly(g, tubePoly([[-2.4, 9.8], [-2.3, 11.0]], 0.32)); g.fillStyle = ink('#3a9a3a', 'print'); for (const [x, y] of [[-2.8, 11.2], [-2.3, 11.6], [-1.8, 11.2], [-2.3, 11.1]]) circ(g, x, y, 0.45);   // брокколи
    g.fillStyle = ink('#e0403a', 'print'); circ(g, -1.25, 8.4, 0.72); g.fillStyle = ink('#3a8a3a', 'print'); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; fillPoly(g, tubePoly([[-1.25, 8.95], [-1.25 + Math.cos(a) * 0.3, 8.95 + Math.sin(a) * 0.22]], 0.08)); }   // помидор
    g.fillStyle = ink('#f08a2a', 'print'); for (const d of [0, 0.42, 0.84]) fillPoly(g, tubePoly([[-3.6 + d, 7.6], [-3.1 + d, 9.4]], 0.24, 0.16));   // морковные палочки
    g.fillStyle = ink('#d8303a', 'print'); circ(g, -1.1, 12.0, 0.62); g.fillStyle = ink('#6a4a2a', 'print'); fillPoly(g, tubePoly([[-1.1, 12.5], [-1.0, 12.95]], 0.06)); g.fillStyle = ink('#3a9a3a', 'print'); ell(g, -0.8, 12.85, 0.22, 0.1);   // яблоко
  }, [T('овощи', 'veggies'), [-1.9, 6.95]], 'plateSv');
  const Sg = wedge(0, Math.PI / 2, '#f8e8c0', '#c8a060', (g, ink) => {                                           // каша и хлеб — четверть
    g.fillStyle = ink('#a8702a', 'print'); g.beginPath(); g.roundRect(0.9, 10.1, 1.9, 1.7, [0.7, 0.7, 0.15, 0.15]); g.fill(); g.fillStyle = ink('#f2d8a0', 'print'); g.beginPath(); g.roundRect(1.05, 10.25, 1.6, 1.4, [0.6, 0.6, 0.1, 0.1]); g.fill();   // хлеб
    g.fillStyle = ink('#fffaf0', 'print'); for (let i = 0; i < 14; i++) ell(g, 3.0 + (i * 37 % 10) / 10, 10.1 + (i * 23 % 10) / 10, 0.14, 0.07);   // рис
  }, [T('каша', 'grains'), [1.6, 12.55]], 'plateSg');
  const Sp = wedge(-Math.PI / 2, 0, '#f8d0c8', '#c86a5a', (g, ink) => {                                          // белок — четверть
    g.fillStyle = ink('#f09070', 'print'); ell(g, 2.0, 7.85, 1.05, 0.5); fillPoly(g, [[2.95, 7.85], [3.55, 8.3], [3.55, 7.4]]); g.fillStyle = ink('#1a1a1a', 'print'); circ(g, 1.35, 7.95, 0.07);   // рыба
    g.fillStyle = ink('#ffffff', 'print'); ell(g, 3.1, 7.0, 0.62, 0.48); g.fillStyle = ink('#f2b020', 'print'); circ(g, 3.05, 7.0, 0.24);   // яйцо
    g.fillStyle = ink('#8a4a2a', 'print'); for (const [x, y] of [[1.2, 6.6], [1.6, 6.3], [1.0, 6.1], [1.45, 5.85]]) ell(g, x, y, 0.2, 0.13);   // фасоль
  }, [T('белок', 'protein'), [2.3, 8.85]], 'plateSp');
  const Fk = piece((g, ink) => {                                                                                 // вилка
    g.fillStyle = ink('#8a8a9a'); fillPoly(g, tubePoly([[0, 0], [0, 9.2]], 0.62, 0.42)); g.beginPath(); g.roundRect(-0.85, 9.0, 1.7, 1.0, 0.4); g.fill(); for (const x of [-0.65, -0.22, 0.22, 0.65]) fillPoly(g, tubePoly([[x, 9.6], [x, 12.2]], 0.26, 0.2));
    g.fillStyle = ink('#d8d8e4'); fillPoly(g, tubePoly([[0, 0.1], [0, 9.2]], 0.44, 0.28)); g.beginPath(); g.roundRect(-0.72, 9.12, 1.44, 0.78, 0.34); g.fill(); for (const x of [-0.65, -0.22, 0.22, 0.65]) fillPoly(g, tubePoly([[x, 9.7], [x, 12.1]], 0.14, 0.1));
  }, 2.4, 12.6, 'plateFk');
  const M = piece((g, ink) => {                                                                                  // лупа: Б, У, Ж
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#fbf4e2'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#b0503a', 'print'); for (const [x, y] of [[-3.0, 13.6], [-2.0, 13.6], [-2.5, 14.3], [-3.0, 15.0], [-2.0, 15.0]]) { g.beginPath(); g.roundRect(x - 0.46, y - 0.3, 0.92, 0.6, 0.08); g.fill(); }   // кирпичики — белки строят
    g.fillStyle = ink('#5a8a3a', 'print'); g.beginPath(); g.roundRect(1.9, 13.4, 1.5, 2.2, 0.2); g.fill(); g.fillRect(2.4, 15.6, 0.5, 0.25); g.fillStyle = ink('#c8e8a8', 'print'); g.fillRect(2.05, 13.55, 1.2, 1.4);   // батарейка — жиры запасают
    g.fillStyle = ink('#3a3a3a', 'print'); for (const [x, ch] of [[-2.5, T('Б', 'P')], [0, T('У', 'C')], [2.65, T('Ж', 'F')]]) { g.save(); g.translate(x, 11.9); g.scale(1, -1); g.font = '900 0.95px Rubik, sans-serif'; g.textAlign = 'center'; g.fillText(ch, 0, 0); g.restore(); }
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('Б · У · Ж', 'P · C · F'), '#7a3a2a');
  }, 10, 18.8, 'plateM');
  const Fl = piece((g, ink) => {                                                                                 // огонёк — углеводы, быстрое топливо
    const [x, y] = V.flame, P = [...bez([x, y], [x - 1.0, y + 0.4], [x - 0.6, y + 1.4], [x, y + 2.2], 10), ...bez([x, y + 2.2], [x + 0.6, y + 1.4], [x + 1.0, y + 0.4], [x, y], 10).slice(1)];
    g.fillStyle = ink('#e0602a'); fillPoly(g, P); g.fillStyle = ink('#ffc040'); fillPoly(g, P.map(([a, b]) => [x + (a - x) * 0.6, y + (b - y) * 0.62]));
  }, 3, 16.4, 'plateFl');
  return { layers: [L(Pb, V.dx, -0.8), L(Sv, V.dx, -0.7), L(Sg, V.dx, -0.7), L(Sp, V.dx, -0.7), L(Fk, V.fDx, -0.5), L(M, V.mDx, -0.45), L(Fl, V.mDx, -0.3)], h: 18.8 };
}


// ---------- энергия ----------
// как в учебнике: энергетический баланс. Слои: Sb стойка весов → Bm коромысло с чашами: слева еда, справа траты (сердце, мозг, бег) → Bc доска «ккал в 1 г» → Bf/Bp/Bu столбики жиры 9, белки 4, углеводы 4 → M лупа: жировая клетка → Dr капля жира (растёт, когда еды больше, чем трат)
// пути общие с pc-world.js: энергия из еды перелетает на траты; весы качаются
export const ENG = {
  Z: 1.35, sDx: -6.8, bDx: 3.8, mDx: 12.8, piv: [0, 8.8 * 1.35], base: 6.4, bx: [-1.8, 0, 1.8], kcal: [9, 4, 4], cols: ['#f2c23a', '#e0604a', '#c89a5a'], drop: [-0.4, 13.8],
  arc: Array.from({ length: 21 }, (_, i) => { const u = i / 20; return [(-4.0 + 8.0 * u) * 1.35, (7.6 + 2.4 * Math.sin(Math.PI * u)) * 1.35]; }),
};
function energy() {
  const V = ENG, WD = '#8a6a4a', WL = '#c9a070';
  const Sb = piece((g, ink) => {                                                                                 // стойка
    g.scale(V.Z, V.Z); const piv = [0, 8.8];
    g.fillStyle = ink(WD); fillPoly(g, [[-1.8, 0], [1.8, 0], [1.2, 0.7], [-1.2, 0.7]]); g.fillRect(-0.32, 0.5, 0.64, 8.3); circ(g, ...piv, 0.55);
    g.fillStyle = ink(WL); fillPoly(g, [[-1.65, 0.08], [1.65, 0.08], [1.1, 0.6], [-1.1, 0.6]]); g.fillRect(-0.2, 0.6, 0.4, 8.1); circ(g, ...piv, 0.4);
  }, 4 * V.Z, 9.6 * V.Z, 'energySb');
  const Bm = piece((g, ink) => {                                                                                 // коромысло с чашами
    g.scale(V.Z, V.Z);
    g.fillStyle = ink(WD); fillPoly(g, tubePoly([[-4.3, 8.8], [4.3, 8.8]], 0.42));
    for (const s of [-1, 1]) { const x = s * 4.0; g.fillStyle = ink('#6a6a6a'); fillPoly(g, tubePoly([[x, 8.8], [x, 6.3]], 0.12));
      g.fillStyle = ink('#a08a5a'); fillPoly(g, [...arcPts(x, 6.35, 1.75, Math.PI, 2 * Math.PI, 16), [x + 1.75, 6.35]]); g.fillStyle = ink('#d9c08a'); fillPoly(g, [...arcPts(x, 6.4, 1.6, Math.PI + 0.05, 2 * Math.PI - 0.05, 16)]); }   // чаши
    g.fillStyle = ink(WD); circ(g, 0, 8.8, 0.3);
    g.fillStyle = ink('#d8303a'); circ(g, -4.8, 6.85, 0.5); g.fillStyle = ink('#3a9a3a', 'print'); ell(g, -4.6, 7.4, 0.16, 0.08);   // еда: яблоко, хлеб, сыр
    g.fillStyle = ink('#a8702a'); g.beginPath(); g.roundRect(-4.2, 6.35, 1.0, 1.0, [0.4, 0.4, 0.1, 0.1]); g.fill(); g.fillStyle = ink('#f2d8a0', 'print'); g.beginPath(); g.roundRect(-4.1, 6.45, 0.8, 0.8, [0.32, 0.32, 0.06, 0.06]); g.fill();
    g.fillStyle = ink('#f6d04a'); fillPoly(g, [[-3.2, 6.3], [-2.4, 6.3], [-2.4, 7.1]]);
    g.fillStyle = ink('#e0404a'); const hx = 3.3, hy = 6.75; fillPoly(g, [...bez([hx, hy - 0.4], [hx - 0.6, hy], [hx - 0.4, hy + 0.5], [hx, hy + 0.25], 6), ...bez([hx, hy + 0.25], [hx + 0.4, hy + 0.5], [hx + 0.6, hy], [hx, hy - 0.4], 6).slice(1)]);   // траты: сердце, мозг, кроссовок
    g.fillStyle = ink('#f0a0b0'); ell(g, 4.4, 6.95, 0.55, 0.4); g.fillStyle = ink('#c07080', 'print'); fillPoly(g, tubePoly([[4.1, 6.8], [4.3, 7.1], [4.6, 6.85]], 0.04));
    g.fillStyle = ink('#4a7ad0'); fillPoly(g, [[3.55, 6.3], [5.0, 6.35], [5.0, 6.6], [4.3, 6.75], [3.8, 6.9], [3.55, 6.7]]);
    for (const [x, txt] of [[-4.0, T('еда', 'food')], [4.0, T('траты', 'used')]]) { g.save(); g.translate(x, 5.25); g.scale(1, -1); g.font = '900 0.55px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#5a3a24', 'print'); g.fillText(txt, 0, 0); g.restore(); }
  }, 12 * V.Z, 9.6 * V.Z, 'energyBm');
  const Bc = piece((g, ink) => {                                                                                 // доска «ккал в 1 г»
    stalk(g, ink, WD, 0.8, 4.9, 0);
    g.fillStyle = ink('#c9b48a'); g.beginPath(); g.roundRect(-3.0, 4.8, 6.0, 9.8, 0.4); g.fill(); g.fillStyle = ink('#fbf4e2'); g.beginPath(); g.roundRect(-2.85, 4.95, 5.7, 9.5, 0.3); g.fill();
    g.fillStyle = ink('#5a3a24', 'print'); fillPoly(g, tubePoly([[-2.5, V.base], [2.5, V.base]], 0.06));
    const txt = (x, y, s, f) => { g.save(); g.translate(x, y); g.scale(1, -1); g.font = `900 ${f}px Rubik, sans-serif`; g.textAlign = 'center'; g.fillText(s, 0, 0); g.restore(); };
    txt(0, 13.85, T('ккал в 1 г', 'kcal in 1 g'), 0.52);
    V.bx.forEach((x, i) => { txt(x, V.base + V.kcal[i] * 0.7 + 0.2, String(V.kcal[i]), 0.6); txt(x, 5.6, [T('Ж', 'F'), T('Б', 'P'), T('У', 'C')][i], 0.6); });
  }, 6.4, 14.8, 'energyBc');
  const bar = (i) => piece((g, ink) => { const x = V.bx[i], h = V.kcal[i] * 0.7; g.fillStyle = ink(P2.shade(V.cols[i], -0.25)); g.fillRect(x - 0.62, V.base, 1.24, h); g.fillStyle = ink(V.cols[i]); g.fillRect(x - 0.5, V.base + 0.06, 1.0, h - 0.12); }, 6.4, 14.8, 'energyB' + i);
  const Bars = [0, 1, 2].map(bar);
  const M = piece((g, ink) => {                                                                                  // лупа: жировая клетка
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#fbeedd'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#e8c890', 'print'); for (const [x, y] of [[-3.4, 16.8], [3.5, 16.6], [-3.6, 11.4], [3.4, 11.2]]) circ(g, x, y, 1.0);   // соседние клетки
    g.fillStyle = ink('#c9a060', 'print'); circ(g, 0, 14, 3.35); g.fillStyle = ink('#fff4dc', 'print'); circ(g, 0, 14, 3.2);
    g.fillStyle = ink('#a070c8', 'print'); ell(g, 2.55, 15.4, 0.32, 0.6);                                              // ядро прижато к краю
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('запас энергии', 'energy store'), '#7a3a2a');
  }, 12, 18.8, 'energyM');
  const Dr = piece((g, ink) => {                                                                                 // капля жира
    const [x, y] = V.drop; g.fillStyle = ink('#d8a020'); circ(g, x, y, 2.5); g.fillStyle = ink('#f6d04a'); circ(g, x, y, 2.38);
    g.fillStyle = ink('#fff0a8', 'print'); ell(g, x - 0.8, y + 0.9, 0.7, 0.4);
  }, 6, 16.6, 'energyDr');
  return { layers: [L(Sb, V.sDx, -0.6), L(Bm, V.sDx, -0.5), L(Bc, V.bDx, -0.7), ...Bars.map((b) => L(b, V.bDx, -0.55)), L(M, V.mDx, -0.45), L(Dr, V.mDx, -0.3)], h: 18.8 };
}


// ---------- жираф ----------
// как в учебнике: в шее жирафа и человека по семь позвонков. Слои: Tr акация → Gf жираф с позвонками в шее и артерией → Ht сердце жирафа (качает кровь вверх) → Tg язык (тянется к листьям) → Hm человек: тоже 7 позвонков
export const GRF = {
  gDx: -6.4, hDx: 9.8, heart: [1.55, 7.1], mouth: [6.15, 15.05],
  artery: [[[1.6, 7.4], [2.3, 8.5], [3.0, 10.6], [3.8, 12.8], [4.5, 14.7], [5.2, 15.3]]],
};
function giraffe() {
  const V = GRF, Y = '#f2c14e', D = '#b0703a';
  const Tr = piece((g, ink) => { g.fillStyle = ink('#6a4a2a'); fillPoly(g, tubePoly([[8.8, 0], [8.6, 10.0], [8.3, 15.0]], 0.7, 0.35)); g.fillStyle = ink('#3a8a3a'); ell(g, 8.3, 15.7, 1.9, 0.9); ell(g, 9.6, 15.3, 1.4, 0.65); g.fillStyle = ink('#5ab04a', 'print'); for (let i = 0; i < 9; i++) circ(g, 6.8 + i * 0.5, 15.6 + 0.3 * Math.sin(i * 1.7), 0.16); }, 24, 17.4, 'grTr');
  const Gf = piece((g, ink) => {                                                                                 // жираф
    const sh = (c, d) => { g.fillStyle = ink(c); ell(g, 0, 7.2, 3.0 + d, 1.6 + d); for (const [x0, x1] of [[2.1, 2.3], [1.3, 1.4], [-1.6, -1.7], [-2.3, -2.5]]) fillPoly(g, tubePoly([[x0, 6.6], [x1, 0.5]], 0.5 + 2 * d, 0.36 + 2 * d));
      fillPoly(g, tubePoly([[1.8, 7.8], [3.1, 11.0], [4.5, 14.8], [5.0, 15.3]], 1.6 + 2 * d, 0.85 + 2 * d)); g.save(); g.translate(5.15, 15.35); g.rotate(-0.25); ell(g, 0, 0, 1.25 + d, 0.58 + d); g.restore();
      fillPoly(g, tubePoly([[-2.9, 7.7], [-3.5, 5.4]], 0.14 + 2 * d)); for (const x of [4.55, 4.95]) { fillPoly(g, tubePoly([[x, 15.6], [x - 0.15, 16.6]], 0.16 + 2 * d)); circ(g, x - 0.15, 16.65, 0.17 + d); } };
    sh('#8a5a2a', 0.1); sh(Y, 0);
    g.fillStyle = ink(D, 'print'); for (const [x, y, r] of [[-1.8, 7.6, 0.55], [-0.6, 6.7, 0.6], [0.6, 7.8, 0.5], [1.6, 6.6, 0.45], [-2.2, 6.5, 0.4], [0.0, 8.2, 0.35], [-1.0, 7.9, 0.4]]) fillPoly(g, blob(x, y, r, r * 0.8, 0.25, x + y));
    g.fillStyle = ink('#3a2a1a'); for (const [x0, x1] of [[2.1, 2.3], [1.3, 1.4], [-1.6, -1.7], [-2.3, -2.5]]) g.fillRect(x1 - 0.24, 0.1, 0.48, 0.42); ell(g, -3.55, 5.2, 0.18, 0.4);
    const v0 = [2.0, 8.6], v1 = [4.4, 14.5]; g.fillStyle = ink('#fbf4e2', 'print');                     // 7 позвонков
    for (let i = 0; i < 7; i++) { const k0 = i / 7 + 0.015, k1 = (i + 1) / 7 - 0.015, a = [v0[0] + (v1[0] - v0[0]) * k0, v0[1] + (v1[1] - v0[1]) * k0], b = [v0[0] + (v1[0] - v0[0]) * k1, v0[1] + (v1[1] - v0[1]) * k1]; fillPoly(g, tubePoly([a, b], 0.38));
      g.save(); g.translate((a[0] + b[0]) / 2 - 0.45, (a[1] + b[1]) / 2 - 0.1); g.scale(1, -1); g.font = '900 0.34px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#6a3a1a', 'print'); g.fillText(String(i + 1), 0, 0); g.restore(); g.fillStyle = ink('#fbf4e2', 'print'); }
    g.fillStyle = ink('#c02a2a', 'print'); fillPoly(g, tubePoly(V.artery[0].slice(1), 0.1));
    g.fillStyle = ink(C.ink, 'print'); circ(g, 4.9, 15.6, 0.1); g.fillStyle = ink('#8a5a2a', 'print'); ell(g, 6.05, 15.25, 0.08, 0.05);
  }, 13.4, 17.4, 'grGf');
  const Ht = piece((g, ink) => { const [x, y] = V.heart; g.fillStyle = ink('#a82a3a'); circ(g, x - 0.28, y + 0.25, 0.42); circ(g, x + 0.28, y + 0.25, 0.42); fillPoly(g, [[x - 0.68, y + 0.15], [x + 0.68, y + 0.15], [x, y - 0.7]]); g.fillStyle = ink('#f28a9a', 'print'); ell(g, x - 0.3, y + 0.35, 0.14, 0.09); }, 13.4, 17.4, 'grHt');
  const Tg = piece((g, ink) => { const [x, y] = V.mouth; g.fillStyle = ink('#4a2a5a'); fillPoly(g, tubePoly([[x - 0.1, y], [x + 0.6, y + 0.05], [x + 1.25, y + 0.25], [x + 1.45, y + 0.5]], 0.36, 0.24)); }, 13.4, 17.4, 'grTg');
  const Hm = piece((g, ink) => {                                                                                 // человек: тоже 7
    stalk(g, ink, '#7a5a3a', 0.9, 2.6, 0);
    tag(g, ink, 0, 1.4, T('7 позвонков', '7 vertebrae'), '#6a3a1a');
    const sh = (c, d) => { g.fillStyle = ink(c); g.beginPath(); g.roundRect(-2.4 - d, 2.5 - d, 4.8 + 2 * d, 3.2 + 2 * d, 1.0); g.fill(); fillPoly(g, tubePoly([[0, 5.4], [0, 7.8]], 1.3 + 2 * d)); circ(g, 0.15, 9.3, 1.65 + d); fillPoly(g, [[1.6 + d, 9.7], [2.1 + d, 9.1], [1.65, 8.9]]); };
    sh(C.skinD, 0.08); sh(C.skin, 0);
    g.fillStyle = ink('#3aa070'); g.beginPath(); g.roundRect(-2.4, 2.5, 4.8, 3.0, 1.0); g.fill(); g.fillStyle = ink(C.hair); fillPoly(g, [...arcPts(0.05, 9.45, 1.7, 0.55, Math.PI + 0.75, 16)]);
    g.fillStyle = ink(C.ink, 'print'); circ(g, 1.15, 9.55, 0.1);
    g.fillStyle = ink('#fbf4e2', 'print'); for (let i = 0; i < 7; i++) { const y = 5.35 + i * 0.36; g.beginPath(); g.roundRect(-0.55, y, 0.6, 0.3, 0.1); g.fill(); }
    g.save(); g.translate(1.15, 6.2); g.scale(1, -1); g.font = '900 0.5px Rubik, sans-serif'; g.textAlign = 'left'; g.fillStyle = ink('#6a3a1a', 'print'); g.fillText('1–7', 0, 0); g.restore();
  }, 9.6, 11.4, 'grHm');
  return { layers: [L(Tr, V.gDx, -0.72), L(Gf, V.gDx, -0.62), L(Ht, V.gDx, -0.55), L(Tg, V.gDx, -0.56), L(Hm, V.hDx, -0.6)], h: 18.8 };
}

// ---------- осьминог ----------
// как в учебнике: три сердца, голубая кровь, нервы в щупальцах, маскировка. Слои: Rk камень со щелью «с монетку» → Oc осьминог красный → Cm осьминог-песок (маскировка) → Hs/Hl/Hr три сердца → M лупа: голубая кровь
export const OCT = {
  oDx: -6.6, rDx: 4.0, mDx: 12.2, K: 1.3, body: [0, 6.6], hs: [0, 10.7], hl: [-1.05, 9.9], hr: [1.05, 9.9],
  blood: [[[-1.05, 9.9], [-0.5, 10.5], [0, 10.7], [0.05, 9.4], [0, 7.2], [-1.8, 5.4]], [[1.05, 9.9], [0.5, 10.5], [0, 10.7], [0.05, 9.4], [0.2, 7.2], [2.4, 5.0]], [[-2.6, 5.2], [-1.6, 7.4], [-1.3, 8.8], [-1.05, 9.9]], [[2.8, 5.0], [1.8, 7.4], [1.3, 8.8], [1.05, 9.9]]],
  mblood: [[[-4.0, 12.6], [-1.6, 13.4], [1.2, 14.2], [4.0, 15.0]]],
};
function octopus() {
  const V = OCT;
  const arms = Array.from({ length: 8 }, (_, i) => { const s = i < 4 ? -1 : 1, k = i < 4 ? i : 7 - i, x0 = s * (0.25 + k * 0.42), x1 = s * (1.4 + k * 1.15), y1 = 0.9 + (k % 2) * 0.6;
    const P = [[x0, 6.9], [x0 * 1.4, 4.8], [x1, y1 + 0.8]]; const c = arcPts(x1 + s * 0.45, y1 + 0.8, 0.45, s > 0 ? Math.PI : 0, s > 0 ? Math.PI * 2.4 : -Math.PI * 1.4, 8); return [...P, ...c]; });
  const shape = (g, ink, main, dark, camo) => { g.scale(V.K, V.K);
    const sh = (c, d) => { g.fillStyle = ink(c); ell(g, 0, 10.2, 2.25 + d, 2.9 + d); ell(g, 0, 7.4, 1.75 + d, 1.0 + d); for (const P of arms) fillPoly(g, tubePoly(P, 0.75 + 2 * d, 0.2 + 2 * d)); };
    sh(dark, 0.1); sh(main, 0);
    if (camo) { g.fillStyle = ink('#a89870', 'print'); for (let i = 0; i < 70; i++) { const x = Math.sin(i * 12.9898) * 5.5, y = 1 + Math.abs(Math.sin(i * 78.233)) * 12; circ(g, x, y, 0.12 + (i % 3) * 0.06); } }
    else { g.fillStyle = ink('#f2a090', 'print'); for (const P of arms) for (let k = 1; k < P.length - 2; k++) circ(g, P[k][0] + 0.18, P[k][1] - 0.1, 0.13); }
    g.fillStyle = ink('#f2d860', 'print'); for (const P of arms) fillPoly(g, tubePoly(P.slice(0, 4), 0.07)); fillPoly(g, tubePoly(arcPts(0, 7.7, 0.55, 0, Math.PI * 2 - 0.3, 12), 0.12));   // нервы и мозг-кольцо
    g.fillStyle = ink('#fbe8e0', 'print'); circ(g, 0, 10.4, 1.75); g.fillStyle = ink('#c86a8a', 'print'); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) fillPoly(g, tubePoly([[s * 1.0, 10.6 + k * 0.22], [s * 1.5, 10.8 + k * 0.22]], 0.05));   // окошко в мантию, жабры
    g.fillStyle = ink('#ffffff', 'print'); for (const s of [-1, 1]) circ(g, s * 0.95, 7.7, 0.38); g.fillStyle = ink('#1a1a1a', 'print'); for (const s of [-1, 1]) ell(g, s * 0.95, 7.65, 0.24, 0.1);
  };
  const Oc = piece((g, ink) => shape(g, ink, '#e0645a', '#a8403a', false), 17.8, 18.6, 'ocOc');
  const Cm = piece((g, ink) => shape(g, ink, '#d4c49a', '#a89870', true), 17.8, 18.6, 'ocCm');
  const heart = (c, r, nm) => piece((g, ink) => { g.scale(V.K, V.K); const [x, y] = c; g.fillStyle = ink('#3a5ab0'); circ(g, x - r * 0.45, y + r * 0.35, r * 0.6); circ(g, x + r * 0.45, y + r * 0.35, r * 0.6); fillPoly(g, [[x - r, y + 0.2 * r], [x + r, y + 0.2 * r], [x, y - r * 1.05]]); g.fillStyle = ink('#8ab0f0', 'print'); ell(g, x - r * 0.4, y + r * 0.45, r * 0.2, r * 0.12); }, 17.8, 18.6, nm);
  const Rk = piece((g, ink) => { g.scale(1.4, 1.4);                                                                // камень со щелью
    g.fillStyle = ink('#6a6a72'); fillPoly(g, blob(-1.3, 2.6, 1.7, 2.5, 0.12, 1)); fillPoly(g, blob(1.5, 2.3, 1.6, 2.2, 0.12, 4)); g.fillRect(-3.0, 0, 6.2, 1.0);
    g.fillStyle = ink('#8a8a92', 'print'); fillPoly(g, blob(-1.6, 3.2, 0.8, 0.9, 0.2, 2)); fillPoly(g, blob(1.7, 2.8, 0.7, 0.8, 0.2, 5));
    g.fillStyle = ink('#1a1a22', 'print'); fillPoly(g, [[0.05, 4.4], [0.3, 4.4], [0.28, 1.0], [0.08, 1.0]]);   // щель
    g.fillStyle = ink('#e0b040'); circ(g, 2.2, 4.1, 0.55); g.fillStyle = ink('#f2d060', 'print'); circ(g, 2.2, 4.1, 0.42); g.fillStyle = ink('#b08020', 'print'); circ(g, 2.2, 4.1, 0.2);   // монетка
    tag(g, ink, 0, 1.0, T('щель с монетку', 'coin-size gap'), '#4a4a5a');
  }, 17.4, 7.6, 'ocRk');
  const M = piece((g, ink) => {                                                                                  // лупа: голубая кровь
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f6ece8'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#c87a8a', 'print'); fillPoly(g, tubePoly(V.mblood[0], 2.2)); g.fillStyle = ink('#bcd0f2', 'print'); fillPoly(g, tubePoly(V.mblood[0], 1.85));
    g.fillStyle = ink('#c88a3a', 'print'); g.save(); g.translate(0, 10.6); g.scale(1, -1); g.font = '900 0.6px Rubik, sans-serif'; g.textAlign = 'center'; g.fillText(T('медь Cu', 'copper Cu'), 0, 0); g.restore();
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('голубая кровь', 'blue blood'), '#2a4a9a');
  }, 12, 18.8, 'ocM');
  return { layers: [L(Rk, V.rDx, -0.6), L(Oc, V.oDx, -0.62), L(Cm, V.oDx, -0.6), L(heart(V.hs, 0.55, 'ocHs'), V.oDx, -0.5), L(heart(V.hl, 0.36, 'ocHl'), V.oDx, -0.5), L(heart(V.hr, 0.36, 'ocHr'), V.oDx, -0.5), L(M, V.mDx, -0.55)], h: 18.8 };
}

// ---------- слон ----------
// как в учебнике: хобот из мышц без костей, уши-охладители, слух ногами. Слои: Wt табличка «дрожь земли» → Wv волны по земле → El слон → Er ухо с сосудами (машет) → Tk хобот (набирает воду) → Pd лужа → M лупа: срез хобота
export const ELP = {
  eDx: -3.4, wDx: -13.4, tDx: -4.6, mDx: 12.6, K: 1.3, earPv: [3.9, 7.6], tkPv: [5.6, 7.4],
  water: [[[7.4, 0.9], [7.0, 1.6], [6.9, 2.8], [6.8, 4.6], [6.4, 6.3], [5.8, 7.2]]],
  veinR: [[3.8, 8.4], [2.8, 8.9], [1.6, 8.2], [1.2, 6.8]], veinB: [[1.4, 6.4], [2.2, 5.6], [3.2, 5.9], [3.8, 6.8]],
};
function elephant() {
  const V = ELP, G = '#9a9aa6', GD = '#6e6e7a';
  const Wt = piece((g, ink) => { stalk(g, ink, '#7a5a3a', 0.7, 1.6, 0); tag(g, ink, 0, 1.0, T('слышит ногами', 'hears with its feet'), '#6a4a2a'); }, 16.4, 2.6, 'elWt');
  const Wv = piece((g, ink) => { g.scale(1.5, 1.5); g.fillStyle = ink('#8a6a4a'); g.fillRect(0, 0, 3.5, 0.18); for (const r of [1.4, 2.4, 3.4]) fillPoly(g, tubePoly(arcPts(0, 0, r, 0, 1.0, 12), 0.16)); }, 11, 5.4, 'elWv');
  const El = piece((g, ink) => { g.scale(V.K, V.K);                                                                // слон
    const legs = [-4.0, -2.3, 0.6, 2.4];
    const sh = (c, d) => { g.fillStyle = ink(c); ell(g, -1, 6.2, 4.6 + d, 3.0 + d); for (const x of legs) { fillPoly(g, tubePoly([[x, 5], [x, 0.4]], 1.25 + 2 * d, 1.15 + 2 * d)); ell(g, x, 0.5, 0.7 + d, 0.35 + d); }
      circ(g, 4.0, 7.8, 2.3 + d); ell(g, 2.6, 7.0, 1.8 + d, 2.0 + d); fillPoly(g, tubePoly([[-5.4, 7.0], [-5.9, 5.2], [-5.8, 4.4]], 0.18 + 2 * d)); };
    sh(GD, 0.1); sh(G, 0);
    g.fillStyle = ink('#7e7e8a', 'print'); for (const x of legs) for (let y = 1.2; y < 4.2; y += 0.7) fillPoly(g, tubePoly([[x - 0.45, y], [x + 0.45, y + 0.08]], 0.05));
    g.fillStyle = ink('#e8e2d0', 'print'); for (const x of legs) for (const k of [-0.3, 0.05, 0.4]) ell(g, x + k, 0.32, 0.14, 0.1);
    g.fillStyle = ink('#3a3a44'); fillPoly(g, tubePoly([[-5.8, 4.4], [-5.9, 3.8]], 0.32, 0.1));
    g.fillStyle = ink('#f6f0dc'); fillPoly(g, tubePoly([[5.3, 6.4], [6.2, 5.9], [6.8, 6.3]], 0.32, 0.14));   // бивень
    g.fillStyle = ink(C.ink, 'print'); circ(g, 5.0, 8.6, 0.16); g.fillStyle = ink('#ffffff', 'print'); circ(g, 5.05, 8.65, 0.05);
  }, 22, 14.6, 'elEl');
  const Er = piece((g, ink) => { g.scale(V.K, V.K);                                                                // ухо с сосудами
    g.fillStyle = ink(GD); fillPoly(g, blob(2.4, 7.6, 2.0, 2.6, 0.12, 2)); g.fillStyle = ink(G); fillPoly(g, blob(2.4, 7.6, 1.9, 2.5, 0.12, 2));
    g.fillStyle = ink('#d4aab0', 'print'); ell(g, 2.3, 7.6, 1.45, 2.0);
    g.fillStyle = ink('#c04a5a', 'print'); fillPoly(g, tubePoly(V.veinR, 0.14, 0.08)); fillPoly(g, tubePoly([[2.8, 8.9], [2.6, 9.4]], 0.07));
    g.fillStyle = ink('#4a6ad0', 'print'); fillPoly(g, tubePoly(V.veinB, 0.08, 0.14)); fillPoly(g, tubePoly([[2.2, 5.6], [1.8, 5.4]], 0.07));
  }, 22, 14.6, 'elEr');
  const Tk = piece((g, ink) => { g.scale(V.K, V.K);                                                                // хобот
    const P = [[5.6, 7.4], [6.4, 6.3], [6.8, 4.6], [6.9, 2.8], [7.0, 1.4], [7.5, 0.8]];
    g.fillStyle = ink(GD); fillPoly(g, tubePoly(P, 1.05, 0.52)); g.fillStyle = ink(G); fillPoly(g, tubePoly(P, 0.95, 0.42));
    g.fillStyle = ink('#7e7e8a', 'print'); for (let i = 1; i < P.length - 1; i++) for (let k = 0; k < 4; k++) { const a = P[i], b = P[i + 1], x = a[0] + (b[0] - a[0]) * k / 4, y = a[1] + (b[1] - a[1]) * k / 4, w = 0.42 - 0.04 * i; fillPoly(g, tubePoly([[x - w, y], [x + w, y + 0.05]], 0.045)); }
    g.fillStyle = ink('#4a4a54', 'print'); ell(g, 7.55, 0.75, 0.18, 0.1);
  }, 22, 14.6, 'elTk');
  const Pd = piece((g, ink) => { g.scale(V.K, V.K); g.fillStyle = ink('#5aa4dc'); ell(g, 7.6, 0.28, 1.7, 0.28); g.fillStyle = ink('#bfe4f6', 'print'); ell(g, 7.1, 0.34, 0.5, 0.06); }, 25.4, 14.6, 'elPd');
  const M = piece((g, ink) => {                                                                                  // лупа: срез хобота
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#fbf4ee'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#8a8a96', 'print'); circ(g, 0, 14, 3.3); g.fillStyle = ink('#e09a96', 'print'); circ(g, 0, 14, 3.0);
    g.fillStyle = ink('#b85a5a', 'print'); for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; fillPoly(g, tubePoly([[Math.cos(a) * 1.15, 14 + Math.sin(a) * 1.15], [Math.cos(a) * 2.9, 14 + Math.sin(a) * 2.9]], 0.05)); }
    for (const r of [1.7, 2.3]) fillPoly(g, tubePoly(arcPts(0, 14, r, 0, Math.PI * 2, 40), 0.05));
    g.fillStyle = ink('#f6e0d8', 'print'); for (const s of [-1, 1]) ell(g, s * 0.7, 14.1, 0.6, 0.78); g.fillStyle = ink('#3a2a2a', 'print'); for (const s of [-1, 1]) ell(g, s * 0.7, 14.1, 0.42, 0.6);   // две ноздри
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('мышцы, без костей', 'muscles, no bones'), '#7a3a3a');
  }, 13.6, 18.8, 'elM');
  return { layers: [L(Wt, V.tDx, -0.4), L(Wv, V.wDx, -0.5), L(El, V.eDx, -0.62), L(Er, V.eDx, -0.56), L(Tk, V.eDx, -0.55), L(Pd, V.eDx, -0.45), L(M, V.mDx, -0.55)], h: 18.8 };
}

// ---------- орёл ----------
// как в учебнике: зоркие глаза размером с человеческие, полые кости, не потеет — дышит клювом. Слои: Bm луч взгляда → Bk нижний клюв (открывается) → Eg орёл на ветке → Hr заяц далеко → Ey табличка «глаза как у тебя» → M лупа: полая кость
export const EGP = {
  eDx: -10.0, yDx: 4.8, mDx: 13.2, K: 1.4, eye: [1.1, 11.65], beak: [1.55, 10.9], hare: [5.4, 0.5],
  air: [[[-3.8, 14.0], [-1.5, 14.2], [1.5, 13.8], [3.8, 14.0]]],
};
function eagle() {
  const V = EGP, B = '#6a3e1e', BD = '#3e2410', W = '#f6f2ea', Yb = '#f2c030';
  const Bm = piece((g, ink) => { g.scale(V.K, V.K); const [hx, hy] = V.hare; g.fillStyle = ink('#fff0b0'); fillPoly(g, [V.eye, [hx - 1.4, hy + 2.6], [hx + 1.2, hy - 0.2]]); g.fillStyle = ink('#ffe070', 'print'); fillPoly(g, tubePoly([V.eye, [hx, hy + 1.0]], 0.08)); }, 20, 17.4, 'egBm');
  const Bk = piece((g, ink) => { g.scale(V.K, V.K); g.fillStyle = ink(Yb); fillPoly(g, [[1.45, 11.05], [2.35, 10.95], [1.6, 10.6]]); g.fillStyle = ink('#c88a10', 'print'); fillPoly(g, tubePoly([[1.5, 10.98], [2.3, 10.93]], 0.04)); }, 20, 17.4, 'egBk');
  const Eg = piece((g, ink) => { g.scale(V.K, V.K);                                                                // орёл на ветке
    stalk(g, ink, '#6a4a2a', 0.8, 6.0, -3.6);
    g.fillStyle = ink('#6a4a2a'); fillPoly(g, tubePoly([[-5.0, 5.9], [-1.0, 6.1], [3.0, 6.3]], 0.6, 0.35)); fillPoly(g, tubePoly([[1.6, 6.25], [2.6, 7.0]], 0.2, 0.1)); g.fillStyle = ink('#5a9a3a'); ell(g, 2.75, 7.15, 0.4, 0.22);
    g.fillStyle = ink(B); fillPoly(g, [[-1.4, 7.2], [-0.3, 6.9], [-1.6, 4.4], [-2.7, 4.8]]); ell(g, -0.4, 8.8, 1.8, 2.6);
    g.fillStyle = ink(BD, 'print'); ell(g, -0.95, 8.5, 1.3, 2.3); g.fillStyle = ink('#8a5a2e', 'print'); for (let k = 0; k < 5; k++) fillPoly(g, tubePoly([[-1.9 + k * 0.1, 9.8 - k * 0.8], [-0.4, 9.3 - k * 0.8]], 0.06));
    g.fillStyle = ink(Yb); for (const x of [-0.6, 0.3]) fillPoly(g, tubePoly([[x, 7.0], [x - 0.05, 6.3]], 0.32, 0.26)); g.fillStyle = ink('#2a2a2a', 'print'); for (const x of [-0.6, 0.3]) for (const k of [-0.2, 0.05, 0.3]) fillPoly(g, tubePoly([[x + k, 6.4], [x + k + 0.1, 6.0]], 0.07));
    g.fillStyle = ink(W); ell(g, 0.3, 10.5, 1.25, 1.05); circ(g, 0.7, 11.4, 1.05);
    g.fillStyle = ink(Yb); fillPoly(g, [[1.4, 11.75], [2.5, 11.55], [2.8, 11.0], [2.55, 10.6], [2.4, 11.05], [1.4, 11.05]]);
    g.fillStyle = ink('#c88a10', 'print'); circ(g, 1.75, 11.45, 0.07);
    g.fillStyle = ink('#f2b020', 'print'); circ(g, ...V.eye, 0.25); g.fillStyle = ink('#1a1a1a', 'print'); circ(g, V.eye[0] + 0.05, V.eye[1], 0.12); fillPoly(g, tubePoly([[0.75, 11.95], [1.4, 11.85]], 0.07));
    tag(g, ink, -1.6, 1.6, T('не потеет', 'no sweat'), '#7a3a1a');
  }, 22, 18.4, 'egEg');
  const Hr = piece((g, ink) => { g.scale(V.K, V.K); const [x, y] = V.hare; g.fillStyle = ink('#a08a6a'); ell(g, x - 0.3, y + 0.35, 0.85, 0.55); circ(g, x + 0.45, y + 0.75, 0.42); fillPoly(g, tubePoly([[x + 0.3, y + 1.0], [x + 0.1, y + 2.0]], 0.2, 0.14)); fillPoly(g, tubePoly([[x + 0.5, y + 1.05], [x + 0.55, y + 2.05]], 0.2, 0.14)); ell(g, x - 0.7, y + 0.05, 0.45, 0.14);
    g.fillStyle = ink('#ffffff', 'print'); circ(g, x - 1.1, y + 0.45, 0.18); g.fillStyle = ink('#1a1a1a', 'print'); circ(g, x + 0.6, y + 0.85, 0.07); }, 20, 17.4, 'egHr');
  const Ey = piece((g, ink) => {                                                                                 // табличка: глаза одного размера
    stalk(g, ink, '#7a5a3a', 0.8, 2.6, 0);
    tag(g, ink, 0, 1.4, T('глаза как у тебя', 'eyes like yours'), '#2a5a8a');
    g.fillStyle = ink('#7a5a3a'); g.beginPath(); g.roundRect(-3.3, 2.5, 6.6, 5.0, 0.35); g.fill(); g.fillStyle = ink('#fbf4e2'); g.beginPath(); g.roundRect(-3.15, 2.65, 6.3, 4.7, 0.3); g.fill();
    const cap = (x, s) => { g.save(); g.translate(x, 3.0); g.scale(1, -1); g.font = '900 0.7px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#5a3a2a', 'print'); g.fillText(s, 0, 0); g.restore(); };
    g.fillStyle = ink('#c8a060', 'print'); circ(g, -1.6, 5.45, 1.3); g.fillStyle = ink('#f2b020', 'print'); circ(g, -1.6, 5.45, 1.15); g.fillStyle = ink('#1a1a1a', 'print'); circ(g, -1.6, 5.45, 0.55); g.fillStyle = ink('#ffffff', 'print'); circ(g, -1.35, 5.7, 0.15);
    g.fillStyle = ink('#c8b8a8', 'print'); circ(g, 1.6, 5.45, 1.3); g.fillStyle = ink('#ffffff', 'print'); circ(g, 1.6, 5.45, 1.18); g.fillStyle = ink('#6a4a2a', 'print'); circ(g, 1.6, 5.45, 0.55); g.fillStyle = ink('#1a1a1a', 'print'); circ(g, 1.6, 5.45, 0.25); g.fillStyle = ink('#ffffff', 'print'); circ(g, 1.75, 5.6, 0.1);
    cap(-1.6, T('орёл', 'eagle')); cap(1.6, T('ты', 'you'));
  }, 13.6, 8, 'egEy');
  const M = piece((g, ink) => {                                                                                  // лупа: полая кость
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#fbf4ee'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#e6d4ac', 'print'); g.fillRect(-4.2, 11.9, 8.4, 4.2); g.fillStyle = ink('#dff0fa', 'print'); g.fillRect(-4.2, 12.4, 8.4, 3.2);
    g.fillStyle = ink('#c8a868', 'print'); const zz = [[-4.0, 12.4], [-3.0, 15.6], [-2.0, 12.4], [-1.0, 15.6], [0, 12.4], [1.0, 15.6], [2.0, 12.4], [3.0, 15.6], [4.0, 12.4]]; fillPoly(g, tubePoly(zz, 0.32));   // распорки
    g.fillStyle = ink('#c8b088', 'print'); for (const y of [12.15, 15.85]) for (let x = -3.8; x < 3.9; x += 0.6) circ(g, x, y, 0.06);
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('кость полая', 'hollow bone'), '#6a4a2a');
  }, 13.6, 18.8, 'egM');
  return { layers: [L(Bm, V.eDx, -0.72), L(Bk, V.eDx, -0.61), L(Eg, V.eDx, -0.6), L(Hr, V.eDx, -0.58), L(Ey, V.yDx, -0.6), L(M, V.mDx, -0.55)], h: 18.8 };
}

// ---------- большое и маленькое ----------
// как в учебнике: рекорды на теле с номерами и легендой. Слои: Bd человек (с седалищным нервом и коленями) → Ao сердце и аорта (пульсирует) → Lg легенда 1–3 и сравнение кожи века и пятки → M лупа: яйцеклетка и волос для сравнения → Cr лучистый венец яйцеклетки (медленно крутится)
export const BSP = {
  bDx: -8.0, lDx: 1.4, mDx: 11.2, heart: [-0.4, 12.4], egg: [0, 14.2],
  nerve: [[[0.4, 9.7], [0.9, 8.0], [0.98, 6.0], [0.95, 3.4], [1.45, 2.95]]],
  blood: [[[-0.4, 12.6], [-0.1, 13.4], [0.4, 13.3], [0.35, 11.0], [0.35, 9.4], [0.85, 8.4]], [[-0.4, 12.6], [-0.1, 13.4], [0.4, 13.3], [0.35, 11.0], [0.35, 9.4], [-0.2, 8.4]]],
};
function bigsmall() {
  const V = BSP, num = (g, ink, x, y, n) => { g.fillStyle = ink('#2a5a9a'); circ(g, x, y, 0.38); g.save(); g.translate(x, y - 0.17); g.scale(1, -1); g.font = '900 0.5px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#ffffff', 'print'); g.fillText(String(n), 0, 0); g.restore(); };
  const Bd = piece((g, ink) => {                                                                                 // человек
    stalk(g, ink, '#7a5a3a', 0.9, 2.9, 0);
    tag(g, ink, 0, 1.5, T('рекорды', 'records'), '#8a5a1a');
    const body = (c, d) => { g.fillStyle = ink(c); circ(g, 0, 15.6, 1.25 + d); fillPoly(g, tubePoly([[0, 14.0], [0, 14.7]], 0.8 + 2 * d)); g.beginPath(); g.roundRect(-1.9 - d, 9.2 - d, 3.8 + 2 * d, 4.9 + 2 * d, 0.9); g.fill();
      for (const s of [-1, 1]) { fillPoly(g, tubePoly([[s * 1.75, 13.6], [s * 2.55, 10.3], [s * 2.75, 8.0]], 0.75 + 2 * d, 0.6 + 2 * d)); fillPoly(g, tubePoly([[s * 0.85, 9.6], [s * 0.88, 6.0], [s * 0.92, 3.2]], 1.2 + 2 * d, 0.85 + 2 * d)); ell(g, s * 1.05, 2.95, 0.62 + d, 0.32 + d); } };
    body('#c89a80', 0.1); body('#f2d4c0', 0);
    for (const sd of [-1, 1]) handTip(g, ink, sd * 2.76, 8.1, -Math.PI / 2 + sd * 0.08, 1.5, sd, { skin: '#f2d4c0', skinD: '#c89a80' });
    g.fillStyle = ink('#f2c84a', 'print'); fillPoly(g, tubePoly(V.nerve[0], 0.16, 0.08));                                // седалищный нерв
    g.fillStyle = ink('#4aa06a', 'print'); for (const s of [-1, 1]) fillPoly(g, tubePoly(arcPts(s * 0.88, 6.0, 0.5, 0, Math.PI * 2, 16), 0.1));   // колени
    num(g, ink, 1.8, 7.7, 1); num(g, ink, -1.75, 6.0, 2); num(g, ink, -2.3, 12.4, 3);
  }, 8.0, 17.2, 'bsBd');
  const Ao = piece((g, ink) => { g.fillStyle = ink('#a02a2a'); fillPoly(g, tubePoly(V.blood[0].slice(1, 5), 0.5, 0.42)); for (const s of [-1, 1]) fillPoly(g, tubePoly([[0.35, 9.6], [s * 0.85 + 0.0, 8.2]], 0.36, 0.3));
    g.fillStyle = ink('#d83a3a'); fillPoly(g, [...arcPts(V.heart[0] - 0.28, V.heart[1] + 0.12, 0.38, 0, Math.PI, 8), ...arcPts(V.heart[0] + 0.28, V.heart[1] + 0.12, 0.38, 0, Math.PI, 8), [V.heart[0], V.heart[1] - 0.7]].sort(() => 0)); circ(g, V.heart[0] - 0.25, V.heart[1] + 0.1, 0.42); circ(g, V.heart[0] + 0.25, V.heart[1] + 0.1, 0.42); fillPoly(g, [[V.heart[0] - 0.62, V.heart[1]], [V.heart[0] + 0.62, V.heart[1]], [V.heart[0], V.heart[1] - 0.75]]);
  }, 7.4, 17.2, 'bsAo');
  const Lg = piece((g, ink) => {                                                                                 // легенда и кожа
    stalk(g, ink, '#7a5a3a', 0.9, 2.4, 0);
    g.fillStyle = ink('#c9b48a'); g.beginPath(); g.roundRect(-3.9, 2.2, 7.8, 9.6, 0.4); g.fill(); g.fillStyle = ink('#fbf4e2'); g.beginPath(); g.roundRect(-3.75, 2.35, 7.5, 9.3, 0.35); g.fill();
    const txt = (x, y, s, px, c, al) => { g.save(); g.translate(x, y); g.scale(1, -1); g.font = `900 ${px}px Rubik, sans-serif`; g.textAlign = al || 'left'; g.fillStyle = ink(c, 'print'); g.fillText(s, 0, 0); g.restore(); };
    [T('самый длинный нерв', 'longest nerve'), T('самый большой сустав', 'biggest joint'), T('самая большая артерия', 'biggest artery')].forEach((s, i) => { const y = 10.9 - i * 0.95; g.fillStyle = ink('#2a5a9a', 'print'); circ(g, -3.2, y, 0.32); txt(-3.2, y - 0.14, String(i + 1), 0.42, '#ffffff', 'center'); txt(-2.7, y - 0.17, s, 0.44, '#3a3a3a'); });
    g.fillStyle = ink('#c8b48a', 'print'); g.fillRect(-3.5, 7.9, 7.0, 0.06);
    txt(0, 7.2, T('кожа', 'skin'), 0.52, '#8a3a3a', 'center');
    txt(-1.8, 6.3, T('веко', 'eyelid'), 0.44, '#5a4a3a', 'center'); txt(1.8, 6.3, T('пятка', 'heel'), 0.44, '#5a4a3a', 'center');
    g.fillStyle = ink('#f2b8a8', 'print'); g.fillRect(-3.0, 5.35, 2.4, 0.35); g.fillStyle = ink('#e88a8a', 'print'); g.fillRect(-3.0, 5.35, 2.4, 0.1);   // тонкая кожа века
    g.fillStyle = ink('#f2d890', 'print'); g.fillRect(0.6, 2.9, 2.4, 2.8); g.fillStyle = ink('#e0c070', 'print'); for (let y = 3.2; y < 5.6; y += 0.35) g.fillRect(0.6, y, 2.4, 0.05); g.fillStyle = ink('#e88a8a', 'print'); g.fillRect(0.6, 2.9, 2.4, 0.12);   // толстая кожа пятки
    txt(-1.8, 4.6, T('0,5 мм', '0.5 mm'), 0.42, '#8a3a3a', 'center'); txt(-0.3, 4.0, '×8', 0.6, '#b0302a', 'center');
    g.save(); g.translate(1.8, 2.9 + 1.2); g.scale(1, -1); g.font = '900 0.46px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#7a5a2a', 'print'); g.fillText(T('4 мм', '4 mm'), 0, 0); g.restore();
  }, 8.2, 12.2, 'bsLg');
  const M = piece((g, ink) => {                                                                                  // лупа: яйцеклетка
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f6eef4'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#8a5a3a', 'print'); fillPoly(g, [[-4.2, 11.9], [4.2, 11.9], [4.2, 16.5], [-4.2, 16.5]].map(([x, y]) => [x, y])); g.fillStyle = ink('#a06a48', 'print'); g.fillRect(-4.2, 12.3, 8.4, 0.25); g.fillRect(-4.2, 15.6, 8.4, 0.2);   // волос для сравнения
    g.fillStyle = ink('#f2e0c8', 'print'); circ(g, ...V.egg, 2.05); g.fillStyle = ink('#f8ecf2', 'print'); circ(g, ...V.egg, 1.75); g.fillStyle = ink('#c89ad8', 'print'); circ(g, 0.3, 14.4, 0.55); g.fillStyle = ink('#9a5ab8', 'print'); circ(g, 0.3, 14.4, 0.2);
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('яйцеклетка', 'egg cell'), '#7a3a6a');
    g.save(); g.translate(0, 17.0); g.scale(1, -1); g.font = '900 0.42px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#8a5a3a', 'print'); g.fillText(T('толщиной с волос', 'as thick as a hair'), 0, 0); g.restore();
  }, 12, 18.8, 'bsM');
  const Cr = piece((g, ink) => { g.fillStyle = ink('#f2c8a0'); fillPoly(g, tubePoly(arcPts(...V.egg, 2.35, 0.15, Math.PI * 2 - 0.15, 40), 0.18)); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + 0.2; circ(g, V.egg[0] + Math.cos(a) * 2.45, V.egg[1] + Math.sin(a) * 2.45, 0.27); } }, 6, 17.4, 'bsCr');   // лучистый венец
  return { layers: [L(Bd, V.bDx, -0.65), L(Ao, V.bDx, -0.58), L(Lg, V.lDx, -0.6), L(M, V.mDx, -0.55), L(Cr, V.mDx, -0.48)], h: 18.8 };
}

// рука ловит линейку: сбоку со стороны большого пальца, пальцами влево. back — указательный (за линейкой), front — кисть, согнутые пальцы, большой палец (перед линейкой)
function rulerHand(g, ink, closed, layer, S = C) {
  const sk = S.skin, skd = S.skinD, nail = '#f8e0d6', crease = '#c07a58';
  const part = (pts, w0, w1) => { g.fillStyle = ink(skd); fillPoly(g, tubePoly(pts, w0 + 0.1, w1 + 0.1)); circ(g, ...pts[pts.length - 1], (w1 + 0.1) / 2); g.fillStyle = ink(sk); fillPoly(g, tubePoly(pts, w0, w1)); circ(g, ...pts[pts.length - 1], w1 / 2); };
  const nailAt = (x, y, a, len, w = 0.2) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = ink(nail, 'print'); g.beginPath(); g.roundRect(0, -w / 2, len, w, w / 2); g.fill(); g.fillStyle = ink('#ffffff', 'print'); g.fillRect(0.03, -0.025, 0.07, 0.05); g.restore(); };
  const creaseAt = (x, y, h, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = ink(crease, 'print'); fillPoly(g, tubePoly(quad([0.04, h / 2], [-0.05, 0], [0.04, -h / 2]), 0.045)); g.restore(); };
  if (layer === 'back') {                                                                   // указательный за линейкой
    const P = closed ? [[0.7, 5.78], [0.0, 5.7], [-0.55, 5.58], [-1.02, 5.46]] : [[0.7, 5.85], [0.05, 6.02], [-0.5, 6.25], [-1.0, 6.5]];
    part(P, 0.46, 0.38);
    { const an = Math.atan2(P[3][1] - P[2][1], P[3][0] - P[2][0]); g.save(); g.translate(...P[3]); g.rotate(an); nailAt(-0.3, 0.1, 0, 0.28, 0.15); g.restore(); }
    const [a, b] = [P[2], P[3]]; creaseAt(...P[1], 0.4, Math.atan2(b[1] - a[1], b[0] - a[0]));
    return;
  }
  // рукав и запястье
  g.fillStyle = ink(skd); fillPoly(g, tubePoly([[3.05, 4.35], [1.75, 5.15]], 1.12, 1.02)); g.fillStyle = ink(sk); fillPoly(g, tubePoly([[3.05, 4.35], [1.75, 5.15]], 1.0, 0.92));
  g.fillStyle = ink('#2f6fc0'); fillPoly(g, tubePoly([[3.65, 3.95], [2.95, 4.42]], 1.38, 1.32)); g.fillStyle = ink('#4a8ad8', 'print'); fillPoly(g, tubePoly([[3.02, 4.33], [2.9, 4.45]], 1.3));
  // согнутые средний, безымянный, мизинец — под указательным, кончики к ладони
  part([[0.75, 5.45], [0.15, 5.42], [-0.12, 5.22], [-0.05, 4.98], [0.25, 4.92]], 0.4, 0.34);
  part([[0.8, 5.08], [0.3, 5.02], [0.08, 4.82], [0.18, 4.62], [0.45, 4.6]], 0.36, 0.3);
  part([[0.85, 4.72], [0.48, 4.66], [0.32, 4.5], [0.42, 4.33], [0.65, 4.33]], 0.32, 0.26);
  // кисть
  const palm = [[2.15, 4.55], [2.3, 5.35], [1.95, 5.95], [1.15, 6.15], [0.5, 6.0], [0.42, 5.2], [0.62, 4.45], [1.3, 4.25]];
  g.fillStyle = ink(skd); fillPoly(g, palm.map(([x, y]) => [x + (x > 1.3 ? 0.05 : -0.05), y + (y > 5.2 ? 0.05 : -0.05)])); g.fillStyle = ink(sk); fillPoly(g, palm);
  // большой палец перед линейкой
  const T = closed ? [[1.55, 4.75], [0.85, 4.95], [0.1, 5.2], [-0.72, 5.36]] : [[1.55, 4.7], [0.85, 4.6], [0.1, 4.38], [-0.62, 4.1]];
  part(T, 0.5, 0.4);
  { const [a, b] = [T[2], T[3]], an = Math.atan2(b[1] - a[1], b[0] - a[0]); g.save(); g.translate(...b); g.rotate(an); nailAt(-0.3, 0.1, 0, 0.3, 0.17); g.restore(); creaseAt(...T[2], 0.42, an); }
  // костяшки и складка ладони
  g.fillStyle = ink(S.skinL, 'print'); for (const [x, y] of [[0.68, 5.72], [0.72, 5.3], [0.78, 4.92]]) ell(g, x, y, 0.12, 0.09);
  g.fillStyle = ink('#dca07e', 'print'); fillPoly(g, tubePoly(quad([1.9, 5.7], [1.45, 5.25], [1.6, 4.65]), 0.04));
}

// ---------- самое быстрое ----------
// как в учебнике: гонка скоростей и опыт с падающей линейкой. Слои: Rb табло-трасса на три дорожки → Zp молния (нервный сигнал) → Cr гоночная машина → Rn бегун → Rt стойка «реакция» → Ru линейка (падает) → Ho/Hc пальцы раскрыты / сжаты → M лупа → Eo/Ec глаз открыт / закрыт
export const FSP = {
  rDx: -9.6, tDx: 2.4, mDx: 11.6, lanes: [7.6, 5.6, 3.6], x0: -3.4, len: 7.6, speeds: [430, 300, 45], ruler: [-0.5, 8.3], hand: [0.6, 5.2], eye: [0, 14], RF: 1.4, RS: 1.5,
};
function fastest() {
  const V = FSP;
  const Rb = piece((g, ink) => {                                                                                 // трасса
    g.scale(1.4, 1.4);
    stalk(g, ink, '#7a5a3a', 0.9, 2.4, 0);
    tag(g, ink, 0, 1.2, T('скорость', 'speed'), '#8a4a1a');
    g.fillStyle = ink('#5a5a5a'); g.beginPath(); g.roundRect(-5.2, 2.2, 10.4, 7.1, 0.35); g.fill(); g.fillStyle = ink('#8a8a8a'); g.beginPath(); g.roundRect(-5.05, 2.35, 10.1, 6.8, 0.3); g.fill();
    g.fillStyle = ink('#ffffff', 'print'); for (const y of [4.6, 6.6]) for (let x = -4.8; x < 4.6; x += 0.8) g.fillRect(x, y - 0.04, 0.45, 0.08);
    for (let r = 0; r < 14; r++) for (let c = 0; c < 2; c++) { g.fillStyle = ink((r + c) % 2 ? '#ffffff' : '#1a1a1a', 'print'); g.fillRect(4.3 + c * 0.25, 2.5 + r * 0.47, 0.25, 0.47); }   // финиш
    const txt = (x, y, s) => { g.save(); g.translate(x, y); g.scale(1, -1); g.font = '900 0.4px Rubik, sans-serif'; g.textAlign = 'left'; g.fillStyle = ink('#ffffff', 'print'); g.fillText(s, 0, 0); g.restore(); };
    V.lanes.forEach((y, i) => txt(-4.85, y - 0.72, [T('нерв 430 км/ч', 'nerve 430 km/h'), T('машина 300 км/ч', 'race car 300 km/h'), T('бегун 45 км/ч', 'runner 45 km/h')][i]));
  }, 15.2, 13.6, 'fsRb');
  const Zp = piece((g, ink) => { g.scale(1.4, 1.4); const [x, y] = [V.x0, V.lanes[0]]; g.fillStyle = ink('#a07a10'); fillPoly(g, [[x - 0.3, y + 0.62], [x + 0.35, y + 0.62], [x + 0.05, y + 0.1], [x + 0.45, y + 0.1], [x - 0.35, y - 0.68], [x - 0.08, y - 0.08], [x - 0.48, y - 0.08]]); g.fillStyle = ink('#ffe040'); fillPoly(g, [[x - 0.22, y + 0.52], [x + 0.2, y + 0.52], [x - 0.06, y + 0.02], [x + 0.3, y + 0.02], [x - 0.24, y - 0.5], [x - 0.12, y - 0.16], [x - 0.36, y - 0.16]]); }, 15.2, 13.6, 'fsZp');
  const Cr = piece((g, ink) => { g.scale(1.4, 1.4); const [x, y] = [V.x0, V.lanes[1]]; g.fillStyle = ink('#c02a2a'); fillPoly(g, [[x - 0.8, y - 0.2], [x + 0.85, y - 0.2], [x + 0.85, y + 0.05], [x + 0.2, y + 0.15], [x - 0.05, y + 0.45], [x - 0.45, y + 0.45], [x - 0.6, y + 0.15], [x - 0.8, y + 0.15]]); g.fillStyle = ink('#bfe0f5', 'print'); fillPoly(g, [[x - 0.4, y + 0.2], [x - 0.05, y + 0.2], [x - 0.12, y + 0.4], [x - 0.35, y + 0.4]]); g.fillStyle = ink('#1a1a1a'); for (const dx of [-0.48, 0.5]) circ(g, x + dx, y - 0.22, 0.22); }, 15.2, 13.6, 'fsCr');
  const Rn = piece((g, ink) => { g.scale(1.4, 1.4); const [x, y] = [V.x0, V.lanes[2]]; g.fillStyle = ink('#2a5ab0'); circ(g, x + 0.1, y + 0.5, 0.2); fillPoly(g, tubePoly([[x + 0.1, y + 0.45], [x - 0.08, y - 0.1]], 0.18)); fillPoly(g, tubePoly([[x - 0.08, y - 0.1], [x + 0.2, y - 0.35], [x + 0.1, y - 0.62]], 0.1)); fillPoly(g, tubePoly([[x - 0.08, y - 0.1], [x - 0.3, y - 0.35], [x - 0.5, y - 0.45]], 0.1)); fillPoly(g, tubePoly([[x + 0.0, y + 0.2], [x + 0.3, y + 0.05], [x + 0.35, y + 0.22]], 0.08)); fillPoly(g, tubePoly([[x + 0.0, y + 0.2], [x - 0.25, y + 0.1], [x - 0.35, y - 0.05]], 0.08)); }, 15.2, 13.6, 'fsRn');
  const Rt = piece((g, ink) => { g.scale(1.5, 1.5); stalk(g, ink, '#7a5a3a', 0.9, 2.4, 1.6); tag(g, ink, 0.6, 1.2, T('реакция 0,25 с', 'reaction 0.25 s'), '#3a5a8a'); g.fillStyle = ink('#7a5a3a'); g.fillRect(1.15, 2.3, 0.9, 1.2); }, 20.2, 6.0, 'fsRt');
  const Ru = piece((g, ink) => {                                                                                 // линейка
    g.scale(1.5, 1.5);
    const [x, y] = V.ruler; g.fillStyle = ink('#c8a030'); g.fillRect(x - 0.32, y - 3.4, 0.64, 7.0); g.fillStyle = ink('#f6d860'); g.fillRect(x - 0.27, y - 3.35, 0.54, 6.9);
    g.fillStyle = ink('#5a4a1a', 'print'); for (let k = 0; k < 28; k++) g.fillRect(x - 0.27, y - 3.3 + k * 0.25, k % 4 ? 0.12 : 0.24, 0.03);
    for (let k = 0; k <= 6; k++) { g.save(); g.translate(x + 0.12, y + 3.25 - k * 1.0 - 0.15); g.scale(1, -1); g.font = '900 0.26px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#5a4a1a', 'print'); g.fillText(String(k * 5), 0, 0); g.restore(); }
  }, 20.2, 20.2, 'fsRu');
  const hand = (closed, layer) => piece((g, ink) => { g.scale(1.5, 1.5); rulerHand(g, ink, closed, layer); }, 20.2, 20.2, (layer === 'back' ? 'fsI' : 'fsH') + (closed ? 'c' : 'o'));   // большой палец перед линейкой, указательный за ней
  const M = piece((g, ink) => {                                                                                  // лупа: моргание
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f6d4c0'); circ(g, ...V.eye, 4.2);
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(...V.eye, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('моргание 0,3 с', 'blink 0.3 s'), '#6a3a2a');
  }, 13, 18.8, 'fsM');
  const eye = (shut) => piece((g, ink) => { const [x, y] = V.eye;
    if (!shut) { g.fillStyle = ink('#c89a80'); fillPoly(g, [...arcPts(x, y - 1.4, 3.0, 0.48, Math.PI - 0.48, 20), ...arcPts(x, y + 1.4, 3.0, Math.PI + 0.48, Math.PI * 2 - 0.48, 20)]); g.fillStyle = ink('#ffffff'); fillPoly(g, [...arcPts(x, y - 1.3, 2.8, 0.5, Math.PI - 0.5, 20), ...arcPts(x, y + 1.3, 2.8, Math.PI + 0.5, Math.PI * 2 - 0.5, 20)]);
      g.fillStyle = ink('#4a8ac0', 'print'); circ(g, x, y, 1.0); g.fillStyle = ink('#1a1a1a', 'print'); circ(g, x, y, 0.45); g.fillStyle = ink('#ffffff', 'print'); circ(g, x + 0.3, y + 0.3, 0.16);
      g.fillStyle = ink('#3a2418'); for (let k = -4; k <= 4; k++) { const a = Math.PI / 2 + k * 0.17, px = x + Math.cos(a) * 2.75, py = y - 1.35 + Math.sin(a) * 2.75; fillPoly(g, tubePoly([[px, py - 0.05], [px + Math.cos(a) * 0.55, py + Math.sin(a) * 0.55]], 0.1, 0.03)); } }
    else { g.fillStyle = ink('#e8b8a0'); fillPoly(g, [...arcPts(x, y - 1.4, 3.0, 0.48, Math.PI - 0.48, 20), ...arcPts(x, y + 1.4, 3.0, Math.PI + 0.48, Math.PI * 2 - 0.48, 20)]); g.fillStyle = ink('#a07a60', 'print'); fillPoly(g, tubePoly(arcPts(x, y + 1.6, 2.6, Math.PI + 0.5, Math.PI * 2 - 0.5, 16), 0.08));
      g.fillStyle = ink('#3a2418'); for (let k = -4; k <= 4; k++) { const a = -Math.PI / 2 + k * 0.17, px = x + Math.cos(a) * 2.6, py = y + 1.6 + Math.sin(a) * 2.6; fillPoly(g, tubePoly([[px, py + 0.05], [px + Math.cos(a) * 0.5, py + Math.sin(a) * 0.5]], 0.1, 0.03)); } }
  }, 8, 18, shut ? 'fsEc' : 'fsEo');
  return { layers: [L(Rb, V.rDx, -0.65), L(Zp, V.rDx, -0.55), L(Cr, V.rDx, -0.55), L(Rn, V.rDx, -0.55), L(Rt, V.tDx, -0.6), L(Ru, V.tDx, -0.62), L(hand(false, 'front'), V.tDx, -0.52), L(hand(true, 'front'), V.tDx, -0.51), L(M, V.mDx, -0.55), L(eye(false), V.mDx, -0.48), L(eye(true), V.mDx, -0.47), L(hand(false, 'back'), V.tDx, -0.64), L(hand(true, 'back'), V.tDx, -0.635)], h: 18.8 };
}

// ---------- самое сильное ----------
// как в учебнике: мышцы-рекордсмены с номерами. Слои: Hd голова сбоку → Jw нижняя челюсть с жевательной мышцей (жуёт) → Lg нога сбоку с ягодичной мышцей, икрой и ахилловым сухожилием → Ft стопа (тянется носком) → Lb легенда 1–3 → M лупа → Ht сердце (бьётся без отдыха)
export const STP = {
  hDx: -11.0, lDx: -3.0, bDx: 4.0, mDx: 11.6, tmj: [-0.1, 9.2], ankle: [0.2, 3.3], heart: [0, 13.8],
};
function strongest() {
  const V = STP, num = (g, ink, x, y, n) => { g.fillStyle = ink('#2a5a9a'); circ(g, x, y, 0.38); g.save(); g.translate(x, y - 0.17); g.scale(1, -1); g.font = '900 0.5px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#ffffff', 'print'); g.fillText(String(n), 0, 0); g.restore(); };
  const Hd = piece((g, ink) => {                                                                                 // голова сбоку
    stalk(g, ink, '#7a5a3a', 0.9, 4.4, -0.4);
    tag(g, ink, 0, 3.0, T('жевательная', 'jaw muscle'), '#8a2a2a');
    const sh = (c, d) => { g.fillStyle = ink(c); fillPoly(g, tubePoly([[-0.4, 8.4], [-0.4, 4.2]], 1.6 + 2 * d)); ell(g, 0, 10.3, 2.4 + d, 2.45 + d); fillPoly(g, [[1.6 + d, 11.4], [2.35 + d, 10.6], [2.75 + d, 9.75], [2.2 + d, 9.6], [2.25 + d, 8.85], [0.0, 8.7], [0.6, 10.2]]); };
    sh(C.skinD, 0.1); sh(C.skin, 0);
    g.fillStyle = ink(C.hair); fillPoly(g, [...arcPts(0, 10.4, 2.5, 0.35, Math.PI + 0.6, 18)]);
    g.fillStyle = ink(C.skinD, 'print'); ell(g, -0.5, 10.0, 0.45, 0.65); g.fillStyle = ink(C.ink, 'print'); circ(g, 1.45, 10.75, 0.13); fillPoly(g, tubePoly([[1.15, 11.2], [1.75, 11.15]], 0.06));
    num(g, ink, 0.2, 12.2, 3);
  }, 10.8, 13.4, 'stHd');
  const Jw = piece((g, ink) => {                                                                                 // нижняя челюсть
    g.fillStyle = ink(C.skinD); fillPoly(g, [[-0.3, 9.25], [2.35, 8.95], [2.4, 8.3], [1.9, 7.45], [0.6, 7.2], [-0.25, 7.9]]); g.fillStyle = ink(C.skin); fillPoly(g, [[-0.2, 9.15], [2.25, 8.9], [2.3, 8.35], [1.85, 7.55], [0.65, 7.32], [-0.15, 7.95]]);
    g.fillStyle = ink('#ffffff', 'print'); g.fillRect(1.2, 8.75, 1.0, 0.18); g.fillStyle = ink('#c86a6a', 'print'); ell(g, 2.15, 8.55, 0.2, 0.12);
    g.fillStyle = ink('#d84a4a', 'print'); fillPoly(g, [[0.25, 9.6], [1.1, 9.5], [1.0, 7.7], [0.15, 7.95]]); g.fillStyle = ink('#a82a2a', 'print'); for (const x of [0.4, 0.62, 0.84]) fillPoly(g, tubePoly([[x + 0.05, 9.5], [x - 0.05, 7.9]], 0.04));   // жевательная мышца
  }, 9.2, 13.4, 'stJw');
  const Lg = piece((g, ink) => {                                                                                 // нога сбоку
    stalk(g, ink, '#7a5a3a', 0.9, 3.4, 0.2);
    tag(g, ink, 0, 1.3, T('мышцы', 'muscles'), '#8a2a2a');
    const sh = (c, d) => { g.fillStyle = ink(c); ell(g, -1.2, 12.2, 1.55 + d, 1.65 + d); fillPoly(g, tubePoly([[-0.4, 12.8], [0, 7.4]], 2.4 + 2 * d, 1.45 + 2 * d)); fillPoly(g, tubePoly([[0, 7.5], [0.2, 3.3]], 1.25 + 2 * d, 0.8 + 2 * d)); ell(g, -0.3, 5.9, 0.72 + d, 1.4 + d); fillPoly(g, [[-2.4 - d, 13.9 + d], [1.0 + d, 13.9 + d], [1.0 + d, 12.4], [-2.4 - d, 12.4]]); };
    sh(C.skinD, 0.1); sh(C.skin, 0);
    g.fillStyle = ink('#e07a6a', 'print'); ell(g, -1.25, 12.1, 1.3, 1.4); ell(g, -0.3, 5.95, 0.6, 1.2); g.fillStyle = ink('#c85a4a', 'print'); for (const a of [-0.4, 0, 0.4]) fillPoly(g, tubePoly([[-1.25 + Math.sin(a) * 1.1, 12.1 + Math.cos(a) * 1.2], [-1.25 - Math.sin(a) * 1.1, 12.1 - Math.cos(a) * 1.2]], 0.04));   // ягодичная и икроножная
    g.fillStyle = ink('#3a6ab0'); g.beginPath(); g.roundRect(-2.5, 12.9, 3.6, 1.1, 0.3); g.fill();   // шорты
    g.fillStyle = ink('#f6f2e4', 'print'); fillPoly(g, tubePoly([[-0.45, 4.9], [-0.35, 3.3]], 0.34, 0.26));   // ахиллово сухожилие
    num(g, ink, -2.95, 11.6, 1); num(g, ink, -0.72, 3.95, 2);
  }, 7.8, 14.4, 'stLg');
  const Ft = piece((g, ink) => { const d = (c, w) => { g.fillStyle = ink(c); circ(g, -0.25, 2.95, 0.45 + w); fillPoly(g, [[-0.35, 3.4 + w], [0.65, 3.55 + w], [2.25 + w, 2.85], [2.25 + w, 2.45 - w], [-0.3, 2.5 - w]]); }; d(C.skinD, 0.08); d(C.skin, 0); g.fillStyle = ink('#f6f2e4', 'print'); fillPoly(g, tubePoly([[-0.35, 3.45], [-0.35, 3.05]], 0.26)); }, 7.8, 14.4, 'stFt');
  const Lb = piece((g, ink) => {                                                                                 // легенда
    stalk(g, ink, '#7a5a3a', 0.8, 2.4, 0);
    g.fillStyle = ink('#c9b48a'); g.beginPath(); g.roundRect(-3.7, 2.2, 7.4, 4.6, 0.35); g.fill(); g.fillStyle = ink('#fbf4e2'); g.beginPath(); g.roundRect(-3.55, 2.35, 7.1, 4.3, 0.3); g.fill();
    [[T('ягодичная', 'gluteus'), T('самая большая', 'the biggest')], [T('ахиллово сухожилие', 'Achilles tendon'), T('самое крепкое', 'the toughest')], [T('жевательная', 'jaw muscle'), T('самая сильная', 'the strongest')]].forEach(([a, b], i) => { const y = 5.9 - i * 1.3;
      g.fillStyle = ink('#2a5a9a', 'print'); circ(g, -3.0, y, 0.34); for (const [x, yy, s, px, c] of [[-3.0, y - 0.15, String(i + 1), 0.44, '#ffffff'], [-2.45, y - 0.05, a, 0.46, '#3a3a3a'], [-2.45, y - 0.6, b, 0.36, '#8a5a3a']]) { g.save(); g.translate(x, yy); g.scale(1, -1); g.font = `900 ${px}px Rubik, sans-serif`; g.textAlign = s.length < 2 ? 'center' : 'left'; g.fillStyle = ink(c, 'print'); g.fillText(s, 0, 0); g.restore(); } });
  }, 7.8, 7.2, 'stLb');
  const M = piece((g, ink) => {                                                                                  // лупа
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#fbeef0'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#3a6ab0', 'print'); fillPoly(g, tubePoly([[-1.0, 15.6], [-1.2, 17.6]], 0.5)); g.fillStyle = ink('#c83a3a', 'print'); fillPoly(g, tubePoly([[0.3, 15.8], [0.4, 16.8], [1.4, 17.3], [2.0, 16.6]], 0.55));   // вены и аорта
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('сердце без отдыха', 'heart never rests'), '#8a2a3a');
  }, 15, 18.8, 'stM');
  const Ht = piece((g, ink) => { const [x, y] = V.heart; g.fillStyle = ink('#a82a3a'); circ(g, x - 0.75, y + 0.75, 1.15); circ(g, x + 0.75, y + 0.75, 1.15); fillPoly(g, [[x - 1.85, y + 0.5], [x + 1.85, y + 0.5], [x, y - 1.9]]); g.fillStyle = ink('#d84a5a'); circ(g, x - 0.75, y + 0.75, 1.0); circ(g, x + 0.75, y + 0.75, 1.0); fillPoly(g, [[x - 1.7, y + 0.5], [x + 1.7, y + 0.5], [x, y - 1.7]]); g.fillStyle = ink('#f28a9a', 'print'); ell(g, x - 0.8, y + 1.0, 0.35, 0.22); g.fillStyle = ink('#a82a3a', 'print'); fillPoly(g, tubePoly(quad([x + 0.2, y + 1.4], [x - 0.1, y + 0.2], [x + 0.3, y - 1.0], 8), 0.06)); }, 5, 17, 'stHt');
  return { layers: [L(Hd, V.hDx, -0.62), L(Jw, V.hDx, -0.55), L(Lg, V.lDx, -0.62), L(Ft, V.lDx, -0.56), L(Lb, V.bDx, -0.55), L(M, V.mDx, -0.55), L(Ht, V.mDx, -0.48)], h: 18.8 };
}

// ---------- тело в цифрах ----------
// как в учебнике: инфографика. Слои: Xr рентген кисти «206 костей» → Gb глобус → Wk человечек (обходит Землю) → Gs мерный стакан «слюна 1 л» → Sv слюна (набирается) → Bb облачко «16 000 слов» → Ck часы: треть — сон → Hn стрелка
export const CNP = {
  xDx: -12.8, gDx: -5.0, sDx: 2.6, bDx: 7.0, cDx: 12.4, globe: [0, 8.6], sv: [0, 3.1], bub: [0, 10.3], clock: [0, 8.6],
};
function counts() {
  const V = CNP, txt = (g, ink, x, y, s, px, c, al) => { g.save(); g.translate(x, y); g.scale(1, -1); g.font = `900 ${px}px Rubik, sans-serif`; g.textAlign = al || 'center'; g.fillStyle = ink(c, 'print'); g.fillText(s, 0, 0); g.restore(); };
  const Xr = piece((g, ink) => {                                                                                 // рентген кисти
    stalk(g, ink, '#5a5a6a', 0.9, 2.6, 0);
    tag(g, ink, 0, 1.4, T('206 костей', '206 bones'), '#2a3a6a');
    g.fillStyle = ink('#2a3450'); g.beginPath(); g.roundRect(-3.1, 2.4, 6.2, 9.4, 0.3); g.fill(); g.fillStyle = ink('#3a4a6a', 'print'); g.fillRect(-2.95, 2.55, 5.9, 9.1);
    g.fillStyle = ink('#e8eef6', 'print');
    for (const [x, y] of [[-0.9, 4.4], [-0.3, 4.3], [0.3, 4.35], [0.9, 4.5], [-0.75, 5.0], [-0.2, 5.05], [0.35, 5.0], [0.85, 5.1]]) circ(g, x, y, 0.26);   // запястье
    const fing = [[-1.2, 0.0, 3], [-0.45, 0.0, 3], [0.3, 0.0, 3], [1.0, 0.0, 3]];
    fing.forEach(([x], i) => { const tilt = (i - 1.5) * 0.12; let px = x * 0.6, py = 5.4; const segs = [2.1, 1.3, 0.85, 0.6]; segs.forEach((L, k) => { const nx = px + Math.sin(tilt) * L, ny = py + Math.cos(tilt) * L; fillPoly(g, tubePoly([[px, py + 0.08], [nx, ny - 0.08]], 0.32 - k * 0.04, 0.26 - k * 0.04)); px = nx; py = ny + 0.12; }); });
    { let px = -1.1, py = 5.2; for (const [L, a] of [[1.4, -0.75], [1.0, -0.55], [0.7, -0.4]]) { const nx = px + Math.sin(a) * L, ny = py + Math.cos(a) * L; fillPoly(g, tubePoly([[px, py], [nx, ny]], 0.34, 0.28)); px = nx - 0.05; py = ny + 0.1; } }   // большой палец
    fillPoly(g, tubePoly([[-0.4, 2.6], [-0.5, 4.0]], 0.45)); fillPoly(g, tubePoly([[0.5, 2.6], [0.55, 4.0]], 0.38));
    txt(g, ink, 1.75, 3.1, T('27 в кисти', '27 per hand'), 0.36, '#bfe0f5');
  }, 8.6, 12.2, 'cnXr');
  const Gb = piece((g, ink) => {                                                                                 // глобус
    stalk(g, ink, '#8a6a4a', 0.9, 5.7, 0);
    tag(g, ink, 0, 2.2, T('Земля ×4', 'Earth ×4'), '#2a5a8a');
    g.fillStyle = ink('#8a6a4a'); fillPoly(g, tubePoly(arcPts(0, 8.6, 3.35, -Math.PI / 2 - 0.9, -Math.PI / 2 + 2.6, 20), 0.18));   // подставка-дуга
    g.fillStyle = ink('#3a7ac8'); circ(g, ...V.globe, 3.0); g.fillStyle = ink('#5aa0e0', 'print'); circ(g, ...V.globe, 2.85);
    g.fillStyle = ink('#5aa05a', 'print'); for (const [x, y, rx, ry, a] of [[-1.1, 9.8, 1.1, 0.8, 0.4], [-0.6, 7.6, 0.6, 1.1, -0.3], [1.3, 9.4, 0.9, 0.7, 0.2], [1.5, 7.4, 0.5, 0.8, 0.5]]) fillPoly(g, blob(x, y, rx, ry, 0.2, a));
    g.fillStyle = ink('#ffffff', 'print'); fillPoly(g, tubePoly(Array.from({ length: 13 }, (_, i) => [-2.85 + i * 0.475, 8.6 + 0.0]), 0.03));
  }, 13.2, 12.4, 'cnGb');
  const Wk = piece((g, ink) => { const x = 0, y = 11.6; g.translate(0, 11.6); g.scale(2, 2); g.translate(0, -11.6); g.fillStyle = ink('#d84a3a'); circ(g, x, y + 0.95, 0.22); fillPoly(g, tubePoly([[x, y + 0.75], [x, y + 0.3]], 0.22)); for (const s of [-1, 1]) fillPoly(g, tubePoly([[x, y + 0.32], [x + s * 0.22, y]], 0.12)); for (const s of [-1, 1]) fillPoly(g, tubePoly([[x, y + 0.65], [x + s * 0.28, y + 0.4]], 0.09)); }, 13.2, 14.2, 'cnWk');
  const Gs = piece((g, ink) => {                                                                                 // мерный стакан
    stalk(g, ink, '#7a7a8a', 0.9, 3.0, 0);
    tag(g, ink, 0, 1.8, T('слюна 1 л', 'saliva 1 L'), '#3a6a9a');
    g.fillStyle = ink('#9ab0c8'); fillPoly(g, [[-1.15, 2.9], [1.15, 2.9], [1.45, 8.7], [-1.45, 8.7]]); g.fillStyle = ink('#eef6fc'); fillPoly(g, [[-1.0, 3.05], [1.0, 3.05], [1.3, 8.6], [-1.3, 8.6]]);
    g.fillStyle = ink('#5a7a9a', 'print'); for (const [y, s] of [[5.5, '½'], [7.8, '1 л']]) { g.fillRect(0.55, y, 0.6, 0.05); txt(g, ink, 0.4, y - 0.1, s, 0.36, '#4a6a8a', 'right'); }
  }, 8.6, 9.2, 'cnGs');
  const Sv = piece((g, ink) => { g.fillStyle = ink('#bfe4f6'); fillPoly(g, [[-1.0, 3.1], [1.0, 3.1], [1.25, 7.85], [-1.25, 7.85]]); g.fillStyle = ink('#ffffff', 'print'); for (const [x, y] of [[-0.4, 5.2], [0.3, 6.4], [0.5, 4.2]]) circ(g, x, y, 0.1); }, 8.6, 9.2, 'cnSv');
  const Bb = piece((g, ink) => {                                                                                 // облачко «16 000 слов»
    stalk(g, ink, '#8a6a4a', 0.6, 8.6, 0);
    g.fillStyle = ink('#e0a040'); g.beginPath(); g.roundRect(-2.25, 8.9, 4.5, 2.9, 0.9); g.fill(); fillPoly(g, [[-0.4, 9.0], [0.4, 9.0], [0, 8.4]]); g.fillStyle = ink('#fff4d8'); g.beginPath(); g.roundRect(-2.1, 9.05, 4.2, 2.6, 0.8); g.fill();
    txt(g, ink, 0, 10.35, '16 000', 0.95, '#a05a10'); txt(g, ink, 0, 9.45, T('слов в день', 'words a day'), 0.42, '#7a5a2a');
  }, 5.2, 12.2, 'cnBb');
  const Ck = piece((g, ink) => {                                                                                 // часы жизни
    stalk(g, ink, '#7a5a3a', 0.9, 5.9, 0);
    tag(g, ink, 0, 1.8, T('сон — треть', 'sleep — ⅓'), '#2a3a7a');
    g.fillStyle = ink('#5a4a3a'); circ(g, ...V.clock, 2.95); g.fillStyle = ink('#fbf4e2'); circ(g, ...V.clock, 2.75);
    g.fillStyle = ink('#2a3a7a', 'print'); fillPoly(g, [V.clock, ...arcPts(...V.clock, 2.75, Math.PI / 2 - Math.PI * 2 / 3, Math.PI / 2, 24)].map((p) => p)); g.fillStyle = ink('#f2d860', 'print'); circ(g, 1.1, 9.8, 0.38); g.fillStyle = ink('#2a3a7a', 'print'); circ(g, 1.28, 9.92, 0.32);   // ночь — треть круга
    g.fillStyle = ink('#5a4a3a', 'print'); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; fillPoly(g, tubePoly([[Math.cos(a) * 2.4, 8.6 + Math.sin(a) * 2.4], [Math.cos(a) * 2.65, 8.6 + Math.sin(a) * 2.65]], 0.08)); }
    txt(g, ink, -1.1, 7.6, T('день', 'day'), 0.42, '#8a6a2a'); txt(g, ink, 1.6, 8.0, T('сон', 'sleep'), 0.42, '#f2d860');
  }, 10.4, 11.8, 'cnCk');
  const Hn = piece((g, ink) => { g.fillStyle = ink('#c03a2a'); fillPoly(g, tubePoly([[0, 8.6], [0, 10.9]], 0.16, 0.08)); fillPoly(g, [[-0.22, 10.75], [0.22, 10.75], [0, 11.2]]); circ(g, ...V.clock, 0.22); }, 10.4, 11.8, 'cnHn');
  return { layers: [L(Xr, V.xDx, -0.6), L(Gb, V.gDx, -0.62), L(Wk, V.gDx, -0.55), L(Gs, V.sDx, -0.6), L(Sv, V.sDx, -0.55), L(Bb, V.bDx, -0.58), L(Ck, V.cDx, -0.6), L(Hn, V.cDx, -0.53)], h: 18.8 };
}


// ---------- новорождённый ----------
// как в учебнике: череп с родничком, рефлексы, зрение на 30 см и мамин голос. Слои: Sk череп сверху с табличкой «300 → 206» → Fo родничок (закрывается) → Cb колыбель с малышом → Fc/Fy лицо спокойное / плачет → Mo мама с линейкой «30 см» → M лупа: палец взрослого → Ho/Hc ладошка раскрыта / сжата (хватательный рефлекс)
export const NBP = {
  sDx: -11.4, cDx: -3.4, oDx: 5.0, mDx: 11.6, fo: [0, 9.7], bface: [2.3, 6.6], hand: [-0.6, 12.8],
  tears: [[[2.0, 6.7], [1.6, 6.1], [1.4, 5.5]], [[2.65, 6.7], [3.0, 6.1], [3.2, 5.5]]],
  voice: [[[-1.5, 10.3], [-3.2, 9.6], [-4.4, 8.2], [-5.4, 7.2]], [[-1.5, 10.1], [-3.4, 8.8], [-5.2, 7.6]]],
};
function newborn() {
  const V = NBP;
  const Sk = piece((g, ink) => {                                                                                 // череп малыша сверху
    stalk(g, ink, '#a08a6a', 0.9, 3.3, 0);
    tag(g, ink, 0, 2.0, T('косточки', 'bones'), '#6a4a2a');
    g.fillStyle = ink('#c9b48a'); g.beginPath(); g.roundRect(-3.0, 3.1, 6.0, 1.6, 0.3); g.fill(); g.fillStyle = ink('#fbf4e2'); g.beginPath(); g.roundRect(-2.85, 3.25, 5.7, 1.3, 0.25); g.fill();
    g.save(); g.translate(0, 3.6); g.scale(1, -1); g.font = '900 0.8px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#6a3a2a', 'print'); g.fillText('300 → 206', 0, 0); g.restore();
    g.fillStyle = ink('#c8b48a'); g.fillRect(-0.4, 4.5, 0.8, 1.0); ell(g, 0, 8.4, 2.75, 3.35); g.fillStyle = ink('#f4ead4'); ell(g, 0, 8.4, 2.6, 3.2);
    g.fillStyle = ink('#c8a878', 'print'); fillPoly(g, tubePoly([[0, 5.3], [0, 11.5]], 0.07)); fillPoly(g, tubePoly(quad([-2.5, 9.0], [0, 10.4], [2.5, 9.0], 12), 0.07)); fillPoly(g, tubePoly(quad([-2.2, 6.2], [0, 7.0], [2.2, 6.2], 10), 0.07));   // швы
    g.fillStyle = ink('#e8d8bc', 'print'); circ(g, 0, 6.8, 0.35);                                                   // задний родничок
    const txt = (x, y, s) => { g.save(); g.translate(x, y); g.scale(1, -1); g.font = '900 0.42px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#8a6a4a', 'print'); g.fillText(s, 0, 0); g.restore(); };
    txt(0, 11.0, T('лоб', 'front'));
  }, 8.6, 12.2, 'nbSk');
  const Fo = piece((g, ink) => { const [x, y] = V.fo; g.fillStyle = ink('#f2b8b0'); fillPoly(g, [[x, y + 0.95], [x + 0.75, y], [x, y - 0.75], [x - 0.75, y]]); g.fillStyle = ink('#f8d0c8', 'print'); fillPoly(g, [[x, y + 0.7], [x + 0.5, y], [x, y - 0.5], [x - 0.5, y]]); }, 3, 11.2, 'nbFo');
  const Cb = piece((g, ink) => {                                                                                 // колыбель с малышом
    stalk(g, ink, '#8a6a4a', 0.9, 2.3, 0);
    tag(g, ink, 0, 1.2, T('малыш', 'baby'), '#4a6a9a');
    g.fillStyle = ink('#8a6a4a'); fillPoly(g, tubePoly(quad([-3.8, 3.0], [-0.3, 1.9], [3.4, 3.0], 16), 0.32));       // полозья
    g.fillStyle = ink('#c89a5a'); g.beginPath(); g.roundRect(-3.7, 2.9, 7.0, 3.0, 0.9); g.fill(); g.fillStyle = ink('#a8783a', 'print'); for (let x = -3.2; x < 3.2; x += 0.5) fillPoly(g, tubePoly([[x, 3.1], [x + 0.2, 5.7]], 0.05));   // плетёная корзинка
    g.fillStyle = ink('#8ab8e8'); g.beginPath(); g.roundRect(-2.8, 5.0, 4.3, 1.8, 0.8); g.fill(); g.fillStyle = ink('#bcd8f4', 'print'); for (const x of [-2.0, -0.8, 0.4]) fillPoly(g, tubePoly(quad([x, 5.2], [x + 0.35, 6.2], [x + 0.15, 6.7], 4), 0.07));   // одеяльце
    g.fillStyle = ink(C.skinD); circ(g, ...V.bface, 1.08); g.fillStyle = ink('#f6c8d8'); fillPoly(g, [...arcPts(V.bface[0], V.bface[1] + 0.1, 1.12, 0.1, Math.PI - 0.1, 14)]); circ(g, V.bface[0], V.bface[1] + 1.2, 0.25);   // шапочка
  }, 8.6, 9.0, 'nbCb');
  const face = (cry) => piece((g, ink) => {
    const [x, y] = V.bface; g.fillStyle = ink(C.skin); circ(g, x, y - 0.12, 0.88);
    g.fillStyle = ink(C.ink, 'print');
    if (!cry) { for (const s of [-1, 1]) fillPoly(g, tubePoly(quad([x + s * 0.32 - 0.15, y - 0.02], [x + s * 0.32, y - 0.14], [x + s * 0.32 + 0.15, y - 0.02], 5), 0.05)); fillPoly(g, tubePoly(quad([x - 0.18, y - 0.48], [x, y - 0.58], [x + 0.18, y - 0.48], 5), 0.05)); }
    else { for (const s of [-1, 1]) fillPoly(g, tubePoly([[x + s * 0.5, y + 0.02], [x + s * 0.22, y - 0.1], [x + s * 0.5, y - 0.2]], 0.06)); g.fillStyle = ink('#8a2a2a', 'print'); ell(g, x, y - 0.55, 0.3, 0.22); }
    g.fillStyle = ink('#f29a9a', 'print'); for (const s of [-1, 1]) ell(g, x + s * 0.55, y - 0.35, 0.15, 0.08);
  }, 8.6, 9.0, cry ? 'nbFy' : 'nbFc');
  const Mo = piece((g, ink) => {                                                                                 // мама и «30 см»
    stalk(g, ink, '#8a6a4a', 0.9, 5.4, 0);
    g.fillStyle = ink('#c05a7a'); g.beginPath(); g.roundRect(-2.0, 5.2, 4.0, 4.4, 1.2); g.fill(); g.fillStyle = ink(C.skin); fillPoly(g, tubePoly([[0, 9.2], [0, 9.9]], 0.8));
    g.fillStyle = ink('#5a3418'); circ(g, 0, 11.0, 1.62); fillPoly(g, tubePoly([[1.2, 11.0], [1.5, 9.2]], 0.9, 0.6));
    g.fillStyle = ink(C.skin); circ(g, -0.12, 10.85, 1.32);
    g.fillStyle = ink(C.ink, 'print'); for (const s of [-1, 1]) circ(g, -0.12 + s * 0.45, 11.05, 0.1); fillPoly(g, tubePoly(quad([-0.5, 10.4], [-0.12, 10.15], [0.26, 10.4], 6), 0.06)); g.fillStyle = ink('#f29a9a', 'print'); for (const s of [-1, 1]) ell(g, -0.12 + s * 0.75, 10.55, 0.2, 0.1);
    g.fillStyle = ink('#f2c84a'); g.fillRect(-5.85, 12.55, 5.2, 0.62); fillPoly(g, tubePoly([[-0.8, 12.8], [-0.4, 12.3]], 0.3));   // линейка
    g.fillStyle = ink('#8a6a2a', 'print'); for (let x = -5.7; x < -0.7; x += 0.25) g.fillRect(x, 12.55, 0.04, ((Math.round((x + 5.7) / 0.25)) % 4) ? 0.14 : 0.26);
    g.save(); g.translate(-3.25, 12.68); g.scale(1, -1); g.font = '900 0.44px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#4a3a1a', 'print'); g.fillText(T('30 см', '30 cm'), 0, 0); g.restore();
    tag(g, ink, 0, 4.2, T('мама', 'mom'), '#9a3a5a');
  }, 13.0, 14.0, 'nbMo');
  const M = piece((g, ink) => {                                                                                  // лупа: палец взрослого
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#fbf2e6'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#c8906a'); fillPoly(g, tubePoly([[4.1, 14.4], [-0.9, 14.4]], 1.65)); g.fillStyle = ink('#e8b08a'); fillPoly(g, tubePoly([[4.1, 14.4], [-0.8, 14.4]], 1.45));
    g.fillStyle = ink('#f6d8c8', 'print'); g.beginPath(); g.roundRect(-1.4, 14.55, 1.1, 0.55, 0.25); g.fill(); g.fillStyle = ink('#b8805a', 'print'); for (const x of [1.4, 1.6]) fillPoly(g, tubePoly(quad([x, 13.8], [x + 0.12, 14.4], [x, 15.0], 4), 0.04));
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('рефлекс', 'grasp reflex'), '#6a3a5a');
  }, 12, 18.8, 'nbM');
  const hand = (closed) => piece((g, ink) => {                                                                   // ладошка малыша
    const draw = (c, d) => { g.fillStyle = ink(c);
      if (!closed) { fillPoly(g, tubePoly([[-3.4, 9.9], [-1.3, 11.6]], 1.2 + d, 1.05 + d)); ell(g, -0.9, 12.0, 1.05 + d, 0.8 + d);   // раскрытая ладонь под пальцем
        for (let k = 0; k < 4; k++) { const x = -1.65 + k * 0.5; fillPoly(g, tubePoly([[x, 12.2], [x + 0.08 * (k - 1.5), 13.15 + (k === 1 || k === 2 ? 0.1 : 0)]], 0.4 + d, 0.34 + d)); }
        fillPoly(g, tubePoly([[-1.7, 11.8], [-2.5, 12.5]], 0.42 + d, 0.36 + d)); }
      else { fillPoly(g, tubePoly([[-3.4, 9.9], [-1.0, 12.3]], 1.2 + d, 1.05 + d)); ell(g, -0.5, 12.8, 1.1 + d, 0.8 + d);              // кулачок обхватил палец
        g.beginPath(); g.roundRect(-1.55 - d, 12.9 - d, 2.1 + 2 * d, 2.5 + 2 * d, 0.5); g.fill(); for (let k = 0; k < 4; k++) circ(g, -1.25 + k * 0.5, 15.35, 0.28 + d);
        fillPoly(g, tubePoly([[-1.4, 12.6], [-1.9, 13.7], [-1.35, 14.3]], 0.42 + d, 0.36 + d)); } };
    draw(C.skinD, 0.08); draw(C.skin, 0);
    g.fillStyle = ink(C.skinD, 'print'); if (closed) for (let k = 1; k < 4; k++) fillPoly(g, tubePoly([[-1.5 + k * 0.5, 15.45], [-1.5 + k * 0.5, 13.2]], 0.05)); else for (let k = 0; k < 4; k++) circ(g, -1.65 + k * 0.5 + 0.08 * (k - 1.5), 12.75, 0.05);
  }, 9, 17, closed ? 'nbHc' : 'nbHo');
  return { layers: [L(Sk, V.sDx, -0.6), L(Fo, V.sDx, -0.52), L(Cb, V.cDx, -0.65), L(face(false), V.cDx, -0.57), L(face(true), V.cDx, -0.56), L(Mo, V.oDx, -0.7), L(M, V.mDx, -0.55), L(hand(false), V.mDx, -0.48), L(hand(true), V.mDx, -0.4)], h: 18.8 };
}

// ---------- обновление ----------
// как в учебнике: сколько живут клетки и как обновляется кожа. Слои: Ch график «срок жизни» (шкала времени) → B0–B3 полоски времени (растут) → Sk кожа в разрезе: снизу рождаются клетки, сверху отшелушиваются → M лупа: край века → Lo старая ресница (выпадает) → Ln новая ресница (растёт)
const RN_DAYS = [90, 120, 3650, 30000];
export const RNP = {
  cDx: -10.6, kDx: 0.8, mDx: 10.8, rows: [8.6, 7.0, 5.4, 3.8], x0: -0.1, len: RN_DAYS.map((d) => 4.0 * Math.log10(d) / Math.log10(30000)), lash: [0, 13.0],
  up: [-2.6, -1.0, 0.6, 2.2].map((x) => [[x, 4.8], [x + 0.2, 6.6], [x - 0.1, 8.4], [x + 0.1, 9.7]]),
  off: [[[-2.2, 10.0], [-1.6, 10.9], [-0.8, 11.3]], [[1.2, 10.0], [1.9, 10.8], [2.8, 11.2]]],
};
function renew() {
  const V = RNP;
  const Ch = piece((g, ink) => {                                                                                 // график «срок жизни»
    g.scale(1.25, 1.25);
    stalk(g, ink, '#7a5a3a', 0.9, 2.6, 0);
    tag(g, ink, 0, 1.4, T('срок жизни', 'lifespan'), '#3a5a8a');
    g.fillStyle = ink('#c9b48a'); g.beginPath(); g.roundRect(-4.4, 2.4, 8.8, 7.4, 0.35); g.fill(); g.fillStyle = ink('#fbf4e2'); g.beginPath(); g.roundRect(-4.25, 2.55, 8.5, 7.1, 0.3); g.fill();
    const txt = (x, y, s, px, c) => { g.save(); g.translate(x, y); g.scale(1, -1); g.font = `900 ${px}px Rubik, sans-serif`; g.textAlign = 'left'; g.fillStyle = ink(c, 'print'); g.fillText(s, 0, 0); g.restore(); };
    const names = [T('ресница', 'eyelash'), T('эритроцит', 'red cell'), T('кость', 'bone'), T('мозг', 'brain')], when = [T('3 мес', '3 months'), T('4 мес', '4 months'), T('10 лет', '10 years'), T('вся жизнь', 'lifetime')];
    V.rows.forEach((y, i) => {
      g.fillStyle = ink('#e4dcc8', 'print'); g.fillRect(V.x0, y - 0.22, 4.0, 0.44);
      txt(-3.3, y - 0.14, names[i], 0.56, '#3a3a3a'); txt(V.x0, y - 0.74, when[i], 0.44, '#7a6a5a');
      const ix = -3.75; g.fillStyle = ink(['#3a2a1a', '#d83a3a', '#e8dcc0', '#f0a0b8'][i], 'print');
      if (i === 0) fillPoly(g, tubePoly(quad([ix - 0.1, y - 0.3], [ix - 0.15, y + 0.1], [ix + 0.2, y + 0.35], 6), 0.07, 0.02));
      else if (i === 1) { circ(g, ix, y, 0.3); g.fillStyle = ink('#f07a7a', 'print'); circ(g, ix, y, 0.13); }
      else if (i === 2) { fillPoly(g, tubePoly([[ix - 0.2, y - 0.2], [ix + 0.2, y + 0.2]], 0.14)); for (const [dx, dy] of [[-0.22, -0.12], [-0.12, -0.24], [0.22, 0.12], [0.12, 0.24]]) circ(g, ix + dx, y + dy, 0.1); }
      else { ell(g, ix, y, 0.34, 0.26); g.fillStyle = ink('#c06a8a', 'print'); fillPoly(g, tubePoly(quad([ix - 0.2, y], [ix, y + 0.15], [ix + 0.2, y], 5), 0.03)); }
    });
  }, 11.8, 12.8, 'rnCh');
  const bars = V.rows.map((y, i) => piece((g, ink) => { g.scale(1.25, 1.25); g.fillStyle = ink(['#6a4a3a', '#d84a4a', '#c8b080', '#d870a0'][i]); g.beginPath(); g.roundRect(V.x0, y - 0.2, V.len[i], 0.4, 0.15); g.fill(); }, 11.8, 12.8, 'rnB' + i));
  const Sk = piece((g, ink) => {                                                                                 // кожа в разрезе
    stalk(g, ink, '#a06a5a', 0.9, 3.0, 0);
    tag(g, ink, 0, 1.8, T('кожа', 'skin'), '#8a3a3a');
    g.fillStyle = ink('#c07a6a'); g.fillRect(-3.75, 2.8, 7.5, 7.45);
    g.fillStyle = ink('#f2b8a8'); g.fillRect(-3.6, 2.95, 7.2, 1.5); g.fillStyle = ink('#d83a3a', 'print'); fillPoly(g, tubePoly(Array.from({ length: 14 }, (_, i) => [-3.4 + i * 0.52, 3.6 + 0.2 * Math.sin(i)]), 0.12));   // дерма с сосудом
    g.fillStyle = ink('#f6d4c4'); g.fillRect(-3.6, 4.45, 7.2, 5.65);
    g.fillStyle = ink('#b07ab8', 'print'); for (let i = 0; i < 10; i++) circ(g, -3.25 + i * 0.72, 4.8, 0.3);          // молодые клетки
    g.fillStyle = ink('#eab8a8', 'print'); for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) ell(g, -2.9 + i * 0.72 + (r % 2) * 0.36, 5.7 + r * 0.8, 0.32, 0.3 - r * 0.04);
    g.fillStyle = ink('#e0c0a8', 'print'); for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) ell(g, -2.9 + i * 0.85 + r * 0.4, 8.25 + r * 0.45, 0.42, 0.13);
    g.fillStyle = ink('#d8c8b0', 'print'); for (let r = 0; r < 3; r++) g.fillRect(-3.6, 9.3 + r * 0.26, 7.2, 0.1);   // роговой слой
    const txt = (y, s, c) => { g.save(); g.translate(3.45, y); g.scale(1, -1); g.font = '900 0.34px Rubik, sans-serif'; g.textAlign = 'right'; g.fillStyle = ink(c, 'print'); g.fillText(s, 0, 0); g.restore(); };
    txt(9.75, T('старые', 'old'), '#7a6a5a'); txt(5.15, T('новые', 'new'), '#6a3a7a');
  }, 8.4, 10.8, 'rnSk');
  const M = piece((g, ink) => {                                                                                  // лупа: край века
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f8f4ec'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#f2c8b0', 'print'); fillPoly(g, [[-4.2, 9.8], [4.2, 9.8], [4.2, 12.9], ...Array.from({ length: 17 }, (_, i) => [4.0 - i * 0.5, 12.9 + 0.35 * Math.sin(i * 0.4)])]);   // веко
    g.fillStyle = ink('#d8a088', 'print'); fillPoly(g, tubePoly(Array.from({ length: 17 }, (_, i) => [4.0 - i * 0.5, 12.9 + 0.35 * Math.sin(i * 0.4)]), 0.1));
    g.fillStyle = ink('#3a2418', 'print'); for (const x of [-2.0, 0, 2.0]) ell(g, x, 12.3, 0.25, 0.4);              // луковицы
    for (const x of [-2.0, 2.0]) fillPoly(g, tubePoly(quad([x, 12.5], [x - 0.2, 15.0], [x + 0.6, 16.6], 10), 0.13, 0.03));
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('ресница', 'eyelash'), '#6a4a2a');
  }, 11, 18.8, 'rnM');
  const lash = (nw) => piece((g, ink) => { g.fillStyle = ink(nw ? '#4a2a1a' : '#2a1a10'); ell(g, 0, 12.4, 0.26, 0.42); fillPoly(g, tubePoly(quad([0, 12.5], [-0.2, 15.2], [0.65, 16.9], 10), 0.15, 0.04)); }, 3, 17.4, nw ? 'rnLn' : 'rnLo');
  return { layers: [L(Ch, V.cDx, -0.6), ...bars.map((b) => L(b, V.cDx, -0.54)), L(Sk, V.kDx, -0.6), L(M, V.mDx, -0.55), L(lash(false), V.mDx, -0.48), L(lash(true), V.mDx, -0.47)], h: 18.8 };
}

// ---------- старение ----------
// как в учебнике: седина, морщинки и очки для чтения. Слои: Pb человек (плечи) → Fy молодое лицо → Fo пожилое лицо → Gf очки на лице → Ey глаз в разрезе с книжкой → Gl линза очков перед глазом → M лупа: волос и пигментные клетки → Hy тёмный волос → Hw седой волос
export const AGP = {
  pDx: -11.4, eDx: -0.8, mDx: 11.2, head: [0, 9.4], glass: [-2.6 * 1.3, 8.6 * 1.3], hair: [0, 14.6],
  young: [[[-3.9, 8.6], [-1.0, 9.5], [3.4, 8.6]], [[-3.9, 8.6], [-1.0, 8.6], [3.4, 8.6]], [[-3.9, 8.6], [-1.0, 7.7], [3.4, 8.6]]],
  old: [[[-3.9, 8.6], [-1.0, 9.5], [5.4, 8.0]], [[-3.9, 8.6], [-1.0, 8.6], [5.4, 8.6]], [[-3.9, 8.6], [-1.0, 7.7], [5.4, 9.2]]],
  fixed: [[[-3.9, 8.6], [-2.6, 9.2], [-1.0, 9.6], [3.4, 8.6]], [[-3.9, 8.6], [-2.6, 8.6], [-1.0, 8.6], [3.4, 8.6]], [[-3.9, 8.6], [-2.6, 8.0], [-1.0, 7.6], [3.4, 8.6]]],
  pig: [[[-1.3, 11.3], [-0.5, 11.9], [0, 13.0], [0, 15.6]], [[1.3, 11.3], [0.5, 11.9], [0, 13.2], [0, 16.4]]],
};
function aging() {
  const V = AGP;
  const Pb = piece((g, ink) => {                                                                                 // плечи
    stalk(g, ink, '#7a5a3a', 0.9, 3.1, 0);
    tag(g, ink, 0, 1.9, T('возраст', 'age'), '#5a4a7a');
    g.fillStyle = ink('#6a7ab0'); g.beginPath(); g.roundRect(-2.4, 2.9, 4.8, 4.4, 1.3); g.fill(); g.fillStyle = ink('#8a9ad0', 'print'); fillPoly(g, [[-0.7, 7.3], [0, 6.2], [0.7, 7.3]]);
    g.fillStyle = ink(C.skin); fillPoly(g, tubePoly([[0, 7.0], [0, 8.0]], 0.9));
  }, 7.8, 12, 'agPb');
  const face = (old) => piece((g, ink) => {
    const [x, y] = V.head;
    g.fillStyle = ink(old ? '#e8e8e8' : '#5a3418'); circ(g, x, y + 0.15, 1.85); if (old) { g.fillStyle = ink('#c8c8c8'); circ(g, x, y + 0.15, 1.85); }
    g.fillStyle = ink(C.skin); circ(g, x, y - 0.1, 1.62);
    g.fillStyle = ink(old ? '#f2f2f2' : '#5a3418'); if (old) { for (const s of [-1, 1]) ell(g, x + s * 1.45, y + 0.3, 0.42, 0.75); } else fillPoly(g, [...arcPts(x, y + 0.05, 1.72, 0.25, Math.PI - 0.25, 14)]);
    g.fillStyle = ink(C.ink, 'print'); for (const s of [-1, 1]) circ(g, x + s * 0.55, y + 0.05, 0.12);
    fillPoly(g, tubePoly(quad([x - 0.55, y - 0.7], [x, y - (old ? 0.95 : 1.05)], [x + 0.55, y - 0.7], 8), 0.07));
    g.fillStyle = ink('#f29a9a', 'print'); for (const s of [-1, 1]) ell(g, x + s * 0.95, y - 0.4, 0.24, 0.12);
    if (old) { g.fillStyle = ink('#c89a80', 'print'); for (const dy of [0.95, 1.2]) fillPoly(g, tubePoly(quad([x - 0.7, y + dy], [x, y + dy + 0.08], [x + 0.7, y + dy], 6), 0.04));   // морщинки на лбу
      for (const s of [-1, 1]) for (const a of [-0.3, 0, 0.3]) fillPoly(g, tubePoly([[x + s * 0.85, y + 0.05], [x + s * (1.15 + 0.02), y + 0.05 + a * 0.6]], 0.035));   // гусиные лапки
      for (const s of [-1, 1]) fillPoly(g, tubePoly(quad([x + s * 0.5, y - 0.3], [x + s * 0.72, y - 0.65], [x + s * 0.62, y - 0.95], 5), 0.035)); }
  }, 6, 12, old ? 'agFo' : 'agFy');
  const Gf = piece((g, ink) => { const [x, y] = V.head; g.fillStyle = ink('#3a3a4a'); for (const s of [-1, 1]) circ(g, x + s * 0.6, y + 0.05, 0.52); fillPoly(g, tubePoly([[x - 0.2, y + 0.12], [x + 0.2, y + 0.12]], 0.1)); for (const s of [-1, 1]) fillPoly(g, tubePoly([[x + s * 1.08, y + 0.15], [x + s * 1.55, y + 0.3]], 0.08));
    g.fillStyle = ink('#d8ecf8'); for (const s of [-1, 1]) circ(g, x + s * 0.6, y + 0.05, 0.42); g.fillStyle = ink(C.ink, 'print'); for (const s of [-1, 1]) circ(g, x + s * 0.6, y + 0.05, 0.15); }, 6, 12, 'agGf');
  const Ey = piece((g, ink) => {                                                                                 // глаз в разрезе
    g.scale(1.3, 1.3);
    stalk(g, ink, '#8a6a4a', 0.9, 6.1, 0.8);
    tag(g, ink, 0.4, 4.2, T('глаз и очки', 'eye and glasses'), '#3a5a8a');
    g.fillStyle = ink('#b8a8a0'); circ(g, 1.0, 8.6, 2.75); fillPoly(g, tubePoly([[3.4, 8.6], [4.8, 7.8]], 0.7, 0.55)); g.fillStyle = ink('#f8f4f0'); circ(g, 1.0, 8.6, 2.6);
    g.fillStyle = ink('#f2c84a', 'print'); fillPoly(g, tubePoly([[3.5, 8.6], [4.7, 7.85]], 0.4, 0.3));               // зрительный нерв
    g.fillStyle = ink('#e88a8a', 'print'); fillPoly(g, tubePoly(arcPts(1.0, 8.6, 2.45, -1.0, 1.0, 14), 0.18));        // сетчатка
    g.fillStyle = ink('#d8ecf8'); fillPoly(g, [...arcPts(-1.2, 8.6, 1.15, Math.PI / 2, Math.PI * 1.5, 12)]);          // роговица
    g.fillStyle = ink('#5a8ac0', 'print'); for (const s of [-1, 1]) g.fillRect(-1.25, 8.6 + s * 1.25 - 0.4, 0.22, 0.8); // радужка
    g.fillStyle = ink('#c8e0f0', 'print'); ell(g, -0.95, 8.6, 0.42, 1.1); g.fillStyle = ink('#9ac0e0', 'print'); fillPoly(g, tubePoly(arcPts(-0.95, 8.6, 0.42, 0, Math.PI * 2, 18).map(([px, py]) => [px, 8.6 + (py - 8.6) * 2.6]), 0.05));   // хрусталик
    g.fillStyle = ink('#fbf4e2'); g.beginPath(); g.roundRect(-4.6, 7.6, 1.1, 2.0, 0.15); g.fill(); fillPoly(g, tubePoly([[-4.05, 7.7], [-4.05, 4.9]], 0.25));   // страничка книги на подставке
    g.save(); g.translate(-4.05, 8.4); g.scale(1, -1); g.font = '900 0.7px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#3a3a3a', 'print'); g.fillText(T('Аа', 'Aa'), 0, 0); g.restore();
  }, 18.6, 15.4, 'agEy');
  const Gl = piece((g, ink) => { g.scale(1.3, 1.3); const [x, y] = [-2.6, 8.6]; g.fillStyle = ink('#3a3a4a'); ell(g, x, y, 0.42, 1.55); g.fillStyle = ink('#cfe8f8'); ell(g, x, y, 0.3, 1.42); }, 16.2, 15.4, 'agGl');
  const M = piece((g, ink) => {                                                                                  // лупа: волос
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f6d4c0'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#fbf2ea', 'print'); fillPoly(g, [[-4.2, 15.6], [4.2, 15.6], [4.2, 18.4], [-4.2, 18.4]]);       // воздух над кожей
    g.fillStyle = ink('#e0a890', 'print'); fillPoly(g, tubePoly([[-4.2, 15.6], [4.2, 15.6]], 0.12));
    g.fillStyle = ink('#e8b8a0', 'print'); ell(g, 0, 12.6, 1.1, 1.9); g.fillStyle = ink('#f2c8b0', 'print'); ell(g, 0, 11.4, 0.75, 0.55);   // фолликул
    g.fillStyle = ink('#7a3a8a', 'print'); for (const s of [-1, 1]) { circ(g, s * 1.3, 11.3, 0.24); for (const a of [0.5, 1.6, 2.6, 4.0]) fillPoly(g, tubePoly([[s * 1.3, 11.3], [s * 1.3 + Math.cos(a) * 0.5, 11.3 + Math.sin(a) * 0.45]], 0.06, 0.02)); }   // пигментные клетки
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('волос седеет', 'hair turns gray'), '#5a3a5a');
  }, 13, 18.8, 'agM');
  const shaft = (gray) => piece((g, ink) => { g.fillStyle = ink(gray ? '#9a9a9a' : '#3a2010'); fillPoly(g, tubePoly([[0, 11.6], [0, 15.6], [0.3, 17.9]], 0.62, 0.42)); ell(g, 0, 11.6, 0.6, 0.48); g.fillStyle = ink(gray ? '#f4f4f4' : '#6a3a1a'); fillPoly(g, tubePoly([[0, 11.7], [0, 15.6], [0.3, 17.8]], 0.44, 0.28)); }, 3, 18.6, gray ? 'agHw' : 'agHy');
  return { layers: [L(Pb, V.pDx, -0.6), L(face(false), V.pDx, -0.53), L(face(true), V.pDx, -0.52), L(Gf, V.pDx, -0.46), L(Ey, V.eDx, -0.65), L(Gl, V.eDx, -0.5), L(M, V.mDx, -0.55), L(shaft(false), V.mDx, -0.48), L(shaft(true), V.mDx, -0.47)], h: 18.8 };
}

// ---------- долгая жизнь ----------
// как в учебнике: привычки, которые продлевают и сокращают жизнь. Слои: Fm скамейка с бабушкой, дедушкой и внуком → Hb табло привычек с полоской жизни 0–100 → Lf заливка полоски → Ck торт «100» → Fl огоньки свечей
export const LLP = {
  fDx: -11.0, hDx: 0.4, cDx: 11.0, bar: [-3.8, 3.4], flame: [0, 8.6],
  good: [-3.4, -1.2, 1.0, 3.2].map((x) => [[x, 7.7], [x * 0.6, 5.6], [0, 3.95]]), bad: [-2.2, 2.2].map((x) => [[x, 5.2], [x * 0.5, 4.6], [0, 3.95]]),
  talk: [[[-2.0, 8.3], [0.2, 9.4], [2.2, 7.3]], [[2.2, 7.4], [1.4, 8.6], [0.4, 8.3]]],
};
function longlife() {
  const V = LLP;
  const Fm = piece((g, ink) => {                                                                                 // семья на скамейке
    g.fillStyle = ink('#7a5232'); for (const x of [-3.2, 3.2]) g.fillRect(x - 0.22, 0, 0.44, 3.4); g.fillRect(-3.7, 3.2, 7.4, 0.42); g.fillRect(-3.7, 4.4, 7.4, 0.32); g.fillRect(-3.7, 5.2, 7.4, 0.32);
    tag(g, ink, 0, 1.6, T('друзья и семья', 'friends & family'), '#7a3a5a');
    const pers = (x, h, r, body, hair, gray, kid) => {
      g.fillStyle = ink('#3a3a4a'); for (const s of [-1, 1]) fillPoly(g, tubePoly([[x + s * 0.32, 3.5], [x + s * 0.35, kid ? 2.4 : 1.8]], 0.34));
      g.fillStyle = ink(body); g.beginPath(); g.roundRect(x - (kid ? 0.8 : 1.0), 3.3, kid ? 1.6 : 2.0, h, 0.55); g.fill();
      fillPoly(g, tubePoly([[x, 3.3 + h - 0.2], [x, 3.3 + h + 0.4]], 0.5));
      const hy = 3.3 + h + 0.4 + r * 0.85; g.fillStyle = ink(hair); circ(g, x, hy + 0.1, r + 0.08); if (gray === 'bun') circ(g, x, hy + r + 0.15, 0.38);
      g.fillStyle = ink(C.skin); circ(g, x, hy - 0.05, r * 0.9);
      g.fillStyle = ink(C.ink, 'print'); for (const s of [-1, 1]) circ(g, x + s * r * 0.33, hy, 0.07); fillPoly(g, tubePoly(quad([x - r * 0.3, hy - r * 0.38], [x, hy - r * 0.55], [x + r * 0.3, hy - r * 0.38], 6), 0.05));
      g.fillStyle = ink('#f29a9a', 'print'); for (const s of [-1, 1]) ell(g, x + s * r * 0.58, hy - r * 0.25, 0.14, 0.08);
      if (gray === 'gl') { g.fillStyle = ink('#3a3a4a', 'print'); for (const s of [-1, 1]) fillPoly(g, tubePoly(arcPts(x + s * r * 0.33, hy, 0.2, 0, Math.PI * 2, 10), 0.04)); }
    };
    pers(-2.2, 2.7, 0.85, '#c84a5a', '#e4e4e4', 'bun'); pers(0.2, 2.9, 0.9, '#4a9a6a', '#d8d8d8', 'gl'); pers(2.3, 2.1, 0.75, '#f2c84a', '#6a4020', '', true);
  }, 14.4, 9.6, 'llFm');
  const Hb = piece((g, ink) => {                                                                                 // табло привычек
    stalk(g, ink, '#7a5a3a', 0.9, 2.4, 0);
    g.fillStyle = ink('#c9b48a'); g.beginPath(); g.roundRect(-4.7, 2.1, 9.4, 8.3, 0.4); g.fill(); g.fillStyle = ink('#fbf4e2'); g.beginPath(); g.roundRect(-4.55, 2.25, 9.1, 8.0, 0.35); g.fill();
    const txt = (x, y, s, px, c) => { g.save(); g.translate(x, y); g.scale(1, -1); g.font = `900 ${px}px Rubik, sans-serif`; g.textAlign = 'center'; g.fillStyle = ink(c, 'print'); g.fillText(s, 0, 0); g.restore(); };
    const gn = [T('движение', 'move'), T('еда', 'food'), T('сон', 'sleep'), T('друзья', 'friends')];
    [-3.4, -1.2, 1.0, 3.2].forEach((x, i) => { const y = 8.7; g.fillStyle = ink('#8ad07a', 'print'); circ(g, x, y, 0.78); g.fillStyle = ink('#ffffff', 'print'); circ(g, x, y, 0.62); txt(x, y - 1.2, gn[i], 0.36, '#2a6a2a');
      if (i === 0) { g.fillStyle = ink('#3a7ad0', 'print'); fillPoly(g, [[x - 0.4, y - 0.25], [x + 0.45, y - 0.25], [x + 0.45, y - 0.05], [x, y + 0.05], [x - 0.15, y + 0.35], [x - 0.4, y + 0.3]]); }   // кроссовок
      else if (i === 1) { g.fillStyle = ink('#e0403a', 'print'); circ(g, x, y - 0.05, 0.35); g.fillStyle = ink('#3a8a3a', 'print'); ell(g, x + 0.15, y + 0.38, 0.15, 0.07); }   // яблоко
      else if (i === 2) { g.fillStyle = ink('#e0b020', 'print'); circ(g, x, y, 0.38); g.fillStyle = ink('#ffffff', 'print'); circ(g, x + 0.2, y + 0.12, 0.32); }   // месяц
      else { g.fillStyle = ink('#e05a8a', 'print'); circ(g, x - 0.17, y + 0.08, 0.2); circ(g, x + 0.17, y + 0.08, 0.2); fillPoly(g, [[x - 0.36, y + 0.02], [x + 0.36, y + 0.02], [x, y - 0.38]]); } });   // сердечко
    const bn = [T('курение', 'smoking'), T('сладкое', 'sweets')];
    [-2.2, 2.2].forEach((x, i) => { const y = 6.0; g.fillStyle = ink('#e86a5a', 'print'); circ(g, x, y, 0.78); g.fillStyle = ink('#ffffff', 'print'); circ(g, x, y, 0.62); txt(x, y - 1.2, bn[i], 0.36, '#a02a2a');
      if (i === 0) { g.fillStyle = ink('#f2f2f2', 'print'); g.fillRect(x - 0.45, y - 0.08, 0.7, 0.16); g.fillStyle = ink('#e08a3a', 'print'); g.fillRect(x + 0.25, y - 0.08, 0.2, 0.16); }
      else { g.fillStyle = ink('#d04a9a', 'print'); circ(g, x, y, 0.22); fillPoly(g, [[x - 0.2, y], [x - 0.5, y + 0.18], [x - 0.5, y - 0.18]]); fillPoly(g, [[x + 0.2, y], [x + 0.5, y + 0.18], [x + 0.5, y - 0.18]]); }
      g.fillStyle = ink('#d02a2a', 'print'); fillPoly(g, tubePoly([[x - 0.5, y - 0.5], [x + 0.5, y + 0.5]], 0.1)); });   // перечёркнуто
    g.fillStyle = ink('#e4dcc8', 'print'); g.fillRect(-3.8, 3.15, 7.6, 0.5);
    for (const [x, s] of [[-3.8, '0'], [0, '50'], [3.8, '100']]) { g.fillStyle = ink('#7a6a5a', 'print'); g.fillRect(x - 0.03, 3.0, 0.06, 0.15); txt(x, 2.45, s, 0.42, '#5a4a3a'); }
  }, 9.8, 10.8, 'llHb');
  const Lf = piece((g, ink) => { g.fillStyle = ink('#4aa04a'); g.beginPath(); g.roundRect(-3.8, 3.15, 7.6, 0.5, 0.2); g.fill(); }, 9.8, 10.8, 'llLf');
  const Ck = piece((g, ink) => {                                                                                 // торт «100»
    stalk(g, ink, '#8a6a4a', 0.9, 3.1, 0);
    tag(g, ink, 0, 1.9, T('сто лет', '100 years'), '#9a3a5a');
    g.fillStyle = ink('#c8c8d0'); g.beginPath(); g.roundRect(-3.0, 2.9, 6.0, 0.4, 0.2); g.fill();
    g.fillStyle = ink('#e88aa8'); g.beginPath(); g.roundRect(-2.6, 3.25, 5.2, 2.3, 0.3); g.fill(); g.fillStyle = ink('#fbf0e8'); g.beginPath(); g.roundRect(-1.8, 5.45, 3.6, 1.8, 0.3); g.fill();
    g.fillStyle = ink('#ffffff', 'print'); for (let x = -2.4; x < 2.5; x += 0.6) ell(g, x, 5.35, 0.3, 0.22); g.fillStyle = ink('#f2c8d8', 'print'); for (let x = -1.6; x < 1.7; x += 0.5) circ(g, x, 6.6, 0.13);
    g.save(); g.translate(0, 3.85); g.scale(1, -1); g.font = '900 1.2px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#ffffff', 'print'); g.fillText('100', 0, 0); g.restore();
    for (const x of [-1.0, 0, 1.0]) { g.fillStyle = ink('#6aa0e0'); g.fillRect(x - 0.13, 7.2, 0.26, 1.4); g.fillStyle = ink('#ffffff', 'print'); for (let y = 7.4; y < 8.5; y += 0.35) fillPoly(g, tubePoly([[x - 0.13, y], [x + 0.13, y + 0.15]], 0.05)); g.fillStyle = ink('#3a3a3a'); g.fillRect(x - 0.02, 8.55, 0.04, 0.2); }
  }, 10.4, 9.4, 'llCk');
  const Fl = piece((g, ink) => { g.fillStyle = ink('#fff2a8'); ell(g, 0, 9.15, 1.75, 0.62); for (const x of [-1.0, 0, 1.0]) { g.fillStyle = ink('#f29a2a', 'print'); fillPoly(g, [...arcPts(x, 9.0, 0.22, Math.PI, Math.PI * 2, 8), [x, 9.65]]); g.fillStyle = ink('#ffe040', 'print'); fillPoly(g, [...arcPts(x, 9.02, 0.12, Math.PI, Math.PI * 2, 6), [x, 9.4]]); } }, 7.0, 10.2, 'llFl');
  return { layers: [L(Fm, V.fDx, -0.6), L(Hb, V.hDx, -0.65), L(Lf, V.hDx, -0.58), L(Ck, V.cDx, -0.6), L(Fl, V.cDx, -0.52)], h: 18.8 };
}


// ---------- первая помощь ----------
// ---------- скажи взрослым ----------
// как в памятке для детей: поранился — сразу скажи взрослому. Слои: Kd ребёнок с ссадиной на коленке → Fs/Fh лицо грустное / весёлое → Bb облачко «Мама!» → Ad мама (подходит) → Pl пластырь на коленке → Kt аптечка
export const TLP = {
  kDx: -6.0, aDx: 0.4, tDx: 9.8, head: [0, 8.8], knee: [-0.5, 2.5], bub: [2.6, 12.0], aPiv: [0, -120],
};
function tell() {
  const V = TLP;
  const Kd = piece((g, ink) => {                                                                                 // ребёнок
    g.fillStyle = ink('#3a4a7a'); for (const s of [-1, 1]) { fillPoly(g, tubePoly([[s * 0.5, 4.3], [s * 0.5, 0.6]], 0.85, 0.75)); ell(g, s * 0.62, 0.35, 0.55, 0.28); }
    g.fillStyle = ink(C.skin); fillPoly(g, tubePoly([[-0.5, 3.4], [-0.5, 1.4]], 0.82, 0.72)); g.fillStyle = ink('#3a4a7a'); g.fillRect(-0.95, 3.3, 0.9, 1.2);   // шорты, коленка голая
    g.fillStyle = ink('#e0a020'); g.beginPath(); g.roundRect(-1.35, 4.0, 2.7, 3.8, 0.7); g.fill();
    g.fillStyle = ink(C.skin); for (const s of [-1, 1]) fillPoly(g, tubePoly([[s * 1.25, 7.5], [s * 1.8, 5.6], [s * 1.9, 4.2]], 0.55, 0.45)); fillPoly(g, tubePoly([[0, 7.6], [0, 8.2]], 0.6)); for (const s of [-1, 1]) handTip(g, ink, s * 1.9, 4.3, -Math.PI / 2 - s * 0.05, 1.1, -s);
    g.fillStyle = ink(C.skinD); circ(g, ...V.head, 1.2); g.fillStyle = ink(C.hair); fillPoly(g, [...arcPts(V.head[0], V.head[1] + 0.1, 1.22, 0.15, Math.PI - 0.15, 14)]);
    g.fillStyle = ink('#d84a3a', 'print'); fillPoly(g, blob(-0.5, 2.5, 0.3, 0.22, 0.3, 1)); g.fillStyle = ink('#f08a7a', 'print'); for (const [x, y] of [[-0.62, 2.62], [-0.38, 2.4]]) fillPoly(g, tubePoly([[x - 0.1, y], [x + 0.1, y + 0.05]], 0.03));   // ссадина
  }, 5, 10.4, 'tlKd');
  const face = (happy) => piece((g, ink) => {
    const [x, y] = V.head; g.fillStyle = ink(C.skin); circ(g, x, y - 0.08, 1.02);
    g.fillStyle = ink(C.ink, 'print'); for (const s of [-1, 1]) circ(g, x + s * 0.38, y, 0.1);
    if (happy) fillPoly(g, tubePoly(quad([x - 0.35, y - 0.42], [x, y - 0.7], [x + 0.35, y - 0.42], 6), 0.06));
    else { fillPoly(g, tubePoly(quad([x - 0.3, y - 0.62], [x, y - 0.45], [x + 0.3, y - 0.62], 6), 0.06)); for (const s of [-1, 1]) fillPoly(g, tubePoly([[x + s * 0.55, y + 0.3], [x + s * 0.2, y + 0.22]], 0.05)); g.fillStyle = ink('#7ac0f0', 'print'); ell(g, x - 0.42, y - 0.25, 0.08, 0.14); }
    g.fillStyle = ink('#f29a9a', 'print'); for (const s of [-1, 1]) ell(g, x + s * 0.62, y - 0.3, 0.16, 0.09);
  }, 5, 10.4, happy ? 'tlFh' : 'tlFs');
  const Bb = piece((g, ink) => { const [x, y] = V.bub; g.translate(x, y); g.scale(1.5, 1.5); g.translate(-x, -y); g.fillStyle = ink('#c04a3a'); g.beginPath(); g.roundRect(x - 1.75, y - 0.85, 3.5, 1.7, 0.7); g.fill(); fillPoly(g, [[x - 1.0, y - 0.6], [x - 0.4, y - 0.6], [x - 1.4, y - 1.6]]); g.fillStyle = ink('#fff4e8'); g.beginPath(); g.roundRect(x - 1.6, y - 0.7, 3.2, 1.4, 0.6); g.fill();
    g.save(); g.translate(x, y - 0.3); g.scale(1, -1); g.font = '900 0.85px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#c03a2a', 'print'); g.fillText(T('Мама!', 'Mom!'), 0, 0); g.restore(); }, 11, 15, 'tlBb');
  const Ad = piece((g, ink) => {                                                                                 // мама
    g.fillStyle = ink('#3a3a4a'); for (const s of [-1, 1]) { fillPoly(g, tubePoly([[s * 0.5, 5.0], [s * 0.55, 0.5]], 0.75, 0.65)); ell(g, s * 0.7, 0.32, 0.55, 0.26); }
    g.fillStyle = ink('#3aa0a0'); fillPoly(g, [[-1.3, 10.0], [1.3, 10.0], [2.0, 4.4], [-2.0, 4.4]]);
    g.fillStyle = ink(C.skin); fillPoly(g, tubePoly([[1.2, 9.7], [1.9, 7.6], [2.0, 6.2]], 0.6, 0.5)); fillPoly(g, tubePoly([[-1.2, 9.7], [-2.6, 8.0], [-3.4, 6.6]], 0.6, 0.5)); fillPoly(g, tubePoly([[0, 9.9], [0, 10.6]], 0.7)); handTip(g, ink, 2.0, 6.3, -Math.PI / 2 + 0.05, 1.2, 1); handTip(g, ink, -3.35, 6.7, -2.1, 1.2, 1);
    g.fillStyle = ink('#6a3a1a'); circ(g, 0, 11.75, 1.45); circ(g, 0.2, 13.1, 0.6);
    g.fillStyle = ink(C.skin); circ(g, -0.08, 11.6, 1.18);
    g.fillStyle = ink(C.ink, 'print'); for (const s of [-1, 1]) circ(g, -0.08 + s * 0.42, 11.75, 0.1); fillPoly(g, tubePoly(quad([-0.45, 11.2], [-0.08, 10.95], [0.3, 11.2], 6), 0.06)); g.fillStyle = ink('#f29a9a', 'print'); for (const s of [-1, 1]) ell(g, -0.08 + s * 0.7, 11.35, 0.18, 0.1);
  }, 9.6, 14, 'tlAd');
  const Pl = piece((g, ink) => { const [x, y] = V.knee; g.save(); g.translate(x, y); g.rotate(0.3); g.fillStyle = ink('#d8b088'); g.beginPath(); g.roundRect(-0.6, -0.24, 1.2, 0.48, 0.2); g.fill(); g.fillStyle = ink('#f2dcc0', 'print'); g.fillRect(-0.22, -0.18, 0.44, 0.36); g.fillStyle = ink('#c89a70', 'print'); for (const dx of [-0.45, -0.35, 0.35, 0.45]) for (const dy of [-0.1, 0.1]) circ(g, dx, dy, 0.03); g.restore(); }, 5, 10.4, 'tlPl');
  const Kt = piece((g, ink) => {                                                                                 // аптечка
    stalk(g, ink, '#7a5a3a', 0.9, 2.8, 0);
    tag(g, ink, 0, 1.5, T('аптечка', 'first aid kit'), '#b02a2a');
    g.fillStyle = ink('#a02a2a'); g.beginPath(); g.roundRect(-2.3, 2.6, 4.6, 3.6, 0.4); g.fill(); g.fillStyle = ink('#f6f2ea'); g.beginPath(); g.roundRect(-2.15, 2.75, 4.3, 3.3, 0.35); g.fill();
    g.fillStyle = ink('#a02a2a'); fillPoly(g, tubePoly([[-0.8, 6.1], [-0.8, 6.7], [0.8, 6.7], [0.8, 6.1]], 0.22));   // ручка
    g.fillStyle = ink('#d83a3a', 'print'); g.fillRect(-0.3, 3.4, 0.6, 2.0); g.fillRect(-1.0, 4.1, 2.0, 0.6);
  }, 13.4, 7.2, 'tlKt');
  return { layers: [L(Kd, V.kDx, -0.6), L(face(false), V.kDx, -0.53), L(face(true), V.kDx, -0.52), L(Bb, V.kDx, -0.5), L(Ad, V.aDx, -0.62), L(Pl, V.kDx, -0.5), L(Kt, V.tDx, -0.6)], h: 18.8 };
}

// кисть на конце руки: (x, y) — запястье, ang — куда смотрит рука, sc — размер, side ±1 — с какой стороны большой палец
function handTip(g, ink, x, y, ang, sc, side = 1, S = C) {
  const one = (c, w) => { g.fillStyle = ink(c); ell(g, 0.28, 0, 0.32 + w, 0.26 + w);
    for (const [dy, L] of [[-0.17, 0.4], [-0.06, 0.48], [0.05, 0.5], [0.16, 0.44]]) { fillPoly(g, tubePoly([[0.45, dy * 0.9], [0.45 + L, dy * 1.1]], 0.12 + w * 2, 0.1 + w * 2)); circ(g, 0.45 + L, dy * 1.1, 0.05 + w); }
    fillPoly(g, tubePoly([[0.2, 0.18], [0.42, 0.36], [0.62, 0.42]], 0.14 + w * 2, 0.11 + w * 2)); circ(g, 0.62, 0.42, 0.055 + w); };
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(sc, sc * side);
  one(S.skinD, 0.035); one(S.skin, 0);
  g.fillStyle = ink('#f8e0d6', 'print'); for (const [dy, L] of [[-0.17, 0.4], [-0.06, 0.48], [0.05, 0.5], [0.16, 0.44]]) circ(g, 0.43 + L, dy * 1.1, 0.03); circ(g, 0.61, 0.42, 0.03);
  g.fillStyle = ink(S.skinD, 'print'); for (const dy of [-0.11, 0, 0.11]) fillPoly(g, tubePoly([[0.47, dy], [0.62, dy * 1.05]], 0.02));
  g.restore();
}
// рука сбоку, тыльной стороной к нам, пальцами влево. mode 'point' — указательный вытянут, остальные согнуты; 'flat' — все пальцы вытянуты
function handSide(g, ink, mode, S = C) {
  const sk = S.skin, skd = S.skinD, nail = '#f8e0d6', crease = '#c07a58';
  const part = (pts, w0, w1) => { g.fillStyle = ink(skd); fillPoly(g, tubePoly(pts, w0 + 0.12, w1 + 0.12)); circ(g, ...pts[pts.length - 1], (w1 + 0.12) / 2); g.fillStyle = ink(sk); fillPoly(g, tubePoly(pts, w0, w1)); circ(g, ...pts[pts.length - 1], w1 / 2); };
  const nailAt = (x, y, a, len) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = ink(nail, 'print'); g.beginPath(); g.roundRect(0, -0.11, len, 0.22, 0.1); g.fill(); g.fillStyle = ink('#ffffff', 'print'); g.fillRect(0.02, -0.03, 0.08, 0.06); g.restore(); };
  const creaseAt = (x, y, h) => { g.fillStyle = ink(crease, 'print'); fillPoly(g, tubePoly(quad([x + 0.05, y + h], [x - 0.06, y + h / 2], [x + 0.05, y]), 0.05)); };
  // рукав и запястье
  g.fillStyle = ink(skd); fillPoly(g, tubePoly([[3.7, 4.0], [2.3, 5.9]], 1.42, 1.32)); g.fillStyle = ink(sk); fillPoly(g, tubePoly([[3.7, 4.0], [2.3, 5.9]], 1.3, 1.2));
  g.fillStyle = ink('#2f6fc0'); fillPoly(g, tubePoly([[4.1, 3.4], [3.35, 4.45]], 1.7, 1.62)); g.fillStyle = ink('#4a8ad8', 'print'); fillPoly(g, tubePoly([[3.45, 4.3], [3.3, 4.5]], 1.62));
  if (mode === 'point') {
    part([[0.4, 5.35], [-0.3, 5.35], [-0.62, 5.1], [-0.62, 4.8], [-0.38, 4.62]], 0.5, 0.44);    // мизинец согнут
    part([[0.4, 5.88], [-0.45, 5.88], [-0.82, 5.58], [-0.82, 5.22], [-0.52, 5.02]], 0.56, 0.48);    // безымянный
    part([[0.4, 6.42], [-0.62, 6.42], [-1.0, 6.1], [-1.0, 5.72], [-0.68, 5.52]], 0.6, 0.52);    // средний
    for (const [x, y] of [[-0.62, 6.42], [-0.45, 5.88], [-0.3, 5.35]]) { g.fillStyle = ink(crease, 'print'); fillPoly(g, tubePoly(quad([x + 0.05, y + 0.22], [x - 0.08, y], [x + 0.05, y - 0.22]), 0.05)); }
  } else {
    part([[0.6, 5.7], [-0.4, 5.75], [-1.3, 5.8], [-1.85, 5.85]], 0.48, 0.42);    // мизинец
    part([[0.6, 6.15], [-0.6, 6.2], [-1.7, 6.25], [-2.3, 6.3]], 0.54, 0.47);     // безымянный
    part([[0.6, 6.62], [-0.8, 6.66], [-2.0, 6.7], [-2.65, 6.72]], 0.58, 0.5);    // средний
  }
  // кисть
  const palm = [[2.75, 5.1], [2.95, 6.2], [2.4, 7.05], [1.3, 7.6], [0.35, 7.55], [0.05, 7.05], [0.05, 5.6], [0.45, 5.05], [1.6, 4.85]];
  g.fillStyle = ink(skd); fillPoly(g, palm.map(([x, y]) => [x + (x > 1.5 ? 0.06 : -0.06), y + (y > 6.3 ? 0.06 : -0.06)])); g.fillStyle = ink(sk); fillPoly(g, palm);
  part([[0.5, 7.15], [-0.6, 7.15], [-1.55, 7.13], [-2.45, 7.1]], 0.64, 0.52);        // указательный
  part([[1.5, 7.2], [0.7, 7.62], [-0.15, 7.82], [-0.6, 7.82]], 0.6, 0.48);                         // большой
  // ногти, складки на суставах, костяшки и сухожилия
  nailAt(-2.62, 7.2, 0.0, 0.42); nailAt(-0.82, 7.92, 0, 0.36);
  creaseAt(-0.62, 6.88, 0.5); creaseAt(-1.58, 6.9, 0.44); creaseAt(0.2, 7.58, 0.45);
  if (mode === 'flat') { nailAt(-2.85, 6.78, 0, 0.38); nailAt(-2.5, 6.35, 0, 0.36); nailAt(-2.05, 5.9, 0, 0.32); for (const [x, y] of [[-0.85, 6.45], [-0.65, 5.98], [-0.45, 5.52], [-1.95, 6.48], [-1.75, 6.02], [-1.4, 5.58]]) creaseAt(x, y, 0.36); }
  g.fillStyle = ink(S.skinL, 'print'); for (const [x, y] of [[0.35, 7.12], [0.3, 6.55], [0.3, 6.0], [0.35, 5.45]]) ell(g, x, y, 0.16, 0.12);
  g.fillStyle = ink('#dca07e', 'print'); for (const y of [7.0, 6.45, 5.9, 5.4]) fillPoly(g, tubePoly([[0.75, y], [1.9, 6.0 + (y - 6.2) * 0.45]], 0.04));
}

// ---------- порез ----------
// как в памятке: три шага первой помощи при порезе. Слои: Tp кран на стойке → Ws струя воды → Fg рука с порезом на пальце → Np салфетка → Pl пластырь → Sb табличка шагов 1–3 → A0–A2 стрелка у текущего шага → M лупа: кожа с ранкой → Nk новая кожа (растёт) → Sc корочка
export const CTP = {
  fDx: -6.2, sDx: 5.4, mDx: 12.6, FS: 1.5, SS: 1.25, cut: [-1.4, 7.2], tapOut: [-1.4, 10.5], rows: [7.4, 5.6, 3.8], nk: [0, 12.4],
  blood: [[[-1.4, 6.85], [-1.45, 6.0], [-1.5, 5.0]]], water: [[[-1.2, 6.6], [-1.3, 5.6], [-1.5, 4.4]], [[-1.7, 6.6], [-1.8, 5.6], [-1.9, 4.6]]], cells: [[[-0.4, 11.0], [-0.3, 12.0], [-0.2, 12.9]], [[0.4, 11.0], [0.3, 12.0], [0.2, 12.9]]],
};
function cut() {
  const V = CTP, txt = (g, ink, x, y, s, px, c, al) => { g.save(); g.translate(x, y); g.scale(1, -1); g.font = `900 ${px}px Rubik, sans-serif`; g.textAlign = al || 'left'; g.fillStyle = ink(c, 'print'); g.fillText(s, 0, 0); g.restore(); };
  const Tp = piece((g, ink) => { g.scale(1.5, 1.5);                                                                                 // кран
    g.fillStyle = ink('#8a9aa8'); g.fillRect(-4.9, 0, 0.6, 11.6); fillPoly(g, tubePoly([[-4.6, 11.3], [-1.4, 11.3], [-1.4, 10.4]], 0.45)); g.fillStyle = ink('#c8d4de', 'print'); fillPoly(g, tubePoly([[-4.6, 11.4], [-1.5, 11.4]], 0.15));
    g.fillStyle = ink('#5a7ab0'); g.fillRect(-3.4, 11.5, 0.3, 0.5); circ(g, -3.25, 12.1, 0.32); g.fillStyle = ink('#3a7ad0', 'print'); circ(g, -3.25, 12.1, 0.18);
  }, 15.6, 19.2, 'ctTp');
  const Ws = piece((g, ink) => { g.scale(1.5, 1.5); g.fillStyle = ink('#8ac8f0'); g.fillRect(-1.62, 7.3, 0.44, 3.2); g.fillStyle = ink('#d8f0fc', 'print'); for (let y = 7.5; y < 10.4; y += 0.45) fillPoly(g, tubePoly([[-1.52, y], [-1.32, y + 0.25]], 0.04)); }, 15.6, 19.2, 'ctWs');
  const Fg = piece((g, ink) => { g.scale(1.5, 1.5);                                                                                 // рука с порезом
    stalk(g, ink, '#7a5a3a', 0.9, 4.0, 3.2);
    handSide(g, ink, 'point');
    g.fillStyle = ink('#c02a2a', 'print'); fillPoly(g, tubePoly([[-1.65, 7.32], [-1.15, 7.05]], 0.08));   // порез
  }, 15.6, 19.2, 'ctFg');
  const Np = piece((g, ink) => { g.scale(1.5, 1.5); const [x, y] = V.cut; g.save(); g.translate(x, y + 0.1); g.rotate(-0.15); g.fillStyle = ink('#c8c8d0'); g.beginPath(); g.roundRect(-0.85, -0.55, 1.7, 1.1, 0.12); g.fill(); g.fillStyle = ink('#ffffff'); g.beginPath(); g.roundRect(-0.78, -0.48, 1.56, 0.96, 0.1); g.fill(); g.fillStyle = ink('#e0e0e8', 'print'); g.fillRect(-0.78, 0.0, 1.56, 0.04); g.restore(); g.fillStyle = ink(C.skin); fillPoly(g, tubePoly([[x + 0.3, y + 0.6], [x + 0.6, y + 1.6]], 0.5, 0.42)); }, 15.6, 19.2, 'ctNp');
  const Pl = piece((g, ink) => { g.scale(1.5, 1.5); const [x, y] = V.cut; g.fillStyle = ink('#c89a70'); g.beginPath(); g.roundRect(x - 0.6, y - 0.62, 1.2, 1.0, 0.2); g.fill(); g.fillStyle = ink('#e8c49a'); g.beginPath(); g.roundRect(x - 0.55, y - 0.57, 1.1, 0.9, 0.18); g.fill(); g.fillStyle = ink('#f6e8d8', 'print'); g.fillRect(x - 0.25, y - 0.5, 0.5, 0.76); g.fillStyle = ink('#b88a60', 'print'); for (const dx of [-0.42, 0.42]) for (const dy of [-0.3, 0, 0.2]) circ(g, x + dx, y + dy, 0.035); }, 15.6, 19.2, 'ctPl');
  const Sb = piece((g, ink) => { g.scale(1.25, 1.25);                                                                                 // табличка шагов
    stalk(g, ink, '#7a5a3a', 0.8, 2.4, 0);
    g.fillStyle = ink('#c9b48a'); g.beginPath(); g.roundRect(-2.7, 2.2, 5.4, 6.4, 0.35); g.fill(); g.fillStyle = ink('#fbf4e2'); g.beginPath(); g.roundRect(-2.55, 2.35, 5.1, 6.1, 0.3); g.fill();
    [T('промыть', 'rinse'), T('прижать', 'press'), T('заклеить', 'plaster')].forEach((s, i) => { const y = V.rows[i]; g.fillStyle = ink(['#3a8ad0', '#8a8a9a', '#c89a70'][i], 'print'); circ(g, -1.6, y, 0.45); txt(g, ink, -1.6, y - 0.2, String(i + 1), 0.6, '#ffffff', 'center'); txt(g, ink, -0.9, y - 0.2, s, 0.6, '#3a3a3a'); });
  }, 7.5, 11.3, 'ctSb');
  const arrow = (i) => piece((g, ink) => { g.scale(1.25, 1.25); const y = V.rows[i]; g.fillStyle = ink('#e0402a'); fillPoly(g, [[-3.6, y + 0.45], [-2.75, y], [-3.6, y - 0.45]]); g.fillRect(-4.3, y - 0.16, 0.75, 0.32); }, 11.3, 11.3, 'ctA' + i);
  const M = piece((g, ink) => {                                                                                  // лупа: кожа с ранкой
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#fbf2ec'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#f2b8a8', 'print'); fillPoly(g, [[-4.2, 10.0], [4.2, 10.0], [4.2, 13.0], [0.8, 13.0], [0.5, 10.9], [-0.5, 10.9], [-0.8, 13.0], [-4.2, 13.0]]);
    g.fillStyle = ink('#e88a7a', 'print'); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) circ(g, s * (1.4 + i * 0.75), 12.55, 0.28); g.fillStyle = ink('#d83a3a', 'print'); fillPoly(g, tubePoly([[-4.0, 10.6], [-0.6, 10.6]], 0.12)); fillPoly(g, tubePoly([[0.6, 10.6], [4.0, 10.6]], 0.12));
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('корочка', 'scab'), '#7a3a2a');
  }, 11, 18.8, 'ctM');
  const Nk = piece((g, ink) => { g.fillStyle = ink('#f6c8c0'); fillPoly(g, [[-0.55, 10.95], [0.55, 10.95], [0.78, 12.9], [-0.78, 12.9]]); g.fillStyle = ink('#f29aa0', 'print'); for (const [x, y] of [[-0.25, 11.4], [0.25, 11.7], [-0.2, 12.2], [0.3, 12.5]]) circ(g, x, y, 0.16); }, 4, 14, 'ctNk');
  const Sc = piece((g, ink) => { g.fillStyle = ink('#7a3a1a'); fillPoly(g, blob(0, 13.25, 1.35, 0.42, 0.15, 2)); g.fillStyle = ink('#9a5a2a', 'print'); for (const [x, y] of [[-0.5, 13.3], [0.3, 13.2], [0.8, 13.35]]) circ(g, x, y, 0.1); }, 4, 14, 'ctSc');
  return { layers: [L(Tp, V.fDx, -0.68), L(Ws, V.fDx, -0.52), L(Fg, V.fDx, -0.6), L(Np, V.fDx, -0.5), L(Pl, V.fDx, -0.49), L(Sb, V.sDx, -0.6), ...[0, 1, 2].map((i) => L(arrow(i), V.sDx, -0.5)), L(M, V.mDx, -0.55), L(Nk, V.mDx, -0.5), L(Sc, V.mDx, -0.46)], h: 18.8 };
}

// ---------- ожог ----------
// как в памятке: остудить водой, ничем не мазать, пузырь не трогать. Слои: Kt чайник «горячо» → Tp кран с часами «10–20 мин» → Ck стрелка часов → Ws струя → Hd рука → Rd покраснение (уходит) → Nb табличка «нельзя» → M лупа: пузырь на коже
export const BRP = {
  kDx: -12.6, hDx: -5.6, nDx: 3.4, mDx: 12.4, HS: 1.3, clock: [-3.0, 12.6], burn: [-0.2, 7.3],
  steam: [[[1.6, 8.4], [2.0, 9.6], [1.6, 10.8]], [[1.2, 8.4], [0.8, 9.8], [1.2, 11.0]]], drip: [[[-0.9, 5.5], [-1.0, 4.6], [-1.2, 3.6]], [[0.4, 4.9], [0.4, 4.0], [0.2, 3.0]]],
};
function burn() {
  const V = BRP, txt = (g, ink, x, y, s, px, c) => { g.save(); g.translate(x, y); g.scale(1, -1); g.font = `900 ${px}px Rubik, sans-serif`; g.textAlign = 'center'; g.fillStyle = ink(c, 'print'); g.fillText(s, 0, 0); g.restore(); };
  const Kt = piece((g, ink) => {                                                                                 // горячий чайник
    stalk(g, ink, '#7a5a3a', 0.9, 2.7, 0);
    tag(g, ink, 0, 1.5, T('горячо!', 'hot!'), '#c02a2a');
    g.fillStyle = ink('#8a8a9a'); g.fillRect(-2.0, 2.6, 4.0, 0.4);
    g.fillStyle = ink('#c84a3a'); fillPoly(g, [[-1.8, 3.0], [1.8, 3.0], [1.5, 6.4], [-1.5, 6.4]]); fillPoly(g, tubePoly([[1.6, 4.0], [2.4, 5.6], [2.6, 6.3]], 0.42, 0.26)); fillPoly(g, tubePoly(arcPts(-1.2, 5.0, 1.0, Math.PI / 2, Math.PI * 1.5, 10), 0.28));
    g.fillStyle = ink('#3a3a4a'); g.fillRect(-1.6, 6.3, 3.2, 0.35); circ(g, 0, 6.85, 0.28);
    g.fillStyle = ink('#ffd0c8', 'print'); ell(g, -0.6, 4.8, 0.3, 0.6);
  }, 7, 8.2, 'brKt');
  const Tp = piece((g, ink) => {                                                                                 // кран и часы
    g.scale(V.HS, V.HS);
    g.fillStyle = ink('#8a9aa8'); g.fillRect(-4.0, 0, 0.6, 11.6); fillPoly(g, tubePoly([[-3.7, 11.3], [-0.2, 11.3], [-0.2, 10.4]], 0.45));
    g.fillStyle = ink('#5a5a6a'); circ(g, ...V.clock, 1.15); g.fillStyle = ink('#fbf4e2'); circ(g, ...V.clock, 1.0);
    g.fillStyle = ink('#bfe0f5', 'print'); fillPoly(g, [V.clock, ...arcPts(...V.clock, 1.0, Math.PI / 2 - Math.PI * 2 / 3, Math.PI / 2, 14)]);   // 20 минут
    g.fillStyle = ink('#5a5a6a', 'print'); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; circ(g, V.clock[0] + Math.cos(a) * 0.82, V.clock[1] + Math.sin(a) * 0.82, 0.05); }
    g.fillStyle = ink('#3a7ad0'); g.beginPath(); g.roundRect(-4.6, 10.7, 3.2, 0.8, 0.25); g.fill(); txt(g, ink, -3.0, 10.92, T('10–20 мин', '10–20 min'), 0.45, '#ffffff');
  }, 13.2, 18.8, 'brTp');
  const Ck = piece((g, ink) => { g.scale(V.HS, V.HS); g.fillStyle = ink('#c02a2a'); fillPoly(g, tubePoly([V.clock, [V.clock[0], V.clock[1] + 0.85]], 0.1, 0.05)); circ(g, ...V.clock, 0.12); }, 13.2, 18.8, 'brCk');
  const Ws = piece((g, ink) => { g.scale(V.HS, V.HS); g.fillStyle = ink('#8ac8f0'); g.fillRect(-0.42, 7.4, 0.44, 3.1); g.fillStyle = ink('#d8f0fc', 'print'); for (let y = 7.6; y < 10.3; y += 0.45) fillPoly(g, tubePoly([[-0.32, y], [-0.12, y + 0.25]], 0.04)); }, 12, 17.4, 'brWs');
  const Hd = piece((g, ink) => {                                                                                 // рука ладонью вниз
    g.scale(V.HS, V.HS);
    stalk(g, ink, '#7a5a3a', 0.9, 4.0, 3.2);
    handSide(g, ink, 'flat');
  }, 12, 17.4, 'brHd');
  const Rd = piece((g, ink) => { g.scale(V.HS, V.HS); g.fillStyle = ink('#e86a5a'); fillPoly(g, blob(...V.burn, 0.95, 0.42, 0.25, 3)); g.fillStyle = ink('#f29a8a', 'print'); fillPoly(g, blob(V.burn[0] + 0.1, V.burn[1], 0.55, 0.22, 0.3, 1)); }, 12, 17.4, 'brRd');
  const Nb = piece((g, ink) => {                                                                                 // табличка «нельзя»
    stalk(g, ink, '#7a5a3a', 0.8, 2.4, 0);
    g.fillStyle = ink('#b02a2a'); g.beginPath(); g.roundRect(-3.2, 2.2, 6.4, 7.8, 0.4); g.fill(); g.fillStyle = ink('#fbf4e2'); g.beginPath(); g.roundRect(-3.05, 2.35, 6.1, 7.5, 0.35); g.fill();
    txt(g, ink, 0, 8.9, T('нельзя', 'don\u2019t'), 0.75, '#b02a2a');
    const items = [[T('масло', 'butter'), -1.5, 7.1], [T('сметана', 'sour cream'), 1.5, 7.1], [T('паста', 'toothpaste'), -1.5, 4.0], [T('лёд', 'ice'), 1.5, 4.0]];
    items.forEach(([s, x, y], i) => { g.fillStyle = ink(['#f2d860', '#f6f2ea', '#ffffff', '#bfe4f6'][i], 'print');
      if (i === 0) g.fillRect(x - 0.6, y - 0.3, 1.2, 0.6); else if (i === 1) { g.fillRect(x - 0.5, y - 0.45, 1.0, 0.85); g.fillStyle = ink('#3a8ad0', 'print'); g.fillRect(x - 0.55, y + 0.35, 1.1, 0.18); }
      else if (i === 2) { fillPoly(g, [[x - 0.8, y - 0.25], [x + 0.5, y - 0.25], [x + 0.7, y + 0.25], [x - 0.8, y + 0.25]]); g.fillStyle = ink('#3aa0d0', 'print'); g.fillRect(x + 0.55, y - 0.12, 0.3, 0.24); }
      else { fillPoly(g, [[x - 0.45, y - 0.45], [x + 0.35, y - 0.45], [x + 0.35, y + 0.35], [x - 0.45, y + 0.35]]); g.fillStyle = ink('#ffffff', 'print'); fillPoly(g, [[x - 0.45, y + 0.35], [x + 0.35, y + 0.35], [x + 0.55, y + 0.55], [x - 0.25, y + 0.55]]); }
      g.fillStyle = ink('#d02a2a', 'print'); fillPoly(g, tubePoly([[x - 0.75, y - 0.65], [x + 0.75, y + 0.65]], 0.12)); txt(g, ink, x, y - 1.25, s, 0.4, '#5a3a2a'); });
  }, 7, 10.4, 'brNb');
  const M = piece((g, ink) => {                                                                                  // лупа: пузырь
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#fbf4ee'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#f2b8a8', 'print'); fillPoly(g, [[-4.2, 10.0], [4.2, 10.0], [4.2, 13.0], [-4.2, 13.0]]); g.fillStyle = ink('#e88a7a', 'print'); g.fillRect(-4.2, 12.6, 8.4, 0.4);
    g.fillStyle = ink('#f6e6c8', 'print'); fillPoly(g, [...arcPts(0, 13.0, 2.3, 0, Math.PI, 20)]); g.fillStyle = ink('#e0c8a0', 'print'); fillPoly(g, tubePoly(arcPts(0, 13.0, 2.35, 0, Math.PI, 20), 0.12));   // пузырь с жидкостью
    g.fillStyle = ink('#ffffff', 'print'); ell(g, -0.8, 14.4, 0.35, 0.18); g.fillStyle = ink('#f29a9a', 'print'); g.fillRect(-2.2, 12.6, 4.4, 0.4);
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('пузырь не трогай', 'leave the blister'), '#7a3a2a');
  }, 13.6, 18.8, 'brM');
  return { layers: [L(Kt, V.kDx, -0.6), L(Tp, V.hDx, -0.68), L(Ck, V.hDx, -0.6), L(Ws, V.hDx, -0.55), L(Hd, V.hDx, -0.6), L(Rd, V.hDx, -0.52), L(Nb, V.nDx, -0.6), L(M, V.mDx, -0.55)], h: 18.8 };
}

// ---------- кровь из носа ----------
// как в памятке: правильно — сесть, наклониться вперёд, зажать нос на 10 минут; неправильно — запрокинуть голову. Слои: Ok ребёнок «так» → Ar рука лежит / Ap рука зажимает нос → Gk зелёная галочка → Wr ребёнок «не так» → Xk красный крестик → Ck часы «10 мин» → Hn стрелка → M лупа: сосудики в носу → Pr пальцы прижимают
export const NBL = {
  oDx: -11.4, wDx: -3.4, cDx: 4.0, mDx: 11.8, KS: 1.3, clock: [0, 7.4], nose: [2.5, 8.4], gk: [0.8, 11.6], xk: [0.2, 11.8], burst: [0.6, 14.4],
  drip: [[[2.55, 8.1], [2.7, 7.0], [2.8, 5.8]]], throat: [[[0.45, 9.55], [-0.1, 9.0], [-0.45, 8.3], [-0.5, 7.2]]], leak: [[[0.6, 14.2], [0.9, 13.2], [1.2, 12.0]]],
};
function nosebleed() {
  const V = NBL, txt = (g, ink, x, y, s, px, c) => { g.save(); g.translate(x, y); g.scale(1, -1); g.font = `900 ${px}px Rubik, sans-serif`; g.textAlign = 'center'; g.fillStyle = ink(c, 'print'); g.fillText(s, 0, 0); g.restore(); };
  const chair = (g, ink) => { g.fillStyle = ink('#8a5a32'); for (const x of [-1.5, 0.9]) g.fillRect(x - 0.15, 0, 0.3, 3.5); g.fillRect(-1.7, 3.4, 2.8, 0.42); g.fillRect(-1.75, 3.4, 0.3, 3.6); };
  const Ok = piece((g, ink) => {                                                                                 // «так»: наклонился вперёд
    g.scale(1.3, 1.3); chair(g, ink);
    g.fillStyle = ink('#3a4a7a'); fillPoly(g, tubePoly([[-0.9, 4.2], [1.2, 4.3]], 0.9)); fillPoly(g, tubePoly([[1.2, 4.3], [1.35, 0.6]], 0.75, 0.65)); ell(g, 1.6, 0.4, 0.55, 0.26);
    g.fillStyle = ink('#3aa070'); fillPoly(g, tubePoly([[-0.8, 4.5], [0.7, 7.5]], 1.5, 1.3));
    g.fillStyle = ink(C.skin); fillPoly(g, tubePoly([[0.8, 7.4], [1.2, 7.9]], 0.6)); circ(g, 1.55, 8.6, 1.05); fillPoly(g, [[2.45, 8.85], [2.85, 8.35], [2.5, 8.2]]);
    g.fillStyle = ink(C.hair); fillPoly(g, [...arcPts(1.45, 8.75, 1.08, 0.7, Math.PI + 0.9, 14)]);
    g.fillStyle = ink(C.ink, 'print'); circ(g, 2.0, 8.95, 0.09); fillPoly(g, tubePoly([[2.15, 7.95], [2.35, 7.9]], 0.05));
    tag(g, ink, 0.2, 1.3, T('так', 'right'), '#2a8a3a');
  }, 9.4, 14.6, 'nbOk');
  const arm = (pinch) => piece((g, ink) => { g.scale(1.3, 1.3);
    const sk = (c, w) => { g.fillStyle = ink(c); if (!pinch) { fillPoly(g, tubePoly([[0.5, 7.1], [1.3, 5.6], [1.6, 4.85]], 0.48 + w, 0.4 + w)); ell(g, 1.78, 4.72, 0.3 + w / 2, 0.2 + w / 2);
        for (const [y0, y1, L] of [[4.86, 4.82, 0.5], [4.72, 4.62, 0.55], [4.58, 4.45, 0.5], [4.47, 4.3, 0.42]]) { fillPoly(g, tubePoly([[1.95, y0], [1.95 + L, y1]], 0.13 + w, 0.11 + w)); circ(g, 1.95 + L, y1, 0.055 + w / 2); }
        fillPoly(g, tubePoly([[1.7, 4.9], [2.0, 5.02], [2.22, 4.98]], 0.14 + w, 0.12 + w)); }
      else { fillPoly(g, tubePoly([[0.5, 7.1], [1.9, 6.4], [2.6, 7.45]], 0.48 + w, 0.4 + w)); ell(g, 2.66, 7.7, 0.22 + w / 2, 0.3 + w / 2);
        for (const [dx, dy] of [[0.18, -0.08], [0.22, -0.2], [0.2, -0.32]]) { fillPoly(g, tubePoly([[2.75, 7.75 + dy], [2.95, 7.85 + dy], [2.95, 7.65 + dy]], 0.12 + w)); }
        fillPoly(g, tubePoly([[2.75, 7.85], [2.92, 8.15], [2.86, 8.42]], 0.14 + w, 0.12 + w)); fillPoly(g, tubePoly([[2.55, 7.9], [2.48, 8.2], [2.58, 8.42]], 0.15 + w, 0.13 + w)); } };
    sk(C.skinD, 0.06); sk(C.skin, 0);
    g.fillStyle = ink('#f8e0d6', 'print'); if (!pinch) { for (const [y1, L] of [[4.82, 0.5], [4.62, 0.55], [4.45, 0.5], [4.3, 0.42]]) circ(g, 1.95 + L - 0.02, y1 + 0.02, 0.035); } else { circ(g, 2.88, 8.4, 0.045); circ(g, 2.57, 8.4, 0.045); }
    g.fillStyle = ink(C.skinD, 'print'); if (pinch) fillPoly(g, tubePoly([[2.5, 8.42], [2.92, 8.42]], 0.05));
  }, 9.4, 14.6, pinch ? 'nbAp' : 'nbAr');
  const badge = (good) => piece((g, ink) => { g.scale(1.3, 1.3); const [x, y] = good ? V.gk : V.xk; g.fillStyle = ink(good ? '#2a9a4a' : '#c82a2a'); circ(g, x, y, 0.7); g.fillStyle = ink('#ffffff', 'print');
    if (good) fillPoly(g, tubePoly([[x - 0.35, y], [x - 0.08, y - 0.28], [x + 0.38, y + 0.3]], 0.13)); else { fillPoly(g, tubePoly([[x - 0.3, y - 0.3], [x + 0.3, y + 0.3]], 0.13)); fillPoly(g, tubePoly([[x - 0.3, y + 0.3], [x + 0.3, y - 0.3]], 0.13)); } }, 9.4, 17.6, good ? 'nbGk' : 'nbXk');
  const Wr = piece((g, ink) => {                                                                                 // «не так»: голова назад
    g.scale(1.3, 1.3); chair(g, ink);
    g.fillStyle = ink('#3a4a7a'); fillPoly(g, tubePoly([[-0.9, 4.2], [1.2, 4.3]], 0.9)); fillPoly(g, tubePoly([[1.2, 4.3], [1.35, 0.6]], 0.75, 0.65)); ell(g, 1.6, 0.4, 0.55, 0.26);
    g.fillStyle = ink('#e0a020'); fillPoly(g, tubePoly([[-0.7, 4.5], [-0.6, 7.6]], 1.5, 1.3));
    g.fillStyle = ink(C.skin); fillPoly(g, tubePoly([[-0.6, 7.4], [-0.5, 8.1]], 0.6)); circ(g, -0.3, 8.95, 1.05); fillPoly(g, [[0.35, 9.55], [0.7, 9.9], [0.65, 9.45]]);   // лицо смотрит вверх
    g.fillStyle = ink(C.hair); fillPoly(g, [...arcPts(-0.4, 8.9, 1.08, 1.9, Math.PI * 1.7, 14)]);
    g.fillStyle = ink(C.ink, 'print'); fillPoly(g, tubePoly([[0.15, 9.75], [0.35, 9.9]], 0.05)); fillPoly(g, tubePoly(quad([0.5, 9.0], [0.62, 8.8], [0.5, 8.6], 4), 0.05));
    g.fillStyle = ink('#f2b8a8', 'print'); fillPoly(g, tubePoly(V.throat[0], 0.28)); for (const s of [-1, 1]) fillPoly(g, tubePoly([[-0.5, 7.4], [-0.5 + s * 0.6, 5.6]], 0.12));   // носоглотка и горло
    g.fillStyle = ink(C.skin); for (const s of [-1, 1]) fillPoly(g, tubePoly([[-0.6 + s * 0.6, 7.2], [-0.6 + s * 0.8, 5.6], [-0.2 + s * 0.6, 4.6]], 0.45, 0.4));
    for (const [c, w] of [[C.skinD, 0.06], [C.skin, 0]]) { g.fillStyle = ink(c); for (const s of [-1, 1]) { const hx = -0.2 + s * 0.6, hy = 4.6; ell(g, hx + 0.12, hy - 0.08, 0.27 + w / 2, 0.2 + w / 2);   // кисти на коленях
      for (const k of [0, 1, 2, 3]) { fillPoly(g, tubePoly([[hx + 0.3, hy - 0.02 - k * 0.1], [hx + 0.72 - k * 0.05, hy - 0.06 - k * 0.12]], 0.12 + w, 0.1 + w)); circ(g, hx + 0.72 - k * 0.05, hy - 0.06 - k * 0.12, 0.05 + w / 2); }
      fillPoly(g, tubePoly([[hx + 0.15, hy + 0.1], [hx + 0.42, hy + 0.2]], 0.13 + w, 0.11 + w)); } }
    g.fillStyle = ink('#f8e0d6', 'print'); for (const s of [-1, 1]) for (const k of [0, 1, 2, 3]) circ(g, -0.2 + s * 0.6 + 0.7 - k * 0.05, 4.56 - k * 0.12, 0.03);
    tag(g, ink, 0.2, 1.3, T('не так', 'wrong'), '#b02a2a');
  }, 9.4, 14.6, 'nbWr');
  const Ck = piece((g, ink) => {                                                                                 // часы
    stalk(g, ink, '#7a5a3a', 0.9, 5.0, 0);
    tag(g, ink, 0, 3.6, T('10 минут', '10 minutes'), '#2a5a8a');
    g.fillStyle = ink('#5a5a6a'); circ(g, ...V.clock, 2.4); g.fillStyle = ink('#fbf4e2'); circ(g, ...V.clock, 2.22);
    g.fillStyle = ink('#bfe0f5', 'print'); fillPoly(g, [V.clock, ...arcPts(...V.clock, 2.22, Math.PI / 2 - Math.PI / 3, Math.PI / 2, 12)]);
    g.fillStyle = ink('#5a5a6a', 'print'); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; fillPoly(g, tubePoly([[Math.cos(a) * 1.9, 7.4 + Math.sin(a) * 1.9], [Math.cos(a) * 2.1, 7.4 + Math.sin(a) * 2.1]], 0.08)); }
  }, 8.4, 10, 'nbCk');
  const Hn = piece((g, ink) => { g.fillStyle = ink('#c02a2a'); fillPoly(g, tubePoly([V.clock, [0, 9.3]], 0.14, 0.06)); circ(g, ...V.clock, 0.2); }, 8.4, 10, 'nbHn');
  const M = piece((g, ink) => {                                                                                  // лупа: сосудики в носу
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f6c4c0'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#d84a4a', 'print'); const br = (x, y, a, L, w, d) => { if (d > 3) return; const nx = x + Math.cos(a) * L, ny = y + Math.sin(a) * L; fillPoly(g, tubePoly([[x, y], [nx, ny]], w, w * 0.7)); br(nx, ny, a + 0.5, L * 0.7, w * 0.7, d + 1); br(nx, ny, a - 0.45, L * 0.7, w * 0.7, d + 1); };
    br(-3.6, 12.6, 0.35, 1.9, 0.22, 0); br(3.4, 16.2, Math.PI + 0.35, 1.8, 0.2, 0); br(-2.6, 16.8, -0.4, 1.6, 0.18, 0);
    g.fillStyle = ink('#a01a1a', 'print'); circ(g, ...V.burst, 0.3);
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('сосудик', 'tiny vessel'), '#8a2a2a');
  }, 11, 18.8, 'nbM');
  const Pr = piece((g, ink) => { g.fillStyle = ink(C.skinD); fillPoly(g, tubePoly(arcPts(0, 14, 4.05, Math.PI * 0.62, Math.PI * 0.38, 12), 0.9)); g.fillStyle = ink(C.skin); fillPoly(g, tubePoly(arcPts(0, 14, 4.05, Math.PI * 0.62, Math.PI * 0.38, 12), 0.72)); g.fillStyle = ink('#f6dcd0', 'print'); ell(g, 0, 17.6, 0.5, 0.22); }, 9, 18.8, 'nbPr');
  return { layers: [L(Ok, V.oDx, -0.62), L(arm(false), V.oDx, -0.55), L(arm(true), V.oDx, -0.54), L(badge(true), V.oDx, -0.52), L(Wr, V.wDx, -0.62), L(badge(false), V.wDx, -0.52), L(Ck, V.cDx, -0.6), L(Hn, V.cDx, -0.53), L(M, V.mDx, -0.55), L(Pr, V.mDx, -0.48)], h: 18.8 };
}


// ---------- бактерии: фиолетовая «вредная» позади, спереди — зелёная полезная ----------
function bactCard(x, y, w, h, col, colD, name, smile) { return piece((g, ink) => { stalk(g, ink, colD, 0.9, y - h / 2 + 0.4, x); g.fillStyle = ink(col); g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, h / 2); g.fill();
  g.fillStyle = ink(C.ink, 'print'); circ(g, x + w * 0.12, y + h * 0.08, 0.38); circ(g, x + w * 0.32, y + h * 0.08, 0.38); fillPoly(g, tubePoly(arcPts(x + w * 0.22, y + (smile ? -h * 0.02 : -h * 0.34), h * 0.2, smile ? Math.PI * 1.2 : Math.PI * 0.2, smile ? Math.PI * 1.8 : Math.PI * 0.8, 8), 0.3)); }, 15, y + h / 2 + 0.4, name); }
// ---------- бактерии ----------
// как в учебнике: микробиом кишечника. Слои: Fd миска с клетчаткой и кефир → Gt кишка в разрезе с ворсинками и сосудом → Gd слой полезных бактерий у стенки (растёт, когда приходит клетчатка) → Bd вредная бактерия (пытается пролезть, её выталкивают) → M лупа: лактобактерии делают витамины
// пути общие с pc-world.js: клетчатка из миски уходит в кишку, полезные бактерии отдают витамины в сосуд
export const BACP = {
  fDx: -10.8, gDx: -1.4, mDx: 10.0, band: [0, 5.3], bad: [3.4, 8.2], badPiv: [3.4, -22],
  fiber: [[[-8.8, 8.6], [-6.8, 10.2], [-4.6, 8.6], [-2.6, 7.2], [-0.4, 6.6]], [[-9.6, 8.2], [-6.6, 9.4], [-4.4, 7.6], [-1.6, 6.5], [1.2, 6.4]]],
  vit: [[[-3.0, 6.0], [-3.0, 4.5]], [[-0.6, 6.0], [-0.6, 4.5]], [[1.8, 6.0], [1.8, 4.5]]],
  mvit: [[[-1.6, 13.6], [-2.8, 15.4], [-3.2, 17.0]], [[1.4, 14.6], [2.8, 15.8], [3.2, 17.0]], [[0.2, 12.6], [1.6, 11.4], [3.2, 11.0]]],
};
function bacteria() {
  const V = BACP;
  const Fd = piece((g, ink) => {                                                                                 // клетчатка и кефир
    stalk(g, ink, '#7a5a3a', 0.9, 4.6, 0);
    tag(g, ink, 0, 3.4, T('клетчатка', 'fiber'), '#3a7a3a');
    g.fillStyle = ink('#c9b48a'); g.beginPath(); g.roundRect(-3.4, 4.4, 6.8, 0.5, 0.2); g.fill();
    g.fillStyle = ink('#5a9ad0'); fillPoly(g, [[-3.0, 7.4], [1.0, 7.4], [0.6, 5.4], [-2.6, 5.4]]); g.fillRect(-1.6, 4.8, 1.2, 0.7);                 // миска
    g.fillStyle = ink('#3a8a3a'); for (const [x, y, r] of [[-2.2, 8.2, 0.7], [-1.4, 8.8, 0.75], [-0.6, 8.1, 0.65]]) circ(g, x, y, r); g.fillStyle = ink('#6ab04a'); g.fillRect(-1.6, 7.2, 0.4, 1.2);   // брокколи
    g.fillStyle = ink('#d84a3a'); circ(g, 0.2, 7.9, 0.62); g.fillStyle = ink('#5a3a1a'); g.fillRect(0.16, 8.4, 0.1, 0.35);   // яблоко
    g.fillStyle = ink('#a8603a', 'print'); for (const [x, y] of [[-2.4, 7.1], [-1.9, 7.2], [-0.4, 7.15], [-1.0, 7.25]]) ell(g, x, y, 0.24, 0.15);   // фасоль
    g.fillStyle = ink('#c8d8e8'); g.beginPath(); g.roundRect(1.6, 4.8, 1.5, 3.6, 0.25); g.fill(); g.fillRect(1.95, 8.2, 0.8, 0.9); g.fillStyle = ink('#4a7ad0'); g.fillRect(1.9, 9.0, 0.9, 0.35);   // кефир
    g.fillStyle = ink('#ffffff', 'print'); g.fillRect(1.75, 5.6, 1.2, 1.6);
    g.save(); g.translate(2.35, 6.25); g.rotate(Math.PI / 2); g.scale(1, -1); g.font = '900 0.38px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#3a5a9a', 'print'); g.fillText(T('кефир', 'kefir'), 0, 0); g.restore();
  }, 8.4, 9.8, 'bactFd');
  const Gt = piece((g, ink) => {                                                                                 // кишка в разрезе
    stalk(g, ink, '#a06a5a', 0.9, 3.4, 0);
    tag(g, ink, 0, 2.2, T('кишечник', 'gut'), '#8a3a3a');
    g.fillStyle = ink('#b05a5a'); g.beginPath(); g.roundRect(-5.2, 3.2, 10.4, 8.6, 1.4); g.fill(); g.fillStyle = ink('#e88a8a'); g.beginPath(); g.roundRect(-5.0, 3.4, 10.0, 8.2, 1.3); g.fill();
    g.fillStyle = ink('#fbe8d8', 'print'); g.beginPath(); g.roundRect(-4.4, 5.0, 8.8, 5.2, 0.8); g.fill();          // просвет
    g.fillStyle = ink('#f2a0a0', 'print'); for (let x = -4.0; x <= 4.05; x += 0.8) { fillPoly(g, tubePoly([[x, 5.0], [x, 5.9]], 0.4, 0.3)); fillPoly(g, tubePoly([[x + 0.4, 10.2], [x + 0.4, 9.4]], 0.4, 0.3)); }   // ворсинки
    g.fillStyle = ink('#c0303a', 'print'); fillPoly(g, tubePoly([[-4.6, 4.2], [4.6, 4.2]], 0.3));   // сосуд
  }, 11.4, 12.2, 'bactGt');
  const Gd = piece((g, ink) => {                                                                                 // полезные бактерии у стенки
    g.fillStyle = ink('#a8e090'); g.beginPath(); g.roundRect(-4.4, 5.0, 8.8, 1.5, 0.5); g.fill();
    for (let i = 0; i < 12; i++) { const x = -4.0 + i * 0.72, y = 5.55 + (i % 2) * 0.42; g.fillStyle = ink(i % 3 ? '#3a9a4a' : '#5ab05a', 'print'); if (i % 3) { g.save(); g.translate(x, y); g.rotate(i * 0.7); g.beginPath(); g.roundRect(-0.36, -0.14, 0.72, 0.28, 0.14); g.fill(); g.restore(); } else circ(g, x, y, 0.2); }
  }, 11.4, 12.2, 'bactGd');
  const Bd = piece((g, ink) => {                                                                                 // вредная бактерия
    const [x, y] = V.bad; g.translate(x, y); g.scale(1.8, 1.8); g.translate(-x, -y); g.fillStyle = ink('#6a3a8a'); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; fillPoly(g, tubePoly([[x + Math.cos(a) * 0.5, y + Math.sin(a) * 0.45], [x + Math.cos(a) * 0.95, y + Math.sin(a) * 0.85]], 0.1, 0.04)); }
    g.fillStyle = ink('#a070c8'); ell(g, x, y, 0.72, 0.62); g.fillStyle = ink('#3a1a4a', 'print'); for (const s of [-1, 1]) fillPoly(g, tubePoly([[x + s * 0.4, y + 0.3], [x + s * 0.12, y + 0.15]], 0.07)); for (const s of [-1, 1]) circ(g, x + s * 0.25, y + 0.03, 0.07); fillPoly(g, tubePoly(quad([x - 0.25, y - 0.32], [x, y - 0.18], [x + 0.25, y - 0.32], 5), 0.06));
  }, 11.4, 12.2, 'bactBd');
  const M = piece((g, ink) => {                                                                                  // лупа: лактобактерии
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#fbf6e8'); circ(g, 0, 14, 4.2);
    const rod = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = ink('#3a8a4a', 'print'); g.beginPath(); g.roundRect(-0.95, -0.36, 1.9, 0.72, 0.36); g.fill(); g.fillStyle = ink('#8ad07a', 'print'); g.beginPath(); g.roundRect(-0.85, -0.27, 1.7, 0.54, 0.27); g.fill(); g.fillStyle = ink('#3a6a3a', 'print'); fillPoly(g, tubePoly(Array.from({ length: 7 }, (_, i) => [-0.55 + i * 0.18, 0.1 * Math.sin(i * 1.8)]), 0.05)); g.restore(); };
    for (const [x, y, a] of [[-2.4, 12.8, 0.5], [-1.0, 13.7, 0.5], [0.4, 14.6, 0.5], [1.6, 12.4, -0.3], [2.4, 15.4, 1.2], [-1.9, 16.0, -0.4], [-0.3, 11.4, 0.1]]) rod(x, y, a);
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('полезные бактерии', 'good bacteria'), '#3a7a3a');
  }, 14, 18.8, 'bactM');
  return { layers: [L(Fd, V.fDx, -0.55), L(Gt, V.gDx, -0.7), L(Gd, V.gDx, -0.62), L(Bd, V.gDx, -0.55), L(M, V.mDx, -0.45)], h: 18.8 };
}
// ---------- вирус ----------
// как в учебнике: как вирус размножается в клетке и почему мыло его разрушает. Слои: Wh стойка с мылом и табличкой «20 секунд» → Hh руки (трут друг друга) → Cl клетка с ядром → Vi вирус снаружи (подлетает и входит) → Nv новые вирусы в клетке (растут, потом вылетают) → M лупа → Ev оболочка вируса с шипами → Cp капсид с РНК → Sp молекулы мыла (сходятся и рвут оболочку)
export const VIRP = {
  wDx: -11.0, cDx: -2.0, mDx: 10.0, hands: [0, 8.6], vi: [4.7, 13.3], viPiv: [13.0, 7.8], nv: [1.4, 8.6], mc: [0, 14],
  rna: [[[3.3, 11.3], [1.8, 10.3], [0.4, 8.8], [-0.6, 7.7]]],
  out: [[[1.4, 8.6], [3.6, 9.8], [5.9, 11.6]], [[1.4, 8.6], [3.8, 7.4], [6.2, 6.6]], [[1.4, 8.6], [2.2, 11.4], [3.0, 13.8]]],
  bub: [[[-1.0, 10.0], [-1.6, 12.0], [-1.0, 14.0]], [[1.0, 10.2], [1.6, 12.2], [1.2, 14.2]], [[0, 9.6], [0.3, 11.8], [-0.3, 13.8]]],
};
function virPg() {
  const V = VIRP;
  const spiky = (g, ink, x, y, r, col, colD) => { g.fillStyle = ink(colD); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; fillPoly(g, tubePoly([[x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8], [x + Math.cos(a) * r * 1.45, y + Math.sin(a) * r * 1.45]], r * 0.14, r * 0.1)); circ(g, x + Math.cos(a) * r * 1.45, y + Math.sin(a) * r * 1.45, r * 0.2); } g.fillStyle = ink(col); circ(g, x, y, r); };
  const Wh = piece((g, ink) => {                                                                                 // мыло и 20 секунд
    stalk(g, ink, '#7a5a3a', 0.9, 4.2, 0);
    tag(g, ink, 0, 3.0, T('20 секунд', '20 seconds'), '#2a5a8a');
    g.fillStyle = ink('#8fb4e0'); g.beginPath(); g.roundRect(-2.2, 4.0, 4.4, 1.6, 0.7); g.fill(); g.fillStyle = ink('#cfe6f8'); g.beginPath(); g.roundRect(-2.0, 4.15, 4.0, 1.3, 0.6); g.fill();
    g.save(); g.translate(0, 4.6); g.scale(1, -1); g.font = '900 0.6px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#4a7ab0', 'print'); g.fillText(T('мыло', 'soap'), 0, 0); g.restore();
  }, 8.8, 6.0, 'virWh');
  const Hh = piece((g, ink) => {                                                                                 // руки в пене: ладони прижаты друг к другу
    g.translate(0, 6.2); g.scale(1.35, 1.35); g.translate(0, -6.2);
    const hand = (s, c, d) => { g.fillStyle = ink(c);
      fillPoly(g, tubePoly([[s * 2.3, 5.0], [s * 0.75, 7.1]], 1.05 + d, 0.9 + d));                                 // предплечье
      g.beginPath(); g.roundRect(s > 0 ? 0.02 - d : -1.32 - d, 6.9 - d, 1.3 + 2 * d, 2.0 + 2 * d, 0.45); g.fill();     // ладонь
      for (let k = 0; k < 4; k++) { const x = s * (0.2 + k * 0.29); fillPoly(g, tubePoly([[x, 8.6], [x, 9.6 + (k === 1 || k === 2 ? 0.25 : 0) - k * 0.05]], 0.27 + d, 0.23 + d)); }   // пальцы
      fillPoly(g, tubePoly([[s * 1.2, 7.4], [s * 1.6, 8.3], [s * 1.5, 8.9]], 0.36 + d, 0.28 + d)); };            // большой палец
    hand(-1, C.skinD, 0.08); hand(1, C.skinD, 0.08); hand(-1, C.skin, 0); hand(1, C.skin, 0);
    g.fillStyle = ink(C.skinD, 'print'); fillPoly(g, tubePoly([[0.01, 6.9], [0.01, 9.7]], 0.05));
    g.fillStyle = ink('#ffffff', 'print'); for (const [x, y, r] of [[-0.7, 9.3, 0.28], [0.5, 9.6, 0.24], [0.9, 7.6, 0.3], [-1.0, 7.5, 0.26], [0.1, 8.1, 0.3], [-0.3, 7.2, 0.22], [0.6, 8.6, 0.2]]) circ(g, x, y, r);
    g.fillStyle = ink('#bfe0f5', 'print'); for (const [x, y, r] of [[-0.7, 9.3, 0.14], [0.9, 7.6, 0.15], [0.1, 8.1, 0.15]]) circ(g, x, y, r);
  }, 8.4, 13.6, 'virHh');
  const Cl = piece((g, ink) => {                                                                                 // клетка
    stalk(g, ink, '#a07a6a', 0.9, 4.2, 0);
    tag(g, ink, 0, 2.6, T('клетка', 'cell'), '#7a3a5a');
    g.fillStyle = ink('#d89aa8'); fillPoly(g, blob(0, 8.4, 4.8, 4.4, 0.05, 7)); g.fillStyle = ink('#fbe0e4'); fillPoly(g, blob(0, 8.4, 4.55, 4.15, 0.05, 7));
    g.fillStyle = ink('#b080c8', 'print'); circ(g, -0.8, 7.4, 1.55); g.fillStyle = ink('#d8b8e8', 'print'); circ(g, -0.8, 7.4, 1.3); g.fillStyle = ink('#8a5aa8', 'print'); circ(g, -0.6, 7.6, 0.45);   // ядро
    g.fillStyle = ink('#e8a0b0', 'print'); for (const [x, y] of [[-2.6, 10.2], [2.4, 6.0], [-2.8, 5.6], [0.6, 11.2]]) { g.save(); g.translate(x, y); g.rotate(x * 0.4); ell(g, 0, 0, 0.6, 0.25); g.restore(); }   // митохондрии
  }, 10.4, 13.2, 'virCl');
  const Vi = piece((g, ink) => { spiky(g, ink, ...V.vi, 0.62, '#a05ad8', '#6a3a8a'); g.fillStyle = ink('#f29a3a', 'print'); fillPoly(g, tubePoly(Array.from({ length: 6 }, (_, i) => [V.vi[0] - 0.32 + i * 0.13, V.vi[1] + 0.12 * Math.sin(i * 1.7)]), 0.06)); }, 12.4, 16, 'virVi');
  const Nv = piece((g, ink) => { for (const [dx, dy] of [[-0.55, 0.45], [0.55, 0.45], [0, -0.45], [0.95, -0.4]]) spiky(g, ink, V.nv[0] + dx, V.nv[1] + dy, 0.36, '#a05ad8', '#6a3a8a'); }, 10.4, 13.2, 'virNv');
  const M = piece((g, ink) => {                                                                                  // лупа
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#eaf4fb'); circ(g, ...V.mc, 4.2);
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(...V.mc, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('вирус и мыло', 'virus and soap'), '#5a3a8a');
  }, 13, 18.8, 'virM');
  const Ev = piece((g, ink) => {                                                                                 // оболочка с шипами
    g.fillStyle = ink('#c84a5a'); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; fillPoly(g, tubePoly([[Math.cos(a) * 2.2, 14 + Math.sin(a) * 2.2], [Math.cos(a) * 2.85, 14 + Math.sin(a) * 2.85]], 0.12, 0.1)); circ(g, Math.cos(a) * 2.9, 14 + Math.sin(a) * 2.9, 0.22); }
    g.fillStyle = ink('#e8c860'); circ(g, ...V.mc, 2.4); g.fillStyle = ink('#f6e0a0', 'print'); circ(g, ...V.mc, 2.15);
  }, 7, 17.4, 'virEv');
  const Cp = piece((g, ink) => {                                                                                 // капсид с РНК
    g.fillStyle = ink('#7a4aa8'); fillPoly(g, Array.from({ length: 6 }, (_, i) => [Math.cos(i / 6 * Math.PI * 2) * 1.75, 14 + Math.sin(i / 6 * Math.PI * 2) * 1.75])); g.fillStyle = ink('#b080e0'); fillPoly(g, Array.from({ length: 6 }, (_, i) => [Math.cos(i / 6 * Math.PI * 2) * 1.55, 14 + Math.sin(i / 6 * Math.PI * 2) * 1.55]));
    g.fillStyle = ink('#f28a2a', 'print'); fillPoly(g, tubePoly(Array.from({ length: 16 }, (_, i) => { const a = i * 0.55; return [Math.cos(a) * (0.3 + i * 0.06), 14 + Math.sin(a) * (0.3 + i * 0.06)]; }), 0.09));   // РНК
  }, 5, 16, 'virCp');
  const Sp = piece((g, ink) => {                                                                                 // молекулы мыла
    g.fillStyle = ink('#8ac0e8'); fillPoly(g, tubePoly(arcPts(...V.mc, 3.85, -Math.PI / 2 + Math.PI / 12 + 0.18, Math.PI * 1.5 + Math.PI / 12 - 0.18, 40), 0.08));
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillStyle = ink('#2a6ab0'); circ(g, Math.cos(a) * 3.85, 14 + Math.sin(a) * 3.85, 0.3); g.fillStyle = ink('#e0a030'); fillPoly(g, tubePoly([[Math.cos(a) * 3.6, 14 + Math.sin(a) * 3.6], [Math.cos(a + 0.08) * 3.2, 14 + Math.sin(a + 0.08) * 3.2], [Math.cos(a) * 2.8, 14 + Math.sin(a) * 2.8]], 0.09, 0.05)); }
  }, 9, 18.6, 'virSp');
  return { layers: [L(Wh, V.wDx, -0.6), L(Hh, V.wDx, -0.5), L(Cl, V.cDx, -0.7), L(Vi, V.cDx, -0.55), L(Nv, V.cDx, -0.6), L(M, V.mDx, -0.55), L(Ev, V.mDx, -0.48), L(Cp, V.mDx, -0.44), L(Sp, V.mDx, -0.4)], h: 18.8 };
}

// ---------- клещи ----------
// как в учебнике: пылевые клещи в постели, аллергия и горячая стирка. Слои: Ws стиральная машина «60°» → Dr барабан (крутится) → Bd кровать: матрас и подушка с окошком-разрезом → Kd ребёнок под одеялом → Fs/Fz лицо спит / чихает → M лупа → Ll/Lr лапки клеща (шагают) → Mt тело клеща
// пути общие с pc-world.js: чешуйки кожи падают с головы в подушку и идут клещу на еду; при аллергии — чих
export const MITP = {
  wDx: -12.2, bDx: -2.8, mDx: 10.0, drum: [0, 5.6], head: [1.3, 8.7], mt: [0, 14.0],
  flake: [[[1.6, 7.5], [2.8, 7.2], [3.6, 6.2]], [[2.2, 7.7], [3.4, 7.3], [4.1, 5.9]]],
  sneeze: [[[2.4, 8.5], [3.9, 9.1], [5.5, 9.8]], [[2.4, 8.4], [4.1, 8.4], [5.7, 8.6]], [[2.4, 8.6], [3.7, 9.8], [4.9, 11.0]]],
  mfood: [[[-3.2, 17.2], [-1.6, 16.9], [-0.2, 16.6]], [[3.2, 17.0], [1.6, 16.9], [0.2, 16.6]]],
};
function mites() {
  const V = MITP;
  const Ws = piece((g, ink) => {                                                                                 // стиральная машина
    stalk(g, ink, '#7a7a8a', 0.9, 3.2, 0);
    tag(g, ink, 0, 2.0, T('стирка 60°', 'wash 60°'), '#b0302a');
    g.fillStyle = ink('#9aa4b0'); g.beginPath(); g.roundRect(-2.3, 3.0, 4.6, 5.9, 0.4); g.fill(); g.fillStyle = ink('#f2f4f6'); g.beginPath(); g.roundRect(-2.15, 3.15, 4.3, 5.6, 0.32); g.fill();
    g.fillStyle = ink('#c8d0d8', 'print'); g.fillRect(-2.15, 7.6, 4.3, 0.1); g.fillStyle = ink('#5a6a7a', 'print'); circ(g, ...V.drum, 1.6); g.fillStyle = ink('#e0503a', 'print'); fillPoly(g, tubePoly([[-1.5, 8.1], [-0.3, 8.1]], 0.22)); circ(g, -1.6, 8.1, 0.22);
    g.save(); g.translate(1.0, 7.9); g.scale(1, -1); g.font = '900 0.55px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#c0302a', 'print'); g.fillText('60°', 0, 0); g.restore();
  }, 9.0, 9.4, 'mitWs');
  const Dr = piece((g, ink) => { g.fillStyle = ink('#8ab8e0'); circ(g, ...V.drum, 1.32); for (const [a, c] of [[0.3, '#e0503a'], [2.3, '#f2c84a'], [4.2, '#6ac06a']]) { g.fillStyle = ink(c, 'print'); fillPoly(g, blob(V.drum[0] + Math.cos(a) * 0.65, V.drum[1] + Math.sin(a) * 0.65, 0.5, 0.35, 0.15, a)); } g.fillStyle = ink('#ffffff', 'print'); for (const [x, y] of [[-0.3, 6.2], [0.5, 5.2], [-0.7, 5.0]]) circ(g, x, y, 0.12); }, 3, 7.2, 'mitDr');
  const Bd = piece((g, ink) => {                                                                                 // кровать: матрас и подушка
    stalk(g, ink, '#7a5a3a', 0.9, 3.4, 0);
    tag(g, ink, 0, 2.2, T('подушка', 'pillow'), '#4a3a8a');
    g.fillStyle = ink('#8a6a4a'); g.fillRect(-5.6, 3.2, 11.2, 0.5); g.fillRect(4.9, 3.2, 0.6, 6.2);
    g.fillStyle = ink('#b8c8e0'); g.beginPath(); g.roundRect(-5.4, 3.7, 10.3, 1.5, 0.5); g.fill();                  // матрас
    g.fillStyle = ink('#e8dcc4'); g.beginPath(); g.roundRect(0.0, 5.0, 4.8, 2.7, 1.2); g.fill(); g.fillStyle = ink('#fbf4e2'); g.beginPath(); g.roundRect(0.1, 5.1, 4.6, 2.5, 1.1); g.fill();   // подушка
    g.fillStyle = ink('#d8c8a8', 'print'); circ(g, 3.75, 6.25, 0.95); g.fillStyle = ink('#f6ecd8', 'print'); circ(g, 3.75, 6.25, 0.83);
    g.fillStyle = ink('#c8b090', 'print'); for (let i = 0; i < 5; i++) fillPoly(g, tubePoly(Array.from({ length: 6 }, (_, k) => [3.0 + k * 0.3, 5.75 + i * 0.22 + 0.08 * Math.sin(k * 2 + i)]), 0.03));   // волокна
    g.fillStyle = ink('#a0784a', 'print'); for (const [x, y] of [[3.4, 6.45], [4.1, 5.95], [3.85, 6.75]]) { ell(g, x, y, 0.12, 0.08); }   // клещи внутри
  }, 11.6, 9.6, 'mitBd');
  const Kd = piece((g, ink) => {                                                                                 // ребёнок под одеялом
    g.fillStyle = ink('#4a8ad0'); g.beginPath(); g.roundRect(-5.2, 5.0, 6.0, 2.1, 0.8); g.fill(); g.fillStyle = ink('#6aa8e8', 'print'); for (const x of [-4.2, -2.6, -1.0]) fillPoly(g, tubePoly(quad([x, 5.3], [x + 0.4, 6.4], [x + 0.2, 6.9], 4), 0.07));
    g.fillStyle = ink('#f6f2e8'); g.fillRect(0.0, 6.4, 0.9, 0.75);
    g.fillStyle = ink(C.skinD); fillPoly(g, tubePoly([[0.6, 7.0], [1.2, 7.8]], 0.7)); circ(g, ...V.head, 1.3); g.fillStyle = ink(C.hair); fillPoly(g, [...arcPts(V.head[0], V.head[1] + 0.05, 1.32, 0.6, Math.PI + 0.9, 16)]);
  }, 11.6, 10.4, 'mitKd');
  const face = (sn) => piece((g, ink) => {
    const [x, y] = V.head; g.fillStyle = ink(C.skin); circ(g, x + 0.12, y - 0.05, 1.08);
    g.fillStyle = ink(C.ink, 'print');
    if (!sn) { for (const s of [-1, 1]) fillPoly(g, tubePoly(quad([x + 0.12 + s * 0.4 - 0.2, y + 0.1], [x + 0.12 + s * 0.4, y - 0.05], [x + 0.12 + s * 0.4 + 0.2, y + 0.1], 5), 0.06)); g.fillStyle = ink('#c86a6a', 'print'); ell(g, x + 0.15, y - 0.55, 0.16, 0.08); }
    else { for (const s of [-1, 1]) fillPoly(g, tubePoly([[x + 0.12 + s * 0.6, y + 0.25], [x + 0.12 + s * 0.25, y + 0.08], [x + 0.12 + s * 0.6, y - 0.08]], 0.07)); g.fillStyle = ink('#8a2a2a', 'print'); ell(g, x + 0.25, y - 0.55, 0.3, 0.22); g.fillStyle = ink('#e0605a', 'print'); ell(g, x + 0.12, y - 0.2, 0.2, 0.13); }   // глаза зажмурены, нос красный
    g.fillStyle = ink('#f29a9a', 'print'); for (const s of [-1, 1]) ell(g, x + 0.12 + s * 0.65, y - 0.3, 0.17, 0.09);
  }, 11.6, 10.4, sn ? 'mitFz' : 'mitFs');
  const M = piece((g, ink) => {                                                                                  // лупа
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f4ecdc'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#e8d0b8', 'print'); for (const [x, y, a] of [[-3.0, 17.0, 0.3], [3.1, 16.8, -0.4], [-2.6, 11.2, 1.0], [2.8, 11.6, 2.0], [-3.4, 14.0, 0.5]]) fillPoly(g, blob(x, y, 0.5, 0.3, 0.2, a));   // чешуйки кожи
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('пылевой клещ', 'dust mite'), '#6a4a2a');
  }, 12, 18.8, 'mitM');
  const legs = (s) => piece((g, ink) => { g.fillStyle = ink('#a0784a'); ell(g, s * 0.5, 14.0, 0.9, 1.6);
    for (const [y, a] of [[15.2, 0.7], [14.5, 0.25], [13.6, -0.25], [12.9, -0.7]]) fillPoly(g, tubePoly([[s * 0.8, y], [s * 1.9, y + Math.sin(a) * 0.9], [s * 2.7, y + Math.sin(a) * 1.6 - 0.4]], 0.2, 0.1)); }, 7, 17, s > 0 ? 'mitLr' : 'mitLl');
  const Mt = piece((g, ink) => {                                                                                 // тело клеща
    g.fillStyle = ink('#c8a070'); ell(g, ...V.mt, 1.45, 1.9); g.fillStyle = ink('#e0c098', 'print'); ell(g, -0.25, 14.4, 0.9, 1.2);
    g.fillStyle = ink('#a0784a'); fillPoly(g, tubePoly([[0, 15.6], [0, 16.5]], 0.6, 0.35)); for (const s of [-1, 1]) fillPoly(g, tubePoly([[s * 0.15, 16.3], [s * 0.35, 16.85]], 0.12, 0.06));   // ротовые части
    g.fillStyle = ink('#8a6040', 'print'); for (const [x, y] of [[-0.6, 13.0], [0.6, 13.2], [0, 12.6], [-0.7, 14.8], [0.7, 14.6]]) fillPoly(g, tubePoly([[x, y], [x + 0.1, y - 0.35]], 0.04));   // щетинки
  }, 4, 17.2, 'mitMt');
  return { layers: [L(Ws, V.wDx, -0.6), L(Dr, V.wDx, -0.52), L(Bd, V.bDx, -0.7), L(Kd, V.bDx, -0.6), L(face(false), V.bDx, -0.53), L(face(true), V.bDx, -0.52), L(M, V.mDx, -0.55), L(legs(-1), V.mDx, -0.5), L(legs(1), V.mDx, -0.5), L(Mt, V.mDx, -0.44)], h: 18.8 };
}

// ---------- микроскоп ----------
// как в учебнике: строение микроскопа с номерами частей и вид в окуляре. Слои: Ms микроскоп (окуляр, тубус, объектив, столик, лампа, штатив) → Kn винт фокусировки (крутится) → Lb легенда 1–4 → M круг «в окуляре» → Hr волос с чешуйками → Sa кристаллы соли → Bl туман: пока не навели резкость
export const MICP = {
  lDx: -1.6, sDx: -8.6, mDx: 8.4, knob: [1.4 * 1.4, 6.6 * 1.4], mc: [0, 14],
  light: [[[-0.6, 4.2], [-0.6, 5.4], [-0.6, 7.0], [-0.6, 9.5], [-0.6, 12.9]].map(([x, y]) => [x * 1.4, y * 1.4])],
};
function microscope() {
  const V = MICP, num = (g, ink, x, y, n) => { g.fillStyle = ink('#2a5a9a'); circ(g, x, y, 0.36); g.save(); g.translate(x, y - 0.16); g.scale(1, -1); g.font = '900 0.48px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#ffffff', 'print'); g.fillText(String(n), 0, 0); g.restore(); };
  const Ms = piece((g, ink) => {                                                                                 // микроскоп
    g.scale(1.4, 1.4);
    stalk(g, ink, '#5a5a6a', 0.9, 2.5, 0);
    tag(g, ink, 0, 1.3, T('микроскоп', 'microscope'), '#2a4a7a');
    g.fillStyle = ink('#3a3a4a'); g.beginPath(); g.roundRect(-2.6, 2.4, 4.8, 0.85, 0.3); g.fill();                  // основание
    fillPoly(g, tubePoly([[1.4, 3.1], [1.4, 8.8], [-0.5, 9.9]], 0.9, 0.75));                                         // штатив
    g.fillStyle = ink('#f2c84a'); circ(g, -0.6, 3.85, 0.55); g.fillStyle = ink('#3a3a4a'); g.fillRect(-0.85, 3.1, 0.5, 0.3);   // лампа
    g.fillStyle = ink('#4a4a5a'); g.fillRect(-2.6, 5.15, 4.3, 0.42); g.fillStyle = ink('#bfe0f5'); g.fillRect(-1.7, 5.55, 2.2, 0.16); g.fillStyle = ink('#a05ad8', 'print'); ell(g, -0.6, 5.63, 0.3, 0.06);   // столик и стёклышко
    g.fillStyle = ink('#5a5a6a'); fillPoly(g, [[-1.05, 7.45], [-0.15, 7.45], [-0.35, 6.55], [-0.85, 6.55]]); g.fillStyle = ink('#c0c8d0'); g.fillRect(-0.8, 6.3, 0.4, 0.3);   // объектив
    g.fillStyle = ink('#e8e8ee'); g.fillRect(-1.1, 7.4, 1.0, 4.3); g.fillStyle = ink('#c8c8d0', 'print'); g.fillRect(-1.1, 9.2, 1.0, 0.15);   // тубус
    g.fillStyle = ink('#3a3a4a'); g.fillRect(-0.95, 11.65, 0.7, 1.15); g.fillRect(-1.05, 12.7, 0.9, 0.3);             // окуляр
    num(g, ink, -1.28, 12.25, 1); num(g, ink, -1.3, 6.95, 2); num(g, ink, -2.85, 5.36, 3); num(g, ink, 2.15, 7.9, 4);
  }, 12.4, 18.6, 'micMs');
  const Kn = piece((g, ink) => { g.scale(1.4, 1.4); const [x, y] = [1.4, 6.6]; g.fillStyle = ink('#2a2a3a'); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; circ(g, x + Math.cos(a) * 0.72, y + Math.sin(a) * 0.72, 0.14); } circ(g, x, y, 0.72); g.fillStyle = ink('#6a6a7a'); circ(g, x, y, 0.55); g.fillStyle = ink('#e0e0e8', 'print'); g.fillRect(x - 0.06, y, 0.12, 0.5); }, 12.4, 18.6, 'micKn');
  const Lb = piece((g, ink) => {                                                                                 // легенда
    g.scale(1.25, 1.25);
    stalk(g, ink, '#7a5a3a', 0.8, 2.5, 0);
    g.fillStyle = ink('#c9b48a'); g.beginPath(); g.roundRect(-2.9, 2.4, 5.8, 4.8, 0.35); g.fill(); g.fillStyle = ink('#fbf4e2'); g.beginPath(); g.roundRect(-2.75, 2.55, 5.5, 4.5, 0.3); g.fill();
    [T('окуляр', 'eyepiece'), T('объектив', 'objective'), T('столик', 'stage'), T('винт', 'focus knob')].forEach((s, i) => { const y = 6.35 - i * 1.05; g.fillStyle = ink('#2a5a9a', 'print'); circ(g, -2.05, y, 0.34); g.save(); g.translate(-2.05, y - 0.16); g.scale(1, -1); g.font = '900 0.46px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#ffffff', 'print'); g.fillText(String(i + 1), 0, 0); g.restore();
      g.save(); g.translate(-1.5, y - 0.2); g.scale(1, -1); g.font = '900 0.58px Rubik, sans-serif'; g.textAlign = 'left'; g.fillStyle = ink('#3a3a3a', 'print'); g.fillText(s, 0, 0); g.restore(); });
  }, 8.0, 9.5, 'micLb');
  const M = piece((g, ink) => {                                                                                  // вид в окуляре
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f8f8f0'); circ(g, ...V.mc, 4.2);
    g.fillStyle = ink('#3a3a4a'); fillPoly(g, tubePoly(arcPts(...V.mc, 4.35, 0, Math.PI * 2, 40), 0.55));
    tag(g, ink, 0, 8.6, T('в окуляре', 'eyepiece view'), '#2a4a7a');
  }, 13, 18.8, 'micM');
  const Hr = piece((g, ink) => {                                                                                 // волос с чешуйками
    const a = [-2.9, 12.0], b = [2.9, 16.0], d = [(b[0] - a[0]) / 7, (b[1] - a[1]) / 7], ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    g.fillStyle = ink('#7a4a2a'); fillPoly(g, tubePoly([a, b], 1.7)); g.fillStyle = ink('#a06a3a'); fillPoly(g, tubePoly([a, b], 1.45));
    g.fillStyle = ink('#5a3418', 'print'); for (let i = 0; i < 7; i++) { const cx = a[0] + d[0] * (i + 0.5), cy = a[1] + d[1] * (i + 0.5); fillPoly(g, tubePoly(arcPts(cx, cy, 0.7, ang - 1.4, ang + 1.4, 10), 0.08)); }   // чешуйки как у шишки
  }, 9, 17.4, 'micHr');
  const Sa = piece((g, ink) => {                                                                                 // кристаллы соли
    const cube = (x, y, s) => { const k = s * 0.45; g.fillStyle = ink('#d8e4ee'); fillPoly(g, [[x, y], [x + s, y], [x + s, y + s], [x, y + s]]); g.fillStyle = ink('#ffffff'); fillPoly(g, [[x, y + s], [x + s, y + s], [x + s + k, y + s + k], [x + k, y + s + k]]); g.fillStyle = ink('#aebccc'); fillPoly(g, [[x + s, y], [x + s + k, y + k], [x + s + k, y + s + k], [x + s, y + s]]);
      g.fillStyle = ink('#8a9aaa', 'print'); for (const p of [[[x, y], [x + s, y]], [[x + s, y], [x + s, y + s]], [[x, y + s], [x + s, y + s]], [[x + s, y + s], [x + s + k, y + s + k]]]) fillPoly(g, tubePoly(p, 0.05)); };
    cube(-2.4, 11.6, 2.6); cube(0.0, 13.6, 1.7); cube(-1.0, 15.1, 1.1);
  }, 9, 18, 'micSa');
  const Bl = piece((g, ink) => { g.fillStyle = ink('#dde2e6'); circ(g, ...V.mc, 4.12); g.fillStyle = ink('#c8ced4', 'print'); for (const [x, y, r] of [[-0.6, 13.4, 2.2], [1.0, 15.0, 1.8], [-1.6, 15.4, 1.2]]) circ(g, x, y, r); g.fillStyle = ink('#d2d8dc', 'print'); for (const [x, y, r] of [[-0.6, 13.4, 1.4], [1.0, 15.0, 1.0]]) circ(g, x, y, r); }, 9, 18.4, 'micBl');   // размыто
  return { layers: [L(Ms, V.sDx, -0.6), L(Kn, V.sDx, -0.52), L(Lb, V.lDx, -0.5), L(M, V.mDx, -0.55), L(Hr, V.mDx, -0.49), L(Sa, V.mDx, -0.48), L(Bl, V.mDx, -0.42)], h: 18.8 };
}


// ---------- солнце ----------
// как в учебнике: ультрафиолет и кожа. Слои: Sn солнце на стойке → Ry лучи (вращаются) → Sk кожа в разрезе с меланоцитами → Bu ожог (краснеет) → Cr слой крема SPF → M лупа: меланин — зонтик над ядром клетки
// пути общие с pc-world.js: без крема лучи UVB застревают в верхней коже, UVA проходят глубже, и кожа краснеет; с кремом все лучи останавливаются на креме
export const SUNP = {
  sDx: -9.4, kDx: 1.4, mDx: 12.8, sun: [0, 13.4], cream: [-5.0, 10.35], burn: [0, 9.3],
  uvb: [[[-8.6, 12.4], [-3.0, 10.3], [-2.2, 9.7]], [[-8.4, 11.8], [0.8, 10.3], [1.6, 9.6]]], uva: [[[-8.2, 13.0], [-1.0, 10.3], [-0.2, 6.4]], [[-8.0, 12.6], [3.0, 10.3], [3.6, 6.8]]],
  stop: [[[-8.6, 12.4], [-3.0, 10.6]], [[-8.4, 11.8], [0.8, 10.6]], [[-8.2, 13.0], [-1.0, 10.6]], [[-8.0, 12.6], [3.0, 10.6]]],
  mel: [[[-0.8, 13.0], [0.2, 14.0], [1.1, 15.0]], [[-0.8, 13.0], [-1.6, 14.2], [-2.0, 15.3]]],
};
function sunPg() {
  const V = SUNP;
  const Sn = piece((g, ink) => { stalk(g, ink, '#c08020', 0.8, 11.6, 0); g.fillStyle = ink('#e0a010'); circ(g, ...V.sun, 2.0); g.fillStyle = ink('#ffd040'); circ(g, ...V.sun, 1.85);
    g.fillStyle = ink('#a06010', 'print'); for (const s of [-1, 1]) circ(g, s * 0.6, 13.7, 0.14); fillPoly(g, tubePoly(quad([-0.6, 13.0], [0, 12.6], [0.6, 13.0], 6), 0.08)); }, 5, 15.6, 'sunSn');
  const Ry = piece((g, ink) => { g.fillStyle = ink('#f2b020'); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; fillPoly(g, [[Math.cos(a - 0.12) * 2.2, 13.4 + Math.sin(a - 0.12) * 2.2], [Math.cos(a) * 3.3, 13.4 + Math.sin(a) * 3.3], [Math.cos(a + 0.12) * 2.2, 13.4 + Math.sin(a + 0.12) * 2.2]]); } circ(g, ...V.sun, 2.25); }, 7, 17, 'sunRy');
  const Sk = piece((g, ink) => {                                                                                 // кожа
    stalk(g, ink, '#b07860', 0.9, 3.1, 0);
    tag(g, ink, 0, 1.9, T('кожа и солнце', 'skin and sun'), '#7a3a2a');
    g.fillStyle = ink('#c98a70'); g.fillRect(-5.15, 2.9, 10.3, 7.45); g.fillStyle = ink('#f4c8b0'); g.fillRect(-5.0, 3.05, 10.0, 7.15);
    g.fillStyle = ink('#f6e0a0', 'print'); g.fillRect(-5.0, 3.05, 10.0, 1.3); g.fillStyle = ink('#e8c870', 'print'); for (let i = 0; i < 9; i++) circ(g, -4.45 + i * 1.12, 3.7, 0.4);
    g.fillStyle = ink('#eca88a', 'print'); g.fillRect(-5.0, 9.0, 10.0, 1.2); g.fillStyle = ink('#f6d0b8', 'print'); for (let i = 0; i < 14; i++) for (const y of [9.35, 9.85]) ell(g, -4.65 + i * 0.72 + (y > 9.5 ? 0.36 : 0), y, 0.3, 0.18);   // клетки эпидермиса
    g.fillStyle = ink('#c07050', 'print'); g.fillRect(-5.0, 10.05, 10.0, 0.15);
    g.fillStyle = ink('#6a3a1a', 'print'); for (const x of [-3.0, 0.6, 3.8]) { ell(g, x, 9.05, 0.32, 0.22); for (const a of [0.6, 1.3, 2.0, 2.6]) fillPoly(g, tubePoly([[x, 9.05], [x + Math.cos(a) * 0.75, 9.05 + Math.sin(a) * 0.55]], 0.06, 0.03)); }   // меланоциты
    g.fillStyle = ink('#d84a4a', 'print'); fillPoly(g, tubePoly(Array.from({ length: 26 }, (_, i) => [-4.8 + i * 0.38, 7.6 + 0.25 * Math.sin(i * 0.9)]), 0.14));
  }, 11.2, 10.6, 'sunSk');
  const Bu = piece((g, ink) => { g.fillStyle = ink('#e0605a'); g.fillRect(-5.0, 9.0, 10.0, 1.22); g.fillStyle = ink('#f08a80', 'print'); for (let i = 0; i < 14; i++) ell(g, -4.65 + i * 0.72, 9.6, 0.3, 0.2); }, 11.2, 10.6, 'sunBu');
  const Cr = piece((g, ink) => { g.fillStyle = ink('#c8d8e8'); g.fillRect(-5.0, 10.15, 10.0, 0.55); g.fillStyle = ink('#f6faff'); g.fillRect(-4.95, 10.2, 9.9, 0.45);
    g.save(); g.translate(0, 10.28); g.scale(1, -1); g.font = '900 0.36px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#4a7ab0', 'print'); g.fillText(T('крем SPF', 'SPF cream'), 0, 0); g.restore(); }, 11.2, 10.8, 'sunCr');
  const M = piece((g, ink) => {                                                                                  // лупа: меланин
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f6d0b8'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#e8b098', 'print'); for (const [x, y] of [[-2.2, 15.6], [1.2, 15.8], [2.8, 13.6], [-2.6, 12.8]]) { fillPoly(g, blob(x, y, 1.15, 0.85, 0.08, 6)); }
    g.fillStyle = ink('#a070c8', 'print'); for (const [x, y] of [[-2.2, 15.5], [1.2, 15.7], [2.8, 13.5], [-2.6, 12.7]]) circ(g, x, y, 0.4);   // ядра
    g.fillStyle = ink('#5a3010', 'print'); for (const [x, y] of [[-2.2, 15.5], [1.2, 15.7], [2.8, 13.5], [-2.6, 12.7]]) fillPoly(g, tubePoly(arcPts(x, y, 0.52, 0.3, Math.PI - 0.3, 8), 0.16));   // меланин — зонтики над ядрами
    g.fillStyle = ink('#6a3a1a', 'print'); ell(g, -0.8, 13.0, 0.6, 0.42); for (const a of [0.5, 1.3, 2.3, 3.4, 5.2]) fillPoly(g, tubePoly([[-0.8, 13.0], [-0.8 + Math.cos(a) * 1.6, 13.0 + Math.sin(a) * 1.3]], 0.1, 0.04));   // меланоцит
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('меланин', 'melanin'), '#7a3a2a');
  }, 10, 18.8, 'sunM');
  return { layers: [L(Sn, V.sDx, -0.6), L(Ry, V.sDx, -0.7), L(Sk, V.kDx, -0.7), L(Bu, V.kDx, -0.62), L(Cr, V.kDx, -0.55), L(M, V.mDx, -0.45)], h: 18.8 };
}

// ---------- холод ----------
// как в учебнике: тепловая карта тела и слои одежды. Слои: Kd ребёнок-«тепловизор»: внутри тепло, руки-ноги-нос холоднее → Ht вязаная шапка (то надета, то нет) → Ly слои одежды в разрезе: кожа, футболка, свитер, куртка и тёплый воздух между ними → M лупа: сосуд в пальце → Vs сосуд (на холоде сужается)
// пути общие с pc-world.js: без шапки тепло уходит через голову; изо рта пар; между слоями одежды гуляет тёплый воздух, а ветер бьётся о куртку
export const COLDP = {
  kDx: -8.4, lDx: 2.2, mDx: 12.8, hat: [0, 13.2], vessel: [0, 14],
  heat: [[[-0.6, 13.6], [-0.9, 15.0], [-0.5, 16.4]], [[0.6, 13.6], [0.9, 15.2], [0.5, 16.6]], [[0, 13.8], [0.1, 15.6], [-0.2, 17.0]]], breath: [[[0.15, 11.5], [1.4, 12.0], [2.6, 12.9]]],
  air: [[[-4.2, 5.6], [-1.4, 5.75], [1.4, 5.6], [4.2, 5.75]], [[4.2, 6.95], [1.4, 7.1], [-1.4, 6.95], [-4.2, 7.1]]], wind: [[[5.8, 10.6], [2.4, 9.3], [0.2, 9.0]], [[5.4, 11.4], [-0.8, 9.4], [-3.0, 9.1]]],
};
function coldPg() {
  const V = COLDP;
  const body = (g, d) => { circ(g, 0, 12.2, 1.35 + d); fillPoly(g, tubePoly([[0, 10.4], [0, 11.2]], 1.0 + 2 * d)); g.beginPath(); g.roundRect(-1.9 - d, 5.6 - d, 3.8 + 2 * d, 5.0 + 2 * d, 1.0); g.fill();
    for (const s of [-1, 1]) { fillPoly(g, tubePoly([[s * 1.65, 10.1], [s * 2.6, 7.4], [s * 2.85, 5.3]], 0.95 + 2 * d, 0.75 + 2 * d)); fillPoly(g, tubePoly([[s * 0.9, 6.0], [s * 0.95, 0.5]], 1.35 + 2 * d, 1.05 + 2 * d)); ell(g, s * 1.05, 0.45, 0.75 + d, 0.3 + d); } };
  const Kd = piece((g, ink) => {                                                                                 // тепловая карта
    g.fillStyle = ink('#2a4a8a'); body(g, 0.13); g.fillStyle = ink('#6aa0e0'); body(g, 0);                         // холодные края
    g.fillStyle = ink('#f2d040', 'print'); for (const s of [-1, 1]) { fillPoly(g, tubePoly([[s * 1.65, 10.1], [s * 2.6, 7.4], [s * 2.75, 6.3]], 0.72, 0.6)); fillPoly(g, tubePoly([[s * 0.9, 6.0], [s * 0.93, 2.0]], 1.15, 0.9)); } circ(g, 0, 12.15, 1.25);
    g.fillStyle = ink('#f29a3a', 'print'); for (const s of [-1, 1]) { fillPoly(g, tubePoly([[s * 1.65, 10.1], [s * 2.3, 8.2]], 0.72, 0.65)); fillPoly(g, tubePoly([[s * 0.9, 6.0], [s * 0.92, 3.8]], 1.15, 1.0)); } circ(g, 0, 12.1, 1.0); g.beginPath(); g.roundRect(-1.8, 5.7, 3.6, 4.8, 0.9); g.fill();
    g.fillStyle = ink('#e0403a', 'print'); ell(g, 0, 8.2, 1.35, 2.0); circ(g, 0, 12.2, 0.6);                        // тёплая середина: сердце и мозг
    g.fillStyle = ink('#6aa0e0', 'print'); ell(g, 0, 11.85, 0.18, 0.16);                                            // холодный нос
    g.fillStyle = ink('#1a2a4a', 'print'); for (const s of [-1, 1]) circ(g, s * 0.45, 12.3, 0.09);
  }, 7.0, 13.8, 'coldKd');
  const Ht = piece((g, ink) => {                                                                                 // вязаная шапка
    g.translate(0, 0.5);
    g.fillStyle = ink('#a02a3a'); fillPoly(g, [...arcPts(0, 12.55, 1.5, 0, Math.PI, 16)]); g.fillRect(-1.6, 12.1, 3.2, 0.62); circ(g, 0, 14.15, 0.45);
    g.fillStyle = ink('#e0405a'); fillPoly(g, [...arcPts(0, 12.6, 1.38, 0.05, Math.PI - 0.05, 16)]); g.fillStyle = ink('#f6f2e8'); g.fillRect(-1.5, 12.18, 3.0, 0.46); circ(g, 0, 14.15, 0.34);
    g.fillStyle = ink('#c02a40', 'print'); for (let x = -1.2; x <= 1.25; x += 0.3) fillPoly(g, tubePoly([[x, 12.25], [x, 12.55]], 0.05));
  }, 4, 15.4, 'coldHt');
  const Ly = piece((g, ink) => {                                                                                 // слои одежды в разрезе
    stalk(g, ink, '#7a5a3a', 0.9, 3.5, 0);
    tag(g, ink, 0, 2.3, T('слои одежды', 'clothing layers'), '#2a5a8a');
    g.fillStyle = ink('#9a8a7a'); g.beginPath(); g.roundRect(-4.75, 3.35, 9.5, 5.8, 0.3); g.fill(); g.fillStyle = ink('#f6f2e8'); g.beginPath(); g.roundRect(-4.6, 3.5, 9.2, 5.5, 0.25); g.fill();
    const band = (y0, y1, c, cd) => { g.fillStyle = ink(cd, 'print'); g.fillRect(-4.6, y0, 9.2, y1 - y0); g.fillStyle = ink(c, 'print'); g.fillRect(-4.6, y0 + 0.06, 9.2, y1 - y0 - 0.12); };
    band(3.5, 4.4, '#f6c8b0', '#d8a088'); band(4.85, 5.3, '#ffffff', '#c8c8d0'); band(6.05, 6.6, '#e0503a', '#a83a2a'); band(7.4, 8.8, '#4a7ad0', '#2a4a9a');   // кожа, футболка, свитер, куртка
    g.fillStyle = ink('#f0806a', 'print'); for (let x = -4.4; x < 4.6; x += 0.45) fillPoly(g, tubePoly(quad([x, 6.15], [x + 0.11, 6.45], [x + 0.22, 6.15], 4), 0.04));   // вязка свитера
    g.fillStyle = ink('#3a5ab0', 'print'); for (let x = -3.6; x < 4.6; x += 1.8) fillPoly(g, tubePoly([[x, 7.45], [x, 8.75]], 0.05));   // стёжка пуховика
    g.fillStyle = ink('#ffe8b0', 'print'); g.fillRect(-4.6, 5.32, 9.2, 0.7); g.fillRect(-4.6, 6.62, 9.2, 0.75);    // тёплый воздух
    const txt = (y, s, c) => { g.save(); g.translate(-4.35, y); g.scale(1, -1); g.font = '900 0.32px Rubik, sans-serif'; g.textAlign = 'left'; g.fillStyle = ink(c, 'print'); g.fillText(s, 0, 0); g.restore(); };
    txt(3.85, T('кожа', 'skin'), '#8a4a3a'); txt(8.0, T('куртка', 'jacket'), '#ffffff');
  }, 12.6, 9.4, 'coldLy');
  const M = piece((g, ink) => {                                                                                  // лупа: сосуд в пальце
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f6c8b0'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#5aa8e8', 'print'); const sx = 2.6, sy = 16.6; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; fillPoly(g, tubePoly([[sx - Math.cos(a) * 0.6, sy - Math.sin(a) * 0.6], [sx + Math.cos(a) * 0.6, sy + Math.sin(a) * 0.6]], 0.1)); }
    g.fillStyle = ink('#d8a088', 'print'); for (const y of [12.0, 16.0]) fillPoly(g, tubePoly([[-4.0, y], [4.0, y]], 0.06));
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('сосуд', 'vessel'), '#7a3a2a');
  }, 10, 18.8, 'coldM');
  const Vs = piece((g, ink) => { g.fillStyle = ink('#a02a30'); g.fillRect(-4.1, 13.1, 8.2, 1.8); g.fillStyle = ink('#e0404a'); g.fillRect(-4.1, 13.25, 8.2, 1.5); g.fillStyle = ink('#f08080', 'print'); for (const x of [-2.6, -0.6, 1.4, 3.0]) ell(g, x, 14, 0.4, 0.25); }, 9, 16, 'coldVs');
  return { layers: [L(Kd, V.kDx, -0.55), L(Ht, V.kDx, -0.42), L(Ly, V.lDx, -0.6), L(M, V.mDx, -0.45), L(Vs, V.mDx, -0.35)], h: 18.8 };
}

// ---------- воздух ----------
// как в учебнике: круговорот кислорода и углекислого газа, проветривание и нос-фильтр. Слои: Tr дерево → Lg табличка O₂ / CO₂ → Kd ребёнок (грудь дышит) → Wf окно → Ws створка (открывается) → M лупа: волоски в носу ловят пыль
// пути общие с pc-world.js: дерево отдаёт кислород (голубой), ребёнок выдыхает углекислый газ (серый) обратно дереву; открыли окно — заходит свежий воздух
export const AIRP = {
  tDx: -11.0, kDx: -4.6, wDx: 3.6, mDx: 12.8, chest: [0, 5.6], hinge: [2.1, 9.0],
  o2: [[[-4.6, 12.6], [-3.0, 13.4], [-1.0, 12.8], [-0.25, 11.9]], [[-4.0, 11.4], [-2.6, 12.2], [-1.0, 12.0], [-0.25, 11.85]]],
  co2: [[[0.2, 11.4], [-1.2, 10.4], [-3.2, 10.0], [-4.8, 10.6]], [[0.2, 11.3], [-1.0, 9.6], [-3.0, 9.2], [-5.0, 9.8]]],
  fresh: [[[4.4, 9.4], [1.6, 9.2], [-3.4, 10.4], [-8.0, 11.6]], [[4.4, 8.4], [1.6, 8.6], [-3.6, 9.6], [-8.0, 10.8]]],
  nose: [[[-3.6, 12.4], [-1.0, 13.4], [1.2, 14.6], [3.6, 15.4]], [[-3.6, 13.6], [-1.2, 14.4], [1.0, 15.4], [3.4, 16.6]]],
};
function airPg() {
  const V = AIRP;
  const Tr = piece((g, ink) => {                                                                                 // дерево
    g.fillStyle = ink('#6a4a2a'); fillPoly(g, [[-0.55, 0], [0.55, 0], [0.4, 7.0], [-0.4, 7.0]]); fillPoly(g, tubePoly([[0, 6.0], [1.4, 7.6]], 0.3)); fillPoly(g, tubePoly([[0, 5.4], [-1.3, 7.0]], 0.3));
    g.fillStyle = ink('#2a7a3a'); for (const [x, y, r] of [[0, 10.2, 2.6], [-1.9, 9.0, 1.8], [1.9, 9.0, 1.8], [-1.2, 11.8, 1.7], [1.3, 11.7, 1.8], [0, 12.6, 1.6]]) circ(g, x, y, r + 0.12);
    g.fillStyle = ink('#4aa04a'); for (const [x, y, r] of [[0, 10.2, 2.6], [-1.9, 9.0, 1.8], [1.9, 9.0, 1.8], [-1.2, 11.8, 1.7], [1.3, 11.7, 1.8], [0, 12.6, 1.6]]) circ(g, x, y, r);
    g.fillStyle = ink('#6ac06a', 'print'); for (const [x, y] of [[-1.4, 11.0], [0.8, 12.4], [1.6, 9.6], [-0.6, 9.0], [-2.2, 9.4], [0.2, 10.8]]) { g.save(); g.translate(x, y); g.rotate(0.6); ell(g, 0, 0, 0.42, 0.2); g.restore(); }
  }, 7.6, 14.6, 'airTr');
  const Lg = piece((g, ink) => {                                                                                 // легенда
    stalk(g, ink, '#7a5a3a', 0.6, 1.6, 0);
    g.fillStyle = ink('#c9b48a'); g.beginPath(); g.roundRect(-1.9, 1.5, 3.8, 1.9, 0.3); g.fill(); g.fillStyle = ink('#fbf4e2'); g.beginPath(); g.roundRect(-1.78, 1.62, 3.56, 1.66, 0.25); g.fill();
    g.fillStyle = ink('#4aa8f0', 'print'); circ(g, -1.25, 2.85, 0.22); g.fillStyle = ink('#8a8a8a', 'print'); circ(g, -1.25, 2.1, 0.22);
    for (const [y, s] of [[2.7, 'O₂'], [1.95, 'CO₂']]) { g.save(); g.translate(-0.85, y); g.scale(1, -1); g.font = '900 0.5px Rubik, sans-serif'; g.textAlign = 'left'; g.fillStyle = ink('#3a3a3a', 'print'); g.fillText(s, 0, 0); g.restore(); }
  }, 4.2, 3.6, 'airLg');
  const Kd = piece((g, ink) => {                                                                                 // ребёнок
    g.fillStyle = ink('#3a3a5a'); for (const s of [-1, 1]) { fillPoly(g, tubePoly([[s * 0.55, 4.2], [s * 0.6, 0.5]], 0.85, 0.75)); ell(g, s * 0.7, 0.35, 0.55, 0.25); }
    g.fillStyle = ink('#e0a020'); g.beginPath(); g.roundRect(-1.4, 3.9, 2.8, 4.6, 0.7); g.fill();
    g.fillStyle = ink(C.skin); for (const s of [-1, 1]) fillPoly(g, tubePoly([[s * 1.3, 8.2], [s * 1.9, 6.0], [s * 2.0, 4.3]], 0.6, 0.5)); fillPoly(g, tubePoly([[0, 8.3], [0, 9.6]], 0.7));
    g.fillStyle = ink(C.skinD); circ(g, 0, 10.9, 1.45); g.fillStyle = ink(C.skin); circ(g, 0, 10.9, 1.35);
    g.fillStyle = ink(C.hair); fillPoly(g, [...arcPts(0, 11.0, 1.4, 0.2, Math.PI - 0.2, 14)]);
    g.fillStyle = ink(C.ink, 'print'); for (const s of [-1, 1]) circ(g, s * 0.45, 10.95, 0.1); g.fillStyle = ink(C.skinD, 'print'); ell(g, -0.05, 10.5, 0.18, 0.22); g.fillStyle = ink('#c86a6a', 'print'); ell(g, 0, 10.05, 0.25, 0.12);
    g.fillStyle = ink('#f6c8c0', 'print'); for (const s of [-1, 1]) ell(g, s * 0.6, 6.7, 0.5, 0.9);              // лёгкие
  }, 4.6, 12.6, 'airKd');
  const Wf = piece((g, ink) => {                                                                                 // окно
    stalk(g, ink, '#8a6a4a', 0.9, 5.4, 0);
    g.fillStyle = ink('#8a6a4a'); g.fillRect(-2.4, 5.3, 4.8, 7.6); g.fillStyle = ink('#bfe4fa'); g.fillRect(-2.15, 5.55, 4.3, 7.1);
    g.fillStyle = ink('#ffffff', 'print'); for (const [x, y] of [[-1.2, 11.4], [0.6, 10.6], [1.2, 12.0]]) { ell(g, x, y, 0.55, 0.25); ell(g, x + 0.35, y + 0.15, 0.35, 0.2); }
    g.fillStyle = ink('#4aa04a', 'print'); fillPoly(g, [[-2.15, 5.55], [2.15, 5.55], [2.15, 6.6], [0.6, 7.2], [-0.8, 6.5], [-2.15, 7.0]]);
    g.fillStyle = ink('#8a6a4a'); g.fillRect(-0.12, 5.4, 0.24, 7.4); g.fillRect(-2.3, 9.0, 4.6, 0.22);
  }, 5.2, 13.2, 'airWf');
  const Ws = piece((g, ink) => { g.fillStyle = ink('#a07a4a'); g.fillRect(0.05, 5.5, 2.15, 7.2); g.fillStyle = ink('#e6f4fc'); g.fillRect(0.25, 5.7, 1.75, 6.8); g.fillStyle = ink('#ffffff', 'print'); fillPoly(g, tubePoly([[0.6, 7.0], [1.4, 9.8]], 0.12)); g.fillStyle = ink('#5a4a3a', 'print'); circ(g, 0.45, 9.1, 0.12); }, 5.2, 13.2, 'airWs');
  const M = piece((g, ink) => {                                                                                  // лупа: нос-фильтр
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f6d0c0'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#fbe8e0', 'print'); fillPoly(g, [[-4.0, 12.2], [4.0, 15.0], [4.0, 17.0], [-4.0, 13.8]]);
    g.fillStyle = ink('#c8e0a0', 'print'); fillPoly(g, tubePoly([[-4.0, 12.2], [4.0, 15.0]], 0.18)); fillPoly(g, tubePoly([[-4.0, 13.8], [4.0, 17.0]], 0.18));   // слизь
    g.fillStyle = ink('#6a4a3a', 'print'); for (let i = 0; i < 9; i++) { const x = -3.4 + i * 0.8, y = 12.4 + (x + 4) * 0.35; fillPoly(g, tubePoly([[x, y], [x + 0.25, y + 0.9]], 0.05, 0.02)); const y2 = 13.6 + (x + 4) * 0.4; fillPoly(g, tubePoly([[x, y2], [x + 0.25, y2 - 0.85]], 0.05, 0.02)); }   // волоски
    g.fillStyle = ink('#7a7a7a', 'print'); for (const [x, y] of [[-2.6, 12.9], [-0.6, 13.8], [1.6, 14.5], [-1.4, 14.2], [2.4, 16.0]]) circ(g, x, y, 0.12);   // пойманная пыль
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('нос — фильтр', 'nose filter'), '#7a3a2a');
  }, 10, 18.8, 'airM');
  return { layers: [L(Tr, V.tDx, -0.7), L(Lg, -7.8, -0.4), L(Kd, V.kDx, -0.5), L(Wf, V.wDx, -0.7), L(Ws, V.wDx, -0.6), L(M, V.mDx, -0.45)], h: 18.8 };
}

// ---------- шум ----------
// как в учебнике: шкала громкости в децибелах и волосковые клетки уха. Слои: Sc шкала децибел с картинками → Lv столбик громкости → Kd ребёнок в наушниках → Fn/Fw лицо спокойное и морщится → Rl/Rr звуковые дуги у наушников → M лупа: волосковые клетки → Hb0–2 пучки волосков (качаются от звука) → Wr красное кольцо «слишком громко»
export const NOIS = {
  sDx: -9.4, kDx: -1.6, mDx: 9.8, bar: [-2.1, 3.0], h120: 8.0, head: [0, 10.9], cups: [[-1.5, 10.9], [1.5, 10.9]], hb: [-2.3, 0, 2.3], hbY: 13.0, ring: [0, 14],
};
function noisePg() {
  const V = NOIS, yDb = (d) => 3.0 + d * V.h120 / 120;
  const Sc = piece((g, ink) => {                                                                                 // шкала децибел
    stalk(g, ink, '#7a5a3a', 0.9, 2.6, 0);
    tag(g, ink, 0, 1.4, T('децибелы', 'decibels'), '#4a2a7a');
    g.fillStyle = ink('#c9b48a'); g.beginPath(); g.roundRect(-3.3, 2.4, 6.6, 9.4, 0.35); g.fill(); g.fillStyle = ink('#fbf4e2'); g.beginPath(); g.roundRect(-3.15, 2.55, 6.3, 9.1, 0.3); g.fill();
    for (const [a, b, c] of [[0, 60, '#7ac87a'], [60, 85, '#f2c84a'], [85, 120, '#e0503a']]) { g.fillStyle = ink(c, 'print'); g.fillRect(-2.6, yDb(a), 1.0, yDb(b) - yDb(a)); }
    g.fillStyle = ink('#5a4a3a', 'print'); for (let d = 0; d <= 120; d += 10) g.fillRect(-1.6, yDb(d) - 0.03, d % 30 ? 0.2 : 0.4, 0.06);
    const txt = (x, y, s, px, c, al) => { g.save(); g.translate(x, y); g.scale(1, -1); g.font = `900 ${px}px Rubik, sans-serif`; g.textAlign = al || 'left'; g.fillStyle = ink(c, 'print'); g.fillText(s, 0, 0); g.restore(); };
    for (const d of [0, 30, 60, 90, 120]) txt(-1.1, yDb(d) - 0.15, String(d), 0.42, '#4a3a2a');
    g.fillStyle = ink('#e8908a', 'print'); ell(g, 1.3, yDb(30), 0.42, 0.2); g.fillStyle = ink('#b05a5a', 'print'); ell(g, 1.3, yDb(30), 0.3, 0.07); txt(2.2, yDb(30) - 0.13, T('ш-ш', 'shh'), 0.36, '#6a5a8a', 'center');   // шёпот
    for (const [x, y, c] of [[1.0, yDb(60) + 0.15, '#6aa0e0'], [2.1, yDb(60) - 0.2, '#e0a040']]) { g.fillStyle = ink(c, 'print'); ell(g, x, y, 0.55, 0.36); fillPoly(g, [[x - 0.2, y - 0.25], [x - 0.45, y - 0.6], [x + 0.05, y - 0.3]]); g.fillStyle = ink('#ffffff', 'print'); for (const k of [-0.2, 0, 0.2]) circ(g, x + k, y, 0.06); }   // разговор
    const hy = yDb(105); g.fillStyle = ink('#3a3a3a', 'print'); g.fillRect(0.5, hy + 0.55, 2.0, 0.22); g.fillStyle = ink('#e0a020', 'print'); g.fillRect(1.15, hy - 0.4, 0.7, 1.0); g.fillStyle = ink('#7a7a7a', 'print'); fillPoly(g, [[1.38, hy - 0.4], [1.62, hy - 0.4], [1.5, hy - 1.0]]);   // отбойный молоток
    g.fillStyle = ink('#e0503a', 'print'); for (const s of [-1, 1]) fillPoly(g, tubePoly(arcPts(1.5, hy - 0.1, 0.95, s > 0 ? -0.7 : Math.PI - 0.7, s > 0 ? 0.7 : Math.PI + 0.7, 6), 0.07));
  }, 8.8, 12.0, 'noiseSc');
  const Lv = piece((g, ink) => { g.fillStyle = ink('#4a2a8a'); g.fillRect(-2.45, 3.0, 0.7, V.h120); }, 8.8, 12.0, 'noiseLv');
  const Kd = piece((g, ink) => {                                                                                 // ребёнок в наушниках
    g.fillStyle = ink('#3a4a6a'); for (const s of [-1, 1]) { fillPoly(g, tubePoly([[s * 0.55, 4.2], [s * 0.6, 0.5]], 0.85, 0.75)); ell(g, s * 0.7, 0.35, 0.55, 0.25); }
    g.fillStyle = ink('#3aa070'); g.beginPath(); g.roundRect(-1.4, 3.9, 2.8, 4.6, 0.7); g.fill();
    g.fillStyle = ink(C.skin); for (const s of [-1, 1]) fillPoly(g, tubePoly([[s * 1.3, 8.2], [s * 1.9, 6.0], [s * 2.0, 4.3]], 0.6, 0.5)); fillPoly(g, tubePoly([[0, 8.3], [0, 9.6]], 0.7));
    g.fillStyle = ink(C.skinD); circ(g, ...V.head, 1.45); g.fillStyle = ink(C.hair); fillPoly(g, [...arcPts(0, 11.0, 1.42, 0.15, Math.PI - 0.15, 14)]);
    g.fillStyle = ink('#2a2a3a'); fillPoly(g, tubePoly(arcPts(0, 10.9, 1.75, 0.2, Math.PI - 0.2, 18), 0.26)); for (const [x, y] of V.cups) ell(g, x, y, 0.42, 0.7);   // наушники
    g.fillStyle = ink('#e04a6a', 'print'); for (const [x, y] of V.cups) ell(g, x, y, 0.26, 0.5);
  }, 5.2, 13.0, 'noiseKd');
  const face = (wince) => piece((g, ink) => {
    g.fillStyle = ink(C.skin); circ(g, 0, 10.85, 1.08);
    g.fillStyle = ink(C.ink, 'print');
    if (!wince) { for (const s of [-1, 1]) circ(g, s * 0.4, 11.0, 0.1); fillPoly(g, tubePoly(quad([-0.35, 10.4], [0, 10.15], [0.35, 10.4], 6), 0.07)); }
    else { for (const s of [-1, 1]) fillPoly(g, tubePoly([[s * 0.6, 11.15], [s * 0.3, 11.0], [s * 0.6, 10.85]], 0.07)); fillPoly(g, tubePoly(Array.from({ length: 7 }, (_, i) => [-0.4 + i * 0.133, 10.3 + (i % 2 ? 0.08 : -0.08)]), 0.06)); for (const s of [-1, 1]) fillPoly(g, tubePoly([[s * 0.65, 11.45], [s * 0.25, 11.35]], 0.06)); }
    g.fillStyle = ink('#f29a9a', 'print'); for (const s of [-1, 1]) ell(g, s * 0.62, 10.6, 0.18, 0.1);
  }, 5.2, 13.0, wince ? 'noiseFw' : 'noiseFn');
  const ring = (s) => piece((g, ink) => { g.fillStyle = ink('#c070ff'); const [x, y] = V.cups[s > 0 ? 1 : 0]; for (const r of [0.85, 1.45]) fillPoly(g, tubePoly(arcPts(x, y, r, s > 0 ? -0.8 : Math.PI - 0.8, s > 0 ? 0.8 : Math.PI + 0.8, 8), 0.15)); g.fillRect(s > 0 ? x + 0.6 : x - 1.5, y - 0.07, 0.9, 0.14); }, 6.4, 13.0, s > 0 ? 'noiseRr' : 'noiseRl');
  const M = piece((g, ink) => {                                                                                  // лупа: волосковые клетки
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f4e4f0'); circ(g, ...V.ring, 4.2);
    g.fillStyle = ink('#d8b0d8', 'print'); g.fillRect(-4.0, 9.8, 8.0, 1.2); g.fillStyle = ink('#e8c0a0', 'print'); for (const x of V.hb) { g.beginPath(); g.roundRect(x - 0.85, 10.6, 1.7, 2.5, 0.6); g.fill(); } g.fillStyle = ink('#a070c8', 'print'); for (const x of V.hb) circ(g, x, 11.5, 0.38);
    g.fillStyle = ink('#f6c84a', 'print'); for (const x of [-3.5, -1.15, 1.15, 3.5]) fillPoly(g, tubePoly([[x, 10.4], [x, 11.6]], 0.12));   // нерв
    g.fillStyle = ink('#c8d8f0', 'print'); g.fillRect(-4.0, 15.4, 8.0, 0.55);   // покровная мембрана
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(...V.ring, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('волоски уха', 'ear hair cells'), '#7a3a2a');
  }, 14, 18.8, 'noiseM');
  const Hb = (x) => piece((g, ink) => { g.fillStyle = ink('#8a4a8a'); g.fillRect(x - 0.55, V.hbY - 0.1, 1.1, 0.25); for (const [dx, h] of [[-0.4, 0.8], [0, 1.25], [0.4, 1.7]]) fillPoly(g, tubePoly([[x + dx, V.hbY], [x + dx, V.hbY + h]], 0.13, 0.09)); }, 6.4, 16, 'noiseHb' + x);
  const Wr = piece((g, ink) => { g.fillStyle = ink('#e0302a'); fillPoly(g, tubePoly(arcPts(...V.ring, 4.55, -Math.PI / 2 + 0.25, Math.PI * 1.5 - 0.25, 40) , 0.3)); g.beginPath(); g.roundRect(3.0, 17.0, 1.4, 1.4, 0.3); g.fill(); g.save(); g.translate(3.7, 17.25); g.scale(1, -1); g.font = '900 1.1px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#ffffff', 'print'); g.fillText('!', 0, 0); g.restore(); }, 10.2, 18.8, 'noiseWr');
  return { layers: [L(Sc, V.sDx, -0.7), L(Lv, V.sDx, -0.62), L(Kd, V.kDx, -0.55), L(face(false), V.kDx, -0.48), L(face(true), V.kDx, -0.47), L(ring(-1), V.kDx, -0.5), L(ring(1), V.kDx, -0.5), L(M, V.mDx, -0.5), ...V.hb.map((x) => L(Hb(x), V.mDx, -0.44)), L(Wr, V.mDx, -0.4)], h: 18.8 };
}


// ---------- лицо для 3D: emo joy | sad | angry | fear ----------
const polyAtS = (P, u) => { let L = 0; const d = []; for (let i = 1; i < P.length; i++) { d.push(Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); L += d[i - 1]; } let r = u * L; for (let i = 0; i < d.length; i++) { if (r <= d[i] || i === d.length - 1) { const k = Math.min(1, r / d[i]); return [P[i][0] + (P[i + 1][0] - P[i][0]) * k, P[i][1] + (P[i + 1][1] - P[i][1]) * k]; } r -= d[i]; } };
const arcPts = (cx, cy, r, a0, a1, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
function face3(g, ink, cx, cy, r, emo, skin = C.skin, hair = C.hair) {
  g.fillStyle = ink(skin); circ(g, cx, cy, r);
  g.fillStyle = ink(hair); fillPoly(g, [...arcPts(cx, cy, r * 1.02, Math.PI * 0.1, Math.PI * 0.9), [cx - r * 0.7, cy + r * 0.45], [cx + r * 0.1, cy + r * 0.55], [cx + r * 0.6, cy + r * 0.62]]);
  g.fillStyle = ink(C.ink, 'print'); const ey = cy + r * 0.05, ex = r * 0.36, w = r * 0.08;
  for (const sd of [-1, 1]) { const X = cx + sd * ex;
    if (emo === 'joy') fillPoly(g, tubePoly(arcPts(X, ey - r * 0.08, r * 0.13, Math.PI * 0.15, Math.PI * 0.85, 8), w));
    else if (emo === 'fear') { g.fillStyle = ink('#ffffff', 'print'); circ(g, X, ey, r * 0.16); g.fillStyle = ink(C.ink, 'print'); circ(g, X, ey, r * 0.07); }
    else circ(g, X, ey, r * 0.08);
    const bt = emo === 'sad' || emo === 'fear' ? 0.1 : emo === 'angry' ? -0.1 : 0, by = ey + r * (emo === 'fear' ? 0.36 : 0.26);
    fillPoly(g, tubePoly([[X - sd * r * 0.15, by + bt * r], [X + sd * r * 0.15, by - bt * r * 0.3]], w)); }
  const my = cy - r * 0.42;
  if (emo === 'joy') { g.fillStyle = ink(C.mouth, 'print'); fillPoly(g, [[cx - r * 0.34, my + r * 0.06], [cx + r * 0.34, my + r * 0.06], ...arcPts(cx, my + r * 0.06, r * 0.34, 0, -Math.PI, 12)]); g.fillStyle = ink('#e8606e', 'print'); ell(g, cx - r * 0.56, cy - r * 0.2, r * 0.13, r * 0.08); ell(g, cx + r * 0.56, cy - r * 0.2, r * 0.13, r * 0.08); }
  else if (emo === 'sad') { fillPoly(g, tubePoly(arcPts(cx, my - r * 0.2, r * 0.26, Math.PI * 0.2, Math.PI * 0.8, 10), w)); g.fillStyle = ink(C.fluid, 'print'); ell(g, cx - ex, ey - r * 0.3, r * 0.07, r * 0.12); }
  else if (emo === 'angry') { g.fillStyle = ink('#ffffff', 'print'); g.fillRect(cx - r * 0.3, my - r * 0.04, r * 0.6, r * 0.16); g.fillStyle = ink(C.ink, 'print'); g.fillRect(cx - r * 0.3, my + r * 0.03, r * 0.6, r * 0.03); }
  else { fillPoly(g, tubePoly(Array.from({ length: 9 }, (_, i) => [cx - r * 0.28 + i * r * 0.07, my + Math.sin(i * Math.PI / 2) * r * 0.05]), w)); }
}
// ---------- эмоции ----------
// как в учебнике: пять главных эмоций на лице и где они рождаются. Слои: Br мозг сбоку, глубоко внутри — миндалина → Bd доска с подписями → E0–E4 лица: радость, грусть, злость, страх, удивление → M лупа: миндалина
// пути общие с pc-world.js: от миндалины к лицам бегут искорки, лица по очереди «загораются»
export const EMO = {
  bDx: -9.6, dDx: 2.0, mDx: 13.0, fc: [[-3.0, 12.6], [0, 12.6], [3.0, 12.6], [-1.5, 9.0], [1.5, 9.0]], r: 1.25, amy: [0.6, 9.3],
  sig: [[0.6, 9.3], [2.2, 10.4], [4.6, 11.0], [7.0, 11.0]], nn: [[[-2.4, 14.6], [-0.6, 15.4], [1.0, 14.2], [2.4, 15.2]], [[-2.2, 12.6], [-0.4, 13.2], [1.4, 12.4], [2.6, 13.2]]],
};
function emoFace(g, ink, x, y, r, k) {                                                                           // лицо: 0 радость, 1 грусть, 2 злость, 3 страх, 4 удивление
  const skin = k === 2 ? '#f0a890' : k === 3 ? '#f4dcc8' : C.skin;
  g.fillStyle = ink(C.skinD); circ(g, x, y, r + 0.1); g.fillStyle = ink(skin); circ(g, x, y, r);
  g.fillStyle = ink(C.hair, 'print'); fillPoly(g, [...arcPts(x, y + 0.05 * r, r * 0.98, 0.35, Math.PI - 0.35, 12)]);
  const ex = r * 0.36, ey = y + r * 0.08, wide = k >= 3, br = (s) => { const i = x + s * r * 0.12, o = x + s * r * 0.58, yb = ey + r * 0.3;
    return k === 0 ? quad([i, yb], [(i + o) / 2, yb + r * 0.1], [o, yb], 5) : k === 1 ? [[i, yb + r * 0.12], [o, yb - r * 0.06]] : k === 2 ? [[i, yb - r * 0.12], [o, yb + r * 0.1]] : k === 3 ? [[i, yb + r * 0.16], [o, yb + r * 0.02]] : quad([i, yb + r * 0.16], [(i + o) / 2, yb + r * 0.3], [o, yb + r * 0.16], 5); };
  for (const s of [-1, 1]) { if (wide) { g.fillStyle = ink('#ffffff', 'print'); ell(g, x + s * ex, ey, r * 0.17, r * 0.2); }
    g.fillStyle = ink('#3a2a1a', 'print'); circ(g, x + s * ex, ey, r * (wide ? 0.08 : 0.1)); fillPoly(g, tubePoly(br(s), r * 0.06)); }
  g.fillStyle = ink('#a0403a', 'print'); const my = y - r * 0.45;
  if (k === 0) { fillPoly(g, [...arcPts(x, my + r * 0.2, r * 0.42, Math.PI + 0.35, 2 * Math.PI - 0.35, 10)]); g.fillStyle = ink('#f29a9a', 'print'); for (const s of [-1, 1]) ell(g, x + s * r * 0.58, y - r * 0.18, r * 0.16, r * 0.1); }
  else if (k === 1) { fillPoly(g, tubePoly(arcPts(x, my - r * 0.25, r * 0.35, 0.5, Math.PI - 0.5, 10), r * 0.06)); g.fillStyle = ink('#7ac0ee', 'print'); fillPoly(g, [[x + ex, ey - r * 0.25], [x + ex - r * 0.08, ey - r * 0.42], [x + ex + r * 0.08, ey - r * 0.42]]); circ(g, x + ex, ey - r * 0.44, r * 0.08); }
  else if (k === 2) { fillPoly(g, tubePoly([[x - r * 0.3, my], [x, my + r * 0.05], [x + r * 0.3, my]], r * 0.08)); }
  else if (k === 3) { ell(g, x, my, r * 0.22, r * 0.14); }
  else { ell(g, x, my - r * 0.05, r * 0.16, r * 0.22); }
}
function emotions() {
  const V = EMO, labs = [T('радость', 'joy'), T('грусть', 'sadness'), T('злость', 'anger'), T('страх', 'fear'), T('удивление', 'surprise')];
  const Br = piece((g, ink) => {                                                                                 // мозг сбоку
    stalk(g, ink, '#b08aa0', 0.7, 7.6, 0.4);
    const cer = blob(0, 10.4, 3.2, 2.3, 0.07, 6);
    g.fillStyle = ink('#a8607a'); fillPoly(g, cer.map(([a, b]) => [a * 1.04, 10.4 + (b - 10.4) * 1.05])); ell(g, -1.8, 8.4, 1.15, 0.75); fillPoly(g, tubePoly([[0.2, 8.6], [0.4, 7.4]], 0.85));
    g.fillStyle = ink('#f2b8c8'); fillPoly(g, cer); g.fillStyle = ink('#e8a0b8'); ell(g, -1.8, 8.4, 1.02, 0.62); fillPoly(g, tubePoly([[0.2, 8.6], [0.4, 7.5]], 0.7));   // большой мозг, мозжечок, ствол
    g.fillStyle = ink('#d07a98', 'print'); for (const P of [[[-2.4, 11.6], [-1.6, 12.2], [-0.6, 11.4]], [[-0.4, 12.4], [0.6, 11.6], [1.6, 12.3]], [[-2.6, 10.2], [-1.6, 10.8], [-0.8, 10.0]], [[1.2, 10.6], [2.2, 11.2], [2.8, 10.4]], [[-1.0, 9.4], [0.0, 10.0], [1.2, 9.8]]]) fillPoly(g, tubePoly(quad(...P, 8), 0.07));   // извилины
    g.fillStyle = ink('#c86a88', 'print'); for (const a of [-0.5, 0, 0.5]) fillPoly(g, tubePoly([[-1.9, 8.4], [-1.9 + Math.cos(a) * 0.8, 8.4 + Math.sin(a) * 0.45]], 0.05));
    g.fillStyle = ink('#f28a2a', 'print'); ell(g, ...V.amy, 0.42, 0.28); g.fillStyle = ink('#ffd08a', 'print'); ell(g, V.amy[0] - 0.1, V.amy[1] + 0.08, 0.16, 0.1);   // миндалина
  }, 7.6, 13.2, 'emoBr');
  const Bd = piece((g, ink) => {                                                                                 // доска
    stalk(g, ink, '#8a6a4a', 0.9, 7.0, 0);
    g.fillStyle = ink('#c9b48a'); g.beginPath(); g.roundRect(-4.8, 6.9, 9.6, 8.0, 0.5); g.fill(); g.fillStyle = ink('#fbf4e2'); g.beginPath(); g.roundRect(-4.65, 7.05, 9.3, 7.7, 0.4); g.fill();
    V.fc.forEach(([x, y], i) => { g.save(); g.translate(x, y - V.r - 0.45); g.scale(1, -1); g.font = '900 0.44px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#5a3a24', 'print'); g.fillText(labs[i], 0, 0); g.restore(); });
  }, 10, 15.2, 'emoBd');
  const E = V.fc.map(([x, y], i) => piece((g, ink) => emoFace(g, ink, x, y, V.r, i), 10, 15.2, 'emoE' + i));
  const M = piece((g, ink) => {                                                                                  // лупа: миндалина
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#fbe6ee'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#f28a2a', 'print'); fillPoly(g, blob(0, 14, 3.0, 2.1, 0.08, 5)); g.fillStyle = ink('#f6b060', 'print'); fillPoly(g, blob(0, 14, 2.75, 1.88, 0.08, 5));
    g.fillStyle = ink('#c05a10', 'print'); for (const [x, y] of [[-1.8, 14.6], [-0.6, 15.4], [0.9, 14.9], [2.0, 13.8], [-1.4, 13.0], [0.3, 12.8], [1.4, 12.6], [-0.2, 14.1]]) { circ(g, x, y, 0.22); for (const a of [0.4, 2.2, 4.0]) fillPoly(g, tubePoly([[x, y], [x + Math.cos(a) * 0.5, y + Math.sin(a) * 0.4]], 0.05)); }   // нейроны
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('миндалина', 'amygdala'), '#7a3a2a');
  }, 10, 18.8, 'emoM');
  return { layers: [L(Br, V.bDx, -0.6), L(Bd, V.dDx, -0.75), ...E.map((e) => L(e, V.dDx, -0.6)), L(M, V.mDx, -0.45)], h: 18.8 };
}

// ---------- страх ----------
// как в учебнике: реакция «бей или беги». Слои: Sh тень-чудище на стене → Ry свет лампы → Hg вешалка с курткой и торшер → Kd испуганный ребёнок: мозг с миндалиной, надпочечники, лёгкие → Ht сердце → M лупа: глаз → Pp зрачок (расширяется от страха)
// пути общие с pc-world.js: глаз → миндалина → надпочечники → адреналин к сердцу → сердце гонит кровь к мышцам. Включили свет — чудище оказалось курткой, всё успокаивается
export const FEAR0 = {
  hDx: -8.4, kDx: 1.0, mDx: 12.0, lamp: [3.0, 11.2], heart: [-0.35, 8.9], pupil: [0, 14],
  sig: [[0.5, 12.25], [0.35, 12.6], [0.15, 11.2], [0.4, 8.0], [0.75, 7.4]], adr: [[0.75, 7.4], [0.3, 8.3], [-0.35, 8.9]],
  mus: [[[-0.35, 8.9], [1.6, 9.8], [2.3, 7.6], [2.6, 5.4]], [[-0.35, 8.9], [0.5, 6.2], [0.75, 4.2], [0.85, 1.2]]],
};
function fear() {
  const V = FEAR0;
  const Sh = piece((g, ink) => {                                                                                 // тень-чудище
    const P = [[-2.6, 0.2], [-2.9, 4.0], [-3.6, 6.4], [-4.2, 8.6], [-3.4, 8.0], [-3.3, 9.4], [-2.6, 8.4], [-2.2, 10.6], [-1.2, 11.6], [0, 12.0], [1.2, 11.6], [2.2, 10.6], [2.6, 8.4], [3.3, 9.4], [3.4, 8.0], [4.2, 8.6], [3.6, 6.4], [2.9, 4.0], [2.6, 0.2]];
    g.fillStyle = ink('#2a2440'); fillPoly(g, P); g.fillStyle = ink('#3a3258'); fillPoly(g, P.map(([x, y]) => [x * 0.92, 0.2 + (y - 0.2) * 0.95]));
    g.fillStyle = ink('#ffd23a', 'print'); for (const s of [-1, 1]) ell(g, s * 0.7, 9.9, 0.34, 0.2); g.fillStyle = ink('#2a2440', 'print'); for (const s of [-1, 1]) circ(g, s * 0.7, 9.9, 0.08);
    g.fillStyle = ink('#f6f2e0', 'print'); for (let i = 0; i < 5; i++) fillPoly(g, [[-1.0 + i * 0.5, 8.6], [-0.75 + i * 0.5, 8.0], [-0.5 + i * 0.5, 8.6]]);   // зубы
  }, 9, 12.4, 'fearSh');
  const Ry = piece((g, ink) => { g.fillStyle = ink('#fff2a8'); fillPoly(g, [[2.4, 11.0], [3.4, 11.0], [3.8, 0.3], [-4.6, 0.3]]); g.fillStyle = ink('#fff8d0', 'print'); fillPoly(g, [[2.6, 10.8], [3.2, 10.8], [2.0, 0.5], [-2.0, 0.5]]); }, 9.6, 11.6, 'fearRy');
  const Hg = piece((g, ink) => {                                                                                 // вешалка с курткой и торшер
    g.fillStyle = ink('#6a4a2a'); g.fillRect(-0.18, 0, 0.36, 9.6); fillPoly(g, [[-1.2, 0], [1.2, 0], [0.3, 0.5], [-0.3, 0.5]]); fillPoly(g, tubePoly([[0, 9.4], [0.5, 9.8], [0.9, 9.5]], 0.12));
    g.fillStyle = ink('#3a5a9a'); fillPoly(g, [[-0.4, 9.2], [0.4, 9.2], [1.6, 8.4], [1.9, 4.6], [1.2, 4.4], [1.1, 7.2], [0.9, 4.2], [-0.9, 4.2], [-1.1, 7.2], [-1.2, 4.4], [-1.9, 4.6], [-1.6, 8.4]]);   // куртка
    g.fillStyle = ink('#5a7aba', 'print'); fillPoly(g, [[-0.4, 9.2], [0, 8.2], [0.4, 9.2]]); for (const y of [7.6, 6.6, 5.6]) circ(g, 0, y, 0.09); fillPoly(g, tubePoly([[0, 8.2], [0, 4.3]], 0.04));
    g.fillStyle = ink('#6a4a2a'); g.fillRect(-1.2, 0, 5.0, 0.28);   // общая подставка
    g.fillStyle = ink('#4a4a4a'); g.fillRect(2.85, 0, 0.3, 11.05); fillPoly(g, [[2.2, 0], [3.8, 0], [3.3, 0.35], [2.7, 0.35]]);   // торшер
    g.fillStyle = ink('#d8a040'); fillPoly(g, [[2.2, 10.9], [3.8, 10.9], [3.4, 12.0], [2.6, 12.0]]); g.fillStyle = ink('#ffe080', 'print'); fillPoly(g, [[2.45, 10.95], [3.55, 10.95], [3.3, 11.5], [2.7, 11.5]]);
  }, 8.4, 12.4, 'fearHg');
  const Kd = piece((g, ink) => {                                                                                 // испуганный ребёнок
    const body = (d) => { circ(g, 0, 12.2, 1.55 + d); g.fillRect(-0.45 - d, 10.4, 0.9 + 2 * d, 0.6); g.beginPath(); g.roundRect(-1.7 - d, 5.3 - d, 3.4 + 2 * d, 5.3 + 2 * d, 0.8); g.fill(); for (const s of [-1, 1]) { fillPoly(g, tubePoly([[s * 1.5, 10.2], [s * 2.4, 7.6], [s * 2.65, 5.3]], 0.8 + 2 * d, 0.65 + 2 * d)); fillPoly(g, tubePoly([[s * 0.75, 5.6], [s * 0.85, 0.5]], 1.1 + 2 * d, 0.9 + 2 * d)); ell(g, s * 0.95, 0.4, 0.62 + d, 0.26 + d); } };
    g.fillStyle = ink('#b8a898'); body(0.12); g.fillStyle = ink('#f4e6dc'); body(0);
    g.fillStyle = ink('#f2b8c8', 'print'); ell(g, 0, 12.85, 1.15, 0.62); g.fillStyle = ink('#f28a2a', 'print'); ell(g, 0.35, 12.55, 0.22, 0.14);   // мозг и миндалина
    for (const s of [-1, 1]) { g.fillStyle = ink('#ffffff', 'print'); ell(g, s * 0.5, 12.1, 0.3, 0.26); g.fillStyle = ink('#2a1a1a', 'print'); circ(g, s * 0.5, 12.1, 0.14); g.fillStyle = ink('#6a4a3a', 'print'); fillPoly(g, tubePoly([[s * 0.25, 12.55], [s * 0.75, 12.42]], 0.06)); }   // широко раскрытые глаза
    g.fillStyle = ink('#a0403a', 'print'); ell(g, 0, 11.35, 0.22, 0.28);
    g.fillStyle = ink('#f6c8d0', 'print'); for (const s of [-1, 1]) ell(g, s * 0.85, 9.3, 0.6, 0.95);                 // лёгкие
    g.fillStyle = ink('#a8404a', 'print'); for (const s of [-1, 1]) ell(g, s * 0.75, 6.85, 0.3, 0.45); g.fillStyle = ink('#f2c23a', 'print'); for (const s of [-1, 1]) fillPoly(g, [[s * 0.5, 7.25], [s * 0.75, 7.7], [s * 1.0, 7.25]]);   // почки и надпочечники
    g.fillStyle = ink('#c9b8a8', 'print'); fillPoly(g, tubePoly([[0, 11.0], [0, 6.0]], 0.08));
  }, 6.6, 13.9, 'fearKd');
  const Ht = piece((g, ink) => { const [x, y] = V.heart; g.fillStyle = ink(C.heartD); circ(g, x - 0.28, y + 0.1, 0.38); circ(g, x + 0.28, y + 0.1, 0.38); fillPoly(g, [[x - 0.64, y], [x + 0.64, y], [x, y - 0.75]]);
    g.fillStyle = ink(C.heart); circ(g, x - 0.28, y + 0.1, 0.3); circ(g, x + 0.28, y + 0.1, 0.3); fillPoly(g, [[x - 0.55, y + 0.02], [x + 0.55, y + 0.02], [x, y - 0.65]]); }, 6.6, 13.9, 'fearHt');
  const M = piece((g, ink) => {                                                                                  // лупа: глаз
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink(C.skin); circ(g, 0, 14, 4.2);
    const eye = [...bez([-3.4, 14], [-1.6, 16.4], [1.6, 16.4], [3.4, 14], 14), ...bez([3.4, 14], [1.6, 11.6], [-1.6, 11.6], [-3.4, 14], 14).slice(1)];
    g.fillStyle = ink('#ffffff', 'print'); fillPoly(g, eye); g.fillStyle = ink('#5a3a2a', 'print'); fillPoly(g, tubePoly(eye.slice(0, 15), 0.12));
    g.fillStyle = ink('#4a8a5a', 'print'); circ(g, 0, 14, 1.65); g.fillStyle = ink('#6aaa7a', 'print'); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; fillPoly(g, tubePoly([[Math.cos(a) * 0.9, 14 + Math.sin(a) * 0.9], [Math.cos(a) * 1.55, 14 + Math.sin(a) * 1.55]], 0.05)); }   // радужка
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('зрачок', 'pupil'), '#7a3a2a');
  }, 10, 18.8, 'fearM');
  const Pp = piece((g, ink) => { g.fillStyle = ink('#1a1a1a'); circ(g, ...V.pupil, 0.85); g.fillStyle = ink('#ffffff', 'print'); circ(g, 0.3, 14.3, 0.18); }, 4, 16, 'fearPp');
  return { layers: [L(Sh, V.hDx, -0.95), L(Ry, V.hDx, -0.8), L(Hg, V.hDx, -0.6), L(Kd, V.kDx, -0.55), L(Ht, V.kDx, -0.45), L(M, V.mDx, -0.45), L(Pp, V.mDx, -0.3)], h: 18.8 };
}

// ---------- злость ----------
// как в учебнике: «термометр злости» и как её остудить. Слои: Th термометр с зонами → Hg столбик → Fa сердитое лицо → Fc спокойное лицо → Fs кулаки → Bd круг дыхания «вдох — выдох» → Bl шар дыхания
// пути общие с pc-world.js: злость поднимается — лицо краснеет, кулаки сжимаются, из ушей пар; потом медленное дыхание — шар надувается и сдувается, столбик опускается, лицо спокойное
export const ANG = { tDx: -11.4, fDx: -4.4, bDx: 5.6, face: [0, 9.2], base: [0, 2.0], ball: [0, 11.2], fist: [[-3.5, 6.1], [3.5, 6.1]],
  steam: [[[-2.7, 9.6], [-3.4, 11.4], [-3.0, 13.0]], [[2.7, 9.6], [3.4, 11.4], [3.0, 13.0]]], puff: [[[0.4, 7.9], [1.8, 8.4], [3.0, 8.0]]] };
function anger() {
  const V = ANG;
  const Th = piece((g, ink) => {                                                                                 // термометр злости
    g.fillStyle = ink('#8a8a9a'); g.beginPath(); g.roundRect(-0.75, 1.6, 1.5, 12.0, 0.75); g.fill(); circ(g, 0, 2.0, 1.15);
    g.fillStyle = ink('#f6f6fa'); g.beginPath(); g.roundRect(-0.6, 1.7, 1.2, 11.75, 0.6); g.fill(); circ(g, 0, 2.0, 1.0);
    const Z = [['#5aba6a', 3.0, 5.5], ['#f2d040', 5.5, 8.0], ['#f29a3a', 8.0, 10.5], ['#e0403a', 10.5, 13.0]];
    for (const [c, a, b] of Z) { g.fillStyle = ink(c); g.beginPath(); g.roundRect(-1.9, a + 0.05, 1.0, b - a - 0.1, 0.2); g.fill(); }   // зоны
    g.fillStyle = ink('#8a8a9a'); g.fillRect(-1.0, 3.0, 0.3, 10.0); g.fillRect(-0.95, 0, 0.3, 1.6); fillPoly(g, [[-1.8, 0], [1.2, 0], [0.4, 0.4], [-1.0, 0.4]]);
    Z.forEach(([c, a, b], i) => { const y = (a + b) / 2, x = 1.75; g.fillStyle = ink(c); circ(g, x, y, 0.62); g.fillStyle = ink('#3a2a1a', 'print'); for (const s of [-1, 1]) circ(g, x + s * 0.2, y + 0.12, 0.06);
      fillPoly(g, tubePoly(i === 0 ? quad([x - 0.25, y - 0.12], [x, y - 0.3], [x + 0.25, y - 0.12], 5) : i === 1 ? [[x - 0.22, y - 0.2], [x + 0.22, y - 0.2]] : quad([x - 0.25, y - 0.3], [x, y - 0.12], [x + 0.25, y - 0.3], 5), 0.05));
      if (i === 3) for (const s of [-1, 1]) fillPoly(g, tubePoly([[x + s * 0.08, y + 0.28], [x + s * 0.34, y + 0.38]], 0.05)); });
    g.fillStyle = ink('#8a8a9a'); g.fillRect(0.7, 3.0, 0.5, 10.0);
  }, 5.0, 13.8, 'angTh');
  const Hg = piece((g, ink) => { g.fillStyle = ink('#e0403a'); g.beginPath(); g.roundRect(-0.28, 2.0, 0.56, 10.8, 0.28); g.fill(); circ(g, 0, 2.0, 0.78); }, 3, 13.8, 'angHg');
  const face = (angry) => piece((g, ink) => {                                                                    // лицо
    stalk(g, ink, C.skinD, 1.0, 6.7, 0);
    const [x, y] = V.face, r = 2.6, sk = angry ? '#f07a6a' : C.skin, skD = angry ? '#c0504a' : C.skinD;
    g.fillStyle = ink(skD); circ(g, x, y, r + 0.12); for (const s of [-1, 1]) ell(g, x + s * r, y, 0.45, 0.65); g.fillStyle = ink(sk); circ(g, x, y, r); for (const s of [-1, 1]) ell(g, x + s * r, y, 0.33, 0.52);
    g.fillStyle = ink(C.hair, 'print'); fillPoly(g, [...arcPts(x, y + 0.1, r * 0.98, 0.35, Math.PI - 0.35, 14)]);
    g.fillStyle = ink('#3a2a1a', 'print');
    if (angry) { for (const s of [-1, 1]) { fillPoly(g, tubePoly([[x + s * 0.25, y + 0.55], [x + s * 1.45, y + 1.0]], 0.2)); circ(g, x + s * 0.85, y + 0.1, 0.2); }
      g.fillStyle = ink('#ffffff', 'print'); g.beginPath(); g.roundRect(x - 0.95, y - 1.45, 1.9, 0.62, 0.2); g.fill(); g.fillStyle = ink('#a0403a', 'print'); for (const xx of [-0.48, 0, 0.48]) fillPoly(g, tubePoly([[x + xx, y - 1.45], [x + xx, y - 0.83]], 0.04)); fillPoly(g, tubePoly([[x - 0.95, y - 1.14], [x + 0.95, y - 1.14]], 0.04)); }   // зубы сжаты
    else { for (const s of [-1, 1]) { fillPoly(g, tubePoly(quad([x + s * 1.2, y + 0.15], [x + s * 0.85, y - 0.05], [x + s * 0.5, y + 0.15], 6), 0.08)); fillPoly(g, tubePoly(quad([x + s * 1.3, y + 0.8], [x + s * 0.9, y + 0.95], [x + s * 0.45, y + 0.85], 6), 0.08)); }
      g.fillStyle = ink('#a0403a', 'print'); ell(g, x, y - 1.1, 0.32, 0.26); g.fillStyle = ink('#f2a0a0', 'print'); for (const s of [-1, 1]) ell(g, x + s * 1.5, y - 0.55, 0.35, 0.2); }   // глаза прикрыты, выдох «у-у»
  }, 7.0, 12.4, angry ? 'angFa' : 'angFc');
  const Fa = face(true), Fc = face(false);
  const Fs = piece((g, ink) => {                                                                                 // кулаки
    for (const s of [-1, 1]) { const [x, y] = V.fist[s < 0 ? 0 : 1];
      g.fillStyle = ink(C.skinD); fillPoly(g, tubePoly([[s * 2.0, 2.6], [x, y - 0.6]], 0.8, 0.7)); g.beginPath(); g.roundRect(x - 0.72, y - 0.7, 1.44, 1.4, 0.4); g.fill();
      g.fillStyle = ink(C.skin); fillPoly(g, tubePoly([[s * 2.0, 2.6], [x, y - 0.6]], 0.66, 0.56)); g.beginPath(); g.roundRect(x - 0.6, y - 0.58, 1.2, 1.16, 0.34); g.fill();
      g.fillStyle = ink(C.skinD, 'print'); for (const yy of [-0.2, 0.15, 0.48]) fillPoly(g, tubePoly([[x - 0.55, y + yy], [x + 0.1, y + yy]], 0.04)); fillPoly(g, tubePoly(quad([x + 0.1, y - 0.5], [x + 0.55, y - 0.1], [x + 0.2, y + 0.3], 6), 0.05)); }
    g.fillStyle = ink('#e0503a'); g.beginPath(); g.roundRect(-2.6, 0, 5.2, 3.0, 0.8); g.fill();
  }, 9.0, 7.4, 'angFs');
  const Bd = piece((g, ink) => {                                                                                 // круг дыхания
    stalk(g, ink, '#5a8ab0', 0.9, 7.6, 0);
    tag(g, ink, 0, 6.6, T('вдох — выдох', 'in — out'), '#2a5a8a');
    g.fillStyle = ink('#5a8ab0'); circ(g, ...V.ball, 3.7); g.fillStyle = ink('#eef6fc'); circ(g, ...V.ball, 3.5);
    g.fillStyle = ink('#bcdcf0', 'print'); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; fillPoly(g, tubePoly([[Math.cos(a) * 3.05, 11.2 + Math.sin(a) * 3.05], [Math.cos(a) * 3.35, 11.2 + Math.sin(a) * 3.35]], 0.06)); }
  }, 10.4, 15.2, 'angBd');
  const Bl = piece((g, ink) => { g.fillStyle = ink('#5aa0e0'); circ(g, ...V.ball, 2.9); g.fillStyle = ink('#9ad0f6'); circ(g, ...V.ball, 2.75); g.fillStyle = ink('#d8eefc', 'print'); ell(g, -0.9, 12.2, 0.7, 0.45); }, 7, 14.4, 'angBl');
  return { layers: [L(Th, V.tDx, -0.5), L(Hg, V.tDx, -0.4), L(Fa, V.fDx, -0.55), L(Fc, V.fDx, -0.56), L(Fs, V.fDx, -0.4), L(Bd, V.bDx, -0.6), L(Bl, V.bDx, -0.48)], h: 15.2 };
}

// ---------- смех ----------
// как в учебнике: смех заразителен. Слои: Bn скамейка → по два лица на каждого из трёх ребят: обычное и смеющееся (меняются) → M лупа: мышцы смеха на лице
// пути общие с pc-world.js: «ха-ха» волной переходит от одного к другому, и следующий тоже начинает смеяться; в лупе искорки эндорфинов
export const LGH = { dx: -5.0, xs: [-4.6, 0, 4.6], hy: [9.0, 9.6, 8.8], r: 1.8, mDx: 8.4, hair: ['#6a4020', '#e0a030', '#2a2a2a'],
  ha: [[[-2.4, 9.6], [-1.6, 10.6], [-0.9, 10.2]], [[2.2, 10.2], [3.0, 10.8], [3.7, 9.8]]], endo: [[-2.8, 16.4], [0, 17.3], [2.8, 16.4], [3.4, 13.2], [-3.4, 13.2], [-2.8, 16.4]] };
function laughFace(g, ink, x, y, r, on, hair) {
  g.fillStyle = ink(C.skinD); circ(g, x, y, r + 0.1); g.fillStyle = ink(C.skin); circ(g, x, y, r);
  g.fillStyle = ink(hair, 'print'); fillPoly(g, [...arcPts(x, y + 0.1 * r, r * 0.98, 0.3, Math.PI - 0.3, 14)]);
  g.fillStyle = ink('#3a2a1a', 'print');
  if (!on) { for (const s of [-1, 1]) circ(g, x + s * r * 0.36, y + r * 0.05, r * 0.08); fillPoly(g, tubePoly([[x - r * 0.22, y - r * 0.45], [x + r * 0.22, y - r * 0.45]], r * 0.05)); return; }
  for (const s of [-1, 1]) fillPoly(g, tubePoly(quad([x + s * r * 0.55, y], [x + s * r * 0.36, y + r * 0.18], [x + s * r * 0.17, y], 6), r * 0.06));   // глаза-дуги ^ ^
  g.fillStyle = ink('#8a2a2a', 'print'); fillPoly(g, [[x - r * 0.48, y - r * 0.25], [x + r * 0.48, y - r * 0.25], ...arcPts(x, y - r * 0.25, r * 0.48, 0, -Math.PI, 12)]);   // рот открыт
  g.fillStyle = ink('#ffffff', 'print'); g.fillRect(x - r * 0.38, y - r * 0.34, r * 0.76, r * 0.1); g.fillStyle = ink('#e86a7a', 'print'); ell(g, x, y - r * 0.6, r * 0.2, r * 0.1);
  g.fillStyle = ink('#f29a9a', 'print'); for (const s of [-1, 1]) ell(g, x + s * r * 0.62, y - r * 0.22, r * 0.16, r * 0.1);
  g.fillStyle = ink('#e0503a', 'print'); for (const [dx, dy, a] of [[-0.7, 1.35, 0.3], [0.75, 1.3, -0.3]]) { g.save(); g.translate(x + dx * r, y + dy * r); g.rotate(a); g.scale(1, -1); g.font = `900 ${0.42 * r}px Rubik, sans-serif`; g.textAlign = 'center'; g.fillText(T('ха', 'ha'), 0, 0); g.restore(); }
}
function laugh() {
  const V = LGH;
  const Bn = piece((g, ink) => {                                                                                 // скамейка
    g.fillStyle = ink('#7a4a2a'); for (const x of [-6.0, 6.0]) g.fillRect(x - 0.25, 0, 0.5, 3.4); g.beginPath(); g.roundRect(-6.8, 3.2, 13.6, 0.7, 0.25); g.fill();
    g.fillStyle = ink('#b07a4a'); g.beginPath(); g.roundRect(-6.7, 3.3, 13.4, 0.5, 0.2); g.fill();
  }, 14, 4.2, 'laughBn');
  const faces = [];
  V.xs.forEach((x, i) => { for (const on of [false, true]) faces.push(piece((g, ink) => {
    stalk(g, ink, '#a07a5a', 0.6, V.hy[i] - V.r + 0.2, x);
    g.fillStyle = ink(['#3aa070', '#e0503a', '#4a7ad0'][i]); g.beginPath(); g.roundRect(x - 1.3, 4.0, 2.6, V.hy[i] - V.r - 3.9, 0.6); g.fill();   // плечи и кофта
    laughFace(g, ink, x, V.hy[i], V.r, on, V.hair[i]);
  }, 14, 12.4, 'laughF' + i + (on ? 'on' : 'off'))); });
  const M = piece((g, ink) => {                                                                                  // лупа: мышцы смеха
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink(C.skin); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#d8605a', 'print'); for (const s of [-1, 1]) { fillPoly(g, tubePoly([[s * 3.0, 15.6], [s * 2.0, 14.0], [s * 1.25, 12.75]], 0.5, 0.28)); fillPoly(g, tubePoly([[s * 2.6, 13.9], [s * 1.25, 12.75]], 0.26, 0.16)); }   // большая и малая скуловые мышцы
    g.fillStyle = ink('#e8908a', 'print'); for (const s of [-1, 1]) fillPoly(g, tubePoly(arcPts(s * 1.3, 15.3, 0.95, 0, Math.PI * 2, 20), 0.18));   // круговые мышцы глаз
    g.fillStyle = ink('#3a2a1a', 'print'); for (const s of [-1, 1]) fillPoly(g, tubePoly(quad([s * 1.75, 15.3], [s * 1.3, 15.65], [s * 0.85, 15.3], 6), 0.09));
    g.fillStyle = ink('#8a2a2a', 'print'); fillPoly(g, [[-1.25, 12.9], [1.25, 12.9], ...arcPts(0, 12.9, 1.25, 0, -Math.PI, 14)]); g.fillStyle = ink('#ffffff', 'print'); g.fillRect(-1.0, 12.6, 2.0, 0.25);
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('мышцы смеха', 'laugh muscles'), '#7a3a2a');
  }, 11, 18.8, 'laughM');
  return { layers: [L(Bn, V.dx, -0.4), ...faces.map((f) => L(f, V.dx, -0.55)), L(M, V.mDx, -0.45)], h: 18.8 };
}


// ---------- пульс ----------
// как в учебнике: как нащупать пульс и как он меняется. Слои: Ht сердце на стойке → Ar предплечье ладонью вверх, под кожей лучевая артерия → Fg два пальца на запястье → Mo монитор: пульс в покое, на бегу и после → M лупа: артерия в разрезе → Aw стенка артерии (расширяется с каждым толчком)
// пути общие с pc-world.js: огонёк идёт по графику, сердце и артерия бьются в том же темпе; по артерии бегут толчки крови
export const PUL = (() => {
  const pts = [[0, 90], [0.18, 90], [0.3, 150], [0.55, 162], [0.66, 125], [0.84, 96], [1, 90]];
  const bpm = (u) => { for (let i = 1; i < pts.length; i++) if (u <= pts[i][0]) { const [a, p] = pts[i - 1], [b, q] = pts[i], k = (u - a) / (b - a), s = k * k * (3 - 2 * k); return p + (q - p) * s; } return 90; };
  const at = (u) => [-4.4 + 8.8 * u, 8.8 + (bpm(u) - 60) / 120 * 5.0];
  return { bpm, at, graph: Array.from({ length: 61 }, (_, i) => at(i / 60)), aDx: -7.4, oDx: 2.6, mDx: 12.8, heart: [-3.4, 11.0], artery: [[-4.0, 5.5], [-1.0, 5.6], [1.6, 5.72], [2.6, 5.75]], tip: [1.75, 5.5], wall: [0, 14] };
})();
function pulse() {
  const V = PUL;
  const Ht = piece((g, ink) => {                                                                                 // сердце
    stalk(g, ink, '#a04050', 0.6, 9.8, -3.4);
    const [x, y] = V.heart, hp = [...bez([x, y - 1.3], [x - 1.9, y - 0.1], [x - 1.5, y + 1.35], [x - 0.7, y + 1.2], 10), ...bez([x - 0.7, y + 1.2], [x - 0.15, y + 1.1], [x, y + 0.65], [x, y + 0.65], 4).slice(1), ...bez([x, y + 0.65], [x + 0.15, y + 1.2], [x + 1.5, y + 1.4], [x + 1.6, y + 0.45], 6).slice(1), ...bez([x + 1.6, y + 0.45], [x + 1.6, y - 0.3], [x + 0.65, y - 0.8], [x, y - 1.3], 8).slice(1)];
    g.fillStyle = ink(C.heartD); fillPoly(g, hp.map(([a, b]) => [x + (a - x) * 1.1, y + (b - y) * 1.1])); g.fillStyle = ink(C.heart); fillPoly(g, hp);
    g.fillStyle = ink(C.heartL, 'print'); ell(g, x - 0.7, y + 0.55, 0.28, 0.18);
  }, 10.4, 12.8, 'pulseHt');
  const Ar = piece((g, ink) => {                                                                                 // предплечье ладонью вверх
    stalk(g, ink, C.skinD, 0.9, 4.6, -2.0);
    const arm = [[-4.9, 5.1], [-1.0, 5.2], [2.6, 5.3]];
    g.fillStyle = ink('#5b8ad6'); fillPoly(g, tubePoly([[-5.2, 5.1], [-4.0, 5.1]], 1.75));
    g.fillStyle = ink(C.skinD); fillPoly(g, tubePoly(arm.slice(1), 1.4, 1.1)); fillPoly(g, tubePoly([[-4.0, 5.1], [-1.0, 5.2]], 1.6, 1.4)); ell(g, 3.4, 5.3, 0.95, 0.7);
    for (const [y, l] of [[5.85, 1.1], [5.45, 1.35], [5.05, 1.25], [4.7, 1.0]]) fillPoly(g, tubePoly([[3.9, y], [3.9 + l, y - 0.05]], 0.34, 0.28));
    g.fillStyle = ink(C.skin); fillPoly(g, tubePoly(arm.slice(1), 1.26, 0.98)); fillPoly(g, tubePoly([[-4.0, 5.1], [-1.0, 5.2]], 1.46, 1.28)); ell(g, 3.4, 5.3, 0.82, 0.58);
    for (const [y, l] of [[5.85, 1.1], [5.45, 1.35], [5.05, 1.25], [4.7, 1.0]]) fillPoly(g, tubePoly([[3.9, y], [3.9 + l, y - 0.05]], 0.22, 0.18));
    g.fillStyle = ink('#c84a4a', 'print'); fillPoly(g, tubePoly(V.artery, 0.16, 0.12));                                 // лучевая артерия
    g.fillStyle = ink(C.skinD, 'print'); for (const x of [2.45, 2.7]) fillPoly(g, tubePoly([[x, 4.75], [x, 5.8]], 0.03));   // складки на запястье
  }, 11, 7.2, 'pulseAr');
  const Fg = piece((g, ink) => {                                                                                 // рука: два пальца щупают пульс
    const F = [[[1.95, 7.5], [1.62, 6.6], [1.5, 5.85], [1.48, 5.45]], [[2.55, 7.35], [2.25, 6.45], [2.05, 5.85], [2.02, 5.45]]], TH = [[2.1, 8.55], [1.4, 8.2], [1.0, 7.6]];
    const hand = (d) => { g.save(); g.translate(2.75, 8.05); g.rotate(0.93); g.beginPath(); g.roundRect(-1.0 - d, -0.78 - d, 2.0 + 2 * d, 1.56 + 2 * d, 0.55); g.fill(); g.restore(); };
    g.fillStyle = ink('#b8662a'); fillPoly(g, tubePoly([[5.7, 11.3], [4.4, 9.9]], 1.55)); g.fillStyle = ink('#e08a3a'); fillPoly(g, tubePoly([[5.7, 11.3], [4.45, 9.95]], 1.38));   // рукав
    g.fillStyle = ink(C.skinD); fillPoly(g, tubePoly([[4.5, 10.0], [3.4, 8.85]], 1.2, 1.1)); hand(0.1); for (const P of F) fillPoly(g, tubePoly(P, 0.64, 0.54)); fillPoly(g, tubePoly(TH, 0.58, 0.48)); circ(g, 3.2, 7.2, 0.38); circ(g, 3.58, 7.5, 0.34);
    g.fillStyle = ink(C.skin); fillPoly(g, tubePoly([[4.5, 10.0], [3.4, 8.85]], 1.06, 0.98)); hand(0); for (const P of F) fillPoly(g, tubePoly(P, 0.52, 0.43)); fillPoly(g, tubePoly(TH, 0.46, 0.37)); circ(g, 3.2, 7.2, 0.27); circ(g, 3.58, 7.5, 0.24);   // ладонь, пальцы, поджатые безымянный и мизинец, большой палец
    g.fillStyle = ink(C.skinD, 'print'); for (const P of F) for (const k of [1, 2]) { const [x, y] = P[k]; fillPoly(g, tubePoly([[x - 0.22, y + 0.06], [x + 0.22, y - 0.06]], 0.04)); }   // складки на суставах
    for (const [x, y] of [[3.2, 7.2], [3.58, 7.5]]) fillPoly(g, tubePoly(quad([x - 0.2, y + 0.05], [x, y - 0.12], [x + 0.2, y + 0.05], 5), 0.035));
    g.fillStyle = ink('#f8dcd0', 'print'); for (const P of F) { const [x, y] = P[2]; ell(g, x + 0.12, y + 0.0, 0.13, 0.2); } ell(g, 1.1, 7.72, 0.13, 0.1);   // ногти
    g.fillStyle = ink(C.skinD, 'print'); for (const [x, y] of [[2.3, 8.35], [2.75, 8.05], [3.15, 7.75]]) circ(g, x, y, 0.05);   // костяшки
  }, 14, 12.6, 'pulseFg');
  const Mo = piece((g, ink) => {                                                                                 // монитор
    stalk(g, ink, '#5a5a6a', 0.9, 7.6, 0);
    g.fillStyle = ink('#4a4a5a'); g.beginPath(); g.roundRect(-5.2, 7.5, 10.4, 7.4, 0.5); g.fill(); g.fillStyle = ink('#1a2a2a'); g.beginPath(); g.roundRect(-4.95, 7.75, 9.9, 6.9, 0.35); g.fill();
    g.fillStyle = ink('#2a4a3a', 'print'); for (let k = 0; k <= 4; k++) fillPoly(g, tubePoly([[-4.5, 8.8 + k * 1.25], [4.5, 8.8 + k * 1.25]], 0.025));
    g.fillStyle = ink('#6af0a0', 'print'); fillPoly(g, tubePoly(V.graph, 0.09));
    const txt = (x, y, s, f, c) => { g.save(); g.translate(x, y); g.scale(1, -1); g.font = `900 ${f}px Rubik, sans-serif`; g.textAlign = 'center'; g.fillStyle = ink(c, 'print'); g.fillText(s, 0, 0); g.restore(); };
    txt(-3.0, 13.9, T('покой', 'rest'), 0.5, '#a0e8c0'); txt(0.4, 13.9, T('бег', 'run'), 0.5, '#ffb070'); txt(3.3, 13.9, T('отдых', 'recover'), 0.5, '#a0e8c0');
    txt(-4.55, 10.25, '90', 0.42, '#6af0a0'); txt(-4.55, 12.95, '160', 0.42, '#ff9a6a');
    g.fillStyle = ink('#ffb070', 'print'); const rx = 0.6, ry = 12.55; circ(g, rx + 0.15, ry + 0.75, 0.18);   // бегун
    for (const P of [[[rx + 0.1, ry + 0.55], [rx - 0.05, ry + 0.05]], [[rx - 0.05, ry + 0.05], [rx - 0.4, ry - 0.3]], [[rx - 0.05, ry + 0.05], [rx + 0.35, ry - 0.3]], [[rx + 0.05, ry + 0.45], [rx + 0.4, ry + 0.25]], [[rx + 0.05, ry + 0.45], [rx - 0.3, ry + 0.35]]]) fillPoly(g, tubePoly(P, 0.07));
  }, 10.8, 15.2, 'pulseMo');
  const M = piece((g, ink) => {                                                                                  // лупа: артерия в разрезе
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#f6d8c8'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#e8b8a0', 'print'); for (const [x, y] of [[-2.8, 16.6], [2.9, 16.4], [-3.0, 11.4], [3.0, 11.6]]) ell(g, x, y, 0.7, 0.45);
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('артерия', 'artery'), '#7a3a2a');
  }, 10, 18.8, 'pulseM');
  const Aw = piece((g, ink) => {                                                                                 // стенка артерии и кровь
    const [x, y] = V.wall; g.fillStyle = ink('#a03040'); circ(g, x, y, 2.4); g.fillStyle = ink('#e07080'); circ(g, x, y, 2.25);
    g.fillStyle = ink('#c84050', 'print'); circ(g, x, y, 1.6); g.fillStyle = ink('#e05060', 'print'); circ(g, x, y, 1.45);
    g.fillStyle = ink('#ff9aa0', 'print'); for (const [a, b] of [[-0.6, 0.4], [0.5, 0.6], [0.1, -0.6], [-0.5, -0.4], [0.7, -0.2]]) ell(g, x + a, y + b, 0.26, 0.15);
  }, 6, 16.6, 'pulseAw');
  return { layers: [L(Ht, V.aDx, -0.6), L(Ar, V.aDx, -0.45), L(Fg, V.aDx, -0.32), L(Mo, V.oDx, -0.7), L(M, V.mDx, -0.45), L(Aw, V.mDx, -0.3)], h: 18.8 };
}


// ---------- пот ----------
// как в учебнике: потовая железа в коже. Слои: Rn бегун → Bt бутылка «1 л в час» → Sk кожа в разрезе: клубок железы, проток, пора, сосуды → D1/D2 капли пота на порах (растут и испаряются) → M лупа: пот — вода и соль
// пути общие с pc-world.js: пот поднимается по протоку к поре; испаряясь, уносит тепло вверх
export const SWT = (() => {
  const coil = (cx, cy) => { const P = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 6; P.push([cx + Math.cos(a) * (0.75 - i * 0.004) + Math.sin(a * 0.5) * 0.25, cy + Math.sin(a) * 0.45 + i * 0.004]); } return P; };
  const duct = (x0, y0, x1) => Array.from({ length: 21 }, (_, i) => { const u = i / 20; return [x0 + (x1 - x0) * u + 0.18 * Math.sin(u * Math.PI * 5), y0 + (10.0 - y0) * u]; });
  const pores = [[-0.6, 10.0], [3.0, 10.0]];
  return { rDx: -11.2, bDx: -7.0, sDx: 0.8, mDx: 12.8, pores, coils: [coil(-1.3, 5.4), coil(2.5, 5.2)], ducts: [duct(-1.3, 5.9, -0.6), duct(2.5, 5.7, 3.0)],
    vap: pores.map(([x]) => [[x, 10.9], [x + 0.4, 12.2], [x - 0.1, 13.6]]), heat: [[[-3.6, 8.2], [-1.4, 9.2], [-0.6, 10.6], [-0.4, 12.8]], [[4.2, 8.4], [3.4, 9.3], [3.0, 10.6], [3.3, 12.8]]],
    drops: [[[0.2, 9.6], [-0.4, 8.4], [-0.9, 6.4]], [[0.6, 9.5], [1.3, 8.6], [1.8, 6.8]]], feet: [0.2, 0] };
})();
function sweat() {
  const V = SWT, BLUE = '#5aa0e0', BLUED = '#2a6ab0';
  const Rn = piece((g, ink) => {                                                                                 // бегун
    g.fillStyle = ink('#3a3a5a'); fillPoly(g, tubePoly([[0.2, 4.4], [1.2, 2.6], [1.0, 0.5]], 0.62, 0.5)); fillPoly(g, tubePoly([[0.0, 4.4], [-0.9, 2.8], [-2.0, 2.0]], 0.62, 0.5));   // ноги
    g.fillStyle = ink('#e0503a'); ell(g, 1.25, 0.3, 0.55, 0.26); ell(g, -2.2, 1.9, 0.5, 0.25);
    g.fillStyle = ink('#3aa070'); g.save(); g.translate(0.35, 5.9); g.rotate(-0.2); g.beginPath(); g.roundRect(-0.85, -1.6, 1.7, 3.0, 0.5); g.fill(); g.restore();   // футболка
    g.fillStyle = ink(C.skin); fillPoly(g, tubePoly([[0.9, 6.9], [1.8, 6.0], [2.3, 6.9]], 0.42, 0.36)); fillPoly(g, tubePoly([[-0.1, 6.8], [-1.0, 5.9], [-0.6, 5.0]], 0.42, 0.36));   // руки согнуты
    g.fillStyle = ink(C.skinD); fillPoly(g, tubePoly([[0.55, 6.9], [0.85, 7.9]], 0.62)); circ(g, 0.9, 8.3, 0.82); g.fillStyle = ink(C.skin); fillPoly(g, tubePoly([[0.55, 6.95], [0.85, 7.9]], 0.48)); circ(g, 0.9, 8.3, 0.72);
    g.fillStyle = ink(C.hair); fillPoly(g, [...arcPts(0.9, 8.35, 0.75, 0.3, Math.PI - 0.1, 12)]); g.fillStyle = ink('#e0503a', 'print'); fillPoly(g, tubePoly([[0.2, 8.55], [1.6, 8.75]], 0.16));   // повязка
    g.fillStyle = ink(C.ink, 'print'); circ(g, 1.25, 8.3, 0.07); fillPoly(g, tubePoly(quad([1.05, 7.95], [1.25, 7.85], [1.45, 7.95], 5), 0.04));
    g.fillStyle = ink(BLUE, 'print'); for (const [x, y] of [[0.3, 8.0], [1.55, 8.1]]) fillPoly(g, [[x, y + 0.25], [x - 0.12, y - 0.02], [x + 0.12, y - 0.02]]);
  }, 5.4, 9.4, 'sweatRn');
  const Bt = piece((g, ink) => {                                                                                 // бутылка
    g.fillStyle = ink('#2a6ab0'); g.beginPath(); g.roundRect(-0.95, 0, 1.9, 4.2, 0.45); g.fill(); fillPoly(g, [[-0.95, 4.0], [0.95, 4.0], [0.45, 4.9], [-0.45, 4.9]]); g.fillRect(-0.4, 4.85, 0.8, 0.55);
    g.fillStyle = ink('#cfe8f8'); g.beginPath(); g.roundRect(-0.82, 0.12, 1.64, 3.96, 0.38); g.fill(); g.fillStyle = ink('#7ac0ee', 'print'); g.fillRect(-0.82, 0.12, 1.64, 2.9);
    g.fillStyle = ink('#ffffff', 'print'); g.fillRect(-0.82, 1.1, 1.64, 0.9);
    g.save(); g.translate(0, 1.38); g.scale(1, -1); g.font = '900 0.46px Rubik, sans-serif'; g.textAlign = 'center'; g.fillStyle = ink('#2a6ab0', 'print'); g.fillText(T('1 л/час', '1 L/h'), 0, 0); g.restore();
  }, 2.4, 5.6, 'sweatBt');
  const Sk = piece((g, ink) => {                                                                                 // кожа в разрезе
    stalk(g, ink, '#b07860', 0.9, 3.1, 0);
    tag(g, ink, 0, 1.9, T('потовая железа', 'sweat gland'), '#7a3a2a');
    const top = Array.from({ length: 25 }, (_, i) => { const x = 4.8 - i * 0.4; return [x, 10.0 + 0.1 * Math.sin(x * 2.2)]; });
    g.fillStyle = ink('#c98a70'); fillPoly(g, [[-4.95, 2.9], [4.95, 2.9], [4.95, 10.1], ...top.map(([x, y]) => [x * 1.03, y + 0.12]), [-4.95, 10.1]]);
    g.fillStyle = ink('#f4c8b0'); fillPoly(g, [[-4.8, 3.05], [4.8, 3.05], ...top]);                                   // дерма
    g.fillStyle = ink('#f6e0a0', 'print'); g.fillRect(-4.8, 3.05, 9.6, 1.5); g.fillStyle = ink('#e8c870', 'print'); for (let i = 0; i < 9; i++) circ(g, -4.3 + i * 1.08, 3.8, 0.42);   // жир
    g.fillStyle = ink('#eca88a', 'print'); fillPoly(g, [...top, [-4.8, 9.3], [4.8, 9.3]]);                                // эпидермис
    g.fillStyle = ink('#d08a70', 'print'); fillPoly(g, tubePoly(top, 0.08));
    g.fillStyle = ink('#d84a4a', 'print'); fillPoly(g, tubePoly(Array.from({ length: 25 }, (_, i) => [-4.6 + i * 0.38, 8.4 + 0.25 * Math.sin(i * 0.9)]), 0.14));   // сосуды
    g.fillStyle = ink('#4a6ad0', 'print'); fillPoly(g, tubePoly(Array.from({ length: 25 }, (_, i) => [-4.6 + i * 0.38, 7.7 + 0.2 * Math.sin(i * 0.9 + 1.5)]), 0.1));
    for (let k = 0; k < 2; k++) { g.fillStyle = ink(BLUED, 'print'); fillPoly(g, tubePoly(V.coils[k], 0.24)); fillPoly(g, tubePoly(V.ducts[k], 0.2)); g.fillStyle = ink('#bfe2fa', 'print'); fillPoly(g, tubePoly(V.coils[k], 0.12)); fillPoly(g, tubePoly(V.ducts[k], 0.09)); }   // клубок и проток
    g.fillStyle = ink('#8a4a3a', 'print'); for (const [x, y] of V.pores) ell(g, x, y + 0.02, 0.18, 0.1);
  }, 13.0, 10.6, 'sweatSk');
  const drop = (k) => piece((g, ink) => { const [x, y] = V.pores[k]; const P = [...bez([x, y + 0.95], [x - 0.15, y + 0.6], [x - 0.42, y + 0.35], [x - 0.38, y + 0.15], 6), ...arcPts(x, y + 0.18, 0.38, Math.PI, 2 * Math.PI, 8), ...bez([x + 0.38, y + 0.15], [x + 0.42, y + 0.35], [x + 0.15, y + 0.6], [x, y + 0.95], 6)];
    g.fillStyle = ink(BLUED); fillPoly(g, P.map(([a, b]) => [x + (a - x) * 1.15, y + (b - y) * 1.1])); g.fillStyle = ink('#9ad0f6'); fillPoly(g, P); g.fillStyle = ink('#ffffff', 'print'); ell(g, x - 0.12, y + 0.35, 0.08, 0.12);
  }, 11.2, 11.4, 'sweatD' + k);
  const D = [drop(0), drop(1)];
  const M = piece((g, ink) => {                                                                                  // лупа: вода и соль
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#d6ecf8'); circ(g, 0, 14, 4.2);
    for (const [x, y, a] of [[-2.4, 15.8, 0.3], [-0.6, 16.9, -0.5], [1.6, 16.2, 0.8], [2.8, 14.2, -0.2], [-2.9, 13.2, 1.2], [-1.2, 11.6, -0.8], [1.0, 11.4, 0.4], [0.2, 14.4, 2.0]]) { g.fillStyle = ink('#e0504a', 'print'); circ(g, x, y, 0.34); g.fillStyle = ink('#ffffff', 'print'); for (const s of [-1, 1]) circ(g, x + Math.cos(a + s * 0.95 - Math.PI / 2) * 0.4, y + Math.sin(a + s * 0.95 - Math.PI / 2) * 0.4, 0.2); }   // молекулы воды
    g.fillStyle = ink('#5aba6a', 'print'); for (const [x, y] of [[-1.3, 14.0], [1.4, 13.0]]) circ(g, x, y, 0.5); g.fillStyle = ink('#9a6ad0', 'print'); for (const [x, y] of [[-0.55, 14.3], [2.1, 13.3]]) circ(g, x, y, 0.32);   // соль: хлор и натрий
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('вода + соль', 'water + salt'), '#7a3a2a');
  }, 10, 18.8, 'sweatM');
  return { layers: [L(Rn, V.rDx, -0.45), L(Bt, V.bDx, -0.35), L(Sk, V.sDx, -0.7), ...D.map((d) => L(d, V.sDx, -0.6)), L(M, V.mDx, -0.45)], h: 18.8 };
}


// ---------- разминка ----------
// как в учебнике: разминка от головы до ног. Слои: Mt коврик с номерами → 1 повороты головы (тело + голова) → 2 круги руками (тело + две руки) → 3 наклоны (ноги + верх) → 4 приседания → M лупа: холодная и тёплая мышца → Mc/Mw волокна (тёплое тянется сильнее)
export const WRM = { Z: 1.6, xs: [-12.4, -7.6, -2.8, 1.8], mDx: 11.9, neck: [0, 5.0 * 1.6], sh: [[-0.75 * 1.6, 4.7 * 1.6], [0.75 * 1.6, 4.7 * 1.6]], hip: [0, 2.6 * 1.6], feet: [0, 0.3 * 1.6], fib: [[-3.0, 15.4], [-3.0, 12.4]] };
function warmup() {
  const V = WRM, SH = ['#e0503a', '#3aa070', '#4a7ad0', '#f2a020'];
  const legs = (g, ink, i) => { g.fillStyle = ink('#3a3a5a'); for (const s of [-1, 1]) { fillPoly(g, tubePoly([[s * 0.35, 2.7], [s * 0.45, 0.45]], 0.55, 0.48)); ell(g, s * 0.55, 0.38, 0.42, 0.2); } };
  const torso = (g, ink, i) => { g.fillStyle = ink(P2.shade(SH[i], -0.25)); g.beginPath(); g.roundRect(-0.85, 2.4, 1.7, 2.65, 0.45); g.fill(); g.fillStyle = ink(SH[i]); g.beginPath(); g.roundRect(-0.75, 2.5, 1.5, 2.45, 0.4); g.fill(); };
  const head = (g, ink) => { g.fillStyle = ink(C.skin); fillPoly(g, tubePoly([[0, 4.8], [0, 5.2]], 0.4)); g.fillStyle = ink(C.skinD); circ(g, 0, 5.65, 0.66); g.fillStyle = ink(C.skin); circ(g, 0, 5.65, 0.57);
    g.fillStyle = ink(C.hair); fillPoly(g, [...arcPts(0, 5.7, 0.6, 0.2, Math.PI - 0.2, 10)]); g.fillStyle = ink(C.ink, 'print'); for (const s of [-1, 1]) circ(g, s * 0.2, 5.62, 0.06); fillPoly(g, tubePoly(quad([-0.16, 5.38], [0, 5.3], [0.16, 5.38], 5), 0.035)); };
  const arm = (g, ink, P) => { g.fillStyle = ink(C.skinD); fillPoly(g, tubePoly(P, 0.4, 0.34)); circ(g, ...P[P.length - 1], 0.25); g.fillStyle = ink(C.skin); fillPoly(g, tubePoly(P, 0.3, 0.25)); circ(g, ...P[P.length - 1], 0.17); };
  const W = 4.4 * V.Z, H = 8.0 * V.Z, zp = (f) => (g, ink) => { g.scale(V.Z, V.Z); f(g, ink); };
  const Mt = piece((g, ink) => {                                                                                 // коврик
    g.fillStyle = ink('#6a8a5a'); g.beginPath(); g.roundRect(-9.9, 0, 19.8, 0.5, 0.2); g.fill(); g.fillStyle = ink('#8ab070'); g.beginPath(); g.roundRect(-9.8, 0.05, 19.6, 0.38, 0.16); g.fill();
    g.fillStyle = ink('#f6f2e0', 'print'); V.xs.forEach((x, i) => { g.save(); g.translate(x + 5.2 + 1.5, 0.12); g.scale(1, -1); g.font = '900 0.34px Rubik, sans-serif'; g.textAlign = 'center'; g.fillText(String(i + 1), 0, 0); g.restore(); });
  }, 20, 0.6, 'warmMt');
  const B1 = piece(zp((g, ink) => { legs(g, ink, 0); torso(g, ink, 0); for (const s of [-1, 1]) arm(g, ink, [[s * 0.75, 4.7], [s * 1.0, 3.6], [s * 1.05, 2.6]]); }), W, H, 'warmB1');
  const H1 = piece(zp((g, ink) => head(g, ink)), W, H, 'warmH1');
  const B2 = piece(zp((g, ink) => { legs(g, ink, 1); torso(g, ink, 1); head(g, ink); }), W, H, 'warmB2');
  const A2 = [-1, 1].map((s) => piece(zp((g, ink) => arm(g, ink, [[s * 0.75, 4.7], [s * 1.6, 4.75], [s * 2.3, 4.8]])), W + 1.6, H, 'warmA2' + (s < 0 ? 'l' : 'r')));
  const L3 = piece(zp((g, ink) => { legs(g, ink, 2); g.fillStyle = ink('#3a3a5a'); g.beginPath(); g.roundRect(-0.8, 2.3, 1.6, 0.6, 0.25); g.fill(); }), W, H, 'warmL3');
  const U3 = piece(zp((g, ink) => { torso(g, ink, 2); head(g, ink); for (const s of [-1, 1]) arm(g, ink, [[s * 0.7, 4.75], [s * 0.6, 5.8], [s * 0.35, 6.8]]); }), W, H, 'warmU3');
  const F4 = piece(zp((g, ink) => { legs(g, ink, 3); torso(g, ink, 3); head(g, ink); for (const s of [-1, 1]) arm(g, ink, [[s * 0.75, 4.65], [s * 1.0, 4.55], [s * 1.6, 4.5]]); }), W, H, 'warmF4');
  const M = piece((g, ink) => {                                                                                  // лупа: холодная и тёплая мышца
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#fbf4e2'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#5aa8e8', 'print'); const sx = 2.7, sy = 16.4; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; fillPoly(g, tubePoly([[sx - Math.cos(a) * 0.55, sy - Math.sin(a) * 0.55], [sx + Math.cos(a) * 0.55, sy + Math.sin(a) * 0.55]], 0.1)); }   // снежинка — холодная
    g.fillStyle = ink('#f2a020', 'print'); circ(g, 2.7, 11.4, 0.36); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; fillPoly(g, tubePoly([[2.7 + Math.cos(a) * 0.48, 11.4 + Math.sin(a) * 0.48], [2.7 + Math.cos(a) * 0.68, 11.4 + Math.sin(a) * 0.68]], 0.07)); }   // солнце — тёплая
    g.fillStyle = ink('#c9b48a', 'print'); fillPoly(g, tubePoly([[-3.3, 17.2], [-3.3, 10.8]], 0.3));                    // кость-опора слева
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('мышца', 'muscle'), '#7a3a2a');
  }, 10, 18.8, 'warmM');
  const fiber = (y, col, colD, name) => piece((g, ink) => { g.fillStyle = ink(colD); g.beginPath(); g.roundRect(-3.1, y - 0.62, 4.6, 1.24, 0.6); g.fill(); g.fillStyle = ink(col); g.beginPath(); g.roundRect(-3.0, y - 0.52, 4.4, 1.04, 0.5); g.fill();
    g.fillStyle = ink(P2.shade(col, 0.25), 'print'); for (let x = -2.7; x < 1.3; x += 0.32) fillPoly(g, tubePoly([[x, y - 0.4], [x, y + 0.4]], 0.06)); }, 10, 17.2, name);
  const Mc = fiber(V.fib[0][1], '#8aa8c8', '#5a7898', 'warmMc'), Mw = fiber(V.fib[1][1], '#e0605a', '#a83a3a', 'warmMw');
  const xs = V.xs;
  return { layers: [L(Mt, -5.2, -0.3), L(B1, xs[0], -0.5), L(H1, xs[0], -0.45), L(B2, xs[1], -0.5), ...A2.map((a) => L(a, xs[1], -0.45)), L(L3, xs[2], -0.5), L(U3, xs[2], -0.46), L(F4, xs[3], -0.5), L(M, V.mDx, -0.45), L(Mc, V.mDx, -0.32), L(Mw, V.mDx, -0.32)], h: 18.8 };
}


// ---------- ловкость ----------
// как в учебнике: как мы ловим мяч. Слои: M лупа: мозжечок, «древо жизни» → Kd ребёнок сбоку, в голове мозг и мозжечок → Ar рука с раскрытой ладонью (поднимается навстречу) → Bl мяч (летит по дуге)
// пути общие с pc-world.js: сигнал бежит глаз → затылок → мозжечок → шея → рука; белые точки — дуга, которую мозг предсказывает заранее
export const AGL = (() => {
  const C0 = [5.2, -3.0], R = 12.83, a0 = 60 * Math.PI / 180, a1 = 112 * Math.PI / 180, dx = -4.4;
  return { dx, mDx: -12.2, C0, a0, a1, ball: [C0[0] + R * Math.cos(a0), C0[1] + R * Math.sin(a0)], sh: [0.9, 7.6],
    pred: Array.from({ length: 21 }, (_, i) => { const a = a0 + (a1 - a0) * i / 20; return [C0[0] + R * Math.cos(a) - dx, C0[1] + R * Math.sin(a)]; }),
    sig: [[1.25, 9.7], [0.2, 10.15], [-0.8, 10.0], [-0.9, 9.25], [-0.35, 8.3], [0.9, 7.6], [2.6, 7.3], [4.0, 8.2], [4.5, 8.6]] };
})();
function agility() {
  const V = AGL;
  const M = piece((g, ink) => {                                                                                  // лупа: мозжечок
    stalk(g, ink, '#8a6a4a', 0.9, 9.6, 0);
    g.fillStyle = ink('#8a6a4a'); tube(g, [[0, 6.6], [0, 9.8]], 0.9);
    g.fillStyle = ink('#fbeef2'); circ(g, 0, 14, 4.2);
    g.fillStyle = ink('#b0608a', 'print'); ell(g, 0, 14.2, 3.4, 2.6); g.fillStyle = ink('#e8a0c0', 'print'); ell(g, 0, 14.2, 3.25, 2.45);
    g.fillStyle = ink('#c87aa0', 'print'); for (let i = 0; i < 9; i++) { const a = Math.PI * (0.1 + i * 0.1); fillPoly(g, tubePoly([[Math.cos(a) * 3.2, 14.2 + Math.sin(a) * 2.4], [Math.cos(a) * 1.5, 14.2 + Math.sin(a) * 1.1]], 0.05)); fillPoly(g, tubePoly([[Math.cos(a) * 3.2, 14.2 - Math.sin(a) * 2.4], [Math.cos(a) * 1.5, 14.2 - Math.sin(a) * 1.1]], 0.05)); }   // складочки
    g.fillStyle = ink('#fff4f8', 'print'); const tree = (x, y, a, l, d) => { if (d > 3) return; const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; fillPoly(g, tubePoly([[x, y], [x2, y2]], 0.28 - d * 0.06, 0.2 - d * 0.04)); tree(x2, y2, a - 0.5, l * 0.7, d + 1); tree(x2, y2, a + 0.5, l * 0.7, d + 1); };
    tree(-1.0, 13.0, 0.35, 1.3, 0); tree(-1.0, 13.0, -0.35, 1.2, 0); tree(-1.0, 13.0, 1.2, 1.0, 1); tree(-1.0, 13.0, -1.2, 0.9, 1);   // белое вещество — «древо жизни»
    g.fillStyle = ink('#5a3a24'); fillPoly(g, tubePoly(arcPts(0, 14, 4.3, 0, Math.PI * 2, 40), 0.5));
    tag(g, ink, 0, 8.6, T('мозжечок', 'cerebellum'), '#7a3a2a');
  }, 11, 18.8, 'agilM');
  const Kd = piece((g, ink) => {                                                                                 // ребёнок сбоку
    g.fillStyle = ink('#3a3a5a'); fillPoly(g, tubePoly([[-0.3, 3.4], [-0.6, 1.6], [-1.3, 0.3]], 0.75, 0.6)); fillPoly(g, tubePoly([[0.4, 3.4], [1.0, 1.7], [1.2, 0.3]], 0.75, 0.6));
    g.fillStyle = ink('#e0503a'); ell(g, -1.2, 0.25, 0.55, 0.25); ell(g, 1.5, 0.25, 0.55, 0.25);
    g.fillStyle = ink('#2a6a4a'); g.beginPath(); g.roundRect(-1.25, 3.0, 2.5, 5.0, 0.7); g.fill(); g.fillStyle = ink('#3aa070'); g.beginPath(); g.roundRect(-1.12, 3.12, 2.24, 4.76, 0.6); g.fill();
    g.fillStyle = ink(C.skin); fillPoly(g, tubePoly([[0, 7.7], [0.1, 8.5]], 0.8));
    g.fillStyle = ink(C.skinD); circ(g, 0.2, 9.65, 1.55); g.fillStyle = ink(C.skin); circ(g, 0.2, 9.65, 1.44); ell(g, 1.62, 9.4, 0.22, 0.28);   // голова и нос
    g.fillStyle = ink(C.hair, 'print'); fillPoly(g, [...arcPts(0.2, 9.7, 1.46, 0.6, Math.PI + 0.3, 14)]);
    g.fillStyle = ink('#f6c8d8', 'print'); ell(g, -0.05, 10.0, 1.1, 0.72); g.fillStyle = ink('#c87aa0', 'print'); for (const x of [-0.6, -0.05, 0.5]) fillPoly(g, tubePoly(quad([x - 0.2, 9.75], [x, 10.35], [x + 0.2, 9.8], 5), 0.04));   // большой мозг
    g.fillStyle = ink('#e070a8', 'print'); ell(g, -0.85, 9.22, 0.48, 0.32); g.fillStyle = ink('#fff0f6', 'print'); for (const a of [-0.4, 0, 0.4]) fillPoly(g, tubePoly([[-0.95, 9.2], [-0.95 + Math.cos(a) * 0.35, 9.2 + Math.sin(a) * 0.22]], 0.04));   // мозжечок
    g.fillStyle = ink('#ffffff', 'print'); ell(g, 1.22, 9.75, 0.26, 0.2); g.fillStyle = ink('#3a2a1a', 'print'); circ(g, 1.32, 9.75, 0.12);   // глаз смотрит на мяч
    g.fillStyle = ink('#d87878', 'print'); fillPoly(g, tubePoly(quad([1.15, 9.0], [1.3, 8.9], [1.45, 9.0], 5), 0.05));
  }, 5.6, 11.4, 'agilKd');
  const Ar = piece((g, ink) => {                                                                                 // рука ловит
    const P = [V.sh, [2.6, 7.3], [4.0, 8.2]], F = [[4.4, 8.3, -0.5], [4.6, 8.55, -0.15], [4.65, 8.85, 0.15], [4.55, 9.1, 0.45], [4.2, 9.1, 1.3]];
    g.fillStyle = ink('#2a6a4a'); fillPoly(g, tubePoly([V.sh, [1.8, 7.45]], 0.95)); g.fillStyle = ink('#3aa070'); fillPoly(g, tubePoly([V.sh, [1.75, 7.45]], 0.82));
    g.fillStyle = ink(C.skinD); fillPoly(g, tubePoly(P.slice(1), 0.62, 0.52)); fillPoly(g, tubePoly([[1.6, 7.45], [2.6, 7.3]], 0.66)); ell(g, 4.25, 8.6, 0.42, 0.5); for (const [x, y, a] of F) fillPoly(g, tubePoly([[x - 0.1, y], [x + Math.cos(a) * 0.55, y + Math.sin(a) * 0.55]], 0.24, 0.2));
    g.fillStyle = ink(C.skin); fillPoly(g, tubePoly(P.slice(1), 0.5, 0.42)); fillPoly(g, tubePoly([[1.6, 7.45], [2.6, 7.3]], 0.54)); ell(g, 4.25, 8.6, 0.32, 0.4); for (const [x, y, a] of F) fillPoly(g, tubePoly([[x - 0.1, y], [x + Math.cos(a) * 0.55, y + Math.sin(a) * 0.55]], 0.15, 0.12));
  }, 11.4, 11.4, 'agilAr');
  const Bl = piece((g, ink) => {                                                                                 // мяч
    const [x, y] = V.ball; g.fillStyle = ink('#a02a2a'); circ(g, x, y, 0.72); g.fillStyle = ink('#e0503a'); circ(g, x, y, 0.62);
    g.fillStyle = ink('#ffffff', 'print'); fillPoly(g, tubePoly(arcPts(x - 0.9, y, 0.85, -0.6, 0.6, 8), 0.06)); fillPoly(g, tubePoly(arcPts(x + 0.9, y, 0.85, Math.PI - 0.6, Math.PI + 0.6, 8), 0.06)); ell(g, x - 0.2, y + 0.28, 0.14, 0.09);
  }, 25, 9.2, 'agilBl');
  return { layers: [L(M, V.mDx, -0.45), L(Kd, V.dx, -0.55), L(Ar, V.dx, -0.45), L(Bl, 0, -0.35)], h: 18.8 };
}


const BUILD = { heart, lungs, brain, stomach, bones, muscles, eye, ear, tongue, skin, blood, germs, gut, teeth, nerves, liver, kidneys, joints, sleep, lymph, sneeze, spine, hormones, balance, tonsils, temp, voice, hair, nose, nails, cells, dna, growth, ages, bladder, pancreas, appendix, navel, water, vitamins, plate, energy, pulse, sweat, warmup, agility, emotions, fear, anger, laugh, sun: sunPg, cold: coldPg, air: airPg, noise: noisePg, bacteria, virus: virPg, mites, microscope, newborn, renew, aging, longlife, bigsmall, fastest, strongest, counts, tell, cut, burn, nosebleed, giraffe, octopus, elephant, eagle };
export const buildOrgan = (id) => BUILD[id]();
// для плоских органов на фигуре: те же вырезки без ножек
export const buildMini = (id) => { NOSTALK = true; try { return BUILD[id](); } finally { NOSTALK = false; } };
