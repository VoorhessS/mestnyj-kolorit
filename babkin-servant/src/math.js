// Slot maths: 6x5, pays anywhere from 8 of a kind, tumbles, multiplier jars, free spins.
// A round is computed in full before anything is shown: playRound() returns a "book" (a list of events), the game only plays it back.
// All wins are integers in tenths of the bet (15 = 1.5x), so nothing is lost to rounding.
export const COLS = 6, ROWS = 5, CELLS = 30, SCATTER = 9, JAR = 10, MAX_WIN = 50000;
export const PAYS = [   // 8-9, 10-11, 12+ symbols
  [100, 250, 500], [25, 100, 250], [20, 50, 150], [15, 20, 120],
  [10, 15, 100], [8, 12, 80], [5, 10, 50], [4, 9, 40], [2, 6, 20]];
export const SCATTER_PAY = { 4: 30, 5: 50, 6: 1000 };
export const FREE = 10, RETRIGGER = 5, RETRIGGER_FROM = 3, BUY_COST = 100;
export const CFG = {
  weights: [60, 74, 84, 94, 112, 130, 150, 168, 186], weightsFree: [62, 72, 80, 88, 104, 128, 164, 206, 250],
  scatter: { base: 0.0246, free: 0.0175 },
  jar: { base: 0.016, free: 0.0494 },
  jarValues: [[2, 300], [3, 240], [4, 150], [5, 120], [6, 70], [8, 50], [10, 34], [12, 16], [15, 10], [20, 6], [25, 4], [50, 1.6], [100, 0.7], [250, 0.12], [500, 0.04]],
  jarValuesFree: [[2, 160], [3, 190], [4, 160], [5, 150], [6, 100], [8, 80], [10, 60], [12, 32], [15, 22], [20, 14], [25, 9], [50, 3], [100, 1], [250, 0.15], [500, 0.05]],
};
function table(pairs) { let s = 0; const cum = pairs.map(([, w]) => (s += w)); return (u) => { const x = u * s; let i = 0; while (i < cum.length - 1 && x >= cum[i]) i++; return pairs[i][0]; }; }
export function makeEngine(cfg = CFG) {
  const W = (w) => table(w.map((x, i) => [i, x])), syms = { base: W(cfg.weights), free: W(cfg.weightsFree) }, jarVs = { base: table(cfg.jarValues), free: table(cfg.jarValuesFree) };
  // one new cell; a column holds at most one scatter
  function cell(rnd, mode, col) {
    const sym = syms[mode], jarV = jarVs[mode], u = rnd(), sc = cfg.scatter[mode], j = cfg.jar[mode];
    if (u < sc) { if (!col.includes(SCATTER)) return [SCATTER, 0]; return [sym(rnd()), 0]; }
    if (u < sc + j) return [JAR, jarV(rnd())];
    return [sym(rnd()), 0];
  }
  function fresh(rnd, mode) { const g = [], v = []; for (let c = 0; c < COLS; c++) { const a = [], b = []; for (let r = 0; r < ROWS; r++) { const [s, m] = cell(rnd, mode, a); a.push(s); b.push(m); } g.push(a); v.push(b); } return [g, v]; }
  // one spin with all its tumbles. free = { mult } inside free spins
  function spin(rnd, mode, ev, free, force) {
    let [g, v] = fresh(rnd, mode);
    if (force) { // bought bonus: exactly four scatters
      do [g, v] = fresh(rnd, mode); while (g.flat().filter((s) => s === SCATTER).length > 4);
      let n = g.flat().filter((s) => s === SCATTER).length; const cols = [0, 1, 2, 3, 4, 5].filter((c) => !g[c].includes(SCATTER));
      while (n < 4) { const c = cols.splice(Math.floor(rnd() * cols.length), 1)[0], r = Math.floor(rnd() * ROWS); g[c][r] = SCATTER; v[c][r] = 0; n++; }
    }
    if (ev) ev.push({ type: 'reveal', grid: g.map((a) => a.slice()), jars: v.map((a) => a.slice()) });
    let win = 0;
    for (;;) {
      const cnt = new Array(11).fill(0); for (const a of g) for (const s of a) cnt[s]++;
      const wins = []; for (let s = 0; s < 9; s++) if (cnt[s] >= 8) wins.push({ sym: s, count: cnt[s], pay: PAYS[s][cnt[s] >= 12 ? 2 : cnt[s] >= 10 ? 1 : 0] });
      if (!wins.length) break;
      const hit = new Set(wins.map((w) => w.sym)), sum = wins.reduce((a, w) => a + w.pay, 0); win += sum;
      const fill = [], fillJars = [];
      for (let c = 0; c < COLS; c++) {
        const keep = [], kv = []; for (let r = 0; r < ROWS; r++) if (!hit.has(g[c][r])) { keep.push(g[c][r]); kv.push(v[c][r]); }
        const add = [], av = []; while (add.length + keep.length < ROWS) { const [s, m] = cell(rnd, mode, keep.concat(add)); add.push(s); av.push(m); }
        g[c] = add.concat(keep); v[c] = av.concat(kv); fill.push(add); fillJars.push(av);
      }
      if (ev) ev.push({ type: 'win', wins, sum, total: win }, { type: 'tumble', fill, jars: fillJars });
    }
    const jars = v.flat().filter(Boolean), add = jars.reduce((a, b) => a + b, 0); let mult = 1;
    if (win && add) { if (free) { free.mult += add; mult = free.mult; } else mult = add; win *= mult; if (ev) ev.push({ type: 'mult', jars, add, mult, total: win }); }
    return { win, scatters: g.flat().filter((s) => s === SCATTER).length };
  }
  // mode: 'base' or 'buy' (the bonus costs BUY_COST bets). Returns { payout, events } with payout in tenths of the bet
  function playRound(rnd, mode = 'base', record = true) {
    const ev = record ? [] : null, first = spin(rnd, 'base', ev, null, mode === 'buy'); let total = first.win, bonus = 0;
    if (first.scatters >= 4) {
      const n = Math.min(6, first.scatters), pay = SCATTER_PAY[n]; total += pay; let left = FREE, done = 0; const free = { mult: 0 };
      if (ev) ev.push({ type: 'bonus', count: n, pay, spins: FREE, total });
      while (left > 0 && total < MAX_WIN) {
        left--; done++; if (ev) ev.push({ type: 'free', n: done, left, mult: free.mult, total });
        const f = spin(rnd, 'free', ev, free); total += f.win; bonus += f.win;
        if (f.scatters >= RETRIGGER_FROM) { left += RETRIGGER; if (ev) ev.push({ type: 'retrigger', add: RETRIGGER, left }); }
      }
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
