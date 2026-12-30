// Slot maths: 6x5, pays anywhere from 8 of a kind, tumbles, multiplier jars, free spins.
// A round is computed in full before anything is shown: playRound() returns a "book" (a list of events), the game only plays it back.
// All wins are integers in tenths of the bet (15 = 1.5x), so nothing is lost to rounding.
export const COLS = 6, ROWS = 5, CELLS = 30, SCATTER = 9, JAR = 10, GOLD = 11, MAX_WIN = 50000;
export const PAYS = [   // 8-9, 10-11, 12+ symbols
  [100, 250, 500], [25, 100, 250], [20, 50, 150], [15, 20, 120],
  [10, 15, 100], [8, 12, 80], [5, 10, 50], [4, 9, 40], [2, 6, 20]];
export const SCATTER_PAY = { 4: 30, 5: 50, 6: 1000 };
export const FREE = { 4: 10, 5: 12, 6: 15 }, RETRIGGER = 5, RETRIGGER_FROM = 3, BUY_COST = 100;
export const SHELF_MAX = 3, CRACKS_MAX = 5, FULL_TIMES = 2;   // the shelf breaks at the 4th jar or at the 5th spin in a row in which it did not go off
export const GOLD_STEPS = [3, 5, 7], GOLD_LEVELS = 3;   // golden top symbols needed to turn the next picture (3, then 2, then 1) into the top one from the next spin on; each time adds a spin
export const CFG = {
  weights: [60, 74, 84, 94, 112, 130, 150, 168, 186], weightsFree: [40, 100, 74, 44, 124, 140, 152, 160, 166],
  scatter: { base: 0.0262, free: 0.0175 },
  jar: { base: 0.011, free: 0.0174 },
  gold: { base: 0, free: 0.01348 },
  slipper: { base: 0.005, free: 0.05 },   // chance that granny throws a slipper on a spin that lands without a win
  jarValues: [[2, 300], [3, 240], [4, 150], [5, 120], [6, 70], [8, 50], [10, 34], [12, 16], [15, 10], [20, 6], [25, 4], [50, 1.6], [100, 0.7], [250, 0.12], [500, 0.04]],
  jarValuesFree: [[2, 420], [3, 290], [4, 130], [5, 90], [6, 45], [8, 30], [10, 20], [12, 9], [15, 6], [20, 4], [25, 2.5], [50, 1], [100, 0.5], [250, 0.1], [500, 0.04]],
};
function table(pairs) { let s = 0; const cum = pairs.map(([, w]) => (s += w)); return (u) => { const x = u * s; let i = 0; while (i < cum.length - 1 && x >= cum[i]) i++; return pairs[i][0]; }; }
export function makeEngine(cfg = CFG) {
  const W = (w) => table(w.map((x, i) => [i, x])), symsBase = W(cfg.weights), symsFree = Array.from({ length: GOLD_LEVELS + 1 }, (_, l) => W(cfg.weightsFree.map((w, i, a) => (i === 0 ? a.slice(4 - l, 4).reduce((x, y) => x + y, w) : i > 3 - l && i < 4 ? 0 : w)))), jarVs = { base: table(cfg.jarValues), free: table(cfg.jarValuesFree) };
  // one new cell; a column holds at most one scatter
  function cell(rnd, mode, col, level) {
    const sym = mode === 'free' ? symsFree[level] : symsBase, gd = cfg.gold[mode], jarV = jarVs[mode], u = rnd(), sc = cfg.scatter[mode], j = cfg.jar[mode];
    if (u < sc) { if (!col.includes(SCATTER)) return [SCATTER, 0]; return [sym(rnd()), 0]; }
    if (u < sc + j) return [JAR, jarV(rnd())];
    if (u < sc + j + gd) return [GOLD, 0];
    return [sym(rnd()), 0];
  }
  function fresh(rnd, mode, level) { const g = [], v = []; for (let c = 0; c < COLS; c++) { const a = [], b = []; for (let r = 0; r < ROWS; r++) { const [s, m] = cell(rnd, mode, a, level); a.push(s); b.push(m); } g.push(a); v.push(b); } return [g, v]; }
  // one spin with all its tumbles. Inside free spins free = { mult, shelf }: jars from spins without a win wait on the shelf
  // and go off together at the next win that has a jar on the grid; the collected multiplier also applies only to such wins
  function spin(rnd, mode, ev, free, force) {
    const level = free ? free.level : 0; let [g, v] = fresh(rnd, mode, level);
    const collect = (cells) => { const n = cells.filter((s) => s === GOLD).length; if (!n || !free || free.level >= GOLD_LEVELS) return; free.gold += n; while (free.level < GOLD_LEVELS && free.gold >= GOLD_STEPS[free.level]) { free.gold -= GOLD_STEPS[free.level]; free.level++; free.extra++; } if (free.level >= GOLD_LEVELS) free.gold = 0; if (ev) ev.push({ type: 'gold', n, have: free.gold, level: free.level }); };
    if (force) { // bought bonus: exactly four scatters, none fall later either
      do [g, v] = fresh(rnd, mode, 0); while (g.flat().filter((s) => s === SCATTER).length > 4);
      let n = g.flat().filter((s) => s === SCATTER).length; const cols = [0, 1, 2, 3, 4, 5].filter((c) => !g[c].includes(SCATTER));
      while (n < 4) { const c = cols.splice(Math.floor(rnd() * cols.length), 1)[0], r = Math.floor(rnd() * ROWS); g[c][r] = SCATTER; v[c][r] = 0; n++; }
    }
    if (ev) ev.push({ type: 'reveal', grid: g.map((a) => a.slice()), jars: v.map((a) => a.slice()) });
    collect(g.flat());
    let win = 0, thrown = false;
    for (;;) {
      const cnt = new Array(12).fill(0); for (const a of g) for (const s of a) cnt[s]++; const common = cnt.slice(); cnt[0] += cnt[GOLD];
      const wins = []; for (let s = 0; s < 9; s++) if (cnt[s] >= 8) wins.push({ sym: s, count: cnt[s], pay: PAYS[s][cnt[s] >= 12 ? 2 : cnt[s] >= 10 ? 1 : 0] });
      let hit, sum = 0;
      if (wins.length) { hit = new Set(wins.map((w) => w.sym)); if (hit.has(0)) hit.add(GOLD); sum = wins.reduce((a, w) => a + w.pay, 0); win += sum; }
      else {   // the slipper: only on a spin without a win, once, sweeps the grid and leaves the two most common symbols, jars and grannies
        if (win || thrown || rnd() >= cfg.slipper[mode]) break;
        thrown = true; const o = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort((a, b) => common[b] - common[a] || a - b); hit = new Set(o.slice(2)); if (ev) ev.push({ type: 'slipper', keep: o.slice(0, 2), count: o.slice(2).reduce((a, s) => a + common[s], 0) });
      }
      const fill = [], fillJars = [];
      for (let c = 0; c < COLS; c++) {
        const keep = [], kv = []; for (let r = 0; r < ROWS; r++) if (!hit.has(g[c][r])) { keep.push(g[c][r]); kv.push(v[c][r]); }
        const add = [], av = []; while (add.length + keep.length < ROWS) { const [s, m] = cell(rnd, mode, force ? [SCATTER] : keep.concat(add), level); add.push(s); av.push(m); }
        g[c] = add.concat(keep); v[c] = av.concat(kv); fill.push(add); fillJars.push(av);
      }
      if (ev) { if (sum) ev.push({ type: 'win', wins, sum, total: win }); ev.push({ type: 'tumble', fill, jars: fillJars }); }
      collect(fill.flat());
    }
    const jars = v.flat().filter(Boolean), sumOf = (l) => l.reduce((a, b) => a + b, 0);
    if (free) {
      if (win && jars.length) { const shelf = free.shelf, add = sumOf(jars) + sumOf(shelf); free.mult += add; free.shelf = []; free.cracks = 0; win *= free.mult; if (ev) ev.push({ type: 'mult', jars, shelf, add, mult: free.mult, total: win }); }
      else if (jars.length || free.shelf.length) {   // the shelf did not go off: new jars join it and it cracks
        free.shelf = free.shelf.concat(jars); free.cracks++; const crash = free.shelf.length > SHELF_MAX || free.cracks >= CRACKS_MAX, full = !crash && jars.length > 0 && free.shelf.length === SHELF_MAX; if (full) free.shelf = free.shelf.map((x) => x * FULL_TIMES);   // a full shelf doubles everything on it
        if (ev) ev.push({ type: 'stash', jars, shelf: free.shelf.slice(), cracks: free.cracks, crash, full }); if (crash) { free.shelf = []; free.cracks = 0; }
      }
    } else if (win && jars.length) { const add = sumOf(jars); win *= add; if (ev) ev.push({ type: 'mult', jars, shelf: [], add, mult: add, total: win }); }
    return { win, scatters: g.flat().filter((s) => s === SCATTER).length };
  }
  // mode: 'base' or 'buy' (the bonus costs BUY_COST bets). Returns { payout, events } with payout in tenths of the bet
  function playRound(rnd, mode = 'base', record = true) {
    const ev = record ? [] : null, first = spin(rnd, 'base', ev, null, mode === 'buy'); let total = first.win, bonus = 0;
    if (first.scatters >= 4) {
      const n = Math.min(6, first.scatters), pay = SCATTER_PAY[n]; total += pay; let left = FREE[n], done = 0; const free = { mult: 0, shelf: [], cracks: 0, gold: 0, level: 0, extra: 0 };
      if (ev) ev.push({ type: 'bonus', count: n, pay, spins: FREE[n], total });
      while (left > 0 && total < MAX_WIN) {
        left--; done++; if (ev) ev.push({ type: 'free', n: done, left, mult: free.mult, total });
        const f = spin(rnd, 'free', ev, free); total += f.win; bonus += f.win;
        if (free.extra) { left += free.extra; if (ev) ev.push({ type: 'extra', add: free.extra, left }); free.extra = 0; }
        if (f.scatters >= RETRIGGER_FROM) { left += RETRIGGER; if (ev) ev.push({ type: 'retrigger', add: RETRIGGER, left }); }
      }
      if (free.shelf.length && ev) ev.push({ type: 'burn', jars: free.shelf });   // jars still on the shelf are lost
      if (ev) ev.push({ type: 'bonusEnd', win: Math.min(bonus + pay, MAX_WIN), spins: done, mult: free.mult });
      bonus += pay;
    }
    const capped = total >= MAX_WIN; total = Math.min(total, MAX_WIN); if (ev) ev.push({ type: 'final', total, capped });
    return { payout: total, bonus, events: ev, triggered: first.scatters >= 4 };
  }
  return { playRound };
}
// small fast generator for simulations and replays by number
export function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// the generator of real rounds: 128 bits of seed, so that a round can be repeated exactly from its code
export function sfc(a, b, c, d) { const r = () => { a |= 0; b |= 0; c |= 0; d |= 0; const t = (((a + b) | 0) + d) | 0; d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); c = (c + t) | 0; return (t >>> 0) / 4294967296; }; for (let i = 0; i < 16; i++) r(); return r; }
