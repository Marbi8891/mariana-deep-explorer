import { BufferGeometry, CapsuleGeometry, CatmullRomCurve3, CylinderGeometry, Float32BufferAttribute, LatheGeometry, SphereGeometry, TorusGeometry, Vector2, Vector3 } from 'three';
import { loft } from '../assets/loft.js';

/** Buzos por épocas, en metros, de pie sobre y = 0 y mirando a +Z. Comparten cuerpo, manos y botas; cambia el equipo. */
const PI = Math.PI;

/** Manga o pernera de lona: radio por tramos y arrugas alrededor de la articulación (`joint`, de 0 a 1). */
function sleeve(points, radii, joint, folds = 1, rings = 96, radial = 36) {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
  const { normals, binormals } = curve.computeFrenetFrames(rings, false);
  const pos = [];
  const idx = [];
  const P = new Vector3();
  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const f = t * (radii.length - 1);
    const k = Math.min(radii.length - 2, Math.floor(f));
    const u = (f - k) ** 2 * (3 - 2 * (f - k));
    const r = radii[k] + (radii[k + 1] - radii[k]) * u;
    curve.getPointAt(t, P);
    const near = 0.018 + 0.06 * Math.exp(-(((t - joint) / 0.14) ** 2)) + 0.05 * Math.exp(-(((t - 0.95) / 0.1) ** 2));
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * PI * 2;
      const fold = Math.sin(t * 43 + Math.sin(a) * 2.6 + 1) * (0.5 + 0.5 * Math.cos(a + t * 11)) + 0.55 * Math.sin(t * 71 + Math.cos(a + 0.7) * 3.1) * (0.5 - 0.5 * Math.cos(a - t * 7));
      const q = r * (1 + near * fold * folds);
      const c = Math.cos(a) * q;
      const s = Math.sin(a) * q;
      const [N, B] = [normals[i], binormals[i]];
      pos.push(P.x + N.x * c + B.x * s, P.y + N.y * c + B.y * s, P.z + N.z * c + B.z * s);
    }
  }
  const w = radial + 1;
  for (let i = 0; i < rings; i++) for (let j = 0; j < radial; j++) { const a = i * w + j; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** Cuerpo vertical. Secciones: [altura, hacia delante, semifondo, semiancho]. */
const upright = (sections, rings, radial = 48) => loft(sections.map(([y, z, d, b]) => [y, -z, d, b, 2.3]), rings, radial).rotateX(-PI / 2);
/** Aro horizontal ovalado: cinturones, correas y rebordes. */
const ring = (rx, rz, tube, flat = 1) => new TorusGeometry(1, tube, 8, 64).rotateX(PI / 2).scale(rx, flat, rz);
const dome = (x, y, z) => new SphereGeometry(1, 28, 14, 0, PI * 2, 0, PI / 2).scale(x, y, z);
const RELAXED = [[0.17, 1.42, 0], [0.275, 1.33, 0], [0.335, 1.13, 0.01], [0.345, 0.97, 0.085], [0.325, 0.87, 0.19]];
const BARE = [[0.155, 1.4, 0], [0.217, 1.33, 0], [0.27, 1.14, 0], [0.285, 0.98, 0.075], [0.28, 0.87, 0.19]];
const mirror = (s, points) => points.map(([x, y, z]) => [s * x, y, z]);

/** Mano al final del antebrazo, con los dedos algo cerrados y la palma hacia dentro. */
function hand(kit, material, s, [X, Y, Z], fat = 1) {
  const p = (x, y, z) => [s * (X + x), Y + y, Z + z];
  kit.add(material, new CapsuleGeometry(0.03 * fat, 0.05, 6, 14).scale(0.7, 1, 1.25), p(-0.007, -0.048, 0.04), [-0.7, 0, 0]);
  for (let i = 0; i < 4; i++) { const z = 0.042 + i * 0.017; const y = -0.09 + i * 0.016; kit.hose(material, [p(-0.009, y, z), p(-0.019, y - 0.036, z + 0.02), p(-0.041, y - 0.055, z + 0.012)], 0.0105 * fat); }
  kit.hose(material, [p(-0.025, -0.035, 0.06), p(-0.048, -0.058, 0.08), p(-0.057, -0.085, 0.082)], 0.012 * fat);
}
/** Cuerpo sin ropa ancha: piel, neopreno o traje seco. */
function body(kit, { legs, arms = legs, hands = arms, torso = legs, pose = BARE, fat = 1, folds = 0.12 }) {
  kit.add(torso, upright([[0.82, 0, 0.05, 0.08], [0.88, -0.005, 0.105, 0.15], [0.95, -0.01, 0.118, 0.168], [1.1, 0, 0.098, 0.142], [1.28, 0.008, 0.122, 0.172], [1.37, 0.002, 0.114, 0.178], [1.43, -0.004, 0.092, 0.152], [1.47, -0.008, 0.066, 0.092], [1.5, -0.008, 0.052, 0.055]].map(([y, z, d, b]) => [y, z, d * fat, b * fat]), 48));
  for (const s of [-1, 1]) {
    kit.add(legs, sleeve([[s * 0.088, 0.94, 0], [s * 0.1, 0.74, 0.012], [s * 0.102, 0.5, 0.018], [s * 0.105, 0.3, -0.008], [s * 0.108, 0.08, -0.012]], [0.09, 0.078, 0.055, 0.058, 0.036].map((r) => r * fat), 0.5, folds));
    kit.add(arms, sleeve(mirror(s, pose), [0.056, 0.05, 0.039, 0.04, 0.027].map((r) => r * fat), 0.55, folds)).add(arms, new SphereGeometry(0.0575 * fat, 24, 16), [s * pose[0][0], pose[0][1], pose[0][2]]);
    hand(kit, hands, s, pose[4], fat);
  }
}
/** Cabeza de maniquí: cráneo, mandíbula, nariz y orejas, sin rasgos. */
function head(kit, material, hair) {
  // Cuello, mandíbula, pómulos y cráneo en una sola superficie
  kit.add(material, loft([[1.45, 0.012, 0.062, 0.075], [1.5, 0.008, 0.053, 0.055], [1.54, 0.002, 0.052, 0.052], [1.556, -0.018, 0.068, 0.05], [1.585, -0.014, 0.083, 0.06], [1.63, -0.004, 0.092, 0.071], [1.68, 0.002, 0.095, 0.075], [1.72, 0.004, 0.08, 0.062], [1.744, 0.004, 0.044, 0.034], [1.75, 0.004, 0.006, 0.005]], 54, 44).rotateX(-PI / 2));
  kit.add(material, new SphereGeometry(1, 18, 14).scale(0.012, 0.027, 0.02), [0, 1.632, 0.094], [-0.28, 0, 0]);
  for (const s of [-1, 1]) kit.add(material, new SphereGeometry(1, 18, 10).scale(0.026, 0.007, 0.012), [s * 0.029, 1.668, 0.083], [0, s * 0.32, 0]); // cejas
  kit.add(material, new SphereGeometry(1, 18, 10).scale(0.024, 0.006, 0.01), [0, 1.593, 0.094]);
  if (hair) {
    for (const s of [-1, 1]) kit.add(material, new SphereGeometry(1, 14, 10).scale(0.009, 0.028, 0.017), [s * 0.075, 1.637, -0.004]);
    kit.add(hair, new SphereGeometry(1, 40, 22, 0, PI * 2, 0, PI * 0.5).scale(0.086, 0.103, 0.108), [0, 1.66, -0.01], [-0.5, 0, 0]);
  }
}
function foot(kit, material, s) { kit.add(material, dome(0.044, 0.075, 0.125), [s * 0.112, 0, 0.055]).add(material, new SphereGeometry(1, 18, 12).scale(0.034, 0.045, 0.04), [s * 0.109, 0.045, -0.025]); }
/** Aleta con calzante y dos nervios. */
function flipper(kit, blade, s, length) {
  const x = s * 0.13;
  kit.add(blade, dome(0.056, 0.085, 0.14), [x, 0, 0.05]).add(blade, new SphereGeometry(1, 18, 12).scale(0.043, 0.055, 0.045), [x - s * 0.018, 0.05, -0.03]);
  kit.add(blade, loft([[0.1, 0.02, 0.012, 0.055, 4], [0.1 + length * 0.5, 0.016, 0.008, 0.085, 4], [0.1 + length, 0.01, 0.004, 0.1, 4]], 12, 28), [x, 0, 0]);
  for (const k of [-1, 1]) kit.hose(blade, [[x + k * 0.05, 0.03, 0.1], [x + k * 0.082, 0.024, 0.1 + length * 0.5], [x + k * 0.097, 0.014, 0.09 + length]], 0.008);
}
/** Gafas de una sola ventana sobre la cara. */
function mask(kit, frame, w = 0.066, h = 0.043) {
  kit.add(frame, new CylinderGeometry(1, 1.12, 0.05, 40).rotateX(PI / 2).scale(w, h, 1), [0, 1.653, 0.092]).add(frame, new TorusGeometry(1, 0.14, 10, 44).scale(w, h, 0.05), [0, 1.653, 0.117]).add('glass', new CylinderGeometry(1, 1, 0.008, 40).rotateX(PI / 2).scale(w * 0.96, h * 0.96, 1), [0, 1.653, 0.117]);
  kit.add(frame, ring(0.086, 0.1, 0.05, 0.13), [0, 1.653, 0], [0.06, 0, 0]);
}
/** Botella de acero con hombro redondeado y grifo. */
function cylinder(kit, material, [x, y, z], r, h) {
  kit.add(material, new CylinderGeometry(r, r, h, 32), [x, y, z]).add(material, dome(r, r * 0.8, r), [x, y + h / 2, z]).add(material, dome(r, r * 0.45, r), [x, y - h / 2, z], [PI, 0, 0]);
  kit.add('brass', new CylinderGeometry(0.014, 0.017, 0.06, 16), [x, y + h / 2 + r * 0.8 + 0.02, z]).add('rubber', new CylinderGeometry(0.018, 0.018, 0.03, 14).rotateZ(PI / 2), [x + 0.03, y + h / 2 + r * 0.8 + 0.032, z]);
}
/** Traje ancho de lona con botas de suela de plomo. */
function canvasSuit(kit, material) {
  kit.add(material, upright([[0.83, 0, 0.07, 0.12], [0.88, 0, 0.12, 0.185], [0.95, 0, 0.15, 0.206], [1.08, 0.005, 0.158, 0.2], [1.25, 0.01, 0.168, 0.215], [1.4, 0, 0.155, 0.225], [1.5, 0, 0.12, 0.17]], 40));
  for (const s of [-1, 1]) {
    kit.add(material, sleeve([[s * 0.1, 0.96, 0], [s * 0.115, 0.76, 0.012], [s * 0.125, 0.53, 0.03], [s * 0.13, 0.32, 0.005], [s * 0.135, 0.13, -0.01]], [0.112, 0.112, 0.092, 0.09, 0.07], 0.5));
    kit.add(material, sleeve(mirror(s, RELAXED), [0.085, 0.082, 0.07, 0.062, 0.05], 0.55));
    kit.add('rubber', new TorusGeometry(0.047, 0.012, 8, 28), [s * 0.326, 0.872, 0.187], [0.78, 0, 0]);
    hand(kit, 'skin', s, RELAXED[4]);
    const x = s * 0.137; // bota: suela de plomo, empeine de cuero, puntera de latón y dos correas
    kit.box('lead', [0.128, 0.042, 0.33], [x, 0.021, 0.05], undefined, 0.016);
    kit.add('leather', dome(0.06, 0.105, 0.15), [x, 0.04, 0.05]).add('leather', new CylinderGeometry(0.074, 0.066, 0.15, 28), [x, 0.12, -0.025]).add('brass', dome(0.063, 0.068, 0.07), [x, 0.041, 0.147]);
    kit.add('leatherDark', ring(0.076, 0.076, 0.12, 0.13), [x, 0.165, -0.025]).add('leatherDark', ring(0.071, 0.089, 0.12, 0.13), [x, 0.1, 0], [0.35, 0, 0]);
    kit.box('brass', [0.012, 0.028, 0.028], [x + s * 0.082, 0.165, -0.02], undefined, 0.004);
  }
}

/** Pescador de esponjas: a pulmón, con una piedra plana de unos 11 kg atada a un cabo. */
function apnea(kit) {
  body(kit, { legs: 'skin', pose: [[0.155, 1.4, 0], [0.21, 1.33, 0.03], [0.245, 1.16, 0.05], [0.215, 1.1, 0.17], [0.172, 1.02, 0.27]] });
  head(kit, 'skin', 'hair');
  for (const s of [-1, 1]) foot(kit, 'skin', s);
  kit.add('cloth', upright([[0.83, 0, 0.05, 0.09], [0.87, -0.005, 0.094, 0.15], [0.94, -0.01, 0.124, 0.177], [0.985, -0.008, 0.12, 0.168]], 14)).add('rope', ring(0.17, 0.121, 0.055, 0.12), [0, 0.985, -0.008]);
  for (const s of [-1, 1]) kit.add('cloth', new CylinderGeometry(0.1, 0.104, 0.16, 32), [s * 0.085, 0.87, 0.002]);
  kit.box('marble', [0.3, 0.36, 0.04], [0, 0.96, 0.335], [-0.12, 0, 0], 0.02);
  kit.hose('rope', [[0, 1.105, 0.316], [0.01, 1.28, 0.33], [0.05, 1.55, 0.34], [0.07, 1.86, 0.3]], 0.006).add('rope', new TorusGeometry(0.03, 0.006, 8, 24), [0, 1.13, 0.316]);
  // Bolsa de red colgada del costado
  for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2; for (const k of [-1, 1]) kit.hose('rope', Array.from({ length: 6 }, (_, j) => { const t = j / 5; const r = 0.03 + 0.055 * Math.sin(t * PI * 0.9 + 0.15); const b = a + k * t * 1.3; return [-0.235 + Math.cos(b) * r, 0.93 - t * 0.24, -0.05 + Math.sin(b) * r]; }), 0.0025); }
  kit.add('rope', ring(0.037, 0.037, 0.12, 0.05), [-0.235, 0.93, -0.05]);
}

/** Máquina de Lethbridge: barril horizontal, con el buzo dentro boca abajo y los brazos fuera. */
function lethbridge(kit) {
  const [y0, L, front, back] = [1.02, 1.83, 0.381, 0.229]; // seis pies de largo; dos y medio de diámetro en la cabeza, 18 pulgadas en los pies
  const wall = [[0.001, L / 2 - 0.02], [front * 0.9, L / 2 - 0.02], [front, L / 2], [front * 0.995, L / 4], [front * 0.88, 0], [front * 0.74, -L / 4], [back, -L / 2], [back * 0.9, -L / 2 + 0.02], [0.001, -L / 2 + 0.02]].map(([r, y]) => new Vector2(r, y));
  const n = 24;
  for (let i = 0; i < n; i++) kit.add(i % 2 ? 'oak' : 'oakDark', new LatheGeometry(wall, 2, (i / n) * PI * 2, (PI * 2) / n).rotateX(PI / 2), [0, y0, 0]);
  const at = (z) => { const t = (z + L / 2) / L; return t < 0.25 ? back + (front * 0.74 - back) * t * 4 : t < 0.5 ? front * (0.74 + 0.14 * (t - 0.25) * 4) : t < 0.75 ? front * (0.88 + 0.115 * (t - 0.5) * 4) : front * (0.995 + 0.005 * (t - 0.75) * 4); };
  for (const z of [-0.86, -0.62, -0.3, 0.02, 0.3, 0.72, 0.87]) kit.add('iron', new CylinderGeometry(at(z + 0.02) + 0.007, at(z - 0.02) + 0.007, 0.04, 56, 1, true).rotateX(PI / 2), [0, y0, z]);
  // Mirilla de cuatro pulgadas hacia abajo, manguitos de cuero y brazos
  kit.add('brass', new TorusGeometry(0.06, 0.013, 10, 32).rotateX(PI / 2), [0, y0 - 0.383, 0.66]).add('glass', new CylinderGeometry(0.054, 0.054, 0.03, 30), [0, y0 - 0.378, 0.66]);
  for (const s of [-1, 1]) {
    const arm = [[0.21, y0 - 0.26, 0.5], [0.235, y0 - 0.38, 0.5], [0.25, y0 - 0.52, 0.51], [0.25, y0 - 0.66, 0.58], [0.235, y0 - 0.76, 0.68]];
    kit.add('skin', sleeve(mirror(s, arm), [0.05, 0.048, 0.039, 0.04, 0.027], 0.55, 0.12));
    hand(kit, 'skin', s, arm[4]);
    kit.add('leather', new CylinderGeometry(0.085, 0.054, 0.12, 28), [s * 0.228, y0 - 0.345, 0.5], [0, 0, s * 0.16]).add('rope', ring(0.056, 0.056, 0.14, 0.05), [s * 0.237, y0 - 0.395, 0.5]);
  }
  // Dos agujeros de aire con tapón, tapa atornillada en los pies y eslingas hasta el barco
  for (const z of [0.42, 0.56]) kit.add('brass', new CylinderGeometry(0.022, 0.026, 0.05, 20), [0, y0 + front + 0.005, z]).add('oakDark', new CylinderGeometry(0.014, 0.012, 0.05, 14), [0, y0 + front + 0.05, z]);
  kit.add('iron', new CylinderGeometry(0.19, 0.19, 0.03, 40).rotateX(PI / 2), [0, y0, -L / 2]); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; kit.add('iron', new CylinderGeometry(0.014, 0.014, 0.03, 6).rotateX(PI / 2), [Math.cos(a) * 0.155, y0 + Math.sin(a) * 0.155, -L / 2 - 0.02]); }
  for (const z of [-0.5, 0.52]) { kit.add('rope', new TorusGeometry(at(z) + 0.012, 0.014, 8, 56), [0, y0, z]); kit.tube('rope', [0, y0 + at(z) + 0.02, z], [0, 1.96, 0.05], 0.012); }
  kit.add('iron', new TorusGeometry(0.04, 0.011, 8, 24), [0, 1.985, 0.05]);
}

/** Escafandra clásica de doce pernos. */
function siebe(kit) {
  canvasSuit(kit, 'canvas');
  // Cinturón con cuchillo
  kit.add('leatherDark', new TorusGeometry(1, 0.05, 6, 60).rotateX(PI / 2).scale(0.212, 0.5, 0.168), [0, 1.02, 0]).box('brass', [0.06, 0.055, 0.014], [0, 1.02, 0.18], undefined, 0.005);
  kit.add('brass', new CylinderGeometry(0.019, 0.015, 0.17, 16), [-0.225, 0.945, 0.04], [0.1, 0, 0]).add('oak', new CylinderGeometry(0.013, 0.016, 0.1, 14), [-0.225, 1.075, 0.053], [0.1, 0, 0]);

  // Peto de cobre: falda abombada con reborde, doce pernos y tirantes de latón
  const breast = [[0.128, 1.575], [0.14, 1.53], [0.19, 1.5], [0.235, 1.455], [0.252, 1.4], [0.258, 1.385]].map(([r, y]) => new Vector2(r, y));
  kit.add('copper', new LatheGeometry(breast, 64).scale(1, 1, 0.8)).add('brass', new TorusGeometry(1, 0.045, 8, 72).rotateX(PI / 2).scale(0.248, 0.3, 0.2), [0, 1.408, 0]);
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * PI * 2;
    const at = [Math.sin(a) * 0.247, 1.424, Math.cos(a) * 0.199];
    kit.add('brass', new CylinderGeometry(0.0065, 0.0065, 0.036, 8), at).add('brass', new CylinderGeometry(0.0125, 0.0125, 0.011, 6), [at[0], 1.432, at[2]]);
  }

  // Casco: bola de cobre sobre cuello roscado
  const Y = 1.73;
  kit.add('brass', new CylinderGeometry(0.137, 0.142, 0.05, 48), [0, 1.587, 0]).add('brass', new TorusGeometry(0.139, 0.009, 8, 56).rotateX(PI / 2), [0, 1.612, 0]);
  kit.add('copper', new SphereGeometry(0.165, 56, 36).scale(1, 1.03, 1.05), [0, Y, 0]);
  // Mirilla frontal redonda y dos laterales con reja
  const light = (yaw, pitch, radius, grille, d = 0.163) => {
    const dir = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const r = [-pitch, yaw, 0];
    const at = (k, u = 0, v = 0) => [dir.x * k + Math.cos(yaw) * u, Y + dir.y * k + v * Math.cos(pitch), dir.z * k - Math.sin(yaw) * u];
    kit.add('brass', new CylinderGeometry(radius * 1.2, radius * 1.32, 0.036, 40).rotateX(PI / 2), at(d), r).add('brass', new TorusGeometry(radius * 1.08, radius * 0.16, 10, 40), at(d + 0.018), r);
    kit.add('glass', new CylinderGeometry(radius, radius, 0.012, 36).rotateX(PI / 2), at(d + 0.018), r);
    if (grille) for (const u of [-0.5, 0, 0.5]) { const h = radius * Math.sqrt(1 - u * u); kit.tube('brass', at(d + 0.034, u * radius, -h), at(d + 0.034, u * radius, h), 0.0042, 8); kit.tube('brass', at(d + 0.034, -h, u * radius), at(d + 0.034, h, u * radius), 0.0042, 8); }
  };
  light(0, 0, 0.062, false);
  for (const s of [-1, 1]) light(s * 1.25, 0.05, 0.05, true, 0.155);
  for (const s of [-1, 1]) kit.add('brass', new SphereGeometry(0.0095, 10, 8), [s * 0.088, Y, 0.176]); // orejetas de la mirilla
  // Válvula de escape, llave y toma de aire trasera con su manguera
  kit.add('brass', new CylinderGeometry(0.024, 0.028, 0.034, 22).rotateZ(PI / 2), [-0.135, Y - 0.082, -0.07], [0, -0.5, 0.3]).add('brass', new CylinderGeometry(0.012, 0.012, 0.03, 14).rotateX(PI / 2), [0.085, Y - 0.085, 0.13], [0, 0.5, 0]);
  kit.tube('brass', [0.055, Y + 0.02, -0.15], [0.075, Y + 0.0, -0.205], 0.019, 18).tube('brass', [-0.055, Y + 0.02, -0.15], [-0.075, Y + 0.0, -0.205], 0.015, 18);
  kit.hose('rubber', [[0.074, Y + 0.002, -0.2], [0.1, 1.67, -0.26], [0.165, 1.46, -0.27], [0.225, 1.24, -0.2], [0.262, 1.07, -0.06], [0.29, 1.09, -0.17], [0.31, 1.45, -0.3], [0.32, 1.95, -0.33]], 0.0155);

  // Lastres de pecho y espalda, colgados del peto con cabo
  for (const f of [1, -1]) {
    kit.box('lead', [0.19, 0.21, 0.045], [0, 1.235, f * 0.205], [f * 0.04, 0, 0], 0.02);
    for (const s of [-1, 1]) { kit.hose('rope', [[s * 0.07, 1.335, f * 0.212], [s * 0.078, 1.4, f * 0.226], [s * 0.085, 1.475, f * 0.178]], 0.0065); kit.add('brass', new SphereGeometry(0.012, 12, 8), [s * 0.085, 1.48, f * 0.172]); }
  }
  for (const s of [-1, 1]) kit.hose('rope', [[s * 0.09, 1.15, 0.2], [s * 0.19, 1.13, 0.12], [s * 0.216, 1.13, 0], [s * 0.19, 1.13, -0.12], [s * 0.09, 1.15, -0.2]], 0.006);
}

/** Aeróforo: depósito a la espalda con regulador, que da aire solo cuando el buzo aspira. */
function aerophore(kit) {
  canvasSuit(kit, 'canvasGrey');
  // Capucha de goma y careta de cobre con una ventana amplia
  kit.add('rubber', new CylinderGeometry(0.075, 0.15, 0.13, 36), [0, 1.53, 0]).add('rubber', new SphereGeometry(1, 40, 26).scale(0.106, 0.135, 0.12), [0, 1.665, 0]);
  kit.add('copper', new CylinderGeometry(1, 1.08, 0.075, 48).rotateX(PI / 2).scale(0.088, 0.108, 1), [0, 1.66, 0.105]).add('brass', new TorusGeometry(1, 0.1, 10, 52).scale(0.084, 0.104, 0.09), [0, 1.66, 0.143]).add('glass', new CylinderGeometry(1, 1, 0.01, 44).rotateX(PI / 2).scale(0.08, 0.1, 1), [0, 1.66, 0.143]);
  for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * PI * 2; kit.add('brass', new SphereGeometry(0.0085, 10, 8), [Math.cos(a) * 0.09, 1.66 + Math.sin(a) * 0.111, 0.146]); }
  // Depósito de acero tumbado, cámara del regulador encima y arnés de cuero
  kit.box('leather', [0.27, 0.34, 0.03], [0, 1.24, -0.185], undefined, 0.014);
  kit.add('steel', new CylinderGeometry(0.092, 0.092, 0.27, 40).rotateZ(PI / 2), [0, 1.18, -0.285]);
  for (const s of [-1, 1]) { kit.add('steel', dome(0.092, 0.045, 0.092), [s * 0.135, 1.18, -0.285], [0, 0, -s * PI / 2]).add('brass', new TorusGeometry(0.094, 0.006, 8, 40).rotateY(PI / 2), [s * 0.1, 1.18, -0.285]); }
  kit.add('brass', new CylinderGeometry(0.078, 0.078, 0.07, 40), [0, 1.3, -0.285]).add('rubber', dome(0.068, 0.026, 0.068), [0, 1.335, -0.285]).add('brass', ring(0.079, 0.079, 0.07, 0.08), [0, 1.335, -0.285]);
  kit.hose('rubber', [[0.07, 1.3, -0.27], [0.19, 1.38, -0.2], [0.19, 1.5, -0.02], [0.13, 1.54, 0.13], [0.035, 1.575, 0.155]], 0.0165);
  kit.hose('rubber', [[-0.13, 1.18, -0.285], [-0.24, 1.17, -0.3], [-0.29, 1.4, -0.32], [-0.29, 1.9, -0.33]], 0.0155);
  for (const s of [-1, 1]) kit.hose('leatherDark', [[s * 0.11, 1.4, -0.19], [s * 0.125, 1.505, -0.06], [s * 0.125, 1.48, 0.115], [s * 0.13, 1.3, 0.182], [s * 0.18, 1.13, 0.12], [s * 0.13, 1.1, -0.19]], 0.012);
  kit.add('leatherDark', ring(0.212, 0.168, 0.05, 0.5), [0, 1.02, 0]).box('brass', [0.06, 0.055, 0.014], [0, 1.02, 0.18], undefined, 0.005);
  for (const x of [-0.12, 0.12]) kit.box('lead', [0.075, 0.09, 0.035], [x, 1.02, 0.16], [0, x * 4, 0], 0.01);
}

/** Armadura articulada de los hermanos Carmagnolle: dentro se respira a la presión de la superficie. */
function armour(kit) {
  const joint = (p, r) => { kit.add('steel', new SphereGeometry(r, 28, 18), p).add('brass', ring(r * 1.01, r * 1.01, 0.045, r * 0.8), p); };
  kit.add('steelDark', upright([[0.86, 0, 0.13, 0.17], [0.95, 0, 0.185, 0.215], [1.05, 0, 0.18, 0.205], [1.22, 0.01, 0.225, 0.25], [1.38, 0, 0.205, 0.245], [1.48, 0, 0.15, 0.17]], 44));
  for (const [y, x, z] of [[1.03, 0.21, 0.186], [1.43, 0.215, 0.186]]) kit.add('brass', ring(x, z, 0.05, 0.24), [0, y, 0]);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2; kit.add('brass', new SphereGeometry(0.009, 10, 8), [Math.sin(a) * 0.21, 1.055, Math.cos(a) * 0.185]); }
  for (const s of [-1, 1]) {
    // Seis articulaciones por brazo y cuatro por pierna, hechas de casquetes de esfera
    [[0.25, 1.38, 0, 0.1], [0.315, 1.3, 0, 0.092], [0.35, 1.2, 0.005, 0.085], [0.37, 1.1, 0.02, 0.08], [0.375, 1.01, 0.06, 0.074], [0.37, 0.94, 0.115, 0.066]].forEach(([x, y, z, r]) => joint([s * x, y, z], r));
    kit.tube('steelDark', [s * 0.37, 0.93, 0.125], [s * 0.36, 0.87, 0.18], 0.052, 24).add('brass', new SphereGeometry(0.048, 20, 14), [s * 0.36, 0.865, 0.187]);
    for (const k of [-1, 1]) kit.hose('iron', [[s * 0.36 + k * 0.02, 0.84, 0.21], [s * 0.36 + k * 0.045, 0.79, 0.25], [s * 0.36 + k * 0.01, 0.745, 0.285]], 0.011); // pinza
    [[0.12, 0.84, 0, 0.125], [0.13, 0.69, 0.005, 0.114], [0.135, 0.47, 0.012, 0.104], [0.14, 0.27, 0, 0.094]].forEach(([x, y, z, r]) => joint([s * x, y, z], r));
    kit.tube('steelDark', [s * 0.13, 0.68, 0.005], [s * 0.135, 0.48, 0.012], 0.096, 32).tube('steelDark', [s * 0.136, 0.47, 0.012], [s * 0.14, 0.1, 0], 0.085, 32);
    kit.box('lead', [0.17, 0.05, 0.36], [s * 0.145, 0.025, 0.045], undefined, 0.018).add('steelDark', dome(0.08, 0.13, 0.165), [s * 0.145, 0.045, 0.05]);
  }
  // Casco esférico con veinte mirillas pequeñas
  const c = [0, 1.7, 0.01];
  kit.add('steelDark', new SphereGeometry(0.215, 56, 36), c).add('brass', ring(0.165, 0.165, 0.07, 0.2), [0, 1.515, 0.005]);
  for (const [pitch, count, spread] of [[-0.5, 4, 0.5], [-0.14, 6, 0.44], [0.24, 6, 0.44], [0.62, 4, 0.54]]) for (let i = 0; i < count; i++) {
    const yaw = (i - (count - 1) / 2) * spread;
    const d = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const p = (k) => [c[0] + d.x * k, c[1] + d.y * k, c[2] + d.z * k];
    const r = [-pitch, yaw, 0, 'YXZ'];
    kit.add('brass', new CylinderGeometry(0.031, 0.036, 0.034, 24).rotateX(PI / 2), p(0.217), r).add('glass', new CylinderGeometry(0.024, 0.024, 0.006, 22).rotateX(PI / 2), p(0.235), r);
  }
}

/** Primer buzo autónomo: botellas de aire comprimido y regulador de dos tubos. */
function autonomous(kit) {
  body(kit, { legs: 'skin' });
  head(kit, 'skin', 'hair');
  mask(kit, 'rubber');
  kit.add('trunks', upright([[0.83, 0, 0.05, 0.09], [0.87, -0.005, 0.094, 0.15], [0.94, -0.01, 0.126, 0.179], [1.0, -0.006, 0.122, 0.168]], 14));
  for (const s of [-1, 1]) { kit.add('trunks', new CylinderGeometry(0.1, 0.102, 0.19, 32), [s * 0.086, 0.86, 0.002]); flipper(kit, 'rubber', s, 0.3); }
  kit.add('leatherDark', ring(0.168, 0.12, 0.06, 0.4), [0, 1.03, -0.004]); for (const x of [-0.1, 0.1]) kit.box('lead', [0.06, 0.07, 0.03], [x, 1.03, 0.108], [0, x * 4, 0], 0.01);
  for (const s of [-1, 1]) {
    cylinder(kit, 'steel', [s * 0.077, 1.17, -0.205], 0.07, 0.46);
    kit.hose('leatherDark', [[s * 0.1, 1.42, -0.13], [s * 0.115, 1.475, -0.02], [s * 0.115, 1.41, 0.1], [s * 0.125, 1.25, 0.138], [s * 0.165, 1.1, 0.07], [s * 0.11, 1.05, -0.13]], 0.011);
    // Tubos de goma ondulados hasta la boquilla
    const path = [[s * 0.05, 1.525, -0.225], [s * 0.15, 1.56, -0.16], [s * 0.165, 1.575, -0.01], [s * 0.11, 1.58, 0.1], [s * 0.025, 1.588, 0.125]];
    kit.hose('rubber', path, 0.0135);
    const curve = new CatmullRomCurve3(path.map((q) => new Vector3(...q)));
    for (let i = 1; i < 34; i++) { const t = curve.getTangentAt(i / 34); kit.add('rubber', new TorusGeometry(0.0145, 0.0035, 6, 16).rotateX(PI / 2), curve.getPointAt(i / 34).toArray(), kit.along(t)); }
  }
  for (const y of [1.02, 1.32]) kit.box('iron', [0.3, 0.025, 0.012], [0, y, -0.277], undefined, 0.004);
  kit.tube('brass', [-0.077, 1.475, -0.205], [0.077, 1.475, -0.205], 0.011).add('brass', new CylinderGeometry(0.056, 0.056, 0.04, 36).rotateX(PI / 2), [0, 1.525, -0.225]).add('brass', new TorusGeometry(0.056, 0.007, 8, 36), [0, 1.525, -0.225]);
  kit.add('rubber', new CapsuleGeometry(0.018, 0.035, 6, 14).rotateZ(PI / 2), [0, 1.588, 0.12]);
}

/** Buzo técnico actual: traje seco y respirador de circuito cerrado. Diseño genérico, sin marca. */
function technical(kit) {
  body(kit, { legs: 'neoprene', hands: 'rubber', fat: 1.16, folds: 0.55 });
  head(kit, 'neoprene');
  mask(kit, 'plastic', 0.068, 0.046);
  for (const s of [-1, 1]) {
    flipper(kit, 'plastic', s, 0.36);
    kit.box('accent', [0.012, 0.3, 0.09], [s * 0.184, 1.27, 0], [0, 0, -s * 0.06], 0.005).box('plastic', [0.03, 0.12, 0.09], [s * 0.1, 0.5, 0.075], undefined, 0.012);
    // Pulmones de pecho, tubos del circuito y botella de reserva en cada costado
    kit.add('plastic', new CapsuleGeometry(0.055, 0.2, 8, 22).scale(1, 1, 0.62), [s * 0.1, 1.3, 0.152], [0.05, 0, s * 0.08]);
    const path = [[s * 0.11, 1.44, 0.15], [s * 0.15, 1.53, 0.1], [s * 0.12, 1.585, 0.12], [s * 0.03, 1.588, 0.14]];
    kit.hose('rubber', path, 0.0165);
    const curve = new CatmullRomCurve3(path.map((q) => new Vector3(...q)));
    for (let i = 1; i < 16; i++) kit.add('rubber', new TorusGeometry(0.0175, 0.0035, 6, 16).rotateX(PI / 2), curve.getPointAt(i / 16).toArray(), kit.along(curve.getTangentAt(i / 16)));
    kit.hose('rubber', [[s * 0.105, 1.42, 0.15], [s * 0.16, 1.5, 0.04], [s * 0.12, 1.47, -0.16]], 0.0165);
    cylinder(kit, s > 0 ? 'accent' : 'steel', [s * 0.27, 1.12, -0.11], 0.062, 0.44);
    kit.add('plastic', ring(0.064, 0.064, 0.07, 0.09), [s * 0.27, 1.24, -0.11]).add('plastic', ring(0.064, 0.064, 0.07, 0.09), [s * 0.27, 1.0, -0.11]);
    kit.add('accent', new CapsuleGeometry(0.014, 0.05, 6, 12).rotateX(PI / 2), [s * 0.095, 1.71, 0.05]).add('glass', new CylinderGeometry(0.012, 0.012, 0.01, 16).rotateX(PI / 2), [s * 0.095, 1.71, 0.092]); // luces de la capucha
  }
  kit.add('plastic', new CapsuleGeometry(0.024, 0.045, 6, 16).rotateZ(PI / 2), [0, 1.588, 0.137]).add('accent', new CylinderGeometry(0.014, 0.014, 0.02, 16).rotateX(PI / 2), [0, 1.588, 0.165]);
  kit.box('plastic', [0.32, 0.5, 0.17], [0, 1.2, -0.215], undefined, 0.055).box('accent', [0.18, 0.05, 0.012], [0, 1.33, -0.302], undefined, 0.005);
  kit.add('plastic', ring(0.2, 0.142, 0.06, 0.5), [0, 1.03, -0.008]).box('steel', [0.055, 0.06, 0.014], [0, 1.03, 0.142], undefined, 0.005);
  kit.box('plastic', [0.06, 0.035, 0.075], [0.297, 0.965, 0.1], [0.75, 0, 0], 0.01).box('glass', [0.046, 0.006, 0.055], [0.297, 0.983, 0.117], [0.75, 0, 0], 0.002); // ordenador de muñeca
}

export const DIVER_MODELS = { apnea, lethbridge, siebe, aerophore, armour, autonomous, technical };
