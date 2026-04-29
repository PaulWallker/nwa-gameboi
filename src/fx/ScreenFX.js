/**
 * CSS-based screen flash + low-health vignette overlay.
 * Sits as a fixed div above everything, pointer-events: none.
 */
export class ScreenFX {
  constructor() {
    this._flash   = this._makeDiv('rgba(255,0,0,0)', 99);
    this._vignette = this._makeDiv('transparent', 98);
    this._vignette.style.background =
      'radial-gradient(ellipse at center, transparent 55%, rgba(180,0,0,0) 100%)';
    this._vignette.style.transition = 'none';

    this._flashTimer = null;
    this._pulseT     = 0;
    this._hp         = 100;
  }

  _makeDiv(bg, z) {
    const d = document.createElement('div');
    d.style.cssText = `
      position: fixed; inset: 0;
      pointer-events: none;
      z-index: ${z};
      background: ${bg};
      transition: opacity 0.08s ease-out;
      opacity: 0;
    `;
    document.body.appendChild(d);
    return d;
  }

  /** Red flash on taking damage */
  damageFlash() {
    this._flash.style.background = 'rgba(255, 30, 0, 0.45)';
    this._flash.style.opacity    = '1';
    clearTimeout(this._flashTimer);
    this._flashTimer = setTimeout(() => { this._flash.style.opacity = '0'; }, 80);
  }

  /** Gold flash on scoring / enemy evicted */
  scoreFlash() {
    this._flash.style.background = 'rgba(255, 210, 0, 0.25)';
    this._flash.style.opacity    = '1';
    clearTimeout(this._flashTimer);
    this._flashTimer = setTimeout(() => { this._flash.style.opacity = '0'; }, 100);
  }

  /** White blaze on level complete */
  victoryFlash() {
    this._flash.style.background = 'rgba(255, 255, 255, 0.6)';
    this._flash.style.opacity    = '1';
    clearTimeout(this._flashTimer);
    this._flashTimer = setTimeout(() => { this._flash.style.opacity = '0'; }, 400);
  }

  /**
   * Called every frame. Drives the pulsing red vignette when health is low.
   * @param {number} hp   0–100
   * @param {number} dt   delta time in seconds
   */
  update(hp, dt) {
    this._hp  = hp;
    this._pulseT += dt;

    if (hp < 40) {
      const danger  = 1 - hp / 40;          // 0 at 40hp, 1 at 0hp
      const pulse   = 0.5 + 0.5 * Math.sin(this._pulseT * (2 + danger * 4));
      const alpha   = danger * 0.55 * pulse;
      this._vignette.style.background =
        `radial-gradient(ellipse at center, transparent 45%, rgba(180,0,0,${alpha.toFixed(3)}) 100%)`;
      this._vignette.style.opacity = '1';
    } else {
      this._vignette.style.opacity = '0';
    }
  }

  dispose() {
    clearTimeout(this._flashTimer);
    this._flash.remove();
    this._vignette.remove();
  }
}
