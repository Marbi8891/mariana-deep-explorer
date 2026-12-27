/**
 * Relieve simulado: corte idealizado de la fosa. -z es el norte.
 *   sur (z > 2650)  llanura abisal de la placa del Pacífico
 *   z 2650 → 190    ladera exterior con escalones de falla
 *   |z| < 190       fondo del Abismo Challenger
 *   z -190 → -2300  ladera interior, más abrupta, hasta el antearco
 * Vertical 1:1. Horizontal comprimida HORIZONTAL_SCALE veces: las laderas reales son mucho más tendidas.
 */
import { fbm, noise2 } from './noise.js';
import { CHALLENGER, MAX_DEPTH } from '../scientific-data/zones.js';

export const HORIZONTAL_SCALE = 15;
export const BOUNDS = { minX: -1900, maxX: 1900, minZ: -3300, maxZ: 4500 };
export const START = { x: 0, z: 3200 };

const OUTER = [[0, 10928], [190, 10900], [420, 10250], [760, 9350], [1150, 8580], [1500, 7850], [1900, 7050], [2300, 6260], [2650, 5690], [3100, 5575], [4600, 5560]];
const INNER = [[0, 10928], [190, 10895], [380, 10100], [700, 8950], [1100, 7500], [1500, 6150], [1900, 4950], [2300, 4150], [2800, 3850], [3400, 3700]];

function profile(table, d) {
  let i = 1;
  while (i < table.length - 1 && d > table[i][0]) i++;
  const [x0, y0] = table[i - 1];
  const [x1, y1] = table[i];
  let t = Math.min(1, Math.max(0, (d - x0) / (x1 - x0)));
  if (i === 1 || y0 < 5700) t = t * t * (3 - 2 * t);
  return y0 + (y1 - y0) * t;
}
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const cone = (x, z, cx, cz, radius, height) => {
  const r = Math.hypot(x - cx, z - cz) / radius;
  return r >= 1 ? 0 : height * (1 - r) ** 1.35;
};

/** Profundidad del fondo (m, positiva) en un punto del simulador. */
export function seafloorDepth(x, z) {
  const bend = 90 * Math.sin(x * 0.0016) * smooth(150, 700, Math.abs(z));
  const zz = z + bend + fbm(x * 0.0045, z * 0.0045, 2) * 130 * smooth(190, 600, Math.abs(z));
  const d = Math.abs(zz);
  const table = zz >= 0 ? OUTER : INNER;
  let h = profile(table, d);
  const slope = smooth(190, 420, d) * (1 - smooth(2350, 2800, d));

  // Escalones de falla: se aplana y se abrupta la ladera a intervalos irregulares.
  if (slope > 0) {
    const step = 118 + 34 * noise2(x * 0.003, 7.7);
    const k = h / step;
    const f = k - Math.floor(k);
    const sharp = smooth(0.32, 0.72, f);
    h += (sharp - f) * step * 0.72 * slope;
    // Espolones y barrancos perpendiculares al eje
    h += fbm(x * 0.013, z * 0.004 + 40, 3) * 62 * slope;
  }
  const flat = 1 - slope;
  h += fbm(x * 0.03, z * 0.03, 4) * (2.4 * flat + 15 * slope);
  h += noise2(x * 0.21, z * 0.21) * (0.22 * flat + 1.5 * slope);
  h -= cone(x, z, -900, 3640, 640, 2560 + 90 * noise2(x * 0.02, z * 0.02)); // monte submarino
  h -= cone(x, z, 380, -2860, 430, 520); // volcán de lodo
  // El punto más profundo del modelo coincide con el dato publicado.
  const r = Math.hypot(x, z);
  if (r < 160) h += (MAX_DEPTH - h) * smooth(160, 25, r);
  return Math.min(h, MAX_DEPTH);
}

/** Coordenadas aproximadas: proyección plana centrada en el Abismo Challenger. */
export function toGeographic(x, z) {
  const k = HORIZONTAL_SCALE / 111320;
  return { lat: CHALLENGER.lat - z * k, lon: CHALLENGER.lon + (x * k) / Math.cos((CHALLENGER.lat * Math.PI) / 180) };
}
