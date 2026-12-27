/**
 * Modelos físicos simplificados. Funciones puras, sin dependencias gráficas (ver docs/FISICA.md).
 * Unidades: profundidad en m, presión en dbar (1 dbar = 0,1 bar), temperatura en °C.
 */
import { place } from '../expeditions/active.js';

const ATM_PER_DBAR = 1 / 10.1325;

/** Profundidad a partir de presión. UNESCO 1983 (Fofonoff y Millard), océano estándar T=0, S=35. */
export function depthFromPressure(p, lat = place.relief.origin.lat) {
  const s2 = Math.sin((lat * Math.PI) / 180) ** 2;
  const g = 9.780318 * (1 + (5.2788e-3 + 2.36e-5 * s2) * s2) + 1.092e-6 * p;
  return ((((-1.82e-15 * p + 2.279e-10) * p - 2.2512e-5) * p + 9.72659) * p) / g;
}

/** Presión hidrostática (dbar, sin la atmósfera) a una profundidad. Inversión por Newton. */
export function pressureAtDepth(depth, lat = place.relief.origin.lat) {
  if (depth <= 0) return 0;
  let p = depth * 1.01;
  for (let i = 0; i < 4; i++) {
    const slope = (depthFromPressure(p + 1, lat) - depthFromPressure(p - 1, lat)) / 2;
    p -= (depthFromPressure(p, lat) - depth) / slope;
  }
  return p;
}

/** Presión absoluta en atmósferas, incluida la del aire. */
export const absoluteAtm = (depth) => 1 + pressureAtDepth(depth) * ATM_PER_DBAR;
export const absoluteBar = (depth) => 1.01325 + pressureAtDepth(depth) / 10;
/** Regla escolar: 1 atm cada 10 m. Se muestra como contraste en el modo científico. */
export const ruleOfThumbAtm = (depth) => 1 + depth / 10;

const interpolate = (table, key, depth) => {
  if (depth <= table[0].d) return table[0][key];
  for (let i = 1; i < table.length; i++) {
    if (depth <= table[i].d) {
      const a = table[i - 1];
      const b = table[i];
      return a[key] + ((b[key] - a[key]) * (depth - a.d)) / (b.d - a.d);
    }
  }
  return table.at(-1)[key];
};
/** Temperatura in situ y salinidad, interpoladas en el perfil del lugar. */
export const temperatureAt = (depth) => interpolate(place.water.temperature, 't', depth);

export const salinityAt = (depth) => interpolate(place.water.salinity, 's', depth);

/** Velocidad del sonido (m/s). Leroy, Robinson y Goldsmith (2008), válida hasta 12 000 m. */
export function soundSpeed(depth, T = temperatureAt(depth), S = salinityAt(depth), lat = place.relief.origin.lat) {
  const Z = depth;
  return 1402.5 + 5 * T - 5.44e-2 * T ** 2 + 2.1e-4 * T ** 3 + 1.33 * S - 1.23e-2 * S * T + 8.7e-5 * S * T ** 2
    + 1.56e-2 * Z + 2.55e-7 * Z ** 2 - 7.3e-12 * Z ** 3 + 1.2e-6 * Z * (lat - 45) - 9.5e-13 * T * Z ** 3 + 3e-7 * T ** 2 * Z + 1.43e-5 * S * Z;
}

/** Densidad (kg/m³) deducida del gradiente de presión del modelo UNESCO. */
export function densityAt(depth) {
  const d = Math.max(depth, 1);
  const p = pressureAtDepth(d);
  const g = 9.7818 + 1.092e-6 * p * 2;
  return ((pressureAtDepth(d + 1) - pressureAtDepth(d - 1)) / 2) * 1e4 / g;
}

/** Fracción de luz respecto a la superficie. Beer-Lambert con la atenuación propia de cada lugar. */
export const lightFraction = (depth) => Math.exp(-place.water.lightK * Math.max(0, depth));
