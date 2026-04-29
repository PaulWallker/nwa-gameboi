import * as THREE from 'three';
import { EnemyAI } from '../../ai/EnemyAI.js';
import { bus } from '../../core/EventBus.js';

const WANDER_SPEED = 1.8;
const FLEE_SPEED   = 7;
const DAMAGE_RANGE = 1.5;   // drain "local vibe" (player health) when this close
const DAMAGE_RATE  = 6;     // hp/sec

function makeTex() {
  const c = document.createElement('canvas'); c.width = 48; c.height = 96;
  const ctx = c.getContext('2d');
  // Body - trendy outfit
  ctx.fillStyle = '#F0C040'; ctx.fillRect(14, 32, 20, 28); // top
  ctx.fillStyle = '#2E2E4E'; ctx.fillRect(14, 58, 20, 22); // pants
  // Hair (man bun / oversized sunglasses energy)
  ctx.fillStyle = '#886633';
  ctx.beginPath(); ctx.ellipse(24, 20, 10, 12, 0, 0, Math.PI * 2); ctx.fill();
  // Face
  ctx.fillStyle = '#FFCC99'; ctx.fillRect(18, 16, 12, 14);
  // Oversized sunglasses
  ctx.fillStyle = '#111';
  ctx.fillRect(16, 18, 7, 5); ctx.fillRect(25, 18, 7, 5);
  // Phone (taking selfie)
  ctx.fillStyle = '#111';
  ctx.fillRect(33, 28, 8, 14);
  ctx.fillStyle = '#44AAFF';
  ctx.fillRect(34, 29, 6, 10); // screen
  // Shoes
  ctx.fillStyle = '#FFF'; ctx.fillRect(14, 78, 9, 6); ctx.fillRect(25, 78, 9, 6);
  return new THREE.CanvasTexture(c);
}

let _tex = null;

export class Socialite {
  type        = 'SOCIALITE';
  alive       = true;
  doneExiting = false;
  wanderTimer = 0;
  wanderDir   = new THREE.Vector3(0, 0, 1);

  constructor(scene, position) {
    this.ai = new EnemyAI({ alertRange: 7, fleeOnAlert: true, alertDelay: 0.5 });
    if (!_tex) _tex = makeTex();

    const mat = new THREE.SpriteMaterial({ map: _tex, alphaTest: 0.1 });
    this.sprite = new THREE.Sprite(mat);
    this.sprite.scale.set(0.9, 1.8, 1);
    this.sprite.position.copy(position);
    this.sprite.position.y = 0.9;
    scene.add(this.sprite);
  }

  update(dt, playerPos) {
    if (this.doneExiting) return;

    if (!this.alive) {
      this.sprite.position.addScaledVector(this.wanderDir, FLEE_SPEED * dt);
      if (this.sprite.position.length() > 100) {
        this.doneExiting = true;
        bus.emit('enemy-fled', this);
      }
      return;
    }

    this.wanderTimer -= dt;
    if (this.wanderTimer <= 0) {
      const angle = Math.random() * Math.PI * 2;
      this.wanderDir.set(Math.cos(angle), 0, Math.sin(angle));
      this.wanderTimer = 1.5 + Math.random() * 2;
    }

    this.ai.update(dt, this.sprite.position, playerPos);

    if (this.ai.state === 'PATROL') {
      this.sprite.position.addScaledVector(this.wanderDir, WANDER_SPEED * dt);
    }
  }

  scatter() {
    if (!this.alive) return;
    this.alive = false;
    this.wanderDir.set((Math.random() - 0.5) * 2, 0, (Math.random() - 0.5) * 2).normalize();
  }

  get damageRange()  { return DAMAGE_RANGE; }
  get damagePerSec() { return DAMAGE_RATE; }

  get position() { return this.sprite.position; }
  remove(scene)  { scene.remove(this.sprite); }
}
