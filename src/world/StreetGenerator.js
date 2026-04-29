import * as THREE from 'three';
import { sfc32 } from '../utils/rng.js';
import { randRange, randInt, randChoice } from '../utils/math.js';
import { BuildingFactory } from './BuildingFactory.js';
import { PropFactory } from './PropFactory.js';
import { LEVEL_TYPES } from '../overworld/levels.js';

// Street coordinate constants
const STREET_LEN = 90;          // Z: 0 → STREET_LEN
const SLOT_W     = 9;           // each building is 9 units wide along Z
const NUM_SLOTS  = Math.floor(STREET_LEN / SLOT_W);  // ~10 slots

// X-axis layout (symmetric around 0)
const ROAD_HALF    = 3.5;  // road: -3.5 → +3.5
const BIKE_HALF    = 5.5;  // bike lane: 3.5 → 5.5 (each side)
const SIDEWALK_HALF= 7.5;  // sidewalk: 5.5 → 7.5
const BLDG_INNER   = 7.5;  // building inner edge
const BLDG_OUTER   = 14;   // building outer edge (wall)

const ENEMY_TYPES_BY_LEVEL = {
  [LEVEL_TYPES.BIKEPATH]:    ['EBIKER', 'EBIKER', 'EBIKER', 'LOCAL_CYCLIST'],
  [LEVEL_TYPES.DOWNTOWN]:    ['SOCIALITE', 'CHAIN_STORE_REP', 'DEVELOPER'],
  [LEVEL_TYPES.ARTDISTRICT]: ['SOCIALITE', 'SOCIALITE', 'CHAIN_STORE_REP'],
  [LEVEL_TYPES.BOSSBLOCK]:   ['DEVELOPER', 'SOCIALITE'],
};

function makePavement(color) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 64, 64);
  // cracks / grunge
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(Math.random() * 64, Math.random() * 64);
    ctx.lineTo(Math.random() * 64, Math.random() * 64);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, STREET_LEN / 4);
  return new THREE.MeshLambertMaterial({ map: tex });
}

const ROAD_MAT     = makePavement('#444444');
const SIDEWALK_MAT = makePavement('#AAAAAA');
const BIKE_MAT     = (() => {
  const m = makePavement('#CC6600');
  m.map.repeat.set(2, STREET_LEN / 4);
  return m;
})();

function makePlane(w, h, mat, rotX = -Math.PI / 2) {
  const g = new THREE.PlaneGeometry(w, h);
  g.applyMatrix4(new THREE.Matrix4().makeRotationX(rotX));
  return new THREE.Mesh(g, mat);
}

export const StreetGenerator = {
  generate(seed, levelType) {
    const rng     = sfc32(seed);
    const group   = new THREE.Group();
    const colliders  = [];
    const spawnPoints = [];
    const taggableBuildings = []; // { position, type, tagged, mesh }

    /* ── Ground planes ── */
    const road = makePlane(ROAD_HALF * 2, STREET_LEN, ROAD_MAT);
    road.position.set(0, 0.01, STREET_LEN / 2);
    group.add(road);

    for (const side of [-1, 1]) {
      const swMid = side * (BIKE_HALF + (SIDEWALK_HALF - BIKE_HALF) / 2);
      const bmMid = side * ((ROAD_HALF + BIKE_HALF) / 2);

      const sw = makePlane(SIDEWALK_HALF - BIKE_HALF, STREET_LEN, SIDEWALK_MAT);
      sw.position.set(swMid, 0.01, STREET_LEN / 2);
      group.add(sw);

      const bl = makePlane(BIKE_HALF - ROAD_HALF, STREET_LEN, BIKE_MAT);
      bl.position.set(bmMid, 0.01, STREET_LEN / 2);
      group.add(bl);

      // Bike lane stripe
      const stripe = makePlane(0.08, STREET_LEN, new THREE.MeshLambertMaterial({ color: 0xFFFFFF }));
      stripe.position.set(side * BIKE_HALF, 0.02, STREET_LEN / 2);
      group.add(stripe);
    }

    /* ── Road center line ── */
    const centerMat = new THREE.MeshLambertMaterial({ color: 0xFFDD00 });
    for (let z = 2; z < STREET_LEN; z += 6) {
      const dash = makePlane(0.1, 3, centerMat);
      dash.position.set(0, 0.02, z + 1.5);
      group.add(dash);
    }

    /* ── Buildings ── */
    const leftPool  = shufflePool(rng, BuildingFactory.pool);
    const rightPool = shufflePool(rng, BuildingFactory.pool);

    for (let i = 0; i < NUM_SLOTS; i++) {
      const zBase = i * SLOT_W;
      const zMid  = zBase + SLOT_W / 2;

      // Left side
      const lType = leftPool[i % leftPool.length];
      const lBldg = BuildingFactory.create(lType, rng);
      const lPos  = new THREE.Vector3(-(BLDG_INNER + BLDG_OUTER) / 2, 0, zMid);
      lBldg.position.copy(lPos);
      group.add(lBldg);
      colliders.push({ minX: -BLDG_OUTER, maxX: -BLDG_INNER, minZ: zBase, maxZ: zBase + SLOT_W, type: lType });
      if (lType === 'CHAIN_STORE' || lType === 'CONDO' || lType === 'VACANT_LOT') {
        taggableBuildings.push({ position: lPos.clone(), type: lType, tagged: false, mesh: lBldg });
      }

      // Right side
      const rType = rightPool[i % rightPool.length];
      const rBldg = BuildingFactory.create(rType, rng);
      const rPos  = new THREE.Vector3((BLDG_INNER + BLDG_OUTER) / 2, 0, zMid);
      rBldg.position.copy(rPos);
      group.add(rBldg);
      colliders.push({ minX: BLDG_INNER, maxX: BLDG_OUTER, minZ: zBase, maxZ: zBase + SLOT_W, type: rType });
      if (rType === 'CHAIN_STORE' || rType === 'CONDO' || rType === 'VACANT_LOT') {
        taggableBuildings.push({ position: rPos.clone(), type: rType, tagged: false, mesh: rBldg });
      }

      /* ── Props ── */
      if (rng() < 0.5) {
        const prop = PropFactory.create(randChoice(rng, ['BENCH', 'TRASH_CAN', 'BIKE_RACK']));
        prop.position.set(side(rng) * randRange(rng, BIKE_HALF + 0.5, SIDEWALK_HALF - 0.5), 0, zBase + randRange(rng, 1, SLOT_W - 1));
        group.add(prop);
      }
      if (rng() < 0.3) {
        const light = PropFactory.create('STREETLIGHT');
        light.position.set(side(rng) * (SIDEWALK_HALF - 0.5), 0, zBase + randRange(rng, 1, SLOT_W - 2));
        group.add(light);
      }
      /* ── Coming Soon signs on vacant lots ── */
      if ((lType === 'VACANT_LOT' || rType === 'VACANT_LOT') && rng() < 0.8) {
        const sign = PropFactory.create('COMING_SOON_SIGN');
        const sx   = lType === 'VACANT_LOT' ? -(BLDG_INNER + 1) : (BLDG_INNER + 1);
        sign.position.set(sx, 0, zMid);
        group.add(sign);
        // tracked separately so LevelState can destroy them
        spawnPoints.push({ type: 'SIGN', position: sign.position.clone(), mesh: sign });
      }

      /* ── Enemy spawn points ── */
      const enemyPool = ENEMY_TYPES_BY_LEVEL[levelType] ?? ['EBIKER'];
      const spawnCount = randInt(rng, 1, 3);
      for (let s = 0; s < spawnCount; s++) {
        const eType = randChoice(rng, enemyPool);
        const isEbiker = eType === 'EBIKER' || eType === 'LOCAL_CYCLIST';
        const eX = isEbiker
          ? side(rng) * randRange(rng, ROAD_HALF + 0.3, BIKE_HALF - 0.3)
          : side(rng) * randRange(rng, BIKE_HALF + 0.3, SIDEWALK_HALF - 0.3);
        spawnPoints.push({
          type: eType,
          position: new THREE.Vector3(eX, 0, zBase + randRange(rng, 1, SLOT_W - 1)),
        });
      }

      /* ── Artist NPCs for ARTDISTRICT (near GALLERY buildings) ── */
      if (levelType === LEVEL_TYPES.ARTDISTRICT && (lType === 'GALLERY' || rType === 'GALLERY')) {
        const artX = lType === 'GALLERY'
          ? randRange(rng, -(BLDG_INNER - 0.5), -(SIDEWALK_HALF + 0.5))
          : randRange(rng,   SIDEWALK_HALF + 0.5,  BLDG_INNER - 0.5);
        spawnPoints.push({
          type: 'ARTIST',
          position: new THREE.Vector3(artX, 0, zMid + randRange(rng, -2, 2)),
        });
      }
    }

    /* ── Invisible end walls (player boundary) ── */
    colliders.push({ minX: -BLDG_OUTER, maxX: BLDG_OUTER, minZ: -3, maxZ: -0.1 });
    colliders.push({ minX: -BLDG_OUTER, maxX: BLDG_OUTER, minZ: STREET_LEN + 0.1, maxZ: STREET_LEN + 3 });
    colliders.push({ minX: -BLDG_OUTER, maxX: -BLDG_INNER, minZ: -3, maxZ: STREET_LEN + 3 }); // left wall row
    colliders.push({ minX:  BLDG_INNER, maxX:  BLDG_OUTER, minZ: -3, maxZ: STREET_LEN + 3 }); // right wall row

    /* ── Sky color / fog done in LevelState ── */
    return { group, colliders, spawnPoints, taggableBuildings };
  }
};

function shufflePool(rng, arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function side(rng) { return rng() < 0.5 ? -1 : 1; }
