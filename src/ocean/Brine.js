import { BufferGeometry, CircleGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { NOISE_GLSL } from '../core/waterShader.js';
import { place } from '../expeditions/active.js';

/** Malla del lago: tiras a lo largo del eje mayor, recortadas donde `lake` deja de devolver salmuera. */
function surface({ half, depth }) {
  const { lake } = place.relief;
  const inside = (x, z) => lake(x, z) === depth;
  const COLS = 26;
  const pos = [];
  const idx = [];
  let rows = 0;
  for (let z = -half + 0.2; z < half; z += 1.3) {
    let a = Infinity;
    let b = -Infinity;
    for (let x = -45; x <= 45; x += 0.25) if (inside(x, z)) { a = Math.min(a, x); b = Math.max(b, x); }
    if (a >= b) continue;
    for (let i = 0; i <= COLS; i++) pos.push(a + ((b - a) * i) / COLS, 0, z);
    rows++;
  }
  const w = COLS + 1;
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < COLS; i++) { const k = j * w + i; idx.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Superficie de la salmuera: un espejo turbio que ondula despacio cuando el sumergible pasa cerca, y su neblina. */
export class Brine {
  constructor(scene) {
    const { brine } = place;
    this.group = new Group();
    this.time = { value: 0 };
    this.stir = { value: new Vector3() }; // x, z del sumergible y fuerza de la perturbación
    const mirror = this.#material({ color: 0x0a1513, roughness: 0.12, metalness: 0.25, opacity: 0.9 }, false);
    const haze = this.#material({ color: 0x86a59a, roughness: 1, metalness: 0, opacity: 0.2 }, true);
    const shapes = [surface(brine), ...brine.pools.map(([x, z]) => new CircleGeometry(brine.poolRadius, 24).rotateX(-Math.PI / 2).translate(x, 0, z))];
    for (const g of shapes) {
      const top = new Mesh(g, mirror);
      const veil = new Mesh(g, haze);
      veil.position.y = 0.16;
      veil.renderOrder = 2; top.renderOrder = 1;
      this.group.add(top, veil);
    }
    this.group.position.y = -brine.depth + 0.02;
    scene.add(this.group);
  }

  #material(options, veil) {
    const m = new MeshStandardMaterial({ transparent: true, depthWrite: !veil, ...options });
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = this.time;
      s.uniforms.uStir = this.stir;
      const wave = `
        float brineWave(vec2 p) {
          float d = length(p - uStir.xy); float ring = sin(d * 1.5 - uTime * 1.3) * exp(-d * 0.09) * uStir.z;
          return 0.035 * sin(p.x * 0.5 + uTime * 0.35) * sin(p.y * 0.4 - uTime * 0.28) + 0.07 * ring;
        }`;
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uTime; uniform vec3 uStir; varying vec2 vPool; ${wave}`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPool = position.xz; transformed.y += brineWave(vPool);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime; uniform vec3 uStir; varying vec2 vPool; ${NOISE_GLSL} ${wave}`)
        .replace('#include <map_fragment>', veil
          ? 'float mist = fbm(vPool * 0.16 + vec2(uTime * 0.02, uTime * 0.013)); diffuseColor.a *= smoothstep(0.32, 0.75, mist);'
          : 'float murk = fbm(vPool * 0.09 - uTime * 0.006); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.045, 0.033), murk); diffuseColor.a = mix(0.84, 0.96, murk);')
        .replace('#include <normal_fragment_maps>', `
          { float e = 0.12; float h = brineWave(vPool); vec3 up = normalize(vec3(h - brineWave(vPool + vec2(e, 0.0)), e, h - brineWave(vPool + vec2(0.0, e))));
            normal = normalize((viewMatrix * vec4(up, 0.0)).xyz) * faceDirection; }`);
    };
    return m;
  }

  update(time, sub) {
    this.group.visible = sub.depth > place.brine.depth - 90;
    if (!this.group.visible) return;
    this.time.value = time;
    const { position: p, dynamics } = sub;
    const close = Math.max(0, 1 - dynamics.altitude / 9);
    this.stir.value.set(p.x, p.z, close * (0.35 + Math.min(1, dynamics.speed)));
  }
}
