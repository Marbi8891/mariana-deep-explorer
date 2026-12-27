const dead = (x) => (Math.abs(x) < 0.18 ? 0 : x);
/** Botones estándar: A, B, X, Y, Start. */
const BUTTONS = [[0, 'interact'], [1, 'autopilot'], [2, 'lamps'], [3, 'camera'], [9, 'pause']];
let before = [];

/** Suma un mando estándar a los ejes: palancas para mover y mirar, gatillos para subir y bajar. */
export function readGamepad(axes, onAction) {
  let pad = null;
  try { pad = navigator.getGamepads?.().find((p) => p?.mapping === 'standard'); } catch { /* bloqueado en algunos iframes */ }
  if (!pad) return;
  axes.turn += dead(pad.axes[0]) + dead(pad.axes[2]);
  axes.forward -= dead(pad.axes[1]);
  axes.tilt += dead(pad.axes[3]);
  axes.up += pad.buttons[7].value - pad.buttons[6].value;
  const now = pad.buttons.map((b) => b.pressed);
  for (const [i, action] of BUTTONS) if (now[i] && !before[i]) onAction(action);
  before = now;
}
