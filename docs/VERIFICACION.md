# Verificación

Qué hace el proyecto, dónde está y cómo se ha comprobado.

Comprobación: **P** prueba automática (`npm test`), **N** prueba en navegador (`npm run test:e2e` o ejecución manual en Chromium con renderizado por software), **V** revisado en capturas, **—** sin comprobar.

## Criterio de aceptación

| Paso | Resultado | Comp. |
|---|---|---|
| Encontrarse frente al océano Pacífico | Portada sobre el mar, con el sumergible y el buque | N, V |
| Iniciar una expedición | Tres modos en la portada | N |
| Entrar en un sumergible | Escotilla, pozo con escalera y cabina, en unos 5 s | N, V |
| Descender progresivamente | Las siete fases se cruzan en orden con ↓ y W, o con el piloto automático | N |
| Llegar al Abismo Challenger | Fase 7, cinemática y panel final. Con el piloto automático y sin paradas, unos 80 s | N |

## Fases

| Fase | Cota (m) | Contenido | Archivos |
|---|---|---|---|
| 1 Superficie | 0-4 | Oleaje, reflejos, espuma, cielo, buque | `ocean/Surface.js`, `ocean/sky.js`, `ocean/SupportShip.js` |
| 2 Epipelágica | 4-200 | Haces de sol, ventana de Snell, plancton, banco de *Decapterus* | `ocean/LightShafts.js`, `ocean/Particles.js` |
| 3 Mesopelágica | 200-1 000 | Penumbra, destellos, pez linterna, víbora, dragón y calamar gigante | `creatures/`, `ocean/WaterEnvironment.js` |
| 4 Batipelágica | 1 000-4 000 | Solo focos y bioluminiscencia, *Magnapinna*, *Crossota*, monte submarino | `submarine/Lamps.js` |
| 5 Abisal | 4 000-6 000 | Llanura, sedimento, nódulos, *Benthodytes* | `ocean/Seafloor.js` |
| 6 Hadal | 6 000-10 850 | Laderas escalonadas, pez caracol, anfípodos | `expeditions/marianas/relief.js` |
| 7 Challenger | desde 10 850 | Fondo plano, xenofióforos, elpídidos, registro final | `core/App.js`, `hud/Dialogs.js` |

## Requisitos

| Apartado | Requisito | Dónde | Comp. |
|---|---|---|---|
| 3 | Atenuación por color, haces, partículas, volumen de los focos, oscuridad progresiva | `core/waterShader.js`, `ocean/` | V |
| 3 | Efecto de la temperatura: vaho en la ventana | `submarine/Cabin.js` | V |
| 3 | Efecto de la presión: crujidos y vibración del casco | `audio/AudioEngine.js`, `submarine/CameraRig.js` | — (al oído) |
| 5 | Modelo propio: esfera de titanio, 10 propulsores, 6 focos, 3 ventanas, lastres, CTD, sónar, 2 brazos articulados, cesta | `submarine/SubmarineModel.js`, `Kit.js`, `Arm.js`, `finish.js` | V |
| 5 | W, A, S, D, flechas, Espacio, Mayús, G, ratón, C, E, Esc | `navigation/Input.js` | N |
| 5 | Controles táctiles | `navigation/TouchControls.js` | V (solo emulación) |
| 6 | Siete lecturas permanentes, más la altura sobre el fondo | `hud/Hud.js` | N, V |
| 6 | Modelos simplificados y limitaciones | `physics/seawater.js`, `docs/FISICA.md` | P |
| 7 | Once especies con ficha y modelo 3D | `expeditions/marianas/species.js`, `creatures/` | P, V |
| 7 | Ningún animal fuera de su rango documentado | `spawnRange` | P |
| 8 | 11 puntos de interés, escáner, fichas, catálogo, muestras, mapa | `interactions/`, `hud/` | N |
| 9 | Ambiente, motores, sónar, alertas, interacción, silencio y volumen | `audio/AudioEngine.js` | — (al oído) |
| 10 | Documental (13 paradas), exploración y científico | `navigation/`, `hud/SciencePanel.js` | N, V |
| 11 | Cuatro etiquetas de procedencia y fuentes enlazadas | `scientific-data/provenance.js`, `expeditions/*/sources.js` | P, V |
| 12 | LOD, Web Worker, carga progresiva, reciclado de memoria, calidad reducida | `ocean/Seafloor.js`, `core/quality.js`, `core/Engine.js` | N |
| 12 | Fluidez en un ordenador convencional | `core/Engine.js` | Medido en una Intel UHD 620: véase `ARQUITECTURA.md` |
| 12 | Wikipedia en directo | `hud/wikiLive.js` | Los 18 artículos, contra la API real |
| 13 | Separación en módulos | `src/` | V |
| 14 | WCAG 2.2 AA en la web y en nueve ventanas (axe) | `tests/e2e/quality.spec.js` | N |
| 14 | Lector de pantalla y mando físico | `hud/`, `navigation/gamepad.js` | — |
| 14 | CSP sin código en línea | `vite.config.js`, `tools/site.js` | N |

## Dónde se ha simplificado

- La fauna es procedural: reconocible, no fotorrealista.
- El relieve no es batimetría real.
- La narración es voz sintética (Kokoro-82M), no una locución humana.
- WHOI, NOAA y JAMSTEC se citan con fuentes concretas. De la UNESCO se usa el algoritmo de presión de 1983, no una página de UNESCO Ocean Science.
