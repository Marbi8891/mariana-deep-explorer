import { WebGLRenderer, Scene, PerspectiveCamera, Mesh, DirectionalLight, HemisphereLight, Box3, Vector3, ACESFilmicToneMapping } from 'three';
import { MODELS } from './models.js';
import { creatureMaterial } from './material.js';

/** Visor 3D de las fichas y del museo. Un único contexto WebGL adicional, que solo dibuja con la ficha abierta. */
export class SpeciesViewer {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'viewer';
    this.canvas.setAttribute('role', 'img');
    this.clock = { value: 0 };
    this.yaw = 0.8;
    this.canvas.addEventListener('pointerdown', (e) => { this.drag = e.clientX; this.canvas.setPointerCapture(e.pointerId); });
    this.canvas.addEventListener('pointermove', (e) => { if (this.drag == null) return; this.yaw += (e.clientX - this.drag) * 0.01; this.drag = e.clientX; });
    for (const t of ['pointerup', 'pointercancel']) this.canvas.addEventListener(t, () => { this.drag = null; });
  }
  #init() {
    this.renderer = new WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: true });
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(30, 1.7, 0.01, 120);
    const key = new DirectionalLight(0xffffff, 2.3);
    key.position.set(1.5, 2, 2);
    const rim = this.rim = new DirectionalLight(0x4fc8ff, 2.6);
    rim.position.set(-2, 0.6, -1.5);
    this.scene.add(key, rim, new HemisphereLight(0xb4e4ff, 0x10202a, 1.0));
  }
  show(id, label) {
    if (!this.renderer) this.#init();
    this.hide();
    const model = MODELS[id];
    this.mesh = new Mesh(model.build(1), creatureMaterial(model, this.clock));
    this.mesh.frustumCulled = false;
    const { tilt = 0, distance = 1.28, yaw = 0.95 } = model.view ?? {};
    this.mesh.rotation.x = tilt;
    this.rim.color.set(0x4fc8ff);
    this.#present(this.mesh, `Modelo 3D de ${label}. Arrastra para girarlo.`, distance, yaw);
  }
  /** Maqueta con sus propios materiales (museo). */
  showObject(object, label, yaw = 0.95) {
    if (!this.renderer) this.#init();
    this.hide();
    this.mesh = object;
    this.rim.color.set(0xe4eef2); // luz neutra: el color de la nave se ve igual por todos lados
    this.#present(object, label, 1.3, yaw);
  }
  #present(object, label, distance, yaw) {
    const size = new Box3().setFromObject(object);
    size.getCenter(object.position).negate();
    const real = size.getSize(new Vector3());
    this.distance = Math.max(real.length() * distance, real.y * 2.35); // que lo alto quepa entero
    this.scene.add(object);
    this.canvas.setAttribute('aria-label', label);
    this.yaw = yaw;
    this.active = true;
  }
  hide() {
    this.active = false;
    if (!this.mesh) return;
    this.mesh.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => m?.dispose()); });
    this.mesh.removeFromParent();
    this.mesh = null;
  }
  render(dt) {
    if (!this.active || !this.canvas.isConnected) return;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;
    if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); }
    this.clock.value += dt;
    if (this.drag == null) this.yaw += dt * 0.22;
    const d = this.distance * Math.max(1, 1.7 / this.camera.aspect);
    this.camera.position.set(Math.sin(this.yaw) * d, d * 0.2, Math.cos(this.yaw) * d);
    this.camera.lookAt(0, 0, 0);
    this.renderer.render(this.scene, this.camera);
  }
}
