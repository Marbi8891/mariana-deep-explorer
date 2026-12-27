import { loft, fin, tentacle, ball, paint } from '../assets/loft.js';
import { merge, tail, mix, eyes, pectorals } from './parts.js';

/** Fauna del mar Rojo. Mismas reglas que en models.js: longitud unidad, cabeza hacia +Z. */
const band = (v, at, half) => Math.max(0, 1 - Math.abs(v - at) / half);

function squamipinnis(hi) {
  const f = tail(1.6);
  const parts = [paint(loft([[0.42, -0.01, 0.02, 0.018], [0.36, 0, 0.075, 0.042], [0.2, 0.005, 0.135, 0.062], [0, 0, 0.13, 0.055], [-0.18, 0, 0.082, 0.032], [-0.28, 0, 0.048, 0.018]], hi ? 24 : 8, hi ? 18 : 7),
    (x, y, z) => mix(mix(0xffb25e, 0xf0701c, (y + 0.1) / 0.18), 0xa06ad0, band(y - 0.16 * (z - 0.36), 0, 0.02) * (z > 0.12 ? 0.9 : 0)), f)];
  const flame = 0xf58a2c;
  parts.push(paint(fin([[0.2, 0.12], [0.16, 0.24], [0.1, 0.19], [-0.02, 0.2], [-0.16, 0.19], [-0.2, 0.08]], 6), flame, f));
  parts.push(paint(fin([[-0.02, -0.11], [-0.1, -0.2], [-0.2, -0.17], [-0.2, -0.07]], 5), flame, f), paint(fin([[0.16, -0.12], [0.06, -0.25], [0.06, -0.12]], 3), flame, f));
  parts.push(paint(fin([[-0.27, 0.02], [-0.42, 0.13], [-0.6, 0.19], [-0.42, 0.03], [-0.38, 0], [-0.42, -0.03], [-0.6, -0.19], [-0.42, -0.13], [-0.27, -0.02]], 6), flame, f)); // cola en lira
  pectorals(parts, 0.05, -0.02, 0.2, 0.16, 0xffc98a, f);
  eyes(parts, 0.036, 0.03, 0.31, 0.022, 0x8f6fd6, hi, f);
  return merge(parts);
}

function bicinctus(hi) {
  const f = tail(1.6);
  const skin = (x, y, z) => {
    const white = Math.max(band(z + y * 0.12, 0.2, 0.062), band(z - y * 0.1, -0.05, 0.045));
    const edge = Math.max(band(z + y * 0.12, 0.2, 0.082), band(z - y * 0.1, -0.05, 0.062));
    const base = mix(0xffa01c, 0x5a2c12, (y - 0.02) / 0.16);
    return mix(mix(base, 0x120d0c, edge * 5), 0xf4f8ff, (white - 0.12) * 7);
  };
  const parts = [paint(loft([[0.42, -0.01, 0.03, 0.028], [0.35, 0, 0.11, 0.062], [0.18, 0.005, 0.18, 0.082], [0, 0, 0.18, 0.074], [-0.18, 0, 0.12, 0.045], [-0.3, 0, 0.065, 0.022]], hi ? 110 : 24, hi ? 30 : 9), skin, f)];
  const orange = 0xffa62a;
  parts.push(paint(fin([[0.18, 0.17], [0.12, 0.27], [-0.02, 0.22], [-0.14, 0.27], [-0.24, 0.2], [-0.22, 0.09]], 6), 0x7a3c14, f), paint(fin([[-0.02, -0.17], [-0.1, -0.27], [-0.22, -0.21], [-0.22, -0.09]], 5), orange, f), paint(fin([[0.16, -0.16], [0.08, -0.3], [0.04, -0.17]], 3), orange, f));
  parts.push(paint(fin([[-0.28, 0.05], [-0.4, 0.15], [-0.52, 0.13], [-0.54, 0], [-0.52, -0.13], [-0.4, -0.15], [-0.28, -0.05]], 6), orange, f));
  pectorals(parts, 0.07, -0.03, 0.18, 0.19, orange, f);
  eyes(parts, 0.052, 0.045, 0.32, 0.026, 0xd8a03a, hi, f);
  return merge(parts);
}

function miles(hi) {
  const f = tail(1.6);
  const stripes = (x, y, z) => mix(0x5a1f16, 0xe9d3bd, 0.5 + 0.5 * Math.sin(z * 74 + Math.sin(y * 26) * 1.3) + 0.12);
  const parts = [paint(loft([[0.42, -0.01, 0.03, 0.034], [0.36, 0.01, 0.085, 0.07], [0.2, 0.01, 0.13, 0.085], [0, 0, 0.115, 0.066], [-0.2, 0, 0.06, 0.03], [-0.3, 0, 0.036, 0.016]], hi ? 80 : 18, hi ? 20 : 8), stripes, f)];
  const ray = (x, y, z) => mix(0x6a2418, 0xf2e2cf, 0.5 + 0.5 * Math.sin(Math.hypot(x, y, z) * 70));
  // Trece espinas dorsales sueltas
  const spines = hi ? 13 : 7;
  for (let i = 0; i < spines; i++) { const t = i / (spines - 1); const z = 0.24 - t * 0.36; const len = 0.27 * (0.7 + 0.5 * Math.sin(Math.PI * (0.2 + t * 0.7))); parts.push(paint(tentacle([[0, 0.1, z], [0, 0.1 + len * 0.6, z - len * 0.25], [0, 0.1 + len, z - len * 0.55]], 0.007, 0.0018, hi ? 9 : 4, 4), ray, (x, y) => Math.max(0, y - 0.12) * 0.8)); }
  // Pectorales en abanico: radios largos y libres con una membrana en la base
  const rays = hi ? 11 : 6;
  for (const s of [-1, 1]) {
    for (let i = 0; i < rays; i++) {
      const a = -0.95 + (i / (rays - 1)) * 1.9;
      const len = 0.4 - 0.09 * Math.abs(a);
      const y = Math.sin(a) * len;
      parts.push(paint(tentacle([[s * 0.075, -0.02, 0.2], [s * (0.075 + len * 0.5), -0.02 + y * 0.55, 0.13], [s * (0.075 + len * 0.86), -0.02 + y, 0.02]], 0.0075, 0.0022, hi ? 10 : 5, 4), ray, (x) => Math.abs(x) * 0.7));
    }
    parts.push(paint(fin([[0.22, 0], [0.18, 0.2], [0.02, 0.24], [-0.02, 0.05]], 6).rotateZ(-s * 1.35).translate(s * 0.075, -0.03, 0), ray, (x) => Math.abs(x) * 0.7));
  }
  parts.push(paint(fin([[-0.12, 0.07], [-0.2, 0.2], [-0.3, 0.18], [-0.28, 0.03]], 5), 0xcbb39c, f), paint(fin([[-0.1, -0.08], [-0.2, -0.2], [-0.3, -0.16], [-0.28, -0.03]], 5), 0xcbb39c, f), paint(fin([[-0.29, 0.03], [-0.42, 0.12], [-0.54, 0.1], [-0.56, 0], [-0.54, -0.1], [-0.42, -0.12], [-0.29, -0.03]], 6), 0xd6c2ad, f));
  for (const s of [-1, 1]) parts.push(paint(tentacle([[s * 0.04, 0.07, 0.34], [s * 0.06, 0.15, 0.36], [s * 0.05, 0.19, 0.33]], 0.006, 0.002, 6, 4), 0x7a2c1c, 0.1)); // tentáculos sobre los ojos
  eyes(parts, 0.055, 0.05, 0.33, 0.022, 0xb4452e, hi, f);
  return merge(parts);
}

/** La joroba de la frente sale de las secciones: el perfil sube de golpe por delante del ojo. */
function undulatus(hi) {
  const f = tail(1.9);
  const skin = (x, y, z) => {
    const maze = 0.5 + 0.5 * Math.sin(y * 95 + 3 * Math.sin(z * 34)) * Math.sin(z * 70 + 2 * Math.sin(y * 40));
    const body = mix(0x1f6f74, 0x6fae8c, maze * 0.75 + (0.1 - y) * 0.6);
    return z > 0.24 ? mix(body, 0x3a9aa0, 0.5 + 0.4 * Math.sin(z * 120 + y * 90)) : mix(body, 0x113f52, 0.35 * (0.5 + 0.5 * Math.sin(z * 105)));
  };
  const parts = [paint(loft([[0.47, -0.05, 0.03, 0.028], [0.42, -0.03, 0.085, 0.052], [0.37, 0.022, 0.158, 0.07], [0.3, 0.036, 0.186, 0.08], [0.2, 0.014, 0.178, 0.082], [0, 0, 0.178, 0.076], [-0.2, 0, 0.118, 0.046], [-0.32, 0, 0.07, 0.024], [-0.37, 0, 0.064, 0.018]], hi ? 46 : 14, hi ? 26 : 9), skin, f)];
  for (const y of [-0.052, -0.078]) parts.push(paint(ball(0, y, 0.462, 0.024, hi ? 12 : 6, 0.55, 1).scale(1.15, 1, 1), 0x9fc8b4, f)); // labios
  parts.push(paint(fin([[0.14, 0.19], [0.06, 0.225], [-0.18, 0.2], [-0.33, 0.25], [-0.31, 0.08]], 6), 0x2f7f84, f), paint(fin([[-0.06, -0.17], [-0.18, -0.21], [-0.33, -0.24], [-0.31, -0.08]], 5), 0x2f7f84, f), paint(fin([[0.16, -0.16], [0.05, -0.27], [0.04, -0.17]], 3), 0x2f7f84, f));
  parts.push(paint(fin([[-0.35, 0.065], [-0.45, 0.12], [-0.53, 0.09], [-0.55, 0], [-0.53, -0.09], [-0.45, -0.12], [-0.35, -0.065]], 6), 0x357f7c, f));
  pectorals(parts, 0.075, -0.03, 0.2, 0.18, 0x7fae7a, f);
  eyes(parts, 0.068, 0.036, 0.36, 0.0135, 0xd9a13c, hi, f);
  return merge(parts);
}

/** Colonia arborescente con los pólipos abiertos en las puntas. */
function minuscula(hi) {
  const parts = [paint(ball(0, 0.02, 0, 0.17, hi ? 14 : 7, 0.45), 0x4d3527, 0)];
  const stems = hi ? 15 : 8;
  for (let i = 0; i < stems; i++) {
    const a = i * 2.399;
    const r = Math.sqrt((i + 0.4) / stems) * 0.42;
    const h = 0.42 + 0.2 * Math.abs(Math.sin(i * 5.3));
    const tip = [Math.cos(a) * r, h, Math.sin(a) * r];
    parts.push(paint(tentacle([[Math.cos(a) * r * 0.2, 0.02, Math.sin(a) * r * 0.2], [Math.cos(a) * r * 0.65, h * 0.5, Math.sin(a) * r * 0.65], tip], 0.036, 0.026, hi ? 9 : 4, hi ? 8 : 5), (x, y) => mix(0x7a4a30, 0xff7a1e, (y - 0.12) / 0.35), 0));
    for (let k = 0; k < (hi ? 3 : 1); k++) {
      const b = a + k * 2.1;
      const at = k ? [tip[0] * 0.8 + Math.cos(b) * 0.07, tip[1] * (0.55 + 0.14 * k), tip[2] * 0.8 + Math.sin(b) * 0.07] : tip;
      parts.push(paint(ball(at[0], at[1], at[2], 0.042, hi ? 10 : 6, 0.8), 0xff8c22, 0));
      if (hi) for (let t = 0; t < 9; t++) { const c = (t / 9) * Math.PI * 2; parts.push(paint(tentacle([[at[0] + Math.cos(c) * 0.03, at[1] + 0.02, at[2] + Math.sin(c) * 0.03], [at[0] + Math.cos(c) * 0.062, at[1] + 0.055, at[2] + Math.sin(c) * 0.062], [at[0] + Math.cos(c) * 0.08, at[1] + 0.066, at[2] + Math.sin(c) * 0.08]], 0.008, 0.003, 3, 4), 0xffb14a, 0)); }
    }
  }
  return merge(parts);
}

function oualaniensis(hi) {
  const skin = (x, y, z) => mix(mix(0xd8c0c6, 0x7a2f4e, (y + 0.03) / 0.07), 0x4a1530, Math.max(0, Math.sin(z * 60 + x * 40) * 0.3) * (y > 0 ? 1 : 0));
  const parts = [paint(loft([[-0.5, 0, 0.004, 0.004], [-0.42, 0, 0.034, 0.034], [-0.28, 0, 0.062, 0.062], [-0.08, 0, 0.072, 0.072], [0.05, 0, 0.068, 0.068], [0.07, 0, 0.05, 0.05]], hi ? 28 : 9, hi ? 24 : 8), skin, 0),
    paint(loft([[0.05, 0, 0.044, 0.046], [0.1, 0, 0.05, 0.056], [0.16, 0, 0.044, 0.046], [0.19, 0, 0.032, 0.032]], hi ? 12 : 5, hi ? 20 : 8), skin, 0)];
  // Aletas cortas y anchas: juntas dibujan una punta de flecha
  for (const s of [-1, 1]) parts.push(paint(fin([[-0.5, 0], [-0.36, 0.2], [-0.27, 0.16], [-0.24, 0.05]], 6).rotateZ(-s * Math.PI / 2), 0x8d3f5e, (x) => Math.abs(x) * 2.4));
  parts.push(paint(ball(0, 0.064, -0.02, 0.026, 12, 0.35, 2), 0xf6e58a, 0, 1.6)); // órgano luminoso dorsal
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    parts.push(paint(tentacle([[c * 0.024, s * 0.024, 0.17], [c * 0.042, s * 0.042, 0.27], [c * 0.036, s * 0.036, 0.36], [c * 0.016, s * 0.016, 0.42]], 0.015, 0.002, hi ? 18 : 7, hi ? 8 : 4), (x, y, z) => mix(0x843a56, 0xd9b3bd, (z - 0.17) / 0.28), (x, y, z) => Math.max(0, (z - 0.18) * 3)));
  }
  for (const s of [-1, 1]) parts.push(paint(tentacle([[s * 0.02, -0.01, 0.17], [s * 0.036, -0.03, 0.3], [s * 0.03, -0.034, 0.42], [s * 0.04, -0.02, 0.5]], 0.008, 0.004, hi ? 24 : 9, hi ? 7 : 4, 1.4), 0xc98fa0, (x, y, z) => Math.max(0, (z - 0.17) * 3)));
  eyes(parts, 0.046, 0.004, 0.115, 0.02, 0xcfd6c2, hi, 0);
  return merge(parts);
}

function omanensis(hi) {
  const f = (x, y, z) => Math.max(0, 0.42 - z) ** 1.5;
  const skin = (x, y) => mix(0xb9b3aa, 0x5d564f, (y + 0.02) / 0.06);
  const parts = [paint(loft([[0.5, 0.004, 0.008, 0.014], [0.46, 0.004, 0.026, 0.042], [0.38, 0.002, 0.044, 0.056], [0.24, 0, 0.056, 0.055], [0.08, 0, 0.055, 0.048], [-0.12, 0, 0.038, 0.03], [-0.3, 0.004, 0.02, 0.014], [-0.44, 0.022, 0.01, 0.006], [-0.5, 0.04, 0.003, 0.003]], hi ? 40 : 12, hi ? 22 : 8), skin, f)];
  const c = 0x6a625a;
  parts.push(paint(fin([[0.25, 0.05], [0.16, 0.135], [0.13, 0.125], [0.12, 0.05]], 4), c, f), paint(fin([[-0.12, 0.034], [-0.19, 0.095], [-0.22, 0.088], [-0.22, 0.024]], 4), c, f), paint(fin([[-0.17, -0.03], [-0.22, -0.07], [-0.25, -0.064], [-0.25, -0.02]], 4), c, f));
  parts.push(paint(fin([[-0.32, 0.01], [-0.44, 0.075], [-0.54, 0.12], [-0.53, 0.07], [-0.45, 0.01], [-0.42, -0.04], [-0.37, -0.02]], 5), c, f)); // cola asimétrica
  for (const s of [-1, 1]) {
    parts.push(paint(fin([[0.25, 0], [0.13, 0.17], [0.1, 0.15], [0.13, 0]], 4).rotateZ(-s * (Math.PI / 2 + 0.25)).translate(s * 0.04, -0.03, 0), c, f));
    parts.push(paint(fin([[-0.03, 0], [-0.09, 0.07], [-0.11, 0.06], [-0.1, 0]], 3).rotateZ(-s * (Math.PI / 2 + 0.4)).translate(s * 0.02, -0.032, 0), c, f));
    // Cinco hendiduras branquiales largas
    if (hi) for (let i = 0; i < 5; i++) parts.push(paint(tentacle([[s * 0.05, 0.022, 0.335 - i * 0.021], [s * 0.0572, 0, 0.332 - i * 0.021], [s * 0.05, -0.026, 0.335 - i * 0.021]], 0.0022, 0.0018, 4, 4), 0x2a2522, f));
  }
  eyes(parts, 0.044, 0.02, 0.425, 0.0135, 0x8fe0b8, hi, f);
  return merge(parts);
}

function plesionika(hi) {
  const leg = (x, y) => Math.max(0, -y - 0.03) * 3;
  const red = (x, y) => mix(0xd8503a, 0xf2a38c, (y + 0.05) / 0.12);
  const parts = [paint(loft([[0.32, 0.03, 0.01, 0.01], [0.27, 0.02, 0.048, 0.036], [0.12, 0.01, 0.066, 0.048], [0, 0.012, 0.056, 0.042]], hi ? 12 : 5, hi ? 14 : 6), red, 0)];
  // Abdomen articulado y curvado, con abanico caudal
  for (let i = 0; i < 6; i++) { const t = i / 5; const a = t * 1.15; parts.push(paint(ball(0, 0, 0, 0.055 * (1 - 0.5 * t), hi ? 12 : 6, 1.05, 0.95).scale(0.75, 1, 1).translate(0, 0.012 - 0.1 * t * t + 0.03 * Math.sin(t * 3), -0.03 - 0.3 * Math.sin(a)), red, 0)); }
  for (const s of [-1, 0, 1]) parts.push(paint(fin([[-0.31, 0], [-0.36, 0.03], [-0.44, 0.022], [-0.44, -0.012], [-0.36, -0.018]], 3).rotateZ(Math.PI / 2).rotateY(s * 0.4).translate(s * -0.12, -0.1, 0), 0xe8765c, 0));
  parts.push(paint(tentacle([[0, 0.05, 0.27], [0, 0.066, 0.4], [0, 0.1, 0.52]], 0.007, 0.001, 8, 4), 0xc23c2a, 0)); // rostro
  for (const s of [-1, 1]) {
    for (let k = 0; k < 2; k++) parts.push(paint(tentacle([[s * 0.015, 0.03, 0.3], [s * (0.1 + k * 0.1), 0.12 + k * 0.05, 0.5], [s * (0.24 + k * 0.2), 0.02, 0.35 - k * 0.2], [s * (0.3 + k * 0.22), -0.06, -0.2 - k * 0.35]], 0.0034, 0.0008, hi ? 22 : 8, 4), 0xf4c8b8, 0.12));
    for (let i = 0; i < 5; i++) { const z = 0.2 - i * 0.045; const out = 0.13 + 0.025 * Math.sin(i * 2); parts.push(paint(tentacle([[s * 0.03, -0.03, z], [s * out, -0.06, z + 0.05 - i * 0.03], [s * (out + 0.02), -0.24, z + 0.02 - i * 0.04]], 0.0062, 0.0018, hi ? 9 : 4, 4), 0xe58a72, leg)); }
    for (let i = 0; i < 4; i++) parts.push(paint(fin([[-0.03 - i * 0.055, -0.03], [-0.05 - i * 0.055, -0.095], [-0.075 - i * 0.055, -0.035]], 2).translate(s * 0.02, 0, 0), 0xf0a08a, leg));
    parts.push(paint(ball(s * 0.034, 0.045, 0.285, 0.018, hi ? 10 : 6), 0x140c0a, 0));
  }
  return merge(parts);
}

function anguila(hi) {
  const f = (x, y, z) => Math.max(0, 0.45 - z) * 1.1;
  const skin = (x, y) => mix(0xb7a79a, 0x5c4b42, (y + 0.02) / 0.05);
  const parts = [paint(loft([[0.5, -0.004, 0.008, 0.008], [0.47, 0, 0.022, 0.018], [0.41, 0, 0.032, 0.026], [0.25, 0, 0.034, 0.029], [0, 0, 0.032, 0.026], [-0.28, 0, 0.022, 0.015], [-0.46, 0, 0.009, 0.004], [-0.5, 0, 0.003, 0.002]], hi ? 56 : 18, hi ? 16 : 7), skin, f)];
  parts.push(paint(fin([[0.3, 0.032], [0.24, 0.056], [-0.2, 0.05], [-0.5, 0.012], [-0.3, 0.018]], 7), 0x8a776b, f), paint(fin([[0.08, -0.03], [0.02, -0.05], [-0.3, -0.04], [-0.5, -0.01], [-0.2, -0.022]], 7), 0x8a776b, f));
  pectorals(parts, 0.022, -0.004, 0.34, 0.075, 0x8a776b, f, 0.8);
  eyes(parts, 0.0155, 0.011, 0.45, 0.008, 0xb9c4a6, hi, f);
  return merge(parts);
}

/** Pez plano: ancho y casi sin grosor, con los dos ojos arriba. */
function lenguado(hi) {
  const f = (x, y, z) => 0.25 + Math.max(0, 0.5 - z) * 0.9;
  const skin = (x, y, z) => (y < -0.002 ? 0xd9d0c4 : mix(0x6b4f3c, 0xa98a6c, 0.5 + 0.5 * Math.sin(z * 58 + Math.sin(x * 60) * 2)));
  const parts = [paint(loft([[0.5, 0, 0.004, 0.01], [0.45, 0, 0.014, 0.07], [0.34, 0, 0.021, 0.118], [0.12, 0, 0.022, 0.128], [-0.15, 0, 0.017, 0.098], [-0.38, 0, 0.009, 0.042], [-0.5, 0, 0.002, 0.004]], hi ? 32 : 11, hi ? 18 : 8), skin, f)];
  for (const s of [-1, 1]) parts.push(paint(fin([[0.45, 0.06], [0.3, 0.15], [0, 0.16], [-0.3, 0.095], [-0.52, 0.004], [-0.3, 0.05], [0.1, 0.1]], 8).rotateZ(-s * Math.PI / 2), 0x7b6250, f));
  for (const [x, z] of [[-0.02, 0.4], [0.022, 0.382]]) { parts.push(paint(ball(x, 0.022, z, 0.012, hi ? 10 : 6), 0xc7b48c, f)); parts.push(paint(ball(x, 0.029, z, 0.0085, hi ? 8 : 5), 0x050505, f)); }
  return merge(parts);
}

export const RED_SEA = {
  squamipinnis: { build: squamipinnis, skin: 'scales', grain: 46, gill: 0.2, gait: 'fish', amp: 0.07, freq: 10, wave: 6, glow: 0, roughness: 0.45, metalness: 0 },
  bicinctus: { build: bicinctus, skin: 'scales', grain: 34, gill: 0.16, gait: 'fish', amp: 0.08, freq: 9, wave: 5, glow: 0, roughness: 0.45, metalness: 0 },
  miles: { build: miles, skin: 'scales', grain: 40, gill: 0.2, gait: 'fish', amp: 0.05, freq: 2.4, wave: 5, glow: 0, roughness: 0.5, metalness: 0 },
  undulatus: { build: undulatus, skin: 'scales', grain: 26, gill: 0.19, gait: 'fish', amp: 0.07, freq: 2.2, wave: 4.5, glow: 0, roughness: 0.42, metalness: 0.05 },
  minuscula: { build: minuscula, skin: 'warts', grain: 30, gait: 'still', amp: 0, freq: 0, wave: 0, glow: 0, roughness: 0.6, metalness: 0 },
  oualaniensis: { build: oualaniensis, view: { yaw: 1.2 }, skin: 'chroma', grain: 120, gait: 'squid', amp: 0.045, freq: 1.6, wave: 7, glow: 1.4, roughness: 0.34, metalness: 0.05 },
  omanensis: { build: omanensis, skin: 'velvet', grain: 60, gait: 'fish', amp: 0.13, freq: 3.4, wave: 6, glow: 0, roughness: 0.55, metalness: 0 },
  plesionika: { build: plesionika, skin: 'shell', grain: 26, gait: 'legs', amp: 0.05, freq: 12, wave: 9, glow: 0, roughness: 0.32, metalness: 0 },
  anguila: { build: anguila, skin: 'jelly', grain: 11, gill: 0.36, gait: 'fish', amp: 0.1, freq: 3.2, wave: 9, glow: 0, roughness: 0.35, metalness: 0 },
  lenguado: { build: lenguado, skin: 'scales', grain: 60, gait: 'ripple', amp: 0.05, freq: 6, wave: 9, glow: 0, roughness: 0.6, metalness: 0 },
};
