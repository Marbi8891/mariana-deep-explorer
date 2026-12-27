import { TWILIGHT, BATHYAL } from '../common/wikipedia.js';

/** Artículos de Wikipedia de cada especie y zona. Mismas reglas que en las Marianas. */
export const WIKI = {
  squamipinnis: { lang: 'en', title: 'Sea goldie', seen: '2026-12-27', facts: ['Un macho retiene un harén de cinco a diez hembras.', 'La hembra es naranja; el macho, fucsia.', 'Falta en el golfo Pérsico y en Omán.'] },
  bicinctus: { lang: 'en', title: 'Amphiprion bicinctus', seen: '2026-12-27', facts: ['Lo describió Rüppell en 1830.', 'Come algas y zooplancton.', 'La banda blanca de la cabeza es la más ancha.'] },
  miles: { lang: 'en', title: 'Pterois miles', seen: '2026-09-04', facts: ['Es sobre todo nocturno: de día se esconde en grietas.', 'Se vio en el Mediterráneo por primera vez en 1991.', 'Come peces y crustáceos pequeños.'], differs: 'Wikipedia da hasta 35 cm. FishBase, la fuente del catálogo, llega a 43 cm.' },
  undulatus: { lang: 'en', title: 'Humphead wrasse', seen: '2026-12-27', facts: ['Es el mayor de los lábridos.', 'También lo llaman pez maorí.', 'Lo describió Rüppell en 1835.'] },
  minuscula: { lang: 'en', title: 'Dendrophyllia', seen: '2026-12-27', facts: ['El género lo estableció Blainville en 1830.', 'Sus corales no llevan algas en los tejidos.', 'Se encuentran hasta unos 900 m.'] },
  pterotum: { lang: 'en', title: 'Benthosema pterotum', seen: '2026-12-27', facts: ['Lo describió Alcock en 1890.', 'Domina la zona media del mar Rojo y del golfo de Adén.', 'Mide hasta 7 cm.'] },
  oualaniensis: { lang: 'en', title: 'Sthenoteuthis oualaniensis', seen: '2026-12-27', facts: ['Lo describió Lesson en 1830.', 'Es uno de los calamares grandes más abundantes.', 'Vive en el Índico y el Pacífico.'] },
  omanensis: { lang: 'en', title: 'Bigeye houndshark', seen: '2026-12-27', facts: ['Lo describió Norman en 1939.', 'Abunda en las aguas profundas del golfo de Áqaba.', 'Es vivíparo, con placenta.'], differs: 'Una versión de Wikipedia da 37 cm. Esa es la medida del macho: la hembra llega a 58 cm.' },
  plesionika: { lang: 'en', title: 'Plesionika', seen: '2026-12-27', facts: ['Género de camarones de la familia Pandalidae.', 'Lo estableció Spence Bate en 1888.'] },
  anguila: { lang: 'en', title: 'Blunt-tooth conger', seen: '2026-12-27', facts: ['Es el congrio que propusieron los autores del estudio.', 'Lo describió Pappenheim en 1914.', 'Mide hasta 30 cm.'], differs: 'Wikipedia lo sitúa entre 360 y 800 m. La anguila de las salmueras se vio a 1 770 m y no está identificada.' },
  lenguado: { lang: 'en', title: 'Cynoglossus acutirostris', seen: '2026-12-27', facts: ['Lo describió Norman en 1939.', 'Vive en fondos arenosos del Índico occidental.'] },
  surface: { lang: 'en', title: 'Gulf of Aqaba', seen: '2026-12-27', facts: ['Mide unos 160 km de largo y 24 km de ancho.', 'Su profundidad máxima es de 1 850 m.', 'Lo comparten Egipto, Israel, Jordania y Arabia Saudí.'] },
  reef: { lang: 'es', title: 'Arrecife de coral', seen: '2026-12-27', facts: ['Los arrecifes ocupan menos del 0,1 % del océano.', 'En ellos vive el 25 % de las especies marinas.', 'Están hechos del carbonato de calcio que segregan los corales.'] },
  mesophotic: { lang: 'en', title: 'Mesophotic coral reef', seen: '2026-12-27', facts: ['«Mesofótico» significa «luz media».', 'Suele ir de 30 a 150 m de profundidad.', 'Los más comunes son corales, esponjas y algas.'] },
  mesopelagic: TWILIGHT,
  bathypelagic: BATHYAL,
  brine: { lang: 'en', title: 'Brine pool', seen: '2026-12-14', facts: ['Suelen ser de tres a ocho veces más salados que el mar.', 'Los animales que entran suelen morir por falta de oxígeno.', 'Sus restos pueden conservarse durante años.'] },
};
