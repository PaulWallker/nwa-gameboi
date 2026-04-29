import * as THREE from 'three';
import { EnemyAI } from '../../ai/EnemyAI.js';
import { bus } from '../../core/EventBus.js';

function makeTex() {
  const c = document.createElement('canvas'); c.width = 56; c.height = 96;
  const ctx = c.getContext('2d');
  // Suit
  ctx.fillStyle = '#222244'; ctx.fillRect(12, 30, 32, 38);
  // Shirt / tie
  ctx.fillStyle = '#EEE'; ctx.fillRect(22, 30, 12, 20);
  ctx.fillStyle = '#CC2200'; ctx.fillRect(26, 30, 4, 22);
  // Head
  ctx.fillStyle = '#FFCC99'; ctx.fillRect(18, 12, 20, 20);
  ctx.fillStyle = '#333';    ctx.fillRect(17, 8,  22, 8);   // hair
  // Briefcase
  ctx.fillStyle = '#553311'; ctx.fillRect(38, 50, 14, 10);
  ctx.strokeStyle = '#7755AA'; ctx.lineWidth = 2;
  ctx.strokeRect(38, 50, 14, 10);
  // Blueprints under arm
  ctx.fillStyle = '#DDDDAA'; ctx.fillRect(2, 44, 12, 16);
  ctx.strokeStyle = '#0055AA'; ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) ctx.strokeRect(3, 45 + i * 4, 10, 3);
  // Shoes
  ctx.fillStyle = '#111'; ctx.fillRect(12, 66, 12, 6); ctx.fillRect(30, 66, 12, 6);
  return new THREE.CanvasTexture(c);
}

let _tex = null;

export class Developer {
  type        = 'DEVELOPER';
  alive       = true;
  doneExiting = false;

  constructor(scene, position) {
    this.ai = new EnemyAI({ alertRange: 10, fleeOnAlert: true, alertDelay: 1.5 });
    if (!_tex) _tex = makeTex();

    const mat = new THREE.SpriteMaterial({ map: _tex, alphaTest: 0.1 });
    this.sprite = new THREE.Sprite(mat);
    this.sprite.scale.set(1.1, 2, 1);
    this.sprite.position.copy(position);
    this.sprite.position.y = 1;
    scene.add(this.sprite);
  }

  update(dt, playerPos) {
    if (this.doneExiting) return;
    if (!this.alive) {
      this.sprite.position.x += 10 * dt;
      if (Math.abs(this.sprite.position.x) > 20) {
        this.doneExiting = true;
        bus.emit('enemy-fled', this);
      }
      return;
    }
    this.ai.update(dt, this.sprite.position, playerPos);
  }

  rout() {
    if (!this.alive) return;
    this.alive = false;
  }

  get damageRange()  { return 2.5; }
  get damagePerSec() { return 15; }

  get position() { return this.sprite.position; }
  remove(scene)  { scene.remove(this.sprite); }
}
