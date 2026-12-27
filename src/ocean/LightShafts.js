import { InstancedBufferGeometry, PlaneGeometry, InstancedBufferAttribute, ShaderMaterial, AdditiveBlending, Mesh, DoubleSide } from 'three';
import { mulberry } from '../physics/noise.js';
import { SUN } from './WaterEnvironment.js';

/** Haces de sol con volumen: láminas alineadas con la luz que se reciclan alrededor de la cámara. */
export class LightShafts {
  constructor(scene, env) {
    this.material = new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide,
      uniforms: { uTime: { value: 0 }, uFade: { value: 1 }, uBase: { value: env.base }, uAxis: { value: SUN } },
      vertexShader: /* glsl */ `
        attribute vec4 aSeed; uniform vec3 uAxis; varying vec2 vUv; varying float vSeed, vNear;
        void main() {
          vUv = uv; vSeed = aSeed.w; const float B = 90.0;
          vec2 c = mod(aSeed.xy * B - cameraPosition.xz, B) - B * 0.5 + cameraPosition.xz;
          vec3 axis = normalize(vec3(uAxis.x * 0.45, 0.8, uAxis.z * 0.45));
          vec3 mid = vec3(c.x, cameraPosition.y, c.y);
          vec3 side = normalize(cross(axis, mid - cameraPosition + vec3(0.001)));
          vec3 w = mid + axis * position.y * 130.0 + side * position.x * (2.0 + aSeed.z * 6.0);
          vNear = smoothstep(4.0, 18.0, length(c - cameraPosition.xz)) * smoothstep(46.0, 30.0, length(c - cameraPosition.xz));
          w.y = min(w.y, 0.0); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uFade; uniform vec3 uBase; varying vec2 vUv; varying float vSeed, vNear;
        void main() {
          float x = 1.0 - abs(vUv.x * 2.0 - 1.0); x = x * x * (3.0 - 2.0 * x);
          float a = x * smoothstep(0.0, 0.5, vUv.y) * smoothstep(1.0, 0.8, vUv.y);
          a *= 0.55 + 0.45 * sin(uTime * (0.25 + vSeed * 0.5) + vSeed * 40.0);
          gl_FragColor = vec4(uBase * 0.95 * a * uFade * vNear, 1.0);
        }`,
    });
    this.mesh = new Mesh(new InstancedBufferGeometry(), this.material);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }

  setQuality(q) {
    this.mesh.geometry.dispose();
    const g = new InstancedBufferGeometry().copy(new PlaneGeometry(1, 1));
    const r = mulberry(5);
    g.setAttribute('aSeed', new InstancedBufferAttribute(Float32Array.from({ length: q.shafts * 4 }, r), 4));
    g.instanceCount = q.shafts;
    this.mesh.geometry = g;
  }

  update(depth, above, time) {
    const fade = Math.exp(-depth / 60);
    this.mesh.visible = !above && fade > 0.03;
    this.material.uniforms.uFade.value = fade;
    this.material.uniforms.uTime.value = time;
  }
}
