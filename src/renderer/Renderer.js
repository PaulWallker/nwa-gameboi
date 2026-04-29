import * as THREE from 'three';

const PIXEL_W = 320;
const PIXEL_H = 200;

export class Renderer {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = false;

    // Low-res target — DOOM pixel aesthetic
    this.pixelTarget = new THREE.WebGLRenderTarget(PIXEL_W, PIXEL_H, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      format: THREE.RGBAFormat,
    });

    // Fullscreen quad that blits the low-res target to screen
    const geo = new THREE.PlaneGeometry(2, 2);
    const mat = new THREE.MeshBasicMaterial({ map: this.pixelTarget.texture });
    this.quad = new THREE.Mesh(geo, mat);
    this.quadScene = new THREE.Scene();
    this.quadCam   = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quadScene.add(this.quad);

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h);
    // Keep pixel aspect ratio correct for the 3D camera — caller handles this
    this._aspect = w / h;
  }

  get aspect() { return this._aspect; }

  /** Render 3D scene through pixel pass (retro look) */
  render3D(scene, camera) {
    this.renderer.setRenderTarget(this.pixelTarget);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.quadScene, this.quadCam);
  }

  /** Direct full-res render (used for UI scenes if needed) */
  renderDirect(scene, camera) {
    this.renderer.setRenderTarget(null);
    this.renderer.render(scene, camera);
  }

  get domElement() { return this.renderer.domElement; }

  dispose() {
    this.pixelTarget.dispose();
    this.renderer.dispose();
  }
}
