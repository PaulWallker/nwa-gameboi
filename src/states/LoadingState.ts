import { GameState } from '../core/GameStateRouter';
import type { GameContext } from '../types/game';

/**
 * LoadingState — shown when transitioning into a mission.
 * Displays the mission name and auto-advances to MissionState after 1.5s.
 */
export class LoadingState extends GameState {
  private timer = 0;
  private container: HTMLDivElement | null = null;

  constructor(context: GameContext) {
    super(context);
  }

  enter(): void {
    this.timer = 0;
    const mission = this.context.getCurrentMission();
    this.buildUI(mission?.name ?? 'Unknown Mission');
  }

  exit(): void {
    this.container?.remove();
    this.container = null;
  }

  update(dt: number): void {
    this.timer += dt;
    if (this.timer > 1.5) {
      this.context.changeState('mission');
    }
  }

  render(): void {
    // UI only
  }

  private buildUI(missionName: string): void {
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
    title.textContent = 'LOADING...';
    title.style.fontSize = '48px';
    title.style.marginBottom = '12px';
    this.container.appendChild(title);

    const name = document.createElement('p');
    name.textContent = missionName;
    name.style.fontSize = '24px';
    name.style.color = '#aaa';
    this.container.appendChild(name);

    document.body.appendChild(this.container);
  }
}
