import { Group, Mesh, BoxGeometry, CylinderGeometry, MeshBasicMaterial, PointLight, PlaneGeometry } from 'three';
import type { Camera } from 'three';
import type { WeaponId, WeaponStats } from '../types/game';

export const WEAPON_STATS: Record<WeaponId, WeaponStats> = {
  sixShooter: {
    id: 'sixShooter',
    name: 'Yard Sale Six-Shooter',
    cooldown: 0.35,
    ammoType: 'pistolAmmo',
    ammoPerShot: 1,
    range: 50,
  },
  leafBlower: {
    id: 'leafBlower',
    name: 'Leaf Blower Of Judgment',
    cooldown: 0.08,
    ammoType: 'fuel',
    ammoPerShot: 1,
    range: 15,
  },
  skillet: {
    id: 'skillet',
    name: 'Cast-Iron Skillet',
    cooldown: 0.5,
    ammoType: 'none',
    ammoPerShot: 0,
    range: 2.5,
  },
};

/**
 * WeaponViewmodel renders a camera-attached group of placeholder weapon meshes.
 * Supports switching between three weapons and a small bob / sway animation.
 */
export class WeaponViewmodel {
  group: Group;
  private weapons = new Map<WeaponId, Group>();
  private currentWeapon: WeaponId = 'sixShooter';
  private bobTime = 0;
  private muzzleFlash: PointLight | null = null;
  private flashMesh: Mesh | null = null;
  private flashTimer = 0;

  constructor(camera: Camera) {
    this.group = new Group();
    // Position in front of the camera, slightly to the lower-right
    this.group.position.set(0.25, -0.25, -0.5);
    camera.add(this.group);

    this.createWeapons();
    this.switchTo('sixShooter');
  }

  getCurrentWeapon(): WeaponId {
    return this.currentWeapon;
  }

  getCurrentStats(): WeaponStats {
    return WEAPON_STATS[this.currentWeapon];
  }

  switchTo(weaponId: WeaponId): void {
    if (!this.weapons.has(weaponId)) return;
    for (const [id, group] of this.weapons) {
      group.visible = id === weaponId;
    }
    this.currentWeapon = weaponId;
  }

  /** Trigger visual feedback for firing. */
  fire(): void {
    if (this.currentWeapon === 'skillet') return;
    this.showMuzzleFlash();
  }

  update(dt: number, isMoving: boolean): void {
    this.bobTime += dt * (isMoving ? 10 : 2);
    const bobY = isMoving ? Math.sin(this.bobTime) * 0.02 : 0;
    const swayX = Math.sin(this.bobTime * 0.5) * 0.005;
    this.group.position.y = -0.25 + bobY;
    this.group.position.x = 0.25 + swayX;

    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0) {
        if (this.muzzleFlash) {
          this.muzzleFlash.intensity = 0;
        }
        if (this.flashMesh) {
          (this.flashMesh.material as MeshBasicMaterial).opacity = 0;
          this.flashMesh.scale.setScalar(0.1);
        }
      } else {
        const t = this.flashTimer / 0.05;
        if (this.flashMesh) {
          (this.flashMesh.material as MeshBasicMaterial).opacity = t;
          this.flashMesh.scale.setScalar(0.5 + t * 0.5);
        }
      }
    }
  }

  private showMuzzleFlash(): void {
    if (!this.muzzleFlash) {
      this.muzzleFlash = new PointLight(0xffffaa, 0, 4);
      this.group.add(this.muzzleFlash);
    }
    if (!this.flashMesh) {
      const geo = new PlaneGeometry(0.12, 0.12);
      const mat = new MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        side: 2, // DoubleSide
      });
      this.flashMesh = new Mesh(geo, mat);
      this.flashMesh.position.set(0, 0.05, -0.38);
      this.group.add(this.flashMesh);
    }
    this.muzzleFlash.position.set(0, 0.05, -0.35);
    this.muzzleFlash.intensity = 5;
    this.flashTimer = 0.05;
    if (this.flashMesh) {
      this.flashMesh.scale.setScalar(1);
      (this.flashMesh.material as MeshBasicMaterial).opacity = 1;
      this.flashMesh.lookAt(0, 0.05, -1);
    }
  }

  destroy(): void {
    this.group.traverse((child) => {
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
    this.muzzleFlash?.removeFromParent();
    this.flashMesh?.removeFromParent();
    this.group.removeFromParent();
  }

  private createWeapons(): void {
    // Slot 1 — Yard Sale Six-Shooter
    const pistol = new Group();
    const body = new Mesh(
      new BoxGeometry(0.06, 0.08, 0.18),
      new MeshBasicMaterial({ color: 0x8b4513 }),
    );
    const barrel = new Mesh(
      new CylinderGeometry(0.015, 0.015, 0.1, 8),
      new MeshBasicMaterial({ color: 0x333333 }),
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = -0.12;
    body.add(barrel);
    pistol.add(body);
    this.weapons.set('sixShooter', pistol);
    this.group.add(pistol);

    // Slot 2 — Leaf Blower Of Judgment
    const blower = new Group();
    const tank = new Mesh(
      new CylinderGeometry(0.06, 0.06, 0.2, 12),
      new MeshBasicMaterial({ color: 0xcc3333 }),
    );
    tank.rotation.x = Math.PI / 2;
    const nozzle = new Mesh(
      new CylinderGeometry(0.03, 0.04, 0.12, 8),
      new MeshBasicMaterial({ color: 0x333333 }),
    );
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.z = -0.16;
    tank.add(nozzle);
    blower.add(tank);
    this.weapons.set('leafBlower', blower);
    this.group.add(blower);

    // Slot 3 — Cast-Iron Skillet
    const skillet = new Group();
    const pan = new Mesh(
      new BoxGeometry(0.15, 0.02, 0.15),
      new MeshBasicMaterial({ color: 0x222222 }),
    );
    const handle = new Mesh(
      new BoxGeometry(0.02, 0.02, 0.15),
      new MeshBasicMaterial({ color: 0x443322 }),
    );
    handle.position.y = -0.02;
    handle.position.z = 0.1;
    pan.add(handle);
    skillet.add(pan);
    this.weapons.set('skillet', skillet);
    this.group.add(skillet);
  }
}
