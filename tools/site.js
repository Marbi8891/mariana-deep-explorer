/** Monta la web completa en `site/`: presentación (web/) y simulador (dist/). Uso: `npm run build:site`. */
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { SPECIES } from '../src/expeditions/marianas/species.js';
import { MAX_DEPTH } from '../src/expeditions/marianas/zones.js';
import { CSP } from '../vite.config.js';

const m = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u202f');
const pc = (n) => ((n / MAX_DEPTH) * 100).toFixed(2);
// El gráfico sale del mismo catálogo que usa el simulador: si cambia un rango, cambia aquí
const rows = SPECIES.map(({ common, scientific, range: [a, b] }) => {
  const label = b / MAX_DEPTH < 0.7 ? `left:calc(${pc(b)}% + 14px)` : `right:calc(${pc(MAX_DEPTH - a)}% + 10px)`;
  return `<li><div><b>${common}</b><em>${scientific}</em></div><div class="bar"><i style="left:min(${pc(a)}%, 100% - 7px);width:${pc(b - a)}%"></i><span style="${label}">${m(a)} a ${m(b)} m</span></div></li>`;
}).join('\n      ');

// Las direcciones canónicas y la imagen para redes deben ser absolutas. Ejemplo: SITE_URL=https://ejemplo.com npm run build:site
const url = process.env.SITE_URL?.replace(/\/$/, '');
const about = { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Mariana Deep Explorer', url: `${url}/`, applicationCategory: 'EducationalApplication', operatingSystem: 'Navegador con WebGL 2', inLanguage: 'es', isAccessibleForFree: true, image: `${url}/img/compartir.jpg`, author: { '@type': 'Person', name: 'Mrabeh Fathi Boussayff', url: 'https://github.com/Marbi8891' } };
const share = url ? `<link rel="canonical" href="${url}/">\n<meta property="og:url" content="${url}/">\n<meta property="og:image" content="${url}/img/compartir.jpg">\n<meta name="twitter:card" content="summary_large_image">\n<script type="application/ld+json">${JSON.stringify(about)}</script>` : '';
const policy = `<meta http-equiv="Content-Security-Policy" content="${CSP}">`;
const page = (file) => readFileSync(`web/${file}`, 'utf8').replace('<meta charset="utf-8">', `<meta charset="utf-8">\n${policy}`);

rmSync('site', { recursive: true, force: true });
cpSync('web', 'site', { recursive: true });
cpSync('dist', 'site/simulador', { recursive: true });
cpSync('node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2', 'site/archivo.woff2');
writeFileSync('site/.nojekyll', '');
writeFileSync('site/index.html', page('index.html').replace('<!--especies-->', rows).replace('<!--compartir-->', share));
writeFileSync('site/404.html', page('404.html').replaceAll('%BASE%', url ? `${new URL(url).pathname.replace(/\/$/, '')}/` : '/'));
// En el simulador suelto no hay web a la que volver
const sim = 'site/simulador/index.html';
writeFileSync(sim, readFileSync(sim, 'utf8').replace('href="../index.html" hidden', 'href="../index.html"'));
if (url) {
  writeFileSync('site/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${url}/sitemap.xml\n`);
  writeFileSync('site/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${url}/</loc></url>\n  <url><loc>${url}/simulador/</loc></url>\n</urlset>\n`);
}
console.log('Web lista en site/');
