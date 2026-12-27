import { $, fmt } from './dom.js';
import { seafloorDepth, BOUNDS, HORIZONTAL_SCALE } from '../physics/bathymetry.js';
import { ZONES } from '../scientific-data/zones.js';

const STOPS = [[2900, 126, 214, 214], [4200, 62, 158, 178], [5600, 32, 98, 134], [7200, 22, 60, 100], [9000, 16, 32, 66], [10935, 10, 10, 28]];
function shade(d) { let i = 1; while (i < STOPS.length - 1 && d > STOPS[i][0]) i++; const a = STOPS[i - 1]; const b = STOPS[i]; const t = Math.min(1, Math.max(0, (d - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * t); }

/** Mapa de profundidad: corte norte-sur por la posición actual y planta batimétrica. */
export class ChartMap {
  constructor(app) { this.app = app; }

  render() {
    const { app } = this;
    $('#map').innerHTML = `<form method="dialog"><button class="close" aria-label="Cerrar">×</button></form><div class="in"><h2 id="map-h" tabindex="-1" autofocus>Mapa de profundidad</h2>
      <p>Relieve simulado, con la forma general de la fosa. La distancia horizontal está comprimida ${HORIZONTAL_SCALE} veces.</p>
      <div class="maps"><figure><canvas id="map-cut" role="img" aria-label="Corte vertical de la fosa con la posición del sumergible"></canvas><figcaption>Corte de sur a norte por tu posición</figcaption></figure>
      <figure><canvas id="map-plan" role="img" aria-label="Planta batimétrica"></canvas><figcaption>Planta, con el norte arriba</figcaption></figure></div>
      <h3>Puntos de interés</h3><ul class="pois">${app.beacons.list.map((b) => `<li><span>${b.poi.name}<small>${fmt(b.depth)} m${app.log.visited[b.poi.id] ? ' · visitado' : ''}</small></span><button type="button" data-course="${b.poi.id}" aria-pressed="${app.course === b}">Rumbo</button><button type="button" data-jump="${b.poi.id}">Trasladar</button></li>`).join('')}</ul>
      <p class="note">«Trasladar» es un salto del simulador: ningún sumergible hace eso.</p></div>`;
    requestAnimationFrame(() => { this.#cut(); this.#plan(); });
  }

  #canvas(id, ratio) {
    const c = $(id);
    const w = c.clientWidth;
    const h = Math.round(w * ratio);
    const k = Math.min(2, devicePixelRatio);
    c.width = w * k; c.height = h * k; c.style.height = `${h}px`;
    const g = c.getContext('2d');
    g.scale(k, k);
    g.font = '500 12.5px "Archivo Variable", Arial, sans-serif';
    return { c, g, w, h };
  }

  #cut() {
    const { g, w, h } = this.#canvas('#map-cut', innerWidth < 760 ? 0.8 : 0.62);
    const p = this.app.sub.dynamics.position;
    const X = (z) => ((BOUNDS.maxZ - z) / (BOUNDS.maxZ - BOUNDS.minZ)) * w;
    const Y = (d) => 8 + (d / 11600) * (h - 8);
    const water = g.createLinearGradient(0, Y(0), 0, h);
    for (const [s, c] of [[0, '#2fa9cf'], [0.02, '#1b7aa5'], [0.09, '#0c3a58'], [0.3, '#061d2e'], [1, '#020a12']]) water.addColorStop(s, c);
    g.fillStyle = water; g.fillRect(0, 0, w, h);
    g.beginPath(); g.moveTo(0, h);
    for (let i = 0; i <= w; i += 1.5) g.lineTo(i, Y(seafloorDepth(p.x, BOUNDS.maxZ - (i / w) * (BOUNDS.maxZ - BOUNDS.minZ))));
    g.lineTo(w, h); g.closePath(); g.fillStyle = '#33291f'; g.fill(); g.strokeStyle = '#c8a77a'; g.lineWidth = 1.4; g.stroke();
    g.textBaseline = 'middle'; g.textAlign = 'center';
    for (const z of ZONES.slice(2, 6)) {
      g.strokeStyle = '#ffffff24'; g.beginPath(); g.moveTo(0, Y(z.from)); g.lineTo(w, Y(z.from)); g.stroke();
      if (z.from >= 1000 || z.from === 200) { g.fillStyle = '#d3ecf1'; g.fillText(`${z.name.replace('Zona ', '')}, ${fmt(z.from)} m`, w * 0.5, Y(z.from) + 10); }
    }
    g.textAlign = 'left'; g.fillStyle = '#f2ddc4'; g.fillText('Placa del Pacífico', 12, h - 14); g.textAlign = 'right'; g.fillText('Placa de Filipinas', w - 10, h - 14); g.fillText('Norte →', w - 10, Y(420) + 8);
    for (const b of this.app.beacons.list) this.#dot(g, X(b.poi.z), Y(b.depth), this.app.log.visited[b.poi.id], this.app.course === b);
    this.#sub(g, X(p.z), Y(-p.y));
  }

  #plan() {
    const { g, w, h } = this.#canvas('#map-plan', innerWidth < 760 ? 1 : 1.085);
    const X = (x) => ((x - BOUNDS.minX) / (BOUNDS.maxX - BOUNDS.minX)) * w;
    const Y = (z) => ((z - BOUNDS.minZ) / (BOUNDS.maxZ - BOUNDS.minZ)) * h;
    this.relief ??= this.#relief(110, 200);
    g.imageSmoothingEnabled = true; g.drawImage(this.relief, 0, 0, w, h);
    for (const b of this.app.beacons.list) this.#dot(g, X(b.poi.x), Y(b.poi.z), this.app.log.visited[b.poi.id], this.app.course === b);
    const p = this.app.sub.dynamics.position;
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('Abismo Challenger', X(0), Y(0) - 14);
    this.#sub(g, X(p.x), Y(p.z));
  }
  #relief(W, H) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); const img = g.createImageData(W, H);
    const at = (i, j) => seafloorDepth(BOUNDS.minX + ((i + 0.5) / W) * (BOUNDS.maxX - BOUNDS.minX), BOUNDS.minZ + ((j + 0.5) / H) * (BOUNDS.maxZ - BOUNDS.minZ));
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const d = at(i, j);
      const light = 1 + Math.max(-0.4, Math.min(0.5, (at(i + 1, j + 1) - d) * 0.0025));
      const o = (j * W + i) * 4;
      shade(d).forEach((v, k) => { img.data[o + k] = v * light; }); img.data[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return c;
  }
  #dot(g, x, y, on, course) { g.beginPath(); g.arc(x, y, course ? 5.5 : 4, 0, 7); g.fillStyle = course ? '#ff9a52' : on ? '#4fdcf2' : '#04121d'; g.strokeStyle = course ? '#ff9a52' : '#4fdcf2'; g.lineWidth = 1.6; g.fill(); g.stroke(); }
  #sub(g, x, y) { g.beginPath(); g.moveTo(x - 8, y - 6); g.lineTo(x + 8, y); g.lineTo(x - 8, y + 6); g.closePath(); g.fillStyle = '#ff9a52'; g.strokeStyle = '#1b0c02'; g.lineWidth = 1.5; g.fill(); g.stroke(); }
}
