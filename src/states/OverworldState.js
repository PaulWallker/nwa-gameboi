import { OverworldMap } from '../overworld/OverworldMap.js';
import { bus } from '../core/EventBus.js';
import { audio } from '../audio/AudioManager.js';

export class OverworldState {
  constructor(input, canvas) {
    this.input  = input;
    this.map    = new OverworldMap(canvas);
    this.canvas = canvas;
    this._animId = null;
    this._last   = 0;
  }

  enter() {
    this.canvas.style.display = 'block';
    document.getElementById('hud').style.display         = 'none';
    document.getElementById('menu-overlay').style.display = 'none';
    document.getElementById('result-overlay').style.display = 'none';
    this._last = performance.now();
    this._loop();
  }

  exit() {
    this.canvas.style.display = 'none';
    cancelAnimationFrame(this._animId);
  }

  _loop() {
    const now = performance.now();
    const dt  = Math.min((now - this._last) / 1000, 0.05);
    this._last = now;
    this._update();
    this.map.draw(dt);
    this._animId = requestAnimationFrame(() => this._loop());
  }

  _update() {
    const { input } = this;

    if (input.tapped('ArrowRight') || input.tapped('KeyD')) {
      this.map.selectNext(); audio.menuMove();
    }
    if (input.tapped('ArrowLeft')  || input.tapped('KeyA')) {
      this.map.selectPrev(); audio.menuMove();
    }

    if (input.tapped('Enter') || input.tapped('Space')) {
      const node = this.map.selectedNode();
      if (node && this.map.isUnlocked(node)) {
        audio.menuConfirm();
        bus.emit('start-level', { node });
      } else {
        audio.damage(); // locked — denied sound
      }
    }

    input.flush();
  }
}
