import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { resolveAABB } from '../utils/math.js';

const EYE_HEIGHT = 1.75;
const SPEED      = 8;
const BOB_FREQ   = 10;
const BOB_AMP    = 0.055;

export class Player {
  health  = 100;
  score   = 0;
  bobTime = 0;

  #_dir    = new THREE.Vector3();
  #_right  = new THREE.Vector3();
  #_vel    = new THREE.Vector3();
  #_newPos = new THREE.Vector3();
  #_up     = new THREE.Vector3(0, 1, 0);

  constructor(camera, input, colliders) {
    this.camera    = camera;
    this.input     = input;
    this.colliders = colliders;

    this.controls = new PointerLockControls(camera, document.body);

    camera.position.set(0, EYE_HEIGHT, 4);
    camera.fov = 75;
    camera.updateProjectionMatrix();

    // Show/hide click-to-play prompt
    const msg = document.getElementById('pointer-lock-msg');
    document.addEventListener('pointerlockchange', () => {
      msg.style.display = this.controls.isLocked ? 'none' : 'block';
    });

    document.getElementById('game-canvas').addEventListener('click', () => {
      if (!this.controls.isLocked) this.controls.lock();
    });
  }

  get position()  { return this.camera.position; }
  get isLocked()  { return this.controls.isLocked; }

  update(dt) {
    if (!this.controls.isLocked) return;

    // Build movement direction from camera look
    this.controls.getDirection(this.#_dir);
    this.#_dir.y = 0;
    this.#_dir.normalize();
    this.#_right.crossVectors(this.#_dir, this.#_up).normalize();

    this.#_vel.set(0, 0, 0);
    const { input } = this;

    if (input.pressed('KeyW') || input.pressed('ArrowUp'))    this.#_vel.addScaledVector(this.#_dir,   SPEED);
    if (input.pressed('KeyS') || input.pressed('ArrowDown'))  this.#_vel.addScaledVector(this.#_dir,  -SPEED);
    if (input.pressed('KeyA') || input.pressed('ArrowLeft'))  this.#_vel.addScaledVector(this.#_right,-SPEED);
    if (input.pressed('KeyD') || input.pressed('ArrowRight')) this.#_vel.addScaledVector(this.#_right, SPEED);

    const moving = this.#_vel.lengthSq() > 0;
    if (moving) this.bobTime += dt * BOB_FREQ;

    this.#_newPos.copy(this.camera.position).addScaledVector(this.#_vel, dt);
    this.#_newPos.y = EYE_HEIGHT + (moving ? Math.sin(this.bobTime) * BOB_AMP : 0);

    // Collide with AABB list
    for (const c of this.colliders) {
      resolveAABB(this.#_newPos, c, 0.45);
    }

    this.camera.position.copy(this.#_newPos);
  }

  takeDamage(amount) {
    this.health = Math.max(0, this.health - amount);
    return this.health;
  }

  addScore(pts) {
    this.score += pts;
    return this.score;
  }

  dispose() {
    this.controls.dispose();
  }
}
