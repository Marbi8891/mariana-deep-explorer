/**
 * Puntos de interés. x/z en metros del simulador; `depth` fija la cota, `ground: true` lo apoya en el relieve.
 * La ubicación es simulada; el texto describe fenómenos documentados o de libro de texto.
 */
export const POIS = [
  { id: 'dcm', name: 'Máximo profundo de clorofila', x: 40, z: 3160, depth: 120, sample: 'Agua · fitoplancton', prov: 'artistic',
    text: 'En los océanos tropicales el fitoplancton no abunda en la superficie, donde faltan nutrientes, sino más abajo, hacia los 100-150 m, donde aún llega luz y empiezan a llegar nutrientes desde el fondo.' },
  { id: 'dsl', name: 'Capa de dispersión profunda', x: -50, z: 3140, depth: 520, sample: 'Agua · zooplancton', prov: 'artistic',
    text: 'Los primeros sónares detectaron un «falso fondo» que subía de noche y bajaba de día. Eran animales: peces linterna, calamares y crustáceos en la mayor migración diaria del planeta.' },
  { id: 'twilight', name: 'Fin de la penumbra', x: 30, z: 3110, depth: 1000, sample: 'Agua', prov: 'estimated',
    text: 'A partir de unos 1 000 m la luz del sol deja de ser útil para ver. El modelo de este simulador estima aquí menos de una diezmilmillonésima parte de la luz de superficie.' },
  { id: 'seamount', name: 'Ladera de monte submarino', x: -760, z: 3560, ground: true, sample: 'Roca volcánica', prov: 'artistic',
    text: 'La placa del Pacífico lleva montes submarinos hacia la fosa. Donde uno grande llega a la zona de subducción, la fosa es menos profunda. Este monte es una recreación, no un relieve cartografiado.', sources: ['noaaGeology'] },
  { id: 'nodules', name: 'Campo de nódulos polimetálicos', x: 70, z: 3040, ground: true, sample: 'Nódulo de manganeso', prov: 'artistic',
    text: 'En llanuras abisales con muy poca sedimentación se forman nódulos de hierro y manganeso que crecen unos milímetros por millón de años. Su presencia en este punto exacto es una recreación.' },
  { id: 'faults', name: 'Fallas de flexión de la placa', x: 20, z: 2330, ground: true, sample: 'Basalto alterado', prov: 'artistic',
    text: 'Al doblarse para hundirse, la placa del Pacífico se fractura en escalones. Es de las cortezas oceánicas más antiguas que existen: unos 180 millones de años.', sources: ['nceiTrench', 'noaaGeology'] },
  { id: 'fishlimit', name: 'El límite de los peces', x: 0, z: 1285, ground: true, sample: 'Agua hadal', prov: 'measured',
    text: 'El pez más profundo confirmado se filmó a 8 336 m en la fosa de Izu-Ogasawara. NOAA considera improbable que ningún pez viva por debajo de unos 8 400 m, por los efectos de la presión.', sources: ['noaaFish'] },
  { id: 'ooze', name: 'Embudo de sedimento', x: 60, z: 420, ground: true, sample: 'Sedimento fino', prov: 'artistic',
    text: 'La forma en V de la fosa canaliza hacia el eje el sedimento y la materia orgánica que resbala por las laderas, a menudo empujada por terremotos. El fondo recibe más alimento del que cabría esperar.' },
  { id: 'xeno', name: 'Xenofióforos', x: -70, z: 40, ground: true, sample: 'Testigo de sedimento', prov: 'measured',
    text: 'Organismos de una sola célula que alcanzan varios centímetros y construyen su cubierta con partículas del fondo. Se vieron a 10 908 m en el Abismo Challenger durante la inmersión de 2012.', sources: ['gallo2015'] },
  { id: 'challenger', name: 'Abismo Challenger', x: 0, z: 0, ground: true, sample: 'Testigo del punto más profundo', prov: 'measured', final: true,
    text: 'La mayor profundidad observada es de 10 935 ± 6 m. El Trieste llegó en 1960 con Piccard y Walsh; en 2012 James Cameron bajó solo, en 2 horas y 36 minutos.', sources: ['greenaway2021', 'cameron2012'] },
  { id: 'mudvolcano', name: 'Volcán de lodo de serpentinita', x: 380, z: -2720, ground: true, sample: 'Lodo de serpentinita', prov: 'artistic',
    text: 'Entre la fosa y el arco volcánico, el agua que libera la placa hundida transforma el manto en serpentinita, que asciende como lodo. Aquí están los mayores volcanes de lodo de la Tierra.', sources: ['fryer2020', 'noaaGeology'] },
];
