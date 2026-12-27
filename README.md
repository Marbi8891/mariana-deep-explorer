# MARIANA DEEP EXPLORER

Simulador 3D de una expedición a la Fosa de las Marianas, de la superficie al Abismo Challenger (10 935 ± 6 m). Funciona en el navegador, sin servidor ni recursos externos: modelos, texturas y sonido ambiental se generan por código; solo la narración está grabada.

## Ejecutar

Necesitas Node.js 22.12 o posterior.

```bash
npm install
npm run dev        # desarrollo, http://localhost:5173
npm run build      # producción en dist/
npm run preview    # sirve dist/ en http://localhost:4173
```

`npm run build:standalone` genera `dist-standalone/index.html`, un único archivo que se abre con doble clic. `dist/` es estático y usa rutas relativas: vale cualquier hosting.

```bash
npm test           # física, relieve, datos y exportación (27 pruebas)
npm run lint
npx playwright install chromium   # solo la primera vez
npm run test:e2e   # 27 pruebas en navegador; antes, npm run build
```

Requisito del navegador: WebGL 2 (Chrome, Edge, Firefox o Safari 15 en adelante). Con `?debug` en la URL queda `window.__app` en la consola; con `?manual`, el bucle no arranca y se avanza con `__app.engine.tick(dt)`.

## Inicio

Portada frente al Pacífico → eliges modo → la cámara sube al sumergible, se abre la escotilla y entras → arrancas en la cabina, a flote. «Omitir embarque» salta la secuencia.

## Controles

| Tecla | Acción | Tecla | Acción |
|---|---|---|---|
| W / S | Avanzar / retroceder | Q | Sónar |
| A / D o ← / → | Girar | L | Focos |
| ↑ / ↓ (o Espacio / Mayús) | Subir / bajar | 1-4, T | Ritmo del tiempo ×1, ×5, ×20, ×60 |
| Arrastrar, rueda | Girar, acercar o alejar la cámara | M / B | Mapa / catálogo |
| C | Cámara: exterior, cabina, cinemática | R | Muestra de agua |
| **G** | **Piloto automático hasta el rumbo** | Z / X, RePág / AvPág | Desplazamiento lateral, inclinar la proa |
| E o clic | Identificar, investigar | N / F / Esc | Sonido / pantalla completa / pausa |

La primera vez, una guía de cuatro pasos enseña los mandos. Las teclas W A S D ↑ ↓ se ven en pantalla y también responden al ratón.

**Cómo llegar**: pulsa G. Si pilotas tú y solo desciendes, acabas en la llanura abisal, a 3,2 km de la fosa. El marcador naranja señala el Abismo Challenger desde el principio. Sube unos 10 m sobre el fondo y avanza con ×20.

**Rendimiento**: Pausa → Mostrar rendimiento → Medir en 4 escenas. «Copiar informe» deja las cifras listas para pegar.

En pantalla táctil aparecen una palanca y botones de subir, bajar y muestra. Se gira arrastrando sobre la escena.

## Modos

- **Documental**: 13 paradas con narración escrita y grabada con voz neuronal (Capitán o Dora, a elegir en Pausa). Se puede detener, saltar o tomar los mandos.
- **Exploración**: pilotaje libre.
- **Científico**: exploración más un panel con perfiles, magnitudes derivadas, geología y especies documentadas a esa cota.

Cada especie se presenta la primera vez que aparece, con una explicación breve escrita y hablada. Se puede desactivar en Pausa. Los textos y las voces se regeneran con [tools/voice](tools/voice/README.md).

## Funciones añadidas

- **12 misiones** (O) y **escala de profundidad** con diez referencias reales y sus fuentes.
- **Inmersión nocturna**: luna, estrellas y migración vertical del pez linterna a 20-200 m.
- **Cebo** (V): solo acuden las tres especies estudiadas así.
- **Foto** (K), **cuestionario** generado a partir del catálogo, **regreso a la superficie** (U) y perfil de la inmersión.
- **Continuar expedición**: la posición se guarda en el navegador cada pocos segundos.
- **Wikipedia** (J): datos de la zona y del animal que tienes delante. Resumen incluido y, fuera de un iframe, entradilla, imagen y fecha en directo desde la API de MediaWiki (caché de una semana).
- **Mando** estándar (Gamepad API).

## Web

`npm run build:site` monta en `site/` la web de presentación (`web/`) con el simulador en `site/simulador/`. Son archivos estáticos: sirven en cualquier alojamiento.

- **GitHub Pages**: activa Settings → Pages → Source: GitHub Actions y lanza a mano el flujo «Publicar web».
- **Hostinger, Netlify, Vercel u otro**: sube el contenido de `site/`.
- `SITE_URL=https://tu-dominio npm run build:site` añade la dirección canónica y la imagen para redes.

El gráfico de especies se genera desde `species.js`. Para la primera vista previa: `npx vite preview --outDir site`.

## Documentación

- [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md): módulos, flujo, decisiones y rendimiento.
- [docs/CUMPLIMIENTO.md](docs/CUMPLIMIENTO.md): cada requisito del encargo, dónde está y cómo se comprobó.
- [docs/FISICA.md](docs/FISICA.md): modelos, validación y limitaciones.
- [docs/DATOS.md](docs/DATOS.md): qué es medido, estimado, simulado o recreado, y las fuentes.

## Licencias de terceros

Three.js (MIT), GSAP (licencia estándar gratuita de GreenSock) y Archivo (SIL OFL 1.1). Narración sintetizada con Kokoro-82M (Apache 2.0). No se incluyen modelos 3D ni texturas de terceros.
