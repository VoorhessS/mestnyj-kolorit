// All sounds are synthesised from tones, no files and no noise
let ac, master, music, timer = 0; export const snd = { on: true, music: true };
const f = (n) => 440 * 2 ** ((n - 69) / 12);
export function unlock() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); master = ac.createGain(); const c = ac.createDynamicsCompressor(); master.connect(c).connect(ac.destination); music = ac.createGain(); music.gain.value = 0.32; music.connect(master); apply(); tune(); } if (ac.state === 'suspended') ac.resume(); }
export function apply() { if (!ac) return; master.gain.setTargetAtTime(snd.on ? 0.55 : 0, ac.currentTime, 0.02); music.gain.setTargetAtTime(snd.music ? 0.32 : 0, ac.currentTime, 0.05); }
function tone(fr, t, d, v, type = 'sine', to, out) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(fr, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d); g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(v, s + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, s + d); o.connect(g).connect(out || master); o.start(s); o.stop(s + d + 0.02); }
const bell = (n, t, d = 0.6, v = 0.2) => { tone(f(n), t, d, v); tone(f(n) * 2.01, t, d * 0.5, v * 0.35); };
export const sfx = {
  click: () => tone(620, 0, 0.07, 0.16, 'triangle', 420), spin: () => tone(220, 0, 0.22, 0.16, 'triangle', 620), drop: (c) => tone(150 + c * 12, 0, 0.11, 0.3, 'sine', 80),
  scatter: (n) => { bell(72 + n * 3, 0, 0.9, 0.24); bell(79 + n * 3, 0.07, 0.8, 0.16); }, tease: () => { for (let i = 0; i < 9; i++) tone(260 + i * 34, i * 0.09, 0.1, 0.1, 'triangle'); },
  win: (k) => { const b = 67 + Math.min(k, 8) * 2; [0, 4, 7].forEach((x, i) => bell(b + x, i * 0.06, 0.45, 0.17)); }, pop: (i) => tone(480 + (i % 5) * 70, 0, 0.09, 0.12, 'sine', 900), count: () => tone(1180, 0, 0.035, 0.05, 'triangle'),
  jar: (i) => { tone(170, 0, 0.3, 0.42, 'sine', 48); bell(76 + i * 2, 0.02, 0.7, 0.2); bell(83 + i * 2, 0.06, 0.6, 0.12); }, mult: () => [60, 64, 67, 72, 76].forEach((n, i) => bell(n, i * 0.05, 0.6, 0.16)),
  bonus: () => [60, 64, 67, 72, 67, 72, 76, 79, 84].forEach((n, i) => { bell(n, i * 0.12, 0.7, 0.2); tone(f(n - 24), i * 0.12, 0.2, 0.14, 'triangle'); }), big: () => [67, 71, 74, 79, 74, 79, 83, 86, 91].forEach((n, i) => bell(n, i * 0.1, 0.8, 0.2)), end: () => [79, 76, 72, 67, 72].forEach((n, i) => bell(n, i * 0.14, 0.8, 0.18)),
};
// background: the folk tune "Korobeiniki", plucked, with a soft bass
const M = [[76, 2], [71, 1], [72, 1], [74, 2], [72, 1], [71, 1], [69, 2], [69, 1], [72, 1], [76, 2], [74, 1], [72, 1], [71, 3], [72, 1], [74, 2], [76, 2], [72, 2], [69, 2], [69, 4],
  [0, 1], [74, 2], [77, 1], [81, 2], [79, 1], [77, 1], [76, 3], [72, 1], [76, 2], [74, 1], [72, 1], [71, 2], [71, 1], [72, 1], [74, 2], [76, 2], [72, 2], [69, 2], [69, 4]], BASS = [40, 45, 44, 45, 38, 36, 40, 45]; export const mood = { bonus: false };
let mi = 0, mt = 0, step = 0;
function tune() { mt = ac.currentTime + 0.2; clearInterval(timer); timer = setInterval(() => { if (document.hidden || ac.state !== 'running') { mt = Math.max(mt, ac.currentTime + 0.1); return; } while (mt < ac.currentTime + 0.35) { const [n, l] = M[mi], b = mood.bonus ? 0.17 : 0.215, t = Math.max(0, mt - ac.currentTime); if (n) { tone(f(n - 12), t, 0.4, 0.2, 'triangle', 0, music); tone(f(n), t, 0.22, 0.07, 'sine', 0, music); } for (let i = 0; i < l; i++) { const s = step + i; if (s % 2 === 0) { const r = BASS[Math.floor(s / 8) % 8]; tone(f(r + (s % 4 ? 12 : 0)), t + i * b, 0.22, 0.16, 'triangle', 0, music); } } step += l; mt += l * b; mi = (mi + 1) % M.length; if (!mi) step = 0; } }, 120); }
