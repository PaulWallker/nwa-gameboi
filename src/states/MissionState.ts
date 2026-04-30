import {
  Scene,
  PerspectiveCamera,
  Mesh,
  Vector3,
  Group,
  BufferGeometry,
  Float32BufferAttribute,
  PointsMaterial,
  Points,
} from 'three';
import { GameState } from '../core/GameStateRouter';
import type { GameContext, Vec3, WeaponId, MissionResult } from '../types/game';
import { Player } from '../player/Player';
import { CollisionWorld } from '../level/CollisionWorld';
import { WeaponViewmodel, WEAPON_STATS } from '../weapons/WeaponViewmodel';
import { HUD } from '../ui/HUD';
import { StreetGenerator } from '../level/StreetGenerator';
import { EnemyManager } from '../enemies/EnemyManager';
import { GoreSystem } from '../combat/GoreSystem';
import { CombatSystem } from '../combat/CombatSystem';
import { ObjectiveTracker } from '../mission/Objectives';
import { ScoreSystem } from '../mission/ScoreSystem';
import { FinaleWave } from '../mission/FinaleWave';
import type { Enemy } from '../enemies/Enemy';

/**
 * Simple hit-spark particle burst.
 */
class SparkParticles {
  private points: Points;
  private velocities: Vector3[] = [];
  private lifetimes: number[] = [];
  private readonly maxParticles = 20;
  private geometry: BufferGeometry;

  constructor(scene: Scene) {
    this.geometry = new BufferGeometry();
    const positions = new Float32Array(this.maxParticles * 3);
    this.geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));

    const material = new PointsMaterial({
      color: 0xffff00,
      size: 0.05,
      transparent: true,
      opacity: 0,
    });

    this.points = new Points(this.geometry, material);
    scene.add(this.points);

    for (let i = 0; i < this.maxParticles; i++) {
      this.velocities.push(new Vector3());
      this.lifetimes.push(0);
    }
  }

  spawn(position: Vector3): void {
    const positions = this.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < this.maxParticles; i++) {
      positions[i * 3] = position.x;
      positions[i * 3 + 1] = position.y;
      positions[i * 3 + 2] = position.z;

      this.velocities[i].set(
        (Math.random() - 0.5) * 3,
        (Math.random() - 0.5) * 3 + 2,
        (Math.random() - 0.5) * 3,
      );
      this.lifetimes[i] = 0.3 + Math.random() * 0.2;
    }
    this.geometry.attributes.position.needsUpdate = true;
    (this.points.material as PointsMaterial).opacity = 1;
  }

  update(dt: number): void {
    let active = false;
    const positions = this.geometry.attributes.position.array as Float32Array;
    const material = this.points.material as PointsMaterial;

    for (let i = 0; i < this.maxParticles; i++) {
      if (this.lifetimes[i] > 0) {
        this.lifetimes[i] -= dt;
        positions[i * 3] += this.velocities[i].x * dt;
        positions[i * 3 + 1] += this.velocities[i].y * dt;
        positions[i * 3 + 2] += this.velocities[i].z * dt;
        this.velocities[i].y -= 9.8 * dt;
        active = true;
      }
    }

    if (!active) {
      material.opacity = Math.max(0, material.opacity - dt * 5);
    } else {
      material.opacity = 1;
    }

    this.geometry.attributes.position.needsUpdate = true;
  }

  destroy(): void {
    this.points.removeFromParent();
    this.geometry.dispose();
    (this.points.material as PointsMaterial).dispose();
  }
}

/**
 * MissionState — active FPS gameplay.
 * Owns the scene, camera, player, collision world, weapon viewmodel, and HUD.
 */
export class MissionState extends GameState {
  private scene: Scene;
  private camera: PerspectiveCamera;
  private player: Player;
  private collisionWorld: CollisionWorld;
  private weaponViewmodel?: WeaponViewmodel;
  private hud?: HUD;
  private sparks?: SparkParticles;
  private cooldowns = new Map<WeaponId, number>();
  private levelGroup: Group;
  private enemyManager?: EnemyManager;
  private goreSystem?: GoreSystem;
  private combatSystem?: CombatSystem;
  private objectiveTracker?: ObjectiveTracker;
  private scoreSystem?: ScoreSystem;
  private finaleWave?: FinaleWave;
  private missionTime = 0;
  objectiveTags: Map<string, Vec3[]> = new Map();

  private shakeTimer = 0;
  private shakeIntensity = 0;
  private lastPlayerHealth = 100;
  private preUpdateEnemies: { enemy: Enemy; pos: Vector3 }[] = [];
  private metroToastShown = false;

  private fadeOverlay: HTMLDivElement | null = null;
  private isExiting = false;
  private exitTimer = 0;

  constructor(context: GameContext) {
    super(context);
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      100,
    );
    this.collisionWorld = new CollisionWorld();
    this.player = new Player(context.getInputManager(), this.collisionWorld);
    this.levelGroup = new Group();
    this.scene.add(this.levelGroup);
  }

  enter(): void {
    console.log('[MissionState] Enter');
    const mission = this.context.getCurrentMission();
    if (!mission) {
      console.error('[MissionState] No current mission set');
      this.context.changeState('overworld');
      return;
    }

    this.clearLevel();
    this.missionTime = 0;
    this.isExiting = false;
    this.exitTimer = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.metroToastShown = false;

    this.weaponViewmodel = new WeaponViewmodel(this.camera);
    this.hud = new HUD();
    this.sparks = new SparkParticles(this.scene);

    const generated = StreetGenerator.generate(mission);
    this.levelGroup.add(generated.group);
    this.collisionWorld = generated.collisionWorld;
    this.player = new Player(this.context.getInputManager(), this.collisionWorld);
    this.player.position.set(
      generated.playerSpawn.x,
      generated.playerSpawn.y,
      generated.playerSpawn.z,
    );
    this.player.yaw = Math.PI;
    this.player.pitch = 0;
    this.objectiveTags = generated.objectiveTags;

    this.enemyManager = new EnemyManager(this.scene, this.collisionWorld);
    for (const spawn of generated.enemySpawns) {
      if (mission.enemyMix.some((m) => m.enemy === spawn.enemy)) {
        this.enemyManager.spawnEnemy(
          spawn.enemy,
          new Vector3(spawn.pos.x, spawn.pos.y, spawn.pos.z),
        );
      }
    }

    const audio = this.context.getAudioManager();
    this.goreSystem = new GoreSystem(this.scene, audio);
    this.objectiveTracker = new ObjectiveTracker(
      mission.objectives,
      generated.objectiveTags,
      audio,
    );

    // Set combat objective target counts based on spawned enemies
    const eBikeCount = generated.enemySpawns.filter(
      (s) => s.enemy === 'e-bike-enforcer',
    ).length;
    this.objectiveTracker.setCombatTargetCount('e-bike-enforcer', eBikeCount);

    this.scoreSystem = new ScoreSystem();
    this.finaleWave = new FinaleWave(generated.finaleSpawns, this.enemyManager);

    this.combatSystem = new CombatSystem(
      this.player,
      this.camera,
      this.collisionWorld,
      this.enemyManager,
      this.goreSystem,
      this.hud,
      this.objectiveTracker,
      this.scoreSystem,
      audio,
    );

    this.lastPlayerHealth = this.player.health;

    this.context.getInputManager().requestPointerLock();
    this.hud.show();
    this.context.getRenderer().setClearColor(0x222222);

    this.createFadeOverlay();
  }

  exit(): void {
    console.log('[MissionState] Exit');
    this.context.getInputManager().exitPointerLock();
    this.hud?.hide();
    this.clearLevel();
    this.weaponViewmodel?.destroy();
    this.sparks?.destroy();
    this.hud?.destroy();
    this.weaponViewmodel = undefined;
    this.sparks = undefined;
    this.hud = undefined;
    this.combatSystem = undefined;
    this.objectiveTracker = undefined;
    this.scoreSystem = undefined;
    this.finaleWave = undefined;
    this.cooldowns.clear();
    this.fadeOverlay?.remove();
    this.fadeOverlay = null;
  }

  update(dt: number): void {
    if (this.isExiting) {
      this.exitTimer -= dt;
      if (this.exitTimer <= 0) {
        this.finishExit();
      }
      return;
    }

    const input = this.context.getInputManager();

    if (input.isActionJustPressed('pause')) {
      this.context.setMissionResult({
        victory: false,
        reclaim: this.scoreSystem!.reclaim,
        metroPressure: this.scoreSystem!.metroPressure,
        enemiesDefeated: this.scoreSystem!.enemiesDefeated,
        objectivesCompleted: this.objectiveTracker!.getObjectives().filter(o => o.state === 'completed').length,
        timeElapsed: this.missionTime,
        rank: 'F',
      });
      this.startExitFade();
      return;
    }

    // Weapon switching — number keys
    if (input.isActionJustPressed('weapon1')) this.weaponViewmodel!.switchTo('sixShooter');
    if (input.isActionJustPressed('weapon2')) this.weaponViewmodel!.switchTo('leafBlower');
    if (input.isActionJustPressed('weapon3')) this.weaponViewmodel!.switchTo('skillet');

    // Weapon switching — mouse wheel
    const wheel = input.getWheelDelta();
    if (wheel !== 0) {
      const weapons: WeaponId[] = ['sixShooter', 'leafBlower', 'skillet'];
      const currentIdx = weapons.indexOf(this.weaponViewmodel!.getCurrentWeapon());
      let newIdx = currentIdx + (wheel > 0 ? 1 : -1);
      newIdx = ((newIdx % weapons.length) + weapons.length) % weapons.length;
      this.weaponViewmodel!.switchTo(weapons[newIdx]);
    }

    // Player movement & look
    this.player.update(dt);

    // Sync camera transform to player
    this.camera.position.copy(this.player.position);
    this.camera.position.y += 1.6; // eye height
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.player.yaw;
    this.camera.rotation.x = this.player.pitch;

    // Maintain correct aspect ratio
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();

    // Weapon bob
    const isMoving =
      input.isActionDown('moveForward') ||
      input.isActionDown('moveBackward') ||
      input.isActionDown('moveLeft') ||
      input.isActionDown('moveRight');
    this.weaponViewmodel!.update(dt, isMoving);

    // Firing
    this.updateCooldowns(dt);
    if (input.isActionDown('fire')) {
      if (this.tryFireWeapon()) {
        const weaponId = this.weaponViewmodel!.getCurrentWeapon();
        const fireResult = this.combatSystem!.fire(weaponId);
        if (fireResult.hitPoint) {
          this.sparks!.spawn(fireResult.hitPoint);
        }
        if (weaponId !== 'skillet') {
          this.hud!.expandCrosshair();
          this.addShake(0.02, 0.05);
        }
      }
    }

    // Interact / repair
    if (input.isActionDown('interact')) {
      const repairReclaim = this.objectiveTracker!.holdInteract(
        dt,
        this.player.position,
        this.player.getForwardVector(),
      );
      if (repairReclaim > 0) {
        this.scoreSystem!.addReclaim(repairReclaim);
      }
    } else {
      this.objectiveTracker!.cancelRepair();
    }

    // Particles & gore
    this.sparks!.update(dt);
    this.goreSystem!.update(dt);

    // Record enemies before update for death detection
    this.preUpdateEnemies = this.enemyManager!.getEnemies().map((e) => ({
      enemy: e,
      pos: e.position.clone(),
    }));

    // Enemies
    this.enemyManager!.update(dt, this.player);

    // Detect enemy deaths and nearby deaths for shake
    for (const pre of this.preUpdateEnemies) {
      if (pre.enemy.isDead()) {
        const dist = pre.pos.distanceTo(this.player.position);
        if (dist < 10) {
          this.addShake(0.06, 0.1);
        }
      }
    }

    // Detect player damage
    if (this.player.health < this.lastPlayerHealth) {
      this.lastPlayerHealth = this.player.health;
      this.context.getAudioManager().playDamageTaken();
      this.addShake(0.15, 0.2);

      // Find closest living enemy as damage source for direction indicator
      let closest: Enemy | null = null;
      let closestDist = Infinity;
      for (const enemy of this.enemyManager!.getEnemies()) {
        if (enemy.isDead() || enemy.state === 'death') continue;
        const d = enemy.position.distanceTo(this.player.position);
        if (d < closestDist) {
          closestDist = d;
          closest = enemy;
        }
      }
      if (closest) {
        this.hud!.flashDamageDirection(
          closest.position.x,
          closest.position.z,
          this.player.position.x,
          this.player.position.z,
          this.player.yaw,
        );
      }
    } else {
      this.lastPlayerHealth = this.player.health;
    }

    // Objectives & score
    this.objectiveTracker!.update(dt);
    this.scoreSystem!.update(dt);

    if (!this.metroToastShown && this.scoreSystem!.metroPressure >= 75) {
      this.metroToastShown = true;
      this.hud!.showToast('Metro Pressure Rising!');
    }

    this.missionTime += dt;

    // Finale wave check
    if (
      !this.finaleWave!.isActive() &&
      this.scoreSystem!.reclaim >= 100 &&
      this.objectiveTracker!.allMajorCompleted()
    ) {
      this.finaleWave!.trigger();
      this.hud!.showToast('FINALE WAVE INCOMING');
    }

    // Screen shake applied to camera offset
    this.applyShake(dt);

    // HUD updates
    this.hud!.update(this.player, this.weaponViewmodel!, dt);
    this.hud!.setReclaim(this.scoreSystem!.reclaim);
    this.hud!.setMetroPressure(this.scoreSystem!.metroPressure);
    this.hud!.setObjectives(this.objectiveTracker!.getObjectives());
    this.hud!.setRepairProgress(this.objectiveTracker!.getRepairProgress());
    this.hud!.showFinaleBanner(this.finaleWave!.isActive());

    const toast = this.objectiveTracker!.getCurrentToast();
    if (toast) {
      this.hud!.showToast(toast);
    } else {
      this.hud!.clearToast();
    }

    // Victory / failure
    if (this.player.health <= 0) {
      this.startExitFade();
      this.endMission(false);
      return;
    }

    if (this.scoreSystem!.isFailure()) {
      this.startExitFade();
      this.endMission(false);
      return;
    }

    if (this.finaleWave!.isActive() && this.finaleWave!.isComplete()) {
      this.startExitFade();
      this.endMission(true);
      return;
    }
  }

  render(): void {
    const renderer = this.context.getRenderer();
    renderer.render(this.scene, this.camera);
  }

  private clearLevel(): void {
    this.enemyManager?.clear();
    this.enemyManager = undefined;
    this.goreSystem?.destroy();
    this.goreSystem = undefined;

    this.levelGroup.traverse((child) => {
      if (child instanceof Mesh) {
        child.geometry.dispose();
        const mat = child.material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose());
        } else {
          mat.dispose();
        }
      }
    });
    while (this.levelGroup.children.length > 0) {
      this.levelGroup.remove(this.levelGroup.children[0]);
    }
    this.collisionWorld.clear();
  }

  private updateCooldowns(dt: number): void {
    for (const [key, value] of this.cooldowns) {
      this.cooldowns.set(key, Math.max(0, value - dt));
    }
  }

  private tryFireWeapon(): boolean {
    const weaponId = this.weaponViewmodel!.getCurrentWeapon();
    const stats = WEAPON_STATS[weaponId];

    const currentCd = this.cooldowns.get(weaponId) ?? 0;
    if (currentCd > 0) return false;

    if (!this.player.consumeAmmo(weaponId, stats.ammoPerShot)) return false;

    this.cooldowns.set(weaponId, stats.cooldown);
    this.weaponViewmodel!.fire();
    return true;
  }

  private endMission(victory: boolean): void {
    const mission = this.context.getCurrentMission();
    if (victory && mission) {
      this.context
        .getProgression()
        .completeMission(mission.id, mission.unlocks, mission.reward.cash);
    }

    const reclaim = this.scoreSystem!.reclaim;
    const rank = this.computeRank(reclaim);
    const result: MissionResult = {
      victory,
      reclaim,
      metroPressure: this.scoreSystem!.metroPressure,
      enemiesDefeated: this.scoreSystem!.enemiesDefeated,
      objectivesCompleted: this.objectiveTracker!.getObjectives().filter(
        (o) => o.state === 'completed',
      ).length,
      timeElapsed: this.missionTime,
      rank,
    };
    this.context.setMissionResult(result);
    // State change is deferred until fade-out completes
  }

  private startExitFade(): void {
    if (this.isExiting) return;
    this.isExiting = true;
    this.exitTimer = 0.55; // >= 0.5s CSS transition
    if (this.fadeOverlay) {
      this.fadeOverlay.style.opacity = '1';
    }
  }

  private finishExit(): void {
    this.context.changeState('results');
  }

  private createFadeOverlay(): void {
    this.fadeOverlay = document.createElement('div');
    this.fadeOverlay.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: #000;
      opacity: 1;
      z-index: 20;
      transition: opacity 0.5s ease-out;
      pointer-events: none;
    `;
    const app = document.getElementById('app');
    if (app) {
      app.appendChild(this.fadeOverlay);
    } else {
      document.body.appendChild(this.fadeOverlay);
    }
    // Trigger fade-out on next frame
    requestAnimationFrame(() => {
      if (this.fadeOverlay) {
        this.fadeOverlay.style.opacity = '0';
      }
    });
  }

  private addShake(intensity: number, duration: number): void {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  private applyShake(dt: number): void {
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      const decay = this.shakeTimer > 0 ? this.shakeTimer / 0.2 : 0;
      const amount = this.shakeIntensity * decay;
      this.camera.position.x += (Math.random() - 0.5) * amount;
      this.camera.position.y += (Math.random() - 0.5) * amount;
      this.camera.position.z += (Math.random() - 0.5) * amount;
      if (this.shakeTimer <= 0) {
        this.shakeIntensity = 0;
      }
    }
  }

  private computeRank(reclaim: number): string {
    if (reclaim >= 100) return 'S';
    if (reclaim >= 90) return 'A';
    if (reclaim >= 80) return 'B';
    if (reclaim >= 70) return 'C';
    if (reclaim >= 60) return 'D';
    return 'F';
  }
}
