import { $, text } from './dom.js';
import { place } from '../expeditions/active.js';

const touch = () => document.documentElement.classList.contains('touch');
/** Cada paso se da por hecho cuando se hace, no al pulsar «Siguiente». */
const STEPS = [
  { keys: 'Gira: arrastra con el ratón o pulsa <kbd>A</kbd> <kbd>D</kbd>', touch: 'Gira: arrastra el dedo por la pantalla', done: (c, a) => Math.abs(a.cameraRig.yaw - c.yaw) > 0.3 },
  { keys: 'Baja: mantén <kbd>↓</kbd>', touch: 'Baja: mantén el botón «Bajar»', done: (c, a) => a.sub.depth > 12 },
  { keys: 'Avanza hacia donde miras: mantén <kbd>W</kbd>', touch: 'Avanza: empuja la palanca hacia arriba', done: (c) => c.pushed > 0.8 },
  { keys: 'Para llegar sin esfuerzo, pulsa <kbd>G</kbd>: el piloto automático te lleva %META%', touch: 'Para llegar sin esfuerzo, toca «Piloto automático»: te lleva %META%', done: (c, a) => a.autopilot.active || c.clock > 12 },
];

/** Guía de los primeros segundos: cuatro gestos y desaparece. */
export class Coach {
  constructor(app) { this.app = app; this.root = $('#coach'); this.index = -1; }
  get active() { return this.index >= 0; }
  start() { this.#go(0); }
  stop() { this.index = -1; this.root.hidden = true; }

  #go(i) {
    if (i === STEPS.length) { this.stop(); this.app.coached = true; this.app.saveSettings(); return; }
    this.index = i;
    this.yaw = this.app.cameraRig.yaw;
    this.pushed = this.clock = 0;
    const [count, line] = this.root.children;
    text(count, `Paso ${i + 1} de ${STEPS.length}`);
    line.innerHTML = STEPS[i][touch() ? 'touch' : 'keys'].replace('%META%', place.goal.towards);
    this.root.hidden = false;
  }
  update(dt) {
    if (!this.active) return;
    this.clock += dt;
    if (this.app.input.axes.forward > 0) this.pushed += dt;
    if (this.app.autopilot.active) this.#go(STEPS.length); // ya sabe lo más útil
    else if (STEPS[this.index].done(this, this.app)) this.#go(this.index + 1);
  }
  skip() { this.#go(STEPS.length); }
}
