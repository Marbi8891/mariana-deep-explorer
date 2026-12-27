import { SpotLight, PointLight, Object3D, Vector3, Mesh, CylinderGeometry, ShaderMaterial, AdditiveBlending, DoubleSide, Quaternion } from 'three';

const BEAM_LENGTH = 26;

/** Focos: dos luces reales más un haz volumétrico aproximado por luz (dispersión en el agua). */
export class Lamps {
  constructor(sub) {
    this.level = 0;
    this.on = true;
    this.dim = 1; // el documental los atenúa en los planos cercanos
    this.origin = new Vector3();
    this.direction = new Vector3(0, 0, -1);
    this.spots = [];
    this.beams = [];
    const g = new CylinderGeometry(0.13, 6.4, BEAM_LENGTH, 40, 12, true).translate(0, -BEAM_LENGTH / 2, 0).rotateX(Math.PI / 2);
    this.beamMaterial = new ShaderMaterial({
      transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
      uniforms: { uLevel: { value: 0 }, uTime: { value: 0 } },
      vertexShader: 'varying vec3 vN, vV; varying float vT; varying vec3 vP; void main(){ vT = -position.z / 26.0; vec4 m = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); vP = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * m; }',
      fragmentShader: /* glsl */ `
        uniform float uLevel, uTime; varying vec3 vN, vV, vP; varying float vT;
        float h(vec3 p){ p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
          return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
        void main() {
          float edge = pow(abs(dot(normalize(vN), normalize(vV))), 2.2);
          float along = exp(-vT * 4.2) * smoothstep(1.0, 0.6, vT) * smoothstep(0.0, 0.015, vT);
          float dust = 0.6 + 0.8 * n3(vP * 0.7 + vec3(0.0, uTime * 0.12, 0.0));
          gl_FragColor = vec4(vec3(0.5, 0.78, 0.92) * edge * along * dust * uLevel * 0.34, 1.0);
        }`,
    });
    for (const p of sub.lampPoints) {
      const spot = new SpotLight(0xfff0dc, 0, 170, 0.66, 0.6, 0.25);
      const target = new Object3D();
      spot.position.set(...p);
      target.position.set(p[0] * 3.4, p[1] - 5.6, p[2] - 30);
      spot.target = target;
      sub.group.add(spot, target);
      const beam = new Mesh(g, this.beamMaterial);
      beam.position.set(...p);
      beam.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 0, -1), target.position.clone().sub(spot.position).normalize()));
      beam.renderOrder = 6;
      sub.group.add(beam);
      this.spots.push(spot);
      this.beams.push(beam);
    }
    // Luz devuelta por el agua: deja ver el casco cuando no hay sol
    this.fill = new PointLight(0xcfe6ee, 0, 22, 1.4);
    this.fill.position.set(2.6, 4.2, -3.2);
    this.back = new PointLight(0x9cc9dc, 0, 20, 1.4);
    this.back.position.set(-3.4, 3.4, 6.5);
    sub.group.add(this.fill, this.back);
  }

  setQuality(q) {
    this.spots.forEach((s, i) => {
      s.castShadow = q.shadows && i === 1;
      if (s.castShadow) { s.shadow.mapSize.set(1024, 1024); s.shadow.camera.near = 0.6; s.shadow.bias = -0.002; s.shadow.normalBias = 0.06; s.shadow.radius = 3; }
    });
  }

  /** @param {number} daylight 0..1: con sol los focos se encienden progresivamente al bajar */
  update(dt, daylight, group, time) {
    const goal = this.on ? 1 - 0.85 * Math.min(1, daylight * 1.6) : 0;
    this.level += (goal - this.level) * Math.min(1, dt * 2.5);
    for (const s of this.spots) s.intensity = 13 * this.level * this.dim; // casi sin caída con la distancia: la atenuación la pone el agua
    this.fill.intensity = 15 * this.level;
    this.back.intensity = 11 * this.level;
    this.beamMaterial.uniforms.uLevel.value = this.level * this.dim * this.dim;
    this.beamMaterial.uniforms.uTime.value = time;
    for (const b of this.beams) b.visible = this.level > 0.03;
    this.origin.set(0, 0.98, -2.4).applyMatrix4(group.matrixWorld);
    this.direction.set(0, -0.17, -1).normalize().transformDirection(group.matrixWorld);
  }
}
