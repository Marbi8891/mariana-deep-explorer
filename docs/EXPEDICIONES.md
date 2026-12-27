# Expediciones

Un solo motor y una carpeta de datos por lugar. La dirección elige: `/simulador/?expedicion=mar-rojo`. Sin parámetro, o con uno desconocido, se abren las Marianas.

| Expedición | Dirección | Estado |
|---|---|---|
| Fosa de las Marianas | `/simulador/` | Completa |
| Mar Rojo, golfo de Áqaba | `?expedicion=mar-rojo` | Completa, pendiente de aprobación |

## Qué hay en cada carpeta

`src/expeditions/<id>/`

| Archivo | Contenido |
|---|---|
| `index.js` | Textos, meta, misiones, mapa, ejes científicos, geología y colores del fondo |
| `relief.js` | `ground(x, z)`, límites, escala, origen geográfico y salida. Lo usa también el Web Worker, así que no importa nada gráfico |
| `water.js` | Temperatura, salinidad, atenuación de la luz y color |
| `zones.js`, `species.js`, `pois.js`, `milestones.js` | Datos con procedencia y fuentes |
| `tour.js`, `quiz.js`, `wikipedia.js`, `sources.js` | Documental, preguntas propias, artículos y fuentes |

Lo que comparten varias está en `common/`. El motor solo lee `place`, de `active.js`.

## Añadir una

1. Crear la carpeta y registrarla en `index.js` y `reliefs.js`.
2. Añadir los modelos de sus animales a `src/creatures/` y, si hacen falta, objetos del fondo a `src/ocean/props.js`.
3. Grabar la narración (`tools/voice/README.md`).
4. Ejecutar `npm test`: `tests/expeditions.test.js` comprueba cada expedición registrada sin tocar nada.

Piezas opcionales: `brine` (lago de salmuera), `coast` (tierra firme visible), `seabed.paint` (GLSL propio para el color del fondo), `density` (objetos por celda), `near` en una especie (solo aparece en un sitio).

## Mar Rojo: de dónde sale cada cosa

| Elemento | Procedencia | Fuente |
|---|---|---|
| Lago: 28° 47,316′ N, 34° 47,709′ E; 1 770 m; 260 × 70 m; 10 000 m²; 6 m en el centro; a 2 km de la costa | Medido | Purkis et al., 2022 |
| 21,33 °C de 1 200 a 1 769 m; salmuera de 160 g/kg sin oxígeno | Medido | Purkis et al., 2022 |
| Talud de más de 35° | Medido | Purkis et al., 2022 |
| Quiebre de la plataforma a 90-110 m; corales sin algas de 110 a 200 m | Medido | Coral Reefs, 2025 |
| Termoclina entre 40 y 200 m | Estimado: extremos publicados, valores intermedios interpolados | Climatic Change, 2024; Oceanologia, 2006 |
| Luz: K = 0,04 m⁻¹, el mínimo de verano para la luz visible | Estimado con un valor medido | Stambler, 2006 |
| Arrecife, barrancos, montañas y reparto de corales | Recreación | |
| Posición de los puntos de interés, salvo el lago | Simulado | |

### Lo que no se ha podido comprobar

- **La anguila** no está identificada. El estudio propone *Ariosoma mauritianum*; una revisión de 2010 considera erróneas las citas de esa especie en el mar Rojo.
- **El lenguado** es «probable *Cynoglossus acutirostris*», pero su rango publicado acaba en 1 425 m.
- ***Dendrophyllia minuscula***: no hay rango propio publicado; se usa el del ecosistema que forma.
- ***Benthosema pterotum***: su migración se midió más al sur del mar Rojo, no en este golfo.
- **Tamaño de los animales de las salmueras**: el estudio no lo da; la escala es supuesta.
- **Anguila jardinera** (*Gorgasia sillneri*), típica del golfo: se descartó por no encontrar un rango de profundidad documentado.
- **El Pella**: la profundidad varía según la noticia (unos 700, 850 o 853 m). Se usa 850 m, la más repetida.
