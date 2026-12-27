/**
 * Óptica del agua compartida. Sustituye la niebla de Three.js por atenuación distinta para cada color (el rojo se
 * pierde antes) y luz difusa según la dirección: más clara hacia arriba. Al modificar ShaderChunk, todos los
 * materiales estándar la heredan sin código propio. Debe importarse antes de compilar cualquier material.
 */
import { ShaderChunk } from 'three';

export const WATER_GLSL = /* glsl */ `
  const vec3 WATER_EXT = vec3(2.05, 1.0, 0.86);
  vec3 waterInscatter(vec3 dir, vec3 base) {
    float u = smoothstep(-1.0, 1.0, dir.y);
    return base * mix(0.16, 2.5, u * u * u);
  }
`;
export const NOISE_GLSL = /* glsl */ `
  float hash21(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }
`;

ShaderChunk.fog_pars_vertex = /* glsl */ `
#ifdef USE_FOG
  varying vec3 vFogRay;
#endif`;
ShaderChunk.fog_vertex = /* glsl */ `
#ifdef USE_FOG
  vFogRay = (vec4(mvPosition.xyz, 0.0) * viewMatrix).xyz;
#endif`;
ShaderChunk.fog_pars_fragment = /* glsl */ `
#ifdef USE_FOG
  uniform vec3 fogColor;
  uniform float fogDensity;
  varying vec3 vFogRay;
  ${WATER_GLSL}
#endif`;
ShaderChunk.fog_fragment = /* glsl */ `
#ifdef USE_FOG
  float fogDist = length(vFogRay);
  vec3 fogT = exp(-fogDist * fogDensity * WATER_EXT);
  #ifdef FOG_FADE_ONLY
    gl_FragColor.rgb *= fogT;
  #else
    gl_FragColor.rgb = gl_FragColor.rgb * fogT + waterInscatter(vFogRay / max(fogDist, 1e-4), fogColor) * (1.0 - fogT);
  #endif
#endif`;
