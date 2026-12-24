import { FISH_META } from './data';
import { FRUIT_META, readFruits } from './fruit';
import { CaughtPet, CropId, FishId, FruitId, PlayerSave } from './types';

export type FoodChoice = { kind: 'crop'; id: CropId } | { kind: 'fish'; id: FishId } | { kind: 'fruit'; id: FruitId };

const CROP_BOND: Record<CropId, number> = { moon_berry: 25, gold_shroom: 35, ember_flower: 45, moss_fruit: 60 };

/** How much closer one piece of this brings a pet. Every 100 is a level. */
export const getFoodBond = (food: FoodChoice): number =>
  food.kind === 'crop' ? CROP_BOND[food.id] : food.kind === 'fruit' ? FRUIT_META[food.id].bond : FISH_META[food.id].petXp;

export function takeItem(save: PlayerSave, food: FoodChoice, qty: number): Partial<PlayerSave> {
  if (food.kind === 'crop') return { harvested: { ...save.harvested, [food.id]: (save.harvested[food.id] ?? 0) - qty } };
  if (food.kind === 'fruit') return { fruits: { ...readFruits(save.fruits), [food.id]: (save.fruits?.[food.id] ?? 0) - qty } };
  return { fishCaught: { ...save.fishCaught, [food.id]: (save.fishCaught[food.id] ?? 0) - qty } };
}

/** The save after a pet eats one, and how many levels it gained. */
export function feedPet(save: PlayerSave, pet: CaughtPet, food: FoodChoice): { save: PlayerSave; levels: number } {
  const total = pet.bond + getFoodBond(food);
  const levels = Math.floor(total / 100);
  const fed = {
    ...pet, level: pet.level + levels, bond: total % 100, bonusDmg: pet.bonusDmg + levels * 3, bonusHp: pet.bonusHp + levels * 10,
  };
  return { save: { ...save, ...takeItem(save, food, 1), pets: save.pets.map((p) => (p.uid === pet.uid ? fed : p)) }, levels };
}
