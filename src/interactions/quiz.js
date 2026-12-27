import { SPECIES } from '../scientific-data/species.js';
import { MILESTONES } from '../scientific-data/milestones.js';
import { fmt } from '../hud/dom.js';

const FIXED = [
  { q: '¿Qué color absorbe primero el agua del mar?', ok: 'El rojo', no: ['El azul', 'El verde', 'El violeta'], why: 'Por eso a pocos metros todo se ve azulado.' },
  { q: '¿Por qué el agua se calienta ligeramente cerca del fondo de la fosa?', ok: 'Porque la presión la comprime', no: ['Por el calor de los volcanes', 'Por la luz de los animales', 'Por el roce con el fondo'], why: 'Es un efecto de la compresión, no del interior de la Tierra.' },
  { q: '¿Qué placa se hunde en la fosa de las Marianas?', ok: 'La del Pacífico', no: ['La de Filipinas', 'La Euroasiática', 'La de Nazca'], why: 'La placa del Pacífico se dobla y se hunde bajo la de Filipinas.' },
  { q: '¿Cuál es la profundidad publicada del Abismo Challenger?', ok: '10 935 ± 6 m', no: ['8 849 ± 1 m', '9 780 ± 15 m', '12 262 ± 10 m'], why: 'Es la medida de Greenaway y colaboradores, de 2021.' },
  { q: '¿A qué profundidad máxima se ha visto un pez?', ok: '8 336 m', no: ['4 700 m', '6 212 m', '10 935 m'], why: 'Más abajo reinan los anfípodos y las holoturias.' },
  { q: '¿Para qué usan los peces linterna las luces del vientre?', ok: 'Para borrar su silueta', no: ['Para iluminar el fondo', 'Para calentarse', 'Para medir la profundidad'], why: 'Vistos desde abajo se confunden con la luz que llega de arriba.' },
];
const shuffle = (list, rnd) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const span = (s) => `Entre ${fmt(s.range[0])} y ${fmt(s.range[1])} m`;
const apart = (a, b) => a.range[1] < b.range[0] || b.range[1] < a.range[0];

/** Diez preguntas sacadas de los mismos datos que muestran las fichas: si cambia un dato, cambia la pregunta. */
export function buildQuiz(rnd = Math.random) {
  const about = shuffle(SPECIES, rnd);
  const names = about.slice(0, 4).map((s) => ({ q: `«${s.traits[1]}» ¿De qué animal hablamos?`, ok: s.common, no: shuffle(SPECIES.filter((o) => o !== s && o.group.split(' ')[0] !== s.group.split(' ')[0]), rnd).slice(0, 3).map((o) => o.common), why: `${s.common}, ${s.scientific}.` }));
  // Solo especies con al menos dos rangos que no se solapan con el suyo: así hay una única respuesta correcta
  const depths = about.slice(4).map((s) => ({ s, far: shuffle(SPECIES.filter((o) => apart(o, s)), rnd) })).filter(({ far }) => far.length >= 3).slice(0, 2)
    .map(({ s, far }) => ({ q: `¿A qué profundidad se ha documentado esta especie: ${s.common}?`, ok: span(s), no: far.slice(0, 3).map(span), why: s.rangeNote }));
  const m = shuffle(MILESTONES.filter((x) => x.quiz !== false), rnd); // un accidente mortal no es material de juego
  const marks = [{ q: `¿A qué profundidad corresponde esta referencia: ${m[0].name}?`, ok: `${fmt(m[0].depth)} m`, no: m.slice(1, 4).map((x) => `${fmt(x.depth)} m`), why: m[0].text }];
  const rest = 10 - names.length - depths.length - marks.length;
  return shuffle([...names, ...depths, ...marks, ...shuffle(FIXED, rnd).slice(0, rest)], rnd).map((x) => ({ ...x, options: shuffle([x.ok, ...x.no], rnd) }));
}
