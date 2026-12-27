import { MeshStandardMaterial, DoubleSide } from 'three';
import { NOISE_GLSL } from '../core/waterShader.js';

/**
 * Acabados de piel. Cada uno define, a partir de la posición en el modelo, la altura `h` del microrrelieve (0..1),
 * el tinte `tint`, la rugosidad `rough` y la irisación `iris`. Nada de texturas: se calcula por píxel.
 */
const SKINS = {
  // Escamas imbricadas en filas alternas, con brillo irisado
  scales: `vec2 q = vec2(vObj.z, vObj.y * 0.85) * uGrain; vec2 id = vec2(0.0); h = 0.0;
    // Cada escama es un disco que tapa a la de detrás: gana la que nace más cerca de la cabeza
    for (int i = 0; i < 3; i++) { float row = floor(q.y * 2.0) + float(i) - 1.0; float x = q.x + 0.5 * mod(row, 2.0); vec2 c = vec2(ceil(x), (row + 0.5) * 0.5); vec2 d = vec2(x - c.x, q.y - c.y);
      float r = length(d * vec2(0.9, 1.7)); float s = (1.0 - smoothstep(0.78, 0.92, r)) * (1.0 + 0.4 * d.x); if (s > h) { h = s; id = c; } }
    tint *= 0.86 + 0.2 * h + 0.1 * (hash21(id) - 0.5);
    tint *= 1.0 - 0.3 * smoothstep(0.006, 0.0, abs(vObj.y - 0.012)) * step(vObj.z, 0.22); rough = 0.34 + 0.14 * (1.0 - h); iris = 0.45;`,
  // Placas hexagonales grandes, como las del pez víbora
  hex: `vec2 q = vec2(vObj.z, vObj.y * 1.1) * uGrain; const vec2 S = vec2(1.0, 1.732); vec4 c = floor(vec4(q, q - vec2(0.5, 0.866)) / S.xyxy) + 0.5;
    vec4 k = vec4(q - c.xy * S, q - (c.zw + 0.5) * S); vec2 f = abs(dot(k.xy, k.xy) < dot(k.zw, k.zw) ? k.xy : k.zw);
    float e = 0.5 - max(f.x, dot(f, S * 0.5)); h = smoothstep(0.0, 0.16, e); tint *= 0.55 + 0.6 * h; rough = 0.32 + 0.2 * (1.0 - h); iris = 0.7;`,
  velvet: 'h = 0.35 * vnoise(vec2(vObj.z * 260.0, vObj.y * 320.0 + vObj.x * 90.0)); tint *= 0.7 + 0.7 * h; rough = 0.62; iris = 0.12;',
  // Cromatóforos que se abren y se cierran despacio
  chroma: `vec2 q = vec2(vObj.z * 1.0, atan(vObj.y, vObj.x) * 0.045 + length(vObj.xy)) * uGrain; vec2 id = floor(q); vec2 f = fract(q) - 0.5 - (vec2(hash21(id), hash21(id + 7.0)) - 0.5) * 0.5;
    float big = 0.17 + 0.17 * hash21(id + 3.0) + 0.07 * sin(uClock * 0.7 + vObj.z * 14.0 + vPhase * 9.0); float dot1 = smoothstep(big, big - 0.13, length(f));
    float veil = vnoise(vec2(vObj.z * 22.0, vObj.y * 60.0 + vObj.x * 40.0)); tint = mix(tint * 1.22, tint * vec3(0.6, 0.3, 0.26), dot1 * 0.75); tint *= 0.82 + 0.3 * veil; h = 0.5 + 0.25 * veil; rough = 0.24 + 0.14 * veil; iris = 0.25;`,
  // Verrugas y arrugas de holoturia
  warts: `vec2 q = vec2(vObj.z, atan(vObj.y - 0.08, vObj.x) * 0.13) * uGrain; float a = vnoise(q), b = vnoise(q * 3.1 + 5.0); h = a * 0.6 + b * 0.4;
    float fold = 0.5 + 0.5 * sin(vObj.z * uGrain * 2.6 + a * 5.0); h = h * 0.75 + fold * 0.25; tint *= 0.62 + 0.72 * h; rough = 0.42 + 0.2 * b; iris = 0.0;`,
  // Piel gelatinosa con vasos finos
  jelly: `float a = fbm(vec2(vObj.z * uGrain, vObj.y * uGrain * 1.6 + vObj.x * 6.0)); float vein = 1.0 - smoothstep(0.0, 0.035, abs(a - 0.5)); h = a;
    float side = smoothstep(0.42, 0.05, vObj.z); tint = mix(tint, tint * vec3(0.92, 0.62, 0.62), vein * 0.55); tint *= 0.9 + 0.22 * a;
    float myo = smoothstep(0.6, 1.0, sin((vObj.z + abs(vObj.y) * 0.55) * 210.0)); tint *= 1.0 - 0.12 * myo * side; rough = 0.3 + 0.1 * a; iris = 0.0;`,
  // Cutícula de anfípodo: moteado y bordes más densos
  shell: 'float a = vnoise(vec2(vObj.z, vObj.y + vObj.x * 0.5) * uGrain), b = vnoise(vec2(vObj.z, vObj.y) * uGrain * 5.0); h = 0.5 * a + 0.25 * b; tint *= 0.78 + 0.4 * a; tint = mix(tint, tint * vec3(1.0, 0.6, 0.42), smoothstep(0.62, 0.8, a) * 0.5); rough = 0.2 + 0.16 * b; iris = 0.1;',
};

const GAITS = {
  fish: 'transformed.x += sin(position.z * uSwim.z + t * uSwim.y) * uSwim.x * aFlex;',
  squid: `transformed.x += sin(position.z * uSwim.z * 1.3 - t * uSwim.y + position.y * 20.0) * uSwim.x * aFlex;
          transformed.y += cos(position.z * uSwim.z - t * uSwim.y * 0.8 + position.x * 20.0) * uSwim.x * aFlex;
          if (aFlex < 0.001) transformed.xy *= 1.0 + 0.07 * sin(t * uSwim.y * 1.6);`,
  jelly: `float beat = pow(0.5 + 0.5 * sin(t * uSwim.y), 3.0);
          transformed.xy *= 1.0 - uSwim.x * beat * min(aFlex, 1.0); transformed.z += 0.06 * beat * min(aFlex, 1.0);
          if (aFlex > 1.0) { float k = aFlex - 1.0; transformed.z += sin(k * 4.0 - t * uSwim.y) * 0.09 * k; transformed.x += sin(t * 0.7 + position.y * 5.0) * 0.05 * k; }`,
  crawl: 'transformed.y += sin(position.z * uSwim.z - t * uSwim.y) * uSwim.x * step(0.001, aFlex);',
  still: '',
  ripple: 'transformed.y += sin(position.z * uSwim.z + t * uSwim.y) * uSwim.x * aFlex;',
  legs: 'transformed.z += sin(position.z * uSwim.z + t * uSwim.y) * uSwim.x * aFlex;',
};

/** Relieve aparente de cada piel: la del pez caracol es lisa. */
const BUMP = { scales: 0.09, hex: 0.07, velvet: 0.03, chroma: 0.06, warts: 0.16, jelly: 0.012, shell: 0.07 };
const SKIN_COLOR = ({ skin }) => `
  float skinRough = roughness;
  { vec3 tint = diffuseColor.rgb; float h = 0.5, rough = roughness, iris = 0.0;
    float detail = 1.0 - smoothstep(0.35, 0.9, uGrain * length(fwidth(vObj))); // se desvanece antes de hacer aguas
    { ${SKINS[skin]} }
    float body = detail * (1.0 - vFin) * (1.0 - step(0.01, vGlow));
    // Opérculo y pliegue de la boca
    float arc = abs(vObj.z - uGill + vObj.y * vObj.y * 9.0); tint *= 1.0 - 0.55 * smoothstep(0.009, 0.0, arc) * smoothstep(0.075, 0.045, abs(vObj.y));
    diffuseColor.rgb = mix(diffuseColor.rgb, tint, body); skinRough = mix(roughness, rough, body); skinH = mix(0.5, h, body); skinIris = iris * (1.0 - vFin);
    // Aletas: radios oscuros y membrana clara
    float ray = abs(fract((vObj.z * 0.8 + abs(vObj.y) * 0.75 + abs(vObj.x) * 0.75) * 60.0) - 0.5) * 2.0; float rays = 1.0 - smoothstep(0.35, 0.95, 60.0 * length(fwidth(vObj)));
    diffuseColor.rgb *= mix(1.0, 0.62 + 0.62 * smoothstep(0.1, 0.55, ray), vFin * rays); }`;
const SKIN_NORMAL = `
  { vec3 pos = -vViewPosition; vec3 sx = dFdx(pos), sy = dFdy(pos); float unit = length(sx) / max(length(dFdx(vObj)), 1e-6);
    float hh = skinH * unit * uBump / uGrain; vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection;
    vec3 grad = sign(det) * (dFdx(hh) * r1 + dFdy(hh) * r2); normal = normalize(abs(det) * normal - grad); }`;
const SKIN_SHEEN = `
  float facing = abs(dot(normalize(normal), normalize(vViewPosition)));
  vec3 film = 0.5 + 0.5 * cos(6.2832 * (facing * 1.3 + vObj.y * 3.0 + vec3(0.0, 0.33, 0.62)));
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (0.55 + film * 1.1), skinIris);`;

/** Material estándar con natación en el vértice y órganos luminosos. `aPhase` desincroniza a cada individuo. */
export function creatureMaterial(model, clock) {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: model.roughness, metalness: model.metalness, side: DoubleSide });
  if (model.opacity) { m.transparent = true; m.depthWrite = false; m.opacity = model.opacity; }
  m.onBeforeCompile = (s) => {
    s.uniforms.uClock = clock;
    s.uniforms.uSwim = { value: [model.amp, model.freq, model.wave] };
    s.uniforms.uGlow = { value: model.glow };
    s.uniforms.uGrain = { value: model.grain ?? 1 };
    s.uniforms.uBump = { value: BUMP[model.skin] ?? 0 };
    s.uniforms.uGill = { value: model.gill ?? 9 };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aFlex, aGlow, aFin;\n#ifdef USE_INSTANCING\nattribute float aPhase;\n#endif\nuniform float uClock; uniform vec3 uSwim; varying float vGlow, vPhase, vFin; varying vec3 vObj;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vPhase = aPhase;
        #else
          vPhase = 0.0;
        #endif
        float t = uClock + vPhase * 37.0; vGlow = aGlow; vFin = aFin; vObj = position; ${GAITS[model.gait]}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow, vPhase, vFin; varying vec3 vObj; uniform float uGlow, uClock, uGrain, uGill, uBump; float skinH = 0.5, skinIris = 0.0;\n' + NOISE_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${model.skin ? SKIN_COLOR(model) : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        ${model.skin ? 'roughnessFactor = skinRough;' : ''}`)
      .replace('#include <normal_fragment_maps>', model.skin ? SKIN_NORMAL : '')
      .replace('#include <opaque_fragment>', `
        { // Compresión suave: un animal pálido junto a los focos conserva su dibujo en vez de quemarse
          vec3 lit = outgoingLight - totalEmissiveRadiance; float peak = max(max(lit.r, lit.g), max(lit.b, 1e-4));
          if (peak > 0.42) lit *= (0.42 + 0.4 * (1.0 - exp(-(peak - 0.42) * 0.7))) / peak;
          outgoingLight = lit + totalEmissiveRadiance; }
        #include <opaque_fragment>`)
      .replace('#include <emissivemap_fragment>', `
        ${model.skin ? SKIN_SHEEN : ''}
        totalEmissiveRadiance += vColor.rgb * vGlow * uGlow * (0.72 + 0.28 * sin(uClock * 1.9 + vPhase * 50.0));
        ${model.translucent ? 'float thin = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))); diffuseColor.rgb *= mix(vec3(0.95, 0.8, 0.8), vec3(1.25, 1.15, 1.2), thin * thin);' : ''}
        ${model.opacity ? `float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.0);
          diffuseColor.a = clamp(diffuseColor.a * (0.45 + rim * 1.5) + vGlow * 0.8, 0.0, 1.0); totalEmissiveRadiance += vec3(0.02, 0.07, 0.09) * rim;` : ''}`);
  };
  m.customProgramCacheKey = () => `${model.gait}${model.skin ?? ''}${model.opacity ?? ''}${model.translucent ?? ''}`;
  return m;
}
