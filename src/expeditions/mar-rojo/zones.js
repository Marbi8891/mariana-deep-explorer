export const MAX_DEPTH = 1770; // m. Purkis et al. 2022: interfaz de la salmuera

/** Fases del descenso. `from`/`to` en metros. La última se activa por posición, no solo por profundidad. */
export const ZONES = [
  { id: 'surface', phase: 1, name: 'Superficie', from: 0, to: 4, light: 'Luz solar directa', summary: 'Golfo de Áqaba, un brazo estrecho del mar Rojo entre dos desiertos. Agua cálida, clara y más salada que la del océano.' },
  { id: 'reef', phase: 2, name: 'Arrecife de coral', from: 4, to: 40, light: 'Fotosíntesis intensa', summary: 'Una franja muy estrecha pegada a la costa. Los corales viven de la luz gracias a las algas de sus tejidos.' },
  { id: 'mesophotic', phase: 3, name: 'Arrecife en penumbra', from: 40, to: 200, light: 'Luz azul escasa', summary: 'Aquí resisten los últimos corales con algas. Más abajo toman el relevo otros que viven sin luz.' },
  { id: 'mesopelagic', phase: 4, name: 'Zona mesopelágica', from: 200, to: 1000, light: 'Penumbra azul', summary: 'A diferencia del océano, el agua no se enfría: sigue a unos 21 °C hasta el fondo.' },
  { id: 'bathypelagic', phase: 5, name: 'Zona batial', from: 1000, to: 1762, light: 'Sin luz solar útil', summary: 'Un talud de más de 35° cae hasta la fosa Aragonesa, abierta por las fallas que separan Arabia y el Sinaí.' },
  { id: 'brine', phase: 6, name: 'Lagos de salmuera', from: 1762, to: MAX_DEPTH + 10, light: 'Oscuridad', summary: 'Agua tan salada y densa que forma un lago con su propia orilla en el fondo del mar. Dentro no hay oxígeno.' },
];
