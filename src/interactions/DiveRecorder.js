import { crossed } from '../scientific-data/milestones.js';

const SAVE_EVERY = 8; // s
const MAX_POINTS = 700;

/** Memoria de la inmersión: perfil profundidad-tiempo, máximo histórico, referencias cruzadas y punto de continuación. */
export class DiveRecorder {
  /** @param {(milestone:object)=>void} onMilestone */
  constructor(log, onMilestone) { this.log = log; this.onMilestone = onMilestone; this.begin(); }

  begin(dive = null) { this.track = dive?.track ?? [[0, 0]]; this.clock = 0; this.depth = dive?.depth ?? 0; }
  /** Un salto del simulador no cruza referencias. */
  moveTo(depth) { this.depth = depth; }

  /** @param {(() => object) | null} snapshot datos para continuar; null si no procede guardar (documental) */
  update(dt, { depth, expeditionTime }, snapshot) {
    const [time, last] = this.track.at(-1);
    if (Math.abs(depth - last) > 25 || expeditionTime - time > 600) this.track.push([Math.round(expeditionTime), Math.round(depth)]);
    if (this.track.length > MAX_POINTS) this.track = this.track.filter((_, i, all) => i % 2 === 0 || i === all.length - 1);
    if (snapshot) crossed(this.depth, depth).forEach(this.onMilestone);
    this.depth = depth;
    this.log.deepest = Math.max(this.log.deepest, depth);
    if ((this.clock += dt) > SAVE_EVERY) { this.clock = 0; if (snapshot) this.save(snapshot()); }
  }

  save(dive) {
    if (dive.depth < 5) return;
    this.log.dive = { ...dive, track: this.track };
    this.log.save();
  }
}
