# Mariana Deep Explorer

[![Pruebas](https://github.com/Marbi8891/mariana-deep-explorer/actions/workflows/ci.yml/badge.svg)](https://github.com/Marbi8891/mariana-deep-explorer/actions/workflows/ci.yml)

Simulador 3D de una inmersión a la fosa de las Marianas, de la superficie del Pacífico al Abismo Challenger (10 935 ± 6 m). Funciona en el navegador, sin instalar nada.

**[Abrir la web](https://marbi8891.github.io/mariana-deep-explorer/)** · **[Ir directo al simulador](https://marbi8891.github.io/mariana-deep-explorer/simulador/)**

![El sumergible en la superficie, junto al buque de apoyo](docs/img/portada.jpg)

## Qué ofrece

- **Tres modos**: documental narrado de 13 paradas, exploración libre y modo científico con perfiles de presión, temperatura, densidad y sonido.
- **Once especies reales**, cada una solo en su rango de profundidad documentado, con ficha y fuentes.
- **Datos con procedencia**: cada cifra indica si está medida, estimada, simulada o recreada.
- **Expediciones**: fosa de las Marianas y mar Rojo, cada una con su dirección, sus datos y su progreso ([cómo añadir otra](docs/EXPEDICIONES.md)).
- **Sumergible con ingeniería real**: esfera de titanio, espuma sintáctica, diez propulsores, lastres y brazos hidráulicos que recogen las muestras.
- **Museo de sumergibles y buzos**: maquetas 3D a escala de cuatro naves históricas, del MDE-01 y de siete buzos, de la Antigüedad a hoy.
- **Piloto automático, 12 misiones, inmersión nocturna, cebo, foto, cuestionario** y guardado de la partida.
- **Wikipedia en contexto**, con aviso cuando no coincide con la fuente científica.
- **Teclado, ratón, táctil y mando.** Calidad gráfica adaptable al equipo.

![Medusa identificada a 3 700 metros, con telemetría y mandos](docs/img/inmersion.jpg)

## Decisiones técnicas

| Tema | Solución | Por qué |
|---|---|---|
| Relieve | Bloques generados en un Web Worker, con niveles de detalle y reciclado | El hilo principal no se detiene y la memoria no crece |
| Partículas | Un solo búfer animado en el shader | Miles de partículas sin trabajo por partícula en CPU |
| Fauna | Mallas instanciadas con dos niveles de detalle, creadas al necesitarse | Pocas llamadas de dibujo y arranque rápido |
| Tiempo | Se acelera el reloj, no el sumergible | Velocidad, profundidad y presión siguen siendo coherentes |
| Física y datos | Módulos sin Three.js | Se prueban en Node, sin navegador |
| Dependencias | Three.js, GSAP y una tipografía | Menos peso y menos mantenimiento |

El razonamiento completo, con alternativas y contrapartidas, está en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).

## Calidad

- **55 pruebas** de física, relieve, datos y lógica, y **41 en navegador**, que recorren cada expedición completa.
- **Accesibilidad**: auditoría automática WCAG 2.2 AA con axe en la web y en las ventanas del simulador.
- **Seguridad**: política de seguridad de contenido (CSP) sin código en línea, `npm audit` en cada cambio y Dependabot.
- **Privacidad**: sin cookies ni analítica. El progreso se guarda solo en el navegador.

Qué está comprobado, cómo y qué no lo está: [docs/VERIFICACION.md](docs/VERIFICACION.md).

## Empezar

Necesitas Node.js 22.12 o posterior. El navegador debe admitir WebGL 2.

```bash
npm install
npm run dev               # desarrollo, http://localhost:5173
```

| Orden | Qué hace |
|---|---|
| `npm test` | Pruebas de lógica |
| `npm run lint` | Análisis estático |
| `npm run build:site && npm run test:e2e` | Pruebas en navegador (la primera vez, `npx playwright install chromium`) |
| `npm run build` | Simulador en `dist/` |
| `npm run build:site` | Web y simulador en `site/`, listos para cualquier alojamiento estático |
| `npm run build:standalone` | Simulador en un solo HTML que se abre con doble clic |

`SITE_URL=https://tu-dominio npm run build:site` añade direcciones canónicas, mapa del sitio e imagen para redes. En GitHub Pages lo hace el flujo «Publicar web», que se lanza a mano.

Para depurar: `?debug` deja la aplicación en `window.__app` y `?manual` detiene el bucle.

## Controles

| Tecla | Acción | Tecla | Acción |
|---|---|---|---|
| **G** | **Piloto automático** | U | Volver a la superficie |
| W / S | Avanzar, retroceder | E o clic | Identificar, investigar |
| A / D | Girar | R / V | Tomar muestra, soltar cebo |
| ↑ / ↓ | Subir, bajar | K / O | Foto, misiones |
| 1-4 | Ritmo del tiempo | M / B / J | Mapa, catálogo, Wikipedia |
| C / L / Q | Cámara, focos, sónar | N / F / Esc | Sonido, pantalla completa, pausa |

## Estructura

```text
src/
  expeditions/       una carpeta por lugar: relieve, agua, especies, documental, fuentes
  scientific-data/   etiquetas de procedencia
  physics/           agua de mar, relieve y dinámica (sin Three.js)
  ocean/ creatures/ submarine/ scenes/   lo que se ve
  navigation/        entrada, piloto automático, ritmo del tiempo, documental
  interactions/      escáner, muestras, misiones, registro de la inmersión
  hud/ audio/ core/  interfaz, sonido y coordinación
web/                 página de presentación
tools/               montaje de la web y grabación de la narración
tests/               lógica (*.test.js) y navegador (e2e/)
```

## Limitaciones

- El relieve imita la forma de la fosa, pero no es su batimetría real. La distancia horizontal está comprimida 15 veces.
- Los animales son modelos aproximados y mucho más abundantes que en la realidad.
- Con una gráfica integrada (Intel UHD 620) va a 60 fps en ventana pequeña. A tamaño Full HD baja a entre 27 y 46, y el simulador reduce la resolución para compensar.

Más detalle en [docs/FISICA.md](docs/FISICA.md) y [docs/DATOS.md](docs/DATOS.md).

## Autoría y licencia

Proyecto de **Mrabeh Fathi Boussayff** ([@Marbi8891](https://github.com/Marbi8891)). Todos los derechos reservados: el código se puede consultar, pero no reutilizar sin permiso.

De terceros: Three.js (MIT), GSAP (licencia estándar de GreenSock), Archivo (SIL OFL 1.1), narración sintetizada con Kokoro-82M (Apache 2.0) y resúmenes basados en Wikipedia (CC BY-SA 4.0).
