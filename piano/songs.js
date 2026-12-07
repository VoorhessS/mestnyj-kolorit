// Сами песни лежат зашифрованными в songs.enc.json и открываются секретным кодом. Здесь только разбор записи нот.
const SEMI = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
function parseSong(s) {
  let t = 0; const notes = [];
  for (const w of s.n.split(/\s+/)) {
    if (w === '|' || !w) continue;
    const [nm, d] = w.split(':'), m = nm.match(/^([A-G]#?)(\d)$/), dur = d ? Number(d) : 1;
    notes.push({ p: SEMI[m[1]] + 12 * (Number(m[2]) + 1), t, d: dur }); t += dur;
  }
  return { notes, end: t };
}
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function openSongs(box, code) { // неверный код → ошибка расшифровки
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(box.salt), iterations: box.iter }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.data))));
}
