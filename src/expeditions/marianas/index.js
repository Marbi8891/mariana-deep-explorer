import { ground, bounds, scale, origin, start } from './relief.js';
import * as water from './water.js';
import { ZONES, MAX_DEPTH, MAX_DEPTH_UNCERTAINTY } from './zones.js';
import { SPECIES } from './species.js';
import { POIS } from './pois.js';
import { MILESTONES } from './milestones.js';
import { TOUR } from './tour.js';
import { WIKI } from './wikipedia.js';
import { SOURCES } from './sources.js';
import { questions } from './quiz.js';
import * as missions from '../common/missions.js';

export default {
  id: 'marianas',
  title: 'Mariana Deep Explorer',
  lead: 'Baja de la superficie del Pacífico al Abismo Challenger, a 10\u202f935 metros, con un sumergible científico.',
  storage: 'mariana-deep-explorer:v1', // clave original: quien ya jugaba conserva su progreso
  files: 'mariana', // prefijo de fotos y CSV
  maxDepth: MAX_DEPTH,
  zones: ZONES, species: SPECIES, pois: POIS, milestones: MILESTONES, tour: TOUR, wiki: WIKI, sources: SOURCES, questions,
  tourMinutes: 5,
  water,
  relief: { ground, bounds, scale, origin, start },
  ship: { x: -50, z: 3097 },
  view: { orbit: 0.92 }, // encuadre de la portada

  /** Colores del fondo: sedimento, roca y manchas de óxido, de oscuro a claro. */
  seabed: { sediment: [[0.3, 0.24, 0.175], [0.54, 0.45, 0.33]], rock: [[0.035, 0.04, 0.045], [0.2, 0.175, 0.15]], stain: [0.27, 0.16, 0.09] },
  /** Objetos del fondo. `put(nombre, tamaño, hundido, aplanado)`; `c` describe el punto candidato. */
  props: ['nodules', 'xeno'],
  dress(put, { z, d, steep, k, h2, pick, patch }) {
    if (z > 2850 && d > 5300 && steep < 0.35 && patch > -0.25) put('nodules', 0.05 + 0.07 * h2, 0, 0.7);
    if (d > 10780 && k < 2 && pick < 0.5) put('xeno', 0.09 + 0.12 * h2, -0.02, 0.6);
  },

  /** Meta de la expedición. Llegar es bajar de `depth` a menos de `radius` metros del punto de interés. */
  goal: {
    poi: 'challenger', zone: 'challenger', zoneRadius: 260, depth: 10915, radius: 130, leave: 10900,
    towards: 'al Abismo Challenger',
    title: 'Has llegado al Abismo Challenger',
    text: (badge, fmt) => `El punto más profundo conocido del océano. La medida publicada es de ${fmt(MAX_DEPTH)} ± ${MAX_DEPTH_UNCERTAINTY} m ${badge('measured')}.`,
    note: 'James Cameron tardó 2 h 36 min en bajar en 2012. El sumergible del simulador no supera los 2,5 m/s: lo que se acelera es el reloj.',
    sources: ['greenaway2021', 'cameron2012'],
  },
  /** Aviso para quien baja en vertical y acaba lejos de la meta. */
  guide: { when: ({ altitude, z }) => altitude <= 45 && z >= 2500, title: 'La fosa está al norte', text: (km) => `Has llegado a la llanura abisal. Faltan ${km} km. El piloto automático te lleva; si pilotas tú, sube unos 10 m y sigue el marcador naranja a ×20.` },
  baitHint: 'Aquí no acude nadie. Prueba entre 600 y 1\u202f000 m, o cerca del fondo de la fosa.',

  missions: [
    missions.descend('Adiós a la luz', 'Baja a 1 000 m, donde termina la penumbra.', 1000),
    missions.naturalist, missions.catalogue(SPECIES), missions.cartographer(POIS), missions.waterColumn(ZONES, 5, 'cinco'),
    missions.dark, missions.night, missions.bait, missions.photo,
    missions.arrive('Abismo Challenger', 'Llega al punto más profundo.'),
    missions.comeback, missions.quiz,
  ],
  quizPraise: 'Conoces la fosa como un oceanógrafo.',

  map: {
    axis: 'z', // el corte sigue este eje, de mayor a menor
    text: 'Relieve simulado, con la forma general de la fosa. La distancia horizontal está comprimida 15 veces.',
    cut: 'Corte de sur a norte por tu posición', cutLabel: 'Corte vertical de la fosa con la posición del sumergible',
    left: 'Placa del Pacífico', right: 'Placa de Filipinas', far: 'Norte →', peak: 'Abismo Challenger', ratio: 1.085,
    floor: 11600, zones: ['mesopelagic', 'bathypelagic', 'abyssal', 'hadal'],
    shades: [[2900, 126, 214, 214], [4200, 62, 158, 178], [5600, 32, 98, 134], [7200, 22, 60, 100], [9000, 16, 32, 66], [10935, 10, 10, 28]],
  },
  /** Ejes del perfil científico y descripción geológica del punto: vale la primera regla que se cumple. */
  science: {
    axes: { t: [0, 30, [0, 10, 20, 30]], p: [0, 1150, [0, 500, 1000]], c: [1470, 1670, [1500, 1550, 1600, 1650]], r: [1020, 1080, [1020, 1050, 1080]] },
    depths: [0, 2000, 4000, 6000, 8000, 10000],
    geology: [
      [(s) => s.floor > 10780, 'Fondo plano de la fosa: fango fino acumulado por deslizamientos y por la lluvia de partículas. Por debajo, la placa del Pacífico entra en el manto.'],
      [(s) => s.z < -200 && s.floor < 4300, 'Antearco de la placa de Filipinas, zona de volcanes de lodo de serpentinita.'],
      [(s) => s.z < -200, 'Ladera interior: borde de la placa superior, más abrupta y con afloramientos rocosos.'],
      [(s) => s.x < -400 && s.z > 2900, 'Ladera de un monte submarino volcánico de la placa del Pacífico.'],
      [(s) => s.z > 2650, 'Llanura abisal: corteza oceánica muy antigua bajo un manto de arcilla roja y nódulos.'],
      [() => true, 'Ladera exterior: la placa del Pacífico se flexiona y se rompe en fallas escalonadas.'],
    ],
  },
  perfRoute: [['dsl', 'Columna de agua, 520 m'], ['seamount', 'Monte submarino, 3 820 m'], ['fishlimit', 'Ladera, 8 380 m'], ['challenger', 'Abismo Challenger']],

  scale: {
    hint: 'Titanic, Everest, récords',
    more: '<h3>El caso del Titan</h3><p>Su casco era un cilindro de fibra de carbono entre dos casquetes de titanio. El 18 de junio de 2023 implosionó camino del Titanic y murieron sus cinco ocupantes. La investigación concluyó que no cumplía la resistencia necesaria y que arrastraba daños de inmersiones anteriores. Un vehículo certificado se ensaya antes a una presión mayor que la de trabajo.</p>',
    sources: ['uscg2025', 'ntsb2025'],
  },
  /** Ventana «Qué es real y qué es simulado». */
  method: {
    measured: 'Profundidad máxima, rangos de las especies y los puntos de temperatura señalados en verde en el perfil del modo científico.',
    estimated: 'La presión se calcula con la ecuación de la UNESCO (1983), que tiene en cuenta que el agua se comprime. Por eso supera en casi un 2 % la regla de una atmósfera cada diez metros. La temperatura, la salinidad y la luz se interpolan en un perfil típico, sin estaciones ni corrientes.',
    simulated: 'El relieve no es una batimetría real: conserva la forma general de la fosa, con la distancia horizontal comprimida 15 veces.',
  },
};
