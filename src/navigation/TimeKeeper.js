import { seafloorDepth } from '../physics/bathymetry.js';

export const WARPS = [1, 5, 20, 60];
const AHEAD = [25, 60, 110]; // m

/** Compresión temporal efectiva: parte del ritmo elegido y lo baja cerca del fondo o ante una especie sin catalogar. */
export class TimeKeeper {
  constructor() { this.index = 1; this.warp = 1; }

  /** @returns {{goal:number, note:string}} ritmo al que tiende y por qué se ha reducido */
  update(dt, dynamics, up, meeting) {
    const sinking = dynamics.velocity.y < -0.3 || up < 0;
    const near = sinking ? Math.max(1.5, dynamics.altitude / 4) : cruiseLimit(dynamics);
    let goal = WARPS[this.index];
    let note = '';
    if (near < goal) { goal = near; note = 'fondo cercano'; }
    if (meeting && goal > 1) { goal = 1; note = 'especie sin identificar'; }
    this.warp += (goal - this.warp) * (1 - Math.exp(-dt * (goal < this.warp ? 9 : 1.8)));
    if (Math.abs(goal - this.warp) < 0.02) this.warp = goal;
    return { goal, note };
  }
}

/** En vuelo horizontal manda el relieve que viene, no el que hay debajo: sobre la llanura se puede correr. */
export function cruiseLimit({ position: p, velocity: v, altitude }) {
  const speed = Math.hypot(v.x, v.z);
  let clear = altitude;
  if (speed > 0.1) for (const d of AHEAD) clear = Math.min(clear, p.y + seafloorDepth(p.x + (v.x / speed) * d, p.z + (v.z / speed) * d));
  return clear > 8 ? Math.max(20, clear / 3) : 5;
}
