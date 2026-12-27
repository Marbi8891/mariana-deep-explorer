/**
 * Mismas reglas que en src/expeditions/marianas/species.js. `near` limita la aparición a un sitio concreto: la fauna de
 * las salmueras solo se ha descrito allí. `motion` describe cómo se mueve cada animal.
 */
const POOL = { x: 0, z: 0, radius: 190 };

export const SPECIES = [
  {
    id: 'squamipinnis', scientific: 'Pseudanthias squamipinnis', common: 'Antias naranja', group: 'Pez óseo · Anthiadidae',
    intro: 'Una nube naranja sobre el coral. Todas nacen hembras. Y cuando falta el macho del harén, la mayor cambia de sexo y ocupa su lugar.',
    range: [0, 55], usual: [5, 35], rangeNote: 'De 0 a 55 m; lo habitual es entre 5 y 35 m.', size: 'Macho hasta 15 cm; hembra hasta 7 cm', length: 0.1, displayScale: 2.4,
    count: 90, school: true, habitat: 'demersal', motion: { pace: 0.3, follow: 1, wiggle: 0.7, band: [0.8, 4.2], spread: 3.4 }, ident: 'Especie',
    traits: ['Forma grandes grupos sobre los corales, en aguas claras.', 'Un macho reúne un harén de hembras; si desaparece, la dominante cambia de sexo.', 'Come zooplancton que atrapa por encima del coral.'],
    art: 'Ampliado ×2,4. Todo el grupo lleva el color de la hembra.', sources: ['fbSquamipinnis'],
  },
  {
    id: 'bicinctus', scientific: 'Amphiprion bicinctus', common: 'Pez payaso del mar Rojo', group: 'Pez óseo · Pomacentridae',
    intro: 'Dos bandas blancas sobre naranja. Es el único pez payaso del mar Rojo, y pasa la vida junto a una anémona que lo protege.',
    range: [1, 30], usual: [1, 30], rangeNote: 'De 1 a 30 m. Hay ejemplares recogidos en el golfo de Áqaba.', size: 'Unos 10 cm de media', length: 0.11, displayScale: 2,
    count: 4, habitat: 'demersal', motion: { band: [0.35, 1.4] }, ident: 'Especie',
    traits: ['No migra: vive ligado a su anémona.', 'Es la única especie de pez payaso del mar Rojo.', 'Se citan de tres a cinco especies de anémona que lo alojan.'],
    art: 'Ampliado ×2. No siempre coincide con una anémona del decorado.', sources: ['fbBicinctus', 'hosts2021', 'fpBicinctus'],
  },
  {
    id: 'miles', scientific: 'Pterois miles', common: 'Pez león', group: 'Pez óseo · Scorpaenidae',
    intro: 'Avanza sin prisa, con las aletas abiertas como abanicos. No necesita huir. Las espinas de su dorso llevan un veneno muy potente.',
    range: [0, 85], usual: [0, 85], rangeNote: 'De 0 a 85 m.', size: 'Hasta 43 cm', length: 0.34, displayScale: 1.4,
    count: 3, habitat: 'demersal', motion: { band: [0.6, 2.2] }, ident: 'Especie',
    traits: ['Cuerpo rojizo o pardo cruzado por muchas barras oscuras y finas.', 'Tiene trece espinas dorsales con un veneno muy activo.', 'Ha pasado al Mediterráneo por el canal de Suez.'],
    art: 'Ampliado ×1,4. Radios de las aletas simplificados.', sources: ['fbMiles'],
  },
  {
    id: 'undulatus', scientific: 'Cheilinus undulatus', common: 'Pez napoleón', group: 'Pez óseo · Labridae',
    intro: 'Puede superar los dos metros. La joroba de la frente crece con la edad, y a veces una hembra se convierte en macho. Está en peligro de extinción.',
    range: [0, 100], usual: [2, 60], rangeNote: 'De 0 a 100 m; los adultos suelen estar entre 2 y 60 m, en laderas exteriores del arrecife.', size: 'Hasta 229 cm; lo común son 60 cm', length: 1.5,
    count: 1, habitat: 'demersal', motion: { band: [1.6, 5] }, ident: 'Especie',
    traits: ['Los adultos desarrollan una gran joroba en la frente.', 'Suele ir solo o en pareja por laderas exteriores muy empinadas.', 'Se conocen ejemplares de 32 años.'],
    art: 'Ejemplar grande, de 1,5 m. Dibujo de la cabeza simplificado.', sources: ['fbUndulatus', 'fmUndulatus'],
  },
  {
    id: 'minuscula', scientific: 'Dendrophyllia minuscula', common: 'Coral naranja de penumbra', group: 'Coral · Dendrophylliidae',
    intro: 'Un coral de color naranja donde apenas llega la luz. No la necesita: caza con sus tentáculos y levanta repisas de más de dos metros.',
    range: [110, 200], usual: [120, 160], rangeNote: 'El ecosistema que forma se estudió entre 110 y 200 m en esta misma costa. No se publicó un rango propio para la especie.', size: 'Repisas de 20 cm a más de 2,5 m', length: 0.9,
    count: 16, habitat: 'benthic', ident: 'Especie',
    traits: ['El tejido vivo de las puntas es naranja vivo.', 'Construye repisas que sobresalen de la pared, sin ayuda de algas.', 'Se describió en 2025 como constructor de un arrecife sin luz.'],
    art: 'Colonia genérica del género. Tamaño y reparto simulados.', sources: ['rariphotic2025'],
  },
  {
    id: 'pterotum', scientific: 'Benthosema pterotum', common: 'Pez linterna del mar Rojo', group: 'Pez óseo · Myctophidae',
    intro: 'No llega a siete centímetros, y cada noche sube cientos de metros para comer. Aquí el agua es cálida, y digiere deprisa: tiene que subir a diario.',
    range: [500, 750], night: [20, 200], usual: [500, 750], rangeNote: 'En el mar Rojo, de día entre 500 y 750 m; de noche sube a los primeros 200 m. En otros mares se cita entre 10 y 300 m. El estudio se hizo más al sur, no en este punto.', size: 'Hasta 7 cm', length: 0.06, displayScale: 2.8,
    count: 46, school: true, habitat: 'pelagic', ident: 'Especie',
    traits: ['Forma una de las dos capas profundas que detectan los sónares en el mar Rojo.', 'Toda la población sube cada noche a comer zooplancton cerca de la superficie.', 'Es alimento de tiburones de aguas profundas.'],
    art: 'Ampliado ×2,8. Disposición de fotóforos simplificada.', sources: ['dypvik2013', 'dsl2023', 'fbPterotum'],
  },
  {
    id: 'oualaniensis', scientific: 'Sthenoteuthis oualaniensis', common: 'Calamar volador púrpura', group: 'Cefalópodo · Ommastrephidae',
    intro: 'En 2020, un robot exploraba un barco hundido en este golfo. De pronto, algo enorme rodeó la proa. Era la forma gigante de este calamar.',
    range: [0, 1000], day: [750, 950], night: [20, 300], usual: [850, 850], rangeNote: 'La especie vive de 0 a 1 000 m. En este golfo se filmó a unos 850 m. El simulador lo sitúa entre 750 y 950 m de día.', size: 'El filmado en 2020 medía unos 2 m', length: 2,
    count: 1, habitat: 'pelagic', ident: 'Especie (forma gigante)',
    traits: ['De día está en aguas profundas y de noche sube a comer.', 'Tiene aletas cortas y anchas y un gran órgano luminoso en el dorso.', 'Hay formas enanas, medianas y gigantes, sin categoría definida.'],
    art: 'Encuentro simulado a la profundidad del avistamiento de 2020.', sources: ['livescience2021', 'iflsPella', 'slOualaniensis'],
  },
  {
    id: 'omanensis', scientific: 'Iago omanensis', common: 'Cazón ojigrande', group: 'Tiburón · Triakidae',
    intro: 'Un tiburón pequeño con nombre de villano: Yago, el de Otelo. Tiene branquias muy grandes, y se ha visto rondar la superficie de la salmuera.',
    range: [110, 2522], day: [220, 1770], usual: [110, 2195], rangeNote: 'De 110 a 2 195 m según FishBase. Unas cámaras con cebo lo grabaron a 2 522 m en el mar Rojo en 2023.', size: 'Hembra hasta 58 cm; macho hasta 37 cm', length: 0.55, displayScale: 1.7,
    count: 3, habitat: 'demersal', motion: { band: [0.7, 2.6] }, bait: true, ident: 'Especie',
    traits: ['La región de las branquias es muy amplia: tolera agua con poco oxígeno.', 'Come sobre todo peces linterna y cefalópodos.', 'Pare crías vivas, probablemente entre dos y diez.'],
    art: 'Ampliado ×1,7. Densidad exagerada.', sources: ['fbOmanensis', 'pearce2023', 'purkis2022'],
  },
  {
    id: 'plesionika', scientific: 'Plesionika sp.', common: 'Camarón de las salmueras', group: 'Crustáceo · Pandalidae',
    intro: 'Esperan en lo alto de la orilla, por centenares. Cuando la salmuera aturde a un animal, se adentran sobre ella y lo recogen.',
    range: [1755, 1770], usual: [1770, 1770], rangeNote: 'Abundante alrededor del lago, a unos 1 770 m. Se muestra en los 15 m más próximos al fondo.', size: 'Sin medida en el estudio; escala supuesta', length: 0.09, displayScale: 2.6,
    count: 44, school: true, habitat: 'demersal', near: POOL, motion: { pace: 0.12, wiggle: 1.4, band: [0.3, 1.9], spread: 3.4 }, ident: 'Género (especie sin determinar)',
    traits: ['Se congrega en los puntos altos que dominan los lagos.', 'Se adentra más de 30 m sobre la salmuera para recoger animales aturdidos.', 'Tiene antenas y patas muy largas para su cuerpo.'],
    art: 'Ampliado ×2,6. Modelo genérico del género.', sources: ['purkis2022'],
  },
  {
    id: 'anguila', scientific: 'Anguilliformes (sin determinar)', common: 'Anguila de las salmueras', group: 'Anguila · familia sin determinar',
    intro: 'Mete la cabeza en la salmuera, una y otra vez. Un agua mortal es su despensa: parece buscar allí presas aturdidas.',
    range: [1755, 1770], usual: [1770, 1770], rangeNote: 'Vista sobre el borde del lago principal, a unos 1 770 m. Se muestra en los 15 m más próximos al fondo.', size: 'Sin medida en el estudio; escala supuesta', length: 0.6, displayScale: 1.6,
    count: 3, habitat: 'demersal', near: POOL, motion: { band: [0.25, 1.2] }, ident: 'Orden (especie sin determinar)',
    traits: ['Los autores propusieron que fuera un congrio, Ariosoma mauritianum.', 'Se hunde un momento en la salmuera y vuelve al agua con oxígeno.', 'Una revisión de 2010 considera erróneas las citas de ese congrio en el mar Rojo.'],
    art: 'Modelo genérico de anguila, ampliado ×1,6. No representa una especie concreta.', sources: ['purkis2022', 'golani2010'],
  },
  {
    id: 'lenguado', scientific: 'cf. Cynoglossus acutirostris', common: 'Lenguado de hocico agudo', group: 'Pez plano · Cynoglossidae',
    intro: 'Un pez plano que nada a ras de un lago mortal. Los científicos no están seguros de su especie. Este sería, con mucho, su registro más hondo.',
    range: [1755, 1770], usual: [1770, 1770], rangeNote: 'Recogido mientras rozaba la superficie del lago, a unos 1 770 m. FishBase cita la especie entre 220 y 1 425 m, así que la identificación es dudosa.', size: 'Escala supuesta en el modelo', length: 0.22, displayScale: 2,
    count: 3, habitat: 'demersal', near: POOL, motion: { band: [0.12, 0.5] }, ident: 'Probable, sin confirmar',
    traits: ['Tiene los dos ojos en el mismo lado del cuerpo.', 'Patrulla justo por encima de la salmuera, al parecer comiendo.', 'La especie propuesta vive en el mar Rojo y el golfo de Adén.'],
    art: 'Modelo genérico de la familia, ampliado ×2.', sources: ['purkis2022', 'fbAcutirostris'],
  },
];
