/**
 * Artículos de Wikipedia de cada especie y zona. `facts` son datos resumidos con palabras propias a partir de la copia
 * consultada en `seen`; funcionan sin conexión. `differs` avisa cuando Wikipedia no coincide con las fuentes del catálogo.
 */
export const WIKI = {
  decapterus: { lang: 'es', title: 'Decapterus macarellus', seen: '2025-04-08', facts: ['Familia de los carángidos.', 'Los machos rondan los 46 cm como máximo.', 'Vive en el Atlántico, el Índico y el Pacífico oriental.'] },
  ceratoscopelus: { lang: 'es', title: 'Ceratoscopelus warmingii', seen: '2025-04-08', facts: ['Lo describió Lütken en 1892.', 'De día está entre 700 y 1 500 m; de noche, entre 20 y 200 m.', 'Mide unos 8 cm.'] },
  chauliodus: { lang: 'es', title: 'Chauliodus sloani', seen: '2025-04-08', facts: ['Come peces, sobre todo peces linterna, y crustáceos.', 'Pone huevos.', 'Lo cazan merluzas, delfines y el reloj anaranjado.'], differs: 'Wikipedia lo sitúa a 4 000-4 700 m. FishBase, la fuente del catálogo, indica que lo habitual es 494-1 000 m.' },
  idiacanthus: { lang: 'en', title: 'Idiacanthus fasciola', seen: '2026-11-09', facts: ['Lo describió Peters en 1877.', 'Vive en todo el mundo, entre 40° N y 54° S.', 'Su conservación se considera de preocupación menor.'], differs: 'Wikipedia da 38 cm para la hembra y 15 cm para el macho. El catálogo sigue otras fuentes: hasta 49 cm y de 3 a 7 cm.' },
  architeuthis: { lang: 'es', title: 'Architeuthis', seen: '2025-04-08', facts: ['Sus ojos llegan a 25 cm de diámetro.', 'Se le calculan hasta 13 m a las hembras y 10 m a los machos.', 'Steenstrup le puso nombre en 1857.'] },
  magnapinna: { lang: 'es', title: 'Magnapinna', seen: '2025-04-08', facts: ['El nombre significa «aleta grande» en latín.', 'La familia se describió en 1998, con tres ejemplares.', 'Se ha detectado en varios océanos.'], differs: 'Wikipedia habla de más de 7 m. El catálogo usa la medida de MBARI: hasta 6,4 m.' },
  crossota: { lang: 'en', title: 'Crossota', seen: '2026-09-04', facts: ['El género se estableció en 1902.', 'Reúne cinco especies descritas.', 'Pasa toda la vida flotando: no tiene fase de pólipo fijo.'] },
  benthodytes: { lang: 'en', title: 'Benthodytes', seen: '2026-09-04', facts: ['Théel describió el género en 1882.', 'El grupo se conoció gracias al viaje del HMS Challenger.', 'Varias especies sirven para vigilar el impacto de la minería submarina.'] },
  swirei: { lang: 'es', title: 'Pseudoliparis swirei', seen: '2025-04-08', facts: ['Se dio a conocer a finales de 2017.', 'Vive a unos 8 000 m de profundidad.', 'Come pequeños crustáceos.'], differs: 'Wikipedia da unos 20 cm de largo. La descripción científica de 2017 llega a 28,8 cm.' },
  hirondellea: { lang: 'en', title: 'Hirondellea gigas', seen: '2026-12-21', facts: ['La describieron Birstein y Vinogradov en 1955.', 'El robot Kaikō recogió ejemplares en el Abismo Challenger.', 'Se discute a qué familia pertenece.'] },
  elpidiidae: { lang: 'en', title: 'Elpidiidae', seen: '2026-11-23', facts: ['Las llaman «cerdos de mar».', 'La familia reúne 13 géneros.', 'Su cuerpo translúcido se deshace en agua templada.'] },
  surface: { lang: 'es', title: 'Océano Pacífico', seen: '2025-04-09', facts: ['Ocupa unos 155,6 millones de km².', 'Su profundidad media es de unos 4 270 m.', 'Magallanes lo llamó así por la calma que encontró.'] },
  epipelagic: { lang: 'es', title: 'Zona epipelágica', seen: '2025-04-08', facts: ['Va de la superficie a unos 200 m.', 'Es donde el sol permite la fotosíntesis.', 'Aquí viven arenques, sardinas y atunes.'] },
  mesopelagic: { lang: 'es', title: 'Zona mesopelágica', seen: '2025-04-08', facts: ['Ocupa la franja de 200 a 1 000 m.', 'Entra algo de sol, pero no basta para la fotosíntesis.'] },
  bathypelagic: { lang: 'es', title: 'Zona batial', seen: '2026-08-26', facts: ['Ocupa la franja de 1 000 a 4 000 m.', 'Muchos de sus animales son negros o rojos: sin sol, el rojo parece negro.', 'Escasea la comida y muchos animales gastan muy poca energía.'] },
  abyssal: { lang: 'es', title: 'Zona abisal', seen: '2025-04-08', facts: ['Se extiende entre 4 000 y 6 000 m.', 'Cubre más del 70 % del fondo oceánico.', 'Hay arañas de mar de más de metro y medio.'] },
  hadal: { lang: 'es', title: 'Zona hadal', seen: '2025-04-08', facts: ['Empieza a unos 6 000 m, en las fosas.', 'Debe su nombre a Hades, dios griego del inframundo.', 'Sus vertebrados más comunes son los peces caracol.'] },
  challenger: { lang: 'es', title: 'Abismo Challenger', seen: '2025-04-09', facts: ['Se llama así por el HMS Challenger, que sondeó la fosa en 1875.', 'El robot Nereus bajó en 2009.', 'El sumergible chino Fendouzhe llegó en 2020.'], differs: 'Wikipedia da entre 10 902 y 10 929 m. El simulador usa la medida de 2021: 10 935 ± 6 m.' },
};
export const wikiUrl = ({ lang, title }) => `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title.replaceAll(' ', '_'))}`;
