import type { Vec3 } from '../types/game';

/**
 * Simple axis-aligned bounding box.
 */
export interface AABB {
  min: Vec3;
  max: Vec3;
}

/**
 * CollisionWorld maintains a list of AABBs and provides
 * player sweep / raycast queries for simple FPS collision.
 */
export class CollisionWorld {
  private boxes: AABB[] = [];

  /** Register a new collision box. */
  addBox(min: Vec3, max: Vec3): void {
    this.boxes.push({ min: { ...min }, max: { ...max } });
  }

  /** Remove all registered boxes. */
  clear(): void {
    this.boxes.length = 0;
  }

  /**
   * Sweep a cylindrical player volume along `delta`.
   * X and Z are resolved independently so the player slides along walls.
   * A floor plane at y = 0 is enforced after box collision.
   */
  sweepPlayer(pos: Vec3, delta: Vec3): Vec3 {
    const maxStep = 0.15;
    const steps = Math.max(1, Math.ceil(
      Math.max(Math.abs(delta.x), Math.abs(delta.y), Math.abs(delta.z)) / maxStep
    ));
    let cur = { ...pos };
    for (let i = 0; i < steps; i++) {
      cur.x += delta.x / steps;
      if (this.intersectsPlayer(cur)) cur.x -= delta.x / steps;
      cur.z += delta.z / steps;
      if (this.intersectsPlayer(cur)) cur.z -= delta.z / steps;
      cur.y += delta.y / steps;
      if (this.intersectsPlayer(cur)) cur.y -= delta.y / steps;
      if (cur.y < 0) cur.y = 0;
    }
    return cur;
  }

  /**
   * Cast a ray against all boxes and return the closest hit.
   */
  raycast(
    origin: Vec3,
    dir: Vec3,
    maxDist: number,
  ): { hit: boolean; point: Vec3; distance: number } {
    let closest = maxDist;
    let hit = false;
    let hitPoint: Vec3 = {
      x: origin.x + dir.x * maxDist,
      y: origin.y + dir.y * maxDist,
      z: origin.z + dir.z * maxDist,
    };

    for (const box of this.boxes) {
      const t = this.rayAABB(origin, dir, box);
      if (t !== null && t >= 0 && t < closest) {
        closest = t;
        hit = true;
        hitPoint = {
          x: origin.x + dir.x * t,
          y: origin.y + dir.y * t,
          z: origin.z + dir.z * t,
        };
      }
    }

    return { hit, point: hitPoint, distance: closest };
  }

  /** True if the player's AABB overlaps any registered box. */
  private intersectsPlayer(pos: Vec3): boolean {
    const radius = 0.3;
    const height = 1.7;
    const pMin = { x: pos.x - radius, y: pos.y, z: pos.z - radius };
    const pMax = { x: pos.x + radius, y: pos.y + height, z: pos.z + radius };

    for (const box of this.boxes) {
      if (this.aabbOverlap(pMin, pMax, box.min, box.max)) {
        return true;
      }
    }
    return false;
  }

  private aabbOverlap(minA: Vec3, maxA: Vec3, minB: Vec3, maxB: Vec3): boolean {
    return (
      minA.x < maxB.x &&
      maxA.x > minB.x &&
      minA.y < maxB.y &&
      maxA.y > minB.y &&
      minA.z < maxB.z &&
      maxA.z > minB.z
    );
  }

  private rayAABB(origin: Vec3, dir: Vec3, box: AABB): number | null {
    let tmin = -Infinity;
    let tmax = Infinity;

    for (const axis of ['x', 'y', 'z'] as const) {
      const d = dir[axis];
      if (Math.abs(d) < 1e-6) {
        if (origin[axis] < box.min[axis] || origin[axis] > box.max[axis]) {
          return null;
        }
      } else {
        const t1 = (box.min[axis] - origin[axis]) / d;
        const t2 = (box.max[axis] - origin[axis]) / d;
        const tnear = Math.min(t1, t2);
        const tfar = Math.max(t1, t2);
        tmin = Math.max(tmin, tnear);
        tmax = Math.min(tmax, tfar);
        if (tmin > tmax) return null;
      }
    }

    return tmin >= 0 ? tmin : tmax >= 0 ? tmax : null;
  }
}
