import type { Vec2, InputAction } from '../types/game';

/**
 * Maps raw keyboard codes to logical game actions.
 */
const KEY_MAP: Record<string, InputAction> = {
  KeyW: 'moveForward',
  KeyS: 'moveBackward',
  KeyA: 'moveLeft',
  KeyD: 'moveRight',
  ArrowUp: 'moveForward',
  ArrowDown: 'moveBackward',
  ArrowLeft: 'moveLeft',
  ArrowRight: 'moveRight',
  Space: 'jump',
  KeyE: 'interact',
  KeyR: 'reload',
  Digit1: 'weapon1',
  Digit2: 'weapon2',
  Digit3: 'weapon3',
  Digit4: 'weapon4',
  Digit5: 'weapon5',
  Escape: 'pause',
};

/**
 * InputManager captures keyboard and mouse input, exposes an action-mapped API,
 * and supports pointer lock for FPS mode.
 *
 * Call update() once per frame to reset per-frame accumulators (e.g. mouse movement).
 */
export class InputManager {
  private keys = new Map<InputAction, boolean>();
  private prevKeys = new Map<InputAction, boolean>();
  private mouseMovement: Vec2 = { x: 0, y: 0 };
  private mouseButtons = new Map<number, boolean>();
  private wheelDelta = 0;
  private pointerLocked = false;

  constructor() {
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onMouseMove = this.onMouseMove.bind(this);
    this.onMouseDown = this.onMouseDown.bind(this);
    this.onMouseUp = this.onMouseUp.bind(this);
    this.onPointerLockChange = this.onPointerLockChange.bind(this);
    this.onContextMenu = this.onContextMenu.bind(this);
    this.onWheel = this.onWheel.bind(this);

    window.addEventListener('keydown', this.onKeyDown);
    document.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('mousemove', this.onMouseMove);
    document.addEventListener('mousedown', this.onMouseDown);
    document.addEventListener('mouseup', this.onMouseUp);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('wheel', this.onWheel, { passive: true });
  }

  destroy(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('mousedown', this.onMouseDown);
    document.removeEventListener('mouseup', this.onMouseUp);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('contextmenu', this.onContextMenu);
    document.removeEventListener('wheel', this.onWheel);
  }

  /** Returns true if the given action is currently held. */
  isActionDown(action: InputAction): boolean {
    return this.keys.get(action) ?? false;
  }

  /** Returns the accumulated mouse movement since the last update() call. */
  getMouseMovement(): Vec2 {
    return { x: this.mouseMovement.x, y: this.mouseMovement.y };
  }

  /** Returns true if the given mouse button is currently held (0 = left, 2 = right). */
  isMouseButtonDown(button: number): boolean {
    return this.mouseButtons.get(button) ?? false;
  }

  /** Request pointer lock on the document body. */
  requestPointerLock(): void {
    document.body.requestPointerLock();
  }

  /** Release pointer lock. */
  exitPointerLock(): void {
    document.exitPointerLock();
  }

  /** Whether the pointer is currently locked. */
  isPointerLocked(): boolean {
    return this.pointerLocked;
  }

  /** Returns accumulated mouse wheel movement since last update(). */
  getWheelDelta(): number {
    return this.wheelDelta;
  }

  /** Reset per-frame accumulators. Call once per tick. */
  update(): void {
    this.prevKeys = new Map(this.keys);
    this.mouseMovement.x = 0;
    this.mouseMovement.y = 0;
    this.wheelDelta = 0;
  }

  /** Returns true if the action was pressed this frame but not last frame. */
  isActionJustPressed(action: InputAction): boolean {
    return (this.keys.get(action) ?? false) && !(this.prevKeys.get(action) ?? false);
  }

  private onKeyDown(event: KeyboardEvent): void {
    const action = KEY_MAP[event.code];
    if (action) {
      this.keys.set(action, true);
      event.preventDefault();
    }
  }

  private onKeyUp(event: KeyboardEvent): void {
    const action = KEY_MAP[event.code];
    if (action) {
      this.keys.set(action, false);
    }
  }

  private onMouseMove(event: MouseEvent): void {
    if (this.pointerLocked) {
      this.mouseMovement.x += event.movementX;
      this.mouseMovement.y += event.movementY;
    }
  }

  private onMouseDown(event: MouseEvent): void {
    this.mouseButtons.set(event.button, true);
    // Map left click to 'fire' action for convenience.
    if (event.button === 0) {
      this.keys.set('fire', true);
    }
    // Map right click to 'aim' action.
    if (event.button === 2) {
      this.keys.set('aim', true);
    }
  }

  private onMouseUp(event: MouseEvent): void {
    this.mouseButtons.set(event.button, false);
    if (event.button === 0) {
      this.keys.set('fire', false);
    }
    if (event.button === 2) {
      this.keys.set('aim', false);
    }
  }

  private onPointerLockChange(): void {
    this.pointerLocked = document.pointerLockElement === document.body;
  }

  private onContextMenu = (event: MouseEvent): void => {
    event.preventDefault();
  };

  private onWheel(event: WheelEvent): void {
    this.wheelDelta += Math.sign(event.deltaY);
  }
}
