import { IcosahedronGeometry, MeshStandardMaterial, Vector3 } from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { noise2 } from '../physics/noise.js';

/** Bulto irregular a partir de una esfera. Con vértices compartidos las normales salen suaves. */
export function lump(detail, amount, seed) {
  let g = new IcosahedronGeometry(1, detail);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  g = mergeVertices(g, 1e-3);
  const p = g.attributes.position;
  const v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(1 + amount * noise2(v.x * 1.7 + seed, v.y * 1.7 + v.z * 2.3) + amount * 0.5 * noise2(v.z * 4 + seed, v.x * 4 - v.y * 3));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
const std = (color, roughness) => new MeshStandardMaterial({ color, roughness });

/** Objetos que se repiten por el fondo. Cada expedición dice cuáles usa (`props`) y dónde (`dress`). */
export const PROPS = {
  nodules: { max: 1400, geometry: () => lump(1, 0.25, 9), material: () => std(0x191512, 0.62) },
  xeno: { max: 260, geometry: () => lump(3, 0.95, 21), material: () => std(0xb7a88a, 1) },
};
