// Город вокруг ферм — общий для сервера (server/src/logic.js) и клиента (farm-big.js).
// Каждый сезон (неделю) город строится заново из числа seed: где фермы, какие кварталы, какая земля.
// Чем ближе ферма к центру, тем дешевле сбыт (перекупщик берёт меньше), зато земля беднее и в камнях.

export const CITY = { N: 7, PX: 52, PZ: 42, IX: 46, IZ: 36 };      // 7×7 кварталов; шаг квартала и его «двор» без дорог
export const MIN_ = 60e3;
// очки сезона — за дело, а не за деньги: товар даёт половину своей базовой цены, постройка — 10
export const PTS = { build: 10, perBase: 0.5 };
// кольца города: 1 — центр, 2 — спальные районы, 3 — окраина (0 — площадь с рынком посередине)
export const TIER = {
  1: { key: 'top', name: 'центр', emo: '🏙', fee: 0.10, soil: [0.6, 0.8], wild: { weeds: 0.2, bush: 0.3, stones: 0.5 }, cost: 60 },
  2: { key: 'mid', name: 'спальный район', emo: '🏘', fee: 0.20, soil: [0.9, 1.1], wild: { weeds: 0.4, bush: 0.4, stones: 0.2 }, cost: 25 },
  3: { key: 'edge', name: 'окраина', emo: '🌳', fee: 0.30, soil: [1.2, 1.4], wild: { weeds: 0.65, bush: 0.25, stones: 0.1 }, cost: 0 },
};
// целина: что расчищать, сколько стоит и сколько длится
export const WILD = {
  weeds: { name: 'бурьян', emo: '🌿', cost: 0, time: 1 * MIN_, pts: 2 },
  bush: { name: 'кусты', emo: '🌳', cost: 6, time: 3 * MIN_, pts: 5 },
  stones: { name: 'камни', emo: '🪨', cost: 15, time: 6 * MIN_, pts: 10 },
};
export const ZONE = {
  crop: { name: 'огород', emo: '🥕' },
  pasture: { name: 'пастбище', emo: '🐄' },
  build: { name: 'стройплощадка', emo: '🏗' },
};
// ферма-ранчо — целый квартал за забором (x, z от центра квартала): спереди огород в 4 грядки, за ним 2 загона и 2 места
// под цеха, дальше усадьба (дом, амбар, склад, погреб), а за ней и по бокам — хозяйство для вида: силос, ветряк, пруд, сад.
// Первые две грядки готовы сразу.
export const PLOT = { w: 8.4, d: 6.4 };
export const SITE_PLOTS = [
  { zone: 'crop', x: -13.8, z: 10.6 }, { zone: 'crop', x: -4.6, z: 10.6 }, { zone: 'crop', x: 4.6, z: 10.6 }, { zone: 'crop', x: 13.8, z: 10.6 },
  { zone: 'pasture', x: -13.8, z: 2.6 }, { zone: 'pasture', x: -4.6, z: 2.6 },
  { zone: 'build', x: 4.6, z: 2.6 }, { zone: 'build', x: 13.8, z: 2.6 },
];
export const READY = 2;
export const HOUSE_Z = -3.6;                                          // фасад дома (смотрит на поле)
export const SITES_PER_RING = { 1: 3, 2: 4, 3: 5 };                  // 12 мест под фермы на 6 игроков

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const ringOf = (bx, bz) => Math.max(Math.abs(bx - 3), Math.abs(bz - 3));
export const blockCenter = (bx, bz) => [(bx - 3) * CITY.PX, (bz - 3) * CITY.PZ];

// раскладка города: места ферм (по кольцам) и что стоит в остальных кварталах
export function cityLayout(seed) {
  const r = rng(seed), byRing = { 1: [], 2: [], 3: [] }, blocks = [];
  for (let bz = 0; bz < CITY.N; bz++) for (let bx = 0; bx < CITY.N; bx++) { const ring = ringOf(bx, bz); blocks.push({ bx, bz, ring, kind: null }); if (ring) byRing[ring].push(blocks[blocks.length - 1]); }
  const sites = [];
  for (const ring of [1, 2, 3]) { const pool = byRing[ring].slice();
    for (let k = 0; k < SITES_PER_RING[ring]; k++) {
      // соседние фермы не вплотную: сначала пробуем кварталы, у которых нет фермы рядом
      const far = pool.filter((b) => !sites.some((s) => Math.abs(s.bx - b.bx) <= 1 && Math.abs(s.bz - b.bz) <= 1));
      const from = far.length ? far : pool, b = from[Math.floor(r() * from.length)];
      pool.splice(pool.indexOf(b), 1); b.kind = 'farm'; sites.push({ bx: b.bx, bz: b.bz, ring });
    } }
  for (const b of blocks) if (!b.kind) b.kind = b.ring === 0 ? 'market' : b.ring === 1 ? (r() < 0.75 ? 'towers' : 'shops') : b.ring === 2 ? (r() < 0.7 ? 'flats' : 'shops') : (r() < 0.35 ? 'factory' : 'houses');
  return { seed, sites, blocks };
}
// какая целина на участке и какая там земля — тоже из seed, чтобы сезон был одинаковым у всех
export function plotSoil(seed, site, k, ring) {
  const r = rng((seed ^ Math.imul(site + 1, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b)) >>> 0), T = TIER[ring];
  const fy = Math.round((T.soil[0] + (T.soil[1] - T.soil[0]) * r()) * 100) / 100;
  let x = r(), wk = 'weeds'; for (const [kk, p] of Object.entries(T.wild)) { if (x < p) { wk = kk; break; } x -= p; }
  return { fy, wk };
}
