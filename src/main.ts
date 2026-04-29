import * as THREE from "three";
import "./styles.css";

type WeaponId = "pistol" | "blower" | "skillet";
type EnemyType = "condo-cultist" | "e-bike-enforcer" | "vendor-ghoul";
type GameMode = "overworld" | "mission";

type WeaponDefinition = {
  id: WeaponId;
  name: string;
  range: number;
  damage: number;
  cooldown: number;
  ammoCost: number;
  spread: number;
  push: number;
};

type ObjectiveState = {
  dinerSignRepaired: boolean;
  kiosksDestroyed: number;
  trailEnemiesDefeated: number;
  trailCleared: boolean;
  finaleStarted: boolean;
  finaleCleared: boolean;
};

type Enemy = {
  id: string;
  type: EnemyType;
  name: string;
  sprite: THREE.Sprite;
  health: number;
  maxHealth: number;
  speed: number;
  damage: number;
  attackRange: number;
  attackCooldown: number;
  cooldownLeft: number;
  alive: boolean;
  trailTarget: boolean;
};

type Destructible = {
  id: string;
  group: THREE.Group;
  health: number;
  destroyed: boolean;
  reclaimValue: number;
};

type Particle = {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
};

type Progress = {
  firstMissionComplete: boolean;
  secondNodeUnlocked: boolean;
};

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("Missing #app root.");
}

const appRoot = app;

const weapons: Record<WeaponId, WeaponDefinition> = {
  pistol: {
    id: "pistol",
    name: "Yard Sale Six-Shooter",
    range: 46,
    damage: 34,
    cooldown: 0.28,
    ammoCost: 1,
    spread: 0.012,
    push: 2.2,
  },
  blower: {
    id: "blower",
    name: "Leaf Blower Of Judgment",
    range: 15,
    damage: 18,
    cooldown: 0.16,
    ammoCost: 2,
    spread: 0.08,
    push: 7.5,
  },
  skillet: {
    id: "skillet",
    name: "Cast-Iron Skillet",
    range: 3.4,
    damage: 62,
    cooldown: 0.48,
    ammoCost: 0,
    spread: 0.03,
    push: 4.5,
  },
};

const progressKey = "hogback-holdout-progress-v1";
let mode: GameMode = "overworld";
let currentMission: MissionGame | null = null;
let progress = loadProgress();

function loadProgress(): Progress {
  const fallback: Progress = { firstMissionComplete: false, secondNodeUnlocked: false };
  try {
    const raw = localStorage.getItem(progressKey);
    if (!raw) {
      return fallback;
    }
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

function saveProgress(): void {
  localStorage.setItem(progressKey, JSON.stringify(progress));
}

function renderOverworld(): void {
  mode = "overworld";
  currentMission?.dispose();
  currentMission = null;

  appRoot.innerHTML = `
    <main class="screen overworld">
      <section class="panel">
        <h1 class="title">Hogback Holdout</h1>
        <p class="subtitle">
          Pick a route through the Hogback Corridor, kick the gloss off downtown, and fill the Reclaim meter before the Metro Line takes the block.
        </p>
        <div class="mission-card">
          <div class="stat-line"><strong>Node</strong><span>Toast Lab Takedown</span></div>
          <div class="stat-line"><strong>District</strong><span>Old Hogback Square</span></div>
          <div class="stat-line"><strong>Loadout</strong><span>Pistol, Blower, Skillet</span></div>
          <div class="stat-line"><strong>Status</strong><span>${progress.firstMissionComplete ? "Cleared" : "Ready"}</span></div>
          <button class="primary-button" id="startMission">Start Mission</button>
          <button class="secondary-button" id="resetProgress">Reset Progress</button>
        </div>
      </section>
      <section class="map" aria-label="Hogback Corridor overworld map">
        <button class="map-node playable" id="nodeOne" style="left: 17%; top: 58%;">Toast Lab<br/>Takedown</button>
        <div class="map-node ${progress.secondNodeUnlocked ? "unlocked" : "locked"}" style="left: 47%; top: 38%;">
          Mural<br/>Defense
        </div>
        <div class="map-node locked" style="left: 72%; top: 55%;">Trail<br/>Court</div>
      </section>
    </main>
  `;

  document.querySelector<HTMLButtonElement>("#startMission")?.addEventListener("click", startMission);
  document.querySelector<HTMLButtonElement>("#nodeOne")?.addEventListener("click", startMission);
  document.querySelector<HTMLButtonElement>("#resetProgress")?.addEventListener("click", () => {
    progress = { firstMissionComplete: false, secondNodeUnlocked: false };
    saveProgress();
    renderOverworld();
  });
}

function startMission(): void {
  mode = "mission";
  appRoot.innerHTML = "";
  currentMission = new MissionGame(appRoot, (won) => {
    if (won) {
      progress.firstMissionComplete = true;
      progress.secondNodeUnlocked = true;
      saveProgress();
    }
    renderOverworld();
  });
}

class MissionGame {
  private readonly root = document.createElement("div");
  private readonly renderer = new THREE.WebGLRenderer({ antialias: false });
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(76, window.innerWidth / window.innerHeight, 0.1, 180);
  private readonly clock = new THREE.Clock();
  private readonly raycaster = new THREE.Raycaster();
  private readonly keys = new Set<string>();
  private readonly enemies: Enemy[] = [];
  private readonly destructibles: Destructible[] = [];
  private readonly particles: Particle[] = [];
  private readonly splatters: THREE.Mesh[] = [];
  private readonly interactables: THREE.Object3D[] = [];

  private health = 100;
  private pistolAmmo = 72;
  private blowerFuel = 100;
  private reclaim = 0;
  private metro = 0;
  private yaw = 0;
  private pitch = 0;
  private weapon: WeaponId = "pistol";
  private weaponCooldown = 0;
  private ended = false;
  private promptText = "";
  private objectiveState: ObjectiveState = {
    dinerSignRepaired: false,
    kiosksDestroyed: 0,
    trailEnemiesDefeated: 0,
    trailCleared: false,
    finaleStarted: false,
    finaleCleared: false,
  };

  private hudHealth!: HTMLSpanElement;
  private hudAmmo!: HTMLSpanElement;
  private hudWeapon!: HTMLDivElement;
  private hudReclaim!: HTMLDivElement;
  private hudMetro!: HTMLDivElement;
  private hudPrompt!: HTMLDivElement;
  private hudObjectives!: HTMLDivElement;

  private readonly onResize = (): void => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    const key = event.key.toLowerCase();
    this.keys.add(key);
    if (key === "1") this.weapon = "pistol";
    if (key === "2") this.weapon = "blower";
    if (key === "3") this.weapon = "skillet";
    if (key === "e") this.tryInteract();
    if (key === "escape" && document.pointerLockElement) document.exitPointerLock();
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.key.toLowerCase());
  };

  private readonly onMouseMove = (event: MouseEvent): void => {
    if (document.pointerLockElement !== this.renderer.domElement || this.ended) return;
    this.yaw -= event.movementX * 0.0022;
    this.pitch -= event.movementY * 0.0018;
    this.pitch = Math.max(-0.68, Math.min(0.62, this.pitch));
  };

  private readonly onMouseDown = (): void => {
    if (this.ended) return;
    if (document.pointerLockElement !== this.renderer.domElement) {
      this.renderer.domElement.requestPointerLock();
      return;
    }
    this.attack();
  };

  constructor(parent: HTMLElement, private readonly onExit: (won: boolean) => void) {
    this.root.className = "game";
    parent.appendChild(this.root);
    this.setupRenderer();
    this.setupHud();
    this.buildScene();
    this.bindEvents();
    this.updateHud();
    this.loop();
  }

  dispose(): void {
    window.removeEventListener("resize", this.onResize);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("mousemove", this.onMouseMove);
    window.removeEventListener("mousedown", this.onMouseDown);
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.renderer.dispose();
    this.root.remove();
  }

  private setupRenderer(): void {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(0x171912);
    this.root.appendChild(this.renderer.domElement);
  }

  private setupHud(): void {
    const hud = document.createElement("div");
    hud.className = "hud";
    hud.innerHTML = `
      <div class="hud-top">
        <span class="hud-chip">Health <span id="health">100</span></span>
        <span class="hud-chip">Ammo <span id="ammo">72</span></span>
        <span class="hud-chip">1 Pistol</span>
        <span class="hud-chip">2 Blower</span>
        <span class="hud-chip">3 Skillet</span>
        <div class="meter" aria-label="Reclaim meter"><div class="meter-fill reclaim" id="reclaimFill"></div></div>
        <div class="meter" aria-label="Metro pressure"><div class="meter-fill metro" id="metroFill"></div></div>
      </div>
      <div class="objectives" id="objectives"></div>
      <div class="hud-bottom">
        <div class="hud-chip">WASD Move | Mouse Aim | Click Fire | E Use</div>
      </div>
      <div class="crosshair"></div>
      <div class="prompt hidden" id="prompt"></div>
      <div class="weapon-card" id="weaponCard"></div>
    `;
    this.root.appendChild(hud);

    this.hudHealth = hud.querySelector("#health") as HTMLSpanElement;
    this.hudAmmo = hud.querySelector("#ammo") as HTMLSpanElement;
    this.hudReclaim = hud.querySelector("#reclaimFill") as HTMLDivElement;
    this.hudMetro = hud.querySelector("#metroFill") as HTMLDivElement;
    this.hudPrompt = hud.querySelector("#prompt") as HTMLDivElement;
    this.hudObjectives = hud.querySelector("#objectives") as HTMLDivElement;
    this.hudWeapon = hud.querySelector("#weaponCard") as HTMLDivElement;
  }

  private bindEvents(): void {
    window.addEventListener("resize", this.onResize);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("mousemove", this.onMouseMove);
    window.addEventListener("mousedown", this.onMouseDown);
  }

  private buildScene(): void {
    this.scene.fog = new THREE.Fog(0x171912, 22, 132);
    this.camera.position.set(0, 1.7, 8);
    this.camera.rotation.order = "YXZ";

    const hemi = new THREE.HemisphereLight(0xfff2c2, 0x38442e, 2.4);
    this.scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffdf88, 1.8);
    sun.position.set(-10, 16, 8);
    this.scene.add(sun);

    this.addStreet();
    this.addBuildings();
    this.addObjectives();
    this.spawnInitialEnemies();
    this.addSign("OLD HOGBACK SQUARE", new THREE.Vector3(0, 4.2, 3), 4.8, "#ddc16f", "#11130f");
    this.addSign("CLEAR THE BLOCK", new THREE.Vector3(0, 2.6, -104), 4.5, "#f04b35", "#fff4d5");
  }

  private addStreet(): void {
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 128),
      new THREE.MeshStandardMaterial({ color: 0x3a3d38, roughness: 0.96 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.z = -48;
    this.scene.add(road);

    const centerLineMaterial = new THREE.MeshBasicMaterial({ color: 0xddc16f });
    for (let z = 2; z > -104; z -= 12) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 4), centerLineMaterial);
      stripe.position.set(0, 0.018, z);
      this.scene.add(stripe);
    }

    const sidewalkMaterial = new THREE.MeshStandardMaterial({ color: 0x777668, roughness: 0.9 });
    const leftWalk = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 128), sidewalkMaterial);
    leftWalk.rotation.x = -Math.PI / 2;
    leftWalk.position.set(-9.2, 0.01, -48);
    this.scene.add(leftWalk);

    const rightWalk = leftWalk.clone();
    rightWalk.position.x = 9.2;
    this.scene.add(rightWalk);

    const bikePath = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 128),
      new THREE.MeshStandardMaterial({ color: 0x2c6044, roughness: 0.95 })
    );
    bikePath.rotation.x = -Math.PI / 2;
    bikePath.position.set(6.1, 0.025, -48);
    this.scene.add(bikePath);

    for (let z = -4; z > -102; z -= 10) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.45, 1.2, 6),
        new THREE.MeshStandardMaterial({ color: 0xf05a28, roughness: 0.8 })
      );
      cone.position.set(z % 20 === 0 ? -5.4 : 5.4, 0.6, z);
      this.scene.add(cone);
    }
  }

  private addBuildings(): void {
    const localColors = [0x7e4232, 0x476b58, 0x9c7b3c, 0x31546f];
    const metroColors = [0xe8e5da, 0x25272d, 0x48a9a6, 0xb98b8c];
    for (let i = 0; i < 12; i += 1) {
      const z = -2 - i * 9;
      const local = new THREE.Mesh(
        new THREE.BoxGeometry(4.5, 3.4 + (i % 3), 5.8),
        new THREE.MeshStandardMaterial({ color: localColors[i % localColors.length], roughness: 0.88 })
      );
      local.position.set(-13, local.geometry.parameters.height / 2, z);
      this.scene.add(local);

      const metro = new THREE.Mesh(
        new THREE.BoxGeometry(4.8, 4.2 + (i % 4), 5.8),
        new THREE.MeshStandardMaterial({ color: metroColors[i % metroColors.length], roughness: 0.5 })
      );
      metro.position.set(13, metro.geometry.parameters.height / 2, z - 2);
      this.scene.add(metro);
    }

    this.addSign("MARNIE'S DINER", new THREE.Vector3(-9.9, 3.2, -16), 2.8, "#f04b35", "#fff4d5");
    this.addSign("LUXE LOFTS SOON", new THREE.Vector3(9.7, 3.6, -34), 2.6, "#11130f", "#f5edd8");
    this.addSign("PAID IN EXPOSURE", new THREE.Vector3(-9.7, 3.2, -58), 2.6, "#31546f", "#f5edd8");
    this.addSign("TRAIL SPEED ZONE", new THREE.Vector3(6.1, 2.2, -72), 2.4, "#2c6044", "#f5edd8");
  }

  private addObjectives(): void {
    const dinerSign = new THREE.Group();
    const postMaterial = new THREE.MeshStandardMaterial({ color: 0x4d2f24, roughness: 0.8 });
    const boardMaterial = new THREE.MeshStandardMaterial({ color: 0x43251e, roughness: 0.9 });
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.4, 0.35), postMaterial);
    post.position.y = 1.2;
    dinerSign.add(post);
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 0.25), boardMaterial);
    board.position.y = 2.6;
    board.userData.kind = "diner-sign";
    dinerSign.add(board);
    dinerSign.position.set(-6.6, 0, -14);
    dinerSign.userData.kind = "diner-sign";
    this.interactables.push(dinerSign);
    this.scene.add(dinerSign);
    this.addSign("SIGN BUSTED\nPRESS E", new THREE.Vector3(-6.6, 3.35, -14), 2.4, "#ddc16f", "#11130f");

    const kioskPositions = [
      new THREE.Vector3(4.6, 0, -29),
      new THREE.Vector3(7.3, 0, -50),
      new THREE.Vector3(4.4, 0, -70),
    ];

    kioskPositions.forEach((position, index) => {
      const kiosk = new THREE.Group();
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(1.35, 2.2, 0.8),
        new THREE.MeshStandardMaterial({ color: 0xf5edd8, roughness: 0.5 })
      );
      base.position.y = 1.1;
      base.userData.kind = "kiosk";
      base.userData.id = `kiosk-${index}`;
      kiosk.add(base);
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 0.25, 1.05),
        new THREE.MeshStandardMaterial({ color: 0x11130f, roughness: 0.45 })
      );
      cap.position.y = 2.32;
      cap.userData.kind = "kiosk";
      cap.userData.id = `kiosk-${index}`;
      kiosk.add(cap);
      kiosk.position.copy(position);
      kiosk.userData.kind = "kiosk";
      kiosk.userData.id = `kiosk-${index}`;
      this.scene.add(kiosk);
      this.addSign("LEASE\nNOW", new THREE.Vector3(position.x, 2.85, position.z), 1.45, "#11130f", "#f5edd8");
      this.destructibles.push({ id: `kiosk-${index}`, group: kiosk, health: 70, destroyed: false, reclaimValue: 12 });
    });
  }

  private spawnInitialEnemies(): void {
    this.spawnEnemy("condo-cultist", new THREE.Vector3(-2.5, 1.5, -18));
    this.spawnEnemy("condo-cultist", new THREE.Vector3(2.5, 1.5, -24));
    this.spawnEnemy("vendor-ghoul", new THREE.Vector3(-4.5, 1.5, -39));
    this.spawnEnemy("e-bike-enforcer", new THREE.Vector3(5.8, 1.5, -49), true);
    this.spawnEnemy("e-bike-enforcer", new THREE.Vector3(6.4, 1.5, -62), true);
    this.spawnEnemy("vendor-ghoul", new THREE.Vector3(-3.6, 1.5, -76));
    this.spawnEnemy("e-bike-enforcer", new THREE.Vector3(6.2, 1.5, -83), true);
  }

  private spawnFinaleWave(): void {
    this.objectiveState.finaleStarted = true;
    this.spawnEnemy("condo-cultist", new THREE.Vector3(-4.6, 1.5, -92));
    this.spawnEnemy("condo-cultist", new THREE.Vector3(1.2, 1.5, -94));
    this.spawnEnemy("vendor-ghoul", new THREE.Vector3(5.4, 1.5, -91));
    this.spawnEnemy("e-bike-enforcer", new THREE.Vector3(6.4, 1.5, -101), false);
    this.showToast("Finale wave: the concept brunch permits have arrived.");
  }

  private spawnEnemy(type: EnemyType, position: THREE.Vector3, trailTarget = false): void {
    const stats = {
      "condo-cultist": { name: "Condo Cultist", health: 82, speed: 2.0, damage: 9, range: 1.9, cooldown: 1.0, color: "#f04b35" },
      "e-bike-enforcer": { name: "E-Bike Enforcer", health: 62, speed: 4.6, damage: 13, range: 2.1, cooldown: 0.88, color: "#48a9a6" },
      "vendor-ghoul": { name: "Vendor Ghoul", health: 54, speed: 1.55, damage: 7, range: 6.2, cooldown: 1.35, color: "#ddc16f" },
    } satisfies Record<EnemyType, { name: string; health: number; speed: number; damage: number; range: number; cooldown: number; color: string }>;

    const data = stats[type];
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.makeEnemyTexture(data.name, data.color), transparent: true }));
    sprite.position.copy(position);
    sprite.scale.set(type === "e-bike-enforcer" ? 2.3 : 2.1, type === "vendor-ghoul" ? 2.9 : 3.1, 1);
    sprite.userData.kind = "enemy";
    sprite.userData.id = `${type}-${this.enemies.length}`;
    this.scene.add(sprite);

    this.enemies.push({
      id: sprite.userData.id,
      type,
      name: data.name,
      sprite,
      health: data.health,
      maxHealth: data.health,
      speed: data.speed,
      damage: data.damage,
      attackRange: data.range,
      attackCooldown: data.cooldown,
      cooldownLeft: Math.random() * 0.35,
      alive: true,
      trailTarget,
    });
  }

  private loop = (): void => {
    if (mode !== "mission" || this.ended) return;
    const delta = Math.min(this.clock.getDelta(), 0.05);
    this.weaponCooldown = Math.max(0, this.weaponCooldown - delta);
    this.updateCamera();
    this.updateMovement(delta);
    this.updateEnemies(delta);
    this.updateParticles(delta);
    this.updateMissionPressure(delta);
    this.checkObjectiveCompletion();
    this.updatePrompt();
    this.updateHud();
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(this.loop);
  };

  private updateCamera(): void {
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }

  private updateMovement(delta: number): void {
    const move = new THREE.Vector3();
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

    if (this.keys.has("w")) move.add(forward);
    if (this.keys.has("s")) move.sub(forward);
    if (this.keys.has("d")) move.add(right);
    if (this.keys.has("a")) move.sub(right);

    if (move.lengthSq() > 0) {
      move.normalize();
      const speed = this.keys.has("shift") ? 8.8 : 6.1;
      this.camera.position.addScaledVector(move, speed * delta);
    }

    this.camera.position.x = THREE.MathUtils.clamp(this.camera.position.x, -7.5, 7.5);
    this.camera.position.z = THREE.MathUtils.clamp(this.camera.position.z, -106, 9);
    this.camera.position.y = 1.7;
  }

  private updateEnemies(delta: number): void {
    const playerPos = this.camera.position;
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;

      enemy.cooldownLeft = Math.max(0, enemy.cooldownLeft - delta);
      const toPlayer = playerPos.clone().sub(enemy.sprite.position);
      toPlayer.y = 0;
      const distance = toPlayer.length();

      if (distance > enemy.attackRange) {
        const direction = toPlayer.normalize();
        const laneCorrection = enemy.type === "e-bike-enforcer" ? new THREE.Vector3(6.2 - enemy.sprite.position.x, 0, 0).multiplyScalar(0.22) : new THREE.Vector3();
        enemy.sprite.position.addScaledVector(direction.add(laneCorrection).normalize(), enemy.speed * delta);
      } else if (enemy.cooldownLeft <= 0) {
        this.takeDamage(enemy.damage);
        enemy.cooldownLeft = enemy.attackCooldown;
        this.spawnImpactText(enemy.type === "vendor-ghoul" ? "SYNERGY!" : "WHAM!", this.camera.position.clone().add(new THREE.Vector3(0, 0.3, -1)), "#f04b35");
      }
    }
  }

  private updateParticles(delta: number): void {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const particle = this.particles[i];
      particle.life -= delta;
      particle.velocity.y -= 7.5 * delta;
      particle.mesh.position.addScaledVector(particle.velocity, delta);
      particle.mesh.rotation.x += delta * 8;
      particle.mesh.rotation.y += delta * 11;
      if (particle.life <= 0 || particle.mesh.position.y < -0.2) {
        this.scene.remove(particle.mesh);
        this.particles.splice(i, 1);
      }
    }

    while (this.splatters.length > 42) {
      const splatter = this.splatters.shift();
      if (splatter) this.scene.remove(splatter);
    }
  }

  private updateMissionPressure(delta: number): void {
    this.metro = Math.min(100, this.metro + delta * (this.objectiveState.finaleStarted ? 2.1 : 1.25));
    if (this.metro >= 100) {
      this.endMission(false, "The Metro Line paved the block in scented concrete.");
    }
  }

  private checkObjectiveCompletion(): void {
    const trailTotal = 3;
    if (!this.objectiveState.trailCleared && this.objectiveState.trailEnemiesDefeated >= trailTotal) {
      this.addReclaim(16);
      this.objectiveState.trailCleared = true;
      this.showToast("Trail crossing cleared. The bell tyrants are off the map.");
    }

    const allCoreObjectives =
      this.objectiveState.dinerSignRepaired &&
      this.objectiveState.kiosksDestroyed >= 3 &&
      this.objectiveState.trailEnemiesDefeated >= trailTotal;

    if (allCoreObjectives && this.reclaim < 72) {
      this.addReclaim(72 - this.reclaim);
    }

    if (allCoreObjectives && !this.objectiveState.finaleStarted && this.enemies.filter((enemy) => enemy.alive).length <= 2) {
      this.spawnFinaleWave();
    }

    if (this.objectiveState.finaleStarted && !this.objectiveState.finaleCleared) {
      const alive = this.enemies.some((enemy) => enemy.alive);
      if (!alive) {
        this.objectiveState.finaleCleared = true;
        this.addReclaim(100 - this.reclaim);
        this.endMission(true, "Old Hogback Square is ugly, loud, and locally owned again.");
      }
    }
  }

  private attack(): void {
    const definition = weapons[this.weapon];
    if (this.weaponCooldown > 0) return;
    if (definition.ammoCost > 0 && !this.hasAmmo(definition)) {
      this.showToast("Dry as a city council packet.");
      this.weaponCooldown = 0.2;
      return;
    }

    this.consumeAmmo(definition);
    this.weaponCooldown = definition.cooldown;
    this.camera.rotation.set(
      this.pitch + (Math.random() - 0.5) * definition.spread,
      this.yaw + (Math.random() - 0.5) * definition.spread,
      0
    );
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    this.raycaster.far = definition.range;

    const targetObjects: THREE.Object3D[] = [];
    for (const enemy of this.enemies) {
      if (enemy.alive) targetObjects.push(enemy.sprite);
    }
    for (const destructible of this.destructibles) {
      if (!destructible.destroyed) targetObjects.push(...destructible.group.children);
    }

    const hits = this.raycaster.intersectObjects(targetObjects, false);
    if (hits.length === 0) {
      this.spawnImpactText("MISS", this.camera.position.clone().add(this.raycaster.ray.direction.clone().multiplyScalar(5)), "#ddc16f");
      return;
    }

    const hit = hits[0];
    const enemy = this.enemies.find((candidate) => candidate.sprite === hit.object);
    if (enemy) {
      this.damageEnemy(enemy, definition.damage, definition.push, hit.point);
      return;
    }

    const kioskId = hit.object.userData.id as string | undefined;
    if (kioskId) {
      const destructible = this.destructibles.find((candidate) => candidate.id === kioskId);
      if (destructible) this.damageDestructible(destructible, definition.damage, hit.point);
    }
  }

  private hasAmmo(definition: WeaponDefinition): boolean {
    if (definition.id === "pistol") return this.pistolAmmo >= definition.ammoCost;
    if (definition.id === "blower") return this.blowerFuel >= definition.ammoCost;
    return true;
  }

  private consumeAmmo(definition: WeaponDefinition): void {
    if (definition.id === "pistol") this.pistolAmmo = Math.max(0, this.pistolAmmo - definition.ammoCost);
    if (definition.id === "blower") this.blowerFuel = Math.max(0, this.blowerFuel - definition.ammoCost);
  }

  private damageEnemy(enemy: Enemy, damage: number, push: number, point: THREE.Vector3): void {
    enemy.health -= damage;
    const away = enemy.sprite.position.clone().sub(this.camera.position);
    away.y = 0;
    if (away.lengthSq() > 0) {
      enemy.sprite.position.addScaledVector(away.normalize(), push * 0.18);
    }
    this.spawnGore(point, enemy.type, enemy.health <= 0 ? 13 : 5);
    this.spawnImpactText(`${Math.max(0, Math.ceil(enemy.health))}`, enemy.sprite.position.clone().add(new THREE.Vector3(0, 1.1, 0)), "#fff4d5");
    if (enemy.health <= 0) {
      this.killEnemy(enemy);
    }
  }

  private killEnemy(enemy: Enemy): void {
    enemy.alive = false;
    this.scene.remove(enemy.sprite);
    this.spawnGore(enemy.sprite.position, enemy.type, enemy.type === "e-bike-enforcer" ? 21 : 17);
    this.addReclaim(enemy.type === "vendor-ghoul" ? 7 : 6);
    if (enemy.trailTarget) {
      this.objectiveState.trailEnemiesDefeated += 1;
    }
  }

  private damageDestructible(destructible: Destructible, damage: number, point: THREE.Vector3): void {
    destructible.health -= damage;
    this.spawnDebris(point, "#f5edd8", 8);
    if (destructible.health <= 0 && !destructible.destroyed) {
      destructible.destroyed = true;
      destructible.group.visible = false;
      this.objectiveState.kiosksDestroyed += 1;
      this.addReclaim(destructible.reclaimValue);
      this.spawnGore(destructible.group.position.clone().add(new THREE.Vector3(0, 1, 0)), "condo-cultist", 8);
      this.showToast("Leasing kiosk composted.");
    }
  }

  private tryInteract(): void {
    const diner = this.interactables.find((object) => object.userData.kind === "diner-sign");
    if (!diner || this.objectiveState.dinerSignRepaired) return;
    const distance = diner.position.distanceTo(this.camera.position);
    if (distance <= 4.2) {
      this.objectiveState.dinerSignRepaired = true;
      diner.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.material = new THREE.MeshStandardMaterial({ color: 0xddc16f, roughness: 0.7 });
        }
      });
      this.addReclaim(20);
      this.showToast("Marnie's sign is crooked, bright, and back in business.");
    }
  }

  private updatePrompt(): void {
    const diner = this.interactables.find((object) => object.userData.kind === "diner-sign");
    if (diner && !this.objectiveState.dinerSignRepaired && diner.position.distanceTo(this.camera.position) <= 4.2) {
      this.promptText = "Press E to repair Marnie's busted diner sign";
    } else if (document.pointerLockElement !== this.renderer.domElement) {
      this.promptText = "Click the game to lock mouse and start raising trouble";
    } else {
      this.promptText = "";
    }
  }

  private takeDamage(amount: number): void {
    this.health = Math.max(0, this.health - amount);
    this.metro = Math.min(100, this.metro + amount * 0.12);
    if (this.health <= 0) {
      this.endMission(false, "The block held a candlelight brunch over your remains.");
    }
  }

  private addReclaim(amount: number): void {
    this.reclaim = Math.min(100, this.reclaim + amount);
    this.metro = Math.max(0, this.metro - amount * 0.22);
  }

  private updateHud(): void {
    this.hudHealth.textContent = `${Math.ceil(this.health)}`;
    const ammo = this.weapon === "pistol" ? this.pistolAmmo : this.weapon === "blower" ? this.blowerFuel : "INF";
    this.hudAmmo.textContent = `${ammo}`;
    this.hudWeapon.textContent = weapons[this.weapon].name;
    this.hudReclaim.style.width = `${this.reclaim}%`;
    this.hudMetro.style.width = `${this.metro}%`;
    this.hudPrompt.textContent = this.promptText;
    this.hudPrompt.classList.toggle("hidden", this.promptText.length === 0);
    this.hudObjectives.innerHTML = `
      ${this.objectiveLine("Repair Marnie's diner sign", this.objectiveState.dinerSignRepaired)}
      ${this.objectiveLine(`Destroy leasing kiosks (${this.objectiveState.kiosksDestroyed}/3)`, this.objectiveState.kiosksDestroyed >= 3)}
      ${this.objectiveLine(`Clear trail crossing (${this.objectiveState.trailEnemiesDefeated}/3)`, this.objectiveState.trailEnemiesDefeated >= 3)}
      ${this.objectiveLine("Survive the finale wave", this.objectiveState.finaleCleared, !this.objectiveState.finaleStarted)}
    `;
  }

  private objectiveLine(label: string, done: boolean, muted = false): string {
    const suffix = done ? "DONE" : muted ? "WAIT" : "OPEN";
    return `<div class="objective ${done ? "done" : ""}"><span>${label}</span><strong>${suffix}</strong></div>`;
  }

  private endMission(won: boolean, message: string): void {
    if (this.ended) return;
    this.ended = true;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
      <section class="dialog">
        <h2>${won ? "Block Reclaimed" : "Metro Wins"}</h2>
        <p>${message}</p>
        <div class="stat-line"><strong>Reclaim</strong><span>${Math.round(this.reclaim)}%</span></div>
        <div class="stat-line"><strong>Metro Pressure</strong><span>${Math.round(this.metro)}%</span></div>
        <div class="stat-line"><strong>Rank</strong><span>${won ? this.rankName() : "Metro-Friendly"}</span></div>
        <button class="primary-button" id="returnMap">${won ? "Return To Map" : "Try From Map"}</button>
      </section>
    `;
    this.root.appendChild(overlay);
    overlay.querySelector<HTMLButtonElement>("#returnMap")?.addEventListener("click", () => this.onExit(won));
  }

  private rankName(): string {
    if (this.metro < 25 && this.health > 70) return "Local Menace";
    if (this.metro < 45) return "Block Captain";
    if (this.health > 30) return "Porch Defender";
    return "Concerned Citizen";
  }

  private showToast(text: string): void {
    this.promptText = text;
    window.setTimeout(() => {
      if (this.promptText === text) this.promptText = "";
    }, 1800);
  }

  private spawnGore(position: THREE.Vector3, type: EnemyType, count: number): void {
    const color = type === "e-bike-enforcer" ? "#b7182d" : type === "vendor-ghoul" ? "#c42135" : "#9d111f";
    this.spawnDebris(position, color, count);

    const splatter = new THREE.Mesh(
      new THREE.CircleGeometry(0.45 + Math.random() * 0.7, 11),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0.72 })
    );
    splatter.rotation.x = -Math.PI / 2;
    splatter.rotation.z = Math.random() * Math.PI;
    splatter.position.set(position.x + (Math.random() - 0.5) * 0.6, 0.035, position.z + (Math.random() - 0.5) * 0.6);
    this.scene.add(splatter);
    this.splatters.push(splatter);
  }

  private spawnDebris(position: THREE.Vector3, color: string, count: number): void {
    const material = new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: 0.75 });
    for (let i = 0; i < count; i += 1) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), material);
      mesh.position.copy(position);
      const velocity = new THREE.Vector3((Math.random() - 0.5) * 6, Math.random() * 5 + 1.8, (Math.random() - 0.5) * 6);
      this.scene.add(mesh);
      this.particles.push({ mesh, velocity, life: 0.8 + Math.random() * 0.55 });
    }
  }

  private spawnImpactText(text: string, position: THREE.Vector3, color: string): void {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.makeTextTexture(text, color, "#11130f"), transparent: true }));
    sprite.position.copy(position);
    sprite.scale.set(1.4, 0.48, 1);
    this.scene.add(sprite);
    const mesh = sprite as unknown as THREE.Mesh;
    this.particles.push({ mesh, velocity: new THREE.Vector3(0, 1.1, 0), life: 0.45 });
  }

  private addSign(text: string, position: THREE.Vector3, width: number, background: string, foreground: string): void {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.makeTextTexture(text, foreground, background), transparent: true }));
    sprite.position.copy(position);
    sprite.scale.set(width, width * 0.34, 1);
    this.scene.add(sprite);
  }

  private makeEnemyTexture(name: string, color: string): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 384;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not create enemy texture context.");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(0,0,0,0)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = color;
    ctx.strokeStyle = "#11130f";
    ctx.lineWidth = 12;
    roundedRect(ctx, 54, 72, 148, 230, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff4d5";
    ctx.beginPath();
    ctx.arc(99, 145, 13, 0, Math.PI * 2);
    ctx.arc(157, 145, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#11130f";
    ctx.fillRect(95, 142, 9, 9);
    ctx.fillRect(153, 142, 9, 9);
    ctx.fillStyle = "#11130f";
    ctx.fillRect(92, 212, 72, 13);
    ctx.fillStyle = "#f5edd8";
    ctx.font = "bold 22px Arial";
    ctx.textAlign = "center";
    wrapCanvasText(ctx, name.toUpperCase(), 128, 335, 210, 24);
    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    return texture;
  }

  private makeTextTexture(text: string, foreground: string, background: string): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not create text texture context.");
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = background;
    roundedRect(ctx, 8, 8, 496, 144, 12);
    ctx.fill();
    ctx.strokeStyle = "#11130f";
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = foreground;
    ctx.font = "900 42px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const lines = text.split("\n");
    lines.forEach((line, index) => {
      ctx.fillText(line, 256, 80 + (index - (lines.length - 1) / 2) * 46, 470);
    });
    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    return texture;
  }
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number): void {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapCanvasText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number): void {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  lines.forEach((line, index) => {
    ctx.fillText(line, x, y + index * lineHeight, maxWidth);
  });
}

if (new URLSearchParams(window.location.search).get("mission") === "1") {
  startMission();
} else {
  renderOverworld();
}
