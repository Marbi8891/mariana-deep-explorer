import { Euler, Vector3, MathUtils } from 'three';
import { SubDynamics } from '../physics/SubDynamics.js';
import { waveHeight } from '../ocean/waves.js';
import { SubmarineModel } from './SubmarineModel.js';
import { Lamps } from './Lamps.js';

/** Une física y modelo: orientación, inclinación en las maniobras y balanceo en superficie. */
export class Submarine {
  constructor(scene, start) {
    this.model = new SubmarineModel();
    this.group = this.model.group;
    this.dynamics = new SubDynamics(start.x, start.z);
    this.lamps = new Lamps(this.model);
    this.yaw = 0;
    this.pitch = 0;
    this.roll = 0;
    this.euler = new Euler(0, 0, 0, 'YXZ');
    this.input = { forward: 0, right: 0, up: 0 };
    this.apparent = new Vector3();
    this.basis = { f: new Vector3(), r: new Vector3() };
    scene.add(this.group);
    this.syncPose(0);
  }
  get position() { return this.group.position; }
  get depth() { return this.dynamics.depth; }

  steer(dt, yaw, pitch) {
    const turn = MathUtils.euclideanModulo(yaw - this.yaw + Math.PI, Math.PI * 2) - Math.PI;
    const k = 1 - Math.exp(-dt * 3.2);
    this.yaw += turn * k;
    this.pitch += (MathUtils.clamp(pitch, -0.75, 0.6) - this.pitch) * k;
    this.roll += (MathUtils.clamp(turn * 0.35 - this.input.right * 0.07, -0.25, 0.25) - this.roll) * k;
  }

  updateBasis() {
    const cp = Math.cos(this.pitch);
    this.basis.f.set(-Math.sin(this.yaw) * cp, Math.sin(this.pitch), -Math.cos(this.yaw) * cp);
    this.basis.r.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    return this.basis;
  }

  syncPose(time) {
    const p = this.dynamics.position;
    const near = Math.max(0, 1 - this.dynamics.depth / 7);
    const y = p.y + waveHeight(p.x, p.z, time) * near;
    this.group.position.set(p.x, y, p.z);
    const tilt = near * 0.5;
    const slopeX = (waveHeight(p.x, p.z + 3, time) - waveHeight(p.x, p.z - 3, time)) / 6;
    const slopeZ = (waveHeight(p.x + 2, p.z, time) - waveHeight(p.x - 2, p.z, time)) / 4;
    this.euler.set(this.pitch * 0.55 + slopeX * tilt - this.input.forward * 0.03, this.yaw, this.roll + slopeZ * tilt + Math.sin(time * 0.7) * 0.006);
    this.group.quaternion.setFromEuler(this.euler);
    this.group.updateMatrixWorld(true);
  }
}
