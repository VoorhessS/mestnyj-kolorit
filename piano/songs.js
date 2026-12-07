// Песни. Каждая нота: имя с октавой и длина в долях («E4:2» — ми, две доли). Без длины = 1 доля.
// «|» — граница такта, она только для проверки и чтобы глазу было удобнее.
// Все мелодии народные или старая классика (авторские права истекли).
const SONGS = [
  { id: 'mary', name: 'Барашек Мэри', pic: '🐑', lvl: 1, bpm: 108, bar: 4, n:
    'E4 D4 C4 D4 | E4 E4 E4:2 | D4 D4 D4:2 | E4 G4 G4:2 | E4 D4 C4 D4 | E4 E4 E4 E4 | D4 D4 E4 D4 | C4:4' },
  { id: 'gusi', name: 'Два весёлых гуся', pic: '🦢', lvl: 1, bpm: 120, bar: 4, n:
    'F4 E4 D4 C4 | G4:2 G4:2 | F4 E4 D4 C4 | G4:2 G4:2 | F4 A4 A4 F4 | E4 G4 G4 E4 | D4 E4 F4 D4 | C4:2 C4:2 | F4 A4 A4 F4 | E4 G4 G4 E4 | D4 E4 F4 D4 | C4:2 C4:2' },
  { id: 'star', name: 'Звёздочка', pic: '⭐', lvl: 1, bpm: 104, bar: 4, n:
    'C4 C4 G4 G4 | A4 A4 G4:2 | F4 F4 E4 E4 | D4 D4 C4:2 | G4 G4 F4 F4 | E4 E4 D4:2 | G4 G4 F4 F4 | E4 E4 D4:2 | C4 C4 G4 G4 | A4 A4 G4:2 | F4 F4 E4 E4 | D4 D4 C4:2' },
  { id: 'chizh', name: 'Чижик-пыжик', pic: '🐤', lvl: 1, bpm: 116, bar: 4, n:
    'E5 C5 E5 C5 | F5 E5 D5:2 | G4 G4 A4 B4 | C5 C5 C5:2 | E5 C5 E5 C5 | F5 E5 D5:2 | G4 G4 A4 B4 | C5 C5 C5:2' },
  { id: 'elka', name: 'В лесу родилась ёлочка', pic: '🎄', lvl: 2, bpm: 126, bar: 4, pick: 1, n:
    'G4 | E5 E5 D5 E5 | C5 G4 G4 G4 | E5 E5 F5 D5 | G5:3 G4 | A4 A4 F5 F5 | E5 D5 C5 G4 | E5 E5 D5 E5 | C5:3 G4 | E5 E5 D5 E5 | C5 G4 G4 G4 | E5 E5 F5 D5 | G5:3 G4 | A4 A4 F5 F5 | E5 D5 C5 G4 | E5 E5 D5 E5 | C5:3' },
  { id: 'jingle', name: 'Джингл белс', pic: '🔔', lvl: 2, bpm: 132, bar: 4, n:
    'E4 E4 E4:2 | E4 E4 E4:2 | E4 G4 C4:1.5 D4:.5 | E4:4 | F4 F4 F4:1.5 F4:.5 | F4 E4 E4 E4:.5 E4:.5 | E4 D4 D4 E4 | D4:2 G4:2 | E4 E4 E4:2 | E4 E4 E4:2 | E4 G4 C4:1.5 D4:.5 | E4:4 | F4 F4 F4:1.5 F4:.5 | F4 E4 E4 E4:.5 E4:.5 | G4 G4 F4 D4 | C4:4' },
  { id: 'oda', name: 'Ода к радости', pic: '☀️', lvl: 2, bpm: 112, bar: 4, n:
    'E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4:1.5 D4:.5 D4:2 | E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4:1.5 C4:.5 C4:2' },
  { id: 'jakob', name: 'Братец Яков', pic: '😴', lvl: 2, bpm: 108, bar: 4, n:
    'C4 D4 E4 C4 | C4 D4 E4 C4 | E4 F4 G4:2 | E4 F4 G4:2 | G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 | G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 | C4 G3 C4:2 | C4 G3 C4:2' },
  { id: 'birthday', name: 'С днём рождения', pic: '🎂', lvl: 2, bpm: 104, bar: 3, pick: 1, n:
    'G4:.5 G4:.5 | A4 G4 C5 | B4:2 G4:.5 G4:.5 | A4 G4 D5 | C5:2 G4:.5 G4:.5 | G5 E5 C5 | B4 A4 F5:.5 F5:.5 | E5 C5 D5 | C5:2' },
  { id: 'xmas', name: 'Весёлого Рождества', pic: '🎅', lvl: 3, bpm: 126, bar: 3, pick: 1, n:
    'G4 | C5 C5:.5 D5:.5 C5:.5 B4:.5 | A4 A4 A4 | D5 D5:.5 E5:.5 D5:.5 C5:.5 | B4 G4 G4 | E5 E5:.5 F5:.5 E5:.5 D5:.5 | C5 A4 G4:.5 G4:.5 | A4 D5 B4 | C5:2' },
  // шестнадцатая Бетховена = 0.5 доли
  { id: 'elise', name: 'К Элизе', pic: '🌹', lvl: 3, bpm: 118, bar: 3, pick: 1, n:
    'E5:.5 D#5:.5 | E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 | A4:1.5 C4:.5 E4:.5 A4:.5 | B4:1.5 E4:.5 G#4:.5 B4:.5 | C5:1.5 E4:.5 E5:.5 D#5:.5 | E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 | A4:1.5 C4:.5 E4:.5 A4:.5 | B4:1.5 E4:.5 C5:.5 B4:.5 | A4:2' },
];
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
