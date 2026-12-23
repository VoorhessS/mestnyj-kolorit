// «Бумажное тело» на papercraft: визуальный мир для нашей энциклопедии. Логика, кнопки, игры и тесты — в index.html;
// этот модуль рисует саму книгу: толстую, с блоком страниц и цветными закладками глав. Обложка сначала на весь экран,
// тап — камера отъезжает, книга раскрывается на оглавлении. Оглавление и разворот главы — плоские печатные страницы,
// переход между ними — перелистывание. Раскладушки (вырезанный орган и штуки к фактам) — только на странице органа.
// Читает глобальные scene, chap, cur, save, CHAPTERS, ORG, FACTS, QUIZZES… и organArt() из основного скрипта.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { paperMaterial } from 'papercraft/lib/paperkit-3d.js';
import { polarCameraPos } from 'papercraft/lib/paper-motion.js';
import { createHarness, MOODS } from './harness.js?v=2.0.8';
import { buildOrgan, C as OC, LUNG_BR, STOM, BRAIN, GUT, APP, LIV, PANC, KID, BLAD, BONE, MUSC, JNT, TTH, EYE, EAR, NOSE, TNG, VOX, SKIN, HAIR, NAIL, BLOOD, GERMS, LYMPH, TONS, SNZ, TEMP, NERV, SPN, HORM, BAL, SLP, CELL, DNA, NAV, GRW, AGES, WAT, VIT, PLATEP, ENG, PUL, SWT, WRM, AGL, EMO, FEAR0, ANG, LGH, SUNP, COLDP, AIRP, NOIS, BACP, VIRP, MITP, MICP, NBP, RNP, AGP, LLP, BSP, FSP, STP, CNP, TLP, CTP, BRP, NBL, GRF, OCT, ELP, EGP } from './organs-pc.js?v=3.16.0';
import { buildProp } from './props.js?v=2.5.1';
try { await Promise.all([document.fonts.load('900 40px Rubik'), document.fonts.load('700 40px Rubik')]); } catch (e) {}

const Q = new URLSearchParams(location.search);
const MOBILE = Q.has('mobile') || (!Q.has('desktop') && matchMedia('(pointer: coarse)').matches);
const C = { desk: '#8a6a48', deskB: '#7a5a3a', deskC: '#9a7a56', page: '#fbf1dc', ink: '#4a2e1c', red: '#b8452f', redD: '#8f3322' };
const H = createHarness({
  ground: C.desk, stock: '#f8efe2',
  bounds: { x0: -60, x1: 60, z0: -60, z1: 56 },
  view: { pitch: 60, dist: 96, fov: 26, target: [0, 0, 0], closer: 1.0 },
  autoOpen: false, roam: true, crossTurn: 40, pixelRatio: 2, lite: MOBILE,
  light: { leak: '#6a3a1a', key: '#ffe0bf', fill: '#f2e2cc', ground: '#8a6a48', mapSize: MOBILE ? 1024 : 2048, shadowExtent: 48, pcss: MOBILE ? { blockerSamples: 6, filterSamples: 10 } : {} },
  lens: { taps: MOBILE ? 8 : 40, ao: MOBILE ? 0 : 1.1, haze: '#b89a70', hazeStart: 70, hazeEnd: 170, hazeAmount: 0.18, focusBand: MOBILE ? 0.9 : 0.5, ramp: 0.42, maxBlur: MOBILE ? 0 : 10, exposure: 0.86 },
  moods: MOODS,
});
const cv = H.renderer.domElement; cv.style.touchAction = 'none';
document.getElementById('cv3').replaceWith(cv); cv.id = 'cv3'; cv.classList.add('hide');
cv3 = cv;                       // основной скрипт показывает/прячет cv3 по сцене (use3D)
H.paused = true;
let activeUntil = 0, keepSharp = false, sharp = true, finalUntil = 0, settleT = 0, transT0 = 0, lastTrans = 0;
if (Q.has('fps')) {   // ?fps: счётчик кадров для проверки на телефоне
  const el = document.createElement('div'); el.style.cssText = 'position:fixed;left:6px;top:6px;z-index:99;background:rgba(0,0,0,.65);color:#fff;font:600 12px/1.35 monospace;padding:4px 7px;border-radius:6px;pointer-events:none;white-space:pre';
  document.body.appendChild(el); let f0 = 0, t0 = performance.now(), fps = 0;
  setInterval(() => { const n = performance.now(), f = H.frames || 0; fps = (f - f0) / ((n - t0) / 1000); f0 = f; t0 = n;
    el.textContent = `кадров/с ${H.paused ? 'пауза' : fps.toFixed(0)}\nкачество ${H.renderer.getPixelRatio().toFixed(2)}\nпереход ${lastTrans ? (lastTrans / 1000).toFixed(1) + ' с' : '—'}\n${navigator.userAgent.match(/iPhone OS [\d_]+|Android [\d.]+/)?.[0] || ''} ${devicePixelRatio}x`; }, 500);
}
// 2.27.5: в движении больше не грубеем до 1.0 (друг: «размытие при движении — ощущение плохого качества»).
// Кадр в движении такой же чёткий; только если телефон не тянет (меньше 22 кадров/с полторы секунды подряд), берём 1.5
let lowPR = 2, mvF = 0, mvT = 0, slowN = 0;
setInterval(() => { const n = performance.now(), f = H.frames || 0, moving = MOBILE && !H.paused && n <= activeUntil;
  if (moving && mvT) { const fps = (f - mvF) / ((n - mvT) / 1000); if (fps < 22) { if (++slowN >= 3 && lowPR > 1.5) lowPR = 1.5; } else slowN = Math.max(0, slowN - 1); }
  mvF = f; mvT = moving ? n : 0; }, 500);
const wake = (sec = 3) => { activeUntil = Math.max(activeUntil, performance.now() + sec * 1000); };
// поворот телефона: размер кадра у движка обновляется не сразу, поэтому камеру пересчитываем с задержкой (и ещё раз, когда iOS доиграет поворот)
let reframeT = [];
function reframe() { wake(1); if (scene === 'cover') shot(coverShot(), 0.3); else if (scene === 'toc' || scene === 'body') shot(pageShot(), 0.3); else if (scene === 'page') shot(pageView.zoom === ORG_ZOOM ? organClose(cur) : pageView.zoom ? factShot(pageView.zoom) : pageView.over ? spreadShot() : organShot(cur), 0.3); }
const onResize = () => { reframeT.forEach(clearTimeout); reframeT = [120, 450, 900].map((ms) => setTimeout(reframe, ms)); };
addEventListener('resize', onResize); addEventListener('orientationchange', onResize);
if (MOBILE) H.maxFps = 40;      // телефон: не гоним 60 кадров, меньше греется

// ---------- размеры: страница PW×PD, под ней блок страниц толщиной T, стол ниже ----------
const PW = 36, PD = 44, PAGE_Y = 0.14, PPU = MOBILE ? 20 : 32;   // на телефоне 20: страница на 30 % легче по памяти и быстрее печатается
const T = 2.6, T2 = 2.6, BOARD = 0.12, WALL_A = Math.PI;   // книга открывается вбок: корешок слева, по оси z
const DESK_Y = 0.12 - T - BOARD;
const groundSheet = H.printGround(({ g, rnd, washes, drifts }) => {
  washes([C.deskB, C.deskC, C.deskC, C.deskB]);
  drifts((x, y) => { g.strokeStyle = P2.rgba(rnd() < 0.5 ? '#5e442c' : '#b8966a', 0.35); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + rnd() * 10, y + (rnd() - 0.5) * 2); g.stroke(); }, { n: 9000, inside: 0.6, outside: 0.05 });
});
groundSheet.position.y = DESK_Y;                                       // стол опускаем под толстую книгу
for (const o of H.scene.children) if (o.isMesh && o !== groundSheet && o.geometry?.parameters?.width === 800) o.position.y = DESK_Y - 0.02;

const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = H.renderer.capabilities.getMaxAnisotropy(); return t; };
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w * PPU); c.height = Math.round(h * PPU); return c; };
const paperMul = (g, c) => { g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(H.paper.sheet, 'repeat'); g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; };
const FONT = 'Rubik, Arial, sans-serif';
const ctext = (g, s, x, y, size, col = C.ink, wt = 900, al = 'center', maxW = 0) => { g.font = `${wt} ${size}px ${FONT}`; if (maxW) { const m = g.measureText(s).width; if (m > maxW) g.font = `${wt} ${size * maxW / m}px ${FONT}`; } g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); return Math.min(maxW || 1e9, g.measureText(s).width); };
const totalStars = () => [CHAPTERS.reduce((a, c) => a + chapStars(c), 0), CHAPTERS.reduce((a, c) => a + chapMax(c), 0)];
const chapOf = (id) => CHAPTERS.find((c) => c.pages.includes(id));
const ICON = { inside: 'heart', move: 'bones', senses: 'eye', guard: 'blood', control: 'sleep', grow: 'cells', food: 'plate', motion: 'agility', feel: 'emotions', world: 'sun', micro: 'virus', life: 'newborn', records: 'strongest', help: 'cut', animals: 'giraffe' };

// ---------- развороты по порядку: оглавление, глава, её органы, следующая глава… — отсюда номера страниц ----------
let SPREADS = null;
const spreads = () => SPREADS || (SPREADS = ['toc', ...CHAPTERS.flatMap((c) => ['c:' + c.id, ...c.pages.map((id) => 'p:' + id)])]);
const spreadIdx = (k) => Math.max(0, spreads().indexOf(k));
const pageNo = (k, wall) => spreadIdx(k) * 2 + (wall ? 1 : 2);
const spreadChap = (k) => k === 'toc' ? -1 : k[0] === 'c' ? CHAPTERS.findIndex((c) => 'c:' + c.id === k) : CHAPTERS.indexOf(chapOf(k.slice(2)));

// ---------- рисунки органов (2D из основного скрипта), обрезанные по краям ----------
const artCache = {};
function artImg(id) {
  if (id in artCache) return artCache[id];
  const S = 380, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.translate(S / 2, S / 2 - 20); g.scale(1.4, 1.4);
  try { organArt(id, g); } catch (e) { return (artCache[id] = null); }
  const d = g.getImageData(0, 0, S, S).data; let x0 = S, y0 = S, x1 = -1, y1 = -1;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (d[(y * S + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return (artCache[id] = null);
  const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
  return (artCache[id] = o);
}
function drawArt(g, id, cx, cy, w, h, rot = 0) { const a = artImg(id); if (!a) return; const k = Math.min(w / a.width, h / a.height); g.save(); g.translate(cx, cy); g.rotate(rot); g.drawImage(a, -a.width * k / 2, -a.height * k / 2, a.width * k, a.height * k); g.restore(); }
function starsAt(g, x, y, r, n, of = 3) { for (let i = 0; i < of; i++) { const cx = x + i * r * 2.3, cy = y; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr0 = k % 2 ? r * 0.45 : r; k ? g.lineTo(cx + Math.cos(a) * rr0, cy + Math.sin(a) * rr0) : g.moveTo(cx + Math.cos(a) * rr0, cy + Math.sin(a) * rr0); } g.closePath(); g.fillStyle = i < n ? '#ffc93b' : '#e8dcc2'; g.fill(); g.strokeStyle = C.ink; g.lineWidth = r * 0.14; g.stroke(); } }
function leader(g, x0, x1, y, u) { g.fillStyle = 'rgba(74,46,28,.45)'; for (let x = x0; x < x1; x += 0.55 * u) { g.beginPath(); g.arc(x, y, 0.07 * u, 0, 7); g.fill(); } }

// ---------- факты, напечатанные на развороте органа: слева первые, справа остальные и супер-факт ----------
const ORG_TOP = 9.5;                       // орган стоит в сгибе у дальнего края разворота (в единицах от верха страницы)
const FACT_Y = { L: 11.6, R: 16.2 }, FACT_END = PD - 3.4;
const FACT_X = { L: [1.8, PW - 5.4], R: [3.0, PW - 5.0] };   // [x0, ширина] карточки
function richRuns(html) {   // «<b>…</b>» → слова с пометкой «жирное»
  const d = document.createElement('div'); d.innerHTML = html; const out = [];
  const walk = (n, b) => { for (const ch of n.childNodes) { if (ch.nodeType === 3) for (const w of ch.textContent.split(/(\s+)/)) { if (w && !/^\s+$/.test(w)) out.push({ t: w, b, sp: false }); else if (w) out.push({ sp: true }); } else walk(ch, b || /^(B|STRONG)$/.test(ch.nodeName)); } };
  walk(d, false); return out;
}
const mg = document.createElement('canvas').getContext('2d');
const rfont = (b, size) => `${b ? 800 : 600} ${size * PPU}px ${FONT}`;
function wrapRich(runs, maxW, size) {   // → строки из кусочков {t, b, x}; размеры — в единицах страницы
  const lines = []; let line = [], x = 0, gap = false;
  mg.font = rfont(false, size); const spW = mg.measureText(' ').width / PPU;
  for (const r of runs) {
    if (r.sp) { gap = true; continue; }
    mg.font = rfont(r.b, size); const w = mg.measureText(r.t).width / PPU, nx = x + (gap && line.length ? spW : 0);
    if (line.length && nx + w > maxW) { lines.push(line); line = []; x = 0; } else x = nx;
    line.push({ t: r.t, b: r.b, x }); x += w; gap = false;
  }
  if (line.length) lines.push(line); return lines;
}
const factCache = new Map();
function factLayout(id) {
  const key = id + ':' + ln('ru', 'en') + ':' + (save.sup[id] ? 1 : 0); if (factCache.has(key)) return factCache.get(key);
  const facts = FACTS[id], n = facts.length;
  const tail = save.sup[id] ? { kind: 'super', html: SUPER[id], head: ln('⭐ Супер-факт', '⭐ Super fact') } : { kind: 'lock', html: ln('🔒 Супер-факт откроется, если пройдёшь тест без ошибок', '🔒 Pass the test with no mistakes to unlock the super fact') };
  const items = facts.map((html, i) => ({ kind: 'fact', i, html })).concat([tail]);
  const card = (it, side, size) => {
    const [x0, w] = FACT_X[side], pad = 0.62, ind = it.kind === 'fact' ? 2.3 : 0, lh = size * 1.38;
    const lines = wrapRich(richRuns(it.html), w - pad * 2 - ind, size), headH = it.head ? size * 1.5 : 0;
    return { ...it, side, size, x0, w, ind, pad, lh, lines, headH, h: pad * 2 + headH + lines.length * lh };
  };
  const GAP = 0.75;
  const fits = (list, side) => list.reduce((a, c) => a + c.h, 0) + GAP * (list.length - 1) <= FACT_END - FACT_Y[side];
  let best = null;
  for (const size of [1.34, 1.26, 1.18, 1.1, 1.02, 0.95, 0.88, 0.8]) {
    const k0 = Math.ceil(n / 2);
    for (const k of [k0, k0 - 1, k0 + 1, k0 - 2, k0 + 2]) {
      if (k < 1 || k > n) continue;
      const L = items.slice(0, k).map((it) => card(it, 'L', size)), R = items.slice(k).map((it) => card(it, 'R', size));
      if (fits(L, 'L') && fits(R, 'R')) { best = { L, R, size }; break; }
    }
    if (best) break;
  }
  if (!best) { const k = Math.ceil(n / 2); best = { L: items.slice(0, k).map((it) => card(it, 'L', 0.8)), R: items.slice(k).map((it) => card(it, 'R', 0.8)), size: 0.8 }; }
  for (const side of ['L', 'R']) {   // карточки раздвигаем по высоте страницы равномерно
    const list = best[side], sum = list.reduce((a, c) => a + c.h, 0), free = FACT_END - FACT_Y[side] - sum, gap = list.length > 1 ? Math.min(2.2, Math.max(GAP, free / (list.length - 1))) : 0;
    let y = FACT_Y[side]; for (const c of list) { c.y0 = y; y += c.h + gap; }
  }
  factCache.set(key, best); return best;
}
const WHOLE_BODY = ['giraffe', 'octopus', 'elephant', 'eagle', 'bigsmall', 'fastest', 'strongest', 'counts', 'newborn', 'renew', 'aging', 'longlife', 'bacteria', 'virus', 'mites', 'microscope', 'sun', 'cold', 'air', 'noise', 'emotions', 'fear', 'anger', 'laugh', 'pulse', 'sweat', 'warmup', 'agility', 'water', 'vitamins', 'energy', 'cells', 'dna', 'growth', 'ages', 'blood', 'nerves', 'skin', 'bones', 'muscles'];   // это есть по всему телу
function whereInBody(g, id, cx, footY, hgt, u) {   // «паспорт»: человечек, где этот орган обведён
  const sp = SPOT[id]; if (!sp || typeof drawBodyFigure !== 'function') return;
  const k = hgt / 450;
  g.save(); g.fillStyle = 'rgba(255,250,236,.7)'; g.strokeStyle = 'rgba(74,46,28,.35)'; g.lineWidth = 0.07 * u; g.beginPath(); g.roundRect(cx - 5.4 * u, footY - hgt - 1.9 * u, 10.8 * u, hgt + 2.4 * u, 0.5 * u); g.fill(); g.stroke(); g.restore();
  if (WHOLE_BODY.includes(id)) ctext(g, ln('везде в теле!', 'all over the body!'), cx, footY - hgt - 0.9 * u, 0.78 * u, '#d0301f', 900, 'center', 10 * u);
  else ctext(g, ln('где в теле', 'where it is'), cx, footY - hgt - 0.9 * u, 0.72 * u, '#6b4a30', 800);
  g.save(); g.setTransform(k, 0, 0, k, cx, footY); try { drawBodyFigure(g); } catch (e) {} g.restore();
  if (WHOLE_BODY.includes(id)) {
    g.save(); g.lineWidth = 0.42 * u; g.strokeStyle = 'rgba(255,250,236,.85)'; g.beginPath(); g.ellipse(cx, footY - hgt * 0.48, 4.3 * u, hgt * 0.54, 0, 0, 7); g.stroke();
    g.lineWidth = 0.22 * u; g.strokeStyle = '#d0301f'; g.setLineDash([0.6 * u, 0.35 * u]); g.beginPath(); g.ellipse(cx, footY - hgt * 0.48, 4.3 * u, hgt * 0.54, 0, 0, 7); g.stroke(); g.restore();
    return;
  }
  const [sx, sy, rx, ry] = sp, px = cx + sx * k, py = footY + sy * k;
  const ex = Math.max(1.1 * u, rx * k + 0.4 * u), ey = Math.max(1.1 * u, ry * k + 0.4 * u);
  g.save(); g.lineWidth = 0.42 * u; g.strokeStyle = 'rgba(255,250,236,.85)'; g.beginPath(); g.ellipse(px, py, ex, ey, 0, 0, 7); g.stroke();   // светлая подложка, чтобы кольцо читалось на рисунке
  g.lineWidth = 0.22 * u; g.strokeStyle = '#d0301f'; g.beginPath(); g.ellipse(px, py, ex, ey, 0, 0, 7); g.stroke(); g.restore();
}
function drawFacts(g, id, side, u) {
  const lay = factLayout(id), ch = chapOf(id);
  for (const c of lay[side]) {
    const x = c.x0 * u, y = c.y0 * u, w = c.w * u, h = c.h * u;
    g.save();
    g.fillStyle = 'rgba(74,46,28,.13)'; g.beginPath(); g.roundRect(x + 0.18 * u, y + 0.22 * u, w, h, 0.5 * u); g.fill();
    g.fillStyle = c.kind === 'super' ? '#ffe7a3' : c.kind === 'lock' ? '#eadfc6' : '#fffaf0'; g.strokeStyle = c.kind === 'super' ? '#c98a1a' : 'rgba(74,46,28,.42)'; g.lineWidth = 0.08 * u;
    g.beginPath(); g.roundRect(x, y, w, h, 0.5 * u); g.fill(); g.stroke();
    let nw = false; try { nw = isNewF(id, c.kind === 'fact' ? c.i : 'sup'); } catch (e) {}
    if (nw) {   // правка последней версии: жёлтая рамка и ярлык «НОВОЕ» (msg 4643)
      g.strokeStyle = '#f0b430'; g.lineWidth = 0.24 * u; g.beginPath(); g.roundRect(x - 0.14 * u, y - 0.14 * u, w + 0.28 * u, h + 0.28 * u, 0.62 * u); g.stroke();
      const t = ln('НОВОЕ', 'NEW'); g.font = `900 ${1.0 * u}px ${FONT}`; const tw = g.measureText(t).width + 1.1 * u, bx = x + w - tw - 0.5 * u, by = y - 0.8 * u;
      g.fillStyle = '#ffd36b'; g.strokeStyle = '#4a2e1c'; g.lineWidth = 0.07 * u; g.beginPath(); g.roundRect(bx, by, tw, 1.5 * u, 0.45 * u); g.fill(); g.stroke();
      g.fillStyle = '#4a2e1c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, bx + tw / 2, by + 0.78 * u);
    }
    if (c.kind === 'fact') {   // номер факта в кружке цвета главы
      g.fillStyle = ch.tab; g.beginPath(); g.arc(x + (c.pad + 0.95) * u, y + (c.pad + c.lh / 2) * u, 0.95 * u, 0, 7); g.fill();
      ctext(g, String(c.i + 1), x + (c.pad + 0.95) * u, y + (c.pad + c.lh / 2 + 0.04) * u, 1.15 * u, C.ink, 900);
    }
    let ty = y + (c.pad + c.lh / 2) * u;
    if (c.head) { ctext(g, c.head, x + c.pad * u, ty, c.size * 1.05 * u, '#a3341f', 900, 'left'); ty += c.headH * u; }
    g.textBaseline = 'middle'; g.textAlign = 'left';
    for (const line of c.lines) {
      for (const r of line) { g.font = rfont(r.b, c.size).replace(`${c.size * PPU}px`, `${c.size * u}px`); g.fillStyle = r.b ? '#a3341f' : (c.kind === 'lock' ? '#7a5a3a' : C.ink); g.fillText(r.t, x + (c.pad + c.ind + r.x) * u, ty); }
      ty += c.lh * u;
    }
    g.restore();
  }
  const lst = lay[side][lay[side].length - 1], free = FACT_END + 2.2 - (lst ? lst.y0 + lst.h : FACT_Y[side]);
  if (free > 4.2) {
    const sz = Math.min(free - 1.2, 8.5), y = (FACT_END + 2.2 - free / 2) * u, x0 = FACT_X[side][0] * u, w = FACT_X[side][1] * u;
    drawArt(g, id, x0 + w * (side === 'L' ? 0.3 : 0.7), y, sz * u, sz * u, side === 'L' ? -0.12 : 0.12);
    g.fillStyle = ch.tab; g.globalAlpha = 0.5; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x0 + w * (side === 'L' ? 0.52 + i * 0.09 : 0.08 + i * 0.09), y + Math.sin(i * 1.7) * 0.8 * u, (0.35 + (i % 2) * 0.2) * u, 0, 7); g.fill(); } g.globalAlpha = 1;
  }
}

// ---------- печатные страницы ----------
function pageBase(g, c, seed = 5) {
  g.fillStyle = C.page; g.fillRect(0, 0, c.width, c.height);
  const G = g, S8 = 8; const lo = pageBase.lo || (pageBase.lo = document.createElement('canvas')); lo.width = Math.ceil(c.width / S8); lo.height = Math.ceil(c.height / S8); g = lo.getContext('2d'); g.fillStyle = C.page; g.fillRect(0, 0, lo.width, lo.height); g.scale(1 / S8, 1 / S8);
  const r = P2.rng(seed); for (let i = 0; i < 50; i++) { const x = r() * c.width, y = r() * c.height, rr0 = (4 + r() * 10) * PPU, gr = g.createRadialGradient(x, y, 0, x, y, rr0); gr.addColorStop(0, r() < 0.5 ? 'rgba(255,250,236,.22)' : 'rgba(210,184,140,.14)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr0, y - rr0, 2 * rr0, 2 * rr0); }
  G.imageSmoothingEnabled = true; G.imageSmoothingQuality = 'high'; G.drawImage(lo, 0, 0, lo.width * S8, lo.height * S8);
}
const spineShade = (g, c, u, atRight) => { const x = atRight ? c.width : 0, grd = g.createLinearGradient(x, 0, atRight ? x - 3.4 * u : 3.4 * u, 0); grd.addColorStop(0, 'rgba(120,80,40,.34)'); grd.addColorStop(1, 'rgba(120,80,40,0)'); g.fillStyle = grd; g.fillRect(atRight ? x - 3.4 * u : 0, 0, 3.4 * u, c.height); };
// правая страница: canvas сверху — дальний край, слева — корешок; номер внизу справа
function floorCanvas(k) {
  const c = mkCanvas(PW, PD), g = c.getContext('2d'), u = PPU, W = c.width;
  pageBase(g, c, 5 + spreadIdx(k)); spineShade(g, c, u, false);
  if (k === 'toc') {
    const [s, m] = totalStars();
    ctext(g, ln('Оглавление', 'Contents'), W / 2, 3.0 * u, 2.4 * u);
    ctext(g, ln(`Звёзд: ${s} из ${m}`, `Stars: ${s} of ${m}`), W / 2, 5.2 * u, 1.05 * u, '#a3341f', 800);
    const n = CHAPTERS.length + 1, top = 7.2 * u, rh = Math.min(4.8, (PD - 7.2 - 3.2) / n) * u;
    for (let i = 0; i < n; i++) {
      const y = top + i * rh, mid = y + rh / 2, isQuiz = i === CHAPTERS.length, ch = CHAPTERS[i];
      let name, sub, info, col, pg = '';
      if (isQuiz) { const Qz = QUIZZES.find((q) => quizOpen(q) && !save.quiz[q.name]) || QUIZZES.find(quizOpen), done = QUIZZES.filter((q) => save.quiz[q.name]).length;
        name = ln('Проверь себя', 'Quiz yourself'); sub = Qz ? (save.quiz[Qz.name] ? ln('Можно пройти ещё раз', 'You can take it again') : ln('Новый тест открыт — жми!', 'New test unlocked — tap!')) : ln('Тест откроется после трёх страниц', 'Unlocks after three pages');
        info = ln(`Тесты: ${done} из ${QUIZZES.length}`, `Tests: ${done} of ${QUIZZES.length}`); col = '#ffc93b';
        if (Qz) { g.fillStyle = 'rgba(255,201,59,.22)'; g.fillRect(0.8 * u, y + 0.15 * u, W - 1.6 * u, rh - 0.3 * u); } }
      else { name = ch.name; sub = ch.sub; info = ln(`${ch.pages.length} стр. · звёзд ${chapStars(ch)}/${chapMax(ch)}`, `${ch.pages.length} pages · stars ${chapStars(ch)}/${chapMax(ch)}`); col = ch.tab; pg = String(pageNo('c:' + ch.id, true)); }
      g.fillStyle = col; g.beginPath(); g.roundRect(1.2 * u, y + 0.55 * u, 0.55 * u, rh - 1.1 * u, 0.2 * u); g.fill();
      if (isQuiz) { g.save(); g.translate(4.4 * u, mid); g.strokeStyle = C.ink; g.lineWidth = 0.16 * u; g.lineCap = 'round'; g.fillStyle = '#fff8ea'; g.beginPath(); g.roundRect(-1.3 * u, -1.6 * u, 2.6 * u, 3.2 * u, 0.3 * u); g.fill(); g.stroke();
        for (let j = 0; j < 3; j++) { const yy = (-0.85 + j * 0.85) * u; g.beginPath(); g.moveTo(-0.85 * u, yy); g.lineTo(-0.6 * u, yy + 0.25 * u); g.lineTo(-0.25 * u, yy - 0.25 * u); g.stroke(); g.beginPath(); g.moveTo(0.1 * u, yy); g.lineTo(0.85 * u, yy); g.stroke(); } g.restore(); }
      else drawArt(g, ICON[ch.id], 4.4 * u, mid, 3.4 * u, rh - 0.9 * u);
      const big = rh >= 4.0 * u, ny = y + rh * (big ? 0.27 : 0.34), ns = big ? 1.65 * u : Math.min(1.65 * u, rh * 0.42);   // мало места — без подзаголовка, шрифт по высоте строки
      const tw = ctext(g, name, 7.0 * u, ny, ns, C.ink, 900, 'left', 21 * u);
      if (big) ctext(g, sub, 7.0 * u, y + rh * 0.57, 0.98 * u, '#6b4a30', 700, 'left', 26 * u);
      ctext(g, info, 7.0 * u, y + rh * (big ? 0.82 : 0.76), big ? 0.92 * u : Math.min(0.92 * u, rh * 0.26), '#a3341f', 800, 'left', 26 * u);
      if (pg) { const pw = ctext(g, pg, W - 1.4 * u, ny, Math.min(1.35 * u, ns * 0.85), C.ink, 900, 'right'); leader(g, 7.0 * u + tw + 0.6 * u, W - 1.6 * u - pw - 0.4 * u, ny + ns * 0.21, u); }
      if (i < n - 1) { g.fillStyle = 'rgba(74,46,28,.14)'; g.fillRect(1.2 * u, y + rh - 0.04 * u, W - 2.4 * u, 0.08 * u); }
    }
  } else if (k[0] === 'c') {
    const ch = CHAPTERS.find((x) => 'c:' + x.id === k);
    g.fillStyle = ch.tab; g.fillRect(W - 0.8 * u, 0, 0.8 * u, c.height);   // цветной обрез главы — у внешнего края
    ctext(g, ch.name, W / 2, 3.0 * u, 2.2 * u, C.ink, 900, 'center', (PW - 4) * u);
    ctext(g, ln(`Звёзд: ${chapStars(ch)} из ${chapMax(ch)}`, `Stars: ${chapStars(ch)} of ${chapMax(ch)}`), W / 2, 5.2 * u, 1.05 * u, '#a3341f', 800);
    const n = ch.pages.length, top = 7.0 * u, rh = Math.min(4.6, (PD - 7.0 - 3.2) / n) * u;
    ch.pages.forEach((id, i) => {
      const y = top + i * rh, mid = y + rh / 2, rd = ready(id), st = save.stars[id] || 0;
      g.globalAlpha = rd ? 1 : 0.45;
      drawArt(g, id, 4.0 * u, mid, 3.6 * u, rh - 0.7 * u);
      const tw = ctext(g, ORG[id].name, 7.2 * u, y + rh * 0.34, 1.6 * u, C.ink, 900, 'left', 19 * u);
      if (rd) { starsAt(g, 7.9 * u, y + rh * 0.74, 0.52 * u, st); ctext(g, '▶ ' + ORG[id].game, 11.6 * u, y + rh * 0.74, 0.98 * u, '#6b4a30', 700, 'left', 16 * u); }
      else ctext(g, ln('скоро', 'soon'), 7.2 * u, y + rh * 0.72, 0.85 * u, '#8a6a48', 800, 'left');
      const pw = ctext(g, String(pageNo('p:' + id, true)), W - 1.4 * u, y + rh * 0.34, 1.35 * u, C.ink, 900, 'right');
      leader(g, 7.2 * u + tw + 0.6 * u, W - 1.6 * u - pw - 0.4 * u, y + rh * 0.34 + 0.35 * u, u);
      g.globalAlpha = 1;
      if (i < n - 1) { g.fillStyle = 'rgba(74,46,28,.14)'; g.fillRect(1.6 * u, y + rh - 0.04 * u, W - 3.0 * u, 0.08 * u); }
    });
  } else {
    const id = k.slice(2), ch = chapOf(id);
    g.fillStyle = ch.tab; g.fillRect(W - 0.8 * u, 0, 0.8 * u, c.height);   // цветной обрез главы — у внешнего края
    g.save(); g.globalAlpha = 0.13; g.fillStyle = ch.tab; g.beginPath(); g.ellipse(0, ORG_TOP * u, 13 * u, 5.5 * u, 0, 0, 7); g.fill(); g.restore();   // пятно, на котором стоит орган
    const r = P2.rng(spreadIdx(k) * 13 + 3); g.fillStyle = ch.tab;
    for (let i = 0; i < 14; i++) { const x = (2 + r() * (PW - 4)) * u, y = (1.5 + r() * (FACT_Y.R - 3)) * u; if (x < 15 * u) continue; g.globalAlpha = 0.28; g.beginPath(); g.arc(x, y, (0.25 + r() * 0.45) * u, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    const st = save.stars[id] || 0; starsAt(g, W - 20.6 * u, 2.4 * u, 0.62 * u, st);
    ctext(g, '▶ ' + ORG[id].game, W - 21.4 * u, 4.5 * u, 0.95 * u, '#6b4a30', 800, 'left', 11 * u);
    whereInBody(g, id, W - 6.2 * u, 14.6 * u, 12.6 * u, u);
    drawFacts(g, id, 'R', u);
  }
  ctext(g, String(pageNo(k, false)), c.width - 2 * u, c.height - 1.6 * u, 1.0 * u, '#6b4a30', 800);
  paperMul(g, c); return c;
}
// левая страница: лежит плашмя, корешок справа; заголовок и картинка
function wallCanvas(k) {
  const c = mkCanvas(PW, PD), g = c.getContext('2d'), u = PPU, W = c.width, cx = W / 2 - 0.8 * u;
  pageBase(g, c, 40 + spreadIdx(k));
  const banner = (y, t1, t2, col = '#fff8ea') => { g.save(); g.translate(cx, y); g.rotate(-0.03);
    g.fillStyle = col; g.strokeStyle = 'rgba(74,46,28,.7)'; g.lineWidth = 0.08 * u; g.beginPath(); g.roundRect(-14 * u, -3.2 * u, 28 * u, 6.4 * u, 0.6 * u); g.fill(); g.stroke();
    ctext(g, t1, 0, (t2 ? -0.7 : 0) * u, 2.8 * u, C.ink, 900, 'center', 26 * u); if (t2) ctext(g, t2, 0, 1.8 * u, 1.05 * u, '#6b4a30', 700, 'center', 26 * u); g.restore(); };
  const dots = (seed, n, cols, alpha, avoid) => { const r = P2.rng(seed); for (let i = 0; i < n; i++) { const x = r() * W, y = r() * c.height; if (avoid && avoid(x, y)) continue; g.fillStyle = cols[i % cols.length]; g.globalAlpha = alpha; g.beginPath(); g.arc(x, y, (0.3 + r() * 0.6) * u, 0, 7); g.fill(); } g.globalAlpha = 1; };
  if (k === 'toc') {
    dots(11, 46, ['#f3a960', '#8fc6e8', '#9ed39a', '#c9a7e8', '#e2585b'], 0.35);
    banner(13 * u, ln('Бумажное тело', 'Paper Body'), ln('книжка-раскладушка', 'a pop-up book'));
    // все главы рисунками: по четыре в ряд (в последнем ряду — по центру)
    // много глав — пять в ряд и мельче, чтобы всё влезло над подсказкой внизу страницы
    const PR = CHAPTERS.length > 12 ? 5 : 4, nr = Math.ceil(CHAPTERS.length / PR), sx = PR === 5 ? 6.5 : 7.8, rh = Math.min(8.6, (PD - 5.6 - 20.5) / nr), is = Math.min(5.6, sx - 1.4, rh - 1.9);
    CHAPTERS.forEach((ch, i) => { const row = Math.floor(i / PR), inRow = Math.min(PR, CHAPTERS.length - row * PR), col = i % PR, x = cx + (col - (inRow - 1) / 2) * sx * u, y = (20.5 + is / 2 + row * rh) * u;
      drawArt(g, ICON[ch.id], x, y, is * u, is * u, (i % 2 ? 0.08 : -0.08));
      ctext(g, ch.name, x, y + (is * 0.5 + 0.75) * u, Math.max(0.62, 0.82 * is / 5.6) * u, '#6b4a30', 800, 'center', (sx - 0.4) * u); });
    ctext(g, ln('Тапни главу в оглавлении →', 'Tap a chapter in the contents →'), cx, (PD - 4.4) * u, 1.0 * u, '#a3341f', 800, 'center', 30 * u);
  } else if (k[0] === 'c') {
    const ch = CHAPTERS.find((x) => 'c:' + x.id === k), n = ch.pages.length;
    g.fillStyle = ch.tab; g.globalAlpha = 0.22; g.fillRect(0, 0, W, c.height); g.globalAlpha = 1;
    dots(spreadIdx(k) * 5 + 2, 30, [ch.tab, '#fff8ea'], 0.4);
    banner(6.8 * u, ch.name, ch.sub);
    // картинка главы: её органы россыпью, как на развороте энциклопедии
    const cols = n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), bw = (PW - 5) / cols, bh = Math.min(10.5, (PD - 17) / rows), top = 12.5 * u;
    ch.pages.forEach((id, i) => { const rI = Math.floor(i / cols), cI = i % cols, inRow = Math.min(cols, n - rI * cols), off = (cols - inRow) * bw / 2;
      drawArt(g, id, (1.7 + off + (cI + 0.5) * bw) * u, top + (rI + 0.5) * bh * u, (bw - 1.0) * u, (bh - 1.0) * u, ((i * 37) % 7 - 3) * 0.025); });
  } else {
    const id = k.slice(2), ch = chapOf(id);
    g.fillStyle = ch.tab; g.globalAlpha = 0.2; g.fillRect(0, 0, W, c.height); g.globalAlpha = 1;
    dots(spreadIdx(k) * 7 + 1, 40, [ch.tab, ch.tab, '#fff8ea'], 0.45, (x, y) => x > W - 15 * u && y < 14 * u);
    banner(5.6 * u, ORG[id].name, ch.name);
    drawFacts(g, id, 'L', u);
  }
  spineShade(g, c, u, true);
  ctext(g, String(pageNo(k, true)), 2 * u, c.height - 1.6 * u, 1.0 * u, '#6b4a30', 800);
  paperMul(g, c); return c;
}
function coverCanvas() {
  const c = mkCanvas(PW + 1.2, PD + 1.2), g = c.getContext('2d'), u = PPU, W = c.width;
  g.fillStyle = '#c8553a'; g.fillRect(0, 0, c.width, c.height);
  const r = P2.rng(9); for (let i = 0; i < 40; i++) { const x = r() * c.width, y = r() * c.height, rr0 = (3 + r() * 6) * u, gr = g.createRadialGradient(x, y, 0, x, y, rr0); gr.addColorStop(0, 'rgba(255,220,200,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr0, y - rr0, 2 * rr0, 2 * rr0); }
  g.strokeStyle = 'rgba(255,240,220,.8)'; g.lineWidth = 0.12 * u; g.strokeRect(1.4 * u, 1.4 * u, c.width - 2.8 * u, c.height - 2.8 * u);
  g.save(); g.translate(W / 2, 8 * u); g.rotate(-0.04); g.fillStyle = '#fff8ea'; g.beginPath(); g.roundRect(-12.5 * u, -4.4 * u, 25 * u, 8.8 * u, 0.5 * u); g.fill();
  ctext(g, ln('Бумажное', 'Paper'), 0, -1.7 * u, 3.1 * u); ctext(g, ln('тело', 'Body'), 0, 2.0 * u, 3.1 * u, '#a3341f'); g.restore();
  g.save(); g.setTransform(u * 34 / 450 * 0.62, 0, 0, u * 34 / 450 * 0.62, W / 2, 36.6 * u); drawBodyFigure(g); g.restore();
  g.save(); g.translate(W / 2, 40.2 * u); g.rotate(0.02); g.fillStyle = '#ffd36b'; g.beginPath(); g.roundRect(-10 * u, -1.6 * u, 20 * u, 3.2 * u, 0.4 * u); g.fill(); ctext(g, ln('Книжка-раскладушка', 'A pop-up book'), 0, 0, 1.3 * u); g.restore();
  paperMul(g, c); return c;
}
// холсты страниц — дорогие (~20 мс): держим несколько последних
const pageCache = new Map();
// iPhone освобождает память холста не сразу: выброшенную страницу обнуляем сами (если её не показывает ни одна текстура)
function freeCanvas(c) {
  const used = [floorTex, wallTex, ...sheets.flatMap((x) => [x.fm.map, x.bm.map])].some((t) => t && t.image === c);
  if (!used) { c.width = c.height = 0; }
}
const pageKey = (kind, k) => kind + ':' + k + ':' + ln('ru', 'en') + ':' + (k === 'toc' ? totalStars()[0] + JSON.stringify(save.quiz) : k[0] === 'c' ? chapStars(CHAPTERS.find((x) => 'c:' + x.id === k)) : (save.stars[k.slice(2)] || 0) + '/' + (save.sup[k.slice(2)] ? 1 : 0));
function pageCanvas(kind, k) {
  const key = pageKey(kind, k); let c = pageCache.get(key);
  if (c) { pageCache.delete(key); pageCache.set(key, c); return c; }
  c = kind === 'floor' ? floorCanvas(k) : wallCanvas(k); pageCache.set(key, c);
  while (pageCache.size > (MOBILE ? 16 : 40)) { const [k0, old] = pageCache.entries().next().value; pageCache.delete(k0); freeCanvas(old); }
  return c;
}
let blankC = null;
function blankCanvas() { if (blankC) return blankC; const c = mkCanvas(PW, PD), g = c.getContext('2d'); pageBase(g, c, 77); const r = P2.rng(3); g.fillStyle = 'rgba(74,46,28,.1)'; for (let i = 0; i < 14; i++) g.fillRect((3 + r() * 4) * PPU, (8 + i * 2.2) * PPU, (14 + r() * 14) * PPU, 0.35 * PPU); paperMul(g, c); g.fillStyle = 'rgba(255,250,238,.3)'; g.fillRect(0, 0, c.width, c.height); return (blankC = c); }

// ---------- сама книга: правая половина лежит, левая (с обложкой) на шарнире-корешке x = 0 ----------
const book = new THREE.Group(); H.scene.add(book);
const boardMat = paperMaterial({ color: C.red, map: H.paper.map });
function edgeTexture(h) {   // обрез: тонкие полоски страниц
  const c = document.createElement('canvas'); c.width = 16; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#f6ead2'; g.fillRect(0, 0, 16, 256);
  const r = P2.rng(4); for (let y = 0; y < 256; y += 3) { g.fillStyle = `rgba(130,96,56,${0.1 + r() * 0.16})`; g.fillRect(0, y, 16, 1); }
  const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, h * 0.9); return t;
}
function pageBlock(h) {
  const side = paperMaterial({ map: edgeTexture(h) }), flat = paperMaterial({ color: '#f4e8cf' });
  const m = new THREE.Mesh(new THREE.BoxGeometry(PW, h, PD), [side, side, flat, flat, side, side]); m.castShadow = m.receiveShadow = true; return m;
}
const board = new THREE.Mesh(new THREE.BoxGeometry(PW + 0.6, BOARD, PD + 1.2), boardMat); board.position.set(PW / 2 + 0.3, 0.12 - T - BOARD / 2, 0); board.castShadow = board.receiveShadow = true; book.add(board);
const blockB = pageBlock(T); blockB.position.set(PW / 2, 0.12 - T / 2, 0); book.add(blockB);
const spineM = new THREE.Mesh(new THREE.BoxGeometry(0.5, T * 2 + BOARD * 2 + 0.2, PD + 1.2), boardMat); spineM.position.set(-0.05, 0.14 - T - BOARD + 0.02, 0);   // корешок под сгибом
spineM.scale.y = 0.5; book.add(spineM);
const pageMat = (c) => paperMaterial({ map: tex(c), normalMap: H.paper.normalMap, normalScale: 0.4 });
// плоскость страницы, лежащей лицом вверх (правая) или лицом вниз на шарнире (левая — после поворота на π смотрит вверх)
const faceUp = (m) => { m.rotation.set(-Math.PI / 2, 0, 0); return m; };
const faceDown = (m) => { m.rotation.set(-Math.PI / 2, Math.PI, 0); return m; };
const floorMat = pageMat(blankCanvas()), floorTex = floorMat.map;
const floor = faceUp(new THREE.Mesh(new THREE.PlaneGeometry(PW, PD), floorMat));
floor.position.set(PW / 2, PAGE_Y, 0); floor.receiveShadow = true; book.add(floor);
const wallPivot = new THREE.Group(); wallPivot.position.set(0, PAGE_Y + 0.02, 0); book.add(wallPivot);
const blockT = pageBlock(T2); blockT.position.set(PW / 2, T2 / 2 + 0.01, 0); wallPivot.add(blockT);
const wallBoard = new THREE.Mesh(new THREE.BoxGeometry(PW + 0.6, BOARD, PD + 1.2), boardMat); wallBoard.position.set(PW / 2 + 0.3, T2 + 0.02 + BOARD / 2, 0); wallBoard.castShadow = wallBoard.receiveShadow = true; wallPivot.add(wallBoard);
const coverFace = faceUp(new THREE.Mesh(new THREE.PlaneGeometry(PW + 1.2, PD + 1.2), paperMaterial({ map: tex(coverCanvas()) })));
coverFace.position.set(PW / 2 + 0.3, T2 + 0.03 + BOARD, 0); coverFace.castShadow = true; wallPivot.add(coverFace);
const wallMat = pageMat(blankCanvas()), wallTex = wallMat.map; wallMat.side = THREE.FrontSide;
const wallFace = faceDown(new THREE.Mesh(new THREE.PlaneGeometry(PW, PD), wallMat));
wallFace.position.set(PW / 2, 0.0, 0); wallFace.receiveShadow = true; wallPivot.add(wallFace);
const COVER_Y = PAGE_Y + 0.02 + T2 + 0.03 + BOARD;
const book3 = { th: 0, target: 0 };
H.onStep((t, dt) => { book3.th += (book3.target - book3.th) * Math.min(1, dt * 2.6); wallPivot.rotation.z = book3.th; });
const setTex = (t, c) => { if (t.image === c) return; t.image = c; t.needsUpdate = true; };
let showing = { floor: null, wall: null };
function showSpread(k) { setTex(floorTex, pageCanvas('floor', k)); setTex(wallTex, pageCanvas('wall', k)); showing = { floor: k, wall: k }; }

// ---------- закладки глав: цветные ленточки торчат снизу из блока страниц; пройденные главы — в левой половине ----------
const RIB_W = 3.0, RIB_OUT = 2.5, RIB_IN = 1.4;
const ribbons = CHAPTERS.map((ch, i) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(RIB_OUT + RIB_IN, 0.07, RIB_W), paperMaterial({ color: ch.tab, map: H.paper.map }));
  m.castShadow = m.receiveShadow = true; m.userData.chap = i; return m;
});
const ribZ = (i) => -PD / 2 + 4 + i * (PD - 8) / (CHAPTERS.length - 1);   // сверху вниз по обрезу
function placeRibbons(upto) {      // главы 0..upto — уже перелистаны влево
  const n = CHAPTERS.length;
  ribbons.forEach((m, i) => {
    const x = PW + (RIB_OUT - RIB_IN) / 2;
    if (i <= upto) { wallPivot.add(m); m.position.set(x, T2 * (0.15 + 0.7 * (upto - i) / Math.max(1, n - 1)), ribZ(i)); }
    else { book.add(m); m.position.set(x, 0.12 - T * (0.12 + 0.76 * (i - upto - 1) / Math.max(1, n - 1)), ribZ(i)); }
  });
}
placeRibbons(-1);

// ---------- перелистывание: листы на шарнире-корешке, справа налево ----------
const FLIP_DUR = 0.8, FLIP_GAP = 0.12, sheets = [];   // 2.27.4: друг попросил листать медленнее (было 0.62)
function sheet(i) {
  if (sheets[i]) return sheets[i];
  const piv = new THREE.Group(); piv.position.set(0, PAGE_Y + 0.02, 0); piv.visible = false; book.add(piv);
  const fm = pageMat(blankCanvas()), bm = pageMat(blankCanvas());
  fm.side = bm.side = THREE.FrontSide;   // бумага по умолчанию двусторонняя: изнанка второй стороны просвечивала тёмным
  const geo = new THREE.PlaneGeometry(PW, PD);
  const front = faceUp(new THREE.Mesh(geo, fm)); front.position.set(PW / 2, 0.004, 0);
  const back = faceDown(new THREE.Mesh(geo, bm)); back.position.set(PW / 2, 0, 0);
  front.castShadow = true; for (const m of [front, back]) { m.receiveShadow = false; piv.add(m); }
  return (sheets[i] = { piv, fm, bm, a: 0, from: 0, to: 0, t0: 0 });
}
let flip = null;    // { list, end, onEnd }
function finishFlip() { if (!flip) return; const f = flip; flip = null; for (const s of f.list) s.piv.visible = false; f.onEnd && f.onEnd(); }
function turnTo(k, onEnd) {
  finishFlip();
  const from = showing.floor, di = spreadIdx(k) - spreadIdx(from ?? 'toc');
  if (from === null || di === 0) { showSpread(k); placeRibbons(spreadChap(k)); onEnd && onEnd(); return; }
  const fwd = di > 0, n = Math.min(4, Math.max(1, Math.round(Math.abs(di) / 2) + 1)), list = [];
  for (let i = 0; i < n; i++) {
    const s = sheet(i), first = i === 0, lastS = i === n - 1;
    setTex(s.fm.map, blankCanvas()); setTex(s.bm.map, blankCanvas());
    if (fwd) { if (first) setTex(s.fm.map, pageCanvas('floor', from)); if (lastS) setTex(s.bm.map, pageCanvas('wall', k)); }
    else { if (first) setTex(s.bm.map, pageCanvas('wall', showing.wall)); if (lastS) setTex(s.fm.map, pageCanvas('floor', k)); }
    s.from = fwd ? 0 : WALL_A; s.to = fwd ? WALL_A : 0; s.t0 = clock + i * FLIP_GAP; s.a = s.from;
    s.piv.position.y = PAGE_Y + 0.03 + (fwd ? n - 1 - i : i) * 0.012; s.piv.rotation.z = s.a; s.piv.visible = true; list.push(s);
  }
  if (fwd) setTex(floorTex, pageCanvas('floor', k)); else setTex(wallTex, pageCanvas('wall', k));
  const kk = k, ch = spreadChap(k);
  flip = { list, end: clock + (n - 1) * FLIP_GAP + FLIP_DUR, onEnd: () => { showSpread(kk); placeRibbons(ch); onEnd && onEnd(); } };
  if (!fwd) placeRibbons(ch);
  swish(0.45, 0.25, 1500 + n * 150); wake(FLIP_DUR + n * FLIP_GAP + 1);
}
H.onStep(() => {
  if (!flip) return; wake(0.4);   // на медленном экране лист не должен застыть посреди перелистывания
  for (const s of flip.list) { const u = Math.min(1, Math.max(0, (clock - s.t0) / FLIP_DUR)), e = u * u * (3 - 2 * u); s.a = s.from + (s.to - s.from) * e; s.piv.rotation.z = s.a; s.piv.position.y = PAGE_Y + 0.03 + Math.sin(s.a) * 0.3; }
  if (clock >= flip.end) finishFlip();
});

// ---------- органы и штуки к фактам (раскладушки — только на странице органа) ----------
const organs = {}, ORG_H = 12, ORG_Z = ORG_TOP - PD / 2;
const ORG_K = { lungs: 1.35, heart: 1.3, stomach: 1.3, brain: 1.15, gut: 1.3, appendix: 1.25, liver: 1.3, pancreas: 1.25, kidneys: 1.3, bladder: 1.3, bones: 1.2, muscles: 1.35, joints: 1.2, teeth: 1.15, eye: 0.9, nose: 1.15, tongue: 1.12, voice: 1.15, skin: 1.15, hair: 1.1, nails: 1.15, blood: 1.1, germs: 1.15, lymph: 1.0, tonsils: 1.05, sneeze: 1.0, temp: 0.95, nerves: 1.25, spine: 1.15, hormones: 1.15, balance: 1.2, sleep: 0.95, cells: 1.08, dna: 1.0, navel: 1.15, growth: 1.05, ages: 1.0, water: 1.05, vitamins: 1.12, plate: 1.05, energy: 1.05, pulse: 1.05, sweat: 1.05, warmup: 1.0, agility: 1.12, emotions: 1.05, fear: 1.05, anger: 1.0, laugh: 1.2, sun: 1.05, cold: 1.0, air: 1.0, noise: 1.05, bacteria: 1.0, virus: 1.0, mites: 1.2, microscope: 1.1, newborn: 1.05, renew: 1.05, aging: 1.05, longlife: 1.35, bigsmall: 1.15, fastest: 1.1, strongest: 1.1, counts: 1.15, tell: 1.15, cut: 1.1, burn: 1.1, nosebleed: 1.15, giraffe: 1.0, octopus: 1.05, elephant: 1.05, eagle: 1.1 };   // кому стать крупнее (лёгкие казались маленькими рядом с трахеей)
// Готовые органы: вырезаны и напечатаны заранее на ПК (cut/<язык>/<орган>.bin и <орган>.p.bin — штучки к фактам: контуры + картинки WebP).
// Телефону остаётся распаковать картинки. Нет файла или медленная сеть — орган режется на месте, как раньше.
const PRE = { ids: MOBILE && !Q.has('nocut') ? new Set(["ages","agility","aging","air","anger","appendix","bacteria","balance","bigsmall","bladder","blood","bones","brain","burn","cells","cold","counts","cut","dna","eagle","ear","elephant","emotions","energy","eye","fastest","fear","germs","giraffe","growth","gut","hair","heart","hormones","joints","kidneys","laugh","liver","longlife","lungs","lymph","microscope","mites","muscles","nails","navel","nerves","newborn","noise","nose","nosebleed","octopus","pancreas","plate","pulse","renew","skin","sleep","sneeze","spine","stomach","strongest","sun","sweat","teeth","tell","temp","tongue","tonsils","virus","vitamins","voice","warmup","water"]) : new Set(), packs: new Map(), on: {}, stat: { ms: [], bytes: 0, late: 0, fail: 0, flip: null },
  has(id) { return PRE.ids.has(id); },
  net(id) { let p = PRE.packs.get(id); if (p) { PRE.packs.delete(id); PRE.packs.set(id, p); return p; }
    p = fetch('./cut/' + (EN ? 'en/' : 'ru/') + id + '.bin?v=2').then((r) => { if (!r.ok) throw new Error('cut ' + r.status); return r.arrayBuffer(); }).then((b) => { PRE.stat.bytes += b.byteLength; return b; });
    p.catch(() => PRE.packs.delete(id)); PRE.packs.set(id, p); if (PRE.packs.size > 24) PRE.packs.delete(PRE.packs.keys().next().value); return p; },
  // умеет ли браузер сразу перевернуть картинку (старый Safari — нет, там переворачиваем через холст)
  flip: null, canFlip() { return PRE.flip || (PRE.flip = (async () => { try { const c = document.createElement('canvas'); c.width = 1; c.height = 2; const g = c.getContext('2d'); g.fillStyle = '#f00'; g.fillRect(0, 0, 1, 1); g.fillStyle = '#00f'; g.fillRect(0, 1, 1, 1);
    const b = await createImageBitmap(await new Promise((r) => c.toBlob(r)), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), d = document.createElement('canvas'); d.width = 1; d.height = 2; const q = d.getContext('2d'); q.drawImage(b, 0, 0); return (PRE.stat.flip = q.getImageData(0, 0, 1, 1).data[2] > 128); } catch (e) { return (PRE.stat.flip = false); } })()); },
  async pic(blob, flip) { if (flip) return createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const im = new Image(), u = URL.createObjectURL(blob); try { im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); return c; } finally { URL.revokeObjectURL(u); } },
  job: {}, load(id) { return PRE.job[id] || (PRE.job[id] = PRE.load0(id).finally(() => delete PRE.job[id])); },
  async load0(id) { if (PRE.on[id] || organs[id]) return; const t = performance.now(), { m, bm } = await PRE.open(id);
    if (organs[id] || orgPend[id]) { bm.forEach((b) => b.close && b.close()); PRE.stat.late++; return; }   // пока качали, орган уже вырезали на месте
    PRE.lay(m, bm);
    PRE.on[id] = { keys: Object.keys(m.rec), bm }; PRE.stat.ms.push([id, Math.round(performance.now() - t)]); for (const x of Object.keys(PRE.on).slice(0, -3)) PRE.drop(x); },
  async open(name) { const [buf, flip] = await Promise.all([PRE.net(name), PRE.canFlip()]), n = new DataView(buf).getUint32(0, true), m = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); let o = 4 + n;
    const bl = m.len.map((l) => { const b = new Blob([new Uint8Array(buf, o, l)], { type: 'image/webp' }); o += l; return b; }); return { m, bm: await Promise.all(bl.map((b) => PRE.pic(b, flip))) }; },
  lay(m, bm, skip) { for (const [k, r] of Object.entries(m.rec)) if (!skip || !skip(k)) P2.CUT.play[k] = r.pts ? r : { ...r, canvas: bm[r.c], glow: r.g == null ? null : bm[r.g] }; },
  // штучки к фактам: держим готовыми только для открытого органа
  pr: null, async loadProps(id) { if (!PRE.has(id) || (PRE.pr && PRE.pr.id === id)) return; PRE.dropProps(); const me = PRE.pr = { id, bm: [], own: new Map() };
    try { const { m, bm } = await PRE.open(id + '.p'); if (PRE.pr !== me) { bm.forEach(PRE.shut); return; } const made = (k) => !!props[k.slice(2, k.indexOf('#'))];
      for (const [k, r] of Object.entries(m.rec)) if (!r.pts) for (const j of [r.c, r.g]) if (j != null) { if (made(k)) PRE.shut(bm[j]); else me.own.set(bm[j], k.slice(2, k.indexOf('#'))); }
      PRE.lay(m, bm, made); PRE.stat.props = (PRE.stat.props || 0) + 1; } catch (e) { PRE.stat.fail++; if (PRE.pr === me) PRE.pr = null; } },
  shut(b) { if (b.close) b.close(); else b.width = b.height = 0; },
  usedProp(key) { for (const k of Object.keys(P2.CUT.play)) if (k.startsWith('p:' + key + '#')) delete P2.CUT.play[k]; if (PRE.pr) for (const [b, k] of PRE.pr.own) if (k === key) PRE.pr.own.delete(b); },   // картинки теперь у штучки, их закроет dropHinge
  dropProps() { const x = PRE.pr; PRE.pr = null; if (!x) return; for (const k of Object.keys(P2.CUT.play)) if (k.startsWith('p:' + x.id + ':')) delete P2.CUT.play[k]; for (const b of x.own.keys()) PRE.shut(b); },
  used(id) { const x = PRE.on[id]; if (!x) return; delete PRE.on[id]; for (const k of x.keys) delete P2.CUT.play[k]; },   // картинки теперь принадлежат органу, их закроет dropHinge
  drop(id) { const x = PRE.on[id]; if (!x || orgPend[id]) return; PRE.used(id); x.bm.forEach((b) => b.close ? b.close() : (b.width = b.height = 0)); },
  ready(id, ms) { return Promise.race([PRE.load(id).catch((e) => { PRE.stat.fail++; console.info('cut', id, e.message); }), new Promise((r) => setTimeout(r, ms))]); },
  need(id) { return PRE.has(id) && !organs[id] && !orgPend[id] && !PRE.on[id]; } };
const orgPend = {};   // органы, которые вырезаются заранее по слою: { layers, h, s, hs }
function orgStart(id) { P2.cutCtx("s:" + id); const { layers, h } = buildOrgan(id); P2.cutCtx(""); return (orgPend[id] = { id, layers, h, s: ORG_H * (ORG_K[id] || 1) / h, hs: [] }); }
function orgLayer(st) { P2.cutCtx("l:" + st.id + ":" + st.hs.length); const i = st.hs.length, l = st.layers[i], s = st.s;
  const hh = H.popup(l.pts, l.paint, { x: l.dx * s, z: ORG_Z + l.dz * s, yaw: l.yaw || 0, scale: s, order: 1 + i * 0.01, level: true, res: Math.min(0.8, 0.8 * (s / 0.85) ** 2) });   // плотность текстуры = 40·res/s² пикс на единицу мира: мелкий масштаб (большой рисунок, как у сердца) давал в 2–3 раза больше пикселей
  P2.cutCtx(""); hh.group.visible = false; st.hs.push(hh); if (st.hs.length === st.layers.length) PRE.used(st.id); }
function dropPend(id) { const st = orgPend[id]; if (!st) return; delete orgPend[id]; for (const h of st.hs) dropHinge(h); PRE.drop(id); }
function buildOn(id) {
  if (MOBILE) touchOrgan(id);
  if (organs[id]) return organs[id];
  const st = orgPend[id] || orgStart(id); delete orgPend[id];
  while (st.hs.length < st.layers.length) orgLayer(st);
  let x0 = 1e9, x1 = -1e9; for (const l of st.layers) for (const [px] of l.pts) { x0 = Math.min(x0, px + l.dx); x1 = Math.max(x1, px + l.dx); }
  return (organs[id] = { hs: st.hs, top: st.h * st.s, x: 0, z: ORG_Z, half: Math.max(-x0, x1) * st.s });
}
// телефон: все 70 органов с штуками — это ~86 Мпикс текстур, iPhone закрывает вкладку. Держим только последние KEEP
const KEEP = MOBILE ? 5 : 1e9, usedOrg = [], SHARED_TX = new Set([H.paper.map, H.paper.normalMap]);
function touchOrgan(id) { const i = usedOrg.indexOf(id); if (i >= 0) usedOrg.splice(i, 1); usedOrg.push(id); trimOrgans(); }
const propKeys = (id) => Object.keys(props).filter((k) => k.slice(0, k.lastIndexOf(':')) === id);
const restH = (h) => h.p <= 0.03 && !h.open && !h.pending;
function dropHinge(h) {
  if (h.group.parent) h.group.parent.remove(h.group); const i = H.hinges.indexOf(h); if (i >= 0) H.hinges.splice(i, 1);
  h.group.traverse((o) => { if (o.geometry) o.geometry.dispose();
    for (const m of [].concat(o.material || [])) { for (const k of ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'alphaMap', 'bumpMap']) { const t = m[k];
      if (t && !SHARED_TX.has(t)) { t.dispose(); if (t.image && t.image.getContext) t.image.width = t.image.height = 0; else if (t && t.image && t.image.close) t.image.close(); } } m.dispose(); } });
}
function trimOrgans() {
  for (let j = 0; usedOrg.length > KEEP && j < usedOrg.length;) { const id = usedOrg[j], pk = propKeys(id);
    if (id === curOrgan || !organs[id] || !organs[id].hs.every(restH) || !pk.every((k) => restH(props[k].h))) { j++; continue; }
    for (const k of pk) { if (curProp === k) curProp = null; dropHinge(props[k].h); delete props[k]; }
    for (const h of organs[id].hs) dropHinge(h); delete organs[id]; usedOrg.splice(j, 1); }
}
if (MOBILE) setInterval(() => { try { trimOrgans(); } catch (e) { console.warn('trim', e); } }, 2500);
const props = {};
function propOn(id, i) {
  const key = id + ':' + i; if (props[key]) return props[key];
  const o = buildOn(id), col = chapOf(id)?.tab || '#a3341f'; P2.cutCtx('p:' + key); const { pts, paint, size } = buildProp(id, i, FACTS[id][i], P2.shade(col, -0.15));
  let y1 = 0, x0 = 1e9, x1 = -1e9; for (const [px, py] of pts) { y1 = Math.max(y1, py); x0 = Math.min(x0, px); x1 = Math.max(x1, px); }
  const k = size / y1, side = factLayout(id).L.some((c) => c.kind === 'fact' && c.i === i) ? -1 : 1, half = (x1 - x0) / 2 * k;   // штука встаёт с той стороны, где напечатан её факт
  const x = o.x + side * (o.half * 0.55 + half * 0.85), z = o.z + 3.4;
  const h = H.popup(pts, paint, { x: x - (x0 + x1) / 2 * k, z, yaw: -side * 0.12, scale: k, order: 1.6, level: true, res: 0.7 }); P2.cutCtx(''); if (PRE.usedProp) PRE.usedProp(key);
  return (props[key] = { h, x, z, top: size, half });
}
H.onStep(() => {
  for (const id in organs) for (const h of organs[id].hs) h.group.visible = h.p > 0.03 || h.open > 0;
  for (const key in props) { const h = props[key].h; h.group.visible = h.p > 0.03 || h.open > 0; }
});

// ---------- камера ----------
function coverShot() {   // закрытая книга на весь экран (по ширине на телефоне, по высоте на широком экране)
  const t = Math.tan(THREE.MathUtils.degToRad(H.camera.fov / 2)), a = H.frame?.aspect || H.camera.aspect;
  const d = Math.max((PD + 1.2) / 2 / t, (PW + 2.4) / 2 / (t * a)) * 1.02;
  return { tgt: [PW / 2 + 1.0, COVER_Y, 0], dist: d, pitch: 86, azim: 0, lift: 0 };
}
// разворот целиком: на телефоне по ширине страницы, на широком экране — чтобы влезли страница и закладки по высоте
// на телефоне — правая страница целиком и край левой; на широком экране — весь разворот
// невысокий альбомный экран: книга встаёт между колонками кнопок оглавления слева и справа
function sideGaps() { let L = 0, R = 0; const vis = (id) => { const e = document.getElementById(id); return e && e.getClientRects().length ? e.getBoundingClientRect() : null; };
  for (const id of ['bNew', 'bDaily', 'bDoc', 'bMus', 'bToc']) { const r = vis(id); if (r && r.bottom > innerHeight * 0.35) L = Math.max(L, r.right); }
  for (const id of ['bAw', 'bHuman', 'bClose', 'bVoice']) { const r = vis(id); if (r && r.bottom > innerHeight * 0.35) R = Math.max(R, innerWidth - r.left); }
  return [L, R]; }
const pageShot = () => { const a = H.frame?.aspect || H.camera.aspect;
  if (a >= 1.2 && innerHeight < 560) { const t = Math.tan(THREE.MathUtils.degToRad(H.camera.fov / 2)), [L, R] = sideGaps(), f = Math.max(0.5, (innerWidth - L - R - 12) / innerWidth), d = Math.max(118, (PW + 3) / (t * a * f));
    return { tgt: [(R - L) / innerWidth * d * t * a, 0, 0.5], dist: d, pitch: 60, azim: 0, lift: 0.02 }; }
  return a < 0.8 ? { tgt: [PW * 0.45, 0, 1.5], dist: 112, pitch: 62, azim: 0, lift: 0.04 } : { tgt: [0, 0, 0.5], dist: a < 1.2 ? 150 : 118, pitch: 60, azim: 0, lift: 0.02 }; };
const SHOTS = { get toc() { return pageShot(); }, get chap() { return pageShot(); } };
// разворот органа целиком (на телефоне мелко — тап по факту подвозит к нему камеру)
const spreadShot = () => { const a = H.frame?.aspect || H.camera.aspect, t = Math.tan(THREE.MathUtils.degToRad(H.camera.fov / 2));
  if (a >= 0.8 && sideW()) { const R = sideW(), f = (innerWidth - R) / innerWidth, d = Math.max(118, (PW + 3) / (t * a * f)); return { tgt: [R / innerWidth * d * t * a, 0, 1.5], dist: d, pitch: 60, azim: 0, lift: 0.1 }; }
  return a < 0.8 ? { tgt: [0, 0, 1], dist: (PW + 2.6) / (t * a), pitch: 62, azim: 0, lift: 0.1 } : { tgt: [0, 0, 1.5], dist: Math.max(a < 1.2 ? 150 : 118, (PW + 3) / (t * a)), pitch: 60, azim: 0, lift: 0.1 }; };
// невысокий альбомный экран (телефон боком): кнопки страницы стоят колонкой справа, кадр сдвигаем влево
const sideW = () => (innerWidth > innerHeight * 1.2 && innerHeight < 560) ? Math.round(Math.min(230, innerWidth * 0.26)) : 0;
const factWorld = (c) => ({ x: (c.side === 'L' ? c.x0 - PW : c.x0) + c.w / 2, z: c.y0 + c.h / 2 - PD / 2 });
function factShot(c) { const a = H.frame?.aspect || H.camera.aspect, t = Math.tan(THREE.MathUtils.degToRad(H.camera.fov / 2)), p = factWorld(c);
  const o = buildOn(cur), pr = c.kind === 'fact' ? propOn(cur, c.i) : null, cx0 = c.side === 'L' ? c.x0 - PW : c.x0;
  let x0 = Math.min(cx0, o.x - o.half), x1 = Math.max(cx0 + c.w, o.x + o.half);
  if (pr) { x0 = Math.min(x0, pr.x - pr.half); x1 = Math.max(x1, pr.x + pr.half); }
  const zTop = o.z - 1, zBot = c.y0 + c.h - PD / 2 + 0.6, P = 62, sp = Math.sin(THREE.MathUtils.degToRad(P)), cp = Math.cos(THREE.MathUtils.degToRad(P));
  const hv = (zBot - zTop) * sp + o.top * cp + 2;     // высота кадра: от верха органа до низа карточки
  const R = sideW(), f = (innerWidth - R) / innerWidth, d = Math.max((x1 - x0 + 5) / 2 / (t * a * f), hv / 2 / t / 0.7);
  return { tgt: [(x0 + x1) / 2 + R / innerWidth * d * t * a, o.top * 0.25, (zTop + zBot) / 2], dist: d, pitch: P, azim: 0, lift: a < 0.8 ? 0.12 : 0.08 }; }
// крупный план раскладушки по тапу: камера подъезжает и держится, пока не тапнешь мимо или по ней снова
const ORG_ZOOM = { kind: 'organ' };
const organClose = (id) => { const o = buildOn(id); return { tgt: [o.x, o.top * 0.52, o.z], dist: H.frame.aspect < 0.8 ? Math.max(28, o.half * 5) : Math.max(24, o.top * 2.2), pitch: 14, azim: -0.1, lift: 0.3 }; };
const organShot = (id) => { const o = buildOn(id); return { tgt: [o.x, o.top * 0.5, o.z], dist: H.frame.aspect < 0.8 ? 44 : 64, pitch: 34, azim: 0, lift: 0.4 }; };
const cam = { from: coverShot(), to: coverShot(), t0: 0, dur: 1, now: coverShot() };
const ease = (u) => (u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u));
let clock = 0;
function shot(target, dur = 1.6, delay = 0) { wake(dur + delay + 0.6); cam.from = { ...cam.now, tgt: [...cam.now.tgt] }; cam.to = typeof target === 'string' ? SHOTS[target] : target; cam.t0 = clock + delay; cam.dur = dur; }
const liftK = (v) => (H.frame.aspect < 0.8 || v > 0.2 ? v : v * 0.25);   // страница органа: панель фактов снизу на любом экране
H.setCameraController((t, dt, ctx) => {
  clock = t;
  const u = ease((t - cam.t0) / cam.dur), a = cam.from, b = cam.to, L = (p, q) => p + (q - p) * u;
  const c = { tgt: a.tgt.map((v, i) => L(v, b.tgt[i])), dist: L(a.dist, b.dist), pitch: L(a.pitch, b.pitch), azim: L(a.azim, b.azim), lift: L(a.lift ?? 0.1, b.lift ?? 0.1) };
  cam.now = c;
  ctx.camera.position.set(...polarCameraPos({ target: c.tgt, azim: c.azim, pitchDeg: c.pitch, dist: c.dist, time: t, drift: 0.2 }));
  const k = liftK(c.lift) * c.dist * Math.tan(THREE.MathUtils.degToRad(ctx.camera.fov / 2)) * 2;
  ctx.camera.lookAt(c.tgt[0], c.tgt[1] - k * Math.cos(THREE.MathUtils.degToRad(c.pitch)), c.tgt[2]);
  ctx.target.set(...c.tgt); ctx.setFocus(...c.tgt);
  ctx.fitShadow(ctx.lights, new THREE.Vector3(c.tgt[0], 0, c.tgt[2]));
});

// ---------- орган на странице и штука к факту ----------
let curOrgan = null, curProp = null;
function setOrgan(id) { wake(3);
  if (curOrgan && curOrgan !== id) { organs[curOrgan].hs.forEach((h) => H.fold(h, false)); setFact(null, -1); }
  if (id && curOrgan !== id) buildOn(id).hs.forEach((h, i) => H.fold(h, true, 0.1 + i * 0.12));
  curOrgan = id; if (id) setTimeout(() => { if (curOrgan === id) PRE.loadProps(id); }, 700);
}
function setFact(id, i, noCam) { wake(2.6);
  if (curProp && curProp !== id + ':' + i && props[curProp]) H.fold(props[curProp].h, false);
  curProp = null;
  if (!id || i < 0) return;
  const o = buildOn(id), p = propOn(id, i); curProp = id + ':' + i;
  H.fold(p.h, true, 0.25);
  if (noCam) return;
  const l = Math.min(o.x - o.half, p.x - p.half), r = Math.max(o.x + o.half, p.x + p.half), cx = (l + r) / 2, w = r - l + 1.5;
  const narrow = H.frame.aspect < 0.8 ? 2.25 / H.frame.aspect * 0.5 : 1.3;
  shot({ tgt: [cx, Math.max(o.top, p.top) * 0.45, (o.z + p.z) / 2], dist: Math.max(H.frame.aspect < 0.8 ? 44 : 64, w * narrow), pitch: 34, azim: cx * 0.01, lift: 0.4 }, 1.3);
}
// ---------- живые раскладушки: орган на странице двигается, пока она открыта ----------
// Кадры рисуются только на странице органа и реже обычного (LIVE_FPS): телефон не греется, как при перелистывании.
const LIVE_FPS = 30;
const pulse = (u, c, w) => Math.exp(-(((u - c) / w) ** 2));
const beatAt = (t) => { const u = (t % 0.85) / 0.85; return pulse(u, 0.07, 0.05) + 0.55 * pulse(u, 0.3, 0.055); };   // «тук-тук», ~70 ударов в минуту
function cardOf(h) { const c = h.pivot.children[0]; if (!c.userData.base) c.userData.base = { p: c.position.clone(), s: c.scale.clone() }; return c; }
function squeeze(c, kx, ky, cx, cy) { const B = c.userData.base; c.scale.set(B.s.x * kx, B.s.y * ky, B.s.z); c.position.set(B.p.x + B.s.x * (1 - kx) * cx, B.p.y + B.s.y * (1 - ky) * cy, B.p.z); }
// поворот слоя в своей плоскости вокруг точки рисунка (cx, cy): рука машет вокруг плеча
function swing(c, a, cx, cy) { const B = c.userData.base; if (B.r === undefined) B.r = c.rotation.z;
  const px = B.s.x * cx, py = B.s.y * cy, rot = (r) => [Math.cos(r) * px - Math.sin(r) * py, Math.sin(r) * px + Math.cos(r) * py], [x0, y0] = rot(B.r), [x1, y1] = rot(B.r + a);
  c.rotation.z = B.r + a; c.position.set(B.p.x + x0 - x1, B.p.y + y0 - y1, B.p.z); }
const bezAt = (P, u) => { const m = 1 - u; return [0, 1].map((k) => m * m * m * P[0][k] + 3 * m * m * u * P[1][k] + 3 * m * u * u * P[2][k] + u * u * u * P[3][k]); };
const lineAt = (P, u) => [P[0][0] + (P[1][0] - P[0][0]) * u, P[0][1] + (P[1][1] - P[0][1]) * u];
const polyAt = (P, u) => { let L = 0; const d = []; for (let i = 1; i < P.length; i++) { d.push(Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); L += d[i - 1]; }
  let r = u * L; for (let i = 0; i < d.length; i++) { if (r <= d[i] || i === d.length - 1) { const k = Math.min(1, r / d[i]); return [P[i][0] + (P[i + 1][0] - P[i][0]) * k, P[i][1] + (P[i + 1][1] - P[i][1]) * k]; } r -= d[i]; } };
// русла крови (координаты рисунка сердца в organs-pc.js): откуда течёт → куда; layer — номер слоя
const BLUE = '#a9c0f5', PINK = '#ffc0b0';
const FLOW = [
  { layer: 0, at: (u) => lineAt([[-3.6, 22.2], [-3.6, 10]], u), col: BLUE, n: 4, v: 0.4, r: 0.75 },                                  // верхняя полая вена: из тела в сердце
  { layer: 0, at: (u) => bezAt([[0.6, 9], [0.4, 20.6], [6.6, 20.8], [6.4, 8]], u), col: PINK, n: 6, v: 0.4, r: 0.8, beat: 1 },       // аорта: из сердца в тело
  { layer: 0, at: (u) => lineAt([[3.4, 19.4], [3.4, 23.2]], u), col: PINK, n: 2, v: 0.7, r: 0.55, beat: 1 },
  { layer: 0, at: (u) => lineAt([[1.4, 18.4], [0.9, 22.6]], u), col: PINK, n: 1, v: 0.7, r: 0.5, beat: 1 },
  { layer: 0, at: (u) => lineAt([[5.2, 18.6], [5.9, 22.4]], u), col: PINK, n: 1, v: 0.7, r: 0.5, beat: 1, ph: 0.5 },
  { layer: 0, at: (u) => lineAt([[8.8, 11.3], [6.4, 11.3]], u), col: PINK, n: 1, v: 0.5, r: 0.5 },                                   // из лёгких в сердце
  { layer: 1, at: (u) => polyAt([[1.6, 9], [2.0, 15], [0.4, 16.3], [-2.0, 15.6]], u), col: BLUE, n: 3, v: 0.4, r: 0.7, beat: 1 },   // из сердца в лёгкие
  { layer: 1, at: (u) => polyAt([[1.6, 9], [2.0, 15], [4.6, 16.5], [8.4, 15.4]], u), col: BLUE, n: 3, v: 0.4, r: 0.7, beat: 1, ph: 0.5 },
];
let dotGeo = null, blobGeo = null;   // blobGeo: кругляш-микроб вместо стрелки (f.dot)
function flowDots(card, layer, list = FLOW) {
  if (card.userData.dots) return card.userData.dots;
  dotGeo = dotGeo || new THREE.ShapeGeometry(new THREE.Shape([[-0.9, -0.28], [0.05, -0.28], [0.05, -0.7], [0.95, 0], [0.05, 0.7], [0.05, 0.28], [-0.9, 0.28]].map(([x, y]) => new THREE.Vector2(x, y))));   // стрелка по течению
  const dots = [];
  for (const f of list.filter((f) => f.layer === layer)) { const mat = new THREE.MeshBasicMaterial({ color: f.col, transparent: true, opacity: 0.9, depthWrite: false });
    blobGeo = blobGeo || new THREE.CircleGeometry(0.62, 14);
    for (let i = 0; i < f.n; i++) { const m = new THREE.Mesh(f.dot ? blobGeo : dotGeo, mat); m.renderOrder = 5; card.add(m); dots.push({ m, f, ph: (i + (f.ph || 0)) / f.n, acc: 0 }); } }
  return (card.userData.dots = dots);
}
function runDots(card, layer, open, push, dt) {
  for (const d of flowDots(card, layer)) { const f = d.f, sp = f.v * (f.beat ? 0.55 + push * 1.8 : 1); d.acc += sp * dt * 0.6; const u = (d.ph + d.acc) % 1;
    const [x, y] = f.at(u), [x2, y2] = f.at(Math.min(1, u + 0.01)); d.m.position.set(x, y, 0.16); d.m.rotation.z = Math.atan2(y2 - y, x2 - x);
    d.m.visible = open > 0.6; const k = Math.min(1, u * 7, (1 - u) * 7); d.m.scale.set(f.r * k, f.r * k, 1); }
}
// воздух в лёгких (координаты lungs в organs-pc.js): 0 — трахея, 1 — правое, 2 — левое (ветви LUNG_BR), 3 — лупа с альвеолами
const AIR = '#eef8ff';
const AIRFLOW = [
  { layer: 0, at: (u) => lineAt([[0, 20.8], [0, 12.2]], u), col: AIR, n: 3, r: 0.85 },
  { layer: 0, at: (u) => polyAt([[0, 11.8], [-1.8, 10.6], [-4.2, 9.2]], u), col: AIR, n: 1, r: 0.7, ph: 0.3 },
  { layer: 0, at: (u) => polyAt([[0, 11.8], [2.2, 11.0], [4.4, 9.6]], u), col: AIR, n: 1, r: 0.7, ph: 0.8 },
  ...['R', 'L'].flatMap((k, j) => LUNG_BR[k].map((P, i) => ({ layer: 1 + j, at: (u) => polyAt(P, u), col: AIR, n: P.length > 2 ? 2 : 1, r: P.length > 2 ? 0.62 : 0.5, ph: i * 0.23 }))),
  { layer: 3, at: (u) => bezAt([[-3.6, 10.4], [-2.4, 11.6], [-1.4, 12.4], [-0.6, 13.0]], u), col: AIR, n: 1, r: 0.5 },
];
// поток со знаком: v > 0 — по пути вперёд (вдох), v < 0 — назад (выдох); стрелки тают, когда воздух стоит (кроме steady: медленный, но всегда вперёд)
function runAir(card, layer, open, v, dt, list = AIRFLOW) {   // f.v0 — своя постоянная скорость потока (пот, чешуйки), не зависит от v
  for (const d of flowDots(card, layer, list)) { const f = d.f, sp = f.v0 !== undefined ? f.v0 * open : v; d.acc += sp * dt; const u = (((d.ph + d.acc) % 1) + 1) % 1;
    const [x, y] = f.at(u), [x2, y2] = f.at(Math.min(1, u + 0.01)); d.m.position.set(x, y, 0.16); d.m.rotation.z = Math.atan2(y2 - y, x2 - x) + (sp < 0 ? Math.PI : 0);
    const k = (f.loop ? 1 : Math.min(1, u * 7, (1 - u) * 7)) * (f.steady ? 1 : Math.min(1, Math.abs(sp) * 5)); d.m.visible = open > 0.6 && k > 0.05; d.m.scale.set(f.r * k, f.r * k, 1); }
}
// еда в желудке (координаты STOM в organs-pc.js): 0 — пищевод и двенадцатиперстная кишка, 1 — желудок изнутри
const FOOD = '#fff1c2';
const STOMACH = [
  { layer: 0, at: (u) => lineAt(STOM.eso, u), col: FOOD, n: 2, r: 0.75 },
  { layer: 0, at: (u) => polyAt(STOM.duo, u), col: FOOD, n: 3, r: 0.6, ph: 0.2 },
  { layer: 1, at: (u) => { const [cx, cy, rx, ry] = STOM.mix, a = Math.PI * 2 * u + 1.2; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; }, col: FOOD, n: 4, r: 0.65, loop: true },
  { layer: 1, at: (u) => polyAt(STOM.out, u), col: FOOD, n: 2, r: 0.55, ph: 0.4 },
];
// сигналы в мозге (координаты BRAIN в organs-pc.js): 0 — зрительный нерв, 1 — большой мозг, 2 — лупа с нейронами
const SPARK = '#fff09a';
const BRAINFLOW = [
  { layer: 0, at: (u) => polyAt(BRAIN.optic, u), col: SPARK, n: 2, r: 0.6 },
  { layer: 1, at: (u) => polyAt([[-1.0, 6.6], [3.0, 8.4], [7.4, 10.4]], u), col: SPARK, n: 2, r: 0.6 },                       // от глаза в затылок
  { layer: 1, at: (u) => bezAt([[7.2, 12.4], [5.6, 17.4], [-3.4, 17.6], [-5.4, 12.6]], u), col: SPARK, n: 3, r: 0.6, ph: 0.3 },   // по коре вперёд, ко лбу
  { layer: 1, at: (u) => polyAt([[-4.6, 11.2], [-0.8, 9.0], [2.2, 6.6], [2.4, 0.8]], u), col: SPARK, n: 3, r: 0.6, ph: 0.6 },    // команда вниз, к телу
  { layer: 2, at: (u) => polyAt(BRAIN.axon, u), col: SPARK, n: 2, r: 0.5 },
];
const THINK = 4.0, LOBE_ORDER = ['oc', 'te', 'pa', 'fr'];   // вижу → слышу → чувствую → решаю
function lobeGlow(card) {
  if (card.userData.glow) return card.userData.glow;
  return (card.userData.glow = LOBE_ORDER.map((k) => { const P = BRAIN.lobes[k], cx = P.reduce((a, p) => a + p[0], 0) / P.length, cy = P.reduce((a, p) => a + p[1], 0) / P.length;   // чуть меньше доли: кромка остаётся видна
    const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(cx + (x - cx) * 0.93, cy + (y - cy) * 0.93)))),
      new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.z = 0.1; m.renderOrder = 4; card.add(m); return m; }));
}
// еда в кишечнике (координаты GUT в organs-pc.js): 0 — толстая кишка, 1 — тонкая, 2 — лупа с ворсинками
const GUTFLOW = [
  { layer: 0, at: (u) => polyAt(GUT.colon, u), col: '#f3d29a', n: 5, r: 0.8, steady: 1 },
  { layer: 1, at: (u) => polyAt(GUT.small, u), col: FOOD, n: 10, r: 0.62, steady: 1 },
  ...GUT.villi.map((x, i) => ({ layer: 2, at: (u) => lineAt([[x, 17.6], [x, 11.2]], u), col: '#ffe27a', n: 1, r: 0.45, ph: i * 0.27 })),   // полезное — в ворсинку
  { layer: 2, at: (u) => lineAt([[-3.8, 10.45], [3.8, 10.45]], u), col: '#ffb0a0', n: 2, r: 0.42 },                                    // и с кровью дальше
];
// аппендикс (координаты APP в organs-pc.js): 0 — толстая и тонкая кишка, 1 — аппендикс, 2 — лупа; микробы — кругляши, плавают туда-сюда
const GERM = '#86c763';
const swim = (P, a, b, wob) => (u) => { const k = a + (b - a) * (0.5 - 0.5 * Math.cos(Math.PI * 2 * u)), [x, y] = polyAt(P, k); return [x + Math.sin(u * 37) * wob, y + Math.cos(u * 29) * wob]; };
const APPFLOW = [
  { layer: 0, at: (u) => lineAt(APP.colon, u), col: FOOD, n: 3, r: 0.85, steady: 1 },
  { layer: 0, at: (u) => polyAt(APP.ileum, u), col: FOOD, n: 2, r: 0.7, steady: 1 },
  ...[[0.12, 0.95, 0], [0.2, 0.9, 0.35], [0.1, 0.8, 0.6], [0.3, 0.98, 0.8]].map(([a, b, ph]) => ({ layer: 1, at: swim(APP.tube, a, b, 0.18), col: GERM, n: 1, r: 0.42, ph, loop: true, steady: 1, dot: 1 })),
  ...[[-1.0, 15.0, 2.0], [1.2, 13.0, 1.6], [-0.4, 12.4, 2.6]].map(([cx, cy, r], i) => ({ layer: 2, at: (u) => { const a = Math.PI * 2 * u * (i % 2 ? -1 : 1) + i; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.7]; }, col: GERM, n: 2, r: 0.5, ph: i * 0.3, loop: true, steady: 1, dot: 1 })),
];
// печень (координаты LIV в organs-pc.js): 0 — сосуды позади, 1 — сама печень, 2 — желчный пузырь и кишка, 3 — лупа с долькой
const PURP = '#d6b6f2', BILEC = '#c2e889', POISON = '#7fd34e';
const lobAt = (k, r) => { const [cx, cy] = LIV.lob, a = k * Math.PI / 3 + Math.PI / 6; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
const LIVFLOW = [
  { layer: 0, at: (u) => lineAt(LIV.portal, u), col: PURP, n: 2, r: 0.75, steady: 1 },                                   // от кишечника — в печень
  { layer: 0, at: (u) => lineAt(LIV.artery, u), col: PINK, n: 2, r: 0.5, steady: 1, ph: 0.4 },
  { layer: 0, at: (u) => lineAt(LIV.ivc, u), col: BLUE, n: 4, r: 0.85, steady: 1 },                                      // чистая — к сердцу
  ...LIV.portalBr.map((P, i) => ({ layer: 1, at: (u) => polyAt(P, u), col: PURP, n: 1, r: 0.5, steady: 1, ph: i * 0.33 })),
  ...LIV.veinBr.map((P, i) => ({ layer: 1, at: (u) => polyAt(P, u), col: BLUE, n: 1, r: 0.5, steady: 1, ph: 0.15 + i * 0.3 })),
  ...LIV.portalBr.map((P, i) => ({ layer: 1, at: (u) => polyAt(P, u * 0.6), col: POISON, n: 1, r: 0.4, steady: 1, dot: 1, ph: 0.6 + i * 0.31 })),   // яд застревает и пропадает
  { layer: 2, at: (u) => polyAt(LIV.duct, u), col: BILEC, n: 3, r: 0.5 },                                                 // желчь — в кишку
  { layer: 2, at: (u) => lineAt(LIV.hduct, u), col: BILEC, n: 1, r: 0.42, ph: 0.5 },
  { layer: 2, at: (u) => polyAt(LIV.duo, u), col: FOOD, n: 3, r: 0.6, steady: 1 },
  ...[0, 1, 2, 3, 4, 5].map((k) => ({ layer: 3, at: (u) => lineAt([lobAt(k, 3.1), lobAt(k, 0.75)], u), col: PURP, n: 1, r: 0.38, steady: 1, ph: k * 0.17 })),   // кровь — к центру дольки
  ...[0, 1, 2, 3, 4, 5].map((k) => ({ layer: 3, at: (u) => lineAt([lobAt(k + 0.5, 0.9), lobAt(k + 0.5, 2.6)], u), col: BILEC, n: 1, r: 0.32, steady: 1, ph: 0.5 + k * 0.13 })),   // желчь — наружу
];
// поджелудочная (координаты PANC в organs-pc.js): 0 — вена позади, 1 — железа, 2 — желудок и кишка, 3 — лупа с островком
const GOLD = '#ffe27a', JUICE = '#d9f2ff';
const PANCFLOW = [
  { layer: 0, at: (u) => polyAt(PANC.vein, u), col: BLUE, n: 4, r: 0.55, steady: 1 },
  { layer: 0, at: (u) => polyAt(PANC.vein, u), col: GOLD, n: 2, r: 0.36, steady: 1, dot: 1, ph: 0.5 },                    // инсулин уплывает с кровью
  { layer: 1, at: (u) => polyAt(PANC.duct, u), col: JUICE, n: 5, r: 0.42, steady: 1 },                                     // сок — по протоку к кишке
  ...PANC.up.map((P, i) => ({ layer: 1, at: (u) => lineAt(P, u), col: GOLD, n: 1, r: 0.3, steady: 1, dot: 1, ph: i * 0.17 })),
  { layer: 2, at: (u) => polyAt(PANC.duo, u), col: FOOD, n: 5, r: 0.65, steady: 1 },
  { layer: 2, at: (u) => polyAt([PANC.papilla, ...PANC.duo.slice(19)], u), col: JUICE, n: 3, r: 0.45 },                   // сок брызгает к еде
  { layer: 3, at: (u) => polyAt(PANC.cap, u), col: '#ffffff', n: 3, r: 0.32, steady: 1 },
  { layer: 3, at: (u) => polyAt(PANC.cap.slice(10), u), col: GOLD, n: 3, r: 0.3, steady: 1, dot: 1, ph: 0.2 },
  { layer: 3, at: (u) => polyAt(PANC.mduct, u), col: JUICE, n: 2, r: 0.28, steady: 1 },
];
// почки (координаты KID в organs-pc.js): 0 — аорта, полая вена и почечные сосуды, 1 — почки и мочеточники, 2 — лупа с нефроном
const URIC = '#ffe38a';
const KIDFLOW = [
  { layer: 0, at: (u) => lineAt(KID.aorta, u), col: PINK, n: 4, r: 0.7, steady: 1 },
  { layer: 0, at: (u) => lineAt(KID.ivc, u), col: BLUE, n: 4, r: 0.75, steady: 1, ph: 0.3 },
  ...KID.rart.map((P, i) => ({ layer: 0, at: (u) => lineAt(P, u), col: PINK, n: 1, r: 0.45, steady: 1, ph: i * 0.5 })),     // грязная кровь — в почку
  ...KID.rvein.map((P, i) => ({ layer: 0, at: (u) => lineAt(P, u), col: BLUE, n: 1, r: 0.45, steady: 1, ph: 0.25 + i * 0.5 })),   // чистая — обратно
  ...KID.ureter.map((P, i) => ({ layer: 1, at: (u) => polyAt(P, u), col: URIC, n: 2, r: 0.45, ph: i * 0.5 })),               // моча — в пузырь, толчками
  ...[-1, 1].flatMap((s) => { const [cx, cy] = KID.ctr(s), pc = [cx - s * 0.75, cy - 0.2]; return KID.pyr(s).map((p, i) => ({ layer: 1, at: (u) => lineAt([p.tip, pc], u), col: URIC, n: 1, r: 0.26, steady: 1, dot: 1, ph: i * 0.19 })); }),
  { layer: 2, at: (u) => lineAt(KID.aff, u), col: PINK, n: 1, r: 0.36, steady: 1 },
  { layer: 2, at: (u) => { const a = -Math.PI * 2 * u; return [KID.glom[0] + Math.cos(a) * 0.55, KID.glom[1] + Math.sin(a) * 0.55]; }, col: '#ff8a80', n: 3, r: 0.24, loop: true, steady: 1, dot: 1 },
  { layer: 2, at: (u) => polyAt(KID.eff, u), col: PINK, n: 2, r: 0.3, steady: 1, ph: 0.3 },
  { layer: 2, at: (u) => polyAt(KID.tub, u), col: URIC, n: 5, r: 0.3, steady: 1 },                                          // отфильтрованное — по канальцу
  ...KID.back.map((P, i) => ({ layer: 2, at: (u) => lineAt(P, u), col: JUICE, n: 1, r: 0.24, steady: 1, dot: 1, ph: i * 0.5 })),   // вода — обратно в кровь
  { layer: 2, at: (u) => lineAt(KID.cduct, u), col: URIC, n: 2, r: 0.34, steady: 1 },
];
// мочевой пузырь (координаты BLAD в organs-pc.js): 0 — мочеточники и нерв, 1 — пузырь и выход, 2 — моча (без стрелок), 3 — лупа
const BLADFLOW = [
  ...BLAD.ureter.map((P, i) => ({ layer: 0, at: (u) => polyAt(P, u), col: URIC, n: 2, r: 0.45, steady: 1, ph: i * 0.5 })),   // от почек — капля за каплей
  { layer: 0, at: (u) => polyAt(BLAD.nerve, u), col: SPARK, n: 3, r: 0.55 },                                              // «пора в туалет» — в мозг
  { layer: 1, at: (u) => lineAt(BLAD.out, u), col: URIC, n: 3, r: 0.55 },
  { layer: 3, at: (u) => polyAt(BLAD.mnerve, u), col: SPARK, n: 2, r: 0.4 },
];
// кости (координаты BONE в organs-pc.js): 0 — скелет, 1 — рука, 2 — бедренная кость, 3 — лупа с костным мозгом
const RBC = '#ff9da3', RBCM = '#e5525c', WBC = '#ffffff';
const BONEFLOW = [
  { layer: 2, at: (u) => polyAt(BONE.art, u), col: PINK, n: 3, r: 0.42, steady: 1 },                                      // кровь — в кость
  ...BONE.cells.map((P, i) => ({ layer: 2, at: (u) => polyAt(P, u), col: RBC, n: 3, r: 0.32, steady: 1, dot: 1, ph: i * 0.17 })),   // новые клетки — из мозга в вену
  { layer: 2, at: (u) => polyAt(BONE.cells[0], u), col: WBC, n: 1, r: 0.3, steady: 1, dot: 1, ph: 0.5 },
  ...BONE.mout.map((P, i) => ({ layer: 3, at: (u) => polyAt(P, u), col: i === 1 ? WBC : RBCM, n: 1, r: 0.42, steady: 1, dot: 1, ph: i * 0.33 })),   // клетка-мама делит детей
  { layer: 3, at: (u) => polyAt(BONE.ves, u), col: RBCM, n: 4, r: 0.4, steady: 1, dot: 1 },
  { layer: 3, at: (u) => polyAt(BONE.ves, u), col: WBC, n: 1, r: 0.38, steady: 1, dot: 1, ph: 0.12 },
];
const HELLO = 1.3;   // взмах руки
// мышцы (координаты MUSC в organs-pc.js): 0 — стол и кость с нервом бицепса, 1 — трицепс со своим нервом, 2 — предплечье, 3 — бицепс, 4 — лупа, 5 — волокна
const MUSCFLOW = [
  { layer: 0, at: (u) => polyAt(MUSC.bNerve, u), col: SPARK, n: 3, r: 0.5 },          // «сожмись!» — бицепсу, когда рука сгибается
  { layer: 1, at: (u) => polyAt(MUSC.tNerve, u), col: SPARK, n: 3, r: 0.5 },          // и трицепсу, когда разгибается
];
const CURL = 3.4;   // подъём гантели ~1.4 с, пауза, опускание ~1.4 с
const curlAt = (t) => { const u = (t % CURL) / CURL, e = (x) => x * x * (3 - 2 * x); return u < 0.4 ? e(u / 0.4) : u < 0.5 ? 1 : u < 0.9 ? 1 - e((u - 0.5) / 0.4) : 0; };
// суставы (координаты JNT в organs-pc.js): 0 — стул и бедро со смазкой, 1 — голень, 2 — бедренная кость с шаром, 3 — таз
const JNTFLOW = [
  { layer: 0, at: (u) => { const [cx, cy, rx, ry] = JNT.fluid, a = Math.PI * 2 * u; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; }, col: '#ffffff', n: 4, r: 0.3, loop: true, dot: 1 },   // смазка перемешивается, когда колено двигается
];
const KICK = 2.6, SWAY = 3.2;   // колено машет голенью, нога в тазу качается шире и в своём ритме
// зубы (координаты TTH в organs-pc.js): 0 — верхняя челюсть, 1 — нижняя (жуёт), 2 — зуб в разрезе, 3 — лупа
const ACID = '#d4f06a';
const TTHFLOW = [
  ...TTH.canals.map((P, i) => ({ layer: 2, at: (u) => polyAt(P, u), col: PINK, n: 3, r: 0.32, steady: 1, dot: 1, ph: i * 0.5 })),   // кровь кормит зуб изнутри
  ...[[-2.9, 13.2, 1.1, 0.5], [2.9, 13.6, 0.9, 0.45], [0.2, 15.6, 1.4, 0.5]].map(([cx, cy, rx, ry], i) => ({ layer: 3, at: (u) => { const a = Math.PI * 2 * u * (i % 2 ? -1 : 1) + i; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; }, col: GERM, n: 1, r: 0.55, ph: i * 0.3, loop: true, steady: 1, dot: 1 })),   // микробы ползают к сахару
  ...TTH.acid.map((P, i) => ({ layer: 3, at: (u) => lineAt(P, u), col: ACID, n: 1, r: 0.3, steady: 1, dot: 1, ph: i * 0.33 })),   // кислота капает на эмаль
];
const CHEW = 1.2;   // жуём ~50 раз в минуту
// глаз (координаты EYE в organs-pc.js): 0 — лицо, 1 — зрачок, 2 — веко, 3 — луч, 4 — фонарик, 5 — дерево, 6 — глаз в разрезе
const LIGHTC = '#fff3b0';
const EYEFLOW = [
  ...EYE.rays.map((P, i) => ({ layer: 6, at: (u) => polyAt(P, u), col: LIGHTC, n: 3, r: 0.45, steady: 1, dot: 1, ph: i * 0.5 })),   // свет от дерева — через хрусталик на сетчатку
  { layer: 6, at: (u) => polyAt(EYE.nerve, u), col: SPARK, n: 2, r: 0.42, steady: 1 },                                             // картинка — по нерву в мозг
];
const TORCH = 4.4, BLINK = 3.7;   // фонарик то светит, то гаснет; моргаем ~16 раз в минуту
const lightAt = (t) => 0.5 + 0.5 * Math.tanh(3 * Math.sin(Math.PI * 2 * t / TORCH));
// ухо (координаты EAR в organs-pc.js): 0 — барабан, 1 — палочка, 2 — ухо в разрезе, 3 — перепонка, 4 — косточки
const EARFLOW = [
  { layer: 2, at: (u) => { const [x, y] = polyAt(EAR.sound, u); return [x, y + 0.4 * Math.sin(u * 34)]; }, col: AIR, n: 6, r: 0.42, steady: 1, dot: 1 },   // звук — волной в ухо
  { layer: 2, at: (u) => polyAt(EAR.spiral, u), col: '#ffffff', n: 4, r: 0.3, steady: 1, dot: 1 },                   // волна бежит по улитке
  { layer: 2, at: (u) => polyAt(EAR.nerve, u), col: SPARK, n: 2, r: 0.45, steady: 1 },                                // сигнал — в мозг
];
const BEAT = 1.6;   // барабан бьёт, ухо дрожит и затихает
const hitAt = (t) => { const u = (t % BEAT) / BEAT; return u < 0.08 ? u / 0.08 : Math.max(0, 1 - (u - 0.08) / 0.4); };   // 1 — палочка на коже
// нос (координаты NOSE в organs-pc.js): 0 — пирожок, 1–8 — голова слоями (8 — наружный нос, на нём воздух и запах; 7 — луковица), 9 — лупа
const SMELL = '#ffb35a';
const NOSEFLOW = [
  { layer: 8, at: (u) => polyAt(NOSE.air, u), col: AIR, n: 7, r: 0.4 },                                             // вдох — по носу в горло, выдох — обратно
  { layer: 8, at: (u) => polyAt(NOSE.smell, u), col: SMELL, n: 4, r: 0.34, dot: 1, ph: 0.12 },                        // запах поднимается к клеткам запаха
  { layer: 8, at: (u) => polyAt(NOSE.dust, u), col: '#9a9a9a', n: 1, r: 0.28, dot: 1, ph: 0.6 },                       // пылинка застревает в волосках
  { layer: 7, at: (u) => polyAt(NOSE.signal, u), col: SPARK, n: 3, r: 0.36 },                                         // «пахнет пирожком!» — в мозг
  ...NOSE.cells.map((x, i) => ({ layer: 9, at: (u) => lineAt([[x + (i % 2 ? 0.7 : -0.7), 10.4], [x, 12.2]], u), col: SMELL, n: 1, r: 0.32, steady: 1, dot: 1, ph: i * 0.21 })),   // ресничка ловит молекулу
  ...NOSE.cells.map((x, i) => ({ layer: 9, at: (u) => lineAt([[x, 14.9], [x, 17.9]], u), col: SPARK, n: 1, r: 0.32, steady: 1, ph: 0.5 + i * 0.21 })),   // сигнал — в мозг
];
// язык (координаты TNG в organs-pc.js): 0 — горло, 1 — миндалины, 2 — язык, 3 — V-ряд сосочков, 4 — леденец, 5 — полочка вкусов, 6 — лупа
const SWEET = '#ff7aa8';
const TNGFLOW = [
  { layer: 2, at: (u) => polyAt(TNG.sweet, u), col: SWEET, n: 3, r: 0.32, steady: 1, dot: 1 },                          // сладкое — на язык
  ...TNG.drops.map((P, i) => ({ layer: 6, at: (u) => lineAt(P, u), col: TNG.dropCol[i], n: 1, r: 0.3, steady: 1, dot: 1, ph: i * 0.33 })),   // вкусы тают в слюне и попадают в пору
  ...TNG.nerves.map((P, i) => ({ layer: 6, at: (u) => polyAt(P, u), col: SPARK, n: 1, r: 0.34, steady: 1, ph: i * 0.5 })),   // «вкусно!» — в мозг
];
const LICK = 1.4;
// голос (координаты VOX в organs-pc.js): 0–7 — голова в разрезе, 8 — гортань (на ней воздух), 9 — ноты, 10 — лупа, 11 и 12 — связки
const VOXFLOW = [{ layer: 8, at: (u) => polyAt(VOX.air, u), col: AIR, n: 8, r: 0.38 }];   // вдох — вниз, пение — вверх и изо рта
const SING = 4.0;   // вдох ~1.2 с, потом поём
const singAt = (t) => { const u = (t % SING) / SING; return u < 0.3 ? 1 : u < 0.36 ? 1 - (u - 0.3) / 0.06 : u > 0.94 ? (u - 0.94) / 0.06 : 0; };   // 1 — связки раскрыты (вдох)
// кожа (координаты SKIN в organs-pc.js): 0 — кожа в разрезе, 1 и 2 — волоски, 3 — палец, 4 — лупа с отпечатком
const SWEAT = '#9fd3ec', FLAKE = '#fbeee0';
const SKINFLOW = [
  { layer: 0, at: (u) => polyAt(SKIN.nerve, u), col: SPARK, n: 3, r: 0.42 },                                         // «трогают!» — по нерву в мозг
  { layer: 0, at: (u) => polyAt(SKIN.sweat, u), col: SWEAT, n: 2, r: 0.3, steady: 1, dot: 1, v0: 0.1 },               // пот выходит из поры
  ...SKIN.flakes.map((P, i) => ({ layer: 0, at: (u) => lineAt(P, u), col: FLAKE, n: 1, r: 0.28, steady: 1, v0: 0.06, ph: i * 0.37 })),   // старые клетки отшелушиваются
  { layer: 4, at: (u) => polyAt(SKIN.print, u), col: '#ffffff', n: 2, r: 0.3, steady: 1, dot: 1 },                   // по бороздкам отпечатка
];
const TICKLE = 1.8;
// волосы (координаты HAIR в organs-pc.js): 0 — кожа, 1 — фолликул, 2 — мышца, 3 — волос, 4 — линейка, 5 — лупа
const SEBUM = '#f3d36a', COLD = '#bfe3ff';
const HAIRFLOW = [
  { layer: 0, at: (u) => polyAt(HAIR.cold, u), col: COLD, n: 4, r: 0.36 },                                           // холодный ветер
  { layer: 1, at: (u) => polyAt(HAIR.blood, u), col: '#e0505a', n: 6, r: 0.26, steady: 1, dot: 1, v0: 0.08 },         // кровь приносит еду в сосочек
  { layer: 1, at: (u) => polyAt(HAIR.sebum, u), col: SEBUM, n: 2, r: 0.24, steady: 1, dot: 1, v0: 0.12, ph: 0.3 },    // сало смазывает волос
  { layer: 3, at: (u) => polyAt(HAIR.grow, u), col: '#e9c79a', n: 5, r: 0.2, steady: 1, dot: 1, v0: 0.05 },           // новые клетки толкают волос вверх
  { layer: 5, at: (u) => lineAt([[0.4, 9.9], [-0.4, 18.1]], u), col: '#ffffff', n: 2, r: 0.26, steady: 1, dot: 1, v0: 0.12 },
];
const GOOSE = 5.0;   // ~1,6 с холодно: мышца сжимается, волос встаёт
const coldAt = (t) => pulse((t % GOOSE) / GOOSE, 0.55, 0.2);
// ногти (координаты NAIL в organs-pc.js): 0 — палец, 1 — ложе, 2 — пластина, 3 — складка, 4 — пилочка, 5 — лупа
const NAILFLOW = [
  { layer: 0, at: (u) => polyAt(NAIL.blood, u), col: '#e0505a', n: 4, r: 0.24, steady: 1, dot: 1, v0: 0.1 },          // кровь
  { layer: 2, at: (u) => polyAt(NAIL.plate, u), col: '#ffffff', n: 4, r: 0.18, steady: 1, dot: 1, v0: 0.03 },         // ноготь ползёт от корня к краю
  ...NAIL.dust.map((P, i) => ({ layer: 4, at: (u) => polyAt(P, u), col: '#f3e6da', n: 2, r: 0.18, dot: 1, ph: i * 0.5 })),   // пыль от пилочки
  { layer: 5, at: (u) => lineAt([[0, 12.4], [0, 17.4]], u), col: '#ffffff', n: 2, r: 0.22, steady: 1, dot: 1, v0: 0.05 },
];
const FILE = 0.9;   // пилочка — туда-сюда
// кровь (координаты BLOOD в organs-pc.js): 0 — капилляры, 1 — сосуд, 2 — сгусток, 3 — пробирка, 4 — лупа
const RBC2 = '#c8323c', PLT = '#b48ad0', O2C = '#7fc8ff';
const BLOODFLOW = [
  ...BLOOD.lanes.map((P, i) => ({ layer: 1, at: (u) => polyAt(P, u), col: RBC2, n: 4, r: 0.4, steady: 1, dot: 1, loop: 1, ph: i * 0.13 })),   // эритроциты плывут
  { layer: 1, at: (u) => polyAt(BLOOD.wbc, u), col: '#f4eef8', n: 1, r: 0.62, steady: 1, dot: 1, loop: 1, v0: 0.05 },          // лейкоцит плывёт медленнее
  { layer: 1, at: (u) => polyAt(BLOOD.plt, u), col: PLT, n: 3, r: 0.18, steady: 1, dot: 1, v0: 0.1 },                         // тромбоциты спешат к ранке
  ...BLOOD.caps.map((P, i) => ({ layer: 0, at: (u) => polyAt(P, u), col: '#c8323c', n: 2, r: 0.16, steady: 1, dot: 1, v0: 0.09, ph: i * 0.3 })),   // кровь по капиллярам
  ...BLOOD.o2.map((P, i) => ({ layer: 4, at: (u) => lineAt(P, u), col: O2C, n: 1, r: 0.3, steady: 1, dot: 1, v0: 0.25, ph: i * 0.25 })),   // кислород садится на эритроцит
];
// иммунитет (координаты GERMS в organs-pc.js): 0 — ткань, 1 — заноза, 2 — палочка, 3 — макрофаг, 4 — кокки, 5 — лупа
const ABY = '#f2c94a';
const GERMFLOW = [
  ...GERMS.leuk.map((P, i) => ({ layer: 0, at: (u) => polyAt(P, u), col: '#f4eef8', n: 1, r: 0.42, steady: 1, dot: 1, v0: 0.12, ph: i * 0.5 })),   // лейкоциты идут к микробам
  ...GERMS.abs.map((P, i) => ({ layer: 0, at: (u) => polyAt(P, u), col: ABY, n: 2, r: 0.18, steady: 1, dot: 1, v0: 0.22, ph: i * 0.3 })),          // антитела летят к коккам
  ...GERMS.vabs.map((P, i) => ({ layer: 5, at: (u) => lineAt(P, u), col: ABY, n: 1, r: 0.26, steady: 1, dot: 1, v0: 0.2, ph: i * 0.25 })),          // и садятся на вирус
];
// лимфоузел (координаты LYMPH в organs-pc.js): 0 — приходящие сосуды, 1 — узел, 2 — ворота, 3 — лупа
const LYC = '#eef6c8';
const LYMPHFLOW = [
  ...LYMPH.aff.map((P, i) => ({ layer: 0, at: (u) => polyAt(P, u), col: LYC, n: 3, r: 0.22, steady: 1, dot: 1, v0: 0.1, ph: i * 0.3 })),   // лимфа течёт к узлу
  { layer: 0, at: (u) => polyAt(LYMPH.aff[2], u), col: GERM, n: 1, r: 0.26, steady: 1, dot: 1, v0: 0.1, ph: 0.55 },                      // с ней микроб
  ...LYMPH.sinus.map((P, i) => ({ layer: 1, at: (u) => polyAt(P, u), col: LYC, n: 3, r: 0.2, steady: 1, dot: 1, v0: 0.09, ph: i * 0.2 })),  // обтекает узел и выходит к воротам
  { layer: 1, at: (u) => polyAt(LYMPH.caught, u), col: GERM, n: 1, r: 0.24, steady: 1, dot: 1, v0: 0.1 },                                // микроб застревает в фолликуле
  { layer: 2, at: (u) => polyAt(LYMPH.eff, u), col: LYC, n: 3, r: 0.22, steady: 1, dot: 1, v0: 0.12 },                                     // чистая лимфа уходит
  ...LYMPH.mgerm.map((P, i) => ({ layer: 3, at: (u) => lineAt(P, u), col: GERM, n: 1, r: 0.3, steady: 1, dot: 1, v0: 0.15, ph: i * 0.5 })),
];
const SWELL = 6.0;
// миндалины (координаты TONS в organs-pc.js): 0 лицо, 1 нёбо, 2 и 3 миндалины, 4 язычок, 5 язык, 6 и 7 губы, 8 шпатель, 9 лупа
const TONSFLOW = [
  ...TONS.germs.map((P, i) => ({ layer: 1, at: (u) => polyAt(P, u), col: GERM, n: 1, r: 0.26, steady: 1, dot: 1, v0: 0.22, ph: i * 0.33 })),   // микробы летят к миндалинам
  ...TONS.mgerms.map((P, i) => ({ layer: 9, at: (u) => polyAt(P, u), col: GERM, n: 1, r: 0.28, steady: 1, dot: 1, v0: 0.15, ph: i * 0.5 })),   // и застревают в ямках
];
const ANGINA = 7.0;
// чих (координаты SNZ в organs-pc.js): 0–7 голова, 8 нерв, 9 рука, 10 лупа
const POLLEN = '#f5c542', DROP = '#bfe6ff';
const SNZFLOW = [
  { layer: 6, at: (u) => polyAt(SNZ.pollen, u), col: POLLEN, n: 3, r: 0.3, dot: 1 },                                  // пыльца залетает в нос
  { layer: 8, at: (u) => polyAt(SNZ.nerve, u), col: SPARK, n: 3, r: 0.34 },                                          // «щекотно!» — в центр чиха
  { layer: 5, at: (u) => polyAt(SNZ.inhale, u), col: AIR, n: 6, r: 0.36 },                                           // глубокий вдох
  { layer: 7, at: (u) => polyAt(SNZ.burstN, u), col: DROP, n: 8, r: 0.3, dot: 1 },                                   // «апчхи!» — через нос
  { layer: 7, at: (u) => polyAt(SNZ.burstM, u), col: DROP, n: 8, r: 0.3, dot: 1, ph: 0.4 },                          // и через рот — прямо в локоть
  { layer: 10, at: (u) => polyAt(SNZ.mucus, u), col: '#7a6a5a', n: 3, r: 0.18, steady: 1, dot: 1, v0: 0.08 },        // реснички гонят слизь с пылью
];
const SNEEZE = 6.0;
const smooth01 = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
// температура (координаты TEMP в organs-pc.js): 0 мозг, 1 жаркая кожа, 2 холодная кожа, 3 мышца, 4 градусник, 5 столбик
const HEATC = '#ffa24a', COLDC = '#bfe3ff';
const TEMPFLOW = [
  { layer: 0, at: (u) => polyAt(TEMP.nerveL, u), col: SPARK, n: 2, r: 0.3, steady: 1, v0: 0.4 },                     // гипоталамус: «охладиться!»
  { layer: 0, at: (u) => polyAt(TEMP.nerveR, u), col: SPARK, n: 2, r: 0.3, steady: 1, v0: 0.4, ph: 0.5 },            // «согреться!»
  { layer: 1, at: (u) => polyAt(TEMP.sweat, u), col: '#9fd3ec', n: 3, r: 0.26, steady: 1, dot: 1, v0: 0.12 },         // пот выходит и испаряется
  ...TEMP.heat.map((P, i) => ({ layer: 1, at: (u) => polyAt(P, u), col: HEATC, n: 2, r: 0.3, steady: 1, v0: 0.2, ph: i * 0.5 })),   // тепло уходит
  ...TEMP.cold.map((P, i) => ({ layer: 2, at: (u) => polyAt(P, u), col: COLDC, n: 2, r: 0.3, steady: 1, v0: 0.18, ph: i * 0.5 })),  // холод снаружи
];
const FEVER = 8.0;
// нервы (координаты NERV в organs-pc.js): 0 нейрон, 1 миелин, 2 мышца, 3 лупа
const NERVFLOW = [
  { layer: 1, at: (u) => polyAt(NERV.imp, u), col: SPARK, n: 1, r: 0.5, steady: 1, v0: 1 / 2.2 },                    // импульс от дендрита к мышце
  ...NERV.syn.map((P, i) => ({ layer: 3, at: (u) => lineAt(P, u), col: '#e0a030', n: 2, r: 0.2, steady: 1, dot: 1, v0: 0.35, ph: i * 0.33 })),   // вещество-сигнал через щель
];
const IMPULSE = 2.2;
// спинной мозг (координаты SPN в organs-pc.js): 0 позвонок, 1 мозг и нервы, 2 плечо, 3 бицепс, 4 предплечье, 5 свеча, 6 лупа
const SPNFLOW = [
  { layer: 1, at: (u) => polyAt(SPN.arc, u), col: SPARK, n: 2, r: 0.4, steady: 1, v0: 0.6 },                         // «горячо!» → спинной мозг → «убери руку!»
  { layer: 6, at: (u) => lineAt([[0.55, 10.2], [0.55, 17.8]], u), col: SPARK, n: 2, r: 0.3, steady: 1, v0: 0.3 },
];
const REFLEX = 3.0;
// гормоны (координаты HORM в organs-pc.js): 0 тело, 1 гипофиз, 2 щитовидная, 3 сердце, 4 почки с надпочечниками, 5 поджелудочная, 6 лупа
const HORMFLOW = [
  { layer: 0, at: (u) => polyAt(HORM.pit, u), col: '#b07ad8', n: 2, r: 0.22, steady: 1, dot: 1, v0: 0.12 },          // гипофиз командует другими железами
  { layer: 0, at: (u) => polyAt(HORM.thy, u), col: '#5a9ad6', n: 2, r: 0.22, steady: 1, dot: 1, v0: 0.1, ph: 0.3 },   // гормон щитовидной — по всему телу
  ...HORM.ins.map((P, i) => ({ layer: 0, at: (u) => polyAt(P, u), col: '#6ab85a', n: 2, r: 0.22, steady: 1, dot: 1, v0: 0.1, ph: i * 0.5 })),   // инсулин
  ...HORM.adren.map((P, i) => ({ layer: 4, at: (u) => polyAt(P, u), col: '#ff9a2a', n: 3, r: 0.24, dot: 1, ph: i * 0.2 })),   // адреналин — к сердцу
  ...HORM.key.map((P, i) => ({ layer: 6, at: (u) => polyAt(P, u), col: '#f2b84a', n: 1, r: 0.3, steady: 1, dot: 1, v0: 0.2, ph: i * 0.5 })),
];
const FEAR = 6.0;
// равновесие (координаты BAL в organs-pc.js): 0 человечек, 1 лабиринт, 2 нерв, 3 лупа
const BALFLOW = [
  ...BAL.canals.map((R, i) => ({ layer: 1, at: (u) => polyAt(R, u), col: '#2a7ad0', n: 3, r: 0.2, steady: 1, dot: 1, loop: 1, ph: i * 0.2 })),   // жидкость в каналах
  { layer: 2, at: (u) => polyAt(BAL.nerve, u), col: SPARK, n: 2, r: 0.32 },                                                                    // «наклонился!» — в мозг
  { layer: 3, at: (u) => polyAt(BAL.mflow, u), col: '#2a7ad0', n: 4, r: 0.24, steady: 1, dot: 1, loop: 1 },
];
const TIPSY = 3.0;
// сон (координаты SLP в organs-pc.js): 0 кровать, 1 одеяло, 2 облачко, 3 доска с гипнограммой, 4 лупа, 5 глаз под веком
const DREAMLEN = 14.0;
const SLPFLOW = [{ layer: 3, at: (u) => SLP.at(u), col: SPARK, n: 1, r: 0.38, steady: 1, v0: 1 / DREAMLEN }];   // огонёк идёт по ночи
// клетки (координаты CELL в organs-pc.js): 0 оболочка, 1 сеть, 2 ядро, 3 Гольджи, 4–5 митохондрии, 6–7 дочерние клетки, 8 подпись, 9 лупа
const CELLFLOW = [
  ...CELL.spark.map((P, i) => ({ layer: 0, at: (u) => polyAt(P, u), col: SPARK, n: 1, r: 0.22, steady: 1, dot: 1, v0: 0.45, ph: i * 0.27 })),   // энергия из митохондрий
  ...CELL.ves.map((P, i) => ({ layer: 0, at: (u) => polyAt(P, u), col: '#f0b040', n: 1, r: 0.26, steady: 1, dot: 1, v0: 0.3, ph: i * 0.5 })),   // пузырьки к оболочке
  ...CELL.mATP.map((P, i) => ({ layer: 9, at: (u) => polyAt(P, u), col: SPARK, n: 2, r: 0.26, steady: 1, dot: 1, v0: 0.4, ph: i * 0.33 })),
];
const SPLIT = 6.0;
// ДНК (координаты DNA в organs-pc.js): 0–1 хромосомы, 2 нить, 3 спираль, 4 лупа
const DNAFLOW = [
  { layer: 2, at: (u) => polyAt(DNA.thread, u), col: SPARK, n: 2, r: 0.26, steady: 1, dot: 1, v0: 0.25 },
  { layer: 3, at: (u) => polyAt(DNA.A, u), col: SPARK, n: 1, r: 0.3, steady: 1, v0: 0.12 },                          // «чтение» инструкции
  { layer: 4, at: (u) => lineAt([[-2.9, 17.4], [-2.9, 10.6]], u), col: SPARK, n: 1, r: 0.32, steady: 1, v0: 0.2 },
];
// пупок (координаты NAV в organs-pc.js): 0 матка, 1 плацента, 2 пуповина, 3 малыш, 4 живот, 5 лупа
const NAVFLOW = [
  { layer: 2, at: (u) => polyAt(NAV.toBaby, u), col: '#ff6a5a', n: 3, r: 0.2, steady: 1, dot: 1, v0: 0.32 },             // еда и кислород — к малышу
  { layer: 2, at: (u) => polyAt(NAV.cord, u), col: '#6a8aff', n: 2, r: 0.18, steady: 1, dot: 1, v0: 0.32, ph: 0.25 },     // отработанное — обратно к маме
];
// рост (координаты GRW в organs-pc.js): 0 кость, 1 ростомер, 2 ребёнок, 3 доска, 4 лупа
const GROWLEN = 12.0;
const GRWFLOW = [
  { layer: 3, at: (u) => GRW.at(u), col: SPARK, n: 1, r: 0.36, steady: 1, v0: 1 / GROWLEN },                          // огонёк идёт по годам
  ...[-2.4, -1.2, 0, 1.2, 2.4].map((x, i) => ({ layer: 4, at: (u) => lineAt([[x, 17.2], [x, 11.4]], u), col: '#ffffff', n: 1, r: 0.16, steady: 1, dot: 1, v0: 0.15, ph: i * 0.2 })),   // клетки толкают кость вниз
];
// вода (координаты WAT в organs-pc.js): 0 силуэт, 1 вода внутри, 2 стакан, 3 арбуз, 4 лупа, 5 молекула
const WATFLOW = [
  { layer: 0, at: (u) => polyAt(WAT.drink, u), col: '#4a9ae8', n: 3, r: 0.3, steady: 1, dot: 1, v0: 0.3 },              // пьём
  ...WAT.sweat.map((P, i) => ({ layer: 0, at: (u) => polyAt(P, u), col: '#8ac8f0', n: 1, r: 0.22, steady: 1, dot: 1, v0: 0.4, ph: i * 0.5 })),   // пот
  ...WAT.breath.map((P) => ({ layer: 0, at: (u) => polyAt(P, u), col: '#ffffff', n: 2, r: 0.26, steady: 1, dot: 1, v0: 0.35 })),   // пар от дыхания
  { layer: 1, at: (u) => polyAt(WAT.blood, u), col: '#d8f0ff', n: 4, r: 0.16, steady: 1, dot: 1, loop: 1, v0: 0.06 },     // вода с кровью по телу
];
// витамины (координаты VIT в organs-pc.js): 0 еда, 1 столбик, 2–4 значки A, C, D, 5 органы, 6 лупа
const VITFLOW = [
  ...VIT.lanes.map((P, i) => ({ layer: 1, at: (u) => polyAt(P, u), col: VIT.cols[i], n: 2, r: 0.3, steady: 1, dot: 1, v0: 0.22, ph: i * 0.33 })),   // от еды к органу
  ...VIT.uv.map((P, i) => ({ layer: 6, at: (u) => lineAt(P, u), col: '#ffe060', n: 1, r: 0.22, steady: 1, v0: 0.5, ph: i * 0.3 })),             // солнечные лучи
  ...VIT.dDot.map((P, i) => ({ layer: 6, at: (u) => lineAt(P, u), col: '#3a88e0', n: 1, r: 0.26, steady: 1, dot: 1, v0: 0.3, ph: i * 0.3 + 0.1 })),   // витамин D — в кровь
];
// тарелка (координаты PLT в organs-pc.js): 0 тарелка, 1–3 части, 4 вилка, 5 лупа, 6 огонёк
const PLTFLOW = PLATEP.sp.map((P, i) => ({ layer: 5, at: (u) => lineAt(P, u), col: '#ffd040', n: 1, r: 0.2, steady: 1, dot: 1, v0: 0.6, ph: i * 0.5 }));   // искорки топлива
// энергия (координаты ENG в organs-pc.js): 0 стойка, 1 коромысло, 2 доска, 3–5 столбики, 6 лупа, 7 капля жира
const ENGFLOW = [{ layer: 1, at: (u) => polyAt(ENG.arc, u), col: SPARK, n: 3, r: 0.3, steady: 1, v0: 0.3 }];   // энергия из еды — на траты
// пульс (координаты PUL в organs-pc.js): 0 сердце, 1 предплечье, 2 пальцы, 3 монитор, 4 лупа, 5 стенка артерии
const PCYC = 12.0;
const PULFLOW = [
  { layer: 1, at: (u) => polyAt(PUL.artery, u), col: '#ff6a6a', n: 3, r: 0.22, dot: 1 },                               // толчки крови к запястью
  { layer: 3, at: (u) => PUL.at(u), col: '#ffffff', n: 1, r: 0.3, steady: 1, v0: 1 / PCYC },                            // огонёк по графику
];
// пот (координаты SWT в organs-pc.js): 0 бегун, 1 бутылка, 2 кожа, 3–4 капли, 5 лупа
const SWTFLOW = [
  ...SWT.ducts.map((P, i) => ({ layer: 2, at: (u) => polyAt([...SWT.coils[i].slice(-8), ...P], u), col: '#2a7ad0', n: 3, r: 0.17, steady: 1, dot: 1, v0: 0.22, ph: i * 0.4 })),   // пот идёт по протоку
  ...SWT.vap.map((P, i) => ({ layer: 2, at: (u) => polyAt(P, u), col: '#ffffff', n: 2, r: 0.22, steady: 1, dot: 1, v0: 0.4, ph: i * 0.3 })),   // испаряется
  ...SWT.heat.map((P, i) => ({ layer: 2, at: (u) => polyAt(P, u), col: '#ff8a3a', n: 2, r: 0.2, steady: 1, v0: 0.25, ph: i * 0.5 })),          // и уносит тепло
  ...SWT.drops.map((P, i) => ({ layer: 0, at: (u) => polyAt(P, u), col: '#5aa0e0', n: 1, r: 0.18, steady: 1, dot: 1, v0: 0.6, ph: i * 0.5 })),   // капли с бегуна
  ...[[[-2.6, 13.0], [-0.8, 14.6], [1.2, 13.6], [2.6, 15.2]], [[2.4, 12.4], [0.6, 11.8], [-1.6, 12.8], [-2.8, 15.0]]].map((P, i) => ({ layer: 5, at: (u) => polyAt(P, u), col: i ? '#9a6ad0' : '#5aba6a', n: 2, r: 0.2, steady: 1, dot: 1, v0: 0.12 })),
];
// ловкость (координаты AGL в organs-pc.js): 0 лупа, 1 ребёнок, 2 рука, 3 мяч
const CATCH = 3.0;
const AGLFLOW = [
  { layer: 1, at: (u) => polyAt(AGL.sig, u), col: SPARK, n: 2, r: 0.26, steady: 1, v0: 1 / CATCH },                   // глаз → мозжечок → рука
  { layer: 1, at: (u) => polyAt(AGL.pred, u), col: '#ffffff', n: 4, r: 0.18, steady: 1, dot: 1, v0: 0.6 },              // мозг заранее «рисует» дугу
];
// эмоции (координаты EMO в organs-pc.js): 0 мозг, 1 доска, 2–6 лица, 7 лупа
const EMOFLOW = [
  { layer: 0, at: (u) => polyAt(EMO.sig, u), col: '#ffb040', n: 2, r: 0.3, steady: 1, v0: 0.45 },                     // от миндалины к лицу
  ...EMO.nn.map((P, i) => ({ layer: 7, at: (u) => polyAt(P, u), col: SPARK, n: 2, r: 0.2, steady: 1, v0: 0.35, ph: i * 0.5 })),
];
// страх (координаты FEAR0 в organs-pc.js): 0 тень, 1 свет, 2 вешалка, 3 ребёнок, 4 сердце, 5 лупа, 6 зрачок
const FEARFLOW = [
  { layer: 3, at: (u) => polyAt(FEAR0.sig, u), col: SPARK, n: 2, r: 0.24 },                                             // глаз → миндалина → надпочечники
  { layer: 3, at: (u) => polyAt(FEAR0.adr, u), col: '#ff9a2a', n: 2, r: 0.22, dot: 1, ph: 0.3 },                         // адреналин к сердцу
  ...FEAR0.mus.map((P, i) => ({ layer: 3, at: (u) => polyAt(P, u), col: '#ff5a5a', n: 2, r: 0.2, dot: 1, ph: i * 0.5 })),   // кровь к мышцам
];
const SCARE = 8.0;
// злость (координаты ANG в organs-pc.js): 0 термометр, 1 столбик, 2 сердитое лицо, 3 спокойное лицо, 4 кулаки, 5 круг дыхания, 6 шар
const ANGFLOW = [
  ...ANG.steam.map((P, i) => ({ layer: 2, at: (u) => polyAt(P, u), col: '#ffffff', n: 2, r: 0.3, dot: 1, ph: i * 0.5 })),   // пар из ушей
  ...ANG.puff.map((P) => ({ layer: 3, at: (u) => polyAt(P, u), col: '#cfe8f8', n: 3, r: 0.22, dot: 1 })),                  // долгий выдох
];
const RAGE = 10.0;
// смех (координаты LGH в organs-pc.js): 0 скамейка, 1–6 лица (обычное, смеющееся) по трое, 7 лупа
const HA1 = [{ layer: 0, at: (u) => polyAt(LGH.ha[0], u), col: '#ffd040', n: 3, r: 0.28, dot: 1 }];
const HA2 = [{ layer: 0, at: (u) => polyAt(LGH.ha[1], u), col: '#ffd040', n: 3, r: 0.28, dot: 1 }];
const ENDO = [{ layer: 7, at: (u) => polyAt(LGH.endo, u), col: SPARK, n: 5, r: 0.22, steady: 1, loop: 1, v0: 0.12 }];   // эндорфины
const GIGGLE = 9.0;
// солнце (координаты SUNP в organs-pc.js): 0 солнце, 1 лучи, 2 кожа, 3 ожог, 4 крем, 5 лупа
const UVNO = [
  ...SUNP.uvb.map((P, i) => ({ layer: 2, at: (u) => polyAt(P, u), col: '#c070ff', n: 2, r: 0.22, dot: 1, ph: i * 0.4 })),   // UVB — в верхнюю кожу
  ...SUNP.uva.map((P, i) => ({ layer: 2, at: (u) => polyAt(P, u), col: '#7a50e0', n: 2, r: 0.22, dot: 1, ph: i * 0.4 + 0.2 })),   // UVA — глубже
];
const UVCR = SUNP.stop.map((P, i) => ({ layer: 2, at: (u) => polyAt(P, u), col: '#a070ff', n: 2, r: 0.22, dot: 1, ph: i * 0.25 }));   // крем останавливает
const MELF = SUNP.mel.map((P, i) => ({ layer: 5, at: (u) => polyAt(P, u), col: '#6a3a1a', n: 2, r: 0.16, steady: 1, dot: 1, v0: 0.3, ph: i * 0.5 }));
const NOON = 10.0;
// холод (координаты COLD в organs-pc.js): 0 ребёнок, 1 шапка, 2 слои одежды, 3 лупа, 4 сосуд
const HEATOFF = COLDP.heat.map((P, i) => ({ layer: 0, at: (u) => polyAt(P, u), col: '#ff8a3a', n: 2, r: 0.24, dot: 1, ph: i * 0.33 }));   // тепло уходит через голову
const COLDFLOW = [
  ...COLDP.breath.map((P) => ({ layer: 0, at: (u) => polyAt(P, u), col: '#ffffff', n: 3, r: 0.24, steady: 1, dot: 1, v0: 0.35 })),   // пар изо рта
  ...COLDP.air.map((P, i) => ({ layer: 2, at: (u) => polyAt(P, u), col: '#ff9a4a', n: 3, r: 0.17, steady: 1, dot: 1, v0: 0.18, ph: i * 0.5 })),   // тёплый воздух между слоями
  ...COLDP.wind.map((P, i) => ({ layer: 2, at: (u) => polyAt(P, u), col: '#7ab8f0', n: 2, r: 0.2, steady: 1, v0: 0.5, ph: i * 0.5 })),   // ветер бьётся о куртку
];
const FROST = 10.0;
// воздух (координаты AIRP в organs-pc.js, пути — в координатах ребёнка): 0 дерево, 1 легенда, 2 ребёнок, 3 окно, 4 створка, 5 лупа
const AIRCYC = [
  ...AIRP.o2.map((P, i) => ({ layer: 2, at: (u) => polyAt(P, u), col: '#4aa8f0', n: 3, r: 0.22, steady: 1, dot: 1, v0: 0.25, ph: i * 0.5 })),   // кислород от дерева
  ...AIRP.co2.map((P, i) => ({ layer: 2, at: (u) => polyAt(P, u), col: '#8a8a8a', n: 3, r: 0.22, steady: 1, dot: 1, v0: 0.25, ph: i * 0.5 + 0.2 })),   // углекислый газ — дереву
  ...AIRP.nose.map((P, i) => ({ layer: 5, at: (u) => polyAt(P, u), col: '#bfe4fa', n: 3, r: 0.2, steady: 1, dot: 1, v0: 0.3, ph: i * 0.5 })),
];
const FRESH = AIRP.fresh.map((P, i) => ({ layer: 3, at: (u) => polyAt(P, u), col: '#9ae0ff', n: 3, r: 0.24, dot: 1, ph: i * 0.5 }));   // свежий воздух в окно
const VENT = 12.0;
// шум (координаты NOIS в organs-pc.js): 0 шкала, 1 столбик, 2 ребёнок, 3/4 лицо спокойное/морщится, 5/6 дуги звука, 7 лупа, 8–10 пучки волосков, 11 «слишком громко»
const LOUD = 12.0;
const dbAt = (u) => { const s = (x) => smooth01(x / 0.04); return 30 * s(u) + 30 * s(u - 0.25) + 45 * s(u - 0.5) - 105 * s(u - 0.78); };   // шёпот 30 → разговор 60 → молоток 105 → тишина
// бактерии (координаты BACP в organs-pc.js): 0 еда, 1 кишка, 2 полезные бактерии, 3 вредная, 4 лупа
const FIBER = BACP.fiber.map((P, i) => ({ layer: 1, at: (u) => polyAt(P, u), col: '#2a8a2a', n: 3, r: 0.32, dot: 1, ph: i * 0.5 }));   // клетчатка — еда для бактерий
const VITF = [
  ...BACP.vit.map((P, i) => ({ layer: 1, at: (u) => polyAt(P, u), col: '#ffc020', n: 2, r: 0.26, dot: 1, ph: i * 0.33 })),   // витамины в кровь
  ...BACP.mvit.map((P, i) => ({ layer: 4, at: (u) => polyAt(P, u), col: '#ffc020', n: 2, r: 0.2, dot: 1, ph: i * 0.33 })),
];
const GUTCYC = 11.0;
// вирус (координаты VIRP в organs-pc.js): 0 мыло, 1 руки, 2 клетка, 3 вирус, 4 новые вирусы, 5 лупа, 6 оболочка, 7 капсид, 8 мыло-молекулы
const VRNA = VIRP.rna.map((P) => ({ layer: 2, at: (u) => polyAt(P, u), col: '#f28a2a', n: 3, r: 0.2, dot: 1 }));   // РНК вируса идёт к ядру
const VOUT = VIRP.out.map((P, i) => ({ layer: 2, at: (u) => polyAt(P, u), col: '#8a4ac0', n: 2, r: 0.3, dot: 1, ph: i * 0.2 }));   // новые вирусы вылетают
const SUDS = VIRP.bub.map((P, i) => ({ layer: 1, at: (u) => polyAt(P, u), col: '#ffffff', n: 2, r: 0.26, steady: 1, dot: 1, v0: 0.3, ph: i * 0.33 }));   // пена
const VCYC = 12.0;
// клещи (координаты MITP в organs-pc.js): 0 машина, 1 барабан, 2 кровать, 3 ребёнок, 4/5 лицо спит/чихает, 6 лупа, 7/8 лапки, 9 тело клеща
const FLAKES = MITP.flake.map((P, i) => ({ layer: 2, at: (u) => polyAt(P, u), col: '#f0dcc4', n: 2, r: 0.16, steady: 1, dot: 1, v0: 0.25, ph: i * 0.5 }));   // чешуйки кожи в подушку
const MFOOD = MITP.mfood.map((P, i) => ({ layer: 6, at: (u) => polyAt(P, u), col: '#e8c8a8', n: 2, r: 0.22, steady: 1, dot: 1, v0: 0.2, ph: i * 0.5 }));
const ACHOO = MITP.sneeze.map((P, i) => ({ layer: 2, at: (u) => polyAt(P, u), col: '#bfe4fa', n: 3, r: 0.18, dot: 1, ph: i * 0.15 }));   // чих
const MCYC = 12.0;
// микроскоп (координаты MICP в organs-pc.js): 0 микроскоп, 1 винт, 2 легенда, 3 круг окуляра, 4 волос, 5 соль, 6 туман
const LAMP = MICP.light.map((P) => ({ layer: 0, at: (u) => polyAt(P, u), col: '#ffe060', n: 4, r: 0.17, steady: 1, dot: 1, v0: 0.45 }));   // свет идёт снизу через стёклышко в окуляр
const FOCUS = 12.0;
// новорождённый (координаты NBP в organs-pc.js): 0 череп, 1 родничок, 2 колыбель, 3/4 лицо спокойное/плачет, 5 мама, 6 лупа, 7/8 ладошка раскрыта/сжата
const TEARS = NBP.tears.map((P, i) => ({ layer: 2, at: (u) => polyAt(P, u), col: '#7ac0f0', n: 2, r: 0.14, dot: 1, ph: i * 0.5 }));
const MOMVOICE = NBP.voice.map((P, i) => ({ layer: 5, at: (u) => polyAt(P, u), col: '#f07aa0', n: 3, r: 0.2, dot: 1, ph: i * 0.4 }));   // мамин голос
const NBCYC = 12.0;
// обновление (координаты RNP в organs-pc.js): 0 график, 1–4 полоски времени, 5 кожа, 6 лупа, 7 старая ресница, 8 новая
const SKINUP = RNP.up.map((P, i) => ({ layer: 5, at: (u) => polyAt(P, u), col: '#8a2aa8', n: 2, r: 0.26, steady: 1, dot: 1, v0: 0.16, ph: i * 0.27 }));   // клетки поднимаются
const SKINOFF = RNP.off.map((P, i) => ({ layer: 5, at: (u) => polyAt(P, u), col: '#f6f0e0', n: 2, r: 0.26, steady: 1, dot: 1, v0: 0.3, ph: i * 0.5 }));   // чешуйки отпадают
const LIFE = 12.0, LASHT = 6.0;
// старение (координаты AGP в organs-pc.js): 0 плечи, 1/2 лицо молодое/пожилое, 3 очки на лице, 4 глаз, 5 линза очков, 6 лупа, 7/8 волос тёмный/седой
const rays = (L, c) => L.map((P, i) => ({ layer: 4, at: (u) => polyAt(P, u).map((v) => v * 1.3), col: c, n: 2, r: 0.24, steady: 1, dot: 1, v0: 0.5, ph: i * 0.15 }));
const RAYY = rays(AGP.young, '#f2b020'), RAYO = rays(AGP.old, '#e05a3a'), RAYG = rays(AGP.fixed, '#3aa060');   // в молодости фокус на сетчатке, потом за ней, в очках — снова на ней
const PIGM = AGP.pig.map((P, i) => ({ layer: 6, at: (u) => polyAt(P, u), col: '#6a3a1a', n: 2, r: 0.15, steady: 1, dot: 1, v0: 0.25, ph: i * 0.5 }));
const AGECYC = 14.0;
// долгая жизнь (координаты LLP в organs-pc.js): 0 семья, 1 табло, 2 полоска жизни, 3 торт, 4 огоньки
const GOODH = LLP.good.map((P, i) => ({ layer: 1, at: (u) => polyAt(P, u), col: '#3aa03a', n: 2, r: 0.22, dot: 1, ph: i * 0.25 }));   // хорошие привычки добавляют годы
const BADH = LLP.bad.map((P, i) => ({ layer: 1, at: (u) => polyAt(P, u), col: '#d83a3a', n: 2, r: 0.22, dot: 1, ph: i * 0.5 }));
const CHAT = LLP.talk.map((P, i) => ({ layer: 0, at: (u) => polyAt(P, u), col: '#f07aa0', n: 2, r: 0.18, steady: 1, dot: 1, v0: 0.3, ph: i * 0.5 }));
const LONGC = 12.0;
// большое и маленькое (координаты BSP в organs-pc.js): 0 человек, 1 аорта, 2 легенда, 3 лупа, 4 венец яйцеклетки
const SCIAT = BSP.nerve.map((P) => ({ layer: 0, at: (u) => polyAt(P, u), col: '#ffe040', n: 3, r: 0.2, steady: 1, dot: 1, v0: 0.6 }));   // сигнал по самому длинному нерву
const AORTA = BSP.blood.map((P, i) => ({ layer: 1, at: (u) => polyAt(P, u), col: '#ff5a5a', n: 3, r: 0.17, steady: 1, dot: 1, v0: 0.4, ph: i * 0.5 }));
// самое быстрое (координаты FSP в organs-pc.js): 0 трасса, 1 молния, 2 машина, 3 бегун, 4 стойка, 5 линейка, 6/7 пальцы раскрыты/сжаты, 8 лупа, 9/10 глаз открыт/закрыт
const RACE = 8.0, FAR = 120;
// скажи взрослым (координаты TLP в organs-pc.js): 0 ребёнок, 1/2 лицо грустное/весёлое, 3 облачко, 4 мама, 5 пластырь, 6 аптечка
const TELLC = 10.0;
// порез (координаты CTP в organs-pc.js): 0 кран, 1 струя, 2 рука, 3 салфетка, 4 пластырь, 5 табличка, 6–8 стрелки шагов, 9 лупа, 10 новая кожа, 11 корочка
const BLEED = CTP.blood.map((P) => ({ layer: 2, at: (u) => polyAt(P, u).map((v) => v * 1.5), col: '#c02a2a', n: 2, r: 0.16, dot: 1 }));
const RINSE = CTP.water.map((P, i) => ({ layer: 2, at: (u) => polyAt(P, u).map((v) => v * 1.5), col: '#8ac8f0', n: 3, r: 0.15, dot: 1, ph: i * 0.5 }));
const NEWSKIN = CTP.cells.map((P, i) => ({ layer: 9, at: (u) => polyAt(P, u), col: '#f28a9a', n: 2, r: 0.16, steady: 1, dot: 1, v0: 0.3, ph: i * 0.5 }));
const CUTC = 12.0;
// ожог (координаты BRP в organs-pc.js): 0 чайник, 1 кран с часами, 2 стрелка, 3 струя, 4 рука, 5 покраснение, 6 «нельзя», 7 лупа
const STEAMK = BRP.steam.map((P, i) => ({ layer: 0, at: (u) => polyAt(P, u), col: '#ffffff', n: 2, r: 0.26, steady: 1, dot: 1, v0: 0.4, ph: i * 0.5 }));
const COOLW = BRP.drip.map((P, i) => ({ layer: 4, at: (u) => polyAt(P, u).map((v) => v * BRP.HS), col: '#8ac8f0', n: 3, r: 0.17, steady: 1, dot: 1, v0: 0.6, ph: i * 0.5 }));
const BURNC = 12.0;
// кровь из носа (координаты NBL в organs-pc.js): 0 «так», 1/2 рука лежит/зажимает, 3 галочка, 4 «не так», 5 крестик, 6 часы, 7 стрелка, 8 лупа, 9 пальцы
const NDRIP = NBL.drip.map((P) => ({ layer: 0, at: (u) => polyAt(P, u).map((v) => v * NBL.KS), col: '#c02a2a', n: 2, r: 0.16, dot: 1 }));   // капает вперёд
const NTHROAT = NBL.throat.map((P) => ({ layer: 4, at: (u) => polyAt(P, u).map((v) => v * NBL.KS), col: '#c02a2a', n: 3, r: 0.15, steady: 1, dot: 1, v0: 0.4 }));   // стекает в горло
const NLEAK = NBL.leak.map((P) => ({ layer: 8, at: (u) => polyAt(P, u), col: '#c02a2a', n: 2, r: 0.2, dot: 1 }));
const NOSEC = 12.0;
// жираф (координаты GRF в organs-pc.js): 0 акация, 1 жираф, 2 сердце, 3 язык, 4 человек
const GRFBLOOD = GRF.artery.map((P) => ({ layer: 1, at: (u) => polyAt(P, u), col: '#ff4a4a', n: 4, r: 0.2, steady: 1, dot: 1, v0: 0.35 }));   // сердце гонит кровь вверх к голове
// осьминог (координаты OCT в organs-pc.js): 0 камень, 1 осьминог красный, 2 песочный, 3 главное сердце, 4/5 жаберные сердца, 6 лупа
const OCBLUE = OCT.blood.map((P, i) => ({ layer: 3, at: (u) => polyAt(P, u).map((v) => v * OCT.K), col: '#3a6ad8', n: 3, r: 0.16, steady: 1, dot: 1, v0: 0.3, ph: i * 0.25 }));
const OCMB = OCT.mblood.map((P) => ({ layer: 6, at: (u) => polyAt(P, u), col: '#3a6ad8', n: 5, r: 0.3, steady: 1, dot: 1, v0: 0.15 }));
const OCC = 10.0;
// слон (координаты ELP в organs-pc.js): 0 табличка, 1 волны, 2 слон, 3 ухо, 4 хобот, 5 лужа, 6 лупа
const ELWATER = ELP.water.map((P) => ({ layer: 4, at: (u) => polyAt(P, u).map((v) => v * ELP.K), col: '#5aa4dc', n: 4, r: 0.18, dot: 1 }));   // вода поднимается по хоботу
const EAREB = [{ layer: 3, at: (u) => polyAt(ELP.veinR, u).map((v) => v * ELP.K), col: '#ff4a4a', n: 3, r: 0.15, steady: 1, dot: 1, v0: 0.4 }, { layer: 3, at: (u) => polyAt(ELP.veinB, u).map((v) => v * ELP.K), col: '#3a6ad8', n: 3, r: 0.15, steady: 1, dot: 1, v0: 0.4, ph: 0.5 }];   // тёплая кровь в ухо, остывшая обратно
const ELC = 8.0;
// орёл (координаты EGP в organs-pc.js): 0 луч взгляда, 1 нижний клюв, 2 орёл, 3 заяц, 4 табличка глаз, 5 лупа
const EGAIR = EGP.air.map((P) => ({ layer: 5, at: (u) => polyAt(P, u), col: '#8ac8f0', n: 5, r: 0.22, steady: 1, dot: 1, v0: 0.25 }));   // воздух внутри полой кости
const PEE = 9;   // наполнение ~7 с, опустошение ~2 с
const peeAt = (t) => { const u = (t % PEE) / PEE; return u < 0.78 ? { f: 0.25 + 0.75 * u / 0.78, out: 0 } : { f: 1 - 0.75 * (u - 0.78) / 0.22, out: 1 }; };
const URET = 2.6;   // мочеточник проталкивает мочу волной
const FEED = 3.0;   // сок выходит порциями, когда идёт еда
const GALL = 3.2;   // желчный пузырь сжимается и выпускает желчь
const WAVE = 1.8;   // волна сокращения кишки
const CHURN = 2.4;
const BREATH = 3.6;   // вдох 40 %, выдох 60 %: спокойное дыхание, ~17 раз в минуту
const breathAt = (t) => { const u = (t % BREATH) / BREATH, e = (x) => x * x * (3 - 2 * x); return u < 0.4 ? e(u / 0.4) : 1 - e((u - 0.4) / 0.6); };
const LIVE = {
  stomach(o, t) {
    if (o.hs.length < 3) return;
    const [hA, hB, hC] = o.hs, open = Math.min(1, Math.max(0, hC.p ?? 1)), a = Math.sin(Math.PI * 2 * t / CHURN) * open, a2 = Math.sin(Math.PI * 2 * t / CHURN - 1.3) * open;
    for (const h of [hB, hC]) squeeze(cardOf(h), 1 + 0.035 * a, 1 - 0.03 * a2, -1.4, 7.0);   // стенка и внутренность мнут еду вместе
    squeeze(cardOf(hA), 1, 1, 0, 0);
    const sp = 0.3 * open;
    runAir(cardOf(hA), 0, open, sp, LIVE.dt, STOMACH); runAir(cardOf(hB), 1, open, sp, LIVE.dt, STOMACH);
  },
  lungs(o, t) {
    if (o.hs.length < 5) return;
    const [hA, hR, hL, hM, hD] = o.hs, open = Math.min(1, Math.max(0, hD.p ?? 1)), b = breathAt(t) * open, v = (breathAt(t + 0.05) - breathAt(t - 0.05)) / 0.1 * open;
    squeeze(cardOf(hR), 1 + 0.06 * b, 1 + 0.05 * b, -1.6, 18);   // лёгкие растут вбок и вниз, за опускающейся диафрагмой
    squeeze(cardOf(hL), 1 + 0.06 * b, 1 + 0.05 * b, 1.6, 18);
    squeeze(cardOf(hA), 1, 1 + 0.012 * b, 0, 0);
    squeeze(cardOf(hM), 1 + 0.035 * b, 1 + 0.035 * b, 0, 14);    // альвеолы надуваются
    squeeze(cardOf(hD), 1, 1 - 0.3 * b, 0, 0);                    // диафрагма на вдохе уплощается и опускается
    const sp = v * 0.32;
    runAir(cardOf(hA), 0, open, sp, LIVE.dt); runAir(cardOf(hR), 1, open, sp * 0.8, LIVE.dt); runAir(cardOf(hL), 2, open, sp * 0.8, LIVE.dt); runAir(cardOf(hM), 3, open, sp * 0.6, LIVE.dt);
  },
  appendix(o, t) {
    if (o.hs.length < 3) return;
    const [hA, hB, hM] = o.hs, open = Math.min(1, Math.max(0, hM.p ?? 1)), w = Math.sin(Math.PI * 2 * t / (WAVE * 1.6));
    squeeze(cardOf(hA), 1 + 0.012 * w * open, 1 - 0.01 * w * open, -1.0, 4.6);
    const ww = Math.sin(Math.PI * 2 * t / 2.6); squeeze(cardOf(hB), 1 + 0.012 * ww * open, 1 + 0.02 * ww * open, -1.8, 4.2);   // отросток чуть шевелится
    runAir(cardOf(hA), 0, open, (0.03 + 0.04 * Math.max(0, w)) * open, LIVE.dt, APPFLOW);
    runAir(cardOf(hB), 1, open, 0.09 * open, LIVE.dt, APPFLOW); runAir(cardOf(hM), 2, open, 0.12 * open, LIVE.dt, APPFLOW);
  },
  liver(o, t) {
    if (o.hs.length < 4) return;
    const [hA, hB, hG, hM] = o.hs, open = Math.min(1, Math.max(0, hM.p ?? 1)), s = pulse((t % GALL) / GALL, 0.2, 0.09) * open;
    squeeze(cardOf(hG), 1 - 0.035 * s, 1 - 0.04 * s, 0.4, 5.2);
    const w = 1 + 0.008 * Math.sin(Math.PI * 2 * t / 2.4) * open; squeeze(cardOf(hB), w, w, -0.4, 9.4);   // печень чуть дышит
    runAir(cardOf(hA), 0, open, 0.2 * open, LIVE.dt, LIVFLOW); runAir(cardOf(hB), 1, open, 0.12 * open, LIVE.dt, LIVFLOW);
    runAir(cardOf(hG), 2, open, (0.05 + 0.45 * s) * open, LIVE.dt, LIVFLOW); runAir(cardOf(hM), 3, open, 0.22 * open, LIVE.dt, LIVFLOW);
  },
  pancreas(o, t) {
    if (o.hs.length < 4) return;
    const [hA, hB, hG, hM] = o.hs, open = Math.min(1, Math.max(0, hM.p ?? 1)), j = pulse((t % FEED) / FEED, 0.3, 0.12) * open, w = Math.sin(Math.PI * 2 * t / WAVE) * open;
    squeeze(cardOf(hB), 1 - 0.01 * j, 1 - 0.012 * j, -5.6, 6.4);
    squeeze(cardOf(hG), 1 + 0.008 * w, 1 - 0.006 * w, -4.0, 8.0);
    runAir(cardOf(hA), 0, open, 0.12 * open, LIVE.dt, PANCFLOW); runAir(cardOf(hB), 1, open, (0.08 + 0.25 * j) * open, LIVE.dt, PANCFLOW);
    runAir(cardOf(hG), 2, open, (0.05 + 0.35 * j) * open, LIVE.dt, PANCFLOW); runAir(cardOf(hM), 3, open, 0.18 * open, LIVE.dt, PANCFLOW);
  },
  kidneys(o, t) {
    if (o.hs.length < 3) return;
    const [hA, hB, hM] = o.hs, open = Math.min(1, Math.max(0, hM.p ?? 1)), q = pulse((t % URET) / URET, 0.4, 0.15) * open, b = beatAt(t) * open;
    squeeze(cardOf(hB), 1 + 0.006 * b, 1 + 0.006 * b, 0, 10.2);   // почки чуть вздрагивают с каждым ударом сердца
    runAir(cardOf(hA), 0, open, 0.18 * open, LIVE.dt, KIDFLOW); runAir(cardOf(hB), 1, open, (0.03 + 0.4 * q) * open, LIVE.dt, KIDFLOW);
    runAir(cardOf(hM), 2, open, 0.16 * open, LIVE.dt, KIDFLOW);
  },
  skin(o, t) {
    if (o.hs.length < 5) return;
    const [hA, h1, h2, hF, hM] = o.hs, open = Math.min(1, Math.max(0, hM.p ?? 1)), a = Math.sin(Math.PI * 2 * t / TICKLE), p = Math.exp(-a * a / 0.06) * open;
    swing(cardOf(hF), 16 * a * Math.PI / 180 * open, ...SKIN.quill);                 // пёрышко ходит туда-сюда; над датчиком — щекотно
    swing(cardOf(h1), 5 * Math.sin(Math.PI * 2 * t / 2.3) * Math.PI / 180 * open, ...SKIN.hair[0]);   // волоски качаются
    swing(cardOf(h2), 5 * Math.sin(Math.PI * 2 * t / 2.3 + 1.4) * Math.PI / 180 * open, ...SKIN.hair[1]);
    runAir(cardOf(hA), 0, open, 0.7 * p, LIVE.dt, SKINFLOW); runAir(cardOf(hM), 4, open, 0.06 * open, LIVE.dt, SKINFLOW);
  },
  eagle(o, t) {
    if (o.hs.length < 6) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[5].p ?? 1));
    const k = 0.15 + 0.85 * smooth01(((t * 0.4) % 1) * 1.5); const K = EGP.K; squeeze(cardOf(hs[0]), k * open + 0.02, k * open + 0.02, EGP.eye[0] * K, EGP.eye[1] * K);   // взгляд долетает до зайца
    swing(cardOf(hs[1]), -0.32 * (0.5 + 0.5 * Math.sin(t * 9)) * open, EGP.beak[0] * K, EGP.beak[1] * K);    // часто дышит клювом
    const hop = Math.max(0, Math.sin(t * 4)) * 0.5; swing(cardOf(hs[3]), -hop / 120 * open, EGP.hare[0] * K + 120, EGP.hare[1] * K);   // заяц прыгает
    runAir(cardOf(hs[5]), 5, open, 0, LIVE.dt, EGAIR);
  },
  elephant(o, t) {
    if (o.hs.length < 7) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[6].p ?? 1)), u = (t % ELC) / ELC;
    squeeze(cardOf(hs[3]), 1 - 0.4 * (0.5 + 0.5 * Math.sin(t * 3)) * open, 1, ...ELP.earPv.map((v) => v * ELP.K));   // машет ухом
    const up = u < 0.5 ? 0 : u < 0.7 ? smooth01((u - 0.5) / 0.2) : 1 - smooth01((u - 0.7) / 0.3);
    swing(cardOf(hs[4]), 0.55 * up * open, ...ELP.tkPv.map((v) => v * ELP.K));                                  // поднимает хобот с водой
    runAir(cardOf(hs[4]), 4, open, u < 0.5 ? 0.8 : 0, LIVE.dt, ELWATER); runAir(cardOf(hs[3]), 3, open, 0, LIVE.dt, EAREB);
    const w = 0.6 + 0.6 * ((t * 0.6) % 1); squeeze(cardOf(hs[1]), w * open + 0.02, w * open + 0.02, 0, 0);   // дрожь земли идёт к ногам
  },
  octopus(o, t) {
    if (o.hs.length < 7) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[6].p ?? 1)), u = (t % OCC) / OCC, camo = u > 0.5 && u < 0.95 && open > 0.5;
    const K = OCT.K, k = (c) => c.map((v) => v * K); squeeze(cardOf(hs[2]), camo ? 1 : 0.02, camo ? 1 : 0.02, ...k(OCT.body));               // меняет цвет под песок
    const b = pulse(beatAt(t), 0.5, 0.1) * open, b2 = pulse(beatAt(t + 0.3), 0.5, 0.1) * open;
    squeeze(cardOf(hs[3]), 1 + 0.2 * b, 1 + 0.2 * b, ...k(OCT.hs)); squeeze(cardOf(hs[4]), 1 + 0.25 * b2, 1 + 0.25 * b2, ...k(OCT.hl)); squeeze(cardOf(hs[5]), 1 + 0.25 * b2, 1 + 0.25 * b2, ...k(OCT.hr));   // три сердца
    runAir(cardOf(hs[3]), 3, open, 0, LIVE.dt, OCBLUE); runAir(cardOf(hs[6]), 6, open, 0, LIVE.dt, OCMB);
  },
  giraffe(o, t) {
    if (o.hs.length < 5) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[1].p ?? 1)), b = pulse(beatAt(t * 0.7), 0.5, 0.12) * open;
    squeeze(cardOf(hs[2]), 1 + 0.25 * b, 1 + 0.25 * b, ...GRF.heart);                  // большое сердце
    runAir(cardOf(hs[1]), 1, open, 0, LIVE.dt, GRFBLOOD);
    const tg = (t % 5) / 5, out = Math.sin(Math.PI * Math.min(1, Math.max(0, (tg - 0.2) / 0.6))); squeeze(cardOf(hs[3]), Math.max(0.05, out * open), 1, ...GRF.mouth);   // язык тянется к листьям
  },
  nosebleed(o, t) {
    if (o.hs.length < 10) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[8].p ?? 1)), u = (t % NOSEC) / NOSEC, pin = u > 0.28 && u < 0.95 && open > 0.5;
    const sw = (i, on, c) => squeeze(cardOf(hs[i]), on ? 1 : 0.02, on ? 1 : 0.02, ...c);
    const K = NBL.KS; sw(1, !pin, [0.5 * K, 7.1 * K]); sw(2, pin, [0.5 * K, 7.1 * K]); sw(9, pin, [0, 17.6]);               // зажали нос — кровь остановилась
    runAir(cardOf(hs[0]), 0, open, pin ? 0 : 0.6, LIVE.dt, NDRIP); runAir(cardOf(hs[8]), 8, open, pin ? 0 : 0.6, LIVE.dt, NLEAK); runAir(cardOf(hs[4]), 4, open, 0, LIVE.dt, NTHROAT);
    const p3 = 1 + 0.12 * Math.max(0, Math.sin(t * 5)); squeeze(cardOf(hs[3]), p3, p3, ...NBL.gk.map((v) => v * K)); squeeze(cardOf(hs[5]), p3, p3, ...NBL.xk.map((v) => v * K));
    swing(cardOf(hs[7]), -smooth01((u - 0.28) / 0.67) * Math.PI / 3 * open, ...NBL.clock);   // 10 минут
  },
  burn(o, t) {
    if (o.hs.length < 8) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[7].p ?? 1)), u = (t % BURNC) / BURNC, H = BRP.HS;
    swing(cardOf(hs[2]), -u * Math.PI * 4 / 3 * open, BRP.clock[0] * H, BRP.clock[1] * H);   // 20 минут под водой
    const r = 1 - 0.75 * smooth01(u / 0.85); squeeze(cardOf(hs[5]), Math.max(0.02, r * open), Math.max(0.02, r * open), BRP.burn[0] * H, BRP.burn[1] * H);   // кожа остывает, краснота уходит
    runAir(cardOf(hs[0]), 0, open, 0, LIVE.dt, STEAMK); runAir(cardOf(hs[4]), 4, open, 0, LIVE.dt, COOLW);
  },
  cut(o, t) {
    if (o.hs.length < 12) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[9].p ?? 1)), u = (t % CUTC) / CUTC, st = u < 0.12 ? -1 : u < 0.4 ? 0 : u < 0.65 ? 1 : 2;
    const sw = (i, on, c) => squeeze(cardOf(hs[i]), on ? 1 : 0.02, on ? 1 : 0.02, ...c);
    const w = st === 0 ? smooth01((u - 0.12) / 0.04) : 0; squeeze(cardOf(hs[1]), 1, Math.max(0.02, w * open), ...CTP.tapOut.map((v) => v * CTP.FS));   // 1 промыть
    const cc = CTP.cut.map((v) => v * CTP.FS); sw(3, st === 1 && open > 0.5, cc); sw(4, st === 2 && open > 0.5, cc);   // 2 прижать, 3 заклеить
    [0, 1, 2].forEach((i) => sw(6 + i, st === i && open > 0.5, [-3.2 * CTP.SS, CTP.rows[i] * CTP.SS]));
    runAir(cardOf(hs[2]), 2, open, st === -1 ? 0.5 : 0, LIVE.dt, BLEED); runAir(cardOf(hs[2]), 2, open, st === 0 ? 0.7 : 0, LIVE.dt, RINSE);
    const nk = 0.15 + 0.85 * smooth01(u / 0.9); squeeze(cardOf(hs[10]), 1, Math.max(0.02, nk * open), 0, 10.95); runAir(cardOf(hs[9]), 9, open, 0, LIVE.dt, NEWSKIN);   // под корочкой растёт новая кожа
  },
  tell(o, t) {
    if (o.hs.length < 7) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[6].p ?? 1)), u = (t % TELLC) / TELLC, ok = u > 0.68 && open > 0.5;
    const sw = (i, on, c) => squeeze(cardOf(hs[i]), on ? 1 : 0.02, on ? 1 : 0.02, ...c);
    sw(1, !ok, TLP.head); sw(2, ok, TLP.head);
    const bb = smooth01((u - 0.18) / 0.06) * (1 - smooth01((u - 0.5) / 0.05)) * open; squeeze(cardOf(hs[3]), Math.max(0.02, bb), Math.max(0.02, bb), ...TLP.bub);   // зовёт маму
    const come = smooth01((u - 0.38) / 0.18) * (1 - smooth01((u - 0.95) / 0.04)); swing(cardOf(hs[4]), -(1 - come) * 6.0 / 120 * open, ...TLP.aPiv);   // мама подходит
    const pl = smooth01((u - 0.6) / 0.06) * (1 - smooth01((u - 0.95) / 0.04)) * open; squeeze(cardOf(hs[5]), Math.max(0.02, pl), Math.max(0.02, pl), ...TLP.knee);   // пластырь
  },
  counts(o, t) {
    if (o.hs.length < 8) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[0].p ?? 1));
    swing(cardOf(hs[2]), -t * 0.6 * open, ...CNP.globe);                                  // человечек обходит Землю
    const f = ((t % 8) / 8); squeeze(cardOf(hs[4]), 1, Math.max(0.02, smooth01(f / 0.85) * open), ...CNP.sv);   // слюна набирается за «день»
    const sp = 1 + 0.05 * Math.max(0, Math.sin(t * 9)) * open; squeeze(cardOf(hs[5]), sp, sp, ...CNP.bub);   // облачко «говорит»
    swing(cardOf(hs[7]), -t * 0.8 * open, ...CNP.clock);                                 // стрелка бежит по суткам
  },
  strongest(o, t) {
    if (o.hs.length < 7) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[5].p ?? 1));
    swing(cardOf(hs[1]), -0.13 * (0.5 - 0.5 * Math.cos(t * 2 * Math.PI * 1.6)) * open, ...STP.tmj);   // жуёт
    const tp = (t % 2.4) / 2.4, pt = Math.sin(Math.PI * Math.min(1, tp / 0.7)) * open; swing(cardOf(hs[3]), -0.55 * pt, ...STP.ankle);   // икра тянет ахиллово сухожилие — стопа вытягивается
    const b = pulse(beatAt(t), 0.5, 0.1) * open; squeeze(cardOf(hs[6]), 1 - 0.1 * b, 1 - 0.1 * b, ...STP.heart);   // сердце сжимается
  },
  fastest(o, t) {
    if (o.hs.length < 11) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[8].p ?? 1)), tt = t % RACE, go = tt < 7.4 ? tt : 0;
    FSP.speeds.forEach((v, i) => { const dx = Math.min(FSP.len, FSP.len * go / (0.5 * 430 / v)) * open; swing(cardOf(hs[1 + i]), -dx * FSP.RF / FAR, FSP.x0 * FSP.RF, FSP.lanes[i] * FSP.RF - FAR); });   // гонка: сигнал по нерву быстрее машины
    const ft = Math.max(0, Math.min(0.25, tt - 1.5)), drop = tt > 6.5 ? 0 : 0.5 * 9.8 * ft * ft * 10 * open;   // линейка падает 0,25 с, ~30 см
    swing(cardOf(hs[5]), Math.asin(Math.min(1, drop / FAR)), FSP.ruler[0] * FSP.RS + FAR, FSP.ruler[1] * FSP.RS);
    const got = tt > 1.75 && tt < 6.5; const hp = FSP.hand.map((v) => v * FSP.RS); squeeze(cardOf(hs[6]), got ? 0.02 : 1, got ? 0.02 : 1, ...hp); squeeze(cardOf(hs[7]), got ? 1 : 0.02, got ? 1 : 0.02, ...hp); if (hs.length > 12) { squeeze(cardOf(hs[11]), got ? 0.02 : 1, got ? 0.02 : 1, ...hp); squeeze(cardOf(hs[12]), got ? 1 : 0.02, got ? 1 : 0.02, ...hp); }   // указательный за линейкой
    const bl = (t % 4) < 0.3 && open > 0.5; squeeze(cardOf(hs[9]), bl ? 0.02 : 1, bl ? 0.02 : 1, ...FSP.eye); squeeze(cardOf(hs[10]), bl ? 1 : 0.02, bl ? 1 : 0.02, ...FSP.eye);   // моргнул
  },
  bigsmall(o, t) {
    if (o.hs.length < 5) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[3].p ?? 1)), b = pulse(beatAt(t), 0.5, 0.12) * open;
    squeeze(cardOf(hs[1]), 1 + 0.12 * b, 1 + 0.04 * b, ...BSP.heart);                    // аорта пульсирует
    runAir(cardOf(hs[0]), 0, open, 0, LIVE.dt, SCIAT); runAir(cardOf(hs[1]), 1, open, 0, LIVE.dt, AORTA);
    swing(cardOf(hs[4]), t * 0.15, ...BSP.egg);                                          // венец медленно вращается
  },
  longlife(o, t) {
    if (o.hs.length < 5) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[1].p ?? 1)), u = (t % LONGC) / LONGC;
    const lv = 0.3 + 0.7 * smooth01((u - 0.05) / 0.35) - 0.3 * smooth01((u - 0.47) / 0.15) + 0.3 * smooth01((u - 0.68) / 0.15) - 0.7 * smooth01((u - 0.95) / 0.04);
    squeeze(cardOf(hs[2]), Math.max(0.02, lv * open), 1, ...LLP.bar);                     // полоска жизни: растёт от хороших привычек, падает от плохих
    const gd = (u > 0.03 && u < 0.4) || (u > 0.66 && u < 0.85); runAir(cardOf(hs[1]), 1, open, gd ? 0.6 : 0, LIVE.dt, GOODH); runAir(cardOf(hs[1]), 1, open, u > 0.45 && u < 0.62 ? 0.6 : 0, LIVE.dt, BADH);
    const lit = lv > 0.97 && open > 0.5, fk = lit ? 0.9 + 0.12 * Math.sin(t * 17) : 0.02; squeeze(cardOf(hs[4]), lit ? 1 : 0.02, fk, ...LLP.flame);   // до ста — свечи горят
    runAir(cardOf(hs[0]), 0, open, 0, LIVE.dt, CHAT);
  },
  aging(o, t) {
    if (o.hs.length < 9) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[6].p ?? 1)), u = (t % AGECYC) / AGECYC, old = u > 0.38 && open > 0.5, gl = u > 0.68 && open > 0.5;
    const sw = (i, on, c) => squeeze(cardOf(hs[i]), on ? 1 : 0.02, on ? 1 : 0.02, ...c);
    sw(1, !old, AGP.head); sw(2, old, AGP.head); sw(3, gl, AGP.head); sw(5, gl, AGP.glass); sw(7, !old, AGP.hair); sw(8, old, AGP.hair);
    const e = cardOf(hs[4]); runAir(e, 4, open, !old ? 0.5 : 0, LIVE.dt, RAYY); runAir(e, 4, open, old && !gl ? 0.5 : 0, LIVE.dt, RAYO); runAir(e, 4, open, gl ? 0.5 : 0, LIVE.dt, RAYG);
    runAir(cardOf(hs[6]), 6, open, !old ? 0.5 : 0, LIVE.dt, PIGM);                       // пигмент идёт в волос, пока он не седой
  },
  renew(o, t) {
    if (o.hs.length < 9) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[6].p ?? 1)), u = (t % LIFE) / LIFE, T4 = 4.0 * smooth01(u / 0.8) * (1 - smooth01((u - 0.94) / 0.05));
    RNP.rows.forEach((y, i) => { const k = Math.max(0.02, Math.min(1, T4 / RNP.len[i]) * open); squeeze(cardOf(hs[1 + i]), k, 1, RNP.x0 * 1.25, y * 1.25); });   // время идёт: ресница сменилась первой, мозг — нет
    runAir(cardOf(hs[5]), 5, open, 0, LIVE.dt, SKINUP); runAir(cardOf(hs[5]), 5, open, 0, LIVE.dt, SKINOFF);
    const v = (t % LASHT) / LASHT, fall = smooth01((v - 0.35) / 0.15), lo = cardOf(hs[7]);
    const vis = (1 - smooth01((v - 0.48) / 0.04)) * open; squeeze(lo, Math.max(0.02, vis), Math.max(0.02, vis), ...RNP.lash); if (vis > 0.03) swing(lo, -1.2 * fall, ...RNP.lash);   // старая выпадает
    const gr = smooth01((v - 0.5) / 0.45) * open; squeeze(cardOf(hs[8]), gr > 0.02 ? 1 : 0.02, Math.max(0.02, gr), ...RNP.lash);   // новая вырастает
  },
  newborn(o, t) {
    if (o.hs.length < 9) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[6].p ?? 1)), u = (t % NBCYC) / NBCYC, cry = u < 0.4 && open > 0.5;
    const fo = 1 - 0.75 * smooth01((u - 0.05) / 0.8); squeeze(cardOf(hs[1]), Math.max(0.02, fo), Math.max(0.02, fo), ...NBP.fo);   // родничок зарастает
    squeeze(cardOf(hs[3]), cry ? 0.02 : 1, cry ? 0.02 : 1, ...NBP.bface); squeeze(cardOf(hs[4]), cry ? 1 : 0.02, cry ? 1 : 0.02, ...NBP.bface);
    runAir(cardOf(hs[2]), 2, open, cry ? 0.5 : 0, LIVE.dt, TEARS); runAir(cardOf(hs[5]), 5, open, u > 0.25 && u < 0.6 ? 0.5 : 0, LIVE.dt, MOMVOICE);   // плачет — мама говорит — успокоился
    const gr = (u > 0.15 && u < 0.45) || (u > 0.65 && u < 0.95); squeeze(cardOf(hs[7]), gr ? 0.02 : 1, gr ? 0.02 : 1, ...NBP.hand); squeeze(cardOf(hs[8]), gr ? 1 : 0.02, gr ? 1 : 0.02, ...NBP.hand);   // сжимает палец
  },
  microscope(o, t) {
    if (o.hs.length < 7) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[3].p ?? 1)), u = (t % FOCUS) / FOCUS, h = u < 0.5, v = (u % 0.5) / 0.5;
    const turn = v > 0.12 && v < 0.5, sharp = smooth01((v - 0.12) / 0.36) * (1 - smooth01((v - 0.92) / 0.07));
    o.kph = (o.kph || 0) + (turn ? LIVE.dt * 2.4 : 0); swing(cardOf(hs[1]), o.kph, ...MICP.knob);   // крутим винт
    squeeze(cardOf(hs[4]), h ? 1 : 0.02, h ? 1 : 0.02, ...MICP.mc); squeeze(cardOf(hs[5]), h ? 0.02 : 1, h ? 0.02 : 1, ...MICP.mc);   // волос, потом соль
    const f = Math.max(0.004, 1 - sharp * open); squeeze(cardOf(hs[6]), f, f, ...MICP.mc);   // туман уходит — резко
    runAir(cardOf(hs[0]), 0, open, 0, LIVE.dt, LAMP);
  },
  mites(o, t) {
    if (o.hs.length < 10) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[6].p ?? 1)), u = (t % MCYC) / MCYC, sn = u > 0.5 && u < 0.68 && open > 0.5;
    squeeze(cardOf(hs[4]), sn ? 0.02 : 1, sn ? 0.02 : 1, ...MITP.head); squeeze(cardOf(hs[5]), sn ? 1 : 0.02, sn ? 1 : 0.02, ...MITP.head);   // аллергия: чих
    runAir(cardOf(hs[2]), 2, open, 0, LIVE.dt, FLAKES); runAir(cardOf(hs[2]), 2, open, u > 0.55 && u < 0.66 ? 0.9 : 0, LIVE.dt, ACHOO);
    const wash = smooth01((u - 0.7) / 0.05) * (1 - smooth01((u - 0.96) / 0.03)); o.dph = (o.dph || 0) + LIVE.dt * (0.6 + 9 * wash) * open;
    swing(cardOf(hs[1]), -o.dph, ...MITP.drum);                                          // горячая стирка: барабан крутится
    const st = Math.sin(t * 6) * 0.12 * open; swing(cardOf(hs[7]), st, -0.5, 14.0); swing(cardOf(hs[8]), -st, 0.5, 14.0);   // клещ шагает
    runAir(cardOf(hs[6]), 6, open, 0, LIVE.dt, MFOOD);
  },
  virus(o, t) {
    if (o.hs.length < 9) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[5].p ?? 1)), u = (t % VCYC) / VCYC;
    swing(cardOf(hs[1]), 0.1 * Math.sin(t * 7) * open, ...VIRP.hands);                    // руки трут друг друга
    runAir(cardOf(hs[1]), 1, open, 0, LIVE.dt, SUDS);
    const vin = smooth01(u / 0.15), vis = (1 - smooth01((u - 0.16) / 0.05)) * open, vc = cardOf(hs[3]);
    squeeze(vc, Math.max(0.02, vis), Math.max(0.02, vis), ...VIRP.vi); if (vis > 0.03) swing(vc, 0.22 * vin + 0.02 * Math.sin(t * 6), ...VIRP.viPiv);   // вирус подлетает и входит в клетку
    runAir(cardOf(hs[2]), 2, open, u > 0.18 && u < 0.4 ? 0.6 : 0, LIVE.dt, VRNA);
    const nv = smooth01((u - 0.36) / 0.2) * (1 - smooth01((u - 0.62) / 0.06)) * open; squeeze(cardOf(hs[4]), Math.max(0.02, nv), Math.max(0.02, nv), ...VIRP.nv);   // клетка делает копии
    runAir(cardOf(hs[2]), 2, open, u > 0.6 && u < 0.8 ? 0.7 : 0, LIVE.dt, VOUT);
    const near = smooth01((u - 0.45) / 0.25), brk = smooth01((u - 0.72) / 0.05) * (1 - smooth01((u - 0.95) / 0.04));
    const k = 1.15 - 0.33 * near * (1 - smooth01((u - 0.95) / 0.04)); squeeze(cardOf(hs[8]), k, k, ...VIRP.mc);   // мыло сходится к вирусу
    const e = Math.max(0.02, 1 - brk * open); squeeze(cardOf(hs[6]), e, e, ...VIRP.mc);   // и рвёт жировую оболочку
  },
  bacteria(o, t) {
    if (o.hs.length < 5) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[4].p ?? 1)), u = (t % GUTCYC) / GUTCYC;
    const grow = 0.35 + 0.65 * smooth01((u - 0.12) / 0.25) * (1 - smooth01((u - 0.92) / 0.06));
    squeeze(cardOf(hs[2]), 1, grow * open + 0.02, ...BACP.band);                         // полезные бактерии разрастаются от клетчатки
    const come = smooth01((u - 0.45) / 0.15), back = smooth01((u - 0.62) / 0.12), vis = smooth01((u - 0.4) / 0.04) * (1 - smooth01((u - 0.86) / 0.05)) * open;
    const c = cardOf(hs[3]); squeeze(c, Math.max(0.02, vis), Math.max(0.02, vis), ...BACP.bad);
    if (vis > 0.03) swing(c, 0.085 * come - 0.13 * back + 0.012 * Math.sin(t * 9), ...BACP.badPiv);   // лезет к стенке, полезные выталкивают её
    runAir(cardOf(hs[1]), 1, open, u < 0.4 ? 0.5 : 0, LIVE.dt, FIBER);
    runAir(cardOf(hs[1]), 1, open, grow > 0.8 ? 0.5 : 0, LIVE.dt, VITF); runAir(cardOf(hs[4]), 4, open, grow > 0.8 ? 0.5 : 0, LIVE.dt, VITF);
  },
  noise(o, t) {
    if (o.hs.length < 12) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[7].p ?? 1)), u = (t % LOUD) / LOUD, db = dbAt(u) * open, lv = db / 120, hot = smooth01((db - 85) / 10);
    squeeze(cardOf(hs[1]), 1, Math.max(0.02, lv), ...NOIS.bar);                           // столбик громкости
    squeeze(cardOf(hs[3]), hot > 0.5 ? 0.02 : 1, hot > 0.5 ? 0.02 : 1, ...NOIS.head); squeeze(cardOf(hs[4]), hot > 0.5 ? 1 : 0.02, hot > 0.5 ? 1 : 0.02, ...NOIS.head);
    const pul = 0.75 + 0.25 * Math.sin(Math.PI * 2 * t * (1 + 3 * lv)), k = Math.max(0.02, Math.min(1, lv * 1.6) * pul);
    squeeze(cardOf(hs[5]), k, k, ...NOIS.cups[0]); squeeze(cardOf(hs[6]), k, k, ...NOIS.cups[1]);   // звук в наушниках
    NOIS.hb.forEach((x, i) => swing(cardOf(hs[8 + i]), (0.05 + 0.5 * hot) * lv * Math.sin(Math.PI * 2 * t * (2 + 4 * lv) + i * 0.7), x, NOIS.hbY));   // волоски качаются, от грохота гнутся
    const w = Math.max(0.02, hot * (0.8 + 0.2 * Math.sin(t * 12))); squeeze(cardOf(hs[11]), w, w, ...NOIS.ring);
  },
  air(o, t) {
    if (o.hs.length < 6) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[5].p ?? 1)), u = (t % VENT) / VENT, w = smooth01((u - 0.35) / 0.1) * (1 - smooth01((u - 0.9) / 0.08)) * open;
    squeeze(cardOf(hs[2]), 1 + 0.05 * (0.5 - 0.5 * Math.cos(Math.PI * 2 * t / 3)) * open, 1, ...AIRP.chest);   // 20 вдохов в минуту
    squeeze(cardOf(hs[4]), Math.max(0.06, 1 - 0.94 * w), 1, ...AIRP.hinge);                // створка открывается
    runAir(cardOf(hs[2]), 2, open, 0, LIVE.dt, AIRCYC); runAir(cardOf(hs[5]), 5, open, 0, LIVE.dt, AIRCYC); runAir(cardOf(hs[3]), 3, open, 0.45 * w, LIVE.dt, FRESH);
  },
  cold(o, t) {
    if (o.hs.length < 5) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[3].p ?? 1)), u = (t % FROST) / FROST, hat = smooth01((u - 0.45) / 0.1) * (1 - smooth01((u - 0.93) / 0.06)) * open;
    squeeze(cardOf(hs[1]), Math.max(0.02, hat), Math.max(0.02, hat), ...COLDP.hat);      // надели шапку
    squeeze(cardOf(hs[4]), 1, 0.4 + 0.6 * hat + 0.6 * (1 - open), ...COLDP.vessel);       // без шапки холодно — сосуд сужается
    runAir(cardOf(hs[0]), 0, open, 0.6 * (1 - hat), LIVE.dt, HEATOFF); runAir(cardOf(hs[0]), 0, open, 0, LIVE.dt, COLDFLOW); runAir(cardOf(hs[2]), 2, open, 0, LIVE.dt, COLDFLOW);
  },
  sun(o, t) {
    if (o.hs.length < 6) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[5].p ?? 1)), u = (t % NOON) / NOON, cr = smooth01((u - 0.5) / 0.12) * (1 - smooth01((u - 0.94) / 0.05)), burn = smooth01((u - 0.15) / 0.3) * (1 - cr);
    swing(cardOf(hs[1]), t * 0.25, ...SUNP.sun);                                         // лучи солнца крутятся
    const bk = Math.max(0.02, burn * open); squeeze(cardOf(hs[3]), 1, bk, ...SUNP.burn);   // без крема кожа краснеет
    squeeze(cardOf(hs[4]), Math.max(0.02, cr * open), 1, ...SUNP.cream);                 // крем намазывают слева направо
    runAir(cardOf(hs[2]), 2, open, cr < 0.5 ? 0.5 : 0, LIVE.dt, UVNO); runAir(cardOf(hs[2]), 2, open, cr >= 0.5 ? 0.5 : 0, LIVE.dt, UVCR);
    runAir(cardOf(hs[5]), 5, open, 0, LIVE.dt, MELF);
  },
  laugh(o, t) {
    if (o.hs.length < 8) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[7].p ?? 1)), u = (t % GIGGLE) / GIGGLE;
    for (let i = 0; i < 3; i++) { const on = open > 0.5 && u > 0.06 + i * 0.22 && u < 0.92, x = LGH.xs[i], y = LGH.hy[i];
      squeeze(cardOf(hs[1 + 2 * i]), on ? 0.02 : 1, on ? 0.02 : 1, x, y);
      const c = cardOf(hs[2 + 2 * i]); if (on) { squeeze(c, 1, 1, x, y); swing(c, 0.05 * Math.sin(Math.PI * 2 * t * 5 + i), x, 0); } else { if (c.userData.base.r !== undefined) c.rotation.z = c.userData.base.r; squeeze(c, 0.02, 0.02, x, y); } }   // смех передаётся по цепочке
    runAir(cardOf(hs[0]), 0, open, u > 0.1 && u < 0.3 ? 0.7 : 0, LIVE.dt, HA1); runAir(cardOf(hs[0]), 0, open, u > 0.32 && u < 0.52 ? 0.7 : 0, LIVE.dt, HA2);
    runAir(cardOf(hs[7]), 7, open, 0, LIVE.dt, ENDO);
  },
  anger(o, t) {
    if (o.hs.length < 7) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[5].p ?? 1)), u = (t % RAGE) / RAGE, a = smooth01(u / 0.3) * (1 - smooth01((u - 0.4) / 0.5)), mad = a > 0.5 ? 1 : 0;
    squeeze(cardOf(hs[1]), 1, 0.18 + 0.82 * (0.15 + 0.85 * a) * open + (1 - open) * 0.82, ...ANG.base);   // столбик злости
    const fa = mad ? 1 : 0.02, fc = mad ? 0.02 : 1; squeeze(cardOf(hs[2]), fa, fa, ...ANG.face); squeeze(cardOf(hs[3]), fc, fc, ...ANG.face);
    const sh = mad ? 0.04 * Math.sin(Math.PI * 2 * t * 7) * open : 0; swing(cardOf(hs[4]), sh, 0, 0);   // кулаки трясутся
    const calm = u > 0.4 ? 0.5 - 0.5 * Math.cos(Math.PI * 2 * (u - 0.4) / 0.3) : 0, k = 0.35 + 0.65 * calm * open; squeeze(cardOf(hs[6]), k, k, ...ANG.ball);   // медленный вдох и долгий выдох
    runAir(cardOf(hs[2]), 2, open, 0.6 * mad, LIVE.dt, ANGFLOW); runAir(cardOf(hs[3]), 3, open, u > 0.4 && Math.cos(Math.PI * 2 * (u - 0.4) / 0.3) > 0 ? 0.4 : 0, LIVE.dt, ANGFLOW);
  },
  fear(o, t) {
    if (o.hs.length < 7) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[5].p ?? 1)), u = (t % SCARE) / SCARE, dark = 1 - smooth01((u - 0.5) / 0.08) * (1 - smooth01((u - 0.93) / 0.06)), f = dark * open;
    const l = 0.04 + 0.96 * (1 - dark) * open; squeeze(cardOf(hs[1]), l, l, ...FEAR0.lamp);   // включили свет
    squeeze(cardOf(hs[0]), 1 - 0.55 * (1 - f), 1 - 0.6 * (1 - f), 0, 0);              // чудище съёживается — это просто куртка
    const b = beatAt((o.fph = (o.fph || 0) + LIVE.dt * (1 + 1.4 * f))) * open; squeeze(cardOf(hs[4]), 1 + 0.16 * b, 1 + 0.16 * b, ...FEAR0.heart);   // сердце колотится
    const p = 0.6 + 0.7 * f; squeeze(cardOf(hs[6]), p, p, ...FEAR0.pupil);             // зрачок расширяется
    runAir(cardOf(hs[3]), 3, open, 0.55 * f, LIVE.dt, FEARFLOW);
  },
  emotions(o, t) {
    if (o.hs.length < 8) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[7].p ?? 1)), u = (t % 7.5) / 7.5;
    for (let i = 0; i < 5; i++) { const k = 1 + 0.18 * pulse(u, (i + 0.5) / 5, 0.06) * open; squeeze(cardOf(hs[2 + i]), k, k, ...EMO.fc[i]); }   // лица по очереди
    runAir(cardOf(hs[0]), 0, open, 0, LIVE.dt, EMOFLOW); runAir(cardOf(hs[7]), 7, open, 0, LIVE.dt, EMOFLOW);
  },
  agility(o, t) {
    if (o.hs.length < 4) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[0].p ?? 1)), u = (t % CATCH) / CATCH;
    swing(cardOf(hs[3]), (AGL.a1 - AGL.a0) * smooth01(u / 0.62) * open, ...AGL.C0);          // мяч летит по дуге
    swing(cardOf(hs[2]), -0.45 * (1 - smooth01((u - 0.2) / 0.38)) * open, ...AGL.sh);     // рука заранее идёт навстречу
    runAir(cardOf(hs[1]), 1, open, 0, LIVE.dt, AGLFLOW);
  },
  warmup(o, t) {
    if (o.hs.length < 12) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[9].p ?? 1)), w = Math.PI * 2 * t / 1.8, s = Math.sin(w);
    swing(cardOf(hs[2]), 0.35 * s * open, ...WRM.neck);                                  // 1: повороты головы
    swing(cardOf(hs[4]), -w * open, ...WRM.sh[0]); swing(cardOf(hs[5]), w * open, ...WRM.sh[1]);   // 2: круги руками
    swing(cardOf(hs[7]), 0.32 * s * open, ...WRM.hip);                                   // 3: наклоны
    const q = 1 - 0.26 * (0.5 - 0.5 * Math.cos(w)) * open; squeeze(cardOf(hs[8]), 1 + (1 - q) * 0.35, q, ...WRM.feet);   // 4: приседания
    const st = 0.5 - 0.5 * Math.cos(w * 0.5);
    squeeze(cardOf(hs[10]), 1 + 0.04 * st * open, 1, ...WRM.fib[0]); squeeze(cardOf(hs[11]), 1 + 0.3 * st * open, 1 - 0.1 * st * open, ...WRM.fib[1]);   // тёплая мышца тянется сильнее
  },
  sweat(o, t) {
    if (o.hs.length < 6) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[5].p ?? 1));
    for (let i = 0; i < 2; i++) { const u = ((t / 3.2 + i * 0.45) % 1), k = (0.25 + 0.75 * smooth01(u / 0.6) * (1 - smooth01((u - 0.75) / 0.2))) * open; squeeze(cardOf(hs[3 + i]), Math.max(0.05, k), Math.max(0.05, k), ...SWT.pores[i]); }   // капля растёт и испаряется
    swing(cardOf(hs[0]), 0.05 * Math.sin(Math.PI * 2 * t * 1.6) * open, ...SWT.feet);    // бегун бежит
    runAir(cardOf(hs[0]), 0, open, 0, LIVE.dt, SWTFLOW); runAir(cardOf(hs[2]), 2, open, 0, LIVE.dt, SWTFLOW); runAir(cardOf(hs[5]), 5, open, 0, LIVE.dt, SWTFLOW);
  },
  pulse(o, t) {
    if (o.hs.length < 6) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[4].p ?? 1)), u = ((o.pph = (o.pph || 0) + LIVE.dt * open / PCYC) % 1), bpm = PUL.bpm(u);
    const b = beatAt((o.bph = (o.bph || 0) + LIVE.dt * bpm / 70.6)) * open;               // сердце бьётся в темпе графика
    squeeze(cardOf(hs[0]), 1 + 0.12 * b, 1 + 0.12 * b, ...PUL.heart);
    squeeze(cardOf(hs[5]), 1 + 0.1 * b, 1 + 0.1 * b, ...PUL.wall);                       // артерия расширяется с каждым толчком
    squeeze(cardOf(hs[2]), 1, 1 + 0.025 * b, ...PUL.tip);                                 // пальцы чувствуют толчок
    runAir(cardOf(hs[1]), 1, open, 0.25 * bpm / 70, LIVE.dt, PULFLOW); runAir(cardOf(hs[3]), 3, open, 0, LIVE.dt, PULFLOW);
  },
  energy(o, t) {
    if (o.hs.length < 8) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[6].p ?? 1)), b = Math.sin(Math.PI * 2 * t / 8), u = (t % 6) / 6;
    swing(cardOf(hs[1]), 0.1 * b * open, ...ENG.piv);                                   // съел больше — чаша с едой перевешивает
    const d = 1 + 0.14 * Math.max(0, b) * open; squeeze(cardOf(hs[7]), d, d, ...ENG.drop);   // лишнее уходит в запас — капля растёт
    for (let i = 0; i < 3; i++) { const k = 1 - (1 - (0.12 + 0.88 * smooth01((u - 0.08 - i * 0.18) / 0.14) * (1 - smooth01((u - 0.9) / 0.08)))) * open; squeeze(cardOf(hs[3 + i]), 1, k, ENG.bx[i], ENG.base); }   // столбики растут по очереди
    runAir(cardOf(hs[1]), 1, open, 0, LIVE.dt, ENGFLOW);
  },
  plate(o, t) {
    if (o.hs.length < 7) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[5].p ?? 1)), u = (t % 4.8) / 4.8;
    for (let i = 0; i < 3; i++) { const k = 1 + 0.08 * pulse(u, 0.2 + i * 0.3, 0.08) * open; squeeze(cardOf(hs[1 + i]), k, k, ...PLATEP.c); }   // части тарелки по очереди
    const f = 1 + 0.12 * Math.sin(Math.PI * 2 * t * 2.3) * open; squeeze(cardOf(hs[6]), 2 - f, f, ...PLATEP.flame);   // огонёк дрожит
    runAir(cardOf(hs[5]), 5, open, 0, LIVE.dt, PLTFLOW);
  },
  vitamins(o, t) {
    if (o.hs.length < 7) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[6].p ?? 1)), u = (t % 4.5) / 4.5;
    for (let i = 0; i < 3; i++) { const k = 1 + 0.16 * pulse(u, 0.2 + i * 0.3, 0.07) * open; squeeze(cardOf(hs[2 + i]), k, k, 0, VIT.ys[i]); }   // значки вспыхивают по очереди
    runAir(cardOf(hs[1]), 1, open, 0, LIVE.dt, VITFLOW); runAir(cardOf(hs[6]), 6, open, 0, LIVE.dt, VITFLOW);
  },
  water(o, t) {
    if (o.hs.length < 6) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[4].p ?? 1));
    squeeze(cardOf(hs[1]), 1, 1 + 0.03 * Math.sin(Math.PI * 2 * t / 6) * open, 0, 0);   // уровень воды: попил — поднялся, вспотел — опустился
    swing(cardOf(hs[5]), 0.12 * Math.sin(Math.PI * 2 * t * 0.9) * open, ...WAT.mol);    // молекула дрожит
    runAir(cardOf(hs[0]), 0, open, 0, LIVE.dt, WATFLOW); runAir(cardOf(hs[1]), 1, open, 0, LIVE.dt, WATFLOW);
  },
  ages(o, t) {
    if (o.hs.length < 10) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[9].p ?? 1)), u = (t % 6) / 6, w = Math.PI * 2 * t / 1.1;
    for (let i = 0; i < 5; i++) { const k = 1 + 0.07 * pulse(u, (i + 0.5) / 5, 0.07) * open; squeeze(cardOf(hs[1 + i]), k, k, AGES.xs[i] * 0, AGES.yb); }   // фигуры по очереди выходят вперёд
    swing(cardOf(hs[7]), 0.2 * Math.sin(w) * open, ...AGES.hip[0]); swing(cardOf(hs[8]), -0.2 * Math.sin(w) * open, ...AGES.hip[1]);   // шаги
    swing(cardOf(hs[9]), 0.06 * Math.sin(w) * open, ...AGES.waist);                     // вперевалку
  },
  growth(o, t) {
    if (o.hs.length < 5) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[4].p ?? 1)), u = ((o.gph = (o.gph || 0) + LIVE.dt * open / GROWLEN) % 1), s = GRW.H(GRW.ageAt(u)) / 174;
    const k = 1 - (1 - s) * open; squeeze(cardOf(hs[2]), 0.55 + 0.45 * k, k, 0, 0);   // ребёнок растёт
    squeeze(cardOf(hs[0]), 1, 1 - (1 - (0.55 + 0.45 * s)) * open, ...GRW.bone0);   // и кость вместе с ним
    runAir(cardOf(hs[3]), 3, open, 0, LIVE.dt, GRWFLOW); runAir(cardOf(hs[4]), 4, open, 0, LIVE.dt, GRWFLOW);
  },
  navel(o, t) {
    if (o.hs.length < 6) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[5].p ?? 1)), kick = pulse((t % 5) / 5, 0.6, 0.08);
    swing(cardOf(hs[3]), (0.025 * Math.sin(Math.PI * 2 * t / 4) + 0.05 * kick) * open, ...NAV.fe);   // малыш покачивается в водах и толкается
    squeeze(cardOf(hs[4]), 1, 1 + 0.035 * (0.5 + 0.5 * Math.sin(Math.PI * 2 * t / 3.6)) * open, ...NAV.belly);   // живот дышит
    runAir(cardOf(hs[2]), 2, open, 0, LIVE.dt, NAVFLOW);
  },
  dna(o, t) {
    if (o.hs.length < 5) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[4].p ?? 1)), w = Math.PI * 2 * t / 5;
    squeeze(cardOf(hs[3]), 1 - 0.16 * (0.5 - 0.5 * Math.cos(w)) * open, 1, 0, 0);   // спираль словно поворачивается
    swing(cardOf(hs[0]), 0.035 * Math.sin(w * 0.8) * open, 0, 0); swing(cardOf(hs[1]), -0.035 * Math.sin(w * 0.8 + 0.6) * open, 0, 0);
    for (const i of [2, 3, 4]) runAir(cardOf(hs[i]), i, open, 0, LIVE.dt, DNAFLOW);
  },
  cells(o, t) {
    if (o.hs.length < 10) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[9].p ?? 1)), u = (t % SPLIT) / SPLIT, d = smooth01((u - 0.25) / 0.35) * (1 - smooth01((u - 0.88) / 0.1)) * open;
    swing(cardOf(hs[6]), 0.24 * d, 0, 0); swing(cardOf(hs[7]), -0.24 * d, 0, 0);       // из одной клетки — две
    CELL.mito.forEach(([x, y], i) => { const k = 1 + 0.07 * Math.max(0, Math.sin(Math.PI * 2 * (t / 1.3 + i * 0.4))) * open; squeeze(cardOf(hs[4 + i]), k, k, x, y); });   // электростанции работают
    runAir(cardOf(hs[0]), 0, open, 0, LIVE.dt, CELLFLOW); runAir(cardOf(hs[9]), 9, open, 0, LIVE.dt, CELLFLOW);
  },
  sleep(o, t) {
    if (o.hs.length < 6) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[4].p ?? 1)), u = ((o.sph = (o.sph || 0) + LIVE.dt * open / DREAMLEN) % 1);   // та же скорость, что у огонька
    let r = 0; for (const [a, b] of SLP.remU) r = Math.max(r, smooth01((u - a) / 0.012) * (1 - smooth01((u - b) / 0.012)));
    r *= open; const s = 0.3 + 0.7 * r;
    squeeze(cardOf(hs[2]), s, s, ...SLP.bub);                                          // в быстром сне снится сон
    swing(cardOf(hs[5]), 0.035 * r * Math.sin(Math.PI * 2 * t * 1.7) * Math.sign(Math.sin(Math.PI * 2 * t * 0.9) + 0.3), ...SLP.eyeC);   // глаза бегают под веками
    squeeze(cardOf(hs[1]), 1, 1 + 0.07 * (0.5 + 0.5 * Math.sin(Math.PI * 2 * t / 4.2)) * open, ...SLP.chest);   // спокойное дыхание
    runAir(cardOf(hs[3]), 3, open, 0, LIVE.dt, SLPFLOW);
  },
  balance(o, t) {
    if (o.hs.length < 4) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[3].p ?? 1)), w = Math.PI * 2 / TIPSY, a = 11 * Math.sin(w * t) * open, v = Math.cos(w * t) * open;
    swing(cardOf(hs[0]), a * Math.PI / 180, ...BAL.foot);                             // человечек качается на одной ноге
    runAir(cardOf(hs[1]), 1, open, 0.35 * v, LIVE.dt, BALFLOW); runAir(cardOf(hs[2]), 2, open, Math.abs(v) * 0.8, LIVE.dt, BALFLOW);
    runAir(cardOf(hs[3]), 3, open, 0.3 * v, LIVE.dt, BALFLOW);
  },
  hormones(o, t) {
    if (o.hs.length < 7) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[6].p ?? 1)), f = pulse((t % FEAR) / FEAR, 0.55, 0.16) * open;
    const ph = (o.hph = (o.hph || 0) + LIVE.dt * (1 + 1.2 * f)), b = 1 + 0.12 * beatAt(ph) * open;   // испуг — сердце бьётся чаще
    squeeze(cardOf(hs[3]), b, b, ...HORM.heart);
    const a = 1 + 0.06 * f; squeeze(cardOf(hs[4]), a, a, ...HORM.adr);
    for (const i of [0, 6]) runAir(cardOf(hs[i]), i, open, 0, LIVE.dt, HORMFLOW);
    runAir(cardOf(hs[4]), 4, open, 0.6 * f, LIVE.dt, HORMFLOW);
  },
  spine(o, t) {
    if (o.hs.length < 7) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[6].p ?? 1)), u = (t % REFLEX) / REFLEX, c = smooth01((u - 0.45) / 0.08) * (1 - smooth01((u - 0.78) / 0.2)) * open;
    swing(cardOf(hs[4]), -32 * c * Math.PI / 180, ...SPN.elbow);                       // рука отдёргивается от огня
    squeeze(cardOf(hs[3]), 1 - 0.12 * c, 1 + 0.5 * c, ...SPN.bic);                     // бицепс напрягается
    const fl = 1 + 0.08 * Math.sin(Math.PI * 2 * t * 3.1) * open; squeeze(cardOf(hs[5]), 2 - fl, fl, ...SPN.wick);   // огонёк дрожит
    runAir(cardOf(hs[1]), 1, open, 0, LIVE.dt, SPNFLOW); runAir(cardOf(hs[6]), 6, open, 0, LIVE.dt, SPNFLOW);
  },
  nerves(o, t) {
    if (o.hs.length < 4) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[3].p ?? 1)), c = pulse(((t + 0.15) % IMPULSE) / IMPULSE, 0.98, 0.06) + pulse(((t + 0.15) % IMPULSE) / IMPULSE, -0.02, 0.06);
    squeeze(cardOf(hs[2]), 1, 1 - 0.1 * c * open, ...NERV.musc);                     // сигнал дошёл — мышца сжимается
    runAir(cardOf(hs[1]), 1, open, 0, LIVE.dt, NERVFLOW); runAir(cardOf(hs[3]), 3, open, 0, LIVE.dt, NERVFLOW);
  },
  temp(o, t) {
    if (o.hs.length < 6) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[5].p ?? 1)), f = pulse((t % FEVER) / FEVER, 0.55, 0.2) * open;
    squeeze(cardOf(hs[5]), 1, 1 + 0.45 * f, ...TEMP.bulb);                             // столбик ползёт вверх, когда жар
    swing(cardOf(hs[3]), 0.9 * Math.sin(Math.PI * 2 * 9 * t) * Math.PI / 180 * open, ...TEMP.musc);   // на холоде мышца мелко дрожит
    for (const i of [0, 1, 2]) runAir(cardOf(hs[i]), i, open, 0, LIVE.dt, TEMPFLOW);
  },
  sneeze(o, t) {
    if (o.hs.length < 11) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[10].p ?? 1)), u = (t % SNEEZE) / SNEEZE, on = (a, b) => (u > a && u < b ? open : 0);
    const up = smooth01((u - 0.45) / 0.12) * (1 - smooth01((u - 0.8) / 0.12));
    swing(cardOf(hs[9]), -SNZ.rest * (1 - up) * Math.PI / 180 * open, ...SNZ.shoulder); if (hs[11]) swing(cardOf(hs[11]), -SNZ.rest * (1 - up) * Math.PI / 180 * open, ...SNZ.shoulder);   // предплечье за головой — вместе с плечом    // рука поднимается: чихаем в локоть
    runAir(cardOf(hs[6]), 6, open, 0.3 * on(0, 0.36), LIVE.dt, SNZFLOW); runAir(cardOf(hs[8]), 8, open, 0.9 * on(0.33, 0.56), LIVE.dt, SNZFLOW);
    runAir(cardOf(hs[5]), 5, open, 0.55 * on(0.4, 0.6), LIVE.dt, SNZFLOW); runAir(cardOf(hs[7]), 7, open, 1.6 * on(0.62, 0.72), LIVE.dt, SNZFLOW);
    runAir(cardOf(hs[10]), 10, open, 0, LIVE.dt, SNZFLOW);
  },
  tonsils(o, t) {
    if (o.hs.length < 10) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[9].p ?? 1)), sw = 1 + 0.14 * pulse((t % ANGINA) / ANGINA, 0.6, 0.15) * open;
    squeeze(cardOf(hs[2]), sw, sw, ...TONS.tl); squeeze(cardOf(hs[3]), sw, sw, ...TONS.tr);   // миндалины опухают, когда воюют с микробами
    swing(cardOf(hs[4]), 6 * Math.sin(Math.PI * 2 * t / 1.6) * Math.PI / 180 * open, ...TONS.uv);   // язычок качается
    swing(cardOf(hs[8]), 2.5 * Math.sin(Math.PI * 2 * t / 2.4) * Math.PI / 180 * open, ...TONS.spat);
    runAir(cardOf(hs[1]), 1, open, 0, LIVE.dt, TONSFLOW); runAir(cardOf(hs[9]), 9, open, 0, LIVE.dt, TONSFLOW);
  },
  lymph(o, t) {
    if (o.hs.length < 4) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[3].p ?? 1)), w = 1 + 0.06 * pulse((t % SWELL) / SWELL, 0.6, 0.18) * open;
    squeeze(cardOf(hs[1]), w, w, ...LYMPH.c);                                        // узел припухает, когда ловит микробов
    for (const i of [0, 1, 2, 3]) runAir(cardOf(hs[i]), i, open, 0, LIVE.dt, LYMPHFLOW);
  },
  germs(o, t) {
    if (o.hs.length < 6) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[5].p ?? 1));
    swing(cardOf(hs[2]), 8 * Math.sin(Math.PI * 2 * t / 0.9) * Math.PI / 180 * open, ...GERMS.rod);     // палочка дёргается, пытается вырваться
    swing(cardOf(hs[4]), 5 * Math.sin(Math.PI * 2 * t / 1.4) * Math.PI / 180 * open, ...GERMS.cocci);
    const m = 1 + 0.04 * Math.sin(Math.PI * 2 * t / 2.2) * open; squeeze(cardOf(hs[3]), m, 2 - m, ...GERMS.mac);   // макрофаг «дышит» и подтягивает добычу
    runAir(cardOf(hs[0]), 0, open, 0, LIVE.dt, GERMFLOW); runAir(cardOf(hs[5]), 5, open, 0, LIVE.dt, GERMFLOW);
  },
  blood(o, t) {
    if (o.hs.length < 5) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[4].p ?? 1)), b = beatAt(t) * open;
    squeeze(cardOf(hs[1]), 1, 1 + 0.025 * b, ...BLOOD.mid);                           // сосуд чуть расширяется с каждым ударом сердца
    runAir(cardOf(hs[1]), 1, open, (0.12 + 0.1 * b) * open, LIVE.dt, BLOODFLOW); runAir(cardOf(hs[0]), 0, open, 0, LIVE.dt, BLOODFLOW);
    runAir(cardOf(hs[4]), 4, open, 0, LIVE.dt, BLOODFLOW);
  },
  nails(o, t) {
    if (o.hs.length < 6) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[5].p ?? 1)), w = Math.sin(Math.PI * 2 * t / FILE);
    swing(cardOf(hs[4]), 4 * w * Math.PI / 180 * open, ...NAIL.handle);                // пилочка стачивает край
    runAir(cardOf(hs[0]), 0, open, 0, LIVE.dt, NAILFLOW); runAir(cardOf(hs[2]), 2, open, 0, LIVE.dt, NAILFLOW);
    runAir(cardOf(hs[4]), 4, open, 0.5 * open, LIVE.dt, NAILFLOW); runAir(cardOf(hs[5]), 5, open, 0, LIVE.dt, NAILFLOW);
  },
  hair(o, t) {
    if (o.hs.length < 6) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[5].p ?? 1)), c = coldAt(t) * open, a = 16 * c * Math.PI / 180;
    swing(cardOf(hs[1]), a, ...HAIR.exit); swing(cardOf(hs[3]), a, ...HAIR.exit);      // на холоде волос встаёт
    const m = 1 - 0.16 * c; squeeze(cardOf(hs[2]), m, m, ...HAIR.musTop);                 // мышца сжимается
    runAir(cardOf(hs[0]), 0, open, 0.5 * c, LIVE.dt, HAIRFLOW); runAir(cardOf(hs[1]), 1, open, 0, LIVE.dt, HAIRFLOW);
    runAir(cardOf(hs[3]), 3, open, 0, LIVE.dt, HAIRFLOW); runAir(cardOf(hs[5]), 5, open, 0, LIVE.dt, HAIRFLOW);
  },
  voice(o, t) {
    if (o.hs.length < 13) return;
    const hs = o.hs, hX = hs[8], hN = hs[9], hL = hs[11], hR = hs[12], open = Math.min(1, Math.max(0, hR.p ?? 1)), oo = singAt(t), buzz = (1 - oo) * 1.3 * Math.sin(Math.PI * 2 * 11 * t);
    swing(cardOf(hL), (-19 * oo + buzz) * Math.PI / 180 * open, ...VOX.front);         // на вдохе связки расходятся буквой V
    swing(cardOf(hR), (19 * oo - buzz) * Math.PI / 180 * open, ...VOX.front);          // когда поём — смыкаются и дрожат
    const z = 1 + 0.035 * (1 - oo) * Math.sin(Math.PI * 2 * 9 * t) * open; squeeze(cardOf(hX), z, z, ...VOX.lar);   // гортань дрожит — пальцами на шее это слышно
    const n = 0.02 + 0.98 * (1 - oo) * open; squeeze(cardOf(hN), n, n, ...VOX.mouth);   // ноты вылетают, только когда поём
    runAir(cardOf(hX), 8, open, (oo > 0.5 ? -0.3 : 0.24) * open, LIVE.dt, VOXFLOW);
  },
  tongue(o, t) {
    if (o.hs.length < 7) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[6].p ?? 1)), a = 8 * Math.sin(Math.PI * 2 * t / LICK) * Math.PI / 180 * open;
    swing(cardOf(hs[2]), a, ...TNG.root); swing(cardOf(hs[3]), a, ...TNG.root);        // язык лижет леденец
    runAir(cardOf(hs[2]), 2, open, 0.2 * open, LIVE.dt, TNGFLOW); runAir(cardOf(hs[6]), 6, open, 0.22 * open, LIVE.dt, TNGFLOW);
  },
  nose(o, t) {
    if (o.hs.length < 10) return;
    const hs = o.hs, open = Math.min(1, Math.max(0, hs[9].p ?? 1)), b = breathAt(t) * open, v = (breathAt(t + 0.05) - breathAt(t - 0.05)) / 0.1 * open;
    const st = 1 + 0.04 * Math.sin(Math.PI * 2 * t / 1.7) * open; squeeze(cardOf(hs[0]), 1, st, 0, 1.6);   // пар колышется
    squeeze(cardOf(hs[8]), 1 + 0.05 * b, 1 + 0.03 * b, ...NOSE.flare);                 // на вдохе крыло носа чуть раздувается
    runAir(cardOf(hs[8]), 8, open, v * 0.3, LIVE.dt, NOSEFLOW); runAir(cardOf(hs[7]), 7, open, Math.max(0, v) * 0.9, LIVE.dt, NOSEFLOW);
    runAir(cardOf(hs[9]), 9, open, 0.25 * open, LIVE.dt, NOSEFLOW);
  },
  ear(o, t) {
    if (o.hs.length < 5) return;
    const [hS, hK, hA, hD, hO] = o.hs, open = Math.min(1, Math.max(0, hO.p ?? 1)), u = (t % BEAT) / BEAT, env = u < 0.08 ? 0 : Math.exp(-(u - 0.08) * BEAT / 0.45) * open, buzz = Math.sin(Math.PI * 2 * 9 * t);
    swing(cardOf(hK), -25 * (1 - hitAt(t)) * Math.PI / 180 * open, ...EAR.stick);     // палочка бьёт по барабану
    const sk = 1 - 0.06 * env * buzz; squeeze(cardOf(hS), 1, sk, 0, 1.2);               // кожа барабана дрожит
    squeeze(cardOf(hD), 1 + 0.9 * env * buzz, 1, ...EAR.drumHead);                       // перепонка дрожит
    swing(cardOf(hO), 4 * env * buzz * Math.PI / 180, ...EAR.anvil);                     // косточки передают дрожь в улитку
    runAir(cardOf(hA), 2, open, (0.12 + 0.3 * env) * open, LIVE.dt, EARFLOW);
  },
  eye(o, t) {
    if (o.hs.length < 7) return;
    const [hB, hP, hU, hR, hF, hO, hE] = o.hs, open = Math.min(1, Math.max(0, hE.p ?? 1)), l = lightAt(t), lp = lightAt(t - 0.35);
    const r = 0.02 + 0.98 * l; squeeze(cardOf(hR), r, r, ...EYE.head);                 // луч фонарика
    const p = 1 + (1.45 - 0.8 * lp - 1) * open; squeeze(cardOf(hP), p, p, ...EYE.pupil);   // в темноте зрачок шире, на свету уже
    const b = pulse((t % BLINK) / BLINK, 0.5, 0.025), k = 0.13 + 0.87 * b; squeeze(cardOf(hU), 1, 1 + (k - 1) * open, 0, EYE.lidTop);   // моргаем
    runAir(cardOf(hE), 6, open, 0.25 * open, LIVE.dt, EYEFLOW);
  },
  teeth(o, t) {
    if (o.hs.length < 4) return;
    const [hU, hJ, hB, hM] = o.hs, open = Math.min(1, Math.max(0, hM.p ?? 1)), c = 0.5 - 0.5 * Math.cos(Math.PI * 2 * t / CHEW);
    swing(cardOf(hJ), -13 * c * Math.PI / 180 * open, ...TTH.tmj);                    // нижняя челюсть ходит вокруг сустава
    runAir(cardOf(hB), 2, open, 0.12 * open, LIVE.dt, TTHFLOW); runAir(cardOf(hM), 3, open, 0.22 * open, LIVE.dt, TTHFLOW);
  },
  joints(o, t) {
    if (o.hs.length < 4) return;
    const [hA, hS, hH, hP] = o.hs, open = Math.min(1, Math.max(0, hP.p ?? 1)), k = 0.5 - 0.5 * Math.cos(Math.PI * 2 * t / KICK), kv = Math.sin(Math.PI * 2 * t / KICK);
    swing(cardOf(hS), 50 * k * Math.PI / 180 * open, ...JNT.K);                       // петля: только вперёд и обратно
    swing(cardOf(hH), 32 * Math.sin(Math.PI * 2 * t / SWAY) * Math.PI / 180 * open, ...JNT.ball);   // шар крутится в чашке
    runAir(cardOf(hA), 0, open, (0.15 + 0.6 * Math.abs(kv)) * kv * open, LIVE.dt, JNTFLOW);
  },
  muscles(o, t) {
    if (o.hs.length < 6) return;
    const [hA, hT, hF, hB, hM, hW] = o.hs, open = Math.min(1, Math.max(0, hW.p ?? 1)), c = curlAt(t) * open, v = (curlAt(t + 0.05) - curlAt(t - 0.05)) / 0.1 * open;
    swing(cardOf(hF), (-16 + 66 * curlAt(t)) * Math.PI / 180 * open, ...MUSC.E);   // предплечье с гантелей ходит вокруг локтя
    squeeze(cardOf(hB), 1 + 0.22 * c, 1 - 0.1 * c, ...MUSC.bTop);                    // бицепс короче и толще
    squeeze(cardOf(hT), 1 - 0.14 * c, 1 + 0.03 * c, ...MUSC.tTop);                   // трицепс тянется и худеет
    squeeze(cardOf(hW), 1 - 0.2 * c, 1, 0, 14);                                        // полоски в волокне сдвигаются
    runAir(cardOf(hA), 0, open, Math.max(0, v) * 0.9, LIVE.dt, MUSCFLOW); runAir(cardOf(hT), 1, open, Math.max(0, -v) * 0.9, LIVE.dt, MUSCFLOW);
  },
  bones(o, t) {
    if (o.hs.length < 4) return;
    const [hA, hR, hB, hM] = o.hs, open = Math.min(1, Math.max(0, hM.p ?? 1));
    swing(cardOf(hR), 0.22 * Math.sin(Math.PI * 2 * t / HELLO) * open, ...BONE.shoulder);   // скелет машет: «привет!»
    runAir(cardOf(hB), 2, open, 0.12 * open, LIVE.dt, BONEFLOW); runAir(cardOf(hM), 3, open, 0.16 * open, LIVE.dt, BONEFLOW);
  },
  bladder(o, t) {
    if (o.hs.length < 4) return;
    const [hA, hB, hU, hM] = o.hs, open = Math.min(1, Math.max(0, hM.p ?? 1)), { f, out } = peeAt(t), k = 1 + (0.88 + 0.16 * f - 1) * open;
    squeeze(cardOf(hB), k, k, 0, 3.6);                                     // пузырь надувается, как шарик
    squeeze(cardOf(hU), k, k * (1 + (0.12 + 0.88 * f - 1) * open), 0, BLAD.bottom);   // уровень мочи
    const sig = f > 0.55 && !out ? 0.5 : 0;                                // от половины — сигнал в мозг
    runAir(cardOf(hA), 0, open, (0.06 + sig) * open, LIVE.dt, BLADFLOW); runAir(cardOf(hB), 1, open, 0.7 * out * open, LIVE.dt, BLADFLOW);
    runAir(cardOf(hM), 3, open, sig * 0.8 * open, LIVE.dt, BLADFLOW);
  },
  gut(o, t) {
    if (o.hs.length < 3) return;
    const [hA, hB, hM] = o.hs, open = Math.min(1, Math.max(0, hM.p ?? 1)), w = Math.sin(Math.PI * 2 * t / WAVE), push = Math.max(0, w) ** 2;
    squeeze(cardOf(hB), 1 + 0.018 * w * open, 1 - 0.022 * w * open, -0.2, 9.6);   // петли сжимаются волнами
    const w2 = Math.sin(Math.PI * 2 * t / (WAVE * 2.2)); squeeze(cardOf(hA), 1 + 0.01 * w2 * open, 1 - 0.01 * w2 * open, 0, 9);
    runAir(cardOf(hB), 1, open, (0.012 + 0.05 * push) * open, LIVE.dt, GUTFLOW);   // еда ползёт толчками
    runAir(cardOf(hA), 0, open, (0.012 + 0.02 * Math.max(0, w2)) * open, LIVE.dt, GUTFLOW);
    runAir(cardOf(hM), 2, open, 0.35 * open, LIVE.dt, GUTFLOW);
  },
  brain(o, t) {
    if (o.hs.length < 3) return;
    const [hA, hB, hM] = o.hs, open = Math.min(1, Math.max(0, hM.p ?? 1)), u = (t % THINK) / THINK;
    lobeGlow(cardOf(hB)).forEach((m, i) => { const c = (i + 0.5) / 4, d = Math.min(Math.abs(u - c), 1 - Math.abs(u - c)); m.material.opacity = 0.42 * Math.exp(-((d / 0.08) ** 2)) * open; });
    const w = 1 + 0.03 * Math.exp(-((((t % 1.1) / 1.1 - 0.1) / 0.12) ** 2)) * open; squeeze(cardOf(hM), w, w, 0, 14);   // нейрон вспыхивает
    runAir(cardOf(hA), 0, open, 0.45 * open, LIVE.dt, BRAINFLOW); runAir(cardOf(hB), 1, open, 0.35 * open, LIVE.dt, BRAINFLOW); runAir(cardOf(hM), 2, open, 0.9 * open, LIVE.dt, BRAINFLOW);
  },
  heart(o, t) {
    if (o.hs.length < 4) return;
    const [hA, hB, hC, hD] = o.hs, open = Math.min(1, Math.max(0, hD.p ?? 1)), u = (t % 0.85) / 0.85;
    const atr = (pulse(u, 0.93, 0.05) + pulse(u, -0.07, 0.05)) * open, ven = (pulse(u, 0.07, 0.055) + 0.35 * pulse(u, 0.2, 0.06)) * open;
    squeeze(cardOf(hD), 1 - 0.08 * ven, 1 - 0.06 * ven, 0.4, 6.4);       // желудочки: главный толчок
    squeeze(cardOf(hC), 1 - 0.07 * atr, 1 - 0.07 * atr, 0.2, 12.4);      // предсердия сжимаются чуть раньше
    const sw = 1 + 0.02 * pulse(u, 0.14, 0.08) * open; squeeze(cardOf(hA), sw, sw, 3.4, 14); squeeze(cardOf(hB), sw, sw, 2.0, 12);   // сосуды чуть расширяются от толчка
    const push = pulse(u, 0.12, 0.1);
    runDots(cardOf(hA), 0, open, push, LIVE.dt); runDots(cardOf(hB), 1, open, push, LIVE.dt);
  },
  dt: 0,
};
// 3.17.2: живой орган двигается 25 с после последнего касания, дальше страница замирает (телефон остывает); тап — оживает снова
let lastIn = performance.now(); addEventListener('pointerdown', () => { lastIn = performance.now(); }, true);
const LIVE_IDLE = 25000;
const liveOn = () => scene === 'page' && curOrgan && LIVE[curOrgan] && organs[curOrgan] && organs[curOrgan].hs.every((h) => h.open) && performance.now() - lastIn < LIVE_IDLE;
H.onStep((t, dt) => { if (!liveOn()) return; LIVE.dt = dt; try { LIVE[curOrgan](organs[curOrgan], t); } catch (e) { console.warn('live', e); } });
// нажатие на факт на странице поднимает его штуку
document.addEventListener('click', (e) => {
  const el = e.target.closest && e.target.closest('#pScroll .fact'); if (!el || scene !== 'page' || !cur) return;
  const list = [...document.querySelectorAll('#pScroll .fact')].filter((f) => !f.classList.contains('super') && !f.classList.contains('lock'));
  const i = list.indexOf(el); if (i >= 0) setFact(cur, i);
}, true);

// ---------- смена сцен основного скрипта ----------
let last = { scene: null, chap: null, cur: null }, openT = 0, resPre = false;
function settled() {
  if (clock < cam.t0 + cam.dur) return false;
  if (Math.abs(book3.target - book3.th) > 0.02) return false;
  if (flip) return false;
  const busy = (h) => h.pending || Math.abs(h.p - h.open) > 0.04;
  for (const id in organs) if (organs[id].hs.some(busy)) return false;
  for (const k in props) if (props[k].h && busy(props[k].h)) return false;
  return true;
}
function sync() {
  const s = scene, chg = s !== last.scene || chap.id !== last.chap || cur !== last.cur;
  const want = typeof use3D === 'function' && !!use3D();
  document.body.classList.toggle('pc3d', want);
  if (want && !H.paused && scene === 'open') wake(0.5);
  if (want && performance.now() <= activeUntil && !H.paused) {
    if (settled()) { if (!settleT) settleT = performance.now(); else if (performance.now() - settleT > 150) activeUntil = performance.now() - 1; }
    else settleT = 0;
  }
  const active = want && performance.now() <= activeUntil;
  if (MOBILE) {
    // пока камера едет, кадр рисуется грубее (плавность); на страницах с текстом — нет: там это видно как мыло
    const lo = active && !keepSharp && lowPR < 2;
    if (lo && sharp) { sharp = false; H.setPixelRatio(lowPR); }
    else if (want && !lo && !sharp) { sharp = true; H.setPixelRatio(2); finalUntil = performance.now() + 120; }
    if (want && !active && transT0) { lastTrans = performance.now() - transT0; transT0 = 0; }
  }
  const live = want && !active && liveOn();
  H.maxFps = live ? LIVE_FPS : MOBILE ? 40 : 0;
  H.paused = !want || (!active && performance.now() > finalUntil && !live);
  if (!chg) { if (s === 'res' && !resPre && R3 && sceneT() > 1.4) { resPre = true; pageCanvas('floor', 'toc'); } return; }
  resPre = false;
  wake(3.5); transT0 = performance.now();
  const prev = last.scene; last = { scene: s, chap: chap.id, cur }; keepSharp = s !== 'page';
  if (!want) return;          // игра, тест, итог — их рисует основной скрипт; мир ждёт на паузе
  // боковые кнопки появляются уже после выбора кадра — на невысоком альбомном экране перекадрируем, когда они встанут
  if (sideW() && (s === 'open' || s === 'toc' || s === 'body')) setTimeout(() => { if (scene === s) shot(s === 'body' ? 'chap' : 'toc', s === 'open' ? 1.9 : 0.7); }, 100);
  if (s === 'cover') { const close = () => { finishFlip(); setOrgan(null); book3.target = 0; showSpread('toc'); placeRibbons(-1); shot(coverShot(), prev ? 1.4 : 0.01); };
    if (prev && showing.floor && showing.floor !== 'toc') turnTo('toc', close); else close(); }
  else if (s === 'open') { setOrgan(null); showSpread('toc'); placeRibbons(-1); book3.target = WALL_A; openT = clock; shot('toc', 2.0); }
  else if (s === 'toc') { book3.target = WALL_A; const go2 = () => turnTo('toc');
    if (curOrgan) { setOrgan(null); setTimeout(go2, 380); } else go2();
    if (prev !== 'open') shot('toc', 0.8); }
  else if (s === 'body') { book3.target = WALL_A; const k = 'c:' + chap.id, go2 = () => turnTo(k);
    if (curOrgan) { setOrgan(null); setTimeout(go2, 380); } else go2();
    shot('chap', 0.85); warmChapter(chap); }
  else if (s === 'page') { book3.target = WALL_A; const id = cur;
    if (curOrgan && curOrgan !== id) setOrgan(null);
    turnTo('p:' + id, () => { if (scene === 'page' && cur === id) setOrgan(id); });
    warmNext(id);
    const pv = pageView = { t0: clock, over: false, zoom: null }; shot(organShot(id), 1.5, 0.15);
    setTimeout(() => { if (scene === 'page' && pageView === pv && !pv.zoom && !pv.over) { pv.over = true; shot(spreadShot(), 1.6); } }, 3200);   // мир на паузе — onStep не тикает, поэтому таймер
    if (!hintShown) { hintShown = true; setTimeout(() => scene === 'page' && toast3(ln('Тапни факт — подвину и прочитаю. Тапни раскладушку — покажу крупно', 'Tap a fact to zoom in and hear it. Tap the pop-up to see it up close')), 3400); } }
}
H.onStep(() => { if (scene === 'open' && clock - openT > 1.7) go('toc'); });
let pageView = { t0: 0, over: false, zoom: null }, hintShown = false;
let warmQ = [], warmT = 0;
// пока раскладушка встаёт или складывается, не вырезаем соседние органы: на телефоне слой режется 0,3–1 с и анимация дёргается
const unfolding = () => H.hinges.some((h) => h.group.visible && h.group.parent && (h.pending || Math.abs(h.p - (h.open ? 1 : 0)) > 0.03));
function warmChapter(ch) {
  const rd = ch.pages.filter((id) => ready(id)), orgW = MOBILE ? rd.slice(0, KEEP - 1) : [];
  for (const id of Object.keys(orgPend)) if (!orgW.includes(id)) dropPend(id);
  warmQ = rd.slice(0, 3).flatMap((id) => [['floor', 'p:' + id], ['wall', 'p:' + id]]).concat(orgW.map((id) => ['org', id]));
  clearTimeout(warmT); warmT = setTimeout(warmStep, 900);
  if (PRE.ids.size) { PRE.canFlip(); let j = 0; const go1 = () => { const id = rd[j++]; if (!id || chap !== ch) return; (PRE.has(id) && !organs[id] ? PRE.net(id).catch(() => {}) : Promise.resolve()).then(go1); }; setTimeout(go1, 250); }   // органы главы заранее в память: ~100 КБ каждый
}
function warmStep() { if (!warmQ.length) return; if (flip || (cam.t0 + cam.dur > clock && !H.paused) || unfolding()) { warmT = setTimeout(warmStep, 250); return; }
  const [kind, k] = warmQ.shift();
  if (kind === 'org' && !organs[k] && !orgPend[k] && PRE.has(k) && !PRE.on[k]) { const q0 = warmQ; PRE.ready(k, 4000).then(() => { if (warmQ !== q0) return; if (PRE.need(k)) PRE.ids.delete(k); warmQ.unshift(['org', k]); clearTimeout(warmT); warmT = setTimeout(warmStep, 30); }); return; }
  if (kind === 'org') { if (!organs[k]) { const st = orgPend[k] || orgStart(k); if (st.hs.length < st.layers.length) { orgLayer(st); warmQ.unshift(['org', k]); } else buildOn(k); } }
  else pageCanvas(kind, k);
  warmT = setTimeout(warmStep, 90); }
// пока читают страницу органа, вырезаем следующий орган главы по слою: иначе его первое открытие ждёт несколько секунд
function warmNext(id) {
  const ch = chapOf(id); if (!ch) return;
  const nx = ch.pages.slice(ch.pages.indexOf(id) + 1).filter((p) => ready(p)).slice(0, 1);
  for (const p of Object.keys(orgPend)) if (p !== id && !nx.includes(p)) dropPend(p);
  warmQ = nx.flatMap((p) => [['floor', 'p:' + p], ['wall', 'p:' + p], ...(MOBILE && !organs[p] ? [['org', p]] : [])]);
  clearTimeout(warmT); if (warmQ.length) warmT = setTimeout(warmStep, 2500);
}
// в 3D список фактов и название внизу не нужны: они напечатаны на развороте
const pcCss = document.createElement('style'); pcCss.textContent = 'body.pc3d #pScroll, body.pc3d #pT { display: none !important }'; document.head.appendChild(pcCss);
// тихая музыкальная шкатулка (как в старой книжке): играет на обложке, в оглавлении и на разворотах
let musT = 0, musI = 0; const NOTES = [523, 587, 659, 784, 880, 1047, 784, 659];
let musLast = performance.now();
setInterval(() => { const n = performance.now(), dt = Math.min(0.2, (n - musLast) / 1000); musLast = n; if (typeof use3D === 'function' && use3D()) music(dt); }, 50);
function music(dt) { if (save.music === false || typeof ac === 'undefined' || !ac || ac.state !== 'running') return; musT -= dt; if (musT > 0) return; musT = 0.62 + (musI % 8 === 7 ? 0.6 : 0);
  const f = NOTES[(musI * 3 + (musI >> 3)) % NOTES.length] * (musI % 16 < 8 ? 1 : 0.75); musI++; tone(f, 1.1, 'sine', 0.028); tone(f * 2, 0.5, 'triangle', 0.008); if (musI % 4 === 0) tone(f / 2, 1.4, 'sine', 0.02); }
H.onStep(() => { try { sync(); } catch (e) {} });
(function watch() { try { sync(); } catch (e) { console.warn('papercraft sync', e); } requestAnimationFrame(watch); })();

// ---------- касания: строки на странице, закладки ----------
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -PAGE_Y), hit = new THREE.Vector3();
let down = null;
cv.addEventListener('pointerdown', (e) => { e.preventDefault(); wake(1.5); audio(); down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
cv.addEventListener('pointerup', (e) => {
  if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
  if (moved > 12 || dt > 800) return;
  tap(e.clientX, e.clientY);
});
function tapFact() {
  const id = cur, lay = factLayout(id); let found = null;
  const oh = curOrgan === id && organs[id] ? ray.intersectObjects(organs[id].hs.map((h) => h.group), true) : [];
  if (oh.length) {
    if (pageView.zoom === ORG_ZOOM) { pageView.zoom = null; pageView.over = true; shot(spreadShot(), 1.1); }
    else { pageView.zoom = ORG_ZOOM; pageView.over = true; hush(); shot(organClose(id), 1.0); }
    return;
  }
  if (ray.ray.intersectPlane(plane, hit) && Math.abs(hit.z) <= PD / 2 && Math.abs(hit.x) <= PW) {
    const side = hit.x < 0 ? 'L' : 'R', px = side === 'L' ? hit.x + PW : hit.x, py = hit.z + PD / 2;
    found = lay[side].find((c) => px >= c.x0 - 0.3 && px <= c.x0 + c.w + 0.3 && py >= c.y0 - 0.3 && py <= c.y0 + c.h + 0.3) || null;
  }
  if (!found || found === pageView.zoom) {   // мимо факта или повторно по нему — снова весь разворот
    if (pageView.zoom || !pageView.over) { pageView.zoom = null; pageView.over = true; hush(); shot(spreadShot(), 1.1); }
    return;
  }
  pageView.zoom = found; pageView.over = true; shot(factShot(found), 1.0);
  if (found.kind === 'lock') { toast3(ln('Пройди тест без ошибок', 'Pass the test with no mistakes')); sfx.bad(); return; }
  const d = document.createElement('div'); d.innerHTML = found.html; speak(d);
  if (found.kind === 'fact') setFact(id, found.i, true);
}
function openChapter(i) { if (chap === CHAPTERS[i] && scene === 'body') return; chap = CHAPTERS[i]; sfx.pop(); go('body'); }
function tap(cx, cy) {
  if (scene === 'cover') { swish(0.6, 0.35, 1400); go('open'); return; }
  if (flip) return;
  const r = cv.getBoundingClientRect();
  ray.setFromCamera({ x: ((cx - r.left) / r.width) * 2 - 1, y: -((cy - r.top) / r.height) * 2 + 1 }, H.camera);
  if ((scene === 'toc' || scene === 'body') && sceneT() > 0.4) {
    const rh = ray.intersectObjects(ribbons, false); if (rh.length) { openChapter(rh[0].object.userData.chap); return; }
  }
  if (scene === 'page' && cur && sceneT() > 0.4) { tapFact(); return; }
  if (!ray.ray.intersectPlane(plane, hit) || hit.x < 0 || hit.x > PW || Math.abs(hit.z) > PD / 2) return;
  const zc = hit.z + PD / 2;
  if (scene === 'toc' && sceneT() > 0.4) {
    const n = CHAPTERS.length + 1, top = 7.2, rh = Math.min(4.8, (PD - 7.2 - 3.2) / n), i = Math.floor((zc - top) / rh);
    if (i < 0 || i >= n) return;
    if (i === CHAPTERS.length) { const Qz = QUIZZES.find((q) => quizOpen(q) && !save.quiz[q.name]) || QUIZZES.find(quizOpen); if (Qz) startQuiz(Qz); else { toast3(ln('Пройди три страницы — и тест откроется', 'Finish three pages to unlock the test')); sfx.bad(); } return; }
    openChapter(i); return;
  }
  if (scene === 'body' && sceneT() > 0.4) {
    const n = chap.pages.length, top = 7.0, rh = Math.min(4.6, (PD - 7.0 - 3.2) / n), i = Math.floor((zc - top) / rh);
    if (i < 0 || i >= n) return;
    const id = chap.pages[i];
    if (ready(id)) { sfx.pop(); openPage(id); } else { toast3(ln('«' + ORG[id].name + '» — скоро!', '“' + ORG[id].name + '” — coming soon!')); sfx.bad(); }
  }
}

// ---------- загрузка: всё вырезаем и печатаем заранее, потом один кадр со всем видимым ----------
async function prebuild(onProgress) {
  const jobs = [], first = Object.keys(ORG).find((id) => ready(id)); if (PRE.has(first)) await Promise.race([Promise.all([PRE.load(first), PRE.loadProps(first)]).catch(() => {}), new Promise((r) => setTimeout(r, 2500))]);
  jobs.push(() => { showSpread('toc'); pageCanvas('floor', 'toc'); });
  for (const c of CHAPTERS) { jobs.push(() => pageCanvas('floor', 'c:' + c.id)); jobs.push(() => pageCanvas('wall', 'c:' + c.id)); }
  const warm = Object.keys(ORG).find((id) => ready(id));
  for (const id of Object.keys(ORG)) { jobs.push(() => artImg(id)); jobs.push(() => factLayout(id)); if (MOBILE && id !== warm) continue; jobs.push(() => buildOn(id)); FACTS[id].forEach((_, i) => jobs.push(() => propOn(id, i))); }
  jobs.push(() => { for (let i = 0; i < 4; i++) sheet(i); });
  let t = performance.now();
  for (let n = 0; n < jobs.length; n++) { jobs[n](); if (performance.now() - t > 40) { onProgress(n + 1, jobs.length); await new Promise((r) => setTimeout(r, 0)); t = performance.now(); } }
  onProgress(jobs.length, jobs.length); await new Promise((r) => setTimeout(r, 0));
  const R = H.renderer, seen = new Set();
  H.scene.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) for (const k of ['map', 'normalMap', 'roughnessMap', 'alphaMap', 'bumpMap']) { const tx = m && m[k]; if (tx && !seen.has(tx)) { seen.add(tx); try { R.initTexture(tx); } catch (e) {} } } });
  const hidden = [], culled = [];
  H.scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } if (o.isMesh && o.frustumCulled) { culled.push(o); o.frustumCulled = false; } });
  try { R.compile(H.scene, H.camera); R.shadowMap.needsUpdate = true; R.render(H.scene, H.camera); } catch (e) {}
  for (const o of hidden) o.visible = false; for (const o of culled) o.frustumCulled = true;
}
shot(coverShot(), 0.01);
// ночь: настольная лампа слева сзади, тёплый круг света на книге, края стола в темноте
H.lamp(-22, 26, 10, 1, 75);
const NIGHT = { key: '#ffd29a', ki: 1.5, dir: [-0.6, 0.9, 0.45], fill: '#4a5688', fi: 0.32, sky: '#3a3450', skyG: '#1c140e', si: 0.32, leak: '#3a1e0c', wrap: 0.35, glow: 1, lamp: 70,
  post: { exposure: 0.92, tint: [1.04, 0.98, 0.92], saturation: 0.96, haze: '#140c06', hazeStart: 60, hazeEnd: 150, hazeAmount: 0.55, vignette: 0.42, vignetteColor: '#0c0603' } };
let nightNow = null;
function applyNight() { const n = isNight(); if (n === nightNow) return; nightNow = n; try { H.mixMood(n ? NIGHT : 'day'); } catch (e) {} if (n) { save.owl = 1; store(); } wake(1); }
H.start();
applyNight(); setInterval(applyNight, 60000); addEventListener('visibilitychange', () => { if (!document.hidden) applyNight(); });
const lb = document.getElementById('load'), t0 = performance.now();
await prebuild((n, N) => { lb.querySelector('i').style.width = (n / N * 100).toFixed(1) + '%'; lb.querySelector('p').textContent = ln(`Вырезаем органы… ${Math.round(n / N * 100)}%`, `Cutting out organs… ${Math.round(n / N * 100)}%`); });
window.__loadMs = Math.round(performance.now() - t0);
wake(3); R3 = { frame() {} };            // теперь основной скрипт отдаёт сцены книжки этому миру
lb.classList.add('gone'); setTimeout(() => lb.remove(), 700);
window.__pc = { H, organs, props, setFact, shot, pageShot, sideGaps, get cam() { return cam; }, turnTo, sheets, sheet, THREE, wallPivot, book3, floor, get flip() { return flip; }, get showing() { return showing; }, get curOrgan() { return curOrgan; }, spreads, pageNo, factLayout, get pageView() { return pageView; }, floorTex, wallTex, pageCache };

// открытие страницы ждёт готовый орган не дольше секунды с небольшим; пока ждём, новый тап важнее старого
{ const o0 = window.openPage; let want = 0; window.openPage = (id) => { const n = ++want; if (!use3D() && scene !== 'game' && scene !== 'res' || !PRE.need(id)) return o0(id); PRE.ready(id, 1300).then(() => n === want && o0(id)); }; }
window.__pre = { PRE, P2, organs, orgPend, orgStart, orgLayer, buildOn, dropHinge, FACTS, propOn, props, pageBase, floorCanvas, wallCanvas };
