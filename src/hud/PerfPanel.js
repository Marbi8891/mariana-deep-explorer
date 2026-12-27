import { $, fmt } from './dom.js';

const ROUTE = [['dsl', 'Columna de agua, 520 m'], ['seamount', 'Monte submarino, 3 820 m'], ['fishlimit', 'Ladera, 8 380 m'], ['challenger', 'Abismo Challenger']];
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

/** Rendimiento medido en el equipo del usuario: lectura continua y prueba en cuatro escenas con informe copiable. */
export class PerfPanel {
  constructor(app) {
    this.app = app;
    this.root = $('#perf');
    this.timer = 0;
    this.root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-perf]');
      if (!b) return;
      b.blur();
      if (b.dataset.perf === 'run') this.run();
      if (b.dataset.perf === 'copy') navigator.clipboard?.writeText(this.report).then(() => { b.textContent = 'Copiado'; }, () => { b.textContent = 'No se pudo copiar'; });
    });
  }
  get visible() { return !this.root.hidden; }
  setVisible(on) {
    this.root.hidden = !on;
    if (on && !this.root.childElementCount) this.root.innerHTML = '<dl></dl><div class="perf-out"></div><div class="row"><button type="button" data-perf="run">Medir en 4 escenas</button></div>';
    this.timer = 1;
  }

  update(dt) {
    if (!this.visible) return;
    this.timer += dt;
    if (this.timer < 0.5) return;
    this.timer = 0;
    const { engine } = this.app;
    const s = engine.stats.summary();
    const size = engine.renderer.domElement;
    const { render, memory } = engine.renderer.info;
    this.root.firstElementChild.innerHTML = [['Fotogramas', `${fmt(s.fps)} fps`], ['Mediana / p95', `${fmt(s.p50, 1)} / ${fmt(s.p95, 1)} ms`], ['Trabajo en CPU', `${fmt(s.cpu, 1)} ms`], ['Calidad', `${engine.quality.label}${engine.setting === 'auto' ? ' (auto)' : ''}`], ['Resolución', `${size.width} × ${size.height}`], ['Llamadas / triángulos', `${fmt(render.calls)} / ${fmt(render.triangles)}`], ['Geometrías / texturas', `${memory.geometries} / ${memory.textures}`]]
      .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  }

  /** Recorre cuatro escenas con la resolución fija, para que las cifras se puedan comparar entre equipos. */
  async run() {
    if (this.running) return;
    this.running = true;
    const { app } = this;
    const { engine } = app;
    const out = this.root.querySelector('.perf-out');
    const button = this.root.querySelector('[data-perf=run]');
    button.disabled = true;
    engine.lockResolution(true);
    const { x, y, z } = app.sub.dynamics.position;
    const rows = [];
    let complete = true;
    for (const [id, name] of ROUTE) {
      out.textContent = `Midiendo: ${name}…`;
      app.jumpTo(id);
      await wait(2600); // fundido y carga del relieve
      engine.stats.clear();
      await wait(5000);
      if (!app.playing) { complete = false; break; }
      rows.push({ name, ...engine.stats.summary() });
    }
    engine.lockResolution(false);
    app.placeAt(x, y, z); // devuelve el sumergible a donde estaba
    button.disabled = false;
    this.running = false;
    if (!complete) { out.textContent = 'Medición interrumpida: no pauses ni cambies de pestaña mientras mide.'; return; }
    const size = engine.renderer.domElement;
    this.report = [`MARIANA DEEP EXPLORER, rendimiento`, `GPU: ${engine.gpu}`, `Calidad: ${engine.quality.label}, ${size.width}×${size.height}`, `Núcleos: ${navigator.hardwareConcurrency ?? 'desconocido'}`, ...rows.map((r) => `${r.name}: ${fmt(r.fps)} fps, mediana ${fmt(r.p50, 1)} ms, p95 ${fmt(r.p95, 1)} ms, máximo ${fmt(r.max, 1)} ms, CPU ${fmt(r.cpu, 1)} ms`)].join('\n');
    out.innerHTML = `<table><thead><tr><th>Escena</th><th>fps</th><th>p95</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${r.name}</td><td>${fmt(r.fps)}</td><td>${fmt(r.p95, 1)} ms</td></tr>`).join('')}</tbody></table><button type="button" data-perf="copy">Copiar informe</button>`;
  }
}
