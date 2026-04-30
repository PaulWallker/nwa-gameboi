import { GameState } from '../core/GameStateRouter';
import type { GameContext } from '../types/game';

/**
 * BootState — initializes core systems and auto-transitions to Title.
 */
export class BootState extends GameState {
  private elapsed = 0;

  constructor(context: GameContext) {
    super(context);
  }

  enter(): void {
    this.elapsed = 0;
    console.log('[BootState] Enter');
  }

  exit(): void {
    console.log('[BootState] Exit');
  }

  update(dt: number): void {
    this.elapsed += dt;
    if (this.elapsed > 1.0) {
      this.context.changeState('title');
    }
  }

  render(): void {
    // Nothing to render yet.
  }
}
