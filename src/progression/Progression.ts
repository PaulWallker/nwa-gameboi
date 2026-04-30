import type { DistrictId } from '../types/game';

/**
 * Progression data model for Hogback Holdout.
 * Tracks mission completion, unlocks, cash, and upgrades in memory.
 */

export interface ProgressionData {
  completedMissions: string[];
  unlockedMissions: string[];
  currentDistrict: DistrictId;
  cash: number;
  upgrades: string[];
}

export class Progression {
  private data: ProgressionData;

  constructor() {
    this.data = {
      completedMissions: [],
      unlockedMissions: ['hogback-01-toast-lab-takedown'],
      currentDistrict: 'hogback',
      cash: 0,
      upgrades: [],
    };
  }

  getData(): Readonly<ProgressionData> {
    return this.data;
  }

  /**
   * Marks a mission as complete, awards cash, and unlocks subsequent nodes.
   */
  completeMission(missionId: string, unlocks: string[], cashReward = 0): void {
    if (!this.data.completedMissions.includes(missionId)) {
      this.data.completedMissions.push(missionId);
    }

    this.data.unlockedMissions = this.data.unlockedMissions.filter(
      (id) => id !== missionId,
    );

    for (const unlockId of unlocks) {
      if (
        !this.data.unlockedMissions.includes(unlockId) &&
        !this.data.completedMissions.includes(unlockId)
      ) {
        this.data.unlockedMissions.push(unlockId);
      }
    }

    this.data.cash += cashReward;
  }

  isMissionUnlocked(missionId: string): boolean {
    return (
      this.data.unlockedMissions.includes(missionId) ||
      this.data.completedMissions.includes(missionId)
    );
  }

  isMissionCompleted(missionId: string): boolean {
    return this.data.completedMissions.includes(missionId);
  }
}
