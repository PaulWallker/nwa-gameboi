import {
  Scene,
  Group,
  Vector3,
  Mesh,
  BoxGeometry,
  MeshBasicMaterial,
  Points,
  BufferGeometry,
  Float32BufferAttribute,
  PointsMaterial,
  CircleGeometry,
  DoubleSide,
} from 'three';
import type { Enemy } from '../enemies/Enemy';
import type { AudioManager } from '../audio/AudioManager';

interface Gib {
  mesh: Mesh;
  velocity: Vector3;
  lifetime: number;
}

interface Decal {
  mesh: Mesh;
  lifetime: number;
}

/**
 * Lightweight gore system: blood spray particles, chunky gibs,
 * ground splatter decals, and enemy hit flashes.
 */
export class GoreSystem {
  private goreGroup: Group;
  private bloodGeometry: BufferGeometry;
  private bloodMaterial: PointsMaterial;
  private bloodVelocities: Vector3[] = [];
  private bloodLifetimes: number[] = [];
  private readonly maxBloodParticles = 100;

  private gibs: Gib[] = [];
  private readonly maxGibs = 50;

  private decals: Decal[] = [];
  private readonly maxDecals = 30;

  private audio: AudioManager;

  constructor(scene: Scene, audio: AudioManager) {
    this.audio = audio;
    this.goreGroup = new Group();
    scene.add(this.goreGroup);

    const positions = new Float32Array(this.maxBloodParticles * 3);
    this.bloodGeometry = new BufferGeometry();
    this.bloodGeometry.setAttribute(
      'position',
      new Float32BufferAttribute(positions, 3),
    );
    this.bloodMaterial = new PointsMaterial({
      color: 0xcc0000,
      size: 0.08,
      transparent: true,
      opacity: 1,
    });
    const bloodPoints = new Points(this.bloodGeometry, this.bloodMaterial);
    this.goreGroup.add(bloodPoints);

    for (let i = 0; i < this.maxBloodParticles; i++) {
      this.bloodVelocities.push(new Vector3());
      this.bloodLifetimes.push(0);
    }
  }

  /** Spawn a burst of blood particles at the given position spraying opposite to direction. */
  spawnBloodSpray(position: Vector3, direction: Vector3): void {
    const count = 5 + Math.floor(Math.random() * 6);
    let spawned = 0;
    const positions = this.bloodGeometry.attributes.position
      .array as Float32Array;
    for (let i = 0; i < this.maxBloodParticles && spawned < count; i++) {
      if (this.bloodLifetimes[i] <= 0) {
        positions[i * 3] = position.x;
        positions[i * 3 + 1] = position.y;
        positions[i * 3 + 2] = position.z;

        this.bloodVelocities[i]
          .copy(direction)
          .multiplyScalar(-1)
          .add(
            new Vector3(
              (Math.random() - 0.5) * 2,
              (Math.random() - 0.5) * 2 + 1,
              (Math.random() - 0.5) * 2,
            ),
          );
        this.bloodLifetimes[i] = 0.3 + Math.random() * 0.3;
        spawned++;
      }
    }
    this.bloodGeometry.attributes.position.needsUpdate = true;
  }

  /** Spawn 3-5 colored cubes that fly outward with gravity and fade after 1s. */
  spawnGibs(position: Vector3, color: number): void {
    this.audio.playEnemyDeath();
    const count = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      // Remove oldest gibs if at cap
      while (this.gibs.length >= this.maxGibs) {
        const oldest = this.gibs.shift();
        if (oldest) {
          oldest.mesh.geometry.dispose();
          (oldest.mesh.material as MeshBasicMaterial).dispose();
          oldest.mesh.removeFromParent();
        }
      }
      const geo = new BoxGeometry(
        0.1 + Math.random() * 0.1,
        0.1 + Math.random() * 0.1,
        0.1 + Math.random() * 0.1,
      );
      const mat = new MeshBasicMaterial({ color });
      const mesh = new Mesh(geo, mat);
      mesh.position.copy(position);
      mesh.position.y += 0.5 + Math.random() * 0.5;
      this.goreGroup.add(mesh);

      const velocity = new Vector3(
        (Math.random() - 0.5) * 4,
        2 + Math.random() * 3,
        (Math.random() - 0.5) * 4,
      );
      this.gibs.push({ mesh, velocity, lifetime: 1.0 });
    }
  }

  /** Place a flat red circle on the ground at the death position. Fades over 10s. */
  spawnSplatter(position: Vector3): void {
    // Remove oldest decals if at cap
    while (this.decals.length >= this.maxDecals) {
      const oldest = this.decals.shift();
      if (oldest) {
        oldest.mesh.geometry.dispose();
        (oldest.mesh.material as MeshBasicMaterial).dispose();
        oldest.mesh.removeFromParent();
      }
    }
    const geo = new CircleGeometry(0.4 + Math.random() * 0.3, 8);
    const mat = new MeshBasicMaterial({
      color: 0xaa0000,
      transparent: true,
      opacity: 0.8,
      side: DoubleSide,
    });
    const mesh = new Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(position.x, 0.02, position.z);
    this.goreGroup.add(mesh);
    this.decals.push({ mesh, lifetime: 10.0 });
  }

  /** Trigger a white flash on the enemy mesh. */
  flashEnemy(enemy: Enemy): void {
    enemy.flashWhite();
  }

  update(dt: number): void {
    // Blood particles
    let active = false;
    const positions = this.bloodGeometry.attributes.position
      .array as Float32Array;
    for (let i = 0; i < this.maxBloodParticles; i++) {
      if (this.bloodLifetimes[i] > 0) {
        this.bloodLifetimes[i] -= dt;
        positions[i * 3] += this.bloodVelocities[i].x * dt;
        positions[i * 3 + 1] += this.bloodVelocities[i].y * dt;
        positions[i * 3 + 2] += this.bloodVelocities[i].z * dt;
        this.bloodVelocities[i].y -= 9.8 * dt;
        active = true;
      } else {
        positions[i * 3] = 0;
        positions[i * 3 + 1] = -1000;
        positions[i * 3 + 2] = 0;
      }
    }
    this.bloodGeometry.attributes.position.needsUpdate = true;
    if (!active) {
      this.bloodMaterial.opacity = Math.max(
        0,
        this.bloodMaterial.opacity - dt * 5,
      );
    } else {
      this.bloodMaterial.opacity = 1;
    }

    // Gibs
    for (let i = this.gibs.length - 1; i >= 0; i--) {
      const gib = this.gibs[i];
      gib.lifetime -= dt;
      gib.mesh.position.addScaledVector(gib.velocity, dt);
      gib.velocity.y -= 9.8 * dt;
      if (gib.mesh.position.y < 0) {
        gib.mesh.position.y = 0;
        gib.velocity.y *= -0.3;
        gib.velocity.x *= 0.8;
        gib.velocity.z *= 0.8;
      }
      const mat = gib.mesh.material as MeshBasicMaterial;
      mat.opacity = Math.max(0, gib.lifetime);
      if (gib.lifetime <= 0) {
        gib.mesh.geometry.dispose();
        mat.dispose();
        gib.mesh.removeFromParent();
        this.gibs.splice(i, 1);
      }
    }

    // Decals
    for (let i = this.decals.length - 1; i >= 0; i--) {
      const decal = this.decals[i];
      decal.lifetime -= dt;
      const mat = decal.mesh.material as MeshBasicMaterial;
      mat.opacity = Math.max(0, decal.lifetime / 10) * 0.8;
      if (decal.lifetime <= 0) {
        decal.mesh.geometry.dispose();
        mat.dispose();
        decal.mesh.removeFromParent();
        this.decals.splice(i, 1);
      }
    }
  }

  destroy(): void {
    this.goreGroup.removeFromParent();
    this.bloodGeometry.dispose();
    this.bloodMaterial.dispose();
    for (const gib of this.gibs) {
      gib.mesh.geometry.dispose();
      (gib.mesh.material as MeshBasicMaterial).dispose();
    }
    this.gibs.length = 0;
    for (const decal of this.decals) {
      decal.mesh.geometry.dispose();
      (decal.mesh.material as MeshBasicMaterial).dispose();
    }
    this.decals.length = 0;
  }
}
