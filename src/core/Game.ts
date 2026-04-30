import { WebGLRenderer } from 'three';
import type { GameContext, GameStateId, MissionResult, MissionDefinition } from '../types/game';
import { GameStateRouter } from './GameStateRouter';
import { InputManager } from './InputManager';
import { AssetManager } from './AssetManager';
import { AudioManager } from '../audio/AudioManager';
import { BootState } from '../states/BootState';
import { TitleState } from '../states/TitleState';
import { OverworldState } from '../states/OverworldState';
import { LoadingState } from '../states/LoadingState';
import { MissionState } from '../states/MissionState';
import { ResultsState } from '../states/ResultsState';
import { Progression } from '../progression/Progression';

/**
 * Game — core engine shell.
 *
 * Owns the Three.js WebGLRenderer, the main RAF loop, window resize handling,
 * and the state router. Implements GameContext so states can request transitions
 * without creating circular imports.
 */
export class Game implements GameContext {
  private renderer: WebGLRenderer;
  private router: GameStateRouter;
  private input: InputManager;
  private assets: AssetManager;
  private audio: AudioManager;
  private lastTime = 0;
  private rafId = 0;
  private isRunning = false;
  private progression: Progression;
  private currentMission?: MissionDefinition;

  constructor() {
    this.renderer = new WebGLRenderer({ antialias: false });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    const app = document.getElementById('app');
    if (app) {
      app.appendChild(this.renderer.domElement);
    } else {
      document.body.appendChild(this.renderer.domElement);
    }

    this.input = new InputManager();
    this.assets = new AssetManager();
    this.audio = new AudioManager();
    this.router = new GameStateRouter();
    this.progression = new Progression();

    // Register all concrete states.
    this.router.register('boot', new BootState(this));
    this.router.register('title', new TitleState(this));
    this.router.register('overworld', new OverworldState(this));
    this.router.register('loading', new LoadingState(this));
    this.router.register('mission', new MissionState(this));
    this.router.register('results', new ResultsState(this));

    window.addEventListener('resize', this.onResize);
  }

  /** Switch to a new state. Exposed via GameContext. */
  changeState(stateId: GameStateId): void {
    this.router.change(stateId);
  }

  /** Access the InputManager. Exposed via GameContext. */
  getInputManager(): InputManager {
    return this.input;
  }

  /** Access the AssetManager. Exposed via GameContext. */
  getAssetManager(): AssetManager {
    return this.assets;
  }

  /** Access the AudioManager. Exposed via GameContext. */
  getAudioManager(): AudioManager {
    return this.audio;
  }

  /** Access the WebGLRenderer. Exposed via GameContext. */
  getRenderer(): WebGLRenderer {
    return this.renderer;
  }

  /** Set the result payload for the results screen. */
  setMissionResult(result: MissionResult): void {
    const state = this.router.getState('results');
    if (state instanceof ResultsState) {
      state.setResult(result);
    }
  }

  /** Access the Progression system. */
  getProgression(): Progression {
    return this.progression;
  }

  /** Set the mission definition to load. */
  setCurrentMission(mission: MissionDefinition): void {
    this.currentMission = mission;
  }

  /** Get the currently queued mission definition. */
  getCurrentMission(): MissionDefinition | undefined {
    return this.currentMission;
  }

  /** Start the main loop. */
  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTime = performance.now();
    this.router.change('boot');
    this.tick = this.tick.bind(this);
    this.rafId = requestAnimationFrame(this.tick);
  }

  /** Stop the main loop. */
  stop(): void {
    this.isRunning = false;
    cancelAnimationFrame(this.rafId);
  }

  private tick = (time: number): void => {
    if (!this.isRunning) return;
    const dt = Math.min((time - this.lastTime) / 1000, 0.1); // cap at 100ms to avoid spiral
    this.lastTime = time;

    this.router.update(dt);
    this.router.render();
    this.input.update();

    this.rafId = requestAnimationFrame(this.tick);
  };

  private onResize = (): void => {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };
}
