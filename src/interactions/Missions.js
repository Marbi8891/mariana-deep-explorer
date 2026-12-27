import { place } from '../expeditions/active.js';

/** Comprueba el progreso un par de veces por segundo y avisa una sola vez de cada misión. */
export class Missions {
  constructor(app) { this.app = app; this.clock = 0; this.darkness = 0; }
  get done() { return place.missions.filter((m) => this.app.log.missions[m.id]).length; }

  update(dt) {
    const { log, sub, tour, hud, audio } = this.app;
    this.darkness = !sub.lamps.on && sub.depth > 300 ? this.darkness + dt : 0;
    if (this.darkness > 15) log.feat('dark');
    if (log.completed && sub.depth < 3 && this.wasDeep) { log.feat('return'); this.wasDeep = false; }
    if (sub.depth > place.goal.leave) this.wasDeep = true;
    if ((this.clock += dt) < 0.5 || hud.noticing || tour.active) return;
    this.clock = 0;
    const m = place.missions.find((x) => !log.missions[x.id] && x.count(log) >= x.goal);
    if (!m) return;
    log.completeMission(m.id);
    audio.found();
    hud.toast(`Misión cumplida: ${m.name}`, `${this.done} de ${place.missions.length}. Pulsa O para ver las demás.`, { hold: 3 });
  }
}
