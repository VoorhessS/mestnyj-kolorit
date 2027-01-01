// Where rounds come from. The demo computes them on the spot with the same maths that the simulations use.
// For a real platform only this file changes: play() asks its server and returns the same list of events.
import { makeEngine, mulberry, sfc } from './math.js?v=35';
const eng = makeEngine();
export const BETS = [1, 2, 5, 10, 20, 50, 100, 200, 500], START = 10000;
const K = 'slot-demo-1'; let st; try { st = JSON.parse(localStorage.getItem(K)) || {}; } catch { st = {}; }
export const wallet = { bal: Number.isFinite(st.bal) ? st.bal : START, bet: BETS.includes(st.bet) ? st.bet : 10 };
export const save = () => { try { localStorage.setItem(K, JSON.stringify(wallet)); } catch { /* private mode */ } };
// ?round=123 replays one fixed round, for checks and for showing a particular case
const fixed = new URLSearchParams(location.search).get('round');
// every round has a code (the seed of its random numbers): the same code always gives the same round
const SEED = /^(n\d{1,9}|([0-9a-z]{1,7}\.){3}[0-9a-z]{1,7})$/, numbers = (s) => (s[0] === 'n' && !s.includes('.') ? mulberry(+s.slice(1)) : sfc(...s.split('.').map((x) => parseInt(x, 36))));
const fresh = () => [...crypto.getRandomValues(new Uint32Array(4))].map((x) => x.toString(36)).join('.');
export async function play(mode) { const s = fixed ? 'n' + +fixed : fresh(); return { ...eng.playRound(numbers(s), mode), seed: s }; }
export const again = (w) => eng.playRound(numbers(w.s), w.m);
// a code means the same round only while the maths stay the same: SIGN is a fingerprint of the maths, wins from other versions are not shown
export const SIGN = (() => { let h = 7; for (const m of ['base', 'buy']) for (let i = 1; i < 4; i++) for (const c of JSON.stringify(eng.playRound(mulberry(i), m))) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return (h >>> 0).toString(36); })();
// the wins of this player: the last 25 and the best 15. w = { s: code, m: mode, b: bet, p: payout in tenths of the bet, f: had a bonus, t: time }
const H = 'slot-wins-1:' + location.pathname.replace(/index\.html$/, ''); let log; try { log = JSON.parse(localStorage.getItem(H)) || []; } catch { log = []; } if (!Array.isArray(log)) log = [];
log = log.filter((w) => w && w.v === SIGN && SEED.test(w.s));
export const wins = (best) => [...log].sort((a, b) => (best ? b.p - a.p || b.t - a.t : b.t - a.t)).slice(0, best ? 15 : 25);
export function remember(w) { log.push({ ...w, v: SIGN, t: Date.now() }); const keep = new Set([...wins(false), ...wins(true)]); log = log.filter((x) => keep.has(x)); try { localStorage.setItem(H, JSON.stringify(log)); } catch { /* private mode */ } }
export const link = (w) => `${location.origin}${location.pathname}?replay=${w.m === 'buy' ? 'b' : 's'}_${w.s}_${w.b}_${SIGN}`;
export function linked() { const v = new URLSearchParams(location.search).get('replay'); if (!v) return null; const [m, c, b, sign] = v.split('_'); if (sign !== SIGN || !SEED.test(c || '') || !BETS.includes(+b)) return { old: true }; const w = { s: c, m: m === 'b' ? 'buy' : 'base', b: +b }; w.p = again(w).payout; return w; }
