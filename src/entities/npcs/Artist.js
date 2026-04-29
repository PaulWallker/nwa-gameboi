import * as THREE from 'three';

function makeTex() {
  const c = document.createElement('canvas'); c.width = 48; c.height = 96;
  const ctx = c.getContext('2d');
  // Paint-splattered overalls
  ctx.fillStyle = '#2255AA'; ctx.fillRect(12, 28, 24, 38);
  // Splash marks
  ['#FF4422','#FFEE11','#33FF44'].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(14 + i * 9, 38 + i * 6, 3, 0, Math.PI * 2);
    ctx.fill();
  });
  // Head + beret
  ctx.fillStyle = '#FFCC88'; ctx.fillRect(16, 12, 16, 18);
  ctx.fillStyle = '#CC2244';
  ctx.beginPath(); ctx.ellipse(24, 10, 12, 7, -0.3, 0, Math.PI * 2); ctx.fill();
  // Paintbrush
  ctx.fillStyle = '#8B6914'; ctx.fillRect(34, 24, 4, 22);
  ctx.fillStyle = '#FF6600'; ctx.fillRect(34, 24, 4, 6);
  // Canvas/easel hint
  ctx.fillStyle = '#EEE'; ctx.fillRect(2, 30, 10, 14);
  ctx.strokeStyle = '#888'; ctx.lineWidth = 1; ctx.strokeRect(2, 30, 10, 14);
  // Shoes
  ctx.fillStyle = '#333'; ctx.fillRect(12, 64, 10, 6); ctx.fillRect(26, 64, 10, 6);
  return new THREE.CanvasTexture(c);
}

let _tex = null;

export class Artist {
  type        = 'ARTIST';
  threatened  = false;

  constructor(scene, position) {
    if (!_tex) _tex = makeTex();
    const mat = new THREE.SpriteMaterial({ map: _tex, alphaTest: 0.1 });
    this.sprite = new THREE.Sprite(mat);
    this.sprite.scale.set(0.9, 1.8, 1);
    this.sprite.position.copy(position);
    this.sprite.position.y = 0.9;
    scene.add(this.sprite);
  }

  update() {}
  get position() { return this.sprite.position; }
  remove(scene)  { scene.remove(this.sprite); }
}
