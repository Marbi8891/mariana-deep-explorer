import { Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, CylinderGeometry, CapsuleGeometry, SphereGeometry, TorusGeometry, Vector3, Quaternion, Matrix4 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loft } from '../assets/loft.js';
import { waveHeight } from './waves.js';

/** Buque oceanográfico genérico, sin parecido buscado con ninguno real. Proa en -Z, 62 m de eslora. */
export class SupportShip {
  constructor(scene, x, z) {
    this.group = new Group();
    this.home = new Vector3(x, 0, z);
    const parts = { white: [], blue: [], red: [], deck: [], glass: [], orange: [], metal: [], lamp: [] };
    const add = (m, g, px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0) => { const c = (g.index ? g.toNonIndexed() : g).rotateX(rx).rotateY(ry).rotateZ(rz).translate(px, py, pz); c.deleteAttribute('uv'); parts[m].push(c); };
    const box = (w, h, d, r = 0.22) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
    const rod = (m, a, b, r) => {
      const A = new Vector3(...a);
      const d = new Vector3(...b).sub(A);
      const g = new CylinderGeometry(r, r, d.length(), 7).applyMatrix4(new Matrix4().compose(A.clone().addScaledVector(d, 0.5), new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.clone().normalize()), new Vector3(1, 1, 1)));
      add(m, g);
    };
    // Casco: obra muerta azul, obra viva roja y regala blanca
    const hull = (y, h, k) => [[-33, y + 1.5, h * 0.7, 0.12 * k, 2.2], [-29, y + 0.7, h * 0.95, 1.9 * k, 2.4], [-22, y + 0.2, h, 4.4 * k, 3], [-10, y, h, 5.9 * k, 4.5], [14, y, h, 6.2 * k, 5.5], [27, y + 0.1, h * 0.97, 6 * k, 6], [30.5, y + 0.5, h * 0.82, 5.6 * k, 6]];
    add('blue', loft(hull(1.5, 2.2, 1), 46, 44)); add('red', loft(hull(-1.4, 1.9, 0.985), 40, 40)); add('white', loft(hull(3.55, 0.2, 1.012), 46, 44));
    add('deck', loft(hull(3.72, 0.1, 0.96), 40, 36));
    // Superestructura escalonada
    add('white', box(10.4, 2.9, 19, 0.5), 0, 5.2, -9.5); add('white', box(9.2, 2.7, 14.5, 0.5), 0, 7.9, -11); add('white', box(8.2, 2.5, 9.5, 0.5), 0, 10.4, -12.6);
    add('white', loft([[-17.6, 12.9, 1.15, 4.7, 5], [-16.4, 12.95, 1.35, 5.9, 5], [-12, 12.95, 1.35, 5.9, 5], [-10.8, 12.95, 1.3, 5.6, 5]], 10, 40)); // puente con alerones
    for (const [y, w, d, zc] of [[6.7, 11.2, 20, -9.5], [9.28, 10, 15.4, -11], [11.68, 9, 10.4, -12.6], [14.35, 11.6, 6.8, -14]]) add('white', box(w, 0.16, d, 0.08), 0, y, zc);
    // Ventanas: tiras del puente y ojos de buey, una a una
    for (let i = 0; i < 11; i++) add('glass', box(0.86, 1.05, 0.12, 0.08), -4.9 + i * 0.98, 13.25, -17.42 + Math.abs(i - 5) ** 2 * 0.035, 0.1);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i++) add('glass', box(0.12, 1, 0.92, 0.08), s * 5.86, 13.2, -15.9 + i * 1.05);
      for (let i = 0; i < 8; i++) add('glass', box(0.12, 0.78, 0.7, 0.1), s * 4.62, 8.1, -17 + i * 1.7);
      for (let i = 0; i < 5; i++) add('glass', box(0.12, 0.78, 0.7, 0.1), s * 4.12, 10.6, -16 + i * 1.7);
      for (let i = 0; i < 14; i++) add('glass', new CylinderGeometry(0.24, 0.24, 0.14, 16), s * (i < 1 ? 5.1 : 5.93 + Math.min(i, 4) * 0.05), 1.9, -16 + i * 2.6, 0, 0, Math.PI / 2);
      for (let i = 0; i < 6; i++) add('glass', new CylinderGeometry(0.26, 0.26, 0.12, 16), s * 5.2, 5.4, -17 + i * 2.9, 0, 0, Math.PI / 2);
      // Botes salvavidas con sus pescantes
      add('orange', new CapsuleGeometry(1.05, 3.6, 8, 18), s * 5.9, 8.5, -7.4, Math.PI / 2);
      for (const dz of [-9.2, -5.6]) { rod('white', [s * 4.6, 7, dz], [s * 5, 10.4, dz], 0.13); rod('white', [s * 5, 10.4, dz], [s * 6.1, 10.5, dz], 0.13); rod('metal', [s * 6, 10.5, dz], [s * 6, 9.4, dz], 0.035); }
      // Barandillas
      for (const [y0, x0, z0, z1, n] of [[3.8, 5.95, 0.5, 26, 13], [14.45, 5.6, -17, -11, 5], [6.8, 5.45, -19, 0, 10]]) {
        for (const h of [0.5, 1.05]) rod('white', [s * x0, y0 + h, z0], [s * x0, y0 + h, z1], 0.035);
        for (let i = 0; i <= n; i++) { const q = z0 + ((z1 - z0) * i) / n; rod('white', [s * x0, y0, q], [s * x0, y0 + 1.05, q], 0.035); }
      }
      // Pórtico de popa
      rod('orange', [s * 4.9, 3.8, 25.5], [s * 4.4, 13.2, 28.6], 0.42); rod('orange', [s * 4.9, 3.8, 21.5], [s * 4.55, 10.4, 27.6], 0.2); add('metal', new CylinderGeometry(0.7, 0.7, 0.5, 18), s * 4.9, 4.2, 25.5, 0, 0, Math.PI / 2);
    }
    add('orange', box(10, 0.95, 1.15, 0.2), 0, 13.3, 28.7); add('metal', new CylinderGeometry(0.55, 0.55, 0.35, 20), 0, 12.4, 28.7, 0, 0, Math.PI / 2); rod('metal', [0, 12.4, 28.9], [0, 5.6, 28.9], 0.045); add('orange', new SphereGeometry(0.28, 12, 8), 0, 5.5, 28.9);
    // Chimenea, mástil, radares y domo de comunicaciones
    add('blue', loft([[-1.5, 0, 1.1, 1.6, 3.2], [1.5, 0, 0.95, 1.4, 3.2]], 4, 28), 0, 11.6, -5.6, Math.PI / 2); add('white', box(3.3, 0.5, 2.3, 0.2), 0, 11.9, -5.6);
    for (const s of [-0.6, 0.6]) add('metal', new CylinderGeometry(0.26, 0.26, 1.2, 14), s, 13.5, -5.6);
    for (const [a, b] of [[[-0.9, 14.4, -13], [0, 21, -13.4]], [[0.9, 14.4, -13], [0, 21, -13.4]], [[0, 14.4, -14.8], [0, 21, -13.4]]]) rod('white', a, b, 0.13);
    rod('white', [-1.9, 18, -13.4], [1.9, 18, -13.4], 0.08); rod('white', [0, 21, -13.4], [0, 23.6, -13.4], 0.05);
    add('white', new SphereGeometry(1, 24, 16), 3.1, 15.6, -13.2); add('white', new SphereGeometry(0.62, 20, 14), -3.2, 15.2, -12.4);
    this.radar = new Mesh(box(3.2, 0.3, 0.32, 0.1), null);
    this.radar.position.set(0, 19.1, -13.9);
    // Cubierta de trabajo: contenedores laboratorio, chigre y grúa articulada
    add('white', box(2.5, 2.6, 6, 0.12), -3.9, 5.15, 4.2); add('blue', box(2.5, 2.6, 6, 0.12), -3.9, 5.15, 10.8);
    for (let i = 0; i < 9; i++) add('metal', box(0.05, 2.2, 0.1, 0.02), -2.62, 5.1, 1.7 + i * 0.62);
    add('metal', new CylinderGeometry(1.05, 1.05, 2.2, 24), 0.6, 5, 16, 0, 0, Math.PI / 2); for (const s of [-1, 1]) add('orange', new TorusGeometry(1.05, 0.16, 8, 28), 0.6 + s * 1.15, 5, 16, 0, Math.PI / 2);
    add('orange', new CylinderGeometry(0.62, 0.75, 2.6, 18), 4, 5.1, 8); rod('orange', [4, 6.3, 8], [4, 11.2, 11.5], 0.36); rod('orange', [4, 11.2, 11.5], [4, 8.6, 18.5], 0.26); add('metal', new SphereGeometry(0.46, 14, 10), 4, 11.2, 11.5); rod('metal', [4, 8.6, 18.5], [4, 6.4, 18.5], 0.035);
    for (const [x0, y0, z0] of [[-4.4, 12.6, 28.7], [4.4, 12.6, 28.7], [0, 14.9, -17.2]]) add('lamp', new SphereGeometry(0.17, 10, 8), x0, y0, z0);
    const std = (color, roughness, metalness = 0.05) => new MeshStandardMaterial({ color, roughness, metalness });
    const mats = { white: std(0xd9dedd, 0.5), blue: std(0x0f3a63, 0.38, 0.1), red: std(0x7a231a, 0.7), deck: std(0x44584f, 0.9), glass: std(0x0a1a24, 0.08, 0.6), orange: std(0xd9560f, 0.45), metal: std(0x59646a, 0.4, 0.7), lamp: new MeshBasicMaterial({ color: 0xfff0c8 }) };
    for (const [k, list] of Object.entries(parts)) this.group.add(new Mesh(mergeGeometries(list), mats[k]));
    this.radar.material = mats.white;
    this.group.add(this.radar);
    this.group.rotation.y = 0.95;
    scene.add(this.group);
  }

  update(dt, time, cameraDepth) {
    this.group.visible = cameraDepth < 140;
    if (!this.group.visible) return;
    const { x, z } = this.home;
    this.group.position.set(x, 0.5 * waveHeight(x, z, time), z);
    this.group.rotation.x = Math.sin(time * 0.45) * 0.012;
    this.group.rotation.z = Math.sin(time * 0.6 + 1) * 0.022;
    this.radar.rotation.y += dt * 1.6;
  }
}
