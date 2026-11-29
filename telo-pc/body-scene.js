// «Твоё тело» на papercraft: сложенный плакат на столе раскладывается, на нём человек во весь рост и хвостики с
// подписями органов; потянул за хвостик — орган встаёт на сгибе, камера подъезжает. harness.js и papercraft/lib —
// из скилла xikhar/papercraft (MIT); рисунки органов — из «Бумажного тела» (org2d.js).
//
// PAPER SPEC
// BRIEF    детская энциклопедия о теле, 19 органов, телефон портрет; сказочная бумажная книжка
// SUBJECT  плакат «Тело человека», сложенный вчетверо, на тёплом столе; разворот — человек во весь рост и хвостики
// STOCK    тёплый кремовый картон; стол — крафт
// PALETTE  стол #c9b18c / #b99d74, плакат #f4e6cb, чернила #4a2e1c, красный заголовок #b8323c, цвета глав для хвостиков
// LIGHT    тёплый ключ слева сверху, тень — коричневая
// LENS     fov 26, наклон 55-64 над плакатом, 32-40 у органа; резкая полоса шире обычного: плакат плоский
// MOTION   плакат раскладывается по двум сгибам с перелётом; хвостик выезжает; орган встаёт на сгибе
// SOUND    шелест сгибов (harness)
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, paperMaterial } from 'papercraft/lib/paperkit-3d.js';
import { polarCameraPos } from 'papercraft/lib/paper-motion.js';
import { createHarness, MOODS } from './harness.js?v=1.0';
import { drawBodyFigure, bodyPath, rr } from './org2d.js?v=1.0';
import { buildOrgan, buildMini, C as OC } from './organs-pc.js?v=1.0';
import { buildProp } from './props.js?v=1.0';
try { await Promise.all([document.fonts.load('800 40px Rubik'), document.fonts.load('600 40px Rubik')]); } catch (e) {}
const D = await (await fetch('body-texts.json?v=1.0')).json();

const Q = new URLSearchParams(location.search);
const MOBILE = Q.has('mobile') || (!Q.has('desktop') && matchMedia('(pointer: coarse)').matches);
const C = { desk: '#c9b18c', deskB: '#b99d74', deskC: '#d6c19c', poster: '#f4e6cb', ink: '#4a2e1c', title: '#b8323c', back: '#efe0c4' };
const H = createHarness({
  ground: C.desk, stock: '#f8efe2',
  bounds: { x0: -60, x1: 60, z0: -60, z1: 52 },
  view: { pitch: 60, dist: 96, fov: 26, target: [0, 0, 0], closer: 1.0 },
  autoOpen: false, roam: true, crossTurn: 40, pixelRatio: MOBILE ? 1.35 : 2,
  light: { leak: '#7a4a2a', key: '#ffe0bf', fill: '#f2e2cc', ground: '#a88a68', mapSize: MOBILE ? 1024 : 2048, shadowExtent: 46 },
  lens: { taps: MOBILE ? 22 : 40, ao: MOBILE ? 0.9 : 1.1, haze: '#d8c09a', hazeStart: 60, hazeEnd: 160, hazeAmount: 0.2, focusBand: 0.5, ramp: 0.42, maxBlur: 10, exposure: 0.86 },
  moods: MOODS,
});

// ---------- стол ----------
H.printGround(({ g, ppu, rnd, washes, drifts }) => {
  washes([C.deskB, C.deskC, C.deskC, C.deskB]);
  drifts((x, y) => { g.strokeStyle = P2.rgba(rnd() < 0.5 ? '#8f7350' : '#e4d2ae', 0.35); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + rnd() * 10, y + (rnd() - 0.5) * 2); g.stroke(); }, { n: 9000, inside: 0.6, outside: 0.05 });
});

// ---------- плакат: раскладка ----------
const PW = 40, PH = 52, PPU = MOBILE ? 40 : 48;
const FS = 38 / 450, FEET = 18.5;                               // рисунок человека: 450 единиц в рост → 38 на плакате
const figX = (x) => x * FS, figZ = (y) => FEET + y * FS;      // координаты рисунка → плакат (x, z)
const chapCol = {}; for (const ch of D.CHAPTERS) for (const id of ch.pages) chapCol[id] = ch.tab;
const IDS = Object.keys(D.ORG);
// хвостики: по сторонам, на высоте органа, раздвинуты не ближе 3 единиц
const TABW = 10, TABH = 2.7;
const TABS = {};
for (const side of [-1, 1]) {
  const list = IDS.filter((id) => (D.SIDE[id] || 1) === side).map((id) => ({ id, z: figZ(D.SPOT[id][1]) })).sort((a, b) => a.z - b.z);
  for (let it = 0; it < 60; it++) for (let i = 1; i < list.length; i++) { const d = list[i].z - list[i - 1].z; if (d < 3.4) { list[i].z += (3.4 - d) / 2; list[i - 1].z -= (3.4 - d) / 2; } }
  const top = -19.5, bot = 23.5, lo = Math.min(...list.map((t) => t.z)), hi = Math.max(...list.map((t) => t.z));
  const shift = lo < top ? top - lo : hi > bot ? bot - hi : 0;
  for (const t of list) TABS[t.id] = { side, x: side * (PW / 2 - 1.0 - TABW / 2), z: t.z + shift, ox: figX(D.SPOT[t.id][0]), oz: figZ(D.SPOT[t.id][1]) };
}
const FONT = 'Rubik, Arial, sans-serif';
function tabDraw(g, id, cx, cz, u) {          // хвостик на плакате (canvas в пикселях, u = пикселей на единицу)
  const t = TABS[id], w = TABW * u, h = TABH * u, x = cx - w / 2, y = cz - h / 2, col = chapCol[id];
  g.save();
  g.fillStyle = 'rgba(70,40,20,.22)'; g.beginPath(); g.roundRect(x + 0.12 * u, y + 0.18 * u, w, h, 0.5 * u); g.fill();
  g.fillStyle = '#fff8ea'; g.beginPath(); g.roundRect(x, y, w, h, 0.5 * u); g.fill();
  g.fillStyle = col; g.beginPath(); if (t.side < 0) g.roundRect(x, y, 1.1 * u, h, [0.5 * u, 0, 0, 0.5 * u]); else g.roundRect(x + w - 1.1 * u, y, 1.1 * u, h, [0, 0.5 * u, 0.5 * u, 0]); g.fill();
  g.strokeStyle = 'rgba(74,46,28,.75)'; g.lineWidth = 0.08 * u; g.beginPath(); g.roundRect(x, y, w, h, 0.5 * u); g.stroke();
  g.fillStyle = C.ink; g.font = `700 ${1.42 * u}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(D.ORG[id].name, cx - t.side * 0.45 * u, cz + 0.05 * u, w - 2 * u);
  g.restore();
}
function posterCanvas() {
  const W = PW * PPU, Hh = PH * PPU, c = document.createElement('canvas'); c.width = W; c.height = Hh;
  const g = c.getContext('2d'), X = (x) => (x + PW / 2) * PPU, Z = (z) => (z + PH / 2) * PPU, u = PPU;
  g.fillStyle = C.poster; g.fillRect(0, 0, W, Hh);
  const r = P2.rng(5);
  for (let i = 0; i < 70; i++) { const x = r() * W, y = r() * Hh, rr = (4 + r() * 10) * u, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, r() < 0.5 ? 'rgba(255,250,236,.22)' : 'rgba(210,184,140,.14)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); }
  g.strokeStyle = 'rgba(74,46,28,.7)'; g.lineWidth = 0.14 * u; g.strokeRect(0.9 * u, 0.9 * u, W - 1.8 * u, Hh - 1.8 * u);
  g.strokeStyle = 'rgba(74,46,28,.4)'; g.lineWidth = 0.05 * u; g.strokeRect(1.25 * u, 1.25 * u, W - 2.5 * u, Hh - 2.5 * u);
  g.fillStyle = C.title; g.font = `800 ${2.5 * u}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ТЕЛО ЧЕЛОВЕКА', W / 2, 3.6 * u);
  g.fillStyle = 'rgba(74,46,28,.8)'; g.font = `600 ${1.0 * u}px ${FONT}`; g.fillText('Потяни за хвостик — и орган встанет', W / 2, 5.6 * u);
  // линии-выноски от органа к хвостику
  for (const id of IDS) { const t = TABS[id];
    g.strokeStyle = 'rgba(74,46,28,.55)'; g.lineWidth = 0.07 * u; g.setLineDash([0.35 * u, 0.25 * u]);
    g.beginPath(); g.moveTo(X(t.ox), Z(t.oz)); g.lineTo(X(t.x - t.side * TABW / 2), Z(t.z)); g.stroke(); g.setLineDash([]);
    g.fillStyle = chapCol[id]; g.strokeStyle = 'rgba(74,46,28,.8)'; g.lineWidth = 0.06 * u; g.beginPath(); g.arc(X(t.ox), Z(t.oz), 0.32 * u, 0, 7); g.fill(); g.stroke(); }
  // человек
  g.save(); g.setTransform(u * FS, 0, 0, u * FS, X(0), Z(FEET)); g.fillStyle = 'rgba(190,140,100,.22)'; g.beginPath(); bodyPath(g); g.fill(); g.restore();   // тень, пока фигура не легла
  for (const id of IDS) { const t = TABS[id]; g.fillStyle = chapCol[id]; g.strokeStyle = 'rgba(74,46,28,.8)'; g.lineWidth = 0.06 * u; g.beginPath(); g.arc(X(t.ox), Z(t.oz), 0.3 * u, 0, 7); g.fill(); g.stroke(); }
  // хвостики — отдельные карточки поверх плаката (см. ниже), чтобы их можно было вытянуть
  // сгибы: лёгкая тень по линиям
  for (const [x0, y0, x1, y1] of [[W / 2, 0, W / 2, Hh], [0, Hh / 2, W, Hh / 2]]) { g.strokeStyle = 'rgba(120,90,50,.18)'; g.lineWidth = 0.18 * u; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = 'rgba(255,250,236,.35)'; g.lineWidth = 0.07 * u; g.beginPath(); g.moveTo(x0 + 0.12 * u, y0 + (y0 === 0 ? 0 : 0.12 * u)); g.lineTo(x1 + 0.12 * u, y1 + (y0 === 0 ? 0 : 0.12 * u)); g.stroke(); }
  g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(H.paper.sheet, 'repeat'); g.fillRect(0, 0, W, Hh);
  return c;
}
function coverCanvas() {           // обложка: оборот одной четверти, видна сверху на сложенном плакате
  const w = PW / 2, h = PH / 2, u = PPU, c = document.createElement('canvas'); c.width = w * u; c.height = h * u; const g = c.getContext('2d');
  g.fillStyle = '#c8433f'; g.fillRect(0, 0, c.width, c.height);
  const r = P2.rng(9); for (let i = 0; i < 40; i++) { const x = r() * c.width, y = r() * c.height, rr = (3 + r() * 6) * u, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,220,200,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); }
  g.strokeStyle = 'rgba(255,240,220,.85)'; g.lineWidth = 0.12 * u; g.strokeRect(0.9 * u, 0.9 * u, c.width - 1.8 * u, c.height - 1.8 * u);
  g.fillStyle = '#fff3dc'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `800 ${3.1 * u}px ${FONT}`; g.fillText('Твоё', c.width / 2, 5.2 * u); g.fillText('тело', c.width / 2, 8.6 * u);
  g.font = `600 ${1.05 * u}px ${FONT}`; g.fillText('плакат-раскладушка', c.width / 2, 11.2 * u);
  g.save(); g.setTransform(u * FS * 0.33, 0, 0, u * FS * 0.33, c.width / 2, 23.6 * u); drawBodyFigure(g); g.restore();
  g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(H.paper.sheet, 'repeat'); g.fillRect(0, 0, c.width, c.height);
  return c;
}
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = H.renderer.capabilities.getMaxAnisotropy(); return t; };
const posterTex = tex(posterCanvas()), coverTex = tex(coverCanvas());
const backTex = H.paper.map.clone(); backTex.repeat.set(4, 5); backTex.needsUpdate = true;
const poster = new THREE.Group(); H.scene.add(poster);
const quads = [];
for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
  const geo = new THREE.PlaneGeometry(PW / 2, PH / 2), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (sx < 0 ? 0 : 0.5) + uv.getX(i) * 0.5, (sz > 0 ? 0 : 0.5) + uv.getY(i) * 0.5);
  const front = new THREE.Mesh(geo, paperMaterial({ map: posterTex, normalMap: H.paper.normalMap, normalScale: 0.5 }));
  front.rotation.x = -Math.PI / 2; front.position.set(sx * PW / 4, 0.004, sz * PH / 4);
  const isCover = sx < 0 && sz > 0;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(PW / 2, PH / 2), paperMaterial(isCover ? { map: coverTex } : { color: C.back, map: backTex }));
  back.rotation.x = Math.PI / 2; back.position.set(sx * PW / 4, -0.004, sz * PH / 4);
  // после двух сгибов обложка оказывается сверху и читается прямо
  for (const m of [front, back]) { m.castShadow = true; m.receiveShadow = true; }
  const q = new THREE.Group(); q.add(front, back); q.matrixAutoUpdate = false; poster.add(q);
  quads.push({ q, sx, sz });
}
const fold = { a1: Math.PI, a2: Math.PI, t: -1, phase: 'folded' };
const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _t1 = new THREE.Matrix4(), _t2 = new THREE.Matrix4();
function layoutPoster() {
  for (const { q, sx, sz } of quads) {
    const M = new THREE.Matrix4().makeTranslation(0, 0.02, 0);
    if (sx > 0) { _t1.makeTranslation(0, 0.03, 0); _t2.makeTranslation(0, -0.03, 0); _r.makeRotationZ(fold.a1); M.premultiply(_t2).premultiply(_r).premultiply(_t1); }
    if (sz > 0) { _t1.makeTranslation(0, 0.07, 0); _t2.makeTranslation(0, -0.07, 0); _r.makeRotationX(-fold.a2); M.premultiply(_t2).premultiply(_r).premultiply(_t1); }
    q.matrix.copy(M);
  }
}
layoutPoster();
const easeBack = (u) => { u = Math.min(1, Math.max(0, u)); const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2; };
let clock = 0;
function unfold() {
  if (fold.phase !== 'folded') return; fold.phase = 'open2'; fold.t = clock;
  H.recordFlap({ size: 1, up: true, pan: 0, distance: 0 });
}
H.onStep((t) => {
  if (fold.phase === 'open2') { const k = easeBack((t - fold.t) / 1.0); fold.a2 = Math.PI * (1 - k); if (t - fold.t > 1.0) { fold.a2 = 0; fold.phase = 'open1'; fold.t = t; H.recordFlap({ size: 1, up: true, pan: 0.3, distance: 0 }); } layoutPoster(); }
  else if (fold.phase === 'open1') { const k = easeBack((t - fold.t) / 1.0); fold.a1 = Math.PI * (1 - k); if (t - fold.t > 1.0) { fold.a1 = 0; fold.phase = 'open'; for (const id of IDS) { pull[id].k = -0.9; pull[id].v = 0; } H.recordFlap({ size: 0.4, up: true, pan: 0, distance: 0 }); } layoutPoster(); }
});

// ---------- человек: вырезан из картона слоями и лежит на плакате ----------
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
    for (const id of IDS) { if (['lungs', 'heart', 'stomach', 'brain'].includes(id)) continue; const [x, y] = D.SPOT[id];   // где остальные органы: цветные метки
      g.fillStyle = ink('#4a2e1c', 'print'); g.beginPath(); g.arc(x * FS, -y * FS, 0.36, 0, 7); g.fill(); g.fillStyle = ink(chapCol[id], 'print'); g.beginPath(); g.arc(x * FS, -y * FS, 0.27, 0, 7); g.fill(); }
  }, { w: 19.5, h: 39, res: 32, name: 'figure' });
  const card = makeCard(figPts, { paint: (P) => { figPaint(P); P.marks('dot', { color: P2.shade(OC.skinD, -0.3), alpha: 0.14, size: 0.03, density: 0.5 }); P.rim(); }, paper: H.paper, thickness: 0.12, edgeWidth: 0.08, pxPerUnit: 40, seed: 77, back: 'kraft' });
  card.rotation.x = -Math.PI / 2; card.position.set(0, 0.03, FEET); FIG.add(card);
  // органы, которые видно сквозь тело: те же вырезки, что встают, только маленькие и плашмя
  const MINI = { lungs: [[1, 2], 4.2, 0.3, 0.08], heart: [[1], 2.0, 0.42, 1], stomach: [[1], 2.4, 0.34, 1], brain: [[1], 3.1, 0.34, 1] };
  for (const [id, [which, wTarget, y, dxk]] of Object.entries(MINI)) {
    const { layers } = buildMini(id), use = which.map((i) => ({ ...layers[i], dx: layers[i].dx * dxk }));
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const l of use) for (const [px, py] of l.pts) { x0 = Math.min(x0, px + l.dx); x1 = Math.max(x1, px + l.dx); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
    const k = wTarget / (x1 - x0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, ox = figX(D.SPOT[id][0]), oz = figZ(D.SPOT[id][1]);
    use.forEach((l, i) => {
      const m = makeCard(l.pts, { paint: l.paint, paper: H.paper, thickness: 0.07, edgeWidth: 0.05, pxPerUnit: 36, seed: 90 + i, back: 'kraft' });
      m.rotation.x = -Math.PI / 2; m.scale.setScalar(k); m.position.set(ox + (l.dx - cx) * k, y + i * 0.02, oz + cy * k); FIG.add(m);
    });
  }
  for (const m of FIG.children) m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
}
H.onStep(() => { FIG.visible = fold.phase === 'open'; });

// ---------- хвостики, которые выезжают ----------
const pull = {};
for (const id of IDS) {
  const t = TABS[id], w = TABW, h = TABH;
  const pts = P2.shape.roundedRect ? P2.shape.roundedRect(w, h, 0.45) : [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]];
  const card = makeCard(pts, { paper: H.paper, thickness: 0.06, edgeWidth: 0.05, pxPerUnit: 44, seed: 500 + IDS.indexOf(id), back: 'kraft',
    paint: (P) => { P.fill('#fff8ea');
      P.layer((g) => { if (t.side < 0) g.fillRect(-w / 2 - 0.1, -0.1, 1.2, h + 0.2); else g.fillRect(w / 2 - 1.1, -0.1, 1.2, h + 0.2); }, chapCol[id], {});
      P.draw((g) => { g.save(); g.translate(-t.side * 0.45, h / 2 - 0.05); g.scale(1, -1); g.fillStyle = C.ink; g.font = `700 1.42px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(D.ORG[id].name, 0, 0, w - 2); g.restore(); });
      P.rim(); } });
  card.rotation.x = -Math.PI / 2;                     // лежит лицом вверх; его «верх» смотрит от камеры
  const g = new THREE.Group(); g.add(card); g.visible = false; H.scene.add(g);
  card.position.set(0, 0, h / 2);                    // центр хвостика в начале группы
  pull[id] = { g, k: 0, v: 0, target: 0 };
}
H.onStep((t, dt) => {
  for (const id of IDS) { const p = pull[id], tb = TABS[id];
    p.v += ((p.target - p.k) * 160 - p.v * 13) * dt; p.k += p.v * dt;
    p.g.visible = fold.phase === 'open';
    p.g.position.set(tb.x + tb.side * 1.9 * p.k, 0.06 + Math.max(0, Math.sin(Math.min(1, p.k) * Math.PI)) * 0.5, tb.z);
    p.g.rotation.z = 0; p.g.rotation.y = -tb.side * 0.04 * p.k; }
});

// ---------- органы: вырезаны из картона слоями (organs-pc.js), встают на сгибе ----------
// строятся по одному в свободных кадрах после старта, чтобы плакат открывался быстро
const organs = {};
const ORG_H = 12;
function buildOn(id) {
  if (organs[id]) return organs[id];
  const { layers, h } = buildOrgan(id), s = ORG_H / h, t = TABS[id], x = t.ox, z = t.oz + 0.4;
  const hs = layers.map((l, i) => H.popup(l.pts, l.paint, { x: x + l.dx * s, z: z + l.dz * s, yaw: l.yaw || 0, scale: s, order: 1 + i * 0.01, level: true, res: 0.8 }));
  let x0 = 1e9, x1 = -1e9; for (const l of layers) for (const [px] of l.pts) { x0 = Math.min(x0, px + l.dx); x1 = Math.max(x1, px + l.dx); }
  return (organs[id] = { hs, top: h * s, x, z, half: Math.max(-x0, x1) * s });
}
H.onStep(() => {
  for (const id in organs) for (const h of organs[id].hs) h.group.visible = h.p > 0.03 || h.open > 0;
});

// ---------- камера ----------
const SHOTS = {
  cover: { tgt: [-10, 0, -13], dist: 62, pitch: 66, azim: 0 },
  poster: { tgt: [0, 0, 2], dist: 90, pitch: 70, azim: 0, lift: 0.08 },
};
const organShot = (id) => { const o = buildOn(id); return { tgt: [o.x, o.top * 0.5, o.z], dist: 36, pitch: 38, azim: o.x * 0.012, lift: 0.2 }; };
// ---------- штуки к фактам: встают рядом с органом, ближе к камере ----------
const props = {};
function propOn(id, i) {
  const key = id + ':' + i; if (props[key]) return props[key];
  const o = buildOn(id), { pts, paint, size } = buildProp(id, i, D.FACTS[id][i], chapCol[id]);
  let y1 = 0, x0 = 1e9, x1 = -1e9; for (const [px, py] of pts) { y1 = Math.max(y1, py); x0 = Math.min(x0, px); x1 = Math.max(x1, px); }
  const k = size / y1, side = o.x > 1.5 ? -1 : 1, half = (x1 - x0) / 2 * k;
  const x = o.x + side * (o.half * 0.55 + half * 0.85), z = o.z + 3.4;
  const h = H.popup(pts, paint, { x: x - (x0 + x1) / 2 * k, z, yaw: -side * 0.12, scale: k, order: 1.6, level: true, res: 0.7 });
  return (props[key] = { h, x, z, top: size, half });
}
H.onStep(() => { for (const key in props) { const h = props[key].h; h.group.visible = h.p > 0.03 || h.open > 0; } });
let curProp = null;
// удар: передний слой органа на миг раздувается (игра «Качай кровь»)
const pulses = {};
function thump(id, k = 1) { const o = organs[id]; if (!o) return; const g = o.hs[o.hs.length - 1].group; if (!pulses[id]) pulses[id] = { g, base: g.scale.clone(), v: 0 }; pulses[id].v = Math.max(pulses[id].v, k); }
H.onStep((t, dt) => { for (const id in pulses) { const p = pulses[id]; p.v = Math.max(0, p.v - dt * 5); const e = 1 + 0.1 * Math.sin(Math.min(1, p.v) * Math.PI / 2); p.g.scale.set(p.base.x * e, p.base.y * e, p.base.z * e); } });
// загрузка: заранее вырезаем все органы и штуки к фактам и отдаём видеокарте текстуры и шейдеры,
// чтобы потом всё переключалось без подтормаживаний
async function prebuild(onProgress = () => {}) {
  const T = (window.__pbt = { org: 0, prop: 0, gpu: 0 }), timed = (k, f) => () => { const a = performance.now(); f(); T[k] += performance.now() - a; };
  const jobs = []; for (const id of IDS) { jobs.push(timed("org", () => buildOn(id))); D.FACTS[id].forEach((_, i) => jobs.push(timed("prop", () => propOn(id, i)))); }
  let t = performance.now();
  for (let n = 0; n < jobs.length; n++) {
    jobs[n]();
    if (performance.now() - t > 40) { onProgress(n + 1, jobs.length); await new Promise((r) => setTimeout(r, 0)); t = performance.now(); }
  }
  onProgress(jobs.length, jobs.length);
  await new Promise((r) => setTimeout(r, 0));
  const R = H.renderer, seen = new Set();
  H.scene.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) for (const k of ['map', 'normalMap', 'roughnessMap', 'alphaMap', 'bumpMap']) { const tx = m && m[k]; if (tx && !seen.has(tx)) { seen.add(tx); try { R.initTexture(tx); } catch (e) {} } } });
  // один кадр со всем видимым и без отсечения: так загружаются все текстуры и собираются шейдеры, в том числе теневые
  const hidden = [], culled = [];
  H.scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } if (o.isMesh && o.frustumCulled) { culled.push(o); o.frustumCulled = false; } });
  try { R.compile(H.scene, H.camera); R.shadowMap.needsUpdate = true; R.render(H.scene, H.camera); } catch (e) {}
  for (const o of hidden) o.visible = false; for (const o of culled) o.frustumCulled = true;
}
function setFact(id, i) {
  if (curProp && curProp !== id + ':' + i) H.fold(props[curProp].h, false);
  curProp = null;
  if (!id || i < 0) { if (id) shot(organShot(id), 1.4); return; }
  const o = buildOn(id), p = propOn(id, i); curProp = id + ':' + i;
  H.fold(p.h, true, 0.25);
  const l = Math.min(o.x - o.half, p.x - p.half), r = Math.max(o.x + o.half, p.x + p.half), cx = (l + r) / 2, w = r - l + 1.5;
  const narrow = H.frame.aspect < 0.8 ? 2.25 / H.frame.aspect * 0.5 : 1.3;
  shot({ tgt: [cx, Math.max(o.top, p.top) * 0.45, (o.z + p.z) / 2], dist: Math.max(36, w * narrow), pitch: 34, azim: cx * 0.01, lift: 0.2 }, 1.3);
}
const cam = { from: { ...SHOTS.cover }, to: { ...SHOTS.cover }, t0: 0, dur: 1, now: { ...SHOTS.cover } };
const ease = (u) => (u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u));
function shot(target, dur = 1.6, delay = 0) { cam.from = { ...cam.now, tgt: [...cam.now.tgt] }; cam.to = typeof target === "string" ? SHOTS[target] : target; cam.t0 = clock + delay; cam.dur = dur; }
const lift = (v = 0.14) => (H.frame.aspect < 0.8 ? v : 0.03);
H.setCameraController((t, dt, ctx) => {
  clock = t;
  const u = ease((t - cam.t0) / cam.dur), a = cam.from, b = cam.to, L = (p, q) => p + (q - p) * u;
  const c = { tgt: a.tgt.map((v, i) => L(v, b.tgt[i])), dist: L(a.dist, b.dist), pitch: L(a.pitch, b.pitch), azim: L(a.azim, b.azim), lift: L(a.lift ?? 0.14, b.lift ?? 0.14) };
  cam.now = c;
  ctx.camera.position.set(...polarCameraPos({ target: c.tgt, azim: c.azim, pitchDeg: c.pitch, dist: c.dist, time: t, drift: 0.2 }));
  const k = lift(c.lift) * c.dist * Math.tan(THREE.MathUtils.degToRad(ctx.camera.fov / 2)) * 2;
  ctx.camera.lookAt(c.tgt[0], c.tgt[1] - k * Math.cos(THREE.MathUtils.degToRad(c.pitch)), c.tgt[2]);
  ctx.target.set(...c.tgt); ctx.setFocus(...c.tgt);
  ctx.fitShadow(ctx.lights, new THREE.Vector3(c.tgt[0], 0, c.tgt[2]));
});

// ---------- выбор пальцем ----------
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
function pick(clientX, clientY) {
  const r = H.renderer.domElement.getBoundingClientRect();
  ray.setFromCamera({ x: ((clientX - r.left) / r.width) * 2 - 1, y: -((clientY - r.top) / r.height) * 2 + 1 }, H.camera);
  if (!ray.ray.intersectPlane(plane, hit)) return null;
  if (fold.phase === 'folded') return hit.x > -PW / 2 - 2 && hit.x < 2 && hit.z > -PH / 2 - 2 && hit.z < 2 ? 'cover' : null;
  if (fold.phase !== 'open') return null;
  for (const id of IDS) { const t = TABS[id]; if (Math.abs(hit.x - t.x) < TABW / 2 + 0.6 && Math.abs(hit.z - t.z) < TABH / 2 + 0.5) return id; }
  let best = null, bd = 2.6; for (const id of IDS) { const t = TABS[id], d = Math.hypot(hit.x - t.ox, hit.z - t.oz); if (d < bd) { bd = d; best = id; } }
  return best;
}

let current = null;
function showOrgan(id) {
  if (current && current !== id) { organs[current].hs.forEach((h) => H.fold(h, false)); pull[current].target = 0; setFact(null, -1); }
  current = id;
  if (!id) { shot('poster', 1.6); return; }
  pull[id].target = 1;
  buildOn(id).hs.forEach((h, i) => H.fold(h, true, 0.3 + i * 0.12));
  shot(organShot(id), 1.8, 0.45);
}
shot('cover', 0.01);
H.start();

export const World = { H, D, IDS, TABS, shot, unfold, pick, showOrgan, setFact, prebuild, thump, get folded() { return fold.phase !== 'open'; }, get phase() { return fold.phase; }, get current() { return current; }, get time() { return clock; } };
window.__world = World;
