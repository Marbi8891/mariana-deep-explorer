import { Vector3, Quaternion, Euler, MathUtils, CatmullRomCurve3 } from 'three';
import { seafloorDepth } from '../physics/bathymetry.js';

const HATCH = new Vector3(0, 1.5, -0.6);
export const CAMERA_MODES = [{ id: 'chase', label: 'Exterior' }, { id: 'cabin', label: 'Cabina' }, { id: 'orbit', label: 'Cinemática' }];

/** Tres cámaras elegibles (persecución, cabina y órbita) y una de acompañamiento para el documental. La orientación la mandan yaw/pitch de quien pilota. */
export class CameraRig {
  constructor(camera, model) {
    this.camera = camera;
    this.model = model;
    this.mode = 'chase';
    this.yaw = 0;
    this.pitch = -0.06;
    this.orbit = 0.6;
    this.orbitHeight = 2.4;
    this.orbitRadius = 12;
    this.focus = null; // punto de mundo que comparte plano con el sumergible (modo documental)
    this.zoom = 1; // rueda del ratón: acerca o aleja las cámaras exteriores
    this.blend = 1;
    this.shiftY = 0;
    this.raise = 0; // sube el casco en el encuadre cuando hay narración debajo
    this.shake = 0;
    this.reach = 1;
    this.lift = 0;
    this.guest = null;
    this.guestSide = 1;
    this.shift = 0; // desplaza el encuadre en órbita para dejar sitio al texto
    this.from = { p: new Vector3(), q: new Quaternion() };
    this.p = new Vector3();
    this.q = new Quaternion();
    this.e = new Euler(0, 0, 0, 'YXZ');
    this.look = new Vector3();
    this.up = new Vector3();
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  setMode(mode) {
    if (mode === this.mode) return;
    this.from.p.copy(this.camera.position).sub(this.model.group.position);
    this.from.q.copy(this.camera.quaternion);
    this.blend = this.reducedMotion ? 1 : 0;
    this.mode = mode;
    document.documentElement.dataset.camera = mode;
  }
  next() {
    this.setMode(CAMERA_MODES[(CAMERA_MODES.findIndex((m) => m.id === this.mode) + 1) % CAMERA_MODES.length].id);
    return CAMERA_MODES.find((m) => m.id === this.mode);
  }
  zoomBy(step) { this.zoom = MathUtils.clamp(this.zoom * 1.12 ** step, 0.6, 1.9); }
  rotate(dx, dy) {
    if (this.mode === 'orbit') { this.orbit -= dx; this.orbitHeight = MathUtils.clamp(this.orbitHeight + dy * 8, -1.5, 8); return; }
    this.yaw -= dx;
    this.pitch = MathUtils.clamp(this.pitch - dy, -1.1, 0.9);
  }

  update(dt, time) {
    const sub = this.model.group;
    const s = sub.position;
    const cam = this.camera;
    const portrait = cam.aspect < 0.8;
    let fov = portrait ? 74 : 60;
    if (this.mode === 'board') {
      this.#board();
    } else if (this.mode === 'cabin') {
      this.q.copy(sub.quaternion);
      this.p.set(0, -0.12, -2.15).applyQuaternion(sub.quaternion).add(s);
      fov = portrait ? 90 : 78;
    } else if (this.mode === 'escort' && this.guest?.active) {
      this.#follow(dt, s);
    } else if (this.mode === 'orbit') {
      this.orbit += dt * (this.reducedMotion ? 0 : this.shift ? 0.02 * Math.cos(time * 0.2) : 0.07);
      this.p.set(Math.sin(this.orbit) * this.orbitRadius * this.zoom, this.orbitHeight, Math.cos(this.orbit) * this.orbitRadius * this.zoom).add(s);
      this.look.copy(s).setY(s.y + 0.4);
      if (this.focus) this.look.lerp(this.focus, 0.45);
      this.look.y -= this.shiftY;
      if (this.shift) { this.look.x -= Math.cos(this.orbit) * this.shift; this.look.z += Math.sin(this.orbit) * this.shift; }
      this.#lookAt(this.look);
    } else {
      this.e.set(this.pitch * 0.75, this.yaw, 0);
      this.q.setFromEuler(this.e);
      const back = portrait ? 15 : 11.5;
      this.p.set(0, 4.1, back).multiplyScalar(this.zoom).applyQuaternion(this.q);
      this.#clearView(dt, s);
      this.look.set(0, 2.6 - this.raise, -14).applyQuaternion(this.q).add(s);
      this.#lookAt(this.look);
    }
    if (this.mode !== 'cabin' && this.mode !== 'board') {
      const floor = -seafloorDepth(this.p.x, this.p.z) + (this.mode === 'escort' ? 0.45 : 1.2);
      if (this.p.y < floor) { this.p.y = floor; this.#lookAt(this.mode === 'chase' ? s : this.look); }
    }
    if (this.blend < 1) {
      this.blend = Math.min(1, this.blend + dt / (this.mode === 'escort' ? 2.4 : 0.9));
      const k = MathUtils.smootherstep(this.blend, 0, 1);
      this.p.sub(s).lerpVectors(this.from.p, this.p, k).add(s);
      this.q.slerpQuaternions(this.from.q, this.q, k);
    }
    this.shake = Math.max(0, this.shake - dt * 1.4);
    if (this.shake > 0 && !this.reducedMotion) { this.p.x += Math.sin(time * 61) * this.shake * 0.03; this.p.y += Math.sin(time * 73) * this.shake * 0.03; }
    cam.position.copy(this.p);
    cam.quaternion.copy(this.q);
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 5); cam.updateProjectionMatrix(); }
    const inside = this.mode === 'cabin' && this.blend > 0.75;
    this.model.exterior.visible = !inside;
    this.model.cabin.group.visible = inside;
    if (inside) this.model.cabin.group.position.set(0, -0.12, -2.15);
  }

  /** Embarque: la cámara sube sobre la escotilla y entra por ella. `boarding` va de 0 a 1 y lo mueve App. */
  startBoarding() {
    const local = this.model.group.worldToLocal(this.camera.position.clone());
    this.path = new CatmullRomCurve3([local, new Vector3(local.x * 0.45, 4.6, 2.6), new Vector3(0, 3.7, 0.25), new Vector3(0, 1.93, -0.52)]);
    this.fromLook = this.model.group.worldToLocal(this.camera.getWorldDirection(new Vector3()).multiplyScalar(local.length()).add(this.camera.position));
    this.boarding = 0;
    this.mode = document.documentElement.dataset.camera = 'board';
    this.blend = 1;
  }
  #board() {
    const { group } = this.model;
    const k = MathUtils.smootherstep(this.boarding, 0, 1);
    this.path.getPoint(k, this.p);
    group.localToWorld(this.p);
    this.look.lerpVectors(this.fromLook, HATCH, MathUtils.smoothstep(k, 0, 0.45));
    group.localToWorld(this.look);
    // La vertical de la cámara pasa del cielo a la proa para poder mirar hacia abajo sin saltos
    this.camera.up.set(0, 1, 0).lerp(this.up.set(0, 0, -1).applyQuaternion(group.quaternion), MathUtils.smoothstep(k, 0.3, 0.85)).normalize();
    this.#lookAt(this.look);
    this.camera.up.set(0, 1, 0);
  }

  /** Plano cercano de un animal, con los focos detrás de la cámara (modo documental). */
  escort(population) {
    this.guest = population;
    this.guestAt = null;
    this.guestSide *= -1; // alterna el lado en cada encuentro
    this.setMode('escort');
  }
  #follow(dt, s) {
    const { guest } = this;
    const target = guest.species.school ? guest.center : guest.members[0].p;
    this.guestAt ??= target.clone();
    this.guestAt.lerp(target, Math.min(1, dt * 1.8));
    const flat = guest.species.habitat === 'benthic';
    const d = MathUtils.clamp(guest.scale * (flat ? 3.4 : 2.1) + (guest.species.school ? 1.6 : 0.35), 1.5, 9.5);
    const a = Math.atan2(s.x - this.guestAt.x, s.z - this.guestAt.z) + this.guestSide * 0.62;
    this.p.set(this.guestAt.x + Math.sin(a) * d, this.guestAt.y + d * (flat ? 0.5 : 0.14), this.guestAt.z + Math.cos(a) * d);
    this.look.copy(this.guestAt).setY(this.guestAt.y - d * 0.17); // deja libre el tercio inferior para el texto
    this.#lookAt(this.look);
  }

  /** Acorta el brazo de la cámara si la ladera se interpone entre ella y el casco. `p` entra como desfase y sale en mundo. */
  #clearView(dt, s) {
    let reach = 0.36;
    let lift = 2;
    for (const [k, h] of [[1, 0], [0.85, 0], [0.95, 3.5], [0.8, 5.5], [0.62, 3], [0.62, 7], [0.45, 4]]) {
      if ([0.3, 0.55, 0.8, 1].every((f) => s.y + (this.p.y * k + h) * f > -seafloorDepth(s.x + this.p.x * k * f, s.z + this.p.z * k * f) + 0.8)) { reach = k; lift = h; break; }
    }
    const ease = Math.min(1, dt * 3.5);
    this.reach += (reach - this.reach) * ease;
    this.lift += (lift - this.lift) * ease;
    this.p.multiplyScalar(this.reach).add(s);
    this.p.y += this.lift;
  }

  #lookAt(target) {
    this.camera.position.copy(this.p);
    this.camera.lookAt(target);
    this.q.copy(this.camera.quaternion);
  }
}
