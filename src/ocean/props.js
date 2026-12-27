import { CylinderGeometry, IcosahedronGeometry, MeshStandardMaterial, Vector3 } from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { noise2 } from '../physics/noise.js';
import { NOISE_GLSL } from '../core/waterShader.js';
import { tentacle } from '../assets/loft.js';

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

/** Coral: el color de cada colonia, con manchas y poros calculados por píxel. */
function coral(roughness) {
  const m = std(0xffffff, roughness);
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (instanceMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt; ${NOISE_GLSL}`)
      .replace('#include <map_fragment>', `vec2 q = vAt.xz * 1.3 + vAt.y * vec2(0.9, 1.7); float near = 1.0 - smoothstep(0.1, 0.5, length(fwidth(q)) * 14.0);
        diffuseColor.rgb *= 0.62 + 0.62 * vnoise(q * 3.0); diffuseColor.rgb *= mix(1.0, 0.7 + 0.6 * vnoise(q * 28.0), near);`);
  };
  return m;
}

/** Mata de ramas que nacen de un pie común. Unidad: 1 m de radio. */
function branches(count, { spread, height, radius, tip, rings = 4, sides = 5, bend = 0.3, seed = 1 }) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const a = i * 2.399 + seed;
    const r = Math.sqrt((i + 0.5) / count);
    const x = Math.cos(a) * r * spread;
    const z = Math.sin(a) * r * spread;
    const h = height * (1 - 0.35 * r * r) * (0.85 + 0.3 * Math.abs(Math.sin(i * 7.1 + seed)));
    parts.push(tentacle([[x * 0.15, 0, z * 0.15], [x * (0.5 + bend * 0.3), h * 0.45, z * (0.5 + bend * 0.3)], [x, h, z]], radius, tip, rings, sides).deleteAttribute('uv'));
  }
  const g = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return g;
}
/** Lámina ondulada sobre un pie: coral mesa o coral placa. */
function shelf(thick, foot, wave) {
  const g = new CylinderGeometry(1, 0.86, thick, 22, 2);
  g.deleteAttribute('uv');
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const a = Math.atan2(z, x);
    const k = 1 + 0.12 * Math.sin(a * 5) + 0.07 * Math.sin(a * 11 + 1);
    p.setXYZ(i, x * k, p.getY(i) + foot + wave * Math.sin(a * 4 + x * 3) * Math.hypot(x, z), z * k);
  }
  const stem = new CylinderGeometry(0.2, 0.32, foot, 8, 1).translate(0, foot / 2, 0);
  stem.deleteAttribute('uv');
  const all = mergeGeometries([g.toNonIndexed(), stem.toNonIndexed()]);
  all.computeVertexNormals();
  return all;
}

/** Objetos que se repiten por el fondo. Cada expedición dice cuáles usa (`props`) y dónde (`dress`). */
export const PROPS = {
  nodules: { max: 1400, geometry: () => lump(1, 0.25, 9), material: () => std(0x191512, 0.62) },
  xeno: { max: 260, geometry: () => lump(3, 0.95, 21), material: () => std(0xb7a88a, 1) },
  // Corales y otros habitantes fijos del mar Rojo. Formas genéricas: son decorado, no especies del catálogo
  branching: { max: 620, geometry: () => branches(13, { spread: 1, height: 0.8, radius: 0.13, tip: 0.012, rings: 2, sides: 5 }), material: () => coral(0.8), tints: [0xc07f5a, 0xcf9a3c, 0x8d66ad, 0xa8b05f, 0xcf746f, 0xb89a72, 0x9a7a4e] },
  massive: { max: 340, geometry: () => lump(2, 0.2, 5), material: () => coral(0.9), tints: [0xa08a55, 0x8a7a4c, 0x7d8f5e, 0xa87b56] },
  table: { max: 260, geometry: () => shelf(0.07, 0.42, 0.03), material: () => coral(0.85), tints: [0xa99767, 0x8d9b78, 0xb58c62] },
  plate: { max: 240, geometry: () => shelf(0.05, 0.12, 0.12), material: () => coral(0.8), tints: [0x7d5a3f, 0x8b4a44, 0x5f6b4a] },
  mound: { max: 90, geometry: () => lump(3, 0.6, 14), material: () => coral(0.95), tints: [0x9c6f58, 0x8d7a66, 0xa8685a] },
  anemone: { max: 60, geometry: () => branches(38, { spread: 0.9, height: 0.55, radius: 0.05, tip: 0.055, rings: 2, sides: 4, bend: 1 }), material: () => std(0xffffff, 0.5), tints: [0xb9a06b, 0xa7b08a, 0xc79a86] },
  shells: { max: 700, geometry: () => lump(1, 0.18, 2), material: () => std(0xd8cdb8, 0.6) },
};
