/**
 * Clasificación de procedencia. Todo dato que ve el usuario lleva una de estas cuatro etiquetas.
 * Es la única fuente de verdad para distinguir ciencia de recreación.
 */
export const PROVENANCE = {
  measured: { label: 'Medido', symbol: '●', help: 'Observación instrumental publicada, con fuente.' },
  estimated: { label: 'Estimado', symbol: '◐', help: 'Calculado con un modelo o interpolado entre medidas publicadas.' },
  simulated: { label: 'Simulado', symbol: '◇', help: 'Lo genera el simulador; no describe un lugar o suceso real.' },
  artistic: { label: 'Recreación', symbol: '○', help: 'Representación artística: forma, color, abundancia o paisaje aproximados.' },
};
