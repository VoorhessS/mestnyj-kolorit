// Все звуки, кроме голоса хозяина, рождаются прямо в телефоне
let ac = null, out, on = true, noise; const bufs = {}; try { on = localStorage.getItem('ryzhiy-snd') !== '0'; } catch {}
export function start() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = on ? 0.9 : 0; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; for (const n of ['kis1', 'kis2', 'swear1', 'swear2', 'clean1', 'clean2']) fetch(`snd/${n}.mp3`).then((r) => r.arrayBuffer()).then((b) => new Promise((y, x) => ac.decodeAudioData(b, y, x))).then((b) => { bufs[n] = b; }).catch(() => {}); } if (ac.state !== 'running') ac.resume().catch(() => {}); }
export const isOn = () => on;
export function toggle() { on = !on; start(); if (out) out.gain.value = on ? 0.9 : 0; try { localStorage.setItem('ryzhiy-snd', on ? '1' : '0'); } catch {} return on; }
const ready = () => ac && ac.state === 'running';
function env(v, a, d, t = ac.currentTime) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(Math.max(0.0002, v), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(out); return g; }
function hiss(f, q, v, d, t = ac.currentTime, type = 'bandpass', a = 0.005) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(env(v, a, d, t)); s.start(t, Math.random() * 0.5); s.stop(t + a + d + 0.05); }
function tone(f0, f1, v, d, type = 'sine', t = ac.currentTime) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); o.connect(env(v, 0.006, d, t)); o.start(t); o.stop(t + d + 0.1); }
// мяу: пила через три «рта»-фильтра, которые открываются и закрываются (м-я-у)
export function meow(p = 1, len = 0.8) {
  if (!ready()) return; const t = ac.currentTime, o = ac.createOscillator(), vib = ac.createOscillator(), vg = ac.createGain(), g = ac.createGain(), f = 470 * p; o.type = 'sawtooth';
  o.frequency.setValueAtTime(f * 0.8, t); o.frequency.linearRampToValueAtTime(f * 1.45, t + len * 0.3); o.frequency.linearRampToValueAtTime(f * 1.3, t + len * 0.65); o.frequency.linearRampToValueAtTime(f * 0.72, t + len); vib.frequency.value = 7; vg.gain.value = f * 0.02; vib.connect(vg).connect(o.frequency);
  for (const [a, b, c, q, v] of [[420, 1150, 520, 5, 0.9], [1500, 2500, 1100, 7, 0.5], [3300, 3700, 3000, 8, 0.14]]) { const b1 = ac.createBiquadFilter(), m = ac.createGain(); b1.type = 'bandpass'; b1.Q.value = q; b1.frequency.setValueAtTime(a, t); b1.frequency.linearRampToValueAtTime(b, t + len * 0.35); b1.frequency.linearRampToValueAtTime(b * 0.9, t + len * 0.6); b1.frequency.linearRampToValueAtTime(c, t + len); m.gain.value = v; o.connect(b1).connect(m).connect(g); }
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.75, t + len * 0.18); g.gain.setValueAtTime(0.75, t + len * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + len); g.connect(out); o.start(t); vib.start(t); o.stop(t + len + 0.05); vib.stop(t + len + 0.05);
}
let pu = 0; export function purr(s) { if (!ready() || ac.currentTime < pu) return; const t0 = ac.currentTime; pu = t0 + s; for (let t = 0.04; t < s; t += 1 / 24) hiss(Math.floor(t / 0.9) % 2 ? 210 : 150, 1.2, 0.5 * Math.min(1, t * 2, (s - t) * 2), 0.028, t0 + t); }
export const crunch = () => ready() && hiss(1900 + Math.random() * 900, 1.5, 0.3, 0.06);
export const scratch = (v = 1) => ready() && hiss(2600, 0.8, 0.3 * v, 0.13);
export function crash(p = 1) { if (!ready()) return; const t = ac.currentTime; hiss(1200, 0.5, 0.6, 0.18, t, 'highpass'); for (let i = 0; i < 9; i++) tone((1700 + Math.random() * 2600) * p, (1500 + Math.random() * 2000) * p, 0.16, 0.12 + Math.random() * 0.2, 'triangle', t + i * 0.035); }
export function slap() { if (!ready()) return; hiss(700, 0.6, 1, 0.09, ac.currentTime, 'lowpass', 0.001); hiss(2400, 0.7, 0.6, 0.05); tone(150, 60, 0.7, 0.12); }
export const spray = () => { if (ready()) { hiss(5200, 0.6, 0.45, 0.22); hiss(5200, 0.6, 0.45, 0.22, ac.currentTime + 0.32); } };
export function pour() { if (ready()) for (let i = 0; i < 26; i++) hiss(1600 + Math.random() * 2400, 3, 0.28, 0.03, ac.currentTime + i * 0.026 + Math.random() * 0.02); }
export const wipe = () => { if (ready()) for (let i = 0; i < 3; i++) hiss(3200 + i * 300, 1.4, 0.22, 0.11, ac.currentTime + i * 0.12, 'bandpass', 0.03); };
export const gallop = () => { if (ready()) for (let i = 0; i < 6; i++) tone(130 + (i % 3) * 25, 70, 0.4, 0.06, 'sine', ac.currentTime + Math.floor(i / 3) * 0.3 + (i % 3) * 0.075); };
export const bounce = (v = 0.5) => ready() && tone(240, 110, 0.5 * v, 0.09);
export const gag = () => ready() && tone(190, 120, 0.4, 0.2, 'sawtooth');
export const strain = () => ready() && meow(0.55, 0.7);
export const click = () => ready() && tone(900, 700, 0.15, 0.05, 'square');
export function voice(n) { if (!ready() || !bufs[n]) return; const s = ac.createBufferSource(); s.buffer = bufs[n]; s.connect(out); s.start(); }
export function scream() { if (!ready()) return; meow(1.35, 0.95); meow(0.92, 0.85); meow(1.9, 0.5); hiss(4200, 0.5, 0.5, 0.6); tone(90, 45, 0.9, 0.18); }
export const thud = (v) => ready() && v > 1 && tone(120, 60, Math.min(0.35, v * 0.05), 0.07);
export function buzz() { if (ready()) { hiss(3000, 0.3, 0.25, 0.12); tone(60, 58, 0.2, 0.12, 'square'); } }
