/** Tiempos de los últimos fotogramas. `total` va de un fotograma al siguiente; `cpu` es solo nuestro trabajo en JavaScript. */
export class FrameStats {
  constructor(size = 300) { this.total = new Float32Array(size); this.cpu = new Float32Array(size); this.clear(); }
  clear() { this.count = 0; this.head = 0; }
  push(total, cpu) {
    this.total[this.head] = total;
    this.cpu[this.head] = cpu;
    this.head = (this.head + 1) % this.total.length;
    this.count = Math.min(this.count + 1, this.total.length);
  }
  summary() {
    const n = this.count;
    if (!n) return { fps: 0, p50: 0, p95: 0, max: 0, cpu: 0 };
    const sorted = this.total.slice(0, n).sort();
    const mean = (a) => a.slice(0, n).reduce((x, y) => x + y, 0) / n;
    const at = (q) => sorted[Math.min(n - 1, Math.floor(q * n))];
    return { fps: 1000 / mean(this.total), p50: at(0.5), p95: at(0.95), max: sorted[n - 1], cpu: mean(this.cpu) };
  }
}
