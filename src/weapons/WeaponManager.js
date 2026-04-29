import { LeafBlower } from './weapons/LeafBlower.js';
import { SprayCan }   from './weapons/SprayCan.js';
import { Noisemaker } from './weapons/Noisemaker.js';
import { LEVEL_TYPES } from '../overworld/levels.js';

export class WeaponManager {
  constructor(player, levelType) {
    this.player  = player;
    this.weapons = [new LeafBlower(), new SprayCan(), new Noisemaker()];

    // Default weapon by level type
    this.currentIndex = {
      [LEVEL_TYPES.BIKEPATH]:    0,
      [LEVEL_TYPES.DOWNTOWN]:    1,
      [LEVEL_TYPES.ARTDISTRICT]: 2,
      [LEVEL_TYPES.BOSSBLOCK]:   0,
    }[levelType] ?? 0;

    this._canvas  = document.getElementById('weapon-canvas');
    this._ctx     = this._canvas.getContext('2d');
    this._nameEl  = document.getElementById('weapon-name');
    this._resizeCanvas();
    window.addEventListener('resize', () => this._resizeCanvas());

    this._updateNameDisplay();
  }

  get current() { return this.weapons[this.currentIndex]; }

  _resizeCanvas() {
    this._canvas.width  = this._canvas.offsetWidth  || 280;
    this._canvas.height = this._canvas.offsetHeight || 200;
  }

  update(dt, enemies) {
    // Switch weapons via 1/2/3
    const { input } = this.player;
    if (input.tapped('Digit1')) this._switchTo(0);
    if (input.tapped('Digit2')) this._switchTo(1);
    if (input.tapped('Digit3')) this._switchTo(2);

    const isUsing = input.mb(0) && this.player.isLocked;
    const bobY = Math.sin(this.player.bobTime) * 8;

    this.current.update(dt, isUsing, this.player, enemies);

    // Draw view model
    const { _ctx: ctx, _canvas: cv } = this;
    ctx.clearRect(0, 0, cv.width, cv.height);
    this.current.drawViewModel(ctx, cv.width, cv.height, bobY);
  }

  _switchTo(idx) {
    if (idx < this.weapons.length) {
      this.currentIndex = idx;
      this._updateNameDisplay();
    }
  }

  _updateNameDisplay() {
    this._nameEl.textContent = this.current.name;
  }
}
