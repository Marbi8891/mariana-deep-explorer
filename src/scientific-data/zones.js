export const MAX_DEPTH = 10935; // m. Greenaway et al. 2021: 10 935 ± 6 m (IC 95 %)
export const MAX_DEPTH_UNCERTAINTY = 6;
export const CHALLENGER = { lat: 11.369, lon: 142.587 };

/** Las siete fases. `from`/`to` en metros. La fase 7 se activa por posición, no solo por profundidad. */
export const ZONES = [
  { id: 'surface', phase: 1, name: 'Superficie', from: 0, to: 4, light: 'Luz solar directa', summary: 'Pacífico occidental, sobre la placa del Pacífico. Agua cálida, clara y pobre en nutrientes.' },
  { id: 'epipelagic', phase: 2, name: 'Zona epipelágica', from: 4, to: 200, light: 'Fotosíntesis posible', summary: 'La capa iluminada. Aquí el fitoplancton produce casi todo el alimento que sostiene lo que vive debajo.' },
  { id: 'mesopelagic', phase: 3, name: 'Zona mesopelágica', from: 200, to: 1000, light: 'Penumbra azul', summary: 'Queda luz para ver siluetas, no para la fotosíntesis. Muchos animales producen la suya.' },
  { id: 'bathypelagic', phase: 4, name: 'Zona batipelágica', from: 1000, to: 4000, light: 'Sin luz solar útil', summary: 'Agua fría y uniforme. La única luz es la de los animales y la de los focos.' },
  { id: 'abyssal', phase: 5, name: 'Zona abisal', from: 4000, to: 6000, light: 'Oscuridad', summary: 'Llanuras de sedimento fino que se acumula muy despacio. La comida llega de arriba como nieve marina.' },
  { id: 'hadal', phase: 6, name: 'Zona hadal', from: 6000, to: 10850, light: 'Oscuridad', summary: 'Existe casi solo en las fosas de subducción. La placa del Pacífico se dobla y se hunde bajo la de Filipinas.' },
  { id: 'challenger', phase: 7, name: 'Abismo Challenger', from: 10850, to: MAX_DEPTH + 100, light: 'Oscuridad', summary: 'El punto más profundo conocido del océano: 10 935 ± 6 m.' },
];

export function zoneAt(depth) {
  for (let i = ZONES.length - 1; i > 0; i--) if (depth >= ZONES[i].from) return ZONES[i];
  return ZONES[0];
}
