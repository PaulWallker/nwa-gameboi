const MAP_W = 110, MAP_H = 110;
const STREET_LEN = 90;
const SCALE = MAP_H / STREET_LEN;

// Colors
const COL_ROAD     = '#555';
const COL_SIDEWALK = '#888';
const COL_BIKE     = '#B85A00';
const COL_BUILDING = '#334';
const COL_PLAYER   = '#FFD700';
const COL_ENEMY    = '#FF3333';
const COL_NPC      = '#44FF44';

export class Minimap {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx    = canvas.getContext('2d');
    canvas.width  = MAP_W;
    canvas.height = MAP_H;
    this.colliders = [];
  }

  setColliders(colliders) {
    this.colliders = colliders;
  }

  draw(playerPos, enemies = [], npcs = []) {
    const { ctx } = this;
    ctx.clearRect(0, 0, MAP_W, MAP_H);

    // Background
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, MAP_W, MAP_H);

    // Draw street lanes (simplified)
    const road    = { minX: -3.5,  maxX: 3.5  };
    const bikeL   = { minX: -5.5,  maxX: -3.5 };
    const bikeR   = { minX:  3.5,  maxX:  5.5 };
    const swalkL  = { minX: -7.5,  maxX: -5.5 };
    const swalkR  = { minX:  5.5,  maxX:  7.5 };

    this._drawBand(ctx, road,   COL_ROAD);
    this._drawBand(ctx, bikeL,  COL_BIKE);
    this._drawBand(ctx, bikeR,  COL_BIKE);
    this._drawBand(ctx, swalkL, COL_SIDEWALK);
    this._drawBand(ctx, swalkR, COL_SIDEWALK);

    // Buildings from colliders
    for (const c of this.colliders) {
      if (c.minX < -7.4 || c.minX > 7.4) continue; // skip boundary walls
      ctx.fillStyle = COL_BUILDING;
      ctx.fillRect(
        this._tx(c.minX), this._tz(c.minZ),
        this._tdx(c.maxX - c.minX), this._tdz(c.maxZ - c.minZ)
      );
    }

    // NPCs
    for (const npc of npcs) {
      this._dot(ctx, npc.position, COL_NPC, 2);
    }

    // Enemies
    for (const e of enemies) {
      if (e.doneExiting) continue;
      this._dot(ctx, e.position, e.alive ? COL_ENEMY : '#FF9966', 2.5);
    }

    // Player
    if (playerPos) {
      this._dot(ctx, playerPos, COL_PLAYER, 3);
    }

    // Border
    ctx.strokeStyle = '#555';
    ctx.lineWidth   = 1;
    ctx.strokeRect(0, 0, MAP_W, MAP_H);
  }

  // World X → minimap X (centered, -14..14 → 0..MAP_W)
  _tx(wx)  { return (wx + 14) / 28 * MAP_W; }
  // World Z → minimap Y
  _tz(wz)  { return (wz / STREET_LEN) * MAP_H; }
  _tdx(dx) { return (dx / 28) * MAP_W; }
  _tdz(dz) { return (dz / STREET_LEN) * MAP_H; }

  _drawBand(ctx, band, color) {
    ctx.fillStyle = color;
    ctx.fillRect(this._tx(band.minX), 0, this._tdx(band.maxX - band.minX), MAP_H);
  }

  _dot(ctx, pos, color, r) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(this._tx(pos.x), this._tz(pos.z), r, 0, Math.PI * 2);
    ctx.fill();
  }
}
