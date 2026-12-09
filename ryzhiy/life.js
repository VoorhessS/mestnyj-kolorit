// Жизнь кота, пока игрока нет: состояние, случайные события по часам, журнал. Без графики, поэтому легко проверять
export const KEY = 'ryzhiy-v1', MIN = 60000, HOUR = 60 * MIN;
// что кот может натворить. dirty: 1 — «туалетные» дела, после них он прячется
export const MESS = {
  poop: { log: ['навалил мимо лотка', 'сделал дела на ковре. Лоток был рядом'], dirty: 1 },
  puke: { log: ['наблевал. Сделал вид, что это не он', 'вернул завтрак обратно'], dirty: 1 },
  mug: { log: ['уронил кружку. Смотрел ей в глаза', 'проверил, падают ли кружки. Падают'] },
  pot: { log: ['свалил цветок', 'победил цветок в честном бою'] },
  cookie: { log: ['залез на стол и погрыз печенье', 'понадкусывал печенье. Каждое'] },
  crumbs: { log: [], small: 1 },
  sock: { log: [], small: 1 },
  paper: { log: ['размотал туалетную бумагу', 'подрался с туалетной бумагой. Бумага проиграла'] },
};
const CALM = {
  night: ['тыгыдык-тыгыдык-тыгыдык', 'орал в пустой коридор', 'бегал по потолку. Почти', 'смотрел в одну точку. Там никого не было', 'охотился на ноги под одеялом', 'спал у тебя на голове'],
  day: ['спал', 'спал дальше', 'перелёг и опять спал', 'ругался на голубя', 'вылизывался 40 минут', 'точил когти о диван', 'сидел в коробке', 'спал под покрывалом. Не трогать', 'смотрел в окно', 'просился на балкон. Через секунду просился обратно', 'развалился посреди комнаты и всех осуждал', 'спал на покрывале среди игрушек', 'следил за птицей. Птица победила', 'ждал тебя у двери. Никому не говори'],
};
const pick = (a, r) => a[Math.floor(r() * a.length)];
export const fresh = (name, swear, now) => ({ name, swear, born: now, last: now, next: now + 25 * MIN, full: 25, bowl: 0, litter: 0, love: 60, good: 0, mess: [], log: [{ t: now, s: 'поселился у тебя и сразу сел на самое видное место' }], sofa: 0, scold: 0 });
export function add(s, t, text, k) { s.log.push(k ? { t, s: text, k } : { t, s: text }); if (s.log.length > 60) s.log.splice(0, s.log.length - 60); }
// место для новой лужи: не поверх старых и не под мебелью
const SPOTS = [[0.1, 0.5], [-0.9, 1.5], [0.8, 1.4], [0, -0.35], [-0.4, 2.1], [-1.4, 0.7]], AWAY = [[8.3, 1.9], [7.4, 0.9], [10.7, 2.2], [-8.0, 1.0], [-9.4, 1.9], [-7.3, 0.0]]; // AWAY — кухня и ванная
export const big = (s) => s.mess.filter((m) => !MESS[m.k].small);
export function makeMess(s, t, type, r = Math.random) {
  if (big(s).length >= 5 || (['mug', 'pot', 'paper', 'cookie'].includes(type) && s.mess.some((m) => m.k === type))) return null;
  const all = ['poop', 'puke'].includes(type) && r() < 0.5 ? AWAY : SPOTS, free = all.filter(([x, z]) => !s.mess.some((m) => Math.hypot(m.x - x, m.z - z) < 0.5)), [x, z] = pick(free.length ? free : all, r), m = { k: type, x, z, t, seen: 0 }; if (type === 'cookie') Object.assign(m, { x: 1.62, z: -1.3, y: 0.75 }); s.mess.push(m); add(s, t, pick(MESS[type].log, r), type); return m;
}
// ест неаккуратно: корм валяется возле миски
export function spill(s, t) { if (!s.mess.some((m) => m.k === 'crumbs')) s.mess.push({ k: 'crumbs', x: 9.82, z: 1.27, t, seen: 1 }); }
// куда сходит кот: он брезгливый, два раза в лоток, потом мимо
export function toilet(s, t, r = Math.random) { if (s.litter < 2 && r() > 0.08) { s.litter++; add(s, t, 'сходил в лоток. Полчаса закапывал стену'); return 'litter'; } return makeMess(s, t, 'poop', r) ? 'poop' : null; }
export function eat(s, t) { if (s.bowl <= 0 || s.full > 85) return false; const k = Math.min(s.bowl, 35); s.bowl -= k; s.full = Math.min(100, s.full + k); return true; }
export function tick(s, now, r = Math.random) {
  if (now < s.last) s.last = now; // часы перевели назад
  if (now - s.last > 48 * HOUR) { s.last = now - 48 * HOUR; s.next = s.last; }
  if (s.next > now + 3 * HOUR) s.next = now + 30 * MIN;
  while (s.next <= now) {
    const t = s.next, h = new Date(t).getHours(), night = h < 6 || h >= 23; drain(s, t);
    const bad = Math.max(0.1, 0.3 - s.good * 0.06 + (s.love < 35 ? 0.2 : 0)), x = r(); s.good = Math.max(0, s.good - 0.5);
    if (s.full < 70 && s.bowl > 0) { eat(s, t); spill(s, t); add(s, t, 'поел. Сказал, что мало'); if (r() < 0.12) makeMess(s, t + 4 * MIN, 'puke', r); }
    else if (x < 0.2) toilet(s, t, r);
    else if (x < 0.2 + bad) { const k = pick(['mug', 'pot', 'paper', 'puke', 'cookie', 'mug', 'cookie', 'paper', 'sofa'], r); if (k === 'sofa') { s.sofa = Math.min(6, s.sofa + 1); add(s, t, 'драл диван. Диван сам виноват', 'sofa'); } else if (!makeMess(s, t, k, r)) add(s, t, 'хотел нашкодить, но уже всё сломано'); }
    else add(s, t, pick(night ? CALM.night : CALM.day, r));
    s.next = t + (35 + r() * 70) * MIN;
  }
  drain(s, now); return s;
}
function drain(s, t) { const h = Math.max(0, (t - s.last) / HOUR); s.full = Math.max(0, s.full - h * 7); if (s.full < 5) s.love = Math.max(10, s.love - h * 1.5); s.last = t; }
export const hiding = (s) => s.mess.some((m) => MESS[m.k].dirty && !m.seen);
