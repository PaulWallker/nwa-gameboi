/**
 * Core shared types for Hogback Holdout.
 */

/** Valid game state identifiers. */
export type GameStateId =
  | 'boot'
  | 'title'
  | 'overworld'
  | 'loading'
  | 'mission'
  | 'results';

/** Simple 3D vector alias. */
export type Vec3 = { x: number; y: number; z: number };

/** Simple 2D vector alias. */
export type Vec2 = { x: number; y: number };

/** Actions the game logic can query from InputManager. */
export type InputAction =
  | 'moveForward'
  | 'moveBackward'
  | 'moveLeft'
  | 'moveRight'
  | 'jump'
  | 'interact'
  | 'reload'
  | 'weapon1'
  | 'weapon2'
  | 'weapon3'
  | 'weapon4'
  | 'weapon5'
  | 'pause'
  | 'fire'
  | 'aim';

/** Identifiers for the three starting weapons. */
export type WeaponId = 'sixShooter' | 'leafBlower' | 'skillet';

export type DistrictId = 'hogback' | 'bentoncube' | 'fayettenam' | 'sprongdale' | 'rodgerville' | 'bellaVistage';

export type MissionObjectiveDefinition = {
  id: string;
  type: 'repair' | 'sabotage' | 'combat' | 'defend' | 'recover' | 'promote';
  target?: string;
  targetCount?: number;
};

export type EnemySpawnDefinition = {
  enemy: string;
  weight: number;
};

export type MissionReward = {
  cash: number;
  unlockUpgrade?: string;
};

export type MissionDefinition = {
  id: string;
  name: string;
  district: DistrictId;
  seed: string;
  streetLength: number;
  objectives: MissionObjectiveDefinition[];
  enemyMix: EnemySpawnDefinition[];
  weaponSet: string[];
  goreLevel: 'cartoon' | 'heavy-cartoon';
  reward: MissionReward;
  unlocks: string[];
};

/** Ammo categories used by weapons. */
export type AmmoType = 'pistolAmmo' | 'fuel' | 'none';

/** Static stats for a weapon. */
export interface WeaponStats {
  id: WeaponId;
  name: string;
  cooldown: number;
  ammoType: AmmoType;
  ammoPerShot: number;
  range: number;
}

export type MissionResult = {
  victory: boolean;
  reclaim: number;
  metroPressure: number;
  enemiesDefeated: number;
  objectivesCompleted: number;
  timeElapsed: number;
  rank: string;
};

/** Minimal interface exposed by Game so states can change state without importing the full Game class. */
export interface GameContext {
  changeState(stateId: GameStateId): void;
  getInputManager(): import('../core/InputManager').InputManager;
  getAssetManager(): import('../core/AssetManager').AssetManager;
  getAudioManager(): import('../audio/AudioManager').AudioManager;
  getRenderer(): import('three').WebGLRenderer;
  setMissionResult(result: MissionResult): void;
  getProgression(): import('../progression/Progression').Progression;
  setCurrentMission(mission: MissionDefinition): void;
  getCurrentMission(): MissionDefinition | undefined;
}
