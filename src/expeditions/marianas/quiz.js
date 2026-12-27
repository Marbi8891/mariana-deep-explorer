import { RED_FIRST, LANTERNS } from '../common/quiz.js';

export const questions = [
  RED_FIRST,
  { q: '¿Por qué el agua se calienta ligeramente cerca del fondo de la fosa?', ok: 'Porque la presión la comprime', no: ['Por el calor de los volcanes', 'Por la luz de los animales', 'Por el roce con el fondo'], why: 'Es un efecto de la compresión, no del interior de la Tierra.' },
  { q: '¿Qué placa se hunde en la fosa de las Marianas?', ok: 'La del Pacífico', no: ['La de Filipinas', 'La Euroasiática', 'La de Nazca'], why: 'La placa del Pacífico se dobla y se hunde bajo la de Filipinas.' },
  { q: '¿Cuál es la profundidad publicada del Abismo Challenger?', ok: '10 935 ± 6 m', no: ['8 849 ± 1 m', '9 780 ± 15 m', '12 262 ± 10 m'], why: 'Es la medida de Greenaway y colaboradores, de 2021.' },
  { q: '¿A qué profundidad máxima se ha visto un pez?', ok: '8 336 m', no: ['4 700 m', '6 212 m', '10 935 m'], why: 'Más abajo reinan los anfípodos y las holoturias.' },
  LANTERNS,
];
