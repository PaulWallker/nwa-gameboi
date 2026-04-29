import { bus } from '../../core/EventBus.js';

const COOLDOWN = 0.5;

export class SprayCan {
  name     = 'SPRAY CAN';
  cooldown = 0;
  animTime = 0;
  firing   = false;

  update(dt, isUsing, player) {
    if (this.cooldown > 0) this.cooldown -= dt;

    if (isUsing && this.cooldown <= 0) {
      this.cooldown = COOLDOWN;
      this.firing   = true;
      this.animTime = 0;
      bus.emit('weapon-spray', { position: player.position.clone() });
    }

    if (this.firing) {
      this.animTime += dt * 8;
      if (this.animTime > Math.PI) { this.firing = false; this.animTime = 0; }
    }
  }

  drawViewModel(ctx, w, h, bobY) {
    const bob = bobY ?? 0;
    ctx.save();
    ctx.translate(w * 0.72, h * 0.5 + bob);
    ctx.rotate(this.firing ? -0.3 - Math.sin(this.animTime) * 0.2 : -0.1);

    const colors = ['#FF2200','#22AA00','#0044FF','#FFCC00'];
    const col = colors[Math.floor(Date.now() / 800) % colors.length];

    // Can body
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.roundRect(15, 0, 36, 80, 8); ctx.fill();
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('RESIST', 33, 30);
    ctx.font = '7px monospace';
    ctx.fillText('GENTRIFY', 33, 43);

    // Cap
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.roundRect(20, -10, 26, 12, 4); ctx.fill();

    // Nozzle
    ctx.fillStyle = '#DDD';
    ctx.fillRect(29, -14, 8, 6);

    // Spray
    if (this.firing) {
      const t = this.animTime / Math.PI;
      for (let i = 0; i < 12; i++) {
        const angle = -1.2 + (i / 11) * 2.4;
        const len   = (40 + Math.random() * 20) * t;
        ctx.fillStyle = `hsla(${30 + i * 12}, 90%, 60%, ${0.7 * (1 - t)})`;
        ctx.fillRect(
          33 + Math.cos(angle - Math.PI / 2) * len - 2,
          -14 + Math.sin(angle - Math.PI / 2) * len - 2,
          5, 5
        );
      }
    }

    ctx.restore();
  }
}
