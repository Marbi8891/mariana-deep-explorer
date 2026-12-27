import { SPECIES } from '../scientific-data/species.js';
import { POIS } from '../scientific-data/pois.js';
import { zoneAt } from '../scientific-data/zones.js';

const found = (log) => Object.keys(log.discoveries).length;
const zones = (log) => new Set(log.samples.map((s) => zoneAt(s.depth).id)).size;
/** `count` devuelve el progreso y `goal` el total. Los logros puntuales se apuntan en `log.feats`. */
export const MISSIONS = [
  { id: 'dive', name: 'Adiós a la luz', text: 'Baja a 1 000 m, donde termina la penumbra.', goal: 1000, unit: 'm', count: (log) => Math.min(1000, Math.round(log.deepest)) },
  { id: 'five', name: 'Naturalista', text: 'Identifica cinco especies.', goal: 5, count: found },
  { id: 'all', name: 'Catálogo completo', text: 'Identifica todas las especies.', goal: SPECIES.length, count: found },
  { id: 'pois', name: 'Cartógrafo', text: 'Investiga todos los puntos de interés.', goal: POIS.length, count: (log) => POIS.filter((p) => log.visited[p.id]).length },
  { id: 'water', name: 'Columna de agua', text: 'Toma muestras en cinco zonas distintas (tecla R).', goal: 5, count: zones },
  { id: 'dark', name: 'A oscuras', text: 'Apaga los focos por debajo de 300 m y espera 15 segundos: verás destellos de seres vivos.', goal: 1, count: (log) => Number(Boolean(log.feats.dark)) },
  { id: 'night', name: 'Migración nocturna', text: 'En una expedición de noche, identifica un pez linterna a menos de 250 m.', goal: 1, count: (log) => Number(Boolean(log.feats.night)) },
  { id: 'bait', name: 'La cena está servida', text: 'Atrae a un animal con cebo (tecla V).', goal: 1, count: (log) => Number(Boolean(log.feats.bait)) },
  { id: 'photo', name: 'Fotógrafo submarino', text: 'Haz una foto con un animal en el encuadre (tecla K).', goal: 1, count: (log) => Number(Boolean(log.feats.photo)) },
  { id: 'bottom', name: 'Abismo Challenger', text: 'Llega al punto más profundo.', goal: 1, count: (log) => Number(Boolean(log.completed)) },
  { id: 'return', name: 'Ida y vuelta', text: 'Vuelve a la superficie después de tocar el fondo (tecla U).', goal: 1, count: (log) => Number(Boolean(log.feats.return)) },
  { id: 'quiz', name: 'Oceanógrafo', text: 'Acierta 8 de 10 en el cuestionario.', goal: 1, count: (log) => Number(Boolean(log.feats.quiz)) },
];

/** Comprueba el progreso un par de veces por segundo y avisa una sola vez de cada misión. */
export class Missions {
  constructor(app) { this.app = app; this.clock = 0; this.darkness = 0; }
  get done() { return MISSIONS.filter((m) => this.app.log.missions[m.id]).length; }

  update(dt) {
    const { log, sub, tour, hud, audio } = this.app;
    this.darkness = !sub.lamps.on && sub.depth > 300 ? this.darkness + dt : 0;
    if (this.darkness > 15) log.feat('dark');
    if (log.completed && sub.depth < 3 && this.wasDeep) { log.feat('return'); this.wasDeep = false; }
    if (sub.depth > 10900) this.wasDeep = true;
    if ((this.clock += dt) < 0.5 || hud.noticing || tour.active) return;
    this.clock = 0;
    const m = MISSIONS.find((x) => !log.missions[x.id] && x.count(log) >= x.goal);
    if (!m) return;
    log.completeMission(m.id);
    audio.found();
    hud.toast(`Misión cumplida: ${m.name}`, `${this.done} de ${MISSIONS.length}. Pulsa O para ver las demás.`, { hold: 3 });
  }
}
