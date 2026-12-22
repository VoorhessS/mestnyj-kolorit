// Сценки: живая картинка + смешная обстановка. draw(g, W, H, s, i, t, cam): s.top/s.bot — где не мешают кнопки, i — номер шутки, t — секунды с её начала, cam — кадр.
const SANS = '-apple-system,system-ui,"Segoe UI",Roboto,sans-serif', MONO = 'ui-monospace,Menlo,Consolas,monospace', SERIF = 'Georgia,"Times New Roman",serif';
const two = x => String(Math.floor(x)).padStart(2, '0');
const font = (g, w, px, f = SANS) => { g.font = `${w} ${px}px ${f}`; };
function lines(g, text, max) { const out = []; let l = ''; for (const w of text.split(' ')) { const n = l ? l + ' ' + w : w; if (l && g.measureText(n).width > max) { out.push(l); l = w; } else l = n; } if (l) out.push(l); return out; }
// текст с переносами; возвращает высоту. align: left | center
function para(g, text, x, y, max, px, w, f, lh = 1.18) { font(g, w, px, f); g.textBaseline = 'top'; const L = lines(g, text, max); L.forEach((l, k) => g.fillText(l, x, y + k * px * lh)); return L.length * px * lh; }
function tall(g, text, max, px, w, f, lh = 1.18) { font(g, w, px, f); return lines(g, text, max).length * px * lh; }
function box(g, x, y, w, h, r, c) { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
function hole(g, cam, x, y, w, h) { const a = w / h, sw = Math.min(cam.width, cam.height * a), sh = sw / a; g.drawImage(cam, (cam.width - sw) / 2, (cam.height - sh) * .42, sw, sh, x, y, w, h); }
const pick = (a, i) => a[((i % a.length) + a.length) % a.length];

const NEWS = ['Местный житель сел на минутку. Прошло четыре часа', 'Учёные выяснили: этот человек опять ничего не понял', 'Мужчина открыл холодильник в пятый раз. Еда не появилась', 'Очевидцы: «Он просто стоял и смотрел»', 'Человек лёг пораньше и уснул в три часа ночи', 'Герой дня донёс все пакеты за один раз', 'Сенсация! Найден тот, кто съел последний пельмень', 'Эксперты спорят: он думает или завис?'];
const TICK = 'Кот отказался комментировать ситуацию   •   Курс пельменя вырос на две сметаны   •   Соседи сверху снова двигают шкаф   •   Погода: выйди и посмотри   •   Понедельник отменить не удалось   •   ';
function news(g, W, H, s, i, t) {
  const u = W / 100, px = u * 5.6, max = W - u * 10, text = pick(NEWS, i), h = tall(g, text, max, px, 800) + u * 6, y = s.bot - h - u * 9, x0 = -W * Math.pow(Math.max(0, 1 - t * 2.4), 3);
  g.save(); g.translate(x0, 0); g.fillStyle = '#d01420'; g.fillRect(0, y - u * 9, u * 38, u * 9.2); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; font(g, 900, u * 6); g.fillText('СРОЧНО', u * 5, y - u * 4.2);
  g.fillStyle = 'rgba(255,255,255,.96)'; g.fillRect(0, y, W, h); g.fillStyle = '#0c1c44'; para(g, text, u * 5, y + u * 3, max, px, 800); g.restore();
  g.fillStyle = '#0c1c44'; g.fillRect(0, y + h, W, Math.max(u * 9, H - y - h > u * 14 ? u * 9 : H - y - h)); g.fillStyle = '#ffd84a'; font(g, 600, u * 4.2); g.textBaseline = 'middle'; const w = g.measureText(TICK).width, o = (t * u * 16) % w; g.fillText(TICK, -o, y + h + u * 4.6); g.fillText(TICK, w - o, y + h + u * 4.6);
  box(g, u * 5, s.top + u * 3, u * 41, u * 8, u * 1.5, '#d01420'); g.fillStyle = Math.sin(t * 5) > -.3 ? '#fff' : '#fff5'; g.beginPath(); g.arc(u * 9.5, s.top + u * 7, u * 1.5, 0, 7); g.fill(); g.fillStyle = '#fff'; font(g, 800, u * 4); g.fillText('ПРЯМОЙ ЭФИР', u * 13, s.top + u * 7.2);
}

const CALLS = [['Мама', '👩', ['Ты почему такой бледный?', 'Ты кушал?', 'А шапка где?', 'Я же вижу, что не кушал', 'Повернись, что это сзади за бардак?', 'Бабушка передаёт привет. И котлеты']],
  ['Начальник', '👔', ['Есть минутка?', 'Это на пять минут, не больше', 'Почему ты в пижаме?', 'Срочно, но не горит. Хотя горит', 'Отпуск? Какой отпуск?', 'Сделай как в прошлый раз, но по-другому']],
  ['Кот', '🐈', ['Ты где?', 'Миска наполовину пустая', 'То есть я умираю', 'Я тут кое-что уронил', 'Оно само', 'Купи корм. Не тот. Другой']],
  ['Будильник', '⏰', ['Вставай', 'Ты нажал «ещё 5 минут» девять раз', 'Я не сержусь', 'Просто ты уже опоздал', 'Ладно, спи', 'ШУЧУ! ВСТАВАЙ!']]];
function call(g, W, H, s, i, t) {
  const u = W / 100, [who, em, msg] = pick(CALLS, i); let q = g.createLinearGradient(0, 0, 0, s.top + u * 36); q.addColorStop(0, 'rgba(0,0,0,.72)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, W, s.top + u * 36);
  g.fillStyle = '#ffffff30'; g.beginPath(); g.arc(u * 15, s.top + u * 12, u * 9, 0, 7); g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; font(g, 400, u * 10); g.fillText(em, u * 15, s.top + u * 12.8);
  g.textAlign = 'left'; font(g, 700, u * 8); g.fillText(who, u * 28, s.top + u * 9); font(g, 400, u * 4.4); g.fillStyle = '#ffffffcc'; g.fillText(`видеозвонок · ${two(t / 60)}:${two(t % 60)}`, u * 28, s.top + u * 16.5);
  const px = u * 5, max = W * .66; let y = s.bot - u * 4; const N = s.bot - s.top < W * 1.2 ? 3 : 4, n = Math.min(msg.length, Math.floor(t / 1.5) + 1);
  for (let k = n - 1; k >= Math.max(0, n - N); k--) { const age = t - k * 1.5, z = Math.min(1, age * 5), h = tall(g, msg[k], max, px, 500) + u * 5; font(g, 500, px); const w = Math.max(...lines(g, msg[k], max).map(l => g.measureText(l).width)) + u * 8;
    y -= h * z; g.save(); g.translate(u * 5, y); g.scale(z, z); g.globalAlpha = k === n - N && n > N ? .55 : 1; box(g, 0, 0, w, h, u * 4.5, '#fff'); g.fillStyle = '#15171c'; para(g, msg[k], u * 4, u * 2.7, max, px, 500); g.restore(); y -= u * 2; }
}

const ROBO = [['ЧЕЛОВЕК ОБЫКНОВЕННЫЙ', [['ПОЛЬЗА', 2], ['ЛЕНЬ', 97], ['ХОЧЕТ ЕСТЬ', 99]], 'НЕ ОПАСЕН. САМ УСТАНЕТ'], ['ДОМАШНИЙ ЧЕЛОВЕК', [['ЗАРЯД', 4], ['ВЫСПАЛСЯ', 0], ['ДЕЛАЕТ ВИД', 100]], 'ПОСТАВИТЬ НА ЗАРЯДКУ'],
  ['МЕШОК С ПЕЛЬМЕНЯМИ', [['ТЕСТО', 60], ['НАЧИНКА', 39], ['МОЗГ', 1]], 'ДОБАВИТЬ СМЕТАНУ'], ['ГЕНИЙ (НЕПРИЗНАННЫЙ)', [['ИДЕИ', 100], ['СДЕЛАНО', 3], ['ЗАВТРА ТОЧНО', 98]], 'ВЕРИТЬ НА СЛОВО НЕЛЬЗЯ'], ['КОТ В ТЕЛЕ ЧЕЛОВЕКА', [['СПИТ', 85], ['ЕСТ', 14], ['РАБОТАЕТ', 1]], 'ПОЧЕСАТЬ ЗА УХОМ']];
function robo(g, W, H, s, i, t) {
  const u = W / 100, [who, rows, end] = pick(ROBO, i), mid = (s.top + s.bot) / 2 - u * 10, b = Math.min(u * 37, (s.bot - s.top) / 2 - u * 26) * (1.06 - Math.min(1, t * 1.5) * .06 + Math.sin(t * 3) * .02), a = Math.max(b * .82, u * 26); g.strokeStyle = '#fff'; g.lineWidth = u * .8;
  for (const x of [-1, 1]) for (const y of [-1, 1]) { g.beginPath(); g.moveTo(W / 2 + x * a, mid + y * (b - u * 9)); g.lineTo(W / 2 + x * a, mid + y * b); g.lineTo(W / 2 + x * (a - u * 9), mid + y * b); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(W / 2 - a, mid + Math.sin(t * 1.7) * b, a * 2, u * .5); g.shadowColor = '#000'; g.shadowBlur = u; g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'top'; font(g, 700, u * 4.4, MONO);
  const type = (x, d) => x.slice(0, Math.max(0, Math.floor((t - d) * 26))); g.fillText(type('ОБЪЕКТ ОБНАРУЖЕН', 0), u * 5, s.top + u * 3); g.fillText(type(who, .6), u * 5, s.top + u * 9);
  let y = s.bot - u * 33; rows.forEach(([n, v], k) => { const p = Math.min(1, Math.max(0, (t - 1.3 - k * .5) * 1.6)); if (!p) return; g.fillText(n, u * 5, y); g.strokeStyle = '#fff'; g.lineWidth = u * .4; g.strokeRect(u * 48, y, u * 30, u * 4.4); g.fillRect(u * 48, y, u * 30 * v / 100 * p, u * 4.4); g.fillText(Math.round(v * p) + '%', u * 81, y); y += u * 7; });
  if (t > 3.2) { g.shadowBlur = 0; const f = Math.floor(t * 3) % 2; box(g, u * 4, s.bot - u * 11, W - u * 8, u * 9, 0, f ? '#fff' : '#ffffffdd'); g.fillStyle = '#b00010'; g.textAlign = 'center'; g.textBaseline = 'middle'; font(g, 800, Math.min(u * 5, u * 148 / end.length), MONO); g.fillText(end, W / 2, s.bot - u * 6.3); } g.shadowBlur = 0;
}

const WILD = [['Диванус обыкновенный', 'Перед нами взрослая особь. Она не двигается уже шесть часов, но это нормально'], ['Холодильникус ночной', 'Тише! Он выходит на охоту после полуночи и питается холодными котлетами'], ['Телефониус прямоходящий', 'Удивительно! Особь ходит, ест и спит, не отрывая взгляд от экрана'], ['Понедельникус хмурый', 'До первого кофе приближаться к нему смертельно опасно'], ['Завтракус пропускающий', 'Он уверяет стаю, что начнёт новую жизнь. Стая не верит'], ['Пледокутус домашний', 'С наступлением холодов заворачивается в кокон и не выходит до весны']];
function wild(g, W, H, s, i, t) {
  const u = W / 100, [name, text] = pick(WILD, i); let q = g.createLinearGradient(0, s.bot - u * 45, 0, s.bot); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.75)'); g.fillStyle = q; g.fillRect(0, s.bot - u * 45, W, H);
  g.globalAlpha = Math.min(1, t * 1.5); g.textAlign = 'left'; g.fillStyle = '#ffd84a'; g.fillRect(u * 5, s.top + u * 4, u * 6, u * 8); g.fillStyle = '#fff'; g.shadowColor = '#000a'; g.shadowBlur = u; g.textBaseline = 'middle'; font(g, 800, u * 5); g.fillText('ДИКАЯ ПРИРОДА', u * 14, s.top + u * 8.3);
  const shown = text.split(' ').slice(0, Math.ceil(Math.max(0, t - .8) * 3.2)).join(' '), px = u * 5.2, h = tall(g, text, W * .88, px, 500, SANS, 1.25), y = s.bot - h - u * 4; g.fillStyle = '#ffd84a'; font(g, 'italic 700', u * 6.6, SERIF); font(g, 'italic 700', Math.min(u * 6.6, u * 6.6 * u * 88 / g.measureText(name).width), SERIF); g.fillText(name, u * 6, y - u * 7); g.fillStyle = '#fff'; if (shown) para(g, shown, u * 6, y, W * .88, px, 500, SANS, 1.25); g.shadowBlur = 0; g.globalAlpha = 1;
}

const SHOP = [['ПОДОЗРЕВАЕМЫЙ № 1', 'В пятый раз подходит за бесплатным сыром'], ['ВНИМАНИЕ, ОХРАНА', 'Открыл пачку, понюхал и поставил обратно'], ['ОПАСНЫЙ ПОКУПАТЕЛЬ', 'Зашёл за хлебом. Берёт третью тележку'], ['КАССА № 4', 'Сказал «пакет не нужен». Пакет нужен'], ['ОБЪЕКТ ПОТЕРЯЛСЯ', 'Двадцать минут выбирает йогурт'], ['НАРУШЕНИЕ', 'Потрогал все батоны. Взял первый']];
function shop(g, W, H, s, i, t) {
  const u = W / 100, [who, text] = pick(SHOP, i), d = new Date(), mid = (s.top + s.bot) / 2 + u, b = Math.min(u * 38, (s.bot - s.top) / 2 - u * 23), a = Math.max(b * .82, u * 27), jx = Math.sin(t * 1.3) * u, jy = Math.cos(t * 1.7) * u; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillStyle = '#fff'; font(g, 700, u * 4.2, MONO);
  g.fillText('КАМЕРА 03  КОЛБАСА', u * 5, s.top + u * 3); g.fillText(`${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`, u * 5, s.top + u * 8.5);
  g.strokeStyle = '#ff2b2b'; g.lineWidth = u * .9; g.strokeRect(W / 2 - a + jx, mid - b + jy, a * 2, b * 2); font(g, 800, u * 4.2, MONO); const w = g.measureText(who).width + u * 4; g.fillStyle = '#ff2b2b'; g.fillRect(W / 2 - a + jx - u * .45, mid - b + jy - u * 7, w, u * 7); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(who, W / 2 - a + jx + u * 1.6, mid - b + jy - u * 3.3);
  const h = tall(g, text, W - u * 16, u * 5, 700, MONO) + u * 5; g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(u * 4, s.bot - h - u * 3, W - u * 8, h); g.fillStyle = '#ffe14d'; para(g, text.slice(0, Math.floor(t * 24)), u * 8, s.bot - h - u * .4, W - u * 16, u * 5, 700, MONO);
}

const FIGHT = ['ПОНЕДЕЛЬНИК', 'БУДИЛЬНИК', 'ДИЕТА', 'СОСЕД С ДРЕЛЬЮ', 'КВИТАНЦИЯ', 'ЛЕНЬ', 'НОЧНОЙ ХОЛОДИЛЬНИК'], HIT = ['БАЦ!', 'ХДЫЩ!', 'ОЙ!', 'БУМ!', 'АЙ!'];
function fight(g, W, H, s, i, t) {
  const u = W / 100, foe = pick(FIGHT, i), hit = Math.min(5, Math.floor((t - 1) / .9)), hp = Math.max(0, 1 - Math.max(0, hit) * .2), y = s.top + u * 5; g.textBaseline = 'middle';
  for (const d of [0, 1]) { const x = d ? u * 55 : u * 5, k = d ? .98 : hp; g.fillStyle = '#fff'; g.fillRect(x - u * .8, y - u * .8, u * 41.6, u * 6.6); g.fillStyle = '#7a0d12'; g.fillRect(x, y, u * 40, u * 5); g.fillStyle = k > .45 ? '#3ddc4a' : '#ffcf1f'; const w = u * 40 * k; g.fillRect(d ? x : x + u * 40 - w, y, w, u * 5); }
  const lab = (x, yy, text, px, al, c = '#fff') => { font(g, 900, px, MONO); g.textAlign = al; g.lineJoin = 'round'; g.lineWidth = px * .28; g.strokeStyle = '#000'; g.strokeText(text, x, yy); g.fillStyle = c; g.fillText(text, x, yy); };
  lab(u * 5, y + u * 11, 'ТЫ', u * 6, 'left'); lab(u * 95, y + u * 11, foe, Math.min(u * 6, u * 78 / foe.length), 'right'); const mid = (s.top + s.bot) / 2;
  if (t < 1) lab(W / 2, mid, 'БОЙ!', u * (18 + 8 * (1 - t)), 'center', '#ffe14d'); else if (hit < 5) { const a = (t - 1) % .9; if (a < .5 && t > 1) { g.save(); g.translate(W * (.5 + .26 * Math.sin(hit * 2.4 + 1)), mid + u * 24 * Math.cos(hit * 1.9)); g.rotate(Math.sin(hit * 3) * .25); g.scale(1.25 - a * .5, 1.25 - a * .5); g.fillStyle = '#ffe14d'; g.strokeStyle = '#d01420'; g.lineWidth = u * 1.4; g.beginPath(); for (let k = 0; k < 24; k++) { const r = u * (k % 2 ? 14 : 22), an = k / 24 * 6.283; g.lineTo(Math.cos(an) * r * 1.15, Math.sin(an) * r * .8); } g.closePath(); g.fill(); g.stroke(); lab(0, 0, pick(HIT, hit + i), u * 9, 'center'); g.restore(); } }
  else { lab(W / 2, s.bot - u * 23, 'ПОБЕДИТЕЛЬ:', u * 7, 'center'); lab(W / 2, s.bot - u * 12, foe, Math.min(u * 11, u * 145 / foe.length), 'center', '#ff4b4b'); }
}

const AD = [['Отдам в добрые руки', 'Даром', 'Ест всё. Ночью ходит на кухню. К лотку приучен'], ['Человек, б/у', '300 руб., торг', 'Состояние нормальное, но спина скрипит. Коробка утеряна'], ['Меняю на пиццу', '1 пицца', 'Можно без ананасов. Самовывоз. Обратно не возьму'], ['Муж на час', '50 руб. за час', 'Полежит на вашем диване. Полку не прибьёт'], ['Сторож холодильника', 'За еду', 'Опыт большой. Еда пропадает, но никто ничего не видел'], ['Новогоднее чудо', 'Бесценно', 'Салат режет, гирлянду распутает к марту']];
function ad(g, W, H, s, i, t, cam) {
  const u = W / 100, [title, price, text] = pick(AD, i); const th = tall(g, title, u * 82, u * 7, 700) + tall(g, text, u * 82, u * 4.8, 400, SANS, 1.3) + u * 36, ph = Math.min(u * 100, s.bot - s.top - th - u * 5), x = u * 4, w = u * 92, y = Math.max(s.top + u * 2, (s.top + s.bot - th - ph) / 2);
  g.shadowColor = '#0003'; g.shadowBlur = u * 3; box(g, x, y, w, ph + th, u * 5, '#fff'); g.shadowBlur = 0; g.save(); g.beginPath(); g.roundRect(x, y, w, ph + u * 5, u * 5); g.clip(); hole(g, cam, x, y, w, ph); g.restore(); g.fillStyle = '#fff'; g.fillRect(x, y + ph, w, u * 5);
  box(g, x + u * 3, y + u * 3, u * 25, u * 7, u * 3.5, '#ff3b30'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; font(g, 700, u * 3.9); g.fillText('Срочно!', x + u * 15.5, y + u * 6.7);
  let q = y + ph + u * 4; g.textAlign = 'left'; g.fillStyle = '#15171c'; q += para(g, title, x + u * 5, q, u * 82, u * 7, 700) + u; g.fillStyle = '#0a8f3c'; q += para(g, price, x + u * 5, q, u * 82, u * 6.4, 800) + u * 1.5; g.fillStyle = '#4a4f59'; q += para(g, text, x + u * 5, q, u * 82, u * 4.8, 400, SANS, 1.3) + u * 2.5;
  box(g, x + u * 5, q, u * 82, u * 11, u * 3, '#1677ff'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; font(g, 700, u * 5); g.fillText(Math.floor(t / 2) % 2 ? 'Просмотров: 1 (это мама)' : 'Забрать себе', W / 2, q + u * 5.8);
}

const WANT = [['Съел чужой йогурт из общего холодильника', '2 пельменя'], ['Сказал «уже выхожу», лёжа в ванне', 'полбутерброда'], ['Не вернул контейнер из-под котлет', 'новый контейнер'], ['Прочитал сообщение и не ответил', 'голосовое на 8 минут'], ['Поставил в холодильник пустую кастрюлю', 'полная кастрюля'], ['Доел салат до боя курантов', 'мандарин']];
function wanted(g, W, H, s, i, t, cam) {
  const u = W / 100, [why, prize] = pick(WANT, i);   const th = tall(g, why, u * 74, u * 5.8, 700, SERIF) + u * 45, ph = Math.min(u * 84, s.bot - s.top - th - u * 6), y = Math.max(s.top + u * 2, (s.top + s.bot - th - ph) / 2), x = u * 7, w = u * 86, pw = Math.min(u * 74, ph * 1.05);
  g.save(); g.translate(W / 2, y); g.rotate(-.012); g.translate(-W / 2, -y); g.shadowColor = '#000a'; g.shadowBlur = u * 4; g.fillStyle = '#ead5a4'; g.fillRect(x, y, w, ph + th); g.shadowBlur = 0; const q = g.createRadialGradient(W / 2, y + (ph + th) / 2, u * 30, W / 2, y + (ph + th) / 2, u * 85); q.addColorStop(0, 'rgba(120,75,20,0)'); q.addColorStop(1, 'rgba(120,75,20,.5)'); g.fillStyle = q; g.fillRect(x, y, w, ph + th);
  g.fillStyle = '#7d5a33'; for (const cx of [x + u * 4, x + w - u * 4]) { g.beginPath(); g.arc(cx, y + u * 4, u * 1.3, 0, 7); g.fill(); } g.fillStyle = '#3a220f'; g.textAlign = 'center'; g.textBaseline = 'middle'; font(g, 900, u * 9, SERIF); font(g, 900, Math.min(u * 9, u * 9 * u * 76 / g.measureText('РАЗЫСКИВАЕТСЯ').width), SERIF); g.fillText('РАЗЫСКИВАЕТСЯ', W / 2, y + u * 11.5);
  hole(g, cam, W / 2 - pw / 2, y + u * 19, pw, ph); g.strokeStyle = '#3a220f'; g.lineWidth = u * .9; g.strokeRect(W / 2 - pw / 2, y + u * 19, pw, ph); let z = y + u * 22.5 + ph; g.fillStyle = '#3a220f'; z += para(g, why, W / 2, z, u * 74, u * 5.8, 700, SERIF) + u * 2;
  z += para(g, 'НАГРАДА', W / 2, z, u * 74, u * 4.6, 700, SERIF) + u * .5; g.fillStyle = '#9c1c14'; font(g, 900, u * 8, SERIF); const pz = Math.min(u * 8, u * 8 * u * 76 / g.measureText(prize).width); para(g, prize, W / 2, z, W, pz, 900, SERIF); g.restore();
}

const ART = [['«Утро понедельника»', 'Холст, масло, недосып'], ['«Кто взял мою зарядку?»', 'Бумага, гнев, акварель'], ['«Ожидание курьера»', 'Масло, голод, 40 минут'], ['«Я на диете»', 'Холст, масло, крошки'], ['«Мужчина или женщина, вспоминающие пароль»', 'Доска, слёзы'], ['«Ещё одну серию — и спать»', 'Масло, три часа ночи']];
function art(g, W, H, s, i, t, cam) {
  const u = W / 100, [name, how] = pick(ART, i); let q;
  const nh = tall(g, name, u * 58, u * 4.9, 700, SERIF) + u * 22, room = s.bot - s.top - nh - u * 12, w = Math.min(u * 74, room * .82), h = Math.min(w * 1.22, room - u * 18), x = (W - w) / 2, y = s.top + u * 12 + Math.max(0, (room - h - u * 18) / 2);
  g.shadowColor = '#000b'; g.shadowBlur = u * 6; g.shadowOffsetY = u * 2; q = g.createLinearGradient(x, y, x + w, y + h); for (const [o, c] of [[0, '#f7dc8b'], [.25, '#a8741f'], [.5, '#f3d277'], [.75, '#8f5f15'], [1, '#e8c15c']]) q.addColorStop(o, c); g.fillStyle = q; g.fillRect(x - u * 8, y - u * 8, w + u * 16, h + u * 16); g.shadowBlur = 0; g.shadowOffsetY = 0;
  g.strokeStyle = '#6b440d'; g.lineWidth = u * .6; g.strokeRect(x - u * 5.6, y - u * 5.6, w + u * 11.2, h + u * 11.2); g.strokeStyle = '#fff0b4'; g.strokeRect(x - u * 2.2, y - u * 2.2, w + u * 4.4, h + u * 4.4); hole(g, cam, x, y, w, h); g.strokeStyle = '#4b2f08'; g.lineWidth = u; g.strokeRect(x, y, w, h);
  const py = y + h + u * 13; box(g, u * 16, py, u * 68, nh - u * 1, u * .8, '#f6f1e4'); g.textAlign = 'center'; g.fillStyle = '#2a2118'; let z = py + u * 3; z += para(g, 'Неизвестный мастер', W / 2, z, u * 60, u * 3.8, 400, SERIF) + u; z += para(g, name, W / 2, z, u * 58, u * 4.9, 700, SERIF) + u; g.fillStyle = '#6b5d49'; para(g, how, W / 2, z, u * 62, u * 3.8, 'italic 400', SERIF);
}

const DEMO = [['ПЛАН', 'Был. Но потом я прилёг'], ['УВЕРЕННОСТЬ', 'Это когда идёшь не туда, но быстро'], ['ОПЫТ', 'Теперь я знаю, как не надо. Подробно'], ['СПОРТ', 'Я однажды видел его по телевизору'], ['ВЗРОСЛАЯ ЖИЗНЬ', 'Обрадовался новой губке для посуды'], ['КРАСОТА', 'Требует жертв. Жертвы уже напуганы'], ['СИЛА ВОЛИ', 'Съел только половину торта. Первую']];
function demo(g, W, H, s, i, t, cam) {
  const u = W / 100, [a, b] = pick(DEMO, i); const th = tall(g, b, u * 80, u * 5.2, 400, SERIF) + u * 22, ph = Math.min(u * 96, s.bot - s.top - th - u * 8), y = s.top + Math.max(u * 5, (s.bot - s.top - th - ph) / 2); g.strokeStyle = '#fff'; g.lineWidth = u * .6; g.strokeRect(u * 8, y - u * 1.6, u * 84, ph + u * 3.2); hole(g, cam, u * 9.6, y, u * 80.8, ph);
  g.fillStyle = '#fff'; g.textAlign = 'center'; font(g, 400, u * 11, SERIF); const px = Math.min(u * 11, u * 11 * u * 86 / g.measureText(a).width); para(g, a, W / 2, y + ph + u * 6, W, px, 400, SERIF); para(g, b, W / 2, y + ph + u * 19, u * 80, u * 5.2, 400, SERIF);
}

// фоны карточек: рисуются на весь экран, сама карточка ужимается под свободное место
const flat = c => (g, W, H) => { g.fillStyle = c; g.fillRect(0, 0, W, H); };
const wood = (g, W, H) => { flat('#5b3d22')(g, W, H); g.fillStyle = 'rgba(0,0,0,.16)'; for (let k = 0; k < 7; k++) g.fillRect(0, H * k / 7, W, W * .007); };
const wall = (g, W, H) => { const q = g.createRadialGradient(W / 2, 0, W * .1, W / 2, W * .6, W * 1.3); q.addColorStop(0, '#7c2f35'); q.addColorStop(1, '#2c0f14'); g.fillStyle = q; g.fillRect(0, 0, W, H); };
export function play(e, g, W, H, s, i, t, cam) {
  if (!e.bg) return e.draw(g, W, H, s, i, t, cam); const k = Math.min(1, (s.bot - s.top) / (W * 1.4)); e.bg(g, W, H); g.translate(W * (1 - k) / 2, 0); g.scale(k, k); e.draw(g, W, H / k, { top: s.top / k, bot: s.bot / k }, i, t, cam);
}

export const JOKES = [
  { id: 'news', name: 'Срочно!', icon: '📺', fx: 'none', draw: news }, { id: 'call', name: 'Звонок', icon: '📞', fx: 'none', draw: call }, { id: 'robo', name: 'Робот', icon: '🤖', fx: 'robo', draw: robo },
  { id: 'wild', name: 'Дикая природа', icon: '🦁', fx: 'none', draw: wild }, { id: 'ad', name: 'Объявление', icon: '🏷️', fx: 'none', bg: flat('#e4e7ec'), draw: ad }, { id: 'fight', name: 'Бой', icon: '🥊', fx: 'dendy', draw: fight },
  { id: 'wanted', name: 'Розыск', icon: '🤠', fx: 'sepia', bg: wood, draw: wanted }, { id: 'shop', name: 'Магазин', icon: '📹', fx: 'cctv', draw: shop }, { id: 'art', name: 'Шедевр', icon: '🖼️', fx: 'oil', bg: wall, draw: art }, { id: 'demo', name: 'Мудрость', icon: '🧠', fx: 'none', bg: flat('#000'), draw: demo } ];
