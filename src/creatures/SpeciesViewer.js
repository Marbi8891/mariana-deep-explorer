import { WebGLRenderer, Scene, PerspectiveCamera, Mesh, DirectionalLight, HemisphereLight, Box3, Vector3, ACESFilmicToneMapping } from 'three';
import { MODELS } from './models.js';
import { creatureMaterial } from './material.js';

/** Visor 3D de la ficha. Un único contexto WebGL adicional, que solo dibuja con la ficha abierta. */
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
    this.camera = new PerspectiveCamera(30, 1.7, 0.01, 20);
    const key = new DirectionalLight(0xffffff, 2.3);
    key.position.set(1.5, 2, 2);
    const rim = new DirectionalLight(0x4fc8ff, 2.6);
    rim.position.set(-2, 0.6, -1.5);
    this.scene.add(key, rim, new HemisphereLight(0xb4e4ff, 0x10202a, 1.0));
  }
  show(id, label) {
    if (!this.renderer) this.#init();
    this.hide();
    const model = MODELS[id];
    this.mesh = new Mesh(model.build(1), creatureMaterial(model, this.clock));
    this.mesh.frustumCulled = false;
    if (id === 'crossota') this.mesh.rotation.x = -Math.PI / 2.4;
    if (id === 'magnapinna') this.mesh.rotation.x = -Math.PI / 2;
    const size = new Box3().setFromObject(this.mesh);
    size.getCenter(this.mesh.position).negate();
    this.distance = size.getSize(new Vector3()).length() * (id === 'magnapinna' ? 1.7 : 1.28);
    this.scene.add(this.mesh);
    this.canvas.setAttribute('aria-label', `Modelo 3D de ${label}. Arrastra para girarlo.`);
    this.yaw = id === 'architeuthis' ? 1.3 : 0.95;
    this.active = true;
  }
  hide() {
    this.active = false;
    if (!this.mesh) return;
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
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
