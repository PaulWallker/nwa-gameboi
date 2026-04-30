import type { WeaponId } from '../types/game';

/**
 * Lightweight Web Audio API synthesizer for placeholder sound effects.
 * No external files — all sounds are generated procedurally.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private resumed = false;
  private resumeHandler: (() => void) | null = null;

  constructor() {
    // Defer AudioContext creation until first user interaction to satisfy
    // browser autoplay policies.
    this.resumeHandler = () => this.resumeContext();
    document.addEventListener('click', this.resumeHandler, { once: true });
    document.addEventListener('keydown', this.resumeHandler, { once: true });
  }

  /** Resume the AudioContext on first user gesture (required by browsers). */
  resumeContext(): void {
    if (this.resumed) return;
    if (!this.ctx) {
      this.ctx = new AudioContext();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.resumed = true;
  }

  /** Play a weapon-specific shoot sound. */
  playShoot(weaponId: WeaponId): void {
    const ctx = this.ctx;
    if (!ctx) return;
    switch (weaponId) {
      case 'sixShooter':
        this.playNoiseBurst(ctx, 0.1, 1.0, undefined);
        break;
      case 'leafBlower': {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 800;
        this.playNoiseBurst(ctx, 0.3, 0.8, filter);
        break;
      }
      case 'skillet':
        this.playNoiseBurst(ctx, 0.05, 0.6, undefined, 800);
        break;
    }
  }

  /** Low thud when an enemy is hit. */
  playHit(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    this.playNoiseBurst(ctx, 0.05, 0.7, undefined, 200);
  }

  /** Descending noise sweep when an enemy dies. */
  playEnemyDeath(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(400, t);
    osc.frequency.exponentialRampToValueAtTime(80, t + 0.2);
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  /** Ascending sine tone when an objective is completed. */
  playObjectiveComplete(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, t);
    osc.frequency.linearRampToValueAtTime(880, t + 0.15);
    osc.frequency.linearRampToValueAtTime(660, t + 0.3);
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.linearRampToValueAtTime(0.01, t + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.3);
  }

  /** Short noise burst when the player takes damage. */
  playDamageTaken(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    this.playNoiseBurst(ctx, 0.1, 0.8, undefined, 300);
  }

  /** Short beep for UI selection. */
  playUiSelect(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    this.playTone(ctx, 880, 0.05, 0.15);
  }

  /** Slightly longer beep for UI confirmation. */
  playUiConfirm(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    this.playTone(ctx, 660, 0.1, 0.2);
  }

  private playTone(
    ctx: AudioContext,
    freq: number,
    duration: number,
    volume: number,
  ): void {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration);
  }

  private playNoiseBurst(
    ctx: AudioContext,
    duration: number,
    volume: number,
    filter?: BiquadFilterNode,
    toneFreq?: number,
  ): void {
    const t = ctx.currentTime;
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    if (toneFreq) {
      const tone = ctx.createOscillator();
      const toneGain = ctx.createGain();
      tone.type = 'square';
      tone.frequency.setValueAtTime(toneFreq, t);
      toneGain.gain.setValueAtTime(volume * 0.5, t);
      toneGain.gain.exponentialRampToValueAtTime(0.001, t + duration);
      tone.connect(toneGain);
      toneGain.connect(ctx.destination);
      tone.start(t);
      tone.stop(t + duration);
    }

    if (filter) {
      source.connect(filter);
      filter.connect(gain);
    } else {
      source.connect(gain);
    }
    gain.connect(ctx.destination);
    source.start(t);
    source.stop(t + duration);
  }
}
