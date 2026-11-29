// «Твоё тело» на papercraft: интерфейс поверх плаката (body-scene.js). Обложка → разворот → хвостик органа →
// факты с озвучкой → тест и супер-факт; игра пока есть у сердца («Качай кровь» прямо на плакате), остальные добавим по одной.
const $ = (id) => document.getElementById(id);
const VERSION = '1.0';

// ---------- сохранение ----------
const KEY = 'paperbody-v1';
const save = Object.assign({ seen: {}, quiz: {}, sup: {}, game: {} }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };

// ---------- звук ----------
let ac = null, bus = null;
function audio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); bus = ac.createGain(); bus.gain.value = 0.7; bus.connect(ac.destination); } catch (e) {} } if (ac && ac.state !== 'running') ac.resume().catch(() => {}); }
function tone(f, d, type = 'triangle', v = 0.12, slide = 0, delay = 0) {
  if (!ac) return; const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(bus); o.start(t); o.stop(t + d + 0.02);
}
function swish(d = 0.35, v = 0.2, f0 = 1800) {
  if (!ac) return; const t = ac.currentTime, n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), dd = b.getChannelData(0);
  for (let i = 0; i < n; i++) dd[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f0 * 0.4, t + d); f.Q.value = 0.8; g.gain.value = v;
  s.buffer = b; s.connect(f).connect(g).connect(bus); s.start(t);
}
const sfx = {
  pop: () => { tone(420, 0.09, 'triangle', 0.1, 260); swish(0.12, 0.12, 2600); },
  ok: () => { tone(660, 0.1); tone(990, 0.14, 'triangle', 0.1, 0, 0.07); },
  bad: () => tone(200, 0.25, 'square', 0.05, -80),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.1, 0, i * 0.1)),
  lub: () => tone(70, 0.16, 'sine', 0.38, -25),
  dub: () => tone(58, 0.13, 'sine', 0.26, -15),
};
const vib = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

// ---------- озвучка: файлы «Бумажного тела» (../telo/vo) ----------
const norm = (t) => t.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const vhash = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const VO = new URLSearchParams(location.search).get('vo') || '../telo/vo';
const LOCAL = new Set(['10mbfwj', '1e5jdq4', 'uo6w60']);   // фразы плаката, озвученные здесь (vo/)
const VOICE = 'eugene';   // друг выбрал Евгения; выбора голоса нет
let voAudio = null, voEl = null;
function speak(text, el = null) {
  hush(); const t = norm(text); if (!t) return;
  voEl = el; if (el) el.classList.add('speaking');
  const h = vhash(t), a = new Audio(LOCAL.has(h) ? `vo/${VOICE}/${h}.mp3` : `${VO}/${VOICE}/${h}.mp3?v=5`); voAudio = a;
  const done = () => { if (voEl === el && el) el.classList.remove('speaking'); };
  a.onended = done; a.onerror = () => { if (voAudio === a) { try { const u = new SpeechSynthesisUtterance(t); u.lang = 'ru-RU'; u.onend = done; speechSynthesis.speak(u); } catch (e) { done(); } } };
  a.play().catch(() => done());
}
function hush() { if (voAudio) { voAudio.pause(); voAudio = null; } if (voEl) voEl.classList.remove('speaking'); voEl = null; try { speechSynthesis.cancel(); } catch (e) {} }

// ---------- бумага для листов ----------
function paperBg(col = '#fbf1dc', seed = 3) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = col; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 50; i++) { const x = r() * 256, y = r() * 256, rr = 10 + r() * 40, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, r() < 0.5 ? 'rgba(255,250,238,.18)' : 'rgba(205,176,134,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  for (let i = 0; i < 140; i++) { const x = r() * 256, y = r() * 256, l = 2 + r() * 7, a = r() * 6.28; g.strokeStyle = r() < 0.55 ? `rgba(255,251,242,${0.25 + r() * 0.3})` : `rgba(170,138,96,${0.1 + r() * 0.16})`; g.lineWidth = 0.4 + r() * 0.5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l / 2 + r() * 2, y + Math.sin(a) * l / 2 + r() * 2, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(120,88,56,${0.05 + r() * 0.12})`; g.fillRect(r() * 256, r() * 256, 0.8, 0.8); }
  return `url(${c.toDataURL()})`;
}
document.documentElement.style.setProperty('--paper', paperBg());
document.documentElement.style.setProperty('--paper2', paperBg('#f3e2c6', 9));
(function tearEdge() {
  const pts = []; let x = 0; let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  while (x < 100) { pts.push(`${x.toFixed(2)}% ${(r() * 7).toFixed(1)}px`); x += 1.2 + r() * 2.2; }
  pts.push('100% 3px', '100% 100%', '0% 100%');
  $('sheet').style.clipPath = `polygon(${pts.join(',')})`;
})();
const STAR = (on, size = 34) => `<svg width="${size}" height="${size}" viewBox="-20 -20 40 40"><path d="${Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 7.6 : 17, a = -Math.PI / 2 + i * Math.PI / 5; return (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1); }).join('')}Z" fill="${on ? '#f2b632' : 'rgba(120,80,50,.12)'}" stroke="#4a2a1a" stroke-width="2" stroke-linejoin="round"/>${on ? '<path d="M-6 -6 L0 -14 L3 -5 Z" fill="#ffd866"/>' : ''}</svg>`;

// ---------- мир ----------
await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 40)));
const { World } = await import('./body-scene.js?v=1.0');
const { D, IDS } = World;
$('coverMsg').textContent = 'Вырезаем органы…';
const t0load = performance.now();
await World.prebuild((n, N) => { $('coverBar').firstElementChild.style.width = (n / N * 100).toFixed(1) + '%'; $('coverMsg').textContent = `Вырезаем органы… ${Math.round(n / N * 100)}%`; });
window.__loadMs = Math.round(performance.now() - t0load);
$('cover').classList.add('gone'); setTimeout(() => $('cover').remove(), 700);

// ---------- экраны ----------
let mode = 'intro', org = null, fact = 0;
function view(name) {
  document.body.dataset.mode = name;
  for (const el of document.querySelectorAll('.view')) el.classList.toggle('on', el.id === 'v-' + name);
  $('sheet').classList.toggle('mini', name === 'poster');
  $('sheet').classList.remove('in'); void $('sheet').offsetWidth; $('sheet').classList.add('in');
  $('bBack').classList.toggle('hide', !org);
}
const nameH = (id) => `<span class="sw" style="background:${D.ORG[id].col}"></span>${D.ORG[id].name}`;
function showPoster() {
  const had = org; mode = 'poster'; org = null; if (had) { hush(); World.showOrgan(null); } view('poster');
  const done = IDS.filter((id) => (save.seen[id] || 0) >= D.FACTS[id].length).length;
  $('pBar').firstElementChild.style.width = (done / IDS.length * 100).toFixed(1) + '%';
  $('pCount').textContent = `Изучено органов: ${done} из ${IDS.length}`;
}
function openOrgan(id) {
  if (!D.ORG[id]) return;
  org = id; World.showOrgan(id); sfx.pop(); swish(0.3, 0.16);
  setTimeout(() => org === id && showFact(0), 350);
}
function dots() {
  const F = D.FACTS[org], seen = save.seen[org] || 0;
  $('dots').innerHTML = F.map((_, i) => `<i class="${i === fact ? 'on' : i < seen ? 'seen' : ''}" data-i="${i}"></i>`).join('');
  $('dots').querySelectorAll('i').forEach((d) => d.onclick = () => { audio(); showFact(+d.dataset.i); });
}
function showFact(i) {
  const F = D.FACTS[org]; mode = 'fact'; fact = i; save.seen[org] = Math.max(save.seen[org] || 0, i + 1); store();
  view('fact'); dots();
  $('fName').innerHTML = nameH(org);
  $('fNum').textContent = `Факт ${i + 1} из ${F.length}`;
  $('fText').innerHTML = F[i];
  $('fPrev').style.visibility = i ? 'visible' : 'hidden';
  World.setFact(org, i);
  if (i) swish(0.25, 0.12);
  speak(F[i], $('fText'));
}
function showMenu() {
  mode = 'menu'; hush(); view('menu'); World.setFact(org, -1);
  const id = org, q = save.quiz[id] || 0, sup = !!save.sup[id];
  $('mName').innerHTML = nameH(id);
  const hasGame = !!GAMES[id];
  $('mGame').classList.toggle('hide', !hasGame);
  if (hasGame) { $('mGameName').textContent = `Играть: ${D.ORG[id].game}`; $('mGameStars').innerHTML = [0, 1, 2].map((i) => STAR(i < (save.game[id] || 0), 22)).join(''); }
  $('mQuizName').textContent = `Тест: ${D.ORG[id].name}`;
  $('mQuizStars').innerHTML = [0, 1, 2].map((i) => STAR(i < q, 22)).join('');
  $('mSuper').classList.toggle('locked', !sup);
  $('mSuperText').innerHTML = sup ? D.SUPER[id] : 'Пройди тест без ошибок — и откроется супер-факт!';
}
$('bOpen').onclick = () => { audio(); unfold(); };
function unfold() {
  if (!World.folded || World.phase !== 'folded') return;
  World.unfold(); swish(0.5, 0.22, 1400); setTimeout(() => swish(0.5, 0.2, 1200), 1000);
  World.shot('poster', 2.4);
  setTimeout(() => { if (!org && mode === 'intro') showPoster(); }, 1300);
  speak('Это ты! Потяни за хвостик любого органа.');
}
$('fPrev').onclick = () => { audio(); if (fact > 0) showFact(fact - 1); };
$('fNext').onclick = () => { audio(); if (fact < D.FACTS[org].length - 1) showFact(fact + 1); else showMenu(); };
$('fSay').onclick = () => { audio(); speak(D.FACTS[org][fact], $('fText')); };
$('fText').onclick = () => { audio(); speak(D.FACTS[org][fact], $('fText')); };
$('mFacts').onclick = () => { audio(); showFact(0); };
$('mBack').onclick = $('bBack').onclick = () => { audio(); swish(0.3, 0.14); stopGame(); quiz = null; showPoster(); };
function stopGame() { if (game) { game = null; $('tapZone').classList.remove('on'); } }
$('mGame').onclick = () => { audio(); if (GAMES[org]) GAMES[org](); };
$('mQuiz').onclick = () => { audio(); startQuiz(); };
$('mSuper').onclick = () => { audio(); speak(save.sup[org] ? D.SUPER[org] : 'Пройди тест без ошибок — и откроется супер-факт!', save.sup[org] ? $('mSuperText') : null); };

// ---------- пальцем по плакату ----------
let down = null;
const cv = World.H.renderer.domElement;
cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
cv.addEventListener('pointerup', (e) => {
  if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
  if (moved > 12 || dt > 700) return;
  audio();
  const hit = World.pick(e.clientX, e.clientY);
  if (hit === 'cover') unfold();
  else if (hit && hit !== org && World.phase === 'open' && mode !== 'quiz' && mode !== 'res') openOrgan(hit);
});

// ---------- игра «Качай кровь» (сердце): тапай, когда сердечко на ленте дошло до линии; бьётся само сердце на плакате ----------
const GAMES = { heart: () => startGame() };
const tape = $('tape'), tg = tape.getContext('2d');
let game = null;
function startGame() {
  mode = 'game'; hush(); view('game'); World.setFact(org, -1);
  const beats = []; let tt = 2.6; for (let i = 0; i < 18; i++) { beats.push({ t: tt, hit: 0 }); tt += i < 8 ? 0.82 : i < 13 ? 0.7 : 0.6; }
  game = { beats, score: 0, max: beats.length * 2, t: -1, run: false, over: false };
  $('gScore').textContent = '0'; $('gStart').classList.remove('hide'); $('tapZone').classList.add('on');
  sfx.pop();
}
$('gStart').onclick = (e) => { e.stopPropagation(); audio(); hush(); if (!game) return; game.run = true; game.t = 0; game.last = performance.now(); $('gStart').classList.add('hide'); };
function float(s, col) { const el = document.createElement('div'); el.className = 'float'; el.textContent = s; el.style.color = col; $('floats').appendChild(el); setTimeout(() => el.remove(), 900); }
function gameTap() {
  const g = game; if (!g || !g.run || g.over) return;
  let best = null; for (const b of g.beats) if (!b.hit && Math.abs(b.t - g.t) < 0.26 && (!best || Math.abs(b.t - g.t) < Math.abs(best.t - g.t))) best = b;
  if (!best) { float('Рано!', '#a3341f'); sfx.bad(); return; }
  const d = Math.abs(best.t - g.t); best.hit = d < 0.09 ? 2 : d < 0.17 ? 1 : -1;
  if (best.hit > 0) { g.score += best.hit; World.thump('heart', 1); sfx.lub(); setTimeout(() => { World.thump('heart', 0.55); sfx.dub(); }, 220); vib(25); float(best.hit === 2 ? 'Точно!' : 'Хорошо', best.hit === 2 ? '#2d7a44' : '#3d1a14'); }
  else { sfx.bad(); float('Мимо', '#a3341f'); }
}
$('tapZone').addEventListener('pointerdown', (e) => { e.preventDefault(); audio(); gameTap(); });
function gameStep(now) {
  const g = game;
  if (g && g.run && !g.over) {
    const dt = Math.min(0.05, (now - g.last) / 1000); g.last = now; g.t += dt;
    for (const b of g.beats) if (!b.hit && g.t - b.t > 0.26) { b.hit = -1; float('Пропуск', '#a3341f'); }
    $('gScore').textContent = g.score;
    if (g.t > g.beats[g.beats.length - 1].t + 0.8) endGame();
  }
  if (g) drawTape(g);
  requestAnimationFrame(gameStep);
}
requestAnimationFrame(gameStep);
const heartPath = new Path2D('M2 22 C-14 12 -24 -2 -18 -12 C-13 -21 -2 -20 1 -12 C5 -21 18 -21 20 -10 C23 2 14 13 2 22 Z');
function drawTape(g) {
  const dpr = Math.min(2, devicePixelRatio || 1), W = tape.clientWidth, Hh = tape.clientHeight;
  if (!W) return;
  if (tape.width !== Math.round(W * dpr)) { tape.width = Math.round(W * dpr); tape.height = Math.round(Hh * dpr); }
  tg.setTransform(dpr, 0, 0, dpr, 0, 0); tg.clearRect(0, 0, W, Hh);
  const y = Hh / 2, x0 = 6, x1 = W - 6, hx = x0 + (x1 - x0) * 0.25, sp = Math.min(170, W * 0.42), t = Math.max(0, g.t);
  tg.strokeStyle = 'rgba(163,52,31,.16)'; tg.lineWidth = 1; for (let gx = x0; gx < x1; gx += 12) { tg.beginPath(); tg.moveTo(gx, 4); tg.lineTo(gx, Hh - 4); tg.stroke(); }
  tg.strokeStyle = '#a3341f'; tg.lineWidth = 2; tg.beginPath();
  for (let px = x0; px <= x1; px += 2) { const tt = t + (px - hx) / sp; let v = 0; for (const b of g.beats) { const d = tt - b.t; if (d > -0.06 && d < 0.1) v = d < 0 ? -d * 160 : d < 0.04 ? -18 + d * 300 : (d - 0.1) * 50; } px === x0 ? tg.moveTo(px, y + v) : tg.lineTo(px, y + v); }
  tg.stroke();
  for (const b of g.beats) { const bx = hx + (b.t - t) * sp; if (bx < x0 - 20 || bx > x1 + 20) continue; tg.save(); tg.translate(bx, y - 20); tg.scale(0.45, 0.45); tg.globalAlpha = b.hit ? 0.35 : 1; tg.fillStyle = b.hit > 0 ? '#5bbf6a' : b.hit < 0 ? '#9a8f84' : '#c8313d'; tg.fill(heartPath); tg.strokeStyle = '#4a2a1a'; tg.lineWidth = 2.4; tg.stroke(heartPath); tg.restore(); }
  tg.strokeStyle = '#c8313d'; tg.lineWidth = 3; tg.beginPath(); tg.moveTo(hx, 2); tg.lineTo(hx, Hh - 2); tg.stroke();
}
function endGame() {
  const g = game; g.over = true; $('tapZone').classList.remove('on');
  const p = g.score / g.max, stars = p >= 0.8 ? 3 : p >= 0.55 ? 2 : p >= 0.3 ? 1 : 0, best = save.game.heart || 0;
  if (stars > best) { save.game.heart = stars; store(); }
  const hits = g.beats.filter((b) => b.hit > 0).length;
  game = null;
  result(stars >= 3 ? 'Отлично!' : stars === 2 ? 'Хорошо!' : stars === 1 ? 'Неплохо!' : 'Попробуй ещё', stars,
    `Ты сделал <b>${hits}</b> ударов из ${g.beats.length}.<br>Сердце так работает всю жизнь — без перерывов!` + (stars > best && best ? '<br><b>Новый рекорд!</b>' : ''),
    [['Ещё раз', startGame], ['К сердцу', showMenu], ['К плакату', showPoster]]);
  if (stars) sfx.win(); else sfx.bad();
}

// ---------- тест ----------
let quiz = null;
function startQuiz() {
  mode = 'quiz'; hush(); view('quiz'); World.setFact(org, -1);
  const qs = D.ORGQ[org].slice().sort(() => Math.random() - 0.5).map((q) => { const idx = q.o.map((_, i) => i).sort(() => Math.random() - 0.5); return { q: q.q, o: idx.map((i) => q.o[i]), a: idx.indexOf(q.a), why: q.why }; });
  quiz = { id: org, qs, i: 0, ok: 0, sel: -1, shown: false }; showQ(); sfx.pop(); swish(0.4, 0.2);
}
function showQ() {
  const z = quiz, q = z.qs[z.i]; z.sel = -1; z.shown = false;
  $('qNum').textContent = `${D.ORG[z.id].name} · вопрос ${z.i + 1} из ${z.qs.length}`; $('qQ').textContent = q.q;
  $('qOpts').innerHTML = q.o.map((o, i) => `<button class="opt" data-i="${i}">${o}</button>`).join('');
  $('qWhy').classList.add('hide'); $('qGo').textContent = 'Ответить'; $('qGo').disabled = true;
  $('qOpts').querySelectorAll('.opt').forEach((b) => b.onclick = () => { audio(); if (z.shown) { speak(b.textContent, b); return; } z.sel = +b.dataset.i; $('qOpts').querySelectorAll('.opt').forEach((x) => x.classList.toggle('sel', x === b)); $('qGo').disabled = false; speak(b.textContent, b); tone(600, 0.06); });
  setTimeout(() => quiz === z && !z.shown && z.sel < 0 && speak(q.q, $('qQ')), 450);
}
$('qQ').onclick = () => { audio(); if (quiz) speak(quiz.qs[quiz.i].q, $('qQ')); };
$('qGo').onclick = () => {
  const z = quiz; if (!z) return; audio();
  if (!z.shown) {
    if (z.sel < 0) return; const q = z.qs[z.i], good = z.sel === q.a; z.shown = true; if (good) z.ok++;
    $('qOpts').querySelectorAll('.opt').forEach((x) => { const i = +x.dataset.i; x.classList.toggle('good', i === q.a); x.classList.toggle('bad', i === z.sel && !good); });
    $('qWhy').innerHTML = `<b>${good ? 'Верно!' : 'Неверно.'}</b> ${q.why}`; $('qWhy').classList.remove('hide');
    if (good) { sfx.ok(); vib(20); } else { sfx.bad(); vib([40, 30, 40]); }
    speak(q.why, $('qWhy')); $('qGo').textContent = z.i + 1 < z.qs.length ? 'Дальше' : 'Итог'; return;
  }
  if (z.i + 1 < z.qs.length) { z.i++; showQ(); return; }
  const n = z.qs.length, st = z.ok === n ? 3 : z.ok >= n - 1 ? 2 : z.ok >= n - 2 ? 1 : 0, fresh = st === 3 && !save.sup[z.id];
  if (st > (save.quiz[z.id] || 0)) save.quiz[z.id] = st; if (st === 3) save.sup[z.id] = true; store();
  quiz = null;
  result(st === 3 ? 'Без ошибок!' : 'Почти!', st, `Правильных ответов: <b>${z.ok} из ${n}</b>.` + (st === 3 ? `<div class="card super"><div class="sl">${STAR(true, 18)} ${fresh ? 'Супер-факт открыт!' : 'Супер-факт'}</div><div class="st">${D.SUPER[z.id]}</div></div>` : '<br>Ответь на все вопросы без ошибок — и откроется супер-факт!'),
    [['Ещё раз', startQuiz, st === 3], ['К органу', showMenu], ['К плакату', showPoster]]);
  if (st === 3) { sfx.win(); setTimeout(() => mode === 'res' && speak(D.SUPER[z.id], $('v-res').querySelector('.st')), 900); } else sfx.bad();
};
function result(title, stars, html, buttons) {
  mode = 'res'; view('res'); hush();
  $('rT').textContent = title; $('rStars').innerHTML = [0, 1, 2].map((i) => STAR(i < stars, 40)).join('');
  $('rS').innerHTML = html;
  $('rB').innerHTML = ''; buttons.filter((b) => !b[2]).forEach(([label, fn], i) => { const el = document.createElement('button'); el.className = 'btn' + (i ? ' alt' : ''); el.textContent = label; el.onclick = () => { audio(); fn(); }; $('rB').appendChild(el); });
}

// слабый телефон — рисуем в меньшем разрешении
(function watchFps() {
  const H = World.H; let n = 0, t0 = 0, stage = 0;
  const tick = (now) => {
    if (!t0) t0 = now; n++;
    if (now - t0 > 2500) {
      const fps = n * 1000 / (now - t0);
      if (fps < 34 && stage < 2) { stage++; H.setPixelRatio(stage === 1 ? 1 : 0.8); n = 0; t0 = 0; window.__fps = { fps, pr: H.getPixelRatio() }; requestAnimationFrame(tick); return; }
      window.__fps = { fps, pr: H.getPixelRatio() }; if (fps < 22) $('pSlow').classList.remove('hide'); return;
    }
    requestAnimationFrame(tick);
  };
  setTimeout(() => requestAnimationFrame(tick), 1500);
})();

$('ver').textContent = 'версия ' + VERSION;
window.__app = { World, save, openOrgan, showFact, showPoster, showMenu, startQuiz, unfold, get mode() { return mode; }, startGame, get game() { return game; }, gameTap, get org() { return org; } };
