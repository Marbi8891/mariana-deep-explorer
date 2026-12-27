import { CylinderGeometry, Euler, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tentacle } from '../assets/loft.js';

const Y = new Vector3(0, 1, 0);

/** Junta piezas por material: cientos de detalles se dibujan con una llamada por acabado. */
export class Kit {
  constructor() { this.parts = {}; }
  add(material, g, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
    const q = r instanceof Quaternion ? r : new Quaternion().setFromEuler(new Euler(...r));
    const c = g.index ? g.toNonIndexed() : g.clone();
    c.applyMatrix4(new Matrix4().compose(new Vector3(...p), q, new Vector3(...s)));
    for (const k of Object.keys(c.attributes)) if (k !== 'position' && k !== 'normal') c.deleteAttribute(k);
    (this.parts[material] ??= []).push(c);
    return this;
  }
  tube(material, a, b, r, sides = 10) {
    const A = new Vector3(...a);
    const d = new Vector3(...b).sub(A);
    return this.add(material, new CylinderGeometry(r, r, d.length(), sides), A.clone().addScaledVector(d, 0.5).toArray(), new Quaternion().setFromUnitVectors(Y, d.clone().normalize()));
  }
  box(material, size, p, r, bevel = 0.012) { return this.add(material, new RoundedBoxGeometry(...size, 2, Math.min(bevel, ...size.map((x) => x / 2.1))), p, r); }
  /** Manguera o cable que pasa por varios puntos. */
  hose(material, points, r) { return this.add(material, tentacle(points, r, r, points.length * 5, 7)); }
  /** Giro que lleva el eje Y a una dirección. */
  along(d) { return new Quaternion().setFromUnitVectors(Y, d); }
  /** Pieza apoyada en una superficie: su eje Y sigue la normal. */
  on(material, g, { p, n }, lift = 0) { return this.add(material, g, p.clone().addScaledVector(n, lift).toArray(), new Quaternion().setFromUnitVectors(Y, n)); }

  build(materials, group) {
    for (const [k, list] of Object.entries(this.parts)) {
      group.add(new Mesh(mergeGeometries(list), materials[k]));
      list.forEach((g) => g.dispose());
    }
  }
}
