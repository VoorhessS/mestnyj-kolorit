// Стиль «ван Гог» для papercraft: густые мазки-«червячки», завитки, кобальт + хром-жёлтый.
// Мазки печатаются слоями P.layer (у каждого — своя тень и светлая кромка: рельеф масляной краски на картоне).
import * as P2 from 'papercraft/lib/paperkit-2d.js';

export const VG = {
  cobalt: '#1f4fa8', ultra: '#273a8c', night: '#16245e', sky: '#6f9ad8', ice: '#cfe0f2',
  chrome: '#f2c230', lemon: '#f7df63', ochre: '#c98a2a', orange: '#e0782a', rust: '#b44a26',
  emerald: '#2f8a5a', viridian: '#1d5e52', cypress: '#183a32', olive: '#7d8f3a', sap: '#5a8a2e', mint: '#9cc48a',
  cream: '#f3e3b5', white: '#f8f1dc', umber: '#5a3a1e', violet: '#5b4a8c', lilac: '#8f7cc0', ink: '#1a2350',
};

// вариант кисти: ?brush=big|small (размер мазка), ?tone=bright|calm (насыщенность) — для сравнения
const Q = new URLSearchParams(location.search);
export const OPT = { size: { big: 1.6, small: 0.6, mid: 1 }[Q.get('brush')] || (Q.has('vgdemo') ? 1 : 0.6), tone: Q.get('tone') || '' };   // выбор друга: мелкие мазки

// поля направлений: угол мазка в точке (x, y)
export const flow = {
  swirl: (cx, cy, dir = 1) => (x, y) => Math.atan2(y - cy, x - cx) + dir * Math.PI / 2,
  swirls: (centres) => (x, y) => { let best = centres[0], d = 1e9; for (const c of centres) { const e = Math.hypot(x - c[0], y - c[1]) / (c[2] || 1); if (e < d) { d = e; best = c; } } return Math.atan2(y - best[1], x - best[0]) + (best[3] || 1) * Math.PI / 2; },
  flame: (k = 1) => (x, y) => Math.PI / 2 + 0.45 * Math.sin(y * 2.2 * k + x * 3) ,
  wave: (f = 1.2, a = 0.45) => (x, y) => a * Math.sin(x * f + y * 1.7),
  radial: (cx, cy) => (x, y) => Math.atan2(y - cy, x - cx),
  slope: (ang) => () => ang,
};

// мазки в прямоугольнике region (единицы фигурки) — цвета по слоям; relief: рельеф краски
export function strokes(P, { colors, flow: fl, len: len0 = 0.38, width: width0 = 0.1, density = 1, curl = 0.5, jitter = 0.45, region = null, inside = null, relief = true, depth = 0.3, alpha = 1 }) {
  const len = len0 * OPT.size, width = width0 * Math.sqrt(OPT.size);
  const b = region ? { x0: region.x0 ?? P.box.x0, x1: region.x1 ?? P.box.x1, y0: region.y0 ?? P.box.y0, y1: region.y1 ?? P.box.y1 } : P.box, r = P.r;
  const n = Math.round((b.x1 - b.x0) * (b.y1 - b.y0) / (len * width) * 0.85 * density);
  const by = colors.map(() => []);
  for (let i = 0; i < n; i++) {
    const x = b.x0 + r() * (b.x1 - b.x0), y = b.y0 + r() * (b.y1 - b.y0);
    if (inside && !inside(x, y)) continue;
    by[Math.floor(r() * colors.length)].push([x, y, fl(x, y) + (r() - 0.5) * jitter, len * (0.6 + r() * 0.8), (r() - 0.5) * curl]);
  }
  colors.forEach((c, k) => {
    const draw = (g) => {
      g.lineWidth = width; g.lineCap = 'round'; g.strokeStyle = c; g.beginPath();
      for (const [x, y, a, L, cu] of by[k]) { const dx = Math.cos(a) * L / 2, dy = Math.sin(a) * L / 2; g.moveTo(x - dx, y - dy); g.quadraticCurveTo(x - dy * cu * 2, y + dx * cu * 2, x + dx, y + dy); }
      g.stroke();
    };
    if (relief) P.layer(draw, c, { shadow: 0.55, lip: 0.9, shade: 0.35, depth, alpha }); else P.draw((g) => { g.globalAlpha = alpha; draw(g); });
  });
}

// тёмный контур, как кистью (ван Гог обводит формы синим)
export const outline = (P, color = VG.ink) => P.rim({ color, dark: color, width: 0.05, wobble: 0.6 });

// мазки на печатной земле (пиксели листа: X, Z из printGround)
export function groundStrokes({ g, X, Z, ppu, rnd }, { x0, x1, z0, z1, colors, flow: fl, len: len0 = 0.7, width: width0 = 0.2, density = 1, curl = 0.6, jitter = 0.4, inside = null, alpha = 1, shadow = true }) {
  const len = len0 * OPT.size, width = width0 * OPT.size;
  const n = Math.round((x1 - x0) * (z1 - z0) / (len * width) * 0.8 * density);
  const by = colors.map(() => []);
  for (let i = 0; i < n; i++) {
    const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0);
    if (inside && !inside(x, z)) continue;
    by[Math.floor(rnd() * colors.length)].push([x, z, fl(x, z) + (rnd() - 0.5) * jitter, len * (0.6 + rnd() * 0.8), (rnd() - 0.5) * curl]);
  }
  g.save(); g.lineCap = 'round';
  colors.forEach((c, k) => {
    const pass = (col, w, ox, oz, a) => {
      g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = w * ppu; g.beginPath();
      for (const [x, z, an, L, cu] of by[k]) { const dx = Math.cos(an) * L / 2, dz = Math.sin(an) * L / 2;
        g.moveTo(X(x - dx + ox), Z(z - dz + oz)); g.quadraticCurveTo(X(x - dz * cu * 2 + ox), Z(z + dx * cu * 2 + oz), X(x + dx + ox), Z(z + dz + oz)); }
      g.stroke();
    };
    if (shadow) pass(P2.shade(c, -0.45), width * 1.05, 0.04, 0.05, 0.35 * alpha);
    pass(c, width, 0, 0, alpha);
  });
  g.restore();
}

// «импасто» поверх ЛЮБОЙ готовой печати: мазки цвета того места, где лежат (светлее/темнее, изредка с синим или жёлтым
// отблеском), с тенью — так фермер, вороны и урожай из обычных деталей становятся «ван Гогом», не теряя рисунка
export function impasto(P, { len: len0 = 0.2, width: width0 = 0.055, density = 1.3, flow: fl = flow.wave(4, 0.7), vary = 0.16, accent = 0.1, shadow = true } = {}) {
  const g = P.g, W = g.canvas.width, Hh = g.canvas.height, b = P.box, k = W / b.w, r = P.r;
  const d = g.getImageData(0, 0, W, Hh).data;
  const len = len0 * OPT.size ** 0.7, width = width0 * OPT.size ** 0.5;
  const n = Math.round(b.w * b.h / (len * width) * 0.8 * density), out = [];
  const ACC = [[39, 70, 160], [242, 194, 48], [47, 138, 90]];
  for (let i = 0; i < n; i++) {
    const x = b.x0 + r() * b.w, y = b.y0 + r() * b.h, px = Math.min(W - 1, Math.floor((x - b.x0) * k)), py = Math.min(Hh - 1, Math.floor((b.y1 - y) * k)), o = (py * W + px) * 4;
    if (d[o + 3] < 128) continue;
    let R = d[o], G = d[o + 1], B = d[o + 2]; const f = 1 + (r() - 0.5) * 2 * vary;
    if (r() < accent) { const A = ACC[Math.floor(r() * 3)]; R = R * 0.7 + A[0] * 0.3; G = G * 0.7 + A[1] * 0.3; B = B * 0.7 + A[2] * 0.3; }
    out.push([x, y, fl(x, y) + (r() - 0.5) * 0.6, len * (0.6 + r() * 0.8), (r() - 0.5) * 0.7, `rgb(${Math.min(255, R * f) | 0},${Math.min(255, G * f) | 0},${Math.min(255, B * f) | 0})`]);
  }
  P.draw((gg) => {
    gg.lineCap = 'round';
    const line = ([x, y, a, L, cu], ox = 0, oy = 0) => { const dx = Math.cos(a) * L / 2, dy = Math.sin(a) * L / 2; gg.beginPath(); gg.moveTo(x - dx + ox, y - dy + oy); gg.quadraticCurveTo(x - dy * cu * 2 + ox, y + dx * cu * 2 + oy, x + dx + ox, y + dy + oy); gg.stroke(); };
    if (shadow) { gg.strokeStyle = 'rgba(20,24,70,0.28)'; gg.lineWidth = width * 1.1; for (const s of out) line(s, width * 0.35, -width * 0.45); }
    gg.lineWidth = width; for (const s of out) { gg.strokeStyle = s[5]; line(s); }
  });
}
