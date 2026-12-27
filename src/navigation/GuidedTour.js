import { MathUtils, Vector3 } from 'three';
import { place } from '../expeditions/active.js';
import { seafloorDepth } from '../physics/bathymetry.js';

const CRUISE = 2.2; // m/s: el reloj se acelera lo justo para que el casco nunca vaya más deprisa que esto

/** Piloto automático con narración. Avanza cuando ha llegado y ha dado tiempo a leer o escuchar el texto. */
export class GuidedTour {
  constructor(app) {
    this.app = app;
    this.index = -1;
    this.from = new Vector3();
    this.to = new Vector3();
    this.subject = new Vector3();
    this.paused = false;
  }
  get active() { return this.index >= 0; }
  get step() { return place.tour[this.index]; }

  start(i = 0) { this.app.cameraRig.raise = 4.6; this.#enter(i); }
  stop() { this.index = -1; this.app.cameraRig.raise = 0; this.app.cameraRig.focus = null; this.app.sub.lamps.dim = 1; this.app.narrator.stop(); }
  next() { if (this.index < place.tour.length - 1) this.#enter(this.index + 1); }
  previous() { if (this.index > 0) this.#enter(this.index - 1); }

  #enter(i) {
    const { app } = this;
    this.index = i;
    const s = place.tour[i];
    const p = app.sub.dynamics.position;
    this.from.set(p.x, p.y, p.z);
    this.to.set(s.x, s.depth != null ? -s.depth : -seafloorDepth(s.x, s.z) + s.alt, s.z);
    this.clock = 0;
    this.arrived = false;
    this.read = Math.max(7, s.text.split(' ').length / 2.5 + 3);
    this.distance = this.from.distanceTo(this.to);
    this.duration = s.go ? Math.max(6, s.go) : 0.01;
    this.warp = 1;
    const dx = this.to.x - this.from.x;
    const dz = this.to.z - this.from.z;
    this.yaw = s.yaw ?? (Math.hypot(dx, dz) > 12 ? Math.atan2(-dx, -dz) : app.cameraRig.yaw);
    app.cameraRig.focus = null;
    app.cameraRig.setMode('chase');
    if (s.cam === 'cabin') { app.cameraRig.setMode('cabin'); app.cameraRig.blend = 1; }
    app.hud.caption({ index: i, total: place.tour.length, title: s.title, text: s.text });
    app.narrator.say(`tour-${i + 1}`);
  }

  #cinematic(s) {
    const rig = this.app.cameraRig;
    rig.orbitRadius = s.radius; rig.orbitHeight = s.height;
    rig.setMode('orbit');
  }

  /** Vuelve a leer la parada actual, por ejemplo al activar la voz a mitad. */
  repeat() { if (this.active) this.app.narrator.say(`tour-${this.index + 1}`); }

  update(dt) {
    const { app, step: s } = this;
    app.cameraRig.zoom = 1;
    const rig = app.cameraRig;
    this.clock += dt;
    const t = Math.min(1, this.clock / this.duration);
    const k = MathUtils.smootherstep(t, 0, 1);
    const p = app.sub.dynamics.position;
    const x = MathUtils.lerp(this.from.x, this.to.x, k);
    const z = MathUtils.lerp(this.from.z, this.to.z, k);
    let y = MathUtils.lerp(this.from.y, this.to.y, k);
    if (t < 1) y = Math.max(y, -seafloorDepth(x, z) + 9 * Math.min(1, (1 - k) * 6) + 3);
    y = t < 1 && this.distance > 1 ? p.y + (y - p.y) * Math.min(1, dt * 5) : p.y + (this.to.y - p.y) * Math.min(1, dt * 1.6);
    this.warp = Math.max(1, Math.hypot(x - p.x, y - p.y, z - p.z) / dt / CRUISE);
    app.sub.dynamics.drive(x, y, z, dt, this.warp);
    const fast = t < 0.97;
    app.sub.input.forward = fast ? 0.6 : 0.05;
    app.sub.input.up = fast ? -0.7 : 0;
    const swing = MathUtils.euclideanModulo(this.yaw - rig.yaw + Math.PI, Math.PI * 2) - Math.PI;
    rig.yaw += swing * Math.min(1, dt * 1.1);
    let pitch = fast ? -0.34 : s.alt ? -0.16 : -0.05;
    const close = rig.mode === 'escort' && rig.guestAt;
    if (close) { // los focos apuntan al animal
      const d = rig.guestAt;
      this.yaw = Math.atan2(p.x - d.x, p.z - d.z);
      pitch = Math.atan2(d.y - p.y, Math.hypot(d.x - p.x, d.z - p.z)) + 0.13;
    }
    app.sub.lamps.dim += ((close ? 0.5 : 1) - app.sub.lamps.dim) * Math.min(1, dt * 1.5);
    rig.pitch += (pitch - rig.pitch) * Math.min(1, dt * 0.9);

    if (!this.arrived && t > 0.86) {
      this.arrived = true;
      if (s.meet) {
        const { yaw } = this;
        this.subject.set(this.to.x - Math.sin(yaw) * s.at, this.to.y - (s.alt ? 1.2 : 0.6), this.to.z - Math.cos(yaw) * s.at);
        app.fauna.summon(s.meet, app.context, this.subject);
        app.autoIdentify(s.meet);
        if (!s.final) rig.escort(app.fauna.byId[s.meet]);
      }
      if (s.sonar) app.pingSonar();
      if (s.cam === 'orbit') { this.#cinematic(s); rig.orbit = this.yaw + 0.7; if (s.meet) rig.focus = this.subject; }
    }
    if (this.arrived && s.final && this.clock > this.duration + 6) app.complete();
    if (this.paused || this.clock < Math.max(this.duration + (s.meet ? 7 : 3), this.read) || app.narrator.speaking) return;
    if (s.final) app.tourEnded(); else this.next();
  }
}
