import * as T from './lib/three.module.js';
import { loadCat } from './cat.js?v=1';
import { buildRoom, PLACE, SEAT } from './room.js?v=1';
import * as Life from './life.js?v=1';
import * as Snd from './sound.js?v=1';
const $ = (i) => document.getElementById(i), rnd = Math.random, pick = (a) => a[Math.floor(rnd() * a.length)], wait = (s) => new Promise((r) => timers.push({ s, r })), clock = () => Date.now() + (window.SHIFT || 0);
let S = null, timers = [], mode = 'home', script = 0, calls = 0, need = 0, guiltyUntil = 0;
try { S = JSON.parse(localStorage.getItem(Life.KEY)); } catch {}
const save = () => { try { localStorage.setItem(Life.KEY, JSON.stringify(S)); } catch {} };

/* ---------- сцена ---------- */
const cv = $('c'), R3 = new T.WebGLRenderer({ canvas: cv, antialias: true }); R3.shadowMap.enabled = true; R3.toneMapping = T.ACESFilmicToneMapping; R3.toneMappingExposure = 1.15;
const scene = new T.Scene(); scene.background = new T.Color('#cdbd9f'); const room = buildRoom(scene), cam = new T.PerspectiveCamera(46, 1, 0.1, 60), cat = await loadCat('cat.json?v=1'), K = 0.36; cat.root.scale.setScalar(K); scene.add(cat.root);
const C = { x: PLACE.off[0], z: PLACE.off[1], y: 0, yaw: -1.5, to: null, run: false, done: null, jump: null }; let zoom = 0, zoomTo = 0, shake = 0;
const fill = new T.DirectionalLight('#fff0dc', 0.9); scene.add(fill); const messes = new Map(), parts = [];
function size() { const w = innerWidth, h = innerHeight; R3.setPixelRatio(Math.min(devicePixelRatio, quality > 1 ? 2 : 1.5)); R3.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
let quality = 2; addEventListener('resize', size); size();
function setQuality(q) { quality = q; cat.shells.forEach((m, i) => { m.visible = q > 1 || i % 2 === 0; }); size(); }
function camera(dt) {
  zoom += (zoomTo - zoom) * Math.min(1, dt * 3); const a = cam.aspect, fit = Math.max(1, 0.5 / a * 1.02);
  const fov = mode === 'cam' ? 57 : 46; if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } if (mode === 'cam') { cam.position.set(2.1, 5.4, 4.6 * Math.max(1, fit * 0.95)); cam.lookAt(-0.05, 0, 0); return; }
  const far = [0, 5.7 * fit, 7.6 * fit], t = [0, 0.75, -0.35], nd = Math.max(2.6, 1.55 / a), near = [C.x * 0.9, 1.05, C.z + nd], nt = [C.x, (S ? 0.62 : -0.05) + C.y, C.z], m = (p, q) => p.map((v, i) => v + (q[i] - v) * zoom), p = m(far, near), q = m(t, nt);
  cam.position.set(p[0] + (rnd() - 0.5) * shake, p[1] + (rnd() - 0.5) * shake, p[2]); cam.lookAt(...q); shake *= Math.exp(-dt * 8); fill.position.copy(cam.position);
}

/* ---------- как кот ходит ---------- */
const angle = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
function walk(x, z, run = false) { return new Promise((r) => { C.done?.(false); C.to = [x, z]; C.run = run; C.done = r; }); }
function jump(x, z, y, d = 0.45) { C.jump?.r(); return new Promise((r) => { C.jump = { x0: C.x, z0: C.z, y0: C.y, x, z, y, t: 0, d, r }; }); }
async function go(p, run) { // обход дивана: за него только через проход справа. Перебили (false) — дальше не идём
  const [x, z] = Array.isArray(p) ? p : PLACE[p], back = (a, b) => b < -2 && a < 0.3, me = script; if (C.y > 0.05 || C.jump) { await jump(Math.max(-1.6, Math.min(1.6, C.x + 0.1)), -0.55, 0); if (me !== script) return false; } C.y = 0;
  if (back(x, z) !== back(C.x, C.z)) { const way = back(x, z) ? [[0.75, -0.8], [0.5, -2.35]] : [[0.5, -2.35], [0.6, -1.9], [0.75, -0.8]]; for (const w of way) if (!(await walk(...w, run))) return false; } return walk(x, z, run);
}
function move(dt) {
  const J = C.jump; if (J) { J.t += dt / J.d; const k = Math.min(1, J.t); C.x = J.x0 + (J.x - J.x0) * k; C.z = J.z0 + (J.z - J.z0) * k; C.y = J.y0 + (J.y - J.y0) * k + Math.sin(k * Math.PI) * 0.35; if (Math.hypot(J.x - J.x0, J.z - J.z0) > 0.05) C.yaw += angle(C.yaw, Math.atan2(J.x - J.x0, J.z - J.z0)) * Math.min(1, dt * 14); cat.pose('stand', { FL: [0.3, 0.5, 1.2], FR: [-0.3, 0.5, 1.2], HL: [0.4, 0.4, -1.5], HR: [-0.4, 0.4, -1.5], tailUp: 0.2 }); if (k >= 1) { C.jump = null; J.r(); } return; }
  if (!C.to) return; const dx = C.to[0] - C.x, dz = C.to[1] - C.z, d = Math.hypot(dx, dz), v = C.run ? 4.6 : 1.15; if (d < Math.max(0.04, v * dt)) { C.to = null; cat.bob = 0; cat.pose('stand'); const f = C.done; C.done = null; f?.(true); return; }
  const turn = angle(C.yaw, Math.atan2(dx, dz)); C.yaw += turn * Math.min(1, dt * (C.run ? 13 : 8)); const s = Math.abs(turn) > 1.1 ? 0.25 : 1; C.x += dx / d * v * dt * s; C.z += dz / d * v * dt * s;
  cat.gait += dt * (C.run ? 17 : 8.5); const g = cat.gait, A = C.run ? 0.62 : 0.3, L = C.run ? 0.42 : 0.2, foot = (x, z, p) => [x, 0.14 + Math.max(0, -Math.sin(g + p)) * L, z + Math.cos(g + p) * A];
  const ph = C.run ? [0, 0.5, 2.6, 3.1] : [0, Math.PI, Math.PI * 1.15, 0.15]; cat.bob = C.run ? Math.abs(Math.sin(g * 0.5 + 0.4)) * 0.3 : Math.sin(g * 2) * 0.025;
  cat.pose('stand', { FL: foot(0.33, 0.68, ph[0]), FR: foot(-0.33, 0.68, ph[1]), HL: foot(0.4, -0.98, ph[2]), HR: foot(-0.4, -0.98, ph[3]), pitch: C.run ? Math.sin(g) * 0.14 : 0, spine: C.run ? Math.sin(g) * 0.16 : 0, neck: C.run ? -0.1 : 0.06, ears: C.run ? 0.3 : sad() ? 0.9 : 0, tailUp: C.run ? 0.35 : sad() ? -0.6 : 0.95, roll: C.run ? 0 : Math.sin(g) * 0.035 });
}
const sad = () => clock() < guiltyUntil;
const face = (a, s = 0.35) => new Promise((r) => { turnTo = { a, r, s }; }); let turnTo = null;

/* ---------- что кот делает. Каждое дело проверяет, не перебили ли его (id) ---------- */
const alive = (id) => id === script;
async function hold(id, pose, s, extra) { cat.bob = 0; cat.pose(pose, extra); await wait(s); return alive(id); }
async function yell(id, n = 2) { for (let i = 0; i < n && alive(id); i++) { cat.pose('yell'); Snd.meow(i ? 1 : 0.9 + rnd() * 0.2, S.full < 15 ? 1.25 : 0.8); shake = 0.03; await wait(S.full < 15 ? 0.95 : 0.65); cat.pose('sit'); await wait(0.45); } return alive(id); }
const DO = {
  async sit(id) { await go([-0.5 + rnd(), 0.6 + rnd()]); if (alive(id)) await hold(id, 'sit', 5 + rnd() * 4, { yaw: rnd() - 0.5 }); },
  async lick(id) { await go([rnd() - 0.4, 0.4 + rnd()]); for (let i = 0; i < 9 && alive(id); i++) await hold(id, 'sit', 0.32, { FL: [0.12, i % 2 ? 1.25 : 1.45, 0.75], neck: i % 2 ? 0.75 : 0.6, head: 0.35, jaw: 0.3, lid: 0.6 }); },
  async sleep(id) { await go([-0.55, -0.75]); if (!alive(id)) return; await jump(-0.75, -1.42, SEAT); C.yawTo = 0.5; if (alive(id)) { Snd.purr(6); await hold(id, 'sleep', 11 + rnd() * 8); } },
  async eat(id) { const b = PLACE.bowl; await go([b[0] + 0.83, b[1]]); C.yawTo = -Math.PI / 2; if (!alive(id) || S.bowl <= 0) return; while (alive(id) && S.bowl > 0 && S.full < 96) { for (let i = 0; i < 4 && alive(id); i++) { cat.pose('eat', { jaw: i % 2 ? 0.35 : 0, neck: i % 2 ? 0.74 : 0.66 }); if (i % 2) Snd.crunch(); await wait(0.2); } const k = Math.min(6, S.bowl); S.bowl -= k; S.full = Math.min(100, S.full + k); room.sync(S); hud(); } Life.add(S, clock(), 'поел. Сказал, что мало'); save(); cat.pose('stand'); if (alive(id) && mode === 'home' && rnd() < 0.5) { say(pick(['Мало.', 'И это всё?', 'Нормально. Но мало'])); } },
  async toilet(id) { const t = clock(), where = Life.toilet(S, t); if (!where) return; const m = where === 'poop' && S.mess[S.mess.length - 1], p = m ? [m.x, m.z + 0.35] : [PLACE.litter[0], PLACE.litter[1] + 0.1]; if (m) m.hide = 1; await go(p); if (!alive(id)) { if (m) m.hide = 0; return sync(); } if (!m) C.y = 0.05; cat.pose('poop'); await wait(0.6); cat.pose('poop', { lid: 0.7, ears: 0.3 }); Snd.strain(); await wait(1.5); if (m) m.hide = 0; sync(); if (!alive(id)) return; cat.pose('stand'); if (m) { await wait(0.3); if (alive(id)) await go('hide', true); if (alive(id) && mode === 'home') hide(); } else { for (let i = 0; i < 6 && alive(id); i++) { cat.pose('stand', { FL: [0.3, 0.2, i % 2 ? 0.5 : 1.15] }); Snd.scratch(0.4); await wait(0.22); } C.y = 0; } },
  async sofa(id) { await go([0.25, -0.55]); C.yawTo = Math.PI + 0.25; await wait(0.3); for (let i = 0; i < 10 && alive(id); i++) { cat.pose('scratch', { FL: [0.28, i % 2 ? 2.1 : 1.6, 0.75], FR: [-0.28, i % 2 ? 1.6 : 2.1, 0.75] }); Snd.scratch(1); await wait(0.2); } if (alive(id)) { S.sofa = Math.min(6, S.sofa + 1); bad('драл диван. Диван сам виноват'); } },
  async mug(id) { if (!room.mug.visible || S.mess.length > 4) return DO.sit(id); await go([1.3, -1.35]); C.yawTo = Math.PI; if (!alive(id)) return; await jump(1.45, -2.25, 0.75, 0.5); if (!alive(id)) return; C.yawTo = 0.2; await hold(id, 'sit', 1.2, { neck: 0.6 }); for (let i = 0; i < 3 && alive(id); i++) await hold(id, 'sit', 0.35, { FL: [0.2, 0.3, i % 2 ? 0.6 : 1.1], neck: 0.6, head: 0.3 }); if (alive(id)) { const m = Life.makeMess(S, clock(), 'mug'); if (m) { m.x = 1.0; m.z = -1.35; Snd.crash(); sync(); bad(); } await hold(id, 'sit', 1.6, { neck: 0.7, head: 0.35, tilt: 0.2 }); } if (alive(id)) await jump(1.5, -1.3, 0, 0.45); },
  async pot(id) { if (!room.pot.visible || S.mess.length > 4) return DO.sit(id); await go([0.6, -1.85]); C.yawTo = Math.PI; for (let i = 0; i < 4 && alive(id); i++) await hold(id, 'scratch', 0.25, { FL: [0.28, i % 2 ? 2.3 : 1.7, 0.9] }); if (alive(id)) { const m = Life.makeMess(S, clock(), 'pot'); if (m) { m.x = 0.45; m.z = -1.5; Snd.crash(0.7); sync(); bad(); } await go('front', true); } },
  async paper(id) { if (!room.paper.visible || S.mess.length > 4) return DO.sit(id); await go([1.7, 1.15], true); for (let i = 0; i < 12 && alive(id); i++) { cat.pose('sit', { FL: [0.25, i % 2 ? 0.9 : 0.4, 1.0], FR: [-0.25, i % 2 ? 0.4 : 0.9, 1.0], neck: 0.6 }); Snd.scratch(0.25); await wait(0.12); } if (alive(id)) { const m = Life.makeMess(S, clock(), 'paper'); if (m) { m.x = 1.3; m.z = 1.2; sync(); bad(); } } },
  async puke(id) { if (S.mess.length > 4) return DO.sit(id); await go([rnd() - 0.5, 0.2 + rnd()]); for (let i = 0; i < 5 && alive(id); i++) { cat.pose('poop', { neck: i % 2 ? 0.9 : 0.4, head: 0.3, jaw: i % 2 ? 0.8 : 0.1, tailUp: -0.5, spine: i % 2 ? 0.6 : 0.2 }); if (i % 2) Snd.gag(); await wait(0.42); } if (alive(id)) { const m = Life.makeMess(S, clock(), 'puke'); if (m) { m.x = C.x + Math.sin(C.yaw) * 0.75; m.z = Math.min(2.2, C.z + Math.cos(C.yaw) * 0.75); m.x = Math.max(-1.2, Math.min(1.2, m.x)); sync(); bad(); } cat.pose('stand'); await wait(0.4); await go('hide', true); if (alive(id) && mode === 'home') hide(); } },
  async zoom(id) { Life.add(S, clock(), 'тыгыдык-тыгыдык-тыгыдык'); if (mode === 'home') say('ТЫГЫДЫК!'); for (let i = 0; i < 7 && alive(id); i++) { const p = [[-1.5, 1.9], [1.5, 1.6], [0.9, -0.9], [-1.5, 0], [1.6, 0.6], [-0.3, 2.3], [0.2, 0.2]][i]; Snd.gallop(); await go(p, true); } },
  async window(id) { await go([1.25, -1.5]); C.yawTo = Math.PI; if (alive(id)) { await hold(id, 'sit', 2.5, { neck: 0.05 }); for (let i = 0; i < 6 && alive(id); i++) { cat.pose('sit', { neck: 0.05, jaw: i % 2 ? 0.3 : 0 }); if (i % 2) Snd.meow(1.6, 0.12); await wait(0.13); } await hold(id, 'sit', 2); } },
};
// шалость при игроке: запомнить, чтобы «воспитание» было по делу
function bad(text) { if (text) Life.add(S, clock(), text); S.fault = clock(); room.sync(S); save(); hud(); }
async function live(first) { // сам себе хозяин, пока никто не мешает
  const id = ++script; C.to = null; C.done?.(false); C.done = null; if (first) { await first(id); if (!alive(id)) return; }
  while (alive(id)) { const h = new Date(clock()).getHours(), night = h < 6 || h >= 23; if (hid) { await wait(1); continue; }
    let k; if (S.full < 60 && S.bowl > 0) k = 'eat'; else if (night && rnd() < 0.35) k = 'zoom'; else { const x = rnd(), naughty = (mode === 'cam' ? 0.42 : 0.16) - Math.min(0.1, S.good * 0.03); k = x < naughty ? pick(['sofa', 'mug', 'pot', 'paper', 'sofa', 'mug', 'puke']) : x < naughty + 0.1 && clock() - (S.wc || 0) > 4 * 60000 ? 'toilet' : pick(['sit', 'lick', 'sleep', 'sleep', 'window', 'sit']); } if (k === 'toilet') S.wc = clock();
    if (mode === 'home' && S.full < 20 && S.bowl <= 0 && rnd() < 0.6) { await beg(id); continue; }
    now = k; await DO[k](id); if (alive(id)) await hold(id, C.y > 0.05 ? 'sleep' : 'sit', 1 + rnd() * 2); } }
let now = '';
async function beg(id) { await go('front', true); if (!alive(id)) return; C.yawTo = 0; zoomTo = 1; await wait(0.25); say(pick(['ЖРАТЬ!', 'МЯЯЯУ! Год не ел!', 'Миска пустая. ПУСТАЯ!', 'Корми, человек!'])); await yell(id, 3); if (alive(id)) await hold(id, 'sit', 2); zoomTo = 0; }

/* ---------- прятки ---------- */
let hid = false;
function hide() { hid = true; calls = 0; need = 2 + Math.floor(rnd() * 3); C.x = PLACE.hide[0]; C.z = PLACE.hide[1]; C.y = 0; C.yaw = 1.57; cat.pose('guilty', { tailUp: 0.9 }); say(`${S.name} где-то прячется. Что-то натворил…`, 4); hud(); }
async function peek() { cat.pose('stand', { ears: 0.8, neck: -0.2 }); C.yaw = 0.2; C.peek = 1; await wait(0.9); C.peek = 0; await wait(0.3); if (hid) cat.pose('guilty', { tailUp: 0.9 }); }
async function come(food) { hid = false; guiltyUntil = clock() + 60000; for (const m of S.mess) m.seen = 1; save(); hud(); live(async (id) => { if (!food) say(pick(['Это не я.', 'Оно само.', 'Тут так и было.'])); await go('front', food); if (!alive(id)) return; C.yawTo = 0; zoomTo = 1; if (food) { guiltyUntil = 0; await yell(id, 1); } else await hold(id, 'guilty', 4.5, { yaw: 0.35 }); zoomTo = 0; }); }

/* ---------- кнопки ---------- */
let sayT = 0; function say(t, s = 2.4) { $('say').textContent = t; $('say').hidden = false; sayT = s; }
function hud() { $('full').style.width = S.full + '%'; $('love').style.width = S.love + '%'; $('nm').textContent = S.name; $('full').parentNode.setAttribute('aria-valuenow', Math.round(S.full)); $('love').parentNode.setAttribute('aria-valuenow', Math.round(S.love)); $('call').classList.toggle('hot', hid); }
function sync() { room.sync(S); for (const [m, g] of messes) if (!S.mess.includes(m)) { scene.remove(g); messes.delete(m); } for (const m of S.mess) { if (!messes.has(m)) { const g = room.messMesh(m); messes.set(m, g); scene.add(g); } messes.get(m).visible = !m.hide; messes.get(m).position.set(m.x, 0.01, m.z); } hud(); save(); }
const ACT = {
  feed() { if (S.bowl >= 60) return say('Миска и так с горкой'); S.bowl = Math.min(80, S.bowl + 40); Snd.pour(); sync(); if (hid) return come(true); live(async (id) => { zoomTo = 0; await go([PLACE.bowl[0] + 0.83, PLACE.bowl[1]], true); if (alive(id)) { if (S.full > 90) { cat.pose('sit'); say('Понюхал. Закопал. Ушёл.'); for (let i = 0; i < 6; i++) { cat.pose('stand', { FL: [0.3, 0.2, i % 2 ? 0.5 : 1.1] }); Snd.scratch(0.3); await wait(0.2); } } else await DO.eat(id); } }); },
  async call() { Snd.voice(pick(['kis1', 'kis2'])); if (hid) { calls++; if (calls >= need) return come(false); say(pick(['Тишина…', 'Хвост дёрнулся', 'Мяу? (нет)', 'Делает вид, что его нет'])); if (calls > 1) Snd.meow(1.3, 0.2); peek(); return; } if (rnd() < 0.25) return say(pick(['Услышал. Проигнорировал', 'Повёл ухом и остался лежать'])); live(async (id) => { await go('front', rnd() < 0.5); if (!alive(id)) return; C.yawTo = 0; zoomTo = 1; await yell(id, 1); await hold(id, 'sit', 6); zoomTo = 0; }); },
  teach() { $('whip').hidden = !$('whip').hidden; },
  cam() { mode = mode === 'cam' ? 'home' : 'cam'; document.body.classList.toggle('cam', mode === 'cam'); $('whip').hidden = true; $('say').hidden = true; zoom = zoomTo = 0; Snd.click(); if (mode === 'cam') { if (hid) { hid = false; C.x = 0.2; C.z = 0.8; } live(); } else if (Life.hiding(S)) { script++; hide(); } else live(); hud(); },
  log() { const d = (t) => new Date(t).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' }), day = (t) => new Date(t).toLocaleDateString('ru', { day: 'numeric', month: 'long' }); let last = ''; $('list').replaceChildren(...[...S.log].sort((a, b) => b.t - a.t).flatMap((e) => { const o = [], dd = day(e.t); if (dd !== last) { last = dd; const h = document.createElement('h3'); h.textContent = dd; o.push(h); } const p = document.createElement('p'), b = document.createElement('b'); b.textContent = d(e.t); p.append(b, ' ' + e.s); o.push(p); return o; })); $('journal').hidden = false; $('journal').focus(); },
};
function teach(kind) {
  $('whip').hidden = true; if (hid) return say('Сначала найди и позови его'); const right = clock() - (S.fault || 0) < 120000 || S.mess.length > 0;
  if (kind === 'slap') { Snd.slap(); shake = 0.16; slipper = 1; } if (kind === 'spray') { Snd.spray(); for (let i = 0; i < 26; i++) drop(C.x, C.y + 0.8, C.z, '#a8dcff', 1.3); } if (kind === 'voice') Snd.voice(pick(S.swear ? ['swear1', 'swear2'] : ['clean1', 'clean2']));
  if (right) { if (!S.told || clock() - S.told > 60000) { S.good = Math.min(5, S.good + 1.5); S.love = Math.max(5, S.love - 2); } S.told = clock(); } else S.love = Math.max(5, S.love - 8); guiltyUntil = clock() + 40000; S.fault = 0; hud(); save();
  live(async (id) => { zoomTo = 1; C.yawTo = 0; cat.pose('guilty'); await wait(kind === 'voice' ? 1.9 : 0.9); if (!alive(id)) return; say(right ? pick(['Всё понял. До вечера.', 'Обиделся, но запомнил', 'Прижал уши. Стыдно (нет)']) : pick(['За что?! Он же ничего не сделал', 'Обиделся. Жди мести в тапок']), 3); await hold(id, 'guilty', 2.5, { yaw: 0.5 }); zoomTo = 0; if (alive(id)) { await go([-1.4, 2.1]); C.yawTo = -2.4; await hold(id, 'sit', 8, { ears: 0.6 }); } });
}
let slipper = 0; const SL = new T.Group(); { const m = new T.MeshStandardMaterial({ color: '#7a4a2a', roughness: 0.9 }), a = new T.Mesh(new T.SphereGeometry(0.2, 20, 12), m); a.scale.set(0.75, 0.18, 1.6); const b = new T.Mesh(new T.SphereGeometry(0.2, 20, 12, 0, 6.3, 0, 1.5), new T.MeshStandardMaterial({ color: '#c8683a', roughness: 0.9 })); b.scale.set(0.78, 0.48, 0.95); b.position.z = -0.13; SL.add(a, b); SL.visible = false; scene.add(SL); }
function drop(x, y, z, c, v = 1) { const m = new T.Mesh(GEO, new T.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); scene.add(m); parts.push({ m, v: new T.Vector3((rnd() - 0.5) * 2.4 * v, 1 + rnd() * 2 * v, (rnd() - 0.5) * 2.4 * v), t: 0.7 }); } const GEO = new T.SphereGeometry(0.035, 6, 5);
for (const b of document.querySelectorAll('[data-a]')) b.onclick = () => { Snd.start(); ACT[b.dataset.a](); }; for (const b of document.querySelectorAll('[data-w]')) b.onclick = () => teach(b.dataset.w); $('close').onclick = () => { $('journal').hidden = true; }; $('snd').onclick = () => { const on = Snd.toggle(); $('snd').textContent = on ? '🔊' : '🔇'; $('snd').setAttribute('aria-pressed', on); }; $('sw').onclick = () => { S.swear = !S.swear; $('sw').textContent = S.swear ? 'Ругань: с писком' : 'Ругань: без мата'; save(); };
/* ---------- палец: убрать, погладить ---------- */
const ray = new T.Raycaster(); let stroke = 0, lastP = null;
function at(e) { ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); return ray; }
const onCat = (e) => { const r = at(e), c = new T.Vector3(C.x, C.y + 0.45, C.z); return !hid && r.ray.distanceToPoint(c) < 0.6; };
cv.addEventListener('pointerdown', (e) => {
  Snd.start(); if (mode === 'cam') return; $('whip').hidden = true; const hit = at(e).intersectObjects([...messes.values()].filter((g) => g.visible).concat(room.taps), true)[0];
  if (hit && !(onCat(e) && hit.distance > cam.position.distanceTo(cat.root.position))) { let o = hit.object; while (o && !o.userData.tap) o = o.parent; if (o.userData.tap === 'bowl') return ACT.feed(); if (o.userData.tap === 'litter') { if (!S.litter) return say('Лоток чистый'); S.litter = 0; Snd.scratch(0.8); say('Лоток почищен. Он уже идёт проверять'); for (let i = 0; i < 12; i++) drop(PLACE.litter[0], 0.2, PLACE.litter[1], '#e6ddc8', 0.7); S.love = Math.min(100, S.love + 2); return sync(); }
    const m = o.userData.m; S.mess.splice(S.mess.indexOf(m), 1); Snd.wipe(); for (let i = 0; i < 14; i++) drop(m.x, 0.1, m.z, '#d8f2ff', 0.8); sync(); if (!S.mess.length) say('Чисто! Ненадолго'); if (hid && !S.mess.some((q) => Life.MESS[q.k].dirty)) { say('Улики убраны. Выходит как ни в чём не бывало'); come(false); } return; }
  if (onCat(e)) { lastP = [e.clientX, e.clientY]; stroke = 0; cv.setPointerCapture(e.pointerId); }
});
cv.addEventListener('pointermove', (e) => { if (!lastP) return; stroke += Math.hypot(e.clientX - lastP[0], e.clientY - lastP[1]); lastP = [e.clientX, e.clientY]; if (stroke > 120) { stroke = 0; pet(); } });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { if (lastP && stroke < 12 && !C.to && !C.jump) pet(); lastP = null; });
let petN = 0, petT = 0;
function pet() { petN = clock() - petT > 6000 ? 1 : petN + 1; petT = clock(); if (C.to || C.jump) return; if (petN > 14) { petN = 0; Snd.meow(0.6, 0.5); say('Хватит. Лимит ласки исчерпан'); return live((id) => go([1.4, 2], true)); } S.love = Math.min(100, S.love + 0.8); guiltyUntil = 0; Snd.purr(2.2); for (let i = 0; i < 2; i++) heart(); hud(); if (petN === 1 && C.y < 0.05) live(async (id) => { zoomTo = 1; C.yawTo = 0.15; while (alive(id) && clock() - petT < 2600) await hold(id, 'sit', 0.3, { lid: 0.85, neck: 0.22, tilt: 0.16 * Math.sin(clock() / 400) }); zoomTo = 0; save(); }); }
function heart() { const h = document.createElement('i'); h.className = 'heart'; h.textContent = '❤'; const p = new T.Vector3(C.x, C.y + 1, C.z).project(cam); h.style.left = (p.x * 0.5 + 0.5) * innerWidth + (rnd() - 0.5) * 90 + 'px'; h.style.top = (0.5 - p.y * 0.5) * innerHeight + 'px'; document.body.append(h); setTimeout(() => h.remove(), 1100); }

/* ---------- кадр ---------- */
let last = performance.now(), slow = 0, frames = 0, minute = 0, camT = 0;
function step(dt) {
  for (const t of timers) t.s -= dt; const due = timers.filter((t) => t.s <= 0); timers = timers.filter((t) => t.s > 0); for (const t of due) t.r(); move(dt);
  if (C.yawTo != null) { if (C.to || C.jump) C.yawTo = null; else { const d = angle(C.yaw, C.yawTo); C.yaw += d * Math.min(1, dt * 8); if (Math.abs(d) < 0.02) C.yawTo = null; } }
  C.lift = (C.lift || 0) + ((C.peek || 0) * 0.42 - (C.lift || 0)) * Math.min(1, dt * 8); cat.root.position.set(C.x, C.y + C.lift, C.z); cat.root.rotation.y = C.yaw; cat.update(dt, C.run && C.to ? 26 : C.to ? 18 : 8);
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t -= dt; p.v.y -= 9 * dt; p.m.position.addScaledVector(p.v, dt); if (p.t < 0 || p.m.position.y < 0) { scene.remove(p.m); p.m.material.dispose(); parts.splice(i, 1); } }
  if (slipper > 0) { slipper -= dt * 1.1; SL.visible = slipper > 0; const k = 1 - slipper; SL.position.set(C.x + 0.4, k < 0.15 ? 0.06 : 0.06 + Math.sin(Math.min(1, (k - 0.15) / 0.6) * Math.PI) * 0.3 , C.z + 0.55); SL.rotation.set(-k * 0.5, 0.5, k * 0.4); }
  if (sayT > 0 && (sayT -= dt) <= 0) $('say').hidden = true;
  if ((minute -= dt) < 0) { minute = 20; if (S) { const h = Math.max(0, clock() - S.last) / Life.HOUR; S.full = Math.max(0, S.full - h * 7); S.last = clock(); S.next = Math.max(S.next, clock() + 25 * Life.MIN); save(); hud(); } const d = new Date(clock()); room.light(d.getHours() + d.getMinutes() / 60, mode === 'cam'); }
  if (mode === 'cam' && (camT -= dt) < 0) { camT = 0.5; const d = new Date(clock()), h = d.getHours(); $('stamp').textContent = d.toLocaleString('ru'); document.body.classList.toggle('night', h < 7 || h >= 21); room.light(h, true); }
}
function frame(t) { requestAnimationFrame(frame); if (window.PAUSE) return; const raw = (t - last) / 1000, dt = Math.min(0.05, Math.max(0, raw)); last = t; if (document.hidden) return; step(dt); camera(dt); R3.render(scene, cam); if (++frames > 40 && raw < 0.5 && quality > 1) { slow = slow * 0.97 + raw * 0.03; if (frames > 160 && slow > 0.027) setQuality(1); } }
function begin() {
  document.body.classList.add('on'); $('hello').hidden = true; for (const m of S.mess) m.hide = 0; Life.tick(S, clock()); $('sw').textContent = S.swear ? 'Ругань: с писком' : 'Ругань: без мата'; const d = new Date(clock()); room.light(d.getHours(), false); sync();
  if (Life.hiding(S)) { hide(); live(); } else live(async (id) => { C.x = PLACE.off[0]; C.z = PLACE.off[1]; await wait(0.5); Snd.gallop(); if (S.full < 55) return beg(id); await go('front', true); if (!alive(id)) return; C.yawTo = 0; zoomTo = 1; say(S.love > 70 ? 'Пришёл! Гладь.' : pick(['А, это ты', 'Мяу', 'Где ходил?'])); await yell(id, 1); await hold(id, 'sit', 2.5); zoomTo = 0; });
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (S) { S.last = clock(); save(); } away = clock(); } else if (S && clock() - away > 10 * Life.MIN) { if (mode === 'cam') ACT.cam(); hid = false; script++; begin(); } last = performance.now(); }); let away = 0;
$('hello').onsubmit = (e) => { e.preventDefault(); Snd.start(); S = Life.fresh($('name').value.trim().slice(0, 14) || 'Рыжий', $('swear').checked, clock()); save(); begin(); };
$('load').hidden = true; if (S) begin(); else { $('hello').hidden = false; C.x = 0; C.z = 1.2; C.yaw = 0.25; cat.pose('sit').snap(); const d = new Date(); room.light(d.getHours(), false); room.sync({ bowl: 0, litter: 0, sofa: 0, mess: [] }); zoom = zoomTo = 1; }
requestAnimationFrame(frame);
window.G = { cam: camera, C, cat, ACT, DO, Life, step, live, teach, hide, sync, render: () => { camera(0.016); R3.render(scene, cam); }, get S() { return S; }, get hid() { return hid; }, get mode() { return mode; }, get script() { return script; }, get now() { return now; }, setQuality };
