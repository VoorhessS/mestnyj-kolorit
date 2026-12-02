// «Бумажное тело» на papercraft: визуальный мир для нашей энциклопедии. Логика, кнопки, игры и тесты — в index.html
// (как в «Бумажном теле»); этот модуль заменяет старую 3D-книжку: обложка, раскрытие «уголком», оглавление,
// разворот главы с человечком из слоёв картона и страница органа с вырезанным органом и штуками к фактам.
// Читает глобальные scene, chap, cur, save, CHAPTERS, ORG, SPOT, SIDE, FACTS, QUIZZES… из основного скрипта.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, paperMaterial } from 'papercraft/lib/paperkit-3d.js';
import { polarCameraPos } from 'papercraft/lib/paper-motion.js';
import { createHarness, MOODS } from './harness.js?v=2.0.8';
import { buildOrgan, buildMini, C as OC } from './organs-pc.js?v=2.5.0';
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
const LOW_PR = 1.0;
const wake = (sec = 3) => { activeUntil = Math.max(activeUntil, performance.now() + sec * 1000); };
addEventListener('resize', () => wake(1));
if (MOBILE) H.maxFps = 40;      // телефон: не гоним 60 кадров, меньше греется

H.printGround(({ g, rnd, washes, drifts }) => {
  washes([C.deskB, C.deskC, C.deskC, C.deskB]);
  drifts((x, y) => { g.strokeStyle = P2.rgba(rnd() < 0.5 ? '#5e442c' : '#b8966a', 0.35); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + rnd() * 10, y + (rnd() - 0.5) * 2); g.stroke(); }, { n: 9000, inside: 0.6, outside: 0.05 });
});

// ---------- книжка: нижняя страница лежит, верхняя встаёт стенкой ----------
const PW = 36, PD = 44, PAGE_Y = 0.14, PPU = MOBILE ? 32 : 40;
const FS = 34 / 450, FEET = 18.2;
const figX = (x) => x * FS, figZ = (y) => FEET + y * FS;
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = H.renderer.capabilities.getMaxAnisotropy(); return t; };
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w * PPU); c.height = Math.round(h * PPU); return c; };
const paperMul = (g, c) => { g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(H.paper.sheet, 'repeat'); g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; };
const FONT = 'Rubik, Arial, sans-serif';
const ctext = (g, s, x, y, size, col = C.ink, wt = 900, al = 'center', maxW = 0) => { g.font = `${wt} ${size}px ${FONT}`; if (maxW) { const m = g.measureText(s).width; if (m > maxW) g.font = `${wt} ${size * maxW / m}px ${FONT}`; } g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); };
const totalStars = () => [CHAPTERS.reduce((a, c) => a + chapStars(c), 0), CHAPTERS.reduce((a, c) => a + chapMax(c), 0)];

function pageBase(g, c) {
  g.fillStyle = C.page; g.fillRect(0, 0, c.width, c.height);
  const r = P2.rng(5); for (let i = 0; i < 60; i++) { const x = r() * c.width, y = r() * c.height, rr0 = (4 + r() * 10) * PPU, gr = g.createRadialGradient(x, y, 0, x, y, rr0); gr.addColorStop(0, r() < 0.5 ? 'rgba(255,250,236,.22)' : 'rgba(210,184,140,.14)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr0, y - rr0, 2 * rr0, 2 * rr0); }
}
// нижняя страница: оглавление или разворот главы (линии к органам, метки, название и звёзды)
function floorCanvas(mode) {
  const c = mkCanvas(PW, PD), g = c.getContext('2d'), u = PPU, X = (x) => (x + PW / 2) * u, Z = (z) => (z + PD / 2) * u;
  pageBase(g, c);
  const grd = g.createLinearGradient(0, 0, 0, 3 * u); grd.addColorStop(0, 'rgba(120,80,40,.3)'); grd.addColorStop(1, 'rgba(120,80,40,0)'); g.fillStyle = grd; g.fillRect(0, 0, c.width, 3 * u);   // тень у корешка
  if (mode === 'toc') {
    const [s, m] = totalStars();
    ctext(g, ln('Оглавление', 'Contents'), c.width / 2, 2.6 * u, 2.4 * u);
    ctext(g, ln(`Звёзд: ${s} из ${m}`, `Stars: ${s} of ${m}`), c.width / 2, 4.9 * u, 1.1 * u, '#a3341f', 800);
  } else if (mode === 'body') {
    ctext(g, chap.name, c.width / 2, 2.4 * u, 2.1 * u, C.ink, 900, 'center', (PW - 4) * u);
    ctext(g, ln(`Звёзд: ${chapStars(chap)} из ${chapMax(chap)}`, `Stars: ${chapStars(chap)} of ${chapMax(chap)}`), c.width / 2, 4.4 * u, 1.05 * u, '#a3341f', 800);
    g.save(); g.setTransform(u * FS, 0, 0, u * FS, X(0), Z(FEET)); g.fillStyle = 'rgba(150,110,70,.2)'; g.beginPath(); bodyPath(g); g.fill(); g.restore();
    for (const id of chap.pages) { const t = TABS[id]; if (!t) continue;
      g.strokeStyle = 'rgba(74,46,28,.6)'; g.lineWidth = 0.07 * u; g.setLineDash([0.35 * u, 0.25 * u]);
      g.beginPath(); g.moveTo(X(t.ox), Z(t.oz)); g.lineTo(X(t.x - t.side * TABW / 2), Z(t.z)); g.stroke(); g.setLineDash([]); }
  }
  paperMul(g, c); return c;
}
function wallCanvas() {   // внутренняя сторона верхней страницы — видна стенкой за разворотом
  const c = mkCanvas(PW, PD), g = c.getContext('2d'), u = PPU; pageBase(g, c);
  const y0 = c.height - 9 * u;   // низ стенки (у сгиба) — в canvas снизу
  g.save(); g.translate(c.width / 2, y0); g.rotate(-0.03);
  g.fillStyle = '#fff8ea'; g.strokeStyle = 'rgba(74,46,28,.7)'; g.lineWidth = 0.08 * u; g.beginPath(); g.roundRect(-11 * u, -2.6 * u, 22 * u, 5.2 * u, 0.6 * u); g.fill(); g.stroke();
  ctext(g, ln('Бумажное тело', 'Paper Body'), 0, -0.4 * u, 2.6 * u); ctext(g, ln('книжка-раскладушка', 'a pop-up book'), 0, 1.6 * u, 0.95 * u, '#6b4a30', 700); g.restore();
  const r = P2.rng(11); for (let i = 0; i < 26; i++) { const x = r() * c.width, y = r() * (y0 - 4 * u); g.fillStyle = ['#f3a960', '#8fc6e8', '#9ed39a', '#c9a7e8', '#e2585b'][i % 5]; g.globalAlpha = 0.35; g.beginPath(); g.arc(x, y, (0.3 + r() * 0.5) * u, 0, 7); g.fill(); }
  g.globalAlpha = 1; paperMul(g, c); return c;
}
function coverCanvas() {
  const c = mkCanvas(PW, PD), g = c.getContext('2d'), u = PPU;
  g.fillStyle = '#c8553a'; g.fillRect(0, 0, c.width, c.height);
  const r = P2.rng(9); for (let i = 0; i < 40; i++) { const x = r() * c.width, y = r() * c.height, rr0 = (3 + r() * 6) * u, gr = g.createRadialGradient(x, y, 0, x, y, rr0); gr.addColorStop(0, 'rgba(255,220,200,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr0, y - rr0, 2 * rr0, 2 * rr0); }
  g.strokeStyle = 'rgba(255,240,220,.8)'; g.lineWidth = 0.12 * u; g.strokeRect(1 * u, 1 * u, c.width - 2 * u, c.height - 2 * u);
  g.save(); g.translate(c.width / 2, 7.4 * u); g.rotate(-0.04); g.fillStyle = '#fff8ea'; g.beginPath(); g.roundRect(-12 * u, -4.2 * u, 24 * u, 8.4 * u, 0.5 * u); g.fill();
  ctext(g, ln('Бумажное', 'Paper'), 0, -1.6 * u, 3.0 * u); ctext(g, ln('тело', 'Body'), 0, 1.9 * u, 3.0 * u, '#a3341f'); g.restore();
  g.save(); g.setTransform(u * FS * 0.62, 0, 0, u * FS * 0.62, c.width / 2, 36 * u); drawBodyFigure(g); g.restore();
  g.save(); g.translate(c.width / 2, 39.6 * u); g.rotate(0.02); g.fillStyle = '#ffd36b'; g.beginPath(); g.roundRect(-10 * u, -1.6 * u, 20 * u, 3.2 * u, 0.4 * u); g.fill(); ctext(g, ln('Книжка-раскладушка', 'A pop-up book'), 0, 0, 1.3 * u); g.restore();
  paperMul(g, c); return c;
}
const book = new THREE.Group(); book.position.y = 0; H.scene.add(book);
const boardMat = paperMaterial({ color: C.red, map: H.paper.map });
const board = new THREE.Mesh(new THREE.BoxGeometry(PW + 1.2, 0.12, PD + 1.2), boardMat); board.position.y = 0.06; board.castShadow = board.receiveShadow = true; book.add(board);
const floorTex = tex(floorCanvas('toc'));
const floor = new THREE.Mesh(new THREE.PlaneGeometry(PW, PD), paperMaterial({ map: floorTex, normalMap: H.paper.normalMap, normalScale: 0.4 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = PAGE_Y; floor.receiveShadow = true; book.add(floor);
const floorCache = new Map();
function warmFloor(mode) {
  const key = mode === 'toc' ? 'toc:' + totalStars()[0] : 'body:' + chap.id + ':' + chapStars(chap) + ':' + JSON.stringify(TABS);
  let c = floorCache.get(key);
  if (!c) { c = floorCanvas(mode); floorCache.set(key, c); if (floorCache.size > 8) floorCache.delete(floorCache.keys().next().value); }
  return c;
}
function setFloor(mode) {
  const c = warmFloor(mode);
  if (floorTex.image === c) return;
  floorTex.image = c; floorTex.needsUpdate = true;
}
// верхняя страница на шарнире у дальнего края: закрыта — лежит обложкой вверх; открыта — стоит стенкой
const wallPivot = new THREE.Group(); wallPivot.position.set(0, PAGE_Y + 0.02, -PD / 2); book.add(wallPivot);
const wallBoard = new THREE.Mesh(new THREE.BoxGeometry(PW + 1.2, 0.12, PD + 1.2), boardMat); wallBoard.position.set(0, 0.09, PD / 2); wallBoard.castShadow = wallBoard.receiveShadow = true; wallPivot.add(wallBoard);
const coverFace = new THREE.Mesh(new THREE.PlaneGeometry(PW + 1.2, PD + 1.2), paperMaterial({ map: tex(coverCanvas()) }));
coverFace.rotation.x = -Math.PI / 2; coverFace.position.set(0, 0.16, PD / 2); coverFace.castShadow = true; wallPivot.add(coverFace);
const wallFace = new THREE.Mesh(new THREE.PlaneGeometry(PW, PD), paperMaterial({ map: tex(wallCanvas()), normalMap: H.paper.normalMap, normalScale: 0.4 }));
wallFace.rotation.x = Math.PI / 2; wallFace.position.set(0, 0.02, PD / 2); wallFace.receiveShadow = true; wallPivot.add(wallFace);
// face down when closed: the plane's front looks -y; after the pivot turns −100° it looks at the camera
const book3 = { th: 0, target: 0 };
H.onStep((t, dt) => { book3.th += (book3.target - book3.th) * Math.min(1, dt * 3.2); wallPivot.rotation.x = -book3.th; });

// ---------- человечек из слоёв картона (лежит на развороте) ----------
const FIG = new THREE.Group(); FIG.visible = false; H.scene.add(FIG);
{
  const T = (g, fn) => { g.save(); g.scale(FS, -FS); g.beginPath(); fn(g); g.fill(); g.restore(); };
  const [figPts, figPaint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(OC.skin); T(g, bodyPath);
    g.fillStyle = ink(OC.skinD, 'print'); T(g, (q) => { rr(q, 34, -340, 28, 174, 22); for (const s of [-1, 1]) rr(q, s * 92 + 4, -318, 8, 140, 4); rr(q, -12, -200, 6, 196, 3); rr(q, 42, -200, 8, 196, 4); q.moveTo(42, -390); q.arc(0, -395, 42, -0.5, 1.2); });
    g.fillStyle = ink(OC.skinL, 'print'); T(g, (q) => { q.moveTo(-20, -420); q.ellipse(-16, -414, 14, 9, -0.5, 0, 7); rr(q, -54, -330, 16, 120, 8); });
    g.fillStyle = ink('#4a7bd0'); T(g, (q) => { q.moveTo(-56, -200); q.lineTo(56, -200); q.lineTo(56, -140); q.lineTo(8, -140); q.lineTo(2, -168); q.lineTo(-2, -168); q.lineTo(-8, -140); q.lineTo(-56, -140); q.closePath(); });
    g.fillStyle = ink('#3a63ad', 'print'); T(g, (q) => { rr(q, -56, -200, 112, 7, 3); rr(q, 30, -193, 26, 53, 4); });
    g.fillStyle = ink(OC.hair); T(g, (q) => { q.moveTo(-43, -398); q.bezierCurveTo(-46, -440, 40, -450, 44, -404); q.bezierCurveTo(30, -420, 0, -428, -18, -416); q.bezierCurveTo(-30, -410, -38, -400, -43, -398); q.closePath(); });
    g.fillStyle = ink(OC.boneL); T(g, (q) => { for (const s of [-1, 1]) { rr(q, s * 92 - 4, -300, 8, 96, 4); for (const y of [-300, -204]) { q.moveTo(s * 92 + 3, y); q.arc(s * 92 - 3, y, 6, 0, 7); q.moveTo(s * 92 + 9, y); q.arc(s * 92 + 3, y, 6, 0, 7); }
      rr(q, s * 28 - 5.5, -182, 11, 108, 5); for (const y of [-182, -74]) { q.moveTo(s * 28 + 4, y); q.arc(s * 28 - 4, y, 7.5, 0, 7); q.moveTo(s * 28 + 11, y); q.arc(s * 28 + 4, y, 7.5, 0, 7); } } });
    g.fillStyle = ink(OC.ink, 'print'); T(g, (q) => { for (const s of [-1, 1]) { q.moveTo(s * 15 + 3.2, -378); q.ellipse(s * 15, -378, 3.2, 4, 0, 0, 7); } });
    g.fillStyle = ink('#d8545e', 'print'); T(g, (q) => { q.moveTo(-9, -368); q.quadraticCurveTo(0, -356, 9, -368); q.quadraticCurveTo(0, -361, -9, -368); });
    g.fillStyle = ink('#e88a80', 'print'); T(g, (q) => { for (const s of [-1, 1]) { q.moveTo(s * 26 + 6, -366); q.ellipse(s * 26, -366, 6, 4, 0, 0, 7); } });
  }, { w: 17.5, h: 35, res: 32, name: 'figure' });
  const card = makeCard(figPts, { paint: (P) => { figPaint(P); P.marks('dot', { color: P2.shade(OC.skinD, -0.3), alpha: 0.14, size: 0.03, density: 0.5 }); P.rim(); }, paper: H.paper, thickness: 0.12, edgeWidth: 0.08, pxPerUnit: 40, seed: 77, back: 'kraft' });
  card.rotation.x = -Math.PI / 2; card.position.set(0, PAGE_Y + 0.03, FEET); FIG.add(card);
}
// маленькие вырезки органов главы «Внутри», плашмя на теле; метки-кольца у остальных органов главы
const MINIS = new THREE.Group(); FIG.add(MINIS);
{
  const MINI = { lungs: [[1, 2], 3.8, 0.3, 0.08], heart: [[1], 1.8, 0.42, 1], stomach: [[1], 2.2, 0.34, 1], brain: [[1], 2.8, 0.34, 1] };
  for (const [id, [which, wTarget, y, dxk]] of Object.entries(MINI)) {
    const { layers } = buildMini(id), use = which.map((i) => ({ ...layers[i], dx: layers[i].dx * dxk }));
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const l of use) for (const [px, py] of l.pts) { x0 = Math.min(x0, px + l.dx); x1 = Math.max(x1, px + l.dx); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
    const k = wTarget / (x1 - x0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, ox = figX(SPOT[id][0]), oz = figZ(SPOT[id][1]);
    use.forEach((l, i) => {
      const m = makeCard(l.pts, { paint: l.paint, paper: H.paper, thickness: 0.07, edgeWidth: 0.05, pxPerUnit: 36, seed: 90 + i, back: 'kraft' });
      m.rotation.x = -Math.PI / 2; m.scale.setScalar(k); m.position.set(ox + (l.dx - cx) * k, PAGE_Y + y + i * 0.02, oz + cy * k); MINIS.add(m);
    });
  }
}
const RINGS = new THREE.Group(); FIG.add(RINGS);
const ringMat = {};
function ringFor(id) {
  const col = (CHAPTERS.find((c) => c.pages.includes(id)) || {}).tab || '#a3341f';
  const m = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.52, 28), ringMat[col] || (ringMat[col] = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95 })));
  m.rotation.x = -Math.PI / 2; m.position.set(figX(SPOT[id][0]), PAGE_Y + 0.4, figZ(SPOT[id][1])); m.userData.id = id; return m;
}
for (const id of Object.keys(ORG)) RINGS.add(ringFor(id));
FIG.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

// ---------- хвостики органов главы: карточки на развороте, выезжают ----------
const TABW = 8.6, TABH = 2.7;
const TABS = {};
function layoutTabs() {
  for (const k in TABS) delete TABS[k];
  for (const side of [-1, 1]) {
    const list = chap.pages.filter((id) => (SIDE[id] || 1) === side).map((id) => ({ id, z: figZ(SPOT[id][1]) })).sort((a, b) => a.z - b.z);
    for (let it = 0; it < 60; it++) for (let i = 1; i < list.length; i++) { const d = list[i].z - list[i - 1].z; if (d < 3.6) { list[i].z += (3.6 - d) / 2; list[i - 1].z -= (3.6 - d) / 2; } }
    const top = -14, bot = 19, lo = Math.min(...list.map((t) => t.z), 0), hi = Math.max(...list.map((t) => t.z), 0);
    const shift = lo < top ? top - lo : hi > bot ? bot - hi : 0;
    for (const t of list) TABS[t.id] = { side, x: side * (PW / 2 - 0.8 - TABW / 2), z: t.z + shift, ox: figX(SPOT[t.id][0]), oz: figZ(SPOT[t.id][1]) };
  }
}
const tabCards = {};
function tabCard(id) {      // хвостик: имя органа, цветная полоска главы и звёзды
  const t = TABS[id], w = TABW, h = TABH, st = save.stars[id] || 0, col = (CHAPTERS.find((c) => c.pages.includes(id)) || {}).tab || '#a3341f';
  const pts = [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]];
  const card = makeCard(pts, { paper: H.paper, thickness: 0.06, edgeWidth: 0.05, pxPerUnit: 44, seed: 500 + id.length * 7, back: 'kraft',
    paint: (P) => { const { g } = P; P.fill('#fff8ea');
      P.layer((gg) => { if (t.side < 0) gg.fillRect(-w / 2 - 0.1, -0.1, 1.1, h + 0.2); else gg.fillRect(w / 2 - 1.0, -0.1, 1.1, h + 0.2); }, col, {});
      P.draw(() => { g.save(); g.translate(-t.side * 0.45, h * 0.64); g.scale(1, -1); g.fillStyle = C.ink; g.font = `900 1.05px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ORG[id].name, 0, 0, w - 2); g.restore();
        for (let i = 0; i < 3; i++) { const cx = -t.side * 0.45 + (i - 1) * 0.95, cy = h * 0.27; g.beginPath(); for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 0.17 : 0.38; k ? g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); g.fillStyle = i < st ? '#ffc93b' : '#e2d4b8'; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 0.05; g.stroke(); } });
      P.rim(); } });
  card.rotation.x = -Math.PI / 2; card.position.set(0, 0, h / 2);
  const grp = new THREE.Group(); grp.add(card); H.scene.add(grp);
  return { g: grp, k: -0.9, v: 0, target: 0, sig: st };
}
// вырезанные хвостики не выбрасываем, а прячем: при новом заходе в главу печатаем только те, где поменялись звёзды
// (раньше каждый заход печатал все заново, а старые оставались в памяти видеокарты)
const tabStore = {};
function freeObj(root) {
  root.traverse((o) => { if (!o.isMesh) return; o.geometry && o.geometry.dispose();
    for (const m of [].concat(o.material)) { if (!m) continue; for (const key of ['map', 'emissiveMap']) { const t = m[key]; if (t && t.isCanvasTexture && t !== H.paper.map) t.dispose(); } m.dispose(); } });
}
function showTabs(on) {
  for (const id in tabCards) { const p = tabCards[id]; if (!on || !TABS[id] || p.sig !== (save.stars[id] || 0)) { H.scene.remove(p.g); delete tabCards[id]; } }
  if (!on) return;
  for (const id of chap.pages) if (!tabCards[id]) {
    let p = tabStore[id];
    if (p && p.sig !== (save.stars[id] || 0)) { H.scene.remove(p.g); freeObj(p.g); p = null; }
    if (!p) p = tabStore[id] = tabCard(id); else { H.scene.add(p.g); p.k = -0.9; p.v = 0; p.target = 0; }
    tabCards[id] = p;
  }
}
// прогрев: пока книжка стоит на обложке или в оглавлении, по одному вырезаем хвостики всех глав заранее,
// чтобы первый заход в главу не ждал печати (было ~1 с). Форма хвостика зависит только от стороны.
let warmQ = null;
function warmTabs() {
  if (warmQ === null) warmQ = CHAPTERS.flatMap((c) => c.pages);
  while (warmQ.length && (tabStore[warmQ[0]] || !ORG[warmQ[0]] || !SPOT[warmQ[0]])) warmQ.shift();
  if (!warmQ.length) return;
  const id = warmQ.shift(), had = TABS[id];
  if (!had) TABS[id] = { side: SIDE[id] || 1 };
  const p = tabStore[id] = tabCard(id); H.scene.remove(p.g);
  if (!had) delete TABS[id];
  p.g.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) { const tx = m && m.map; if (tx) try { H.renderer.initTexture(tx); } catch (e) {} } });
}
setInterval(() => { if (R3 && H.paused && (scene === 'toc' || scene === 'cover')) warmTabs(); }, 250);
H.onStep((t, dt) => {
  for (const id in tabCards) { const p = tabCards[id], tb = TABS[id]; if (!tb) continue;
    p.v += ((p.target - p.k) * 160 - p.v * 13) * dt; p.k += p.v * dt;
    p.g.position.set(tb.x + tb.side * 1.9 * p.k, PAGE_Y + 0.06 + Math.max(0, Math.sin(Math.min(1, p.k) * Math.PI)) * 0.5, tb.z); p.g.rotation.y = -tb.side * 0.04 * p.k; }
});

// ---------- оглавление: главы встают картонками ----------
const TOC = new THREE.Group(); H.scene.add(TOC);
let tocItems = [], tocEff = [];
const ICON = { inside: 'heart', move: 'bones', senses: 'eye', guard: 'blood', control: 'sleep', grow: 'cells' };
function tocCardPaint(i) {
  const isQuiz = i === CHAPTERS.length, c = CHAPTERS[i], W = 25, Hh = 6.4;
  let l1, l2, l3, bg = '#fff8ea', tab = isQuiz ? '#ffc93b' : c.tab;
  if (isQuiz) { const Qz = QUIZZES.find((q) => quizOpen(q) && !save.quiz[q.name]) || QUIZZES.find(quizOpen), done = QUIZZES.filter((q) => save.quiz[q.name]).length;
    l1 = ln('Проверь себя', 'Quiz yourself'); l2 = Qz ? (save.quiz[Qz.name] ? ln('Можно пройти ещё раз', 'You can take it again') : ln('Новый тест открыт — жми!', 'New test unlocked — tap!')) : ln('Тест откроется после трёх страниц', 'Unlocks after three pages'); l3 = ln(`Тесты: ${done} из ${QUIZZES.length}`, `Tests: ${done} of ${QUIZZES.length}`); bg = Qz ? '#ffe7a3' : '#ece2cc'; }
  else { l1 = c.name; l2 = c.sub; l3 = ln(`${c.pages.length} стр. · звёзд ${chapStars(c)}/${chapMax(c)}`, `${c.pages.length} pages · stars ${chapStars(c)}/${chapMax(c)}`); }
  return { W, Hh, sig: JSON.stringify([l1, l2, l3, bg, tab]), paint: (P) => { const { g } = P;
    P.fill(bg);
    P.layer((gg) => { gg.fillRect(W / 2 - 1.6, -0.1, 1.7, Hh + 0.2); }, tab, {});
    P.draw(() => { const tx = (s, x, y, size, col, wt) => { g.save(); g.translate(x, y); g.scale(1, -1); g.font = `${wt} ${size}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, 0, 0, W - 9.6); g.restore(); };
      tx(l1, -W / 2 + 7.4, Hh * 0.7, 1.45, C.ink, 900); tx(l2, -W / 2 + 7.4, Hh * 0.45, 0.78, '#6b4a30', 700); tx(l3, -W / 2 + 7.4, Hh * 0.22, 0.78, '#a3341f', 800); });
    P.marks('dot', { color: '#5a3418', alpha: 0.1, size: 0.03, density: 0.3 }); P.rim(); } };
}
// карточка оглавления меняется только текстом (звёзды, тесты): перевырезаем лишь изменившиеся карточки, без значков,
// а старую выбрасываем из памяти (раньше после каждой звезды все 11 штук печатались заново, ~4 с на телефоне)
function dropHinge(h) {
  h.group.parent && h.group.parent.remove(h.group);
  const k = H.hinges.indexOf(h); if (k >= 0) H.hinges.splice(k, 1);
  freeObj(h.group);
}
function buildToc() {
  const n = CHAPTERS.length + 1;
  for (let i = 0; i < n; i++) {
    const { W, Hh, paint, sig } = tocCardPaint(i), z = -13.5 + i * Math.min(5.6, 29 / (n - 1)), it = tocItems[i];   // 7 карточек (6 глав + тест) влезают до края страницы
    if (it && it.sig === sig) continue;
    if (tocEff[i] === undefined) tocEff[i] = H.sharpAt(0, z) ? 1 : 0;   // печать как при первой сборке
    const pts = [[-W / 2, 0], [W / 2, 0], [W / 2, Hh], [-W / 2, Hh]];
    const card = H.popup(pts, paint, { x: 0, z, yaw: (i % 2 ? 0.02 : -0.02), order: 1, level: true, res: 0.8, effects: tocEff[i] });
    if (it) { dropHinge(it.hs[0]); it.hs[0] = card; it.sig = sig; continue; }
    const hs = [card], icon = i < CHAPTERS.length ? ICON[CHAPTERS[i].id] : null;
    if (icon) { const { layers, h } = buildMini(icon), l = layers[layers.length - 1], s = 4.6 / h; hs.push(H.popup(l.pts, l.paint, { x: -W / 2 + 3.6 - l.dx * s, z: z + 0.5, yaw: 0, scale: s, order: 1.1, level: true, res: 0.8 })); }
    tocItems[i] = { i, z, hs, sig };
  }
}
function showToc(on) { tocItems.forEach((it, i) => it.hs.forEach((h, j) => H.fold(h, on, on ? 0.04 + i * 0.07 + j * 0.04 : 0))); }
H.onStep(() => { for (const it of tocItems) for (const h of it.hs) h.group.visible = h.p > 0.03 || h.open > 0; });

// ---------- органы и штуки к фактам ----------
const organs = {}, ORG_H = 12;
function buildOn(id) {
  if (organs[id]) return organs[id];
  const { layers, h } = buildOrgan(id), s = ORG_H / h, x = figX(SPOT[id][0]), z = figZ(SPOT[id][1]) + 0.4;
  const hs = layers.map((l, i) => H.popup(l.pts, l.paint, { x: x + l.dx * s, z: z + l.dz * s, yaw: l.yaw || 0, scale: s, order: 1 + i * 0.01, level: true, res: 0.8 }));
  let x0 = 1e9, x1 = -1e9; for (const l of layers) for (const [px] of l.pts) { x0 = Math.min(x0, px + l.dx); x1 = Math.max(x1, px + l.dx); }
  return (organs[id] = { hs, top: h * s, x, z, half: Math.max(-x0, x1) * s });
}
const props = {};
function propOn(id, i) {
  const key = id + ':' + i; if (props[key]) return props[key];
  const o = buildOn(id), col = (CHAPTERS.find((c) => c.pages.includes(id)) || {}).tab || '#a3341f', { pts, paint, size } = buildProp(id, i, FACTS[id][i], P2.shade(col, -0.15));
  let y1 = 0, x0 = 1e9, x1 = -1e9; for (const [px, py] of pts) { y1 = Math.max(y1, py); x0 = Math.min(x0, px); x1 = Math.max(x1, px); }
  const k = size / y1, side = o.x > 1.5 ? -1 : 1, half = (x1 - x0) / 2 * k;
  const x = o.x + side * (o.half * 0.55 + half * 0.85), z = o.z + 3.4;
  const h = H.popup(pts, paint, { x: x - (x0 + x1) / 2 * k, z, yaw: -side * 0.12, scale: k, order: 1.6, level: true, res: 0.7 });
  return (props[key] = { h, x, z, top: size, half });
}
H.onStep(() => {
  for (const id in organs) for (const h of organs[id].hs) h.group.visible = h.p > 0.03 || h.open > 0;
  for (const key in props) { const h = props[key].h; h.group.visible = h.p > 0.03 || h.open > 0; }
});

// ---------- камера ----------
const SHOTS = {
  cover: { tgt: [0, 0, 0], dist: 104, pitch: 70, azim: 0, lift: 0.04 },
  toc: { tgt: [0, 3, -1], dist: 92, pitch: 50, azim: 0, lift: 0.08 },
  body: { tgt: [0, 0, 1], dist: 98, pitch: 66, azim: 0, lift: 0.07 },
};
const organShot = (id) => { const o = buildOn(id); return { tgt: [o.x, o.top * 0.5, o.z], dist: H.frame.aspect < 0.8 ? 44 : 64, pitch: 34, azim: o.x * 0.012, lift: 0.4 }; };
const cam = { from: { ...SHOTS.cover }, to: { ...SHOTS.cover }, t0: 0, dur: 1, now: { ...SHOTS.cover } };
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
  if (curOrgan && curOrgan !== id) { organs[curOrgan].hs.forEach((h) => H.fold(h, false)); if (tabCards[curOrgan]) tabCards[curOrgan].target = 0; setFact(null, -1); }
  if (id && curOrgan !== id) { buildOn(id).hs.forEach((h, i) => H.fold(h, true, 0.3 + i * 0.12)); if (tabCards[id]) tabCards[id].target = 1; }
  curOrgan = id;
}
function setFact(id, i) { wake(2.6);
  if (curProp && curProp !== id + ':' + i) H.fold(props[curProp].h, false);
  curProp = null;
  if (!id || i < 0) return;
  const o = buildOn(id), p = propOn(id, i); curProp = id + ':' + i;
  H.fold(p.h, true, 0.25);
  const l = Math.min(o.x - o.half, p.x - p.half), r = Math.max(o.x + o.half, p.x + p.half), cx = (l + r) / 2, w = r - l + 1.5;
  const narrow = H.frame.aspect < 0.8 ? 2.25 / H.frame.aspect * 0.5 : 1.3;
  shot({ tgt: [cx, Math.max(o.top, p.top) * 0.45, (o.z + p.z) / 2], dist: Math.max(H.frame.aspect < 0.8 ? 44 : 64, w * narrow), pitch: 34, azim: cx * 0.01, lift: 0.4 }, 1.3);
}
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
  for (const id in tabCards) { const p = tabCards[id]; if (Math.abs(p.target - p.k) > 0.04 || Math.abs(p.v) > 0.3) return false; }
  const busy = (h) => h.pending || Math.abs(h.p - h.open) > 0.04;
  for (const it of tocItems) if (it.hs.some(busy)) return false;
  for (const id in organs) if (organs[id].hs.some(busy)) return false;
  for (const k in props) if (props[k].h && busy(props[k].h)) return false;
  return true;
}
function sync() {
  const s = scene, chg = s !== last.scene || chap.id !== last.chap || cur !== last.cur;
  const want = typeof use3D === 'function' && !!use3D();
  if (want && !H.paused && (scene === 'open' || tocItems.some((it) => it.hs.some((h) => h.p > 0.03 && h.p < 0.97)))) wake(0.5);
  if (want && performance.now() <= activeUntil && !H.paused) {
    if (settled()) { if (!settleT) settleT = performance.now(); else if (performance.now() - settleT > 150) activeUntil = performance.now() - 1; }
    else settleT = 0;
  }
  const active = want && performance.now() <= activeUntil;
  if (MOBILE) {
    // пока камера едет, кадр рисуется грубее (плавность); на возвратах к оглавлению и к телу — нет: там это видно как мыло
    const lo = active && !keepSharp;
    if (lo && sharp) { sharp = false; H.setPixelRatio(LOW_PR); }
    else if (want && !lo && !sharp) { sharp = true; H.setPixelRatio(2); finalUntil = performance.now() + 120; }
    if (want && !active && transT0) { lastTrans = performance.now() - transT0; transT0 = 0; }
  }
  H.paused = !want || (!active && performance.now() > finalUntil);
  if (!chg) { if (s === 'res' && !resPre && R3 && sceneT() > 1.4) { resPre = true; buildToc(); warmFloor('toc'); } return; }
  resPre = false;
  wake(3.5); transT0 = performance.now();
  const prev = last.scene; last = { scene: s, chap: chap.id, cur }; keepSharp = s === 'toc' || s === 'body';
  if (!want) return;          // игра, тест, итог — их рисует основной скрипт; мир ждёт на паузе
  if (s === 'cover') { book3.target = 0; showToc(false); FIG.visible = false; showTabs(false); setOrgan(null); shot('cover', prev ? 1.4 : 0.01); }
  else if (s === 'open') { book3.target = 1.75; openT = clock; shot('toc', 1.6); setFloor('toc'); buildToc(); }
  else if (s === 'toc') { book3.target = 1.75; setFloor('toc'); FIG.visible = false; showTabs(false); setOrgan(null); buildToc(); showToc(true); shot('toc', prev === 'open' ? 0.8 : 0.75); }
  else if (s === 'body' || s === 'page') {
    book3.target = 1.75; showToc(false);
    layoutTabs(); setFloor('body'); FIG.visible = true; MINIS.visible = chap.id === 'inside';
    RINGS.children.forEach((r) => { r.visible = chap.pages.includes(r.userData.id) && !(chap.id === 'inside' && ['lungs', 'heart', 'stomach', 'brain'].includes(r.userData.id)); });
    showTabs(true);
    if (s === 'body') { setOrgan(null); shot('body', 0.85); }
    else { setOrgan(cur); shot(organShot(cur), 1.7, 0.4); }
  }
}
H.onStep((t, dt) => {
  if (scene === 'open' && clock - openT > 1.25) go('toc');
  const pu = 1 + Math.sin(t * 3) * 0.12; RINGS.children.forEach((r) => r.scale.setScalar(pu));
});
// тихая музыкальная шкатулка (как в старой книжке): играет на обложке, в оглавлении и на разворотах
let musT = 0, musI = 0; const NOTES = [523, 587, 659, 784, 880, 1047, 784, 659];
let musLast = performance.now();
setInterval(() => { const n = performance.now(), dt = Math.min(0.2, (n - musLast) / 1000); musLast = n; if (typeof use3D === 'function' && use3D()) music(dt); }, 50);
function music(dt) { if (save.music === false || typeof ac === 'undefined' || !ac || ac.state !== 'running') return; musT -= dt; if (musT > 0) return; musT = 0.62 + (musI % 8 === 7 ? 0.6 : 0);
  const f = NOTES[(musI * 3 + (musI >> 3)) % NOTES.length] * (musI % 16 < 8 ? 1 : 0.75); musI++; tone(f, 1.1, 'sine', 0.028); tone(f * 2, 0.5, 'triangle', 0.008); if (musI % 4 === 0) tone(f / 2, 1.4, 'sine', 0.02); }
H.onStep(() => { try { sync(); } catch (e) {} });
(function watch() { try { sync(); } catch (e) { console.warn('papercraft sync', e); } requestAnimationFrame(watch); })();

// ---------- касания ----------
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -PAGE_Y), hit = new THREE.Vector3();
let down = null;
cv.addEventListener('pointerdown', (e) => { e.preventDefault(); wake(1.5); audio(); down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
cv.addEventListener('pointerup', (e) => {
  if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
  if (moved > 12 || dt > 800) return;
  tap(e.clientX, e.clientY);
});
function tap(cx, cy) {
  if (scene === 'cover') { swish(0.6, 0.35, 1400); go('open'); return; }
  const r = cv.getBoundingClientRect();
  ray.setFromCamera({ x: ((cx - r.left) / r.width) * 2 - 1, y: -((cy - r.top) / r.height) * 2 + 1 }, H.camera);
  if (scene === 'toc' && sceneT() > 0.5) {
    const meshes = []; for (const it of tocItems) for (const h of it.hs) h.group.traverse((o) => { if (o.isMesh) { o.userData.toc = it.i; meshes.push(o); } });
    const hits = ray.intersectObjects(meshes, false); if (!hits.length) return;
    const i = hits[0].object.userData.toc;
    if (i === CHAPTERS.length) { const Qz = QUIZZES.find((q) => quizOpen(q) && !save.quiz[q.name]) || QUIZZES.find(quizOpen); if (Qz) startQuiz(Qz); else { toast3(ln('Пройди три страницы — и тест откроется', 'Finish three pages to unlock the test')); sfx.bad(); } return; }
    chap = CHAPTERS[i]; sfx.pop(); swish(0.4, 0.3); go('body'); return;
  }
  if ((scene === 'body' && sceneT() > 0.8) || scene === 'page') {
    if (!ray.ray.intersectPlane(plane, hit)) return;
    let id = null;
    for (const k of chap.pages) { const t = TABS[k]; if (t && Math.abs(hit.x - t.x) < TABW / 2 + 0.6 && Math.abs(hit.z - t.z) < TABH / 2 + 0.5) id = k; }
    if (!id) { let bd = 2.8; for (const k of chap.pages) { const d = Math.hypot(hit.x - figX(SPOT[k][0]), hit.z - figZ(SPOT[k][1])); if (d < bd) { bd = d; id = k; } } }
    if (!id || id === cur && scene === 'page') return;
    if (ready(id)) openPage(id); else { toast3(ln('«' + ORG[id].name + '» — скоро!', '“' + ORG[id].name + '” — coming soon!')); sfx.bad(); }
  }
}

// ---------- загрузка: всё вырезаем заранее, потом один кадр со всем видимым ----------
async function prebuild(onProgress) {
  const jobs = []; for (const id of Object.keys(ORG)) { jobs.push(() => buildOn(id)); FACTS[id].forEach((_, i) => jobs.push(() => propOn(id, i))); }
  jobs.push(() => buildToc());
  let t = performance.now();
  for (let n = 0; n < jobs.length; n++) { jobs[n](); if (performance.now() - t > 40) { onProgress(n + 1, jobs.length); await new Promise((r) => setTimeout(r, 0)); t = performance.now(); } }
  onProgress(jobs.length, jobs.length); await new Promise((r) => setTimeout(r, 0));
  const R = H.renderer, seen = new Set();
  H.scene.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) for (const k of ['map', 'normalMap', 'roughnessMap', 'alphaMap', 'bumpMap']) { const tx = m && m[k]; if (tx && !seen.has(tx)) { seen.add(tx); try { R.initTexture(tx); } catch (e) {} } } });
  const hidden = [], culled = [];
  H.scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } if (o.isMesh && o.frustumCulled) { culled.push(o); o.frustumCulled = false; } });
  try { R.compile(H.scene, H.camera); R.shadowMap.needsUpdate = true; R.render(H.scene, H.camera); } catch (e) {}
  for (const o of hidden) o.visible = false; for (const o of culled) o.frustumCulled = true;
  FIG.visible = false;
}
shot('cover', 0.01);
H.start();
const lb = document.getElementById('load'), t0 = performance.now();
await prebuild((n, N) => { lb.querySelector('i').style.width = (n / N * 100).toFixed(1) + '%'; lb.querySelector('p').textContent = ln(`Вырезаем органы… ${Math.round(n / N * 100)}%`, `Cutting out organs… ${Math.round(n / N * 100)}%`); });
window.__loadMs = Math.round(performance.now() - t0);
wake(3); R3 = { frame() {} };            // теперь основной скрипт отдаёт сцены книжки этому миру
lb.classList.add('gone'); setTimeout(() => lb.remove(), 700);
window.__pc = { H, organs, props, TABS, tabCards, tabStore, get warmQ() { return warmQ; }, tocItems, setFact, shot, get curOrgan() { return curOrgan; } };
