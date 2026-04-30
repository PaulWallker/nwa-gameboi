import { GameState } from '../core/GameStateRouter';
import type { GameContext, MissionResult } from '../types/game';

/**
 * ResultsState — post-mission screen.
 * Press interact / fire to return to the overworld.
 */
export class ResultsState extends GameState {
  private result: MissionResult | null = null;
  private container: HTMLDivElement | null = null;

  constructor(context: GameContext) {
    super(context);
  }

  setResult(result: MissionResult): void {
    this.result = result;
  }

  enter(): void {
    console.log('[ResultsState] Enter');
    this.buildUI();
  }

  exit(): void {
    console.log('[ResultsState] Exit');
    this.container?.remove();
    this.container = null;
  }

  update(_dt: number): void {
    const input = this.context.getInputManager();
    if (input.isActionJustPressed('interact') || input.isActionJustPressed('fire')) {
      this.context.getAudioManager().playUiConfirm();
      this.context.changeState('overworld');
    }
  }

  private buildUI(): void {
    const r = this.result;
    if (!r) return;

    this.container = document.createElement('div');
    this.container.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: #000;
      color: #0f0;
      font-family: 'Courier New', Courier, monospace;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      z-index: 20;
    `;

    const title = document.createElement('h1');
    title.textContent = r.victory ? 'MISSION COMPLETE' : 'MISSION FAILED';
    title.style.fontSize = '48px';
    title.style.marginBottom = '20px';
    this.container.appendChild(title);

    const stats = [
      `Reclaim Score: ${r.reclaim}`,
      `Metro Pressure Resisted: ${r.metroPressure.toFixed(1)}`,
      `Enemies Defeated: ${r.enemiesDefeated}`,
      `Objectives Completed: ${r.objectivesCompleted}`,
      `Time Elapsed: ${r.timeElapsed.toFixed(1)}s`,
      `Rank: ${r.rank}`,
    ];

    for (const line of stats) {
      const p = document.createElement('p');
      p.textContent = line;
      p.style.fontSize = '20px';
      p.style.margin = '4px';
      this.container.appendChild(p);
    }

    const hint = document.createElement('p');
    hint.textContent = 'Press FIRE or INTERACT to continue';
    hint.style.marginTop = '30px';
    hint.style.fontSize = '14px';
    hint.style.color = '#888';
    this.container.appendChild(hint);

    document.body.appendChild(this.container);
  }

  render(): void {
    // UI only
  }
}
