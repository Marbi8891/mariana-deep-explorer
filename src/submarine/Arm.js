import { CylinderGeometry, Group, MathUtils, SphereGeometry } from 'three';
import { Kit } from './Kit.js';

/** Posturas: [giro del hombro, elevación del hombro, codo, muñeca, giro de muñeca, pinza abierta] en radianes. */
const FOLDED = [0.5, 0.62, -2.05, 0.55, 0.2, 0.12];
const REACH = [-0.22, -0.42, -0.35, -0.35, 1.2, 0.5];
const GRAB = [-0.22, -0.52, -0.3, -0.4, 1.2, 0.04];
const STOW = [-0.75, 0.1, -1.55, -0.5, 0.4, 0.04]; // sobre la cesta
const ROUTINE = [[0, FOLDED], [1.6, REACH], [2.5, GRAB], [4.2, STOW], [4.9, STOW], [6.2, FOLDED]];

/** Brazo hidráulico articulado: hombro, brazo, antebrazo, muñeca giratoria y pinza de dos dedos. */
export class Arm {
  /** @param {1|-1} side 1 a estribor, -1 a babor */
  constructor(materials, side) {
    this.side = side;
    this.clock = Infinity;
    this.root = new Group();
    this.root.position.set(side * 0.74, -0.52, -1.86);
    const joint = (parent, z, build) => { const g = new Group(); g.position.z = z; const k = new Kit(); build(k); k.build(materials, g); parent.add(g); return g; };
    const knuckle = (k, r, w) => k.add('titanium', new CylinderGeometry(r, r, w, 20), [0, 0, 0], [0, 0, Math.PI / 2]).add('dark', new CylinderGeometry(r * 0.62, r * 0.62, w + 0.02, 14), [0, 0, 0], [0, 0, Math.PI / 2]);
    const ram = (k, y, from, to) => k.tube('dark', [0, y, from], [0, y, (from + to) / 2], 0.026).tube('titanium', [0, y, (from + to) / 2], [0, y * 0.8, to], 0.013);
    this.shoulder = joint(this.root, 0, (k) => {
      k.add('titanium', new CylinderGeometry(0.095, 0.11, 0.2, 20)).box('titanium', [0.06, 0.16, 0.16], [-0.07, 0, -0.08]).box('titanium', [0.06, 0.16, 0.16], [0.07, 0, -0.08]);
    });
    this.upper = joint(this.shoulder, -0.12, (k) => {
      knuckle(k, 0.07, 0.17);
      k.box('titanium', [0.085, 0.1, 0.52], [0, 0, -0.3], [0, 0, 0], 0.02);
      ram(k, 0.09, -0.06, -0.52);
      k.hose('dark', [[0.06, 0.03, -0.02], [0.085, 0.06, -0.25], [0.06, 0.05, -0.55]], 0.011).hose('dark', [[-0.06, 0.03, -0.02], [-0.085, 0.07, -0.28], [-0.06, 0.04, -0.55]], 0.011);
    });
    this.fore = joint(this.upper, -0.6, (k) => {
      knuckle(k, 0.06, 0.15);
      k.box('titanium', [0.07, 0.08, 0.42], [0, 0, -0.25], [0, 0, 0], 0.018);
      ram(k, -0.07, -0.05, -0.42);
      k.hose('dark', [[0.05, 0.03, -0.02], [0.07, 0.05, -0.22], [0.04, 0.03, -0.44]], 0.009);
    });
    this.wrist = joint(this.fore, -0.5, (k) => {
      knuckle(k, 0.05, 0.12);
      k.tube('titanium', [0, 0, -0.02], [0, 0, -0.17], 0.045, 18).tube('dark', [0, 0, -0.17], [0, 0, -0.21], 0.052, 18);
    });
    this.hand = joint(this.wrist, -0.21, (k) => k.box('titanium', [0.13, 0.05, 0.06], [0, 0, -0.02]));
    this.fingers = [-1, 1].map((s) => {
      const f = joint(this.hand, -0.04, (k) => {
        k.tube('titanium', [0, 0, 0], [s * 0.035, 0, -0.08], 0.013).tube('titanium', [s * 0.035, 0, -0.08], [s * 0.005, 0, -0.19], 0.011).add('dark', new SphereGeometry(0.016, 8, 6), [s * 0.004, 0, -0.185], [0, 0, 0], [0.8, 1.6, 1.8]);
      });
      f.position.x = s * 0.045;
      return f;
    });
    this.#pose(FOLDED);
  }
  /** Recoge una muestra y la deja en la cesta. */
  sample() { if (this.clock > ROUTINE.at(-1)[0]) this.clock = 0; }

  update(dt) {
    const end = ROUTINE.at(-1)[0];
    if (this.clock > end) return;
    this.clock += dt;
    const t = Math.min(this.clock, end);
    const i = Math.max(1, ROUTINE.findIndex(([at]) => at >= t));
    const [[t0, a], [t1, b]] = [ROUTINE[i - 1], ROUTINE[i]];
    const k = MathUtils.smootherstep(t, t0, t1);
    this.#pose(a.map((x, n) => x + (b[n] - x) * k));
  }
  #pose([yaw, lift, elbow, wrist, roll, grip]) {
    this.shoulder.rotation.y = -this.side * yaw;
    this.upper.rotation.x = lift;
    this.fore.rotation.x = elbow;
    this.wrist.rotation.x = wrist;
    this.hand.rotation.z = roll;
    this.fingers[0].rotation.y = grip;
    this.fingers[1].rotation.y = -grip;
  }
}
