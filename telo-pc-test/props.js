// Бумажные штуки к фактам, как в «Бумажном сердце» (кулак, табличка «100 000»): к каждому факту рядом с органом
// встаёт своя вырезка. По умолчанию — табличка с выделенными словами факта; для сравнений — свои предметы.
// buildProp(id, i, fact, col) → { pts, paint, size }: координаты в своих единицах (y вверх от сгиба),
// size — высота на плакате.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { C, fillPoly, tube, tubePoly, quad, bez } from './organs-pc.js?v=2.4.0';

const FONT = 'Rubik, Arial, sans-serif';
const text = (g, str, x, y, size, col, weight = 700) => { g.save(); g.translate(x, y); g.scale(1, -1); g.font = `${weight} ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(str, 0, 0); g.restore(); };
const mctx = document.createElement('canvas').getContext('2d');
const measure = (str, size, weight = 800) => { mctx.font = `${weight} ${size * 40}px ${FONT}`; return mctx.measureText(str).width / 40; };
const dp = (draw, w, h, name, extra) => { const [pts, paint] = P2.drawnPiece(draw, { w, h, res: 30, name }); return { pts, paint: (P) => { paint(P); if (extra) extra(P); P.rim(); } }; };
const ell = (g, x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); };

// ---------- табличка на столбике: строки подгоняются под ширину ----------
function wrap(str, maxW) {
  for (let size = 1.9; size >= 0.7; size -= 0.1) {
    const words = str.split(' '), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (measure(t, size) <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; } }
    if (cur) lines.push(cur);
    if (lines.length <= 3 && lines.every((l) => measure(l, size) <= maxW)) return { lines, size };
  }
  return { lines: [str], size: 0.7 };
}
export function sign(main, sub, col, { W = 10 } = {}) {
  const m = wrap(main, W - 1.4), lh = m.size * 1.12, subS = 0.72, bh = m.lines.length * lh + (sub ? subS * 1.5 : 0) + 1.2, post = 3.4;
  const pts = [[-0.35, 0], [0.35, 0], [0.35, post], [W / 2, post], [W / 2, post + bh], [-W / 2, post + bh], [-W / 2, post], [-0.35, post]];
  const paint = (P) => {
    const { g } = P, top = post + bh;
    P.fill('#9a6a44');
    P.layer((gg) => { gg.fillRect(-W / 2 - 0.5, post - 0.1, W + 1, bh + 0.6); }, col, { rim: 0.6 });
    P.layer((gg) => { gg.fillRect(-W / 2 + 0.35, post + 0.32, W - 0.7, bh - 0.64); }, C.cream, {});
    P.draw(() => {
      let y = top - 0.6 - lh / 2;
      for (const l of m.lines) { text(g, l, 0, y, m.size, P2.shade(col, -0.35), 800); y -= lh; }
      if (sub) text(g, sub, 0, y + lh / 2 - subS * 0.9, subS, C.ink, 600);
    });
    P.marks('dot', { color: '#5a3418', alpha: 0.12, size: 0.03, density: 0.3 }); P.rim();
  };
  return { pts, paint, size: 6.2 + 0.4 * m.lines.length };
}
const bold = (f) => [...f.matchAll(/<b>(.*?)<\/b>/g)].map((m) => m[1]);

// ---------- предметы для сравнения ----------
function fist() {
  return { ...dp((g, ink) => {
    g.fillStyle = ink(C.skinD); g.fillRect(-2.0, 0, 4.0, 3.2);
    g.fillStyle = ink(C.skin); g.beginPath(); g.roundRect(-3.4, 2.4, 6.8, 6.2, 2.0); g.fill();
    g.fillStyle = ink(C.skinL); for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(-3.3 + i * 1.66, 6.4, 1.6, 3.6, 0.8); g.fill(); }
    g.fillStyle = ink(C.skin); g.beginPath(); g.roundRect(-3.9, 4.0, 5.2, 2.0, 1.0); g.fill();
    g.fillStyle = ink(C.skinD); for (let i = 0; i < 3; i++) g.fillRect(-1.75 + i * 1.66, 7.0, 0.1, 2.6);
  }, 8.6, 10.6, 'fist'), size: 6.4 };
}
function flags() {     // артерия и вена: два флажка на одном древке
  const pts = [[-0.22, 0], [0.22, 0], [0.22, 4.2], [5.6, 4.2], [4.8, 5.2], [5.6, 6.2], [0.22, 6.2], [0.22, 7.0], [5.6, 7.0], [4.8, 8.0], [5.6, 9.0], [0.22, 9.0], [0.22, 9.3], [-0.22, 9.3]];
  const paint = (P) => { const { g } = P; P.fill('#8a5a36');
    P.layer((gg) => fillPoly(gg, [[0.22, 7.0], [5.6, 7.0], [4.8, 8.0], [5.6, 9.0], [0.22, 9.0]]), C.art, { rim: 0.5 });
    P.layer((gg) => fillPoly(gg, [[0.22, 4.2], [5.6, 4.2], [4.8, 5.2], [5.6, 6.2], [0.22, 6.2]]), C.vein, { rim: 0.5 });
    P.draw(() => { text(g, ln('Артерия', 'Artery'), 2.6, 8.0, 0.95, C.cream, 700); text(g, ln('Вена', 'Vein'), 2.6, 5.2, 0.95, C.cream, 700); }); P.rim(); };
  return { pts, paint, size: 7.2 };
}
function kid() {       // бумажный человечек с сердцем чуть левее середины
  return { ...dp((g, ink) => {
    g.fillStyle = ink('#6f84c2'); g.beginPath(); g.roundRect(-1.9, 0, 1.6, 4.2, 0.6); g.roundRect(0.3, 0, 1.6, 4.2, 0.6); g.fill();
    g.fillStyle = ink(C.fat); g.beginPath(); g.roundRect(-2.6, 3.6, 5.2, 5.4, 1.4); g.fill();
    g.fillStyle = ink(C.skin); g.beginPath(); g.roundRect(-3.7, 4.6, 1.3, 4.0, 0.6); g.roundRect(2.4, 4.6, 1.3, 4.0, 0.6); g.fill();
    g.fillStyle = ink(C.skin); g.beginPath(); g.arc(0, 10.6, 1.75, 0, 7); g.fill(); g.fillRect(-0.5, 8.6, 1.0, 0.8);
    g.fillStyle = ink(C.hair); g.beginPath(); g.ellipse(0, 11.5, 1.85, 1.05, 0, Math.PI, 0, true); g.fill();
    g.fillStyle = ink('#d23a42'); g.beginPath(); g.moveTo(0.95, 5.6); g.bezierCurveTo(0.1, 6.1, -0.05, 7.0, 0.4, 7.25); g.bezierCurveTo(0.7, 7.45, 0.95, 7.2, 1.0, 7.0); g.bezierCurveTo(1.1, 7.35, 1.6, 7.4, 1.75, 7.0); g.bezierCurveTo(1.9, 6.5, 1.5, 5.9, 0.95, 5.6); g.fill();
  }, 8, 12.8, 'kid'), size: 7.6 };
}
function bubble(str) {
  const w = 7.6, h = 4.4, ring = Array.from({ length: 36 }, (_, i) => { const a = Math.PI * 2 * i / 36; return [Math.cos(a) * w / 2, 2.6 + h / 2 + Math.sin(a) * h / 2]; });
  const pts = [[-0.3, 0], [0.3, 0], [0.3, 2.7], ...ring.filter(([x, y]) => !(y < 3.2 && Math.abs(x) < 0.4)), [-0.3, 2.7]];
  const paint = (P) => { const { g } = P; P.fill('#8a5a36'); P.layer((gg) => { gg.beginPath(); gg.ellipse(0, 2.6 + h / 2, w / 2, h / 2, 0, 0, 7); gg.fill(); }, C.cream, { rim: 0.5 });
    P.draw(() => text(g, str, 0, 2.6 + h / 2, 1.35, C.heartD, 800)); P.rim(); };
  return { pts, paint, size: 5.6 };
}
function sugar() {     // пакет сахара 1,4 кг
  return { ...dp((g, ink) => {
    g.fillStyle = ink('#f4efe4'); g.beginPath(); g.roundRect(-3.2, 0, 6.4, 9.0, 0.4); g.fill();
    g.fillStyle = ink('#e6ddcb'); fillPoly(g, [[-3.2, 9.0], [3.2, 9.0], [2.4, 10.2], [-2.4, 10.2]]);
    g.fillStyle = ink('#4f8fcf'); g.fillRect(-3.2, 5.2, 6.4, 2.8);
    text(g, ln('САХАР', 'SUGAR'), 0, 6.6, 1.25, ink('#ffffff', 'print'), 800);
    text(g, ln('1,4 кг', '1.4 kg'), 0, 3.2, 1.5, ink(C.heartD, 'print'), 800);
    g.fillStyle = ink('#ffffff', 'print'); for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(-2.4 + (i % 5) * 1.2, 1.0 + Math.floor(i / 5) * 0.7, 0.16, 0, 7); g.fill(); }
  }, 7.4, 10.8, 'sugar'), size: 7.4 };
}
function beans() {     // две фасолины на подставке
  return { ...dp((g, ink) => {
    g.fillStyle = ink('#9a6a44'); g.fillRect(-0.3, 0, 0.6, 2.4); g.fillRect(-4.2, 2.0, 8.4, 0.6);
    for (const s of [-1, 1]) { g.fillStyle = ink('#c2564a'); ell(g, s * 2.1, 4.4, 1.6, 2.1, s * 0.3); g.fillStyle = ink('#f6e6cf'); ell(g, s * 2.1 + s * 0.9, 4.4, 0.35, 0.6, s * 0.3); g.fillStyle = ink('#de7a6a'); ell(g, s * 2.1 - s * 0.5, 5.1, 0.5, 0.8, s * 0.3); }
  }, 9, 7, 'beans'), size: 4.6 };
}
function bottles() {   // пять бутылок по литру
  return { ...dp((g, ink) => {
    g.fillStyle = ink('#9a6a44'); g.fillRect(-6.4, 0, 12.8, 0.7);
    for (let i = 0; i < 5; i++) { const x = -5.0 + i * 2.5;
      g.fillStyle = ink('#e9e2d4'); g.beginPath(); g.roundRect(x - 1.0, 0.6, 2.0, 4.4, 0.5); g.fill(); g.fillRect(x - 0.4, 4.8, 0.8, 1.2);
      g.fillStyle = ink(C.heart); g.beginPath(); g.roundRect(x - 0.82, 0.8, 1.64, 3.4, 0.4); g.fill();
      text(g, ln('1 л', '1 L'), x, 2.4, 0.62, ink(C.cream, 'print'), 800); }
  }, 13.2, 6.4, 'bottles'), size: 4.4 };
}
function weight(label) { // гиря с подписью
  return { ...dp((g, ink) => {
    g.fillStyle = ink('#4a4a52'); g.beginPath(); g.arc(0, 3.6, 3.6, 0, 7); g.fill(); g.fillRect(-3.0, 0, 6.0, 1.6);
    g.fillStyle = ink('#4a4a52'); tube(g, [[-1.8, 6.4], [-1.6, 8.0], [1.6, 8.0], [1.8, 6.4]], 0.9, 0.9);
    g.fillStyle = ink('#6a6a74'); ell(g, -1.4, 4.6, 1.2, 1.6, 0.4);
    text(g, label, 0, 3.2, 1.4, ink(C.cream, 'print'), 800);
  }, 8, 9, 'weight'), size: 5.2 };
}
function clock(label) {   // будильник с подписью
  return { ...dp((g, ink) => {
    g.fillStyle = ink('#9a6a44'); g.fillRect(-2.6, 0, 0.6, 1.6); g.fillRect(2.0, 0, 0.6, 1.6);
    g.fillStyle = ink(C.heartD); g.beginPath(); g.arc(-2.6, 8.0, 1.2, 0, 7); g.arc(2.6, 8.0, 1.2, 0, 7); g.fill();
    g.fillStyle = ink(C.heart); g.beginPath(); g.arc(0, 4.8, 3.6, 0, 7); g.fill();
    g.fillStyle = ink(C.cream); g.beginPath(); g.arc(0, 4.8, 2.9, 0, 7); g.fill();
    g.fillStyle = ink(C.ink, 'print'); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.fillRect(Math.cos(a) * 2.5 - 0.08, 4.8 + Math.sin(a) * 2.5 - 0.08, 0.16, 0.16); }
    g.fillStyle = ink(C.ink, 'print'); fillPoly(g, tubePoly([[0, 4.8], [0, 6.9]], 0.22, 0.12)); fillPoly(g, tubePoly([[0, 4.8], [1.4, 4.2]], 0.24, 0.14));
    text(g, label, 0, 3.4, 0.7, ink(C.heartD, 'print'), 800);
  }, 8.6, 9.6, 'clock'), size: 5.6 };
}

const CUSTOM = {
  heart: [fist, () => sign(ln('100 000', '100,000'), ln('ударов в день', 'beats a day'), C.heart), flags, kid, () => bubble(ln('ТУК-ТУК', 'THUMP-THUMP'))],
  brain: [sugar],
  stomach: [null, null, null, fist],
  kidneys: [beans],
  blood: [bottles, null, () => clock(ln('1 минута', '1 minute'))],
  skin: [() => weight(ln('4 кг', '4 kg'))],
  liver: [() => weight(ln('1,5 кг', '1.5 kg'))],
  sleep: [() => clock(ln('9–11 часов', '9–11 hours'))],
};
// короткие надписи для фактов, где выделенных слов слишком много для таблички
const SIGN = EN ? {
  lungs: { 1: ['O₂ → CO₂', 'in and out'] },
  brain: { 1: ['4 lobes', 'each has a job'], 4: ['sorting it out', 'the sleeping brain'] },
  stomach: { 0: ['mouth → esophagus → stomach → gut'] },
  muscles: { 1: ['they only pull', 'biceps and triceps'], 2: ['gluteus', 'the biggest'] },
  eye: { 0: ['pupil · lens · retina'] },
  ear: { 0: ['air vibrations'], 1: ['3 tiny bones', 'and the cochlea'] },
  tongue: { 0: ['5 tastes', 'the fifth is umami'] },
  skin: { 1: ['fingertips', 'the most sensitive'] },
  blood: { 1: ['3 kinds of cells'] },
  germs: { 0: ['the first wall', 'skin and mucus'], 2: ['the body remembers', 'vaccines teach it'] },
  gut: { 0: ['over 7 meters', 'small and large'] },
  teeth: { 0: ['20 → 32', 'baby and adult'] },
} : {
  lungs: { 1: ['O₂ → CO₂', 'вдох и выдох'] },
  brain: { 1: ['4 доли', 'у каждой своя работа'], 4: ['по полочкам', 'мозг во сне'] },
  stomach: { 0: ['рот → пищевод → желудок → кишки'] },
  muscles: { 1: ['только тянут', 'бицепс и трицепс'], 2: ['ягодичная', 'самая большая'] },
  eye: { 0: ['зрачок · хрусталик · сетчатка'] },
  ear: { 0: ['колебания воздуха'], 1: ['3 косточки', 'и улитка'] },
  tongue: { 0: ['5 вкусов', 'пятый — умами'] },
  skin: { 1: ['кончики пальцев', 'самые чуткие'] },
  blood: { 1: ['3 вида клеток'] },
  germs: { 0: ['первая стена', 'кожа и слизь'], 2: ['тело запоминает', 'прививка учит'] },
  gut: { 0: ['больше 7 метров', 'тонкая и толстая'] },
  teeth: { 0: ['20 → 32', 'молочные и постоянные'] },
};
export function buildProp(id, i, fact, col) {
  const c = CUSTOM[id] && CUSTOM[id][i];
  if (c) return c();
  const sg = SIGN[id] && SIGN[id][i];
  if (sg) return sign(sg[0], sg[1] || null, col);
  const b = bold(fact);
  return sign(b.length ? b.join(' · ') : fact.replace(/<[^>]+>/g, '').split(/[.:—]/)[0], null, col);
}
