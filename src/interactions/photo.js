import { fmt } from '../hud/dom.js';
import { place } from '../expeditions/active.js';

/** Dibuja un fotograma sin interfaz y le añade una franja con profundidad y contenido. */
export function takePhoto(app, subject) {
  const { engine, sub } = app;
  engine.composer.render(0); // el búfer solo se puede leer en la misma tarea en que se dibuja
  const src = engine.renderer.domElement;
  const c = document.createElement('canvas');
  const band = Math.max(34, Math.round(src.height * 0.055));
  c.width = src.width; c.height = src.height + band;
  const g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  g.fillStyle = '#04121d'; g.fillRect(0, src.height, c.width, band);
  g.textBaseline = 'middle'; g.fillStyle = '#e4f5f8';
  g.font = `600 ${Math.round(band * 0.42)}px "Archivo Variable", Arial, sans-serif`;
  g.fillText([`${fmt(sub.depth)} m`, subject?.common].filter(Boolean).join(' · '), band * 0.5, src.height + band / 2);
  g.textAlign = 'right'; g.fillStyle = '#9dbfc9'; g.fillText(place.title, c.width - band * 0.5, src.height + band / 2);
  return c.toDataURL('image/jpeg', 0.92);
}
