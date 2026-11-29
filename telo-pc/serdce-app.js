// Бумажное сердце: интерфейс поверх бумажного мира (scene.js). Факты с озвучкой, игра «Качай кровь», тест, супер-факт.
const $ = (id) => document.getElementById(id);
const T = await (await fetch('serdce-texts.json?v=0.5')).json();
const VERSION = '0.5';

// ---------- сохранение ----------
const KEY = 'paperheart-v1';
const save = Object.assign({ voice: 'kseniya', stars: 0, quiz: 0, sup: false, seen: 0 }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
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

// ---------- озвучка (те же файлы, что в «Бумажном теле») ----------
const norm = (t) => t.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const vhash = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const VOICES = [['kseniya', 'Ксения'], ['xenia', 'Ксюша'], ['baya', 'Бая'], ['aidar', 'Айдар'], ['eugene', 'Евгений']];
if (!VOICES.some((v) => v[0] === save.voice)) save.voice = 'kseniya';
let voAudio = null, voEl = null;
function speak(text, el = null) {
  hush(); const t = norm(text); if (!t) return;
  voEl = el; if (el) el.classList.add('speaking');
  const a = new Audio(`vo/${save.voice}/${vhash(t)}.mp3`); voAudio = a;
  const done = () => { if (voEl === el && el) el.classList.remove('speaking'); };
  a.onended = done; a.onerror = () => { if (voAudio === a) { try { const u = new SpeechSynthesisUtterance(t); u.lang = 'ru-RU'; u.onend = done; speechSynthesis.speak(u); } catch (e) { done(); } } };
  a.play().catch(() => done());
}
function hush() { if (voAudio) { voAudio.pause(); voAudio = null; } if (voEl) voEl.classList.remove('speaking'); voEl = null; try { speechSynthesis.cancel(); } catch (e) {} }
function voiceBtn() { $('vName').textContent = VOICES.find((v) => v[0] === save.voice)[1]; }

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
// a torn top edge for the sheet
(function tearEdge() {
  const pts = []; let x = 0; let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  while (x < 100) { pts.push(`${x.toFixed(2)}% ${(r() * 7).toFixed(1)}px`); x += 1.2 + r() * 2.2; }
  pts.push('100% 3px', '100% 100%', '0% 100%');
  $('sheet').style.clipPath = `polygon(${pts.join(',')})`;
})();

// ---------- иконки (бумажные, без эмодзи) ----------
const STAR = (on, size = 34) => `<svg width="${size}" height="${size}" viewBox="-20 -20 40 40"><path d="${Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 7.6 : 17, a = -Math.PI / 2 + i * Math.PI / 5; return (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1); }).join('')}Z" fill="${on ? '#f2b632' : 'rgba(120,80,50,.12)'}" stroke="#4a2a1a" stroke-width="2" stroke-linejoin="round"/>${on ? '<path d="M-6 -6 L0 -14 L3 -5 Z" fill="#ffd866"/>' : ''}</svg>`;
const ICON = {
  play: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5 L19 12 L8 19 Z" fill="#fbf1dc" stroke="#4a2a1a" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  prev: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M15 4 L6 12 L15 20 L15 15 L11 12 L15 9 Z" fill="#c8313d" stroke="#4a2a1a" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  next: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M9 4 L18 12 L9 20 L9 15 L13 12 L9 9 Z" fill="#c8313d" stroke="#4a2a1a" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  say: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 9 H8 L13 5 V19 L8 15 H4 Z" fill="#f0d27f" stroke="#4a2a1a" stroke-width="1.5" stroke-linejoin="round"/><path d="M16 9 Q18 12 16 15 M18.5 7 Q22 12 18.5 17" fill="none" stroke="#4a2a1a" stroke-width="1.6" stroke-linecap="round"/></svg>',
  lock: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M8 11 V8 Q8 4 12 4 Q16 4 16 8 V11" fill="none" stroke="#4a2a1a" stroke-width="2"/><rect x="5.5" y="10.5" width="13" height="10" rx="2" fill="#d8c19a" stroke="#4a2a1a" stroke-width="1.6"/></svg>',
  heart: '<svg viewBox="-24 -24 48 48" width="26" height="26"><path d="M2 22 C-14 12 -24 -2 -18 -12 C-13 -21 -2 -20 1 -12 C5 -21 18 -21 20 -10 C23 2 14 13 2 22 Z" fill="#c8313d" stroke="#4a2a1a" stroke-width="2.4"/></svg>',
};

// ---------- мир ----------
await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 40)));
const { World } = await import('./serdce-scene.js?v=0.5');
const { beat } = World;
$('cover').classList.add('gone'); setTimeout(() => $('cover').remove(), 700);
beat.listeners.push((dub) => { if (beatSound) (dub ? sfx.dub : sfx.lub)(); });
let beatSound = false;

// ---------- экраны ----------
const FACT_SHOTS = ['fist', 'count', 'loop', 'place', 'valves'];
let mode = 'intro', fact = 0;
function view(name) {
  document.body.dataset.mode = name;
  for (const el of document.querySelectorAll('.view')) el.classList.toggle('on', el.id === 'v-' + name);
  $('sheet').classList.toggle('slim', name === 'game');
  $('sheet').classList.remove('in'); void $('sheet').offsetWidth; $('sheet').classList.add('in');
}
function dots() {
  $('dots').innerHTML = T.facts.map((_, i) => `<i class="${i === fact ? 'on' : i < save.seen ? 'seen' : ''}" data-i="${i}"></i>`).join('');
  $('dots').querySelectorAll('i').forEach((d) => d.onclick = () => { audio(); showFact(+d.dataset.i); });
}
function showFact(i) {
  mode = 'fact'; fact = i; save.seen = Math.max(save.seen, i + 1); store();
  view('fact'); dots();
  $('fNum').textContent = `Факт ${i + 1} из ${T.facts.length}`;
  $('fText').innerHTML = T.facts[i];
  $('fPrev').style.visibility = i ? 'visible' : 'hidden';
  World.setFact(i); World.shot(FACT_SHOTS[i], 1.5); World.showStar(false);
  beatSound = i === 4; beat.bpm = i === 4 ? 66 : 72;
  sfx.pop(); swish(0.3, 0.16);
  speak(T.facts[i], $('fText'));
}
function showMenu() {
  mode = 'menu'; hush(); view('menu'); World.setFact(-1); World.shot('overview', 1.6); beatSound = false; beat.bpm = 72;
  $('mGameStars').innerHTML = [0, 1, 2].map((i) => STAR(i < save.stars, 22)).join('');
  $('mQuizStars').innerHTML = [0, 1, 2].map((i) => STAR(i < save.quiz, 22)).join('');
  $('mSuper').classList.toggle('locked', !save.sup);
  $('mSuperText').innerHTML = save.sup ? T.super : 'Пройди тест без ошибок — и откроется супер-факт!';
  World.showStar(save.sup);
}
$('bOpen').onclick = () => { audio(); World.open(); setTimeout(() => showFact(0), 700); World.shot('overview', 1.4); speak(T.lead); };
$('fPrev').onclick = () => { audio(); if (fact > 0) showFact(fact - 1); };
$('fNext').onclick = () => { audio(); if (fact < T.facts.length - 1) showFact(fact + 1); else showMenu(); };
$('fSay').onclick = () => { audio(); speak(T.facts[fact], $('fText')); };
$('fText').onclick = () => { audio(); speak(T.facts[fact], $('fText')); };
$('mFacts').onclick = () => { audio(); showFact(0); };
$('mGame').onclick = () => { audio(); startGame(); };
$('mQuiz').onclick = () => { audio(); startQuiz(); };
$('mSuper').onclick = () => { audio(); if (save.sup) { speak(T.super, $('mSuperText')); World.shot('test', 1.2); } else speak('Пройди тест без ошибок — и откроется супер-факт!'); };
$('bVoice').onclick = () => { audio(); const i = VOICES.findIndex((v) => v[0] === save.voice); save.voice = VOICES[(i + 1) % VOICES.length][0]; store(); voiceBtn(); speak(T.lead, null); };
voiceBtn();

// ---------- игра «Качай кровь»: тапай, когда сердечко на ленте дошло до линии ----------
const tape = $('tape'), tg = tape.getContext('2d');
let game = null;
function startGame() {
  mode = 'game'; hush(); view('game'); World.setFact(-1); World.showStar(false); World.shot('game', 1.4);
  const beats = []; let tt = 2.6; for (let i = 0; i < 18; i++) { beats.push({ t: tt, hit: 0 }); tt += i < 8 ? 0.82 : i < 13 ? 0.7 : 0.6; }
  game = { beats, score: 0, max: beats.length * 2, t: -1, run: false, over: false, flow: 0 };
  beat.manual = true; beatSound = true; beat.flow = 0.4;
  $('gScore').textContent = '0'; $('gStart').classList.remove('hide'); $('tapZone').classList.add('on');
  setTimeout(() => game && !game.run && speak(T.hint, $('gHint')), 450);
}
$('gStart').onclick = (e) => { e.stopPropagation(); audio(); hush(); if (!game) return; game.run = true; game.t = 0; game.last = performance.now(); $('gStart').classList.add('hide'); };
function float(s, col) { const el = document.createElement('div'); el.className = 'float'; el.textContent = s; el.style.color = col; $('floats').appendChild(el); setTimeout(() => el.remove(), 900); }
function gameTap() {
  const g = game; if (!g || !g.run || g.over) return;
  let best = null; for (const b of g.beats) if (!b.hit && Math.abs(b.t - g.t) < 0.26 && (!best || Math.abs(b.t - g.t) < Math.abs(best.t - g.t))) best = b;
  if (!best) { float('Рано!', '#a3341f'); sfx.bad(); return; }
  const d = Math.abs(best.t - g.t); best.hit = d < 0.09 ? 2 : d < 0.17 ? 1 : -1;
  if (best.hit > 0) { g.score += best.hit; g.flow = Math.min(3, g.flow + best.hit * 0.5); World.thump(false); setTimeout(() => World.thump(true), 220); vib(25); float(best.hit === 2 ? 'Точно!' : 'Хорошо', best.hit === 2 ? '#2d7a44' : '#3d1a14'); }
  else { sfx.bad(); float('Мимо', '#a3341f'); }
}
$('tapZone').addEventListener('pointerdown', (e) => { e.preventDefault(); audio(); gameTap(); });
function gameStep(now) {
  const g = game;
  if (g && g.run && !g.over) {
    const dt = Math.min(0.05, (now - g.last) / 1000); g.last = now; g.t += dt;
    g.flow = Math.max(0, g.flow - dt * 0.4); beat.flow = 0.4 + g.flow;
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
  const g = game; g.over = true; beat.manual = false; beat.flow = 1; $('tapZone').classList.remove('on');
  const p = g.score / g.max, stars = p >= 0.8 ? 3 : p >= 0.55 ? 2 : p >= 0.3 ? 1 : 0, best = save.stars;
  if (stars > best) { save.stars = stars; store(); }
  const hits = g.beats.filter((b) => b.hit > 0).length;
  result(stars >= 3 ? 'Отлично!' : stars === 2 ? 'Хорошо!' : stars === 1 ? 'Неплохо!' : 'Попробуй ещё', stars,
    `Ты сделал <b>${hits}</b> ударов из ${g.beats.length}.<br>Сердце так работает всю жизнь — без перерывов!` + (stars > best && best ? '<br><b>Новый рекорд!</b>' : '') + (!save.sup ? '<br><br>Пройди тест без ошибок — и откроется <b>супер-факт</b>!' : ''),
    [['Ещё раз', startGame], ['Пройти тест', startQuiz, save.sup], ['К сердцу', showMenu]]);
  if (stars) sfx.win(); else sfx.bad();
  game = null;
}

// ---------- тест ----------
let quiz = null;
function startQuiz() {
  mode = 'quiz'; hush(); view('quiz'); World.setFact(-1); World.showStar(false); World.shot('test', 1.4); beatSound = false;
  const qs = T.qs.slice().sort(() => Math.random() - 0.5).map((q) => { const idx = q.o.map((_, i) => i).sort(() => Math.random() - 0.5); return { q: q.q, o: idx.map((i) => q.o[i]), a: idx.indexOf(q.a), why: q.why }; });
  quiz = { qs, i: 0, ok: 0, sel: -1, shown: false }; showQ(); sfx.pop(); swish(0.4, 0.2);
}
function showQ() {
  const z = quiz, q = z.qs[z.i]; z.sel = -1; z.shown = false;
  $('qNum').textContent = `Вопрос ${z.i + 1} из ${z.qs.length}`; $('qQ').textContent = q.q;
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
    if (good) { sfx.ok(); vib(20); World.thump(false); } else { sfx.bad(); vib([40, 30, 40]); }
    speak(q.why, $('qWhy')); $('qGo').textContent = z.i + 1 < z.qs.length ? 'Дальше' : 'Итог'; return;
  }
  if (z.i + 1 < z.qs.length) { z.i++; showQ(); return; }
  const n = z.qs.length, st = z.ok === n ? 3 : z.ok >= n - 1 ? 2 : z.ok >= n - 2 ? 1 : 0, fresh = st === 3 && !save.sup;
  if (st > save.quiz) save.quiz = st; if (st === 3) save.sup = true; store();
  quiz = null;
  result(st === 3 ? 'Без ошибок!' : 'Почти!', st, `Правильных ответов: <b>${z.ok} из ${n}</b>.` + (st === 3 ? `<div class="card super"><div class="sl">${STAR(true, 18)} ${fresh ? 'Супер-факт открыт!' : 'Супер-факт'}</div><div class="st">${T.super}</div></div>` : '<br>Ответь на все вопросы без ошибок — и откроется супер-факт!'),
    [['Ещё раз', startQuiz, st === 3], ['Играть', startGame], ['К сердцу', showMenu]]);
  if (st === 3) { sfx.win(); World.showStar(true); World.shot('test', 1.2); setTimeout(() => mode === 'res' && speak(T.super, $('v-res').querySelector('.st')), 900); } else sfx.bad();
};

// ---------- итог ----------
function result(title, stars, html, buttons) {
  mode = 'res'; view('res'); hush();
  $('rT').textContent = title; $('rStars').innerHTML = [0, 1, 2].map((i) => STAR(i < stars, 40)).join('');
  $('rS').innerHTML = html;
  $('rB').innerHTML = ''; buttons.filter((b) => !b[2]).forEach(([label, fn], i) => { const el = document.createElement('button'); el.className = 'btn' + (i ? ' alt' : ''); el.textContent = label; el.onclick = () => { audio(); fn(); }; $('rB').appendChild(el); });
}

// если кадры идут медленно (слабый телефон) — рисуем в меньшем разрешении
(function watchFps() {
  const H = World.H; let n = 0, t0 = 0, stage = 0;
  const tick = (now) => {
    if (!t0) t0 = now; n++;
    if (now - t0 > 2500) {
      const fps = n * 1000 / (now - t0);
      if (fps < 34 && stage < 2) { stage++; H.setPixelRatio(stage === 1 ? 1 : 0.8); n = 0; t0 = 0; window.__fps = { fps, pr: H.getPixelRatio() }; requestAnimationFrame(tick); return; }
      window.__fps = { fps, pr: H.getPixelRatio() }; return;
    }
    requestAnimationFrame(tick);
  };
  setTimeout(() => requestAnimationFrame(tick), 1500);
})();

// старт: книжка закрыта, камера издалека
World.shot('intro', 0.01);
$('ver').textContent = 'версия ' + VERSION;
window.__app = { World, save, showFact, showMenu, startGame, startQuiz, get game() { return game; }, get quiz() { return quiz; }, get mode() { return mode; }, gameTap };
