# Arquitectura

## Módulos

| Carpeta | Responsabilidad | Depende de Three.js |
|---|---|---|
| `expeditions/` | Una carpeta por lugar: zonas, relieve, agua, especies, documental, fuentes ([detalle](EXPEDICIONES.md)) | No |
| `scientific-data/` | Etiquetas de procedencia | No |
| `physics/` | Agua de mar, relieve, dinámica del sumergible, ruido | No |
| `core/` | Renderizador, calidad, óptica del agua, coordinador `App` | Sí |
| `scenes/` | `ExpeditionScene`: reúne todo lo que se ve | Sí |
| `ocean/` | Superficie, luz, partículas, relieve, buque | Sí |
| `submarine/` | Modelo, focos, cámaras | Sí |
| `creatures/` | Modelos, animación, comportamiento, visor de ficha | Sí |
| `navigation/` | Teclado, ratón, táctil, guion y piloto del documental | Solo vectores |
| `interactions/` | Escáner, balizas, registro de descubrimientos y muestras | Balizas |
| `hud/` | Instrumentos, panel científico, mapa, diálogos | Solo proyección |
| `audio/` | Síntesis con Web Audio | No |
| `assets/` | Generadores de geometría y texturas | Sí |

`expeditions/` y `physics/` se ejecutan en Node: por eso las pruebas no necesitan navegador.

## Un fotograma

`Engine` → `App.frame` → entrada o piloto automático → `SubDynamics` → cámara → `ExpeditionScene.update` (agua, focos, relieve, fauna, balizas) → eventos (zona, escáner, avisos) → HUD a 10 Hz → posprocesado.

## Decisiones

**ADR-1. Vertical 1:1 y horizontal comprimida ×15.** Aceptada. Contexto: las laderas reales ocupan decenas de kilómetros con poca pendiente. Opciones: escala real, compresión uniforme o solo horizontal. Razón: la profundidad, la presión y las cotas de la fauna deben ser exactas; el paseo horizontal, no. Consecuencia: las laderas se ven mucho más abruptas. Se avisa en el mapa, en la narración y en «Qué es real y qué es simulado».

**ADR-2. Se acelera el reloj, no el sumergible.** Aceptada. El casco no supera 2,5 m/s y ×1 a ×60 comprimen el tiempo de expedición. Velocidad, tiempo y profundidad quedan coherentes entre sí. Contrapartida: los animales se mueven en tiempo real y el ritmo baja solo cerca del fondo.

**ADR-3. JavaScript con módulos ES, sin React ni TypeScript.** Aceptada. La interfaz son unos pocos paneles y el estado vive en la simulación: un framework añadiría una segunda fuente de verdad. Contrapartida: no hay comprobación de tipos; la cubren en parte JSDoc, ESLint y las pruebas.

**ADR-4. Todo procedural.** Aceptada. Sin licencias que gestionar ni descargas. Contrapartida: la fauna es reconocible pero no fotorrealista. Para usar modelos GLB basta con sustituir `build` en `creatures/models.js`; el material espera los atributos `aFlex`, `aGlow` y `color`.

**ADR-5. Óptica del agua en `ShaderChunk`.** Aceptada. Un único punto da a todos los materiales atenuación por color. Contrapartida: depende de nombres internos de Three.js, así que hay que revisar `core/waterShader.js` al subir de versión.

**ADR-6. Embarque por escotilla y salida en cabina.** Aceptada. El encargo pide «entrar en un sumergible». La cámara sube, la tapa se abre, se baja por el pozo y se aparece en la cabina. Dura unos 5 s, se puede omitir y con `prefers-reduced-motion` se reduce a un fundido. El interior usa materiales *matcap*: queda sombreado sin añadir luces al resto de la escena. El pozo se calcula en el shader, sin abrir un hueco en la malla del casco.

**ADR-7. Pieles procedurales en lugar de modelos GLB.** Aceptada, revisable. No se encontró un juego completo de modelos con licencia compatible para las once especies. Cada piel (escamas, placas, cromatóforos, verrugas, gelatina, cutícula) se calcula por píxel en `creatures/material.js` y se desvanece con la distancia.

**ADR-8. Narración grabada en lugar de la voz del navegador.** Aceptada. La voz del navegador cambiaba según el equipo y solía ser robótica. Ahora hay 24 locuciones en dos voces, unos 3,5 MB en total; en `dist/` cada una se descarga al necesitarla. Contrapartida: si cambia un texto hay que regrabarlo, y el archivo autónomo pasa de 1,2 a unos 5,7 MB.

**ADR-9. Mandos rediseñados para quien no juega.** Aceptada. A y D giran en lugar de desplazar, ↑ y ↓ suben y bajan, el ratón gira arrastrando sin capturar el cursor y G activa un piloto automático que usa los mismos ejes que la persona. Contrapartida: el desplazamiento lateral pasa a Z y X, y girar mucho exige varios arrastres.

**ADR-10. Funciones de juego sin supervivencia.** Aceptada. Misiones, cebo, foto, noche, cuestionario y guardado se apoyan en datos y sistemas que ya existían. Se descartan batería, oxígeno y daños: castigarían a quien viene a aprender. También multijugador y realidad virtual, por coste frente a valor. Contrapartida: el guardado vive en un solo navegador.

**ADR-11. Wikipedia como complemento, no como fuente.** Aceptada. Las fichas siguen apoyándose en bases de datos y artículos científicos; Wikipedia añade contexto y se avisa cuando no coincide. Los datos incluidos funcionan siempre; la consulta en directo solo es posible fuera de un iframe aislado. Contrapartida: los resúmenes incluidos envejecen y hay que revisarlos a mano (`seen` en `wikipedia.js`).

**ADR-12. `App` coordina y delega.** Aceptada. El ritmo del tiempo (`TimeKeeper`) y la memoria de la inmersión (`DiveRecorder`) salen de `App` porque son reglas propias que se pueden probar sin navegador. No se introduce un bus de eventos ni un gestor de estado: con un solo coordinador, el flujo se sigue leyendo de arriba abajo.

**ADR-13. Política de seguridad de contenido.** Aceptada. Se inyecta al compilar: solo código propio, y de fuera únicamente Wikipedia. Los estilos en línea se permiten porque GSAP y el HUD los usan para animar. GitHub Pages no admite cabeceras propias, así que va en una etiqueta `meta`, que no cubre `frame-ancestors`. El archivo autónomo no la lleva: su código está incrustado.

**ADR-14. Sumergible propio y no copia de uno real.** Aceptada. Se modela la ingeniería común de los vehículos de máxima profundidad, con fuentes, sin reproducir el diseño de ningún fabricante. Los acabados (juntas, suciedad, vetas del titanio, reflejos de sol) se calculan por píxel, sin texturas. `Kit` funde cientos de piezas en una malla por acabado. Contrapartida: el modelo pasa de 50 000 a unos 170 000 triángulos.

**ADR-15. Un motor y una carpeta de datos por expedición.** Aceptada, 27 de diciembre de 2026.
Opciones: A) una copia del código por lugar; B) parámetros sueltos repartidos por el motor; C) un objeto `place` con todo lo del lugar. Se elige C. La expedición se fija una vez, antes de cargar el motor, y cambiar de lugar es abrir otra dirección: no hay que desmontar escenas ni vigilar fugas de memoria. Contrapartidas: el cambio recarga la página, y `place` es un estado global de solo lectura. El HTML único crece con cada expedición porque lleva dentro todas las voces (de 5,9 a 9,7 MB con dos); en la web cada una se descarga solo al elegirla.

**ADR-16. El museo modela solo naves históricas y el sumergible propio.** Aceptada, 27 de diciembre de 2026.
Las maquetas de `src/museum/` son naves de 1775 a 1930. Los sumergibles modernos (Trieste, Alvin, Titan) son diseños de una organización concreta: aparecen con datos y fuentes, sin maqueta. Las medidas de cada ficha se contrastan con la geometría en `tests/museum.test.js`; los detalles pequeños están simplificados o recreados, y el museo lo dice. Usa el mismo visor 3D que las fichas de especies, sin otro contexto WebGL. La serie de buzos (`src/museum/diver.js`) comparte cuerpo, manos y botas; su equipo es genérico y no copia piezas con marca.

## Rendimiento

Medido el 27 de diciembre de 2026 en un portátil con gráfica integrada (Intel UHD 620, 8 hilos), calidad Media, con la herramienta incluida (Pausa → Mostrar rendimiento):

| Escena | 598 × 682 | 1 348 × 1 537 (2,1 Mpx, como Full HD), resolución fija |
|---|---|---|
| Columna de agua, 520 m | 60 fps | 46 fps |
| Monte submarino, 3 820 m | 60 fps | sin medir |
| Ladera, 8 380 m | 60 fps | sin medir |
| Abismo Challenger | 60 fps | 27 fps |

El trabajo en CPU se queda entre 2 y 7 ms: el límite es la gráfica. En uso normal la resolución no es fija: `Engine` la reduce sola cuando un fotograma supera los 25 ms.


- **Web Worker**: los bloques se calculan fuera del hilo principal (`ocean/terrain.worker.js`), hasta tres a la vez. Medido: unos 21 ms por bloque denso en la primera ejecución y 0,95 ms en caliente. Lo que evita es sobre todo el tirón inicial. Si el navegador no permite workers, se calcula uno por fotograma.
- **Shader del relieve**: era cerca del 80 % del fotograma. Reutilizar lecturas las baja de 15 a 9 por píxel, y en calidad reducida a 2. Medido por software en el Abismo Challenger, calidad reducida, 1088×612: de 320 a 167 ms por fotograma.
- **LOD**: relieve en bloques de 40 m con tres densidades; cada especie, con dos geometrías que se reparten por distancia.
- **Instancias**: fauna, rocas, nódulos, partículas y haces. Medido: 30-45 llamadas de dibujo y 43 000-150 000 triángulos por fotograma en calidad reducida, antes del sumergible nuevo, que suma unos 120 000 más cuando está a la vista.
- **Carga progresiva**: el motor va en un paquete aparte,  cada especie se construye la primera vez que aparece.
- **Memoria GPU**: las geometrías del relieve se reciclan. Medido: 94-95 geometrías y 13 texturas, estables tras tres vueltas completas por los 11 puntos de interés.
- **Calidad**: alta, media, reducida y automática. Además la resolución interna baja si no se alcanzan unos 40 fps y se recupera después.
- **Pausa**: al ocultar la pestaña se pausa la simulación.

## Pruebas

`tests/*.test.js` corre en Node. `tests/e2e/` usa Playwright con WebGL por software, y cada prueba falla también si la página lanza un error. `.github/workflows/ci.yml` ejecuta lint, pruebas, compilación y navegador en cada push a `main` y en cada pull request.

## Accesibilidad

Diálogos nativos `<dialog>`, foco visible, controles con nombre, avisos en regiones `aria-live`, narración siempre en texto y `prefers-reduced-motion` respetado en cámara y transiciones. Las marcas de procedencia combinan símbolo, texto y color. Todo el pilotaje se puede hacer solo con teclado. El pilotaje 3D en sí no es accesible con lector de pantalla; el catálogo, los datos y el documental en texto sí se pueden leer.
