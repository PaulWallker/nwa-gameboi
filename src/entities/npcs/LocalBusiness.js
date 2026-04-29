import * as THREE from 'three';

function makeTex() {
  const c = document.createElement('canvas'); c.width = 48; c.height = 96;
  const ctx = c.getContext('2d');
  // Apron + flannel
  ctx.fillStyle = '#5C3A1E'; ctx.fillRect(14, 28, 20, 36); // body
  ctx.fillStyle = '#EEE';    ctx.fillRect(18, 32, 12, 28); // apron
  ctx.fillStyle = '#AA4422'; ctx.fillRect(14, 28, 20, 6);  // flannel shoulders
  // Head
  ctx.fillStyle = '#FFCC99'; ctx.fillRect(16, 12, 16, 18);
  ctx.fillStyle = '#553311'; ctx.fillRect(14, 8, 20, 8);   // hat brim (ballcap)
  ctx.fillStyle = '#882200'; ctx.fillRect(16, 4, 16, 8);   // hat crown
  // Mug / coffee
  ctx.fillStyle = '#7B4F2E'; ctx.fillRect(34, 36, 8, 10);
  ctx.strokeStyle = '#5A3820'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(40, 42, 4, 0, Math.PI); ctx.stroke(); // handle
  // Boots
  ctx.fillStyle = '#3B2512'; ctx.fillRect(14, 62, 10, 8); ctx.fillRect(26, 62, 10, 8);
  return new THREE.CanvasTexture(c);
}

let _tex = null;

export class LocalBusiness {
  type = 'LOCAL_BUSINESS';

  constructor(scene, position) {
    if (!_tex) _tex = makeTex();
    const mat = new THREE.SpriteMaterial({ map: _tex, alphaTest: 0.1 });
    this.sprite = new THREE.Sprite(mat);
    this.sprite.scale.set(0.9, 1.8, 1);
    this.sprite.position.copy(position);
    this.sprite.position.y = 0.9;
    scene.add(this.sprite);
  }

  update() { /* just stands there, appreciating the vibes */ }
  get position() { return this.sprite.position; }
  remove(scene)  { scene.remove(this.sprite); }
}
