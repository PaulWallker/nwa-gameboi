import { Vector3, Group, Mesh, BoxGeometry, MeshBasicMaterial } from 'three';
import { Enemy, type EnemyStats } from './Enemy';
import type { CollisionWorld } from '../level/CollisionWorld';
import type { Player } from '../player/Player';

const STATS: EnemyStats = {
  type: 'vendor-ghoul',
  maxHealth: 30,
  speed: 2.5,
  detectionRange: 12,
  attackRange: 8,
  attackCooldown: 3.0,
  weakness: 'low-health',
};

export class VendorGhoul extends Enemy {
  constructor(position: Vector3, collisionWorld: CollisionWorld) {
    super(STATS, position, collisionWorld);
    this.deathDuration = 0.5;
  }

  update(dt: number, playerPos: Vector3, allEnemies: Enemy[], player: Player): void {
    this.lookAtPlayer(playerPos);
    this.stepStateMachine(dt, playerPos, allEnemies, player);
  }

  protected createMesh(): Group {
    const group = new Group();

    const bodyGeo = new BoxGeometry(0.6, 1.6, 0.4);
    const bodyMat = new MeshBasicMaterial({ color: 0x44aa44 });
    const body = new Mesh(bodyGeo, bodyMat);
    body.position.y = 0.8;
    group.add(body);

    const badgeGeo = new BoxGeometry(0.2, 0.2, 0.05);
    const badgeMat = new MeshBasicMaterial({ color: 0xcccc44 });
    const badge = new Mesh(badgeGeo, badgeMat);
    badge.position.set(0, 1.0, 0.22);
    group.add(badge);

    return group;
  }

  protected onIdle(_dt: number, _playerPos: Vector3): void {
    // Stand still
  }

  protected onDetect(_dt: number, _playerPos: Vector3): void {
    // Brief pause
  }

  protected onChase(dt: number, playerPos: Vector3): void {
    const dx = playerPos.x - this.position.x;
    const dy = playerPos.y - 1;
    const dz = playerPos.z - this.position.z;
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist <= 0) return;

    const dir = new Vector3(dx / dist, dy / dist, dz / dist);
    const los = this.collisionWorld.raycast(
      { x: this.position.x, y: 1, z: this.position.z },
      { x: dir.x, y: dir.y, z: dir.z },
      dist,
    );

    const blocked = los.hit && los.distance < dist - 0.5;
    if (blocked) {
      // Hide behind cover — stop moving
      return;
    }

    // Maintain max range by backing away if too close
    if (dist < this.stats.detectionRange * 0.8) {
      const away = new Vector3(-dir.x, 0, -dir.z);
      const speed = this.getEffectiveSpeed();
      const delta = away.clone().multiplyScalar(speed * dt);
      this.moveWithCollision(delta);
    }
  }

  protected onAttack(_dt: number, _playerPos: Vector3): void {
    // Synergy buff placeholder
  }

  protected onPain(_dt: number, _playerPos: Vector3): void {
    // Stunned briefly
  }

  protected onDeath(dt: number, _playerPos: Vector3): void {
    this.mesh.traverse((child) => {
      if (child instanceof Mesh) {
        const mat = child.material as MeshBasicMaterial;
        mat.transparent = true;
        mat.opacity = Math.max(0, mat.opacity - dt * 3);
      }
    });
  }

  protected performAttack(_playerPos: Vector3, allEnemies: Enemy[], _player: Player): void {
    for (const enemy of allEnemies) {
      if (enemy === this || enemy.isDead() || enemy.state === 'death') continue;
      const ex = enemy.position.x - this.position.x;
      const ez = enemy.position.z - this.position.z;
      if (ex * ex + ez * ez <= 8 * 8) {
        enemy.applyBuff('synergy-speed', 1.2, 2.0);
      }
    }
  }
}
