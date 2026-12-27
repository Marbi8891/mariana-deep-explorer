/** Monta la web completa en `site/`: presentación (web/) y simulador (dist/). Uso: `npm run build:site`. */
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { SPECIES } from '../src/scientific-data/species.js';
import { MAX_DEPTH } from '../src/scientific-data/zones.js';

const m = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u202f');
const pc = (n) => ((n / MAX_DEPTH) * 100).toFixed(2);
// El gráfico sale del mismo catálogo que usa el simulador: si cambia un rango, cambia aquí
const rows = SPECIES.map(({ common, scientific, range: [a, b] }) => {
  const label = b / MAX_DEPTH < 0.7 ? `left:calc(${pc(b)}% + 14px)` : `right:calc(${pc(MAX_DEPTH - a)}% + 10px)`;
  return `<li><div><b>${common}</b><em>${scientific}</em></div><div class="bar"><i style="left:min(${pc(a)}%, 100% - 7px);width:${pc(b - a)}%"></i><span style="${label}">${m(a)} a ${m(b)} m</span></div></li>`;
}).join('\n      ');

// Las redes sociales exigen una dirección absoluta para la imagen. Ejemplo: SITE_URL=https://ejemplo.com npm run build:site
const url = process.env.SITE_URL?.replace(/\/$/, '');
const share = url ? `<link rel="canonical" href="${url}/">\n<meta property="og:url" content="${url}/">\n<meta property="og:image" content="${url}/img/compartir.jpg">\n<meta name="twitter:card" content="summary_large_image">` : '';

rmSync('site', { recursive: true, force: true });
cpSync('web', 'site', { recursive: true });
cpSync('dist', 'site/simulador', { recursive: true });
cpSync('node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2', 'site/archivo.woff2');
writeFileSync('site/.nojekyll', '');
writeFileSync('site/index.html', readFileSync('web/index.html', 'utf8').replace('<!--especies-->', rows).replace('<!--compartir-->', share));
console.log('Web lista en site/');
