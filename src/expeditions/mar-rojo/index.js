import { ground, lake, bounds, scale, origin, start, POOLS } from './relief.js';
import * as water from './water.js';
import { ZONES, MAX_DEPTH } from './zones.js';
import { SPECIES } from './species.js';
import { POIS } from './pois.js';
import { MILESTONES } from './milestones.js';
import { TOUR } from './tour.js';
import { WIKI } from './wikipedia.js';
import { SOURCES } from './sources.js';
import { questions } from './quiz.js';
import { noise2 } from '../../physics/noise.js';
import * as missions from '../common/missions.js';

export default {
  id: 'mar-rojo',
  title: 'Mar Rojo profundo',
  lead: 'Baja del arrecife de coral del golfo de Áqaba a un lago de salmuera, a 1\u202f770 metros, donde el agua sigue a 21 °C.',
  storage: 'mariana-deep-explorer:v1:mar-rojo',
  files: 'mar-rojo',
  maxDepth: MAX_DEPTH,
  zones: ZONES, species: SPECIES, pois: POIS, milestones: MILESTONES, tour: TOUR, wiki: WIKI, sources: SOURCES, questions,
  tourMinutes: 4,
  water,
  relief: { ground, lake, bounds, scale, origin, start },
  /** Lago de salmuera: superficie visible y salinidad medida. */
  brine: { depth: MAX_DEPTH, salinity: 160, half: 130, pools: POOLS, poolRadius: 1.6 },
  coast: true, // la tierra firme de `ground` se ve desde la superficie
  ship: { x: 1838, z: -128 },
  view: { orbit: -0.62 },

  seabed: {
    sediment: [[0.36, 0.29, 0.2], [0.62, 0.53, 0.39]], rock: [[0.05, 0.045, 0.04], [0.26, 0.21, 0.16]], stain: [0.3, 0.17, 0.09],
    /** Arena clara y roca de coral en el arrecife; franjas de microbios en la orilla del lago (misma forma que `shore`). */
    paint: `
      float shallow = smoothstep(-130.0, -25.0, vW.y);
      // Arena clara en los claros; en lo demás, roca cubierta de costras y corales pequeños de varios tonos
      float crust = smoothstep(0.46, 0.6, big.g * 0.5 + relief * 0.6);
      vec3 living = mix(vec3(0.36, 0.22, 0.13), vec3(0.5, 0.46, 0.2), smoothstep(0.35, 0.65, big.b));
      living = mix(living, vec3(0.6, 0.24, 0.3), smoothstep(0.55, 0.75, mid.g));
      base = mix(base, mix(vec3(0.95, 0.85, 0.66), living, max(crust, 1.0 - flatness)) * (0.45 + 0.95 * fine.r), shallow);
      if (vW.y < -1755.0 && abs(vW.z) < 145.0) {
        float tz = min(1.0, abs(vW.z) / 130.0);
        float s = abs(vW.x - 11.0 * sin(clamp(vW.z, -130.0, 130.0) * 0.026)) - 24.5 * sqrt(1.0 - tz * tz) + (relief - 0.5) * 1.6;
        base = mix(base, vec3(0.09, 0.092, 0.1), smoothstep(4.6, 3.0, s) * 0.88);
        base = mix(base, vec3(0.62, 0.23, 0.045) * (0.6 + 0.7 * relief), smoothstep(2.0, 1.2, s) * 0.95);
      }`,
  },
  props: ['branching', 'massive', 'table', 'anemone', 'plate', 'mound', 'shells'],
  /** Corales con algas hasta 102 m; montículos de coral sin algas entre 110 y 200 m; bivalvos pegados a la salmuera. */
  density: 16, // puntos candidatos por celda de 5 m
  dress(put, { x, z, d, k, h, h2, pick }) {
    // Los corales crecen agrupados, con claros de arena entre medias
    const cover = Math.min(0.95, 0.42 + 0.9 * noise2(x * 0.1, z * 0.1) + 0.3 * noise2(x * 0.31, z * 0.31));
    if (d > 5 && d < 45) {
      const p = pick / Math.max(0.02, cover);
      if (p < 0.46) put('branching', 0.45 + 0.75 * h2, 0.06, 0.95);
      else if (p < 0.72) put('massive', 0.3 + 1.25 * h2 ** 3, 0.12, 0.8);
      else if (p < 0.84) put('table', 0.7 + 1.1 * h2, 0.05, 0.85);
      else if (p < 0.88 && d < 30) put('anemone', 0.34 + 0.16 * h2, 0, 0.8);
    } else if (d >= 45 && d < 102 && pick < cover * 0.35) put(pick < cover * 0.24 ? 'plate' : 'massive', 0.28 + 0.5 * h2, 0.02, 0.7);
    if (d > 110 && d < 200 && k < 4 && pick < cover * 0.22) put('mound', 0.4 + 1.1 * h2 ** 2, 0.15, 1.1);
    if (d > 1769.55 && d < 1770 && pick < 0.8) put('shells', 0.05 + 0.03 * h, 0, 0.6);
  },

  goal: {
    poi: 'brinepool', zone: 'brine', zoneRadius: 185, depth: 1764, radius: 60, leave: 1755,
    towards: 'al lago de salmuera', title: 'Has llegado al lago de salmuera',
    text: (badge, fmt) => `Flotas sobre un lago dentro del mar, a ${fmt(MAX_DEPTH)} m ${badge('measured')}. El robot que lo descubrió en 2020 también pudo posarse sobre su superficie.`,
    note: 'Lo encontraron en los últimos cinco minutos de una inmersión de diez horas. El sumergible del simulador no supera los 2,5 m/s: lo que se acelera es el reloj.',
    sources: ['purkis2022', 'physFind'],
  },
  guide: { when: ({ altitude, depth, x }) => altitude <= 25 && depth > 60 && x > 500, title: 'Las salmueras están ladera abajo', text: (km) => `Has tocado el talud. El lago está al oeste, a ${km} km, al pie de la pendiente. El piloto automático te lleva; si pilotas tú, sigue el marcador naranja.` },
  baitHint: 'Aquí no acude nadie. Prueba cerca del fondo, por debajo de 220 m.',

  missions: [
    missions.descend('Más allá del arrecife', 'Baja a 200 m, donde se acaba la luz para los corales.', 200),
    missions.naturalist, missions.catalogue(SPECIES), missions.cartographer(POIS), missions.waterColumn(ZONES, 5, 'cinco'),
    missions.dark, missions.night, missions.bait, missions.photo,
    missions.arrive('Orilla submarina', 'Llega al lago de salmuera y pósate sobre él.'),
    missions.comeback, missions.quiz,
  ],
  quizPraise: 'Conoces el mar Rojo como un oceanógrafo.',

  map: {
    axis: 'x',
    text: 'Relieve simulado a escala real. Están medidos la forma del lago, su profundidad y su distancia a la costa, de 2 km; el resto es una recreación.',
    cut: 'Corte de este a oeste por tu posición', cutLabel: 'Corte vertical de la costa al lago con la posición del sumergible',
    left: 'Costa de Arabia', right: 'Fosa Aragonesa', far: 'Oeste →', peak: 'Lago de salmuera', ratio: 0.985,
    floor: 1900, zones: ['mesopelagic', 'bathypelagic'],
    shades: [[5, 226, 214, 170], [40, 126, 214, 214], [250, 62, 158, 178], [800, 32, 98, 134], [1400, 22, 60, 100], [1769.6, 16, 32, 66], [1770, 214, 96, 34]],
  },
  science: {
    axes: { t: [18, 30, [20, 25, 30]], p: [0, 190, [0, 50, 100, 150]], c: [1530, 1570, [1530, 1550, 1570]], r: [1026, 1040, [1030, 1035, 1040]] },
    depths: [0, 500, 1000, 1500],
    geology: [
      [(s) => s.floor > 1769.9, 'Lago de salmuera. Debajo hay capas de fango sin remover; la sal procede del propio sedimento.'],
      [(s) => s.floor > 1760, 'Llano de la fosa Aragonesa, una cuenca abierta por fallas en el centro del golfo.'],
      [(s) => s.floor > 200, 'Talud de falla, de más de 35°. Por él bajan avalanchas de arena y fango hasta el lago.'],
      [(s) => s.floor > 100, 'Quiebre de la plataforma: pared sombría con arrecifes de coral sin algas.'],
      [() => true, 'Arrecife de coral: roca construida por seres vivos, con canales de arena.'],
    ],
  },
  perfRoute: [['reefwall', 'Arrecife, 26 m'], ['layers', 'Columna de agua, 600 m'], ['fault', 'Talud, 1 400 m'], ['brinepool', 'Lago de salmuera']],

  scale: { hint: 'Récords, el Pella, el coral', more: '', sources: [] },
  method: {
    measured: 'La posición, la forma y la profundidad del lago, su salinidad, los rangos de las especies y los puntos de temperatura señalados en verde en el perfil del modo científico.',
    estimated: 'La presión se calcula con la ecuación de la UNESCO (1983) para un océano estándar; este mar es algo más salado y más cálido, y la diferencia es muy pequeña. La temperatura, la salinidad y la luz se interpolan en un perfil de verano, sin corrientes.',
    simulated: 'El relieve está a escala real, pero solo se han medido el lago, el ángulo del talud y la distancia a la costa: el arrecife, los barrancos y las montañas son una recreación.',
  },
};
