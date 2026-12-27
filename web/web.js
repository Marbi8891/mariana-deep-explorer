/** Profundímetro: sigue el recorrido por las zonas. Sin JavaScript la página se lee igual. */
{
  const gauge = document.querySelector('#gauge');
  const value = gauge.querySelector('b');
  const bar = gauge.querySelector('i');
  const zones = [...document.querySelectorAll('[data-depth]')];
  const header = document.querySelector('header');
  const area = document.querySelector('#descenso');
  let queued = false;
  const update = () => {
    queued = false;
    header.classList.toggle('solid', scrollY > 60);
    const middle = innerHeight / 2;
    const box = area.getBoundingClientRect();
    gauge.hidden = box.top > middle || box.bottom < middle;
    if (gauge.hidden) return;
    // Cada zona marca su profundidad en el centro de la pantalla; entre dos se interpola
    const points = zones.map((z) => { const r = z.getBoundingClientRect(); return [r.top + r.height / 2, Number(z.dataset.depth)]; });
    let depth = points.at(-1)[1];
    if (points[0][0] >= middle) depth = points[0][1] * Math.max(0, 1 - (points[0][0] - middle) / (innerHeight / 2));
    else for (let i = 1; i < points.length; i++) if (points[i][0] >= middle) { const [a, b] = [points[i - 1], points[i]]; depth = a[1] + ((middle - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); break; }
    value.textContent = String(Math.round(depth)).replace(/\B(?=(\d{3})+$)/g, '\u202f');
    bar.style.height = `${(depth / 10935) * 160}px`;
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  update();
}
