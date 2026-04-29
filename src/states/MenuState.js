import { bus } from '../core/EventBus.js';

export class MenuState {
  constructor(input) {
    this.input = input;
    this._el   = document.getElementById('menu-overlay');
    this._bound = false;
  }

  enter() {
    this._el.style.display = 'flex';
    document.getElementById('overworld-canvas').style.display  = 'none';
    document.getElementById('hud').style.display               = 'none';
    document.getElementById('result-overlay').style.display    = 'none';
    document.getElementById('game-canvas').style.display       = 'block';

    if (!this._bound) {
      this._el.addEventListener('click', () => bus.emit('goto-overworld'));
      this._bound = true;
    }
  }

  exit() {
    this._el.style.display = 'none';
  }

  update() {
    if (this.input.tapped('Enter') || this.input.tapped('Space')) {
      bus.emit('goto-overworld');
    }
    this.input.flush();
  }

  render() {}
}
