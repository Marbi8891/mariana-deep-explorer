import { $, $$, fmt, clock } from './dom.js';
import { speciesSheet, poiSheet, badge, sourceList } from './sheets.js';
import { SPECIES, SPECIES_BY_ID } from '../scientific-data/species.js';
import { SOURCES } from '../scientific-data/sources.js';
import { PROVENANCE } from '../scientific-data/provenance.js';
import { MAX_DEPTH, MAX_DEPTH_UNCERTAINTY } from '../scientific-data/zones.js';
import { absoluteAtm, temperatureAt } from '../physics/seawater.js';
import { HORIZONTAL_SCALE } from '../physics/bathymetry.js';
import { samplesToCsv } from '../interactions/csv.js';
import { SpeciesViewer } from '../creatures/SpeciesViewer.js';
import { ChartMap } from './ChartMap.js';
import { Extras, diveProfile } from './Extras.js';
import { MISSIONS } from '../interactions/Missions.js';

/** Dentro de un iframe aislado el navegador bloquea las descargas: ahí solo se ofrece copiar. */
const EMBEDDED = window.self !== window.top;
const CLOSE = '<form method="dialog"><button class="close" aria-label="Cerrar">×</button></form>';
const KEYS = [['W S', 'Avanzar y retroceder'], ['A D', 'Girar (también ← →)'], ['↑ ↓', 'Subir y bajar (también Espacio y Mayús)'], ['G', 'Piloto automático hasta el rumbo'], ['Arrastrar', 'Girar y mirar alrededor'], ['Clic', 'Identificar un animal o investigar una baliza'], ['Rueda', 'Acercar o alejar la cámara'], ['E', 'Identificar o tomar muestra'], ['1 2 3 4', 'Ritmo del tiempo'], ['C', 'Cambiar de cámara'], ['K', 'Hacer una foto'], ['V', 'Soltar cebo'], ['U', 'Volver a la superficie'], ['O', 'Misiones'], ['J', 'Mostrar u ocultar Wikipedia'], ['L', 'Focos'], ['Q', 'Sónar'], ['R', 'Muestra de agua aquí mismo'], ['M', 'Mapa'], ['B', 'Catálogo'], ['Z X', 'Desplazamiento lateral'], ['RePág AvPág', 'Inclinar la proa'], ['N', 'Sonido'], ['F', 'Pantalla completa'], ['Esc', 'Pausa']];

/** Ventanas modales (con <dialog> nativo: foco, Escape y fondo inerte de serie) y ficha lateral. */
export class Dialogs {
  constructor(app) {
    this.app = app;
    this.viewer = new SpeciesViewer();
    this.map = new ChartMap(app);
    this.extras = new Extras(app);
    for (const d of $$('dialog')) {
      d.addEventListener('close', () => { if (d.id === 'catalog') this.viewer.hide(); if (!this.open) app.resume(); });
      d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    }
    $('#pause').addEventListener('input', (e) => this.#setting(e.target));
    document.addEventListener('click', (e) => this.#click(e));
    this.#static();
  }
  get open() { return $$('dialog').some((d) => d.open); }

  show(id, detail) {
    if (['missions', 'scale', 'quiz', 'photo'].includes(id)) this.extras[id](detail);
    if (id === 'pause') this.#pause();
    if (id === 'catalog') this.#catalog();
    if (id === 'map') this.map.render();
    if (id === 'finish') this.#finish();
    const d = $(`#${id}`);
    if (!d.open) d.showModal();
    d.scrollTop = 0;
  }
  closeAll() { $$('dialog[open]').forEach((d) => d.close()); }

  #click(e) {
    const { app } = this;
    const b = e.target.closest('button');
    if (!b) return;
    const { open, species, course, jump, back } = b.dataset;
    if (open) this.show(open);
    else if (species) this.#species(species);
    else if (back) this.#catalog();
    else if (b.dataset.csv) this.#csv(b);
    else if (course) { app.setCourse(course); $$('[data-course]').forEach((x) => x.setAttribute('aria-pressed', String(app.course?.poi.id === x.dataset.course))); } else if (jump) { this.closeAll(); app.jumpTo(jump); } else if (b.dataset.card === 'close') this.hideCard();
  }

  #csv(button) {
    const csv = samplesToCsv(this.app.log.samples);
    if (button.dataset.csv === 'copy') { navigator.clipboard?.writeText(csv).then(() => { button.textContent = 'Copiado'; }, () => { button.textContent = 'No se pudo copiar'; }); return; }
    const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' })); // BOM: Excel reconoce los acentos
    Object.assign(document.createElement('a'), { href: url, download: 'mariana-muestras.csv' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  #setting(t) {
    const { app } = this;
    if (t.name === 'quality') app.engine.setQuality(t.value);
    if (t.name === 'volume') { app.audio.volume = Number(t.value); app.narrator.syncVolume(); }
    if (t.name === 'sensitivity') app.input.sensitivity = Number(t.value);
    if (t.name === 'invert') app.input.invertY = t.checked;
    if (t.name === 'assist') app.assist = t.checked;
    if (t.name === 'voice') { app.setVoice(t.value); return; }
    if (t.name === 'intros') app.introsOn = t.checked;
    if (t.name === 'wiki') { app.wikiOn = t.checked; app.wiki.reset(); }
    if (t.name === 'wikiLive') app.wikiLive = t.checked;
    if (t.name === 'pad') app.setPad(t.checked);
    if (t.name === 'perf') app.perf.setVisible(t.checked);
    app.saveSettings();
  }

  #pause() {
    const { app } = this;
    const { engine, input, audio } = app;
    $('#pause').innerHTML = `${CLOSE}<div class="in"><h2 id="pause-h">Pausa</h2><p>${fmt(app.sub.depth)} m, ${clock(app.sub.dynamics.expeditionTime)} de expedición.</p>
      <div class="menu"><button type="button" data-open="missions"><b>Misiones</b><span>${app.missions.done} de ${MISSIONS.length} cumplidas</span></button><button type="button" data-open="scale"><b>Escala de profundidad</b><span>Titanic, Everest, récords</span></button><button type="button" data-open="quiz"><b>Cuestionario</b><span>10 preguntas</span></button>${app.tour.active ? '' : '<button type="button" data-then="bait"><b>Soltar cebo</b><span>Tecla V</span></button><button type="button" data-then="ascend"><b>Volver a la superficie</b><span>Tecla U</span></button>'}<button type="button" data-then="photo"><b>Hacer una foto</b><span>Tecla K</span></button></div>
      <h3>Ajustes</h3>
      <label class="field">Calidad gráfica<select name="quality">${[['auto', 'Automática'], ['high', 'Alta'], ['medium', 'Media'], ['low', 'Reducida']].map(([v, l]) => `<option value="${v}" ${engine.setting === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="field">Volumen<input type="range" name="volume" min="0" max="1" step="0.05" value="${audio.volume}"></label>
      <label class="field">Voz del narrador<select name="voice">${[['capitan', 'Capitán (grave y pausada)'], ['dora', 'Dora'], ['none', 'Sin voz']].map(([v, l]) => `<option value="${v}" ${app.narrator.voice === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="field">Presentar cada especie al aparecer<input type="checkbox" name="intros" ${app.introsOn ? 'checked' : ''}></label>
      <label class="field">Sensibilidad del giro<input type="range" name="sensitivity" min="0.3" max="2.5" step="0.1" value="${input.sensitivity}"></label>
      <label class="field">Invertir eje vertical<input type="checkbox" name="invert" ${input.invertY ? 'checked' : ''}></label>
      <label class="field">Frenar ante especies nuevas<input type="checkbox" name="assist" ${app.assist ? 'checked' : ''}></label>
      <label class="field">Datos de Wikipedia<input type="checkbox" name="wiki" ${app.wikiOn ? 'checked' : ''}></label>
      ${EMBEDDED ? '' : `<label class="field">Consultar Wikipedia en directo<input type="checkbox" name="wikiLive" ${app.wikiLive ? 'checked' : ''}></label>`}
      <label class="field">Teclas en pantalla<input type="checkbox" name="pad" ${app.padOn ? 'checked' : ''}></label>
      <label class="field">Mostrar rendimiento<input type="checkbox" name="perf" ${app.perf.visible ? 'checked' : ''}></label>
      <div class="row"><form method="dialog"><button class="btn" autofocus>Continuar</button></form><button type="button" class="btn quiet" data-open="help">Controles</button><button type="button" class="btn quiet" data-open="method">Datos y fuentes</button><button type="button" class="btn quiet" data-action="title">Volver al inicio</button></div></div>`;
  }

  #catalog() {
    this.viewer.hide();
    const { log } = this.app;
    const n = Object.keys(log.discoveries).length;
    $('#catalog').innerHTML = `${CLOSE}<div class="in"><h2 id="catalog-h" tabindex="-1" autofocus>Catálogo de la expedición</h2><p>${n} de ${SPECIES.length} especies identificadas. Acércate a un animal y haz clic en él, o pulsa E, para añadirlo.</p>
      <div class="grid">${SPECIES.map((s) => { const d = log.discoveries[s.id]; return d ? `<button type="button" data-species="${s.id}"><b>${s.common}</b><i>${s.scientific}</i><span>Identificado a ${fmt(d.depth)} m</span></button>` : `<button type="button" class="unknown" data-species="${s.id}"><b>Sin identificar</b><span>${s.group.split(' · ')[0]}</span><span>Búscalo entre ${fmt(s.range[0])} y ${fmt(s.range[1])} m</span></button>`; }).join('')}</div>
      <h3>Registro de muestras</h3>${log.samples.length ? `<div class="scroll"><table class="samples"><thead><tr><th>Muestra</th><th>Profundidad</th><th>Presión</th><th>Temperatura</th><th>Coordenadas</th><th>Tiempo</th></tr></thead><tbody>${log.samples.map((m) => `<tr><td>${m.what}</td><td>${fmt(m.depth)} m</td><td>${fmt(m.atm)} atm</td><td>${fmt(m.temp, 1)} °C</td><td>${m.geo}</td><td>${clock(m.time)}</td></tr>`).join('')}</tbody></table></div>` : '<p>Aún no hay muestras. Pulsa R para tomar agua donde estés, o E junto a una baliza.</p>'}
      ${log.samples.length ? `<div class="row">${EMBEDDED ? '' : '<button type="button" class="btn" data-csv="download">Descargar CSV</button>'}<button type="button" class="btn quiet" data-csv="copy">Copiar CSV</button></div>` : ''}
      ${n || log.samples.length ? '<div class="row"><button type="button" class="btn quiet" data-action="reset-log">Borrar catálogo y muestras</button></div>' : ''}</div>`;
  }

  #species(id) {
    const s = SPECIES_BY_ID[id];
    $('#catalog').innerHTML = `${CLOSE}<div class="split"><div class="stage"></div><div>${speciesSheet(s)}<div class="sheet"><button type="button" class="btn quiet" data-back="1">Volver al catálogo</button></div></div></div>`;
    $('#catalog .stage').append(this.viewer.canvas);
    $('#catalog').setAttribute('aria-labelledby', 'catalog-h');
    $('#catalog h3').id = 'catalog-h';
    this.#wiki($('#catalog'));
    this.viewer.show(id, s.common);
  }

  #finish() {
    const { app } = this;
    const { sub, log } = app;
    $('#finish').innerHTML = `${CLOSE}<div class="in"><h2 id="finish-h">Has llegado al Abismo Challenger</h2><p>El punto más profundo conocido del océano. La medida publicada es de ${fmt(MAX_DEPTH)} ± ${MAX_DEPTH_UNCERTAINTY} m ${badge('measured')}.</p>
      <dl class="stats"><div><dt>Profundidad del casco</dt><dd>${fmt(sub.depth)} m</dd></div><div><dt>Presión estimada</dt><dd>${fmt(absoluteAtm(sub.depth))} atm</dd></div><div><dt>Temperatura estimada</dt><dd>${fmt(temperatureAt(sub.depth), 1)} °C</dd></div><div><dt>Tiempo de expedición</dt><dd>${clock(sub.dynamics.expeditionTime)}</dd></div><div><dt>Especies identificadas</dt><dd>${Object.keys(log.discoveries).length} de ${SPECIES.length}</dd></div><div><dt>Muestras</dt><dd>${log.samples.length}</dd></div></dl>
      <p>James Cameron tardó 2 h 36 min en bajar en 2012. Tu descenso también es verosímil: el sumergible no supera los 2,5 m/s y lo que se acelera es el reloj.</p>${sourceList(['greenaway2021', 'cameron2012'])}${diveProfile(app.track)}
      <div class="row"><form method="dialog"><button class="btn" autofocus>Seguir explorando</button></form><button type="button" class="btn quiet" data-then="ascend">Volver a la superficie</button><button type="button" class="btn quiet" data-open="catalog">Ver el catálogo</button><button type="button" class="btn quiet" data-action="title">Volver al inicio</button></div></div>`;
  }

  #static() {
    $('#help').innerHTML = `${CLOSE}<div class="in"><h2 id="help-h" tabindex="-1" autofocus>Controles</h2><div class="keys">${KEYS.map(([k, t]) => `<div>${k.split(' ').map((x) => `<kbd>${x}</kbd>`).join('')}<span>${t}</span></div>`).join('')}</div>
      <p class="note">Los botones W A S D ↑ ↓ de la pantalla también se pueden mantener pulsados con el ratón.</p><div class="row"><button type="button" class="btn quiet" data-action="coach">Repetir la guía paso a paso</button></div>
      <h3>En pantalla táctil</h3><p>Palanca izquierda para avanzar y girar, arrastra sobre la escena para mirar y usa los botones de la derecha para subir y bajar. Toca un animal para identificarlo.</p>
      <h3>Con mando</h3><p>Palancas para avanzar, girar y mirar; gatillos para subir y bajar. A identifica, B activa el piloto automático, X los focos, Y la cámara y Start la pausa.</p>
      <h3>Ritmo del tiempo</h3><p>Un descenso real dura horas. Con ×20 o ×60 corre el reloj de la expedición, no el sumergible. Cerca del fondo y ante una especie nueva el ritmo baja solo.</p></div>`;
    $('#method').innerHTML = `${CLOSE}<div class="in"><h2 id="method-h" tabindex="-1" autofocus>Qué es real y qué es simulado</h2><p>Cada dato lleva una marca que dice de dónde sale.</p>
      <div class="prov">${Object.entries(PROVENANCE).map(([k, p]) => `<div><b data-prov="${k}"><i class="sym">${p.symbol}</i> ${p.label}</b><span>${p.help}</span></div>`).join('')}</div>
      <h3>Medido</h3><p>Profundidad máxima, rangos de las especies y los puntos de temperatura señalados en verde en el perfil del modo científico.</p>
      <h3>Estimado</h3><p>La presión se calcula con la ecuación de la UNESCO (1983), que tiene en cuenta que el agua se comprime. Por eso supera en casi un 2 % la regla de una atmósfera cada diez metros. La temperatura, la salinidad y la luz se interpolan en un perfil típico, sin estaciones ni corrientes.</p>
      <h3>Simulado y recreado</h3><p>El relieve no es una batimetría real: conserva la forma general de la fosa, con la distancia horizontal comprimida ${HORIZONTAL_SCALE} veces. Las coordenadas se deducen de ese relieve. Los animales son modelos aproximados, varios ampliados para que se distingan, y su abundancia está muy exagerada. Todos aparecen solo dentro de su rango documentado.</p>
      <p>La penumbra se ve más clara de lo que sería, el haz de los focos llega más lejos y el sonido es sintetizado. La voz del narrador también: es un modelo de voz, no una persona. El sónar dibuja curvas de nivel como ayuda visual.</p>
      <h3>Wikipedia</h3><p>Los datos de Wikipedia complementan las fichas, pero no mandan sobre ellas: si no coinciden con la fuente científica, se avisa. Los resúmenes incluidos están escritos a partir de sus artículos (CC BY-SA 4.0). Con la consulta en directo, tu navegador se conecta a Wikipedia; se puede desactivar en Pausa.</p>
      <h3>Fuentes</h3><ul class="sources">${Object.values(SOURCES).map((s) => `<li><a href="${s.url}" target="_blank" rel="noopener">${s.title}</a></li>`).join('')}</ul></div>`;
  }

  card(html, speciesId) {
    const c = $('#card');
    c.innerHTML = `<button type="button" class="close" data-card="close" aria-label="Cerrar ficha">×</button>${html}`;
    if (speciesId) { c.prepend(this.viewer.canvas); this.viewer.show(speciesId, SPECIES_BY_ID[speciesId].common); } else this.viewer.hide();
    c.hidden = false;
    c.scrollTop = 0;
    this.app.syncPanels();
  }
  speciesCard(s) { this.card(speciesSheet(s), s.id); this.#wiki($('#card')); }
  poiCard(b, sampled) { this.card(poiSheet(b, sampled)); }
  #wiki(root) { for (const slot of $$('[data-wiki]', root)) this.app.wiki.fill(slot, slot.dataset.wiki); }
  hideCard() { const c = $('#card'); if (c.hidden) return false; c.hidden = true; this.viewer.hide(); this.app.syncPanels(); return true; }
}
