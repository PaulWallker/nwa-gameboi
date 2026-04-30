import type { MissionDefinition } from '../types/game';

/**
 * Mission definition registry.
 * Each mission is keyed by its id for lookup by the overworld map.
 */
export const MISSION_DEFINITIONS: Record<string, MissionDefinition> = {
  'hogback-01-toast-lab-takedown': {
    id: 'hogback-01-toast-lab-takedown',
    name: 'Toast Lab Takedown',
    district: 'hogback',
    seed: 'toast-lab-001',
    streetLength: 6,
    objectives: [
      { id: 'restore-diner-sign', type: 'repair', target: 'marnies-diner' },
      { id: 'destroy-leasing-kiosks', type: 'sabotage', target: 'leasing-kiosk', targetCount: 3 },
      { id: 'clear-trail-crossing', type: 'combat', target: 'e-bike-enforcers' },
    ],
    enemyMix: [
      { enemy: 'condo-cultist', weight: 5 },
      { enemy: 'e-bike-enforcer', weight: 3 },
      { enemy: 'vendor-ghoul', weight: 2 },
    ],
    weaponSet: [
      'yard-sale-six-shooter',
      'leaf-blower-of-judgment',
      'cast-iron-skillet',
    ],
    goreLevel: 'cartoon',
    reward: { cash: 125, unlockUpgrade: 'leaf-blower-mulch-blast' },
    unlocks: ['hogback-02-mural-defense'],
  },
  'hogback-02-mural-defense': {
    id: 'hogback-02-mural-defense',
    name: 'Mural Defense',
    district: 'hogback',
    seed: 'mural-defense-001',
    streetLength: 8,
    objectives: [
      { id: 'defend-mural', type: 'defend', target: 'community-mural' },
      { id: 'repel-condos', type: 'combat', target: 'condo-cultists' },
    ],
    enemyMix: [
      { enemy: 'condo-cultist', weight: 6 },
      { enemy: 'e-bike-enforcer', weight: 4 },
    ],
    weaponSet: [
      'yard-sale-six-shooter',
      'leaf-blower-of-judgment',
      'cast-iron-skillet',
    ],
    goreLevel: 'cartoon',
    reward: { cash: 200, unlockUpgrade: 'skillet-heat-wave' },
    unlocks: ['hogback-03-boss-block'],
  },
  'hogback-03-boss-block': {
    id: 'hogback-03-boss-block',
    name: 'Boss Block',
    district: 'hogback',
    seed: 'boss-block-001',
    streetLength: 10,
    objectives: [
      { id: 'defeat-developer', type: 'combat', target: 'lead-developer' },
    ],
    enemyMix: [
      { enemy: 'condo-cultist', weight: 3 },
      { enemy: 'e-bike-enforcer', weight: 5 },
      { enemy: 'vendor-ghoul', weight: 2 },
    ],
    weaponSet: [
      'yard-sale-six-shooter',
      'leaf-blower-of-judgment',
      'cast-iron-skillet',
    ],
    goreLevel: 'heavy-cartoon',
    reward: { cash: 500, unlockUpgrade: 'six-shooter-rapid-fire' },
    unlocks: [],
  },
};
