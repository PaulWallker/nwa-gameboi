import { Vector3, Group, Mesh, BoxGeometry, MeshBasicMaterial } from 'three';
import { Enemy, type EnemyStats } from './Enemy';
import type { CollisionWorld } from '../level/CollisionWorld';
import type { Player } from '../player/Player';

const STATS: EnemyStats = {
  type: 'e-bike-enforcer',
  maxHealth: 40,
  speed: 8,
  detectionRange: 15,
  attackRange: 1.0,
  attackCooldown: 0.5,
  weakness: 'sidestep',
};

export class EBikeEnforcer extends Enemy {
  private chargeDir = new Vector3();
  private chargeTimer = 0;
  private deathVelocity?: Vector3;

  constructor(position: Vector3, collisionWorld: CollisionWorld) {
    super(STATS, position, collisionWorld);
    this.deathDuration = 1.5;
  }

  update(dt: number, playerPos: Vector3, allEnemies: Enemy[], player: Player): void {
    this.lookAtPlayer(playerPos);
    this.stepStateMachine(dt, playerPos, allEnemies, player);
  }

  protected createMesh(): Group {
    const group = new Group();

    const bikeGeo = new BoxGeometry(0.4, 0.6, 1.8);
    const bikeMat = new MeshBasicMaterial({ color: 0x44cccc });
    const bike = new Mesh(bikeGeo, bikeMat);
    bike.position.y = 0.3;
    group.add(bike);

    const riderGeo = new BoxGeometry(0.4, 0.5, 0.4);
    const riderMat = new MeshBasicMaterial({ color: 0xcc4444 });
    const rider = new Mesh(riderGeo, riderMat);
    rider.position.y = 0.85;
    group.add(rider);

    return group;
  }

  protected onIdle(_dt: number, _playerPos: Vector3): void {
    // Stand still
  }

  protected onDetect(_dt: number, _playerPos: Vector3): void {
    // Brief pause
  }

  protected onChase(dt: number, playerPos: Vector3): void {
    if (this.chargeTimer <= 0) {
      this.chargeDir.set(
        playerPos.x - this.position.x,
        0,
        playerPos.z - this.position.z,
      ).normalize();
      this.chargeTimer = 2.0;
    } else {
      this.chargeTimer -= dt;
    }
    const speed = this.getEffectiveSpeed();
    const delta = this.chargeDir.clone().multiplyScalar(speed * dt);
    this.moveWithCollision(delta);
  }

  protected onAttack(_dt: number, _playerPos: Vector3): void {
    // Contact damage placeholder
  }

  protected onPain(_dt: number, _playerPos: Vector3): void {
    // Stunned briefly
  }

  protected onDeath(dt: number, _playerPos: Vector3): void {
    if (!this.deathVelocity) {
      const back = new Vector3(
        -Math.sin(this.mesh.rotation.y),
        0,
        -Math.cos(this.mesh.rotation.y),
      );
      this.deathVelocity = new Vector3(back.x * 3, 5, back.z * 3);
    }
    this.deathVelocity.y -= 9.8 * dt;
    this.position.addScaledVector(this.deathVelocity, dt);
    this.mesh.rotation.x += dt * 2;
  }

  protected performAttack(_playerPos: Vector3, _allEnemies: Enemy[], player: Player): void {
    player.takeDamage(15);
  }
}
