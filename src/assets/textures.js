import { DataTexture, RepeatWrapping, LinearMipmapLinearFilter, LinearFilter, CanvasTexture, SRGBColorSpace } from 'three';
import { hash2 } from '../physics/noise.js';

/** Textura procedural repetible: R altura, GB pendiente, A grano fino. Evita descargar mapas y cuesta un muestreo. */
export function rockTexture(size = 256) {
  const height = new Float32Array(size * size);
  const octave = (cells, amp, seed, ridge) => {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const fx = (x / size) * cells;
      const fy = (y / size) * cells;
      const xi = Math.floor(fx);
      const yi = Math.floor(fy);
      const u = (fx - xi) ** 2 * (3 - 2 * (fx - xi));
      const v = (fy - yi) ** 2 * (3 - 2 * (fy - yi));
      const h = (a, b) => hash2(((xi + a) % cells) + seed * 131, ((yi + b) % cells) + seed * 57);
      let n = (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v;
      if (ridge) n = 1 - Math.abs(n * 2 - 1);
      height[y * size + x] += n * amp;
    }
  };
  octave(4, 0.3, 1, true); octave(8, 0.26, 2, true); octave(16, 0.18, 3, true); octave(32, 0.12, 4, false); octave(64, 0.09, 5, false); octave(128, 0.05, 6, false);
  const data = new Uint8Array(size * size * 4);
  const at = (x, y) => height[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    data[i] = at(x, y) * 255;
    data[i + 1] = 128 + Math.max(-1, Math.min(1, (at(x - 1, y) - at(x + 1, y)) * 4)) * 127;
    data[i + 2] = 128 + Math.max(-1, Math.min(1, (at(x, y - 1) - at(x, y + 1)) * 4)) * 127;
    data[i + 3] = hash2(x, y + 999) * 255;
  }
  const t = new DataTexture(data, size, size);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function decalTexture(text, { color = '#0b2a3a', width = 512, height = 128, font = 92 } = {}) {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.font = `700 ${font}px "Archivo Variable", Arial, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, width / 2, height / 2 + 4);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}
