import { StateMachine }   from './core/StateMachine.js';
import { InputManager }   from './core/InputManager.js';
import { Renderer }       from './renderer/Renderer.js';
import { MenuState }      from './states/MenuState.js';
import { OverworldState } from './states/OverworldState.js';
import { LevelState }     from './states/LevelState.js';
import { ResultState }    from './states/ResultState.js';
import { bus }            from './core/EventBus.js';

/* ── Bootstrap ─────────────────────────────────────────────── */
const canvas           = document.getElementById('game-canvas');
const overworldCanvas  = document.getElementById('overworld-canvas');

const renderer = new Renderer(canvas);
const input    = new InputManager();

const states = {
  menu:      new MenuState(input),
  overworld: new OverworldState(input, overworldCanvas),
  level:     new LevelState(input, renderer),
  result:    new ResultState(input),
};

const machine = new StateMachine(states);

/* ── Navigation events ────────────────────────────────────── */
bus.on('goto-overworld',  ()     => machine.transition('overworld'));
bus.on('start-level',     (data) => machine.transition('level',  data));
bus.on('level-complete',  (data) => machine.transition('result', data));
bus.on('level-failed',    (data) => machine.transition('result', { ...data, failed: true }));
bus.on('goto-menu',       ()     => machine.transition('menu'));

/* ── Game loop ─────────────────────────────────────────────── */
let last = performance.now();

function loop() {
  const now = performance.now();
  const dt  = Math.min((now - last) / 1000, 0.05);
  last = now;

  machine.update(dt);
  machine.render();

  requestAnimationFrame(loop);
}

/* ── Start ─────────────────────────────────────────────────── */
machine.transition('menu').then(loop);
