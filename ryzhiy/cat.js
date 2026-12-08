// Кот: скелет, шерсть слоями, морда, позы. Лапы ставятся сами (IK), позы — наборы чисел, между ними кот перетекает
import * as T from './lib/three.module.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion();
const strands = () => { const n = 128, d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = Math.random() * 255; d[i * 4 + 1] = Math.random() * 255; d[i * 4 + 3] = 255; } const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
function furMaterial(h, tex, face) {
  const m = new T.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uFur = { value: tex }; s.uniforms.uH = { value: h }; s.uniforms.uFace = { value: face };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float len; uniform float uH; varying vec3 vB; varying vec3 vBN; varying float vL;')
      .replace('#include <begin_vertex>', `vec3 fl = position.z > 1.0 && position.y > 1.62 ? normalize(position - vec3(0.0, 1.98, 2.0)) : normalize(vec3(0.0, -0.75, -1.0)); fl -= normal * dot(fl, normal);
      vB = position; vBN = normal; vL = len; vec3 transformed = position + normal * len * uH * (1.0 - 0.35 * uH) + fl * len * uH * uH * 0.75;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uFur; uniform sampler2D uFace; uniform float uH; varying vec3 vB; varying vec3 vBN; varying float vL;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      float fk = smoothstep(1.28, 1.42, vB.z) * smoothstep(1.66, 1.74, vB.y) * smoothstep(0.02, 0.3, vBN.z) * smoothstep(2.62, 2.52, vB.y) * (1.0 - smoothstep(0.1, 0.2, vB.y - 2.36) * smoothstep(0.1, 0.2, abs(vB.x))); if (fk > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(uFace, vec2((vB.x + 0.8) / 1.6, (vB.y - 1.6) / 1.1)).rgb, fk);
      vec3 w = pow(abs(vBN), vec3(4.0)); w /= w.x + w.y + w.z; vec3 q = vB * 0.34;
      vec2 a = texture2D(uFur, q.zy * vec2(0.75, 1.0)).rg * w.x + texture2D(uFur, q.xz * vec2(1.0, 0.75)).rg * w.y + texture2D(uFur, q.xy).rg * w.z;
      vec2 b = texture2D(uFur, q.zy * 0.17).rg * w.x + texture2D(uFur, q.xz * 0.17).rg * w.y + texture2D(uFur, q.xy * 0.17).rg * w.z;
      float f = a.x * 0.72 + b.x * 0.28; if (uH > 0.0 && (f < 0.2 + uH * 0.55 || vL < 0.022)) discard;
      diffuseColor.rgb *= mix(0.62, 1.12, vL < 0.03 ? 0.8 : uH) * (0.88 + 0.24 * a.y);`);
  };
  m.customProgramCacheKey = () => 'fur'; return m;
}
// морда: рисунок шерсти по точкам, вид спереди (x −0.8…0.8, y 1.6…2.7). Несимметричный, как у живого Барсика
function faceTexture() {
  const w = 640, h = 440, d = new Uint8Array(w * h * 4), ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, k) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * k), seg = (x, y, a, b, c, e) => { const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2))); return Math.hypot(x - a - (c - a) * t, y - b - (e - b) * t); };
  const G = [0.74, 0.51, 0.32], D = [0.5, 0.29, 0.15], L = [0.86, 0.69, 0.5], WH = [0.98, 0.96, 0.93], P = [0.66, 0.46, 0.43], K = [0.2, 0.13, 0.1], rnd = new Float32Array(4096).map(() => Math.random() - 0.5);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let x = -0.8 + i / w * 1.6, y = 1.6 + j / h * 1.1; const an = Math.atan2(y - 1.98, x), rr = Math.hypot(x, y - 1.98), n = rnd[(Math.floor(an * 70) * 31 + Math.floor(rr * 16) * 7 + 4096 * 8) & 4095]; const X0 = Math.abs(x), Y0 = y; x += n * 0.018; y += n * 0.026;
    const ax = Math.abs(x), eye = Math.hypot((ax - 0.232) / 1.06, y - 2.162); let c = mix(G, L, 0.75 * ss(0.3, 0.5, ax) * ss(2.3, 2.1, y) + 0.2);
    const top = Math.max(...[[0.05, 2.3, 0.07, 2.62], [0.12, 2.27, 0.2, 2.6], [0.0, 2.42, 0.0, 2.65]].map((q) => ss(0.032, 0.012, seg(ax, y, ...q)))), side = Math.max(...[[0.37, 2.15, 0.72, 2.09], [0.36, 2.06, 0.66, 1.95], [0.3, 2.32, 0.42, 2.36]].map((q) => ss(0.036, 0.012, seg(ax, y, ...q)))); c = mix(c, D, 0.62 * Math.max(top, side));
    c = mix(c, L, 0.8 * ss(0.17, 0.135, eye));
    let wh = Math.max(ss(0.02, -0.03, y - (2.04 - Math.max(0, ax - 0.16) * 0.62)), ss(0.055, 0.025, seg(x, y, -0.06, 2.0, -0.085, 2.4) + Math.max(0, y - 2.2) * 0.1)); c = mix(c, WH, wh);
    c = mix(c, G, 0.95 * ss(0.062, 0.034, seg(x, y, 0.045, 2.05, 0.05, 2.36))); c = mix(c, G, 0.75 * ss(0.055, 0.02, Math.hypot(x + 0.175, (y - 1.965) * 1.2)) * (0.85 + n * 0.5));
    c = mix(c, P, 0.8 * ss(0.014, 0.004, Math.min(seg(X0, Y0, 0, 1.97, 0, 1.862), seg(X0, Y0, 0, 1.862, 0.05, 1.842), seg(X0, Y0, 0.05, 1.842, 0.1, 1.85)))); c = mix(c, K, 0.85 * ss(0.12, 0.106, eye)); c = mix(c, K, 0.7 * ss(0.022, 0.008, seg(ax, y, 0.135, 2.11, 0.108, 2.075)));
    const o = (j * w + i) * 4; for (let q = 0; q < 3; q++) d[o + q] = 255 * c[q]; d[o + 3] = 255;
  }
  const t = new T.DataTexture(d, w, h); t.colorSpace = T.SRGBColorSpace; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
function eyeTexture() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
  const draw = (p) => { g.fillStyle = '#20140c'; g.fillRect(0, 0, 256, 256); const r = g.createRadialGradient(128, 138, 20, 128, 128, 112); r.addColorStop(0, '#d3dcc0'); r.addColorStop(0.55, '#a9b89c'); r.addColorStop(0.9, '#7d8f78'); r.addColorStop(1, '#2b3428'); g.fillStyle = r; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill();
    g.fillStyle = '#0b0806'; g.beginPath(); g.ellipse(128, 128, 20 + 64 * p, 88 - 4 * p, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(100, 88, 21, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(160, 166, 11, 0, 7); g.fill(); tex.needsUpdate = true; };
  draw(0.46); return { tex, draw }; }

// y, z — сдвиг таза; углы: минус — вверх. FL/FR/HL/HR — лапы [x, y, z]; meta — насколько сложена задняя стопа
const BASE = { y: 0, z: 0, pitch: 0, roll: 0, spine: 0, chest: 0, neck: 0, head: 0, yaw: 0, nyaw: 0, tilt: 0, jaw: 0, ears: 0, lid: -0.02, tailUp: 0.8, tailC: 0.07, tailS: 0, meta: 0, FL: [0.35, 0.14, 0.68], FR: [-0.35, 0.14, 0.68], HL: [0.42, 0.14, -0.98], HR: [-0.42, 0.14, -0.98] };
export const POSE = {
  stand: {},
  sit: { y: -0.72, z: 0.1, pitch: -0.62, spine: -0.16, chest: 0.1, neck: 0.36, head: 0.3, meta: -1.08, tailUp: -0.95, tailC: -0.16, tailS: 0.34, FL: [0.24, 0.14, 0.5], FR: [-0.24, 0.14, 0.5], HL: [0.5, 0.14, -0.22], HR: [-0.5, 0.14, -0.22] },
  sleep: { y: -0.8, pitch: 0.02, spine: 0.04, chest: 0.12, neck: 0.5, head: -0.12, tilt: 0.16, lid: 0.87, meta: -1.08, ears: 0.15, tailUp: -0.75, tailC: -0.05, tailS: 0.5, FL: [0.3, 0.1, 0.95], FR: [-0.3, 0.1, 0.9], HL: [0.56, 0.12, -0.35], HR: [-0.56, 0.12, -0.35] },
  yell: { y: -0.72, z: 0.1, pitch: -0.62, spine: -0.16, chest: 0.1, neck: 0.3, head: 0.16, jaw: 1, lid: 0.5, meta: -1.08, ears: 0.2, tailUp: -0.95, tailC: -0.16, tailS: -0.34, FL: [0.24, 0.14, 0.5], FR: [-0.24, 0.14, 0.5], HL: [0.5, 0.14, -0.22], HR: [-0.5, 0.14, -0.22] },
  eat: { y: -0.08, pitch: 0.26, chest: 0.22, neck: 0.7, head: 0.28, lid: 0.45, tailUp: -0.35, tailC: -0.04, FL: [0.4, 0.14, 0.6], FR: [-0.4, 0.14, 0.6] },
  poop: { y: -0.5, pitch: -0.3, spine: 0.5, chest: 0.12, neck: -0.1, head: 0.1, lid: 0.35, meta: -0.5, ears: 0.1, tailUp: 0.75, tailC: 0.1, HL: [0.48, 0.14, -0.6], HR: [-0.48, 0.14, -0.6], FL: [0.3, 0.14, 0.35], FR: [-0.3, 0.14, 0.35] },
  guilty: { y: -0.5, pitch: 0.08, chest: 0.1, neck: 0.42, head: 0.1, ears: 1, lid: 0.3, meta: -0.6, tailUp: -0.8, tailC: -0.08, tailS: 0.1 },
  scratch: { y: -0.35, pitch: -0.95, spine: -0.1, chest: 0.0, neck: 0.35, head: 0.2, lid: 0.3, meta: -0.6, tailUp: -0.6, tailC: -0.1, FL: [0.28, 2.1, 0.75], FR: [-0.28, 1.75, 0.75], HL: [0.46, 0.14, -0.7], HR: [-0.46, 0.14, -0.7] },
};
export async function loadCat(url, { shells = 20 } = {}) { return new Cat(await fetch(url).then((r) => r.json()), shells); }
export class Cat {
  constructor(D, shells) {
    const root = this.root = new T.Group(), g = new T.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new T.Float32BufferAttribute(a, k));
    f('position', D.pos, 3); f('normal', D.nor, 3); f('len', D.len, 1); f('skinWeight', D.sw, 4); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(D.si, 4)); g.setIndex(D.idx); const c = []; const col = new T.Color(); for (let i = 0; i < D.col.length; i += 3) { col.setRGB(D.col[i], D.col[i + 1], D.col[i + 2], T.SRGBColorSpace); c.push(col.r, col.g, col.b); } f('color', c, 3);
    this.bind = D.bones.map((b) => V(b[2], b[3], b[4])); this.id = Object.fromEntries(D.bones.map((b, i) => [b[0], i]));
    const bones = this.bones = D.bones.map((b) => { const o = new T.Bone(); o.name = b[0]; return o; }); D.bones.forEach((b, i) => { if (b[1] < 0) { root.add(bones[i]); bones[i].position.copy(this.bind[i]); } else { bones[b[1]].add(bones[i]); bones[i].position.copy(this.bind[i]).sub(this.bind[b[1]]); } });
    root.updateMatrixWorld(true); const sk = new T.Skeleton(bones), tex = strands(), face = faceTexture(); this.shells = [];
    for (let i = 0; i <= shells; i++) { const m = new T.SkinnedMesh(g, furMaterial(i / shells, tex, face)); m.frustumCulled = false; m.castShadow = i === 0; m.receiveShadow = true; root.add(m); m.bind(sk, new T.Matrix4()); this.shells.push(m); }
    this.face(); this.p = structuredClone(BASE); this.to = structuredClone(BASE); this.t = 0; this.blink = 2; this.look = [0, 0]; this.gait = 0; this.speed = 0; this.solve();
  }
  b(n) { return this.bones[this.id[n]]; }
  face() {
    const H = this.b('head'), J = this.b('jaw'), h = this.bind[this.id.head], j = this.bind[this.id.jaw], add = (o, par, at, x, y, z) => { o.position.set(x - at.x, y - at.y, z - at.z); par.add(o); return o; }, M = (c, r = 0.5) => new T.MeshStandardMaterial({ color: c, roughness: r });
    const E = this.eyeTex = eyeTexture(), eg = new T.SphereGeometry(0.16, 28, 20), p = eg.attributes.position, uv = eg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 0.3, 0.5 + p.getY(i) / 0.3);
    this.eyes = []; this.lids = []; const lg = new T.SphereGeometry(0.172, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lm = new T.MeshLambertMaterial({ color: '#b98a5e', side: T.DoubleSide });
    for (const x of [0.222, -0.222]) { const e = add(new T.Mesh(eg, new T.MeshStandardMaterial({ map: E.tex, roughness: 0.12, emissive: '#ffffff', emissiveMap: E.tex, emissiveIntensity: 0.22 })), H, h, x, 2.165, 1.668); e.rotation.y = x * 0.75; this.eyes.push(e); const l = add(new T.Mesh(lg, lm), H, h, x, 2.165, 1.668); const ln = new T.Mesh(new T.TorusGeometry(0.173, 0.01, 6, 20, Math.PI), M('#3a2015', 0.8)); ln.rotation.x = Math.PI / 2; l.add(ln); this.lids.push(l); }
    const ng = new T.SphereGeometry(0.056, 18, 14), np = ng.attributes.position; for (let i = 0; i < np.count; i++) np.setX(i, np.getX(i) * (np.getY(i) > 0 ? 1.15 : 1.15 + np.getY(i) * 13)); ng.scale(1, 0.85, 0.7); add(new T.Mesh(ng, M('#d98f8a', 0.5)), H, h, 0, 1.995, 1.9);
    const mg = new T.SphereGeometry(0.15, 18, 14); mg.scale(1, 0.75, 0.55); this.mouth = add(new T.Mesh(mg, new T.MeshBasicMaterial({ color: '#4a1018' })), H, h, 0, 1.8, 1.845); const tg = new T.SphereGeometry(0.085, 14, 10); tg.scale(1, 0.4, 1.25); this.tongue = add(new T.Mesh(tg, M('#f0808a', 0.4)), J, j, 0, 1.9, 1.85);
    this.teeth = []; const tooth = (par, at, x, y, z, r, l, up) => { const g = new T.ConeGeometry(r, l, 10); g.translate(0, l / 2, 0); const m = add(new T.Mesh(g, M('#fffdf4', 0.25)), par, at, x, y, z); m.rotation.x = up ? 0 : Math.PI; this.teeth.push(m); };
    for (const x of [1, -1]) { tooth(H, h, x * 0.088, 1.86, 1.925, 0.024, 0.11, false); tooth(J, j, x * 0.07, 1.87, 1.865, 0.018, 0.075, true); } for (let i = -2; i < 3; i++) tooth(H, h, i * 0.026, 1.85, 1.928, 0.012, 0.034, false);
    const wm = new T.MeshBasicMaterial({ color: '#fffaf0', transparent: true, opacity: 0.8 }); for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const a = V(s * 0.2, 1.93 - i * 0.025, 1.87), c = new T.QuadraticBezierCurve3(a, V(s * 0.55, 2.02 - i * 0.08, 1.95), V(s * 0.95, 1.98 - i * 0.14, 1.72)); add(new T.Mesh(new T.TubeGeometry(c, 10, 0.0055, 4), wm), H, h, 0, 0, 0).position.sub(V()).add(V()); }
  }
  // куда перетекать: имя позы + правки
  pose(name, extra = {}) { this.to = { ...structuredClone(BASE), ...structuredClone(POSE[name]), ...extra }; return this; }
  snap() { this.p = structuredClone(this.to); this.solve(); return this; }
  leg(a, b, end, target, pole) { // две кости к точке target (в координатах кота)
    const A = this.b(a), Bn = this.b(b), S = V().setFromMatrixPosition(A.matrixWorld).applyMatrix4(this.inv), ba = this.bind[this.id[a]], bb = this.bind[this.id[b]], bc = this.bind[this.id[end]], l1 = ba.distanceTo(bb), l2 = bb.distanceTo(bc), d = target.clone().sub(S), L = Math.min(d.length(), (l1 + l2) * 0.995), n = d.normalize(), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), r = Math.sqrt(Math.max(0, l1 * l1 - x * x)), pl = pole.clone().addScaledVector(n, -pole.dot(n)).normalize(), K = S.clone().addScaledVector(n, x).addScaledVector(pl, r), E = S.clone().addScaledVector(n, L);
    this.aim(A, bb.clone().sub(ba), K.clone().sub(S)); this.aim(Bn, bc.clone().sub(bb), E.clone().sub(K));
  }
  aim(bone, from, to) { this.setQ(bone, Q().setFromUnitVectors(from.normalize(), to.normalize())); }
  setQ(bone, q) { const pq = Q(); bone.parent.getWorldQuaternion(pq); bone.quaternion.copy(pq.premultiply(this.rq).invert().multiply(q)); bone.updateMatrixWorld(true); }
  solve() {
    const p = this.p, R = (n, x = 0, y = 0, z = 0) => this.b(n).rotation.set(x, y, z), h = this.b('hips'), br = Math.sin(this.t * (p.lid > 0.85 ? 1.6 : 2.6)) * 0.012;
    h.position.set(0, this.bind[0].y + p.y + (this.bob || 0), this.bind[0].z + p.z); R('hips', p.pitch, 0, p.roll); R('spine', p.spine); R('chest', p.chest); this.b('spine').scale.setScalar(1 + br); this.b('chest').scale.setScalar(1 - br * 0.5);
    R('neck', p.neck * 0.6 + p.pitch * 0, p.nyaw * 0.5); R('head', p.neck * 0.4 + p.head, p.yaw + p.nyaw * 0.5, p.tilt); R('jaw', p.jaw * 0.95); for (const s of [1, -1]) R(s > 0 ? 'earL' : 'earR', -p.ears * 0.55, s * p.ears * 0.5, -s * p.ears * 0.75 + (this.twitch === s ? 0.2 : 0));
    for (let i = 0; i < 7; i++) R(`tail${i}`, i ? -p.tailC : -p.pitch + p.tailUp, (i ? p.tailS : p.tailS * 0.6) + Math.sin(this.t * 2.1 - i * 0.7) * 0.05 * (p.lid > 0.85 ? 0.2 : 1 + (p.ears || 0) * 2));
    this.root.updateMatrixWorld(true); this.inv = this.root.matrixWorld.clone().invert(); this.rq = this.root.getWorldQuaternion(Q()).invert();
    for (const [s, x] of [['L', 1], ['R', -1]]) {
      const F = p[`F${s}`], G = p[`H${s}`]; this.leg(`arm${s}`, `fore${s}`, `paw${s}`, V(...F), V(x * 0.15, 0, -1)); this.setQ(this.b(`paw${s}`), Q().setFromAxisAngle(V(1, 0, 0), F[1] > 0.6 ? -1.2 : Math.min(0.9, (F[1] - 0.14) * 2)));
      const off = this.bind[this.id[`meta${s}`]].clone().sub(this.bind[this.id[`foot${s}`]]), ft = V(...G), hk = off.clone().applyAxisAngle(V(1, 0, 0), p.meta).add(ft); this.leg(`thigh${s}`, `shin${s}`, `meta${s}`, hk, V(x * 0.35, 0.1, 1)); this.setQ(this.b(`meta${s}`), Q().setFromAxisAngle(V(1, 0, 0), p.meta)); this.setQ(this.b(`foot${s}`), Q().setFromAxisAngle(V(1, 0, 0), Math.min(0.8, (G[1] - 0.14) * 2)));
    }
    const lid = Math.max(p.lid, this.shut || 0); for (const l of this.lids) l.rotation.set(-0.95 + lid * 1.75, l.position.x * 0.5, 0); this.mouth.visible = this.tongue.visible = p.jaw > 0.06; for (const m of this.teeth) m.visible = p.jaw > 0.25; this.mouth.scale.y = 0.3 + p.jaw * 1.3; this.mouth.position.y = 1.825 - this.bind[this.id.head].y - p.jaw * 0.07;
  }
  update(dt, k = 7) {
    this.t += dt; const a = 1 - Math.exp(-dt * k); for (const n in BASE) { const v = this.to[n]; if (Array.isArray(v)) for (let i = 0; i < 3; i++) this.p[n][i] += (v[i] - this.p[n][i]) * a; else this.p[n] += (v - this.p[n]) * a; }
    this.blink -= dt; this.shut = this.blink < 0.14 ? 1 - Math.abs(this.blink - 0.07) / 0.07 : 0; if (this.blink < 0) { this.blink = 1.5 + Math.random() * 4; this.twitch = Math.random() < 0.4 ? (Math.random() < 0.5 ? 1 : -1) : 0; } this.solve();
  }
}
