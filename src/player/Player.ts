import { Vector3 } from 'three';
import type { InputManager } from '../core/InputManager';
import type { CollisionWorld } from '../level/CollisionWorld';
import type { WeaponId } from '../types/game';

const MOVE_SPEED = 6.0;
const GRAVITY = 20.0;
const MOUSE_SENSITIVITY = 0.002;
const MAX_PITCH = (Math.PI / 2) * 0.944; // ~85 deg

/**
 * Player owns first-person movement, look, health, and ammo.
 * Rendering (Three.js camera) is handled by MissionState to keep decoupling.
 */
export class Player {
  position = new Vector3(0, 0, 0);
  yaw = 0;
  pitch = 0;
  health = 100;
  maxHealth = 100;

  private input: InputManager;
  private collisionWorld: CollisionWorld;
  private ammo = new Map<string, number>([
    ['pistolAmmo', 48],
    ['fuel', 100],
  ]);
  private verticalVelocity = 0;

  constructor(input: InputManager, collisionWorld: CollisionWorld) {
    this.input = input;
    this.collisionWorld = collisionWorld;
  }

  /** Replace the collision world (used when loading a new level). */
  setCollisionWorld(collisionWorld: CollisionWorld): void {
    this.collisionWorld = collisionWorld;
  }

  /** Get remaining ammo for a given weapon. */
  getAmmoForWeapon(weaponId: WeaponId): number {
    switch (weaponId) {
      case 'sixShooter':
        return this.ammo.get('pistolAmmo') ?? 0;
      case 'leafBlower':
        return this.ammo.get('fuel') ?? 0;
      case 'skillet':
        return Infinity;
    }
  }

  /** Try to consume ammo. Returns false if insufficient. */
  consumeAmmo(weaponId: WeaponId, amount: number): boolean {
    switch (weaponId) {
      case 'sixShooter': {
        const current = this.ammo.get('pistolAmmo') ?? 0;
        if (current < amount) return false;
        this.ammo.set('pistolAmmo', current - amount);
        return true;
      }
      case 'leafBlower': {
        const current = this.ammo.get('fuel') ?? 0;
        if (current < amount) return false;
        this.ammo.set('fuel', current - amount);
        return true;
      }
      case 'skillet':
        return true;
    }
  }

  /** Apply damage to the player. */
  takeDamage(amount: number): void {
    this.health -= amount;
    if (this.health < 0) this.health = 0;
  }

  /** Camera-space forward vector (includes pitch). */
  getForwardVector(): Vector3 {
    return new Vector3(
      -Math.sin(this.yaw) * Math.cos(this.pitch),
      -Math.sin(this.pitch),
      -Math.cos(this.yaw) * Math.cos(this.pitch),
    ).normalize();
  }

  /** Update look and movement for the current frame. */
  update(dt: number): void {
    this.handleLook();
    this.handleMovement(dt);
  }

  private handleLook(): void {
    const mouse = this.input.getMouseMovement();
    this.yaw -= mouse.x * MOUSE_SENSITIVITY;
    this.pitch -= mouse.y * MOUSE_SENSITIVITY;
    this.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, this.pitch));
  }

  private handleMovement(dt: number): void {
    let moveX = 0;
    let moveZ = 0;

    if (this.input.isActionDown('moveForward')) moveZ += 1;
    if (this.input.isActionDown('moveBackward')) moveZ -= 1;
    if (this.input.isActionDown('moveLeft')) moveX -= 1;
    if (this.input.isActionDown('moveRight')) moveX += 1;

    if (moveX !== 0 && moveZ !== 0) {
      const len = Math.sqrt(moveX * moveX + moveZ * moveZ);
      moveX /= len;
      moveZ /= len;
    }

    const forward = new Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    const velocity = new Vector3()
      .addScaledVector(forward, moveZ * MOVE_SPEED)
      .addScaledVector(right, moveX * MOVE_SPEED);

    this.verticalVelocity -= GRAVITY * dt;

    const oldY = this.position.y;
    const newPos = this.collisionWorld.sweepPlayer(
      { x: this.position.x, y: this.position.y, z: this.position.z },
      {
        x: velocity.x * dt,
        y: this.verticalVelocity * dt,
        z: velocity.z * dt,
      },
    );

    this.position.set(newPos.x, newPos.y, newPos.z);

    if (this.verticalVelocity < 0 && Math.abs(newPos.y - oldY) < 1e-6) {
      this.verticalVelocity = 0; // landed on something
    }
    if (this.position.y <= 0 && this.verticalVelocity <= 0) {
      this.verticalVelocity = 0;
      this.position.y = 0;
    }
  }
}
