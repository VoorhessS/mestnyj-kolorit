// Рисование фильтров. Координаты «лица»: центр (0,0), ширина лица ≈ 1, лоб y≈-0.68, подбородок y≈0.68.
const TAU = Math.PI * 2;
export const OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];

export function makeFace(lm, W, H, mirror) {
  const P = i => ({ x: (mirror ? 1 - lm[i].x : lm[i].x) * W, y: lm[i].y * H });
  const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  let e1 = P(33), e2 = P(263); if (mirror) [e1, e2] = [e2, e1];
  const top = P(10), chin = P(152), ang = Math.atan2(e2.y - e1.y, e2.x - e1.x);
  const s = Math.max(D(P(234), P(454)), D(top, chin) * .74);
  const c = { x: (top.x + chin.x) / 2, y: (top.y + chin.y) / 2 }, co = Math.cos(-ang), si = Math.sin(-ang);
  const loc = i => { const p = P(i), x = p.x - c.x, y = p.y - c.y; return { x: (x * co - y * si) / s, y: (x * si + y * co) / s }; };
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const pair = (a, b) => { const v = [loc(a), loc(b)]; return v[0].x < v[1].x ? v : [v[1], v[0]]; };
  const er = mid(loc(33), loc(133)), el = mid(loc(263), loc(362));
  return { P, loc, ang, s, c, W, H, eyes: er.x < el.x ? [er, el] : [el, er], cheeks: pair(50, 280), corners: pair(61, 291),
    nose: loc(4), lip: loc(0), mouth: mid(loc(13), loc(14)), open: Math.min(1, D(P(13), P(14)) / s / .16), oval: OVAL.map(loc) };
}
export function inFace(g, f, fn) { g.save(); g.translate(f.c.x, f.c.y); g.rotate(f.ang); g.scale(f.s, f.s); g.lineCap = g.lineJoin = 'round'; fn(); g.restore(); }

const ell = (g, x, y, rx, ry, a = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); };
const glow = (g, x, y, r, c0, c1) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; ell(g, x, y, r, r); g.fill(); };
function ovalPath(g, f, k) { f.oval.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p.x * k, p.y * k)); g.closePath(); }
const cv = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// Реплика в пузыре: появляется, когда открываешь рот
const talk = { on: false, i: 0, t: 0 };
function bubble(g, f, list, now) {
  if (f.open > .35 && !talk.on) { talk.on = true; talk.i++; talk.t = now; } else if (f.open < .15) talk.on = false;
  const age = now - talk.t; if (!talk.t || (!talk.on && age > 1400)) return;
  const text = list[talk.i % list.length], k = Math.min(1, age / 130), z = Math.max(18, f.W * .062);
  g.save(); g.font = `800 ${z}px -apple-system,system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const w = g.measureText(text).width + z * 1.4, h = z * 2, right = f.c.x < f.W / 2;
  const x = Math.min(f.W * .93 - w / 2, Math.max(f.W * .07 + w / 2, f.c.x + (right ? 1 : -1) * f.s * .55));
  const y = Math.max(f.H * .15, f.c.y - f.s * 1.2);
  g.translate(x, y); g.scale(k, k); g.fillStyle = '#fff'; g.strokeStyle = '#22180c'; g.lineWidth = z * .13; g.lineJoin = 'round';
  const tx = (right ? -1 : 1) * w * .18;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, h * .45); g.stroke(); g.fill();
  g.beginPath(); g.moveTo(tx - z * .4, h / 2 - 3); g.lineTo(tx * 1.7, h / 2 + z * .75); g.lineTo(tx + z * .4, h / 2 - 3); g.stroke(); g.fill();
  g.fillRect(tx - z * .45, h / 2 - z * .3, z * .9, z * .28);
  g.fillStyle = '#22180c'; g.fillText(text, 0, 2); g.restore();
}

// ---------- Бабушка ----------
let scarf;
function scarfPattern(g) {
  if (scarf) return scarf;
  const c = cv(256, 256), q = c.getContext('2d'); q.fillStyle = '#b3122a'; q.fillRect(0, 0, 256, 256);
  const flower = (x, y, r, col) => { for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { q.save(); q.translate(x + ox, y + oy);
    q.fillStyle = '#2f7a3c'; for (const a of [.6, 2.7, 4.6]) { ell(q, Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35, r * .62, r * .26, a); q.fill(); }
    q.fillStyle = col; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ell(q, Math.cos(a) * r * .6, Math.sin(a) * r * .6, r * .42, r * .42); q.fill(); }
    q.fillStyle = '#ffd23c'; ell(q, 0, 0, r * .34, r * .34); q.fill(); q.restore(); } };
  flower(64, 60, 40, '#fff1e0'); flower(188, 170, 44, '#ff8fa8'); flower(196, 48, 22, '#8fd0ff'); flower(60, 190, 24, '#ffb347');
  scarf = g.createPattern(c, 'repeat'); scarf.setTransform(new DOMMatrix().scale(1 / 420)); return scarf;
}
function granny(g, f, now) {
  inFace(g, f, () => {
    f.cheeks.forEach(p => glow(g, p.x, p.y + .05, .2, 'rgba(235,50,70,.6)', 'rgba(235,50,70,0)'));
    g.strokeStyle = 'rgba(90,45,25,.35)'; g.lineWidth = .009; // морщинки
    for (let i = 0; i < 3; i++) { const y = -.47 + i * .055; g.beginPath(); g.moveTo(-.2 + i * .02, y); g.quadraticCurveTo(0, y - .03, .2 - i * .02, y); g.stroke(); }
    f.eyes.forEach((e, k) => { const d = k ? 1 : -1; for (const a of [-.05, .01, .07]) { g.beginPath(); g.moveTo(e.x + d * .15, e.y + a * .5); g.lineTo(e.x + d * .23, e.y + a * 1.5); g.stroke(); } });
    for (let i = 0; i < 9; i++) { // кудри
      const a = (i / 8 - .5) * 1.9, x = Math.sin(a) * .47, y = -Math.cos(a) * .66 + .02;
      g.fillStyle = i % 2 ? '#e9e6e1' : '#d3cfc9'; ell(g, x, y, .085, .08); g.fill();
      g.strokeStyle = '#a9a49c'; g.lineWidth = .01; g.beginPath(); g.arc(x, y, .045, .5, 5); g.stroke();
    }
    const outer = () => { g.moveTo(0, -1.08); g.bezierCurveTo(.5, -1.1, .82, -.7, .78, -.15); g.bezierCurveTo(.76, .3, .5, .66, .12, .86); g.lineTo(-.12, .86);
      g.bezierCurveTo(-.5, .66, -.76, .3, -.78, -.15); g.bezierCurveTo(-.82, -.7, -.5, -1.1, 0, -1.08); g.closePath(); };
    g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = f.s * .05; g.shadowOffsetY = f.s * .015;
    for (const d of [-1, 1]) { g.fillStyle = scarfPattern(g); g.beginPath(); g.moveTo(0, .82); g.quadraticCurveTo(d * .3, .82, d * .42, 1.16); g.quadraticCurveTo(d * .2, 1.17, d * .06, 1.05); g.closePath(); g.fill(); }
    g.beginPath(); outer(); ovalPath(g, f, 1); g.fillStyle = scarfPattern(g); g.fill('evenodd'); g.restore();
    g.beginPath(); ovalPath(g, f, 1.015); g.strokeStyle = '#7d0a1b'; g.lineWidth = .035; g.stroke();
    g.fillStyle = scarfPattern(g); ell(g, 0, .85, .12, .09); g.fill(); g.strokeStyle = '#7d0a1b'; g.lineWidth = .016; g.stroke();
    const [a, b] = f.eyes, r = Math.min(.2, (b.x - a.x) * .44); // очки
    for (const e of [a, b]) {
      g.fillStyle = 'rgba(210,235,255,.16)'; ell(g, e.x, e.y + .02, r, r); g.fill();
      g.strokeStyle = '#4a2a12'; g.lineWidth = .036; g.stroke(); g.strokeStyle = '#a86a35'; g.lineWidth = .012; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = .017; g.beginPath(); g.arc(e.x, e.y + .02, r * .76, 3.5, 4.35); g.stroke();
    }
    g.strokeStyle = '#4a2a12'; g.lineWidth = .032; g.beginPath(); g.moveTo(a.x + r, a.y); g.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - .06, b.x - r, b.y); g.stroke();
    g.beginPath(); g.moveTo(a.x - r, a.y); g.lineTo(-.5, a.y - .03); g.moveTo(b.x + r, b.y); g.lineTo(.5, b.y - .03); g.stroke();
    const m = f.corners[1]; g.fillStyle = '#5a2f1c'; ell(g, m.x + .09, m.y + .05, .021, .019); g.fill();
    g.strokeStyle = '#3a2010'; g.lineWidth = .006; g.beginPath(); g.moveTo(m.x + .09, m.y + .05); g.quadraticCurveTo(m.x + .13, m.y + .06, m.x + .13, m.y + .11); g.stroke();
  });
  bubble(g, f, ['Опять шумят!', 'Шапку надень!', 'Ты кушал?', 'Я всё вижу!', 'Кто не закрыл дверь?'], now);
}

// ---------- Рыжий кот ----------
const HOLES = [[33,160,158,133,153,144], [263,387,385,362,380,373], [78,81,13,311,308,402,14,178]]; // глаза и рот не красим
function cat(g, f, now) {
  const tw = Math.sin(now / 90) * (Math.sin(now / 1300) > .75 ? .06 : 0);
  inFace(g, f, () => {
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#ffb469'; g.fillStyle = g.shadowColor = '#ffcf9c'; g.shadowBlur = f.s * .05;
    g.beginPath(); ovalPath(g, f, 1.02); for (const h of HOLES) { h.forEach((i, k) => { const p = f.loc(i); g[k ? 'lineTo' : 'moveTo'](p.x, p.y); }); g.closePath(); } g.fill('evenodd'); g.restore();
    for (const d of [-1, 1]) {
      g.save(); g.translate(d * .34, -.62); g.rotate(d * (.3 + (d > 0 ? tw : 0))); g.scale(d, 1);
      g.fillStyle = '#e9812a'; g.strokeStyle = '#a34f12'; g.lineWidth = .018; g.beginPath(); g.moveTo(-.25, .1); g.quadraticCurveTo(-.17, -.3, .03, -.5); g.quadraticCurveTo(.2, -.22, .24, .13); g.quadraticCurveTo(0, .02, -.25, .1); g.fill(); g.stroke();
      g.fillStyle = '#f7b4a4'; g.beginPath(); g.moveTo(-.13, .02); g.quadraticCurveTo(-.09, -.2, .03, -.36); g.quadraticCurveTo(.13, -.18, .14, .04); g.closePath(); g.fill();
      g.strokeStyle = '#fff1dc'; g.lineWidth = .014; for (const x of [-.08, -.02, .05]) { g.beginPath(); g.moveTo(x, .05); g.lineTo(x + .02, -.13); g.stroke(); }
      g.restore();
    }
    g.strokeStyle = '#b4560f'; g.lineWidth = .05; for (const x of [-.13, 0, .13]) { g.beginPath(); g.moveTo(x * 1.25, -.62); g.lineTo(x * .8, x ? -.44 : -.4); g.stroke(); }
    g.lineWidth = .038; for (const d of [-1, 1]) for (const y of [-.02, .1, .22]) { g.beginPath(); g.moveTo(d * (.49 - y * .15), y); g.lineTo(d * (.36 - y * .15), y + .03); g.stroke(); }
    const n = f.nose, y = n.y * .35 + f.lip.y * .65, x = (n.x + f.lip.x) / 2;
    if (f.open > .15) { g.fillStyle = '#fff'; g.strokeStyle = '#c9b9a5'; g.lineWidth = .007; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(x + d * .06 - .025, y + .08); g.lineTo(x + d * .06, y + .1 + .09 * f.open); g.lineTo(x + d * .06 + .025, y + .08); g.fill(); g.stroke(); } }
    g.fillStyle = '#fff6ea'; g.strokeStyle = 'rgba(150,90,40,.45)'; g.lineWidth = .01;
    for (const d of [-1, 1]) { ell(g, x + d * .125, y, .155, .105, d * .15); g.fill(); g.stroke(); }
    g.fillStyle = '#8a5a34'; for (const d of [-1, 1]) for (const [a, b] of [[.09, -.02], [.15, .02], [.1, .045]]) { ell(g, x + d * a, y + b, .009, .009); g.fill(); }
    g.strokeStyle = '#fff'; g.lineWidth = .011; for (const d of [-1, 1]) for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(x + d * .17, y + k * .03); g.quadraticCurveTo(x + d * .42, y + k * .09 - .05, x + d * .68, y + k * .16 + tw + .02); g.stroke(); }
    g.fillStyle = '#e8748a'; g.strokeStyle = '#a34357'; g.lineWidth = .01; g.beginPath(); g.moveTo(n.x - .1, n.y - .04); g.quadraticCurveTo(n.x, n.y - .085, n.x + .1, n.y - .04); g.quadraticCurveTo(n.x + .06, n.y + .05, n.x, n.y + .07); g.quadraticCurveTo(n.x - .06, n.y + .05, n.x - .1, n.y - .04); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.7)'; ell(g, n.x - .035, n.y - .035, .025, .012, -.2); g.fill();
  });
  bubble(g, f, ['МЯЯЯУ!', 'Жрать давай!', 'Миска пустая!', 'Это не я разбил', 'Открой дверь!'], now);
}

// ---------- Пельмень ----------
let table; const patch = cv(256, 256), pq = patch.getContext('2d');
function tableBg(W, H) {
  if (table && table.width === W && table.height === H) return table;
  table = cv(W, H); const q = table.getContext('2d'), z = W / 9;
  q.fillStyle = '#f4ead4'; q.fillRect(0, 0, W, H); q.fillStyle = 'rgba(200,40,45,.45)';
  for (let x = 0; x < W; x += z * 2) q.fillRect(x, 0, z, H);
  for (let y = 0; y < H; y += z * 2) q.fillRect(0, y, W, z);
  const R = Math.min(W * .56, H * .46), x = W / 2, y = H * .5;
  q.save(); q.shadowColor = 'rgba(60,20,10,.5)'; q.shadowBlur = R * .12; q.shadowOffsetY = R * .05; q.fillStyle = '#fbfaf6'; ell(q, x, y, R, R); q.fill(); q.restore();
  q.strokeStyle = '#2a63b5'; q.lineWidth = R * .025; ell(q, x, y, R * .95, R * .95); q.stroke(); q.lineWidth = R * .008; ell(q, x, y, R * .9, R * .9); q.stroke();
  const e = q.createRadialGradient(x, y, R * .5, x, y, R * .82); e.addColorStop(0, '#fff'); e.addColorStop(1, '#e9e5da'); q.fillStyle = e; ell(q, x, y, R * .8, R * .8); q.fill();
  return table;
}
function dough(q, k = 1) {
  q.save(); q.scale(k, k);
  q.save(); q.shadowColor = 'rgba(80,45,15,.45)'; q.shadowBlur = 24; q.shadowOffsetY = 8; q.fillStyle = '#ecd3a4'; q.beginPath();
  for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU, r = 1 + Math.sin(a * 22) * .025; q[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * .84, Math.sin(a) * r * .8); }
  q.fill(); q.restore();
  q.strokeStyle = 'rgba(165,115,55,.45)'; q.lineWidth = .014; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; q.beginPath(); q.moveTo(Math.cos(a) * .8, Math.sin(a) * .76); q.lineTo(Math.cos(a + .05) * .69, Math.sin(a + .05) * .655); q.stroke(); }
  const c = q.createRadialGradient(-.2, -.28, .05, 0, 0, .74); c.addColorStop(0, '#fff6dc'); c.addColorStop(.65, '#f6e1b6'); c.addColorStop(1, '#dcb97f'); q.fillStyle = c; ell(q, 0, 0, .7, .665); q.fill();
  q.restore();
}
function lift(g, f, raw, p, w, h, k) { // кусок живого лица с мягким краем
  const n = 256; pq.setTransform(1, 0, 0, 1, 0, 0); pq.globalCompositeOperation = 'source-over'; pq.clearRect(0, 0, n, n);
  pq.translate(n / 2, n / 2); pq.scale(n / w, n / h); pq.translate(-p.x, -p.y); pq.scale(1 / f.s, 1 / f.s); pq.rotate(-f.ang); pq.translate(-f.c.x, -f.c.y); pq.drawImage(raw, 0, 0);
  pq.setTransform(1, 0, 0, 1, 0, 0); pq.globalCompositeOperation = 'destination-in';
  const q = pq.createRadialGradient(n / 2, n / 2, n * .3, n / 2, n / 2, n * .5); q.addColorStop(0, '#000'); q.addColorStop(1, '#0000'); pq.fillStyle = q; pq.fillRect(0, 0, n, n);
  g.drawImage(patch, p.x * 1.12 - w * k / 2, p.y - h * k / 2, w * k, h * k);
}
function pelmen(g, f, now, raw) {
  const { W, H } = f, R = Math.min(W * .56, H * .46); g.drawImage(tableBg(W, H), 0, 0);
  for (const [x, y, a] of [[-.52, -.5, .5], [.55, -.48, -.4], [-.55, .52, 1.2], [.54, .54, 2.2]]) { g.save(); g.translate(W / 2 + x * R, H / 2 + y * R); g.rotate(a); g.scale(R * .27, R * .27); dough(g); g.restore(); }
  const m = Math.max(R * .55, Math.min(R * .95, f.s)), b = { ...f, s: m, c: { x: W / 2 + (f.c.x - W / 2) * .5, y: H / 2 + (f.c.y - H / 2) * .5 } };
  inFace(g, b, () => {
    dough(g, 1 + Math.sin(now / 400) * .008);
    f.cheeks.forEach(p => glow(g, p.x * 1.15, p.y + .08, .15, 'rgba(240,120,90,.4)', 'rgba(240,120,90,0)'));
    lift(g, f, raw, f.eyes[0], .42, .3, 1.2); lift(g, f, raw, f.eyes[1], .42, .3, 1.2);
    lift(g, f, raw, f.mouth, f.corners[1].x - f.corners[0].x + .2, Math.max(.26, f.open * .2 + .28), 1.15);
    g.fillStyle = '#fff'; g.strokeStyle = 'rgba(170,150,120,.5)'; g.lineWidth = .01; g.beginPath(); g.moveTo(-.33, -.56); g.bezierCurveTo(-.2, -.82, .24, -.8, .36, -.52); g.bezierCurveTo(.33, -.38, .24, -.44, .2, -.36); g.bezierCurveTo(.16, -.27, .09, -.34, .05, -.42); g.bezierCurveTo(-.03, -.5, -.07, -.4, -.13, -.37); g.bezierCurveTo(-.24, -.33, -.25, -.47, -.33, -.56); g.fill(); g.stroke(); // сметана
    g.strokeStyle = '#3d8b37'; g.lineWidth = .009; // укроп
    for (const [x, y, a] of [[-.15, -.6, .4], [.05, -.67, 2], [.2, -.55, 1], [.06, -.52, .1], [-.42, .32, 1], [.45, .25, .3], [.02, .57, .2]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * .07, y + Math.sin(a) * .07); for (const t of [.02, .045]) for (const e of [-.7, .7]) { const X = x + Math.cos(a) * t, Y = y + Math.sin(a) * t; g.moveTo(X, Y); g.lineTo(X + Math.cos(a + e) * .03, Y + Math.sin(a + e) * .03); } g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = .035; // пар
    for (let i = -1; i < 2; i++) { const t = now / 500 + i * 2; g.beginPath(); for (let k = 0; k <= 8; k++) g.lineTo(i * .32 + Math.sin(t + k * .7) * .05, -.86 - k * .045); g.stroke(); }
  });
  bubble(g, { ...b, open: f.open }, ['Сметаны не жалей!', 'Только не вилкой!', 'Я ещё не сварился!', 'Горячо!', 'Ешь соседа!'], now);
}

// ---------- Глазищи: само искажение делает видеокарта (warp в app.js) ----------
export function eyesWarp(lm, w, h) {
  const p = i => [lm[i].x * w, lm[i].y * h], m = (a, b) => { const A = p(a), B = p(b); return [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; };
  const A = p(234), B = p(454), T = p(10), C = p(152), s = Math.max(Math.hypot(A[0] - B[0], A[1] - B[1]), Math.hypot(T[0] - C[0], T[1] - C[1]) * .74);
  return [[...m(33, 133), s * .3, .62], [...m(263, 362), s * .3, .62], [...m(13, 14), s * .36, -.95]];
}
function eyes(g, f, now) { bubble(g, f, ['Ой!', 'Чё?!', 'Ничего себе!', 'Сколько?!', 'Мама…'], now); }

export const FILTERS = [
  { id: 'granny', name: 'Бабушка', icon: '👵', draw: granny }, { id: 'eyes', name: 'Глазищи', icon: '👀', draw: eyes, warp: eyesWarp },
  { id: 'pelmen', name: 'Пельмень', icon: '🥟', draw: pelmen }, { id: 'cat', name: 'Рыжий', icon: '🐈', draw: cat }, { id: 'none', name: 'Без', icon: '🙂', draw() {} } ];
