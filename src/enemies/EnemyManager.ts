import { Vector3, Scene } from 'three';
import { Enemy } from './Enemy';
import { CondoCultist } from './CondoCultist';
import { EBikeEnforcer } from './EBikeEnforcer';
import { VendorGhoul } from './VendorGhoul';
import type { CollisionWorld } from '../level/CollisionWorld';
import type { Player } from '../player/Player';

export class EnemyManager {
  private enemies: Enemy[] = [];
  private scene: Scene;
  private collisionWorld: CollisionWorld;

  constructor(scene: Scene, collisionWorld: CollisionWorld) {
    this.scene = scene;
    this.collisionWorld = collisionWorld;
  }

  spawnEnemy(type: string, position: Vector3): Enemy {
    let enemy: Enemy;
    switch (type) {
      case 'condo-cultist':
        enemy = new CondoCultist(position, this.collisionWorld);
        break;
      case 'e-bike-enforcer':
        enemy = new EBikeEnforcer(position, this.collisionWorld);
        break;
      case 'vendor-ghoul':
        enemy = new VendorGhoul(position, this.collisionWorld);
        break;
      default:
        throw new Error(`Unknown enemy type: ${type}`);
    }
    this.scene.add(enemy.mesh);
    this.enemies.push(enemy);
    return enemy;
  }

  update(dt: number, player: Player): void {
    const living = this.enemies.filter((e) => !e.isDead());
    for (const enemy of living) {
      enemy.update(dt, player.position, living, player);
    }

    const toRemove: Enemy[] = [];
    for (const enemy of this.enemies) {
      if (enemy.isDead()) {
        toRemove.push(enemy);
      }
    }
    for (const enemy of toRemove) {
      const idx = this.enemies.indexOf(enemy);
      if (idx !== -1) {
        this.enemies.splice(idx, 1);
      }
      enemy.destroy();
    }
  }

  getEnemies(): Enemy[] {
    return this.enemies;
  }

  clear(): void {
    for (const enemy of this.enemies) {
      enemy.destroy();
    }
    this.enemies.length = 0;
  }
}
