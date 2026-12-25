import { MonsterSpecies } from './types';
import { getIsleDistance, ISLES, REEF, SEA_BOTTOM, SEA_MIN_X, SEA_TOP, getSeaBank, getSeaDepth } from './sea';

/** Creatures of the sea. None of them can be tied up, and all are stronger than what walks on land. */
export const SEA_KINDS = ['crab', 'jelly', 'puffer', 'shark'] as const;
export type SeaKind = (typeof SEA_KINDS)[number];
export const isSeaKind = (species: MonsterSpecies): species is SeaKind => (SEA_KINDS as readonly string[]).includes(species);

export interface SeaSpawn { x: number; y: number; species: SeaKind; level: [number, number]; night?: true }
export const SEA_SPAWNS: SeaSpawn[] = [
  // Lantern Bay: crabs on the sand, the rest keeps off the way to the first island
  { x: -1130, y: 1420, species: 'crab', level: [22, 26] },
  { x: -880, y: 1460, species: 'crab', level: [22, 26] },
  { x: -1020, y: 1480, species: 'crab', level: [23, 27], night: true },
  { x: -1080, y: 300, species: 'crab', level: [22, 25], night: true },
  { x: -760, y: 1080, species: 'jelly', level: [23, 27] },
  { x: -1640, y: 380, species: 'jelly', level: [24, 28] },
  { x: -1540, y: 1240, species: 'puffer', level: [24, 28] },
  { x: -1840, y: 860, species: 'puffer', level: [25, 29] },
  // The shelf
  { x: -2080, y: 260, species: 'jelly', level: [27, 32] },
  { x: -2040, y: 1180, species: 'shark', level: [28, 33] },
  { x: -2360, y: 1440, species: 'crab', level: [27, 32] },
  { x: -2500, y: 1530, species: 'crab', level: [27, 32] },
  { x: -2860, y: 1180, species: 'shark', level: [30, 35] },
  { x: -3060, y: 1620, species: 'puffer', level: [28, 33] },
  { x: -3440, y: 460, species: 'jelly', level: [29, 34] },
  { x: -3500, y: 1040, species: 'crab', level: [30, 35] },
  { x: -3740, y: 1160, species: 'crab', level: [30, 35] },
  { x: -3620, y: 1420, species: 'jelly', level: [30, 35] },
  { x: -3980, y: 720, species: 'shark', level: [32, 38] },
  { x: -4060, y: 1480, species: 'shark', level: [33, 40] },
];
/** Seen from this far on, forgotten beyond the second. */
export const WAKE = 1500;
export const FORGET = 2300;
export const RETURN = 70;

/** Swimmers stay where it is deep, crabs where they can stand. */
export function keepInSea(species: SeaKind, x: number, y: number, radius: number): { x: number; y: number } {
  x = Math.max(SEA_MIN_X + 60, Math.min(-330, x));
  y = Math.max(SEA_TOP + 14, Math.min(SEA_BOTTOM - 14, y));
  if (species === 'crab') {
    const home = [...ISLES, REEF].reduce((a, b) => (getIsleDistance(b, x, y) < getIsleDistance(a, x, y) ? b : a));
    const out = getIsleDistance(home, x, y) - (home === REEF ? -20 : 4);
    if (out <= 0) return { x, y };
    const d = Math.max(1, Math.hypot(home.x - x, home.y - y));
    return { x: x + ((home.x - x) / d) * out, y: y + ((home.y - y) / d) * out };
  }
  const short = 18 + radius * 0.5 - getSeaDepth(x, y);
  if (short <= 0) return { x, y };
  const bank = getSeaBank(x, y);
  return { x: x - bank.x * short, y: y - bank.y * short };
}

const px = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, w, h);
};
/** All one sees of a shark before it comes up: the fin, and the water it parts. */
export function drawFin(ctx: CanvasRenderingContext2D, x: number, y: number, left: boolean, moving: boolean, elapsed: number) {
  const s = left ? -1 : 1;
  ctx.fillStyle = 'rgba(8, 28, 62, 0.42)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 40, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let row = 0; row < 15; row += 1) {
    const f = row / 14;
    // Swept back like a sickle
    const back = Math.pow(1 - f, 1.8) * -20;
    const w = 4 + f * 20;
    px(ctx, x + s * (back + 2) - w / 2 - 2, y - 28 + row * 2, w + 4, 2, '#0D1A2E');
    px(ctx, x + s * (back + 2) - w / 2, y - 28 + row * 2, w, 2, row % 5 === 4 ? '#2E4A6E' : '#3E6490');
    if (row > 1) px(ctx, x + s * (back + 2) + (s > 0 ? w / 2 - 4 : -w / 2), y - 28 + row * 2, 4, 2, '#7FA6CC');
  }
  for (let i = 0; i < (moving ? 7 : 3); i += 1) {
    const t = (elapsed * 1.5 + i / 7) % 1;
    ctx.globalAlpha = (1 - t) * 0.85;
    px(ctx, x - s * (6 + t * 46) - 4, y + 1 - t * 8, 10, 2, '#E9FBFF');
    px(ctx, x - s * (6 + t * 46) - 4, y + 4 + t * 8, 10, 2, '#BFE8F8');
  }
  ctx.globalAlpha = 1;
}
