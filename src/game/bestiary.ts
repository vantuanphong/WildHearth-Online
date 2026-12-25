import { CardElement, MonsterSpecies } from './types';

/** What monsters look like in each cave, how strong they are and how they fight. */
export type Variant = 'ember' | 'frost' | 'mist';
export type BossId = 'forest' | 'cavern' | 'frost' | 'night_alpha' | 'summit';
export type HazardKind = 'rock' | 'fire' | 'ice' | 'spore' | 'moon' | 'bolt' | 'wave' | 'toll';

export type MoveId =
  | 'bite' | 'leap' | 'spores' | 'shot' | 'charge' | 'slam' | 'swoop' | 'orbs'
  | 'quake' | 'boulders' | 'fan' | 'fissure' | 'ring' | 'cross' | 'storm' | 'pounce' | 'moonfall'
  | 'skim' | 'vault' | 'dive' | 'gust'
  | 'toll' | 'spines' | 'breach';

export interface Move {
  /** The hero must be this close for the monster to try it. */
  range: number;
  /** Seconds of warning, and seconds it stands open afterwards. */
  windup: number;
  recover: number;
  power: number;
  /** Radius of the blow, or how far a rush carries. */
  reach: number;
  /** Bosses keep this one for their second half. */
  late?: boolean;
}

export const MOVES: Record<MoveId, Move> = {
  // The sea: rings that spread like a bell's, thorns to every side, and a leap out of the water
  toll: { range: 190, windup: 0.8, recover: 1.5, power: 0.9, reach: 150 },
  spines: { range: 170, windup: 0.75, recover: 1.3, power: 0.8, reach: 0 },
  breach: { range: 250, windup: 0.8, recover: 1.7, power: 1.35, reach: 58 },
  bite: { range: 54, windup: 0.5, recover: 0.6, power: 1, reach: 38 },
  leap: { range: 120, windup: 0.55, recover: 0.75, power: 1, reach: 120 },
  spores: { range: 165, windup: 0.6, recover: 0.9, power: 0.9, reach: 50 },
  shot: { range: 185, windup: 0.6, recover: 0.8, power: 0.9, reach: 0 },
  charge: { range: 160, windup: 0.75, recover: 1, power: 1.25, reach: 210 },
  slam: { range: 62, windup: 0.9, recover: 0.9, power: 1.2, reach: 76 },
  swoop: { range: 150, windup: 0.42, recover: 0.7, power: 0.85, reach: 190 },
  orbs: { range: 200, windup: 0.75, recover: 1.1, power: 0.75, reach: 0 },
  quake: { range: 110, windup: 0.95, recover: 1.1, power: 1.15, reach: 112 },
  boulders: { range: 300, windup: 0.7, recover: 1, power: 1, reach: 46 },
  fan: { range: 260, windup: 0.75, recover: 0.95, power: 0.75, reach: 0 },
  fissure: { range: 300, windup: 0.6, recover: 1.1, power: 1.05, reach: 40 },
  ring: { range: 220, windup: 0.8, recover: 1.2, power: 1.1, reach: 46, late: true },
  cross: { range: 240, windup: 0.7, recover: 1.1, power: 1, reach: 38 },
  storm: { range: 340, windup: 0.8, recover: 1.3, power: 0.85, reach: 44, late: true },
  pounce: { range: 240, windup: 0.5, recover: 0.65, power: 1, reach: 260 },
  moonfall: { range: 300, windup: 0.6, recover: 0.9, power: 0.95, reach: 42 },
  skim: { range: 185, windup: 0.6, recover: 0.85, power: 0.9, reach: 26 },
  vault: { range: 170, windup: 0.6, recover: 0.95, power: 1.15, reach: 170 },
  dive: { range: 380, windup: 0.8, recover: 1.5, power: 1.3, reach: 66 },
  gust: { range: 260, windup: 0.75, recover: 1.1, power: 0.8, reach: 40 },
};

export const SPECIES_MOVES: Record<MonsterSpecies, MoveId[]> = {
  slime: ['bite', 'leap'],
  mushroom: ['bite', 'spores'],
  fox: ['shot'],
  sheep: ['bite', 'charge'],
  golem: ['slam'],
  bat: ['swoop'],
  wisp: ['orbs'],
  otter: ['bite', 'skim'],
  goat: ['charge', 'vault'],
  hawk: ['dive'],
  crab: ['bite', 'slam'],
  jelly: ['toll', 'orbs'],
  puffer: ['charge', 'spines'],
  shark: ['breach', 'charge'],
};

export interface BossDef {
  species: MonsterSpecies;
  name: [string, string];
  x: number;
  y: number;
  level: [number, number];
  /** Times the species' own health and damage. */
  hp: number;
  dmg: number;
  radius: number;
  moves: MoveId[];
  hazard: HazardKind;
  weak?: CardElement;
  resist?: CardElement;
  helpers: MonsterSpecies[];
}

export const BOSSES: Record<BossId, BossDef> = {
  forest: {
    species: 'golem', name: ['Elder Moss Golem', 'Golem Rêu Cổ'], x: 1320, y: 440, level: [5, 30],
    hp: 11, dmg: 1.25, radius: 33, moves: ['quake', 'boulders', 'charge'], hazard: 'rock', weak: 'fire', helpers: ['slime', 'mushroom'],
  },
  night_alpha: {
    species: 'fox', name: ['Moonfang Alpha', 'Sói Nanh Trăng'], x: 1180, y: 620, level: [7, 32],
    hp: 15, dmg: 1.3, radius: 26, moves: ['pounce', 'fan', 'moonfall'], hazard: 'moon', weak: 'nature', helpers: ['fox', 'fox'],
  },
  cavern: {
    species: 'golem', name: ['Emberclaw Behemoth', 'Quái Thú Vuốt Lửa'], x: 1910, y: 470, level: [11, 36],
    hp: 13, dmg: 1.4, radius: 38, moves: ['quake', 'fan', 'fissure', 'ring'], hazard: 'fire', weak: 'spirit', resist: 'fire', helpers: ['bat', 'bat'],
  },
  frost: {
    species: 'golem', name: ['Glacier Warden', 'Kẻ Canh Băng'], x: 1860, y: 1065, level: [16, 40],
    hp: 14, dmg: 1.45, radius: 38, moves: ['fan', 'cross', 'quake', 'storm'], hazard: 'ice', weak: 'fire', resist: 'spirit', helpers: ['wisp', 'bat'],
  },
  summit: {
    species: 'hawk', name: ['Storm Hawk', 'Chim Ưng Bão'], x: 1030, y: -9560, level: [20, 45],
    hp: 16, dmg: 1.4, radius: 34, moves: ['dive', 'gust', 'fan', 'storm'], hazard: 'bolt', weak: 'earth', resist: 'wind', helpers: ['bat', 'bat'],
  },
};

const VARIANT_NAMES: Partial<Record<`${Variant}-${MonsterSpecies}`, [string, string]>> = {
  'ember-slime': ['Magma Slime', 'Slime Dung Nham'],
  'ember-mushroom': ['Ash Cap', 'Nấm Tro'],
  'ember-golem': ['Basalt Golem', 'Golem Than Hồng'],
  'ember-bat': ['Cinder Bat', 'Dơi Lửa'],
  'ember-wisp': ['Fire Wisp', 'Đốm Lửa'],
  'frost-slime': ['Ice Slime', 'Slime Băng'],
  'frost-fox': ['Snow Fox', 'Cáo Tuyết'],
  'frost-golem': ['Ice Golem', 'Golem Băng'],
  'frost-bat': ['Frost Bat', 'Dơi Tuyết'],
  'frost-wisp': ['Ice Wisp', 'Đốm Băng'],
  'frost-goat': ['Snow Goat', 'Dê Tuyết'],
  'mist-fox': ['Pale Fox', 'Cáo Sương'],
  'mist-mushroom': ['Ghost Cap', 'Nấm Ma'],
  'mist-golem': ['Mossback', 'Golem Rêu Cổ'],
  'mist-bat': ['Fog Bat', 'Dơi Sương'],
  'mist-wisp': ['Marsh Light', 'Ma Trơi'],
};

export function getVariantName(species: MonsterSpecies, variant?: Variant): [string, string] | undefined {
  return variant && VARIANT_NAMES[`${variant}-${species}`];
}

/** Monsters keep to the levels of their ground, so old places get easy and new ones stay dangerous. */
export function pickLevel([min, max]: [number, number], heroLevel: number): number {
  return Math.max(min, Math.min(max, heroLevel));
}

export const levelHp = (level: number) => 1.8 * (1 + 0.35 * (level - 1) + 0.036 * (level - 1) ** 2);
export const levelDmg = (level: number) => 0.65 + 0.15 * (level - 1);
export const levelGold = (level: number) => 1 + 0.1 * (level - 1);

/** Experience grows with the monster's level and dries up once the hero has outgrown it. */
export function levelXp(level: number, heroLevel: number): number {
  const outgrown = Math.max(0, heroLevel - level - 2);
  return (1 + 0.12 * (level - 1)) * Math.max(0.15, 1 - outgrown * 0.17);
}
