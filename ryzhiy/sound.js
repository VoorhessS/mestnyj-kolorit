// Все звуки, кроме голоса хозяина, рождаются прямо в телефоне
let ac = null, out, on = true, noise; const bufs = {}; try { on = localStorage.getItem('ryzhiy-snd') !== '0'; } catch {}
export function start() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = on ? 0.9 : 0; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; for (const n of ['kis1', 'kis2', 'swear1', 'swear2', 'clean1', 'clean2']) fetch(`snd/${n}.mp3`).then((r) => r.arrayBuffer()).then((b) => new Promise((y, x) => ac.decodeAudioData(b, y, x))).then((b) => { bufs[n] = b; }).catch(() => {}); } if (ac.state !== 'running') ac.resume().catch(() => {}); }
export const isOn = () => on;
export function toggle() { on = !on; start(); if (out) out.gain.value = on ? 0.9 : 0; try { localStorage.setItem('ryzhiy-snd', on ? '1' : '0'); } catch {} return on; }
const ready = () => ac && ac.state === 'running';
function env(v, a, d, t = ac.currentTime) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(Math.max(0.0002, v), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(out); return g; }
function hiss(f, q, v, d, t = ac.currentTime, type = 'bandpass', a = 0.005) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(env(v, a, d, t)); s.start(t, Math.random() * 0.5); s.stop(t + a + d + 0.05); }
function tone(f0, f1, v, d, type = 'sine', t = ac.currentTime) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); o.connect(env(v, 0.006, d, t)); o.start(t); o.stop(t + d + 0.1); }
// мяу: пила (связки) и дыхание через три подвижные форманты (рот). Каждый раз немного другой
const V = { m: [330, 1250, 3200], i: [700, 2600, 3900], e: [880, 2250, 3700], a: [1150, 1850, 3500], o: [820, 1300, 3300], u: [520, 1000, 3150], r: [620, 1500, 3300] };
// плавный переход между опорными точками (без изломов): много мелких шагов по сглаженной кривой
function glide(p, pts, t, len) { p.setValueAtTime(pts[0][1], t); for (let i = 1; i < pts.length; i++) { const [k0, v0] = pts[i - 1], [k1, v1] = pts[i], n = Math.max(1, Math.round((k1 - k0) * len / 0.02)); for (let j = 1; j <= n; j++) { const u = j / n, e = u * u * (3 - 2 * u); p.linearRampToValueAtTime(v0 + (v1 - v0) * e, t + (k0 + (k1 - k0) * u) * len); } } }
let glot = null; // «связки»: гармоники мягко спадают, как у живого голоса, а не жужжащая пила
function cry(o, t = ac.currentTime) {
  const { f0, len, path, curve, trill = 0, tEnd = 0.45, v = 0.8, breath = 0.05 } = o, R = Math.random, sc = 0.94 + R() * 0.12, end = t + len + 0.08;
  if (!glot) { const N = 48, re = new Float32Array(N), im = new Float32Array(N); for (let n = 1; n < N; n++) im[n] = Math.pow(n, -1.25) * (n % 2 ? 1 : 0.8); glot = ac.createPeriodicWave(re, im); }
  const src = ac.createOscillator(), mix = ac.createGain(), am = ac.createGain(), pk = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), hp = ac.createBiquadFilter(), g = ac.createGain();
  src.setPeriodicWave(glot); glide(src.frequency, curve.map(([k, m]) => [k, f0 * m]), t, len);
  // живая неровность: тон медленно «плавает» и чуть дрожит, громкость тоже не ровная
  const sh = ac.createGain(); let d = 0; src.detune.setValueAtTime(0, t); sh.gain.setValueAtTime(1, t); for (let k = 0.02; k < len; k += 0.025 + R() * 0.025) { d = d * 0.55 + (R() - 0.5) * 70; src.detune.linearRampToValueAtTime(d, t + k); sh.gain.linearRampToValueAtTime(0.82 + R() * 0.3, t + k); }
  const ns = ac.createBufferSource(), ng = ac.createGain(); ns.buffer = noise; ns.loop = true; ng.gain.value = breath; ns.connect(ng).connect(mix); src.connect(mix);
  [[7, 1], [11, 0.75], [13, 0.3]].forEach(([q, gv], j) => { const bp = ac.createBiquadFilter(), m = ac.createGain(); bp.type = 'bandpass'; bp.Q.value = q; glide(bp.frequency, path.map(([k, w]) => [k, V[w][j] * sc]), t, len); m.gain.value = gv; mix.connect(bp).connect(m).connect(am); });
  if (trill) { const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 24 + R() * 6; lg.gain.setValueAtTime(trill * 0.5, t); lg.gain.linearRampToValueAtTime(0, t + len * tEnd); am.gain.setValueAtTime(1 - trill * 0.5, t); am.gain.linearRampToValueAtTime(1, t + len * tEnd); lfo.connect(lg).connect(am.gain); lfo.start(t); lfo.stop(end); }
  pk.type = 'peaking'; pk.frequency.value = 2600; pk.Q.value = 1; pk.gain.value = 5; lp.type = 'lowpass'; lp.frequency.value = 6500; hp.type = 'highpass'; hp.frequency.value = 380; hp.Q.value = 0.7;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + len * 0.07); g.gain.linearRampToValueAtTime(v * 0.92, t + len * 0.55); g.gain.linearRampToValueAtTime(v * 0.6, t + len * 0.85); g.gain.linearRampToValueAtTime(0.0001, t + len);
  am.connect(sh).connect(hp).connect(pk).connect(lp).connect(g).connect(out); src.start(t); src.stop(end); ns.start(t, R() * 0.5); ns.stop(end);
}
const KINDS = {
  meow: { path: [[0, 'm'], [0.15, 'i'], [0.4, 'a'], [0.62, 'a'], [0.9, 'u'], [1, 'u']], curve: [[0, 0.8], [0.3, 1.35], [0.6, 1.25], [1, 0.75]] },
  mew: { k: 0.7, f: 1.25, path: [[0, 'm'], [0.2, 'i'], [0.55, 'e'], [1, 'u']], curve: [[0, 1.1], [0.25, 1.4], [1, 1.0]] },
  mrrp: { trill: 0.7, path: [[0, 'm'], [0.1, 'r'], [0.4, 'r'], [0.55, 'i'], [0.8, 'a'], [1, 'u']], curve: [[0, 0.85], [0.45, 0.95], [0.75, 1.35], [1, 1.15]] },
  maow: { k: 1.15, breath: 0.16, path: [[0, 'm'], [0.12, 'e'], [0.35, 'a'], [0.55, 'o'], [0.72, 'a'], [1, 'u']], curve: [[0, 0.75], [0.2, 1.2], [0.45, 1.02], [0.65, 1.3], [1, 0.7]] },
  eow: { path: [[0, 'e'], [0.3, 'a'], [0.7, 'o'], [1, 'u']], curve: [[0, 1.4], [0.4, 1.2], [1, 0.7]] },
};
const pickK = (len) => { const l = len < 0.35 ? ['mew', 'mrrp', 'mew'] : len < 0.75 ? ['meow', 'mrrp', 'eow', 'meow', 'mew'] : ['meow', 'maow', 'eow', 'maow', 'mrrp']; return l[Math.floor(Math.random() * l.length)]; };
export function meow(p = 1, len = 0.8, kind) {
  if (!ready()) return; const K = KINDS[kind] || KINDS[pickK(len)]; cry({ f0: 520 * p * (K.f || 1) * (0.93 + Math.random() * 0.14), len: len * (K.k || 1) * (0.9 + Math.random() * 0.2), path: K.path, curve: K.curve, trill: K.trill, breath: K.breath });
}
// «ек-ек-ек» на птицу за окном: щелчок зубами и короткий писк, без всякого «гав»
export function chatter(n = 3) { if (!ready()) return; const t0 = ac.currentTime; for (let i = 0; i < n; i++) { const t = t0 + i * 0.085 + Math.random() * 0.015; hiss(3800, 1.2, 0.3, 0.012, t, 'highpass', 0.001); cry({ f0: 1100 * (0.94 + Math.random() * 0.12), len: 0.05, path: [[0, 'e'], [1, 'i']], curve: [[0, 1], [1, 1.12]], v: 0.32, breath: 0.35 }, t + 0.004); } }
let pu = 0; export function purr(s) { if (!ready() || ac.currentTime < pu) return; const t0 = ac.currentTime; pu = t0 + s; for (let t = 0.04; t < s; t += 1 / 24) hiss(Math.floor(t / 0.9) % 2 ? 210 : 150, 1.2, 0.5 * Math.min(1, t * 2, (s - t) * 2), 0.028, t0 + t); }
// хруст корма: несколько сухих щелчков подряд и глухой «ням» челюстью
export function crunch() { if (!ready()) return; const t = ac.currentTime, R = Math.random, n = 3 + Math.floor(R() * 3); for (let j = 0; j < n; j++) hiss(1800 + R() * 4200, 0.9, 0.22 + R() * 0.2, 0.008 + R() * 0.014, t + j * (0.011 + R() * 0.012), 'bandpass', 0.0007); tone(210 + R() * 60, 110, 0.18, 0.05, 'triangle', t); }
export const scratch = (v = 1) => ready() && hiss(2600, 0.8, 0.3 * v, 0.13);
export function crash(p = 1) { if (!ready()) return; const t = ac.currentTime; hiss(1200, 0.5, 0.6, 0.18, t, 'highpass'); for (let i = 0; i < 9; i++) tone((1700 + Math.random() * 2600) * p, (1500 + Math.random() * 2000) * p, 0.16, 0.12 + Math.random() * 0.2, 'triangle', t + i * 0.035); }
export function slap() { if (!ready()) return; hiss(700, 0.6, 1, 0.09, ac.currentTime, 'lowpass', 0.001); hiss(2400, 0.7, 0.6, 0.05); tone(150, 60, 0.7, 0.12); }
export const spray = () => { if (ready()) { hiss(5200, 0.6, 0.45, 0.22); hiss(5200, 0.6, 0.45, 0.22, ac.currentTime + 0.32); } };
export function pour() { if (ready()) for (let i = 0; i < 26; i++) hiss(1600 + Math.random() * 2400, 3, 0.28, 0.03, ac.currentTime + i * 0.026 + Math.random() * 0.02); }
export const wipe = () => { if (ready()) for (let i = 0; i < 3; i++) hiss(3200 + i * 300, 1.4, 0.22, 0.11, ac.currentTime + i * 0.12, 'bandpass', 0.03); };
export const gallop = () => { if (ready()) for (let i = 0; i < 6; i++) hiss(260 + (i % 3) * 60, 0.9, 0.55, 0.05, ac.currentTime + Math.floor(i / 3) * 0.3 + (i % 3) * 0.075, 'lowpass', 0.002); }; // топот лапами, а не басовый «бум»
export const bounce = (v = 0.5) => ready() && tone(240, 110, 0.5 * v, 0.09);
export const gag = () => ready() && tone(190, 120, 0.4, 0.2, 'sawtooth');
export const strain = () => ready() && meow(0.55, 0.7);
export const click = () => ready() && tone(900, 700, 0.15, 0.05, 'square');
export function voice(n) { if (!ready() || !bufs[n]) return; const s = ac.createBufferSource(); s.buffer = bufs[n]; s.connect(out); s.start(); }
export function scream() { if (!ready()) return; meow(1.35, 0.95); meow(0.92, 0.85); meow(1.9, 0.5); hiss(4200, 0.5, 0.5, 0.6); tone(90, 45, 0.9, 0.18); }
export const thud = (v) => ready() && v > 1 && tone(120, 60, Math.min(0.35, v * 0.05), 0.07);
export function buzz() { if (ready()) { hiss(3000, 0.3, 0.25, 0.12); tone(60, 58, 0.2, 0.12, 'square'); } }
