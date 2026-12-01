// papercraft / templates / popup-3d / scene.js: the countryside WORKED EXAMPLE scene. Replace this file with your own world:
// your palette, your printed ground, YOUR pieces (designed with references/procedural-art.md and mechanisms.md, not the
// countryside examples recoloured), your landmarks and built ground, your fill, your hero. Keep harness.js as it is.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, clusterLayout, platform } from 'papercraft/lib/paperkit-3d.js';
import * as EX from 'papercraft/examples/countryside.js';
import { boxHouse, bridge } from 'papercraft/examples/built-ground.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness } from './harness.js';

// ---- 1. palette: THIS WORLD'S ONLY (autumn countryside: warm orange / rust / ochre lead; sage, teal and cream
// accents). Do not start from these hexes: derive your own from your brief (references/palettes.md section 3) ------
const C = {
  ground: '#cfc4a1', wash: '#a8ae84', washWarm: '#d4cba6', path: '#f3e6c6', river: '#46aa9e', riverDeep: '#2e8079', foam: '#f6ecd4',
  field: '#d6b86c', leafA: '#e0852c', leafB: '#c9542b', leafC: '#d9a03a', pine: '#62803f', bush: '#3f8a74', bushB: '#8a9c55',
  hill: '#86a07f', hillB: '#a9b98f',
  trunk: '#74452a', wall: '#ecd4b0', roof: '#c8513b', roofB: '#9c5636', roofC: '#b5683a', window: '#ffc45a', stone: '#b7a386',
  wood: '#a8683a', hay: '#dcb055', ink: '#3a2412', cloak: '#4f6a8a', hat: '#e3b04b', door: '#3f7a70', earth: '#b98a58', turf: '#8f9c4c', meadow: '#b3aa6a',
};
// the leading lines (section 2 prints them): the river and the path curve diagonally through the frame and cross ONCE,
// at a bridge. Each bends ~4 times in view (two sines, ~30 and ~45 units long): one gentle sine reads as a ruler-straight road.
const riverX = (z) => -26.4 - z * 0.8 + Math.sin(z * 0.15) * 3 + Math.sin(z * 0.23 + 2.1) * 2.6;   // top centre -> left edge
const pathX = (z) => 6 + z * 0.7 + Math.sin(z * 0.13 + 1) * 2.4 + Math.sin(z * 0.21 + 0.4) * 2.8;  // bottom right -> the bridge -> top left
const HERO_AT = [pathX(3) + 0.2, 3];   // where the hero starts: the subject a frame narrower than 16:9 swings toward
// one diorama: the hero walks anywhere the overview shows (walkArea), the camera drifts a few units with him (camBox),
// and the fill covers every frame that walk can bring (H.inReach), so he never finds bare page. The view is authored
// for 16:9; ?size=1080x1920 (a Reel) or ?aspect=1:1 renders the same world in another format (references/formats.md)
const H = createHarness({ ground: C.ground, view: { pitch: 56, dist: 84, target: [19.3, 1.5, -4.5], closer: 1.1, subjectY: 0.02 }, focus: [20, 0.4, -4.5], bounds: { x0: -64, x1: 64, z0: -62, z1: 38 }, play: true,
  walkArea: { x0: -18, x1: 30, z0: -24, z1: 7 }, camBox: { x0: 10, x1: 24, z0: -9, z1: -2 }, subject: [20, -4] });
const { walk, flags } = H;
let RES = 1;   // print resolution of the fill (popup res): the ring past the overview prints a little coarser
const popup = (pts, paint, o = {}) => H.popup(pts, paint, { res: RES, ...o });

// ---- 2. the printed ground: watercolour washes, torn-paper river, path and fields, marks gathered in drifts ---------
// THIS WORLD'S ground, not a recipe: replace it with your world's own floor and features (deck plates, sand ripples,
// snow drifts, tiles, a lava channel), printed with the same tools; no river unless your world has water.
// Here the river and the path (riverX, pathX above) are the leading lines.
const fields = [[22, -24, 12, 8, 0.2], [27, 4, 8, 6, -0.25]];      // x, z, w, d, angle
// ферма: шесть грядок (3×2) справа от тропинки, их печать — на земле, всходы и урожай встают картами
const PLOT = { x0: 13.2, z0: -8.2, w: 4.0, d: 2.7, gap: 0.8 };
const PLOTS = Array.from({ length: 6 }, (_, i) => ({ i, x: PLOT.x0 + (i % 3) * (PLOT.w + PLOT.gap) + PLOT.w / 2, z: PLOT.z0 + Math.floor(i / 3) * (PLOT.d + PLOT.gap) + PLOT.d / 2, crop: null, t: 0, ripe: false, hs: [] }));
const POND = { x: pathX(-3) - 9.6, z: -3.4, rx: 6.2, rz: 3.4 };     // a pond by the path with a jetty: the ground stays flat
const inPond = (x, z, k = 1) => ((x - POND.x) / (POND.rx * k)) ** 2 + ((z - POND.z) / (POND.rz * k)) ** 2 < 1;
const pondPts = (k) => Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2, w = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5); return [POND.x + Math.cos(a) * POND.rx * k * w, POND.z + Math.sin(a) * POND.rz * k * w]; });
H.printGround(({ g, ppu, X, Z, rnd, washes, torn, band, ribbon, drifts }) => {
  washes([C.wash, C.wash, C.wash, C.washWarm, C.washWarm]);
  for (const [fx, fz, fw, fd, fa] of fields) {                       // field patches: torn ochre paper with furrows
    const ca = Math.cos(fa), sa = Math.sin(fa), corner = ([u, v]) => [fx + u * ca - v * sa, fz + u * sa + v * ca];
    torn([[-fw / 2, -fd / 2], [fw / 2, -fd / 2], [fw / 2, fd / 2], [-fw / 2, fd / 2]].map(corner), P2.rgba(C.field, 0.8));
    g.save(); g.translate(X(fx), Z(fz)); g.rotate(fa);
    g.strokeStyle = P2.rgba(P2.shade(C.field, -0.3), 0.45); g.lineWidth = 0.22 * ppu;
    for (let k = -fd / 2 + 0.7; k < fd / 2 - 0.4; k += 0.9) { g.beginPath(); g.moveTo((-fw / 2 + 0.6) * ppu, k * ppu); g.lineTo((fw / 2 - 0.6) * ppu, (k + 0.2) * ppu); g.stroke(); }
    g.restore();
  }
  for (const pl of PLOTS) {                                          // грядки: тёмная вспаханная земля с бороздами
    const hw = PLOT.w / 2, hd = PLOT.d / 2;
    torn([[pl.x - hw - 0.25, pl.z - hd - 0.25], [pl.x + hw + 0.25, pl.z - hd - 0.25], [pl.x + hw + 0.25, pl.z + hd + 0.25], [pl.x - hw - 0.25, pl.z + hd + 0.25]], '#c9a06a');
    torn([[pl.x - hw, pl.z - hd], [pl.x + hw, pl.z - hd], [pl.x + hw, pl.z + hd], [pl.x - hw, pl.z + hd]], '#7a4a2e');
    g.strokeStyle = P2.rgba('#4f2e1a', 0.6); g.lineWidth = 0.2 * ppu;
    for (let k = -hd + 0.45; k < hd - 0.2; k += 0.62) { g.beginPath(); g.moveTo(X(pl.x - hw + 0.3), Z(pl.z + k)); g.lineTo(X(pl.x + hw - 0.3), Z(pl.z + k + 0.06)); g.stroke(); }
    g.strokeStyle = P2.rgba('#a87a52', 0.55); g.lineWidth = 0.1 * ppu;
    for (let k = -hd + 0.62; k < hd - 0.2; k += 0.62) { g.beginPath(); g.moveTo(X(pl.x - hw + 0.3), Z(pl.z + k)); g.lineTo(X(pl.x + hw - 0.3), Z(pl.z + k + 0.06)); g.stroke(); }
  }
  // river (THIS world's water: a countryside stream; do not carry it, its torn rim or its ripples into a world whose
  // brief has no water): a torn pale paper border, the turquoise water piece on it, a deeper channel, ripple highlights
  torn(band(riverX, (z) => 3.1 + Math.sin(z * 0.4) * 0.15), '#f2e6c6');
  torn(band(riverX, (z) => 2.55 + Math.sin(z * 0.3 + 1) * 0.2), C.river, 'rgba(250,240,220,0.35)');
  ribbon(riverX, 2.4, P2.rgba(C.riverDeep, 0.55), undefined, undefined, 0.4);
  for (let k = 0, n = Math.round(2.6 * (H.bounds.z1 - H.bounds.z0)); k < n; k++) {   // ~2.6 ripples per unit of river: the sheet's length varies with the formats it serves
    const z = H.bounds.z0 + rnd() * (H.bounds.z1 - H.bounds.z0), x = riverX(z) + (rnd() - 0.5) * 3.8, l = (0.6 + rnd() * 1.1) * ppu, pale = k % 3 !== 0;
    g.strokeStyle = pale ? P2.rgba(C.foam, 0.85) : P2.rgba(C.riverDeep, 0.7); g.lineWidth = pale ? 0.12 * ppu : 0.09 * ppu;
    g.beginPath(); g.moveTo(X(x) - l / 2, Z(z)); g.quadraticCurveTo(X(x), Z(z) - 0.12 * ppu, X(x) + l / 2, Z(z)); g.stroke();
  }
  // the pond: a torn pale rim, the water, a deeper middle, ripples and lily pads
  torn(pondPts(1.12), '#f2e6c6'); torn(pondPts(1.0), C.river, 'rgba(250,240,220,0.35)'); torn(pondPts(0.6), P2.rgba(C.riverDeep, 0.5), 'rgba(0,0,0,0)');
  for (let k = 0; k < 70; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 0.85, x = POND.x + Math.cos(a) * POND.rx * r, z = POND.z + Math.sin(a) * POND.rz * r, l = (0.4 + rnd() * 0.7) * ppu;
    g.strokeStyle = P2.rgba(C.foam, 0.8); g.lineWidth = 0.1 * ppu; g.beginPath(); g.moveTo(X(x) - l / 2, Z(z)); g.quadraticCurveTo(X(x), Z(z) - 0.1 * ppu, X(x) + l / 2, Z(z)); g.stroke(); }
  for (let k = 0; k < 9; k++) { const a = rnd() * 6.283, r = 0.55 + rnd() * 0.3, x = POND.x + Math.cos(a) * POND.rx * r, z = POND.z + Math.sin(a) * POND.rz * r, rr = (0.35 + rnd() * 0.2) * ppu;
    g.fillStyle = '#5f8a4a'; g.beginPath(); g.moveTo(X(x), Z(z)); g.arc(X(x), Z(z), rr, a, a + 5.6); g.closePath(); g.fill();
    if (k % 3 === 0) { g.fillStyle = '#f3dce0'; g.beginPath(); g.arc(X(x) + rr * 0.3, Z(z) - rr * 0.2, rr * 0.28, 0, 7); g.fill(); } }
  torn(band(pathX, (z) => 1.25 + Math.sin(z * 0.5) * 0.12), C.path); // path: a torn strip of pale paper, a worn centre
  ribbon(pathX, 0.7, P2.rgba('#fbf1d8', 0.45), undefined, undefined, 0.2);
  // the path's edge: a slightly darker, greener fringe just outside it and fine grit inside (a bare pale strip reads
  // as an unprinted gap in the sheet)
  for (const sd of [-1, 1]) ribbon((z) => pathX(z) + sd * (1.47 + Math.sin(z * 0.5) * 0.12), 0.36, P2.rgba(P2.shade(C.turf, -0.15), 0.26), undefined, undefined, 0.15);
  for (let k = 0, n = Math.round(20 * (H.bounds.z1 - H.bounds.z0)); k < n; k++) {   // ~20 grit dots per unit of path
    const z = H.bounds.z0 + rnd() * (H.bounds.z1 - H.bounds.z0), x = pathX(z) + (rnd() - 0.5) * 2.2, r = (0.05 + rnd() * 0.06) * ppu;
    g.fillStyle = rnd() < 0.6 ? P2.rgba(P2.shade(C.path, -0.3), 0.55) : P2.rgba('#fff6e2', 0.7);
    g.beginPath(); g.ellipse(X(x), Z(z), r * 1.3, r, rnd() * 3, 0, 7); g.fill();
  }
  drifts((x, y) => {                                                  // grass ticks and flowers gathered in drifts
    if (rnd() < 0.75) { g.strokeStyle = P2.rgba(rnd() < 0.5 ? '#6c7c4a' : '#8d9a58', 0.75); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y - 5 - rnd() * 5); g.stroke(); }
    else { g.fillStyle = rnd() < 0.5 ? '#f3e6c8' : '#c8452d'; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; g.beginPath(); g.arc(x + Math.cos(t) * 2.2, y + Math.sin(t) * 2.2, 1.6, 0, 7); g.fill(); } }
  });
});

// ---- 3. the pieces: silhouettes + layered prints (the countryside examples), a few drawn here with fromDrawing -----
// Proportions from the shipped frames: the hero ~8 % of the frame height, trees ~2-2.5x the hero, bushes and rocks
// ~0.5-0.9x the hero, houses ~1.7x. Each kind is a function returning [outline, print].
let rnd = P2.rng(101);                // one seeded stream per section: an edit in one section never reshuffles another
const D = P2.draw2, between = (a, b) => a + rnd() * (b - a);
// slotted crosses (trees, pines) are placed without a yaw: the harness turns them as the source game does
const tuft = (w, h, n) => P2.shape.mound(rnd, { w, h, lobes: n, depth: 0.42 }); // rounded blades: pointed ones read as combs
const dome = (w, h, n = 24) => { const p = [[-w / 2, 0], [w / 2, 0]]; for (let i = 1; i < n; i++) { const a = (i / n) * Math.PI; p.push([Math.cos(a) * w / 2, Math.sin(a) * h]); } return p; };
const mound = (w, h, lobes = 7, depth = 0.18) => P2.shape.mound(rnd, { w, h, lobes, depth }); // flat base: stands on its fold
const peak = (w, h, lean = 0.15) => { const p = [[w / 2, 0]]; for (let i = 1; i < 28; i++) { const t = i / 28, x = w / 2 - t * w, k = Math.min(1, Math.abs(x / (w / 2) - lean)); p.push([x, h * (1 - Math.pow(k, 1.7)) * (0.95 + 0.05 * Math.sin(t * 11))]); } p.push([-w / 2, 0]); return p; };
const stonePrint = (P) => { P.gradient(P2.shade(C.stone, 0.1), P2.shade(C.stone, -0.15), 0.4); P.marks('brick', { color: P2.shade(C.stone, -0.45), alpha: 0.55, size: 0.08 }); P.marks('dot', { color: P2.shade(C.stone, 0.4), alpha: 0.4, size: 0.03, density: 0.4 }); P.innerShade(P2.shade(C.stone, -0.6), { alpha: 0.4, blurPx: 8 }); };
const K = {
  tree: () => { const h = between(7, 9), w = h * between(0.76, 0.86); return [P2.roughen(EX.shape.tree(rnd, { w, h, lobes: 7 + Math.floor(rnd() * 3), canopy: 0.76, trunk: 0.26 }), rnd), EX.paintTree({ leaf: [C.leafA, C.leafB, C.leafC][Math.floor(rnd() * 3)], trunk: C.trunk, ink: C.ink }, { trunkTop: 0.24 })]; },
  pine: () => { const h = between(7.5, 10); return [P2.roughen(EX.shape.pine(rnd, { w: h * 0.6, h }), rnd), EX.paintPine({ leaf: C.pine, trunk: C.trunk, ink: C.ink })]; },
  shrub: () => { const w = between(4, 5); return [P2.roughen(mound(w, w * 0.62, 9, 0.12), rnd), EX.paintBush({ leaf: C.leafB }, { bands: 2 })]; },
  flowers: () => [P2.roughen(mound(6, 2.0, 11, 0.25), rnd), EX.paintBush({ leaf: '#6f8f5a' }, { bands: 0, flowers: true, motifs: false })],
  tuft: () => [tuft(3.4, 2.4, 7), EX.paintBush({ leaf: '#8f9c5c' }, { bands: 2, flowers: false, motifs: false })],
  reeds: () => [tuft(3.0, 3.6, 9), EX.paintBush({ leaf: '#7d8f4f' }, { bands: 1, flowers: false, motifs: false })],
  rock: () => { const w = between(3.6, 5); return [P2.roughen(mound(w, w * 0.55, 4, 0.1), rnd), EX.paintRock({ stone: C.stone, ink: C.ink })]; },
  mushroom: () => [EX.props.mushroom(between(2.0, 2.5)), EX.paintMushroom()],
  stump: () => [P2.fromDrawing((g) => { D.rect(g, -0.45, 0, 0.9, 0.9, 0.05); D.ell(g, 0, 0.9, 0.45, 0.14); D.rect(g, 0.4, 0.5, 0.35, 0.1); }, { w: 1.6, h: 1.1, name: 'stump' }).map(([x, y]) => [x * 1.8, y * 1.8]), EX.paintWood({ wood: '#8a5634' }, { planks: 1 })],
  fox: () => EX.critter.fox(2.2),
  cat: () => EX.critter.cat(1.9, { coat: rnd() < 0.5 ? '#d98a3e' : '#8f8172' }),
  duck: () => EX.critter.duck(1.6),
  hen: () => EX.critter.hen(1.5),
  bench: () => [EX.props.bench(2.0), EX.paintWood({ wood: C.wood })],
  sign: () => [EX.props.signpost(3.2), EX.paintWood({ wood: '#b9844f' }, { planks: 1 })],
  barrel: () => [EX.props.barrel(2.2), EX.paintWood({ wood: '#97552f' }, { planks: 4, vertical: true })],
  fence: () => [EX.shape.fence({ w: 5.4, h: 2.0, pickets: 6 }), EX.paintWood({ wood: '#b07a48' }, { planks: 1 })],
  hay: () => [P2.roughen(dome(3.4, 2.4), rnd), (P) => { P.gradient(P2.shade(C.hay, 0.15), P2.shade(C.hay, -0.18), 0.5); P.marks('hatch', { color: P2.shade(C.hay, -0.4), alpha: 0.4, size: 0.05, angle: 0.5 }); P.marks('hatch', { color: P2.shade(C.hay, 0.35), alpha: 0.35, size: 0.07, angle: -0.4 }); P.innerShade(P2.shade(C.hay, -0.6), { alpha: 0.4, blurPx: 8 }); }],
  well: () => [P2.fromDrawing((g) => { D.rect(g, -0.62, 0, 1.24, 0.62, 0.08); D.rect(g, -0.56, 0.5, 0.1, 0.8); D.rect(g, 0.46, 0.5, 0.1, 0.8); D.poly(g, [[-0.82, 1.2], [0, 1.62], [0.82, 1.2]]); }, { w: 1.7, h: 1.66, name: 'well' }),
    (P) => { const { box, g } = P; stonePrint(P); P.draw(() => { g.fillStyle = C.wood; g.fillRect(box.x0 - 1, box.y0 + box.h * 0.37, box.w + 2, box.h * 0.36); g.fillStyle = C.roof; g.fillRect(box.x0 - 1, box.y0 + box.h * 0.72, box.w + 2, box.h); }); P.marks('scallop', { color: P2.shade(C.roof, -0.35), alpha: 0.6, size: 0.1, region: { ...box, y0: box.y0 + box.h * 0.74 } }); }],
  lamp: () => [P2.fromDrawing((g) => { D.rect(g, -0.07, 0, 0.14, 2.3); D.rect(g, -0.22, 2.2, 0.44, 0.5, 0.06); D.poly(g, [[-0.3, 2.68], [0, 2.95], [0.3, 2.68]]); D.rect(g, -0.25, 0, 0.5, 0.14); }, { w: 0.7, h: 3.0, name: 'lamp' }),
    (P) => { const { box, g } = P; P.fill('#4a3424'); P.draw(() => { g.fillStyle = '#ffd27a'; g.fillRect(box.x0 + box.w * 0.25, box.y0 + box.h * 0.75, box.w * 0.5, box.h * 0.12); }); P.innerShade('#1e120a', { alpha: 0.4, blurPx: 4 }); }],
  boat: () => [P2.fromDrawing((g) => { D.poly(g, [[-0.95, 0.32], [0.95, 0.32], [0.62, 0], [-0.62, 0]]); D.rect(g, -0.04, 0.3, 0.08, 1.25); D.poly(g, [[0.0, 0.46], [0.0, 1.5], [0.72, 0.52]]); }, { w: 2.0, h: 1.6, name: 'boat' }), // the sail touches the mast
    (P) => { const { box, g } = P; P.fill('#f3e6c8'); P.marks('stripe', { color: '#c8452d', alpha: 0.55, size: 0.09 }); P.draw(() => { g.fillStyle = '#a8432e'; g.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.2 + 1); g.fillStyle = P2.rgba('#f6ead2', 0.8); g.fillRect(box.x0 - 1, box.y0 + box.h * 0.12, box.w + 2, box.h * 0.025); }); P.innerShade('#4a2410', { alpha: 0.35, blurPx: 6 }); }],
  hill: (k) => [P2.roughen(peak(10 - k * 1.6, 8 - k * 1.8), rnd), EX.paintHill({ ground: P2.shade(C.hill, -0.16 + k * 0.12), accent: '#f3e6c8', ink: C.ink })]   // stepped lighter toward the front,
};
// the shipped bush: a darker scalloped body card and, in front of it, a lighter inner card with the printed sprigs,
// berries and a grass fan at its foot (two cards on one hinge, a soft shadow between them)
function bushStack(x, z, { yaw = 0, scale = 1, sway = 0.6, parent = null, order = null } = {}) {
  const w = between(5.5, 7.5), col = rnd() < 0.55 ? C.bush : C.bushB, inner = P2.mix(col, col === C.bush ? '#efdcae' : '#f2b45a', 0.55);
  const node = layeredCard([
    { pts: P2.roughen(mound(w, w * 0.42, 6, 0.2), rnd), paint: EX.paintBush({ leaf: P2.shade(col, -0.1) }, { bands: 0, motifs: false, grass: false }) },
    { pts: P2.roughen(mound(w * 0.74, w * 0.3, 5, 0.14), rnd), paint: EX.paintBush({ leaf: inner, stem: P2.shade(col, -0.35) }, { bands: 0 }), z: 0.4 },
  ], H.cardOpts(x, z, scale, parent, RES));
  return popup(null, null, { node, height: w * 0.42, x, z, yaw, scale, sway, parent, order });
}
// a nested landform for the MID-ground (the shipped frames get height from nested cards and rocks, never from a raised
// block of terrain): a hillock of n tall curved 'sails', the back one tallest and darkest, each nearer one lower and
// ~12 % lighter, ~0.5 units apart so the gaps read as shadow bands, with a pale crest band; never walked on (a solid)
function hillock(x, z, { w = 4.2, h = 4.6, n = 4, col = C.hill, yaw = 0, lean = 0.2 } = {}) {
  const layers = Array.from({ length: n }, (_, k) => ({
    pts: P2.roughen(peak(w * (1 - k * 0.1), h * (1 - k * 0.18), lean + (k % 2 ? 0.08 : -0.04)), rnd),
    paint: EX.paintHill({ ground: P2.shade(col, -0.2 + k * 0.12), accent: '#f3e6c8', ink: C.ink }), z: k * 0.5 }));
  return popup(null, null, { node: layeredCard(layers.map((L, k) => ({ ...L, pts: L.pts.map(([px, py]) => [px + (k - 1) * w * 0.12, py]) })), H.cardOpts(x, z, 1, null, RES)), height: h, x, z, yaw, solid: w * 0.45 });
}
// a rock outcrop: 3-5 tall slanted cards in a tight cluster, each a lit face and a darker facet turned from the key
const paintSpire = (col) => (P) => {
  const { box } = P;
  P.gradient(P2.shade(col, 0.16), P2.shade(col, -0.08), 0.5); P.felt(0.5);
  P.layer((g) => { g.fillStyle = P2.shade(col, -0.24); g.beginPath(); g.moveTo(box.x0 + box.w * 0.52, box.y1); g.lineTo(box.x1 + 0.1, box.y0 - 0.1); g.lineTo(box.x0 + box.w * 0.42, box.y0 - 0.1); g.closePath(); g.fill(); }, P2.shade(col, -0.24), { lip: 0.7 });
  P.marks('tick', { color: P2.shade(col, -0.4), alpha: 0.35, size: 0.05, angle: 0.9 });
};
function rockOutcrop(x, z, { n = 4, col = '#a07a58', scale = 1 } = {}) {
  for (let k = 0; k < n; k++) {
    const h = (3 + rnd() * 2.2) * scale * (k === 1 ? 1.25 : 1), w = h * (0.42 + rnd() * 0.12);
    popup(peak(w, h, 0.32 + rnd() * 0.2), paintSpire(P2.shade(col, (rnd() - 0.5) * 0.12)), { x: x + (k - (n - 1) / 2) * w * 0.55, z: z + (k % 2) * 0.6 - k * 0.15, yaw: (rnd() - 0.5) * 0.5, solid: w * 0.45 });
  }
}
// keep pieces off the water, the path and the landmarks (distance to the river measured across the curve)
const riverDist = (x, z) => { let d = 1e9; for (let s = -7; s <= 7; s += 0.25) d = Math.min(d, Math.hypot(x - riverX(z + s), s)); return d; };
const pathDist = (x, z) => { let d = 1e9; for (let s = -5; s <= 5; s += 0.25) d = Math.min(d, Math.hypot(x - pathX(z + s), s)); return d; };
const keepOut = [], mark = (x, z, r) => keepOut.push([x, z, r]);
for (const pl of PLOTS) mark(pl.x, pl.z, 3.0);
for (const fx of [13, 18, 23, 28]) for (const fz of [1.5, 5.5, 9.5]) mark(fx, fz, 2.6);   // the yard before the beds stays low: nothing tall hides the farm
const free = (x, z, m = 0) => riverDist(x, z) > 3.4 + m && pathDist(x, z) > 1.7 + m && keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + m);
// what the world's life needs to know (section 6): chimneys, flower beds, creatures and what each one does
const LIFE = { chimneys: [], flowers: [], floaters: [], creatures: [] };
const BEHAVIOUR = { hen: 'peck', fox: 'shy', cat: 'pet' };
// a group: 4-8 DIFFERENT pieces tight together (a door scene may be 2-3), biggest at the back; every member needs room
const BACK_TO_FRONT = ['bush', 'shrub', 'flowers', 'rock', 'fence', 'barrel', 'tuft', 'stump', 'mushroom', 'fox', 'cat', 'hen'];
function group(x, z, kinds, size = 1, ok = free) {
  const rank = (k) => { const i = BACK_TO_FRONT.indexOf(k); return i < 0 ? BACK_TO_FRONT.length : i; };
  kinds = kinds.slice().sort((a, b) => rank(a) - rank(b));
  clusterLayout(x, z, { n: kinds.length, size: size * 5.5, seed: Math.round(x * 13 + z * 7) & 1023 }).forEach((c, i) => {
    if (!ok(c.x, c.z, 0.2)) return;
    if (kinds[i] === 'bush') { bushStack(c.x, c.z, { yaw: c.yaw, scale: c.scale * size }); return; }
    const [pts, paint] = K[kinds[i]]();
    const h = popup(pts, paint, { x: c.x, z: c.z, yaw: c.yaw, scale: c.scale * size, sway: ['shrub', 'tuft', 'reeds', 'flowers'].includes(kinds[i]) ? 0.6 : 0 });
    if (BEHAVIOUR[kinds[i]]) LIFE.creatures.push([h, BEHAVIOUR[kinds[i]]]);
    if (kinds[i] === 'flowers') LIFE.flowers.push([c.x, c.z]);
  });
}
const houseColors = (roof) => ({ wall: C.wall, roof, window: C.window, door: C.door, ink: C.ink });
// the hero: a small 3D PAPER MODEL that reads from every side (it yaws to face the way it walks, so the camera sees
// its front, side and back), designed for this example world: a young gardener. Every body part is a frontal card
// with a profile card standing right BEHIND it (a T, not a cross: from the front no edge line cuts the face; from the
// side the profile shows the depth; slightly different tones, so the build reads as construction): legs and arms on hip
// and shoulder pivots that swing forward and back with the distance walked, the torso, the head (a face in front,
// hair behind), a knitted bobble hat, a basket of greens on the back, a watering can hanging from one hand (it swings
// with that arm, less than the free one). The model faces +z. ~0.4-0.5 of a tree's height.
// Built like a real paper model, so no card ever cuts into another, standing or mid-stride (references/mechanisms.md
// section 12; __papercraft.clips() checks it): overlapping cards sit in their own layers, clear of each other's
// thickness (hat in front of the face in front of the jacket, the legs behind it); limbs hang BESIDE the body, so their
// swing never sweeps through it; each profile card stays wholly behind its front card, and profile cards that share
// the centre plane never overlap (the torso's ends where the basket's begins; the head's is trimmed between the collar
// and the hat's brim; the basket's stands a plane aside where it passes the head's).
const heroDoll = () => {
  const g = new H.THREE.Group(), body = new H.THREE.Group(); g.add(body);
  const PROFILE = -Math.PI / 2;                                       // a profile card: its +x points forward (+z)
  const T = 0.05, GAP = 0.03, SIDE = 0.01;                            // card thickness; air between layers; beside each other
  const card = ([pts, paint], seed, { x = 0, y = 0, z = 0, ry = 0, parent = body, back = 'mirror', name = '', cut = null } = {}) => {
    const m = makeCard(pts, { paint, paper: H.paper, thickness: T, edgeWidth: 0.04, pxPerUnit: 64, seed, back, folds: [], geomPts: cut });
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


// ---- 4. ?test: the material on a few cards under the final light and lens (workflow step 2) ----------------------
if (flags.TEST) {
  { const doll = heroDoll(); H.setHero(popup(null, null, { node: doll, height: 3.1, x: 2, z: -4, sway: 0.2, scale: 1.25 }), { stride: doll.userData.stride }); }
  popup(...K.tree(), { x: -3, z: -8, cross: true, sway: 0.8 }); bushStack(6.5, -6, {}); popup(...K.rock(), { x: -1, z: -2.5, yaw: -0.2 });
  H.glowing(popup(null, null, { node: boxHouse({ w: 4.8, d: 3.8, wallH: 3.4, roofH: 2.5, colors: houseColors(C.roof), paper: H.paper, seed: 79 }), height: 5.9, x: 9, z: -11, yaw: -0.3 }).group);
} else buildWorld();

// ---- 6. a living world (references/motion.md section 12): THIS world's weather and creatures, chosen for an autumn
// countryside: leaves falling in the trees' own colours, a few birds crossing above the treetops, butterflies at the
// flower beds, smoke from the chimneys, cloud shadows, ducks drifting on the water, hens that peck and scatter, a fox
// that bounds away from the hero, cats that wander and nap. Another brief picks its own (snow, petals, rain and mist,
// dust and gusts, bubbles and fish...), in its own colours: never this list by default.
if (!flags.TEST) {
  const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 41, wind: [0.94, 0.34] });
  life.fallers({ count: 60, cut: 'leaf', colors: [C.leafA, C.leafB, C.leafC, '#a8452a'], size: [0.2, 0.3], land: 9 });
  life.flock({ size: 5, height: 3.4, colors: ['#f6f1e6', '#e9e2d4'] });
  life.flyers({ count: 8, colors: ['#fff6e0', '#f6c64a', '#ef8a3c'], anchors: LIFE.flowers.slice(0, 8), roam: 1.4 });
  life.puffs({ at: LIFE.chimneys, perEmitter: 3, life: 4.5, rise: 0.45, size: [0.2, 0.45], colors: ['#f3e8d2', '#ece0c8'] });   // paper discs with a cut spiral, just above the chimney
  life.cloudShadows({ count: 4 });
  for (const [h, roam] of LIFE.floaters) life.critter(h.group, { behaviour: 'float', roam });
  for (const [h, behaviour] of LIFE.creatures) life.critter(h.group, { behaviour, hero: H.hero.group.position, walk: H.walk, roam: 1.2 });
  life.setNight({ night: 1, dusk: 0.5 }[flags.MOOD] ?? 0);   // butterflies sleep, fewer birds, no smoke at night
  life.reset(H.target);
  H.onStep((t, dt) => life.update(dt, H.target));
  H.onRestart(() => life.reset(H.target));
}

// ---- 5. the world: landmarks and built ground by hand, then the fill ------------------------------------------------
function buildWorld() {
  const side = (z) => Math.sign(pathX(z) - riverX(z)) || 1;          // the side of the path away from the river
  const at = (z, off) => [pathX(z) + side(z) * off, z];
  // the hamlet: box-fold houses (gables open first, then the roof), a well, life at the doors
  const homes = [[at(-11, 5.5), { w: 5.4, d: 4.2, wallH: 3.7, roofH: 2.7 }, C.roof, 71, -0.25, 3.4, 4.4], [at(-4.5, 7), { w: 4.2, d: 3.6, wallH: 3.1, roofH: 2.3, windows: 1 }, C.roofB, 73, -0.5, 2.9, 3.8], [at(-17.5, 6.5), { w: 4.8, d: 3.8, wallH: 3.4, roofH: 2.5 }, C.roofC, 79, 0.2, 3.1, 4]];
  for (const [[x, z], dims, roof, seed, yaw, solid, keep] of homes) {
    const node = boxHouse({ ...dims, colors: houseColors(roof), paper: H.paper, seed, print: H.cardOpts(x, z) });
    const h = popup(null, null, { node, height: dims.wallH + dims.roofH, x, z, yaw, solid });   // print quality follows the lens
    if (node.userData.chimneyTop) LIFE.chimneys.push(node.userData.chimneyTop);
    H.glowing(h.group); H.lamp(x + Math.sin(yaw) * 2.6, 2.2, z + Math.cos(yaw) * 2.6, 1, 11); mark(x, z, keep);   // a warm pool at the door at dusk
  }
  // a small scene beside each door (2-3 different pieces, never the same set twice): a home reads as lived in
  const DOOR = [['flowers', 'barrel', 'hen'], ['bench', 'flowers'], ['hay', 'barrel', 'cat']];
  homes.forEach(([[x, z], dims, , , yaw], i) => {                    // at the front corner away from the path
    const u = side(z) * (dims.w / 2 + 1.3), v = dims.d / 2 + 1.1, gx = x + u * Math.cos(yaw) + v * Math.sin(yaw), gz = z - u * Math.sin(yaw) + v * Math.cos(yaw);
    group(gx, gz, DOOR[i], 0.6, (px, pz) => pathDist(px, pz) > 1.7 && riverDist(px, pz) > 3.4); mark(gx, gz, 1.8);
  });
  { const [x, z] = at(-8, 10.5); popup(...K.well(), { x, z, yaw: -0.3, scale: 1.6, solid: 1.3 }); mark(x, z, 2); }
  { const [x, z] = at(-7.5, 3.4); group(x + 2.6, z, ['barrel', 'bush', 'cat']); mark(x + 2.6, z, 2.6); }
  { const [x, z] = at(-14.5, 2.6); group(x, z, ['hen', 'flowers', 'tuft']); mark(x, z, 2.4); }
  { const [x, z] = at(-1, 11); group(x, z, ['shrub', 'barrel']); mark(x, z, 2.4); }
  for (const z of [0, 4.2]) { const [x] = at(z, 2.6); popup(...K.fence(), { x, z, yaw: -0.55 + (z > 2 ? 0.25 : 0) }); mark(x, z, 2.2); }
  for (const [z, sd] of [[-6, 1], [-15, -1]]) { const x = pathX(z) + side(z) * sd * 1.9; popup(...K.lamp(), { x, z, scale: 1.25 }); mark(x, z, 1); H.lamp(x, 3.6, z + 0.3, 0.66, 9); }
  // the river crossing: a BUILT bridge (deck ramps + crown, leaning parapet sides, posts), its span along the path and
  // long enough to clear the river band where the path crosses it obliquely; the hero walks over it (walk field)
  let bz = -20; for (let z = -42; z < 10; z += 0.1) if (Math.sign(pathX(z) - riverX(z)) !== Math.sign(pathX(z + 0.1) - riverX(z + 0.1))) { bz = z; break; }
  {
    const dxp = pathX(bz + 0.5) - pathX(bz - 0.5), dxr = riverX(bz + 0.5) - riverX(bz - 0.5);
    const yawB = Math.atan2(dxp, 1), cross = Math.abs(Math.sin(yawB - Math.atan2(dxr, 1))), span = Math.min(15, 2 * 3.4 / Math.max(0.4, cross) + 1.6);
    const br = popup(null, null, { node: bridge({ span, width: 3.2, paper: H.paper, colors: { stone: C.stone, wood: C.wood }, seed: 91,
      paints: { deck: EX.paintWood({ wood: C.wood }, { planks: 5 }), side: (deckH, arch) => EX.paintBridgeSide({ stone: C.stone, wood: C.wood }, { deckH, arch }) } }), height: 4, x: riverX(bz), z: bz, yaw: yawB, self: true });
    br.pivot.children[0].name = 'bridge'; walk.add(br.pivot.children[0]); mark(riverX(bz), bz, span / 2 + 1.2); H.spots.bridge = [riverX(bz), bz, yawB, span];
  }
  { const z = bz + 4, [x] = at(z, 2.2); popup(...K.sign(), { x, z, yaw: -0.4 }); mark(x, z, 1.2); }
  walk.block((x, z) => riverDist(x, z) < 2.8);                         // the water blocks the walk except on a deck
  for (const [z, dx, yaw, sc] of [[-11, -0.8, 0.5, 1.0], [-9.5, 0.6, -0.35, 0.85]]) LIFE.floaters.push([popup(...K.duck(), { x: riverX(z) + dx, z, yaw, scale: sc }), 0.3]);   // twins vary in size and turn
  // the pond and its jetty: an OPEN construction (a posts face, a plank deck, a posts support: platform() with the
  // deck's walk surface), low over the water, reached from the bank; the water blocks the walk everywhere else.
  {
    const JW = 6, JD = 2, JH = 0.55, x0 = POND.x + POND.rx * 0.95, jx = x0 - JW / 2 + 0.4, jz = POND.z + JD / 2;
    const posts = (w, h) => P2.fromDrawing((gg) => { D.rect(gg, -w / 2, h - 0.16, w, 0.16); const n = Math.round(w / 0.75); for (let i = 0; i <= n; i++) D.rect(gg, -w / 2 + (n ? i * (w - 0.16) / n : 0), 0, 0.16, h); }, { w: w + 0.1, h: h + 0.05, name: 'posts' });
    const wood = (n, vertical) => EX.paintWood({ wood: C.wood }, { planks: n, vertical });
    const jetty = platform({ w: JW, d: JD, h: JH, paper: H.paper, seed: 141, facePts: posts(JW, JH), supportPts: posts(JW * 0.9, JH).map(([px, py]) => [px, py - JH]),
      paints: { face: wood(1, true), deck: wood(Math.round(JW / 0.42), true), support: wood(1, true) }, print: H.cardOpts(jx, jz) });
    jetty.name = 'jetty';
    const j = popup(null, null, { node: jetty, height: JH, x: jx, z: jz, level: true });
    walk.add(jetty); H.spots.jetty = [jx, jz, JW, JD, JH];
    const o = j.order + 0.5;
    for (const dx of [-JW / 2 + 0.2, -JW / 2 + 1.4]) popup(posts(0.18, 1.1), wood(1, true), { parent: jetty.userData.deck, x: dx, z: 0.05, order: o });   // mooring posts
    popup(...K.boat(), { x: jx - JW / 2 + 0.6, z: jz + 1.5, yaw: 0.25, scale: 1.3, sway: 0.35 });
    for (const [a, r] of [[2.3, 1.02], [2.9, 1.04], [3.9, 1.0], [4.6, 1.03], [5.6, 1.05]]) popup(...K.reeds(), { x: POND.x + Math.cos(a) * POND.rx * r, z: POND.z + Math.sin(a) * POND.rz * r, yaw: (rnd() - 0.5) * 0.6, sway: 0.7 });
    LIFE.floaters.push([popup(...K.duck(), { x: POND.x - 2.6, z: POND.z + 1.4, yaw: 0.65, scale: 1.12 }), 0.5]);
    walk.block((x, z) => inPond(x, z, 0.98));
    mark(POND.x, POND.z, Math.max(POND.rx, POND.rz) * 1.08);
  }
  // a rock outcrop and life on the far bank of the pond
  { const x = POND.x - POND.rx - 2.5, z = POND.z - 1.5; if (free(x, z, 1)) { rockOutcrop(x, z); mark(x, z, 3.2); } }
  // nested landforms in the mid-ground, in the open ground the fill leaves: volume from stepped cards, not only boxes
  for (const [x, z, o] of [[30, -8, { col: C.hillB, yaw: -0.25 }], [-17, 4, { w: 3.8, h: 4.2, yaw: 0.3 }], [25, 7, { w: 3.6, h: 3.8, n: 3, col: C.hillB, yaw: -0.15 }], [8, -16, { w: 4.4, h: 5, yaw: 0.1 }]])
    if (free(x, z, 1.5)) { hillock(x, z, o); mark(x, z, (o.w || 4.2) * 0.8); }
  popup(...K.boat(), { x: riverX(-27) + 0.4, z: -27, yaw: 0.3, scale: 1.6, sway: 0.35 });
  for (const [z, sd] of [[-38, -1], [-30, 1], [-14, -1], [-6, 1], [-2, -1]]) { const x = riverX(z) + sd * 4.6; popup(...K.reeds(), { x, z, yaw: (rnd() - 0.5) * 0.6, sway: 0.7 }); mark(x, z, 1.6); }
  // layered hills at the far edge (never walked on): 3 parallel cards stepping back, alternating tones
  for (const [hx, hz] of [[-30, -34], [26, -33]]) { for (let k = 0; k < 3; k++) popup(...K.hill(k), { x: hx + (k - 1) * 0.8, z: hz + k * 1.3 }); mark(hx, hz + 1.3, 5.5); }
  for (const [dx, dz] of [[-3, -1], [2, 0.8], [5.5, -1.6]]) popup(...K.hay(), { x: fields[0][0] + dx, z: fields[0][1] + dz, yaw: (rnd() - 0.5) * 0.5 });
  mark(fields[0][0], fields[0][1], 7.5); mark(fields[1][0], fields[1][1], 6.5);
  // the hero, off-centre on the path (lower right third), and a bench to rest on
  const doll = heroDoll(), hero = popup(null, null, { node: doll, height: 3.1, x: HERO_AT[0], z: HERO_AT[1], sway: 0.2, scale: 1.25 }); H.setHero(hero, { stride: doll.userData.stride });
  { const [x, z] = at(6.5, 3); popup(...K.bench(), { x, z, yaw: -0.3 }); mark(x, z, 2.2); mark(pathX(3), 3, 2.4); }

  // the fill: a slow noise decides woods (high), groups (middle) and clearings (low), only where the camera can see:
  // first the overview (inFrame), then the ring past it that the walking camera can bring (inReach minus inFrame).
  // Every cell draws from its own seed, so each frame shape (16:9, 9:16, 1:1) and each camera sees the same pieces at
  // the same places: the frame only decides which cells are built
  rnd = P2.rng(202);
  const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
  const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
  const lush = (x, z) => 0.5 + 0.24 * Math.sin(x * 0.12 + ph[0]) * Math.sin(z * 0.14 + ph[1]) + 0.16 * Math.sin(x * 0.21 + z * 0.15 + ph[2]) + 0.1 * Math.sin(x * 0.05 - z * 0.31 + ph[3]);
  const trees = [], placed = [];
  const DRESS = ['bush', 'bush', 'shrub', 'rock', 'rock', 'tuft', 'flowers', 'flowers', 'mushroom', 'mushroom', 'stump', 'fox', 'cat'];
  const CAP = { fox: 2, cat: 2 }, used = {};   // at most a few identical props or creatures in view: clones read as a demo
  const kindsFor = (n) => { const out = []; n = Math.min(n, [...new Set(DRESS)].filter((k) => (used[k] || 0) < (CAP[k] ?? Infinity)).length); while (out.length < n) { const k = DRESS[Math.floor(rnd() * DRESS.length)]; if (!out.includes(k) && (used[k] || 0) < (CAP[k] ?? Infinity)) { out.push(k); used[k] = (used[k] || 0) + 1; } } return out; };   // never more kinds than are left
  // tall pieces in FRONT of the subject hide it in a down-looking view: keep a low-dress corridor before the hero
  const [hx0, hz0] = [hero.group.position.x, hero.group.position.z];
  const corridor = (x, z) => z > hz0 - 1 && z < hz0 + 16 && Math.abs(x - hx0) < 7 + (z - hz0) * 0.35;
  const fillGroups = (see) => { for (let gz = -46; gz <= 18; gz += 3.1) for (let gx = -46; gx <= 46; gx += 3.1) {
    rnd = P2.rng(cellSeed(gx, gz, 19));
    const x = gx + (rnd() - 0.5) * 2.6, z = gz + (rnd() - 0.5) * 2.6, l = lush(x, z);
    if (!see(x, z, 0.12, 4) || l < 0.26 || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 3.0)) continue;
    placed.push([x, z]);
    if (l > 0.55 && free(x, z, 1.6) && !corridor(x, z) && trees.every(([tx, tz]) => Math.hypot(x - tx, z - tz) > 4.8)) {   // canopies never stack
      trees.push([x, z]);
      if (rnd() < 0.3) popup(...K.pine(), { x, z, cross: true, sway: 0.5 });
      else popup(...K.tree(), { x, z, cross: true, sway: 0.8 });
    } else if (free(x, z, 1.0)) group(x, z, kindsFor(4 + Math.floor(rnd() * 4)), 1.15);   // groups of 4-7 different pieces
  } };
  fillGroups(H.inFrame);
  // small fillers between the groups (tufts, flowers, mushrooms, stones), never in the clearings: the sharp band of the
  // shipped frames is ~45-55 % open ground (measure.py barePct)
  const SM = flags.LITE ? 3.4 : 2.0;   // лёгкий режим: мелочи между группами реже (меньше текстур в памяти телефона)
  const fillSmall = (see, z0 = -30, x0 = 40) => { for (let gz = z0; gz <= 12; gz += SM) for (let gx = -x0; gx <= x0; gx += SM) {
    rnd = P2.rng(cellSeed(gx, gz, 69));
    const x = gx + (rnd() - 0.5) * 1.6, z = gz + (rnd() - 0.5) * 1.6, l = lush(x, z);
    if (!see(x, z, 0.05, 1) || l < 0.26 || !free(x, z, 0.4) || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 1.8)) continue;
    placed.push([x, z]);
    const k = ['tuft', 'flowers', 'mushroom', 'tuft', 'rock'][Math.floor(rnd() * 5)];
    popup(...K[k](), { x, z, yaw: (rnd() - 0.5) * 0.7, scale: 0.65 + rnd() * 0.25, sway: k === 'tuft' || k === 'flowers' ? 0.6 : 0 });
  } };
  fillSmall(H.inFrame);
  // big, blurred pieces overlapping the bottom edge sell the miniature scale
  rnd = P2.rng(303);
  // placed across THIS frame's bottom edge (screen x -1..1), a few units nearer than the page there, so every format
  // (a narrow 9:16 frame too) gets them
  for (const [sx, dz, s, kind] of [[-1.05, 5.2, 2.0, 'tree'], [-0.38, 6.7, 1.8, 'bush'], [1.05, 7.2, 2.1, 'tree'], [0.3, 8.2, 1.5, 'bush']]) {
    const p = H.groundAt(sx, -1); if (!p) continue;
    const x = p.x, z = p.z + dz;
    if (kind === 'bush') bushStack(x, z, { scale: s, yaw: (rnd() - 0.5) * 0.4 });
    else popup(...K.tree(), { x, z, cross: true, scale: s, sway: 0.6 });
  }
  // the ring the walk can bring into view (after the overview, so the overview's own draws never change)
  // (the overview's own margin already covers most of the drift: the ring is what the drift shows beyond it)
  const ring = (x, z, m, y) => H.inReach(x, z, 0.02, y) && !H.inFrame(x, z, m, y);
  RES = flags.LITE ? 0.6 : 0.75; fillGroups(ring); if (!flags.LITE) fillSmall(ring, -36, 44); RES = 1;
}

H.noFoldTap = true;   // тап по миру — действие фермы, а не «сложить мир»
H.start();

// ---- 7. ФЕРМА: тапни грядку — фермер идёт туда, сажает или собирает; вороны клюют урожай ----------------------------
const CROP = {
  carrot: { name: 'морковь', emo: '🥕', cost: 2, gain: 6, grow: 9, col: '#e8812c' },
  cabbage: { name: 'капуста', emo: '🥬', cost: 4, gain: 11, grow: 12, col: '#8cbf5a' },
  pumpkin: { name: 'тыква', emo: '🎃', cost: 6, gain: 18, grow: 16, col: '#e9822f' },
};
const F = window.__farm = { coins: 12, harvest: 0, seed: 'carrot', crows: [], plots: PLOTS, target: null, goal: 150, won: false };
const $ = (id) => document.getElementById(id);
const say = (t) => { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => el.classList.remove('on'), 2200); };
const hud = () => { $('coins').textContent = F.coins; $('harv').textContent = F.harvest; for (const b of document.querySelectorAll('#bar button')) b.classList.toggle('on', b.dataset.s === F.seed); };
for (const b of document.querySelectorAll('#bar button')) b.addEventListener('pointerdown', (e) => { e.stopPropagation(); F.seed = b.dataset.s; hud(); H.recordFlap?.({}); });
hud();
// бумажные карты урожая: силуэт + слоистая печать, как остальные фигурки мира
rnd = P2.rng(707);
const CARD = {
  sprout: () => [tuft(1.1, 0.9, 4), EX.paintBush({ leaf: '#8fc06a' }, { bands: 1, flowers: false, motifs: false })],
  carrot: () => [P2.fromDrawing((gg) => { D.poly(gg, [[-0.5, 0], [0.5, 0], [0.38, 0.55], [-0.38, 0.55]]); for (const dx of [-0.32, 0, 0.32]) D.ell(gg, dx, 1.05, 0.2, 0.55); }, { w: 1.3, h: 1.65, name: 'carrot' }).map(([x, y]) => [x * 1.6, y * 1.6]),
    (P) => { P.fill('#6fae4f'); P.layer((gg) => { gg.fillRect(-1, -0.1, 2, 0.95); }, '#e8812c', {}); P.marks('hatch', { color: '#b85a1a', alpha: 0.4, size: 0.05, angle: 0 }); P.rim(); }],
  cabbage: () => [P2.roughen(mound(2.1, 1.5, 7, 0.16), rnd), EX.paintBush({ leaf: '#8cbf5a' }, { bands: 2, flowers: false, motifs: true })],
  pumpkin: () => [P2.roughen(dome(2.2, 1.55), rnd), (P) => { P.gradient('#f4a24a', '#d8671f', 0.5); P.marks('hatch', { color: '#b0501a', alpha: 0.45, size: 0.06, angle: 1.57 }); P.layer((gg) => { gg.fillRect(-0.12, 1.25, 0.24, 0.4); }, '#5f8a3a', {}); P.rim(); }],
  crow: () => [P2.fromDrawing((gg) => { D.poly(gg, [[-0.9, 0.35], [-0.2, 0.75], [0.25, 1.35], [0.45, 0.8], [0.95, 0.7], [0.55, 0.4], [0.2, 0.0], [-0.3, 0.1]]); }, { w: 2.0, h: 1.5, name: 'crow' }).map(([x, y]) => [x * 1.5, y * 1.5]),
    (P) => { P.fill('#2b2630'); P.marks('hatch', { color: '#4a4452', alpha: 0.5, size: 0.05, angle: 0.6 }); P.layer((gg) => { gg.beginPath(); gg.arc(-0.55, 0.75, 0.09, 0, 7); gg.fill(); }, '#ffd84a', {}); P.layer((gg) => { gg.beginPath(); gg.moveTo(-0.95, 0.62); gg.lineTo(-1.35, 0.52); gg.lineTo(-0.95, 0.45); gg.fill(); }, '#e0a42c', {}); P.rim(); }],
};
const CACHE = {};
const card = (k) => CACHE[k] || (CACHE[k] = CARD[k]());
function rise(kind, x, z, o = {}) { const [pts, paint] = card(kind); const h = H.popup(pts, paint, { x, z, ...o }); H.fold(h, true, o.delay || 0); return h; }
function drop(h) { h.dead = true; H.fold(h, false, 0); setTimeout(() => { h.group.parent && h.group.parent.remove(h.group); const k = H.hinges.indexOf(h); if (k >= 0) H.hinges.splice(k, 1); }, 1500); }
const row = (pl, kind, n = 3) => Array.from({ length: n }, (_, k) => rise(kind, pl.x + (k - (n - 1) / 2) * 1.25, pl.z + 0.15 - (k % 2) * 0.3, { yaw: 0, delay: k * 0.12, scale: kind === 'sprout' ? 0.8 : 1 }));
function clear(pl) { pl.hs.forEach(drop); pl.hs = []; pl.crop = null; pl.ripe = false; pl.t = 0; }
function act(pl) {
  if (pl.crop && pl.ripe) { const c = CROP[pl.crop]; F.coins += c.gain; F.harvest++; clear(pl); say(`+${c.gain} 🪙 — ${c.name} собрана`); hud(); return; }
  if (pl.crop) return say('Ещё растёт — подожди');
  const c = CROP[F.seed]; if (F.coins < c.cost) return say(`Не хватает 🪙 на ${c.name}`);
  F.coins -= c.cost; pl.crop = F.seed; pl.t = 0; pl.hs = row(pl, 'sprout'); say(`Посадил: ${c.name} ${c.emo}`); hud();
}
// тап: ворона рядом с пальцем — прогнать; грядка — идти работать; земля — просто идти
const ray = new H.THREE.Raycaster(), ground = new H.THREE.Plane(new H.THREE.Vector3(0, 1, 0), 0), hit = new H.THREE.Vector3(), tmp = new H.THREE.Vector3();
let down = null;
H.renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
H.renderer.domElement.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return; down = null;
  const r = H.renderer.domElement.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width * 2 - 1, ny = -((e.clientY - r.top) / r.height) * 2 + 1;
  tapAt(nx, ny, r);
});
function tapAt(nx, ny, r = H.renderer.domElement.getBoundingClientRect()) {
  for (const c of F.crows) { if (c.st === 'flee') continue; tmp.copy(c.h.group.position); tmp.y += 1; tmp.project(H.camera);
    if (Math.hypot((tmp.x - nx) * r.width / 2, (tmp.y - ny) * r.height / 2) < 46) { c.st = 'flee'; say('Кыш!'); } }   // прогнал — и фермер всё равно идёт к грядке
  ray.setFromCamera({ x: nx, y: ny }, H.camera); if (!ray.ray.intersectPlane(ground, hit)) return;
  const pl = PLOTS.find((p) => Math.abs(hit.x - p.x) < PLOT.w / 2 + 0.3 && Math.abs(hit.z - p.z) < PLOT.d / 2 + 0.3);
  F.target = pl ? { x: pl.x, z: pl.z + PLOT.d / 2 + 0.7, pl } : { x: hit.x, z: hit.z, pl: null };
}
F.tapAt = tapAt; window.__H = H;
F.project = (x, y, z) => { tmp.set(x, y, z).project(H.camera); return [tmp.x, tmp.y]; };
F.heroPos = () => { const q = H.hero.group.position; return [q.x, q.z]; };
let crowT = 20;
H.onStep((t, dt) => {
  // фермер идёт к цели и работает
  if (F.target && H.hero) { const p = H.hero.group.position, dx = F.target.x - p.x, dz = F.target.z - p.z, d = Math.hypot(dx, dz);
    if (d > 0.45 && (F.target.tries = (F.target.tries || 0) + dt) < 9) window.__papercraft.steer(dx, dz);
    else { window.__papercraft.steer(null); if (F.target.pl) act(F.target.pl); F.target = null; } }
  // рост
  for (const pl of PLOTS) if (pl.crop && !pl.ripe) { pl.t += dt; if (pl.t >= CROP[pl.crop].grow) { pl.ripe = true; pl.hs.forEach(drop); pl.hs = row(pl, pl.crop); } }
  // вороны: прилетают к грядке с урожаем, садятся и клюют; тап — улетает
  crowT -= dt; const prey = PLOTS.filter((pl) => pl.crop && !F.crows.some((c) => c.pl === pl));
  if (crowT <= 0 && prey.length) { crowT = 9 + Math.random() * 7; const pl = prey[Math.floor(Math.random() * prey.length)], sx = pl.x + (Math.random() < 0.5 ? -16 : 16);
    const h = H.popup(...card('crow'), { x: sx, z: pl.z - 6, yaw: 0, scale: 1 }); H.fold(h, true, 0); F.crows.push({ h, pl, st: 'fly', t: 0, y: 6 }); }
  for (const c of F.crows) { const g = c.h.group.position; c.t += dt;
    if (c.st === 'fly') { const tx = c.pl.x + 0.6, tz = c.pl.z - 0.2, dx = tx - g.x, dz = tz - g.z, d = Math.hypot(dx, dz); g.x += dx / Math.max(d, 1e-3) * Math.min(d, 7 * dt); g.z += dz / Math.max(d, 1e-3) * Math.min(d, 7 * dt); c.y = Math.max(0.05, Math.min(6, d * 0.45)); if (d < 0.1) { c.st = 'peck'; c.t = 0; } }
    else if (c.st === 'peck') { c.y = 0.05 + Math.abs(Math.sin(c.t * 9)) * 0.15; if (!c.pl.crop) c.st = 'flee'; else if (c.t > 6) { clear(c.pl); say('Ворона склевала урожай!'); c.st = 'flee'; } }
    else { g.x += 9 * dt; g.z -= 6 * dt; c.y += 5 * dt; }
    g.y = c.y; }
  for (const c of F.crows.filter((c) => c.st === 'flee' && c.y > 9)) { drop(c.h); F.crows.splice(F.crows.indexOf(c), 1); }
  if (!F.won && F.coins >= F.goal) { F.won = true; say(`🏆 Собрал ${F.goal} 🪙! Это демо — дальше новые поля и звери`); }
});
// ---- 8. СКИНЫ: свет и печать мира; при смене всё складывается и раскладывается заново ----------------------------------
const SKINS = {
  day: { name: 'Картон', mood: 'day' },
  golden: { name: 'Закат', mood: 'golden' },
  dusk: { name: 'Сумерки', mood: 'dusk' },
  night: { name: 'Ночь', mood: 'night' },
  ink: { name: 'Чернила', mood: { key: '#b4c8ff', fill: '#9fb4f0', sky: '#d8e2ff', skyG: '#8090b0', leak: '#3a4a8a',
    post: { saturation: 0.55, tint: [0.5, 0.78, 1.7], contrast: 1.3, exposure: 0.9, greenDesat: 0, haze: '#c9d5ee', shadowTint: '#0c1a5a', aoTint: '#1a2a6a', edgeLineColor: '#3a4a9a', edgeLine: 0.8, vignette: 0.1, vignetteColor: '#101a50' } } },
  old: { name: 'Старая книга', mood: { key: '#ffe2b0', leak: '#6a4020',
    post: { saturation: 0.45, tint: [1.3, 1.0, 0.62], contrast: 1.15, exposure: 0.82, greenDesat: 0, haze: '#d6be8e', shadowTint: '#3a2208', vignette: 0.3, vignetteColor: '#3a2008', grain: 0.03 } } },
};
F.skin = 'day'; F.skins = SKINS; let skinBusy = false;
function setSkin(k) {
  if (skinBusy || k === F.skin || !SKINS[k]) return; skinBusy = true;
  const from = SKINS[F.skin].mood, to = SKINS[k].mood; F.skin = k; skinUI();
  const hs = H.hinges.filter((h) => !h.dead), maxO = Math.max(0, ...hs.map((h) => h.order));
  for (const h of hs) H.fold(h, false, 0.05 + (maxO - h.order) * 0.02 + (h.jit || 0) * 0.3);   // складываем книгу
  const t0 = performance.now(), T = 1.4;
  const tick = () => { const k2 = Math.min(1, (performance.now() - t0) / 1000 / T); H.mixMood(from, to, k2 * k2 * (3 - 2 * k2));
    if (k2 < 1) return requestAnimationFrame(tick);
    for (const h of H.hinges.filter((h) => !h.dead)) H.fold(h, true, 0.05 + h.order * 0.05 + (h.jit || 0));   // и раскрываем снова
    setTimeout(() => { skinBusy = false; }, 1200); };
  setTimeout(tick, 600);
  say(`Скин: ${SKINS[k].name}`);
}
F.setSkin = setSkin;
const skinBox = $('skins');
function skinUI() { if (!skinBox) return; for (const b of skinBox.querySelectorAll('button')) b.classList.toggle('on', b.dataset.k === F.skin); }
if (skinBox) {
  for (const [k, s] of Object.entries(SKINS)) { const b = document.createElement('button'); b.className = 'paper'; b.dataset.k = k; b.textContent = s.name;
    b.addEventListener('pointerdown', (e) => { e.stopPropagation(); setSkin(k); skinBox.classList.remove('open'); }); skinBox.appendChild(b); }
  $('skinBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); skinBox.classList.toggle('open'); });
  skinUI();
}
