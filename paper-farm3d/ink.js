// Пробник «чернила» (?ink=1): комикс-стиль — толстый неровный контур, штриховка в тенях, тёмные линии по краям.
// Без флага ничего не меняется.
import * as THREE from 'three';

export const INK = typeof location !== 'undefined' && /[?&]ink=1(&|$)/.test(location.search);
// пикселей кадра на точку экрана — по холсту в момент сборки шейдера (у лёгкого режима кадр мельче экрана)
const px = () => { const c = typeof document !== 'undefined' && document.querySelector('canvas'); return c && c.clientWidth ? c.width / c.clientWidth : 1; };

// линии штриховки в точках экрана: косые, слегка дрожат и меняют толщину, как от руки
const HATCH = () => /* glsl */`
float gInkLit = 1.0; float gInkSh = -1.0;
float inkLine( float dir, float sp, float w ) {
  vec2 p = gl_FragCoord.xy / ${px().toFixed(3)};
  float a = dir > 0.0 ? p.x + p.y : p.x - p.y, b = dir > 0.0 ? p.x - p.y : p.x + p.y;
  float u = a / sp + 0.25 * sin( b * 0.035 + a * 0.011 );
  float row = floor( u );
  float ww = w * ( 0.55 + 0.45 * sin( b * 0.11 + row * 1.7 ) );          // штрих то толще, то тоньше
  ww *= step( 0.14, fract( b / 41.0 + row * 0.37 ) );                    // редкие разрывы
  return 1.0 - smoothstep( ww * 0.5, ww * 0.5 + 0.09, abs( fract( u ) - 0.5 ) );
}
float inkShade( float lit ) {
  float l1 = smoothstep( 0.6, 0.45, lit ), l2 = smoothstep( 0.3, 0.15, lit );   // тень — косые штрихи, глубокая тень — крест
  float h = max( l1 * inkLine( 1.0, 7.0, 0.4 ), l2 * inkLine( -1.0, 7.0, 0.36 ) );
  return 1.0 - 0.55 * h;
}
`;
// тень от ключевого света (с картой теней) — в переменную gInkSh, чтобы штриховать и падающие тени
const KEY = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]';
function lightsChunk(src) {
  const at = src.indexOf(KEY); if (at < 0) return src;
  const end = src.indexOf(';', at) + 1, call = src.slice(at + 'directLight.color *= '.length, end);
  return src.slice(0, at) + 'gInkSh = ' + call + ' directLight.color *= gInkSh;' + src.slice(end);
}
const FINISH = 'outgoingLight *= inkShade( gInkLit );\n#include <opaque_fragment>';

/** Мультяшный материал фигурок: штриховка по ступеням света и в падающих тенях. */
export function inkToon(mat) {
  if (!INK) return mat;
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <lights_toon_pars_fragment>', HATCH() + THREE.ShaderChunk.lights_toon_pars_fragment.replace(
        'vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;',
        'vec3 gg = getGradientIrradiance( geometryNormal, directLight.direction );\n\tif ( gInkSh >= 0.0 ) { gInkLit = min( gInkLit, gg.r * gInkSh ); gInkSh = -1.0; }\n\tvec3 irradiance = gg * directLight.color;'))
      .replace('#include <lights_fragment_begin>', lightsChunk(THREE.ShaderChunk.lights_fragment_begin))
      .replace('#include <opaque_fragment>', FINISH);
  };
  mat.customProgramCacheKey = () => 'toon-ink';
  return mat;
}

/** Бумажные материалы (земля): штриховка только в падающих тенях. Вызывается из paperMaterial. */
export function inkPaper(sh) {
  sh.fragmentShader = HATCH() + sh.fragmentShader
    .replace('gPaperShadow = (', 'gInkSh = 1.0; gPaperShadow = (')
    .replace('irradiance += back * uPaperTrans', 'if ( gInkSh > 0.0 ) { gInkLit = min( gInkLit, mix( 1.0, gPaperShadow, 0.85 ) ); gInkSh = -1.0; }\n  irradiance += back * uPaperTrans')
    .replace('#include <opaque_fragment>', FINISH);
}

export const INK_OUTLINE = { width: 0.075, color: '#120e16' };
// линза: края форм толстые и почти чёрные, цвета чуть приглушённее и контрастнее, зерно печати
export const INK_LENS = { edgeLine: 1.0, edgeLinePx: 2.6, edgeLineColor: '#0e0a12', saturation: 0.98, contrast: 1.16, grain: 0.03, shadowTint: '#2a2440', aoTint: '#2a2440' };
