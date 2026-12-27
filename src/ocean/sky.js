import { NOISE_GLSL } from '../core/waterShader.js';

/** 0 de día, 1 de noche. Lo comparten la bóveda, la superficie y la luz. */
export const NIGHT = { value: 0 };
/** Cielo procedural de tarde: se usa en la bóveda, en los reflejos y en la ventana de Snell. */
export const SKY_GLSL = /* glsl */ `
  ${NOISE_GLSL}
  uniform float uNight;
  vec3 nightSky(vec3 d, vec3 moon) {
    float m = max(dot(d, moon), 0.0);
    vec3 c = mix(vec3(0.012, 0.022, 0.045), vec3(0.002, 0.005, 0.016), smoothstep(0.0, 0.6, d.y));
    vec2 q = d.xz / (max(d.y, 0.0) + 0.45) * 85.0; vec2 cell = floor(q); vec2 f = fract(q) - 0.5;
    c += vec3(0.85, 0.92, 1.0) * step(0.975, hash21(cell)) * smoothstep(0.32, 0.0, length(f)) * (0.3 + hash21(cell + 7.0)) * smoothstep(0.02, 0.2, d.y);
    return c + vec3(0.75, 0.85, 1.0) * (0.05 * pow(m, 40.0) + 2.6 * smoothstep(0.99955, 0.99975, m));
  }
  vec3 skyColor(vec3 d, vec3 sun) {
    if (uNight > 0.5) return nightSky(d, sun);
    float h = max(d.y, 0.0);
    float s = max(dot(d, sun), 0.0);
    float toward = 0.5 + 0.5 * dot(normalize(d.xz + 1e-4), normalize(sun.xz));
    vec3 zenith = vec3(0.035, 0.13, 0.33), mid = vec3(0.2, 0.39, 0.6), low = mix(vec3(0.42, 0.5, 0.6), vec3(1.05, 0.62, 0.32), pow(toward, 2.5));
    vec3 c = mix(low, mid, smoothstep(0.0, 0.24, h)); c = mix(c, zenith, smoothstep(0.14, 0.85, h));
    c += vec3(1.0, 0.6, 0.28) * (0.22 * pow(s, 9.0) + 0.5 * pow(s, 60.0)) + vec3(1.0, 0.86, 0.62) * 9.0 * smoothstep(0.99965, 0.9999, s);
    if (d.y > 0.01) {
      vec2 q = d.xz / (d.y + 0.16);
      float n = fbm(q * vec2(0.85, 1.5) + vec2(3.0, 1.0)), hi = fbm(q * vec2(0.5, 2.4) + 20.0);
      float cl = smoothstep(0.46, 0.7, n) * smoothstep(0.01, 0.13, d.y);
      float shade = fbm((q + sun.xz * 0.16) * vec2(0.85, 1.5) + vec2(3.0, 1.0));
      vec3 lit = mix(vec3(0.92, 0.86, 0.82), vec3(1.5, 0.95, 0.58), pow(toward, 2.0));
      c = mix(c, mix(lit, vec3(0.23, 0.29, 0.4), smoothstep(0.38, 0.72, shade)), cl * 0.9);
      c = mix(c, lit, smoothstep(0.55, 0.85, hi) * 0.32 * smoothstep(0.1, 0.4, d.y));
    }
    return c;
  }
`;
