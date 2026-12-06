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

  // ---------- глобальный вайп ----------
  // шум через фильтр: type 'lowpass' | 'highpass' | 'bandpass'
  noiseF(d = 0.5, vol = 0.2, type = 'lowpass', freq = 400, delay = 0, q = 0.7) {
    if (!on || !ctx) return;
    const t = ctx.currentTime + delay, n = Math.max(1, ctx.sampleRate * d | 0), b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0);
    for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = type; f.frequency.value = freq; f.Q.value = q; s.buffer = b;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.08, d * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(ctx.destination); s.start(t); s.stop(t + d + 0.05);
  },
  // земля гудит и трясётся
  quake(d = 2.5, vol = 0.35) { this.noiseF(d, vol, 'lowpass', 140); this.tone(42, d, 'sine', vol * 0.6, 0.8); this.tone(55, d * 0.8, 'triangle', vol * 0.25, 0.7, 0.2); },
  // постройка рушится: грохот камней и брёвен
  crash(k = 1) {
    this.noiseF(0.9, 0.32 * k, 'lowpass', 600); this.tone(70, 0.5, 'sine', 0.3 * k, 0.5);
    for (let i = 0; i < 6; i++) { const dl = 0.08 + Math.random() * 0.7; this.noiseF(0.12 + Math.random() * 0.15, 0.16 * k, 'bandpass', 500 + Math.random() * 1600, dl, 1.5); this.tone(90 + Math.random() * 120, 0.12, 'square', 0.05 * k, 0.6, dl); }
  },
  // новая постройка вырастает из земли: огонь ревёт или звенит лёд
  rise(th = 1, k = 1) {
    if (th === 1) { this.noiseF(1.2, 0.26 * k, 'bandpass', 700, 0, 0.6); this.tone(90, 1.0, 'sawtooth', 0.07 * k, 3); this.noiseF(0.8, 0.18 * k, 'highpass', 2500, 0.3); }
    else if (th === 2) { this.noiseF(1.0, 0.14 * k, 'highpass', 3000); [1568, 1976, 2349, 3136].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.06 * k, 0, 0.1 + i * 0.09)); this.tone(220, 0.8, 'sine', 0.08 * k, 2); }
    else { this.noiseF(0.8, 0.15 * k, 'bandpass', 900); [523, 659, 784].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.07 * k, 0, 0.1 + i * 0.08)); }
  },
  // объявление вайпа: сирена (огонь) или колокола (снег)
  alarm(th = 1) {
    if (th === 1) for (let i = 0; i < 3; i++) { this.tone(220, 0.45, 'sawtooth', 0.11, 1.5, i * 0.5); this.tone(330, 0.45, 'square', 0.05, 1.5, i * 0.5); }
    else if (th === 2) [1047, 1319, 1568, 2093, 1568, 2093].forEach((f, i) => { this.tone(f, 0.9, 'sine', 0.1, 0, i * 0.18); this.tone(f * 2.01, 0.6, 'sine', 0.03, 0, i * 0.18); });
    else [784, 659, 523, 392].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.1, 0, i * 0.15));
  },
  // трещины в земле
  cracks(th = 1) { for (let i = 0; i < 10; i++) { const dl = i * 0.18 + Math.random() * 0.1; this.noiseF(0.09, 0.22, 'highpass', 1800 + Math.random() * 2500, dl); if (th === 2) this.tone(2400 + Math.random() * 1500, 0.15, 'sine', 0.04, 0.7, dl); } },
  // колесо фортуны падает с неба
  boom() { this.noiseF(1.4, 0.45, 'lowpass', 220); this.tone(48, 1.2, 'sine', 0.45, 0.4); this.noiseF(0.5, 0.2, 'bandpass', 1200, 0.05); },
  fall() { this.tone(1400, 1.6, 'sine', 0.06, 0.15); this.noiseF(1.6, 0.12, 'bandpass', 900, 0, 0.5); },
  // перелистнуть страницу книги — шорох бумаги
  page() { this.noiseF(0.28, 0.16, 'bandpass', 2600, 0, 0.6); this.noiseF(0.18, 0.1, 'highpass', 4200, 0.08); },
  wheelTick() { this.tone(1800, 0.03, 'square', 0.05); },
  wheelWin(big) { const n = big ? 9 : 5; for (let i = 0; i < n; i++) this.tone(523 * Math.pow(1.122, i), 0.22, 'triangle', 0.13, 0, i * 0.07); if (big) this.choir(1.2); },
  // фон: потрескивание огня или вой ветра
  ambient(th) {
    if (th === 1) { for (let i = 0; i < 3; i++) this.noiseF(0.05 + Math.random() * 0.08, 0.05, 'highpass', 1500 + Math.random() * 2000, Math.random() * 0.8); }
    else if (th === 2) this.noiseF(2.5, 0.035, 'bandpass', 500 + Math.random() * 400, 0, 2.5);
  },

  // ---------- звук полёта яйца ----------
  // Чем выше летит яйцо, тем круче звук; выше 200 м — фанфары, гул ракеты, звоны, «пиу», хор.
  // Только для красоты: ни на шанс, ни на что другое звук не влияет.
  flyStart(h) {
    if (!on || !ctx) return null;
    const t = ctx.currentTime, tier = h < 15 ? 0 : h < 60 ? 1 : h < 200 ? 2 : 3;
    const F = { h, tier, nodes: [], marks: 0, apex: false, laserT: 0.4, ended: false };
    const out = ctx.createGain(); out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(1, t + 0.08); out.connect(ctx.destination); F.out = out;
    // свист: чем выше яйцо, тем выше тон
    const wh = ctx.createOscillator(), wg = ctx.createGain();
    wh.type = tier >= 2 ? 'triangle' : 'sine'; wh.frequency.setValueAtTime(260, t);
    wg.gain.setValueAtTime([0.04, 0.06, 0.07, 0.08][tier], t);
    wh.connect(wg); wg.connect(out); wh.start(t); F.wh = wh; F.nodes.push(wh);
    if (tier >= 1) { // ветер
      const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain();
      s.buffer = b; s.loop = true; bp.type = 'bandpass'; bp.frequency.value = 600; bp.Q.value = 0.8; ng.gain.value = 0.1;
      s.connect(bp); bp.connect(ng); ng.connect(out); s.start(t); F.bp = bp; F.ng = ng; F.nodes.push(s);
    }
    if (tier >= 2) { // второй голос — красивее
      const o2 = ctx.createOscillator(), g2 = ctx.createGain();
      o2.type = 'triangle'; o2.frequency.setValueAtTime(390, t); g2.gain.value = 0.035;
      o2.connect(g2); g2.connect(out); o2.start(t); F.wh2 = o2; F.nodes.push(o2);
    }
    if (tier >= 3) { // гул ракеты
      const r = ctx.createOscillator(), lp = ctx.createBiquadFilter(), rg = ctx.createGain();
      r.type = 'sawtooth'; r.frequency.value = 48; lp.type = 'lowpass'; lp.frequency.value = 180; rg.gain.value = 0.15;
      r.connect(lp); lp.connect(rg); rg.connect(out); r.start(t); F.rumG = rg; F.nodes.push(r);
      [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.16, 'square', 0.045, 0, i * 0.05));
    }
    if (tier === 0) this.tone(320, 0.35, 'sine', 0.1, 1.8);
    return F;
  },
  flyUpdate(F, a, rising, dt) {
    if (!F || !ctx || F.ended) return;
    const t = ctx.currentTime, lg = Math.log10(1 + Math.max(0, a));
    const f = 220 + lg * [60, 120, 170, 220][F.tier] - (rising ? 0 : 40);
    F.wh.frequency.setTargetAtTime(f, t, 0.05);
    if (F.wh2) F.wh2.frequency.setTargetAtTime(f * 1.5, t, 0.05);
    if (F.bp) { F.bp.frequency.setTargetAtTime(500 + lg * 500, t, 0.1); F.ng.gain.setTargetAtTime(rising ? 0.08 + 0.03 * F.tier : 0.06, t, 0.1); }
    if (F.rumG) F.rumG.gain.setTargetAtTime(rising ? 0.15 : 0.03, t, 0.2);
    // отметки высоты — звон
    const marks = F.tier >= 3 ? [100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000] : F.tier === 2 ? [25, 50, 100, 150] : F.tier === 1 ? [30] : [];
    while (rising && F.marks < marks.length && a >= marks[F.marks]) { this.chime(F.marks, F.tier); F.marks++; }
    // выше 1 км — космические «пиу», выше 10 км — ещё и звёздный звон
    if (F.tier >= 3 && a > 1000) { F.laserT -= dt; if (F.laserT <= 0) { F.laserT = 0.25 + Math.random() * 0.5; this.tone(1400 + Math.random() * 1200, 0.18, 'square', 0.035, 0.25); } }
    if (F.tier >= 3 && a > 10000 && Math.random() < dt * 3) this.tone(2000 + Math.random() * 2000, 0.3, 'sine', 0.045);
  },
  chime(i, tier) {
    const base = [784, 880, 988, 1047, 1175, 1319, 1568, 1760, 2093][i % 9] / (tier < 3 ? 1.5 : 1);
    this.tone(base, 0.25, 'triangle', 0.09); this.tone(base * 1.25, 0.25, 'triangle', 0.07, 0, 0.06); this.tone(base * 1.5, 0.3, 'triangle', 0.06, 0, 0.12);
  },
  flyApex(F) {
    if (!F || F.apex || F.ended) return; F.apex = true;
    if (F.tier === 1) this.tone(880, 0.2, 'triangle', 0.09);
    if (F.tier === 2) [659, 784, 988].forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.09, 0, i * 0.07));
    if (F.tier === 3) {
      [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.45, 'square', 0.045, 0, i * 0.08));
      this.tone(80, 0.6, 'sine', 0.28, 0.4); this.noise(0.6, 0.18, 200);
      if (F.h > 10000) this.choir(F.h > 40000 ? 1.5 : 1);
    }
  },
  // «ааа» — хор из нескольких голосов (очень высокие броски)
  choir(k = 1) {
    if (!on || !ctx) return;
    const t = ctx.currentTime, g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 1.2;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2 * k);
    f.connect(g); g.connect(ctx.destination);
    for (const fr of [262, 330, 392, 523]) for (const d of [-5, 5]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = d; o.connect(f); o.start(t); o.stop(t + 2.3 * k); }
  },
  flyEnd(F) {
    if (!F || !ctx || F.ended) return; F.ended = true;
    const t = ctx.currentTime;
    F.out.gain.cancelScheduledValues(t); F.out.gain.setTargetAtTime(0.0001, t, 0.06);
    F.nodes.forEach(n => { try { n.stop(t + 0.5); } catch (e) { } });
  },
};
