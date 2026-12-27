import { Vector3 } from 'three';
import gsap from 'gsap';
import { $, $$, text, fmt, clock, geo } from './dom.js';
import { place } from '../expeditions/active.js';
import { PROVENANCE } from '../scientific-data/provenance.js';
import { absoluteAtm, temperatureAt } from '../physics/seawater.js';
import { toGeographic } from '../physics/bathymetry.js';

import { NIGHT } from '../ocean/sky.js';
import { WARPS } from '../navigation/TimeKeeper.js';

const v = new Vector3();
const span = (m) => (m > 999 ? `${fmt(m / 1000, 1)} km` : `${fmt(m)} m`);

/** Instrumentos permanentes, marcadores sobre la escena y avisos. No contiene lógica de simulación. */
export class Hud {
  constructor(app) {
    this.app = app;
    this.el = Object.fromEntries(['depth', 'pressure', 'temp', 'speed', 'alt', 'geo', 'time'].map((k) => [k, $(`#t-${k}`)]));
    this.timer = 0;
    this.zone = null;
    this.maxDepth = 0;
    this.markers = [];
    for (const i of $$('i[data-prov]')) { const p = PROVENANCE[i.dataset.prov]; i.textContent = p.symbol; i.title = `${p.label}. ${p.help}`; i.setAttribute('role', 'img'); i.setAttribute('aria-label', p.label); }
    this.pad = $$('#pad [data-hold]').map((el) => { const [axis, value] = el.dataset.hold.split(':'); return { classList: el.classList, axis, value: Number(value) }; });
    const ribbon = $('#ribbon');
    const { maxDepth } = place;
    const marks = [0];
    for (const { from } of place.zones.slice(2)) if (Math.min(from - marks.at(-1), maxDepth - from) > maxDepth * 0.045) marks.push(from); // las muy juntas se pisarían
    for (const m of [...marks, maxDepth]) {
      const s = document.createElement('span');
      s.style.top = `${(m / maxDepth) * 100}%`;
      s.textContent = fmt(m);
      ribbon.append(s);
    }
    this.dots = app.beacons.list.map((b) => { const e = document.createElement('em'); e.style.top = `${(b.depth / maxDepth) * 100}%`; ribbon.append(e); return e; });
    $('#warp div').innerHTML = WARPS.map((w, i) => `<button type="button" data-warp="${i}" aria-pressed="false">×${w}</button>`).join('');
  }

  update(dt) {
    this.#track();
    this.timer += dt;
    if (this.timer < 0.1) return;
    this.timer = 0;
    const { sub, log, beacons } = this.app;
    const d = sub.dynamics;
    const { el } = this;
    const { depth } = d;
    text(el.depth, fmt(depth, depth < 10 ? 1 : 0));
    text(el.pressure, fmt(absoluteAtm(depth), depth < 1000 ? 1 : 0));
    text(el.temp, fmt(temperatureAt(depth), 1));
    text(el.speed, fmt(d.speed, 1));
    text(el.alt, d.altitude > 999 ? `${fmt(d.altitude / 1000, 1)} km` : `${fmt(d.altitude)} m`);
    text(el.geo, geo(toGeographic(d.position.x, d.position.z)));
    text(el.time, clock(d.expeditionTime));
    const { axes } = this.app.input;
    for (const k of this.pad) k.classList.toggle('on', Math.sign(axes[k.axis]) === k.value);
    const { autopilot, course } = this.app;
    $('#pilot').setAttribute('aria-pressed', String(autopilot.active));
    text($('#pilot small'), autopilot.active ? `Rumbo a ${autopilot.target.name}. Pulsa para salir` : course ? `Ir a ${course.poi.name}` : 'Elige destino en el mapa');
    this.maxDepth = Math.max(this.maxDepth, depth);
    const h = $('#ribbon').clientHeight;
    $('#ribbon-now').style.transform = `translateY(${(depth / place.maxDepth) * h}px)`;
    $('#ribbon-max').style.height = `${(this.maxDepth / place.maxDepth) * 100}%`;
    if (this.app.tour.active) text($('#warp-note'), this.app.tour.warp > 1.5 ? `Reloj acelerado ×${fmt(this.app.tour.warp)}` : '');
    beacons.list.forEach((b, i) => this.dots[i].classList.toggle('on', Boolean(log.visited[b.poi.id])));
  }

  setZone(zone, announce) {
    this.zone = zone;
    text($('#phase-n'), `Fase ${zone.phase} de ${place.zones.length}`);
    text($('#phase-name'), zone.name);
    text($('#phase-light'), zone.light);
    if (NIGHT.value && zone.from < 1000) text($('#phase-light'), 'Luz de luna');
    if (announce) this.toast(zone.name, zone.summary, { hold: 5.5 });
  }

  setWarp(index, effective, note) {
    $$('#warp button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
    text($('#warp-note'), note ? `Ahora ×${fmt(effective, effective < 10 && effective % 1 > 0.05 ? 1 : 0)}: ${note}` : '');
  }

  toast(title, body = '', { warn = false, hold = 3 } = {}) {
    const t = $('#toast');
    t.classList.toggle('warn', warn);
    t.replaceChildren(Object.assign(document.createElement('b'), { textContent: title }), body);
    this.notice?.kill();
    this.notice = gsap.timeline().fromTo(t, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }).to(t, { opacity: 0, duration: 0.7 }, `+=${hold}`);
  }

  /** Referencia de profundidad: línea discreta que no compite con los avisos. */
  milestone(m) {
    const el = $('#milestone');
    text(el.children[0], `${fmt(m.depth)} m · ${m.name}`);
    text(el.children[1], m.text);
    this.mark?.kill();
    this.mark = gsap.timeline().set(el, { opacity: 0 }).to(el, { opacity: 1, duration: 0.4 }).to(el, { opacity: 0, duration: 0.8 }, '+=7');
  }

  /** Hay un aviso en pantalla. */
  get noticing() { return Boolean(this.notice?.isActive()); }

  caption(c) {
    const box = $('#caption');
    box.hidden = !c;
    document.documentElement.classList.toggle('touring', Boolean(c));
    if (!c) return;
    text($('#caption-n'), `Parada ${c.index + 1} de ${c.total}`);
    text($('#caption-title'), c.title);
    text($('#caption-body'), c.text);
    gsap.fromTo('.caption-text', { opacity: 0 }, { opacity: 1, duration: 0.8 });
  }

  prompt(label) {
    const p = $('#prompt');
    if (p.hidden === !label) { if (label) text(p.lastElementChild, label); return; }
    p.hidden = !label;
    if (label) text(p.lastElementChild, label);
  }

  /** Proyecta un punto del mundo a píxeles; null si queda detrás. */
  project(point) {
    const { camera } = this.app.engine;
    v.copy(point).project(camera);
    if (v.z > 1) return null;
    return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight };
  }

  bracket(target, scanner, known) {
    const b = $('#bracket');
    const at = target && this.project(target.member.p);
    b.hidden = !at;
    if (!at) return;
    const { camera } = this.app.engine;
    const size = Math.min(innerHeight * 0.6, Math.max(54, (target.radius * 2.5 * innerHeight) / (2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.distanceTo(target.member.p))));
    b.style.transform = `translate(${at.x}px, ${at.y}px)`;
    b.style.setProperty('--s', `${size}px`);
    b.style.setProperty('--p', scanner.progress);
    b.classList.toggle('scanning', Boolean(scanner.active));
    text(b.firstElementChild, scanner.active ? 'Identificando…' : known || this.app.intro.seen.has(target.species.id) ? target.species.common : 'Organismo sin identificar');
  }

  /** Para el rumbo se separan la distancia horizontal y lo que falta por bajar. */
  #leg(b) {
    const p = this.app.sub.position;
    const down = p.y - b.position.y;
    return span(Math.hypot(b.position.x - p.x, b.position.z - p.z)) + (down > 50 ? ` · ${fmt(down)} m más abajo` : '');
  }

  /** Marcadores de los puntos de interés cercanos y del rumbo fijado. */
  #track() {
    const { beacons, course, playing } = this.app;
    const box = $('#markers');
    const list = playing ? beacons.list.filter((b) => b.distance < 170 || b === course).sort((a, b) => a.distance - b.distance).slice(0, 4) : [];
    while (this.markers.length < list.length) { const s = document.createElement('span'); s.append(document.createElement('b'), document.createElement('small')); box.append(s); this.markers.push(s); }
    this.markers.forEach((m, i) => {
      const b = list[i];
      let p = b && this.project(b.position);
      let turn = '';
      if (b && b === course) {
        // El rumbo se mantiene en el borde de la pantalla cuando el destino queda fuera
        if (!p) p = { x: v.x > 0 ? 0 : innerWidth, y: innerHeight * 0.5 };
        if (p.x <= 0) turn = ' · a la izquierda'; else if (p.x >= innerWidth) turn = ' · a la derecha';
        p.x = Math.min(innerWidth - 230, Math.max(170, p.x)); p.y = Math.min(innerHeight * 0.72, Math.max(120, p.y));
      }
      m.hidden = !p;
      if (!p) return;
      m.classList.toggle('course', b === course);
      m.style.transform = `translate(${p.x}px, ${p.y}px)`;
      text(m.firstElementChild, b.poi.name);
      text(m.lastElementChild, (b === course ? this.#leg(b) : span(b.distance)) + turn);
    });
  }
}
