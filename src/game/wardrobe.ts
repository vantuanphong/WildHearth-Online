import { getClothing } from './assetLoader';
import type { HeroLook, HatId, OutfitId, Worn } from './types';

type LookPart = keyof HeroLook;
/** How bright the shadow, body and light of a part were drawn, 0 to 255, for the dyes to go by. */
export type Shades = [shadow: number, body: number, light: number];

interface Outfit {
  name: [en: string, vi: string];
  drawn: Partial<Record<LookPart, Shades>>;
}
type Box = [left: number, top: number, right: number, bottom: number];
interface Hat {
  name: [en: string, vi: string];
  /** Where its corner goes in each pose, counted from the corner of the hero's drawing. Boxes are hands held in front of it. */
  on: Partial<Record<string, [x: number, y: number, ...hands: Box[]]>>;
}

/**
 * Clothes, cut by tools/cut_outfit.py into src/assets/outfits/<id>/<pose>.png. Every pose has the size
 * and footing of the traveller's; one that is not drawn yet shows the traveller's instead.
 */
export const OUTFITS: Record<OutfitId, Outfit> = {
  farmer: { name: ['Farmer', 'Nông Dân'], drawn: { cloak: [48, 65, 92], tunic: [150, 203, 241] } },
};

/** Cut by tools/cut_hat.py: one drawing, src/assets/hats/<id>.png, for he is seen from the same side in every pose. */
export const HATS: Record<HatId, Hat> = {
  straw: {
    name: ['Straw hat', 'Nón rơm'],
    on: {
      hero: [0, -4],
      heroWalk: [13, -4],
      heroAttack: [31, -2],
      heroFall: [37, -1],
      heroFly: [31, -2],
      heroLand: [38, -2],
      heroRide: [6, -3],
      heroSit: [27, -3],
      heroStomp: [33, 10, [18, 14, 36, 38], [74, 16, 92, 38]],
      heroTuck: [33, -2],
      heroUp: [44, -2],
    },
  },
};

export function readWorn(raw: unknown): Worn | undefined {
  const from = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const outfit = typeof from.outfit === 'string' && Object.hasOwn(OUTFITS, from.outfit) ? (from.outfit as OutfitId) : undefined;
  const hat = typeof from.hat === 'string' && Object.hasOwn(HATS, from.hat) ? (from.hat as HatId) : undefined;
  return outfit || hat ? { ...(outfit && { outfit }), ...(hat && { hat }) } : undefined;
}

export const getWornId = (worn: Worn | undefined): string => (worn ? `${worn.outfit ?? ''}+${worn.hat ?? ''}` : '');

/** The clothes in one pose, or null when he keeps the traveller's. */
export function getOutfit(pose: string, worn: Worn | undefined) {
  if (!worn?.outfit) return null;
  const sprite = getClothing(`outfits/${worn.outfit}/${pose}`);
  const mask = getClothing(`outfits/${worn.outfit}/${pose}.mask`);
  return sprite && mask ? { sprite, mask, drawn: OUTFITS[worn.outfit].drawn } : null;
}

/** Room above the head, a multiple of three so that he is not drawn a hair larger for wearing a hat. */
const ABOVE = 9;
/** How far down the hat no hair may stick out beside it. */
const BRIM = 20;
const bodies = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
/** The hero's drawing without the room added for a hat. His feet are always at the bottom, and he stays in the middle. */
export const getBody = (image: HTMLCanvasElement): { width: number; height: number } => bodies.get(image) ?? image;

/** Puts the hat on a bare head. The hair that would stand out above it goes underneath. */
export function putOnHat(pose: string, worn: Worn | undefined, hero: HTMLCanvasElement): HTMLCanvasElement {
  const place = worn?.hat && HATS[worn.hat].on[pose];
  const hat = place && getClothing(`hats/${worn!.hat}`);
  if (!place || !hat) return hero;
  const [x, y, ...hands] = place;
  const side = Math.max(0, -x, x + hat.width - hero.width);
  const canvas = document.createElement('canvas');
  canvas.width = hero.width + side * 2;
  canvas.height = hero.height + ABOVE;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(hero, side, ABOVE);
  const [left, top] = [side + x, ABOVE + y];
  const { data } = hat.getContext('2d')!.getImageData(0, 0, hat.width, hat.height);
  ctx.clearRect(0, 0, left, top + BRIM);
  ctx.clearRect(left + hat.width, 0, canvas.width, top + BRIM);
  for (let i = 0; i < hat.width; i += 1) {
    let j = 0;
    while (j < hat.height && !data[(j * hat.width + i) * 4 + 3]) j += 1;
    ctx.clearRect(left + i, 0, 1, top + Math.min(j, BRIM));
  }
  ctx.drawImage(hat, left, top);
  for (const [l, t, r, b] of hands) ctx.drawImage(hero, l, t, r - l, b - t, side + l, ABOVE + t, r - l, b - t);
  bodies.set(canvas, hero);
  return canvas;
}
