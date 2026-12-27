/** Expediciones disponibles. Cada una se descarga solo al elegirla. La primera es la que se abre por defecto. */
export const EXPEDITIONS = [
  { id: 'marianas', name: 'Fosa de las Marianas', detail: 'Pacífico, 10 935 m', load: () => import('./marianas/index.js') },
  { id: 'mar-rojo', name: 'Mar Rojo', detail: 'Golfo de Áqaba, 1 770 m', load: () => import('./mar-rojo/index.js') },
];
const PARAM = 'expedicion';

/** Expedición que pide la dirección. Si no la hay o no existe, la primera. */
export const fromUrl = (search) => EXPEDITIONS.find((e) => e.id === new URLSearchParams(search).get(PARAM)) ?? EXPEDITIONS[0];

/** Dirección de una expedición, que conserva los demás parámetros. */
export function linkTo(id, search = '') {
  const q = new URLSearchParams(search);
  if (id === EXPEDITIONS[0].id) q.delete(PARAM); else q.set(PARAM, id);
  return `?${q}`;
}
