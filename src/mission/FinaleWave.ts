import { Vector3 } from 'three';
import type { EnemyManager } from '../enemies/EnemyManager';
import type { Enemy } from '../enemies/Enemy';
import type { Vec3 } from '../types/game';

/**
 * FinaleWave spawns a final wave of enemies when triggered
 * and reports whether all finale enemies have been defeated.
 */
export class FinaleWave {
  private active = false;
  private spawned = false;
  private finaleSpawns: Vec3[];
  private enemyManager: EnemyManager;
  private finaleEnemies: Enemy[] = [];

  constructor(finaleSpawns: Vec3[], enemyManager: EnemyManager) {
    this.finaleSpawns = finaleSpawns;
    this.enemyManager = enemyManager;
  }

  trigger(): void {
    if (this.active) return;
    this.active = true;

    const types = [
      'condo-cultist',
      'condo-cultist',
      'condo-cultist',
      'condo-cultist',
      'vendor-ghoul',
      'vendor-ghoul',
    ];
    for (let i = 0; i < types.length; i++) {
      const spawn = this.finaleSpawns[i % this.finaleSpawns.length];
      const enemy = this.enemyManager.spawnEnemy(
        types[i],
        new Vector3(spawn.x, spawn.y, spawn.z),
      );
      this.finaleEnemies.push(enemy);
    }
    this.spawned = true;
  }

  isActive(): boolean {
    return this.active;
  }

  isComplete(): boolean {
    if (!this.active || !this.spawned) return false;
    return this.finaleEnemies.every((e) => e.isDead());
  }
}
