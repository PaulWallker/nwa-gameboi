import { GameState } from '../core/GameStateRouter';
import type { GameContext } from '../types/game';

/**
 * TitleState — retro title screen with controls overlay.
 * Press interact / fire / jump to start.
 */
export class TitleState extends GameState {
  private overlay: HTMLDivElement | null = null;

  constructor(context: GameContext) {
    super(context);
  }

  enter(): void {
    console.log('[TitleState] Enter');
    this.createOverlay();
  }

  exit(): void {
    console.log('[TitleState] Exit');
    this.removeOverlay();
  }

  update(_dt: number): void {
    const input = this.context.getInputManager();
    if (
      input.isActionJustPressed('interact') ||
      input.isActionJustPressed('fire') ||
      input.isActionJustPressed('jump')
    ) {
      this.context.changeState('overworld');
    }
  }

  render(): void {
    // DOM overlay handles rendering.
  }

  private createOverlay(): void {
    const overlay = document.createElement('div');
    overlay.id = 'title-screen-overlay';
    overlay.style.position = 'fixed';
    overlay.style.top = '0';
    overlay.style.left = '0';
    overlay.style.width = '100%';
    overlay.style.height = '100%';
    overlay.style.display = 'flex';
    overlay.style.flexDirection = 'column';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.background = '#0a0a0a';
    overlay.style.color = '#33ff33';
    overlay.style.fontFamily = '"Courier New", Courier, monospace';
    overlay.style.zIndex = '1000';
    overlay.style.textAlign = 'center';
    overlay.style.padding = '2rem';
    overlay.style.boxSizing = 'border-box';

    const title = document.createElement('h1');
    title.textContent = 'HOGBACK HOLDOUT';
    title.style.fontSize = 'clamp(2rem, 6vw, 4rem)';
    title.style.margin = '0 0 0.5rem';
    title.style.textTransform = 'uppercase';
    title.style.letterSpacing = '0.1em';
    title.style.textShadow = '0 0 8px #33ff33';

    const subtitle = document.createElement('p');
    subtitle.textContent = 'A Satirical Retro FPS';
    subtitle.style.fontSize = 'clamp(1rem, 2.5vw, 1.5rem)';
    subtitle.style.margin = '0 0 2rem';
    subtitle.style.color = '#22cc22';

    const controls = document.createElement('div');
    controls.style.display = 'grid';
    controls.style.gridTemplateColumns = 'auto auto';
    controls.style.gap = '0.5rem 1.5rem';
    controls.style.textAlign = 'left';
    controls.style.fontSize = 'clamp(0.85rem, 2vw, 1.1rem)';
    controls.style.marginBottom = '2rem';

    const controlRows: [string, string][] = [
      ['WASD / Arrow Keys', 'Move'],
      ['Mouse', 'Look around'],
      ['Left Click', 'Fire'],
      ['1 / 2 / 3', 'Switch weapons'],
      ['Mouse Wheel', 'Cycle weapons'],
      ['E', 'Interact / Repair'],
      ['Escape', 'Pause'],
    ];

    for (const [key, action] of controlRows) {
      const keyEl = document.createElement('span');
      keyEl.textContent = key;
      keyEl.style.fontWeight = 'bold';
      keyEl.style.color = '#66ff66';

      const actionEl = document.createElement('span');
      actionEl.textContent = action;

      controls.appendChild(keyEl);
      controls.appendChild(actionEl);
    }

    const prompt = document.createElement('p');
    prompt.textContent = 'Press [E] or [Click] to Start';
    prompt.style.fontSize = 'clamp(1rem, 2.5vw, 1.25rem)';
    prompt.style.animation = 'blink 1s step-end infinite';
    prompt.style.color = '#33ff33';

    // Inject blink keyframes if not already present.
    if (!document.getElementById('title-blink-style')) {
      const style = document.createElement('style');
      style.id = 'title-blink-style';
      style.textContent = `@keyframes blink { 50% { opacity: 0; } }`;
      document.head.appendChild(style);
    }

    overlay.appendChild(title);
    overlay.appendChild(subtitle);
    overlay.appendChild(controls);
    overlay.appendChild(prompt);

    document.body.appendChild(overlay);
    this.overlay = overlay;
  }

  private removeOverlay(): void {
    if (this.overlay && this.overlay.parentNode) {
      this.overlay.parentNode.removeChild(this.overlay);
      this.overlay = null;
    }
  }
}
