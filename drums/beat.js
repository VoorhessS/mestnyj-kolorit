// Разложить готовую песню на удары. Бочка — толчок в самых низах со щелчком, малый — короткая вспышка шума
// (быстро гаснет), тарелка — шум, который звенит дольше. Это угадывание на слух, а не точная партия барабанщика.
function fftMag(re, im, n) {
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a), h = len >> 1;
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = i; k < i + h; k++) { const xr = re[k + h] * cr - im[k + h] * ci, xi = re[k + h] * ci + im[k + h] * cr; re[k + h] = re[k] - xr; im[k + h] = im[k] - xi; re[k] += xr; im[k] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
}
async function findBeats(buffer, onProgress = () => {}) {
  const sr = buffer.sampleRate / 2, L = buffer.getChannelData(0), R = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : L, N = 512, hop = Math.round(sr * 0.008), dt = hop / sr, len = L.length >> 1, F = Math.max(0, Math.floor((len - N) / hop));
  // полосы: 0 низ бочки, 1 тело малого, 2 щелчок и треск, 3 шум малого и тарелок, 4 самый верх
  const bands = [[40, 110], [170, 300], [2000, 4500], [5000, 8000], [8200, 10600]].map((b) => b.map((f) => Math.max(1, Math.round(f / sr * N)))), E = bands.map(() => new Float32Array(F)), win = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)), re = new Float32Array(N), im = new Float32Array(N);
  for (let f = 0; f < F; f++) {
    for (let i = 0, o = f * hop; i < N; i++) { const q = (o + i) * 2; re[i] = (L[q] + L[q + 1] + R[q] + R[q + 1]) * 0.25 * win[i]; im[i] = 0; }
    fftMag(re, im, N);
    bands.forEach(([a, b], k) => { let s = 0; for (let i = a; i <= b; i++) s += re[i] * re[i] + im[i] * im[i]; E[k][f] = Math.log10(s / (b - a + 1) + 1e-3); });
    if (f % 3000 === 0) { onProgress(f / F); await new Promise((r) => setTimeout(r)); }
  }
  const ms = (x) => Math.round(x / 1000 / dt), mean = (x, a, b) => { let s = 0, n = 0; for (let i = Math.max(0, a); i <= Math.min(F - 1, b); i++) { s += x[i]; n++; } return n ? s / n : 0; };
  const rise = (x, f) => Math.max(0, mean(x, f + 1, f + ms(24)) - mean(x, f - ms(32), f - ms(12)));
  // вспышка: стало громче, а через 130–190 мс снова тихо
  const burst = (x, f) => Math.max(0, mean(x, f + ms(12), f + ms(56)) - Math.max(mean(x, f - ms(48), f - ms(14)), mean(x, f + ms(130), f + ms(190)) - 0.05));
  const series = (fn) => { const o = new Float32Array(F); for (let f = 0; f < F; f++) o[f] = fn(f); return o; };
  const peaks = (x, gapMs) => { const w = ms(36), out = []; for (let f = w; f < F - w; f++) { if (x[f] <= 0.08) continue; let top = true; for (let j = f - w; j <= f + w && top; j++) if (x[j] > x[f] || (x[j] === x[f] && j < f)) top = false; if (top && (!out.length || f - out[out.length - 1].f >= ms(gapMs))) out.push({ f, v: x[f] }); } return out; };
  const top = (list, q) => list.length ? list.map((p) => p.v).sort((a, b) => b - a)[Math.floor(list.length * q)] : 1;
  const all = series((f) => rise(E[0], f) * 0.6 + rise(E[2], f) + rise(E[3], f)), on = peaks(all, 60);
  for (const p of on) { const f = p.f; p.t = (f * hop + N * 0.5) / sr; p.low = rise(E[0], f); p.body = rise(E[1], f); p.click = rise(E[2], f); p.noise = burst(E[3], f); p.air = rise(E[4], f); }
  // «громко» у каждой песни своё: меряем от её же самых сильных ударов
  const ref = (k) => { const v = on.map((p) => p[k]).sort((a, b) => b - a); return Math.max(0.12, v[Math.floor(v.length * 0.08)] || 0); }, rl = ref('low'), rn = ref('noise'), rb = ref('body'), rc = ref('click'), ra = ref('air');
  const kick = [], snare = [], high = [];
  for (const p of on) {
    const snap = p.body > Math.min(0.5, rb * 0.35) && p.noise > Math.min(0.2, rn * 0.4) && p.body > p.low * 1.25; // у малого тело громче низа
    if (snap) snare.push({ t: p.t, v: p.body / rb }); else if (p.low > Math.min(0.45, rl * 0.35) && p.click > Math.min(0.3, rc * 0.3)) kick.push({ t: p.t, v: p.low / rl });
    if (p.air / ra > 0.35) high.push({ t: p.t, v: p.air / ra });
  }
  return { kick, snare, high, dur: buffer.duration, all, dt, t0: N * 0.5 / sr };
}
// готовая партия: найти сдвиг, при котором её удары совпадают со всплесками в файле. ok — песня узнана
function alignChart(b, chart) {
  const hits = chart.hits.filter((h) => 'ksc'.includes(h.p)), step = Math.max(1, Math.round(0.008 / b.dt)), all = []; let best = { v: -1, off: 0 };
  for (let o = -Math.round(4 / b.dt); o <= Math.round(4 / b.dt); o += step) { let s = 0, n = 0; for (const h of hits) { const f = Math.round((h.t - b.t0) / b.dt) + o; if (f > 0 && f < b.all.length - 1) { s += Math.min(1.5, Math.max(b.all[f - 1], b.all[f], b.all[f + 1])); n++; } } const v = n > hits.length * 0.8 ? s / n : 0; all.push(v); if (v > best.v) best = { v, off: o * b.dt }; }
  all.sort((x, y) => x - y); const mid = all[all.length >> 1] || 1; return { off: best.off, ratio: best.v / mid, ok: Math.abs(b.dur - chart.dur) < 5 && best.v / mid > 1.35 };
}
// l — место удара: 0 на доле, 1 на восьмой, 2 мельче. Лишнее для уровня не выкидываем, а помечаем g: такая полоска тусклая и играет сама.
// «Жесть» — бить всё. «Норм» — без мелких бочек. «Легко» — не больше двух ударов сразу, у бочки доли и начало каждой очереди
function thinChart(hits, gap) {
  if (gap < 0.12) return hits; const easy = gap > 0.3, out = hits.map((h) => ({ ...h, g: false })), ks = out.filter((h) => h.p === 'k');
  if (!easy) { for (const h of out) h.g = h.l > 1 && (h.p === 'k' || 'tuf'.includes(h.p)); return out; }
  const took = []; for (const pass of [0, 1]) ks.forEach((h, i) => { if (pass ? h.l === 0 || (i && h.t - ks[i - 1].t < 0.2) : h.l !== 0) return; if (took.some((t) => Math.abs(t - h.t) < 0.24)) h.g = true; else { took.push(h.t); h.ok = true; } }); for (const h of ks) h.g = !h.ok;
  const last = {}; for (const h of out) { if (h.p === 'k') continue; const c = 'hrox'.includes(h.p), k = c ? 'h' : h.p; h.g = (h.p !== 'c' && h.l > (c ? 0 : 1)) || h.t - (last[k] ?? -9) < (k === 's' ? 0.3 : 0.2); if (!h.g) last[k] = h.t; }
  // порядок важности: малый и крэш, томы, бочка, остальные тарелки
  const rank = (h) => 'scd'.includes(h.p) ? 0 : 'tuf'.includes(h.p) ? 1 : h.p === 'k' ? 2 : 3;
  for (let a = 0; a < out.length;) { let z = a; while (z < out.length && out[z].t - out[a].t < 0.03) z++; out.slice(a, z).filter((h) => !h.g).sort((x, y) => rank(x) - rank(y)).slice(2).forEach((h) => { h.g = true; }); a = z; }
  return out;
}
// из ударов собрать дорожку; gap — самый короткий промежуток между ударами (сложность)
function chartFromBeats(b, gap) {
  const out = [], thin = (list, g) => { let last = -9; return list.filter((x) => { if (x.t - last < g) return false; last = x.t; return true; }); }, strong = [...b.high].sort((x, y) => y.v - x.v)[Math.floor(b.high.length * 0.1)]?.v ?? 9;
  for (const x of thin(b.kick, gap)) out.push({ t: x.t, p: 'k' });
  for (const x of thin(b.snare, Math.max(gap, 0.13))) out.push({ t: x.t, p: 's' });
  let lastC = -9; const sn = new Set(b.snare.map((x) => x.t));
  for (const x of thin(b.high, Math.max(gap * 1.5, 0.2))) { const crash = x.v >= strong && x.t - lastC > 1.5 && !sn.has(x.t); if (crash) lastC = x.t; if (crash || gap < 0.25) out.push({ t: x.t, p: crash ? 'c' : 'h' }); }
  return out.filter((n) => n.t > 0.3 && n.t < b.dur - 0.3).sort((a, c) => a.t - c.t);
}
