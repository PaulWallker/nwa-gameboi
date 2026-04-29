import * as THREE from 'three';
import { bus } from '../../core/EventBus.js';

const RANGE    = 10;
const COOLDOWN = 2;

export class Noisemaker {
  name     = 'AIR HORN';
  cooldown = 0;
  animTime = 0;
  firing   = false;

  update(dt, isUsing, player, enemies) {
    if (this.cooldown > 0) this.cooldown -= dt;

    if (isUsing && this.cooldown <= 0) {
      this.cooldown = COOLDOWN;
      this.firing   = true;
      this.animTime = 0;

      // Scatter all socialites in range
      for (const e of enemies) {
        if (!e.alive) continue;
        const dist = e.position.distanceTo(player.position);
        if (dist < RANGE) {
          if (typeof e.scatter === 'function') e.scatter();
        }
      }
      bus.emit('weapon-honk');
    }

    if (this.firing) {
      this.animTime += dt * 7;
      if (this.animTime > Math.PI * 1.5) { this.firing = false; this.animTime = 0; }
    }
  }

  drawViewModel(ctx, w, h, bobY) {
    const bob = bobY ?? 0;
    const recoil = this.firing ? Math.sin(this.animTime * 2) * 10 : 0;

    ctx.save();
    ctx.translate(w * 0.68 + recoil, h * 0.52 + bob);

    // Can body
    ctx.fillStyle = '#FFCC00';
    ctx.fillRect(20, 20, 28, 60);
    ctx.fillStyle = '#FF8800';
    ctx.fillRect(20, 20, 28, 10);

    // Horn cone
    ctx.fillStyle = '#CCC';
    ctx.beginPath();
    ctx.moveTo(46, 24); ctx.lineTo(46, 56); ctx.lineTo(100, 68); ctx.lineTo(100, 12); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#999';
    ctx.beginPath();
    ctx.ellipse(100, 40, 5, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Branding
    ctx.fillStyle = '#AA3300';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('HONK', 25, 35);
    ctx.font = '7px monospace';
    ctx.fillText('THE RICH', 22, 48);
    ctx.fillText('AWAY', 28, 60);

    // Button
    ctx.fillStyle = this.cooldown > 0 ? '#555' : '#FF2200';
    ctx.beginPath(); ctx.arc(34, 88, 8, 0, Math.PI * 2); ctx.fill();

    // Sound waves when firing
    if (this.firing) {
      const t = Math.min(this.animTime / (Math.PI * 1.5), 1);
      for (let i = 1; i <= 3; i++) {
        ctx.strokeStyle = `rgba(255, 200, 0, ${0.8 - (i - 1) * 0.25 - t * 0.4})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(100, 40, 20 + i * 25 * t, -0.8, 0.8);
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}
