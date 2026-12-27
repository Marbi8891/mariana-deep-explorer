import { InstancedMesh, InstancedBufferAttribute, Matrix4, Quaternion, Vector3, DynamicDrawUsage } from 'three';
import { place, spawnRange } from '../expeditions/active.js';
import { seafloorDepth } from '../physics/bathymetry.js';
import { MODELS } from './models.js';
import { creatureMaterial } from './material.js';

const UP = new Vector3(0, 1, 0);
const v = new Vector3();
const w = new Vector3();
const X = new Vector3();
const Y = new Vector3();
const Z = new Vector3();
const M = new Matrix4();
const Q = new Quaternion();
const S = new Vector3();
const rand = (a, b) => a + Math.random() * (b - a);

/** Una especie: dos mallas instanciadas (cerca y lejos) y el comportamiento de sus individuos. */
class Population {
  constructor(species, clock, group) {
    this.species = species;
    this.model = MODELS[species.id];
    this.range = spawnRange(species);
    // Manera de moverse: por defecto, la del hábitat; una especie puede ajustarla con `motion`
    this.motion = { pace: species.habitat === 'demersal' ? 0.1 : 0.35, follow: 0.7, wiggle: species.habitat === 'demersal' ? 1.6 : 0, band: [0.5, 3.2], spread: species.habitat === 'demersal' ? 2.6 : Math.min(9, 2.2 + species.length * (species.displayScale ?? 1) * 9), ...species.motion };
    this.scale = species.length * (species.displayScale ?? 1);
    this.clock = clock;
    this.group = group;
    this.members = [];
    this.meshes = null;
    this.center = new Vector3();
    this.heading = new Vector3(1, 0, 0);
    this.active = false;
    this.cooldown = 0;
    this.bait = null; // punto al que acude mientras dure el cebo
  }

  /** Geometrías y materiales se crean la primera vez que hacen falta (carga progresiva). */
  prepare() {
    if (this.meshes) return;
    const n = this.species.count;
    this.material = creatureMaterial(this.model, this.clock);
    this.meshes = [1, 0].map((hi) => {
      const g = this.model.build(hi);
      g.setAttribute('aPhase', new InstancedBufferAttribute(new Float32Array(n), 1).setUsage(DynamicDrawUsage));
      const mesh = new InstancedMesh(g, this.material, n);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.count = 0;
      mesh.castShadow = this.species.habitat !== 'pelagic';
      if (this.model.opacity) mesh.renderOrder = 3;
      this.group.add(mesh);
      return mesh;
    });
  }

  spawn(ctx, focus = null) {
    this.prepare();
    const { species: s } = this;
    if (s.school) {
      this.place(ctx, this.center, focus);
      this.heading.set(rand(-1, 1), 0, rand(-1, 1)).normalize();
    }
    const { spread } = this.motion;
    this.members = Array.from({ length: s.count }, (_, i) => {
      const m = { p: new Vector3(), d: new Vector3(rand(-1, 1), 0, rand(-1, 1)).normalize(), goal: new Vector3(), phase: Math.random(), size: rand(0.78, 1.12), off: new Vector3(), timer: rand(0, 6), flee: 0 };
      if (s.count <= 1) m.size = 1;
      if (s.school) {
        m.off.set(rand(-1, 1), rand(-0.5, 0.5), rand(-1, 1)).multiplyScalar(spread);
        m.p.copy(this.center).add(m.off);
      } else this.place(ctx, m.p, i === 0 ? focus : null);
      if (i === 0 && focus) { m.d.set(ctx.forward.z, 0, -ctx.forward.x).normalize(); m.timer = 9; } // de perfil
      m.goal.copy(m.d);
      this.settle(m);
      return m;
    });
    this.active = true;
  }

  /** Sitúa un punto por delante del vehículo, dentro del rango de la especie y fuera del relieve. */
  place(ctx, out, focus) {
    if (focus) { out.copy(focus); this.clamp(out); return; }
    const near = 6.5 + this.scale * 1.7; // los pequeños aparecen cerca; los grandes, a distancia
    const far = near + 7 + this.scale;
    v.copy(ctx.forward).setY(ctx.forward.y * 0.5).normalize().multiplyScalar(1.2);
    if (ctx.apparent.lengthSq() > 9) v.addScaledVector(w.copy(ctx.apparent).normalize(), 0.9);
    v.x += rand(-0.75, 0.75); v.y += rand(-0.22, 0.22); v.z += rand(-0.75, 0.75);
    v.normalize().multiplyScalar(rand(near, far));
    out.copy(ctx.position).add(v).addScaledVector(ctx.apparent, 0.5);
    this.clamp(out);
  }
  clamp(p) {
    const floor = -seafloorDepth(p.x, p.z);
    if (this.species.habitat === 'demersal') p.y = Math.min(Math.max(p.y, floor + this.motion.band[0]), floor + this.motion.band[1]);
    else if (this.species.habitat === 'pelagic') p.y = Math.max(p.y, floor + 1.5 + this.scale * 0.6);
    p.y = Math.min(-this.range[0], Math.max(-this.range[1], p.y));
  }
  settle(m) {
    if (this.species.habitat !== 'benthic') return;
    m.p.y = -seafloorDepth(m.p.x, m.p.z);
  }

  update(dt, ctx, hiDistance) {
    if (!this.active) return;
    const { species: s, meshes, scale } = this;
    let hi = 0;
    let lo = 0;
    let nearest = Infinity;
    if (this.bait && s.school) this.center.lerp(w.copy(this.bait).setY(this.bait.y + 0.3), Math.min(1, dt * 0.5));
    if (s.school) {
      this.heading.applyAxisAngle(UP, Math.sin(this.clock.value * 0.21 + scale * 9) * 0.35 * dt);
      this.center.addScaledVector(this.heading, this.motion.pace * dt);
      v.copy(this.center).sub(ctx.position);
      const d = v.length();
      if (d < 7 && d > 0.01) this.center.addScaledVector(v, (dt * 2.4) / d); // esquivan el casco
      this.clamp(this.center);
    }
    for (const m of this.members) {
      this.#move(m, dt, ctx);
      const dist = m.p.distanceTo(ctx.position);
      m.dist = dist;
      nearest = Math.min(nearest, dist);
      this.#pose(m);
      S.setScalar(scale * m.size);
      M.compose(m.p, Q, S);
      const near = m.p.distanceTo(ctx.camera) < hiDistance + scale * 6;
      const mesh = meshes[near ? 0 : 1];
      const i = near ? hi++ : lo++;
      mesh.setMatrixAt(i, M);
      mesh.geometry.attributes.aPhase.array[i] = m.phase;
    }
    meshes[0].count = hi;
    meshes[1].count = lo;
    for (const mesh of meshes) { mesh.instanceMatrix.needsUpdate = true; mesh.geometry.attributes.aPhase.needsUpdate = true; }
    this.nearest = nearest;
  }

  #move(m, dt, ctx) {
    const { species: s, scale } = this;
    m.timer -= dt;
    if (s.school) {
      const t = this.clock.value;
      v.copy(m.off).applyAxisAngle(UP, Math.sin(t * 0.3 + m.phase * 2) * 0.3);
      v.y += Math.sin(t * 0.9 + m.phase * 20) * 0.35;
      v.add(this.center).sub(m.p);
      m.p.addScaledVector(v, Math.min(1, dt * this.motion.follow));
      w.copy(this.heading).addScaledVector(v, 0.35).setY(v.y * 0.25);
      if (this.motion.wiggle) w.applyAxisAngle(UP, Math.sin(t * 0.8 + m.phase * 30) * this.motion.wiggle);
      m.d.lerp(w.normalize(), Math.min(1, dt * 2.5)).normalize();
      if (s.habitat === 'demersal') m.p.y = Math.max(m.p.y, -seafloorDepth(m.p.x, m.p.z) + 0.08);
      return;
    }
    if (this.model.gait === 'still') return;
    if (m.timer <= 0) {
      m.timer = rand(4, 10);
      m.goal.set(rand(-1, 1), s.habitat === 'benthic' ? 0 : rand(-0.25, 0.25), rand(-1, 1)).normalize();
      v.copy(ctx.position).sub(m.p);
      if (v.length() > 17 + scale) m.goal.lerp(v.normalize(), 0.6).normalize(); // curiosidad: no se pierden de vista
      if (this.bait) { m.goal.copy(this.bait).sub(m.p).normalize(); m.timer = 2.5; }
    }
    v.copy(m.p).sub(ctx.position);
    const keep = 4.5 + scale * 0.75;
    if (s.habitat !== 'benthic' && v.length() < keep) { m.goal.copy(v).normalize(); m.flee = 1.5; }
    m.flee = Math.max(0, m.flee - dt);
    m.d.lerp(m.goal, Math.min(1, dt * (m.flee ? 1.8 : 0.45))).normalize();
    const speed = { fish: 0.22, squid: 0.35, jelly: 0.08, crawl: 0.012, legs: 0.2, still: 0, ripple: 0.2 }[this.model.gait] * (m.flee ? 4 : 1);
    if (this.model.gait === 'jelly') { m.p.y += Math.sin(this.clock.value * 0.35 + m.phase * 9) * 0.12 * dt; m.p.addScaledVector(m.d, speed * dt); } else m.p.addScaledVector(m.d, speed * dt);
    if (s.habitat === 'benthic') this.settle(m); else this.clamp(m.p);
  }

  /** Orientación en Q a partir de la dirección de avance. */
  #pose(m) {
    const { gait } = this.model;
    if (this.species.habitat === 'benthic') {
      const e = 0.6;
      const { x, z } = m.p;
      Y.set(seafloorDepth(x + e, z) - seafloorDepth(x - e, z), 2 * e, seafloorDepth(x, z + e) - seafloorDepth(x, z - e)).normalize();
    } else Y.copy(UP);
    if (gait === 'jelly') { Z.set(Math.sin(m.phase * 40) * 0.35, 1, Math.cos(m.phase * 40) * 0.35).normalize(); Y.set(1, 0, 0); } else if (this.model.hangs) { Z.copy(m.d).setY(1.6).normalize(); Y.set(0, 0, 1); } else Z.copy(m.d);
    X.crossVectors(Y, Z).normalize();
    if (this.species.habitat === 'benthic') Z.crossVectors(X, Y); else Y.crossVectors(Z, X);
    Q.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  }

  retire() {
    this.active = false;
    this.bait = null;
    this.members = [];
    this.nearest = Infinity;
    this.meshes?.forEach((m) => { m.count = 0; });
  }
}

/** Decide qué especies acompañan al sumergible según profundidad y las recicla cuando quedan atrás. */
export class Fauna {
  constructor(scene) {
    this.clock = { value: 0 };
    this.scene = scene;
    this.populations = place.species.map((s) => new Population(s, this.clock, scene));
    this.byId = Object.fromEntries(this.populations.map((p) => [p.species.id, p]));
    this.hiDistance = 20;
    this.known = () => false;
  }
  setQuality(q) { this.hiDistance = q.faunaHiDistance; }

  update(dt, ctx) {
    this.clock.value += dt;
    const { depth, altitude } = ctx;
    const speed = ctx.apparent.length();
    for (const p of this.populations) {
      p.cooldown -= dt;
      const [a, b] = p.range;
      const { habitat } = p.species;
      const slack = Math.min(40, 8 + b * 0.15); // margen para verla llegar, menor en aguas someras
      const { near } = p.species;
      const home = !near || Math.hypot(ctx.position.x - near.x, ctx.position.z - near.z) < near.radius;
      const suits = home && depth > a - 12 && depth < b + slack && (habitat === 'pelagic' ? altitude > 6 || p.species.nearFloor : altitude < 45 && depth + altitude < b + slack);
      if (p.active) {
        p.update(dt, ctx, this.hiDistance);
        if (p.nearest > 62 + p.scale * 2 || (!suits && p.nearest > 40)) { p.retire(); p.cooldown = rand(1, 4); }
      } else if (suits && p.cooldown <= 0) {
        // A gran velocidad solo se presentan especies aún no catalogadas, para no saturar el descenso
        if (speed > 20 && this.known(p.species.id) && Math.random() > dt * 0.2) continue;
        p.spawn(ctx);
      }
    }
  }

  /** Encuentro garantizado en un punto (modo documental). */
  summon(id, ctx, at) { const p = this.byId[id]; p.retire(); p.spawn(ctx, at); }
  /** Trae a la especie estudiada con cebo que corresponda a esta profundidad. */
  lure(point, ctx) {
    const p = this.populations.find((q) => q.species.bait && ctx.depth >= q.range[0] && ctx.depth <= q.range[1] && (q.species.habitat === 'pelagic' || ctx.altitude < 45));
    if (!p) return null;
    p.retire();
    p.spawn(ctx, w.copy(point).addScaledVector(ctx.forward, 3 + p.scale).clone());
    p.bait = point.clone();
    return p.species;
  }
  setNight(on) { for (const p of this.populations) p.range = spawnRange(p.species, on); }
  clear() { this.populations.forEach((p) => { p.retire(); p.cooldown = 0; }); }

  /** Posiciones para el sónar: un eco por banco y uno por individuo solitario. */
  contacts() { return this.populations.filter((p) => p.active).flatMap((p) => (p.species.school ? [p.center] : p.members.map((m) => m.p))); }

  /** Especies con algún individuo cerca y dentro del encuadre. */
  inView(origin, look) {
    return this.populations.filter((p) => p.active && p.members.some((m) => m.dist < 16 + p.scale * 3 && v.copy(m.p).sub(origin).normalize().dot(look) > 0.86)).map((p) => p.species);
  }

  /** Individuo más centrado en la vista y al alcance del escáner. */
  target(origin, look) {
    let best = null;
    let score = 0.55;
    for (const p of this.populations) {
      if (!p.active) continue;
      const reach = 27 + p.scale * 2.5;
      for (const m of p.members) {
        if (m.dist > reach) continue;
        const dot = v.copy(m.p).sub(origin).normalize().dot(look);
        const k = dot + (this.known(p.species.id) ? 0 : 0.18) - m.dist * 0.004;
        if (k > score) { score = k; best = { species: p.species, member: m, radius: Math.max(0.25, p.scale * 0.5) }; }
      }
    }
    return best;
  }
}
