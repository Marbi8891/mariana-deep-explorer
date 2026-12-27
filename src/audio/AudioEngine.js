/** Sonido sintetizado con Web Audio: sin archivos que descargar. Recreación, no grabaciones del fondo. */
export class AudioEngine {
  constructor() { this.enabled = true; this.volume = 0.7; this.ctx = null; this.creak = 12; this.ducked = false; }

  /** Los navegadores exigen un gesto del usuario antes de sonar. */
  unlock() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    const c = (this.ctx = new Ctx());
    this.master = c.createGain();
    this.master.gain.value = 0;
    const limiter = c.createDynamicsCompressor();
    this.master.connect(limiter).connect(c.destination);
    // Reverberación corta para sonar e impactos
    this.space = c.createConvolver();
    const ir = c.createBuffer(2, c.sampleRate * 3.2, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; }
    this.space.buffer = ir;
    const wet = c.createGain();
    wet.gain.value = 0.35;
    this.space.connect(wet).connect(this.master);
    const noise = c.createBuffer(1, c.sampleRate * 6, c.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0, last = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
    this.noise = noise;
    const loop = (type, freq, q, gain) => {
      const s = c.createBufferSource(); s.buffer = noise; s.loop = true;
      const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
      const g = c.createGain(); g.gain.value = gain;
      s.connect(f).connect(g).connect(this.master); s.start(0, Math.random() * 5);
      return { f, g };
    };
    this.water = loop('lowpass', 900, 0.4, 0.4);
    this.deep = loop('lowpass', 70, 1.2, 0);
    this.waves = loop('bandpass', 600, 0.5, 0);
    this.wash = loop('bandpass', 260, 0.9, 0);
    this.hum = [46, 69.3, 92.6].map((f, i) => {
      const o = c.createOscillator(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = f;
      const g = c.createGain(); g.gain.value = 0; o.connect(g).connect(this.master); o.start();
      return { o, g, f, level: [0.09, 0.045, 0.02][i] };
    });
    this.apply();
  }
  get level() { return this.enabled ? this.volume * (this.ducked ? 0.4 : 1) : 0; }
  apply() { if (this.ctx) this.master.gain.setTargetAtTime(this.level, this.ctx.currentTime, 0.12); }
  /** Baja el ambiente mientras alguien habla. */
  duck(on) { if (on === this.ducked) return; this.ducked = on; if (this.ctx) this.master.gain.setTargetAtTime(this.level, this.ctx.currentTime, 0.35); }
  toggle() { this.enabled = !this.enabled; this.apply(); return this.enabled; }
  setPaused(p) { if (this.ctx) this.master.gain.setTargetAtTime(p ? 0 : this.level, this.ctx.currentTime, 0.15); }

  update(dt, { depth, thrust, speed, above }) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const set = (p, v) => p.setTargetAtTime(v, t, 0.4);
    const k = Math.min(1, depth / 4000);
    set(this.waves.g.gain, above ? 0.5 : 0.22 * Math.exp(-depth / 12));
    set(this.water.f.frequency, above ? 1500 : 620 - 430 * k);
    set(this.water.g.gain, above ? 0.12 : 0.34 - 0.12 * k);
    set(this.deep.g.gain, 0.55 * k);
    set(this.wash.g.gain, Math.min(0.32, speed * 0.05) + thrust * 0.06);
    for (const h of this.hum) { set(h.g.gain, h.level * (0.3 + thrust)); set(h.o.frequency, h.f * (1 + thrust * 0.28)); }
    this.creak -= dt;
    if (depth > 900 && this.creak < 0) { this.creak = 9 + Math.random() * 20; this.#groan(k); }
  }

  #voice(type, freq, gain, attack, decay, { to = freq, wet = true, at = 0 } = {}) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime + at;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + attack + decay);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    o.connect(g).connect(this.master);
    if (wet) g.connect(this.space);
    o.start(t);
    o.stop(t + attack + decay + 0.05);
  }
  hatch() { this.#voice('triangle', 150, 0.3, 0.004, 0.5, { to: 62 }); this.#voice('square', 420, 0.03, 0.003, 0.12, { to: 210 }); this.#voice('sine', 90, 0.25, 0.01, 0.9, { to: 40, at: 0.16 }); }
  #groan(k) { this.onGroan?.(k); const f = 58 + Math.random() * 50; this.#voice('sawtooth', f, 0.018 + 0.03 * k, 0.25, 1.1 + Math.random(), { to: f * (0.7 + Math.random() * 0.25) }); }
  sonar() { this.#voice('sine', 1180, 0.2, 0.008, 1.5, { to: 1120 }); this.#voice('sine', 1160, 0.05, 0.01, 1.2, { to: 1110, at: 1.1 }); }
  scan() { for (let i = 0; i < 5; i++) this.#voice('sine', 720 + i * 90, 0.045, 0.01, 0.1, { at: i * 0.26, wet: false }); }
  found() { [523, 659, 988].forEach((f, i) => this.#voice('sine', f, 0.1, 0.012, 0.7, { at: i * 0.1 })); }
  sample() { this.#voice('triangle', 210, 0.12, 0.02, 0.4, { to: 120 }); this.#voice('sine', 880, 0.06, 0.01, 0.3, { at: 0.35 }); }
  click() { this.#voice('sine', 640, 0.04, 0.004, 0.06, { wet: false }); }
  zone() { this.#voice('sine', 392, 0.1, 0.03, 1.2); this.#voice('sine', 294, 0.1, 0.03, 1.6, { at: 0.28 }); }
  alarm() { for (let i = 0; i < 2; i++) this.#voice('square', 520, 0.028, 0.01, 0.16, { at: i * 0.26, wet: false }); }
  thud(v) { this.#voice('sine', 74, Math.min(0.5, 0.15 + v * 0.14), 0.006, 0.5, { to: 34 }); }
}
