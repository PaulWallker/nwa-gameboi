import { Vector3, PerspectiveCamera } from 'three';
import type { Player } from '../player/Player';
import type { EnemyManager } from '../enemies/EnemyManager';
import type { CollisionWorld } from '../level/CollisionWorld';
import type { WeaponId } from '../types/game';
import { WEAPON_STATS } from '../weapons/WeaponViewmodel';
import type { GoreSystem } from './GoreSystem';
import type { HUD } from '../ui/HUD';
import type { ObjectiveTracker } from '../mission/Objectives';
import type { ScoreSystem } from '../mission/ScoreSystem';
import type { Enemy } from '../enemies/Enemy';
import type { AudioManager } from '../audio/AudioManager';

export interface FireResult {
  hitPoint?: Vector3;
}

/**
 * CombatSystem handles weapon firing, raycast / cone damage,
 * and delegates visual feedback to GoreSystem and HUD.
 */
export class CombatSystem {
  private player: Player;
  private camera: PerspectiveCamera;
  private collisionWorld: CollisionWorld;
  private enemyManager: EnemyManager;
  private goreSystem: GoreSystem;
  private hud: HUD;
  private objectiveTracker: ObjectiveTracker;
  private scoreSystem: ScoreSystem;
  private audio: AudioManager;

  constructor(
    player: Player,
    camera: PerspectiveCamera,
    collisionWorld: CollisionWorld,
    enemyManager: EnemyManager,
    goreSystem: GoreSystem,
    hud: HUD,
    objectiveTracker: ObjectiveTracker,
    scoreSystem: ScoreSystem,
    audio: AudioManager,
  ) {
    this.player = player;
    this.camera = camera;
    this.collisionWorld = collisionWorld;
    this.enemyManager = enemyManager;
    this.goreSystem = goreSystem;
    this.hud = hud;
    this.objectiveTracker = objectiveTracker;
    this.scoreSystem = scoreSystem;
    this.audio = audio;
  }

  fire(weaponId: WeaponId): FireResult {
    this.audio.playShoot(weaponId);
    switch (weaponId) {
      case 'sixShooter':
        return this.fireRay(20, false);
      case 'leafBlower': {
        const stats = WEAPON_STATS['leafBlower'];
        return this.fireCone(5, stats.range, 60, true);
      }
      case 'skillet': {
        const stats = WEAPON_STATS['skillet'];
        return this.fireCone(40, stats.range, 60, true);
      }
      default:
        return {};
    }
  }

  private fireRay(damage: number, _strongKnockback: boolean): FireResult {
    const stats = WEAPON_STATS['sixShooter'];
    const forward = this.player.getForwardVector();
    const origin = this.camera.position.clone();
    const maxRange = stats.range;

    // Check enemies first
    let closestEnemy: Enemy | null = null;
    let closestEnemyDist = Infinity;

    for (const enemy of this.enemyManager.getEnemies()) {
      if (enemy.isDead() || enemy.state === 'death') continue;
      const enemyCenter = enemy.position.clone().add(new Vector3(0, 1, 0));
      const toEnemy = new Vector3().subVectors(enemyCenter, origin);
      const proj = toEnemy.dot(forward);
      if (proj <= 0 || proj > maxRange) continue;
      const closestPoint = new Vector3()
        .copy(origin)
        .addScaledVector(forward, proj);
      const distToLine = closestPoint.distanceTo(enemyCenter);
      if (distToLine < 0.6 && proj < closestEnemyDist) {
        closestEnemy = enemy;
        closestEnemyDist = proj;
      }
    }

    if (closestEnemy) {
      const hitPos = closestEnemy.position.clone();
      hitPos.y += 1;
      const knockback = new Vector3()
        .subVectors(closestEnemy.position, this.player.position)
        .normalize();
      closestEnemy.takeDamage(damage, knockback);
      this.audio.playHit();
      this.goreSystem.spawnBloodSpray(hitPos, knockback);
      this.goreSystem.flashEnemy(closestEnemy);
      this.hud.showHitMarker();
      if (closestEnemy.isDead()) {
        this.scoreSystem.onEnemyDefeated(closestEnemy.stats.type);
        const combatReclaim = this.objectiveTracker.onEnemyKilled(closestEnemy.stats.type);
        if (combatReclaim > 0) {
          this.scoreSystem.addReclaim(combatReclaim);
        }
        this.goreSystem.spawnGibs(closestEnemy.position, this.getEnemyGibColor(closestEnemy));
        this.goreSystem.spawnSplatter(closestEnemy.position);
      }
      return { hitPoint: hitPos };
    }

    // Raycast world
    const result = this.collisionWorld.raycast(
      { x: origin.x, y: origin.y, z: origin.z },
      { x: forward.x, y: forward.y, z: forward.z },
      maxRange,
    );

      if (result.hit) {
        const tag = this.objectiveTracker.getTagAtPosition(result.point);
        if (tag) {
          const propReclaim = this.objectiveTracker.onPropShot(tag);
          if (propReclaim > 0) {
            this.scoreSystem.addReclaim(propReclaim);
          }
          if (tag === 'marnies-diner') {
            this.scoreSystem.addMetroPressure(5);
          }
        }
        return {
          hitPoint: new Vector3(result.point.x, result.point.y, result.point.z),
        };
      }

    return {};
  }

  private fireCone(
    damage: number,
    range: number,
    coneDegrees: number,
    strongKnockback: boolean,
  ): FireResult {
    const origin = this.player.position.clone();
    const forward = this.player.getForwardVector();
    forward.y = 0;
    forward.normalize();
    let firstHitPoint: Vector3 | undefined;

    for (const enemy of this.enemyManager.getEnemies()) {
      if (enemy.isDead() || enemy.state === 'death') continue;
      const toEnemy = new Vector3().subVectors(enemy.position, origin);
      toEnemy.y = 0;
      const dist = toEnemy.length();
      if (dist > range) continue;
      toEnemy.normalize();
      const angleRad = Math.acos(Math.max(-1, Math.min(1, forward.dot(toEnemy))));
      const angleDeg = angleRad * (180 / Math.PI);
      if (angleDeg > coneDegrees / 2) continue;

      const knockback = toEnemy.clone();
      if (strongKnockback) {
        knockback.multiplyScalar(2);
      }
      enemy.takeDamage(damage, knockback);
      this.audio.playHit();
      const hitPos = enemy.position.clone().add(new Vector3(0, 1, 0));
      this.goreSystem.spawnBloodSpray(hitPos, knockback);
      this.goreSystem.flashEnemy(enemy);
      this.hud.showHitMarker();
      if (!firstHitPoint) {
        firstHitPoint = hitPos;
      }
      if (enemy.isDead()) {
        this.scoreSystem.onEnemyDefeated(enemy.stats.type);
        const combatReclaim = this.objectiveTracker.onEnemyKilled(enemy.stats.type);
        if (combatReclaim > 0) {
          this.scoreSystem.addReclaim(combatReclaim);
        }
        this.goreSystem.spawnGibs(enemy.position, this.getEnemyGibColor(enemy));
        this.goreSystem.spawnSplatter(enemy.position);
      }
    }

    return { hitPoint: firstHitPoint };
  }

  private getEnemyGibColor(enemy: Enemy): number {
    switch (enemy.stats.type) {
      case 'condo-cultist':
        return 0x223366;
      case 'e-bike-enforcer':
        return 0x44cccc;
      case 'vendor-ghoul':
        return 0x44aa44;
      default:
        return 0x888888;
    }
  }
}
