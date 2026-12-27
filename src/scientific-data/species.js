/**
 * `intro`: presentación breve que se lee y se oye al aparecer. Si cambia, hay que regrabarla (tools/voice/README.md).
 * Catálogo de fauna. `range` es el rango documentado y limita dónde puede aparecer el animal en el simulador
 * (lo comprueba tests/data.test.js). `count` y la distancia de aparición son decisiones de juego: la densidad está
 * muy exagerada respecto a la real, y así se advierte en cada ficha.
 */
export const SPECIES = [
  {
    id: 'decapterus', scientific: 'Decapterus macarellus', common: 'Macarela caballa', group: 'Pez óseo · Carangidae', required: false,
    intro: 'Viajan juntas, y viajan deprisa. Con el vientre plateado, vista desde abajo, cada macarela se confunde con la luz. Come zooplancton en las aguas claras del océano.',
    range: [0, 400], usual: [40, 200], rangeNote: 'Habitual entre 40 y 200 m; registrado de 0 a 400 m.', size: 'Hasta 46 cm', length: 0.32,
    count: 46, school: true, habitat: 'pelagic', ident: 'Especie',
    traits: ['Forma bancos rápidos en aguas oceánicas claras, a menudo cerca de islas.', 'Dorso azul verdoso y vientre plateado: visto desde abajo se confunde con la luz.', 'Se alimenta sobre todo de zooplancton.'],
    art: 'Proporciones y color aproximados. Banco simulado.', sources: ['fbDecapterus'],
  },
  {
    id: 'ceratoscopelus', scientific: 'Ceratoscopelus warmingii', common: 'Pez linterna', group: 'Pez óseo · Myctophidae', required: true,
    intro: 'Apenas ocho centímetros, y lleva sus propias linternas. Las luces del vientre borran su silueta. Cada noche asciende para comer cerca de la superficie.',
    range: [700, 1500], usual: [700, 1500], rangeNote: 'De día, entre 700 y 1 500 m. De noche sube a 20-200 m para alimentarse. En la expedición nocturna aparece ahí.', size: 'Unos 8 cm', length: 0.08, displayScale: 2.2,
    count: 42, school: true, habitat: 'pelagic', ident: 'Especie',
    traits: ['Migra cada noche hacia la superficie y vuelve al amanecer.', 'Los fotóforos del vientre ayudan a borrar su silueta frente a la luz que llega de arriba.', 'Los mictófidos son una pieza central de la red trófica mesopelágica.'],
    art: 'Ampliado ×2,2 para que se distinga. Disposición de fotóforos simplificada.', sources: ['fbWarmingii'],
  },
  {
    id: 'chauliodus', scientific: 'Chauliodus sloani', common: 'Pez víbora de Sloane', group: 'Pez óseo · Stomiidae', required: true,
    intro: 'He aquí un cazador paciente. No persigue: espera. En su aleta dorsal brilla un señuelo, y puede pasar días enteros sin comer.',
    range: [200, 4700], usual: [494, 1000], rangeNote: 'Habitual entre 494 y 1 000 m; registros extremos de 200 a 4 700 m.', size: 'Hasta 35 cm', length: 0.3, displayScale: 1.7,
    count: 3, habitat: 'pelagic', ident: 'Especie',
    traits: ['El primer radio de la aleta dorsal lleva un señuelo luminoso.', 'La primera vértebra amortigua el golpe de la mordida.', 'Espera inmóvil y puede pasar días sin comer.'],
    art: 'Ampliado ×1,7. Color y brillo interpretados.', sources: ['fbSloani', 'whoiSloani'],
  },
  {
    id: 'idiacanthus', scientific: 'Idiacanthus fasciola', common: 'Pez dragón negro', group: 'Pez óseo · Stomiidae', required: true,
    intro: 'La hembra alcanza casi medio metro. El macho, apenas siete centímetros. Bajo la mandíbula de ella cuelga un barbillón, y en su punta, una pequeña luz.',
    range: [30, 2000], usual: [500, 2000], rangeNote: 'Registrado hasta 2 000 m; sube de noche a aguas someras. El simulador lo sitúa por debajo de 500 m de día y desde 100 m de noche.', size: 'Hembra hasta 49 cm; macho de 3 a 7 cm', length: 0.45, displayScale: 1.5,
    count: 3, habitat: 'pelagic', ident: 'Especie',
    traits: ['Barbillón con punta luminosa bajo la mandíbula.', 'Dimorfismo extremo: el macho es diminuto comparado con la hembra.', 'Sus larvas llevan los ojos en el extremo de largos pedúnculos.'],
    art: 'Hembra adulta, ampliada ×1,5.', sources: ['fbFasciola', 'adwFasciola'],
  },
  {
    id: 'architeuthis', scientific: 'Architeuthis dux', common: 'Calamar gigante', group: 'Cefalópodo · Architeuthidae', required: true,
    intro: 'El gigante de las leyendas. Captura con dos largos tentáculos y sujeta con ocho brazos. Pero incluso él tiene quien lo busque en la oscuridad: el cachalote.',
    range: [600, 1000], usual: [630, 900], rangeNote: 'Observado vivo entre 630 y 900 m frente a Ogasawara, el archipiélago al norte de las Marianas.', size: 'El filmado en 2012 medía unos 3-4 m; puede superar los 10 m', length: 7,
    count: 1, habitat: 'pelagic', ident: 'Especie',
    traits: ['Fotografiado por primera vez en su hábitat en 2004, a 900 m, atacando un cebo.', 'Dos tentáculos largos para capturar y ocho brazos para sujetar.', 'Presa del cachalote, que en esa zona bucea hasta 800-1 000 m de día.'],
    art: 'No hay constancia de un avistamiento en este punto: encuentro simulado a profundidad documentada.', sources: ['kubodera2005', 'nature2013'],
  },
  {
    id: 'magnapinna', scientific: 'Magnapinna sp.', common: 'Calamar de aletas grandes', group: 'Cefalópodo · Magnapinnidae', required: false,
    intro: 'Una aparición. De sus brazos cuelgan filamentos larguísimos. Se ha visto muy pocas veces, y todavía no sabemos de qué se alimenta.',
    range: [1600, 6212], usual: [1600, 6212], rangeNote: 'De 1 600 a 6 212 m. El registro más profundo, y el de cualquier calamar, es de la fosa de Filipinas.', size: 'Hasta 6,4 m con los brazos', length: 5,
    count: 1, habitat: 'pelagic', ident: 'Género (adultos sin asignar a especie)',
    traits: ['Brazos y tentáculos terminan en filamentos larguísimos que cuelgan en ángulo.', 'Las aletas ocupan gran parte del manto.', 'Hay muy pocas observaciones en vida; su dieta se desconoce.'],
    art: 'Reconstrucción a partir de descripciones publicadas. Encuentro simulado.', sources: ['mbariBigfin'],
  },
  {
    id: 'crossota', scientific: 'Crossota sp.', common: 'Medusa de Enigma', group: 'Hidrozoo · Rhopalonematidae', required: true,
    intro: 'Con la campana quieta y los tentáculos extendidos, parece esperar a su presa. Un robot de NOAA la encontró en las Marianas en 2016.',
    range: [3600, 3800], usual: [3700, 3700], rangeNote: 'Observada a unos 3 700 m en el monte submarino «Enigma», en las Marianas, el 24 de abril de 2016.', size: 'Sin medida publicada en la ficha de NOAA', length: 0.35, displayScale: 1.6,
    count: 6, habitat: 'pelagic', ident: 'Género (especie sin confirmar)',
    traits: ['Dos juegos de tentáculos, largos y cortos.', 'Con los tentáculos extendidos y la campana quieta parece cazar al acecho.', 'Canales radiales rojos que unen lo que parecen gónadas de color amarillo intenso.'],
    art: 'Ampliada ×1,6 y con tamaño supuesto. El brillo propio es una licencia visual.', sources: ['noaaJelly'],
  },
  {
    id: 'benthodytes', scientific: 'Benthodytes marianensis', common: 'Holoturia de las Marianas', group: 'Holoturia · Psychropotidae', required: true,
    intro: 'Un pepino de mar de color violeta, en un desierto de fango. Hasta 2018, la ciencia no lo había descrito. ¿Cuántos más quedan por conocer?',
    range: [5467, 5667], usual: [5567, 5567], rangeNote: 'Descrita con un ejemplar recogido a 5 567 m en la zona de la fosa. Se muestra en ±100 m alrededor de ese dato.', size: 'Escala supuesta en el modelo', length: 0.4, displayScale: 1.5,
    count: 9, habitat: 'benthic', ident: 'Especie',
    traits: ['Piel violeta oscura y un reborde ancho alrededor del cuerpo.', 'Nueve pares de papilas dorsales grandes.', 'Vive sobre fondos de fango; descrita como especie nueva en 2018.'],
    art: 'Ampliada ×1,5. Densidad exagerada: solo se conocía el ejemplar tipo cuando se describió.', sources: ['li2018'],
  },
  {
    id: 'swirei', scientific: 'Pseudoliparis swirei', common: 'Pez caracol de las Marianas', group: 'Pez óseo · Liparidae', required: true,
    intro: 'Sin escamas, casi transparente. Nada en su cuerpo anuncia a un depredador. Y sin embargo, en este tramo de la fosa, es quien caza pequeños crustáceos.',
    range: [6198, 8178], usual: [7000, 8000], rangeNote: 'Fotografiado desde 6 198 m y capturado entre 6 898 y 7 966 m. JAMSTEC filmó a 8 178 m un pez que por su forma parece de la misma especie. Es casi con certeza endémico de la fosa.', size: 'Hasta 28,8 cm', length: 0.27, displayScale: 1.6,
    count: 8, habitat: 'demersal', ident: 'Especie',
    traits: ['Translúcido y sin escamas: se llega a ver el hígado a través de la piel.', 'Depredador principal en su tramo de la fosa; come pequeños crustáceos.', 'Acumula TMAO y otras moléculas que estabilizan sus proteínas bajo presión.'],
    art: 'Ampliado ×1,6. Densidad exagerada.', sources: ['gerringer2017', 'jamstec2017', 'fbSwirei', 'uw2017'],
  },
  {
    id: 'hirondellea', scientific: 'Hirondellea gigas', common: 'Anfípodo hadal', group: 'Crustáceo · Amphipoda', required: true,
    intro: 'Tres centímetros de vida bajo una presión inmensa. Este crustáceo carroñero se protege con un gel de aluminio que obtiene del sedimento.',
    range: [8000, 10935], usual: [8000, 10935], rangeNote: 'Habita por debajo de 8 000 m, incluido el fondo del Abismo Challenger.', size: 'Unos 3 cm', length: 0.035, displayScale: 6,
    count: 40, school: true, habitat: 'demersal', ident: 'Especie',
    traits: ['Recubre su exoesqueleto con un gel de aluminio que extrae del sedimento.', 'Tiene enzimas que digieren restos vegetales, como madera hundida.', 'Carroñero: acude en masa a las trampas con cebo.'],
    art: 'Ampliado ×6. Enjambre simulado.', sources: ['kobayashi2019'],
  },
  {
    id: 'elpidiidae', scientific: 'Elpidiidae (familia)', common: 'Holoturia hadal', group: 'Holoturia · Elpidiidae', required: true,
    intro: 'Caminan despacio sobre patas tubulares y se alimentan del propio fango. En 2012 se vieron aquí, a casi once mil metros.',
    range: [10800, 10935], usual: [10908, 10908], rangeNote: 'Documentadas a 10 908 m en el Abismo Challenger. La familia también vive en otras fosas a menor profundidad.', size: 'Escala supuesta en el modelo', length: 0.12, displayScale: 3,
    count: 16, habitat: 'benthic', ident: 'Familia (sin especie asignada)',
    traits: ['Junto a anfípodos y xenofióforos componía la comunidad visible en el fondo durante la inmersión de 2012.', 'Caminan sobre pies tubulares alargados.', 'Procesan el sedimento para extraer la materia orgánica.'],
    art: 'Modelo genérico de la familia, ampliado ×3. No representa una especie concreta.', sources: ['gallo2015'],
  },
];
/** Estudiadas con cebo o con trampas cebadas: calamar gigante (Kubodera, 2004), pez caracol y anfípodos hadales. */
export const BAITED = ['architeuthis', 'swirei', 'hirondellea'];
export const SPECIES_BY_ID = Object.fromEntries(SPECIES.map((s) => [s.id, s]));

/** Rango en el que el simulador hace aparecer al animal: siempre dentro del documentado. */
export function spawnRange(s, night = false) {
  if (night && s.id === 'ceratoscopelus') return [20, 200]; // migración vertical diaria
  if (night && s.id === 'idiacanthus') return [100, 2000];
  if (s.id === 'idiacanthus') return [500, 2000]; // comportamiento diurno
  if (s.id === 'chauliodus') return [420, 1600];
  if (s.id === 'decapterus') return [15, 220];
  if (s.id === 'swirei') return [6198, 7966]; // hasta la captura más profunda, donde la identificación es segura
  return s.range;
}
