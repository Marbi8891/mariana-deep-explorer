const KEY = 'mariana-deep-explorer:wiki';
const KEEP = 7 * 864e5; // una semana
/** Dentro de un iframe aislado (artefacto de Claude) el navegador bloquea las peticiones a otros sitios. */
export const LIVE_POSSIBLE = window.self === window.top;
const pending = new Map();
let store = {};
try { store = JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { /* sin almacenamiento: se consulta de nuevo */ }

/** Entradilla, imagen y fecha de revisión desde la API de MediaWiki. Devuelve null si no hay red o el artículo no existe. */
export function fetchArticle({ lang, title }) {
  const id = `${lang}:${title}`;
  if (store[id] && Date.now() - store[id].at < KEEP) return Promise.resolve(store[id]);
  if (!pending.has(id)) pending.set(id, request(lang, title, id).catch(() => null).finally(() => pending.delete(id)));
  return pending.get(id);
}

async function request(lang, title, id) {
  const query = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', origin: '*', redirects: '1', titles: title, prop: 'extracts|pageimages|revisions', exintro: '1', explaintext: '1', piprop: 'thumbnail|name', pithumbsize: '480', rvprop: 'timestamp' });
  const res = await fetch(`https://${lang}.wikipedia.org/w/api.php?${query}`, { signal: AbortSignal.timeout(6000) });
  if (!res.ok) return null;
  const page = (await res.json()).query?.pages?.[0];
  if (!page?.extract) return null;
  const article = { at: Date.now(), text: shorten(page.extract), image: page.thumbnail?.source ?? null, file: page.pageimage ?? null, revised: page.revisions?.[0]?.timestamp ?? null };
  store[id] = article;
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* ídem */ }
  return article;
}

/** Corta por el final de una frase para no dejar el texto a medias. */
export function shorten(text, max = 340) {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const end = cut.lastIndexOf('. ');
  return end > 90 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}
