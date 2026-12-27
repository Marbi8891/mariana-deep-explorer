import { BufferGeometry, BufferAttribute, Mesh, MeshStandardMaterial, Group, InstancedMesh, IcosahedronGeometry, Matrix4, Quaternion, Vector3, Vector4, Sphere } from 'three';
import { seafloorDepth } from '../physics/bathymetry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash2, noise2 } from '../physics/noise.js';
import { rockTexture } from '../assets/textures.js';
import { SIZE, borderRing, computeChunk } from './terrain.js';
import TerrainWorker from './terrain.worker.js?worker&inline';

const LODS = [{ cells: 40, within: 62 }, { cells: 14, within: 118 }, { cells: 6, within: Infinity }];
const VERTICAL_REACH = 300;
const IN_FLIGHT = 3; // bloques pedidos a la vez al worker

/** Índices con faldón perimetral, que tapa las grietas entre niveles de detalle. */
function buildIndex(n) {
  const w = n + 1;
  const idx = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * w + i; idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const ring = borderRing(n);
  const base = w * w;
  ring.forEach((v, k) => { const k2 = (k + 1) % ring.length; idx.push(v, ring[k2], base + k, ring[k2], base + k2, base + k); });
  return { index: new BufferAttribute(new Uint16Array(idx), 1), vertices: base + ring.length };
}

export function terrainMaterial(sonar, texture) {
  const m = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.96, metalness: 0 });
  m.defines ??= {};
  m.onBeforeCompile = (s) => {
    s.uniforms.uRock = { value: texture };
    s.uniforms.uSonar = sonar.origin;
    s.uniforms.uSonarLevel = sonar.level;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        vec4 wp = vec4(transformed, 1.0); vec3 wn = objectNormal;
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp; wn = mat3(instanceMatrix) * wn;
        #endif
        vW = (modelMatrix * wp).xyz; vWN = normalize(mat3(modelMatrix) * wn);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vW; varying vec3 vWN; uniform sampler2D uRock; uniform vec4 uSonar; uniform float uSonarLevel;
        // Muestreo triplanar. Devuelve el color mezclado y acumula la pendiente, para no leer dos veces la misma textura.
        vec3 slopeSum = vec3(0.0);
        vec4 tri(float k, vec3 w, float bump) {
          vec3 p = vW * k;
          #ifdef TERRAIN_LITE // una lectura: solo el plano dominante
            vec4 s; vec3 g;
            if (w.y > w.x && w.y > w.z) { s = texture2D(uRock, p.xz); g = vec3(s.g - 0.5, 0.0, s.b - 0.5); }
            else if (w.x > w.z) { s = texture2D(uRock, p.zy); g = vec3(0.0, s.b - 0.5, s.g - 0.5); }
            else { s = texture2D(uRock, p.xy); g = vec3(s.gb - 0.5, 0.0); }
            slopeSum += g * bump; return s;
          #else
            vec4 a = texture2D(uRock, p.zy), b = texture2D(uRock, p.xz), c = texture2D(uRock, p.xy);
            slopeSum += bump * (vec3(0.0, a.b - 0.5, a.g - 0.5) * w.x + vec3(b.g - 0.5, 0.0, b.b - 0.5) * w.y + vec3(c.gb - 0.5, 0.0) * w.z);
            return a * w.x + b * w.y + c * w.z;
          #endif
        }`)
      .replace('#include <map_fragment>', `
        vec3 tw = pow(abs(normalize(vWN)), vec3(4.0)); tw /= tw.x + tw.y + tw.z;
        #ifdef TERRAIN_LITE
          vec4 mid = tri(0.13, tw, 1.0), big = mid, fine = tri(0.71, tw, 0.55);
        #else
          vec4 big = tri(0.021, tw, 0.0), mid = tri(0.13, tw, 1.0), fine = tri(0.71, tw, 0.55);
        #endif
        float relief = big.r * 0.45 + mid.r * 0.35 + fine.r * 0.2;
        float flatness = smoothstep(0.5, 0.86, normalize(vWN).y + (relief - 0.5) * 0.5);
        vec3 sediment = mix(vec3(0.3, 0.24, 0.175), vec3(0.54, 0.45, 0.33), relief);
        vec3 rock = mix(vec3(0.035, 0.04, 0.045), vec3(0.2, 0.175, 0.15), relief * relief * 1.5);
        rock = mix(rock, vec3(0.27, 0.16, 0.09), smoothstep(0.6, 0.85, big.g) * 0.4);
        diffuseColor.rgb *= mix(rock, sediment, flatness) * (0.72 + 0.56 * fine.r);`)
      .replace('#include <normal_fragment_maps>', `
        vec3 wn2 = normalize(normalize(vWN) + slopeSum * mix(2.3, 0.75, flatness));
        normal = normalize((viewMatrix * vec4(wn2, 0.0)).xyz);`)
      .replace('#include <fog_fragment>', `#include <fog_fragment>
        if (uSonarLevel > 0.001) {
          float d = distance(vW, uSonar.xyz); float behind = uSonar.w - d;
          float front = exp(-behind * behind * 0.09), trail = step(0.0, behind) * exp(-behind * 0.018);
          float c5 = vW.y / 5.0, line = 1.0 - smoothstep(0.0, 1.4, abs(fract(c5 - 0.5) - 0.5) / fwidth(c5));
          float c25 = vW.y / 25.0, major = 1.0 - smoothstep(0.0, 2.0, abs(fract(c25 - 0.5) - 0.5) / fwidth(c25));
          gl_FragColor.rgb += vec3(0.08, 0.72, 0.9) * uSonarLevel * (front * 0.8 + trail * (line * 0.5 + major * 0.9 + 0.03));
        }`);
  };
  return m;
}

/** Relieve por bloques con tres niveles de detalle, generado poco a poco y con geometrías recicladas. */
export class Seafloor {
  constructor(scene) {
    this.group = new Group();
    this.sonar = { origin: { value: new Vector4() }, level: { value: 0 } };
    this.texture = rockTexture();
    this.material = terrainMaterial(this.sonar, this.texture);
    this.lods = LODS.map((l) => ({ ...l, ...buildIndex(l.cells), free: [] }));
    this.chunks = new Map();
    this.queue = [];
    this.lastScan = new Vector3(Infinity, 0, 0);
    this.pending = new Map();
    this.ticket = 0;
    this.#startWorker();
    this.receiveShadow = false;
    scene.add(this.group);
    this.#createScatter();
  }

  setQuality(q) {
    this.radius = q.terrainRadius;
    this.scatterRadius = q.scatterRadius;
    this.receiveShadow = q.shadows;
    if (q.simpleTerrain) this.material.defines.TERRAIN_LITE = ''; else delete this.material.defines.TERRAIN_LITE;
    this.material.needsUpdate = true;
    this.texture.anisotropy = q.simpleTerrain ? 1 : 4;
    this.texture.needsUpdate = true;
    this.lastScan.set(Infinity, 0, 0);
    this.lastScatter.set(Infinity, 0, 0);
    for (const c of this.chunks.values()) c.mesh.receiveShadow = q.shadows;
  }

  /** Si el navegador no deja crear el worker, los bloques se calculan aquí, uno por fotograma. */
  #startWorker() {
    try {
      this.worker = new TerrainWorker();
      this.worker.onmessage = ({ data }) => {
        const job = this.pending.get(data.id);
        this.pending.delete(data.id);
        if (job && this.wanted.get(job.key)?.lod === job.lod && this.chunks.get(job.key)?.lod !== job.lod) this.#place(job, data.chunk);
      };
      this.worker.onerror = () => { this.worker = null; this.pending.clear(); this.lastScan.set(Infinity, 0, 0); };
    } catch { this.worker = null; }
  }

  update(position, all = false) {
    if (this.lastScan.distanceToSquared(position) > 64) { this.lastScan.copy(position); this.#scan(position); }
    if (all) while (this.queue.length) this.#build(this.queue.shift());
    else if (!this.worker) { if (this.queue.length) this.#build(this.queue.shift()); } else while (this.queue.length && this.pending.size < IN_FLIGHT) {
      const job = this.queue.shift();
      this.pending.set(++this.ticket, job);
      this.worker.postMessage({ id: this.ticket, i: job.i, j: job.j, cells: LODS[job.lod].cells });
    }
    if (this.lastScatter.distanceToSquared(position) > 25) { this.lastScatter.copy(position); this.#scatter(position); }
  }
  /** Genera de golpe todo lo pendiente: al trasladarse de un punto a otro, tras el fundido. */
  flush(position) { this.lastScan.set(Infinity, 0, 0); this.lastScatter.set(Infinity, 0, 0); this.update(position, true); }

  #scan(p) {
    const R = Math.ceil(this.radius / SIZE);
    const ci = Math.floor(p.x / SIZE);
    const cj = Math.floor(p.z / SIZE);
    const wanted = new Map();
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const cx = (ci + i + 0.5) * SIZE;
      const cz = (cj + j + 0.5) * SIZE;
      const dist = Math.hypot(cx - p.x, cz - p.z);
      if (dist > this.radius) continue;
      if (Math.abs(-seafloorDepth(cx, cz) - p.y) > VERTICAL_REACH) continue;
      wanted.set(`${ci + i},${cj + j}`, { i: ci + i, j: cj + j, dist, lod: LODS.findIndex((l) => dist < l.within) });
    }
    this.wanted = wanted;
    for (const [key, c] of this.chunks) if (!wanted.has(key)) this.#release(key, c);
    this.queue = [...wanted].filter(([key, w]) => this.chunks.get(key)?.lod !== w.lod).map(([key, w]) => ({ key, ...w })).sort((a, b) => a.dist - b.dist);
  }

  #release(key, c) {
    c.mesh.removeFromParent();
    this.lods[c.lod].free.push(c.mesh);
    this.chunks.delete(key);
  }

  #acquire(lod) {
    const L = this.lods[lod];
    if (L.free.length) return L.free.pop();
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(L.vertices * 3), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(L.vertices * 3), 3));
    g.setIndex(L.index);
    g.boundingSphere = new Sphere();
    return new Mesh(g, this.material);
  }

  #build(job) { this.#place(job, computeChunk(job.i, job.j, LODS[job.lod].cells)); }

  #place({ key, i, j, lod }, { position, normal, y0, lo, hi }) {
    const old = this.chunks.get(key);
    if (old) this.#release(key, old);
    const mesh = this.#acquire(lod);
    const { attributes, boundingSphere } = mesh.geometry;
    attributes.position.array.set(position);
    attributes.normal.array.set(normal);
    attributes.position.needsUpdate = attributes.normal.needsUpdate = true;
    boundingSphere.center.set(SIZE / 2, (lo + hi) / 2, SIZE / 2);
    boundingSphere.radius = Math.hypot(SIZE * 0.75, (hi - lo) / 2 + (SIZE / LODS[lod].cells) * 5);
    mesh.position.set(i * SIZE, y0, j * SIZE);
    mesh.receiveShadow = this.receiveShadow;
    this.group.add(mesh);
    this.chunks.set(key, { mesh, lod });
  }

  #createScatter() {
    const lump = (detail, amount, seed) => {
      let g = new IcosahedronGeometry(1, detail);
      g.deleteAttribute('uv'); g.deleteAttribute('normal');
      g = mergeVertices(g, 1e-3); // con vértices compartidos las normales salen suaves
      const p = g.attributes.position;
      const v = new Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        v.multiplyScalar(1 + amount * noise2(v.x * 1.7 + seed, v.y * 1.7 + v.z * 2.3) + amount * 0.5 * noise2(v.z * 4 + seed, v.x * 4 - v.y * 3));
        p.setXYZ(i, v.x, v.y, v.z);
      }
      g.computeVertexNormals();
      return g;
    };
    const rock = this.material;
    const nodule = new MeshStandardMaterial({ color: 0x191512, roughness: 0.62 });
    const xeno = new MeshStandardMaterial({ color: 0xb7a88a, roughness: 1 });
    const make = (geometry, material, count) => {
      const m = new InstancedMesh(geometry, material, count);
      m.count = 0; m.frustumCulled = false;
      this.group.add(m);
      return m;
    };
    this.rocks = make(lump(3, 0.42, 3), rock, 700);
    this.rocks.castShadow = true;
    this.nodules = make(lump(1, 0.25, 9), nodule, 1400);
    this.xeno = make(lump(3, 0.95, 21), xeno, 260);
    this.lastScatter = new Vector3(Infinity, 0, 0);
  }

  /** Rocas, nódulos y xenofióforos colocados por celda: siempre los mismos en cada sitio. */
  #scatter(p) {
    const C = 5;
    const R = this.scatterRadius;
    const r = Math.ceil(R / C);
    const ci = Math.floor(p.x / C);
    const cj = Math.floor(p.z / C);
    const sets = { rocks: 0, nodules: 0, xeno: 0 };
    const M = new Matrix4();
    const Q = new Quaternion();
    const E = new Vector3();
    const S = new Vector3();
    const put = (name, x, y, z, s, flat, h) => {
      const mesh = this[name];
      if (sets[name] >= mesh.instanceMatrix.count) return;
      Q.setFromAxisAngle(E.set(h - 0.5, 1, 0.5 - h).normalize(), h * 40);
      mesh.setMatrixAt(sets[name]++, M.compose(E.set(x, y, z), Q, S.set(s, s * flat, s * (0.7 + h * 0.6))));
    };
    if (Math.abs(-seafloorDepth(p.x, p.z) - p.y) < 160) {
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        const a = ci + i;
        const b = cj + j;
        if ((i * i + j * j) * C * C > R * R) continue;
        for (let k = 0; k < 5; k++) {
          const h = hash2(a * 7 + k * 131, b * 13 + k * 17);
          const h2 = hash2(a * 3 + k * 71 + 5, b * 11 - k * 37);
          const x = (a + h) * C;
          const z = (b + h2) * C;
          const d = seafloorDepth(x, z);
          const steep = Math.abs(d - seafloorDepth(x, z + 3)) / 3;
          const pick = hash2(a - k * 19, b + k * 23);
          if (steep > 0.35 && k < 3) { if (pick < 0.62) put('rocks', x, -d, z, 0.18 + h2 ** 5 * 2.1, 0.75, h); }
          else if (k === 0 && pick < 0.07) put('rocks', x, -d - 0.05, z, 0.2 + h2 * 0.6, 0.6, h);
          if (z > 2850 && d > 5300 && steep < 0.35 && noise2(x * 0.02, z * 0.02) > -0.25) put('nodules', x, -d, z, 0.05 + 0.07 * h2, 0.7, h);
          if (d > 10780 && k < 2 && pick < 0.5) put('xeno', x, -d + 0.02, z, 0.09 + 0.12 * h2, 0.6, h);
        }
      }
    }
    for (const name of Object.keys(sets)) { this[name].count = sets[name]; this[name].instanceMatrix.needsUpdate = true; }
  }
}
