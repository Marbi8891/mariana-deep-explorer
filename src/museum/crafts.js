/**
 * Museo de sumergibles. `build` devuelve la maqueta en metros, con la proa hacia +Z. Solo se modelan naves históricas, cuyo
 * diseño es de dominio público, y el sumergible propio; las modernas tienen ficha con datos y fuentes, sin maqueta.
 * `size` es [largo, ancho, alto] en metros y lo comprueba tests/museum.test.js contra la geometría.
 */
export const CRAFTS = [
  {
    id: 'turtle', name: 'La Tortuga', year: '1775', who: 'David Bushnell, Estados Unidos', size: [2.3, 1.2, 1.8], crew: '1 persona', depth: 'Sin dato fiable',
    text: 'Dos conchas de roble calafateadas con alquitrán. Un solo tripulante movía a mano o con el pie una hélice en la proa y otra vertical. Es el primer sumergible del que consta que se usó en combate, en 1776, sin éxito.',
    note: 'Las medidas varían según la fuente. Se usa la de los documentos de la época que conserva la Marina de EE. UU.: unos 2,3 m de largo y 1,8 m de alto.',
    sources: [['Marina de EE. UU.: documentos navales sobre la Tortuga', 'https://history.navy.mil/research/library/online-reading-room/title-list-alphabetically/s/submarine-turtle-naval-documents.html'], ['Smithsonian Magazine: el arma secreta de Bushnell', 'https://www.smithsonianmag.com/history/to-defeat-the-royal-navy-during-the-american-revolution-a-rebel-inventor-designed-a-secret-weapon-a-bomb-carrying-submarine-180989400/']],
  },
  {
    id: 'ictineo', name: 'Ictíneo II', year: '1864', who: 'Narcís Monturiol, España', size: [17, 3, 3.5], crew: 'Hasta 20 personas', depth: 'Unos 30 m',
    text: 'Casco doble de madera de olivo, reforzado con roble y forrado de cobre. Monturiol lo pensó para proteger a los pescadores de coral. En 1867 probó un motor químico que daba calor y oxígeno a la vez: podía navegar sin tomar aire de fuera.',
    note: 'Hay dos juegos de medidas publicados: 14 × 2 × 3 m y 17 × 3 × 3,5 m. La maqueta usa el segundo. El original se desguazó en 1868.',
    sources: [['Xataka: historia del Ictíneo II', 'https://www.xataka.com/historia-tecnologica/ictineo-ii-primer-submarino-motor-a-vapor-fue-espanol-salio-puerto-barcelona'], ['Autonoción: el submarino de Monturiol y el S-82', 'https://www.autonocion.com/ictineo-ii-monturiol-submarino-motor-sin-aire-s-82-armada/'], ['Wikipedia: Ictíneo II', 'https://en.wikipedia.org/wiki/Ict%C3%ADneo_II'], ['Low-tech Magazine: The Ictíneo', 'https://solar.lowtechmagazine.com/2008/08/a-steam-powered-submarine-the-ictineo']],
  },
  {
    id: 'peral', name: 'Submarino Peral', year: '1888', who: 'Isaac Peral, España', size: [22, 2.87, 3.9], crew: '11 personas', depth: 'Sin dato fiable',
    text: 'Casco de acero, energía eléctrica guardada en acumuladores y dos motores de 30 caballos. Dos hélices de eje vertical lo mantenían a la profundidad deseada. Llevaba periscopio y un tubo lanzatorpedos en la proa. El original se puede visitar en el Museo Naval de Cartagena.',
    note: 'Eslora y manga publicadas: 22 × 2,87 m. La altura incluye la torreta y el periscopio, y es aproximada.',
    sources: [['FECYT: el submarino de Isaac Peral cumple 125 años', 'https://fecyt.es/system/files/2024-08/elsubmarinod_isaacperalcumple125anos.pdf'], ['Museo Naval: Isaac Peral y el primer submarino eléctrico', 'https://artsandculture.google.com/story/zQXxety-tI4XIQ'], ['Defensa.com: características del Peral', 'https://www.defensa.com/laminas-historicas/torpedero-submarino-peral-1889']],
  },
  {
    id: 'bathysphere', name: 'Batisfera', year: '1930', who: 'Otis Barton y William Beebe, Estados Unidos', size: [1.8, 1.45, 1.9], crew: '2 personas', depth: '923 m, en 1934',
    text: 'Una esfera de acero de 1,45 m de diámetro colgada de un cable. No podía moverse sola. Por sus ventanas de cuarzo fundido, de casi ocho centímetros de grosor, se vieron por primera vez animales de las profundidades en su propio mundo.',
    note: 'Diámetro y ventanas, según el artículo del propio Barton. El color es aproximado.',
    sources: [['Barton: The Bathysphere, International Hydrographic Review', 'https://journals.lib.unb.ca/index.php/ihr/article/download/28513/1882521268/1882521516'], ['Lemelson-MIT: Otis Barton', 'https://lemelson.mit.edu/resources/otis-barton'], ['American Physical Society: la inmersión récord de 1934', 'https://www.aps.org/apsnews/2018/08/dive-bathysphere-barton-beebe']],
  },
  {
    id: 'mde', name: 'MDE-01', year: '2026', who: 'Tu sumergible en este simulador', size: null, crew: '3 plazas', depth: '11 000 m, simulados',
    text: 'Diseño propio. Reúne lo que comparten los vehículos de máxima profundidad: esfera de titanio, espuma sintáctica, propulsores entubados, lastres y brazos hidráulicos.',
    note: 'No existe: es una invención de este programa.', sources: [],
  },
];

/** Naves modernas: solo ficha. */
export const RECORDS = [
  { name: 'Trieste', year: '1960', text: 'Una esfera de acero bajo un flotador de 18 m lleno de gasolina. Jacques Piccard y Don Walsh fueron en él los primeros en llegar al Abismo Challenger.', source: ['Marina de EE. UU.: Trieste', 'https://www.history.navy.mil/research/histories/ship-histories/danfs/t/trieste.html'] },
  { name: 'Alvin', year: 'En servicio', text: 'Su esfera actual es de titanio, de unos 7,6 cm de grosor, preparada para 6 500 m. Lleva siete propulsores y dos brazos.', source: ['WHOI: recorrido por el Alvin', 'https://www.whoi.edu/home/interactive/alvin60th/alvin60th-tour.html'] },
  { name: 'Titan', year: '2023', text: 'Tenía un casco cilíndrico de fibra de carbono. Implosionó camino del Titanic y murieron sus cinco ocupantes. La investigación concluyó que el casco no cumplía la resistencia necesaria y que ya estaba dañado.', source: ['CBS News: conclusiones de la NTSB', 'https://www.cbsnews.com/news/titan-submersible-damaged-previous-dives-fatal-implosion-ntsb-report'] },
];
