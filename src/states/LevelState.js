import * as THREE from 'three';
import { StreetGenerator }  from '../world/StreetGenerator.js';
import { Player }           from '../entities/Player.js';
import { WeaponManager }    from '../weapons/WeaponManager.js';
import { HUD }              from '../hud/HUD.js';
import { Minimap }          from '../hud/Minimap.js';
import { EBiker }           from '../entities/enemies/EBiker.js';
import { Socialite }        from '../entities/enemies/Socialite.js';
import { Developer }        from '../entities/enemies/Developer.js';
import { LocalBusiness }    from '../entities/npcs/LocalBusiness.js';
import { Artist }           from '../entities/npcs/Artist.js';
import { bus }              from '../core/EventBus.js';
import { LEVEL_TYPES }      from '../overworld/levels.js';
import { audio }            from '../audio/AudioManager.js';
import { ScreenFX }         from '../fx/ScreenFX.js';

const PROPERTY_VALUE_DECAY = 0.12;  // per eviction / tagging action
const SPRAY_REACH          = 9;     // max distance to tag a building
const DAMAGE_DEBOUNCE      = 0.35;  // seconds between damage ticks

const SPAWN_MAP = {
  EBIKER:          (scene, pos) => new EBiker(scene, pos),
  LOCAL_CYCLIST:   (scene, pos) => new LocalBusiness(scene, pos),
  SOCIALITE:       (scene, pos) => new Socialite(scene, pos),
  CHAIN_STORE_REP: (scene, pos) => new Socialite(scene, pos),
  DEVELOPER:       (scene, pos) => new Developer(scene, pos),
  LOCAL_BUSINESS:  (scene, pos) => new LocalBusiness(scene, pos),
  ARTIST:          (scene, pos) => new Artist(scene, pos),
};

export class LevelState {
  constructor(input, renderer) {
    this.input    = input;
    this.renderer = renderer;

    this.hud     = new HUD();
    this.minimap = new Minimap(document.getElementById('minimap-canvas'));
    this.fx      = new ScreenFX();
    this._unsubs = [];
  }

  enter({ node }) {
    this.node    = node;
    this.score   = 0;
    this.propVal = 1.0;
    this.done    = false;
    this.failed  = false;
    this._damageDebounce = 0;

    /* ── Scene ── */
    this.scene  = new THREE.Scene();
    this.scene.background = new THREE.Color(0x7EC8E3);
    this.scene.fog         = new THREE.Fog(0x7EC8E3, 35, 85);
    this._setupLighting();

    /* ── Generate street ── */
    const { group, colliders, spawnPoints, taggableBuildings } =
      StreetGenerator.generate(node.seed, node.type);
    this.scene.add(group);
    this.colliders         = colliders;
    this.taggableBuildings = taggableBuildings;
    this.signs             = spawnPoints.filter(s => s.type === 'SIGN');
    this.minimap.setColliders(colliders);

    /* ── Camera ── */
    this.camera = new THREE.PerspectiveCamera(75, this.renderer.aspect, 0.05, 200);

    /* ── Player ── */
    this.player = new Player(this.camera, this.input, colliders);

    /* ── Weapons ── */
    this.weaponManager = new WeaponManager(this.player, node.type);

    /* ── Entities ── */
    this.enemies = [];
    this.npcs    = [];
    this._spawnEntities(spawnPoints);

    /* ── Objectives ── */
    this.objectives = node.objectives;
    this.progress   = {};
    for (const o of this.objectives) this.progress[o.id] = 0;

    /* ── UI ── */
    document.getElementById('hud').style.display              = 'block';
    document.getElementById('overworld-canvas').style.display = 'none';
    document.getElementById('result-overlay').style.display   = 'none';
    document.getElementById('pointer-lock-msg').style.display = 'block';

    this.hud.updateObjectives(this.objectives, this.progress);
    this.hud.updateHealth(this.player.health);
    this.hud.updateScore(0);
    this.hud.updatePropertyValue(1.0);

    /* ── Resize ── */
    this._onResize = () => {
      this.camera.aspect = this.renderer.aspect;
      this.camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', this._onResize);

    /* ── Event subscriptions ── */
    this._unsubs = [
      bus.on('enemy-fled',   (e) => this._onEnemyFled(e)),
      bus.on('weapon-spray', ()  => this._onSpray()),
      bus.on('weapon-honk',  ()  => audio.airHorn()),
    ];
  }

  exit() {
    document.getElementById('hud').style.display              = 'none';
    document.getElementById('pointer-lock-msg').style.display = 'none';
    document.exitPointerLock?.();

    this.player?.dispose();
    this.fx?.dispose();
    this._unsubs.forEach(fn => fn());
    this._unsubs = [];
    window.removeEventListener('resize', this._onResize);
  }

  update(dt) {
    if (this.done) return;

    if (this.input.tapped('Escape')) {
      this.input.flush();
      bus.emit('goto-overworld');
      return;
    }

    this.player.update(dt);
    this.weaponManager.update(dt, this.enemies);

    for (const e of this.enemies) e.update(dt, this.player.position);
    for (const npc of this.npcs)  npc.update(dt);

    // Remove fully exited entities
    this.enemies = this.enemies.filter(e => {
      if (e.doneExiting) { e.remove(this.scene); return false; }
      return true;
    });

    // ARTDISTRICT: guard timer counts up while no socialites are nearby artists
    if (this.node.type === LEVEL_TYPES.ARTDISTRICT) {
      const guardObj = this.objectives.find(o => o.type === 'GUARD_ARTISTS');
      if (guardObj && this.progress[guardObj.id] < guardObj.duration) {
        const threatened = this.enemies.some(e =>
          e.alive && e.type === 'SOCIALITE' &&
          this.npcs.some(n => n.type === 'ARTIST' && e.position.distanceTo(n.position) < 3)
        );
        if (!threatened) this.progress[guardObj.id] += dt;
      }
    }

    // Proximity damage from nearby living enemies
    this._updateProximityDamage(dt);

    this.fx.update(this.player.health, dt);
    this._updateHUD();
    this._checkWin();
    this.input.flush();
  }

  render() {
    this.renderer.render3D(this.scene, this.camera);
    this.minimap.draw(this.player.position, this.enemies, this.npcs);
  }

  /* ── Private ────────────────────────────────────────────── */

  _setupLighting() {
    const ambient = new THREE.AmbientLight(0xFFEEDD, 0.7);
    const sun     = new THREE.DirectionalLight(0xFFF4CC, 1.3);
    sun.position.set(30, 60, 20);
    this.scene.add(ambient, sun);
  }

  _spawnEntities(spawnPoints) {
    for (const sp of spawnPoints) {
      if (sp.type === 'SIGN') continue;
      const factory = SPAWN_MAP[sp.type];
      if (!factory) continue;
      const entity  = factory(this.scene, sp.position);
      const isEnemy = ['EBIKER','SOCIALITE','DEVELOPER','CHAIN_STORE_REP'].includes(sp.type);
      if (isEnemy) this.enemies.push(entity);
      else         this.npcs.push(entity);
    }
  }

  _onEnemyFled(enemy) {
    this.score   += 250;
    this.propVal  = Math.max(0, this.propVal - PROPERTY_VALUE_DECAY);
    audio.scoreUp();
    this.fx.scoreFlash();

    if (enemy.type === 'EBIKER') {
      const evictObj = this.objectives.find(o => o.type === 'EVICT_EBIKERS');
      if (evictObj) this.progress[evictObj.id] = (this.progress[evictObj.id] ?? 0) + 1;
      audio.bikerFlee();

      // PROTECT_LOCALS: every 4 bikers evicted counts as 1 cyclist protected
      const protectObj = this.objectives.find(o => o.type === 'PROTECT_LOCALS');
      if (protectObj) {
        const evictCount = this.progress[evictObj?.id] ?? 0;
        this.progress[protectObj.id] = Math.floor(evictCount / 4);
      }
    }
    if (enemy.type === 'DEVELOPER') {
      const o = this.objectives.find(o => o.type === 'DEFEAT_DEVELOPER');
      if (o) this.progress[o.id] = 1;
    }
  }

  /** Spray can: tag nearby buildings OR destroy nearby signs */
  _onSpray() {
    audio.sprayCan();
    const playerPos  = this.player.position;
    let acted = false;

    /* ── Try to destroy a COMING_SOON sign ── */
    for (const sign of this.signs) {
      if (sign.destroyed) continue;
      const d = sign.position.distanceTo(playerPos);
      if (d < SPRAY_REACH) {
        sign.destroyed = true;
        // Topple the sign visually (rotate + sink into ground)
        sign.mesh.rotation.z  = Math.PI / 2.5;
        sign.mesh.position.y -= 0.6;
        this.score   += 200;
        this.propVal  = Math.max(0, this.propVal - PROPERTY_VALUE_DECAY);
        this.fx.scoreFlash();
        audio.scoreUp();
        const signObj = this.objectives.find(o => o.type === 'DESTROY_SIGNS');
        if (signObj) this.progress[signObj.id] = (this.progress[signObj.id] ?? 0) + 1;
        acted = true;
        break;
      }
    }

    /* ── Try to tag a CHAIN_STORE / CONDO building ── */
    if (!acted) {
      let nearest = null, nearestDist = Infinity;
      for (const b of this.taggableBuildings) {
        if (b.tagged) continue;
        const d = b.position.distanceTo(playerPos);
        if (d < SPRAY_REACH && d < nearestDist) { nearest = b; nearestDist = d; }
      }

      if (nearest) {
        nearest.tagged = true;
        this.score   += 150;
        this.propVal  = Math.max(0, this.propVal - PROPERTY_VALUE_DECAY * 0.6);
        this.fx.scoreFlash();
        audio.scoreUp();

        // Tint green = tagged
        nearest.mesh.traverse(child => {
          if (child.isMesh && child.material) {
            child.material = child.material.clone();
            child.material.color.multiplyScalar(0.6);
            child.material.color.g = Math.min(1, child.material.color.g + 0.4);
          }
        });

        const tagObj = this.objectives.find(o => o.type === 'TAG_STOREFRONTS');
        if (tagObj) this.progress[tagObj.id] = (this.progress[tagObj.id] ?? 0) + 1;
      }
    }
  }

  /** Enemies within damageRange deal damage to player */
  _updateProximityDamage(dt) {
    this._damageDebounce -= dt;
    if (this._damageDebounce > 0) return;

    let totalDamage = 0;
    for (const e of this.enemies) {
      if (!e.alive || !e.damageRange) continue;
      const dist = e.position.distanceTo(this.player.position);
      if (dist < e.damageRange) {
        totalDamage += e.damagePerSec * DAMAGE_DEBOUNCE;
      }
    }

    if (totalDamage > 0) {
      this._damageDebounce = DAMAGE_DEBOUNCE;
      this.player.takeDamage(totalDamage);
      this.fx.damageFlash();
      audio.damage();
    }
  }

  _updateHUD() {
    this.hud.updateHealth(this.player.health);
    this.hud.updateScore(this.score);
    this.hud.updatePropertyValue(this.propVal);
    this.hud.updateObjectives(this.objectives, this.progress);
  }

  _checkWin() {
    const allDone = this.objectives.every(o => {
      const v = this.progress[o.id] ?? 0;
      if (o.count)    return v >= o.count;
      if (o.duration) return v >= o.duration;
      return !!v;
    });

    if (allDone && !this.done) {
      this.done = true;
      audio.victory();
      this.fx.victoryFlash();
      setTimeout(() => {
        bus.emit('level-complete', { nodeId: this.node.id, score: this.score });
      }, 1400);
    }

    if (this.player.health <= 0 && !this.done) {
      this.done   = true;
      this.failed = true;
      audio.fail();
      setTimeout(() => {
        bus.emit('level-failed', { nodeId: this.node.id, score: this.score });
      }, 900);
    }
  }
}
