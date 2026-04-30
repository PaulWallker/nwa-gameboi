import type { ChunkTemplate, ChunkType, WallDef, PropDef, SpawnDef, PickupDef } from './ChunkTypes';

/* ------------------------------------------------------------------ */
/*  Palette helpers                                                    */
/* ------------------------------------------------------------------ */

// Local
const C_FADED_RED = 0xcc4444;
const C_SUN_YELLOW = 0xccaa44;
const C_WEATHERED_GREEN = 0x44aa44;
const C_OLD_SIGN_BLUE = 0x4444aa;
const C_RUST = 0xaa6644;
const C_ASPHALT = 0x555555;
const C_FAKE_WOOD = 0x886644;

// Metro
const C_GLOSSY_WHITE = 0xeeeeee;
const C_CORPORATE_TEAL = 0x44aaaa;
const C_MILLENNIAL_PINK = 0xee99aa;
const C_OVER_CLEAN_CONCRETE = 0xbbbbbb;

const W = 12; // standard chunk width

/* ------------------------------------------------------------------ */
/*  Tiny helpers so the data stays readable                            */
/* ------------------------------------------------------------------ */

function w(x: number, y: number, z: number, width: number, height: number, depth: number, color: number): WallDef {
  return { x, y, z, width, height, depth, color };
}

function p(
  x: number, y: number, z: number,
  width: number, height: number, depth: number,
  color: number, variant: string, objectiveTag?: string,
): PropDef {
  return { x, y, z, width, height, depth, color, variant, objectiveTag };
}

function s(x: number, y: number, z: number, enemy: string): SpawnDef {
  return { x, y, z, enemy };
}

function pk(x: number, y: number, z: number, type: 'health' | 'ammo'): PickupDef {
  return { x, y, z, type };
}

/* ------------------------------------------------------------------ */
/*  Entry                                                              */
/* ------------------------------------------------------------------ */

const ENTRY: ChunkTemplate = {
  type: 'entry',
  width: W,
  depth: 10,
  categories: ['generic'],
  walls: [
    w(0, 0, 0, 1, 3, 10, C_ASPHALT),
    w(W - 1, 0, 0, 1, 3, 10, C_ASPHALT),
    w(0, 0, 0, W, 3, 1, C_ASPHALT),
  ],
  props: [
    p(2, 1.5, 2, 1, 1.5, 0.1, C_OLD_SIGN_BLUE, 'old-sign'),
    p(8, 0.5, 5, 2, 1, 0.2, C_RUST, 'rust-barrier'),
  ],
  enemySpawns: [],
  pickups: [pk(6, 0.5, 7, 'health')],
};

/* ------------------------------------------------------------------ */
/*  Storefront (local-support)                                         */
/* ------------------------------------------------------------------ */

const STOREFRONT: ChunkTemplate = {
  type: 'storefront',
  width: W,
  depth: 10,
  categories: ['local'],
  walls: [
    w(0, 0, 0, 1, 3, 10, C_ASPHALT),
    w(W - 1, 0, 0, 1, 3, 10, C_ASPHALT),
    w(0, 0, 0, W, 3, 1, C_ASPHALT),
    w(1, 0, 9, 3, 2.5, 1, C_ASPHALT),
    w(8, 0, 9, 3, 2.5, 1, C_ASPHALT),
  ],
  props: [
    p(6, 2.2, 9.5, 2, 0.8, 0.1, C_FADED_RED, 'diner-sign', 'marnies-diner'),
    p(2, 0.5, 7, 1.2, 1, 0.8, C_SUN_YELLOW, 'diner-booth'),
    p(6, 2.8, 9.5, 4, 0.3, 1, C_FADED_RED, 'awning'),
    p(9, 0.3, 5, 0.6, 0.6, 0.6, C_WEATHERED_GREEN, 'farmer-crate'),
  ],
  enemySpawns: [
    s(3, 0, 3, 'vendor-ghoul'),
    s(9, 0, 6, 'condo-cultist'),
  ],
  pickups: [pk(6, 0.5, 5, 'ammo')],
};

/* ------------------------------------------------------------------ */
/*  Bike path                                                          */
/* ------------------------------------------------------------------ */

const BIKE_PATH: ChunkTemplate = {
  type: 'bikePath',
  width: W,
  depth: 12,
  categories: ['bike'],
  walls: [
    w(0, 0, 0, 1, 3, 12, C_ASPHALT),
    w(W - 1, 0, 0, 1, 1, 12, C_ASPHALT),
  ],
  props: [
    p(5.5, 0.01, 0, 1, 0.02, 12, 0xffffff, 'lane-divider'),
    p(3, 0.5, 6, 1.5, 0.6, 0.3, C_ASPHALT, 'bike-rack'),
    p(9, 0.6, 3, 0.5, 1.2, 0.5, C_SUN_YELLOW, 'traffic-barrel'),
    p(9, 0.6, 9, 0.5, 1.2, 0.5, C_SUN_YELLOW, 'traffic-barrel'),
  ],
  enemySpawns: [
    s(6, 0, 2, 'e-bike-enforcer'),
    s(6, 0, 10, 'e-bike-enforcer'),
  ],
  pickups: [pk(2, 0.5, 9, 'health')],
};

/* ------------------------------------------------------------------ */
/*  Alley                                                              */
/* ------------------------------------------------------------------ */

const ALLEY: ChunkTemplate = {
  type: 'alley',
  width: W,
  depth: 8,
  categories: ['generic', 'combat'],
  walls: [
    w(0, 0, 0, 1.5, 4, 8, C_ASPHALT),
    w(W - 1.5, 0, 0, 1.5, 4, 8, C_ASPHALT),
  ],
  props: [
    p(2, 0.8, 4, 1.5, 1.6, 1, C_WEATHERED_GREEN, 'dumpster'),
    p(W - 1.5, 2, 4, 0.1, 2, 3, C_OLD_SIGN_BLUE, 'graffiti'),
  ],
  enemySpawns: [
    s(6, 0, 4, 'vendor-ghoul'),
  ],
  pickups: [],
};

/* ------------------------------------------------------------------ */
/*  Construction (metro props + sabotage targets)                      */
/* ------------------------------------------------------------------ */

const CONSTRUCTION: ChunkTemplate = {
  type: 'construction',
  width: W,
  depth: 10,
  categories: ['metro'],
  walls: [
    w(0, 0, 0, 1, 3, 10, C_ASPHALT),
    w(W - 2, 0, 0, 2, 2, 10, C_OVER_CLEAN_CONCRETE),
  ],
  props: [
    p(8, 1.2, 2.5, 1, 2.4, 0.6, C_CORPORATE_TEAL, 'leasing-kiosk', 'leasing-kiosk'),
    p(8, 1.2, 5, 1, 2.4, 0.6, C_CORPORATE_TEAL, 'leasing-kiosk', 'leasing-kiosk'),
    p(8, 1.2, 7.5, 1, 2.4, 0.6, C_CORPORATE_TEAL, 'leasing-kiosk', 'leasing-kiosk'),
    p(5, 1.5, 5, 0.8, 1.2, 0.1, C_MILLENNIAL_PINK, 'qr-sign'),
    p(2, 0.6, 5, 0.5, 1.2, 0.5, C_SUN_YELLOW, 'traffic-barrel'),
    p(2, 1, 2, 1.5, 1.5, 1, C_CORPORATE_TEAL, 'equipment'),
  ],
  enemySpawns: [
    s(4, 0, 3, 'condo-cultist'),
    s(6, 0, 8, 'condo-cultist'),
  ],
  pickups: [pk(6, 0.5, 6, 'ammo')],
};

/* ------------------------------------------------------------------ */
/*  Patio (local-support)                                              */
/* ------------------------------------------------------------------ */

const PATIO: ChunkTemplate = {
  type: 'patio',
  width: W,
  depth: 10,
  categories: ['local'],
  walls: [
    w(0, 0, 0, 1, 3, 10, C_ASPHALT),
    w(W - 1, 0, 0, 1, 1.2, 10, C_ASPHALT),
  ],
  props: [
    p(4, 0.5, 4, 1, 0.8, 1, C_FAKE_WOOD, 'patio-table'),
    p(8, 0.5, 7, 1, 0.8, 1, C_FAKE_WOOD, 'patio-table'),
    p(4, 1.8, 4, 1.5, 0.1, 1.5, C_FADED_RED, 'umbrella'),
    p(8, 1.8, 7, 1.5, 0.1, 1.5, C_FADED_RED, 'umbrella'),
    p(6, 0.4, 2, 0.8, 0.8, 0.8, C_WEATHERED_GREEN, 'planter'),
  ],
  enemySpawns: [
    s(3, 0, 8, 'vendor-ghoul'),
  ],
  pickups: [pk(9, 0.5, 3, 'health')],
};

/* ------------------------------------------------------------------ */
/*  Mural wall                                                         */
/* ------------------------------------------------------------------ */

const MURAL_WALL: ChunkTemplate = {
  type: 'muralWall',
  width: W,
  depth: 8,
  categories: ['local'],
  walls: [
    w(0, 0, 0, 1, 3, 8, C_ASPHALT),
    w(W - 1, 0, 0, 1, 3, 8, C_OLD_SIGN_BLUE),
  ],
  props: [
    p(2, 0.2, 3, 0.3, 0.4, 0.3, C_FADED_RED, 'paint-can'),
    p(2.5, 0.2, 3.5, 0.3, 0.4, 0.3, C_OLD_SIGN_BLUE, 'paint-can'),
    p(5, 0.4, 5, 2, 0.5, 0.6, C_FAKE_WOOD, 'bench'),
  ],
  enemySpawns: [],
  pickups: [],
};

/* ------------------------------------------------------------------ */
/*  Parking lot (metro + local mix)                                    */
/* ------------------------------------------------------------------ */

const PARKING_LOT: ChunkTemplate = {
  type: 'parkingLot',
  width: W,
  depth: 12,
  categories: ['metro'],
  walls: [
    w(0, 0, 0, 0.3, 0.2, 12, C_ASPHALT),
    w(W - 0.3, 0, 0, 0.3, 0.2, 12, C_ASPHALT),
    w(0, 0, 0, W, 2, 0.5, C_ASPHALT),
  ],
  props: [
    p(3, 0.7, 4, 2, 1.4, 4, C_ASPHALT, 'parked-car'),
    p(9, 0.7, 8, 2, 1.4, 4, C_RUST, 'parked-car'),
    p(6, 0.3, 2, 0.3, 0.6, 0.3, C_MILLENNIAL_PINK, 'valet-cone'),
    p(6, 0.3, 10, 0.3, 0.6, 0.3, C_MILLENNIAL_PINK, 'valet-cone'),
    p(3, 1.2, 6, 1, 2.4, 0.6, C_CORPORATE_TEAL, 'leasing-kiosk', 'leasing-kiosk'),
  ],
  enemySpawns: [
    s(6, 0, 6, 'condo-cultist'),
  ],
  pickups: [pk(9, 0.5, 3, 'ammo')],
};

/* ------------------------------------------------------------------ */
/*  Trail                                                              */
/* ------------------------------------------------------------------ */

const TRAIL: ChunkTemplate = {
  type: 'trail',
  width: W,
  depth: 12,
  categories: ['bike'],
  walls: [],
  props: [
    p(0.5, 0.8, 3, 1, 1.6, 1, C_WEATHERED_GREEN, 'bush'),
    p(0.5, 0.8, 9, 1, 1.6, 1, C_WEATHERED_GREEN, 'bush'),
    p(W - 0.5, 0.8, 6, 1, 1.6, 1, C_WEATHERED_GREEN, 'bush'),
    p(6, 0.8, 2, 0.3, 1.6, 0.3, C_SUN_YELLOW, 'trail-marker', 'trail-crossing'),
    p(4, 0.3, 8, 0.8, 0.6, 0.7, C_ASPHALT, 'rock'),
    p(8, 0.4, 10, 1.5, 0.5, 0.6, C_FAKE_WOOD, 'bench'),
  ],
  enemySpawns: [
    s(3, 0, 6, 'e-bike-enforcer'),
    s(9, 0, 5, 'e-bike-enforcer'),
  ],
  pickups: [pk(6, 0.5, 9, 'health')],
};

/* ------------------------------------------------------------------ */
/*  Finale plaza                                                       */
/* ------------------------------------------------------------------ */

const FINALE_PLAZA: ChunkTemplate = {
  type: 'finalePlaza',
  width: W,
  depth: 14,
  categories: ['metro'],
  walls: [
    w(0, 0, 0, 1, 3, 6, C_ASPHALT),
    w(0, 0, 10, 1, 3, 4, C_ASPHALT),
    w(W - 1, 0, 0, 1, 3, 6, C_ASPHALT),
    w(W - 1, 0, 10, 1, 3, 4, C_ASPHALT),
  ],
  props: [
    p(6, 0.5, 7, 2, 1, 2, C_OVER_CLEAN_CONCRETE, 'monument-base'),
    p(6, 2, 7, 1, 2, 1, C_GLOSSY_WHITE, 'monument-top'),
    p(3, 1.5, 10, 1.5, 3, 0.2, C_GLOSSY_WHITE, 'render-board'),
    p(9, 1.5, 10, 1.5, 3, 0.2, C_GLOSSY_WHITE, 'render-board'),
    p(2, 0.4, 12, 1.5, 0.5, 0.6, C_FAKE_WOOD, 'bench'),
    p(10, 0.4, 12, 1.5, 0.5, 0.6, C_FAKE_WOOD, 'bench'),
    p(10, 1.2, 7, 1, 2.4, 0.6, C_CORPORATE_TEAL, 'leasing-kiosk', 'leasing-kiosk'),
  ],
  enemySpawns: [
    s(3, 0, 5, 'condo-cultist'),
    s(9, 0, 5, 'condo-cultist'),
    s(6, 0, 11, 'vendor-ghoul'),
  ],
  pickups: [pk(6, 0.5, 12, 'health')],
};

/* ------------------------------------------------------------------ */
/*  Exit                                                               */
/* ------------------------------------------------------------------ */

const EXIT: ChunkTemplate = {
  type: 'exit',
  width: W,
  depth: 10,
  categories: ['generic'],
  walls: [
    w(0, 0, 0, 1, 3, 10, C_ASPHALT),
    w(W - 1, 0, 0, 1, 3, 10, C_ASPHALT),
    w(0, 0, 0, W, 3, 1, C_ASPHALT),
  ],
  props: [
    p(4, 1.5, 5, 0.5, 3, 0.5, C_SUN_YELLOW, 'exit-pillar'),
    p(8, 1.5, 5, 0.5, 3, 0.5, C_SUN_YELLOW, 'exit-pillar'),
    p(6, 2.5, 5, 2, 0.6, 0.1, C_WEATHERED_GREEN, 'exit-sign'),
  ],
  enemySpawns: [],
  pickups: [],
};

/* ------------------------------------------------------------------ */
/*  Exported library                                                   */
/* ------------------------------------------------------------------ */

export const CHUNK_TEMPLATES: Record<ChunkType, ChunkTemplate[]> = {
  entry: [ENTRY],
  storefront: [STOREFRONT],
  bikePath: [BIKE_PATH],
  alley: [ALLEY],
  construction: [CONSTRUCTION],
  patio: [PATIO],
  muralWall: [MURAL_WALL],
  parkingLot: [PARKING_LOT],
  trail: [TRAIL],
  finalePlaza: [FINALE_PLAZA],
  exit: [EXIT],
};
