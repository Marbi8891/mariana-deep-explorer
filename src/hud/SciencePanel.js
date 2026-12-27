import { $, fmt } from './dom.js';
import { SPECIES } from '../scientific-data/species.js';
import { MAX_DEPTH, zoneAt } from '../scientific-data/zones.js';
import { PROVENANCE } from '../scientific-data/provenance.js';
import { seafloorDepth } from '../physics/bathymetry.js';
import { absoluteBar, absoluteAtm, ruleOfThumbAtm, temperatureAt, salinityAt, soundSpeed, densityAt, lightFraction, TEMPERATURE_ANCHORS } from '../physics/seawater.js';

const VARS = {
  t: { label: 'Temp.', unit: '°C', f: temperatureAt, min: 0, max: 30, ticks: [0, 10, 20, 30] },
  p: { label: 'Presión', unit: 'atm', f: absoluteAtm, min: 0, max: 1150, ticks: [0, 500, 1000] },
  c: { label: 'Sonido', unit: 'm/s', f: soundSpeed, min: 1470, max: 1670, ticks: [1500, 1550, 1600, 1650] },
  r: { label: 'Densidad', unit: 'kg/m³', f: densityAt, min: 1020, max: 1080, ticks: [1020, 1050, 1080] },
};
const GEOLOGY = [
  [(s) => s.altitude > 400, (s) => `Columna de agua libre. El fondo simulado está a ${fmt(s.altitude)} m bajo el casco.`],
  [(s) => s.floor > 10780, () => 'Fondo plano de la fosa: fango fino acumulado por deslizamientos y por la lluvia de partículas. Por debajo, la placa del Pacífico entra en el manto.'],
  [(s) => s.z < -200 && s.floor < 4300, () => 'Antearco de la placa de Filipinas, zona de volcanes de lodo de serpentinita.'],
  [(s) => s.z < -200, () => 'Ladera interior: borde de la placa superior, más abrupta y con afloramientos rocosos.'],
  [(s) => s.x < -400 && s.z > 2900, () => 'Ladera de un monte submarino volcánico de la placa del Pacífico.'],
  [(s) => s.z > 2650, () => 'Llanura abisal: corteza oceánica muy antigua bajo un manto de arcilla roja y nódulos.'],
  [() => true, () => 'Ladera exterior: la placa del Pacífico se flexiona y se rompe en fallas escalonadas.'],
];
const W = 284;
const H = 172;
const L = 40;
const B = 22;
const y = (d) => 6 + (d / MAX_DEPTH) * (H - B - 6);
const light = (f) => { if (f > 0.001) return `${fmt(f * 100, f > 0.1 ? 0 : 2)} %`; const e = Math.floor(Math.log10(f * 100)); return e < -30 ? 'nula' : `10${String(e).replace(/[-\d]/g, (c) => ({ '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' })[c])} %`; };

/** Panel del modo científico: perfil vertical, magnitudes derivadas, geología y especies a esta cota. */
export class SciencePanel {
  constructor(app) {
    this.app = app;
    this.root = $('#science');
    this.variable = 't';
    this.timer = 0;
    this.root.innerHTML = `<h3>Perfil de la columna</h3><div class="tabs">${Object.entries(VARS).map(([k, q]) => `<button type="button" data-var="${k}" aria-pressed="${k === 't'}">${q.label}</button>`).join('')}</div>
      <svg viewBox="0 0 ${W} ${H}" role="img"></svg><table><tbody></tbody></table><h3>Geología</h3><p class="geo"></p><h3>Documentadas a esta profundidad</h3><ul></ul>`;
    this.root.addEventListener('click', (e) => { const b = e.target.closest('[data-var]'); if (!b) return; this.variable = b.dataset.var; this.root.querySelectorAll('[data-var]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); this.#plot(); this.timer = 1; b.blur(); });
    this.#plot();
  }
  setVisible(on) { this.root.hidden = !on; }

  #plot() {
    const q = VARS[this.variable];
    const x = (val) => L + ((val - q.min) / (q.max - q.min)) * (W - L - 12);
    let path = '';
    for (let i = 0; i <= 110; i++) { const d = (i / 110) ** 1.6 * MAX_DEPTH; path += `${i ? 'L' : 'M'}${x(q.f(d)).toFixed(1)} ${y(d).toFixed(1)}`; }
    const grid = [0, 2000, 4000, 6000, 8000, 10000].map((d) => `<path d="M${L} ${y(d)}H${W - 8}" stroke="#fff" stroke-opacity=".1"/><text x="${L - 6}" y="${y(d) + 4}" text-anchor="end">${fmt(d / 1000)}</text>`).join('');
    const ticks = q.ticks.map((t) => `<text x="${x(t)}" y="${H - 5}" text-anchor="middle">${fmt(t)}</text>`).join('');
    const measured = this.variable === 't' ? TEMPERATURE_ANCHORS.filter((a) => a.m).map((a) => `<circle cx="${x(a.t)}" cy="${y(a.d)}" r="3.6" fill="#6ee7b0"><title>Medido: ${fmt(a.t, 2)} °C a ${fmt(a.d)} m</title></circle>`).join('') : '';
    const svg = this.root.querySelector('svg');
    svg.setAttribute('aria-label', `Perfil de ${q.label} frente a profundidad en kilómetros`);
    svg.innerHTML = `<g fill="#9dbfc9" font-size="12">${grid}${ticks}<text x="${(L + W) / 2}" y="${H - 28}" text-anchor="middle" fill="#e4f5f8">${q.unit}</text></g><path d="${path}" fill="none" stroke="#4fdcf2" stroke-width="2"/>${measured}<g class="now"><path d="M${L} 0H${W - 8}" stroke="#ff9a52"/><circle r="4.5" fill="#ff9a52"/></g>`;
    this.x = x;
  }

  update(dt) {
    if (this.root.hidden) return;
    this.timer += dt;
    if (this.timer < 0.3) return;
    this.timer = 0;
    const { position: p, depth, altitude } = this.app.sub.dynamics;
    const q = VARS[this.variable];
    const now = this.root.querySelector('.now');
    now.setAttribute('transform', `translate(0 ${y(depth)})`);
    now.lastElementChild.setAttribute('cx', this.x(q.f(depth)));
    const sym = (k) => `<i data-prov="${k}" title="${PROVENANCE[k].label}">${PROVENANCE[k].symbol}</i>`;
    const rows = [
      ['Presión absoluta', `${fmt(absoluteBar(depth), depth < 1000 ? 1 : 0)} bar`, 'estimated'], ['Regla de 1 atm cada 10 m', `${fmt(ruleOfThumbAtm(depth))} atm`, 'estimated'], ['Densidad', `${fmt(densityAt(depth), 1)} kg/m³`, 'estimated'],
      ['Velocidad del sonido', `${fmt(soundSpeed(depth))} m/s`, 'estimated'], ['Salinidad', `${fmt(salinityAt(depth), 2)} g/kg`, 'estimated'], ['Luz respecto a superficie', light(lightFraction(depth)), 'estimated'],
    ];
    this.root.querySelector('tbody').innerHTML = rows.map(([a, b, k]) => `<tr><th scope="row">${a} ${sym(k)}</th><td>${b}</td></tr>`).join('');
    const state = { ...p, altitude, floor: seafloorDepth(p.x, p.z) };
    this.root.querySelector('.geo').textContent = GEOLOGY.find(([test]) => test(state))[1](state);
    const here = SPECIES.filter((s) => depth >= s.range[0] && depth <= s.range[1]);
    const key = here.map((s) => s.id).join() + zoneAt(depth).id;
    if (key === this.key) return;
    this.key = key;
    this.root.querySelector('ul').innerHTML = here.length ? here.map((s) => `<li><i>${s.scientific}</i><span>${fmt(s.range[0])}-${fmt(s.range[1])} m</span></li>`).join('') : '<li>Ninguna de las especies del catálogo.</li>';
  }
}
