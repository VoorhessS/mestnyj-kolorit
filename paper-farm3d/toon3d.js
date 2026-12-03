// Мультяшные 3D-фигурки фермы: вместо плоских картонок-раскладушек — объёмные модели из шаров, цилиндров и конусов.
// Каждая модель — ОДНА сетка с цветами в вершинах (один вызов отрисовки), геометрия общая для всех копий.
// Размеры — в тех же единицах, что и картонки (низ на y = 0, «вперёд» — +x), чтобы масштабы и места остались прежними.
import * as THREE from 'three';
import { paperMaterial } from 'papercraft/lib/paperkit-3d.js';

const C = {
  leaf: '#5f9a48', leaf2: '#7fae52', leaf3: '#4a8650', dark: '#2f5e44', cypress: '#36664a', trunk: '#7a5236', bark: '#5e3e28',
  yellow: '#f0c64a', straw: '#e2b85a', strawD: '#c49440', orange: '#e8823a', red: '#c8483c', white: '#f4eee0', cream: '#eedfbc',
  pink: '#e8a89c', ink: '#2e2a3a', wood: '#b8844c', woodD: '#8a5e38', brown: '#5e3a22', cabbage: '#a6c886', cabbageD: '#6e9c5a',
  grey: '#4e4a58', berry: '#c84a62', apple: '#cc4a3c', blue: '#4a78c0', sky: '#9cc0e0',
};

// ---- сборка: детали с цветом и положением → одна геометрия с цветами вершин ----
const SEG = { s: [18, 14], c: 14 };
const sphere = (r = 1) => new THREE.SphereGeometry(r, SEG.s[0], SEG.s[1]);
const cyl = (rt, rb, h, seg = SEG.c) => new THREE.CylinderGeometry(rt, rb, h, seg);
const cone = (r, h, seg = SEG.c) => new THREE.ConeGeometry(r, h, seg);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 6, 12);

function part(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], lump = null } = {}) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...(typeof s === 'number' ? [s, s, s] : s)));
  // lump: неровность шара (доля радиуса) — листва и шерсть живые, а не идеальные мячики
  const isBall = geo.type === 'SphereGeometry', rad = geo.parameters?.radius || 0;
  return { geo, color: new THREE.Color(color), m, lump: lump ?? (isBall && rad >= 0.3 ? 0.035 : 0), seed: p[0] * 3.1 + p[1] * 1.7 + p[2] * 2.3 };
}
// гладкий «шум» без библиотек: сумма синусов по трём осям
const wob = (x, y, z, s) => Math.sin(x * 3.1 + s) * Math.sin(y * 2.7 + s * 1.3) * Math.sin(z * 3.4 + s * 0.7) + 0.5 * Math.sin(x * 6.3 - y * 5.1 + z * 4.7 + s * 2.1);
function merge(parts) {
  let nv = 0, ni = 0;
  for (const q of parts) { nv += q.geo.attributes.position.count; ni += q.geo.index ? q.geo.index.count : q.geo.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = new Uint32Array(ni);
  let vo = 0, io = 0; const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const q of parts) {
    const P = q.geo.attributes.position, N = q.geo.attributes.normal; nm.getNormalMatrix(q.m);
    // цвет чуть темнее книзу детали: мягкая «мультяшная» светотень даже без света
    let y0 = Infinity, y1 = -Infinity; for (let i = 0; i < P.count; i++) { y0 = Math.min(y0, P.getY(i)); y1 = Math.max(y1, P.getY(i)); }
    for (let i = 0; i < P.count; i++) {
      const lx = P.getX(i), ly = P.getY(i), lz = P.getZ(i), w = wob(lx, ly, lz, q.seed);
      if (q.lump) { const rr = Math.hypot(lx, ly, lz) || 1, f = 1 + q.lump * w; v.set(lx * f, ly * f, lz * f); } else v.set(lx, ly, lz);
      v.applyMatrix4(q.m); pos.set([v.x, v.y, v.z], (vo + i) * 3);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], (vo + i) * 3);
      const k = 1;   // мультик: ровный цвет детали, светотень даёт ступенчатый свет
      col.set([q.color.r * k, q.color.g * k, q.color.b * k], (vo + i) * 3);
    }
    if (q.geo.index) for (let i = 0; i < q.geo.index.count; i++) idx[io + i] = q.geo.index.getX(i) + vo;
    else for (let i = 0; i < P.count; i++) idx[io + i] = i + vo;
    vo += P.count; io += q.geo.index ? q.geo.index.count : P.count;
  }
  const g = new THREE.BufferGeometry();
  // неровные шары: нормали пересчитываем по форме (иначе свет лежит, как на гладком мяче)
  const needN = parts.some((q) => q.lump);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); if (needN) g.computeVertexNormals(); g.computeBoundingSphere();
  return g;
}

// ---- модели: k → (v) => детали ----
const R = (seed) => { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); };
const LEAVES = [C.leaf, C.leaf2, C.leaf3];
// листва: n комков на поверхности эллипсоида R вокруг c, светлее сверху (там солнце), плюс плотная серединка
function clumps(seed, { c, R, n, r0, r1, colors, floor = -1e9 }) {
  const r = R0(seed), out = [part(sphere(Math.min(...R) * 0.95), colors[3] || colors[0], { p: c, s: [R[0] / Math.min(...R), R[1] / Math.min(...R), R[2] / Math.min(...R)] })];
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, y = (i / n) * 2 - 1 + (r() - 0.5) * 0.2, h = Math.sqrt(Math.max(0, 1 - y * y)), up = (y + 1) / 2;
    const p = [c[0] + Math.cos(a) * h * R[0], Math.max(floor, c[1] + y * R[1]), c[2] + Math.sin(a) * h * R[2]];
    const col = new THREE.Color(colors[i % 3]).lerp(new THREE.Color('#e8e0a0'), up * 0.08);
    out.push(part(sphere(r0 + r() * (r1 - r0)), '#' + col.getHexString(), { p, lump: 0.05 }));
  }
  return out;
}
const R0 = (seed) => { let s = (seed * 9301 + 49297) % 233280; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); };
const MODELS = {
  tree: (v) => { const L = LEAVES[v % 3], L2 = v % 3 === 1 ? C.leaf : C.leaf2, out = [
    part(cyl(0.18, 0.32, 2.4, 10), C.trunk, { p: [0, 1.2, 0] }), part(cyl(0.07, 0.12, 1.0, 8), C.trunk, { p: [0.38, 2.0, 0.05], r: [0.1, 0, -0.75] }), part(cyl(0.06, 0.1, 0.9, 8), C.bark, { p: [-0.35, 2.1, -0.1], r: [-0.1, 0, 0.7] }),
    ...[[-0.25, 0], [0.25, 1.6], [0, 3.2], [0.3, 4.7]].map(([x, a]) => part(cyl(0.05, 0.14, 0.5, 6), C.bark, { p: [Math.cos(a) * 0.3, 0.12, Math.sin(a) * 0.3], r: [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9] })),
    ...clumps(v * 7 + 1, { c: [0, 3.0, 0], R: [1.55, 1.2, 1.45], n: 16, r0: 0.55, r1: 0.85, colors: [L, L2, L, C.leaf3] })];
    if (v % 3 === 2) { const r = R(7); for (let i = 0; i < 9; i++) { const a = r() * 6.28, h = 2.4 + r() * 1.8, rr = 1.25 + r() * 0.2; out.push(part(sphere(0.16), C.apple, { p: [Math.cos(a) * rr, h, Math.sin(a) * rr] })); } }
    return out; },
  cypress: (v) => [part(cyl(0.14, 0.2, 0.8), C.bark, { p: [0, 0.4, 0] }), part(sphere(0.78), v ? C.dark : C.cypress, { p: [0, 1.3, 0], s: [1, 1.1, 1] }),
    part(cone(0.8, 4.8), v ? C.dark : C.cypress, { p: [0, 3.5, 0] }), part(sphere(0.55), v ? C.cypress : C.leaf3, { p: [0.1, 2.6, 0.25], s: [1, 1.6, 1] })],
  bush: (v) => { const L = LEAVES[v % 3], L2 = LEAVES[(v + 1) % 3], out = clumps(v * 5 + 2, { c: [0, 0.5, 0], R: [1.0, 0.45, 0.7], n: 9, r0: 0.38, r1: 0.55, colors: [L, L2, L, C.leaf3], floor: 0.25 });
    if (v % 3 === 1) { const r = R(3); for (let i = 0; i < 7; i++) { const a = r() * 6.28; out.push(part(sphere(0.1), C.berry, { p: [Math.cos(a) * 0.75, 0.4 + r() * 0.5, Math.sin(a) * 0.6] })); } }
    return out; },
  hay: () => [part(sphere(1.5, 16, 10), C.straw, { p: [0, 0, 0], s: [1.05, 1.15, 1.05] }), part(cyl(1.5, 1.6, 0.25), C.strawD, { p: [0, 0.35, 0] }), part(sphere(0.35), C.straw, { p: [0, 1.65, 0], s: [1, 0.6, 1] })],
  sunflowers: () => { const out = [part(sphere(0.6), C.leaf3, { p: [0, 0.1, 0], s: [2.2, 0.4, 0.8] })];
    for (const [x, h, z] of [[-1.1, 2.0, 0.1], [-0.35, 2.6, -0.15], [0.4, 2.2, 0.2], [1.1, 2.8, -0.1]]) {
      out.push(part(cyl(0.06, 0.08, h), C.leaf3, { p: [x, h / 2, z] }), part(sphere(0.2), C.leaf, { p: [x + 0.2, h * 0.5, z], s: [1.4, 0.35, 0.8] }));
      out.push(part(cyl(0.48, 0.48, 0.1, 14), C.yellow, { p: [x, h, z + 0.05], r: [Math.PI / 2 - 0.3, 0, 0] }), part(cyl(0.24, 0.24, 0.16, 12), C.brown, { p: [x, h + 0.02, z + 0.1], r: [Math.PI / 2 - 0.3, 0, 0] })); }
    return out; },
  weeds: () => { const out = [part(sphere(0.7), C.leaf3, { p: [0, 0.2, 0], s: [1.7, 0.6, 1.1] })], r = R(11);
    for (let i = 0; i < 9; i++) { const x = -1 + r() * 2, z = -0.6 + r() * 1.2, h = 0.8 + r() * 0.9; out.push(part(cone(0.13, h, 6), [C.leaf, '#9cbf3a', C.leaf3][i % 3], { p: [x, h / 2 + 0.1, z], r: [(r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.6] })); }
    out.push(part(sphere(0.09), C.yellow, { p: [-0.4, 0.9, 0.2] }), part(sphere(0.09), C.white, { p: [0.5, 0.75, -0.1] }));
    return out; },
  sprout: () => [part(cyl(0.03, 0.04, 0.35), C.leaf3, { p: [0, 0.17, 0] }), part(sphere(0.12), '#9ae070', { p: [-0.14, 0.36, 0], s: [1.6, 0.55, 0.9], r: [0, 0, 0.5] }), part(sphere(0.12), '#9ae070', { p: [0.14, 0.38, 0], s: [1.6, 0.55, 0.9], r: [0, 0, -0.5] }), part(sphere(0.09), '#b8f08a', { p: [0, 0.48, 0.05] })],
  carrot: () => [part(cone(0.3, 0.6), C.orange, { p: [0, 0.18, 0], r: [Math.PI, 0, 0] }), part(cyl(0.3, 0.3, 0.12), C.orange, { p: [0, 0.48, 0] }),
    ...[-0.3, 0, 0.3].map((a) => part(sphere(0.13), C.leaf, { p: [Math.sin(a) * 0.4, 0.95, 0], s: [0.7, 2.6, 0.7], r: [0, 0, -a] }))],
  cabbage: () => [part(sphere(0.5), C.cabbage, { p: [0, 0.5, 0] }), ...[0, 1, 2, 3, 4].map((i) => { const a = i * 1.257; return part(sphere(0.45), C.cabbageD, { p: [Math.cos(a) * 0.45, 0.32, Math.sin(a) * 0.45], s: [1, 0.5, 0.7], r: [0, -a, 0.6] }); })],
  pumpkin: () => [...[0, 1, 2, 3, 4, 5].map((i) => { const a = i * Math.PI / 3; return part(sphere(0.5), i % 2 ? C.orange : '#f0964a', { p: [Math.cos(a) * 0.32, 0.55, Math.sin(a) * 0.32], s: [0.8, 1.05, 0.8] }); }),
    part(sphere(0.6), C.orange, { p: [0, 0.55, 0], s: [1, 0.9, 1], lump: 0.03 }), part(cyl(0.07, 0.1, 0.4), C.leaf3, { p: [0, 1.15, 0], r: [0, 0, 0.3] }), part(sphere(0.18), C.leaf, { p: [0.3, 1.05, 0], s: [1.4, 0.4, 1] })],
  wheat: () => { const out = [];
    for (const [x, a, z] of [[-0.36, -0.2, 0.1], [-0.12, -0.06, -0.1], [0.12, 0.07, 0.12], [0.36, 0.2, -0.05]]) { const tx = x + Math.sin(a) * 1.2;
      out.push(part(cyl(0.035, 0.045, 1.2), C.strawD, { p: [(x + tx) / 2, 0.6, z], r: [0, 0, -a] }), part(sphere(0.12), C.yellow, { p: [tx, 1.35, z], s: [0.9, 2.6, 0.9], r: [0, 0, -a] })); }
    return out; },
  crow: () => [part(sphere(0.45), C.ink, { p: [0, 0.6, 0], s: [1.5, 0.95, 0.9], lump: 0.04 }), part(sphere(0.3), C.ink, { p: [0.65, 0.95, 0] }),
    part(cone(0.1, 0.35), C.yellow, { p: [0.98, 0.92, 0], r: [0, 0, -Math.PI / 2] }), part(sphere(0.06), C.white, { p: [0.82, 1.05, 0.2] }), part(sphere(0.06), C.white, { p: [0.82, 1.05, -0.2] }),
    part(sphere(0.4), '#3a3458', { p: [-0.1, 0.75, 0.35], s: [1.4, 0.35, 0.8], r: [0.4, 0, 0] }), part(sphere(0.4), '#3a3458', { p: [-0.1, 0.75, -0.35], s: [1.4, 0.35, 0.8], r: [-0.4, 0, 0] }),
    part(cone(0.22, 0.6), C.ink, { p: [-0.85, 0.7, 0], r: [0, 0, Math.PI / 2 + 0.3], s: [1, 1, 0.5] }), part(cyl(0.03, 0.03, 0.3), C.orange, { p: [0.1, 0.15, 0.12] }), part(cyl(0.03, 0.03, 0.3), C.orange, { p: [0.1, 0.15, -0.12] })],
  fence: () => [...[-1.6, -0.55, 0.55, 1.6].map((x) => part(box(0.2, 1.2, 0.2), C.wood, { p: [x, 0.6, 0] })), ...[-1.6, -0.55, 0.55, 1.6].map((x) => part(cone(0.15, 0.2, 4), C.wood, { p: [x, 1.3, 0], r: [0, Math.PI / 4, 0] })),
    part(box(3.5, 0.16, 0.1), C.woodD, { p: [0, 0.42, 0.08] }), part(box(3.5, 0.16, 0.1), C.woodD, { p: [0, 0.85, 0.08] })],
  chicken: () => [part(sphere(0.45), C.white, { p: [0, 0.55, 0], s: [1.15, 0.9, 0.85], lump: 0.05 }), part(sphere(0.24), C.white, { p: [0.42, 0.95, 0] }), part(sphere(0.1), C.red, { p: [0.45, 1.2, 0], s: [1.2, 1, 0.5] }),
    part(cone(0.07, 0.2), C.orange, { p: [0.68, 0.93, 0], r: [0, 0, -Math.PI / 2] }), part(sphere(0.07), C.red, { p: [0.6, 0.8, 0], s: [0.6, 1, 0.5] }), part(sphere(0.04), C.ink, { p: [0.55, 1.0, 0.16] }), part(sphere(0.04), C.ink, { p: [0.55, 1.0, -0.16] }),
    part(cone(0.22, 0.45), C.cream, { p: [-0.5, 0.78, 0], r: [0, 0, 0.6] }), part(sphere(0.3), C.cream, { p: [0, 0.6, 0.32], s: [1, 0.6, 0.3] }), part(sphere(0.3), C.cream, { p: [0, 0.6, -0.32], s: [1, 0.6, 0.3] }),
    part(cyl(0.035, 0.035, 0.3), C.orange, { p: [0.05, 0.15, 0.1] }), part(cyl(0.035, 0.035, 0.3), C.orange, { p: [0.05, 0.15, -0.1] })],
  cow: () => { const out = [part(capsule(0.5, 1.1), C.white, { p: [0, 1.2, 0], r: [0, 0, Math.PI / 2] }), part(box(0.5, 0.55, 0.5), C.white, { p: [1.15, 1.5, 0], r: [0, 0, -0.2] }),
    part(box(0.3, 0.3, 0.46), C.pink, { p: [1.42, 1.38, 0], r: [0, 0, -0.2] }), part(sphere(0.05), C.ink, { p: [1.3, 1.7, 0.26] }), part(sphere(0.05), C.ink, { p: [1.3, 1.7, -0.26] }),
    part(cone(0.07, 0.3), C.cream, { p: [1.05, 1.9, 0.22], r: [0.4, 0, 0] }), part(cone(0.07, 0.3), C.cream, { p: [1.05, 1.9, -0.22], r: [-0.4, 0, 0] }),
    part(sphere(0.12), C.white, { p: [1.0, 1.68, 0.33], s: [0.6, 0.6, 1.4] }), part(sphere(0.12), C.white, { p: [1.0, 1.68, -0.33], s: [0.6, 0.6, 1.4] }),
    part(cyl(0.04, 0.04, 0.8), C.white, { p: [-1.1, 1.1, 0], r: [0, 0, -0.4] }), part(sphere(0.1), C.ink, { p: [-1.26, 0.75, 0] }), part(sphere(0.18), C.pink, { p: [0.2, 0.72, 0], s: [1, 0.6, 1] })];
    for (const [x, z] of [[-0.6, 0.28], [-0.6, -0.28], [0.55, 0.28], [0.55, -0.28]]) out.push(part(cyl(0.12, 0.11, 0.8), C.white, { p: [x, 0.4, z] }), part(cyl(0.12, 0.12, 0.15), C.ink, { p: [x, 0.07, z] }));
    for (const [x, y, z, s] of [[-0.3, 1.45, 0.45, 0.28], [0.35, 1.2, 0.48, 0.22], [-0.1, 1.0, -0.47, 0.3], [0.5, 1.5, -0.4, 0.2]]) out.push(part(sphere(s), C.ink, { p: [x, y, z], s: [1.2, 1, 0.3] }));
    return out; },
  sheep: () => { const out = [], r = R(5);
    for (let i = 0; i < 12; i++) { const a = r() * 6.28, b = r() * 3.14; out.push(part(sphere(0.32), i % 3 ? C.white : C.cream, { p: [Math.cos(a) * Math.sin(b) * 0.55, 0.95 + Math.cos(b) * 0.3, Math.sin(a) * Math.sin(b) * 0.38] })); }
    out.push(part(sphere(0.62), C.white, { p: [0, 0.95, 0], s: [1.3, 0.85, 0.85] }), part(sphere(0.24), C.grey, { p: [0.85, 1.12, 0], s: [1.2, 1, 0.9] }),
      part(sphere(0.1), C.grey, { p: [0.78, 1.22, 0.24], s: [0.6, 0.4, 1.4] }), part(sphere(0.1), C.grey, { p: [0.78, 1.22, -0.24], s: [0.6, 0.4, 1.4] }),
      part(sphere(0.045), C.white, { p: [1.02, 1.2, 0.12] }), part(sphere(0.045), C.white, { p: [1.02, 1.2, -0.12] }), part(sphere(0.2), C.white, { p: [0.75, 1.32, 0] }));
    for (const [x, z] of [[-0.45, 0.2], [-0.45, -0.2], [0.4, 0.2], [0.4, -0.2]]) out.push(part(cyl(0.07, 0.07, 0.65), C.grey, { p: [x, 0.32, z] }));
    return out; },
  trough: () => [part(box(2.2, 0.5, 0.8), C.wood, { p: [0, 0.4, 0] }), part(box(2.0, 0.1, 0.6), C.yellow, { p: [0, 0.62, 0] }), part(box(0.15, 0.2, 0.7), C.woodD, { p: [-0.85, 0.1, 0] }), part(box(0.15, 0.2, 0.7), C.woodD, { p: [0.85, 0.1, 0] })],
  flagS: () => [part(cyl(0.08, 0.1, 4.6), C.wood, { p: [0, 2.3, 0] }), part(sphere(0.14), C.yellow, { p: [0, 4.65, 0] }), part(box(2.2, 1.3, 0.06), C.yellow, { p: [1.18, 3.95, 0] }), part(cyl(0.38, 0.38, 0.08, 16), C.red, { p: [1.18, 3.95, 0], r: [Math.PI / 2, 0, 0] })],
};
const SEATS = ['#2f86e0', '#e0553a', '#3fb56a', '#b49ae0', '#ff8a2a', '#3a4aa0'];
for (let k = 0; k < 6; k++) MODELS['flag' + k] = () => [part(cyl(0.06, 0.08, 3.0), C.wood, { p: [0, 1.5, 0] }), part(sphere(0.1), C.yellow, { p: [0, 3.05, 0] }),
  part(cone(0.42, 1.5, 3), SEATS[k], { p: [0.78, 2.62, 0], r: [0, 0, -Math.PI / 2], s: [1, 1, 0.12] })];

export const KINDS = new Set(Object.keys(MODELS));
const GEO = {}; let MAT = null;
// мультяшный свет: три ступени (тень, полутень, свет) без плавных переходов
function toonMat() {
  const d = new Uint8Array([95, 175, 255]), g = new THREE.DataTexture(d, 3, 1, THREE.RedFormat);
  g.minFilter = g.magFilter = THREE.NearestFilter; g.generateMipmaps = false; g.needsUpdate = true;
  return new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: true, gradientMap: g });
}
// контур: та же форма, раздутая по нормалям и вывернутая наизнанку, тёмным цветом (обводка как в мультике)
let OUT_MAT = null; const OUT_GEO = new WeakMap();
function outlineGeo(geo) {   // нормали усреднены в совпадающих точках — у кубиков контур без разрывов на рёбрах
  if (OUT_GEO.has(geo)) return OUT_GEO.get(geo);
  const g = geo.clone(), P = g.attributes.position, N = g.attributes.normal, acc = new Map(), key = (i) => `${P.getX(i).toFixed(3)},${P.getY(i).toFixed(3)},${P.getZ(i).toFixed(3)}`;
  for (let i = 0; i < P.count; i++) { const k = key(i), a = acc.get(k) || [0, 0, 0]; a[0] += N.getX(i); a[1] += N.getY(i); a[2] += N.getZ(i); acc.set(k, a); }
  const n = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const a = acc.get(key(i)), l = Math.hypot(...a) || 1; n.set([a[0] / l, a[1] / l, a[2] / l], i * 3); }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.deleteAttribute('color'); OUT_GEO.set(geo, g); return g;
}
function withOutline(mesh, width = 0.045) {
  if (!OUT_MAT) { OUT_MAT = new THREE.MeshBasicMaterial({ color: '#2a2234', side: THREE.BackSide });
    OUT_MAT.onBeforeCompile = (sh) => { sh.uniforms.uOut = { value: width }; sh.vertexShader = 'uniform float uOut;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * uOut;'); };
    OUT_MAT.customProgramCacheKey = () => 'toon-outline'; }
  const o = new THREE.Mesh(outlineGeo(mesh.geometry), OUT_MAT); o.castShadow = false; o.receiveShadow = false; mesh.add(o); return mesh;
}
/** Объёмная фигурка: внешняя группа (её крутит и масштабирует движок) → внутренняя (растёт из земли при появлении). */
export function model3d(k, v = 0) {
  const key = k + ':' + v;
  if (!GEO[key]) GEO[key] = merge(MODELS[k](v));
  if (!MAT) MAT = toonMat();
  const outer = new THREE.Group(), inner = new THREE.Group(), mesh = new THREE.Mesh(GEO[key], MAT);
  mesh.castShadow = mesh.receiveShadow = true; withOutline(mesh); inner.add(mesh); outer.add(inner);
  outer.userData.m3d = true;
  outer.userData.follow = (p) => { const s = Math.max(0.001, p); inner.scale.set(s, s, s); };   // «вырастает» с пружинкой
  return outer;
}

// ---- фермер: тело, голова в соломенной шляпе, руки и ноги на шарнирах (шаг — как у бумажного: stride) ----
const meshOf = (parts) => { if (!MAT) MAT = toonMat(); const m = new THREE.Mesh(merge(parts), MAT); m.castShadow = m.receiveShadow = true; return withOutline(m); };
export function hero3d() {
  const F = { jacket: '#2f86c8', jacketD: '#2468a8', pants: '#4a9a3a', boot: '#6a3a20', skin: '#f6d2b0', hair: '#9a5a2a', hat: '#f2c04a', band: '#e0553a', can: '#9fb8c0', basket: '#c98a4a' };
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  body.add(meshOf([
    part(capsule(0.36, 0.45), F.jacket, { p: [0, 1.45, 0], s: [1, 1, 0.8] }), part(cyl(0.38, 0.38, 0.1), F.boot, { p: [0, 1.12, 0], s: [1, 1, 0.82] }),
    part(sphere(0.045), F.hat, { p: [0, 1.62, 0.29] }), part(sphere(0.045), F.hat, { p: [0, 1.42, 0.3] }), part(sphere(0.09), '#fff1c8', { p: [0, 1.9, 0.18], s: [2.2, 0.6, 1] }),
    part(sphere(0.38), F.skin, { p: [0, 2.33, 0], lump: 0 }), part(sphere(0.07), '#f0a890', { p: [0, 2.3, 0.37] }),
    part(sphere(0.045), '#2a2440', { p: [-0.13, 2.4, 0.33] }), part(sphere(0.045), '#2a2440', { p: [0.13, 2.4, 0.33] }),
    part(sphere(0.07), '#f4a8a0', { p: [-0.22, 2.25, 0.29], s: [1, 0.6, 0.5] }), part(sphere(0.07), '#f4a8a0', { p: [0.22, 2.25, 0.29], s: [1, 0.6, 0.5] }),
    part(sphere(0.36), F.hair, { p: [0, 2.42, -0.07], s: [1.05, 0.8, 1], lump: 0.05 }),
    part(cyl(0.68, 0.7, 0.06, 20), F.hat, { p: [0, 2.62, 0] }), part(cyl(0.3, 0.34, 0.34, 16), F.hat, { p: [0, 2.8, 0] }), part(cyl(0.345, 0.345, 0.1, 16), F.band, { p: [0, 2.68, 0] }),
    // корзина за спиной, из неё торчит зелень
    part(cyl(0.3, 0.26, 0.6, 12), F.basket, { p: [0, 1.55, -0.48] }), part(cyl(0.31, 0.31, 0.06, 12), '#9a6436', { p: [0, 1.84, -0.48] }),
    ...[-0.12, 0.02, 0.14].map((x, i) => part(sphere(0.09), '#4cb648', { p: [x, 1.98 + i * 0.03, -0.48], s: [0.7, 2, 0.7], r: [0, 0, x * 2] })),
  ]));
  const legs = [-0.17, 0.17].map((x) => { const hip = new THREE.Group(); hip.position.set(x, 0.95, 0); body.add(hip);
    hip.add(meshOf([part(capsule(0.14, 0.5), F.pants, { p: [0, -0.4, 0] }), part(sphere(0.17), F.boot, { p: [0, -0.86, 0.06], s: [1, 0.6, 1.5] })])); return hip; });
  const arms = [-0.47, 0.47].map((x, i) => { const sh = new THREE.Group(); sh.position.set(x, 1.82, 0); body.add(sh);
    const ps = [part(capsule(0.11, 0.45), F.jacketD, { p: [0, -0.35, 0] }), part(sphere(0.12), F.skin, { p: [0, -0.72, 0] })];
    if (i === 1) ps.push(part(cyl(0.2, 0.22, 0.34, 12), F.can, { p: [0, -1.0, 0] }), part(cyl(0.035, 0.05, 0.5, 8), F.can, { p: [0, -0.95, 0.3], r: [1.0, 0, 0] }), part(cyl(0.08, 0.06, 0.08, 8), F.can, { p: [0, -0.78, 0.5], r: [1.0, 0, 0] }));
    sh.add(meshOf(ps)); return sh; });
  const legLen = 1.2, stepLen = 1.2, Rr = stepLen / (2 * legLen);
  const leg = (ph, gait) => { const u = (ph / Math.PI) % 2, A = gait * Rr; if (u >= 1) return A * (3 - 2 * u); const e = u * u * (3 - 2 * u); return A * (2 * e - 1); };
  g.userData.stride = (walked, gait) => {
    const ph = walked / stepLen * Math.PI, l0 = leg(ph, gait), l1 = leg(ph + Math.PI, gait);
    legs[0].rotation.x = -l0; legs[1].rotation.x = -l1; arms[0].rotation.x = l0 * 0.7; arms[1].rotation.x = l1 * 0.2;
    body.position.y = Math.abs(Math.sin(ph)) * 0.05 * gait;
  };
  return g;
}

// ---- дома, амбары, склады, цеха: стены, двускатная крыша, окна с тёплым светом, дверь, труба ----
// фасад смотрит в +z и стоит на z = 0, дом уходит назад до z = -d (как у бумажного boxHouse — места и повороты те же)
const gableGeo = (d, h, w) => { const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); };
export function house3d({ w = 5, d = 4, wallH = 3, roofH = 2, wall = '#f0e4c2', roof = '#c8503c', door = '#4a78c0', win = '#f6d27a', trim = '#f4eee0', chimney = true, barn = false } = {}) {
  const ov = 0.35, phi = Math.atan2(roofH, d / 2), S = Math.hypot(d / 2, roofH) + ov, T = 0.22, ps = [];
  ps.push(part(box(w, wallH, d), wall, { p: [0, wallH / 2, -d / 2] }), part(gableGeo(d * 0.98, roofH * 0.97, w * 0.98), wall, { p: [-w * 0.49, wallH, -d / 2], r: [0, Math.PI / 2, 0] }));
  const ry = wallH + roofH / 2 - ov / 2 * Math.sin(phi) + T / 2 * Math.cos(phi), rz = ov / 2 * Math.cos(phi) + T / 2 * Math.sin(phi);   // скат: середина склона, сдвинутая на свес и полтолщины наружу
  ps.push(part(box(w + 2 * ov, T, S), roof, { p: [0, ry, -d / 4 + rz], r: [phi, 0, 0] }),
    part(box(w + 2 * ov, T, S), roof, { p: [0, ry, -3 * d / 4 - rz], r: [-phi, 0, 0] }),
    part(cyl(0.16, 0.16, w + 2 * ov, 10), roof, { p: [0, wallH + roofH + 0.12, -d / 2], r: [0, 0, Math.PI / 2] }));
  ps.push(part(box(w + 0.1, 0.35, d + 0.1), '#8a7a6a', { p: [0, 0.17, -d / 2] }));   // цоколь
  const dh = Math.min(wallH * 0.62, 2.1), dw = barn ? Math.min(w * 0.4, 2.4) : 0.95;
  ps.push(part(box(dw + 0.2, dh + 0.12, 0.1), trim, { p: [0, dh / 2 + 0.06, 0.03] }), part(box(dw, dh, 0.14), door, { p: [0, dh / 2 + 0.02, 0.06] }));
  if (barn) ps.push(part(box(dw * 1.15, 0.1, 0.05), trim, { p: [0, dh / 2, 0.14], r: [0, 0, Math.atan2(dh, dw)] }), part(box(dw * 1.15, 0.1, 0.05), trim, { p: [0, dh / 2, 0.14], r: [0, 0, -Math.atan2(dh, dw)] }));
  else ps.push(part(sphere(0.06), '#e8c25a', { p: [dw * 0.3, dh * 0.5, 0.15], lump: 0 }));
  const wy = Math.min(wallH * 0.58, wallH - 0.7), ws = Math.min(0.8, wallH * 0.3);
  for (const x of [-1, 1]) { const wx = x * (dw / 2 + (w / 2 - dw / 2) / 2); if (Math.abs(wx) + ws / 2 > w / 2 - 0.1 || wallH < 1.5) continue;
    ps.push(part(box(ws + 0.2, ws + 0.2, 0.1), trim, { p: [wx, wy, 0.03] }), part(box(ws, ws, 0.12), win, { p: [wx, wy, 0.05] }), part(box(0.07, ws, 0.14), trim, { p: [wx, wy, 0.06] }), part(box(ws, 0.07, 0.14), trim, { p: [wx, wy, 0.06] })); }
  // окна сзади (камера часто смотрит на дом с той стороны) и круглые окошки на торцах под коньком
  if (wallH >= 1.5) for (const x of [-1, 1]) { const wx = x * w * 0.25;
    ps.push(part(box(ws + 0.2, ws + 0.2, 0.1), trim, { p: [wx, wy, -d - 0.03] }), part(box(ws, ws, 0.12), win, { p: [wx, wy, -d - 0.05] }), part(box(0.07, ws, 0.14), trim, { p: [wx, wy, -d - 0.06] }), part(box(ws, 0.07, 0.14), trim, { p: [wx, wy, -d - 0.06] })); }
  if (roofH > 1) for (const x of [-1, 1]) ps.push(part(cyl(0.32, 0.32, 0.1, 16), trim, { p: [x * (w / 2 + 0.02), wallH + roofH * 0.38, -d / 2], r: [0, 0, Math.PI / 2] }), part(cyl(0.23, 0.23, 0.12, 16), win, { p: [x * (w / 2 + 0.04), wallH + roofH * 0.38, -d / 2], r: [0, 0, Math.PI / 2] }));
  let top = null;
  if (chimney) { const cx = -w * 0.25, cz = -d * 0.7, ch = roofH * 0.95; ps.push(part(box(0.55, ch, 0.55), '#9a5a40', { p: [cx, wallH + roofH * 0.45 + ch / 2 - 0.2, cz] }), part(box(0.7, 0.15, 0.7), '#6e4030', { p: [cx, wallH + roofH * 0.45 + ch - 0.2, cz] })); top = [cx, wallH + roofH * 0.45 + ch, cz]; }
  const outer = new THREE.Group(), inner = new THREE.Group(); inner.add(meshOf(ps)); outer.add(inner);
  if (top) { const m = new THREE.Object3D(); m.position.set(...top); inner.add(m); outer.userData.chimneyTop = { object: m, offset: [0, 0.1, 0] }; }
  outer.userData.m3d = true;
  outer.userData.follow = (p) => { const s = Math.max(0.001, p); inner.scale.set(1 + (s - 1) * 0.6, s, 1 + (s - 1) * 0.6); };   // дом «вырастает» вверх
  return outer;
}
