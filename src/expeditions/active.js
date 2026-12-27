/**
 * Expedición en curso. El motor lee de aquí todo lo que depende del lugar; ningún otro módulo conoce uno concreto.
 * Se fija una sola vez, en main.js, antes de crear la aplicación. Cambiar de expedición es cargar otra dirección.
 * La forma de `place` está descrita en docs/EXPEDICIONES.md y la comprueba tests/expeditions.test.js.
 */
export let place = null;
export const setExpedition = (p) => { place = p; };

export function zoneAt(depth) {
  const { zones } = place;
  for (let i = zones.length - 1; i > 0; i--) if (depth >= zones[i].from) return zones[i];
  return zones[0];
}
export const speciesById = (id) => place.species.find((s) => s.id === id);
/** Rango en el que aparece el animal: siempre dentro del documentado. `day` y `night` lo acotan según la hora. */
export const spawnRange = (s, night = false) => (night ? s.night : null) ?? s.day ?? s.range;
/** Referencias de profundidad cruzadas al bajar entre dos cotas. */
export const crossed = (from, to) => place.milestones.filter((m) => m.depth > from && m.depth <= to);
