import { BUSHES, TREES } from './constants';
import { FruitId, PlayerSave } from './types';

export const FRUIT_META: Record<FruitId, { name: string; sellPrice: number; bond: number; color: string; regrowDays: number }> = {
  red_berry: { name: 'Wild Berry', sellPrice: 4, bond: 4, color: '#E0342F', regrowDays: 1 },
  blue_berry: { name: 'Blueberry', sellPrice: 5, bond: 5, color: '#3F7BE0', regrowDays: 1 },
  apple: { name: 'Apple', sellPrice: 8, bond: 8, color: '#D8322C', regrowDays: 2 },
  orange: { name: 'Orange', sellPrice: 9, bond: 9, color: '#F28A1E', regrowDays: 2 },
};
export const FRUITS = Object.keys(FRUIT_META) as FruitId[];

export interface FruitPlant {
  /** Built from the position, so saves survive plants being added or removed. */
  id: string;
  kind: 'bush' | 'tree';
  index: number;
  fruit: FruitId;
  x: number;
  y: number;
}

const bushes = BUSHES.flatMap(([x, y, bears], index): FruitPlant[] =>
  bears ? [{ id: `b${x}_${y}`, kind: 'bush', index, x, y, fruit: Math.floor(x / 90 + y / 70) % 3 === 0 ? 'blue_berry' : 'red_berry' }] : []
);
const trees = TREES.flatMap(({ x, y, kind }, index): FruitPlant[] =>
  kind === 'apple' || kind === 'orange' ? [{ id: `t${x}_${y}`, kind: 'tree', index, x, y, fruit: kind }] : []
);
export const FRUIT_PLANTS: FruitPlant[] = [...bushes, ...trees];
export const BUSH_PLANT = new Map(bushes.map((p) => [p.index, p]));
export const TREE_PLANT = new Map(trees.map((p) => [p.index, p]));

const now = (save: PlayerSave) => save.dayCount + save.timeOfDay;

export const isRipe = (save: PlayerSave, plant: FruitPlant): boolean => (save.picked?.[plant.id] ?? 0) <= now(save);

/** Which picture shows the plant right now: bare after picking, then green fruit, then ripe. */
export function getFruitLook(save: PlayerSave, plant: FruitPlant): '' | 'Unripe' | 'Bare' {
  const wait = (save.picked?.[plant.id] ?? 0) - now(save);
  if (wait <= 0) return '';
  return wait < FRUIT_META[plant.fruit].regrowDays * 0.45 ? 'Unripe' : 'Bare';
}

/** Takes the fruit off the plant and into the bag; returns how many. */
export function pickFruit(save: PlayerSave, plant: FruitPlant): number {
  const count = (plant.kind === 'tree' ? 3 : 2) + (Math.random() < 0.35 ? 1 : 0);
  save.picked = { ...save.picked, [plant.id]: now(save) + FRUIT_META[plant.fruit].regrowDays };
  save.fruits = { ...readFruits(save.fruits), [plant.fruit]: (save.fruits?.[plant.fruit] ?? 0) + count };
  return count;
}

export function readFruits(raw: unknown): Record<FruitId, number> {
  const from = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return Object.fromEntries(
    FRUITS.map((id) => [id, Number.isFinite(from[id]) ? Math.max(0, Math.floor(from[id] as number)) : 0])
  ) as Record<FruitId, number>;
}

/** Keeps only plants that still exist, with a wait no longer than theirs. */
export function readPicked(raw: unknown, dayCount: number): Record<string, number> {
  const from = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out: Record<string, number> = {};
  for (const plant of FRUIT_PLANTS) {
    const at = from[plant.id];
    if (Number.isFinite(at)) out[plant.id] = Math.min(at as number, dayCount + 1 + FRUIT_META[plant.fruit].regrowDays);
  }
  return out;
}
