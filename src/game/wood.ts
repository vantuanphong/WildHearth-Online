import { TREES, TreeProp } from './constants';
import { PlayerSave, WoodId } from './types';

type Text = [en: string, vi: string];
export const WOODS: Record<WoodId, { tree: Text; wood: Text; seed: Text; level: number; blows: number; xp: number; price: number; leaf: string }> = {
  pine: { tree: ['Pine', 'Cây thông'], wood: ['Pine wood', 'Gỗ thông'], seed: ['Pine cone', 'Quả thông'], level: 1, blows: 4, xp: 10, price: 6, leaf: '#4E9560' },
  maple: { tree: ['Maple', 'Cây phong'], wood: ['Maple wood', 'Gỗ phong'], seed: ['Maple seed', 'Hạt phong'], level: 3, blows: 5, xp: 14, price: 10, leaf: '#F08A3C' },
  birch: { tree: ['Birch', 'Cây bạch dương'], wood: ['Birch wood', 'Gỗ bạch dương'], seed: ['Birch catkin', 'Hạt bạch dương'], level: 5, blows: 5, xp: 18, price: 14, leaf: '#9CCB5E' },
  oak: { tree: ['Oak', 'Cây sồi'], wood: ['Oak wood', 'Gỗ sồi'], seed: ['Acorn', 'Hạt sồi'], level: 7, blows: 6, xp: 24, price: 20, leaf: '#6DAE4C' },
};
export const WOOD_IDS = Object.keys(WOODS) as WoodId[];
const KIND: Partial<Record<TreeProp['kind'], WoodId>> = { pine: 'pine', autumn: 'maple', birch: 'birch', oak: 'oak' };

/** Where the market, the fields and the lakeside houses end; no tree on this side is ever cut. */
const isInVillage = (x: number, y: number) => y >= 0 && x < (y < 900 ? 770 : 700);

export interface WoodTree { id: string; index: number; wood: WoodId; x: number; y: number }
/** Every tree that can come down, by its place in TREES. Fruit and cherry trees never do. */
export const WOOD_TREES = new Map<number, WoodTree>(
  TREES.flatMap(({ x, y, kind }, index) => {
    const wood = KIND[kind];
    return wood && !isInVillage(x, y) ? [[index, { id: `t${x}_${y}`, index, wood, x, y }] as const] : [];
  })
);

/** 0 full grown, 1 a stump, 2 a sapling, 3 half grown. */
export type TreeStage = 0 | 1 | 2 | 3;
export const GROW_DAYS = 3;
/** A stump nobody plants grows out again by itself. */
export const WILD_DAYS = 10;
/** How far along a tree looks half grown. */
const HALF = 0.4;

const now = (save: PlayerSave) => save.dayCount + save.timeOfDay;

export function getTreeStage(save: PlayerSave, tree: WoodTree): TreeStage {
  const cut = save.felled?.[tree.id];
  if (!cut) return 0;
  // Untended, the first week shows nothing
  const start = cut.planted ? cut.at : cut.at + WILD_DAYS - GROW_DAYS;
  const part = (now(save) - start) / (cut.days ?? GROW_DAYS);
  return part < 0 ? 1 : part >= 1 ? 0 : part < HALF ? 2 : 3;
}

export const fell = (save: PlayerSave, tree: WoodTree) => {
  save.felled = { ...save.felled, [tree.id]: { at: now(save), planted: false } };
};
export const countSeeds = (save: PlayerSave, wood: WoodId): number => save.treeSeeds?.[wood] ?? 0;
export const countWood = (save: PlayerSave, wood: WoodId): number => save.wood?.[wood] ?? 0;
export function plantTree(save: PlayerSave, tree: WoodTree, days: number): boolean {
  if (countSeeds(save, tree.wood) < 1) return false;
  save.treeSeeds = { ...readWoods(save.treeSeeds), [tree.wood]: countSeeds(save, tree.wood) - 1 };
  save.felled = { ...save.felled, [tree.id]: { at: now(save), planted: true, ...(days === GROW_DAYS ? {} : { days }) } };
  return true;
}
/** Forgets the ones that have grown back. */
export function tidyTrees(save: PlayerSave, tree: WoodTree) {
  if (!save.felled?.[tree.id]) return;
  const { [tree.id]: _, ...rest } = save.felled;
  save.felled = rest;
}

export function readWoods(raw: unknown): Record<WoodId, number> {
  const from = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const n = (id: WoodId) => (Number.isFinite(from[id]) ? Math.max(0, Math.floor(from[id] as number)) : 0);
  return { pine: n('pine'), maple: n('maple'), birch: n('birch'), oak: n('oak') };
}
/** Keeps only trees that still stand somewhere, and no date from the future. */
export function readFelled(raw: unknown, today: number): PlayerSave['felled'] {
  const from = (raw && typeof raw === 'object' ? raw : {}) as Record<string, { at?: unknown; planted?: unknown; days?: unknown }>;
  const out: NonNullable<PlayerSave['felled']> = {};
  for (const { id } of WOOD_TREES.values()) {
    const cut = from[id];
    if (!cut || !Number.isFinite(cut.at)) continue;
    out[id] = { at: Math.min(cut.at as number, today + 1), planted: cut.planted === true, ...(cut.days === 2 ? { days: 2 } : {}) };
  }
  return out;
}

type Bill = Partial<Record<WoodId, number>> | undefined;
export const hasWood = (save: PlayerSave, bill: Bill): boolean => WOOD_IDS.every((id) => countWood(save, id) >= (bill?.[id] ?? 0));
export function payWood(save: PlayerSave, bill: Bill): Record<WoodId, number> {
  const left = readWoods(save.wood);
  for (const id of WOOD_IDS) left[id] -= bill?.[id] ?? 0;
  return left;
}
