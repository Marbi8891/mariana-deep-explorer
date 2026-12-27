import { RED_FIRST, LANTERNS } from '../common/quiz.js';

export const questions = [
  RED_FIRST,
  LANTERNS,
  { q: '¿A qué temperatura está el fondo del golfo de Áqaba?', ok: 'A unos 21 °C', no: ['A unos 2 °C', 'A unos 4 °C', 'A unos 35 °C'], why: 'Se midieron 21,33 °C constantes entre 1 200 y 1 769 m.' },
  { q: '¿Por qué mueren los animales que entran en la salmuera?', ok: 'No tiene oxígeno y tiene muchísima sal', no: ['Está hirviendo', 'Es ácido puro', 'Tiene corrientes muy fuertes'], why: 'Tiene cuatro veces más sal que el agua de alrededor y nada de oxígeno.' },
  { q: '¿Por qué la salmuera no se mezcla con el agua que tiene encima?', ok: 'Porque es mucho más densa', no: ['Porque está congelada', 'Porque la tapa una capa de roca', 'Porque es aceite'], why: 'Un robot submarino pudo posarse sobre su superficie.' },
  { q: '¿Qué guardan las capas de fango del lago?', ok: 'Riadas, terremotos y tsunamis', no: ['Restos de corales vivos', 'Monedas romanas', 'Ceniza de volcanes submarinos'], why: 'El testigo abarca unos 1 200 años y nadie ha removido sus capas.' },
  { q: '¿De qué vive un coral a 150 m, donde casi no hay luz?', ok: 'De las presas que captura', no: ['De la fotosíntesis de sus algas', 'De la sal del agua', 'Del calor del fondo'], why: 'Los corales del arrecife sin luz no tienen algas.' },
  { q: '¿Qué dos zonas de tierra separan las fallas del golfo de Áqaba?', ok: 'Arabia y el Sinaí', no: ['África e India', 'Turquía y Grecia', 'Irán y Omán'], why: 'Al deslizarse una junto a otra abrieron cuencas muy profundas.' },
];
