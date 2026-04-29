export class InputManager {
  keys = {};
  justPressed = {};
  mouseButtons = {};
  mouseDelta = { x: 0, y: 0 };

  constructor() {
    window.addEventListener('keydown', e => {
      if (!this.keys[e.code]) this.justPressed[e.code] = true;
      this.keys[e.code] = true;
      // Prevent space/arrow scrolling
      if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
    });
    window.addEventListener('keyup',   e => { this.keys[e.code] = false; });
    window.addEventListener('mousedown', e => { this.mouseButtons[e.button] = true; });
    window.addEventListener('mouseup',   e => { this.mouseButtons[e.button] = false; });
    window.addEventListener('mousemove', e => {
      this.mouseDelta.x += e.movementX;
      this.mouseDelta.y += e.movementY;
    });
  }

  /** Call once per frame after processing input */
  flush() {
    this.justPressed = {};
    this.mouseDelta = { x: 0, y: 0 };
  }

  pressed(code)  { return !!this.keys[code]; }
  tapped(code)   { return !!this.justPressed[code]; }
  mb(button)     { return !!this.mouseButtons[button]; }
}
