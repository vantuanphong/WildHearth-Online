import { MonsterSpecies, OrbKind, PlayerSave } from './types';

interface OrbMeta {
  name: [string, string];
  icon: 'heart_orb' | 'orb_silver' | 'orb_gold';
  color: string;
  /** Added to the chance. */
  bonus: number;
  /** Works on a monster with at most this part of its health. */
  below: number;
}

export const ORBS: Record<OrbKind, OrbMeta> = {
  heart: { name: ['Heart Orb', 'Cầu Tim'], icon: 'heart_orb', color: '#FF6B9C', bonus: 0, below: 0.45 },
  silver: { name: ['Silver Orb', 'Cầu Bạc'], icon: 'orb_silver', color: '#BFE9F8', bonus: 0.2, below: 0.65 },
  gold: { name: ['Golden Orb', 'Cầu Vàng'], icon: 'orb_gold', color: '#FFD166', bonus: 0.4, below: 0.85 },
};
export const ORB_KINDS = Object.keys(ORBS) as OrbKind[];

export interface OrbRecipe {
  kind: 'silver' | 'gold';
  gold: number;
  dust: number;
  needs: Array<{ id: 'heart_orb' | 'orb_silver' | 'wool'; need: number }>;
}
export const ORB_RECIPES: OrbRecipe[] = [
  { kind: 'silver', gold: 30, dust: 15, needs: [{ id: 'heart_orb', need: 2 }, { id: 'wool', need: 1 }] },
  { kind: 'gold', gold: 80, dust: 40, needs: [{ id: 'orb_silver', need: 2 }, { id: 'wool', need: 2 }] },
];

export function countOrbs(save: PlayerSave, kind: OrbKind): number {
  return kind === 'heart' ? save.heartOrbs : save.orbs?.[kind] ?? 0;
}
export function addOrbs(save: PlayerSave, kind: OrbKind, qty: number): Partial<PlayerSave> {
  if (kind === 'heart') return { heartOrbs: save.heartOrbs + qty };
  return { orbs: { silver: 0, gold: 0, ...save.orbs, [kind]: countOrbs(save, kind) + qty } };
}

/** The kind picked to throw, or the next one there is any of. */
export function getOrbInHand(save: PlayerSave): OrbKind {
  const picked = save.orbKind ?? 'heart';
  return countOrbs(save, picked) > 0 ? picked : ORB_KINDS.find((k) => countOrbs(save, k) > 0) ?? 'heart';
}
export function nextOrb(save: PlayerSave): OrbKind {
  const at = ORB_KINDS.indexOf(getOrbInHand(save));
  return [1, 2, 3].map((i) => ORB_KINDS[(at + i) % 3]).find((k) => countOrbs(save, k) > 0) ?? 'heart';
}

const haveOf = (save: PlayerSave, id: OrbRecipe['needs'][number]['id']): number =>
  id === 'heart_orb' ? save.heartOrbs : id === 'orb_silver' ? countOrbs(save, 'silver') : save.wool ?? 0;
export const listNeeds = (save: PlayerSave, recipe: OrbRecipe) => recipe.needs.map((n) => ({ ...n, have: haveOf(save, n.id) }));
export const canMakeOrb = (save: PlayerSave, recipe: OrbRecipe): boolean =>
  save.gold >= recipe.gold && save.dust >= recipe.dust && listNeeds(save, recipe).every((n) => n.have >= n.need);

export function makeOrb(save: PlayerSave, recipe: OrbRecipe): PlayerSave {
  if (!canMakeOrb(save, recipe)) return save;
  let next: PlayerSave = { ...save, gold: save.gold - recipe.gold, dust: save.dust - recipe.dust };
  for (const { id, need } of recipe.needs) {
    if (id === 'wool') next = { ...next, wool: (next.wool ?? 0) - need };
    else next = { ...next, ...addOrbs(next, id === 'heart_orb' ? 'heart' : 'silver', -need) };
  }
  return { ...next, ...addOrbs(next, recipe.kind, 1) };
}

/** Catch this many of a kind and the field guide pays out. */
export const GUIDE_GOAL = 5;
export const GUIDE_GOLD = 120;
export const isGuideReady = (save: PlayerSave, species: MonsterSpecies): boolean =>
  (save.caughtCount?.[species] ?? 0) >= GUIDE_GOAL && !(save.guidePaid ?? []).includes(species);
export function claimGuide(save: PlayerSave, species: MonsterSpecies): PlayerSave {
  if (!isGuideReady(save, species)) return save;
  return { ...save, gold: save.gold + GUIDE_GOLD, ...addOrbs(save, 'gold', 1), guidePaid: [...(save.guidePaid ?? []), species] };
}
