import { getLoadedMask, getLoadedSprite, getSpritesLeft, LoadedSpriteKey } from './assetLoader';
import { readPixels } from './tileAverage';
import { HeroLook, Worn } from './types';
import { getOutfit, getWornId, putOnHat, Shades } from './wardrobe';

export type LookPart = keyof HeroLook;
type Ramp = [dark: string, mid: string, light: string];
export interface Dye { name: [en: string, vi: string]; /** Shown on the button. */ swatch: string; /** Missing for the colours the hero was drawn in. */ ramp?: Ramp }

const dye = (en: string, vi: string, ...ramp: Ramp): Dye => ({ name: [en, vi], swatch: ramp[1], ramp });

export const LOOK_PARTS: LookPart[] = ['hair', 'skin', 'cloak', 'tunic'];
export const PART_NAMES: Record<LookPart, [en: string, vi: string]> = {
  hair: ['Hair', 'Tóc'], skin: ['Skin', 'Da'], cloak: ['Cloak', 'Áo choàng'], tunic: ['Tunic', 'Áo trong'],
};

/** The first of each is the drawing as it is. Only add at the end: a save keeps the place in the list. */
export const DYES: Record<LookPart, Dye[]> = {
  hair: [
    { name: ['Chestnut', 'Nâu hạt dẻ'], swatch: '#6D361B' },
    dye('Black', 'Đen', '#0F0C16', '#2B2733', '#5F5A6B'),
    dye('Straw', 'Vàng rơm', '#5A3414', '#B9832E', '#F0CB66'),
    dye('Ginger', 'Cam gừng', '#4A1710', '#AE481E', '#F0913F'),
    dye('Silver', 'Bạc', '#43434F', '#8E8F9C', '#DADCE0'),
    dye('Rose', 'Hồng', '#4A1733', '#A84A78', '#EB95B5'),
  ],
  skin: [
    { name: ['Peach', 'Hồng đào'], swatch: '#FCB48E' },
    dye('Fair', 'Trắng', '#AE6A58', '#FACBB0', '#FFE4D0'),
    dye('Honey', 'Mật ong', '#8A4B2C', '#DB9D69', '#EFBD8B'),
    dye('Brown', 'Nâu', '#5C2F1E', '#AA6A41', '#CB8E5E'),
    dye('Dark', 'Nâu đậm', '#3A1D16', '#784830', '#9A6643'),
  ],
  cloak: [
    { name: ['Red', 'Đỏ'], swatch: '#8E2C33' },
    dye('Forest', 'Xanh rừng', '#14301F', '#2F6B3F', '#64A552'),
    dye('Night blue', 'Xanh đêm', '#131E42', '#2B4A86', '#5788C6'),
    dye('Ochre', 'Vàng nghệ', '#4A2810', '#AC6D21', '#E5AA42'),
    dye('Violet', 'Tím', '#25133F', '#5C3585', '#9A6ABB'),
    dye('Coal', 'Than', '#17161D', '#3D3B47', '#72717E'),
    dye('Linen', 'Vải mộc', '#5A4744', '#B5A48E', '#ECE2CA'),
  ],
  tunic: [
    { name: ['Blue', 'Xanh dương'], swatch: '#4B7FAD' },
    dye('Linen', 'Vải mộc', '#6A5546', '#CDBB9C', '#EFE5CD'),
    dye('Moss', 'Xanh rêu', '#2B3A1E', '#64803B', '#93AE55'),
    dye('Clay', 'Đất nung', '#55231B', '#B05B3B', '#D98658'),
    dye('Plum', 'Mận', '#3A1C3B', '#7E4A7D', '#AC76A5'),
    dye('Slate', 'Xám đá', '#2B303B', '#66707E', '#94A0AC'),
  ],
};

/** Red channel of a mask, see tools/hero_masks.py. */
const MARK: Record<number, LookPart> = { 40: 'cloak', 80: 'tunic', 120: 'skin', 160: 'hair' };
/** How bright the shadow, body and light of each part were drawn, 0 to 255. */
const DRAWN: Record<LookPart, Shades> = { cloak: [29, 54, 94], tunic: [54, 117, 156], skin: [102, 196, 217], hair: [33, 66, 130] };

export const PLAIN: HeroLook = { hair: 0, skin: 0, cloak: 0, tunic: 0 };

export function readLook(raw: unknown): HeroLook {
  const from = (raw ?? {}) as Partial<HeroLook>;
  const pick = (part: LookPart) => (Number.isInteger(from[part]) && DYES[part][from[part]!] ? from[part]! : 0);
  return { hair: pick('hair'), skin: pick('skin'), cloak: pick('cloak'), tunic: pick('tunic') };
}

export const rollLook = (): HeroLook => {
  const roll = (part: LookPart) => Math.floor(Math.random() * DYES[part].length);
  return { hair: roll('hair'), skin: roll('skin'), cloak: roll('cloak'), tunic: roll('tunic') };
};

const parse = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** The colour for every brightness, running through the three of the dye. */
function buildRamp(ramp: Ramp, [low, mid, high]: Shades): Uint8ClampedArray {
  const table = new Uint8ClampedArray(256 * 3);
  const stops: Array<[number, number[]]> = [[0, parse(ramp[0]).map((v) => v * 0.35)], [low, parse(ramp[0])], [mid, parse(ramp[1])], [high, parse(ramp[2])], [255, parse(ramp[2]).map((v) => v + (255 - v) * 0.45)]];
  for (let l = 0; l < 256; l += 1) {
    const i = Math.max(1, stops.findIndex(([at]) => at >= l));
    const [[from, a], [to, b]] = [stops[i - 1], stops[i]];
    const p = (l - from) / (to - from);
    for (let k = 0; k < 3; k += 1) table[l * 3 + k] = a[k] + (b[k] - a[k]) * p;
  }
  return table;
}

/** The last few of each pose: a window may show him dressed differently from the world behind it. */
const dressed = new Map<LoadedSpriteKey, Array<{ look: string; image: HTMLCanvasElement }>>();
const KEPT = 4;

/** A drawing of the hero in the chosen colours and clothes. */
export function getDressedHero(key: LoadedSpriteKey, look: HeroLook | undefined, worn?: Worn): HTMLCanvasElement | null {
  const outfit = getOutfit(key, worn);
  const plain = outfit?.sprite ?? getLoadedSprite(key);
  const dyed = look && LOOK_PARTS.some((part) => look[part]);
  if (!plain || (!dyed && !outfit)) return plain;
  const id = `${dyed ? LOOK_PARTS.map((part) => look[part]).join() : ''}/${outfit ? getWornId(worn) : ''}`;
  const known = dressed.get(key) ?? [];
  const same = known.find((k) => k.look === id);
  if (same) return same.image;
  const coloured = dyed ? dyeHero(plain, outfit?.mask ?? getLoadedMask(key), look, { ...DRAWN, ...outfit?.drawn }) : plain;
  // Hats go on bare heads only, and the traveller has his hood up
  const image = outfit ? putOnHat(key, worn, coloured) : coloured;
  // While pictures are still on their way it may lack its hat
  if (image !== plain && !getSpritesLeft()) dressed.set(key, [{ look: id, image }, ...known].slice(0, KEPT));
  return image;
}

function dyeHero(plain: HTMLCanvasElement, mask: HTMLCanvasElement | null, look: HeroLook, drawn: Record<LookPart, Shades>): HTMLCanvasElement {
  if (!mask) return plain;

  const image = readPixels(plain);
  const marks = readPixels(mask).data;
  const { data } = image;
  const ramps = LOOK_PARTS.reduce<Partial<Record<LookPart, Uint8ClampedArray>>>((all, part) => {
    const { ramp } = DYES[part][look[part]] ?? {};
    return ramp ? { ...all, [part]: buildRamp(ramp, drawn[part]) } : all;
  }, {});
  for (let i = 0; i < data.length; i += 4) {
    const table = ramps[MARK[marks[i]]];
    if (!table || !data[i + 3]) continue;
    const l = Math.round(data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) * 3;
    for (let k = 0; k < 3; k += 1) data[i + k] = table[l + k];
  }
  const canvas = document.createElement('canvas');
  canvas.width = plain.width;
  canvas.height = plain.height;
  canvas.getContext('2d')!.putImageData(image, 0, 0);
  return canvas;
}
