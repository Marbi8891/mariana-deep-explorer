import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial } from 'three';
import { place } from '../expeditions/active.js';
import { hash2 } from '../physics/noise.js';

const NEAR = 1990; // por delante de aquí manda el relieve detallado
const DEEP = 3900; // m tierra adentro
const SPAN = 4600; // m a cada lado
const COLS = 96;
const ROWS = 170;

/** Tierra firme vista desde el mar. Una sola malla fija, con más detalle cerca de la orilla. */
export class Coast {
  constructor(scene) {
    const { ground } = place.relief;
    const pos = [];
    const col = [];
    const idx = [];
    const sand = new Color(0xb99a72);
    const granite = new Color(0x7d5a47);
    const dark = new Color(0x4b3a35);
    const c = new Color();
    const at = (i, j) => [NEAR + DEEP * (i / COLS) ** 1.7, (j / ROWS * 2 - 1) * SPAN];
    for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) {
      const [x, z] = at(i, j);
      const h = -ground(x, z);
      pos.push(x, h - (i < 6 ? 0.8 : 0), z);
      const steep = Math.abs(ground(x + 12, z) + h) / 12 + Math.abs(ground(x, z + 12) + h) / 12;
      c.copy(sand).lerp(granite, Math.min(1, steep * 1.6)).lerp(dark, Math.min(0.6, Math.max(0, steep - 0.5))).multiplyScalar(0.88 + 0.24 * hash2(i, j));
      col.push(c.r, c.g, c.b);
    }
    const w = COLS + 1;
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) { const k = j * w + i; idx.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    this.mesh = new Mesh(g, new MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
    this.mesh.renderOrder = -6; // antes que la superficie del mar
    scene.add(this.mesh);
  }
  update(cameraDepth) { this.mesh.visible = cameraDepth < 6; }
}
