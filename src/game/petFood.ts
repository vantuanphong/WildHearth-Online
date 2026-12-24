import { FISH_META } from './data';
import { FRUIT_META, readFruits } from './fruit';
import { readWoods } from './wood';
import { CropId, FishId, FruitId, JuiceId, PlayerSave, WoodId } from './types';

export type FoodChoice = { kind: 'crop'; id: CropId } | { kind: 'fish'; id: FishId } | { kind: 'fruit'; id: FruitId };

const CROP_BOND: Record<CropId, number> = { moon_berry: 25, gold_shroom: 35, ember_flower: 45, moss_fruit: 60 };

/** How good a piece of this is for a pet. */
export const getFoodBond = (food: FoodChoice): number =>
  food.kind === 'crop' ? CROP_BOND[food.id] : food.kind === 'fruit' ? FRUIT_META[food.id].bond : FISH_META[food.id].petXp;

/** Anything the market buys. */
export type Goods = FoodChoice | { kind: 'wool'; id: 'wool' } | { kind: 'juice'; id: JuiceId } | { kind: 'wood'; id: `wood_${WoodId}` };

export function takeItem(save: PlayerSave, food: Goods, qty: number): Partial<PlayerSave> {
  if (food.kind === 'wool') return { wool: (save.wool ?? 0) - qty };
  if (food.kind === 'juice') return { juice: { ...save.juice, [food.id]: (save.juice?.[food.id] ?? 0) - qty } };
  if (food.kind === 'wood') {
    const id = food.id.slice(5) as WoodId;
    return { wood: { ...readWoods(save.wood), [id]: (save.wood?.[id] ?? 0) - qty } };
  }
  if (food.kind === 'crop') return { harvested: { ...save.harvested, [food.id]: (save.harvested[food.id] ?? 0) - qty } };
  if (food.kind === 'fruit') return { fruits: { ...readFruits(save.fruits), [food.id]: (save.fruits?.[food.id] ?? 0) - qty } };
  return { fishCaught: { ...save.fishCaught, [food.id]: (save.fishCaught[food.id] ?? 0) - qty } };
}
