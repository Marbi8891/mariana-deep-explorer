/**
 * Dinámica del sumergible sin gráficos. Empuje contra arrastre lineal: la velocidad tiende a la de consigna con una
 * constante de tiempo TAU. La integración es exacta, así que no se desestabiliza con la compresión temporal.
 */
import { place } from '../expeditions/active.js';
import { seafloorDepth } from './bathymetry.js';

export const LIMITS = { forward: 1.6, reverse: 0.8, lateral: 0.8, vertical: 2.5 }; // m/s
const TAU = 1.4; // s
export const HULL_CLEARANCE = 2.6; // m del centro al fondo
export const FLOAT_DEPTH = 0.55;

export class SubDynamics {
  constructor(x, z) {
    this.position = { x, y: -FLOAT_DEPTH, z };
    this.velocity = { x: 0, y: 0, z: 0 }; // m/s reales de la expedición
    this.expeditionTime = 0; // s simulados
    this.altitude = Infinity;
    this.impact = 0;
  }
  get depth() { return Math.max(0, -this.position.y); }
  get speed() { return Math.hypot(this.velocity.x, this.velocity.y, this.velocity.z); }

  /**
   * @param {number} dt segundos de reloj
   * @param {number} warp compresión temporal
   * @param {{forward:number,right:number,up:number}} input  -1..1
   * @param {{f:{x:number,y:number,z:number}, r:{x:number,z:number}}} basis  ejes de proa y estribor
   */
  step(dt, warp, input, basis) {
    const t = dt * warp;
    const f = input.forward * (input.forward >= 0 ? LIMITS.forward : LIMITS.reverse);
    const r = input.right * LIMITS.lateral;
    const target = {
      x: basis.f.x * f + basis.r.x * r,
      y: Math.max(-LIMITS.vertical, Math.min(LIMITS.vertical, basis.f.y * f + input.up * LIMITS.vertical)),
      z: basis.f.z * f + basis.r.z * r,
    };
    const k = Math.exp(-t / TAU);
    for (const a of ['x', 'y', 'z']) {
      const v0 = this.velocity[a];
      this.position[a] += target[a] * t + (v0 - target[a]) * TAU * (1 - k);
      this.velocity[a] = target[a] + (v0 - target[a]) * k;
    }
    this.expeditionTime += t;
    this.#constrain();
  }

  /** Movimiento guiado (modo documental): posición impuesta, velocidad deducida. */
  drive(x, y, z, dt, warp) {
    const p = this.position;
    const t = Math.max(1e-6, dt * warp);
    const before = { ...p };
    p.x = x; p.y = y; p.z = z;
    this.expeditionTime += dt * warp;
    this.#constrain();
    for (const a of ['x', 'y', 'z']) this.velocity[a] = (p[a] - before[a]) / t;
  }

  #constrain() {
    const { position: p, velocity: v } = this;
    const { bounds } = place.relief;
    this.impact = 0;
    p.x = Math.min(bounds.maxX, Math.max(bounds.minX, p.x));
    p.z = Math.min(bounds.maxZ, Math.max(bounds.minZ, p.z));
    if (p.y > -FLOAT_DEPTH) { p.y = -FLOAT_DEPTH; v.y = Math.min(0, v.y); }
    const floor = -seafloorDepth(p.x, p.z);
    if (p.y < floor + HULL_CLEARANCE) {
      this.impact = Math.max(0, -v.y);
      p.y = floor + HULL_CLEARANCE;
      v.y = Math.max(0, v.y);
      v.x *= 0.6; v.z *= 0.6;
    }
    this.altitude = p.y - floor;
  }
}
