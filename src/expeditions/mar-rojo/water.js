/**
 * Perfil de verano del golfo de Áqaba. `m: true` marca lo medido en el lugar: 21,33 °C estables entre 1 200 m y la
 * salmuera (Purkis et al., 2022). En superficie, unos 27 °C en la capa de mezcla de 40 m (Climatic Change, 2024). La
 * termoclina ocupa los primeros 200 m (Oceanologia, 2006); sus valores intermedios son una interpolación.
 */
export const temperature = [
  { d: 0, t: 27 }, { d: 40, t: 26.6 }, { d: 80, t: 24.2 }, { d: 130, t: 22.6 }, { d: 200, t: 21.7 }, { d: 400, t: 21.3 }, { d: 700, t: 21.25 },
  { d: 1200, t: 21.33, m: true }, { d: 1769, t: 21.33, m: true },
];

/** Salinidad en verano: 41 en superficie (Paldor y Anati, 1979) y unos 40,6 por debajo. El estudio de las salmueras da 40, redondeado. */
export const salinity = [{ d: 0, s: 41 }, { d: 150, s: 40.7 }, { d: 700, s: 40.6 }, { d: 1770, s: 40.6 }];

/** Atenuación de la luz visible (PAR) en verano, m⁻¹ (Stambler, 2006). */
export const lightK = 0.04;

/** Licencia visual: agua algo más transparente y mejor iluminada que en el océano abierto, para leer el arrecife. */
export const haze = 0.0125;
export const sunlight = 1.35;

/** Color base del agua (lineal) por profundidad. La penumbra se alarga respecto a la real, como un ojo adaptado. */
export const palette = [[0, 0.016, 0.3, 0.44], [25, 0.009, 0.2, 0.39], [60, 0.004, 0.11, 0.27], [120, 0.0015, 0.045, 0.15], [220, 0.0005, 0.017, 0.08], [450, 0.0002, 0.007, 0.045], [750, 0, 0.0018, 0.016], [1000, 0, 0.0002, 0.003], [1200, 0, 0, 0]];
