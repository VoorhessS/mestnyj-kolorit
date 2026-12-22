// Фильтры на всю картинку. Каждый — маленькая программа для видеокарты: по точке экрана v решает, какой цвет показать.
// v — точка экрана 0..1 (y вниз), C(p) — цвет камеры в точке p, m — палец 0..1, T — секунды, z — размер в пикселях, k — крупность (для миниатюр).
export const HEAD = `precision highp float;
varying vec2 v; uniform sampler2D t, x; uniform vec2 z, m; uniform vec4 crop; uniform float mir, T, k;
vec3 C(vec2 p){ p = 1. - abs(mod(p, 2.) - 1.); if (mir > .5) p.x = 1. - p.x; return texture2D(t, crop.xy + p * crop.zw).rgb; }
float L(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
float H(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 H2(vec2 p){ return vec2(H(p), H(p + 17.7)); }
vec2 A(){ return vec2(z.x / z.y, 1.); }
float edge(vec2 p, float d){ vec2 e = d / z; float a = L(C(p + vec2(-e.x, -e.y))), b = L(C(p + vec2(e.x, -e.y))), c = L(C(p + vec2(-e.x, e.y))), f = L(C(p + e)); return length(vec2(b + f - a - c, c + f - a - b)); }
`;
export const EFFECTS = [
  { id: 'mirror', name: 'Кривое зеркало', src: `void main(){ float s = .25 + m.x * .8; vec2 p = v;
    p.x = .5 + (v.x - .5) * (1. + s * .75 * sin(v.y * 8. + T * .7)); p.y += s * .055 * sin(v.y * 13. - T * .9);
    vec3 c = C(p); c += .05 * sin(v.y * 8. + T * .7); gl_FragColor = vec4(c, 1.); }` },
  { id: 'head', name: 'Башка', drag: 1, src: `void main(){ vec2 c = vec2(m.x, m.y * .9), d = (v - c) * A() / A().x; float r = length(d) / .52; vec2 p = v;
    if (r < 1.) { float q = 1. - r * r; p = c + (v - c) * (1. - (.66 + .05 * sin(T * 2.5)) * q * q); } gl_FragColor = vec4(C(p), 1.); }` },
  { id: 'peep', name: 'Глазок', src: `void main(){ vec2 d = (v - .5) * A() / A().x * 2.06; float r = length(d); vec3 c = vec3(.035, .025, .02);
    if (r < 1.) { vec2 p = d * (.2 + .55 * r * r + .25 * r * r * r * r) * .62 / vec2(1., A().x) * vec2(1., A().x); p.y *= A().x * 1.35; c = C(.5 + p + (m - .5) * .12) * (1.15 - .95 * pow(r, 5.)); c *= vec3(1.05, 1., .86); c += .1 * smoothstep(.12, 0., length(d - vec2(-.45, -.55))); }
    else if (r < 1.1) { float a = atan(d.y, d.x); c = mix(vec3(.25, .17, .06), vec3(.95, .78, .42), .5 + .5 * sin(a * 2. + 2.2)) * (1. - abs(r - 1.05) * 12.); }
    else { float w = H(vec2(floor(v.x * 90.), floor(v.y * 3.))); c = vec3(.17, .085, .045) * (.75 + .35 * w + .12 * sin(v.y * 40. + w * 6.)) * smoothstep(1.02, 1.35, r); }
    gl_FragColor = vec4(c, 1.); }` },
  { id: 'twins', name: 'Симметрия', src: `void main(){ vec2 p = v; float a = .25 + m.x * .5; p.x = m.y > .72 ? v.x : a + abs(v.x - .5) - .02; if (m.y > .72) p.y = .5 - abs(v.y - .5) * .9; gl_FragColor = vec4(C(p), 1.); }` },
  { id: 'swirl', name: 'Воронка', drag: 1, src: `void main(){ vec2 d = (v - m) * A() / A().x; float r = length(d) / .62; vec2 p = v;
    if (r < 1.) { float a = (1. - r) * (1. - r) * 5. * sin(T * .8); float s = sin(a), c = cos(a); d = mat2(c, -s, s, c) * d; p = m + d * A().x / A(); } gl_FragColor = vec4(C(p), 1.); }` },
  { id: 'vhs', name: 'Кассета', text: 1, src: `void main(){ vec2 p = v; float ln = floor(v.y * 260.), tr = smoothstep(.06, 0., abs(v.y - fract(-T * .13)));
    p.x += (H(vec2(ln, floor(T * 24.))) - .5) * (.004 + tr * .07) + .003 * sin(v.y * 30. + T * 5.) + smoothstep(.97, 1., v.y) * .08 * sin(T * 30.); float o = .007 + m.x * .012;
    vec3 a = C(p + vec2(o, 0.)), b = C(p), e = C(p - vec2(o * 1.3, 0.)); vec3 c = vec3(a.r, b.g, e.b); float l = L(b); c = mix(vec3(l), c, .8); c = c * .82 + vec3(.075, .05, .1);
    c *= .9 + .1 * sin(v.y * z.y / k * 1.6); c += (H(v * 317. + T) - .5) * .11 + tr * step(.72, H(vec2(floor(v.x * 60.), ln + floor(T * 20.)))) * .55;
    float h = .62 * A().x / 8.; for (int i = 0; i < 2; i++) { vec2 q = (v - vec2(.07, i == 0 ? .13 : .66)) / vec2(.62, h); if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) { float s = texture2D(x, vec2(q.x, (q.y + float(i)) * .5)).r; c = mix(c, vec3(.96), s * .95); } }
    gl_FragColor = vec4(c, 1.); }` },
  { id: 'silent', name: 'Немое кино', src: `void main(){ float f = floor(T * 14.); vec2 p = v + (H2(vec2(f, 3.)) - .5) * vec2(.006, .012); float l = L(C(p)); l = smoothstep(.08, .86, l) * (.88 + .2 * H(vec2(f, 1.)));
    l += (H(v * 291. + f) - .5) * .16; for (int i = 0; i < 3; i++) { float s = H(vec2(floor(T * 3.) + float(i), 7.)); l += smoothstep(.0022, 0., abs(v.x - s - .004 * sin(v.y * 9.))) * .4 * step(.4, H(vec2(f, float(i)))); }
    vec2 g = floor(v * vec2(9., 16.)), q = fract(v * vec2(9., 16.)) - H2(g + f); l -= step(.985, H(g + f * 1.3)) * smoothstep(.09, .05, length(q)) * .8;
    vec2 d = (v - .5) * vec2(1., 1.05); l *= smoothstep(.78, .3, length(d)); gl_FragColor = vec4(l * mix(vec3(1.), vec3(1.05, .92, .7), m.x * 1.4), 1.); }` },
  { id: 'comic', name: 'Комикс', src: `void main(){ vec3 c = C(v); float l = L(c); vec3 q = mix(vec3(l), c, 1.75); q = floor(clamp(q, 0., 1.) * 4. + .5) / 4.; q = q * .85 + .15;
    float s = z.x / (70. - m.x * 34.) * k; vec2 g = mat2(.7, -.7, .7, .7) * (v * z) / s; float r = length(fract(g) - .5); q *= 1. - .42 * smoothstep(.06, -.06, r - (.62 - l) * .85);
    float e = edge(v, 1.6 * z.x / 720. + .4); q *= 1. - smoothstep(.16, .34, e); gl_FragColor = vec4(q, 1.); }` },
  { id: 'mosaic', name: 'Мозаика', src: `void main(){ float s = z.x / (62. - m.x * 36.) * k; vec2 g = v * z / s, i = floor(g), f = fract(g), b = vec2(0.), id = b; float d1 = 9., d2 = 9.;
    for (int y = -1; y <= 1; y++) for (int j = -1; j <= 1; j++) { vec2 o = vec2(float(j), float(y)), h = o + .2 + .6 * H2(i + o), r = abs(h - f); float d = max(r.x, r.y) * .75 + length(h - f) * .35; if (d < d1) { d2 = d1; d1 = d; id = i + o; b = h; } else if (d < d2) d2 = d; }
    vec3 c = C((i + b) * s / z); float l = L(c); c = mix(vec3(l), c, 1.6); c = floor(clamp(c * 1.12, 0., 1.) * 5. + .5) / 5.; c *= .82 + .36 * H(id); c += .13 * smoothstep(.2, -.3, dot(f - b, vec2(.7, .7)));
    gl_FragColor = vec4(mix(vec3(.66, .63, .57), c, smoothstep(.03, .1, d2 - d1)), 1.); }` },
  { id: 'knit', name: 'Свитер', src: `void main(){ float w = z.x / (54. - m.x * 26.) * k, h = w * .82; vec2 q = v * z / vec2(w, h); float u = fract(q.x), a = abs(u - .5); float y = q.y + a * 1.25, r = floor(y), f = fract(y);
    vec3 c = C(vec2((floor(q.x) + .5) * w, r * h) / z); float l = L(c); c = mix(vec3(l), c, 1.35); l = L(c); c *= (floor(l * 9. + .5) / 9. + .02) / max(l, .02); c = clamp(c * 1.12 + .06, 0., 1.);
    float s = sin(f * 3.14159) * smoothstep(0., .09, a) * smoothstep(.5, .4, a); s *= .86 + .14 * sin((f * 2. + a * 9.) * 9.); gl_FragColor = vec4(c * (.5 + .72 * s), 1.); }` },
  { id: 'dendy', name: 'Денди', src: `void main(){ float s = z.x / (96. - m.x * 56.) * k; vec2 i = floor(v * z / s); vec3 c = C((i + .5) * s / z); float l = L(c); c = clamp(mix(vec3(l), c, 1.7) * 1.1, 0., 1.);
    vec2 b = mod(i, 2.); float d = (b.x * 2. + b.y * 3. - 4. * b.x * b.y) / 4. - .37; c = floor(c * 3. + .5 + d * .55) / 3.; vec2 f = fract(v * z / s); c *= .9 + .1 * step(.12, min(f.x, f.y)); gl_FragColor = vec4(c, 1.); }` },
  { id: 'thermo', name: 'Тепловизор', src: `void main(){ vec2 e = 7. * z.x / 720. / z; float l = 0.; for (int y = -1; y <= 1; y++) for (int j = -1; j <= 1; j++) l += L(C(v + vec2(float(j), float(y)) * e)); l = clamp(l / 9. * 1.15 + (m.x - .5) * .5, 0., 1.);
    vec3 c = mix(vec3(.02, .0, .18), vec3(.35, .0, .62), smoothstep(0., .22, l)); c = mix(c, vec3(.92, .1, .35), smoothstep(.22, .45, l)); c = mix(c, vec3(1., .55, .05), smoothstep(.45, .63, l)); c = mix(c, vec3(1., .95, .25), smoothstep(.63, .8, l)); c = mix(c, vec3(1.), smoothstep(.82, 1., l));
    gl_FragColor = vec4(c, 1.); }` },
  { id: 'xray', name: 'Рентген', src: `void main(){ float l = 1. - L(C(v)); l = pow(smoothstep(.1, 1., l), 1.3); float e = edge(v, 2.2 * z.x / 720. + .5); l = l * .75 + e * (.9 + m.x); l += (H(v * 211. + floor(T * 12.)) - .5) * .05;
    vec2 d = v - .5; l *= smoothstep(.85, .35, length(d)); gl_FragColor = vec4(mix(vec3(.01, .03, .09), vec3(.78, .93, 1.), clamp(l, 0., 1.)), 1.); }` },
  { id: 'kaleid', name: 'Калейдоскоп', src: `void main(){ vec2 d = (v - .5) * A() / A().x; float r = length(d), n = 6.28318 / 8., a = atan(d.y, d.x) + T * .15; a = abs(mod(a, n) - n * .5); vec2 p = vec2(cos(a + .9), sin(a + .9)) * r * (.7 + m.x * .8);
    gl_FragColor = vec4(C(vec2(.36, .3) + p * vec2(1., A().x) + vec2(.0, .05 * sin(T * .5))) * 1.05, 1.); }` },
  // подложки для сценок, в ленте их нет
  { id: 'robo', base: 1, src: `void main(){ float l = L(C(v)); l = smoothstep(.02, .95, l); vec3 c = mix(vec3(.12, 0., .01), vec3(1., .16, .1), l) + pow(l, 4.) * .35; c *= .88 + .12 * sin(v.y * z.y / k * 1.3); gl_FragColor = vec4(c, 1.); }` },
  { id: 'cctv', base: 1, src: `void main(){ vec2 i = floor(v * z / (3. * k)) * 3. * k / z; float l = L(C(i)); l = l * .85 + .06 + (H(v * 257. + T) - .5) * .12; l *= .92 + .08 * sin(v.y * z.y / k * 1.1); vec2 d = v - .5; gl_FragColor = vec4(vec3(.86, 1., .9) * l * smoothstep(.95, .35, length(d)), 1.); }` },
  { id: 'sepia', base: 1, src: `void main(){ float l = L(C(v)); l = smoothstep(.04, .92, l); l += (H(v * 199.) - .5) * .1; gl_FragColor = vec4(mix(vec3(.2, .11, .05), vec3(.95, .84, .62), l), 1.); }` },
  { id: 'oil', base: 1, src: `void main(){ vec2 g = v * z / (z.x / 90. * k), i = floor(g), b = vec2(0.); float a = 9.; for (int y = -1; y <= 1; y++) for (int j = -1; j <= 1; j++) { vec2 o = vec2(float(j), float(y)), h = i + o + H2(i + o), d = g - h; d = mat2(.8, .6, -.6, .8) * d; float e = length(d * vec2(1., .45)); if (e < a) { a = e; b = h; } }
    vec3 c = mix(C(b * (z.x / 90. * k) / z), C(v), .45); c = pow(c, vec3(1.1)) * vec3(1.08, .98, .78) + (H(b) - .5) * .06; vec2 w = abs(fract(v * z / (4. * k)) - .5); c *= .94 + .12 * max(w.x, w.y); gl_FragColor = vec4(c, 1.); }` },
  { id: 'none', name: 'Без фильтра', src: `void main(){ gl_FragColor = vec4(C(v), 1.); }` },
];
