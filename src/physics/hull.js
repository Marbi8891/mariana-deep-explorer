import { absoluteAtm } from './seawater.js';

/** Casco de referencia: esfera de 1,5 m de diámetro interior y 90 mm de pared, como la de los vehículos de máxima profundidad. */
export const REFERENCE = { inner: 0.75, wall: 0.09, titaniumYield: 800 }; // m, m, MPa (valor orientativo del titanio Ti-6Al-4V)

/**
 * Tensión media en la pared, en MPa, con las fórmulas de pared delgada: p·r/2t en una esfera y p·r/t en un cilindro.
 * Sirve para comparar formas; un casco real se calcula también a pandeo, fatiga y defectos.
 */
export function wallStress(depth, { inner, wall } = REFERENCE) {
  const pressure = (absoluteAtm(depth) - 1) * 0.101325;
  const radius = inner + wall / 2;
  return { pressure, sphere: (pressure * radius) / (2 * wall), cylinder: (pressure * radius) / wall };
}
