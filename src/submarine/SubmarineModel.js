import {
  Group, Mesh, MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, SphereGeometry, CylinderGeometry, TorusGeometry, BoxGeometry, CircleGeometry, PlaneGeometry,
  CapsuleGeometry, Matrix4, Euler, Quaternion, Vector3, Color,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loft } from '../assets/loft.js';
import { Cabin, Hatch } from './Cabin.js';
import { decalTexture } from '../assets/textures.js';

/** Junta piezas por material: el modelo completo se dibuja con una decena de llamadas. */
class Kit {
  constructor() { this.parts = {}; }
  add(material, g, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
    const m = new Matrix4().compose(new Vector3(...p), new Quaternion().setFromEuler(new Euler(...r)), new Vector3(...s));
    const c = g.index ? g.toNonIndexed() : g.clone();
    c.applyMatrix4(m);
    c.deleteAttribute('uv');
    (this.parts[material] ??= []).push(c);
    return this;
  }
  tube(material, a, b, r) {
    const A = new Vector3(...a);
    const d = new Vector3(...b).sub(A);
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.clone().normalize());
    const e = new Euler().setFromQuaternion(q);
    return this.add(material, new CylinderGeometry(r, r, d.length(), 10), A.addScaledVector(d, 0.5).toArray(), [e.x, e.y, e.z]);
  }
  build(materials, group) {
    for (const [k, list] of Object.entries(this.parts)) {
      const mesh = new Mesh(mergeGeometries(list), materials[k]);
      list.forEach((g) => g.dispose());
      group.add(mesh);
    }
  }
}

/**
 * Sumergible MDE-01, diseño propio. Toma de los vehículos de gran profundidad los rasgos comunes: esfera de titanio
 * para la tripulación, flotador de espuma sintáctica, baterías externas y propulsores en tobera. Proa en -Z.
 */
export class SubmarineModel {
  constructor() {
    this.group = new Group();
    this.exterior = new Group();
    this.group.add(this.exterior);
    const std = (o) => new MeshStandardMaterial(o);
    this.materials = {
      foam: std({ color: 0xc4cccf, roughness: 0.46, metalness: 0.02 }),
      accent: std({ color: 0xe85a0a, roughness: 0.4, metalness: 0.02 }),
      titanium: std({ color: 0x9aa4aa, roughness: 0.32, metalness: 0.85 }),
      dark: std({ color: 0x14191d, roughness: 0.55, metalness: 0.3 }),
      glass: new MeshPhysicalMaterial({ color: 0x061018, roughness: 0.04, metalness: 0, clearcoat: 1, emissive: 0xffb469, emissiveIntensity: 0.16 }),
      lens: new MeshBasicMaterial({ color: new Color(1, 1, 1) }),
      beaconRed: new MeshBasicMaterial({ color: 0xff2a1a }),
    };
    this.#hull();
    this.#propulsion();
    this.cabin = new Cabin();
    this.hatch = new Hatch(this.materials);
    this.group.add(this.cabin.group);
    this.exterior.add(this.hatch.group);
    this.time = 0;
  }

  #hull() {
    const k = new Kit();
    const body = [[-2.15, 0.62, 0.34, 0.62, 3], [-1.75, 0.66, 0.66, 1.02, 3.4], [-0.6, 0.7, 0.82, 1.2, 3.6], [0.9, 0.7, 0.8, 1.16, 3.6], [2.3, 0.74, 0.6, 0.86, 3], [3.35, 0.82, 0.22, 0.3, 2.4]];
    k.add('foam', loft(body, 40, 48));
    // Franja naranja: la misma sección, apenas mayor
    k.add('accent', loft([[1.3, 0.71, 0.795, 1.135, 3.6], [1.55, 0.715, 0.765, 1.095, 3.5], [1.8, 0.72, 0.735, 1.045, 3.4]].map(([z, y, h, w, e]) => [z, y, h + 0.012, w + 0.012, e]), 8, 48, false));
    // Esfera de presión y ventanas
    k.add('titanium', new SphereGeometry(1.02, 40, 28), [0, -0.22, -1.42]);
    k.add('titanium', new TorusGeometry(1.03, 0.045, 10, 48), [0, -0.22, -1.42], [0, Math.PI / 2, 0]);
    const port = (yaw, pitch, r) => {
      const d = new Vector3(0, 0, -1).applyEuler(new Euler(pitch, yaw, 0, 'YXZ'));
      const c = new Vector3(0, -0.22, -1.42).addScaledVector(d, 1.0);
      const e = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), d));
      const rot = [e.x, e.y, e.z];
      k.add('dark', new TorusGeometry(r * 1.12, r * 0.24, 12, 36), c.toArray(), rot);
      k.add('glass', new SphereGeometry(r * 1.05, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), c.clone().addScaledVector(d, -r * 0.18).toArray(), (() => { const f = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d)); return [f.x, f.y, f.z]; })(), [1, 0.38, 1]);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const o = new Vector3(Math.cos(a) * r * 1.12, Math.sin(a) * r * 1.12, 0.05).applyEuler(e).add(c);
        k.add('titanium', new SphereGeometry(0.018, 6, 5), o.toArray());
      }
    };
    port(0, -0.08, 0.36); port(0.86, -0.12, 0.2); port(-0.86, -0.12, 0.2);
    // Escotilla y mástil
    k.add('accent', new CylinderGeometry(0.42, 0.5, 0.34, 28), [0, 1.62, -0.55]);
    k.tube('titanium', [0, 1.4, 0.7], [0, 2.35, 0.95], 0.028).add('dark', new CapsuleGeometry(0.06, 0.12, 4, 10), [0, 2.4, 0.96]);
    // Baterías, patines y bastidor
    for (const s of [-1, 1]) {
      k.add('dark', new CapsuleGeometry(0.27, 1.9, 6, 18), [s * 0.62, -0.38, 0.85], [Math.PI / 2, 0, 0]);
      for (const z of [0.1, 0.85, 1.6]) k.add('titanium', new TorusGeometry(0.285, 0.022, 6, 24), [s * 0.62, -0.38, z]);
      k.tube('titanium', [s * 0.82, -1.28, -1.7], [s * 0.82, -1.28, 1.9], 0.055);
      k.tube('titanium', [s * 0.82, -1.28, -1.7], [s * 0.7, -1.02, -2.15], 0.055);
      for (const z of [-0.6, 0.5, 1.6]) k.tube('titanium', [s * 0.82, -1.28, z], [s * 0.75, 0.1, z - 0.1], 0.036);
    }
    k.tube('titanium', [-0.82, -1.28, 0.5], [0.82, -1.28, 0.5], 0.036).tube('titanium', [-0.82, -1.28, 1.6], [0.82, -1.28, 1.6], 0.036);
    // Cesta de muestras
    k.add('dark', new BoxGeometry(1.15, 0.03, 0.55), [0, -1.24, -2.2]);
    for (const [a, b] of [[[-0.57, -1.08, -2.47], [0.57, -1.08, -2.47]], [[-0.57, -1.08, -2.47], [-0.57, -1.08, -1.93]], [[0.57, -1.08, -2.47], [0.57, -1.08, -1.93]]]) k.tube('titanium', a, b, 0.018);
    for (let i = 0; i < 4; i++) k.add('accent', new CylinderGeometry(0.055, 0.055, 0.32, 12), [0.12 + i * 0.12, -1.07, -2.2]);
    // Brazo manipulador plegado
    const arm = [[-0.66, -0.62, -1.9], [-0.95, -0.72, -2.45], [-0.6, -0.95, -2.95], [-0.38, -0.98, -3.1]];
    for (let i = 0; i < 3; i++) { k.tube('titanium', arm[i], arm[i + 1], 0.055 - i * 0.01); k.add('dark', new SphereGeometry(0.085 - i * 0.012, 12, 10), arm[i + 1]); }
    k.tube('dark', arm[3], [-0.3, -0.9, -3.28], 0.02).tube('dark', arm[3], [-0.26, -1.04, -3.24], 0.02);
    // Aletas de cola
    for (const s of [-1, 1]) k.add('accent', loft([[2.35, 0, 0.03, 0.62, 2.6], [2.9, 0, 0.045, 0.66, 2.6], [3.45, 0, 0.02, 0.6, 2.6]], 8, 16), [s * 0.98, 0.82, 0], [0, 0, s * 0.08]);
    k.add('accent', loft([[2.3, 0, 0.28, 0.025, 2.6], [2.9, 0.1, 0.44, 0.04, 2.6], [3.5, 0.2, 0.42, 0.02, 2.6]], 8, 16), [0, 1.5, 0]);
    // Barra de focos
    k.tube('titanium', [-0.98, 0.98, -2.22], [0.98, 0.98, -2.22], 0.035);
    this.lampPoints = [[-0.72, 0.98, -2.4], [0.72, 0.98, -2.4]];
    for (const x of [-0.72, -0.28, 0.28, 0.72]) {
      const r = Math.abs(x) > 0.5 ? 0.16 : 0.1;
      k.add('dark', new CylinderGeometry(r * 1.12, r * 0.8, 0.24, 20), [x, 0.98, -2.3], [-Math.PI / 2, 0, 0]);
      k.add('lens', new CircleGeometry(r, 20), [x, 0.98, -2.425], [0, Math.PI, 0]);
    }
    for (const s of [-1, 1]) { k.add('dark', new CylinderGeometry(0.09, 0.07, 0.16, 16), [s * 0.7, -1.0, -1.75], [-Math.PI / 2 - 0.25, 0, 0]); k.add('lens', new CircleGeometry(0.075, 16), [s * 0.7, -1.022, -1.835], [0.25, Math.PI, 0]); }
    // Instrumentos: CTD en costado y sónar frontal
    k.add('dark', new CylinderGeometry(0.12, 0.12, 0.5, 14), [1.2, -0.25, -0.3]).add('titanium', new CylinderGeometry(0.05, 0.05, 0.62, 10), [1.2, -0.25, -0.3]);
    k.add('dark', new CapsuleGeometry(0.13, 0.1, 4, 14), [0, 1.35, -1.95], [Math.PI / 2, 0, 0]);
    k.build(this.materials, this.exterior);

    this.beacon = new Mesh(new SphereGeometry(0.06, 10, 8), this.materials.beaconRed);
    this.beacon.position.set(0, 2.52, 0.98);
    this.exterior.add(this.beacon);
    const decal = new MeshStandardMaterial({ map: decalTexture('MDE-01'), transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const s of [-1, 1]) {
      const d = new Mesh(new PlaneGeometry(1.35, 0.34), decal);
      d.position.set(s * 1.215, 0.78, -0.1);
      d.rotation.y = (s * Math.PI) / 2;
      this.exterior.add(d);
    }
  }

  #propulsion() {
    this.props = [];
    const rotorGeometry = (() => {
      const k = new Kit();
      k.add('dark', new SphereGeometry(0.075, 12, 8), [0, 0, 0], [0, 0, 0], [1, 1, 1.7]);
      for (let i = 0; i < 5; i++) k.add('dark', new BoxGeometry(0.1, 0.24, 0.018).translate(0, 0.17, 0).rotateY(0.6), [0, 0, 0], [0, 0, (i / 5) * Math.PI * 2]);
      return mergeGeometries(k.parts.dark);
    })();
    const k = new Kit();
    const pod = (p, r, scale, kind) => {
      const e = new Euler(...r);
      const q = new Quaternion().setFromEuler(e);
      const at = (z) => new Vector3(0, 0, z * scale).applyQuaternion(q).add(new Vector3(...p)).toArray();
      k.add('dark', new TorusGeometry(0.34, 0.06, 12, 32), at(-0.1), r, [scale, scale, scale * 2.6]);
      k.add('accent', new TorusGeometry(0.352, 0.052, 10, 32), at(0.1), r, [scale, scale, scale]);
      for (const a of [0, Math.PI / 3, -Math.PI / 3]) k.add('titanium', new BoxGeometry(0.64, 0.03, 0.05), at(0.14), [r[0], r[1], r[2] + a], [scale, scale, scale]);
      const rotor = new Mesh(rotorGeometry, this.materials.titanium);
      rotor.position.set(...p);
      rotor.rotation.set(...r);
      rotor.scale.setScalar(scale);
      this.exterior.add(rotor);
      this.props.push({ rotor, kind });
    };
    for (const s of [-1, 1]) {
      pod([s * 1.42, 0.35, 2.05], [0, 0, 0], 1, 'forward');
      k.tube('titanium', [s * 1.0, 0.42, 2.05], [s * 1.1, 0.38, 2.05], 0.06);
      pod([s * 1.46, 0.55, -0.35], [Math.PI / 2, 0, 0], 0.72, 'up');
      k.tube('titanium', [s * 1.15, 0.55, -0.35], [s * 1.24, 0.55, -0.35], 0.05);
    }
    pod([0, 0.1, 2.75], [0, Math.PI / 2, 0], 0.7, 'right');
    k.tube('titanium', [0, 0.3, 2.75], [0, 0.42, 2.75], 0.05);
    k.build(this.materials, this.exterior);
  }

  update(dt, input, lampLevel) {
    this.time += dt;
    const spin = { forward: input.forward, up: input.up, right: input.right };
    for (const p of this.props) {
      p.speed = (p.speed ?? 0) + (spin[p.kind] * 26 - (p.speed ?? 0)) * Math.min(1, dt * 3);
      p.rotor.rotateZ(p.speed * dt);
    }
    this.beacon.visible = this.time % 1.6 < 0.12;
    this.materials.lens.color.setScalar(0.15 + 3.2 * lampLevel);
  }

  enableShadows(on) { this.exterior.traverse((o) => { if (o.isMesh) { o.receiveShadow = on; } }); }
}
