export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];
export const fmt = (n, d = 0) => n.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' }).replaceAll('.', '\u202f'); // 10 935, no 10.935
/** Escribe solo si cambia: el HUD se refresca diez veces por segundo sin forzar maquetación. */
const cache = new WeakMap();
export function text(el, value) { if (cache.get(el) !== value) { cache.set(el, value); el.textContent = value; } }
export function clock(s) { const t = Math.floor(s); return [t / 3600, (t / 60) % 60, t % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':'); }
export function geo({ lat, lon }) { const f = (v, p, n) => { const a = Math.abs(v); const d = Math.floor(a); return `${d}° ${fmt((a - d) * 60, 2)}′ ${v >= 0 ? p : n}`; }; return `${f(lat, 'N', 'S')}  ${f(lon, 'E', 'O')}`; }
