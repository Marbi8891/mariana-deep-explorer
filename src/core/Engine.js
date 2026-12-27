import { WebGLRenderer, PerspectiveCamera, Scene, HalfFloatType, WebGLRenderTarget, Vector2, ACESFilmicToneMapping, PCFShadowMap } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FrameStats } from './FrameStats.js';
import { QUALITY, detectQuality, gpuName } from './quality.js';

/** Renderizador, posprocesado, bucle principal y resolución adaptativa. No sabe nada del océano. */
export class Engine {
  constructor(canvas) {
    this.renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.info.autoReset = false;
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(62, 1, 0.12, 6000);
    this.level = null;
    this.setting = 'auto';
    this.resolutionScale = 1;
    this.frameMs = 16;
    this.onFrame = null;
    this.onQuality = null;
    this.running = false;
    this.stats = new FrameStats();
    this.gpu = gpuName(this.renderer);
    addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => { this.last = 0; });
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.running = false; this.onContextLost?.(); });
  }

  setQuality(setting) {
    this.setting = setting;
    const level = setting === 'auto' ? (this.detected ??= detectQuality(this.renderer)) : setting;
    if (level === this.level) return;
    this.level = level;
    this.quality = QUALITY[level];
    this.resolutionScale = 1;
    this.renderer.shadowMap.enabled = this.quality.shadows;
    this.#buildComposer();
    this.resize();
    this.onQuality?.(this.quality, level);
  }

  #buildComposer() {
    this.composer?.passes.forEach((p) => p.dispose?.());
    this.composer?.dispose();
    const size = this.renderer.getDrawingBufferSize(new Vector2());
    const target = new WebGLRenderTarget(size.x || 1, size.y || 1, { type: HalfFloatType, samples: this.quality.msaa });
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = null;
    if (this.quality.bloom) {
      this.bloom = new UnrealBloomPass(new Vector2(256, 256), 0.38, 0.65, 0.95);
      this.composer.addPass(this.bloom);
    }
    this.composer.addPass(new OutputPass());
  }

  resize() {
    const w = innerWidth;
    const h = innerHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio, this.quality.maxPixelRatio) * this.resolutionScale;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  start() {
    this.running = true;
    this.last = 0;
    const loop = (now) => {
      if (!this.running) return;
      requestAnimationFrame(loop);
      if (!this.last) { this.last = now; return; }
      const ms = now - this.last;
      this.last = now;
      this.#adapt(ms);
      const before = performance.now();
      this.tick(Math.min(ms / 1000, 0.1));
      this.stats.push(ms, performance.now() - before);
    };
    requestAnimationFrame(loop);
  }

  tick(dt) {
    this.onFrame?.(dt);
    this.renderer.info.reset(); // las cifras quedan disponibles hasta el siguiente fotograma
    this.composer.render(dt);
  }

  /** Durante una medición la resolución no puede cambiar. */
  lockResolution(on) { this.locked = on; if (on && this.resolutionScale !== 1) { this.resolutionScale = 1; this.resize(); } }

  /** Baja la resolución interna si no se llega a ~40 fps y la recupera cuando sobra margen. */
  #adapt(ms) {
    if (ms > 250 || this.locked) return;
    this.frameMs += (ms - this.frameMs) * 0.05;
    this.adaptClock = (this.adaptClock ?? 0) + ms;
    if (this.adaptClock < 2500) return;
    this.adaptClock = 0;
    const s = this.resolutionScale;
    const next = this.frameMs > 25 ? Math.max(0.5, s - 0.12) : this.frameMs < 17.5 && s < 1 ? Math.min(1, s + 0.06) : s;
    if (next !== s) { this.resolutionScale = next; this.resize(); }
  }
}
