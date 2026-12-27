/** Relieve de la expedición en curso. Las formas concretas están en src/expeditions/<lugar>/relief.js. */
import { place } from '../expeditions/active.js';

/**
 * Profundidad (m, positiva) de la primera superficie que detiene al sumergible: el fondo o, si la hay encima, la
 * interfaz de un lago de salmuera, tan densa que los vehículos se apoyan en ella.
 */
export const seafloorDepth = (x, z) => (place.relief.lake ? Math.min(place.relief.ground(x, z), place.relief.lake(x, z)) : place.relief.ground(x, z));

/** Coordenadas aproximadas: proyección plana centrada en el origen del relieve. */
export function toGeographic(x, z) {
  const { origin, scale } = place.relief;
  const k = scale / 111320;
  return { lat: origin.lat - z * k, lon: origin.lon + (x * k) / Math.cos((origin.lat * Math.PI) / 180) };
}
