// Fire as a particle system on the GPU: every particle is one of the painted flames (flames.webp, 3x3). It is born low, stretches, bends in moving noise,
// is eaten away from the edges (dissolve by a threshold, not by fading) and cools from yellow to dark red. The game copies the finished picture into its own canvas.
// At rest there is only a bed of smouldering coals (coals.webp, three maps); a win makes it glow and the flames break out of it.
// The picture holds two strips of the same width: the upper BACK units (the whole grid) burn behind the symbols, the lower FRONT units in front of the bottom row.
export const WIDE = 976, BACK = 804, FRONT = 330;
const VS = `attribute vec2 p; attribute vec2 u; attribute vec4 a; attribute vec2 b; uniform vec2 s; varying vec2 vu; varying vec4 va; varying vec2 vb;
void main(){ vu=u; va=a; vb=b; gl_Position=vec4(p.x/s.x*2.-1., p.y/s.y*2.-1., 0., 1.); }`;
// a = cell, age 0..1, seed, strength; b = kind (0 flame, 1 ember, 2 glow, 3 coals), torn off
const FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D T, N, C; uniform float t; varying vec2 vu; varying vec4 va; varying vec2 vb;
void main(){
  float age=va.y, seed=va.z; vec2 u=vu;
  if(vb.x>2.5){   // coals: the air walks over them, every coal breathes at its own pace
    vec2 q=vec2(u.x,(1.-u.y)*.996+.002)/vec2(1.,3.); float lump=texture2D(C,q).r, g=texture2D(C,q+vec2(0.,.33333)).r, id=texture2D(C,q+vec2(0.,.66667)).r;
    float air=texture2D(N,u*vec2(.62,.5)+vec2(t*.02,-t*.035)).r*.65+texture2D(N,u*vec2(1.5,1.2)+vec2(-t*.03,-t*.05)).g*.35, own=.5+.5*sin(t*(.5+id*1.4)+id*40.);
    float blaze=smoothstep(.48,.80,va.w), k=g*g*(mix(.24,.50,blaze)+mix(1.7,1.15,blaze)*smoothstep(.45,.76,air)+.22*own*id)*va.w; k+=g*g*max(0.,va.w-.9)*.5;   // at rest most cracks are dark: only a few places smoulder
    vec3 c=vec3(.86,.13,.025)*k+vec3(.62,.30,.06)*k*k*.75*blaze+lump*vec3(.122,.117,.116)*(.75+va.w*.45)+lump*vec3(.30,.07,.02)*max(0.,va.w-.5)*(.4+air);
    gl_FragColor=vec4(c*mix(.52,.85,blaze),1.); return; }
  if(vb.x>1.5){ float d=length(u-.5)*2.; float k=max(0.,1.-d); gl_FragColor=vec4(vec3(1.,.30,.07)*k*k*va.w,1.); return; }
  if(vb.x>.5){ float d=length(u-.5)*2.; float k=max(0.,1.-d); vec3 c=mix(vec3(1.,.80,.42),vec3(1.,.26,.05),age); gl_FragColor=vec4(c*(k*k*.8+smoothstep(.45,.2,d))*va.w,1.); return; }
  float h=u.y; vec2 n=texture2D(N,vec2(u.x*.45+seed,u.y*.42-t*.42+seed*3.1)).rg-.5, m=texture2D(N,vec2(u.x*1.3+seed*2.3,u.y*1.05-t*.95)).rg-.5;
  vec2 q=u+(n*.34+m*.13)*(.12+h*.95); if(vb.y>.5) q=vec2(.22,.46)+q*vec2(.56,.54); q=clamp(q,.012,.988);
  float c=floor(va.x+.5); vec3 col=texture2D(T,(vec2(mod(c,3.),floor(c/3.))+vec2(q.x,1.-q.y))/3.).rgb;
  float l=max(col.r,max(col.g,col.b)), e=texture2D(N,vec2(u.x*.8+seed*1.7,u.y*.75-t*.5)).r;
  float thr=mix(-.35,1.12,pow(age,1.35))+h*.16*age, k=smoothstep(thr,thr+.30,l*.62+e*.50);
  float side=smoothstep(0.,.12,u.x)*smoothstep(0.,.12,1.-u.x)*smoothstep(0.,.05,1.-u.y)*smoothstep(0.,.06,u.y)*(vb.y>.5?smoothstep(0.,.4,u.y+n.y*.5):1.);
  col*=mix(vec3(1.12,.92,.70),vec3(1.,.34,.10),smoothstep(.15,1.,age*.8+h*.35));
  col+=vec3(.55,.12,.01)*l*(1.-smoothstep(0.,.28,abs(l*.62+e*.50-thr-.12)))*age;
  gl_FragColor=vec4(col*k*side*va.w*.82,1.);
}`;
const FL = 10, MAX = 420;
export function makeFlame(img, coals) {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'low-power' }); if (!gl) return null;
  let ok = true; cv.addEventListener('webglcontextlost', () => { ok = false; });
  const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  let pr; try { pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; } catch { return null; }
  gl.useProgram(pr); const tex = (unit, src, wrap) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, a, b); src(); };
  tex(0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img), gl.CLAMP_TO_EDGE);
  tex(2, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, coals), gl.CLAMP_TO_EDGE);
  { // tileable noise, three octaves, two independent channels
    const Z = 128, d = new Uint8Array(Z * Z * 4), oct = [4, 9, 19].map((f) => [f, [0, 1].map(() => Float32Array.from({ length: f * f }, Math.random))]), sm = (x) => x * x * (3 - 2 * x);
    for (let y = 0; y < Z; y++) for (let x = 0; x < Z; x++) for (const ch of [0, 1]) { let v = 0, w = 0, a = 1; for (const [f, g] of oct) { const u = x / Z * f, q = y / Z * f, i = Math.floor(u), j = Math.floor(q), fx = sm(u - i), fy = sm(q - j), G = (p, r) => g[ch][(r % f) * f + (p % f)]; v += a * ((G(i, j) * (1 - fx) + G(i + 1, j) * fx) * (1 - fy) + (G(i, j + 1) * (1 - fx) + G(i + 1, j + 1) * fx) * fy); w += a; a *= 0.5; } d[(y * Z + x) * 4 + ch] = Math.max(0, Math.min(1, (v / w - 0.5) * 1.5 + 0.5)) * 255; d[(y * Z + x) * 4 + 3] = 255; }
    tex(1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, Z, Z, 0, gl.RGBA, gl.UNSIGNED_BYTE, d), gl.REPEAT); }
  const U = (n) => gl.getUniformLocation(pr, n); gl.uniform1i(U('T'), 0); gl.uniform1i(U('N'), 1); gl.uniform1i(U('C'), 2); const uS = U('s'), uT = U('t'); gl.uniform2f(uS, WIDE, BACK + FRONT);
  const buf = new Float32Array(MAX * 6 * FL); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
  [['p', 2, 0], ['u', 2, 2], ['a', 4, 4], ['b', 2, 8]].forEach(([n, k, o]) => { const l = gl.getAttribLocation(pr, n); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, FL * 4, o * 4); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);   // "screen": flames add up but never burn out to white
  const R = Math.random, P = []; let n = 0, time = R() * 50, due = [0, 0, 0, 0, 0], col = null, hearths = [], thin = 1;
  // the pit is not even: slow waves of height walk along it
  const wave = (x) => 0.72 + 0.28 * Math.sin(x * 0.0105 + time * 0.55) * Math.sin(x * 0.0043 - time * 0.37 + 2) + 0.16 * Math.sin(x * 0.027 - time * 1.3);
  const seq = [R(), R(), R()], even = (i) => ((seq[i] = (seq[i] + 0.618034 + (R() - 0.5) * 0.06) % 1) * 1.04 - 0.02) * WIDE;   // golden ratio steps: random to the eye, but no bald spots
  function quad(x, y, w, h, bend, flip, a0, a1, a2, a3, kind, foot, torn = 0) {
    if (n >= MAX) return; const c = [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 0], [0.5, 1], [-0.5, 1]]; let o = n++ * 6 * FL;
    for (const [i, j] of c) { buf[o++] = x + i * w + j * bend; buf[o++] = y + (j - foot) * h; buf[o++] = flip ? 0.5 - i : 0.5 + i; buf[o++] = j; buf[o++] = a0; buf[o++] = a1; buf[o++] = a2; buf[o++] = a3; buf[o++] = kind; buf[o++] = torn; }
  }
  const born = (o) => { if (P.length < MAX - 20) P.push({ t: 0, f: R() < 0.5, c: Math.floor(R() * 9), s: R() * 7, bend: 0, ...o }); };
  return {
    cv, get ok() { return ok; },
    size(k) { const w = Math.min(976, Math.max(320, Math.round(WIDE * k))), h = Math.round(w * (BACK + FRONT) / WIDE); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); } },
    quality(v) { thin = v; },   // 1 = all the flames, less on slow devices
    column(x, w, force) { col = force > 0 ? { x, w, force } : null; },   // a pillar of fire in one place (the column everybody is waiting for)
    burn(x, y, sec) { hearths.push({ x, y, till: time + sec }); },   // a winning symbol: fire comes out from behind it, from its own lower edge
    puff(x, y, k = 1) { for (let i = 0; i < 5 * k; i++) born({ k: 1, front: false, x: x + (R() - 0.5) * 110, y, u: (R() - 0.5) * 90, v: 150 + R() * 260, w: 7 + R() * 8, life: 0.7 + R() * 0.8, a: 1 }); },
    draw(dt, heat) {
      time += dt; const hot = Math.min(1.3, heat), fl = Math.max(0, Math.min(1, (hot - 0.42) / 0.3)), many = (i, rate, f) => { due[i] += rate * dt * thin; while (due[i] >= 1) { due[i]--; f(); } };
      const flame = (front, x, big, y0 = 0, dimmer = 1) => { const wv = wave(x), h = (front ? 58 + 90 * hot : 170 + 330 * hot) * wv * (0.75 + R() * 0.5) * big, w = Math.max(front ? 120 : 150, h * (0.62 + R() * 0.3)); born({ k: 0, front, x, y: y0 + (front ? -16 : -14), u: (R() - 0.5) * 26, v: 6 + 20 * R(), w, h, grow: 0.5 + R() * 0.2, life: (front ? 0.62 : 0.8) + R() * 0.45, a: (front ? 0.7 + 0.2 * Math.min(1, hot) : 0.62 + 0.3 * Math.min(1, hot)) * dimmer * 0.62, sway: (R() - 0.5) * 46 }); };
      many(0, 30 * fl, () => flame(false, even(0), 1)); many(1, 38 * fl, () => flame(true, even(1), 1));
      many(4, 46 * fl, () => { const row = 1 + Math.floor(R() * 4); flame(false, even(2), 1.05, row * 160 + R() * 75, 0.5 + 0.2 * Math.min(1, hot)); });   // behind every row: seen in the gaps between the symbols
      hearths = hearths.filter((q) => q.till > time); const each = Math.min(15, 150 / Math.max(1, hearths.length)) * dt; for (const q of hearths) if (R() < each) { const h = 215 + R() * 90, w = 150 + R() * 50; born({ k: 0, front: false, x: q.x + (R() - 0.5) * 74, y: q.y - 8, u: (R() - 0.5) * 20, v: 14 + 26 * R(), w, h, grow: 0.45, life: 0.42 + R() * 0.3, a: 0.95, sway: (R() - 0.5) * 50 }); if (R() < 0.6) born({ k: 1, front: false, x: q.x + (R() - 0.5) * 130, y: q.y + 30 + R() * 90, u: (R() - 0.5) * 120, v: 160 + R() * 240, w: 5 + R() * 6, life: 0.6 + R() * 0.7, a: 1 }); }
      many(2, 32 * fl, () => { const x = R() * WIDE, h = (90 + 150 * hot) * wave(x); born({ k: 0, front: R() < 0.3, x, y: h * (0.35 + R() * 0.3), u: (R() - 0.5) * 60, v: 170 + 190 * R() * (0.6 + hot), w: 46 + R() * 60, h: 70 + R() * 90, grow: 0.7, life: 0.4 + R() * 0.35, age0: 0.34, a: 0.75, sway: (R() - 0.5) * 60 }); });   // tongues that tear off and fly up
      many(3, 9 + 45 * hot, () => born({ k: 1, front: fl > 0 && R() < 0.4, x: R() * WIDE, y: 10 + R() * (fl ? 60 : 640), u: (R() - 0.5) * 60, v: 60 + R() * 230 * (0.35 + hot * 0.8), w: 4.5 + R() * 6, life: 0.9 + R() * 1.3, a: 0.9 }));
      if (col) { const f = col.force; for (let k = 0; k < 2; k++) if (R() < dt * 15 * f) { const x = col.x + (R() - 0.5) * col.w * 0.7; flame(k === 1, x, k ? 2.1 : 1.9 + R() * 0.5); } if (R() < dt * 60 * f) born({ k: 1, front: false, x: col.x + (R() - 0.5) * col.w, y: 20 + R() * 80, u: (R() - 0.5) * 80, v: 280 + R() * 320, w: 6 + R() * 7, life: 0.8 + R() * 0.8, a: 1 }); }
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i]; p.t += dt / p.life; if (p.t >= 1) { P[i] = P[P.length - 1]; P.pop(); continue; }
        if (p.k) { p.u += (Math.sin(time * 5 + p.s * 9) * 190 - p.u * 0.9) * dt; p.v *= 1 - 0.35 * dt; } p.x += p.u * dt; p.y += p.v * dt;
      }
      n = 0; let mid = 0;
      for (const front of [true, false]) {
        const base = front ? 0 : FRONT, top = front ? FRONT : FRONT + BACK;
        if (!front) { quad(WIDE / 2, base, WIDE, BACK, 0, false, 0, 0, 0, 0.41 + 0.32 * Math.min(1, hot), 3, 0); for (const q of hearths) quad(q.x, base + q.y + 60, 300, 300, 0, false, 0, 0, 0, 0.5 * Math.min(1, (q.till - time) * 3), 2, 0.5); }
        for (let i = 0; i < 6; i++) { const x = (i + 0.5) * WIDE / 6, z = 300 + 60 * Math.sin(time * 3 + i * 2); quad(x, base, z * 1.5, z * (front ? 0.7 : 0.8 + hot), 0, false, 0, 0, 0, (0.05 + 0.24 * fl) * wave(x), 2, 0.5); }
        for (const p of P) {
          if (p.front !== front) continue; const t = p.t;
          if (p.k) { const st = 1 + Math.min(2, Math.abs(p.v) / 220); if (base + p.y < top - p.w) quad(p.x, base + p.y, p.w * 2, p.w * 2 * st, p.u * 0.05, false, 0, t, p.s, p.a * Math.min(1, t * 8) * (1 - t) * (0.65 + 0.35 * Math.sin(time * 19 + p.s * 30)), 1, 0.5); continue; }
          const gr = p.grow + (1.12 - p.grow) * (1 - (1 - t) * (1 - t)), h = Math.min(p.h * gr, top - base - Math.max(0, p.y) - 2); if (h < 8) continue;
          quad(p.x, base + p.y, p.w * (0.86 + 0.2 * t), h, p.sway * t, p.f, p.c, (p.age0 || 0) + t * (1 - (p.age0 || 0)), p.s, p.a * Math.min(1, t * 7), 0, 0, p.age0 ? 1 : 0);
        }
        if (front) mid = n;
      }
      gl.uniform1f(uT, time % 400); gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf.subarray(0, n * 6 * FL)); gl.clearColor(0, 0, 0, 1); gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.SCISSOR_TEST); const cut = Math.round(cv.height * FRONT / (BACK + FRONT));
      gl.scissor(0, 0, cv.width, cut); gl.drawArrays(gl.TRIANGLES, 0, mid * 6); gl.scissor(0, cut, cv.width, cv.height - cut); gl.drawArrays(gl.TRIANGLES, mid * 6, (n - mid) * 6);
    },
  };
}
