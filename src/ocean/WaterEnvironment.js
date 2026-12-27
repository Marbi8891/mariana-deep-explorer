import { Color, FogExp2, DirectionalLight, HemisphereLight, Mesh, SphereGeometry, ShaderMaterial, BackSide, Vector3 } from 'three';
import { WATER_GLSL } from '../core/waterShader.js';
import { SKY_GLSL, NIGHT } from './sky.js';
import { lightFraction } from '../physics/seawater.js';

export const SUN = new Vector3(-0.5, 0.36, -0.79).normalize();
/** Color base del agua (lineal) por profundidad. La penumbra se alarga respecto a la real, como un ojo adaptado. */
const PALETTE = [[0, 0.012, 0.215, 0.34], [30, 0.006, 0.145, 0.285], [100, 0.002, 0.062, 0.175], [200, 0.0006, 0.021, 0.09], [450, 0.0002, 0.008, 0.05], [750, 0, 0.002, 0.018], [1000, 0, 0.0002, 0.003], [1200, 0, 0, 0]];

function paletteAt(depth, out) {
  let i = 1;
  while (i < PALETTE.length - 1 && depth > PALETTE[i][0]) i++;
  const a = PALETTE[i - 1];
  const b = PALETTE[i];
  const t = Math.min(1, Math.max(0, (depth - a[0]) / (b[0] - a[0])));
  return out.setRGB(a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t);
}

/** Bóveda, niebla y luz natural en función de la profundidad de la cámara. */
export class WaterEnvironment {
  constructor(scene) {
    this.scene = scene;
    this.base = new Color();
    scene.fog = new FogExp2(0x000000, 0.02);
    this.sun = new DirectionalLight(0xfff2dc, 3);
    this.sun.position.copy(SUN);
    this.ambient = new HemisphereLight(0x9fd8ff, 0x0a2233, 1);
    this.material = new ShaderMaterial({
      side: BackSide, depthWrite: false, depthTest: false, fog: false,
      uniforms: { uBase: { value: this.base }, uSun: { value: SUN }, uTime: { value: 0 }, uAbove: { value: 1 }, uDepth: { value: 0 }, uNight: NIGHT },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); }',
      fragmentShader: /* glsl */ `
        varying vec3 vDir; uniform vec3 uBase, uSun; uniform float uTime, uAbove, uDepth;
        ${WATER_GLSL} ${SKY_GLSL}
        void main() {
          vec3 d = normalize(vDir);
          if (uAbove > 0.5) { gl_FragColor = vec4(skyColor(d, uSun), 1.0); return; }
          vec3 c = waterInscatter(d, uBase);
          // Resplandor y haces hacia el sol; se apagan en los primeros 150 m
          vec3 s = normalize(vec3(uSun.x * 0.45, 0.8, uSun.z * 0.45));
          float k = max(dot(d, s), 0.0);
          vec3 t1 = normalize(cross(s, vec3(0.0, 0.0, 1.0))), t2 = cross(s, t1);
          float a = atan(dot(d, t2), dot(d, t1));
          float rays = 0.55 * vnoise(vec2(a * 7.0, uTime * 0.16)) + 0.45 * vnoise(vec2(a * 17.0 + 9.0, uTime * 0.27));
          float fade = exp(-uDepth / 75.0);
          c += uBase * fade * (pow(k, 3.0) * 2.4 + pow(k, 14.0) * 5.0) * (0.45 + 1.1 * rays);
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    this.dome = new Mesh(new SphereGeometry(10, 40, 24), this.material);
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -10;
    scene.add(this.sun, this.ambient, this.dome);
  }

  update(cameraY, above, time) {
    const depth = Math.max(0, -cameraY);
    const u = this.material.uniforms;
    u.uTime.value = time;
    u.uAbove.value = above ? 1 : 0;
    u.uDepth.value = depth;
    paletteAt(depth, this.base);
    const light = NIGHT.value ? 0.045 : 1; // luna: muy por debajo del sol, pero suficiente para orientarse
    this.base.multiplyScalar(light);
    this.scene.fog.color.copy(this.base);
    if (above) {
      this.scene.fog.density = 0.00012;
      if (light < 1) this.scene.fog.color.setRGB(0.012, 0.022, 0.045); else this.scene.fog.color.setRGB(0.5, 0.45, 0.4);
      this.sun.intensity = light < 1 ? 0.35 : 2.5;
      this.sun.color.set(light < 1 ? 0xbfd4ff : 0xffcf9a);
      this.sun.position.copy(SUN);
      this.ambient.intensity = light < 1 ? 0.12 : 0.75;
      this.scene.environmentIntensity = light < 1 ? 0.06 : 0.3;
    } else {
      this.scene.fog.density = 0.0165 + 0.004 * Math.min(1, depth / 1500);
      // La luz visible decae más despacio que la física para representar la adaptación del ojo (docs/FISICA.md)
      const seen = light * Math.sqrt(lightFraction(depth));
      this.sun.color.setRGB(0.32 * Math.exp(-depth / 12) + 0.18, 0.82, 1);
      this.sun.position.set(SUN.x * 0.45, 0.8, SUN.z * 0.45); // refractada: casi vertical
      this.sun.intensity = 1.9 * seen;
      this.ambient.intensity = 1.1 * seen;
      this.scene.environmentIntensity = 0.045 + 0.25 * seen;
    }
    this.daylight = light * (above ? 1 : Math.sqrt(lightFraction(depth)));
  }
}
