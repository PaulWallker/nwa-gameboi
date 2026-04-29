import * as THREE from 'three';
import { randRange } from '../utils/math.js';

// Canvas-generated textures — no external image files needed
function makeTexture(drawFn, w = 128, h = 256) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function drawBrickWall(ctx, w, h, baseColor, mortarColor) {
  ctx.fillStyle = mortarColor;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = baseColor;
  const bh = 14, bw = 28, gap = 2;
  for (let row = 0; row * (bh + gap) < h; row++) {
    const offset = row % 2 === 0 ? 0 : (bw + gap) / 2;
    for (let col = -1; col * (bw + gap) < w + bw; col++) {
      const x = col * (bw + gap) + offset;
      const y = row * (bh + gap);
      // Slight color variation per brick
      const v = (Math.random() - 0.5) * 20;
      ctx.fillStyle = shiftColor(baseColor, v);
      ctx.fillRect(x + 1, y + 1, bw - 1, bh - 1);
    }
  }
}

function shiftColor(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp8((n >> 16) + amt);
  const g = clamp8((n >> 8 & 0xFF) + amt);
  const b = clamp8((n & 0xFF) + amt);
  return `rgb(${r},${g},${b})`;
}

function clamp8(v) { return Math.max(0, Math.min(255, Math.round(v))); }

function drawWindows(ctx, w, h, winColor, rows, cols) {
  const ww = Math.floor(w / cols) - 6;
  const wh = Math.floor(h / rows) - 10;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = Math.floor(c * (w / cols) + 3);
      const y = Math.floor(r * (h / rows) + 5);
      ctx.fillStyle = winColor;
      ctx.fillRect(x, y, ww, wh);
      // window frame
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, ww, wh);
      // glare
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(x + 2, y + 2, ww / 2 - 2, wh / 2 - 2);
    }
  }
}

// Pre-build texture variants
const TEXTURES = {
  LOCAL_DINER: makeTexture((ctx, w, h) => {
    drawBrickWall(ctx, w, h, '#B05A2F', '#7A3A1A');
    drawWindows(ctx, w, h * 0.75, '#FFE88A', 2, 2);
    // Sign
    ctx.fillStyle = '#CC2200';
    ctx.fillRect(4, h - 52, w - 8, 44);
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText("BIG LOUIE'S", w / 2, h - 30);
    ctx.font = '11px monospace';
    ctx.fillText('EATS & DRINKS', w / 2, h - 14);
  }),

  VINTAGE_SHOP: makeTexture((ctx, w, h) => {
    drawBrickWall(ctx, w, h, '#8C7B6B', '#5A4A3A');
    drawWindows(ctx, w, h * 0.65, '#B8D4C8', 2, 2);
    ctx.fillStyle = '#2A4A3A';
    ctx.fillRect(0, h - 50, w, 50);
    ctx.fillStyle = '#D4AF37';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ARKANSAS ANTIQUES', w / 2, h - 30);
    ctx.font = '10px monospace';
    ctx.fillStyle = '#AAA';
    ctx.fillText('EST. 1987', w / 2, h - 14);
  }),

  GALLERY: makeTexture((ctx, w, h) => {
    // Clean white gallery
    ctx.fillStyle = '#E8E0D8';
    ctx.fillRect(0, 0, w, h);
    // Black framed windows/art displays
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = '#111';
      ctx.fillRect(8 + i * 58, 20, 54, 70);
      // "artwork" inside
      const colors = ['#E74C3C', '#3498DB', '#F39C12'];
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(14 + i * 58, 26, 42, 58);
    }
    ctx.fillStyle = '#111';
    ctx.fillRect(0, h - 40, w, 40);
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LOCAL GALLERY', w / 2, h - 22);
    ctx.font = '9px sans-serif';
    ctx.fillText('community art space', w / 2, h - 8);
  }),

  BAR: makeTexture((ctx, w, h) => {
    drawBrickWall(ctx, w, h, '#4A3520', '#2A1A08');
    // Neon-ish sign
    ctx.fillStyle = '#1A0A00';
    ctx.fillRect(0, h * 0.6, w, h * 0.4);
    ctx.fillStyle = '#FF4400';
    ctx.shadowColor = '#FF4400';
    ctx.shadowBlur  = 8;
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText("RAZORBACK'S", w / 2, h - 34);
    ctx.font = '11px monospace';
    ctx.fillText('BAR & GRILL', w / 2, h - 16);
    ctx.shadowBlur = 0;
    // Door
    ctx.fillStyle = '#2A1A08';
    ctx.fillRect(w / 2 - 14, h - 80, 28, 60);
    ctx.strokeStyle = '#664422';
    ctx.lineWidth = 2;
    ctx.strokeRect(w / 2 - 14, h - 80, 28, 60);
  }),

  CHAIN_STORE: makeTexture((ctx, w, h) => {
    // Soulless corporate glass
    ctx.fillStyle = '#D0D8E0';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#A8C8E8';
    ctx.fillRect(4, 4, w - 8, h * 0.7);
    // Grid of glass
    ctx.strokeStyle = '#8AA8C0';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) ctx.strokeRect(4, 4 + (h * 0.7 / 4) * i, w - 8, 0);
    for (let i = 1; i < 3; i++) ctx.strokeRect(4 + (w / 3) * i, 4, 0, h * 0.7);
    // Corporate sign
    ctx.fillStyle = '#1A3A6A';
    ctx.fillRect(0, h * 0.7, w, h * 0.3);
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ARTISAN COLD BREW', w / 2, h * 0.7 + 22);
    ctx.font = '9px sans-serif';
    ctx.fillStyle = '#AAC';
    ctx.fillText('& CO-WORKING SPACE', w / 2, h * 0.7 + 38);
  }),

  VACANT_LOT: makeTexture((ctx, w, h) => {
    // Chain-link texture and weeds
    ctx.fillStyle = '#7A8A5A';
    ctx.fillRect(0, 0, w, h);
    // Chain-link lines
    ctx.strokeStyle = '#AAB888';
    ctx.lineWidth = 1;
    for (let i = 0; i < h; i += 12) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(w, i + 12);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i + 12);
      ctx.lineTo(w, i);
      ctx.stroke();
    }
    // "COMING SOON" sign
    ctx.fillStyle = '#EEE';
    ctx.fillRect(w / 2 - 48, h / 2 - 24, 96, 48);
    ctx.fillStyle = '#CC2200';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('COMING SOON', w / 2, h / 2 - 4);
    ctx.fillStyle = '#333';
    ctx.font = '9px monospace';
    ctx.fillText('LUXURY CONDOS', w / 2, h / 2 + 12);
  }),

  CONDO: makeTexture((ctx, w, h) => {
    ctx.fillStyle = '#C8C0B0';
    ctx.fillRect(0, 0, w, h);
    drawWindows(ctx, w, h * 0.85, '#88BBDD', 4, 3);
    ctx.fillStyle = '#888';
    ctx.fillRect(0, h - 35, w, 35);
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE BENTONVILLE', w / 2, h - 20);
    ctx.font = '9px sans-serif';
    ctx.fillText('RESIDENCES from $850K', w / 2, h - 6);
  }),
};

const BUILDING_POOL = [
  'LOCAL_DINER', 'VINTAGE_SHOP', 'GALLERY', 'BAR',
  'CHAIN_STORE', 'CHAIN_STORE', 'VACANT_LOT', 'CONDO',
];

export const BuildingFactory = {
  pool: BUILDING_POOL,

  create(type, rng) {
    const tex    = TEXTURES[type] ?? TEXTURES.CHAIN_STORE;
    const height = type === 'CONDO' ? randRange(rng, 12, 18)
                 : type === 'CHAIN_STORE' ? randRange(rng, 6, 9)
                 : randRange(rng, 5, 9);
    const width  = 8;
    const depth  = 6;

    const geo = new THREE.BoxGeometry(width, height, depth);
    const mat = new THREE.MeshLambertMaterial({ map: tex });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = height / 2;

    // Flat roof detail
    const roofGeo = new THREE.BoxGeometry(width + 0.2, 0.3, depth + 0.2);
    const roofMat = new THREE.MeshLambertMaterial({ color: 0x333333 });
    const roof    = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = height / 2 + 0.15;

    const group = new THREE.Group();
    group.add(mesh, roof);
    group.userData.buildingType = type;
    group.userData.tagged       = false;
    return group;
  }
};
