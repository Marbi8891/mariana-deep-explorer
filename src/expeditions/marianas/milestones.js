import { SCUBA, EMPEROR, BATHYSPHERE } from '../common/milestones.js';

/** Referencias conocidas para dar escala al descenso. Se anuncian al cruzarlas y se listan en «Escala de profundidad». */
export const MILESTONES = [
  SCUBA,
  EMPEROR,
  BATHYSPHERE,
  { depth: 2992, name: 'Récord de un mamífero', text: 'Un zifio de Cuvier llegó hasta aquí conteniendo la respiración.', source: 'gwrMammal' },
  { depth: 3150, name: 'Trieste, 1953', text: 'Auguste y Jacques Piccard batieron aquí el récord de su época.', source: 'conversation2020' },
  { depth: 3346, name: 'Última señal del Titan, 2023', text: 'Aquí se perdió el contacto con el sumergible Titan. Murieron sus cinco ocupantes.', source: 'titanAudiencia', quiz: false },
  { depth: 3682, name: 'Profundidad media del océano', text: 'Estás tan hondo como el fondo medio del planeta.', source: 'noaaMean' },
  { depth: 3800, name: 'Restos del Titanic', text: 'El pecio está en el Atlántico Norte, a esta misma profundidad.', source: 'noaaTitanic' },
  { depth: 8849, name: 'Altura del Everest', text: 'Si se apoyara en el fondo de la fosa, la cima quedaría unos dos kilómetros bajo el agua.', source: 'everest2020' },
  { depth: 10908, name: 'James Cameron, 2012', text: 'Primer descenso en solitario al Abismo Challenger, a bordo del Deepsea Challenger.', source: 'gwrDeep' },
  { depth: 10911, name: 'Trieste, 1960', text: 'Jacques Piccard y Don Walsh, las primeras personas en llegar al Abismo Challenger.', source: 'gwrFirst' },
];
