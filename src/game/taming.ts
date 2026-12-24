import { CROP_META } from './data';
import { FISH_META } from './fish';
import { FRUITS } from './fruit';
import { FoodChoice, getFoodBond } from './petFood';
import { FAVOURITE_FOOD } from './pets';
import { CropId, FishId, MonsterSpecies, OrbKind, PetRarity, PetSize, PlayerSave } from './types';

/** Tied up and fed instead of caught with an orb. The rest follow once this has proved fun. */
const TIED_SPECIES: MonsterSpecies[] = ['slime'];
export const isTied = (species: MonsterSpecies): boolean => TIED_SPECIES.includes(species);

export const ROPES: Record<OrbKind, { name: [string, string]; hold: number; luck: number; calm: number }> = {
  heart: { name: ['Hemp rope', 'Dây gai'], hold: 16, luck: 0, calm: 0 },
  silver: { name: ['Leather rope', 'Dây da'], hold: 22, luck: 0.4, calm: 0.05 },
  gold: { name: ['Silver rope', 'Dây bạc'], hold: 30, luck: 0.9, calm: 0.1 },
};
/** How near the hero must be to tie it and feed it, and how far it may be left. */
export const TIE_REACH = 74;
export const TIE_LEASH = 170;
export const BITE_TIME = 0.9;

export interface Tied {
  rope: OrbKind;
  /** 0..need. The bar follows `shown`, which catches up smoothly. */
  fill: number;
  shown: number;
  need: number;
  left: number;
  hold: number;
  chewing: number;
  meals: number;
  liked: number;
  /** Counts down to the moment the rope comes off, once full. */
  opening?: number;
}

export function rollSize(leader: boolean, roll = Math.random()): PetSize {
  if (leader) return roll < 0.75 ? 2 : 3;
  return roll < 0.3 ? 0 : roll < 0.78 ? 1 : roll < 0.965 ? 2 : 3;
}

const NEED = [80, 100, 145, 200];
export const getTameNeed = (size: PetSize, leader: boolean): number => NEED[size] * (leader ? 1.25 : 1);
/** A favourite does the work of three or four other things. */
export const getFill = (species: MonsterSpecies, food: FoodChoice): number =>
  FAVOURITE_FOOD[species] === food.id ? 55 : 17 + Math.min(18, getFoodBond(food) * 0.25);

/** What there is to feed it, the favourite first and then the cheapest. */
export function listTameFood(save: PlayerSave, species: MonsterSpecies): Array<{ food: FoodChoice; count: number; liked: boolean }> {
  const all: Array<{ food: FoodChoice; count: number }> = [
    ...(Object.keys(CROP_META) as CropId[]).map((id) => ({ food: { kind: 'crop' as const, id }, count: save.harvested[id] ?? 0 })),
    ...FRUITS.map((id) => ({ food: { kind: 'fruit' as const, id }, count: save.fruits?.[id] ?? 0 })),
    ...(Object.keys(FISH_META) as FishId[]).map((id) => ({ food: { kind: 'fish' as const, id }, count: save.fishCaught[id] ?? 0 })),
  ];
  return all
    .filter((f) => f.count > 0)
    .map((f) => ({ ...f, liked: FAVOURITE_FOOD[species] === f.food.id }))
    .sort((a, b) => Number(b.liked) - Number(a.liked) || getFoodBond(a.food) - getFoodBond(b.food));
}

export const RARITY: Array<{ name: [string, string]; color: string; share: number; resist: number }> = [
  { name: ['Common', 'Thường'], color: '#FFF1D0', share: 70, resist: 0.1 },
  { name: ['Rare', 'Hiếm'], color: '#7EC4FF', share: 22, resist: 0.2 },
  { name: ['Precious', 'Quý'], color: '#D39BFF', share: 7, resist: 0.35 },
  { name: ['Legendary', 'Huyền thoại'], color: '#FFD166', share: 1, resist: 0.5 },
];

export const getLuck = (tied: Pick<Tied, 'rope' | 'meals' | 'liked'>, leader: boolean): number =>
  ROPES[tied.rope].luck + (tied.meals ? tied.liked / tied.meals : 0) * 0.5 + (leader ? 0.6 : 0);

export function rollRarity(luck: number, roll = Math.random()): PetRarity {
  const shares = RARITY.map((r, i) => (i ? r.share * (1 + luck) : r.share));
  let left = roll * shares.reduce((a, b) => a + b, 0);
  for (let i = 0; i < shares.length; i += 1) {
    left -= shares[i];
    if (left < 0) return i as PetRarity;
  }
  return 0;
}

/** The chance that it fights back once the rope is off. Every time it has done so halves the next. */
export function getResist(rarity: PetRarity, size: PetSize, tied: Pick<Tied, 'rope' | 'meals' | 'liked'>, before: number): number {
  const mood = (tied.meals ? tied.liked / tied.meals : 0) * 0.08 + ROPES[tied.rope].calm;
  return Math.max(0.03, RARITY[rarity].resist + [0, 0, 0.05, 0.1][size] - mood) / 2 ** before;
}
