import {
  BoxGeometry, CanvasTexture, CapsuleGeometry, CircleGeometry, CylinderGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion,
  SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loft, sectionAt } from '../assets/loft.js';
import { decalTexture } from '../assets/textures.js';
import { Arm } from './Arm.js';
import { Cabin, Hatch } from './Cabin.js';
import { subMaterials, updateFinish } from './finish.js';
import { Kit } from './Kit.js';

const Z = new Vector3(0, 0, 1);
const SPHERE = new Vector3(0, -0.22, -1.42);
const RADIUS = 1.02; // m, exterior de la esfera de presión
/** Carenado principal: [z, centro, semialto, semiancho, exponente]. */
const HULL = [[-2.05, 0.8, 0.3, 0.7, 3], [-1.72, 0.76, 0.56, 1.06, 3.4], [-1, 0.66, 0.78, 1.25, 3.9], [0, 0.6, 0.86, 1.3, 4.2], [1.2, 0.6, 0.86, 1.28, 4.2], [2.2, 0.66, 0.74, 1.08, 3.7], [2.95, 0.78, 0.5, 0.7, 3], [3.32, 0.84, 0.35, 0.48, 2.7], [3.5, 0.86, 0.22, 0.31, 2.5], [3.57, 0.87, 0.04, 0.06, 2.2]];
const RINGS = 88;
const SIDES = 72;

/** Sección del carenado en una cota z y su parámetro t. */
function hullAt(z) {
  let [a, b] = [0, 1];
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (sectionAt(HULL, m)[0] < z) a = m; else b = m; }
  return { t: a, section: sectionAt(HULL, a) };
}
const arc = (x, e) => Math.max(0, 1 - Math.abs(x) ** e) ** (1 / e);
/** Lámina que se amolda al costado (`side` ±1) o a la cubierta (`side` 0), centrada en [u, z]. */
function wrap(side, width, height, u, z, lift) {
  const g = new PlaneGeometry(width, height, 24, 10);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const along = side ? z - side * p.getX(i) : z - p.getY(i);
    const across = side ? u + p.getY(i) : u + p.getX(i);
    const [, y, h, w, e] = hullAt(along).section;
    if (side) p.setXYZ(i, side * (w * arc((across - y) / h, e) + lift), across, along);
    else p.setXYZ(i, across, y + h * arc(across / w, e) + lift, along);
  }
  g.computeVertexNormals();
  return g;
}

/** Pantallas y luz cálida del interior, vistas a través de la portilla. */
function interiorTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#070605'; g.fillRect(0, 0, 128, 128);
  const glow = g.createRadialGradient(64, 8, 4, 64, 20, 80); // plafón del techo
  glow.addColorStop(0, '#8a6236'); glow.addColorStop(0.4, '#33210f'); glow.addColorStop(1, 'transparent');
  g.fillStyle = glow; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#1a1511'; g.fillRect(0, 76, 128, 52); // consola
  g.filter = 'blur(1.2px)';
  for (const [x, y, w, h, color] of [[14, 84, 20, 13, '#174e5b'], [38, 82, 30, 17, '#1f7486'], [72, 84, 18, 13, '#174e5b'], [94, 84, 20, 13, '#3d4d2a']]) { g.fillStyle = color; g.fillRect(x, y, w, h); }
  for (let i = 0; i < 9; i++) { g.fillStyle = ['#a8652a', '#4b8f57', '#8a8f92'][i % 3]; g.fillRect(20 + i * 10, 106, 3, 3); }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/**
 * Sumergible MDE-01, diseño propio. Sigue la ingeniería común a los vehículos tripulados de máxima profundidad: esfera de
 * titanio, portillas pequeñas, espuma sintáctica bajo paneles, diez propulsores en tobera, lastres que se sueltan, dos
 * brazos hidráulicos y equipo externo. No reproduce ninguno en concreto. Proa en -Z, medidas en metros.
 */
export class SubmarineModel {
  constructor() {
    this.group = new Group();
    this.exterior = new Group();
    this.group.add(this.exterior);
    this.materials = subMaterials();
    this.materials.interior = new MeshBasicMaterial({ map: interiorTexture() });
    this.props = [];
    const kit = new Kit();
    this.#hull(kit);
    this.#sphere(kit);
    this.#deck(kit);
    this.#belly(kit);
    this.#basket(kit);
    this.#lights(kit);
    this.#propulsion(kit);
    kit.build(this.materials, this.exterior);
    this.arms = [-1, 1].map((side) => new Arm(this.materials, side));
    this.arms.forEach((a) => this.exterior.add(a.root));
    this.#markings();
    this.cabin = new Cabin();
    this.hatch = new Hatch(this.materials);
    this.group.add(this.cabin.group);
    this.exterior.add(this.hatch.group);
    this.time = 0;
  }

  #hull(k) {
    const body = loft(HULL, RINGS, SIDES);
    k.add('foam', body);
    const { position: p, normal: n } = body.attributes;
    /** Punto del carenado a una cota z y un ángulo (0 estribor, 90° arriba). */
    this.skin = (z, degrees) => {
      const at = Math.round(hullAt(z).t * RINGS) * (SIDES + 1) + Math.round((((degrees % 360) + 360) % 360) / 360 * SIDES);
      return { p: new Vector3().fromBufferAttribute(p, at), n: new Vector3().fromBufferAttribute(n, at) };
    };
    // Banda de alta visibilidad
    const band = [1.68, 1.8, 1.93, 2.05].map((z) => hullAt(z).section).map(([z, y, h, w, e]) => [z, y, h + 0.008, w + 0.008, e]);
    k.add('accent', loft(band, 8, SIDES, false));
    // Tornillería de los paneles, a ambos lados de cada junta
    const bolt = new CylinderGeometry(0.013, 0.015, 0.01, 6);
    for (const z of [-1.18, -0.06, 1.12, 2.12]) for (const side of [-0.05, 0.05]) for (let a = 5; a < 360; a += 15) k.on('titanium', bolt, this.skin(z + side, a), 0.003);
    // Imbornales: el agua entra y sale del carenado, que no es estanco
    for (const s of [0, 1]) for (const z of [-0.75, -0.4, 0.3, 0.65, 1.0, 1.5]) {
      const at = this.skin(z, s ? 180 + 46 : -46);
      k.on('dark', new CapsuleGeometry(0.028, 0.15, 3, 10).rotateX(Math.PI / 2).scale(1, 0.3, 1), at, 0.002);
    }
    // Ánodos de sacrificio
    for (const [z, a] of [[-0.9, -14], [0.55, -14], [2.35, -10], [-0.9, 194], [0.55, 194], [2.35, 190]]) k.on('zinc', new BoxGeometry(0.06, 0.03, 0.2), this.skin(z, a), 0.014);
    // Asas para los buzos que lo enganchan en superficie
    for (const s of [-1, 1]) for (const z of [-1.0, 0.45]) k.hose('titanium', [[s * 1.2, 1.12, z - 0.18], [s * 1.31, 1.2, z - 0.14], [s * 1.31, 1.2, z + 0.14], [s * 1.2, 1.12, z + 0.18]], 0.014);
  }

  #sphere(k) {
    k.add('titanium', new SphereGeometry(RADIUS, 56, 36), SPHERE.toArray());
    // Collar del carenado: solo asoma el casquete delantero
    const facing = [-Math.PI / 2, 0, 0];
    k.add('foam', new SphereGeometry(1.1, 56, 12, 0, Math.PI * 2, 1.2, 0.95), SPHERE.toArray(), facing);
    k.add('dark', new TorusGeometry(1.1 * Math.sin(1.2), 0.032, 10, 72), [0, SPHERE.y, SPHERE.z - 1.1 * Math.cos(1.2)]);
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const n = new Vector3(Math.cos(a) * Math.sin(1.3), Math.sin(a) * Math.sin(1.3), -Math.cos(1.3));
      k.on('titanium', new CylinderGeometry(0.014, 0.016, 0.012, 6), { p: SPHERE.clone().addScaledVector(n, 1.1), n }, 0.003);
    }
    this.#viewport(k, 0, -0.1, 0.235);
    for (const s of [-1, 1]) this.#viewport(k, s * 0.76, -0.16, 0.165);
    // Pasamuros con sus cables
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const n = new Vector3(s * (0.42 + i * 0.13), -0.8 + i * 0.05, -0.52 + i * 0.12).normalize();
      const p = SPHERE.clone().addScaledVector(n, RADIUS);
      k.on('brass', new CylinderGeometry(0.03, 0.038, 0.07, 12), { p, n }, 0.03);
      const q = p.clone().addScaledVector(n, 0.14);
      k.hose('dark', [p.clone().addScaledVector(n, 0.05).toArray(), q.toArray(), [s * (0.72 + i * 0.05), -0.98, -1.1 + i * 0.1], [s * (0.66 + i * 0.04), -0.82, -0.35]], 0.014);
    }
  }

  /** Portilla: asiento de titanio atornillado, junta, acrílico y el interior iluminado detrás. */
  #viewport(k, yaw, pitch, r) {
    const n = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
    const c = SPHERE.clone();
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), n);
    const at = (d) => c.clone().addScaledVector(n, RADIUS + d).toArray();
    const sag = RADIUS - Math.sqrt(RADIUS ** 2 - (r * 1.62) ** 2);
    k.add('titanium', new LatheGeometry([[r * 1.62, -sag - 0.02], [r * 1.62, 0.02], [r * 1.54, 0.05], [r * 1.16, 0.058], [r * 1.04, 0.045], [r, 0.0]].map((v) => new Vector2(...v)), 56), at(0), q);
    k.add('dark', new TorusGeometry(r * 1.07, r * 0.055, 10, 56).rotateX(Math.PI / 2), at(0.056), q);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const o = new Vector3(Math.cos(a) * r * 1.36, 0.06, Math.sin(a) * r * 1.36).applyQuaternion(q);
      k.add('titanium', new CylinderGeometry(r * 0.075, r * 0.075, 0.028, 6), new Vector3(...at(0)).add(o).toArray(), q);
    }
    const inside = new Mesh(new CircleGeometry(r * 1.02, 40), this.materials.interior);
    inside.position.set(...at(0.008));
    inside.lookAt(new Vector3(...at(1))); // mantiene la vertical: el techo arriba
    const pane = new Mesh(new SphereGeometry(r * 1.03, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.22, 1), this.materials.glass);
    pane.position.set(...at(0.03));
    pane.quaternion.copy(q);
    pane.renderOrder = 2;
    this.exterior.add(inside, pane);
  }

  #deck(k) {
    // Torreta de acceso, baja y carenada, con la brazola donde asienta la escotilla
    k.add('accent', loft([[-1.32, 1.4, 0.05, 0.16, 2.4], [-1.0, 1.44, 0.2, 0.46, 2.8], [-0.55, 1.45, 0.27, 0.56, 3], [0, 1.45, 0.22, 0.44, 2.8], [0.5, 1.42, 0.06, 0.18, 2.4]], 30, 44));
    k.add('titanium', new CylinderGeometry(0.43, 0.46, 0.2, 48), [0, 1.69, -0.55]);
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; k.add('titanium', new CylinderGeometry(0.016, 0.016, 0.03, 6), [Math.cos(a) * 0.4, 1.8, -0.55 + Math.sin(a) * 0.4]); }
    for (const s of [-1, 1]) {
      k.hose('titanium', [[s * 0.62, 1.44, -1.0], [s * 0.66, 1.68, -0.92], [s * 0.66, 1.7, -0.2], [s * 0.6, 1.44, -0.1]], 0.018);
      // Superficie antideslizante para caminar por cubierta
      for (const [z, d] of [[-0.62, 0.85], [0.53, 0.95]]) k.add('dark', wrap(0, 0.3, d, s * 0.86, z, 0.006));
    }
    // Punto de izado: por aquí lo cuelga el pórtico del buque
    for (const s of [-1, 1]) k.box('titanium', [0.05, 0.34, 0.3], [s * 0.14, 1.55, 1.02], [0, 0, 0], 0.02);
    k.tube('titanium', [-0.2, 1.64, 1.02], [0.2, 1.64, 1.02], 0.045, 18).add('titanium', new TorusGeometry(0.1, 0.022, 10, 28), [0, 1.74, 1.02], [0, Math.PI / 2, 0]);
    // Mástil: baliza, GPS y antena VHF para cuando sale a superficie
    k.tube('titanium', [0, 1.1, 2.62], [0, 2.3, 2.72], 0.03).tube('titanium', [0, 1.12, 2.95], [0, 1.85, 2.69], 0.018);
    k.box('dark', [0.34, 0.03, 0.08], [0, 2.28, 2.72]).add('foam', new CapsuleGeometry(0.05, 0.03, 4, 16), [-0.13, 2.35, 2.72]).tube('dark', [0.13, 2.29, 2.72], [0.13, 3.0, 2.76], 0.008, 6);
    k.add('dark', new CylinderGeometry(0.045, 0.045, 0.09, 14), [0, 2.36, 2.72]);
    this.beacon = new Mesh(new SphereGeometry(0.045, 12, 10), this.materials.beaconRed);
    this.beacon.position.set(0, 2.43, 2.72);
    this.exterior.add(this.beacon);
    // Posicionamiento y teléfono acústicos
    k.add('dark', new CylinderGeometry(0.075, 0.075, 0.2, 20), [0.42, 1.53, 1.35]).add('accent', new SphereGeometry(0.075, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), [0.42, 1.63, 1.35]);
    k.add('dark', new CylinderGeometry(0.06, 0.06, 0.14, 18), [-0.42, 1.5, 1.35]).add('titanium', new CylinderGeometry(0.066, 0.066, 0.03, 18), [-0.42, 1.55, 1.35]);
  }

  #belly(k) {
    for (const s of [-1, 1]) {
      // Baterías en cajas compensadas en presión con aceite
      k.add('foam', loft([[-0.4, -0.5, 0.05, 0.08, 3], [-0.32, -0.5, 0.21, 0.26, 3.4], [-0.1, -0.52, 0.31, 0.36, 4], [0.5, -0.52, 0.33, 0.38, 4.2], [1.4, -0.52, 0.33, 0.38, 4.2], [2, -0.51, 0.31, 0.36, 4], [2.26, -0.49, 0.21, 0.26, 3.4], [2.36, -0.48, 0.05, 0.08, 3]], 44, 48), [s * 0.8, 0, 0]);
      k.box('dark', [0.02, 0.2, 0.62], [s * 1.178, -0.5, 1.35], [0, 0, 0], 0.01);
      for (let i = 0; i < 6; i++) k.box('titanium', [0.026, 0.018, 0.56], [s * 1.182, -0.575 + i * 0.03, 1.35], [0, 0, 0], 0.004);
      k.box('titanium', [0.02, 0.26, 0.34], [s * 1.18, -0.5, 0.4], [0, 0, 0], 0.01);
      for (const [y, z] of [[-0.4, 0.26], [-0.6, 0.26], [-0.4, 0.54], [-0.6, 0.54]]) k.add('titanium', new CylinderGeometry(0.014, 0.014, 0.02, 6), [s * 1.195, y, z], [0, 0, Math.PI / 2]);
      // Patines con zapatas de goma y sus montantes
      k.box('titanium', [0.09, 0.075, 3.75], [s * 0.84, -1.24, 0.28], [0, 0, 0], 0.025).box('dark', [0.13, 0.05, 3.3], [s * 0.84, -1.295, 0.35], [0, 0, 0], 0.02);
      k.hose('titanium', [[s * 0.84, -1.24, -1.55], [s * 0.83, -1.2, -1.85], [s * 0.8, -1.02, -2.12], [s * 0.78, -0.78, -2.05]], 0.042);
      for (const z of [-0.15, 0.95, 1.95]) {
        k.box('titanium', [0.06, 0.46, 0.08], [s * 0.84, -1.0, z], [0, 0, 0], 0.012).box('titanium', [0.02, 0.16, 0.24], [s * 0.84, -1.14, z], [0, 0, 0], 0.006);
        k.tube('titanium', [s * 0.84, -1.2, z], [s * 0.3, -0.78, z], 0.024);
      }
      k.tube('titanium', [s * 0.84, -1.2, -0.15], [s * 0.84, -0.82, 0.8], 0.02).tube('titanium', [s * 0.84, -1.2, 1.95], [s * 0.84, -0.82, 1.1], 0.02);
      // Lastres de acero: se sueltan para subir, también sin electricidad
      for (let i = 0; i < 6; i++) k.box('steel', [0.3, 0.052, 0.42], [s * 0.2, -0.44 - i * 0.06, 0.62 + s * 0.02 * (i % 2)], [0, 0, 0], 0.006);
      k.tube('titanium', [s * 0.2, -0.3, 0.62], [s * 0.2, -0.84, 0.62], 0.022).add('dark', new CylinderGeometry(0.075, 0.075, 0.1, 18), [s * 0.2, -0.33, 0.62]);
      k.hose('dark', [[s * 0.5, -0.25, 1.6], [s * 0.34, -0.42, 1.85], [s * 0.2, -0.3, 2.3], [s * 0.1, 0.1, 2.5]], 0.018);
    }
    for (const z of [-0.15, 0.95, 1.95]) k.box('titanium', [1.66, 0.06, 0.07], [0, -1.2, z], [0, 0, 0], 0.014);
    // Velocímetro Doppler y altímetro
    k.add('dark', new CylinderGeometry(0.11, 0.13, 0.2, 24), [0, -0.62, 1.45]);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.add('accent', new CylinderGeometry(0.034, 0.034, 0.02, 14), [x * 0.055, -0.725, 1.45 + z * 0.055], [z * 0.35, 0, -x * 0.35]);
    // CTD con su jaula, a estribor
    k.tube('titanium', [1.33, -0.02, 0.72], [1.33, -0.02, 0.1], 0.045, 18).add('dark', new CylinderGeometry(0.05, 0.05, 0.12, 16), [1.33, -0.02, 0.06], [Math.PI / 2, 0, 0]);
    for (const a of [0, 1, 2, 3]) { const x = 1.33 + Math.cos(a * 1.571) * 0.075; const y = -0.02 + Math.sin(a * 1.571) * 0.075; k.tube('titanium', [x, y, 0.76], [x, y, -0.02], 0.007, 6); }
    for (const z of [0.76, 0.36, -0.02]) k.add('titanium', new TorusGeometry(0.076, 0.008, 6, 22), [1.33, -0.02, z]);
  }

  #basket(k) {
    const [x0, x1, z0, z1, y] = [-0.6, 0.6, -2.72, -2.08, -1.14];
    for (let i = 0; i <= 10; i++) k.tube('titanium', [x0 + i * 0.12, y, z0], [x0 + i * 0.12, y, z1], 0.007, 6);
    for (let i = 0; i <= 5; i++) k.tube('titanium', [x0, y, z0 + i * 0.128], [x1, y, z0 + i * 0.128], 0.007, 6);
    for (const h of [0, 0.17]) for (const [a, b] of [[[x0, z0], [x1, z0]], [[x0, z0], [x0, z1]], [[x1, z0], [x1, z1]], [[x0, z1], [x1, z1]]]) k.tube('titanium', [a[0], y + h, a[1]], [b[0], y + h, b[1]], 0.014, 8);
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [0, z0]]) k.tube('titanium', [x, y, z], [x, y + 0.17, z], 0.012, 8);
    for (const s of [-1, 1]) k.tube('titanium', [s * 0.6, y + 0.08, z1], [s * 0.8, -1.05, -1.95], 0.024);
    // Testigos de sedimento en su portatubos
    k.box('dark', [0.46, 0.05, 0.24], [0.3, y + 0.05, -2.36]);
    for (let i = 0; i < 6; i++) {
      const [x, z] = [0.14 + (i % 3) * 0.16, -2.42 + Math.floor(i / 3) * 0.12];
      k.add('acrylic', new CylinderGeometry(0.036, 0.036, 0.26, 16), [x, y + 0.18, z]).add('accent', new CylinderGeometry(0.04, 0.04, 0.05, 16), [x, y + 0.33, z]);
      k.tube('dark', [x, y + 0.35, z], [x, y + 0.41, z], 0.009, 6).tube('dark', [x - 0.035, y + 0.41, z], [x + 0.035, y + 0.41, z], 0.009, 6);
    }
    // Caja aislada para muestras vivas
    k.box('foam', [0.4, 0.2, 0.36], [-0.32, y + 0.12, -2.36], [0, 0, 0], 0.03).box('dark', [0.42, 0.035, 0.38], [-0.32, y + 0.235, -2.36], [0, 0, 0], 0.014).hose('titanium', [[-0.4, y + 0.25, -2.36], [-0.4, y + 0.3, -2.36], [-0.24, y + 0.3, -2.36], [-0.24, y + 0.25, -2.36]], 0.008);
  }

  #lights(k) {
    // Barra sobre la frente del carenado
    k.tube('titanium', [-1.0, 0.98, -2.22], [1.0, 0.98, -2.22], 0.028, 14);
    for (const s of [-1, 1]) k.tube('titanium', [s * 0.5, 0.98, -2.22], [s * 0.46, 0.92, -1.9], 0.024).tube('titanium', [s * 0.96, 0.98, -2.22], [s * 0.84, 0.86, -1.82], 0.02);
    this.lampPoints = [[-0.72, 0.98, -2.4], [0.72, 0.98, -2.4]];
    for (const x of [-0.88, -0.6, 0.6, 0.88]) this.#led(k, new Vector3(x, 0.98, -2.33), new Vector3(x * 0.06, -0.14, -1), 0.12);
    for (const s of [-1, 1]) this.#led(k, new Vector3(s * 0.94, -0.72, -2.02), new Vector3(-s * 0.18, -0.35, -1), 0.085);
    // Cámara principal orientable, entre dos láseres que dan escala
    k.box('titanium', [0.16, 0.05, 0.1], [0, 1.0, -2.24]).add('dark', new SphereGeometry(0.1, 24, 16), [0, 1.1, -2.27]).tube('titanium', [0, 1.1, -2.3], [0, 1.09, -2.43], 0.062, 20).add('glass', new SphereGeometry(0.055, 18, 10), [0, 1.09, -2.42], [0, 0, 0], [1, 1, 0.5]);
    for (const s of [-1, 1]) k.tube('titanium', [s * 0.17, 0.98, -2.24], [s * 0.17, 0.96, -2.4], 0.02, 10).tube('dark', [s * 0.33, 0.98, -2.24], [s * 0.33, 0.94, -2.42], 0.04, 16);
    // Sónar de evitación de obstáculos
    k.box('dark', [0.3, 0.13, 0.12], [0, 0.78, -2.14], [0.12, 0, 0], 0.03).box('titanium', [0.34, 0.03, 0.14], [0, 0.86, -2.13], [0.12, 0, 0], 0.01);
    for (const s of [-1, 1]) k.hose('dark', [[s * 0.88, 0.98, -2.24], [s * 0.74, 0.93, -2.2], [s * 0.42, 0.94, -2.19], [s * 0.3, 0.84, -1.98]], 0.012);
  }

  /** Foco LED: cuerpo de titanio con aletas de refrigeración y una matriz de puntos de luz. */
  #led(k, p, towards, r) {
    const n = towards.normalize();
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), n);
    const at = (d) => p.clone().addScaledVector(n, d).toArray();
    k.add('titanium', new CylinderGeometry(r, r * 0.82, r * 0.9, 28), at(0), q);
    for (let i = 0; i < 4; i++) k.add('titanium', new CylinderGeometry(r * 1.08, r * 1.08, r * 0.07, 28), at(-r * (0.1 + i * 0.16)), q);
    k.add('dark', new TorusGeometry(r * 0.95, r * 0.1, 10, 32).rotateX(Math.PI / 2), at(r * 0.46), q).add('dark', new CylinderGeometry(r * 0.9, r * 0.9, 0.006, 28), at(r * 0.455), q);
    const face = new Quaternion().setFromUnitVectors(Z, n);
    const dot = (x, y) => k.add('lens', new CircleGeometry(r * 0.17, 12), new Vector3(x, y, 0).applyQuaternion(face).add(new Vector3(...at(r * 0.455 + 0.006))).toArray(), face);
    dot(0, 0);
    for (let i = 0; i < 6; i++) dot(Math.cos(i * 1.0472) * r * 0.5, Math.sin(i * 1.0472) * r * 0.5);
  }

  #propulsion(k) {
    const rotor = (() => {
      const blade = new BoxGeometry(0.13, 0.235, 0.012, 4, 8, 1).translate(0, 0.17, 0);
      const p = blade.attributes.position;
      for (let i = 0; i < p.count; i++) { // paso variable: la punta va más tendida que la raíz
        const y = p.getY(i);
        const v = (y - 0.05) / 0.24;
        const x = p.getX(i) * (0.62 + 1.1 * v - 0.75 * v * v);
        const a = 1.12 - 0.72 * v;
        p.setXYZ(i, x * Math.cos(a), y, p.getZ(i) + x * Math.sin(a) + x * x * 1.4);
      }
      blade.computeVertexNormals();
      const r = new Kit().add('dark', new SphereGeometry(0.06, 16, 10), [0, 0, -0.04], [0, 0, 0], [1, 1, 1.5]);
      for (let i = 0; i < 5; i++) r.add('dark', blade, [0, 0, 0], [0, 0, (i / 5) * Math.PI * 2]);
      return mergeGeometries(r.parts.dark);
    })();
    // Tobera: borde de ataque redondeado y salida que se estrecha
    const duct = new LatheGeometry([[0.315, -0.13], [0.33, -0.158], [0.36, -0.15], [0.382, -0.1], [0.378, 0], [0.356, 0.1], [0.33, 0.15], [0.32, 0.148], [0.308, 0.05], [0.306, -0.06], [0.315, -0.13]].map((v) => new Vector2(...v)), 40).rotateX(Math.PI / 2);
    const pod = (p, r, scale, kind) => {
      const q = new Kit();
      q.add('foam', duct).add('dark', new CylinderGeometry(0.31, 0.314, 0.2, 40, 1, true).rotateX(Math.PI / 2).scale(-1, 1, 1)).add('accent', new TorusGeometry(0.369, 0.014, 8, 48), [0, 0, 0.09]);
      q.add('titanium', new CapsuleGeometry(0.066, 0.16, 6, 18).rotateX(Math.PI / 2), [0, 0, 0.13]);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; q.box('titanium', [0.27, 0.016, 0.075], [Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0.12], [0, 0, a], 0.006); }
      // Rejilla: evita que entren cabos o animales
      for (const g of [0.11, 0.2, 0.29]) q.add('titanium', new TorusGeometry(g, 0.005, 4, 28), [0, 0, -0.15]);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; q.tube('titanium', [0, 0, -0.15], [Math.cos(a) * 0.335, Math.sin(a) * 0.335, -0.15], 0.005, 4); }
      for (const [m, list] of Object.entries(q.parts)) list.forEach((g) => k.add(m, g, p, r, [scale, scale, scale]));
      const mesh = new Mesh(rotor, this.materials.brass);
      mesh.position.set(...p); mesh.rotation.set(...r); mesh.scale.setScalar(scale);
      this.exterior.add(mesh);
      this.props.push({ rotor: mesh, kind, speed: 0 });
    };
    for (const s of [-1, 1]) {
      for (const y of [1.04, 0.2]) { // cuatro de avance
        pod([s * 1.52, y, 2.42], [0, 0, 0], 0.98, 'forward');
        k.box('titanium', [0.42, 0.07, 0.2], [s * 1.06, y, 2.42], [0, 0, 0], 0.03).hose('dark', [[s * 1.18, y + 0.05, 2.36], [s * 1.02, y + 0.12, 2.2], [s * 0.94, y + 0.02, 2.0]], 0.014);
      }
      for (const z of [-0.72, 1.28]) { // cuatro verticales
        pod([s * 1.62, 0.6, z], [Math.PI / 2, 0, 0], 0.76, 'up');
        k.box('titanium', [0.14, 0.09, 0.16], [s * 1.31, 0.6, z], [0, 0, 0], 0.025);
      }
    }
    // Dos laterales, arriba y abajo a popa
    pod([0, 1.86, 1.86], [0, Math.PI / 2, 0], 0.72, 'right');
    k.box('titanium', [0.07, 0.24, 0.2], [0, 1.5, 1.86], [0, 0, 0], 0.025);
    pod([0, -0.3, 2.72], [0, Math.PI / 2, 0], 0.72, 'right');
    k.box('titanium', [0.07, 0.34, 0.2], [0, 0.14, 2.72], [0, 0, 0], 0.025);
  }

  #markings() {
    const name = new MeshStandardMaterial({ map: decalTexture('MDE-01', { color: '#10242e', width: 512, height: 128, font: 108 }), transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 });
    const small = new MeshStandardMaterial({ map: decalTexture('INVESTIGACIÓN · PROF. MÁX. 11 000 m', { color: '#10242e', width: 1024, height: 64, font: 44 }), transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const s of [-1, 1]) this.exterior.add(new Mesh(wrap(s, 1.05, 0.262, 1.02, 0.53, 0.004), name), new Mesh(wrap(s, 1.05, 0.066, 0.845, 0.53, 0.004), small));
  }

  /** @param {{depth:number, daylight:number}} water */
  update(dt, input, lampLevel, water) {
    this.time += dt;
    const spin = { forward: input.forward, up: input.up, right: input.right };
    for (const p of this.props) {
      p.speed += (spin[p.kind] * 26 - p.speed) * Math.min(1, dt * 3);
      p.rotor.rotateZ(p.speed * dt);
    }
    this.arms.forEach((a) => a.update(dt));
    this.beacon.visible = this.time % 1.6 < 0.12;
    this.materials.lens.color.setScalar(0.07 + 5.5 * lampLevel ** 1.6);
    updateFinish(this.time, water.depth > 0.9 ? 1.5 * water.daylight * Math.exp(-water.depth / 28) : 0);
  }
  /** El brazo de babor recoge la muestra. */
  collect() { this.arms[0].sample(); }

  enableShadows(on) { this.exterior.traverse((o) => { if (o.isMesh) { o.receiveShadow = on; } }); }
}
