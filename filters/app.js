import { HEAD, EFFECTS } from './effects.js?v=3';
import { JOKES, play } from './jokes.js?v=3';
const $ = id => document.getElementById(id), vid = $('vid'), cv = $('cv');
const gl = cv.getContext('webgl', { alpha: false, antialias: false });
const ov = $('ov'), og = ov.getContext('2d'), fxOf = e => e.draw ? EFFECTS.find(f => f.id === e.fx) : e, TABS = { jokes: JOKES, fx: EFFECTS.filter(e => !e.base) };
let tab = 'jokes', joke = Math.floor(Math.random() * 60), jokeT = 0, cur = JOKES[0], src = null, mirror = true, facing = 'user', stream = null, running = false, lastT = -1, blob = null, finger = { x: .5, y: .42 }, dirty = true;
const say = t => { $('msg').hidden = !t; $('msg').firstElementChild.textContent = t || ''; };

// ---- видеокарта ----
const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
const VS = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}';
const mkTex = unit => { const o = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, o); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return o; };
const txt = Object.assign(document.createElement('canvas'), { width: 512, height: 128 });
function setup() {
  for (const e of EFFECTS) e.prog = null;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  mkTex(1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, txt); mkTex(0);
}
function program(e) {
  if (e.prog) return e.prog; const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, HEAD + e.src)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(e.id, gl.getProgramInfoLog(p));
  p.u = {}; for (const n of ['t', 'x', 'z', 'm', 'crop', 'mir', 'T', 'k']) p.u[n] = gl.getUniformLocation(p, n); return e.prog = p;
}
let txtAt = 0;
function text(now) { // надписи кассеты
  if (now - txtAt < 500) return; txtAt = now; const q = txt.getContext('2d'), d = new Date(), f = x => String(x).padStart(2, '0');
  q.fillStyle = '#000'; q.fillRect(0, 0, 512, 128); q.fillStyle = '#fff'; q.font = '700 46px ui-monospace,Menlo,Consolas,monospace'; q.textBaseline = 'middle';
  q.fillText((d.getSeconds() % 2 ? '● ' : '  ') + 'REC  SP', 4, 33); q.fillText(`${f(d.getDate())}.${f(d.getMonth() + 1)}.1996 ${f(d.getHours())}:${f(d.getMinutes())}`, 4, 97);
  gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, txt); gl.activeTexture(gl.TEXTURE0);
}
function draw(e, W, H, asp, sw, sh2, k, m) {
  const cw = Math.min(sw, sh2 * asp), ch = Math.min(sh2, sw / asp), p = program(e), u = p.u; gl.viewport(0, 0, W, H); gl.useProgram(p);
  gl.uniform1i(u.t, 0); gl.uniform1i(u.x, 1); gl.uniform2f(u.z, W, H); gl.uniform2f(u.m, m.x, m.y); gl.uniform4f(u.crop, (sw - cw) / 2 / sw, (sh2 - ch) / 2 / sh2, cw / sw, ch / sh2);
  gl.uniform1f(u.mir, mirror ? 1 : 0); gl.uniform1f(u.T, performance.now() / 1000 % 1000); gl.uniform1f(u.k, k); gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// ---- кадр ----
let n = 0, t0 = performance.now(), tick = 0, ti = 0;
const size = () => { const live = src === vid; return [live ? vid.videoWidth : src.width, live ? vid.videoHeight : src.height, live]; };
// где на картинке свободно от кнопок (в координатах холста)
function safe(W, H, live) { const s = live ? innerWidth / W : Math.min(innerWidth / W, innerHeight / H), oy = (innerHeight - H * s) / 2, f = y => Math.min(H, Math.max(0, (y - oy) / s)); return { top: f($('flip').getBoundingClientRect().bottom), bot: f($('list').getBoundingClientRect().top - 6) }; }
function scene(g, W, H, s) { g.save(); play(cur, g, W, H, s, joke, (performance.now() - jokeT) / 1000, cv); g.restore(); }
function paint(shot) {
  const [sw, sh2, live] = size(); if (!sw) return; const asp = live ? innerWidth / innerHeight : sw / sh2;
  const W = Math.round(Math.min(live ? 720 : 1080, Math.min(sw, sh2 * asp) * (live ? 1.5 : 1))), H = Math.round(W / asp);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } cv.style.objectFit = live ? 'cover' : 'contain';
  const L = TABS[tab]; ti %= L.length; if (cur.text || L[ti].text) text(performance.now());
  if (++tick % 3 === 0 && !document.hidden) { // живые миниатюры: по одной раз в три кадра
    const e = L[ti], b = e.thumb, q = b.getContext('2d'); draw(fxOf(e), 96, 96, 1, sw, sh2, 2.6, { x: .5, y: .5 }); q.drawImage(cv, 0, H - 96, 96, 96, 0, 0, 96, 96); if (e.icon) { q.font = '54px sans-serif'; q.textAlign = 'right'; q.textBaseline = 'bottom'; q.shadowColor = '#000'; q.shadowBlur = 8; q.fillText(e.icon, 95, 97); q.shadowBlur = 0; } ti = (ti + 1) % L.length;
  }
  draw(fxOf(cur), W, H, asp, sw, sh2, 1, finger);
  if (ov.width !== W || ov.height !== H) { ov.width = W; ov.height = H; } ov.style.objectFit = cv.style.objectFit; ov.hidden = !cur.draw;
  if (cur.draw && !shot) { og.clearRect(0, 0, W, H); scene(og, W, H, safe(W, H, live)); }
}
function frame() {
  if (!running) return; requestAnimationFrame(frame); if (!src || gl.isContextLost()) return;
  if (src === vid) { if (vid.readyState < 2 || vid.currentTime === lastT) return; lastT = vid.currentTime; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, vid); }
  else { const now = performance.now(); if (now - lastT < 30) return; lastT = now; if (dirty) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); dirty = false; } } // фото: 30 кадров в секунду хватает
  paint(); n++; const now = performance.now(); if (now - t0 > 1000) { window.__st = { fps: Math.round(n * 1000 / (now - t0)), W: cv.width, H: cv.height }; $('stat').textContent = `${__st.fps} к/с`; n = 0; t0 = now; }
}
function run() { if (!running) { running = true; t0 = performance.now(); n = 0; requestAnimationFrame(frame); } }
cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => { setup(); dirty = true; });

// ---- камера и галерея ----
const show = () => { $('start').hidden = true; $('ui').hidden = false; say(''); };
async function camera() {
  if (!navigator.mediaDevices?.getUserMedia) { $('info').textContent = 'Здесь камера недоступна. Открой эту ссылку в Safari или Chrome.'; return; }
  $('go').disabled = true; $('go').textContent = 'Включаю…';
  try {
    stream?.getTracks().forEach(t => t.stop());
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } });
    vid.srcObject = stream; await vid.play();
  } catch (e) {
    console.error(e); $('start').hidden = false; $('ui').hidden = true;
    $('info').textContent = e.name === 'NotAllowedError' ? 'Камера запрещена. Разреши её в меню слева в адресной строке, пункт «Настройки веб-сайта», и обнови страницу.' : `Камера не включилась (${e.name}). Попробуй открыть ссылку в Safari.`;
    return;
  } finally { $('go').disabled = false; $('go').textContent = 'Включить камеру'; }
  mirror = facing === 'user'; src = vid; lastT = -1; jokeT = performance.now(); show(); run();
}
async function photo(file) {
  if (!file) return;
  const im = new Image(), url = URL.createObjectURL(file); im.src = url;
  try { await im.decode(); } catch { say('Это фото не открылось'); setTimeout(say, 2500); return; }
  const k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas');
  c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
  stream?.getTracks().forEach(t => t.stop()); stream = null; src = c; dirty = true; lastT = -1; mirror = false; show(); run();
}
$('go').onclick = camera;
$('gal').onclick = $('gal0').onclick = () => $('file').click();
$('file').onchange = e => { photo(e.target.files[0]); e.target.value = ''; };
$('flip').onclick = () => { if (src === vid) facing = facing === 'user' ? 'environment' : 'user'; camera(); };
document.addEventListener('visibilitychange', () => {
  if (document.hidden || src !== vid) return;
  if (!stream || stream.getTracks().some(t => t.readyState === 'ended')) camera(); else vid.play().catch(() => {});
});

// ---- палец меняет эффект ----
cv.addEventListener('click', () => { if (cur.draw) { joke++; jokeT = performance.now(); $('hint').hidden = true; } });
const move = e => { if (cur.draw) return; if (e.buttons || e.pointerType === 'touch') { const r = cv.getBoundingClientRect(); finger = { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }; $('hint').hidden = true; } };
cv.addEventListener('pointerdown', move); cv.addEventListener('pointermove', move);

// ---- снимок ----
$('shot').onclick = () => { if (!src) return; paint(true); const W = cv.width, H = cv.height, out = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = out.getContext('2d');
  g.drawImage(cv, 0, 0); if (cur.draw) { jokeT = Math.min(jokeT, performance.now() - (cur.id === 'fight' ? 0 : 6000)); scene(g, W, H, { top: W * .02, bot: H - W * .03 }); } // на снимке кнопок нет, сценка занимает всю картинку
  out.toBlob(b => {
  if (!b) return; blob = b; const i = $('prev').querySelector('img'); if (i.src) URL.revokeObjectURL(i.src);
  i.src = URL.createObjectURL(b); $('prev').hidden = false; running = false;
}, 'image/jpeg', .93); };
$('again').onclick = () => { jokeT = performance.now(); joke++; $('prev').hidden = true; run(); };
$('save').onclick = async () => {
  const f = new File([blob], 'filtr.jpg', { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = $('prev').querySelector('img').src; a.download = f.name; a.click();
};

const HINT = { jokes: 'Нажми на экран: будет другая шутка', fx: 'Веди пальцем по экрану: эффект меняется' };
function choose(e) { cur = e; jokeT = performance.now(); finger = { x: .5, y: .42 }; document.querySelectorAll('#list button').forEach(x => x.classList.toggle('on', x === e.btn)); e.btn.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }
function openTab(id) { tab = id; ti = 0; for (const b of $('tabs').children) b.classList.toggle('on', b.dataset.tab === id); $('list').replaceChildren(...TABS[id].map(e => e.btn)); $('hint').textContent = HINT[id]; $('hint').hidden = false; choose(TABS[id][0]); }
for (const e of [...TABS.jokes, ...TABS.fx]) {
  const b = document.createElement('button'), c = e.thumb = Object.assign(document.createElement('canvas'), { width: 96, height: 96 }); b.append(c, e.name); b.dataset.id = e.id; e.btn = b;
  b.onclick = () => choose(e);
}
for (const b of $('tabs').children) b.onclick = () => openTab(b.dataset.tab);
openTab('jokes');
if (gl) setup(); else $('info').textContent = 'Этот браузер не умеет такие фильтры. Попробуй Safari или Chrome.';
