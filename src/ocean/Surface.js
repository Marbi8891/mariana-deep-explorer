import { BufferGeometry, Float32BufferAttribute, Mesh, ShaderMaterial, DoubleSide, Vector2 } from 'three';
import { place } from '../expeditions/active.js';
import { SKY_GLSL, NIGHT } from './sky.js';
import { WAVES_GLSL } from './waves.js';
import { WATER_GLSL } from '../core/waterShader.js';
import { SUN } from './WaterEnvironment.js';

/** Malla polar: densa bajo la cámara y abierta hacia el horizonte. */
function polarGrid(rings, radius) {
  const seg = Math.round(rings * 1.3);
  const pos = [0, 0, 0];
  const idx = [];
  for (let i = 1; i <= rings; i++) {
    const r = radius * (i / rings) ** 3.4 + i * 0.35;
    for (let j = 0; j < seg; j++) { const a = (j / seg) * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
  }
  for (let j = 0; j < seg; j++) idx.push(0, 1 + ((j + 1) % seg), 1 + j);
  for (let i = 0; i < rings - 1; i++) for (let j = 0; j < seg; j++) {
    const a = 1 + i * seg + j;
    const b = 1 + i * seg + ((j + 1) % seg);
    idx.push(a, b, a + seg, b, b + seg, a + seg);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

/** Superficie del mar vista desde arriba (Fresnel) y desde abajo (ventana de Snell). */
export class Surface {
  constructor(scene, env) {
    this.material = new ShaderMaterial({
      side: DoubleSide, transparent: true,
      uniforms: { uTime: { value: 0 }, uSun: { value: SUN }, uBase: { value: env.base }, uDensity: { value: 0.0165 }, uAbove: { value: 1 }, uNight: NIGHT, uOrigin: { value: new Vector2(place.relief.start.x, place.relief.start.z) } },
      vertexShader: /* glsl */ `
        uniform float uTime; varying vec3 vWorld; varying vec3 vNrm; varying float vH;
        ${WAVES_GLSL}
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0); vec3 d, n; waves(w.xz, uTime, d, n);
          float far = smoothstep(900.0, 200.0, length(position.xz)); w.xyz += d * far;
          vWorld = w.xyz; vNrm = n; vH = d.y; gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uDensity, uAbove; uniform vec2 uOrigin; uniform vec3 uSun, uBase; varying vec3 vWorld, vNrm; varying float vH;
        ${WATER_GLSL} ${SKY_GLSL}
        vec2 ripple(vec2 p, float t) {
          float e = 0.08; vec2 q = p * 0.9 + vec2(t * 0.55, t * 0.2), r = p * 2.3 - vec2(t * 0.3, -t * 0.7);
          float a = vnoise(q) + 0.5 * vnoise(r);
          return vec2(vnoise(q + vec2(e, 0)) + 0.5 * vnoise(r + vec2(e, 0)) - a, vnoise(q + vec2(0, e)) + 0.5 * vnoise(r + vec2(0, e)) - a) / e;
        }
        void main() {
          vec3 toP = vWorld - cameraPosition; float dist = length(toP); vec3 v = toP / dist; float alpha = 1.0;
          vec2 rp = ripple(vWorld.xz - uOrigin, uTime) * 0.11 / (1.0 + dist * 0.02);
          vec3 n = normalize(vNrm + vec3(-rp.x, 0.0, -rp.y)); vec3 c;
          if (uAbove > 0.5) {
            n = normalize(mix(n, vec3(0, 1, 0), smoothstep(150.0, 1500.0, dist)));
            float f = 0.02 + 0.98 * pow(1.0 - max(dot(-v, n), 0.0), 5.0);
            vec3 r = reflect(v, n); r.y = abs(r.y);
            float day = 1.0 - 0.93 * uNight;
            vec3 deep = vec3(0.004, 0.05, 0.1) + vec3(0.01, 0.12, 0.13) * smoothstep(-0.4, 1.2, vH) * (0.5 + 0.5 * pow(max(dot(v, uSun), 0.0), 2.0));
            deep *= day;
            c = mix(deep, min(skyColor(r, uSun), vec3(mix(1.5, 0.05, uNight))), f);
            float sp = max(dot(r, uSun), 0.0); c += mix(vec3(1.0, 0.8, 0.55), vec3(0.22, 0.27, 0.36), uNight) * (pow(sp, 420.0) * 2.6 + pow(sp, 40.0) * 0.05);
            vec2 fp = vWorld.xz - uOrigin; // cerca del origen: evita perder precisión en el ruido
            float web = 1.0 - abs(vnoise(fp * 1.3 + vnoise(fp * 0.7) * 2.0) * 2.0 - 1.0);
            float foam = smoothstep(0.72, 1.15, vH + 0.3 * vnoise(fp * 0.35)) * smoothstep(0.72, 0.98, web) * (0.5 + 0.5 * vnoise(fp * 9.0));
            c = mix(c, vec3(0.82, 0.86, 0.88) * day, foam * 0.6 * (1.0 - smoothstep(30.0, 220.0, dist)));
            c = mix(c, skyColor(normalize(vec3(v.x, 0.02, v.z)), uSun), smoothstep(700.0, 3600.0, dist) * 0.8);
          } else {
            vec3 dn = -n; float cosI = max(dot(v, n), 0.0);
            vec3 t = refract(v, dn, 1.333);
            float f = clamp(0.02 + 0.98 * pow(1.0 - cosI, 3.0), 0.0, 1.0);
            vec3 below = waterInscatter(reflect(v, dn), uBase) * 1.15;
            vec3 above = dot(t, t) < 0.01 ? below : skyColor(normalize(t), uSun) * vec3(0.55, 0.95, 1.0) * 1.25;
            c = mix(above, below, dot(t, t) < 0.01 ? 1.0 : f * 0.7);
            alpha = exp(-dist * uDensity * 0.95); // se funde con la bóveda, que ya lleva la luz difusa
          }
          gl_FragColor = vec4(c, alpha);
        }`,
    });
    this.mesh = new Mesh(polarGrid(100, 3800), this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -5;
    scene.add(this.mesh);
  }

  setQuality(q) {
    this.mesh.geometry.dispose();
    this.mesh.geometry = polarGrid(q.surfaceSegments, 3800);
  }

  update(camera, above, time, density) {
    this.mesh.visible = camera.position.y > -170;
    if (!this.mesh.visible) return;
    this.mesh.position.set(camera.position.x, 0, camera.position.z);
    const u = this.material.uniforms;
    u.uTime.value = time;
    u.uAbove.value = above ? 1 : 0;
    u.uDensity.value = density;
  }
}
