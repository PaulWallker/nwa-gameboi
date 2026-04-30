export type ChunkType =
  | 'entry'
  | 'storefront'
  | 'bikePath'
  | 'alley'
  | 'construction'
  | 'patio'
  | 'muralWall'
  | 'parkingLot'
  | 'trail'
  | 'finalePlaza'
  | 'exit';

export interface WallDef {
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  color: number;
}

export interface PropDef {
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  color: number;
  variant: string;
  objectiveTag?: string;
}

export interface SpawnDef {
  x: number;
  y: number;
  z: number;
  enemy: string;
}

export interface PickupDef {
  x: number;
  y: number;
  z: number;
  type: 'health' | 'ammo';
}

export interface ChunkTemplate {
  type: ChunkType;
  width: number;
  depth: number;
  categories: ('local' | 'metro' | 'bike' | 'combat' | 'generic')[];
  walls: WallDef[];
  props: PropDef[];
  enemySpawns: SpawnDef[];
  pickups: PickupDef[];
}
