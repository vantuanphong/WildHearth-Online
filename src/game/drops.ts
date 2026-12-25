import { BOSS_MATERIAL_META, RELIC_WEAPONS, TIER_META } from './data';
import { CardActionId, WorldDrop } from './types';

/** What fell out of a beaten monster: how it flies, lies there and is drawn. */

/** Seconds in the first hop. */
export const HOP = 0.44;
const BOUNCE = 0.2;
/** Lying still, and ready to be picked up. */
export const LANDED = HOP + BOUNCE;
const DROP_LIFE = 45;

/** Common 0, rare 1, epic 2, legendary 3. */
export function getDropRank(d: WorldDrop): number {
  if (d.kind === 'card' && d.card) return ['common', 'rare', 'epic', 'legend'].indexOf(d.card.tier);
  return d.kind === 'relic' ? 3 : d.kind === 'boss_material' ? 2 : 0;
}

/** The same colour, pale enough to read. */
export function getInk(color: string): string {
  const n = parseInt(color.slice(1), 16);
  return `rgb(${[16, 8, 0].map((s) => Math.round(((n >> s) & 255) * 0.6 + 255 * 0.4)).join(', ')})`;
}

export function getDropColor(d: WorldDrop): string {
  if (d.kind === 'card' && d.card) return TIER_META[d.card.tier].color;
  if (d.kind === 'boss_material' && d.materialId) return BOSS_MATERIAL_META[d.materialId].color;
  if (d.kind === 'relic' && d.relicId) return RELIC_WEAPONS[d.relicId].color;
  return d.kind === 'gold' ? '#FFD452' : d.kind === 'dust' ? '#C78CFF' : '#FFF1D0';
}

/** Splits an amount into `n` parts that add up to it again. */
export const share = (total: number, n: number): number[] =>
  Array.from({ length: n }, (_, i) => Math.floor((total * (i + 1)) / n) - Math.floor((total * i) / n)).filter((part) => part > 0);

/** Precious things are never lost, only easier to reach after a while in case they fell somewhere awkward. */
export const isPrecious = (d: WorldDrop): boolean => getDropRank(d) >= 2;
export const getDropReach = (d: WorldDrop, reach: number): number => (isPrecious(d) && d.age < 20 ? 36 : reach);
export const isDropGone = (d: WorldDrop): boolean => d.age >= DROP_LIFE && !isPrecious(d);

/** Up in one high hop, then a small one. */
export function getDropHeight(d: WorldDrop): number {
  const top = 24 + (d.id % 4) * 5;
  if (d.age < HOP) return Math.sin((d.age / HOP) * Math.PI) * top + 10 * (1 - d.age / HOP);
  if (d.age < LANDED) return Math.sin(((d.age - HOP) / BOUNCE) * Math.PI) * 6;
  return 0;
}

/** Sets it off so that it comes down on the spot. */
export function throwDrop(d: WorldDrop, toX: number, toY: number) {
  d.vx = (toX - d.x) / HOP;
  d.vy = (toY - d.y) / HOP;
}

/** Flies until it lands; from then on it lies where it is. */
export function moveDrop(d: WorldDrop, dt: number) {
  const left = Math.max(0, Math.min(dt, HOP - d.age));
  d.age += dt;
  d.x += d.vx * left;
  d.y += d.vy * left;
}

const itemUrls = import.meta.glob<string>('../assets/items/*.png', { eager: true, query: '?url', import: 'default' });
const skillUrls = import.meta.glob<string>('../assets/skills/*.png', { eager: true, query: '?url', import: 'default' });
const pictures = new Map<string, HTMLImageElement>();

function getPicture(url: string | undefined): HTMLImageElement | null {
  if (!url) return null;
  let img = pictures.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    pictures.set(url, img);
  }
  return img.complete && img.naturalWidth ? img : null;
}

const made = new Map<string, HTMLCanvasElement>();
function make(key: string, w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  let c = made.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    paint(ctx);
    made.set(key, c);
  }
  return c;
}

const DARK = '#2B180A';

/** One coin seen a little from above. */
function coin(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const rows: Array<[number, number, number, number, string]> = [
    // Rim and thickness, face, the stamp in the middle, light from the left
    [2, 0, 6, 8, DARK], [1, 1, 8, 6, DARK], [0, 2, 10, 4, DARK],
    [2, 2, 6, 5, '#A9641A'], [1, 3, 8, 3, '#A9641A'], [2, 1, 6, 4, '#FFD452'], [1, 2, 8, 2, '#FFD452'],
    [4, 2, 2, 2, '#D8921F'], [2, 1, 3, 1, '#FFF5C4'], [1, 2, 2, 1, '#FFF5C4'],
  ];
  for (const [dx, dy, w, h, c] of rows) {
    ctx.fillStyle = c;
    ctx.fillRect(x + dx, y + dy, w, h);
  }
}
/** One, a few, or a stack with some beside it: the more it is worth. Laid from the back to the front. */
const PILES = [[[7, 14]], [[8, 11], [2, 14], [11, 16]], [[12, 11], [4, 13], [4, 10], [4, 7], [4, 4], [13, 16], [0, 16]]];

/** Three splinters of the violet stone cards are improved with. */
function splinter(ctx: CanvasRenderingContext2D, x: number, y: number, h: number) {
  for (let i = 0; i < h; i += 1) {
    const half = i < 3 ? i : i > h - 3 ? h - 1 - i : 2;
    ctx.fillStyle = DARK;
    ctx.fillRect(x - half - 1, y + i, half * 2 + 3, 1);
    if (i === 0 || i === h - 1) continue;
    ctx.fillStyle = '#9A5BE0';
    ctx.fillRect(x - half, y + i, half * 2 + 1, 1);
    ctx.fillStyle = i < h / 2 ? '#F0DCFF' : '#C995FF';
    ctx.fillRect(x - half, y + i, Math.max(1, half), 1);
  }
}

/** A picture of 24 by 24, or a card of 18 by 24. Null until it is loaded. */
function getDropImage(d: WorldDrop): HTMLCanvasElement | HTMLImageElement | null {
  if (d.kind === 'gold') {
    const size = (d.value ?? 0) >= 40 ? 2 : (d.value ?? 0) >= 14 ? 1 : 0;
    return make(`gold${size}`, 24, 24, (ctx) => PILES[size].forEach(([x, y]) => coin(ctx, x, y)));
  }
  if (d.kind === 'dust') {
    return make('dust', 24, 24, (ctx) => {
      splinter(ctx, 7, 12, 10);
      splinter(ctx, 17, 13, 9);
      splinter(ctx, 12, 8, 15);
    });
  }
  if (d.kind === 'card' && d.card) {
    const { actionId, tier } = d.card;
    const art = getPicture(skillUrls[`../assets/skills/${actionId}.png`]);
    if (!art) return null;
    const { border, color, bg } = TIER_META[tier];
    return make(`card-${actionId}-${tier}`, 36, 48, (ctx) => {
      const layers: Array<[number, string]> = [[0, DARK], [2, border], [4, color], [6, DARK], [7, bg]];
      for (const [inset, c] of layers) {
        ctx.fillStyle = c;
        ctx.fillRect(inset, inset, 36 - inset * 2, 48 - inset * 2);
      }
      // Corners off, like the cards in the album
      for (const [x, y] of [[0, 0], [34, 0], [0, 46], [34, 46]]) ctx.clearRect(x, y, 2, 2);
      ctx.drawImage(art, 7, 9, 22, 22);
      ctx.fillStyle = color;
      for (let i = 0; i <= getDropRank(d); i += 1) ctx.fillRect(16 - getDropRank(d) * 3 + i * 6, 35, 4, 4);
    });
  }
  const name = d.kind === 'seed' ? `seed_${d.cropId}` : d.kind === 'boss_material' ? d.materialId : d.kind === 'relic' ? `relic_${RELIC_WEAPONS[d.relicId!].weapon}` : d.kind;
  return getPicture(itemUrls[`../assets/items/${name}.png`]);
}

/** Light standing over something rare: steps of it, thinner towards the top. */
function getBeam(color: string): HTMLCanvasElement {
  return make(`beam${color}`, 18, 72, (ctx) => {
    ctx.fillStyle = color;
    for (let y = 0; y < 72; y += 4) {
      const up = 1 - y / 72;
      const strength = (1 - up) ** 1.4;
      ctx.globalAlpha = strength * 0.38;
      ctx.fillRect(2, y, 14, 4);
      ctx.globalAlpha = strength * 0.6;
      ctx.fillRect(6, y, 6, 4);
    }
  });
}

/** A four-pointed glint. */
function glint(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.fillRect(x - size, y, size * 2 + 1, 1);
  ctx.fillRect(x, y - size, 1, size * 2 + 1);
  if (size > 2) ctx.fillRect(x - 1, y - 1, 3, 3);
}

/** `time` is the game's own clock. */
export function drawDrop(ctx: CanvasRenderingContext2D, d: WorldDrop, time: number) {
  // About to be gone
  if (!isPrecious(d) && d.age > DROP_LIFE - 6 && Math.floor(d.age * 7) % 2) return;
  const image = getDropImage(d);
  const rank = getDropRank(d);
  const color = getDropColor(d);
  const x = Math.round(d.x);
  const y = Math.round(d.y);
  const lying = Math.max(0, d.age - LANDED);
  const up = getDropHeight(d) + (d.pulled ? Math.min(8, d.pulled * 30) : 0);

  ctx.save();
  ctx.fillStyle = 'rgba(20, 26, 20, 0.3)';
  const wide = Math.round(9 - Math.min(4, up * 0.12));
  ctx.fillRect(x - wide, y - 1, wide * 2, 3);
  ctx.fillRect(x - wide + 2, y - 2, wide * 2 - 4, 5);

  if (rank > 0 && lying > 0 && !d.pulled) {
    const grown = Math.min(1, lying / 0.35);
    const tall = Math.round((34 + rank * 16) * grown);
    ctx.globalAlpha = 0.82 + Math.sin(time * 2.6 + d.id) * 0.18;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(getBeam(color), x - 9, y - tall, 18, tall);
    ctx.globalCompositeOperation = 'source-over';
    // Motes going up in it
    ctx.fillStyle = color;
    for (let i = 0; i < rank + 1; i += 1) {
      const way = (time * 0.45 + i / (rank + 1) + d.id * 0.17) % 1;
      ctx.globalAlpha = grown * Math.sin(way * Math.PI);
      ctx.fillRect(x - 6 + ((i * 7 + d.id * 3) % 12), y - Math.round(way * tall), 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  if (image) {
    const card = d.kind === 'card';
    const [w, h] = card ? [18, 24] : d.kind === 'relic' ? [30, 30] : [24, 24];
    // Coins lie flat; the rest stands and breathes a little
    const bob = lying > 0 && d.kind !== 'gold' ? Math.round(1.5 + Math.sin(time * 2.8 + d.id) * 1.5) : 0;
    // A card turns over in the air
    const turn = card && d.age < HOP ? Math.cos((d.age / HOP) * Math.PI * 4) : 1;
    const squash = d.age >= HOP && d.age < HOP + 0.08 ? 0.86 : 1;
    const shrink = d.pulled ? Math.max(0.6, 1 - d.pulled * 0.8) : 1;
    ctx.translate(x, y + 2 - Math.round(up) - bob);
    ctx.scale(Math.max(0.12, Math.abs(turn)) * (2 - squash) * shrink, squash * shrink);
    ctx.drawImage(image, -w / 2, -h, w, h);
    // Something catches the light every now and then
    const beat = (time * 0.4 + d.id * 0.37) % 1;
    if (lying > 0 && beat < 0.14) {
      ctx.fillStyle = '#FFFFFF';
      glint(ctx, d.id % 2 ? 5 : -6, -h + 7, beat > 0.04 && beat < 0.1 ? 3 : 1);
    }
  }
  ctx.restore();
}

/** Names over what is rare, none on top of another. */
export function drawDropNames(ctx: CanvasRenderingContext2D, drops: Array<{ drop: WorldDrop; name: string }>) {
  const taken: Array<[x: number, y: number, half: number]> = [];
  ctx.save();
  ctx.font = '14px VT323, monospace';
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#2A170C';
  for (const { drop, name } of [...drops].sort((a, b) => b.drop.y - a.drop.y)) {
    const x = Math.round(drop.x);
    const half = ctx.measureText(name).width / 2 + 3;
    let y = Math.round(drop.y - 38);
    while (taken.some(([tx, ty, th]) => Math.abs(ty - y) < 13 && Math.abs(tx - x) < th + half)) y -= 13;
    taken.push([x, y, half]);
    ctx.strokeText(name, x, y);
    ctx.fillStyle = getInk(getDropColor(drop));
    ctx.fillText(name, x, y);
  }
  ctx.restore();
}

/** One line of what has just gone into the bag. */
export interface Gain {
  id: number;
  /** Lines of the same thing add up while they are on show. */
  key: string;
  /** A picture from the items, or else the art of a card. */
  icon?: string;
  card?: CardActionId;
  name: string;
  qty: number;
  color?: string;
  left: number;
}
export const GAIN_TIME = 3.2;
const MOST_GAINS = 6;

export function addGain(gains: Gain[], id: number, what: Omit<Gain, 'id' | 'left'>): Gain[] {
  const same = gains.find((g) => g.key === what.key);
  if (same) return gains.map((g) => (g === same ? { ...g, qty: g.qty + what.qty, left: GAIN_TIME } : g));
  return [...gains, { ...what, id, left: GAIN_TIME }].slice(-MOST_GAINS);
}
