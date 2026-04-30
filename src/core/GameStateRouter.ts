import type { GameStateId } from '../types/game';
import type { GameContext } from '../types/game';

/**
 * Abstract base class for all game states.
 * Each state receives a GameContext so it can request state changes
 * without importing the concrete Game class (avoids circular deps).
 */
export abstract class GameState {
  protected context: GameContext;

  constructor(context: GameContext) {
    this.context = context;
  }

  abstract enter(): void;
  abstract exit(): void;
  abstract update(dt: number): void;
  abstract render(): void;
}

/**
 * Simple state machine that manages registration and transitions.
 */
export class GameStateRouter {
  private states = new Map<GameStateId, GameState>();
  private currentId: GameStateId | null = null;
  private currentState: GameState | null = null;

  register(id: GameStateId, state: GameState): void {
    this.states.set(id, state);
  }

  change(id: GameStateId): void {
    if (this.currentState) {
      this.currentState.exit();
    }
    const next = this.states.get(id);
    if (!next) {
      throw new Error(`State not found: ${id}`);
    }
    this.currentId = id;
    this.currentState = next;
    this.currentState.enter();
  }

  update(dt: number): void {
    this.currentState?.update(dt);
  }

  render(): void {
    this.currentState?.render();
  }

  getCurrentId(): GameStateId | null {
    return this.currentId;
  }

  getState(id: GameStateId): GameState | undefined {
    return this.states.get(id);
  }
}
