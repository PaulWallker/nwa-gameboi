import { GameState } from '../core/GameStateRouter';
import type { GameContext } from '../types/game';

/**
 * BootState — initializes core systems and auto-transitions to Title.
 */
export class BootState extends GameState {
  private elapsed = 0;
  private overlay: HTMLDivElement | null = null;
  private transitionTimer: number | null = null;

  constructor(context: GameContext) {
    super(context);
  }

  enter(): void {
    this.elapsed = 0;
    this.createOverlay();
    this.transitionTimer = window.setTimeout(() => this.goToTitle(), 800);
  }

  exit(): void {
    if (this.transitionTimer !== null) {
      window.clearTimeout(this.transitionTimer);
      this.transitionTimer = null;
    }
    this.overlay?.remove();
    this.overlay = null;
  }

  update(dt: number): void {
    this.elapsed += dt;
    if (this.elapsed > 1.0) {
      this.goToTitle();
    }
  }

  render(): void {
    // DOM overlay handles rendering.
  }

  private createOverlay(): void {
    this.overlay = document.createElement('div');
    this.overlay.style.cssText = `
      position: fixed;
      inset: 0;
      display: grid;
      place-items: center;
      z-index: 1000;
      background: #050805;
      color: #33ff33;
      font-family: 'Courier New', Courier, monospace;
      text-align: center;
    `;
    this.overlay.innerHTML = `
      <div>
        <div style="font-size: clamp(2rem, 6vw, 4rem); font-weight: 900; letter-spacing: 0.08em;">
          HOGBACK HOLDOUT
        </div>
        <div style="margin-top: 1rem; font-size: clamp(1rem, 2vw, 1.25rem);">
          Booting up the block...
        </div>
      </div>
    `;
    document.body.appendChild(this.overlay);
  }

  private goToTitle(): void {
    if (this.transitionTimer !== null) {
      window.clearTimeout(this.transitionTimer);
      this.transitionTimer = null;
    }
    this.context.changeState('title');
  }
}
