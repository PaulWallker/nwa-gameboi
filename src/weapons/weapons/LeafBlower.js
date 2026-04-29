import * as THREE from 'three';
import { bus } from '../../core/EventBus.js';

const RANGE    = 7;
const CONE_COS = Math.cos(Math.PI / 4.5);  // ~40° half-angle
const COOLDOWN = 0.25;

const _fwd   = new THREE.Vector3();
const _toEnemy = new THREE.Vector3();

export class LeafBlower {
  name    = 'LEAF BLOWER';
  cooldown = 0;
  animTime = 0;
  firing   = false;

  update(dt, isUsing, player, enemies) {
    if (this.cooldown > 0) this.cooldown -= dt;

    if (isUsing && this.cooldown <= 0) {
      this._fire(player, enemies);
    }

    if (this.firing) {
      this.animTime += dt * 9;
      if (this.animTime > Math.PI * 2) { this.firing = false; this.animTime = 0; }
    }
  }

  _fire(player, enemies) {
    this.firing   = true;
    this.cooldown = COOLDOWN;

    player.controls.getDirection(_fwd);
    _fwd.y = 0;
    _fwd.normalize();

    for (const e of enemies) {
      if (!e.alive) continue;
      _toEnemy.copy(e.position).sub(player.position);
      _toEnemy.y = 0;
      const dist = _toEnemy.length();
      if (dist > RANGE) continue;
      _toEnemy.normalize();
      if (_fwd.dot(_toEnemy) < CONE_COS) continue;

      // Hit!
      if (typeof e.knockback === 'function') e.knockback(player.position);
      else if (typeof e.scatter === 'function') e.scatter(player.position);
      else if (typeof e.rout === 'function')    e.rout(player.position);
    }
  }

  drawViewModel(ctx, w, h, bobY) {
    const swing = this.firing ? Math.sin(this.animTime) * 18 : 0;
    const bob   = bobY ?? 0;

    ctx.save();
    ctx.translate(w * 0.62 + swing, h * 0.55 + bob);
    ctx.rotate(-0.15 + (this.firing ? Math.sin(this.animTime) * 0.12 : 0));

    // Engine body
    ctx.fillStyle = '#FF5500';
    ctx.fillRect(0, 20, 90, 45);
    ctx.fillStyle = '#CC3300';
    ctx.fillRect(0, 20, 90, 8);     // top stripe
    ctx.fillStyle = '#222';
    ctx.fillRect(0, 55, 90, 12);    // bottom

    // Air tube
    ctx.fillStyle = '#777';
    ctx.fillRect(88, 30, 50, 22);
    ctx.fillStyle = '#999';
    ctx.fillRect(136, 26, 22, 30);  // nozzle
    ctx.fillStyle = '#555';
    ctx.fillRect(156, 24, 8, 34);   // tip

    // Handle
    ctx.fillStyle = '#333';
    ctx.fillRect(-12, 32, 14, 52);
    ctx.fillStyle = '#222';
    ctx.fillRect(-12, 62, 14, 22);  // grip

    // Branding
    ctx.fillStyle = '#FFD700';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('OZARK 3000', 8, 42);

    // Air blast particles
    if (this.firing) {
      const alpha = 0.8 * (1 - this.animTime / (Math.PI * 2));
      for (let i = 0; i < 8; i++) {
        const px = 165 + i * 18 + Math.random() * 8;
        const py = 28  + Math.sin(this.animTime * 2 + i) * 12;
        ctx.fillStyle = `rgba(200, 220, 255, ${alpha})`;
        ctx.fillRect(px, py, 8, 4);
      }
    }

    ctx.restore();
  }
}
