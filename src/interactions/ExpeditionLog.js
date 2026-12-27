import { place } from '../expeditions/active.js';

/** Descubrimientos, muestras y puntos visitados. Se guarda en el navegador, si este lo permite, aparte para cada expedición. */
export class ExpeditionLog {
  constructor() {
    this.discoveries = {};
    this.samples = [];
    this.visited = {};
    this.completed = null;
    this.missions = {};
    this.feats = {};
    this.deepest = 0;
    this.dive = null; // inmersión en curso, para continuarla otro día
    try { Object.assign(this, JSON.parse(localStorage.getItem(place.storage) ?? '{}')); } catch { /* sin almacenamiento: dura lo que la sesión */ }
  }
  save() {
    const { discoveries, samples, visited, completed, missions, feats, deepest, dive } = this;
    try { localStorage.setItem(place.storage, JSON.stringify({ discoveries, samples, visited, completed, missions, feats, deepest, dive })); } catch { /* ídem */ }
  }
  discover(id, depth) {
    if (this.discoveries[id]) return false;
    this.discoveries[id] = { depth: Math.round(depth) };
    this.save();
    return true;
  }
  feat(id) { if (this.feats[id]) return; this.feats[id] = true; this.save(); }
  completeMission(id) { this.missions[id] = true; this.save(); }
  visit(id) { this.visited[id] = true; this.save(); }
  addSample(sample) { this.samples.unshift(sample); this.samples.length = Math.min(this.samples.length, 60); this.save(); }
  reset() { this.discoveries = {}; this.samples = []; this.visited = {}; this.completed = null; this.missions = {}; this.feats = {}; this.deepest = 0; this.save(); }
}
