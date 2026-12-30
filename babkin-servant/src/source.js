// Where rounds come from. The demo computes them on the spot with the same maths that the simulations use.
// For a real platform only this file changes: play() asks its server and returns the same list of events.
import { makeEngine, mulberry } from './math.js?v=26';
const buf = new Uint32Array(64); let p = 64; const rnd = () => { if (p >= 64) { crypto.getRandomValues(buf); p = 0; } return buf[p++] / 4294967296; };
const eng = makeEngine();
export const BETS = [1, 2, 5, 10, 20, 50, 100, 200, 500], START = 10000;
const K = 'slot-demo-1'; let st; try { st = JSON.parse(localStorage.getItem(K)) || {}; } catch { st = {}; }
export const wallet = { bal: Number.isFinite(st.bal) ? st.bal : START, bet: BETS.includes(st.bet) ? st.bet : 10 };
export const save = () => { try { localStorage.setItem(K, JSON.stringify(wallet)); } catch { /* private mode */ } };
// ?round=123 replays one fixed round, for checks and for showing a particular case
const fixed = new URLSearchParams(location.search).get('round');
export async function play(mode) { return eng.playRound(fixed ? mulberry(+fixed) : rnd, mode); }
