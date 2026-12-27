import { $, fmt } from './dom.js';
import { sourceList } from './sheets.js';
import { MISSIONS } from '../interactions/Missions.js';
import { MILESTONES } from '../scientific-data/milestones.js';
import { REFERENCE, wallStress } from '../physics/hull.js';
import { MAX_DEPTH } from '../scientific-data/zones.js';
import { buildQuiz } from '../interactions/quiz.js';

const CLOSE = '<form method="dialog"><button class="close" aria-label="Cerrar">×</button></form>';
const EMBEDDED = window.self !== window.top;

/** Ventanas de misiones, escala de profundidad, cuestionario y foto. */
export class Extras {
  constructor(app) {
    this.app = app;
    $('#scale').addEventListener('input', (e) => { if (e.target.name === 'hull') this.#hull(Number(e.target.value)); });
    $('#quiz').addEventListener('click', (e) => { const b = e.target.closest('[data-answer]'); if (b) this.#answer(Number(b.dataset.answer)); else if (e.target.closest('[data-next]')) this.#ask(); else if (e.target.closest('[data-again]')) this.quiz(); });
  }

  missions() {
    const { log } = this.app;
    $('#missions').innerHTML = `${CLOSE}<div class="in"><h2 id="missions-h" tabindex="-1" autofocus>Misiones</h2><p>${this.app.missions.done} de ${MISSIONS.length} cumplidas. Puedes hacerlas en cualquier orden.</p>
      <ul class="missions">${MISSIONS.map((m) => { const n = Math.min(m.goal, m.count(log)); const ok = Boolean(log.missions[m.id]) || n >= m.goal; return `<li class="${ok ? 'ok' : ''}"><i aria-hidden="true">${ok ? '✓' : ''}</i><div><b>${m.name}</b><span>${m.text}</span></div><em>${ok ? 'Cumplida' : m.goal > 1 ? `${fmt(n)} de ${fmt(m.goal)}${m.unit ? ` ${m.unit}` : ''}` : 'Pendiente'}</em></li>`; }).join('')}</ul></div>`;
  }

  scale() {
    const deepest = Math.round(this.app.log.deepest);
    $('#scale').innerHTML = `${CLOSE}<div class="in"><h2 id="scale-h" tabindex="-1" autofocus>Escala de profundidad</h2><p>${deepest > 1 ? `Tu máximo es de ${fmt(deepest)} m.` : 'Todavía no te has sumergido.'} Estas son referencias reales para comparar.</p>
      <ol class="missions">${MILESTONES.map((m) => `<li class="${deepest >= m.depth ? 'ok' : ''}"><i aria-hidden="true">${deepest >= m.depth ? '✓' : ''}</i><div><b>${m.name}</b><span>${m.text}</span></div><em>${fmt(m.depth)} m</em></li>`).join('')}</ol>
      <h3>Por qué viajas en una esfera</h3><p>A igual radio y grosor, la pared de un cilindro soporta el doble de tensión que la de una esfera. Por eso los vehículos de máxima profundidad llevan a la tripulación en una esfera de titanio.</p>
      <label class="field">Profundidad<input type="range" name="hull" min="0" max="${MAX_DEPTH}" step="5" value="${MAX_DEPTH}"></label><div class="hull" role="status"></div>
      <p class="note">Tensión media en una pared de titanio de 90 mm, con fórmulas simplificadas. Un casco real se calcula además a pandeo, fatiga y defectos.</p>
      <h3>El caso del Titan</h3><p>Su casco era un cilindro de fibra de carbono entre dos casquetes de titanio. El 18 de junio de 2023 implosionó camino del Titanic y murieron sus cinco ocupantes. La investigación concluyó que no cumplía la resistencia necesaria y que arrastraba daños de inmersiones anteriores. Un vehículo certificado se ensaya antes a una presión mayor que la de trabajo.</p>
      <h3>Fuentes</h3>${sourceList([...new Set(MILESTONES.map((m) => m.source)), 'uscg2025', 'ntsb2025', 'caladan', 'tritonSheet', 'alvinTour'])}</div>`;
    this.#hull(MAX_DEPTH);
  }
  #hull(depth) {
    const { pressure, sphere, cylinder } = wallStress(depth);
    const top = 1100; // MPa, fondo de escala
    const row = (name, value) => `<div><span>${name}</span><b class="${value > REFERENCE.titaniumYield ? 'over' : ''}"><i style="width:${(value / top) * 100}%"></i></b><em>${fmt(value)} MPa</em></div>`;
    $('#scale .hull').innerHTML = `<p>A ${fmt(depth)} m hay ${fmt(pressure, 1)} MPa, unas ${fmt(pressure / 0.101325)} atmósferas.</p>${row('Esfera', sphere)}${row('Cilindro', cylinder)}<p class="limit">Límite orientativo del titanio: ${REFERENCE.titaniumYield} MPa</p>`;
  }

  quiz() { this.list = buildQuiz(); this.at = -1; this.hits = 0; this.#ask(); }
  #ask() {
    this.at++;
    const n = this.list.length;
    if (this.at >= n) {
      if (this.hits >= 8) this.app.log.feat('quiz');
      $('#quiz').innerHTML = `${CLOSE}<div class="in"><h2 id="quiz-h" tabindex="-1">${this.hits} de ${n}</h2><p>${this.hits >= 8 ? 'Conoces la fosa como un oceanógrafo.' : 'Las respuestas están en las fichas del catálogo y en el modo documental.'}</p><div class="row"><button type="button" class="btn" data-again>Otras preguntas</button><form method="dialog"><button class="btn quiet">Volver a la inmersión</button></form></div></div>`;
      $('#quiz-h').focus();
      return;
    }
    const x = this.list[this.at];
    $('#quiz').innerHTML = `${CLOSE}<div class="in"><p class="group">Pregunta ${this.at + 1} de ${n} · ${this.hits} aciertos</p><h2 id="quiz-h" tabindex="-1">${x.q}</h2><div class="answers">${x.options.map((o, i) => `<button type="button" data-answer="${i}">${o}</button>`).join('')}</div><div class="verdict" role="status"></div></div>`;
    $('#quiz-h').focus();
  }
  #answer(i) {
    const x = this.list[this.at];
    const ok = x.options[i] === x.ok;
    if (ok) this.hits++;
    document.querySelectorAll('#quiz [data-answer]').forEach((b, k) => { b.disabled = true; if (x.options[k] === x.ok) b.classList.add('ok'); else if (k === i) b.classList.add('no'); });
    $('#quiz .verdict').innerHTML = `<p><b>${ok ? 'Correcto.' : `No: la respuesta es «${x.ok}».`}</b> ${x.why}</p><button type="button" class="btn" data-next>${this.at + 1 < this.list.length ? 'Siguiente' : 'Ver resultado'}</button>`;
    $('#quiz [data-next]').focus();
  }

  photo({ url, subject }) {
    const depth = fmt(this.app.sub.depth).replace(/\D/g, '');
    $('#photo').innerHTML = `${CLOSE}<div class="in"><h2 id="photo-h" tabindex="-1" autofocus>${subject ? subject.common : 'Foto de la expedición'}</h2><img alt="${subject ? `${subject.common} a` : 'Vista a'} ${fmt(this.app.sub.depth)} metros" src="${url}">
      <p class="note">${EMBEDDED ? 'Para guardarla, haz clic derecho sobre la foto (o mantenla pulsada en el móvil) y elige «Guardar imagen».' : ''}</p><div class="row">${EMBEDDED ? '' : `<a class="btn" href="${url}" download="mariana-${depth}m.jpg">Descargar</a>`}<form method="dialog"><button class="btn quiet">Seguir</button></form></div></div>`;
  }
}

/** Perfil profundidad-tiempo de la inmersión en SVG. `track`: pares [segundos, metros]. */
export function diveProfile(track) {
  if (track.length < 3) return '';
  const W = 640;
  const H = 210;
  const end = track.at(-1)[0] || 1;
  const max = Math.max(...track.map((p) => p[1]), 100) * 1.05;
  const X = (t) => 54 + (t / end) * (W - 64);
  const Y = (d) => 10 + (d / max) * (H - 38);
  const step = [50, 100, 250, 500, 1000, 2500, 5000].find((s) => max / s <= 5) ?? 5000;
  const grid = Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step).map((d) => `<path d="M54 ${Y(d)}H${W - 10}"/><text x="46" y="${Y(d) + 4}" text-anchor="end">${fmt(d)}</text>`).join('');
  const line = track.map(([t, d], i) => `${i ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(d).toFixed(1)}`).join('');
  return `<h3>Perfil de tu inmersión</h3><svg class="profile" viewBox="0 0 ${W} ${H}" role="img" aria-label="Profundidad en metros a lo largo de ${fmt(end / 3600, 1)} horas de expedición">${grid}<path class="line" d="${line}"/><text x="54" y="${H - 6}">0 h</text><text x="${W - 10}" y="${H - 6}" text-anchor="end">${fmt(end / 3600, 1)} h</text></svg><p class="note">Metros de profundidad frente a horas de expedición.</p>`;
}
