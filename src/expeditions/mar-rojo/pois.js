/**
 * Puntos de interés. x/z en metros del simulador; `depth` fija la cota, `ground: true` lo apoya en el relieve.
 * La ubicación es simulada salvo la del lago principal; el texto describe lo publicado.
 */
export const POIS = [
  { id: 'reefwall', name: 'Pared del arrecife', x: 1906, z: 20, ground: true, sample: 'Arena de coral', prov: 'measured',
    text: 'El arrecife saudí del golfo es una franja pegada a una costa que cae casi a pico. El golfo es mucho más estrecho y profundo que el resto del mar Rojo.', sources: ['unesco2024'] },
  { id: 'lastlight', name: 'El último coral con luz', x: 1762, z: 90, ground: true, sample: 'Fragmento de coral', prov: 'measured',
    text: 'Los corales con algas llegan aquí hasta unos 80-102 m. Hacia los 90-110 m el fondo se quiebra, la pared queda en sombra y desaparecen.', sources: ['rariphotic2025'] },
  { id: 'darkreef', name: 'Arrecife sin luz', x: 1719, z: -40, ground: true, sample: 'Coral sin algas', prov: 'measured',
    text: 'Entre 110 y 200 m, tres corales sin algas construyen su propio arrecife: montículos de hasta 3 m de alto, repisas y colgantes. Se descubrió en esta costa y se describió en 2025.', sources: ['rariphotic2025'] },
  { id: 'warm', name: 'El agua que no se enfría', x: 1500, z: 30, depth: 300, sample: 'Agua', prov: 'measured',
    text: 'En el océano, a 1 000 m el agua ronda los 4 °C. Aquí se midieron 21,33 °C constantes entre 1 200 y 1 769 m. El mar Rojo es un mar profundo sin frío.', sources: ['purkis2022', 'warming2024'] },
  { id: 'layers', name: 'Capas de peces', x: 1050, z: -30, depth: 600, sample: 'Agua · zooplancton', prov: 'measured',
    text: 'Los sónares ven en el mar Rojo dos capas de animales entre 400 y 800 m. Más del 95 % de sus peces sube cada noche hacia la superficie; en otros mares lo hace entre el 20 y el 90 %.', sources: ['dsl2023'] },
  { id: 'pella', name: 'El Pella y el calamar', x: 931, z: 40, ground: true, sample: 'Agua', prov: 'measured',
    text: 'En 2020 una expedición encontró a unos 850 m el transbordador Pella, hundido en 2011 tras un incendio. Mientras lo grababan apareció un calamar de unos dos metros. El pecio está en otro punto del golfo y aquí no se muestra.', sources: ['semanaPella', 'iflsPella', 'livescience2021'] },
  { id: 'fault', name: 'Talud de la falla', x: 374, z: -60, ground: true, sample: 'Roca del talud', prov: 'measured',
    text: 'Es la ladera más empinada y más profunda del golfo: más de 35° y más de 1 700 m. La abrieron las fallas por las que Arabia se desliza junto al Sinaí.', sources: ['purkis2022'] },
  { id: 'seep', name: 'Bloque que rezuma', x: 47, z: 62, ground: true, sample: 'Salmuera filtrada', prov: 'measured',
    text: 'La salmuera brota del pie del talud, hasta 5 m por encima del lago, y baja hacia él. Las manchas de microbios marcan su camino.', sources: ['purkis2022'] },
  { id: 'shore', name: 'Una orilla bajo el mar', x: -31, z: -20, ground: true, sample: 'Tapiz de microbios', prov: 'measured',
    text: 'Junto a la salmuera hay una franja naranja que se inunda a menudo; detrás, otra gris de uno a dos metros. Las dos son microbios. En los 20 cm más próximos a la interfaz se apiña el bivalvo Apachecorbula muriatica.', sources: ['purkis2022'] },
  { id: 'archive', name: 'Archivo de catástrofes', x: 4, z: 112, ground: true, sample: 'Testigo de sedimento', prov: 'measured',
    text: 'Sin oxígeno no hay animales que remuevan el fango, y las capas quedan intactas. Un testigo de este lago guarda unos 1 200 años: riadas, terremotos y unas diez capas gruesas que los autores atribuyen a tsunamis.', sources: ['purkis2022'] },
  { id: 'brinepool', name: 'Lago de salmuera', x: 0, z: 0, ground: true, sample: 'Salmuera', prov: 'measured', final: true,
    text: 'Mide 260 por 70 m y unos 6 m de hondo en el centro. Tiene 160 gramos de sal por kilo, cuatro veces más que el agua que lo cubre, y nada de oxígeno. Es tan densa que el robot que la descubrió pudo posarse encima.', sources: ['purkis2022'] },
];
