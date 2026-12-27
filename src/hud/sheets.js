import { fmt } from './dom.js';
import { place } from '../expeditions/active.js';
import { PROVENANCE } from '../scientific-data/provenance.js';

export const badge = (k) => `<span data-prov="${k}" title="${PROVENANCE[k].help}"><i class="sym">${PROVENANCE[k].symbol}</i> ${PROVENANCE[k].label}</span>`;
export const sourceList = (ids = []) => (ids.length ? `<ul class="sources">${ids.map((id) => `<li><a href="${place.sources[id].url}" target="_blank" rel="noopener">${place.sources[id].title}</a></li>`).join('')}</ul>` : '');

export function speciesSheet(s) {
  const pc = (d) => Math.min(100, (d / place.maxDepth) * 100); // hay especies que llegan más hondo que este lugar
  return `<div class="sheet"><h3>${s.common}</h3><p class="sci">${s.scientific}</p><p class="group">${s.group}</p>
    <dl class="facts"><div><dt>Profundidad documentada ${badge('measured')}</dt><dd><div class="bar"><i style="left:${pc(s.range[0])}%;width:${pc(s.range[1]) - pc(s.range[0])}%"></i><span>0 m</span><span>${fmt(place.maxDepth)} m</span></div>${s.rangeNote}</dd></div>
    <div><dt>Tamaño</dt><dd>${s.size}</dd></div><div><dt>Nivel de identificación</dt><dd>${s.ident}</dd></div></dl>
    <ul>${s.traits.map((t) => `<li>${t}</li>`).join('')}</ul>
    <h4>En Wikipedia</h4><div data-wiki="${s.id}"></div>
    <p class="note">${badge('artistic')} ${s.art} En el simulador hay muchos más animales que en la realidad.</p>${sourceList(s.sources)}</div>`;
}
export function poiSheet(b, sampled) {
  return `<div class="sheet"><h3>${b.poi.name}</h3><p class="group">${fmt(b.depth)} m · ${badge(b.poi.prov)}</p><p>${b.poi.text}</p>
    <p class="note">${sampled ? `Muestra guardada: ${b.poi.sample}.` : ''} La posición de este punto es simulada.</p>${sourceList(b.poi.sources)}</div>`;
}
