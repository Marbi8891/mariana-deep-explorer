import { CapsuleGeometry, CircleGeometry, CylinderGeometry, DoubleSide, Group, LatheGeometry, MeshStandardMaterial, SphereGeometry, TorusGeometry, Vector2 } from 'three';
import { Kit } from '../submarine/Kit.js';
import { SubmarineModel } from '../submarine/SubmarineModel.js';
import { loft, sectionAt } from '../assets/loft.js';
import { DIVER_MODELS } from './diver.js';

const std = (color, roughness = 0.7, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness, side: DoubleSide });
const materials = () => ({
  oak: std(0x6b4a2c), oakDark: std(0x553820), olive: std(0x8a6a41), copper: std(0xa8623a, 0.45, 0.35), copperOld: std(0x7f6a52, 0.6, 0.25), iron: std(0x2f3336, 0.55, 0.35), brass: std(0xc79a45, 0.35, 0.4),
  steel: std(0x7d868b, 0.5, 0.3), steelDark: std(0x59626a, 0.55, 0.3), red: std(0x7c2f25, 0.7), white: std(0xd8dcda, 0.5), glass: std(0x16323c, 0.12, 0.2), rubber: std(0x1a1c1e, 0.85), canvas: std(0xa89468, 0.95), canvasGrey: std(0x737d80, 0.95), marble: std(0xd9d6cc, 0.6), cloth: std(0xd3c7ac, 0.95), hair: std(0x2a1d15, 0.95), trunks: std(0x23415c, 0.9), neoprene: std(0x23282d, 0.85), plastic: std(0x3c444b, 0.55), accent: std(0xd9822b, 0.6), lead: std(0x4b5157, 0.75, 0.2), leather: std(0x4a3222, 0.75), leatherDark: std(0x2e2018, 0.7), rope: std(0xc9b88e, 0.95), skin: std(0xb98566, 0.75), person: std(0x4fdcf2, 0.8),
});
const PI = Math.PI;

/** Hélice de palas planas inclinadas. El eje es Z si `axis` es 'z', y vertical si es 'y'. */
function propeller(kit, material, [x, y, z], radius, blades, axis = 'z', width = 0.3) {
  kit.add(material, new SphereGeometry(radius * 0.17, 14, 10), [x, y, z]);
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * PI * 2;
    kit.add(material, new CircleGeometry(radius * 0.5, 20).scale(width, 0.9, 1).rotateY(0.65).translate(0, radius * 0.55, 0).rotateZ(a), [x, y, z], axis === 'y' ? [PI / 2, 0, 0] : [0, 0, 0]);
  }
}
/** Aro y cristal de una portilla que mira hacia `r`. */
function porthole(kit, frame, p, r, radius) {
  kit.add(frame, new TorusGeometry(radius, radius * 0.22, 8, 24), p, r);
  kit.add('glass', new CylinderGeometry(radius, radius, radius * 0.3, 24).rotateX(PI / 2), p, r);
}

function turtle(kit) {
  // Dos conchas de duelas verticales: se alternan dos tonos de roble
  const profile = Array.from({ length: 19 }, (_, i) => { const a = -PI / 2 + (i / 18) * PI; return new Vector2(Math.max(0.001, Math.cos(a) ** 0.85), Math.sin(a) * 0.72); });
  const staves = 26;
  for (let i = 0; i < staves; i++) kit.add(i % 2 ? 'oak' : 'oakDark', new LatheGeometry(profile, 2, (i / staves) * PI * 2, PI * 2 / staves).scale(0.6, 1, 0.72), [0, 0.76, 0]);
  for (const y of [-0.42, -0.14, 0.16, 0.44]) { const k = Math.sqrt(1 - (y / 0.72) ** 2) ** 0.85; kit.add('iron', new TorusGeometry(1, 0.016, 6, 64).rotateX(PI / 2).scale(0.605 * k, 1.6, 0.725 * k), [0, 0.76 + y, 0]); }
  kit.add('iron', new TorusGeometry(1, 0.02, 6, 64).rotateY(PI / 2).scale(1.4, 0.725, 0.725), [0, 0.76, 0]); // unión de las dos conchas
  // Corona de latón con ventanillas, tapa y dos tubos de aire
  kit.add('brass', new CylinderGeometry(0.21, 0.25, 0.2, 32), [0, 1.5, 0]).add('brass', new SphereGeometry(0.21, 28, 12, 0, PI * 2, 0, PI / 2).scale(1, 0.45, 1), [0, 1.6, 0]);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; porthole(kit, 'brass', [Math.sin(a) * 0.235, 1.51, Math.cos(a) * 0.235], [0, a, 0], 0.04); }
  for (const s of [-1, 1]) kit.hose('brass', [[s * 0.1, 1.62, -0.1], [s * 0.11, 1.73, -0.11], [s * 0.15, 1.785, -0.13]], 0.016);
  // Hélices de proa y vertical, timón de popa con su caña
  kit.tube('iron', [0, 0.8, 0.68], [0, 0.8, 0.93], 0.025); propeller(kit, 'oak', [0, 0.8, 0.93], 0.3, 2, 'z', 0.42);
  kit.tube('iron', [0, 1.36, 0.42], [0, 1.64, 0.42], 0.02); propeller(kit, 'oak', [0, 1.64, 0.42], 0.17, 2, 'y', 0.42);
  kit.box('oakDark', [0.045, 0.62, 0.42], [0, 0.72, -1.05]).tube('iron', [0, 0.42, -0.82], [0, 1.06, -0.82], 0.02).tube('iron', [0, 0.98, -0.66], [0, 0.98, -0.92], 0.016);
  kit.add('oakDark', new CylinderGeometry(0.13, 0.13, 0.34, 18).rotateZ(PI / 2), [0, 1.27, -0.55]); // depósito exterior
  kit.box('iron', [0.3, 0.07, 0.6], [0, 0.035, 0]); // lastre de plomo de la quilla
}

function ictineo(kit) {
  const hull = [[-8.1, 1.62, 0.12, 0.06, 2], [-7.2, 1.6, 0.62, 0.42, 2], [-5, 1.52, 1.16, 1.02, 2], [-1.5, 1.48, 1.34, 1.38, 2.1], [2.5, 1.48, 1.34, 1.38, 2.1], [6, 1.52, 1.1, 1.02, 2], [7.9, 1.58, 0.6, 0.5, 2], [8.5, 1.6, 0.06, 0.05, 2]];
  kit.add('copperOld', loft(hull, 80, 56));
  // Tracas de olivo sobre la mitad alta y cuadernas exteriores
  for (let i = 0; i < 11; i++) {
    const a = 0.32 + (i / 10) * (PI - 0.64);
    const pts = Array.from({ length: 15 }, (_, k) => { const [z, y, h, b] = sectionAt(hull, 0.09 + (k / 14) * 0.82); return [Math.cos(a) * (b + 0.02), y + Math.sin(a) * (h + 0.02), z]; });
    kit.hose(i % 2 ? 'olive' : 'oak', pts, 0.075);
  }
  for (let k = 0; k < 9; k++) { const [z, y, h, b] = sectionAt(hull, 0.16 + k * 0.085); kit.add('copper', new TorusGeometry(1, 0.026, 6, 60).scale(b + 0.075, h + 0.075, 1.4), [0, y, z]); }
  // Torreta con portillas, escotilla y pasarela
  kit.add('copper', new CylinderGeometry(0.52, 0.62, 0.5, 36), [0, 2.95, 1.6]).add('copper', new SphereGeometry(0.52, 32, 14, 0, PI * 2, 0, PI / 2).scale(1, 0.55, 1), [0, 3.2, 1.6]);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; porthole(kit, 'brass', [Math.sin(a) * 0.565, 2.98, 1.6 + Math.cos(a) * 0.565], [0, a, 0], 0.11); }
  kit.box('oak', [0.9, 0.07, 5.4], [0, 2.9, -2.1], undefined, 0.02);
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) kit.tube('iron', [s * 0.44, 2.92, 0.4 - i], [s * 0.44, 3.34, 0.4 - i], 0.016, 6); kit.tube('iron', [s * 0.44, 3.34, 0.4], [s * 0.44, 3.34, -4.6], 0.016, 6); }
  for (const s of [-1, 1]) for (const z of [4.6, 2.9, -0.4, -2.4]) { const f = (z - hull[0][0]) / 16.6; const [, y, , b] = hull.reduce((m, q) => (Math.abs(q[0] - z) < Math.abs(m[0] - z) ? q : m)); porthole(kit, 'brass', [s * (b * (0.94 + 0.06 * Math.sin(f * PI)) + 0.06), y + 0.18, z], [0, s * PI / 2, 0], 0.15); }
  porthole(kit, 'brass', [0, 1.66, 8.12], [0, 0, 0], 0.2);
  // Quilla, timón y hélice
  kit.box('oakDark', [0.2, 0.32, 12.6], [0, 0.16, 0.2], undefined, 0.04);
  kit.tube('iron', [0, 1.6, -8], [0, 1.6, -8.36], 0.06); propeller(kit, 'brass', [0, 1.6, -8.36], 0.78, 4, 'z', 0.4);
  kit.box('oakDark', [0.08, 1.5, 0.34], [0, 1.55, -8.68]).tube('iron', [0, 0.55, -8.5], [0, 2.45, -8.5], 0.035);
}

function peral(kit) {
  const hull = [[-10.7, 1.44, 0.05, 0.05], [-9.4, 1.42, 0.42, 0.42], [-6.5, 1.4, 1.0, 1.02], [-2.5, 1.38, 1.34, 1.4], [2.5, 1.38, 1.34, 1.4], [6.5, 1.4, 1.02, 1.04], [9.6, 1.42, 0.46, 0.46], [10.9, 1.44, 0.1, 0.1]];
  kit.add('steel', loft(hull, 90, 60));
  // Costuras remachadas de las planchas
  for (let k = 0; k < 15; k++) { const [z, y, h, b] = sectionAt(hull, 0.1 + k * 0.0572); kit.add('steelDark', new TorusGeometry(1, 0.012, 5, 64).scale(b + 0.004, h + 0.004, 2.2), [0, y, z]); }
  // Cubierta, torreta con portillas y periscopio
  kit.box('steelDark', [0.86, 0.08, 9.6], [0, 2.7, -0.3], undefined, 0.02);
  kit.add('steel', new CylinderGeometry(0.46, 0.5, 0.52, 36), [0, 2.98, 0.6]).add('steelDark', new CylinderGeometry(0.48, 0.48, 0.05, 36), [0, 3.26, 0.6]);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; porthole(kit, 'brass', [Math.sin(a) * 0.475, 3.02, 0.6 + Math.cos(a) * 0.475], [0, a, 0], 0.085); }
  kit.tube('brass', [0, 3.26, 0.42], [0, 3.86, 0.42], 0.055).add('brass', new CylinderGeometry(0.075, 0.075, 0.13, 16).rotateX(PI / 2), [0, 3.83, 0.47]);
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) kit.tube('iron', [s * 0.42, 2.72, 4.2 - i], [s * 0.42, 3.16, 4.2 - i], 0.014, 6); kit.tube('iron', [s * 0.42, 3.16, 4.2], [s * 0.42, 3.16, -3.8], 0.012, 6); }
  // Boca del tubo de proa
  kit.add('brass', new TorusGeometry(0.2, 0.04, 10, 30), [0, 1.44, 10.93]).add('iron', new CylinderGeometry(0.19, 0.19, 0.1, 28).rotateX(PI / 2), [0, 1.44, 10.9]);
  // Dos hélices propulsoras, dos de eje vertical para mantener la profundidad y timones
  for (const s of [-1, 1]) {
    kit.tube('steelDark', [s * 0.5, 1.34, -8.2], [s * 0.62, 1.34, -10.2], 0.05).box('steelDark', [0.5, 0.05, 0.3], [s * 0.42, 1.34, -9.6]);
    propeller(kit, 'brass', [s * 0.62, 1.34, -10.24], 0.42, 3, 'z', 0.5);
  }
  for (const z of [8.3, -7.9]) { kit.tube('iron', [0, 0.95, z], [0, 0.34, z], 0.05); propeller(kit, 'brass', [0, 0.36, z], 0.34, 3, 'y', 0.5); }
  for (const s of [-1, 1]) kit.box('steelDark', [0.05, 0.72, 0.52], [0, 1.44 + s * 0.52, -10.72]);
  kit.box('steelDark', [0.16, 0.16, 9], [0, 0.08, 0], undefined, 0.03);
}

function bathysphere(kit) {
  const R = 0.725;
  const y = 0.9;
  kit.add('steel', new SphereGeometry(R, 64, 40), [0, y, 0]);
  // Tres bocas de ventana al frente, como cañones cortos
  for (const a of [-0.52, 0, 0.52]) {
    const at = (d) => [Math.sin(a) * d, y + 0.08, Math.cos(a) * d];
    kit.add('steel', new CylinderGeometry(0.15, 0.17, 0.26, 32).rotateX(PI / 2), at(0.77), [0, a, 0]);
    porthole(kit, 'brass', at(0.905), [0, a, 0], 0.1);
    for (let i = 0; i < 8; i++) { const b = (i / 8) * PI * 2; const p = at(0.9); kit.add('iron', new SphereGeometry(0.012, 8, 6), [p[0] + Math.cos(b) * 0.137 * Math.cos(a), p[1] + Math.sin(b) * 0.137, p[2] - Math.cos(b) * 0.137 * Math.sin(a)]); }
  }
  // Puerta trasera con diez tuercas y su tapón de mariposa
  kit.add('steelDark', new CylinderGeometry(0.34, 0.34, 0.12, 48).rotateX(PI / 2), [0, y - 0.02, -0.7]);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; kit.add('brass', new CylinderGeometry(0.033, 0.033, 0.07, 6).rotateX(PI / 2), [Math.cos(a) * 0.285, y - 0.02 + Math.sin(a) * 0.285, -0.78]); }
  kit.add('brass', new CylinderGeometry(0.06, 0.06, 0.08, 20).rotateX(PI / 2), [0, y - 0.02, -0.79]).box('brass', [0.22, 0.035, 0.03], [0, y - 0.02, -0.84]);
  // Argolla, cable de acero y manguera con teléfono y luz
  kit.box('steelDark', [0.2, 0.16, 0.09], [0, y + R + 0.03, 0]).add('iron', new TorusGeometry(0.055, 0.017, 8, 20), [0, y + R + 0.13, 0]);
  kit.tube('iron', [0, y + R + 0.18, 0], [0, 1.9, 0], 0.013).hose('rubber', [[0.2, y + R - 0.05, -0.05], [0.17, y + R + 0.14, -0.04], [0.04, 1.89, -0.01]], 0.015);
  // Patines de madera
  for (const s of [-1, 1]) {
    kit.box('oak', [0.09, 0.1, 1.55], [s * 0.42, 0.06, 0], undefined, 0.03);
    for (const z of [-0.36, 0.36]) kit.tube('steelDark', [s * 0.42, 0.1, z], [s * 0.36, 0.44, z * 0.8], 0.035);
  }
}

const MODELS = { turtle, ictineo, peral, bathysphere, ...DIVER_MODELS };

/** Figura de 1,75 m para dar escala. */
export function person() {
  const kit = new Kit();
  kit.add('person', new SphereGeometry(0.11, 18, 14).scale(0.9, 1.15, 1), [0, 1.62, 0]).add('person', new CapsuleGeometry(0.15, 0.36, 6, 16).scale(1.2, 1, 0.75), [0, 1.18, 0]);
  for (const s of [-1, 1]) { kit.add('person', new CapsuleGeometry(0.07, 0.72, 6, 12), [s * 0.1, 0.45, 0]); kit.add('person', new CapsuleGeometry(0.045, 0.56, 6, 12), [s * 0.25, 1.1, 0], [0, 0, s * 0.12]); }
  const group = new Group();
  kit.build(materials(), group);
  return group;
}

/** Maqueta de una nave, en metros. */
export function buildCraft(id) {
  const group = new Group();
  if (id === 'mde') { // la proa del sumergible del juego mira a -Z
    const { exterior } = new SubmarineModel();
    exterior.rotation.y = PI;
    group.add(exterior);
    return group;
  }
  const kit = new Kit();
  MODELS[id](kit);
  kit.build(materials(), group);
  return group;
}
