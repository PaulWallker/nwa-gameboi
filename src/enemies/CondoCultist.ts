import { Vector3, Group, Mesh, BoxGeometry, MeshBasicMaterial } from 'three';
import { Enemy, type EnemyStats } from './Enemy';
import type { CollisionWorld } from '../level/CollisionWorld';
import type { Player } from '../player/Player';

const STATS: EnemyStats = {
  type: 'condo-cultist',
  maxHealth: 60,
  speed: 1.5,
  detectionRange: 10,
  attackRange: 1.5,
  attackCooldown: 1.0,
  weakness: 'area',
};

export class CondoCultist extends Enemy {
  constructor(position: Vector3, collisionWorld: CollisionWorld) {
    super(STATS, position, collisionWorld);
  }

  update(dt: number, playerPos: Vector3, allEnemies: Enemy[], player: Player): void {
    this.lookAtPlayer(playerPos);
    this.stepStateMachine(dt, playerPos, allEnemies, player);
  }

  protected createMesh(): Group {
    const group = new Group();

    const bodyGeo = new BoxGeometry(0.6, 2, 0.4);
    const bodyMat = new MeshBasicMaterial({ color: 0x223366 });
    const body = new Mesh(bodyGeo, bodyMat);
    body.position.y = 1;
    group.add(body);

    const clipGeo = new BoxGeometry(0.3, 0.4, 0.05);
    const clipMat = new MeshBasicMaterial({ color: 0x888888 });
    const clip = new Mesh(clipGeo, clipMat);
    clip.position.set(0.4, 1.2, 0.2);
    group.add(clip);

    return group;
  }

  protected onIdle(_dt: number, _playerPos: Vector3): void {
    // Stand still
  }

  protected onDetect(_dt: number, _playerPos: Vector3): void {
    // Brief pause before chasing
  }

  protected onChase(dt: number, playerPos: Vector3): void {
    const dir = new Vector3(
      playerPos.x - this.position.x,
      0,
      playerPos.z - this.position.z,
    ).normalize();
    const speed = this.getEffectiveSpeed();
    const delta = dir.clone().multiplyScalar(speed * dt);
    this.moveWithCollision(delta);
  }

  protected onAttack(_dt: number, _playerPos: Vector3): void {
    // Clipboard swing placeholder
  }

  protected onPain(_dt: number, _playerPos: Vector3): void {
    // Stunned briefly
  }

  protected onDeath(dt: number, _playerPos: Vector3): void {
    const s = Math.max(0, this.mesh.scale.x - dt);
    this.mesh.scale.setScalar(s);
  }

  protected performAttack(_playerPos: Vector3, _allEnemies: Enemy[], player: Player): void {
    player.takeDamage(10);
  }
}
