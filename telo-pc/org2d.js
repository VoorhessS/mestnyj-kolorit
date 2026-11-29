// organ and body drawings from «Бумажное тело» (projects/bumazhnoe-telo), extracted by .tmp/pc-extract.mjs — do not edit by hand
const INK = '#4a2e1c', SH = 'rgba(140,80,30,.38)', SKIN = '#f2c6a0', BONE = '#fbf3df';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, PI = Math.PI;
let K = 1, DPR = 1, cache = {};
const ORG = {"brain":{"name":"Мозг","col":"#f4a7b9","game":"Память"},"lungs":{"name":"Лёгкие","col":"#f08a7e","game":"Дыши в ритм"},"heart":{"name":"Сердце","col":"#d8343f","game":"Качай кровь"},"stomach":{"name":"Желудок","col":"#f3a960","game":"Путь бутерброда"},"bones":{"name":"Скелет","col":"#fbf3df","game":"Собери скелет"},"muscles":{"name":"Мышцы","col":"#d9534f","game":"Мышцы-напарники"},"eye":{"name":"Глаз","col":"#5aa0d8","game":"Свет и зрачок"},"ear":{"name":"Ухо","col":"#f2c6a0","game":"Выше или ниже"},"tongue":{"name":"Нос и язык","col":"#ef7f8d","game":"Угадай вкус"},"skin":{"name":"Кожа","col":"#f2c6a0","game":"Береги руку"},"blood":{"name":"Кровь","col":"#d8343f","game":"Закрой ранку"},"germs":{"name":"Иммунитет","col":"#9ed39a","game":"Лейкоцит в деле"},"gut":{"name":"Кишечник","col":"#f2a7a0","game":"Полезное — в кровь"},"teeth":{"name":"Зубы","col":"#fffaf0","game":"Почисти зубы"},"nerves":{"name":"Нервы","col":"#f5c84a","game":"Скорость реакции"},"liver":{"name":"Печень","col":"#a0463c","game":"Фильтр"},"kidneys":{"name":"Почки","col":"#b5523f","game":"Сортировка"},"joints":{"name":"Суставы","col":"#fbf3df","game":"Как гнётся?"},"sleep":{"name":"Сон","col":"#7d8fd8","game":"Спокойной ночи"}};
const ctx = document.createElement('canvas').getContext('2d');
const now = () => performance.now();
const rise = t => { t = clamp(t, 0, 1); const c1 = 1.25, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

// ═════════ Бумага: зерно, кусок картона, рваный край ═════════
const grainC = document.createElement('canvas'); grainC.width = grainC.height = 128;
(() => { const g = grainC.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1400; i++) { const v = 200 + Math.random() * 55 | 0; g.fillStyle = `rgba(${v - 30},${v - 50},${v - 80},${Math.random() * .5})`; g.fillRect(Math.random() * 128, Math.random() * 128, 1, 1); }
  g.strokeStyle = 'rgba(150,110,70,.14)'; g.lineWidth = .6; for (let i = 0; i < 26; i++) { const x = Math.random() * 128, y = Math.random() * 128, a = Math.random() * 7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6 + 3, x + Math.cos(a) * 12, y + Math.sin(a) * 12); g.stroke(); } })();
const GRAIN = ctx.createPattern(grainC, 'repeat');
// кусок картона: тень → контур → заливка → зерно → светлая кромка
let FLAT = true; // рисуем текстуру для 3D: тени даст свет
function piece(g, path, col, o = {}) {
  g.save();
  if (o.shadow !== false && !FLAT) { g.shadowColor = o.shc || SH; g.shadowBlur = (o.blur ?? 4) * K * DPR; g.shadowOffsetX = (o.sx ?? 2.5) * K * DPR; g.shadowOffsetY = (o.sy ?? 3.5) * K * DPR; }
  g.beginPath(); path(g); g.fillStyle = col; g.fill(); g.restore();
  g.save(); g.beginPath(); path(g); g.strokeStyle = INK; g.lineWidth = (o.lw ?? 1.6) * 2; g.lineJoin = 'round'; g.stroke(); g.fillStyle = col; g.fill(); g.restore();
  g.save(); g.beginPath(); path(g); g.clip();
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = .55; g.fillStyle = GRAIN; g.fillRect(-900, -900, 1800, 1800);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  if (o.hl !== false) { g.translate(1.5, 1.5); g.beginPath(); path(g); g.strokeStyle = 'rgba(255,251,238,.6)'; g.lineWidth = 2.4; g.stroke(); }
  g.restore();
}
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function tornRect(g, x, y, w, h, seed, amp = 2.2) { // рваный край по периметру
  const r = rng(seed), pts = [], st = 7;
  for (let i = 0; i <= w; i += st) pts.push([x + i, y + (r() - .5) * amp]);
  for (let i = 0; i <= h; i += st) pts.push([x + w + (r() - .5) * amp, y + i]);
  for (let i = w; i >= 0; i -= st) pts.push([x + i, y + h + (r() - .5) * amp]);
  for (let i = h; i >= 0; i -= st) pts.push([x + (r() - .5) * amp, y + i]);
  g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath();
}
const rr = (g, x, y, w, h, r) => { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
// готовая картинка (рисуется один раз под текущий размер экрана)
function cached(key, w, h, ox, oy, fn) {
  let c = cache[key];
  if (!c) { c = cache[key] = document.createElement('canvas'); const s = K * DPR; c.width = Math.ceil(w * s); c.height = Math.ceil(h * s); const g = c.getContext('2d'); g.setTransform(s, 0, 0, s, ox * s, oy * s); fn(g); }
  return c;
}
const blit = (c, x, y, w, h) => ctx.drawImage(c, x, y, w, h);
function text(g, s, x, y, size, col = INK, al = 'center', wt = 900, maxW = 0) { g.font = `${wt} ${size}px Rubik, system-ui, sans-serif`; if (maxW) { const m = g.measureText(s).width; if (m > maxW) { size *= maxW / m; g.font = `${wt} ${size}px Rubik, system-ui, sans-serif`; } } g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); }
function starPath(g, x, y, r) { for (let i = 0; i < 10; i++) { const rad = i % 2 ? r * .45 : r, a = -PI / 2 + i * PI / 5; g.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); } g.closePath(); }
const brainPath = g => { for (let i = 0; i <= 48; i++) { const a = i / 48 * PI * 2, b = 1 + .07 * Math.sin(a * 9) + .03 * Math.sin(a * 4), x = Math.cos(a) * 32 * b, y = Math.sin(a) * 21 * b; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); };
function drawBrain(g) {
  piece(g, brainPath, ORG.brain.col);
  g.save(); g.beginPath(); brainPath(g); g.clip(); g.strokeStyle = '#c8607c'; g.lineWidth = 1.6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-2, -20); g.bezierCurveTo(4, -8, -6, 2, 2, 20); g.stroke();
  for (const [x, y, s] of [[-18, -8, 1], [-14, 7, -1], [16, -9, -1], [18, 6, 1], [-26, 0, 1], [26, -1, -1]]) { g.beginPath(); g.moveTo(x - 6, y); g.bezierCurveTo(x - 2, y - 6 * s, x + 2, y + 6 * s, x + 7, y); g.stroke(); }
  g.restore();
}
const lungPath = s => g => { g.moveTo(s * 8, -38); g.bezierCurveTo(s * 30, -40, s * 41, -6, s * 39, 22); g.bezierCurveTo(s * 38, 40, s * 20, 42, s * 6, 37);
  if (s > 0) { g.bezierCurveTo(s * 2, 28, s * 17, 16, s * 6, 5); } g.lineTo(s * 4, -28); g.closePath(); };
function drawLungs(g, inflate = 1) {
  g.save(); g.scale(1 + (inflate - 1) * .5, inflate);
  piece(g, g2 => { rr(g2, -4.5, -64, 9, 30, 4); }, '#f6c3b5', { sx: 2, sy: 2 });
  for (const s of [-1, 1]) { g.save(); g.translate(s * 3, 0); piece(g, lungPath(s), ORG.lungs.col); g.save(); g.translate(s * 9, 6); g.scale(.6, .62); piece(g, lungPath(s), '#f6a597', { shadow: false, lw: .9 }); g.restore(); g.restore(); }
  g.strokeStyle = '#b64f45'; g.lineWidth = 2.2; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -36); g.quadraticCurveTo(s * 4, -26, s * 14, -18); g.moveTo(s * 10, -21); g.lineTo(s * 16, -6); g.moveTo(s * 12, -19); g.lineTo(s * 24, -14); g.stroke(); }
  g.restore();
}
const heartPath = g => { g.moveTo(2, 22); g.bezierCurveTo(-14, 12, -24, -2, -18, -12); g.bezierCurveTo(-13, -21, -2, -20, 1, -12); g.bezierCurveTo(5, -21, 18, -21, 20, -10); g.bezierCurveTo(23, 2, 14, 13, 2, 22); g.closePath(); };
function drawHeart(g, squeeze = 0) {
  g.save(); g.scale(1 - squeeze * .1, 1 - squeeze * .12);
  piece(g, g2 => rr(g2, -19, -33, 8, 24, 3.5), '#5b7fd1', { sx: 1.5, sy: 2 });
  for (const [x, h] of [[-3, 8], [3, 9], [9, 7]]) piece(g, g2 => rr(g2, x, -42 - h + 7, 4.5, h, 2), '#e2585b', { sx: 1, sy: 1.5, lw: 1.1, hl: false });
  piece(g, g2 => { g2.moveTo(-7, -12); g2.lineTo(-7, -27); g2.bezierCurveTo(-7, -42, 20, -42, 20, -27); g2.lineTo(20, -14); g2.lineTo(13, -14); g2.lineTo(13, -26); g2.bezierCurveTo(13, -34, 0, -34, 0, -26); g2.lineTo(0, -12); g2.closePath(); }, '#e2585b', { sx: 1.5, sy: 2 });
  g.save(); g.rotate(-.22);
  piece(g, heartPath, ORG.heart.col);
  g.save(); g.translate(-3, 2); g.scale(.55, .55); piece(g, heartPath, '#ec5b62', { shadow: false, lw: .8 }); g.restore();
  g.strokeStyle = 'rgba(74,46,28,.55)'; g.lineWidth = 1.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(4, -12); g.bezierCurveTo(0, 0, 6, 10, 2, 19); g.stroke();
  g.restore(); g.restore();
}
const stomachPath = g => { g.moveTo(-10, -22); g.bezierCurveTo(10, -27, 27, -11, 23, 8); g.bezierCurveTo(19, 25, -4, 27, -19, 19); g.bezierCurveTo(-25, 15, -23, 6, -15, 8); g.bezierCurveTo(-3, 12, 8, 6, 6, -2); g.bezierCurveTo(4, -10, -6, -10, -12, -12); g.closePath(); };
function drawStomach(g) {
  piece(g, g2 => { rr(g2, -16, -40, 9, 22, 4); }, '#f4c39a', { sx: 1.5, sy: 2 });
  piece(g, stomachPath, ORG.stomach.col);
  g.save(); g.beginPath(); stomachPath(g); g.clip(); g.strokeStyle = '#c9783a'; g.lineWidth = 1.5; g.lineCap = 'round';
  for (const [x, y] of [[4, -14], [14, -4], [12, 10], [0, 18]]) { g.beginPath(); g.moveTo(x - 6, y - 3); g.quadraticCurveTo(x, y + 3, x + 6, y - 2); g.stroke(); } g.restore();
}
// мышца-веретено: брюшко с волокнами (hl — полудлина, hw — полуширина, fl — вспышка при сокращении)
function spindle(g, x, y, hl, hw, rot, col = '#d9534f', fl = 0) {
  g.save(); g.translate(x, y); g.rotate(rot);
  const p = gg => { gg.moveTo(-hl, 0); gg.bezierCurveTo(-hl * .4, -hw * 1.35, hl * .4, -hw * 1.35, hl, 0); gg.bezierCurveTo(hl * .4, hw * 1.35, -hl * .4, hw * 1.35, -hl, 0); gg.closePath(); };
  piece(g, p, col, { lw: 1.4, sx: 1.5, sy: 2 });
  g.save(); g.beginPath(); p(g); g.clip(); g.strokeStyle = 'rgba(110,20,20,.3)'; g.lineWidth = 1.2;
  for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(-hl, 0); g.quadraticCurveTo(0, i * hw * .5, hl, 0); g.stroke(); }
  if (fl > 0) { g.fillStyle = `rgba(255,255,255,${fl * .55})`; g.beginPath(); p(g); g.fill(); }
  g.restore(); g.restore();
}
function drawMuscle(g) { // мышца с сухожилиями
  piece(g, gg => { rr(gg, -5, -50, 10, 22, 4); rr(gg, -5, 28, 10, 22, 4); }, '#f3ead8', { sx: 1.5, sy: 2, hl: false });
  spindle(g, 0, 0, 40, 18, PI / 2);
}
const bez = (t, a, b, c, d) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
function drawEyeBig(g, pu = .45) { // глаз спереди: белок, радужка, зрачок нужного размера
  const al = gg => { gg.moveTo(-44, 0); gg.bezierCurveTo(-24, -30, 24, -30, 44, 0); gg.bezierCurveTo(24, 30, -24, 30, -44, 0); gg.closePath(); };
  piece(g, al, '#fffaf0', { hl: false });
  g.save(); g.beginPath(); al(g); g.clip();
  piece(g, gg => gg.arc(0, 0, 20, 0, 7), '#5aa0d8', { shadow: false, lw: 1.4, hl: false });
  g.strokeStyle = 'rgba(30,70,120,.45)'; g.lineWidth = 1.2; const pr = 4 + 12 * pu;
  for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * (pr + 1), Math.sin(a) * (pr + 1)); g.lineTo(Math.cos(a) * 19, Math.sin(a) * 19); g.stroke(); }
  g.fillStyle = INK; g.beginPath(); g.arc(0, 0, pr, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(-6, -7, 3.6, 0, 7); g.fill();
  g.restore();
  g.strokeStyle = INK; g.lineWidth = 2.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(-44, 0); g.bezierCurveTo(-24, -30, 24, -30, 44, 0); g.stroke();
  g.lineWidth = 2.2; for (let i = 1; i <= 5; i++) { const t = i / 6, x = bez(t, -44, -24, 24, 44), y = bez(t, 0, -30, -30, 0); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (t - .5) * 14, y - 9); g.stroke(); }
}
const earPath = gg => { gg.moveTo(-6, 40); gg.bezierCurveTo(-30, 30, -34, -10, -22, -30); gg.bezierCurveTo(-10, -48, 26, -48, 30, -20); gg.bezierCurveTo(33, 0, 14, 8, 12, 22); gg.bezierCurveTo(10, 36, 4, 44, -6, 40); gg.closePath(); };
function drawEarBig(g, wob = 0) { // ушная раковина и проход; wob — дрожание перепонки
  piece(g, earPath, SKIN);
  g.strokeStyle = 'rgba(74,46,28,.6)'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-14, 26); g.bezierCurveTo(-24, 8, -20, -24, 0, -30); g.bezierCurveTo(18, -32, 22, -12, 12, -4); g.stroke();
  g.fillStyle = 'rgba(74,46,28,.75)'; g.beginPath(); g.ellipse(-2, 6, 6 + wob, 8 + wob, .2, 0, 7); g.fill();
}
// быстрые «клеточки» без тени — их на экране много
const blob = (g, path, col, lw = 1.5) => { g.beginPath(); path(g); g.fillStyle = col; g.fill(); g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); };
function redCell(g, x, y, r) { blob(g, gg => gg.arc(x, y, r, 0, 7), '#d8343f'); g.fillStyle = 'rgba(120,10,20,.35)'; g.beginPath(); g.arc(x, y, r * .45, 0, 7); g.fill(); }
function whiteCell(g, x, y, r, t = 0) { blob(g, gg => { for (let i = 0; i <= 24; i++) { const a = i / 24 * PI * 2, k = 1 + .08 * Math.sin(a * 5 + t * 3); i ? gg.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k) : gg.moveTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k); } gg.closePath(); }, '#f3f1ff');
  g.fillStyle = '#9b7fd1'; for (const [dx, dy] of [[-.25, -.1], [.15, -.25], [.2, .2]]) { g.beginPath(); g.arc(x + dx * r, y + dy * r, r * .26, 0, 7); g.fill(); } }
function platelet(g, x, y, r = 7) { blob(g, gg => { gg.moveTo(x - r, y); gg.quadraticCurveTo(x - r * .4, y - r * 1.1, x + r, y - r * .3); gg.quadraticCurveTo(x + r * .6, y + r, x - r, y); gg.closePath(); }, '#f5c84a', 1.3); }
function germ(g, x, y, r, t = 0) { blob(g, gg => { for (let i = 0; i <= 28; i++) { const a = i / 28 * PI * 2, k = i % 2 ? .78 : 1.08; i ? gg.lineTo(x + Math.cos(a + t) * r * k, y + Math.sin(a + t) * r * k) : gg.moveTo(x + Math.cos(a + t) * r * k, y + Math.sin(a + t) * r * k); } gg.closePath(); }, '#7fc96a');
  g.fillStyle = INK; for (const sx of [-1, 1]) { g.beginPath(); g.arc(x + sx * r * .3, y - r * .1, r * .14, 0, 7); g.fill(); } g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - r * .5, y - r * .42); g.lineTo(x - r * .12, y - r * .28); g.moveTo(x + r * .5, y - r * .42); g.lineTo(x + r * .12, y - r * .28); g.stroke(); }
const tonguePath = gg => { gg.moveTo(-30, -26); gg.bezierCurveTo(-10, -32, 10, -32, 30, -26); gg.bezierCurveTo(36, 6, 26, 44, 0, 46); gg.bezierCurveTo(-26, 44, -36, 6, -30, -26); gg.closePath(); };
function drawTongue(g) { // нос сверху, язык снизу
  piece(g, gg => { gg.moveTo(0, -62); gg.bezierCurveTo(8, -56, 14, -46, 18, -38); gg.bezierCurveTo(10, -34, -10, -34, -18, -38); gg.bezierCurveTo(-14, -46, -8, -56, 0, -62); gg.closePath(); }, SKIN);
  g.fillStyle = 'rgba(74,46,28,.7)'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * 6, -38, 3.5, 2.2, 0, 0, 7); g.fill(); }
  piece(g, tonguePath, '#ef7f8d');
  g.strokeStyle = 'rgba(150,40,60,.55)'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(2, 10, 0, 30); g.stroke();
  g.fillStyle = 'rgba(255,220,225,.85)'; const R = rng(7); for (let i = 0; i < 26; i++) { const x = (R() - .5) * 46, y = -18 + R() * 52; if (Math.abs(x) < 4 || Math.abs(x) > 24 - (y > 30 ? (y - 30) : 0)) continue; g.beginPath(); g.arc(x, y, 1.6 + R(), 0, 7); g.fill(); }
}
function drawSkin(g) { // разрез кожи: верхний слой, дерма, жир, волос
  piece(g, gg => rr(gg, -42, 2, 84, 34, 4), '#f7d9a8', { hl: false });
  piece(g, gg => rr(gg, -42, -22, 84, 26, 3), '#f4b0a0', { hl: false, shadow: false });
  piece(g, gg => { gg.moveTo(-42, -22); for (let x = -42; x <= 42; x += 3) gg.lineTo(x, -31 + Math.sin(x * .3) * 1.6); gg.lineTo(42, -22); gg.closePath(); }, SKIN, { hl: false, shadow: false });
  g.fillStyle = 'rgba(200,150,90,.5)'; for (const [x, y] of [[-30, 14], [-14, 24], [6, 12], [24, 24], [34, 10]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  g.strokeStyle = '#d8343f'; g.lineWidth = 2; g.beginPath(); g.moveTo(-42, -8); g.bezierCurveTo(-20, -14, 10, -2, 42, -10); g.stroke(); g.strokeStyle = '#5b7fd1'; g.beginPath(); g.moveTo(-42, -2); g.bezierCurveTo(-16, -6, 14, 4, 42, -4); g.stroke();
  g.fillStyle = '#7a4a2a'; g.beginPath(); g.ellipse(-12, -6, 4, 6, 0, 0, 7); g.fill(); g.strokeStyle = '#7a4a2a'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-12, -8); g.quadraticCurveTo(-10, -40, -2, -60); g.stroke();
  g.strokeStyle = '#e6b84a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(18, 30); g.quadraticCurveTo(26, 4, 16, -16); g.stroke(); g.fillStyle = '#e6b84a'; g.beginPath(); g.arc(16, -17, 2.6, 0, 7); g.fill();
}
const dropPath = gg => { gg.moveTo(0, -46); gg.bezierCurveTo(10, -26, 34, -2, 34, 18); gg.bezierCurveTo(34, 38, 18, 48, 0, 48); gg.bezierCurveTo(-18, 48, -34, 38, -34, 18); gg.bezierCurveTo(-34, -2, -10, -26, 0, -46); gg.closePath(); };
function drawBlood(g) { piece(g, dropPath, '#d8343f'); redCell(g, -10, 14, 9); redCell(g, 12, 26, 8); whiteCell(g, 10, 2, 8); platelet(g, -12, 34, 5); }
function drawGerms(g, t = 0) { whiteCell(g, -12, 4, 30, t); germ(g, 26, -22, 14, t); germ(g, 30, 22, 10, -t); }
// кость: два набалдашника и стержень (рисуется объединением — контур только снаружи)
function drawGut(g) { // толстая кишка рамкой, внутри петли тонкой
  g.lineCap = 'round'; g.lineJoin = 'round';
  const tube = (pts, w, col) => { const path = (dx, dy) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x + dx, y + dy) : g.moveTo(x + dx, y + dy)); }; path(2, 3); g.strokeStyle = SH; g.lineWidth = w + 3; g.stroke(); path(0, 0); g.strokeStyle = INK; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
  tube([[-28, 36], [-33, -26], [33, -26], [33, 30], [8, 38]], 13, '#d98f6e');
  g.strokeStyle = 'rgba(120,50,30,.5)'; g.lineWidth = 1.3; for (const [x, y, h] of [[-32.4, 12, 1], [-31.6, -6, 1], [-14, -26, 0], [6, -26, 0], [33, -6, 1], [33, 14, 1]]) { g.beginPath(); if (h) { g.moveTo(x - 5.5, y); g.lineTo(x + 5.5, y); } else { g.moveTo(x, y - 5.5); g.lineTo(x, y + 5.5); } g.stroke(); }
  const sm = []; for (let i = 0; i <= 80; i++) { const t = i / 80; sm.push([18 * Math.sin(t * PI * 5), -14 + t * 40]); }
  tube(sm, 7, '#f2a7a0');
}
function drawTeeth(g) { // рот с двумя рядами зубов
  piece(g, gg => gg.ellipse(0, 0, 44, 30, 0, 0, 7), '#d4606a');
  g.save(); g.beginPath(); g.ellipse(0, 0, 36, 22, 0, 0, 7); g.fillStyle = '#6b1f2a'; g.fill(); g.clip();
  g.fillStyle = '#e8838c'; g.beginPath(); g.ellipse(0, 20, 22, 10, 0, 0, 7); g.fill();
  for (const row of [-1, 1]) for (let i = 0; i < 6; i++) { const x = -27.5 + i * 11, h = i === 0 || i === 5 ? 11 : 13, y = row < 0 ? -21 : 21 - h; g.beginPath(); rr(g, x - 5, y, 10, h, 3); g.fillStyle = '#fffaf0'; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.1; g.stroke(); }
  g.restore();
}
const NERVE = [[0, -140], [0, -56], [12, -56], [80, -40], [150, -10]]; // мозг → спинной мозг → рука → палец
function alongPath(P, k) { const seg = []; let tot = 0; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(d); tot += d; } let d = clamp(k, 0, 1) * tot; for (let i = 0; i < seg.length; i++) { if (d <= seg[i]) { const t = d / seg[i]; return [lerp(P[i][0], P[i + 1][0], t), lerp(P[i][1], P[i + 1][1], t)]; } d -= seg[i]; } return P[P.length - 1]; }
function drawNerves(g, t = 0) { // нейрон: тело, дендриты, длинный отросток с оболочкой
  const sx = -22, sy = -16, ex = 26, ey = 32; g.lineCap = 'round';
  const br = (x, y, a, len, d, pass) => { const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; g.lineWidth = 1.2 + d * 1.3 + (pass ? 0 : 2.2); g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); if (d > 0) { br(x2, y2, a - .5, len * .6, d - 1, pass); br(x2, y2, a + .5, len * .6, d - 1, pass); } };
  for (const pass of [0, 1]) {
    g.strokeStyle = pass ? '#f5c84a' : INK;
    for (let i = 0; i < 6; i++) br(sx, sy, PI * .82 + i * .44, 14, 2, pass);
    g.lineWidth = pass ? 3.4 : 6; g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
    for (let i = -1; i <= 1; i++) br(ex, ey, .85 + i * .6, 7, 1, pass);
  }
  const ang = Math.atan2(ey - sy, ex - sx);
  for (let i = 0; i < 3; i++) { const k = .3 + i * .22; g.save(); g.translate(lerp(sx, ex, k), lerp(sy, ey, k)); g.rotate(ang); piece(g, gg => rr(gg, -6, -4, 12, 8, 4), '#fff1cf', { shadow: false, lw: 1.1 }); g.restore(); }
  piece(g, gg => gg.arc(sx, sy, 12, 0, 7), '#f5c84a'); g.fillStyle = 'rgba(150,90,10,.5)'; g.beginPath(); g.arc(sx - 1, sy - 1, 4.5, 0, 7); g.fill();
  const k = (t * .7) % 1, px = lerp(sx, ex, k), py = lerp(sy, ey, k); g.fillStyle = 'rgba(255,240,120,.55)'; g.beginPath(); g.arc(px, py, 7, 0, 7); g.fill(); g.fillStyle = '#fff6b0'; g.beginPath(); g.arc(px, py, 3.2, 0, 7); g.fill();
}

const liverPath = gg => { gg.moveTo(-42, -12); gg.bezierCurveTo(-30, -32, 22, -32, 42, -20); gg.bezierCurveTo(47, -12, 32, 4, 12, 14); gg.bezierCurveTo(-10, 25, -36, 20, -42, 4); gg.closePath(); };
function drawLiver(g) { piece(g, liverPath, '#a0463c'); g.strokeStyle = 'rgba(60,20,10,.45)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-2, -27); g.quadraticCurveTo(2, -4, -4, 18); g.stroke(); piece(g, gg => gg.ellipse(-14, 18, 7, 10, .4, 0, 7), '#7fb24f', { lw: 1.2 }); }
function drawKidneys(g) { // две «фасолины», мочеточники и мочевой пузырь
  g.lineCap = 'round';
  for (const s of [-1, 1]) { g.strokeStyle = INK; g.lineWidth = 4.5; g.beginPath(); g.moveTo(s * 13, -4); g.quadraticCurveTo(s * 8, 14, s * 5, 28); g.stroke(); g.strokeStyle = '#f3d37a'; g.lineWidth = 2.4; g.stroke(); }
  for (const s of [-1, 1]) { piece(g, gg => gg.ellipse(s * 24, -10, 14, 21, s * .15, 0, 7), '#b5523f'); g.fillStyle = '#e9a08a'; g.beginPath(); g.ellipse(s * 12, -6, 4.5, 7, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.2; g.stroke(); }
  piece(g, gg => gg.ellipse(0, 33, 13, 10, 0, 0, 7), '#f3d37a');
}
function drawJoints(g) { // колено: две кости, хрящ и сумка сустава
  g.save(); g.scale(.74, .74); g.save(); g.translate(0, -54); drawBone(g, 47, 16); g.restore(); g.save(); g.translate(0, 7); drawBone(g, 47, 14); g.restore();
  for (const y of [-6, 6]) piece(g, gg => gg.ellipse(0, y, 15, 3.4, 0, 0, 7), '#bfe0f0', { shadow: false, lw: 1 });
  g.strokeStyle = 'rgba(90,160,216,.8)'; g.lineWidth = 2; g.setLineDash([4, 3]); g.beginPath(); g.ellipse(0, 0, 22, 17, 0, 0, 7); g.stroke(); g.setLineDash([]); g.restore();
}
const moonPath = gg => { gg.arc(0, 0, 28, -1.2, 1.2, true); gg.arc(14, 0, 26.4, 1.719, 4.564, false); gg.closePath(); };
function drawSleep(g, t = 0) { // месяц с закрытыми глазами и «Zzz»
  piece(g, moonPath, '#ffd86b'); g.strokeStyle = INK; g.lineWidth = 1.8; g.lineCap = 'round';
  g.beginPath(); g.arc(-15, -6, 4, .2, PI - .2); g.stroke(); g.beginPath(); g.arc(-12, 9, 5, .3, PI - .3); g.stroke();
  for (let i = 0; i < 3; i++) { const k = (t * .5 + i / 3) % 1; g.globalAlpha = Math.sin(k * PI); text(g, 'z', 16 + i * 8 + k * 6, -14 - i * 9 - k * 10, 10 + i * 4, '#7d8fd8'); } g.globalAlpha = 1;
}

const bonePath = (len, w) => g => { const k = w * .62; g.rect(-w / 2, k * .6, w, len - k * 1.2); for (const y of [0, len]) for (const s of [-1, 1]) { g.moveTo(s * w * .42 + k, y); g.arc(s * w * .42, y, k, 0, PI * 2); } };
const drawBone = (g, len, w) => piece(g, bonePath(len, w), BONE, { hl: false, lw: 1.3 });

// ═════════ Тело на развороте ═════════
const bodyPath = g => { // единый силуэт: голова, шея, туловище, руки, ноги
  g.moveTo(42, -395); g.arc(0, -395, 42, 0, PI * 2);
  rr(g, -14, -362, 28, 30, 6);
  rr(g, -62, -342, 124, 178, 34);
  for (const s of [-1, 1]) { g.save && 0; }
  g.moveTo(-64, -330); g.lineTo(-88, -322); g.quadraticCurveTo(-100, -318, -100, -300); g.lineTo(-104, -186); g.quadraticCurveTo(-104, -172, -92, -172); g.quadraticCurveTo(-80, -172, -80, -186); g.lineTo(-74, -290); g.lineTo(-60, -292); g.closePath();
  g.moveTo(64, -330); g.lineTo(88, -322); g.quadraticCurveTo(100, -318, 100, -300); g.lineTo(104, -186); g.quadraticCurveTo(104, -172, 92, -172); g.quadraticCurveTo(80, -172, 80, -186); g.lineTo(74, -290); g.lineTo(60, -292); g.closePath();
  rr(g, -50, -200, 44, 196, 18); rr(g, 6, -200, 44, 196, 18);
};
// где органы на теле (центр и размер для касаний)
const SPOT = { brain: [0, -402, 36, 26], lungs: [0, -282, 48, 46], heart: [12, -268, 22, 22], stomach: [14, -212, 28, 24], bones: [-28, -110, 24, 70],
  muscles: [92, -262, 14, 34], eye: [15, -378, 10, 9], ear: [-42, -386, 9, 13], tongue: [0, -366, 13, 9], skin: [-92, -215, 14, 30], blood: [-36, -230, 16, 18], germs: [92, -178, 14, 12],
  gut: [-2, -170, 26, 18], liver: [-22, -232, 20, 11], kidneys: [30, -190, 9, 12], joints: [28, -72, 12, 12], teeth: [0, -368, 12, 7], nerves: [-90, -262, 11, 30], sleep: [0, -380, 30, 10] };
const SIDE = { brain: -1, lungs: -1, heart: 1, stomach: 1, bones: -1, muscles: 1, eye: 1, ear: -1, tongue: 1, skin: -1, blood: -1, germs: 1, gut: -1, liver: -1, kidneys: 1, joints: 1, teeth: -1, nerves: -1, sleep: 1 };
const FIGORG = ['lungs', 'heart', 'stomach', 'brain']; // нарисованы на фигуре в главе «Внутри», без кольца
function drawBodyFigure(g, opts = {}) {
  piece(g, bodyPath, SKIN, { hl: false, sx: 4, sy: 6, blur: 7 });
  // шорты и волосы — отдельные слои бумаги
  piece(g, g2 => { g2.moveTo(-56, -200); g2.lineTo(56, -200); g2.lineTo(56, -140); g2.lineTo(8, -140); g2.lineTo(2, -168); g2.lineTo(-2, -168); g2.lineTo(-8, -140); g2.lineTo(-56, -140); g2.closePath(); }, '#4a7bd0');
  piece(g, g2 => { g2.moveTo(-43, -398); g2.bezierCurveTo(-46, -440, 40, -450, 44, -404); g2.bezierCurveTo(30, -420, 0, -428, -18, -416); g2.bezierCurveTo(-30, -410, -38, -400, -43, -398); g2.closePath(); }, '#7a4a2a');
  // кости на руках и ногах
  for (const s of [-1, 1]) { g.save(); g.translate(s * 90, -300); g.rotate(-s * .03); drawBone(g, 110, 9); g.restore(); g.save(); g.translate(s * 28, -128); drawBone(g, 112, 12); g.restore(); }
  if (!opts.noOrgans) {
    g.save(); g.translate(0, -282); drawLungs(g); g.restore();
    g.save(); g.translate(12, -268); drawHeart(g); g.restore();
    g.save(); g.translate(14, -212); g.scale(.95, .95); drawStomach(g); g.restore();
    g.save(); g.translate(0, -402); g.scale(.95, .95); drawBrain(g); g.restore();
  }
  // лицо
  g.fillStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 15, -378, 3.2, 4, 0, 0, 7); g.fill(); }
  g.strokeStyle = INK; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.arc(0, -370, 9, .25, PI - .25); g.stroke();
  g.fillStyle = 'rgba(232,110,100,.35)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 26, -366, 6, 4, 0, 0, 7); g.fill(); }
}

function drawSkull(g, x = 0, y = 0, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  piece(g, gg => { gg.moveTo(26, 0); gg.arc(0, 0, 26, 0, PI * 2); rr(gg, -15, 10, 30, 20, 7); }, BONE, { hl: false, lw: 1.3 });
  g.fillStyle = INK; for (const sx of [-10, 10]) { g.beginPath(); g.ellipse(sx, 2, 6.5, 7.5, 0, 0, 7); g.fill(); }
  g.beginPath(); g.moveTo(0, 9); g.lineTo(-3, 15); g.lineTo(3, 15); g.closePath(); g.fill();
  g.strokeStyle = INK; g.lineWidth = 1.3; for (let i = -9; i <= 9; i += 4.5) { g.beginPath(); g.moveTo(i, 21); g.lineTo(i, 28); g.stroke(); }
  g.restore();
}
export const ORGDRAW = { brain: drawBrain, lungs: drawLungs, heart: drawHeart, stomach: drawStomach, muscles: drawMuscle, eye: drawEyeBig, ear: drawEarBig, tongue: drawTongue, skin: drawSkin, blood: drawBlood, germs: drawGerms, gut: drawGut, teeth: drawTeeth, nerves: drawNerves, liver: drawLiver, kidneys: drawKidneys, joints: drawJoints, sleep: drawSleep,
  bones: (g) => drawSkull(g, 0, -6, 0.9) };
export { bodyPath, drawBodyFigure, piece, rr, INK, SKIN, BONE };
export const setFlat = (v) => { FLAT = v; };
