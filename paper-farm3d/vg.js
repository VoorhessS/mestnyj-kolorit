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
// стиль фермы: 'toon' — объёмный мультик (по умолчанию, выбор друга 03.12), 'paper' — бумажный ван Гог (скин);
// ?style=paper|toon в адресе важнее сохранённого; ?toon=N&m3d=1 — ручные пробы
const MAIN = /\/(index\.html)?$/.test(location.pathname);   // мультик по умолчанию — только у онлайн-фермы (старые страницы остаются бумажными)
const STYLE = (() => { const q = Q.get('style'); if (q === 'paper' || q === 'toon') return q; if (!MAIN) return 'paper'; try { return localStorage.getItem('farm-style') === 'paper' ? 'paper' : 'toon'; } catch { return 'toon'; } })();
const TOON = Q.has('toon') ? +Q.get('toon') : (STYLE === 'toon' ? 2 : 0), M3D = Q.has('m3d') ? Q.get('m3d') === '1' : STYLE === 'toon';
export const OPT = { size: { big: 1.6, small: 0.6, mid: 1 }[Q.get('brush')] || (Q.has('vgdemo') ? 1 : 0.6), tone: Q.get('tone') || '', toon: TOON, m3d: M3D, style: STYLE };   // выбор друга: мелкие мазки

// «мультик» (?toon=1|2|3): вместо мазков — плоские заливки ярких цветов и толстый контур.
// 1 — чистая заливка и тёмный контур; 2 — мягкая светотень и травинки; 3 — заливка с редкими крупными мазками;
// 4 — «с объёмом»: выпуклая светотень на каждой детали, светлая кромка среза, рельефные наклейки, борозды на грядках
if (OPT.toon) Object.assign(VG, OPT.m3d ? {   // объёмный стиль: спокойная тёплая «киношная» палитра
  cobalt: '#3a72b8', ultra: '#3e5aa8', night: '#2a3460', sky: '#9cc0e0', ice: '#dceaf4',
  chrome: '#eec04a', lemon: '#f0d878', ochre: '#d69a48', orange: '#e8823a', rust: '#c8503c',
  emerald: '#4f9a5e', viridian: '#3a7a62', cypress: '#36664a', olive: '#9aa84a', sap: '#79a84a', mint: '#a8cc88',
  cream: '#f0e4c2', white: '#f6f0e2', umber: '#7a5236', violet: '#6e5a9a', lilac: '#a898c8', ink: '#2e2a3a',
} : {
  cobalt: '#2f86e0', ultra: '#3a5fd0', night: '#24306e', sky: '#8ec6f5', ice: '#dff0ff',
  chrome: '#ffcf3a', lemon: '#ffe66a', ochre: '#e9a83c', orange: '#ff8a2a', rust: '#e0553a',
  emerald: '#3fb56a', viridian: '#2a8a6a', cypress: '#2a6a4a', olive: '#9cbf3a', sap: '#6cc43e', mint: '#b4e48a',
  cream: '#fff1c8', white: '#fffaf0', umber: '#8a5430', violet: '#7a5ab8', lilac: '#b49ae0', ink: '#2a2440',
});
const TOON_INK = '#2a2440';
const accents = (density) => density < 0.6;   // редкие крапинки (семена, блики, цветы) — точками, а не заливкой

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
export function strokes(P, o) {
  if (OPT.toon) return toonStrokes(P, o);
  return paintStrokes(P, o);
}
// мультик: область (region + inside) заливается первым цветом; крапинки — кружками; в варианте 3 сверху редкие мазки
function toonStrokes(P, o) {
  const { colors, region = null, inside = null, relief = true, density = 1, alpha = 1, width = 0.1 } = o;
  const b = region ? { x0: region.x0 ?? P.box.x0, x1: region.x1 ?? P.box.x1, y0: region.y0 ?? P.box.y0, y1: region.y1 ?? P.box.y1 } : P.box, r = P.r;
  if (accents(density)) {
    const n = Math.round((b.x1 - b.x0) * (b.y1 - b.y0) / (width * width * 9) * density * 0.5);
    P.draw((g) => { g.globalAlpha = alpha; for (let i = 0; i < n; i++) { const x = b.x0 + r() * (b.x1 - b.x0), y = b.y0 + r() * (b.y1 - b.y0); if (inside && !inside(x, y)) continue;
      g.fillStyle = colors[i % colors.length]; g.beginPath(); g.arc(x, y, width * 0.6, 0, 7); g.fill(); } });
    return;
  }
  const shape = (g) => {
    if (!inside) { g.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); return; }
    const st = Math.max(0.02, Math.min(b.x1 - b.x0, b.y1 - b.y0) / 120);
    for (let y = b.y0; y < b.y1; y += st) { let x0 = null;
      for (let x = b.x0; x <= b.x1 + st; x += st) { const on = x <= b.x1 && inside(x + st / 2, y + st / 2);
        if (on && x0 === null) x0 = x; else if (!on && x0 !== null) { g.fillRect(x0, y, x - x0, st * 1.05); x0 = null; } } }
  };
  const V = OPT.toon === 4;
  if (relief && !region && !inside) { P.fill(colors[0]); }
  else if (relief) P.layer(shape, colors[0], V ? { shadow: 0.9, lip: 1, shade: 0.6, depth: 0.7, alpha } : { shadow: 0.4, lip: 0.5, shade: 0.25, depth: 0.25, alpha });
  else P.draw((g) => { g.globalAlpha = alpha; g.fillStyle = colors[0]; shape(g); });
  if (V && !relief && !region && !inside) {   // почва: борозды с тенью и бликом либо мягкие края
    const bx = P.box;
    if ((o.curl ?? 0.5) <= 0.2) P.draw((g) => { const n = 6, h = bx.h / n;
      for (let k = 0; k < n; k++) { const y = bx.y0 + k * h;
        g.fillStyle = 'rgba(30,15,30,0.28)'; g.fillRect(bx.x0, y, bx.w, h * 0.32);
        g.fillStyle = 'rgba(255,230,200,0.16)'; g.fillRect(bx.x0, y + h * 0.62, bx.w, h * 0.16); } });
    else puff(P, 0.22);
  }
  if (OPT.toon === 3 && colors.length > 1) paintStrokes(P, { ...o, colors: colors.slice(1, 3), density: density * 0.12, len: (o.len || 0.38) * 1.6, width: (o.width || 0.1) * 1.4, relief: false, alpha: 0.85 });
}
function paintStrokes(P, { colors, flow: fl, len: len0 = 0.38, width: width0 = 0.1, density = 1, curl = 0.5, jitter = 0.45, region = null, inside = null, relief = true, depth = 0.3, alpha = 1 }) {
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
export const outline = (P, color = VG.ink) => {
  if (!OPT.toon) return P.rim({ color, dark: color, width: 0.05, wobble: 0.6 });
  const b = P.box;
  if (OPT.toon === 2) P.draw((g) => {   // мягкая светотень: светлый верх, тень снизу
    const gr = g.createLinearGradient(0, b.y1, 0, b.y0);
    gr.addColorStop(0, 'rgba(255,255,240,0.28)'); gr.addColorStop(0.35, 'rgba(255,255,240,0)'); gr.addColorStop(0.6, 'rgba(40,30,80,0)'); gr.addColorStop(1, 'rgba(40,30,80,0.22)');
    g.fillStyle = gr; g.fillRect(b.x0, b.y0, b.w, b.h); });
  if (OPT.toon === 4) { puff(P, 0.34); P.rim({ color: '#fff4d8', dark: TOON_INK, width: 0.12, wobble: 0.1 }); return; }
  const w = OPT.toon === 2 ? 0.07 : 0.11, c = OPT.toon === 2 ? color : TOON_INK;
  P.rim({ color: c, dark: c, width: w, wobble: 0.1 });
};
// «пухлая» светотень: свет сверху слева, тень к нижнему краю — деталь выглядит выпуклой
function puff(P, k) {
  const b = P.box;
  P.draw((g) => {
    const R = Math.max(b.w, b.h) * 0.8, gr = g.createRadialGradient(b.x0 + b.w * 0.35, b.y0 + b.h * 0.72, 0, b.x0 + b.w * 0.4, b.y0 + b.h * 0.6, R);
    gr.addColorStop(0, `rgba(255,252,230,${k})`); gr.addColorStop(0.45, 'rgba(255,252,230,0)'); gr.addColorStop(0.7, 'rgba(40,30,90,0)'); gr.addColorStop(1, `rgba(40,30,90,${k * 0.9})`);
    g.fillStyle = gr; g.fillRect(b.x0, b.y0, b.w, b.h);
    const lin = g.createLinearGradient(0, b.y0, 0, b.y0 + b.h * 0.3);
    lin.addColorStop(0, `rgba(40,30,90,${k * 0.6})`); lin.addColorStop(1, 'rgba(40,30,90,0)');
    g.fillStyle = lin; g.fillRect(b.x0, b.y0, b.w, b.h);
  });
}

// мазки на печатной земле (пиксели листа: X, Z из printGround)
export function groundStrokes(ctx, o) {
  if (OPT.toon) return toonGround(ctx, o);
  return paintGround(ctx, o);
}
// мультик на земле: заливка области первым цветом (по строкам), блики — точками; 2 — травинки, 3 — редкие мазки
function toonGround(ctx, o) {
  const { g, X, Z, ppu, rnd } = ctx, { x0, x1, z0, z1, colors, inside = null, density = 1, alpha = 1, width = 0.2 } = o;
  if (accents(density)) {
    const n = Math.round((x1 - x0) * (z1 - z0) / (width * width * 9) * density * 0.4);
    g.save(); g.globalAlpha = alpha;
    for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (inside && !inside(x, z)) continue;
      g.fillStyle = colors[i % colors.length]; g.beginPath(); g.arc(X(x), Z(z), width * 0.7 * ppu, 0, 7); g.fill(); }
    g.restore(); return;
  }
  const st = 0.25;
  g.save(); g.globalAlpha = alpha; g.fillStyle = colors[0];
  for (let z = z0; z < z1; z += st) { let a = null;
    for (let x = x0; x <= x1 + st; x += st) { const on = x <= x1 && (!inside || inside(x + st / 2, z + st / 2));
      if (on && a === null) a = x; else if (!on && a !== null) { const xa = X(a), xb = X(x), za = Z(z), zb = Z(z + st); g.fillRect(Math.min(xa, xb), Math.min(za, zb), Math.abs(xb - xa), Math.abs(zb - za) + 1); a = null; } } }
  g.restore();
  if (colors.length < 2) return;
  if (OPT.m3d && colors.length >= 4) {   // большие мягкие пятна оттенков: трава переливается, а не залита одним цветом
    const n = Math.round((x1 - x0) * (z1 - z0) / 30);
    g.save();
    for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (inside && !inside(x, z)) continue;
      const R = (1.5 + rnd() * 4) * ppu, c = colors[1 + (i % (colors.length - 1))], gr = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), R);
      gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = 0.12; g.fillStyle = gr; g.beginPath(); g.arc(X(x), Z(z), R, 0, 7); g.fill(); }
    g.restore();
  }
  if (OPT.toon === 2 || OPT.toon === 4) {   // травинки: короткие «галочки» второго и третьего цвета
    const n = Math.round((x1 - x0) * (z1 - z0) * 0.5 * density);
    g.save(); g.lineCap = 'round'; g.lineWidth = 0.12 * ppu;
    for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (inside && !inside(x, z)) continue;
      g.strokeStyle = P2.shade(colors[0], -0.25); g.beginPath(); g.moveTo(X(x - 0.18), Z(z - 0.25)); g.lineTo(X(x), Z(z)); g.lineTo(X(x + 0.12), Z(z - 0.3)); g.stroke(); }
    g.restore();
  }
  if (OPT.toon === 3) paintGround(ctx, { ...o, colors: colors.slice(1, 3), density: density * 0.1, len: (o.len || 0.7) * 1.8, width: (o.width || 0.2) * 1.5, shadow: false, alpha: 0.8 });
}
function paintGround({ g, X, Z, ppu, rnd }, { x0, x1, z0, z1, colors, flow: fl, len: len0 = 0.7, width: width0 = 0.2, density = 1, curl = 0.6, jitter = 0.4, inside = null, alpha = 1, shadow = true }) {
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
export function impasto(P, o = {}) { if (!OPT.toon) paintImpasto(P, o); }
function paintImpasto(P, { len: len0 = 0.2, width: width0 = 0.055, density = 1.3, flow: fl = flow.wave(4, 0.7), vary = 0.16, accent = 0.1, shadow = true } = {}) {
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
