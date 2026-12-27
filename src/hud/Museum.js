import { Box3, Group, Vector3 } from 'three';
import { $, $$, fmt } from './dom.js';
import { CRAFTS, DIVERS, RECORDS } from '../museum/crafts.js';
import { buildCraft, person } from '../museum/build.js';

const buttons = (list) => `<div class="crafts">${list.map((c) => `<button type="button" data-craft="${c.id}"><b>${c.name}</b><span>${c.year}</span></button>`).join('')}</div>`;
const link = ([title, url]) => `<li><a href="${url}" target="_blank" rel="noopener">${title}</a></li>`;

/** Museo: maquetas de naves y buzos a escala junto a una persona de 1,75 m. */
export class Museum {
  constructor(viewer) { this.viewer = viewer; }

  render() {
    $('#museum').innerHTML = `<form method="dialog"><button class="close" aria-label="Cerrar">×</button></form><div class="in"><h2 id="museum-h" tabindex="-1" autofocus>Museo de sumergibles y buzos</h2>
      <p>Maquetas a escala. La figura azul mide 1,75 m. Las medidas generales están documentadas; los detalles están simplificados o recreados.</p>
      <h3>Naves</h3>${buttons(CRAFTS)}<h3>Buzos</h3>${buttons(DIVERS)}
      <div class="stage"></div><div class="craft" aria-live="polite"></div>
      <h3>Otros sumergibles</h3><p>Naves modernas, solo con datos y fuentes.</p>
      ${RECORDS.map((r) => `<p><b>${r.name}</b> (${r.year}). ${r.text} <a href="${r.source[1]}" target="_blank" rel="noopener">${r.source[0]}</a></p>`).join('')}</div>`;
    $('#museum .stage').append(this.viewer.canvas);
    this.select(CRAFTS[0].id);
  }

  select(id) {
    const c = [...CRAFTS, ...DIVERS].find((x) => x.id === id);
    $$('#museum [data-craft]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.craft === id)));
    const craft = buildCraft(id);
    const box = new Box3().setFromObject(craft);
    const real = box.getSize(new Vector3());
    const size = c.size ?? [real.z, real.x, real.y];
    const figure = person();
    figure.position.set(box.max.x + 0.55, box.min.y, real.z < 4 ? -real.z * 0.75 : 0); // junto a las pequeñas, algo hacia popa para no taparlas
    this.viewer.showObject(new Group().add(craft, figure), `Maqueta 3D: ${c.name}, junto a una persona. Arrastra para girarla.`);
    $('#museum .craft').innerHTML = `<h3>${c.name}, ${c.year}</h3><p class="who">${c.who}</p><p>${c.text}</p>
      <dl class="facts"><div><dt>Largo × ancho × alto</dt><dd>${size.map((v) => fmt(v, 2)).join(' × ')} m</dd></div>${DIVERS.includes(c) ? '' : `<div><dt>Tripulación</dt><dd>${c.crew}</dd></div>`}<div><dt>Profundidad</dt><dd>${c.depth}</dd></div></dl>
      <p>${c.note}</p>${c.sources.length ? `<ul class="sources">${c.sources.map(link).join('')}</ul>` : ''}`;
  }
}
