import {
  Group, Mesh, LatheGeometry, TorusGeometry, CylinderGeometry, SphereGeometry, PlaneGeometry, CircleGeometry, MeshMatcapMaterial, MeshBasicMaterial, ShaderMaterial,
  CanvasTexture, SRGBColorSpace, Vector2, DoubleSide,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { tentacle } from '../assets/loft.js';
import { NOISE_GLSL } from '../core/waterShader.js';
import { fmt } from '../hud/dom.js';
import { temperatureAt } from '../physics/seawater.js';
import { seafloorDepth } from '../physics/bathymetry.js';

const SONAR_RANGE = 80; // m
const PROFILE_RANGE = 400; // m

/** Esfera iluminada pintada en un lienzo: sombrea el interior sin añadir luces a toda la escena. */
function matcap(base, light, rim) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  for (const [x, y, r, color] of [[64, 16, 76, light], [16, 98, 52, rim], [112, 98, 52, rim]]) {
    const grad = g.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, color); grad.addColorStop(1, 'transparent');
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Interior de la esfera de presión: ventana, revestimiento acolchado, instrumentos con lecturas reales y vaho. */
export class Cabin {
  constructor() {
    this.group = new Group();
    this.group.visible = false;
    const late = { transparent: true, fog: false }; // se dibuja al final y sobre lo demás: el agua no invade la cabina
    this.materials = {
      wall: new MeshMatcapMaterial({ ...late, matcap: matcap('#18242b', '#7d929c', '#2b6172'), side: DoubleSide }),
      metal: new MeshMatcapMaterial({ ...late, matcap: matcap('#222b30', '#dfe8ea', '#3f8496'), side: DoubleSide }),
      dark: new MeshMatcapMaterial({ ...late, matcap: matcap('#05080a', '#3b474d', '#11303a') }),
      accent: new MeshMatcapMaterial({ ...late, matcap: matcap('#5a2204', '#ff9d55', '#8a3a0c') }),
    };
    const parts = { wall: [], metal: [], dark: [], accent: [] };
    const add = (m, g, p = [0, 0, 0], r = [0, 0, 0]) => { const q = (g.index ? g.toNonIndexed() : g).rotateX(r[0]).rotateY(r[1]).rotateZ(r[2]).translate(...p); q.deleteAttribute('uv'); parts[m].push(q); };
    const lathe = (pts) => new LatheGeometry(pts.map(([r, z]) => new Vector2(r, z)), 96).rotateX(Math.PI / 2);
    // Asiento cónico de la ventana y aro atornillado
    add('metal', lathe([[0.5, -0.86], [0.512, -0.78], [0.53, -0.735], [0.56, -0.725], [0.625, -0.722], [0.645, -0.705], [0.65, -0.68]]));
    add('dark', new TorusGeometry(0.507, 0.012, 12, 96), [0, 0, -0.775]);
    for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * Math.PI * 2; add('dark', new CylinderGeometry(0.0125, 0.0125, 0.022, 6), [Math.cos(a) * 0.592, Math.sin(a) * 0.592, -0.715], [Math.PI / 2, 0, 0]); }
    // Pared acolchada en gajos
    add('wall', lathe([[0.65, -0.69], [0.7, -0.655], [0.8, -0.6], [0.95, -0.48], [1.12, -0.28], [1.24, 0], [1.28, 0.3]]));
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const at = (r, z) => [Math.cos(a) * r, Math.sin(a) * r, z];
      add('dark', tentacle([at(0.67, -0.68), at(0.8, -0.597), at(0.95, -0.476), at(1.12, -0.275), at(1.22, -0.05)], 0.007, 0.011, 18, 7));
    }
    // Asideros, conducciones y mazos de cable
    for (const s of [-1, 1]) {
      add('accent', tentacle([[s * 0.71, 0.3, -0.62], [s * 0.72, 0.33, -0.55], [s * 0.82, 0.13, -0.5], [s * 0.82, 0.1, -0.57]], 0.014, 0.014, 26, 10));
      for (let k = 0; k < 3; k++) add(k ? 'dark' : 'metal', tentacle([[s * (0.24 + k * 0.05), 0.72, -0.62], [s * (0.5 + k * 0.045), 0.6 + k * 0.02, -0.6], [s * (0.72 + k * 0.03), 0.43 + k * 0.03, -0.57], [s * 0.97, 0.36 + k * 0.05, -0.42]], 0.0125, 0.0125, 30, 8));
      // Consolas
      add('dark', new RoundedBoxGeometry(0.265, 0.25, 0.05, 3, 0.014), [s * 0.692, -0.215, -0.565], [0, -s * 0.42, 0]);
      for (let i = 0; i < 5; i++) { const x = s * (0.612 + i * 0.038); const z = -0.545 + (i * 0.038 - 0.076) * 0.44; add('metal', new CylinderGeometry(0.0052, 0.0052, 0.03, 8), [x, -0.317, z], [1.1 + (i % 2) * 0.7, 0, 0]); add('metal', new CylinderGeometry(0.0095, 0.0095, 0.007, 12), [x, -0.317, z - 0.004], [Math.PI / 2, 0, 0]); }
    }
    let first = true;
    for (const [k, list] of Object.entries(parts)) {
      const mesh = new Mesh(mergeGeometries(list), this.materials[k]);
      mesh.renderOrder = 50;
      mesh.frustumCulled = false;
      if (first) { mesh.renderOrder = 49; mesh.onBeforeRender = (renderer) => renderer.clearDepth(); first = false; }
      this.group.add(mesh);
    }
    this.#lights();
    this.#screens();
    this.#glass();
  }

  #lights() {
    const dot = new SphereGeometry(0.0055, 8, 6);
    for (const [x, y, z, c] of [[-0.617, -0.335, -0.535, 0x4dff9a], [-0.657, -0.335, -0.52, 0x4dff9a], [-0.697, -0.335, -0.503, 0xffb34d], [0.617, -0.335, -0.535, 0x4dff9a], [0.657, -0.335, -0.52, 0x4fdcf2], [0.697, -0.335, -0.503, 0xff5a3c]]) {
      const m = new Mesh(dot, new MeshBasicMaterial({ color: c, transparent: true, fog: false }));
      m.position.set(x, y, z); m.renderOrder = 51;
      this.group.add(m);
    }
  }

  #screens() {
    this.screens = [-1, 1].map((s) => {
      const canvas = document.createElement('canvas');
      canvas.width = 320; canvas.height = 236;
      const texture = new CanvasTexture(canvas);
      texture.colorSpace = SRGBColorSpace;
      const mesh = new Mesh(new PlaneGeometry(0.218, 0.161), new MeshBasicMaterial({ map: texture, transparent: true, fog: false }));
      mesh.position.set(s * 0.6805, -0.193, -0.5385);
      mesh.rotation.y = -s * 0.42;
      mesh.renderOrder = 52;
      this.group.add(mesh);
      return { g: canvas.getContext('2d'), texture };
    });
    this.clock = 1;
  }

  /** Vaho en la ventana: crece cuando el agua enfría el metacrilato. Efecto visual, no un cálculo de condensación. */
  #glass() {
    this.glass = new ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uCold: { value: 0 }, uGlow: { value: 0 } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xy / 0.51; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `varying vec2 vP; uniform float uCold, uGlow; ${NOISE_GLSL}
        void main() {
          float r = length(vP); float n = fbm(vP * 4.0 + 7.0);
          float mist = smoothstep(1.02 - 0.34 * uCold, 1.04, r + (n - 0.5) * 0.3) * uCold;
          vec2 q = vP * 34.0; vec2 id = floor(q); vec2 f = fract(q) - 0.5 - (vec2(hash21(id), hash21(id + 9.0)) - 0.5) * 0.6;
          float drop = smoothstep(0.24 * hash21(id + 3.0), 0.0, length(f)) * step(0.45, hash21(id + 5.0));
          float a = mist * (0.32 + 0.4 * drop) + smoothstep(0.9, 1.0, r) * 0.25;
          vec3 sheen = vec3(0.5, 0.7, 0.75) * pow(max(0.0, 1.0 - length(vP - vec2(-0.45, 0.62)) * 1.6), 2.0) * 0.05;
          gl_FragColor = vec4(mix(vec3(0.01, 0.02, 0.025), vec3(0.2, 0.3, 0.33) * (0.35 + uGlow), clamp(mist * 1.4, 0.0, 1.0)) + sheen, clamp(a + sheen.g, 0.0, 0.85));
        }`,
    });
    const m = new Mesh(new CircleGeometry(0.51, 64), this.glass);
    m.position.z = -0.8;
    m.renderOrder = 48; // antes que el marco, con la profundidad de la escena aún intacta
    this.group.add(m);
  }

  /** @param view  { depth, altitude, heading, yaw, position, contacts, daylight, lamp } */
  update(dt, view) {
    if (!this.group.visible) return;
    this.glass.uniforms.uCold.value = Math.min(1, Math.max(0, (18 - temperatureAt(view.depth)) / 15));
    this.glass.uniforms.uGlow.value = Math.max(view.daylight, view.lamp * 0.35);
    this.clock += dt;
    if (this.clock < 0.2) return;
    this.clock = 0;
    this.#sonar(this.screens[0], view);
    this.#profile(this.screens[1], view);
  }

  #frame({ g }, title, value) {
    g.fillStyle = '#02141c'; g.fillRect(0, 0, 320, 236);
    g.font = '600 21px "Archivo Variable", Arial, sans-serif'; g.textBaseline = 'alphabetic';
    g.textAlign = 'left'; g.fillStyle = '#4fdcf2'; g.fillText(title, 12, 26);
    g.textAlign = 'right'; g.fillStyle = '#e4f5f8'; g.fillText(value, 308, 26);
    return g;
  }

  /** Sónar frontal: relieve por delante (más claro cuanto más alto respecto al casco) y ecos de animales en naranja. */
  #sonar(screen, { position: p, yaw, contacts }) {
    const g = this.#frame(screen, 'Sónar', `${SONAR_RANGE} m`);
    const ox = 160;
    const oy = 226;
    const R = 186;
    const beams = 28;
    const cells = 13;
    const half = 0.95;
    for (let i = 0; i < beams; i++) {
      const a0 = -half + (i / beams) * half * 2;
      const a1 = a0 + (half * 2) / beams;
      const dir = yaw - (a0 + a1) / 2;
      for (let k = 0; k < cells; k++) {
        const d = ((k + 0.5) / cells) * SONAR_RANGE;
        const rise = -seafloorDepth(p.x - Math.sin(dir) * d, p.z - Math.cos(dir) * d) - p.y; // positivo: el fondo queda por encima del casco
        const echo = Math.min(1, Math.max(0, (rise + 45) / 60));
        if (echo <= 0) continue;
        g.fillStyle = rise > -2 ? `rgba(255,154,82,${0.35 + echo * 0.5})` : `rgba(79,220,242,${echo * 0.7})`;
        g.beginPath();
        g.arc(ox, oy, (R * (k + 1)) / cells, a0 - Math.PI / 2, a1 - Math.PI / 2);
        g.arc(ox, oy, (R * k) / cells, a1 - Math.PI / 2, a0 - Math.PI / 2, true);
        g.fill();
      }
    }
    g.strokeStyle = '#4fdcf266'; g.lineWidth = 1.5;
    for (const q of [0.5, 1]) { g.beginPath(); g.arc(ox, oy, R * q, -half - Math.PI / 2, half - Math.PI / 2); g.stroke(); }
    for (const s of [-half, half]) { g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + Math.sin(s) * R, oy - Math.cos(s) * R); g.stroke(); }
    g.fillStyle = '#ffb98a';
    for (const c of contacts) {
      const dx = c.x - p.x;
      const dz = c.z - p.z;
      const d = Math.hypot(dx, dz);
      let a = yaw - Math.atan2(-dx, -dz);
      a = Math.atan2(Math.sin(a), Math.cos(a));
      if (d > SONAR_RANGE || Math.abs(a) > half) continue;
      g.beginPath(); g.arc(ox + (Math.sin(a) * d * R) / SONAR_RANGE, oy - (Math.cos(a) * d * R) / SONAR_RANGE, 4.5, 0, 7); g.fill();
    }
    screen.texture.needsUpdate = true;
  }

  /** Corte del fondo en el rumbo actual, con el casco en su cota. La escala vertical se ajusta a lo que haya que enseñar. */
  #profile(screen, { position: p, yaw, heading, altitude }) {
    const g = this.#frame(screen, `Rumbo ${String(Math.round(heading) % 360).padStart(3, '0')}°`, altitude > 999 ? 'fondo lejos' : `${fmt(PROFILE_RANGE)} m`);
    const n = 70;
    const floor = Array.from({ length: n + 1 }, (_, i) => { const d = (i / n) * PROFILE_RANGE; return -seafloorDepth(p.x - Math.sin(yaw) * d, p.z - Math.cos(yaw) * d); });
    const top = Math.max(p.y, ...floor) + 25;
    const span = Math.max(120, top - Math.min(...floor) + 20);
    const Y = (v) => 40 + ((top - v) / span) * 190;
    const X = (i) => 12 + (i / n) * 296;
    g.beginPath(); g.moveTo(X(0), 236); floor.forEach((v, i) => g.lineTo(X(i), Y(v))); g.lineTo(X(n), 236); g.closePath();
    g.fillStyle = '#3a2f22'; g.fill();
    g.beginPath(); floor.forEach((v, i) => (i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)))); g.strokeStyle = '#d8b585'; g.lineWidth = 3; g.stroke();
    const y = Y(p.y);
    g.setLineDash([6, 7]); g.strokeStyle = '#4fdcf288'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(0), y); g.lineTo(X(n), y); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#ff9a52'; g.beginPath(); g.moveTo(12, y - 7); g.lineTo(28, y); g.lineTo(12, y + 7); g.closePath(); g.fill();
    screen.texture.needsUpdate = true;
  }
}

/** Escotilla con tapa abatible y pozo iluminado, para la secuencia de embarque. */
export class Hatch {
  constructor(material) {
    this.group = new Group();
    this.group.position.set(0, 1.79, -0.55);
    // Pozo con profundidad real calculada en el shader: así no hay que abrir un hueco en la malla del casco
    const inside = new ShaderMaterial({
      vertexShader: 'varying vec3 vP, vD; void main(){ vP = position; vD = position - (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `varying vec3 vP, vD; const float R = 0.33, H = 1.7;
        void main() {
          vec3 d = normalize(vD); float a = dot(d.xz, d.xz), b = dot(vP.xz, d.xz), c = dot(vP.xz, vP.xz) - R * R;
          float t = (-b + sqrt(max(b * b - a * c, 0.0))) / max(a, 1e-5); vec3 h = vP + d * t; vec3 col;
          if (h.y < -H) {
            h = vP + d * ((-H - vP.y) / d.y); vec2 g = abs(fract(h.xz * 16.0) - 0.5);
            col = vec3(0.34, 0.29, 0.22) * (0.35 + 0.65 * smoothstep(0.08, 0.2, min(g.x, g.y))) * (1.3 - length(h.xz) * 2.0);
          } else {
            float y = -h.y; float ang = atan(h.x, h.z);
            col = vec3(0.3, 0.33, 0.34) * (0.12 + 0.9 * exp(-y * 1.1) * 0.35 + 0.8 * exp(-(H - y) * 2.4));
            float rung = smoothstep(0.02, 0.012, abs(fract(y / 0.27) * 0.27 - 0.13)) * smoothstep(0.62, 0.56, abs(ang));
            float rail = smoothstep(0.05, 0.03, abs(abs(ang) - 0.6)); col = mix(col, vec3(0.78, 0.36, 0.12) * (0.35 + 0.9 * exp(-(H - y) * 1.6) + 0.4 * exp(-y)), max(rung, rail));
            col += vec3(1.0, 0.72, 0.4) * 1.6 * exp(-pow((y - 1.45) / 0.035, 2.0)); // aro de luz de la esfera
            col += vec3(0.6, 0.4, 0.2) * 0.25 * exp(-abs(y - 1.45) * 5.0);
          }
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    const shaft = new Mesh(new CircleGeometry(0.33, 48).rotateX(-Math.PI / 2), inside);
    shaft.position.y = 0.004;
    const lip = new Mesh(new TorusGeometry(0.345, 0.028, 12, 56).rotateX(Math.PI / 2), material.titanium);
    lip.position.y = 0.01;
    this.lid = new Group();
    this.lid.position.set(0, 0.035, 0.36);
    const wheel = mergeGeometries([new TorusGeometry(0.14, 0.014, 8, 32).rotateX(Math.PI / 2).translate(0, 0.09, 0), new CylinderGeometry(0.012, 0.012, 0.28, 8).rotateZ(Math.PI / 2).translate(0, 0.09, 0), new CylinderGeometry(0.012, 0.012, 0.28, 8).rotateX(Math.PI / 2).translate(0, 0.09, 0), new CylinderGeometry(0.03, 0.03, 0.1, 12).translate(0, 0.05, 0)]).translate(0, 0, -0.36);
    this.lid.add(new Mesh(new CylinderGeometry(0.33, 0.36, 0.055, 48).translate(0, 0.015, -0.36), material.accent), new Mesh(wheel, material.titanium), new Mesh(new CylinderGeometry(0.27, 0.27, 0.03, 40).translate(0, -0.025, -0.36), material.dark));
    this.group.add(shaft, lip, this.lid);
  }
  set open(k) { this.lid.rotation.x = k * 1.95; }
}
