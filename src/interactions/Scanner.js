const SCAN_SECONDS = 1.5;

/** Identificación: hay que mantener al animal a la vista y al alcance mientras se completa el barrido. */
export class Scanner {
  constructor() { this.reset(); }
  reset() { this.active = null; this.progress = 0; }
  begin(target) { this.active = target; this.progress = 0; }
  /** @returns {'done'|'lost'|null} */
  update(dt, current) {
    if (!this.active) return null;
    if (!current || current.species.id !== this.active.species.id) { this.reset(); return 'lost'; }
    this.active.member = current.member;
    this.progress += dt / SCAN_SECONDS;
    return this.progress >= 1 ? 'done' : null;
  }
}
