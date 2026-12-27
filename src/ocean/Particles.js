import { DoubleSide, InstancedBufferGeometry, PlaneGeometry, InstancedBufferAttribute, ShaderMaterial, AdditiveBlending, Mesh, Vector3, Color } from 'three';
import { mulberry } from '../physics/noise.js';

/**
 * Nieve marina, plancton y destellos bioluminiscentes. Un solo búfer: las partículas viven en una caja que se
 * repite alrededor de la cámara y se alargan con la velocidad aparente. No hay trabajo por partícula en CPU.
 */
export class Particles {
  constructor(scene, lamps) {
    this.lamps = lamps;
    this.velocity = new Vector3();
    this.material = new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
      uniforms: {
        uTime: { value: 0 }, uStreak: { value: new Vector3() }, uAmbient: { value: new Color() }, uBio: { value: 0 }, uPlankton: { value: 0 },
        uLampPos: { value: lamps.origin }, uLampDir: { value: lamps.direction }, uLamp: { value: 1 }, uFlow: { value: new Vector3() },
      },
      vertexShader: /* glsl */ `
        attribute vec4 aSeed; uniform float uTime, uBio, uPlankton, uLamp; uniform vec3 uStreak, uAmbient, uLampPos, uLampDir, uFlow;
        varying vec2 vUv; varying vec3 vCol;
        void main() {
          const float B = 28.0; float s = aSeed.w;
          vec3 drift = vec3(sin(uTime * 0.13 + s * 40.0), 0.0, cos(uTime * 0.11 + s * 63.0)) * 0.7 + uFlow;
          vec3 p = mod(aSeed.xyz * B + drift - cameraPosition, B) - B * 0.5;
          float d = length(p); vec3 w = p + cameraPosition;
          bool bio = s > 0.86;
          vec3 L = w - uLampPos; float ld = length(L); float cone = smoothstep(0.8, 0.95, dot(L / max(ld, 0.01), uLampDir));
          float lit = uLamp * (cone * 9.0 / (4.0 + ld * ld * 0.05) * exp(-ld * 0.03) + 0.5 / (1.0 + ld * ld * 0.03));
          vCol = uAmbient * (0.5 + s) + vec3(0.62, 0.8, 0.88) * lit * (0.25 + 0.75 * s);
          vCol = mix(vCol, vCol * vec3(0.8, 1.3, 0.75) * 1.7, uPlankton);
          float size = 0.014 + 0.036 * s * s;
          if (bio) {
            float tw = pow(max(0.0, sin(uTime * (0.35 + fract(s * 91.0)) + s * 700.0)), 22.0);
            vCol += mix(vec3(0.05, 0.6, 1.0), vec3(0.1, 1.0, 0.75), fract(s * 313.0)) * tw * uBio * 1.8; size *= 1.0 + tw * uBio * 1.4;
          }
          vCol *= (1.0 - smoothstep(8.5, 14.0, d)) * smoothstep(0.5, 1.8, d);
          if (w.y > -0.3) vCol = vec3(0.0);
          vec4 a = viewMatrix * vec4(w, 1.0); vec4 b = viewMatrix * vec4(w + uStreak, 1.0);
          vec2 dir = b.xy - a.xy; float l = length(dir); vec2 ax = l > 1e-4 ? dir / l : vec2(0.0, 1.0); vec2 sd = vec2(-ax.y, ax.x);
          size = max(size, -a.z * 0.0021);
          vCol *= size / (size + l * 0.12);
          vec4 q = mix(a, b, position.y + 0.5); q.xy += (sd * position.x * 2.0 + ax * position.y * 2.0) * size;
          vUv = position.xy * 2.0; gl_Position = projectionMatrix * q;
        }`,
      fragmentShader: 'varying vec2 vUv; varying vec3 vCol; void main(){ float r = dot(vUv, vUv); if (r > 1.0) discard; gl_FragColor = vec4(vCol * (1.0 - r) * (1.0 - r), 1.0); }',
    });
    this.mesh = new Mesh(new InstancedBufferGeometry(), this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    scene.add(this.mesh);
  }

  setQuality(q) {
    this.mesh.geometry.dispose();
    const g = new InstancedBufferGeometry().copy(new PlaneGeometry(1, 1));
    g.setAttribute('aSeed', new InstancedBufferAttribute(Float32Array.from({ length: q.snow * 4 }, mulberry(11)), 4));
    g.instanceCount = q.snow;
    this.mesh.geometry = g;
  }

  /** @param {Vector3} apparent velocidad aparente del vehículo en unidades de escena por segundo */
  update(dt, depth, above, time, apparent, env) {
    const u = this.material.uniforms;
    this.mesh.visible = !above;
    u.uTime.value = time;
    u.uStreak.value.copy(apparent).multiplyScalar(1 / 45).clampLength(0, 3.2);
    u.uFlow.value.y -= dt * 0.06;
    u.uAmbient.value.copy(env.base).multiplyScalar(1.5);
    u.uLamp.value = this.lamps.level;
    u.uBio.value = Math.min(1, Math.max(0, (depth - 180) / 300)) * (1 - 0.75 * Math.min(1, Math.max(0, (depth - 2500) / 3500)));
    u.uPlankton.value = Math.max(0, 1 - Math.abs(depth - 110) / 90);
  }
}
