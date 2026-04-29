import { bus } from '../core/EventBus.js';
import { SaveState } from '../core/SaveState.js';

const WIN_QUIPS = [
  'That\'s what I\'m talkin\' about.',
  'You can\'t gentrify the Ozarks.',
  'Property values: DECLINING. Vibes: IMMACULATE.',
  'Big city money, meet small town fury.',
  'They\'ll think twice before opening a juice bar here.',
];

const FAIL_QUIPS = [
  'The yoga mat is mightier than the leaf blower today.',
  'Don\'t worry. The rooftop bar will close in six months anyway.',
  'Even legends have bad days.',
  'The avocado toast wins this round.',
];

export class ResultState {
  constructor(input) {
    this.input    = input;
    this._overlay = document.getElementById('result-overlay');
    this._title   = document.getElementById('result-title');
    this._sub     = document.getElementById('result-subtitle');
    this._score   = document.getElementById('result-score');
  }

  enter({ nodeId, score = 0, failed = false }) {
    this._overlay.style.display = 'flex';
    document.getElementById('hud').style.display = 'none';

    const quips = failed ? FAIL_QUIPS : WIN_QUIPS;
    const quip  = quips[Math.floor(Math.random() * quips.length)];

    this._title.textContent = failed ? 'MISSION FAILED' : 'MISSION COMPLETE';
    this._title.className   = failed ? 'fail' : 'win';
    this._sub.textContent   = quip;
    this._score.textContent = `SCORE: ${score.toLocaleString()}`;

    if (!failed && nodeId) {
      SaveState.completeLevel(nodeId);
      SaveState.addScore(score);
    }
  }

  exit() {
    this._overlay.style.display = 'none';
  }

  update() {
    if (this.input.tapped('Enter') || this.input.tapped('Space') || this.input.tapped('Escape')) {
      bus.emit('goto-overworld');
    }
    this.input.flush();
  }

  render() {}
}
