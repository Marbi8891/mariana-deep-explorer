import { MathUtils } from 'three';
import { seafloorDepth } from '../physics/bathymetry.js';

const CLEARANCE = 24; // m sobre el relieve durante el trayecto
const AHEAD = [0, 25, 60, 110, 180];
const LOOK_AROUND = 2.5; // s que respeta la vista si alguien arrastra

/** Lleva el sumergible al rumbo fijado con los mismos ejes que usa quien pilota: la física y los límites no cambian. */
export class Autopilot {
  constructor(app) { this.app = app; this.active = false; this.free = 0; }
  /** @param {{name:string, position:{x:number,y:number,z:number}, reach?:number}} target `reach`: margen vertical de llegada en metros */
  start(target) { this.active = true; this.target = target; this.free = 0; }
  stop() { this.active = false; }

  /** Escribe los ejes en `axes`. @returns {boolean} true al llegar */
  steer(dt, axes, looked) {
    const { sub, cameraRig: rig, warp } = this.app;
    const p = sub.dynamics.position;
    const to = this.target.position;
    const dx = to.x - p.x;
    const dz = to.z - p.z;
    const flat = Math.hypot(dx, dz);
    const heading = Math.atan2(-dx, -dz);
    const off = (yaw) => MathUtils.euclideanModulo(heading - yaw + Math.PI, Math.PI * 2) - Math.PI;
    this.free = looked ? LOOK_AROUND : Math.max(0, this.free - dt);
    if (!this.free) {
      if (flat > 8) rig.yaw += off(rig.yaw) * Math.min(1, dt * 1.4);
      rig.pitch += (-0.08 - rig.pitch) * Math.min(1, dt * 1.4);
    }
    let height = to.y;
    if (flat > 12) {
      height = -Infinity;
      for (const d of AHEAD) { const k = Math.min(d, flat) / flat; height = Math.max(height, CLEARANCE - seafloorDepth(p.x + dx * k, p.z + dz * k)); }
      height = Math.max(height, to.y);
    }
    // Frena con margen proporcional al ritmo: a ×60 cada fotograma recorre varios metros
    axes.forward = Math.abs(off(sub.yaw)) < 0.35 && flat > 4 ? MathUtils.clamp(flat / Math.max(8, warp * 3), 0.1, 1) : 0;
    axes.up = MathUtils.clamp((height - p.y) / Math.max(4, warp * 4), -1, 1);
    return flat < 6 && Math.abs(to.y - p.y) < (this.target.reach ?? 3);
  }
}
