/** Mandos en pantalla: palanca táctil y teclas que se mantienen pulsadas (`data-hold="eje:valor"`), también con el ratón. */
export class TouchControls {
  constructor(root, input) {
    const stick = root.querySelector('#stick');
    const knob = stick.firstElementChild;
    const { held } = input;
    let id = null;
    const move = (e) => {
      const r = stick.getBoundingClientRect();
      const R = r.width / 2;
      let x = (e.clientX - r.left - R) / R;
      let y = (e.clientY - r.top - R) / R;
      const l = Math.hypot(x, y);
      if (l > 1) { x /= l; y /= l; }
      knob.style.transform = `translate(${x * R * 0.55}px, ${y * R * 0.55}px)`;
      held.turn = Math.abs(x) < 0.2 ? 0 : x;
      held.forward = Math.abs(y) < 0.15 ? 0 : -y;
    };
    stick.addEventListener('pointerdown', (e) => { id = e.pointerId; stick.setPointerCapture(id); move(e); e.preventDefault(); });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
    for (const t of ['pointerup', 'pointercancel']) stick.addEventListener(t, () => { id = null; knob.style.transform = ''; held.turn = held.forward = 0; });
    for (const b of root.querySelectorAll('[data-hold]')) {
      const [axis, value] = b.dataset.hold.split(':');
      b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); held[axis] = Number(value); e.preventDefault(); });
      for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => { held[axis] = 0; });
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    const enable = () => document.documentElement.classList.add('touch');
    if (matchMedia('(pointer: coarse)').matches) enable();
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') enable(); }, { passive: true });
  }
}
