// Простые звуки без файлов: всё рисуется синтезатором браузера.
let ctx = null, on = true;
export const SFX = {
  unlock() { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (ctx && ctx.state === 'suspended') ctx.resume(); },
  set enabled(v) { on = v; }, get enabled() { return on; },
  tone(f, d = 0.12, type = 'sine', vol = 0.18, slide = 0, delay = 0) {
    if (!on || !ctx) return;
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + d);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + d + 0.02);
  },
  noise(d = 0.15, vol = 0.2, hp = 800) {
    if (!on || !ctx) return;
    const n = ctx.sampleRate * d, b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol; s.buffer = b; s.connect(f); f.connect(g); g.connect(ctx.destination); s.start();
  },
  click() { this.tone(660, 0.06, 'triangle', 0.12); },
  coin() { this.tone(988, 0.08, 'square', 0.06); this.tone(1319, 0.14, 'square', 0.06, 0, 0.07); },
  buy() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.14, 0, i * 0.07)); },
  whoosh() { this.noise(0.5, 0.18, 500); this.tone(300, 0.5, 'sine', 0.08, 3); },
  morph() { this.tone(880, 0.12, 'triangle', 0.12, 1.5); },
  land() { this.tone(160, 0.18, 'sine', 0.25, 0.5); this.noise(0.12, 0.12, 300); },
  crack(k) { this.noise(0.09, 0.3, 1500 + k * 500); this.tone(420 + k * 120, 0.06, 'square', 0.06); },
  open() { this.noise(0.25, 0.25, 900); [660, 880, 1100].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.12, 0, i * 0.06)); },
  tick(k) { this.tone(500 + k * 140, 0.09, 'square', 0.08); },
  rare(r) {
    const base = [523, 587, 659, 784, 1047][r];
    for (let i = 0; i < 3 + r * 2; i++) this.tone(base * Math.pow(1.122, i), 0.2, 'triangle', 0.14, 0, i * 0.08);
  },
  run() { this.tone(120, 0.05, 'sine', 0.05); },
};
