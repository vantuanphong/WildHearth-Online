import { MonsterSpecies, RopeKind, PlayerSave } from './types';

interface RopeMeta {
  name: [string, string];
  icon: 'rope_hemp' | 'rope_leather' | 'rope_silver';
  /** Works on a monster with at most this part of its health. */
  below: number;
  /** Seconds before it slips. */
  hold: number;
  /** Raises the share of rare finds. */
  luck: number;
  /** Taken off the chance that it fights back. */
  calm: number;
}

/** The keys are older than the ropes and stay, since saved games use them. */
export const ROPES: Record<RopeKind, RopeMeta> = {
  heart: { name: ['Hemp Rope', 'Dây Gai'], icon: 'rope_hemp', below: 0.45, hold: 16, luck: 0, calm: 0 },
  silver: { name: ['Leather Rope', 'Dây Da'], icon: 'rope_leather', below: 0.65, hold: 22, luck: 0.4, calm: 0.05 },
  gold: { name: ['Silver Rope', 'Dây Bạc'], icon: 'rope_silver', below: 0.85, hold: 30, luck: 0.9, calm: 0.1 },
};
/** What a better rope is good for, a line each. */
export const ROPE_NOTES: Record<RopeKind, Array<[string, string]>> = {
  heart: [[`Holds for ${ROPES.heart.hold} seconds`, `Giữ được ${ROPES.heart.hold} giây`], ['Works at 45% health or less', 'Trói được khi quái còn từ 45% máu trở xuống']],
  silver: [[`Holds for ${ROPES.silver.hold} seconds`, `Giữ được ${ROPES.silver.hold} giây`], ['Works at 65% health or less', 'Trói được khi quái còn từ 65% máu trở xuống'], ['More rare finds, less fighting back', 'Dễ ra con hiếm, ít vùng lên hơn']],
  gold: [[`Holds for ${ROPES.gold.hold} seconds`, `Giữ được ${ROPES.gold.hold} giây`], ['Works at 85% health or less', 'Trói được khi quái còn từ 85% máu trở xuống'], ['Best for rare finds, seldom fights back', 'Dễ ra con hiếm nhất, hiếm khi vùng lên']],
};
export const ROPE_KINDS = Object.keys(ROPES) as RopeKind[];

export interface RopeRecipe {
  kind: 'silver' | 'gold';
  gold: number;
  dust: number;
  needs: Array<{ id: 'rope_hemp' | 'rope_leather' | 'wool'; need: number }>;
}
export const ROPE_RECIPES: RopeRecipe[] = [
  { kind: 'silver', gold: 30, dust: 15, needs: [{ id: 'rope_hemp', need: 2 }, { id: 'wool', need: 1 }] },
  { kind: 'gold', gold: 80, dust: 40, needs: [{ id: 'rope_leather', need: 2 }, { id: 'wool', need: 2 }] },
];

export function countRopes(save: PlayerSave, kind: RopeKind): number {
  return kind === 'heart' ? save.heartOrbs : save.orbs?.[kind] ?? 0;
}
export function addRopes(save: PlayerSave, kind: RopeKind, qty: number): Partial<PlayerSave> {
  if (kind === 'heart') return { heartOrbs: save.heartOrbs + qty };
  return { orbs: { silver: 0, gold: 0, ...save.orbs, [kind]: countRopes(save, kind) + qty } };
}

/** The kind picked to use, or the next one there is any of. */
export function getRopeInHand(save: PlayerSave): RopeKind {
  const picked = save.orbKind ?? 'heart';
  return countRopes(save, picked) > 0 ? picked : ROPE_KINDS.find((k) => countRopes(save, k) > 0) ?? 'heart';
}
export function nextRope(save: PlayerSave): RopeKind {
  const at = ROPE_KINDS.indexOf(getRopeInHand(save));
  return [1, 2, 3].map((i) => ROPE_KINDS[(at + i) % 3]).find((k) => countRopes(save, k) > 0) ?? 'heart';
}

const haveOf = (save: PlayerSave, id: RopeRecipe['needs'][number]['id']): number =>
  id === 'rope_hemp' ? save.heartOrbs : id === 'rope_leather' ? countRopes(save, 'silver') : save.wool ?? 0;
export const listNeeds = (save: PlayerSave, recipe: RopeRecipe) => recipe.needs.map((n) => ({ ...n, have: haveOf(save, n.id) }));
export const canMakeRope = (save: PlayerSave, recipe: RopeRecipe): boolean =>
  save.gold >= recipe.gold && save.dust >= recipe.dust && listNeeds(save, recipe).every((n) => n.have >= n.need);

export function makeRope(save: PlayerSave, recipe: RopeRecipe): PlayerSave {
  if (!canMakeRope(save, recipe)) return save;
  let next: PlayerSave = { ...save, gold: save.gold - recipe.gold, dust: save.dust - recipe.dust };
  for (const { id, need } of recipe.needs) {
    if (id === 'wool') next = { ...next, wool: (next.wool ?? 0) - need };
    else next = { ...next, ...addRopes(next, id === 'rope_hemp' ? 'heart' : 'silver', -need) };
  }
  return { ...next, ...addRopes(next, recipe.kind, 1) };
}

/** Catch this many of a kind and the field guide pays out. */
export const GUIDE_GOAL = 5;
export const GUIDE_GOLD = 120;
export const isGuideReady = (save: PlayerSave, species: MonsterSpecies): boolean =>
  (save.caughtCount?.[species] ?? 0) >= GUIDE_GOAL && !(save.guidePaid ?? []).includes(species);
export function claimGuide(save: PlayerSave, species: MonsterSpecies): PlayerSave {
  if (!isGuideReady(save, species)) return save;
  return { ...save, gold: save.gold + GUIDE_GOLD, ...addRopes(save, 'gold', 1), guidePaid: [...(save.guidePaid ?? []), species] };
}
