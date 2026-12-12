// Город вокруг ферм: дома кварталов одной сеткой на кольцо (мультяшные коробки с ленточными окнами, крыши, трубы).
// Раскладку (где фермы, что в каком квартале) даёт city.js из seed сезона; здесь — только как это выглядит.
import * as THREE from 'three';
import { part, box, cyl, cone, sphere, bakeMany } from './toon3d.js?v=0.16';
import { CITY, rng, blockCenter } from './city.js?v=0.15';

const WALLS = { towers: ['#9cb8d8', '#b8c4d0', '#e0d6c4', '#a8c8c0', '#c4b4d4'], flats: ['#efe2c4', '#f0c8b4', '#c8dcec', '#e8d89c', '#d8e4c0'], shops: ['#f4e6c8', '#e8c8a0', '#f0d8d8', '#d0e4e8'],
  houses: ['#f0e4c2', '#e8d0a8', '#f4d8c0', '#dce8c8', '#c8d8e8'], factory: ['#b8aea0', '#a8a49c', '#c4b8a4'] };
const ROOFS = ['#c8503c', '#5a5470', '#7a8a5a', '#b8643a', '#4a6a8a'];
const GLASS = '#5a7aa8', GLASS2 = '#f2d27a', TRIM = '#f4eee0', DARK = '#4e4a58';
const pick = (r, a) => a[Math.floor(r() * a.length)];

// коробка с окнами-лентами на этажах (окна по всем четырём сторонам, чуть выступают)
function slab(ps, x, z, w, d, h, wall, { floor = 2.8, roof = null, win = GLASS, yaw = 0 } = {}) {
  ps.push(part(box(w, h, d), wall, { p: [x, h / 2, z], r: [0, yaw, 0] }));
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
  for (let y = floor * 0.55; y < h - 0.8; y += floor) {
    const lit = (Math.floor(y / floor) + Math.round(x + z)) % 3 === 0 ? GLASS2 : win;
    for (const [lx, lz, ww, dd] of [[0, d / 2 + 0.04, w * 0.84, 0.12], [0, -d / 2 - 0.04, w * 0.84, 0.12], [w / 2 + 0.04, 0, 0.12, d * 0.8], [-w / 2 - 0.04, 0, 0.12, d * 0.8]])
      ps.push(part(box(ww, floor * 0.38, dd), lit, { p: [...[at(lx, lz)[0]], y, at(lx, lz)[1]], r: [0, yaw, 0] }));
  }
  ps.push(part(box(w + 0.3, 0.35, d + 0.3), roof || TRIM, { p: [x, h + 0.17, z], r: [0, yaw, 0] }));
}
function gableHouse(ps, x, z, w, d, h, wall, roof, yaw) {
  ps.push(part(box(w, h, d), wall, { p: [x, h / 2, z], r: [0, yaw, 0] }));
  ps.push(part(cone(Math.hypot(w, d) * 0.56, h * 0.8, 4), roof, { p: [x, h + h * 0.4, z], r: [0, yaw + Math.PI / 4, 0] }));
  const c = Math.cos(yaw), s = Math.sin(yaw);
  ps.push(part(box(0.7, 1.3, 0.12), '#6a4a3a', { p: [x + (d / 2 + 0.05) * s, 0.65, z + (d / 2 + 0.05) * c], r: [0, yaw, 0] }));
  for (const k of [-1, 1]) ps.push(part(box(0.7, 0.7, 0.12), GLASS2, { p: [x + k * w * 0.28 * c + (d / 2 + 0.05) * s, h * 0.55, z - k * w * 0.28 * s + (d / 2 + 0.05) * c], r: [0, yaw, 0] }));
}

// кварталы одного кольца → детали; chimneys собирает верхушки заводских труб (из них идёт дым)
export function blockParts(b, seed, chimneys) {
  const r = rng((seed ^ Math.imul(b.bx * 31 + b.bz * 7 + 1, 0x9e3779b1)) >>> 0), [cx, cz] = blockCenter(b.bx, b.bz), HX = CITY.IX / 2, HZ = CITY.IZ / 2, ps = [], trees = [];
  if (b.kind === 'towers') {
    const n = 3 + Math.floor(r() * 2);
    for (let k = 0; k < n; k++) { const w = 8 + r() * 3, d = 8 + r() * 4, h = 18 + r() * 22, x = cx - HX + (k + 0.5) * (CITY.IX / n), z = cz + (r() - 0.5) * 12;
      slab(ps, x, z, w, d, h, pick(r, WALLS.towers), { floor: 3, roof: DARK });
      if (r() < 0.5) ps.push(part(cyl(0.08, 0.12, 4), DARK, { p: [x, h + 2.3, z] }), part(sphere(0.25), '#e0553a', { p: [x, h + 4.3, z] })); }
  } else if (b.kind === 'flats') {
    for (const dz of [-9, 9]) { const h = 11 + Math.floor(r() * 3) * 2.8; slab(ps, cx + (r() - 0.5) * 3, cz + dz, 36, 7, h, pick(r, WALLS.flats), { floor: 2.8, roof: '#8a8a94' }); }
    ps.push(part(box(8, 0.3, 5), '#d8c08a', { p: [cx - 8, 0.15, cz] }), part(box(0.15, 1.8, 0.15), '#e0553a', { p: [cx + 6, 0.9, cz - 1.5] }), part(box(3, 0.15, 0.15), '#e0553a', { p: [cx + 7.5, 1.8, cz - 1.5] }));   // двор: песочница, турник
    for (let k = 0; k < 6; k++) trees.push({ k: 'tree', v: k % 3, x: cx - HX + 4 + k * 7.6, z: cz + (r() - 0.5) * 2 + 2.5, s: 1.6 });
  } else if (b.kind === 'shops') {
    const n = 4 + Math.floor(r() * 2);
    for (let k = 0; k < n; k++) { const w = CITY.IX / n - 1.5, d = 8 + r() * 4, h = 4 + r() * 4, x = cx - HX + (k + 0.5) * (CITY.IX / n), z = cz + HZ - d / 2 - 1;
      slab(ps, x, z, w, d, h, pick(r, WALLS.shops), { floor: 3.2, roof: '#9a9aa4' });
      const aw = pick(r, ['#e0553a', '#3fa06a', '#2f86e0', '#f0a030']);   // полосатый навес и вывеска
      ps.push(part(box(w * 0.9, 0.18, 1.6), aw, { p: [x, 2.7, z + d / 2 + 0.8], r: [-0.3, 0, 0] }), part(box(w * 0.6, 1.1, 0.25), aw, { p: [x, h + 0.9, z + d / 2 - 0.3] }), part(box(w * 0.5, 0.6, 0.3), TRIM, { p: [x, h + 0.9, z + d / 2 - 0.25] })); }
    for (let k = 0; k < 2; k++) slab(ps, cx - HX + 11 + k * 24, cz - HZ + 6, 16, 9, 5 + r() * 2, '#c8c0b0', { floor: 9, roof: '#7a7a84' });   // склады магазинов во дворе
  } else if (b.kind === 'houses') {
    for (const row of [-1, 1]) for (let k = 0; k < 5; k++) { if (r() < 0.1) continue;
      const x = cx - HX + 4.8 + k * 9.1 + (r() - 0.5), z = cz + row * 9 + (r() - 0.5), w = 4.5 + r() * 1.8, d = 4 + r(), h = 2.8 + r() * 0.9;
      gableHouse(ps, x, z, w, d, h, pick(r, WALLS.houses), pick(r, ROOFS), row > 0 ? 0 : Math.PI);
      if (r() < 0.7) trees.push({ k: r() < 0.6 ? 'tree' : 'cypress', v: k % 3, x: x + 3.4, z: z - row * 3.5, s: 1.4 }); }
  } else if (b.kind === 'factory') {
    const w = 26 + r() * 6, d = 14 + r() * 4, h = 8 + r() * 2, x = cx - 6, z = cz + 2;
    ps.push(part(box(w, h, d), pick(r, WALLS.factory), { p: [x, h / 2, z] }));
    for (let k = 0; k < 5; k++) ps.push(part(box(w / 5 - 0.2, 1.8, d), k % 2 ? '#8a8a94' : '#9a9aa8', { p: [x - w / 2 + (k + 0.5) * w / 5, h + 0.9, z], r: [0, 0, 0.5] }));   // пилообразная крыша
    ps.push(part(box(w * 0.86, 1.2, 0.12), GLASS, { p: [x, h * 0.6, z + d / 2 + 0.05] }), part(box(5, 4.5, 0.14), '#6a6a74', { p: [x + w * 0.3, 2.25, z + d / 2 + 0.07] }));
    for (const k of [0, 1]) { const tx = cx + 15 + k * 3, tz = cz - 11 + k * 2, th = 16 + r() * 8;
      for (let j = 0; j < 4; j++) ps.push(part(cyl(0.7, 0.8, th / 4), j % 2 ? '#f4eee0' : '#c8483c', { p: [tx, th / 8 + j * th / 4, tz] }));
      if (chimneys) chimneys.push([tx, th + 0.3, tz]); }
    for (const k of [0, 1, 2]) ps.push(part(cyl(1.8, 1.8, 5, 18), '#d8dce0', { p: [cx + 17, 2.5, cz + 2 + k * 4] }), part(sphere(1.8), '#c8ccd2', { p: [cx + 17, 5, cz + 2 + k * 4], s: [1, 0.35, 1] }));
    for (let k = 0; k < 3; k++) ps.push(part(box(2.4, 2.4, 2.4), pick(r, ['#c8503c', '#3a7ac0', '#3fa06a']), { p: [cx - 16 + k * 3, 1.2, cz - 13] }));   // контейнеры
  } else if (b.kind === 'market') {
    // площадь с рынком: фонтан, ряды палаток, башня с часами
    ps.push(part(cyl(3.6, 3.8, 0.6, 24), '#c8c0b0', { p: [cx, 0.3, cz] }), part(cyl(3, 3, 0.2, 24), '#6ab0e0', { p: [cx, 0.62, cz] }), part(cyl(0.4, 0.5, 2.4, 12), '#d8d0c0', { p: [cx, 1.5, cz] }), part(sphere(0.6), '#8cc8f0', { p: [cx, 2.8, cz] }));
    for (let k = 0; k < 10; k++) { const side = k < 5 ? -1 : 1, x = cx - 15 + (k % 5) * 6.6, z = cz + side * 10, col = ['#e0553a', '#3fa06a', '#f0a030', '#2f86e0'][k % 4];
      ps.push(part(box(4.4, 1.1, 2.4), '#b8844c', { p: [x, 0.55, z] }), part(cyl(0.06, 0.06, 2.4, 6), '#8a5e38', { p: [x - 2, 1.2, z] }), part(cyl(0.06, 0.06, 2.4, 6), '#8a5e38', { p: [x + 2, 1.2, z] }),
        part(box(4.8, 0.2, 3), col, { p: [x, 2.45, z], r: [side * 0.2, 0, 0] }), part(sphere(0.35), ['#e8823a', '#a6c886', '#f0c64a', '#c84a62'][k % 4], { p: [x - 0.8, 1.3, z] }), part(sphere(0.3), '#e8823a', { p: [x + 0.7, 1.25, z] })); }
    const tx = cx + 18, tz = cz - 3;
    ps.push(part(box(3.4, 16, 3.4), '#e8d8b8', { p: [tx, 8, tz] }), part(cone(2.7, 4.5, 4), '#c8503c', { p: [tx, 18.2, tz], r: [0, Math.PI / 4, 0] }));
    for (const [dx, dz] of [[0, 1.75], [0, -1.75], [1.75, 0], [-1.75, 0]]) ps.push(part(cyl(1.1, 1.1, 0.12, 20), TRIM, { p: [tx + dx, 13.2, tz + dz], r: dz ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2] }));
    for (const [x, z] of [[-20, -14], [-20, 14], [8, -14], [8, 14]]) trees.push({ k: 'tree', v: 1, x: cx + x, z: cz + z, s: 1.4 });
  }
  // деревья вдоль тротуаров снаружи центра
  if (b.ring >= 2 && b.kind !== 'farm') for (let k = 0; k < 4; k++) trees.push({ k: 'tree', v: (k + b.bx) % 3, x: cx - HX + 4 + k * 12.6, z: cz + HZ + 0.6, s: 1.3 });
  return { ps, trees };
}
// ранчо: забор с воротами, хозяйство для вида за усадьбой и по бокам (одинаковое у всех мест, мелочи — от seed)
export function farmDecor(site, si, seed) {
  const [cx, cz] = blockCenter(site.bx, site.bz), r = rng((seed ^ Math.imul(si + 3, 0x51ed27)) >>> 0), it = [], FX = CITY.IX / 2 - 0.6, FZ = CITY.IZ / 2 - 0.6, L = 3.6;
  const add = (k, x, z, o = {}) => it.push({ k, x: cx + x, z: cz + z, ...o });
  for (let x = -FX + L / 2; x < FX; x += L) { if (Math.abs(x) > 3.2) add('fence', x, FZ); add('fence', x, -FZ); }
  for (let z = -FZ + L / 2; z < FZ; z += L) { add('fence', -FX, z, { yaw: Math.PI / 2 }); add('fence', FX, z, { yaw: Math.PI / 2 }); }
  add('gate', 0, FZ); add('mailbox', 3.6, FZ - 1.2, { yaw: -Math.PI / 2 }); add('scarecrow', -9.2, 15.4, { yaw: -Math.PI / 2 - 0.3 });
  for (let k = 0; k < 4; k++) add('sunflowers', 7 + k * 3.6, 15.6, { yaw: -Math.PI / 2, s: 1.1 });
  // за усадьбой: пруд с камышом, водонапорная башня, ветряк, силосы, стога, трактор
  for (const [x, z] of [[-20.6, -11], [-14, -11.3], [-21, -15.6], [-13.6, -15.4]]) add('reeds', x, z, { yaw: r() * 6 });
  add('watertower', -7.4, -13.4); add('windmill', 1.5, -13.6); add('silo', 12.4, -13.2); add('silo', 16.4, -13.8, { s: 0.85 });
  add('hay', 20.3, -9.4, { s: 1.0 }); add('hay', 20.6, -13.2, { s: 0.9 }); add('hay', 6.6, -15.6, { s: 0.8 });
  add('tractor', 7.6, -10.6, { yaw: -2.4 });
  // сад слева, кипарисы справа, деревья по углам
  for (let k = 0; k < 4; k++) add('tree', -20.7, 13 - k * 6.2, { v: k % 3, s: 1.05 });
  for (let k = 0; k < 4; k++) add('cypress', 20.8, 13 - k * 6.2, { v: k % 2, s: 1.4 });
  add('tree', -4, -16.2, { v: 2, s: 1.2 }); add('bush', -1.4, -16.4, { v: 1, s: 1.1 }); add('bush', 9.6, -16.2, { v: 0, s: 1.1 });
  return it;
}
// весь город (кроме ферм): одна сетка на дома и одна на деревья — телефону легче
export function buildCity(layout, { trees: withTrees = true } = {}) {
  const ps = [], trees = [], chimneys = [];
  for (const b of layout.blocks) { if (b.kind === 'farm') continue; const o = blockParts(b, layout.seed, chimneys); ps.push(...o.ps); trees.push(...o.trees); }
  layout.sites.forEach((s, si) => trees.push(...farmDecor(s, si, layout.seed)));
  const g = new THREE.Group(), houses = bakeMany([{ parts: ps }]); if (houses) g.add(houses);
  if (withTrees && trees.length) { const t = bakeMany(trees); if (t) g.add(t); }
  return { group: g, chimneys };
}
