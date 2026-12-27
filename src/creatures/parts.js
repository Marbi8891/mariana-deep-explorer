import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fin, ball, paint } from '../assets/loft.js';

/** Piezas que comparten los modelos de fauna. */
export const merge = (list) => { const g = mergeGeometries(list); list.forEach((x) => x.dispose()); g.computeBoundingSphere(); return g; };
export const tail = (pow = 1.6) => (x, y, z) => Math.max(0, 0.5 - z) ** pow;
export const mix = (a, b, t) => { const k = Math.min(1, Math.max(0, t)); const c = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s; return c(16) | c(8) | c(0); };

export function eyes(parts, x, y, z, r, iris, hi, flex) {
  for (const s of [-1, 1]) {
    parts.push(paint(ball(s * x, y, z, r, hi ? 14 : 6), iris, flex));
    parts.push(paint(ball(s * (x + r * 0.3), y, z + r * 0.08, r * 0.82, hi ? 14 : 5), 0x020304, flex));
  }
}
export function pectorals(parts, x, y, z, len, color, flex, droop = 0.5) {
  for (const s of [-1, 1]) parts.push(paint(fin([[z, 0], [z - len * 0.5, 0.02 + len * 0.18], [z - len, -len * 0.1], [z - len * 0.4, -len * 0.22]], 4).rotateZ(s * (Math.PI / 2 - droop)).translate(s * x, y, 0), color, flex));
}
