import * as THREE from 'three';
import { EnemyAI } from '../../ai/EnemyAI.js';
import { bus } from '../../core/EventBus.js';

const PATROL_SPEED = 4.5;
const FLEE_SPEED   = 12;

function makeSpriteTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 96;
  const ctx = c.getContext('2d');

  // Bike wheels
  ctx.strokeStyle = '#222'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(18, 78, 14, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(46, 78, 14, 0, Math.PI * 2); ctx.stroke();
  // Frame
  ctx.strokeStyle = '#00AAFF'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(18, 78); ctx.lineTo(28, 55); ctx.lineTo(46, 78); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(28, 55); ctx.lineTo(38, 50); ctx.lineTo(46, 78); ctx.stroke();
  // Handlebars
  ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(38, 50); ctx.lineTo(44, 44); ctx.stroke();
  // Body (rider)
  ctx.fillStyle = '#3AAFE0';
  ctx.fillRect(24, 34, 16, 24); // torso
  // Helmet
  ctx.fillStyle = '#FF6600';
  ctx.beginPath(); ctx.ellipse(32, 28, 11, 9, 0, 0, Math.PI * 2); ctx.fill();
  // Face
  ctx.fillStyle = '#FFCC99';
  ctx.fillRect(27, 26, 10, 10);
  // Yoga mat backpack
  ctx.fillStyle = '#99FF33';
  ctx.fillRect(15, 35, 9, 18);
  // Spandex legs
  ctx.fillStyle = '#0066AA';
  ctx.fillRect(24, 54, 7, 14); ctx.fillRect(33, 54, 7, 14);

  return new THREE.CanvasTexture(c);
}

let _tex = null;

export class EBiker {
  type      = 'EBIKER';
  alive     = true;
  doneExiting = false;

  constructor(scene, position) {
    this.ai = new EnemyAI({ alertRange: 5, fleeOnAlert: true, alertDelay: 0.2 });
    this.patrolDir = Math.random() < 0.5 ? 1 : -1;
    this.patrolMin = 1;
    this.patrolMax = 88;

    if (!_tex) _tex = makeSpriteTexture();

    const mat = new THREE.SpriteMaterial({ map: _tex, alphaTest: 0.1 });
    this.sprite = new THREE.Sprite(mat);
    this.sprite.scale.set(1.1, 1.65, 1);
    this.sprite.position.copy(position);
    this.sprite.position.y = 0.82;
    scene.add(this.sprite);
  }

  /** How close the player must be to take chip damage from e-biker traffic */
  get damageRange() { return 1.2; }
  get damagePerSec() { return 8; }

  update(dt, playerPos) {
    if (this.doneExiting) return;

    if (!this.alive) {
      // Flee along Z toward whichever end of the level is closer
      this.sprite.position.z += FLEE_SPEED * this._fleeDir * dt;
      if (this.sprite.position.z > 95 || this.sprite.position.z < -5) {
        this.doneExiting = true;
        bus.emit('enemy-fled', this);
      }
      return;
    }

    const state = this.ai.update(dt, this.sprite.position, playerPos);

    if (state === 'PATROL') {
      this.sprite.position.z += PATROL_SPEED * this.patrolDir * dt;
      if (this.sprite.position.z > this.patrolMax) this.patrolDir = -1;
      if (this.sprite.position.z < this.patrolMin) this.patrolDir =  1;
    }
  }

  /** Called when the leaf blower hits this biker */
  knockback(playerPos) {
    if (!this.alive) return;
    this.alive = false;
    this.ai.forceState('FLEE');
    // Flee away from the player along Z
    this._fleeDir = this.sprite.position.z >= (playerPos?.z ?? 0) ? 1 : -1;
  }

  get position() { return this.sprite.position; }

  remove(scene) { scene.remove(this.sprite); }
}
