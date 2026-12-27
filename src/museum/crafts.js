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

const WIKI_DRESS = ['Wikipedia: Standard diving dress', 'https://en.wikipedia.org/wiki/Standard_diving_dress'];
const BODY = 'La figura es una persona de 1,75 m con el equipo puesto; sus medidas son aproximadas y las formas están recreadas.';

/** Buzos por orden histórico. Equipo genérico: ninguno copia una pieza con marca. */
export const DIVERS = [
  {
    id: 'apnea', name: 'Pescador de esponjas', year: 'Antigüedad', who: 'Mar Egeo', size: [0.53, 0.6, 1.86], depth: '83 m, en 1913',
    text: 'Bajaba a pulmón, agarrado a una piedra plana de mármol o granito de entre 8 y 14 kg. Desde la barca tiraban del cabo para subirlo. La técnica viene de la Grecia antigua. En 1913, Stathis Hatzis localizó así el ancla de un barco de guerra italiano.',
    note: `Se buceaba sin ropa; aquí lleva un paño. Otras fuentes dan 88 m para la inmersión de 1913. ${BODY}`,
    sources: [['Wikipedia: Skandalopetra diving', 'https://en.wikipedia.org/wiki/Skandalopetra_diving'], ['Divers Alert Network: The Story of Sponge Divers', 'https://dan.org/alert-diver/article/the-story-of-sponge-divers/'], ['Greek Reporter: Stathis Hatzis', 'https://greekreporter.com/2024/07/13/hatzis-greek-diving-legend/']],
  },
  {
    id: 'lethbridge', name: 'Máquina de Lethbridge', year: '1715', who: 'John Lethbridge, Inglaterra', size: [1.87, 0.81, 1.93], depth: 'Unos 15 m sin filtraciones',
    text: 'Un barril de madera con aros de hierro. El buzo iba tumbado boca abajo, con los brazos fuera por dos agujeros con manguitos de cuero, y miraba por un cristal de diez centímetros. Respiraba solo el aire encerrado. Lethbridge recuperó con ella tesoros de barcos hundidos.',
    note: 'Largo, diámetros y cristal, según la descripción del propio Lethbridge. El alto incluye los brazos y el cabo. La forma de las sujeciones está recreada.',
    sources: [['History Today: John Lethbridge, Diver', 'https://www.historytoday.com/archive/john-lethbridge-diver'], ['Amusing Planet: la máquina de Lethbridge', 'https://www.amusingplanet.com/2018/12/john-lethbridges-diving-machine.html']],
  },
  {
    id: 'siebe', name: 'Escafandra clásica', year: '1837', who: 'Augustus Siebe, Reino Unido', size: [0.66, 0.83, 1.95], depth: 'Hasta 180 m, con mezcla de gases',
    text: 'Casco de cobre sellado a un traje de lona impermeable, con aire bombeado desde la superficie. El modelo de doce pernos se fabricó de 1837 a 1975. El equipo completo podía pesar hasta cien kilos, para vencer la flotación.',
    note: BODY,
    sources: [['Museo de Queensland: casco de doce pernos', 'https://collections.qm.qld.gov.au/objects/SH31469/diving-helmet'], ['Museo Marítimo Nacional de Australia: traje de buzo', 'https://collections.sea.museum/objects/44581/standard-diving-dress-suit'], ['Google Arts & Culture: equipo de buceo, 1873', 'https://artsandculture.google.com/asset/equipamiento-de-buceo/LgFwawuf3O6T7Q'], WIKI_DRESS],
  },
  {
    id: 'aerophore', name: 'Aeróforo', year: '1864', who: 'Benoît Rouquayrol y Auguste Denayrouze, Francia', size: [0.7, 0.82, 1.9], depth: 'Sin dato fiable',
    text: 'El primer equipo de buceo que daba aire solo al aspirar. Un depósito metálico a la espalda, alimentado desde la superficie, pasaba por un regulador que igualaba la presión. Es el antepasado directo del regulador moderno.',
    note: `La careta y el arnés están recreados a partir de descripciones. ${BODY}`,
    sources: [['International Scuba Diving Hall of Fame: Rouquayrol y Denayrouze', 'https://isdhf.visitcaymanislands.com/hall-of-fame/members/benoit-rouquayrol-and-auguste-denayrouze'], ['Wikipedia: Auguste Denayrouze', 'https://en.wikipedia.org/wiki/Auguste_Denayrouze']],
  },
  {
    id: 'armour', name: 'Armadura articulada', year: '1882', who: 'Alphonse y Théodore Carmagnolle, Francia', size: [0.51, 0.91, 1.91], depth: 'Pensada para más de 60 m',
    text: 'Una armadura de acero para que el buzo no sufriera la presión, con articulaciones hechas de casquetes de esfera y un casco con veinte mirillas pequeñas. Las juntas dejaban pasar el agua y nunca funcionó bien, pero la idea volvió en los trajes rígidos del siglo XX.',
    note: 'El Museo de la Marina de París, que conserva el original, da unos 260 kg y 20 mirillas; otras fuentes dicen 380 kg y 25. Se siguen los datos del museo. Las medidas son aproximadas y las formas, recreadas.',
    sources: [['Musée national de la Marine: escafandra Carmagnolle', 'https://www.musee-marine.fr/en/collections/paris/carmagnolle-brothers-diving-suit.html'], ["Grace's Guide: Carmagnolle Brothers", 'https://gracesguide.co.uk/Carmagnolle_Brothers']],
  },
  {
    id: 'autonomous', name: 'Buzo autónomo', year: '1943', who: 'Jacques Cousteau y Émile Gagnan, Francia', size: [0.68, 0.65, 1.76], depth: 'Hasta 68 m',
    text: 'Por primera vez el buzo dejó de depender de la superficie de forma práctica y segura. Llevaba el aire comprimido a la espalda y un regulador se lo daba al aspirar, a la presión del agua. En 1943, Cousteau, Tailliez y Dumas hicieron más de quinientas inmersiones de prueba.',
    note: BODY,
    sources: [['National Geographic: el hombre que enseñó a respirar bajo el agua', 'https://www.nationalgeographic.com/history/article/the-man-who-taught-humans-to-breathe-like-fish'], ['EBSCO: Cousteau y Gagnan desarrollan la escafandra autónoma', 'https://www.ebsco.com/research-starters/history/cousteau-and-gagnan-develop-aqualung']],
  },
  {
    id: 'technical', name: 'Buzo técnico', year: 'Hoy', who: 'Circuito cerrado', size: [0.77, 0.68, 1.75], depth: 'Depende de los gases y la formación',
    text: 'El equipo recoge el aire que se expulsa, le quita el dióxido de carbono, repone el oxígeno gastado y lo devuelve. Casi no suelta burbujas y el gas dura mucho más. El traje seco aísla del frío y las botellas laterales son la reserva.',
    note: `Diseño genérico propio, sin marca. ${BODY}`,
    sources: [['NOAA Ocean Exploration: buceo con circuito cerrado', 'https://oceanexplorer.noaa.gov/explorations/11bermuda/background/rebreather/rebreather.html']],
  },
];

/** Naves modernas: solo ficha. */
export const RECORDS = [
  { name: 'Trieste', year: '1960', text: 'Una esfera de acero bajo un flotador de 18 m lleno de gasolina. Jacques Piccard y Don Walsh fueron en él los primeros en llegar al Abismo Challenger.', source: ['Marina de EE. UU.: Trieste', 'https://www.history.navy.mil/research/histories/ship-histories/danfs/t/trieste.html'] },
  { name: 'Alvin', year: 'En servicio', text: 'Su esfera actual es de titanio, de unos 7,6 cm de grosor, preparada para 6 500 m. Lleva siete propulsores y dos brazos.', source: ['WHOI: recorrido por el Alvin', 'https://www.whoi.edu/home/interactive/alvin60th/alvin60th-tour.html'] },
  { name: 'Titan', year: '2023', text: 'Tenía un casco cilíndrico de fibra de carbono. Implosionó camino del Titanic y murieron sus cinco ocupantes. La investigación concluyó que el casco no cumplía la resistencia necesaria y que ya estaba dañado.', source: ['CBS News: conclusiones de la NTSB', 'https://www.cbsnews.com/news/titan-submersible-damaged-previous-dives-fatal-implosion-ntsb-report'] },
];
