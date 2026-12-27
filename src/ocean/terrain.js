/** Cálculo de un bloque de relieve. Sin Three.js: lo usan el Web Worker y, como respaldo, el hilo principal. */

export const SIZE = 40; // m por bloque

/** Vértices del borde en orden, para el faldón que tapa las grietas entre niveles de detalle. */
export function borderRing(n) {
  const w = n + 1;
  const ring = [];
  for (let i = 0; i < n; i++) ring.push(i);
  for (let j = 0; j < n; j++) ring.push(j * w + n);
  for (let i = n; i > 0; i--) ring.push(n * w + i);
  for (let j = n; j > 0; j--) ring.push(j * w);
  return ring;
}

/** @param {(x:number,z:number)=>number} ground profundidad del suelo */
export function computeChunk(i, j, n, ground) {
  const step = SIZE / n;
  const s = n + 3; // una fila extra por lado para las normales
  const H = new Float32Array(s * s);
  const ox = i * SIZE;
  const oz = j * SIZE;
  for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) H[b * s + a] = -ground(ox + (a - 1) * step, oz + (b - 1) * step);
  const y0 = H[(s >> 1) * s + (s >> 1)];
  const ring = borderRing(n);
  const count = (n + 1) ** 2 + ring.length;
  const position = new Float32Array(count * 3);
  const normal = new Float32Array(count * 3);
  let k = 0;
  let lo = Infinity;
  let hi = -Infinity;
  for (let b = 1; b <= n + 1; b++) for (let a = 1; a <= n + 1; a++, k += 3) {
    const h = H[b * s + a] - y0;
    const dx = (H[b * s + a - 1] - H[b * s + a + 1]) / (2 * step);
    const dz = (H[(b - 1) * s + a] - H[(b + 1) * s + a]) / (2 * step);
    const inv = 1 / Math.hypot(dx, 1, dz);
    position[k] = (a - 1) * step; position[k + 1] = h; position[k + 2] = (b - 1) * step;
    normal[k] = dx * inv; normal[k + 1] = inv; normal[k + 2] = dz * inv;
    lo = Math.min(lo, h); hi = Math.max(hi, h);
  }
  for (const v of ring) {
    for (let c = 0; c < 3; c++) { position[k + c] = position[v * 3 + c]; normal[k + c] = normal[v * 3 + c]; }
    position[k + 1] -= step * 5;
    k += 3;
  }
  return { position, normal, y0, lo, hi };
}
