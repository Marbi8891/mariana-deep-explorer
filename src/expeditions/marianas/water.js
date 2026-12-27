/**
 * Perfil de temperatura in situ. `m: true` marca los puntos tomados de CTD en el Abismo Challenger (Sci. Rep. 2018):
 * mínimo de ~1,46 °C entre 4 000 y 4 800 m y 2,042 °C a 8 727 m. El resto son valores típicos del Pacífico
 * tropical occidental. Por debajo del mínimo sube por compresión adiabática, no por calor geotérmico.
 */
export const temperature = [
  { d: 0, t: 29 }, { d: 50, t: 28.6 }, { d: 100, t: 27 }, { d: 150, t: 23.5 }, { d: 200, t: 19.5 }, { d: 300, t: 13.5 },
  { d: 500, t: 8.2 }, { d: 700, t: 6 }, { d: 1000, t: 4.3 }, { d: 1500, t: 2.9 }, { d: 2000, t: 2.2 }, { d: 3000, t: 1.62 },
  { d: 4400, t: 1.46, m: true }, { d: 6000, t: 1.6 }, { d: 8727, t: 2.04, m: true }, { d: 10935, t: 2.47 },
];

/** Salinidad típica. Por debajo de 5 800 m, 34,699 medido en la fosa (Sci. Rep. 2018). */
export const salinity = [{ d: 0, s: 34.3 }, { d: 150, s: 35 }, { d: 500, s: 34.35 }, { d: 1000, s: 34.5 }, { d: 2000, s: 34.62 }, { d: 4000, s: 34.68 }, { d: 5800, s: 34.699 }];

/** Atenuación de la luz azul en agua oceánica clara (m⁻¹). */
export const lightK = 0.025;

/** Color base del agua (lineal) por profundidad. La penumbra se alarga respecto a la real, como un ojo adaptado. */
export const palette = [[0, 0.012, 0.215, 0.34], [30, 0.006, 0.145, 0.285], [100, 0.002, 0.062, 0.175], [200, 0.0006, 0.021, 0.09], [450, 0.0002, 0.008, 0.05], [750, 0, 0.002, 0.018], [1000, 0, 0.0002, 0.003], [1200, 0, 0, 0]];
