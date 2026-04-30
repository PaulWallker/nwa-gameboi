import { Vector3 } from 'three';
import type { MissionObjectiveDefinition, Vec3 } from '../types/game';
import type { AudioManager } from '../audio/AudioManager';

export type ObjectiveState = 'active' | 'completed' | 'failed';

export interface TrackedObjective {
  definition: MissionObjectiveDefinition;
  state: ObjectiveState;
  progress: number;
  targetCount: number;
}

interface PropHealth {
  tag: string;
  hp: number;
  maxHp: number;
}

interface Toast {
  text: string;
  timer: number;
}

/**
 * Tracks mission objectives: repair, sabotage, and combat.
 */
export class ObjectiveTracker {
  private objectives: TrackedObjective[] = [];
  private propHealth = new Map<string, PropHealth>();
  private objectiveTags: Map<string, Vec3[]>;
  private repairProgress = 0;
  private repairingTag: string | null = null;
  private toasts: Toast[] = [];
  private audio: AudioManager;

  constructor(
    objectives: MissionObjectiveDefinition[],
    objectiveTags: Map<string, Vec3[]>,
    audio: AudioManager,
  ) {
    this.audio = audio;
    this.objectiveTags = objectiveTags;
    for (const def of objectives) {
      const targetCount = def.targetCount ?? 1;
      this.objectives.push({
        definition: def,
        state: 'active',
        progress: 0,
        targetCount,
      });
    }

    // Initialize prop health for sabotage targets
    for (const obj of this.objectives) {
      if (obj.definition.type === 'sabotage') {
        const tag = obj.definition.target ?? '';
        const tags = objectiveTags.get(tag) ?? [];
        for (let i = 0; i < tags.length; i++) {
          this.propHealth.set(`${tag}-${i}`, {
            tag,
            hp: 60,
            maxHp: 60,
          });
        }
      }
    }
  }

  getObjectives(): TrackedObjective[] {
    return this.objectives;
  }

  getCurrentToast(): string | null {
    return this.toasts.length > 0 ? this.toasts[0].text : null;
  }

  update(dt: number): void {
    if (this.toasts.length > 0) {
      this.toasts[0].timer -= dt;
      if (this.toasts[0].timer <= 0) {
        this.toasts.shift();
      }
    }
  }

  /**
   * Call while the interact key is held. Returns reclaim amount if repair completed this frame.
   */
  holdInteract(dt: number, playerPos: Vector3, lookDir: Vector3): number {
    const repairObj = this.objectives.find(
      (o) => o.definition.type === 'repair' && o.state === 'active',
    );
    if (!repairObj) return 0;

    const tag = repairObj.definition.target;
    if (!tag) return 0;

    const positions = this.objectiveTags.get(tag) ?? [];
    let closestDist = Infinity;
    let closestPos: Vec3 | null = null;

    for (const pos of positions) {
      const dx = pos.x - playerPos.x;
      const dy = pos.y - playerPos.y;
      const dz = pos.z - playerPos.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist < closestDist) {
        closestDist = dist;
        closestPos = pos;
      }
    }

    if (closestDist > 2.5 || !closestPos) {
      this.repairProgress = 0;
      this.repairingTag = null;
      return 0;
    }

    const toTarget = new Vector3(
      closestPos.x - playerPos.x,
      closestPos.y - playerPos.y,
      closestPos.z - playerPos.z,
    ).normalize();
    if (toTarget.dot(lookDir) < 0.85) {
      this.repairProgress = 0;
      this.repairingTag = null;
      return 0;
    }

    this.repairingTag = tag;
    this.repairProgress += dt;
    if (this.repairProgress >= 2.0) {
      this.completeObjective(repairObj);
      this.repairProgress = 0;
      this.repairingTag = null;
      return 25;
    }
    return 0;
  }

  cancelRepair(): void {
    this.repairProgress = 0;
    this.repairingTag = null;
  }

  getRepairProgress(): number {
    return this.repairingTag ? Math.min(1, this.repairProgress / 2.0) : 0;
  }

  /** Returns reclaim amount (15) if a prop was destroyed. */
  onPropShot(tag: string): number {
    const sabotage = this.objectives.find(
      (o) =>
        o.definition.type === 'sabotage' &&
        o.definition.target === tag &&
        o.state === 'active',
    );
    if (!sabotage) return 0;

    for (const [, health] of this.propHealth) {
      if (health.tag === tag && health.hp > 0) {
        health.hp -= 20;
        if (health.hp <= 0) {
          health.hp = 0;
          sabotage.progress += 1;
          if (sabotage.progress >= sabotage.targetCount) {
            this.completeObjective(sabotage);
          }
          return 15;
        }
        break;
      }
    }
    return 0;
  }

  /** Returns reclaim amount (30) if the combat objective was completed. */
  onEnemyKilled(enemyType: string): number {
    const combat = this.objectives.find(
      (o) =>
        o.definition.type === 'combat' &&
        o.state === 'active' &&
        o.definition.target?.replace(/s$/, '') === enemyType,
    );
    if (!combat) return 0;

    combat.progress += 1;
    if (combat.progress >= combat.targetCount) {
      this.completeObjective(combat);
      return 30;
    }
    return 0;
  }

  setCombatTargetCount(enemyType: string, count: number): void {
    const combat = this.objectives.find(
      (o) =>
        o.definition.type === 'combat' &&
        o.definition.target?.replace(/s$/, '') === enemyType,
    );
    if (combat) {
      combat.targetCount = count;
    }
  }

  getTagAtPosition(point: Vec3): string | null {
    for (const [tag, positions] of this.objectiveTags) {
      for (const pos of positions) {
        const dx = pos.x - point.x;
        const dy = pos.y - point.y;
        const dz = pos.z - point.z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < 1.5) return tag;
      }
    }
    return null;
  }

  allMajorCompleted(): boolean {
    return this.objectives.every((o) => o.state === 'completed');
  }

  private completeObjective(obj: TrackedObjective): void {
    obj.state = 'completed';
    obj.progress = obj.targetCount;
    this.audio.playObjectiveComplete();
    this.toasts.push({
      text: `Objective complete: ${obj.definition.id}`,
      timer: 3.0,
    });
  }
}
