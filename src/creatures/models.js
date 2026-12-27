import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import { loft, fin, tentacle, ball, paint } from '../assets/loft.js';

/**
 * Modelos procedurales de la fauna. Longitud unidad, cabeza hacia +Z. Cada constructor recibe `hi` (0 o 1) y devuelve
 * una geometría única: el nivel bajo tiene alrededor de una quinta parte de los triángulos.
 */
const merge = (list) => { const g = mergeGeometries(list); list.forEach((x) => x.dispose()); g.computeBoundingSphere(); return g; };
const tail = (pow = 1.6) => (x, y, z) => Math.max(0, 0.5 - z) ** pow;
const mix = (a, b, t) => { const k = Math.min(1, Math.max(0, t)); const c = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s; return c(16) | c(8) | c(0); };

function eyes(parts, x, y, z, r, iris, hi, flex) {
  for (const s of [-1, 1]) {
    parts.push(paint(ball(s * x, y, z, r, hi ? 14 : 6), iris, flex));
    parts.push(paint(ball(s * (x + r * 0.3), y, z + r * 0.08, r * 0.82, hi ? 14 : 5), 0x020304, flex));
  }
}
function pectorals(parts, x, y, z, len, color, flex, droop = 0.5) {
  for (const s of [-1, 1]) parts.push(paint(fin([[z, 0], [z - len * 0.5, 0.02 + len * 0.18], [z - len, -len * 0.1], [z - len * 0.4, -len * 0.22]], 4).rotateZ(s * (Math.PI / 2 - droop)).translate(s * x, y, 0), color, flex));
}

function decapterus(hi) {
  const f = tail(1.7);
  const body = loft([[0.5, 0, 0.004, 0.004], [0.42, 0, 0.038, 0.03], [0.26, 0, 0.076, 0.056], [0.05, 0, 0.086, 0.06], [-0.2, 0, 0.058, 0.038], [-0.36, 0, 0.018, 0.014], [-0.4, 0, 0.014, 0.012]], hi ? 28 : 9, hi ? 18 : 7);
  const parts = [paint(body, (x, y) => (y > 0.025 ? mix(0x2f7f86, 0x123a55, (y - 0.025) / 0.05) : mix(0xeaf2f2, 0x9fc3c4, (y + 0.03) / 0.055)), f)];
  parts.push(paint(fin([[-0.38, 0], [-0.47, 0.06], [-0.55, 0.115], [-0.46, 0.0], [-0.55, -0.115], [-0.47, -0.06]], 4), 0xb9b34a, f));
  parts.push(paint(fin([[0.18, 0.07], [0.1, 0.14], [0.02, 0.085]], 3), 0x456b70, f), paint(fin([[-0.02, 0.08], [-0.08, 0.115], [-0.32, 0.03]], 3), 0x456b70, f), paint(fin([[-0.05, -0.075], [-0.1, -0.11], [-0.32, -0.03]], 3), 0xaab8b0, f));
  pectorals(parts, 0.052, -0.015, 0.24, 0.13, 0xa8b7b2, f);
  eyes(parts, 0.032, 0.014, 0.39, 0.017, 0xd9dcc8, hi, f);
  return merge(parts);
}

function ceratoscopelus(hi) {
  const f = tail(1.6);
  const body = loft([[0.5, -0.005, 0.012, 0.01], [0.46, 0, 0.07, 0.045], [0.32, 0, 0.115, 0.068], [0.1, 0, 0.105, 0.056], [-0.15, 0, 0.07, 0.034], [-0.36, 0, 0.034, 0.016], [-0.42, 0, 0.032, 0.013]], hi ? 26 : 8, hi ? 18 : 7);
  const parts = [paint(body, (x, y, z) => mix(0x7e8a8c, 0x2a2622, (y + 0.05) / 0.12 + (z > 0.3 ? 0.15 : 0)), f)];
  parts.push(paint(fin([[-0.4, 0], [-0.47, 0.07], [-0.56, 0.12], [-0.48, 0], [-0.56, -0.12], [-0.47, -0.07]], 4), 0x5c554c, f));
  parts.push(paint(fin([[0.12, 0.1], [0.04, 0.2], [-0.1, 0.09]], 3), 0x5c554c, f), paint(fin([[-0.02, -0.09], [-0.12, -0.17], [-0.26, -0.05]], 3), 0x5c554c, f));
  pectorals(parts, 0.055, -0.03, 0.24, 0.2, 0x5c554c, f);
  eyes(parts, 0.042, 0.03, 0.4, 0.042, 0x9db7a8, hi, f);
  const photo = hi ? [[0.36, 0.09], [0.29, 0.105], [0.22, 0.108], [0.15, 0.106], [0.08, 0.1], [0.0, 0.092], [-0.08, 0.082], [-0.15, 0.07], [-0.22, 0.06], [-0.29, 0.048]] : [[0.3, 0.105], [0.08, 0.1], [-0.15, 0.07]];
  for (const [z, y] of photo) for (const s of [-1, 1]) parts.push(paint(ball(s * 0.026 * (0.6 + z), -y * 0.93, z, hi ? 0.0095 : 0.013, 6), 0x4fd2ff, f, 1));
  parts.push(paint(ball(0, 0.036, -0.38, 0.013, 6), 0x7dffd0, f, 1.4));
  return merge(parts);
}

function teeth(parts, list, flex) {
  for (const [x, y, z, len, lean] of list) {
    const g = tentacle([[0, 0, 0], [0, len * 0.55, lean * 0.4], [0, len, lean]], 0.0042, 0.0006, 5, 5).translate(x, y, z);
    parts.push(paint(g, 0xe9f2f0, flex));
  }
}

function chauliodus(hi) {
  const f = tail(1.5);
  const skin = (x, y) => mix(0x3f6470, 0x0c1a24, (y + 0.03) / 0.07);
  const parts = [
    paint(loft([[0.47, 0.03, 0.014, 0.016], [0.43, 0.032, 0.03, 0.028], [0.36, 0.022, 0.046, 0.034], [0.26, 0, 0.056, 0.034], [0.05, 0, 0.05, 0.03], [-0.2, 0, 0.034, 0.02], [-0.42, 0, 0.013, 0.009]], hi ? 34 : 10, hi ? 18 : 7), skin, f),
    paint(loft([[0.465, -0.062, 0.006, 0.016], [0.41, -0.056, 0.011, 0.024], [0.34, -0.036, 0.016, 0.024], [0.29, -0.012, 0.018, 0.02]], hi ? 12 : 5, hi ? 12 : 6), 0x15262f, f),
  ];
  if (hi) for (const s of [-1, 1]) {
    teeth(parts, [[s * 0.013, -0.056, 0.458, 0.088, 0.012], [s * 0.019, -0.05, 0.43, 0.05, 0.008], [s * 0.021, -0.048, 0.405, 0.034, 0.004]], f);
    teeth(parts, [[s * 0.013, 0.02, 0.455, -0.062, 0.01], [s * 0.02, 0.012, 0.43, -0.042, 0.004], [s * 0.022, 0.006, 0.405, -0.03, 0]], f);
  } else for (const s of [-1, 1]) teeth(parts, [[s * 0.013, -0.056, 0.458, 0.088, 0.012]], f);
  // Primer radio dorsal con señuelo
  parts.push(paint(tentacle([[0, 0.052, 0.25], [0, 0.17, 0.27], [0, 0.23, 0.38], [0, 0.18, 0.49]], 0.0034, 0.0014, hi ? 22 : 8, 5), 0x24404a, f), paint(ball(0, 0.176, 0.493, 0.0095, 8), 0x9ff4ff, f, 2));
  parts.push(paint(fin([[0.24, 0.05], [0.2, 0.11], [0.15, 0.05]], 3), 0x2a4650, f), paint(fin([[-0.4, 0], [-0.46, 0.05], [-0.52, 0.07], [-0.47, 0], [-0.53, -0.08], [-0.46, -0.05]], 3), 0x2a4650, f), paint(fin([[-0.27, -0.025], [-0.32, -0.07], [-0.4, -0.01]], 3), 0x2a4650, f));
  pectorals(parts, 0.03, -0.03, 0.27, 0.13, 0x2a4650, f, 0.9);
  eyes(parts, 0.023, 0.044, 0.41, 0.015, 0x9fd6c8, hi, f);
  const n = hi ? 26 : 7;
  for (let i = 0; i < n; i++) { const t = i / (n - 1); const z = 0.3 - t * 0.66; const h = 0.054 - t * 0.036; for (const s of [-1, 1]) parts.push(paint(ball(s * (0.017 - t * 0.011), -h * 0.9, z, 0.0042, 5), 0x3cb8ff, f, 0.9)); }
  parts.push(...[-1, 1].map((s) => paint(ball(s * 0.028, 0.022, 0.395, 0.0058, 6), 0x4fffd8, f, 1.6)));
  return merge(parts);
}

function idiacanthus(hi) {
  const f = tail(1.2);
  const parts = [
    paint(loft([[0.49, 0.012, 0.007, 0.008], [0.46, 0.012, 0.018, 0.015], [0.41, 0.004, 0.024, 0.017], [0.2, 0, 0.026, 0.016], [-0.1, 0, 0.022, 0.013], [-0.35, 0, 0.013, 0.008], [-0.48, 0, 0.004, 0.003]], hi ? 46 : 14, hi ? 14 : 6), (x, y) => mix(0x1f1a1c, 0x060607, (y + 0.02) / 0.04), f),
    paint(loft([[0.487, -0.024, 0.0035, 0.008], [0.45, -0.021, 0.006, 0.012], [0.41, -0.012, 0.009, 0.012]], 8, hi ? 10 : 5), 0x100d0f, f),
    paint(fin([[0.06, 0.024], [0.0, 0.05], [-0.4, 0.028], [-0.45, 0.006]], 6), 0x2b2427, f), paint(fin([[-0.08, -0.02], [-0.14, -0.046], [-0.42, -0.024], [-0.45, -0.006]], 6), 0x2b2427, f),
    paint(fin([[-0.47, 0], [-0.5, 0.02], [-0.53, 0.026], [-0.505, 0], [-0.53, -0.026], [-0.5, -0.02]], 3), 0x2b2427, f),
    // Barbillón mentoniano
    paint(tentacle([[0, -0.024, 0.455], [0, -0.075, 0.47], [0.01, -0.12, 0.44], [0.015, -0.145, 0.46]], 0.0024, 0.0011, hi ? 18 : 6, 5), 0x2a2022, f), paint(ball(0.015, -0.147, 0.462, 0.0068, 8, 1.5), 0xc8fff0, f, 2),
  ];
  for (const s of [-1, 1]) {
    teeth(parts, hi ? [[s * 0.006, -0.02, 0.482, 0.022, 0.004], [s * 0.01, -0.017, 0.466, 0.018, 0.003], [s * 0.011, -0.014, 0.45, 0.015, 0.002], [s * 0.006, 0.004, 0.482, -0.018, 0.003], [s * 0.01, 0.002, 0.464, -0.015, 0.002]] : [[s * 0.006, -0.02, 0.482, 0.022, 0.004]], f);
    parts.push(paint(ball(s * 0.014, 0.006, 0.425, 0.0042, 6), 0x7fffe8, f, 1.8));
  }
  eyes(parts, 0.012, 0.02, 0.447, 0.0058, 0x86a59d, hi, f);
  const n = hi ? 30 : 8;
  for (let i = 0; i < n; i++) { const t = i / (n - 1); for (const s of [-1, 1]) parts.push(paint(ball(s * 0.0085 * (1 - t * 0.6), -0.022 + t * 0.012, 0.36 - t * 0.74, 0.0022, 5), 0x4aa8ff, f, 0.9)); }
  return merge(parts);
}

/** Manto, cabeza y corona de brazos. `flex` > 1 distingue a los brazos en el shader. */
function squidArms(parts, hi, { base, count, length, r, color, spread, curl, flexMax = 1 }) {
  for (let i = 0; i < count; i++) {
    const a = ((i + 0.5) / count) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const l = length * (0.9 + 0.1 * Math.sin(i * 5));
    const pts = [[c * 0.018, s * 0.018, base], [c * spread * 0.6, s * spread * 0.6, base + l * 0.35], [c * spread, s * spread, base + l * 0.7], [c * spread * curl, s * spread * curl, base + l]];
    parts.push(paint(tentacle(pts, r, r * 0.12, hi ? 26 : 8, hi ? 8 : 4), color, (x, y, z) => flexMax * Math.max(0, (z - base) / l) ** 1.4));
  }
}

function architeuthis(hi) {
  const skin = (x, y, z) => mix(0x8c2f22, 0xc4705a, 0.5 + 0.35 * Math.sin(z * 70 + y * 90) * Math.sin(x * 110 + z * 31) - y * 3);
  const parts = [paint(loft([[-0.5, 0, 0.003, 0.003], [-0.44, 0, 0.022, 0.022], [-0.34, 0, 0.044, 0.044], [-0.2, 0, 0.052, 0.052], [-0.12, 0, 0.049, 0.049], [-0.105, 0, 0.034, 0.034]], hi ? 26 : 9, hi ? 24 : 8), skin, 0)];
  parts.push(paint(loft([[-0.115, 0, 0.028, 0.03], [-0.08, 0, 0.036, 0.04], [-0.04, 0, 0.03, 0.032], [-0.01, 0, 0.022, 0.022]], hi ? 12 : 5, hi ? 20 : 8), skin, 0));
  for (const s of [-1, 1]) parts.push(paint(fin([[-0.5, 0], [-0.45, 0.055], [-0.39, 0.06], [-0.35, 0.028]], 5).rotateZ(-s * Math.PI / 2), 0xa04a3a, (x) => Math.abs(x) * 5));
  squidArms(parts, hi, { base: -0.02, count: 8, length: 0.24, r: 0.0088, color: (x, y, z) => mix(0xa84536, 0xd9a08e, (z + 0.02) / 0.3), spread: 0.036, curl: 0.55 });
  // Dos tentáculos de caza con maza
  for (const s of [-1, 1]) {
    parts.push(paint(tentacle([[s * 0.012, -0.008, -0.02], [s * 0.03, -0.022, 0.16], [s * 0.026, -0.03, 0.34], [s * 0.05, -0.016, 0.5]], 0.0058, 0.0032, hi ? 40 : 12, hi ? 8 : 4, 1.7), (x, y, z) => mix(0xb25a49, 0xe3b9a8, z / 0.5), (x, y, z) => Math.max(0, z + 0.02) * 1.8));
  }
  eyes(parts, 0.031, 0.004, -0.076, 0.0145, 0xd8d3b8, hi, 0);
  return merge(parts);
}

function magnapinna(hi) {
  const parts = [paint(loft([[0.5, 0, 0.002, 0.002], [0.47, 0, 0.012, 0.012], [0.41, 0, 0.02, 0.02], [0.37, 0, 0.018, 0.018], [0.35, 0, 0.014, 0.015], [0.325, 0, 0.013, 0.014]], hi ? 20 : 8, hi ? 18 : 7), (x, y, z) => mix(0x9d6f68, 0xd8b7ad, (z - 0.32) / 0.18), 0)];
  for (const s of [-1, 1]) parts.push(paint(fin([[0.5, 0], [0.475, 0.055], [0.42, 0.06], [0.385, 0.012]], 6).rotateZ(-s * Math.PI / 2), 0xc79d95, (x) => Math.abs(x) * 9));
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    // Brazos abiertos en «codo» y filamentos colgantes
    const pts = [[c * 0.01, s * 0.01, 0.33], [c * 0.06, s * 0.06, 0.318], [c * 0.105, s * 0.105, 0.285], [c * 0.115, s * 0.115, 0.1], [c * 0.11, s * 0.11, -0.2], [c * 0.105, s * 0.105, -0.5]];
    parts.push(paint(tentacle(pts, 0.0052, 0.0008, hi ? 44 : 14, hi ? 6 : 4), (x, y, z) => mix(0xb98d84, 0xe5d6d0, (0.33 - z) / 0.5), (x, y, z) => Math.max(0, 0.3 - z) * 1.3));
  }
  eyes(parts, 0.013, 0, 0.342, 0.0052, 0xb9c7c0, hi, 0);
  return merge(parts);
}

function crossota(hi) {
  const R = 0.3;
  const rings = hi ? 18 : 7;
  const seg = hi ? 40 : 14;
  const pos = [];
  const idx = [];
  for (const inner of [1, 0.9]) {
    const o = pos.length / 3;
    for (let i = 0; i <= rings; i++) {
      const t = (i / rings) * 1.62;
      for (let j = 0; j <= seg; j++) { const a = (j / seg) * Math.PI * 2; const r = Math.sin(t) * R * inner; pos.push(Math.cos(a) * r, Math.sin(a) * r, 0.12 + Math.cos(t) * R * 0.92 * inner); }
    }
    const w = seg + 1;
    for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) { const a = o + i * w + j; idx.push(...(inner === 1 ? [a, a + w, a + 1, a + 1, a + w, a + w + 1] : [a, a + 1, a + w, a + 1, a + w + 1, a + w])); }
  }
  const bell = new BufferGeometry();
  bell.setAttribute('position', new Float32BufferAttribute(pos, 3));
  bell.setIndex(idx);
  bell.computeVertexNormals();
  const flex = (x, y, z) => Math.min(1, Math.max(0, (0.4 - z) / 0.3));
  const parts = [paint(bell, 0x7fb4c8, flex, 0.05)];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const arc = [0.12, 0.5, 0.9, 1.25, 1.58].map((t) => [c * Math.sin(t) * R * 0.93, s * Math.sin(t) * R * 0.93, 0.12 + Math.cos(t) * R * 0.86]);
    parts.push(paint(tentacle(arc, 0.006, 0.005, hi ? 14 : 5, 5), 0xd8342c, flex, 0.55));
    parts.push(paint(ball(c * 0.105, s * 0.105, 0.3, 0.03, hi ? 12 : 6, 1, 1.5), 0xffc62e, 0.25, 0.75));
  }
  parts.push(paint(loft([[0.37, 0, 0.03, 0.03], [0.3, 0, 0.036, 0.036], [0.21, 0, 0.022, 0.022], [0.17, 0, 0.028, 0.028]], 8, hi ? 14 : 6), 0xe05a3a, 0.15, 0.3));
  const n = hi ? 44 : 16;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const long = i % 2 === 0;
    const L = long ? 0.62 : 0.24;
    const up = long ? 0.16 : 0.05;
    parts.push(paint(tentacle([[c * R, s * R, 0.11], [c * (R + L * 0.35), s * (R + L * 0.35), 0.11 + up * 0.5], [c * (R + L * 0.7), s * (R + L * 0.7), 0.11 + up * 0.6], [c * (R + L), s * (R + L), 0.11 + up * 0.1]], 0.0048, 0.0014, hi ? 16 : 6, 4), long ? 0xbfe4ee : 0xe88a78, (x, y) => 1 + Math.max(0, Math.hypot(x, y) - R) * 2.2, long ? 0.22 : 0.3));
  }
  return merge(parts);
}

function holothurian(hi, o) {
  const f = (x, y, z) => 0.5 - z;
  const parts = [paint(loft(o.body, hi ? 30 : 10, hi ? 22 : 8), o.color, f)];
  for (const [z, x, y, len, r, lz] of o.papillae) for (const s of [-1, 1]) parts.push(paint(tentacle([[s * x, y, z], [s * x * 1.25, y + len * 0.55, z + lz * 0.4], [s * x * 1.35, y + len, z + lz]], r, r * 0.25, hi ? 8 : 4, hi ? 7 : 4), o.papillaColor, f));
  for (const [z, x, len, r] of o.feet) for (const s of [-1, 1]) parts.push(paint(tentacle([[s * x, o.footY, z], [s * x * 1.35, o.footY - len * 0.5, z], [s * x * 1.3, o.footY - len, z + 0.01]], r, r * 0.8, hi ? 6 : 3, hi ? 7 : 4), o.footColor, 0));
  for (let i = 0; i < (hi ? 10 : 5); i++) { const a = Math.PI + (i / (hi ? 9 : 4)) * Math.PI; parts.push(paint(ball(Math.cos(a) * 0.05, o.footY + 0.01 + Math.sin(a) * 0.02, 0.48, 0.016, 6), o.papillaColor, 0)); }
  if (o.brim) parts.push(paint(loft(o.brim, hi ? 26 : 8, hi ? 20 : 8), o.papillaColor, (x, y, z) => 0.5 - z + Math.abs(x) * 2));
  return merge(parts);
}
const benthodytes = (hi) => holothurian(hi, {
  body: [[0.5, 0.02, 0.03, 0.05], [0.44, 0.045, 0.06, 0.09], [0.2, 0.065, 0.085, 0.115], [-0.15, 0.065, 0.085, 0.115], [-0.4, 0.045, 0.06, 0.09], [-0.5, 0.02, 0.025, 0.04]],
  brim: [[0.51, 0.004, 0.008, 0.07], [0.4, 0.004, 0.012, 0.145], [0, 0.004, 0.013, 0.175], [-0.4, 0.004, 0.012, 0.145], [-0.52, 0.004, 0.008, 0.06]],
  color: (x, y) => mix(0x2c0f36, 0x5c2a68, y / 0.15), papillaColor: 0x6d3a7c, footColor: 0x4c2458, footY: 0,
  papillae: Array.from({ length: 9 }, (_, i) => [0.4 - i * 0.1, 0.05 + (i % 2) * 0.018, 0.115 - Math.abs(i - 4) * 0.007, 0.075, 0.017, -0.02]), feet: [],
});
const elpidiidae = (hi) => holothurian(hi, {
  body: [[0.5, 0.17, 0.03, 0.05], [0.42, 0.2, 0.1, 0.11], [0.1, 0.23, 0.145, 0.15], [-0.25, 0.22, 0.135, 0.14], [-0.44, 0.19, 0.08, 0.09], [-0.5, 0.17, 0.02, 0.03]],
  color: (x, y) => mix(0x9c7f78, 0xcdb3aa, y / 0.36), papillaColor: 0xc9aba3, footColor: 0xb8978f, footY: 0.13,
  papillae: [[0.34, 0.06, 0.29, 0.15, 0.012, 0.05], [0.2, 0.06, 0.34, 0.12, 0.011, 0.02], [-0.22, 0.05, 0.33, 0.07, 0.009, -0.02]],
  feet: [[0.36, 0.1, 0.13, 0.024], [0.18, 0.13, 0.13, 0.026], [0, 0.135, 0.13, 0.026], [-0.18, 0.13, 0.13, 0.026], [-0.35, 0.1, 0.13, 0.024]],
});

function swirei(hi) {
  const f = tail(1.35);
  const parts = [paint(loft([[0.5, 0, 0.022, 0.03], [0.46, 0.004, 0.07, 0.078], [0.36, 0.004, 0.1, 0.096], [0.2, -0.008, 0.1, 0.082], [0.02, 0, 0.066, 0.042], [-0.2, 0, 0.04, 0.02], [-0.42, 0, 0.012, 0.007], [-0.5, 0, 0.003, 0.002]], hi ? 36 : 11, hi ? 22 : 8), (x, y, z) => { const liver = Math.exp(-(((z - 0.2) / 0.07) ** 2) - ((y + 0.05) / 0.045) ** 2); return mix(mix(mix(0xc98f8c, 0xdcb9b4, (y + 0.06) / 0.12), 0xd9b6bd, (0.1 - z) * 2), 0x8a3a30, liver * 0.75); }, f)];
  parts.push(paint(fin([[0.18, 0.09], [0.0, 0.112], [-0.25, 0.082], [-0.5, 0.008], [-0.2, 0.03], [0.05, 0.05]], 8), 0xd3aeb4, f), paint(fin([[0.04, -0.066], [-0.1, -0.1], [-0.3, -0.066], [-0.5, -0.008], [-0.2, -0.03], [0, -0.05]], 8), 0xd3aeb4, f));
  for (const s of [-1, 1]) parts.push(paint(fin([[0.3, 0], [0.27, 0.12], [0.14, 0.17], [0.12, 0.05], [0.17, -0.02]], 6).rotateZ(-s * 1.25).translate(s * 0.075, -0.03, 0), 0xd3aeb4, (x) => Math.abs(x) * 1.2));
  eyes(parts, 0.072, 0.034, 0.425, 0.0105, 0x2a2a30, hi, f);
  return merge(parts);
}

function hirondellea(hi) {
  const f = (x, y) => Math.max(0, -y - 0.02) * 6;
  const seg = 8;
  const parts = [];
  for (let i = 0; i < seg; i++) {
    const t = i / (seg - 1);
    const a = -0.5 + t * 2.3;
    const z = 0.32 - Math.sin(t * 1.9) * 0.62;
    const y = 0.02 + 0.1 * Math.sin(t * Math.PI) - t * t * 0.16;
    const s = 0.135 * (1 - 0.55 * t) * (i === 0 ? 0.85 : 1);
    parts.push(paint(ball(0, 0, 0, s, hi ? 18 : 7, 1.3, 0.98).scale(0.62, 1, 1).rotateX(-a * 0.4).translate(0, y, z), (x, yy) => mix(0xa9764f, 0xd8b78f, (yy + 0.1) / 0.25), 0));
    if (i > 0 && i < 7) for (const sd of [-1, 1]) {
      parts.push(paint(ball(0, 0, 0, s * 0.62, hi ? 8 : 5, 1.25, 0.8).translate(sd * s * 0.42, y - s * 0.85, z), 0xbf9468, 0));
      parts.push(paint(tentacle([[sd * s * 0.45, y - s * 1.3, z], [sd * s * 0.95, y - s * 2, z - 0.03], [sd * s * 0.75, y - s * 2.9, z + 0.02]], 0.013, 0.004, hi ? 7 : 3, 4), 0xc39a70, f));
    }
  }
  for (const sd of [-1, 1]) {
    parts.push(paint(tentacle([[sd * 0.04, 0.09, 0.4], [sd * 0.08, 0.17, 0.52], [sd * 0.13, 0.13, 0.68]], 0.011, 0.002, 8, 4), 0xc39a70, 0.1));
    parts.push(paint(tentacle([[sd * 0.04, 0.03, 0.42], [sd * 0.1, 0.02, 0.55], [sd * 0.17, -0.06, 0.66]], 0.011, 0.002, 8, 4), 0xc39a70, 0.1));
    parts.push(paint(ball(sd * 0.062, 0.06, 0.385, 0.022, 7), 0xb4502c, 0));
    parts.push(paint(tentacle([[sd * 0.03, -0.12, -0.27], [sd * 0.05, -0.16, -0.38], [sd * 0.05, -0.15, -0.5]], 0.014, 0.003, 5, 4), 0xc39a70, 0.2));
  }
  return merge(parts);
}

/** skin: acabado procedural de la piel; grain: finura; gill: posición del opérculo.
 * gait: forma de moverse en el shader. amp/freq/wave: ondulación. glow: intensidad del brillo propio.
 * hangs: cuelga en vertical. view: cómo se enseña en la ficha. */
export const MODELS = {
  decapterus: { build: decapterus, skin: 'scales', grain: 74, gill: 0.235, gait: 'fish', amp: 0.075, freq: 11, wave: 6, glow: 0, roughness: 0.3, metalness: 0.25 },
  ceratoscopelus: { build: ceratoscopelus, skin: 'scales', grain: 34, gill: 0.22, gait: 'fish', amp: 0.09, freq: 9, wave: 6, glow: 4, roughness: 0.35, metalness: 0.3 },
  chauliodus: { build: chauliodus, skin: 'hex', grain: 34, gill: 0.285, gait: 'fish', amp: 0.09, freq: 2.2, wave: 7, glow: 1.5, roughness: 0.3, metalness: 0.35 },
  idiacanthus: { build: idiacanthus, skin: 'velvet', grain: 60, gill: 0.4, gait: 'fish', amp: 0.12, freq: 2.6, wave: 10, glow: 1.7, roughness: 0.42, metalness: 0.1 },
  architeuthis: { build: architeuthis, view: { yaw: 1.3 }, skin: 'chroma', grain: 150, gait: 'squid', amp: 0.05, freq: 1.1, wave: 7, glow: 0, roughness: 0.38, metalness: 0.05 },
  magnapinna: { build: magnapinna, hangs: true, view: { tilt: -Math.PI / 2, distance: 1.7 }, skin: 'chroma', grain: 220, gait: 'squid', amp: 0.035, freq: 0.7, wave: 5, glow: 0, roughness: 0.4, metalness: 0 },
  crossota: { build: crossota, view: { tilt: -Math.PI / 2.4 }, gait: 'jelly', amp: 0.16, freq: 1.5, wave: 6, glow: 0.35, roughness: 0.25, metalness: 0, opacity: 0.5 },
  benthodytes: { build: benthodytes, skin: 'warts', grain: 34, gait: 'crawl', amp: 0.012, freq: 0.9, wave: 7, glow: 0, roughness: 0.35, metalness: 0 },
  swirei: { build: swirei, skin: 'jelly', grain: 11, gill: 0.25, gait: 'fish', amp: 0.12, freq: 4.2, wave: 6.5, glow: 0, roughness: 0.32, metalness: 0, translucent: true },
  hirondellea: { build: hirondellea, skin: 'shell', grain: 26, gait: 'legs', amp: 0.07, freq: 22, wave: 9, glow: 0, roughness: 0.35, metalness: 0 },
  elpidiidae: { build: elpidiidae, skin: 'warts', grain: 20, gait: 'crawl', amp: 0.014, freq: 0.8, wave: 6, glow: 0, roughness: 0.4, metalness: 0, translucent: true },
};
