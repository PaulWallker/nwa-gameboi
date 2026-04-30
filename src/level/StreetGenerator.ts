/** ------------------------------------------------------------------
 *  StreetGenerator — deterministic linear street layout from chunks
 * ------------------------------------------------------------------ */

import { Group, Mesh, BoxGeometry, MeshBasicMaterial } from 'three';
import type { ChunkTemplate, ChunkType } from './ChunkTypes';
import { CHUNK_TEMPLATES } from './ChunkLibrary';
import { SeededRandom } from '../utils/SeededRandom';
import { CollisionWorld } from './CollisionWorld';
import type { MissionDefinition, Vec3 } from '../types/game';

export interface GeneratedStreet {
  group: Group;
  collisionWorld: CollisionWorld;
  playerSpawn: Vec3;
  exitZone: { min: Vec3; max: Vec3 };
  objectiveTags: Map<string, Vec3[]>;
  enemySpawns: { pos: Vec3; enemy: string }[];
  finaleSpawns: Vec3[];
  pickupPositions: { pos: Vec3; type: 'health' | 'ammo' }[];
}

export class StreetGenerator {
  static generate(mission: MissionDefinition): GeneratedStreet {
    const rng = new SeededRandom(mission.seed);
    const group = new Group();
    const collisionWorld = new CollisionWorld();
    const objectiveTags = new Map<string, Vec3[]>();
    const enemySpawns: { pos: Vec3; enemy: string }[] = [];
    const finaleSpawns: Vec3[] = [];
    const pickupPositions: { pos: Vec3; type: 'health' | 'ammo' }[] = [];

    /* ---------- build chunk sequence ---------- */
    const fixedTypes: ChunkType[] = ['entry', 'exit', 'finalePlaza'];
    const middlePool: ChunkType[] = (Object.keys(CHUNK_TEMPLATES) as ChunkType[])
      .filter((type) => !fixedTypes.includes(type));

    const needsBikePath = mission.enemyMix.some(
      (m) => m.enemy === 'e-bike-enforcer',
    );

    // Map categories to the chunk types that provide them
    const categoryToTypes = new Map<string, ChunkType[]>();
    for (const type of middlePool) {
      const templates = CHUNK_TEMPLATES[type];
      if (templates.length > 0) {
        for (const cat of templates[0].categories) {
          const list = categoryToTypes.get(cat) ?? [];
          if (!list.includes(type)) list.push(type);
          categoryToTypes.set(cat, list);
        }
      }
    }

    // Determine required categories from mission objectives & enemy mix
    const neededCategories = new Set<string>();
    for (const obj of mission.objectives) {
      if (obj.target) {
        for (const templates of Object.values(CHUNK_TEMPLATES)) {
          for (const template of templates) {
            if (template.props.some((p) => p.objectiveTag === obj.target)) {
              for (const cat of template.categories) {
                neededCategories.add(cat);
              }
            }
          }
        }
      }
      if (obj.type === 'repair' || obj.type === 'defend' || obj.type === 'recover') {
        neededCategories.add('local');
      }
      if (obj.type === 'sabotage' || obj.type === 'promote') {
        neededCategories.add('metro');
      }
    }
    if (needsBikePath) {
      neededCategories.add('bike');
    }

    const requirements = Array.from(neededCategories);

    const minLength = 3 + requirements.length;
    if (mission.streetLength < minLength) {
      throw new Error(
        `Mission ${mission.id} streetLength (${mission.streetLength}) must be >= ${minLength} to satisfy chunk requirements.`,
      );
    }

    const middleCount = Math.max(0, mission.streetLength - 3);

    const middleChunks: ChunkType[] = [];
    let reqIdx = 0;
    while (middleChunks.length < middleCount && reqIdx < requirements.length) {
      const category = requirements[reqIdx];
      const eligible = categoryToTypes.get(category) ?? [];
      if (eligible.length > 0) {
        middleChunks.push(rng.randomChoice(eligible));
      }
      reqIdx++;
    }

    while (middleChunks.length < middleCount) {
      middleChunks.push(rng.randomChoice(middlePool));
    }

    // Fisher-Yates shuffle using seeded RNG
    for (let i = middleChunks.length - 1; i > 0; i--) {
      const j = rng.randomInt(0, i);
      const tmp = middleChunks[i];
      middleChunks[i] = middleChunks[j];
      middleChunks[j] = tmp;
    }

    const chunkSequence: ChunkType[] = [
      'entry',
      ...middleChunks,
      'finalePlaza',
      'exit',
    ];

    /* ---------- place chunks ---------- */
    let currentZ = 0;
    let playerSpawn: Vec3 = { x: 0, y: 0, z: 0 };
    let exitZone: { min: Vec3; max: Vec3 } = {
      min: { x: 0, y: 0, z: 0 },
      max: { x: 0, y: 0, z: 0 },
    };

    for (const chunkType of chunkSequence) {
      const templates = CHUNK_TEMPLATES[chunkType];
      const template: ChunkTemplate = rng.randomChoice(templates);

      if (chunkType === 'entry') {
        playerSpawn = {
          x: template.width / 2,
          y: 0,
          z: template.depth * 0.5,
        };
      }

      if (chunkType === 'exit') {
        const centerZ = currentZ + template.depth / 2;
        exitZone = {
          min: {
            x: template.width / 2 - 2,
            y: 0,
            z: centerZ - 2,
          },
          max: {
            x: template.width / 2 + 2,
            y: 2,
            z: centerZ + 2,
          },
        };
      }

      buildChunk(template, currentZ, group, collisionWorld, objectiveTags);

      // record spawns & pickups in world space
      for (const spawn of template.enemySpawns) {
        enemySpawns.push({
          pos: {
            x: spawn.x,
            y: spawn.y,
            z: spawn.z + currentZ,
          },
          enemy: spawn.enemy,
        });
      }

      if (chunkType === 'finalePlaza') {
        for (const spawn of template.enemySpawns) {
          finaleSpawns.push({
            x: spawn.x,
            y: spawn.y,
            z: spawn.z + currentZ,
          });
        }
      }

      for (const pickup of template.pickups) {
        pickupPositions.push({
          pos: { x: pickup.x, y: pickup.y, z: pickup.z + currentZ },
          type: pickup.type,
        });
      }

      currentZ += template.depth;
    }

    return {
      group,
      collisionWorld,
      playerSpawn,
      exitZone,
      objectiveTags,
      enemySpawns,
      finaleSpawns,
      pickupPositions,
    };
  }
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function buildChunk(
  template: ChunkTemplate,
  zOffset: number,
  group: Group,
  collisionWorld: CollisionWorld,
  objectiveTags: Map<string, Vec3[]>,
): void {
  // Walls
  for (const wall of template.walls) {
    const geometry = new BoxGeometry(wall.width, wall.height, wall.depth);
    const material = new MeshBasicMaterial({ color: wall.color });
    const mesh = new Mesh(geometry, material);
    mesh.position.set(
      wall.x + wall.width / 2,
      wall.y + wall.height / 2,
      wall.z + wall.depth / 2 + zOffset,
    );
    group.add(mesh);

    collisionWorld.addBox(
      { x: wall.x, y: wall.y, z: wall.z + zOffset },
      {
        x: wall.x + wall.width,
        y: wall.y + wall.height,
        z: wall.z + wall.depth + zOffset,
      },
    );
  }

  // Props
  for (const prop of template.props) {
    const geometry = new BoxGeometry(prop.width, prop.height, prop.depth);
    const material = new MeshBasicMaterial({ color: prop.color });
    const mesh = new Mesh(geometry, material);
    mesh.position.set(
      prop.x + prop.width / 2,
      prop.y + prop.height / 2,
      prop.z + prop.depth / 2 + zOffset,
    );
    group.add(mesh);

    collisionWorld.addBox(
      { x: prop.x, y: prop.y, z: prop.z + zOffset },
      {
        x: prop.x + prop.width,
        y: prop.y + prop.height,
        z: prop.z + prop.depth + zOffset,
      },
    );

    if (prop.objectiveTag) {
      const worldPos: Vec3 = {
        x: prop.x + prop.width / 2,
        y: prop.y + prop.height / 2,
        z: prop.z + prop.depth / 2 + zOffset,
      };
      const list = objectiveTags.get(prop.objectiveTag) ?? [];
      list.push(worldPos);
      objectiveTags.set(prop.objectiveTag, list);
    }
  }
}
