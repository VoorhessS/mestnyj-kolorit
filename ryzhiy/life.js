// Жизнь кота, пока игрока нет: состояние, случайные события по часам, журнал. Без графики, поэтому легко проверять
export const KEY = 'ryzhiy-v1', MIN = 60000, HOUR = 60 * MIN;
// что кот может натворить. dirty: 1 — «туалетные» дела, после них он прячется
export const MESS = {
  poop: { log: ['навалил мимо лотка', 'сделал дела на ковре. Лоток был рядом'], dirty: 1 },
  puke: { log: ['наблевал. Сделал вид, что это не он', 'вернул завтрак обратно'], dirty: 1 },
  mug: { log: ['уронил кружку. Смотрел ей в глаза', 'проверил, падают ли кружки. Падают'] },
  pot: { log: ['свалил цветок', 'победил цветок в честном бою'] },
  paper: { log: ['размотал туалетную бумагу', 'подрался с туалетной бумагой. Бумага проиграла'] },
};
const CALM = {
  night: ['тыгыдык-тыгыдык-тыгыдык', 'орал в пустой коридор', 'бегал по потолку. Почти', 'смотрел в одну точку. Там никого не было', 'спал у тебя на голове'],
  day: ['спал', 'спал дальше', 'перелёг и опять спал', 'ругался на голубя', 'вылизывался 40 минут', 'точил когти о диван', 'сидел в коробке', 'ждал тебя у двери. Никому не говори'],
};
const pick = (a, r) => a[Math.floor(r() * a.length)];
export const fresh = (name, swear, now) => ({ name, swear, born: now, last: now, next: now + 25 * MIN, full: 25, bowl: 0, litter: 0, love: 60, good: 0, mess: [], log: [{ t: now, s: 'поселился у тебя и сразу сел на самое видное место' }], sofa: 0, scold: 0 });
export function add(s, t, text) { s.log.push({ t, s: text }); if (s.log.length > 60) s.log.splice(0, s.log.length - 60); }
// место для новой лужи: не поверх старых и не под мебелью
const SPOTS = [[0.1, 0.5], [-0.9, 1.5], [0.8, 1.4], [0, -0.35], [-0.4, 2.1], [0.95, 0.75]];
export function makeMess(s, t, type, r = Math.random) {
  if (s.mess.length >= 5 || (['mug', 'pot', 'paper'].includes(type) && s.mess.some((m) => m.k === type))) return null;
  const free = SPOTS.filter(([x, z]) => !s.mess.some((m) => Math.hypot(m.x - x, m.z - z) < 0.5)), [x, z] = pick(free.length ? free : SPOTS, r), m = { k: type, x, z, t, seen: 0 }; s.mess.push(m); add(s, t, pick(MESS[type].log, r)); return m;
}
// куда сходит кот: чистый лоток — туда, грязный — мимо
export function toilet(s, t, r = Math.random) { if (s.litter < 3 && r() > 0.08) { s.litter++; add(s, t, 'сходил в лоток. Полчаса закапывал стену'); return 'litter'; } return makeMess(s, t, 'poop', r) ? 'poop' : null; }
export function eat(s, t) { if (s.bowl <= 0 || s.full > 85) return false; const k = Math.min(s.bowl, 35); s.bowl -= k; s.full = Math.min(100, s.full + k); return true; }
export function tick(s, now, r = Math.random) {
  if (now < s.last) s.last = now; // часы перевели назад
  if (now - s.last > 48 * HOUR) { s.last = now - 48 * HOUR; s.next = s.last; }
  if (s.next > now + 3 * HOUR) s.next = now + 30 * MIN;
  while (s.next <= now) {
    const t = s.next, h = new Date(t).getHours(), night = h < 6 || h >= 23; drain(s, t);
    const bad = Math.max(0.1, 0.3 - s.good * 0.06 + (s.love < 35 ? 0.2 : 0)), x = r(); s.good = Math.max(0, s.good - 0.5);
    if (s.full < 70 && s.bowl > 0) { eat(s, t); add(s, t, 'поел. Сказал, что мало'); if (r() < 0.12) makeMess(s, t + 4 * MIN, 'puke', r); }
    else if (x < 0.2) toilet(s, t, r);
    else if (x < 0.2 + bad) { const k = pick(['mug', 'pot', 'paper', 'puke', 'mug', 'pot', 'paper', 'sofa'], r); if (k === 'sofa') { s.sofa = Math.min(6, s.sofa + 1); add(s, t, 'драл диван. Диван сам виноват'); } else if (!makeMess(s, t, k, r)) add(s, t, 'хотел нашкодить, но уже всё сломано'); }
    else add(s, t, pick(night ? CALM.night : CALM.day, r));
    s.next = t + (35 + r() * 70) * MIN;
  }
  drain(s, now); return s;
}
function drain(s, t) { const h = Math.max(0, (t - s.last) / HOUR); s.full = Math.max(0, s.full - h * 7); if (s.full < 5) s.love = Math.max(10, s.love - h * 1.5); s.last = t; }
export const hiding = (s) => s.mess.some((m) => MESS[m.k].dirty && !m.seen);
