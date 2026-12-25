import { getClothing } from './assetLoader';
import type { HeroLook, HatId, OutfitId, Worn } from './types';

type LookPart = keyof HeroLook;
/** How bright the shadow, body and light of a part were drawn, 0 to 255, for the dyes to go by. */
export type Shades = [shadow: number, body: number, light: number];

interface Outfit {
  name: [en: string, vi: string];
  drawn: Partial<Record<LookPart, Shades>>;
}
interface Hat {
  name: [en: string, vi: string];
  /** For each pose the drawing of the hat, and where its corner goes, counted from the corner of the hero's. */
  on: Partial<Record<string, { drawing: string; x: number; y: number }>>;
}

/**
 * Clothes, cut by tools/cut_outfit.py into src/assets/outfits/<id>/<pose>.png. Every pose has the size
 * and footing of the traveller's; one that is not drawn yet shows the traveller's instead.
 */
export const OUTFITS: Record<OutfitId, Outfit> = {
  farmer: { name: ['Farmer', 'Nông Dân'], drawn: { cloak: [48, 65, 92], tunic: [150, 203, 241] } },
};

/** Cut by tools/cut_hat.py, which also prints the places. */
export const HATS: Record<HatId, Hat> = {
  straw: {
    name: ['Straw hat', 'Nón rơm'],
    on: {
      hero: { drawing: 'hero', x: -10, y: -7 },
      heroWalk: { drawing: 'hero', x: 3, y: -7 },
      heroAttack: { drawing: 'heroAttack', x: 14, y: -8 },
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
const bodies = new WeakMap<HTMLCanvasElement, number>();
/** How tall the hero is in a drawing, without what sticks out above him. His feet are always at the bottom, in the middle. */
export const getBodyHeight = (image: HTMLCanvasElement): number => bodies.get(image) ?? image.height;

/** Puts the hat on a bare head. The hair that would stand out above it goes underneath. */
export function putOnHat(pose: string, worn: Worn | undefined, hero: HTMLCanvasElement): HTMLCanvasElement {
  const place = worn?.hat && HATS[worn.hat].on[pose];
  const hat = place && getClothing(`hats/${worn!.hat}/${place.drawing}`);
  if (!place || !hat) return hero;
  const side = Math.max(0, -place.x, place.x + hat.width - hero.width);
  const canvas = document.createElement('canvas');
  canvas.width = hero.width + side * 2;
  canvas.height = hero.height + ABOVE;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(hero, side, ABOVE);
  const [left, top] = [side + place.x, ABOVE + place.y];
  const { data } = hat.getContext('2d')!.getImageData(0, 0, hat.width, hat.height);
  for (let x = 0; x < hat.width; x += 1) {
    let y = 0;
    while (y < hat.height && !data[(y * hat.width + x) * 4 + 3]) y += 1;
    if (y < hat.height) ctx.clearRect(left + x, 0, 1, top + y);
  }
  ctx.drawImage(hat, left, top);
  bodies.set(canvas, hero.height);
  return canvas;
}
