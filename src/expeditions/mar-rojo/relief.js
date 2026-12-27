/**
 * Relieve simulado del margen saudí del golfo de Áqaba, a escala real. +x es el este, hacia la costa.
 * Solo están medidos cuatro rasgos (Purkis et al., 2022): el lago principal, a 1 770 m, está a 2 km de la costa, mide
 * 260 × 70 m (10 000 m²) con el eje mayor paralelo a ella, tiene unos 6 m en el centro y queda al pie de un talud de más
 * de 35°. El borde de la plataforma, entre 90 y 110 m, es de otro estudio de la misma costa. Lo demás es recreación.
 */
import { fbm, noise2 } from '../../physics/noise.js';

export const BRINE = 1770; // m, interfaz entre el agua y la salmuera
export const scale = 1;
export const origin = { lat: 28 + 47.31587 / 60, lon: 34 + 47.70937 / 60 }; // punto donde se midió el lago, en x = 0, z = 0
export const bounds = { minX: -700, maxX: 1938, minZ: -1300, maxZ: 1300 };
export const start = { x: 1790, z: 0, yaw: -Math.PI / 2 };

const COAST = 2000; // m del lago a la orilla
/** [distancia a la orilla, profundidad] */
const PROFILE = [[0, 0], [22, 1], [48, 2.2], [58, 9], [76, 21], [112, 36], [160, 58], [215, 86], [250, 104], [300, 152], [420, 268], [620, 440], [900, 700], [1200, 975], [1500, 1262], [1750, 1512], [1900, 1668], [1952, 1755], [1966, 1768.4], [2400, 1768.9], [2800, 1768.9]];

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function profile(d) {
  let i = 1;
  while (i < PROFILE.length - 1 && d > PROFILE[i][0]) i++;
  const [x0, y0] = PROFILE[i - 1];
  const [x1, y1] = PROFILE[i];
  return y0 + (y1 - y0) * Math.min(1, Math.max(0, (d - x0) / (x1 - x0)));
}

/** Lago principal: una lente curvada de 260 m. Los otros tres miden menos de 10 m². */
const HALF = 130;
const WIDTH = 24.5;
const BEND = 11;
export const POOLS = [[-52, 34], [-47, 48], [-58, -72]]; // x, z
const POOL_RADIUS = 1.6;
const bendAt = (z) => BEND * Math.sin(z * 0.026);

/** Distancia con signo a la orilla del lago principal: negativa dentro. */
export function shore(x, z) {
  const t = Math.min(1, Math.abs(z) / HALF);
  const across = Math.abs(x - bendAt(Math.max(-HALF, Math.min(HALF, z)))) - WIDTH * Math.sqrt(1 - t * t);
  return Math.abs(z) <= HALF ? across : Math.hypot(Math.abs(z) - HALF, x - bendAt(Math.sign(z) * HALF));
}
const small = (x, z) => Math.min(...POOLS.map(([a, b]) => Math.hypot(x - a, z - b))) - POOL_RADIUS;

/** Cota de la salmuera donde la hay; infinito fuera de los lagos. */
export const lake = (x, z) => (shore(x, z) < 0 || small(x, z) < 0 ? BRINE : Infinity);

/** Tierra firme: playa, llano aluvial y sierras de granito. Altura en metros a `u` metros de la orilla. */
function land(u, z) {
  const ridge = 1 - Math.abs(fbm(u * 0.0011 + 5, z * 0.0009, 5));
  return Math.min(u * 0.05, 3) + smooth(120, 900, u) * 45 + smooth(500, 1900, u) * (90 + 620 * ridge ** 3);
}

/** Profundidad del suelo (m); negativa en tierra. */
export function ground(x, z) {
  const d = COAST - x + 14 * noise2(z * 0.011, 3.1) * smooth(140, 60, COAST - x);
  if (d < 0) return -land(-d, z);
  let h = profile(d);
  const reef = smooth(52, 66, d) * smooth(150, 90, d);
  const slope = smooth(240, 340, d) * smooth(1968, 1890, d);
  // Espolones y canales del arrecife, perpendiculares a la costa
  h += reef * (3.4 * Math.sin(z * 0.23 + 2 * noise2(z * 0.03, 1)) + 2.2 * noise2(x * 0.16, z * 0.16));
  // Barrancos y resaltes del talud
  h += slope * (fbm(x * 0.004 + 30, z * 0.012, 3) * 46 + fbm(x * 0.028, z * 0.028, 4) * 11 + noise2(x * 0.2, z * 0.2) * 1.2);
  h += (1 - slope) * noise2(x * 0.12, z * 0.12) * 0.25 * smooth(60, 120, d);
  if (d < 1700) return h;
  // Al pie, el fondo baja con suavidad hasta la orilla y se hunde dentro del lago
  const s = Math.min(shore(x, z), small(x, z) * 1.6);
  h = Math.min(h, BRINE - 0.15);
  if (s < 0) return BRINE + (shore(x, z) < 0 ? 6 * smooth(0, WIDTH, -s) : 0.8 * smooth(0, 1.6, -s));
  return h + (BRINE - h) * smooth(7, 0, s) * smooth(1880, 1950, d);
}
