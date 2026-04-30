import type { Player } from '../player/Player';
import type { WeaponViewmodel } from '../weapons/WeaponViewmodel';
import type { TrackedObjective } from '../mission/Objectives';

type ToastItem = {
  text: string;
  timer: number;
  duration: number;
};

/**
 * HUD renders a retro-styled HTML overlay on top of the canvas.
 * Shows health, ammo, crosshair, reclaim/metro bars, objectives,
 * hit markers, finale banner, repair progress, damage direction,
 * and animated toast notifications.
 */
export class HUD {
  private container: HTMLDivElement;
  private healthEl: HTMLDivElement;
  private ammoEl: HTMLDivElement;
  private weaponNameEl: HTMLDivElement;
  private crosshairGroup: HTMLDivElement;
  private crosshairLines: HTMLDivElement[] = [];
  private reclaimBarContainer: HTMLDivElement;
  private reclaimBarFill: HTMLDivElement;
  private metroBarContainer: HTMLDivElement;
  private metroBarFill: HTMLDivElement;
  private objectiveListEl: HTMLDivElement;
  private toastEl: HTMLDivElement;
  private finaleBannerEl: HTMLDivElement;
  private repairBarContainer: HTMLDivElement;
  private repairBarFill: HTMLDivElement;
  private damageIndicators: HTMLDivElement[] = [];
  private hitMarkerTimer = 0;
  private crosshairExpandTimer = 0;
  private damageFlashTimer = 0;

  private lastHealth = -1;
  private lastAmmo = -1;
  private lastWeaponName = '';
  private lastReclaim = -1;
  private lastMetro = -1;
  private lastObjectivesJson = '';
  private lastRepairProgress = -1;

  private toastQueue: ToastItem[] = [];

  constructor() {
    this.container = document.createElement('div');
    this.container.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 10;
    `;

    this.healthEl = document.createElement('div');
    this.healthEl.style.cssText = `
      position: absolute;
      bottom: 20px;
      left: 20px;
      font-family: 'Courier New', Courier, monospace;
      font-size: 24px;
      font-weight: bold;
      color: #0f0;
      text-shadow: 2px 2px 0 #000;
    `;
    this.container.appendChild(this.healthEl);

    this.ammoEl = document.createElement('div');
    this.ammoEl.style.cssText = `
      position: absolute;
      bottom: 20px;
      right: 20px;
      font-family: 'Courier New', Courier, monospace;
      font-size: 24px;
      font-weight: bold;
      color: #0f0;
      text-shadow: 2px 2px 0 #000;
      text-align: right;
    `;
    this.container.appendChild(this.ammoEl);

    this.weaponNameEl = document.createElement('div');
    this.weaponNameEl.style.cssText = `
      position: absolute;
      bottom: 52px;
      right: 20px;
      font-family: 'Courier New', Courier, monospace;
      font-size: 14px;
      color: #0f0;
      text-shadow: 1px 1px 0 #000;
      text-align: right;
    `;
    this.container.appendChild(this.weaponNameEl);

    // Retro crosshair: 4 lines with central gap
    this.crosshairGroup = document.createElement('div');
    this.crosshairGroup.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      width: 0;
      height: 0;
      transform: translate(-50%, -50%);
      z-index: 11;
    `;
    const lineStyles = [
      { w: 2, h: 8, x: 0, y: -10, name: 'top' },
      { w: 2, h: 8, x: 0, y: 10, name: 'bottom' },
      { w: 8, h: 2, x: -10, y: 0, name: 'left' },
      { w: 8, h: 2, x: 10, y: 0, name: 'right' },
    ];
    for (const ls of lineStyles) {
      const line = document.createElement('div');
      line.style.cssText = `
        position: absolute;
        width: ${ls.w}px;
        height: ${ls.h}px;
        left: ${ls.x}px;
        top: ${ls.y}px;
        background: #0f0;
        transform: translate(-50%, -50%);
        transition: left 0.05s, top 0.05s, background 0.05s;
        box-shadow: 0 0 2px #000;
      `;
      this.crosshairGroup.appendChild(line);
      this.crosshairLines.push(line);
    }
    this.container.appendChild(this.crosshairGroup);

    // Damage direction indicators (up, down, left, right)
    const dirConfigs = [
      { x: 0, y: -24, rotate: 0, name: 'up' },
      { x: 0, y: 24, rotate: 180, name: 'down' },
      { x: -24, y: 0, rotate: 90, name: 'left' },
      { x: 24, y: 0, rotate: -90, name: 'right' },
    ];
    for (const dc of dirConfigs) {
      const arrow = document.createElement('div');
      arrow.style.cssText = `
        position: absolute;
        top: 50%;
        left: 50%;
        width: 0;
        height: 0;
        margin-left: ${dc.x - 6}px;
        margin-top: ${dc.y - 6}px;
        border-left: 6px solid transparent;
        border-right: 6px solid transparent;
        border-bottom: 10px solid #f00;
        transform: rotate(${dc.rotate}deg);
        opacity: 0;
        transition: opacity 0.1s;
        pointer-events: none;
      `;
      this.container.appendChild(arrow);
      this.damageIndicators.push(arrow);
    }

    // Reclaim bar
    this.reclaimBarContainer = document.createElement('div');
    this.reclaimBarContainer.style.cssText = `
      position: absolute;
      top: 10px;
      left: 50%;
      transform: translateX(-50%);
      width: 200px;
      height: 16px;
      border: 2px solid #0f0;
      background: #000;
    `;
    this.reclaimBarFill = document.createElement('div');
    this.reclaimBarFill.style.cssText = `
      width: 0%;
      height: 100%;
      background: #0f0;
    `;
    this.reclaimBarContainer.appendChild(this.reclaimBarFill);
    this.container.appendChild(this.reclaimBarContainer);

    // Metro bar
    this.metroBarContainer = document.createElement('div');
    this.metroBarContainer.style.cssText = `
      position: absolute;
      top: 32px;
      left: 50%;
      transform: translateX(-50%);
      width: 200px;
      height: 16px;
      border: 2px solid #f00;
      background: #000;
    `;
    this.metroBarFill = document.createElement('div');
    this.metroBarFill.style.cssText = `
      width: 0%;
      height: 100%;
      background: #f00;
    `;
    this.metroBarContainer.appendChild(this.metroBarFill);
    this.container.appendChild(this.metroBarContainer);

    // Objective list
    this.objectiveListEl = document.createElement('div');
    this.objectiveListEl.style.cssText = `
      position: absolute;
      top: 60px;
      left: 20px;
      font-family: 'Courier New', Courier, monospace;
      font-size: 14px;
      color: #0f0;
      text-shadow: 1px 1px 0 #000;
    `;
    this.container.appendChild(this.objectiveListEl);

    // Toast (top-center with fade animation)
    this.toastEl = document.createElement('div');
    this.toastEl.style.cssText = `
      position: absolute;
      top: 56px;
      left: 50%;
      transform: translateX(-50%);
      font-family: 'Courier New', Courier, monospace;
      font-size: 16px;
      color: #ff0;
      text-shadow: 1px 1px 0 #000;
      text-align: center;
      opacity: 0;
      transition: opacity 0.3s;
      white-space: nowrap;
      pointer-events: none;
    `;
    this.container.appendChild(this.toastEl);

    // Finale banner
    this.finaleBannerEl = document.createElement('div');
    this.finaleBannerEl.style.cssText = `
      position: absolute;
      top: 40%;
      left: 50%;
      transform: translate(-50%, -50%);
      font-family: 'Courier New', Courier, monospace;
      font-size: 48px;
      font-weight: bold;
      color: #f00;
      text-shadow: 2px 2px 0 #000;
      display: none;
    `;
    this.finaleBannerEl.textContent = 'FINALE';
    this.container.appendChild(this.finaleBannerEl);

    // Repair progress bar
    this.repairBarContainer = document.createElement('div');
    this.repairBarContainer.style.cssText = `
      position: absolute;
      top: 55%;
      left: 50%;
      transform: translateX(-50%);
      width: 120px;
      height: 12px;
      border: 2px solid #0f0;
      background: #000;
      display: none;
    `;
    this.repairBarFill = document.createElement('div');
    this.repairBarFill.style.cssText = `
      width: 0%;
      height: 100%;
      background: #0f0;
    `;
    this.repairBarContainer.appendChild(this.repairBarFill);
    this.container.appendChild(this.repairBarContainer);

    const app = document.getElementById('app');
    if (app) {
      app.appendChild(this.container);
    } else {
      document.body.appendChild(this.container);
    }
  }

  showHitMarker(): void {
    this.hitMarkerTimer = 0.1;
    for (const line of this.crosshairLines) {
      line.style.background = '#fff';
    }
  }

  expandCrosshair(): void {
    this.crosshairExpandTimer = 0.1;
    this.crosshairLines[0].style.top = '-14px';
    this.crosshairLines[1].style.top = '14px';
    this.crosshairLines[2].style.left = '-14px';
    this.crosshairLines[3].style.left = '14px';
  }

  flashDamageDirection(sourceX: number, sourceZ: number, playerX: number, playerZ: number, playerYaw: number): void {
    const dx = sourceX - playerX;
    const dz = sourceZ - playerZ;
    const angle = Math.atan2(dx, dz); // angle in world space
    let rel = angle - playerYaw;
    // normalize to [-PI, PI]
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;

    let idx = -1;
    if (Math.abs(rel) < Math.PI / 4) {
      idx = 0; // forward -> up indicator
    } else if (Math.abs(rel) > (Math.PI * 3) / 4) {
      idx = 1; // backward -> down indicator
    } else if (rel > 0) {
      idx = 3; // right
    } else {
      idx = 2; // left
    }

    if (idx >= 0) {
      this.damageIndicators[idx].style.opacity = '1';
      setTimeout(() => {
        this.damageIndicators[idx].style.opacity = '0';
      }, 300);
    }
    this.damageFlashTimer = 0.2;
    for (const line of this.crosshairLines) {
      line.style.background = '#f00';
    }
  }

  setReclaim(value: number): void {
    if (value === this.lastReclaim) return;
    this.lastReclaim = value;
    this.reclaimBarFill.style.width = `${Math.min(100, value)}%`;
  }

  setMetroPressure(value: number): void {
    if (value === this.lastMetro) return;
    this.lastMetro = value;
    this.metroBarFill.style.width = `${Math.min(100, value)}%`;
  }

  setObjectives(objectives: TrackedObjective[]): void {
    const json = JSON.stringify(objectives);
    if (json === this.lastObjectivesJson) return;
    this.lastObjectivesJson = json;
    this.objectiveListEl.innerHTML = '';
    for (const obj of objectives) {
      const el = document.createElement('div');
      const check = obj.state === 'completed' ? '[x]' : '[ ]';
      let text = `${check} ${obj.definition.id}`;
      if (obj.definition.type === 'sabotage' || obj.definition.type === 'combat') {
        text += ` (${obj.progress}/${obj.targetCount})`;
      }
      el.textContent = text;
      if (obj.state === 'completed') el.style.color = '#888';
      this.objectiveListEl.appendChild(el);
    }
  }

  showToast(text: string): void {
    if (this.toastQueue.length > 0 && this.toastQueue[0].text === text) return;
    this.toastQueue = [{ text, timer: 2.0, duration: 2.0 }];
  }

  clearToast(): void {
    this.toastQueue = [];
  }

  showFinaleBanner(show: boolean): void {
    this.finaleBannerEl.style.display = show ? 'block' : 'none';
  }

  setRepairProgress(progress: number): void {
    if (progress === this.lastRepairProgress) return;
    this.lastRepairProgress = progress;
    if (progress > 0) {
      this.repairBarContainer.style.display = 'block';
      this.repairBarFill.style.width = `${progress * 100}%`;
    } else {
      this.repairBarContainer.style.display = 'none';
    }
  }

  update(
    player: Player,
    weaponViewmodel: WeaponViewmodel,
    dt: number,
  ): void {
    const health = player.health;
    if (health !== this.lastHealth) {
      this.lastHealth = health;
      this.healthEl.textContent = `HEALTH: ${health}`;
    }

    const weaponId = weaponViewmodel.getCurrentWeapon();
    const ammo = player.getAmmoForWeapon(weaponId);
    const stats = weaponViewmodel.getCurrentStats();

    if (ammo !== this.lastAmmo) {
      this.lastAmmo = ammo;
      this.ammoEl.textContent = stats.ammoType === 'none' ? '\u221E' : `${ammo}`;
    }
    if (stats.name !== this.lastWeaponName) {
      this.lastWeaponName = stats.name;
      this.weaponNameEl.textContent = stats.name;
    }

    if (this.hitMarkerTimer > 0) this.hitMarkerTimer -= dt;
    if (this.damageFlashTimer > 0) this.damageFlashTimer -= dt;
    if (this.hitMarkerTimer <= 0 && this.damageFlashTimer <= 0) {
      for (const line of this.crosshairLines) {
        if (line.style.background !== '#0f0') line.style.background = '#0f0';
      }
    }

    // Crosshair expansion reset
    if (this.crosshairExpandTimer > 0) {
      this.crosshairExpandTimer -= dt;
      if (this.crosshairExpandTimer <= 0) {
        this.crosshairLines[0].style.top = '-10px';
        this.crosshairLines[1].style.top = '10px';
        this.crosshairLines[2].style.left = '-10px';
        this.crosshairLines[3].style.left = '10px';
      }
    }

    // Toast animation
    if (this.toastQueue.length > 0) {
      const toast = this.toastQueue[0];
      toast.timer -= dt;
      if (toast.timer > toast.duration - 0.3) {
        // fade in
        const t = (toast.duration - toast.timer) / 0.3;
        this.toastEl.style.opacity = `${Math.min(1, t)}`;
        this.toastEl.textContent = toast.text;
      } else if (toast.timer > 0.3) {
        this.toastEl.style.opacity = '1';
      } else {
        // fade out
        const t = toast.timer / 0.3;
        this.toastEl.style.opacity = `${Math.max(0, t)}`;
      }
      if (toast.timer <= 0) {
        this.toastQueue.shift();
        this.toastEl.style.opacity = '0';
        this.toastEl.textContent = '';
      }
    } else {
      this.toastEl.style.opacity = '0';
      this.toastEl.textContent = '';
    }
  }

  show(): void {
    this.container.style.display = 'block';
  }

  hide(): void {
    this.container.style.display = 'none';
  }

  destroy(): void {
    this.container.remove();
  }
}
