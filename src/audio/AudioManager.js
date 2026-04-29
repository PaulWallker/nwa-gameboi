/**
 * Procedural audio via Web Audio API — no external files needed.
 * All sounds are synthesized from oscillators / noise.
 */
export class AudioManager {
  constructor() {
    this._ctx = null;  // lazy-init on first user gesture
  }

  _init() {
    if (this._ctx) return;
    this._ctx  = new AudioContext();
    this._master = this._ctx.createGain();
    this._master.gain.value = 0.55;
    this._master.connect(this._ctx.destination);
  }

  _resume() {
    this._init();
    if (this._ctx.state === 'suspended') this._ctx.resume();
    return this._ctx;
  }

  /** Whooshing leaf blower blast */
  leafBlower() {
    const ctx = this._resume();
    const len = ctx.sampleRate * 0.35;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d   = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1);

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'bandpass';
    lpf.frequency.value = 1800;
    lpf.Q.value = 0.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.7, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

    src.connect(lpf).connect(gain).connect(this._master);
    src.start();
  }

  /** Aggressive air horn blast */
  airHorn() {
    const ctx = this._resume();
    const t   = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth'; osc1.frequency.setValueAtTime(233, t);
    osc2.type = 'sawtooth'; osc2.frequency.setValueAtTime(350, t);
    osc1.frequency.exponentialRampToValueAtTime(150, t + 0.7);
    osc2.frequency.exponentialRampToValueAtTime(220, t + 0.7);

    const dist = ctx.createWaveShaper();
    dist.curve = makeDistortionCurve(60);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.6, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);

    osc1.connect(dist); osc2.connect(dist);
    dist.connect(gain).connect(this._master);
    osc1.start(t); osc2.start(t);
    osc1.stop(t + 0.9); osc2.stop(t + 0.9);
  }

  /** Spray hiss */
  sprayCan() {
    const ctx = this._resume();
    const len = ctx.sampleRate * 0.4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d   = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.4;

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const hpf = ctx.createBiquadFilter();
    hpf.type = 'highpass';
    hpf.frequency.value = 3500;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.5, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);

    src.connect(hpf).connect(gain).connect(this._master);
    src.start();
  }

  /** Ascending arpeggio for score pickup */
  scoreUp() {
    const ctx   = this._resume();
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      const t    = ctx.currentTime + i * 0.08;
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain).connect(this._master);
      osc.start(t); osc.stop(t + 0.14);
    });
  }

  /** Descending grunt for taking damage */
  damage() {
    const ctx = this._resume();
    const t   = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.25);

    const dist = ctx.createWaveShaper();
    dist.curve = makeDistortionCurve(40);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.55, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

    osc.connect(dist).connect(gain).connect(this._master);
    osc.start(t); osc.stop(t + 0.25);
  }

  /** Triumphant fanfare on level complete */
  victory() {
    const ctx   = this._resume();
    const notes = [392, 523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      const t    = ctx.currentTime + i * 0.11;
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.4, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain).connect(this._master);
      osc.start(t); osc.stop(t + 0.22);
    });
  }

  /** Sad descending fail jingle */
  fail() {
    const ctx   = this._resume();
    const notes = [392, 330, 294, 220];
    notes.forEach((freq, i) => {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      const t    = ctx.currentTime + i * 0.13;
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.35, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain).connect(this._master);
      osc.start(t); osc.stop(t + 0.2);
    });
  }

  /** Biker flee squeal */
  bikerFlee() {
    const ctx = this._resume();
    const t   = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, t);
    osc.frequency.exponentialRampToValueAtTime(2400, t + 0.15);
    osc.frequency.exponentialRampToValueAtTime(200, t + 0.5);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);

    osc.connect(gain).connect(this._master);
    osc.start(t); osc.stop(t + 0.5);
  }

  /** Overworld menu bloop when moving cursor */
  menuMove() {
    const ctx  = this._resume();
    const t    = ctx.currentTime;
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(gain).connect(this._master);
    osc.start(t); osc.stop(t + 0.08);
  }

  /** Overworld "enter level" confirm bloop */
  menuConfirm() {
    const ctx   = this._resume();
    [523, 784].forEach((freq, i) => {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      const t    = ctx.currentTime + i * 0.1;
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain).connect(this._master);
      osc.start(t); osc.stop(t + 0.12);
    });
  }
}

function makeDistortionCurve(amount) {
  const n   = 256;
  const curve = new Float32Array(n);
  const deg  = Math.PI / 180;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

export const audio = new AudioManager();
