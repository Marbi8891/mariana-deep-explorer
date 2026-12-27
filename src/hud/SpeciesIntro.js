import gsap from 'gsap';
import { $ } from './dom.js';

/** Presenta cada especie la primera vez que se deja ver en la expedición: nombre, explicación breve y voz. */
export class SpeciesIntro {
  constructor(app) {
    this.app = app;
    this.root = $('#intro');
    this.seen = new Set();
    this.current = null;
  }
  reset() { this.seen.clear(); this.#hide(); }

  /** De una en una: las demás esperan a que quede libre y sigan a la vista. */
  watch(origin, look) {
    const { app } = this;
    if (!app.introsOn || this.current || app.narrator.speaking || app.scanner.active || app.hud.noticing || !$('#card').hidden) return;
    const species = app.fauna.inView(origin, look).find((s) => !this.seen.has(s.id));
    if (species) { this.show(species); app.narrator.say(`especie-${species.id}`); }
  }

  show(species) {
    if (!this.app.introsOn) return;
    this.seen.add(species.id);
    this.current = species;
    this.left = Math.max(8, species.intro.split(' ').length / 2.5 + 3);
    const [name, scientific, text] = this.root.children;
    name.textContent = species.common;
    scientific.textContent = species.scientific;
    text.textContent = species.intro;
    this.root.hidden = false;
    gsap.fromTo(this.root, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out', overwrite: true });
  }

  /** Al abrir la ficha completa la presentación sobra. */
  dismiss(species) { this.seen.add(species.id); if (this.current) { if (!this.app.tour.active) this.app.narrator.stop(); this.#hide(); } }

  update(dt) {
    if (!this.current) return;
    // Un aviso que llega a mitad se lee primero (en el móvil la presentación le cede el sitio)
    this.root.classList.toggle('waiting', this.app.hud.noticing);
    if (this.app.hud.noticing) return;
    this.left -= dt;
    // En el documental la voz cuenta la parada, así que solo manda el tiempo de lectura
    if (this.left > 0 || (this.app.narrator.speaking && !this.app.tour.active)) return;
    this.current = null;
    gsap.to(this.root, { opacity: 0, duration: 0.5, overwrite: true, onComplete: () => { if (!this.current) this.root.hidden = true; } });
  }
  #hide() { this.current = null; gsap.killTweensOf(this.root); this.root.hidden = true; }
}
