import { fmt } from './dom.js';
import { SOURCES } from '../scientific-data/sources.js';
import { PROVENANCE } from '../scientific-data/provenance.js';
import { MAX_DEPTH } from '../scientific-data/zones.js';

export const badge = (k) => `<span data-prov="${k}" title="${PROVENANCE[k].help}"><i class="sym">${PROVENANCE[k].symbol}</i> ${PROVENANCE[k].label}</span>`;
export const sourceList = (ids = []) => (ids.length ? `<ul class="sources">${ids.map((id) => `<li><a href="${SOURCES[id].url}" target="_blank" rel="noopener">${SOURCES[id].title}</a></li>`).join('')}</ul>` : '');

export function speciesSheet(s) {
  const pc = (d) => (d / MAX_DEPTH) * 100;
  return `<div class="sheet"><h3>${s.common}</h3><p class="sci">${s.scientific}</p><p class="group">${s.group}</p>
    <dl class="facts"><div><dt>Profundidad documentada ${badge('measured')}</dt><dd><div class="bar"><i style="left:${pc(s.range[0])}%;width:${pc(s.range[1] - s.range[0])}%"></i><span>0 m</span><span>${fmt(MAX_DEPTH)} m</span></div>${s.rangeNote}</dd></div>
    <div><dt>Tamaño</dt><dd>${s.size}</dd></div><div><dt>Nivel de identificación</dt><dd>${s.ident}</dd></div></dl>
    <ul>${s.traits.map((t) => `<li>${t}</li>`).join('')}</ul>
    <h4>En Wikipedia</h4><div data-wiki="${s.id}"></div>
    <p class="note">${badge('artistic')} ${s.art} En el simulador hay muchos más animales que en la realidad.</p>${sourceList(s.sources)}</div>`;
}
export function poiSheet(b, sampled) {
  return `<div class="sheet"><h3>${b.poi.name}</h3><p class="group">${fmt(b.depth)} m · ${badge(b.poi.prov)}</p><p>${b.poi.text}</p>
    <p class="note">${sampled ? `Muestra guardada: ${b.poi.sample}.` : ''} La posición de este punto es simulada.</p>${sourceList(b.poi.sources)}</div>`;
}
