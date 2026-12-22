import { FILTERS, makeFace } from './filters.js?v=1';
const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search), vid = $('vid'), cv = $('cv'), g = cv.getContext('2d');
const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const raw = document.createElement('canvas'), rg = raw.getContext('2d');
let cur = FILTERS[0], src = null, mirror = true, facing = 'user', stream = null, det = null, delegate = Q.has('cpu') ? 'CPU' : 'GPU';
let lm = null, lost = 0, running = false, lastT = -1, stamp = 0, blob = null;
const say = t => { $('msg').hidden = !t; $('msg').firstElementChild.textContent = t || ''; };

// ---- поиск лица ----
let V = null, fileset = null;
async function detector() {
  if (!V) {
    V = await import('./vendor/vision_bundle.mjs'); const b = new URL('./vendor/', location.href).href;
    fileset = { wasmLoaderPath: b + 'vision_wasm_internal.js', wasmBinaryPath: b + 'vision_wasm_internal.wasm' };
  }
  const make = d => V.FaceLandmarker.createFromOptions(fileset, { baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: 'VIDEO', numFaces: 1 });
  try { return await make(delegate); } catch (e) { if (delegate === 'CPU') throw e; console.warn('GPU не вышло', e); delegate = 'CPU'; return make('CPU'); }
}
let loading = null;
function ready() {
  if (det) return Promise.resolve();
  say('Учусь узнавать лица… Первый раз качаю около 14 МБ');
  return loading ||= detector().then(d => { det = d; say(''); }, e => { console.error(e); say('Не загрузилось. Проверь интернет и обнови страницу'); throw e; }).finally(() => { loading = null; });
}

// ---- искажение на видеокарте ----
const warp = (() => {
  let c, gl, u;
  const FS = `precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 z;uniform vec4 b[3];
    void main(){vec2 p=v*z;for(int i=0;i<3;i++){vec2 d=p-b[i].xy;float r=length(d)/b[i].z;if(r<1.){float k=1.-r*r;p=b[i].xy+d*(1.-b[i].w*k*k);}}gl_FragColor=texture2D(t,p/z);}`;
  function init() {
    c = document.createElement('canvas'); gl = c.getContext('webgl', { preserveDrawingBuffer: true, antialias: false }); if (!gl) return;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    u = { z: gl.getUniformLocation(p, 'z'), b: gl.getUniformLocation(p, 'b') };
  }
  return (s, w, h, list) => {
    if (!c) init(); if (!gl) return s;
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; gl.viewport(0, 0, w, h); }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); gl.uniform2f(u.z, w, h); gl.uniform4fv(u.b, new Float32Array(list.flat())); gl.drawArrays(gl.TRIANGLES, 0, 3); return c;
  };
})();

// ---- кадр ----
let n = 0, tD = 0, tR = 0, t0 = performance.now();
function smooth(a) { // спокойное лицо не дрожит, резкое движение не отстаёт
  if (!lm || lost) return a.map(p => ({ x: p.x, y: p.y }));
  return a.map((p, i) => { const o = lm[i], d = Math.hypot(p.x - o.x, p.y - o.y), k = Math.min(1, .35 + d * 60); return { x: o.x + (p.x - o.x) * k, y: o.y + (p.y - o.y) * k }; });
}
function frame() {
  if (!running) return; requestAnimationFrame(frame); if (!src || !det) return;
  const live = src === vid;
  if (live) { if (vid.readyState < 2 || vid.currentTime === lastT) return; lastT = vid.currentTime; }
  const sw = live ? vid.videoWidth : src.width, sh = live ? vid.videoHeight : src.height; if (!sw) return;
  // камеру обрезаю под экран (снимок = то, что видно), фото из галереи показываю целиком
  const asp = live ? innerWidth / innerHeight : sw / sh, cw = Math.min(sw, sh * asp), ch = Math.min(sh, sw / asp), cx = (sw - cw) / 2, cy = (sh - ch) / 2;
  const W = Math.round(Math.min(720, cw)), H = Math.round(W * ch / cw); cv.style.objectFit = live ? 'cover' : 'contain';
  if (cv.width !== W || cv.height !== H) { cv.width = raw.width = W; cv.height = raw.height = H; }
  const a = performance.now(); stamp = Math.max(stamp + 1, Math.round(a));
  let r; try { r = det.detectForVideo(src, stamp); } catch (e) { console.error(e); return; }
  const b = performance.now(), found = r.faceLandmarks?.[0];
  if (found) { lm = smooth(found); lost = 0; } else if (++lost > 6) lm = null;
  const img = lm && cur.warp ? warp(src, sw, sh, cur.warp(lm, sw, sh)) : src;
  rg.setTransform(mirror ? -1 : 1, 0, 0, 1, mirror ? W : 0, 0); rg.drawImage(img, cx, cy, cw, ch, 0, 0, W, H); g.drawImage(raw, 0, 0);
  if (lm) cur.draw(g, makeFace(lm.map(p => ({ x: (p.x * sw - cx) / cw, y: (p.y * sh - cy) / ch })), W, H, mirror), b, raw);
  say(!lm && lost > 20 && cur.id !== 'none' ? 'Не вижу лица. Повернись к свету' : '');
  n++; tD += b - a; tR += performance.now() - b;
  if (b - t0 > 1000) {
    window.__st = { fps: Math.round(n * 1000 / (b - t0)), det: Math.round(tD / n), draw: Math.round(tR / n), delegate, W, H, face: !!lm };
    $('stat').textContent = `${__st.fps} к/с · лицо ${__st.det} мс · рис. ${__st.draw} мс · ${delegate}`; n = tD = tR = 0; t0 = b;
  }
}
function run() { if (!running) { running = true; requestAnimationFrame(frame); } }

// ---- камера и галерея ----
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
  mirror = facing === 'user'; src = vid; lm = null; lastT = -1; $('start').hidden = true; $('ui').hidden = false;
  try { await ready(); run(); } catch { /* сообщение уже на экране */ }
}
async function photo(file) {
  if (!file) return;
  const im = new Image(), url = URL.createObjectURL(file); im.src = url;
  try { await im.decode(); } catch { say('Это фото не открылось'); return; }
  const k = Math.min(1, 1440 / Math.max(im.width, im.height)), c = document.createElement('canvas');
  c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
  stream?.getTracks().forEach(t => t.stop()); stream = null; src = c; mirror = false; lm = null; lost = 0; $('start').hidden = true; $('ui').hidden = false;
  try { await ready(); run(); } catch { /* сообщение уже на экране */ }
}
$('go').onclick = camera;
$('gal').onclick = $('gal0').onclick = () => $('file').click();
$('file').onchange = e => { photo(e.target.files[0]); e.target.value = ''; };
$('flip').onclick = () => { if (src === vid) facing = facing === 'user' ? 'environment' : 'user'; camera(); };
$('stat').onclick = async () => { if (!det) return; const old = det; det = null; old.close(); delegate = delegate === 'GPU' ? 'CPU' : 'GPU'; lm = null; await ready(); };
document.addEventListener('visibilitychange', () => {
  if (document.hidden || src !== vid) return;
  if (!stream || stream.getTracks().some(t => t.readyState === 'ended')) camera(); else vid.play().catch(() => {});
});

// ---- снимок ----
$('shot').onclick = () => cv.toBlob(b => {
  if (!b) return; blob = b; const i = $('prev').querySelector('img'); if (i.src) URL.revokeObjectURL(i.src);
  i.src = URL.createObjectURL(b); $('prev').hidden = false; running = false;
}, 'image/jpeg', .93);
$('again').onclick = () => { $('prev').hidden = true; run(); };
$('save').onclick = async () => {
  const f = new File([blob], 'fotorozha.jpg', { type: 'image/jpeg' });
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = $('prev').querySelector('img').src; a.download = f.name; a.click();
};

for (const f of FILTERS) {
  const b = document.createElement('button'); b.innerHTML = `<b>${f.icon}</b>${f.name}`; b.dataset.id = f.id; if (f === cur) b.className = 'on';
  b.onclick = () => { cur = f; document.querySelectorAll('#list button').forEach(x => x.classList.toggle('on', x === b)); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); };
  $('list').append(b);
}
