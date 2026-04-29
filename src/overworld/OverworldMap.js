import { SaveState } from '../core/SaveState.js';
import { LEVELS } from './levels.js';

const TYPE_COLORS = {
  BIKEPATH:    '#44AAFF',
  DOWNTOWN:    '#FF8800',
  ARTDISTRICT: '#CC44FF',
  BOSSBLOCK:   '#FF2200',
};

const TYPE_ICONS = {
  BIKEPATH:    '🚴',
  DOWNTOWN:    '🏙',
  ARTDISTRICT: '🎨',
  BOSSBLOCK:   '💀',
};

export class OverworldMap {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx    = canvas.getContext('2d');
    this.nodes  = LEVELS;
    this.selectedIndex = 0;
    this.animT  = 0;
    this._resize();
    window.addEventListener('resize', () => this._resize());
  }

  _resize() {
    this.canvas.width  = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this._scaleX = window.innerWidth  / 800;
    this._scaleY = window.innerHeight / 600;
  }

  isUnlocked(node) {
    return node.unlockRequires.every(id => SaveState.isComplete(id));
  }

  selectedNode() { return this.nodes[this.selectedIndex]; }

  selectNext() {
    for (let i = 1; i <= this.nodes.length; i++) {
      const idx = (this.selectedIndex + i) % this.nodes.length;
      if (this.isUnlocked(this.nodes[idx])) { this.selectedIndex = idx; return; }
    }
  }

  selectPrev() {
    for (let i = 1; i <= this.nodes.length; i++) {
      const idx = (this.selectedIndex - i + this.nodes.length) % this.nodes.length;
      if (this.isUnlocked(this.nodes[idx])) { this.selectedIndex = idx; return; }
    }
  }

  /** Main draw entry point — called every frame from OverworldState */
  draw(dt = 0) {
    this.animT += dt;
    const { ctx } = this;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this._drawBackground();
    this._drawPaths();
    this._drawNodes();
    this._drawCursor();
    this._drawInfoPanel();
  }

  _sx(x) { return x * this._scaleX; }
  _sy(y) { return y * this._scaleY; }

  _drawBackground() {
    const { ctx } = this;
    const W = this.canvas.width, H = this.canvas.height;

    // Sky
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.55);
    sky.addColorStop(0, '#5BA4CF');
    sky.addColorStop(1, '#A8D8EA');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H * 0.6);

    // Ground
    const gnd = ctx.createLinearGradient(0, H * 0.55, 0, H);
    gnd.addColorStop(0, '#6BBF4E');
    gnd.addColorStop(1, '#4A8C2A');
    ctx.fillStyle = gnd;
    ctx.fillRect(0, H * 0.55, W, H * 0.45);

    // Ozark hills silhouette
    ctx.fillStyle = '#3D7A28';
    ctx.beginPath();
    ctx.moveTo(0, H * 0.58);
    const hills = [[0.05,0.42],[0.15,0.32],[0.25,0.45],[0.38,0.3],[0.5,0.38],[0.62,0.28],[0.75,0.4],[0.88,0.33],[1,0.42]];
    hills.forEach(([hx,hy]) => ctx.lineTo(W*hx, H*hy));
    ctx.lineTo(W, H * 0.6);
    ctx.lineTo(0, H * 0.6);
    ctx.closePath();
    ctx.fill();

    // Trees (scattered)
    ctx.fillStyle = '#2D6020';
    const treePositions = [[0.08,0.52],[0.22,0.55],[0.45,0.53],[0.65,0.56],[0.82,0.51],[0.92,0.54]];
    for (const [tx, ty] of treePositions) {
      this._drawTree(W * tx, H * ty, 18 * this._scaleX);
    }

    // Road connecting towns
    ctx.strokeStyle = '#888';
    ctx.lineWidth = 6 * this._scaleX;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(this._sx(80), this._sy(340));
    this.nodes.forEach(n => ctx.lineTo(this._sx(n.mapX), this._sy(n.mapY)));
    ctx.lineTo(this._sx(700), this._sy(330));
    ctx.stroke();

    // Road center line
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 1.5 * this._scaleX;
    ctx.setLineDash([10 * this._scaleX, 10 * this._scaleX]);
    ctx.beginPath();
    ctx.moveTo(this._sx(80), this._sy(340));
    this.nodes.forEach(n => ctx.lineTo(this._sx(n.mapX), this._sy(n.mapY)));
    ctx.lineTo(this._sx(700), this._sy(330));
    ctx.stroke();
    ctx.setLineDash([]);

    // Title watermark
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.font = `bold ${Math.round(14 * this._scaleX)}px 'Courier New', monospace`;
    ctx.textAlign = 'left';
    ctx.fillText('BACKROADS VIGILANTE', this._sx(20), this._sy(30));
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('BACKROADS VIGILANTE', this._sx(20) - 1, this._sy(30) - 1);

    ctx.font = `${Math.round(11 * this._scaleX)}px 'Courier New', monospace`;
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillText('← → / A D to move   ENTER to start', this._sx(20), this._sy(570));
  }

  _drawTree(x, y, r) {
    const { ctx } = this;
    ctx.fillStyle = '#1A4D10';
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.5);
    ctx.lineTo(x - r, y);
    ctx.lineTo(x + r, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2D6020';
    ctx.beginPath();
    ctx.moveTo(x, y - r * 2.2);
    ctx.lineTo(x - r * 0.7, y - r * 0.5);
    ctx.lineTo(x + r * 0.7, y - r * 0.5);
    ctx.closePath();
    ctx.fill();
  }

  _drawPaths() {
    const { ctx } = this;
    for (let i = 0; i < this.nodes.length - 1; i++) {
      const a = this.nodes[i];
      const b = this.nodes[i + 1];
      const unlocked = this.isUnlocked(b);

      ctx.save();
      ctx.strokeStyle = unlocked ? '#FFD700' : '#555';
      ctx.lineWidth   = unlocked ? 3 * this._scaleX : 2 * this._scaleX;
      if (!unlocked) ctx.setLineDash([6 * this._scaleX, 8 * this._scaleX]);

      ctx.beginPath();
      ctx.moveTo(this._sx(a.mapX), this._sy(a.mapY));
      ctx.lineTo(this._sx(b.mapX), this._sy(b.mapY));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  _drawNodes() {
    const { ctx } = this;
    const pulse = 1 + Math.sin(this.animT * 3) * 0.12;

    for (let i = 0; i < this.nodes.length; i++) {
      const node   = this.nodes[i];
      const locked = !this.isUnlocked(node);
      const done   = SaveState.isComplete(node.id);
      const sel    = i === this.selectedIndex;

      const nx = this._sx(node.mapX);
      const ny = this._sy(node.mapY);
      const r  = (sel ? 24 * pulse : 20) * this._scaleX;

      // Outer glow for selected
      if (sel && !locked) {
        ctx.save();
        ctx.shadowColor = TYPE_COLORS[node.type];
        ctx.shadowBlur  = 20;
        ctx.beginPath();
        ctx.arc(nx, ny, r + 4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fill();
        ctx.restore();
      }

      // Node circle
      ctx.beginPath();
      ctx.arc(nx, ny, r, 0, Math.PI * 2);
      ctx.fillStyle = locked ? '#333' : (done ? '#2a5a20' : '#1a1a2e');
      ctx.fill();
      ctx.strokeStyle = locked ? '#555' : TYPE_COLORS[node.type];
      ctx.lineWidth   = sel ? 3 * this._scaleX : 2 * this._scaleX;
      ctx.stroke();

      // Icon
      ctx.font      = `${Math.round(r * 0.9)}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha  = locked ? 0.35 : 1;
      ctx.fillText(locked ? '🔒' : TYPE_ICONS[node.type], nx, ny);
      ctx.globalAlpha = 1;

      // Checkmark for completed
      if (done) {
        ctx.fillStyle = '#44FF44';
        ctx.font      = `bold ${Math.round(10 * this._scaleX)}px 'Courier New'`;
        ctx.fillText('✓', nx + r * 0.7, ny - r * 0.7);
      }

      // Name label
      ctx.font      = `bold ${Math.round(11 * this._scaleX)}px 'Courier New', monospace`;
      ctx.fillStyle = locked ? '#555' : '#FFF';
      ctx.textBaseline = 'top';
      ctx.fillText(node.name, nx, ny + r + 6 * this._scaleX);
    }
  }

  _drawCursor() {
    const node = this.nodes[this.selectedIndex];
    if (!node) return;
    const { ctx } = this;
    const nx = this._sx(node.mapX);
    const ny = this._sy(node.mapY);
    const bounce = Math.sin(this.animT * 4) * 5 * this._scaleY;
    const r = 22 * this._scaleX;

    ctx.font = `${Math.round(r)}px serif`;
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('🤠', nx, ny - r - 4 + bounce);
  }

  _drawInfoPanel() {
    const node = this.nodes[this.selectedIndex];
    if (!node) return;
    const { ctx } = this;
    const W = this.canvas.width;
    const locked = !this.isUnlocked(node);

    const px = this._sx(20), py = this._sy(420);
    const pw = this._sx(260), ph = this._sy(150);

    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.strokeStyle = locked ? '#555' : TYPE_COLORS[node.type];
    ctx.lineWidth = 2 * this._scaleX;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 6);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = locked ? '#888' : TYPE_COLORS[node.type];
    ctx.font = `bold ${Math.round(13 * this._scaleX)}px 'Courier New', monospace`;
    ctx.textBaseline = 'top';
    ctx.fillText(node.name.toUpperCase(), px + 12, py + 10);

    ctx.fillStyle = '#AAA';
    ctx.font = `${Math.round(10 * this._scaleX)}px 'Courier New', monospace`;
    const lines = node.subtitle.split('\n');
    lines.forEach((l, i) => ctx.fillText(l, px + 12, py + 30 + i * 16 * this._scaleY));

    if (locked) {
      ctx.fillStyle = '#666';
      ctx.fillText('[ COMPLETE PREVIOUS MISSION ]', px + 12, py + ph - 24);
    } else {
      ctx.fillStyle = '#FFD700';
      ctx.fillText('[ PRESS ENTER TO START ]', px + 12, py + ph - 24);
    }
  }
}
