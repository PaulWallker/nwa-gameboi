import { Vector3, Group, Mesh, MeshBasicMaterial } from 'three';
import type { CollisionWorld } from '../level/CollisionWorld';
import type { Player } from '../player/Player';

export type EnemyState = 'idle' | 'detect' | 'chase' | 'attack' | 'pain' | 'death';

export interface EnemyStats {
  type: string;
  maxHealth: number;
  speed: number;
  detectionRange: number;
  attackRange: number;
  attackCooldown: number;
  weakness: string;
}

export interface Buff {
  multiplier: number;
  timer: number;
}

export abstract class Enemy {
  position: Vector3;
  health: number;
  maxHealth: number;
  state: EnemyState;
  mesh: Group;
  stats: EnemyStats;
  stateTimer: number;
  previousState: EnemyState | null;
  currentAttackCooldown: number;
  protected deathTimer: number;
  protected isDeadFlag: boolean;
  protected collisionWorld: CollisionWorld;
  protected activeBuffs: Map<string, Buff>;
  protected deathDuration = 1.0;
  private flashTimer = 0;
  private originalColors = new Map<Mesh, number>();

  constructor(stats: EnemyStats, position: Vector3, collisionWorld: CollisionWorld) {
    this.stats = stats;
    this.position = position.clone();
    this.health = stats.maxHealth;
    this.maxHealth = stats.maxHealth;
    this.state = 'idle';
    this.stateTimer = 0;
    this.previousState = null;
    this.currentAttackCooldown = 0;
    this.deathTimer = 1.0;
    this.isDeadFlag = false;
    this.collisionWorld = collisionWorld;
    this.activeBuffs = new Map();
    this.mesh = this.createMesh();
    this.mesh.position.copy(this.position);
  }

  abstract update(dt: number, playerPos: Vector3, allEnemies: Enemy[], player: Player): void;

  takeDamage(amount: number, knockbackDir: Vector3): void {
    if (this.state === 'death' || this.isDeadFlag) return;
    this.health -= amount;
    if (this.health <= 0) {
      this.health = 0;
      this.state = 'death';
      this.deathTimer = this.deathDuration;
    } else {
      this.previousState = this.state;
      this.state = 'pain';
      this.stateTimer = 0.2;
      this.position.addScaledVector(knockbackDir, 0.5);
    }
  }

  /** Flash the enemy mesh white for a brief moment. */
  flashWhite(): void {
    this.mesh.traverse((child) => {
      if (child instanceof Mesh && child.material instanceof MeshBasicMaterial) {
        if (!this.originalColors.has(child)) {
          this.originalColors.set(child, child.material.color.getHex());
        }
        child.material.color.set(0xffffff);
      }
    });
    this.flashTimer = 0.1;
  }

  private updateFlash(dt: number): void {
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0) {
        this.mesh.traverse((child) => {
          if (child instanceof Mesh && child.material instanceof MeshBasicMaterial) {
            const original = this.originalColors.get(child);
            if (original !== undefined) {
              child.material.color.setHex(original);
            }
          }
        });
      }
    }
  }

  isDead(): boolean {
    return this.isDeadFlag;
  }

  /** Distance to player on the XZ plane. */
  distanceToPlayer(playerPos: Vector3): number {
    const dx = playerPos.x - this.position.x;
    const dz = playerPos.z - this.position.z;
    return Math.sqrt(dx * dx + dz * dz);
  }

  /** Rotate mesh to face the player (yaw only). */
  lookAtPlayer(playerPos: Vector3): void {
    const dx = playerPos.x - this.position.x;
    const dz = playerPos.z - this.position.z;
    this.mesh.rotation.y = Math.atan2(dx, dz);
  }

  /** Speed multiplied by active buffs. */
  getEffectiveSpeed(): number {
    let speed = this.stats.speed;
    for (const buff of this.activeBuffs.values()) {
      speed *= buff.multiplier;
    }
    return speed;
  }

  /** Apply a timed buff (e.g. speed boost). */
  applyBuff(key: string, multiplier: number, duration: number): void {
    this.activeBuffs.set(key, { multiplier, timer: duration });
  }

  protected moveWithCollision(delta: Vector3): void {
    const from = { x: this.position.x, y: 0, z: this.position.z };
    const d = { x: delta.x, y: 0, z: delta.z };
    const to = this.collisionWorld.sweepPlayer(from, d);
    this.position.set(to.x, this.position.y, to.z);
  }

  /** Shared state-machine step. Subclasses should call this in their update(). */
  protected stepStateMachine(dt: number, playerPos: Vector3, allEnemies: Enemy[], player: Player): void {
    this.updateFlash(dt);

    // Tick buffs
    for (const [key, buff] of this.activeBuffs) {
      buff.timer -= dt;
      if (buff.timer <= 0) {
        this.activeBuffs.delete(key);
      }
    }

    // Tick attack cooldown
    if (this.currentAttackCooldown > 0) {
      this.currentAttackCooldown -= dt;
    }

    // Separation steering
    this.applySeparation(allEnemies);

    switch (this.state) {
      case 'idle': {
        if (this.distanceToPlayer(playerPos) <= this.stats.detectionRange) {
          this.transitionTo('detect', 0.3);
        }
        this.onIdle(dt, playerPos);
        break;
      }
      case 'detect': {
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.transitionTo('chase', 3);
        }
        this.onDetect(dt, playerPos);
        break;
      }
      case 'chase': {
        if (this.distanceToPlayer(playerPos) <= this.stats.attackRange) {
          this.transitionTo('attack', this.stats.attackCooldown);
          this.currentAttackCooldown = this.stats.attackCooldown;
        } else if (this.distanceToPlayer(playerPos) > this.stats.detectionRange) {
          this.stateTimer -= dt;
          if (this.stateTimer <= 0) {
            this.transitionTo('idle', 0);
          }
        } else {
          // Reset chase timeout while player is within detection range
          this.stateTimer = 3;
        }
        this.onChase(dt, playerPos);
        break;
      }
      case 'attack': {
        if (this.currentAttackCooldown <= 0) {
          this.performAttack(playerPos, allEnemies, player);
          if (this.distanceToPlayer(playerPos) <= this.stats.attackRange) {
            this.currentAttackCooldown = this.stats.attackCooldown;
          } else {
            this.transitionTo('chase', 3);
          }
        }
        this.onAttack(dt, playerPos);
        break;
      }
      case 'pain': {
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          if (this.previousState && this.previousState !== 'pain' && this.previousState !== 'death') {
            if (this.previousState === 'attack') {
              // Resume as chase to avoid instant re-attack without cooldown
              this.transitionTo('chase', 3);
            } else {
              this.transitionTo(this.previousState, this.previousState === 'chase' ? 3 : 0);
            }
          } else {
            this.transitionTo('chase', 3);
          }
        }
        this.onPain(dt, playerPos);
        break;
      }
      case 'death': {
        this.deathTimer -= dt;
        if (this.deathTimer <= 0) {
          this.isDeadFlag = true;
        }
        this.onDeath(dt, playerPos);
        break;
      }
    }

    // Ground clamp (skip during death so ballistic arcs aren't flattened)
    if (this.state !== 'death') {
      this.position.y = 0;
    }
    this.mesh.position.copy(this.position);
  }

  protected transitionTo(newState: EnemyState, timer: number): void {
    if (this.state !== 'pain' && this.state !== 'death') {
      this.previousState = this.state;
    }
    this.state = newState;
    this.stateTimer = timer;
  }

  protected applySeparation(allEnemies: Enemy[]): void {
    if (this.state === 'death') return;
    const push = new Vector3();
    for (const other of allEnemies) {
      if (other === this || other.state === 'death') continue;
      const dx = this.position.x - other.position.x;
      const dz = this.position.z - other.position.z;
      const distSq = dx * dx + dz * dz;
      if (distSq < 1.0 && distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const force = (1.0 - dist) * 2.0;
        push.x += (dx / dist) * force * 0.5;
        push.z += (dz / dist) * force * 0.5;
      }
    }
    this.moveWithCollision(push);
  }

  /** Subclass hooks — called by the shared state machine. */
  protected abstract onIdle(dt: number, playerPos: Vector3): void;
  protected abstract onDetect(dt: number, playerPos: Vector3): void;
  protected abstract onChase(dt: number, playerPos: Vector3): void;
  protected abstract onAttack(dt: number, playerPos: Vector3): void;
  protected abstract onPain(dt: number, playerPos: Vector3): void;
  protected abstract onDeath(dt: number, playerPos: Vector3): void;
  protected abstract performAttack(playerPos: Vector3, allEnemies: Enemy[], player: Player): void;
  protected abstract createMesh(): Group;

  /** Dispose geometries and materials and remove from scene. */
  destroy(): void {
    this.mesh.traverse((child) => {
      if (child instanceof Mesh) {
        child.geometry.dispose();
        const mat = child.material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose());
        } else {
          mat.dispose();
        }
      }
    });
    this.mesh.removeFromParent();
  }
}
