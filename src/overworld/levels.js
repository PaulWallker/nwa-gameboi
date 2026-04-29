export const LEVEL_TYPES = {
  BIKEPATH:   'BIKEPATH',
  DOWNTOWN:   'DOWNTOWN',
  ARTDISTRICT:'ARTDISTRICT',
  BOSSBLOCK:  'BOSSBLOCK',
};

export const LEVELS = [
  {
    id: 'bikepath_01',
    type: LEVEL_TYPES.BIKEPATH,
    name: 'Morning Rush',
    subtitle: 'The e-bikers hit the Razorback Greenway at 7am sharp.\nFlannel up. It\'s time.',
    seed: 42069,
    mapX: 180, mapY: 310,
    unlockRequires: [],
    objectives: [
      { id: 'evict',   type: 'EVICT_EBIKERS',   count: 8, label: 'Run off 8 e-bikers' },
      { id: 'protect', type: 'PROTECT_LOCALS',   count: 2, label: 'Protect 2 locals' },
    ],
  },
  {
    id: 'downtown_01',
    type: LEVEL_TYPES.DOWNTOWN,
    name: 'Dickson St. Sabotage',
    subtitle: 'Someone put an artisan cold-brew bar\nnext to Big Louie\'s. Not. On. My. Watch.',
    seed: 31337,
    mapX: 320, mapY: 240,
    unlockRequires: ['bikepath_01'],
    objectives: [
      { id: 'tag',   type: 'TAG_STOREFRONTS', count: 5, label: 'Tag 5 luxury storefronts' },
      { id: 'signs', type: 'DESTROY_SIGNS',   count: 3, label: 'Destroy 3 "Coming Soon" signs' },
    ],
  },
  {
    id: 'art_01',
    type: LEVEL_TYPES.ARTDISTRICT,
    name: 'Protect the Gallery',
    subtitle: 'Local artists need 90 seconds of peace.\nThe socialites want content. You\'re the bouncer.',
    seed: 99871,
    mapX: 460, mapY: 190,
    unlockRequires: ['downtown_01'],
    objectives: [
      { id: 'guard', type: 'GUARD_ARTISTS', duration: 90, label: 'Guard the gallery (90s)' },
    ],
  },
  {
    id: 'boss_01',
    type: LEVEL_TYPES.BOSSBLOCK,
    name: 'The Bentonville Buyout',
    subtitle: 'Big money rolled in from out of state.\nThis ends here.',
    seed: 777777,
    mapX: 580, mapY: 290,
    unlockRequires: ['art_01'],
    objectives: [
      { id: 'boss', type: 'DEFEAT_DEVELOPER', count: 1, label: 'Run off the Developer' },
    ],
  },
];
