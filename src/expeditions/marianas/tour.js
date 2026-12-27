/**
 * Guion del modo documental. `alt` coloca el sumergible a esa altura del fondo; `depth`, a una cota fija. `yaw` fuerza el rumbo al llegar.
 * `meet` convoca a una especie a `at` metros por delante. `go` es la duración del trayecto en segundos de reloj.
 */
export const TOUR = [
  { title: 'Sobre la fosa', x: 0, z: 3200, depth: 0.55, go: 0, cam: 'cabin',
    text: 'Pacífico occidental, al suroeste de Guam. Bajo nuestro casco, cinco kilómetros y medio de agua. Y un poco más al norte, el fondo se hunde hasta casi once. Ante nosotros se abre la fosa de las Marianas: dos mil quinientos cincuenta kilómetros de silencio.' },
  { title: 'La capa iluminada', x: 6, z: 3190, depth: 55, go: 16, meet: 'decapterus', at: 13,
    text: 'Descendemos. En estos primeros doscientos metros, la luz todavía alimenta la vida. El agua apaga primero el rojo, y nos va dejando solos con el azul. A nuestro alrededor, un banco de macarelas se alimenta de zooplancton.' },
  { title: 'La penumbra', x: 0, z: 3170, depth: 620, go: 17, meet: 'chauliodus', at: 7,
    text: 'Seiscientos metros. Del sol solo queda un resplandor azul, allá arriba. Inmóvil, el pez víbora espera. Lleva su propio señuelo de luz en la aleta dorsal. Y las luces de su vientre no le sirven para ver: le sirven para desaparecer.' },
  { title: 'El calamar gigante', x: -10, z: 3150, depth: 860, go: 11, meet: 'architeuthis', at: 15,
    text: 'Durante siglos fue una leyenda de marineros. Nadie fotografió vivo a un calamar gigante, en su propio mundo, hasta 2004. Fue a novecientos metros, frente a las islas Ogasawara. Nuestro encuentro es una simulación, pero la profundidad es la verdadera.' },
  { title: 'Luces en la oscuridad', x: -10, z: 3140, depth: 1080, go: 10, meet: 'ceratoscopelus', at: 7,
    text: 'De día, los peces linterna se refugian aquí, en la oscuridad. Cuando cae la noche, suben a comer cerca de la superficie. Y antes del amanecer, regresan. Es la mayor migración animal del planeta. Ocurre cada día, y casi nadie la ve.' },
  { title: 'Agua sin sol', x: -120, z: 3190, depth: 2300, go: 15, meet: 'magnapinna', at: 13,
    text: 'Dos mil trescientos metros. El agua está a poco más de dos grados. Y de la noche surge una criatura extraña: el calamar de aletas grandes. Muy pocos lo han visto vivo. No sabemos qué come. Ningún otro calamar se ha visto tan abajo: a seis mil doscientos doce metros.' },
  { title: 'La medusa de Enigma', x: -730, z: 3500, depth: 3700, go: 17, meet: 'crossota', at: 6,
    text: 'Abril de 2016. Un robot submarino de NOAA recorre un monte sumergido de las Marianas. Y a tres mil setecientos metros, sus focos encuentran esto: una medusa del género Crossota. El monte que contemplamos es una recreación. La medusa, en cambio, existe.' },
  { title: 'La llanura abisal', x: 62, z: 3050, alt: 5, go: 17, meet: 'benthodytes', at: 9,
    text: 'Fondo a la vista. Nos posamos sobre un paisaje de una paciencia inmensa: ciento ochenta millones de años de sedimento, caído grano a grano. Por él avanza la holoturia Benthodytes marianensis. La ciencia no le dio nombre hasta 2018.' },
  { title: 'El borde de la fosa', x: 20, z: 2310, alt: 13, yaw: -2.2, go: 15, cam: 'chase', sonar: true,
    text: 'Hemos llegado al borde. Aquí, el suelo del Pacífico se dobla y empieza a hundirse bajo la placa de Filipinas. Al doblarse, se rompe en escalones. Donde no llegan nuestros focos, llega el sónar. Las laderas reales son mucho más suaves: hemos comprimido la distancia quince veces.' },
  { title: 'Los peces más profundos', x: 0, z: 1650, alt: 5, yaw: -Math.PI / 2, go: 16, meet: 'swirei', at: 7,
    text: 'Más de siete mil metros. Y todavía hay peces. El pez caracol de las Marianas no tiene escamas; su cuerpo es blando, casi transparente. Parece frágil. Y sin embargo, en este tramo de la fosa, él es el gran depredador.' },
  { title: 'Donde ya no hay peces', x: 0, z: 1230, alt: 5, yaw: Math.PI, go: 13, meet: 'hirondellea', at: 6,
    text: 'Hemos dejado atrás el mundo de los peces. Ninguno se ha visto por debajo de ocho mil trescientos treinta y seis metros. Aquí reinan los anfípodos. El más conocido, Hirondellea gigas, se cubre con un gel de aluminio que toma del propio fango.' },
  { title: 'El embudo', x: 0, z: 440, alt: 14, go: 17, sonar: true,
    text: 'Las paredes se cierran a nuestro alrededor. Todo lo que cae del océano acaba aquí: fango, restos, materia orgánica. El agua se templa un poco al bajar. No es el calor de la Tierra. Es la presión, que la comprime.' },
  { title: 'Abismo Challenger', x: 0, z: 9, alt: 4.2, go: 17, meet: 'elpidiidae', at: 8, cam: 'orbit', radius: 10, height: 2.6, final: true,
    text: 'Diez mil novecientos treinta y cinco metros, con un margen de seis. Sobre nosotros pesa una presión más de mil cien veces mayor que la de la superficie. Y aquí, donde nada parecía posible, en 2012 se vieron holoturias, anfípodos y xenofióforos. En el lugar más profundo que conocemos, la vida nos estaba esperando.' },
];
