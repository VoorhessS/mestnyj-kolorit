// Расшифровка тренировок секретным кодом
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function openBox(box, code) { // неверный код → ошибка
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(box.salt), iterations: box.iter }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.data))));
}
// строки тактов → удары {t, p} и гитарные ноты {t, d, n, mute, lead}; t в секундах при 100% скорости
const SEMIS = { a: 0, b: 1, c: 3, d: 5, e: 6, f: 7, g: 8, h: 10, i: 12 };
function compile(tr) {
  const step = 60 / tr.bpm / 4, hits = [], gtr = []; let at = 0;
  for (const p of tr.parts) {
    const rows = [...'kshotufcdrxGL'].filter((r) => p[r]), len = Math.max(...rows.map((r) => p[r].length)) * p.n;
    for (const r of rows) for (let i = 0, s = p[r]; i < len; i++) {
      const c = s[i % s.length]; if (c === '.' || c === '-') continue; const t = (at + i) * step;
      if (r !== 'G' && r !== 'L') { hits.push({ t, p: r }); continue; }
      let d = 1; while (i + d < len && s[(i + d) % s.length] === '-') d++;
      gtr.push({ t, d: d * step, n: SEMIS[c.toLowerCase()], mute: r === 'G' && c > 'Z', lead: r === 'L' });
    }
    at += len;
  }
  // крэш заменяет хэт, райд и чайну в тот же момент: третьей руки нет
  const crash = new Set(hits.filter((h) => h.p === 'c').map((h) => h.t)); const out = hits.filter((h) => !('hrx'.includes(h.p) && crash.has(h.t)));
  return { hits: out.sort((a, b) => a.t - b.t), gtr: gtr.sort((a, b) => a.t - b.t), end: at * step };
}
