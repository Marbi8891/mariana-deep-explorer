import { readGamepad } from './gamepad.js';

/** Teclado, ratón y mandos en pantalla reducidos a una sola intención: ejes, giro y acciones. */
const AXES = {
  KeyW: ['forward', 1], KeyS: ['forward', -1],
  KeyA: ['turn', -1], ArrowLeft: ['turn', -1], KeyD: ['turn', 1], ArrowRight: ['turn', 1],
  ArrowUp: ['up', 1], Space: ['up', 1], ArrowDown: ['up', -1], ShiftLeft: ['up', -1], ShiftRight: ['up', -1],
  KeyZ: ['right', -1], KeyX: ['right', 1],
  PageUp: ['tilt', -1], PageDown: ['tilt', 1],
};
const TURN_SPEED = 1.05; // rad/s
const CLICK_SLOP = 6; // px: por debajo es un clic, por encima un arrastre
const ACTIONS = { KeyG: 'autopilot', KeyU: 'ascend', KeyK: 'photo', KeyV: 'bait', KeyO: 'missions', KeyJ: 'wiki', KeyC: 'camera', KeyE: 'interact', KeyL: 'lamps', KeyQ: 'sonar', KeyM: 'map', KeyB: 'catalog', KeyR: 'sample', KeyT: 'warp', KeyP: 'pause', Escape: 'pause', KeyN: 'audio', KeyF: 'fullscreen' };
const idle = () => ({ forward: 0, right: 0, up: 0, turn: 0, tilt: 0 });

export class Input {
  constructor(canvas, onAction) {
    this.canvas = canvas;
    this.onAction = onAction;
    this.enabled = false;
    this.keys = new Set();
    this.held = idle(); // palanca y botones en pantalla
    this.axes = idle();
    this.look = { x: 0, y: 0 };
    this.sensitivity = 1;
    this.invertY = false;
    addEventListener('keydown', (e) => this.#key(e));
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    this.#pointer();
  }

  #key(e) {
    if (!this.enabled || e.ctrlKey || e.metaKey || e.altKey) return;
    const el = document.activeElement;
    // Con un control enfocado, Espacio y las flechas son suyos
    if (el && el !== document.body && el !== this.canvas && /^(Space|Arrow|Page|Enter|Tab)/.test(e.code)) return;
    if (AXES[e.code]) { this.keys.add(e.code); e.preventDefault(); } else if (!e.repeat) {
      if (ACTIONS[e.code]) {
        e.preventDefault(); // si no, el mismo Escape que abre la pausa la cerraría
        this.onAction(ACTIONS[e.code]);
      } else if (/^Digit[1-4]$/.test(e.code)) this.onAction('warpTo', Number(e.code[5]) - 1);
    }
  }

  /** Arrastrar gira, un clic sin arrastre señala y la rueda acerca. El cursor nunca se captura: los botones siguen a mano. */
  #pointer() {
    const c = this.canvas;
    let drag = null;
    c.addEventListener('pointerdown', (e) => {
      if (!this.enabled || drag) return;
      document.activeElement?.blur?.();
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
      try { c.setPointerCapture(e.pointerId); } catch { /* el puntero ya se soltó */ }
    });
    c.addEventListener('pointermove', (e) => {
      if (!this.enabled || drag?.id !== e.pointerId) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      drag.moved += Math.hypot(dx, dy);
      drag.x = e.clientX; drag.y = e.clientY;
      if (drag.moved < CLICK_SLOP) return;
      this.look.x += dx * 0.0044 * this.sensitivity;
      this.look.y += dy * 0.0044 * this.sensitivity * (this.invertY ? -1 : 1);
    });
    c.addEventListener('pointerup', (e) => {
      if (drag?.id !== e.pointerId) return;
      const click = drag.moved < CLICK_SLOP;
      drag = null;
      if (click && this.enabled) this.onAction('point', { x: e.clientX, y: e.clientY });
    });
    c.addEventListener('pointercancel', (e) => { if (drag?.id === e.pointerId) drag = null; });
    c.addEventListener('wheel', (e) => { if (this.enabled) { e.preventDefault(); this.onAction('zoom', Math.sign(e.deltaY)); } }, { passive: false });
  }

  setEnabled(on) { this.enabled = on; if (!on) { this.keys.clear(); Object.assign(this.held, idle()); } }

  read() {
    const a = Object.assign(this.axes, this.held);
    for (const k of this.keys) a[AXES[k][0]] += AXES[k][1];
    readGamepad(a, this.onAction);
    for (const k of Object.keys(a)) a[k] = Math.max(-1, Math.min(1, a[k]));
    return a;
  }
  /** Giro acumulado desde el fotograma anterior. */
  takeLook(dt = 0) {
    const k = TURN_SPEED * dt * this.sensitivity;
    const x = this.look.x + this.axes.turn * k;
    const y = this.look.y + this.axes.tilt * k * (this.invertY ? -1 : 1);
    this.look.x = this.look.y = 0;
    return { x, y };
  }
}
