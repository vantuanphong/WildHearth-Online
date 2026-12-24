import { WORLD_HEIGHT, WORLD_WIDTH } from './data';
import { hash2, noise } from './noise';

/** Everything about the two caves that comes from their shape: rock, lava, ice, walls to bump into. */
export const CAVE_X = 1060;

export interface Pool {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export const LAVA_POOLS: Pool[] = [
  { x: 1664, y: 528, rx: 50, ry: 33 },
  { x: 1872, y: 706, rx: 88, ry: 38 },
  { x: 1880, y: 196, rx: 76, ry: 32 },
  { x: 2084, y: 474, rx: 30, ry: 58 },
];

const ICE: Pool[] = [
  { x: 1330, y: 1292, rx: 104, ry: 48 },
  { x: 1560, y: 1592, rx: 134, ry: 62 },
  { x: 1926, y: 1580, rx: 104, ry: 56 },
  { x: 1600, y: 990, rx: 70, ry: 34 },
];

const ROCKS: Pool[] = [
  { x: 1616, y: 700, rx: 30, ry: 34 },
  { x: 2044, y: 346, rx: 32, ry: 34 },
  { x: 1762, y: 252, rx: 32, ry: 32 },
  { x: 1560, y: 1282, rx: 112, ry: 38 },
  { x: 1962, y: 1290, rx: 104, ry: 38 },
  { x: 1276, y: 1476, rx: 58, ry: 36 },
  { x: 1690, y: 1716, rx: 40, ry: 46 },
  { x: 2056, y: 1606, rx: 34, ry: 42 },
];

/** Braziers on both sides of each way in. */
export const BRAZIERS = [
  { x: 1530, y: 318 },
  { x: 1530, y: 456 },
  { x: 1270, y: 858 },
  { x: 1430, y: 858 },
  { x: 1812, y: 930 },
  { x: 1964, y: 930 },
];

const emberEdge = (y: number) => 1556 + (noise(y * 0.4, 20) - 0.5) * 44;
const frostTop = (x: number) => 878 + (noise(x * 0.4, 90) - 0.5) * 40;
const frostLeft = (y: number) => 1128 + (noise(y * 0.4, 150) - 0.5) * 40;

export type CaveKind = 'ember' | 'frost';

export function getCave(x: number, y: number): CaveKind | null {
  if (x < CAVE_X || y < 0) return null;
  if (y > frostTop(x)) return x > frostLeft(y) ? 'frost' : null;
  return x > emberEdge(y) ? 'ember' : null;
}

const OUTSIDE = 0;
const FLOOR = 1;
const WALL = 2;
const LAVA = 3;
const LAVA_RIM = 4;
const ICE_FLOOR = 5;

const reach = (p: Pool, x: number, y: number, jag: number) =>
  Math.hypot((x - p.x) / p.rx, (y - p.y) / p.ry) + jag;

function classify(x: number, y: number): number {
  const n = noise(x * 1.1, y * 1.1) - 0.5;
  const jag = n * 26;
  const ember = x - emberEdge(y);
  const top = y - frostTop(x);
  const left = x - frostLeft(y);

  if (Math.abs(ember) < 32 + jag && top < 12 && (y < 318 + jag * 0.3 || y > 424 + jag * 0.3)) return WALL;
  if (left > -30 && Math.abs(top) < 34 + jag) {
    const woodsGate = x > 1294 + jag * 0.3 && x < 1406 + jag * 0.3;
    const emberGate = x > 1832 + jag * 0.3 && x < 1944 + jag * 0.3;
    if (!woodsGate && !emberGate) return WALL;
  }
  if (Math.abs(left) < 30 + jag && top > -20) return WALL;

  const cave = getCave(x, y);
  if (!cave) return OUTSIDE;
  if (x > 2118 + jag || (y < 52 + jag && cave === 'ember') || y > WORLD_HEIGHT - 30 + jag) return WALL;
  for (const rock of ROCKS) if (reach(rock, x, y, n * 0.5) < 1) return WALL;
  if (cave === 'ember') {
    for (const pool of LAVA_POOLS) {
      const d = reach(pool, x, y, n * 0.3);
      if (d < 1) return LAVA;
      if (d < 1.2) return LAVA_RIM;
    }
  } else {
    for (const ice of ICE) if (reach(ice, x, y, n * 0.45) < 1) return ICE_FLOOR;
  }
  return FLOOR;
}

const CELL = 8;
let solid: Uint8Array | null = null;
const solidW = Math.ceil((WORLD_WIDTH - CAVE_X) / CELL);
const solidH = Math.ceil(WORLD_HEIGHT / CELL);

function getSolid(): Uint8Array {
  if (solid) return solid;
  solid = new Uint8Array(solidW * solidH);
  for (let cy = 0; cy < solidH; cy += 1) {
    for (let cx = 0; cx < solidW; cx += 1) {
      const kind = classify(CAVE_X + (cx + 0.5) * CELL, (cy + 0.5) * CELL);
      if (kind === WALL || kind === LAVA) solid[cy * solidW + cx] = kind === WALL ? 1 : 2;
    }
  }
  return solid;
}

/** Calls back with every solid block close enough to touch a body of this size. */
export function eachCaveBlock(x: number, y: number, radius: number, push: (x1: number, y1: number, x2: number, y2: number) => void) {
  if (x + radius < CAVE_X || y < 0) return;
  const grid = getSolid();
  const x0 = Math.max(0, Math.floor((x - radius - CAVE_X) / CELL));
  const x1 = Math.min(solidW - 1, Math.floor((x + radius - CAVE_X) / CELL));
  const y0 = Math.max(0, Math.floor((y - radius) / CELL));
  const y1 = Math.min(solidH - 1, Math.floor((y + radius) / CELL));
  for (let cy = y0; cy <= y1; cy += 1) {
    for (let cx = x0; cx <= x1; cx += 1) {
      if (!grid[cy * solidW + cx]) continue;
      const left = CAVE_X + cx * CELL;
      push(left, cy * CELL, left + CELL, (cy + 1) * CELL);
    }
  }
}

const rgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16),
];
const ramp = (...colors: string[]) => colors.map(rgb);
const pick = (colors: number[][], n: number) => colors[Math.max(0, Math.min(colors.length - 1, Math.floor(n * colors.length)))];

const EMBER_FLOOR = ramp('#33262D', '#3B2B32', '#443138', '#4D383D', '#584044');
const EMBER_TOP = ramp('#5B474B', '#6A5354', '#7A6160');
const EMBER_FACE = ramp('#21161D', '#2D1E25', '#3B282D', '#4A3336');
const FROST_FLOOR = ramp('#2A4560', '#31506D', '#3A5C7B', '#446989', '#507897');
const FROST_TOP = ramp('#A9C6DB', '#C3DAEA', '#DDECF6');
const FROST_FACE = ramp('#1A2F47', '#25415E', '#325474', '#43698B');
const MOSS_TOP = ramp('#47653A', '#587747', '#6C8A56');
const MOSS_FACE = ramp('#2B2A2B', '#3A3836', '#4B4843', '#5D5950');
const LAVA_HOT = ramp('#A92E1C', '#D9481F', '#F2742B', '#FFA63F', '#FFD873');
const ICE_TONES = ramp('#7DB6D6', '#92C6E1', '#A9D6EB', '#C0E4F3');

const ART = 2;
const FACE = 22;
let painted: HTMLCanvasElement | null = null;

/** The caves' ground and cliffs, painted once. Transparent everywhere outside. */
export function getCaveGround(): HTMLCanvasElement {
  if (painted) return painted;
  const w = Math.ceil((WORLD_WIDTH - CAVE_X) / ART);
  const h = Math.ceil(WORLD_HEIGHT / ART);
  const kinds = new Uint8Array(w * h);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) kinds[y * w + x] = classify(CAVE_X + x * ART, y * ART);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(w, h);
  const px = image.data;

  for (let x = 0; x < w; x += 1) {
    const wx = CAVE_X + x * ART;
    // Climbing each column from the bottom: how far above the foot of the cliff are we?
    let climb = 0;
    for (let y = h - 1; y >= 0; y -= 1) {
      const i = y * w + x;
      const wy = y * ART;
      const kind = kinds[i];
      const grain = hash2(x, y);
      let c: number[] = [0, 0, 0];
      let light = 1;
      let alpha = 255;

      if (kind === WALL) {
        // Moss, basalt and ice creep into each other instead of meeting in a line
        const creep = (noise(wx * 1.5 + 10, wy * 1.5) - 0.5) * 70 + (grain - 0.5) * 10;
        const footY = wy + (climb < FACE ? (climb + 2) * ART : 0);
        const cave = getCave(wx + creep, footY + creep * 0.6);
        const tops = cave === 'ember' ? EMBER_TOP : cave === 'frost' ? FROST_TOP : MOSS_TOP;
        const faces = cave === 'ember' ? EMBER_FACE : cave === 'frost' ? FROST_FACE : MOSS_FACE;
        const footOpen = y + climb + 1 < h;
        if (footOpen && climb < FACE) {
          // Broken vertical slabs, darker towards the foot
          const slab = noise(wx * 1.7, wy * 0.35 + 40);
          c = pick(faces, slab * 0.7 + (climb / FACE) * 0.42);
          if (Math.abs(noise(wx * 1.3 + 90, wy * 0.5) - 0.5) < 0.018) light = 0.66;
          if (climb < 2) light = 0.6;
          if (climb >= FACE - 2) {
            c = tops[2];
            light = 1.1;
          }
        } else {
          c = pick(tops, noise(wx * 0.9 + 30, wy * 0.9) * 0.9 + grain * 0.12);
          if (y > 0 && kinds[i - w] !== WALL) light = 0.62;
          else if (Math.abs(noise(wx * 0.8 + 15, wy * 0.8 + 77) - 0.5) < 0.012) light = 0.74;
          else if ((x > 0 && kinds[i - 1] !== WALL) || (x < w - 1 && kinds[i + 1] !== WALL)) light = 0.72;
        }
        climb += 1;
      } else {
        climb = 0;
        if (kind === OUTSIDE) alpha = 0;
        else if (kind === LAVA) {
          const flow = noise(wx * 0.9, wy * 1.6 + 60);
          c = pick(LAVA_HOT, 1 - Math.abs(flow - 0.5) * 3.2);
          if (noise(wx * 1.4 + 120, wy * 2.2) > 0.68) c = [84, 30, 26];
        } else if (kind === LAVA_RIM) {
          c = pick(EMBER_FACE, noise(wx * 2, wy * 2));
          if (grain > 0.93) c = LAVA_HOT[2];
        } else if (kind === ICE_FLOOR) {
          c = pick(ICE_TONES, noise(wx * 0.6, wy * 0.6 + 12));
          if (Math.abs(noise(wx * 0.5 + 60, wy * 0.5) - 0.5) < 0.012) c = [226, 244, 251];
          const streak = (wx + wy * 1.6) % 130;
          if (streak < 7 || (streak > 13 && streak < 16)) light = 1.1;
        } else {
          const frost = getCave(wx, wy) === 'frost';
          const tone = noise(wx * 0.55 + 14, wy * 0.75);
          c = pick(frost ? FROST_FLOOR : EMBER_FLOOR, tone * 0.92 + grain * 0.1);
          if (Math.abs(noise(wx * 0.36 + 70, wy * 0.5 + 31) - 0.5) < 0.007) light = 0.74;
          if (frost && noise(wx * 0.7 + 180, wy * 1.1) > 0.7) c = pick(FROST_TOP, noise(wx * 2, wy * 2));
          if (grain > 0.988) light = 1.24;
          // Loose grit where the floor gives way to grass
          const inside = Math.min(frost ? wy - frostTop(wx) : wx - emberEdge(wy), 60);
          if (inside < 26 && grain > inside / 26) {
            // Between the two caves the ice gives way to warm rock instead
            if (frost && wx > emberEdge(wy)) c = pick(EMBER_FLOOR, tone * 0.92 + grain * 0.1);
            else alpha = 0;
          }
        }
        // Cliffs throw a shadow on the ground in front of them
        for (let up = 1; up <= 9 && y - up >= 0; up += 1) {
          if (kinds[i - w * up] === WALL) {
            if (kind === OUTSIDE) {
              c = [12, 16, 12];
              alpha = 105 - up * 9;
            } else light *= 0.56 + up * 0.045;
            break;
          }
        }
      }
      px[i * 4] = Math.min(255, c[0] * light);
      px[i * 4 + 1] = Math.min(255, c[1] * light);
      px[i * 4 + 2] = Math.min(255, c[2] * light);
      px[i * 4 + 3] = alpha;
    }
  }
  ctx.putImageData(image, 0, 0);
  painted = canvas;
  return canvas;
}

export const CAVE_ART = ART;

const EMBER_AIR: [number, number, number] = [142, 100, 104];
const FROST_AIR: [number, number, number] = [104, 138, 182];
export const CAVE_AIR_SCALE = 12;
let air: HTMLCanvasElement | null = null;

/** The caves' own dim light, which daylight never changes. One pixel covers CAVE_AIR_SCALE units. */
export function getCaveAir(): HTMLCanvasElement {
  if (air) return air;
  air = document.createElement('canvas');
  air.width = Math.ceil((WORLD_WIDTH - CAVE_X) / CAVE_AIR_SCALE) + 1;
  air.height = Math.ceil(WORLD_HEIGHT / CAVE_AIR_SCALE) + 1;
  const ctx = air.getContext('2d')!;
  const image = ctx.createImageData(air.width, air.height);
  for (let y = 0; y < air.height; y += 1) {
    for (let x = 0; x < air.width; x += 1) {
      const wx = CAVE_X + x * CAVE_AIR_SCALE;
      const wy = y * CAVE_AIR_SCALE;
      const below = wy - frostTop(wx);
      const depth = below > 0 ? Math.min(wx - frostLeft(wy), below + (wx > 1560 ? 90 : 0)) : wx - emberEdge(wy);
      const mix = Math.max(0, Math.min(1, (below + 45) / 90));
      const i = (y * air.width + x) * 4;
      for (let k = 0; k < 3; k += 1) image.data[i + k] = EMBER_AIR[k] * (1 - mix) + FROST_AIR[k] * mix;
      image.data[i + 3] = Math.max(0, Math.min(1, (depth + 10) / 90)) * 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return air;
}

/** 0 under the open sky, 1 well inside a cave. */
export function getShelter(x: number, y: number): number {
  if (x < CAVE_X || y < 0) return 0;
  const below = y - frostTop(x);
  const depth = below > 0 ? Math.min(x - frostLeft(y), below + (x > 1560 ? 90 : 0)) : x - emberEdge(y);
  return Math.max(0, Math.min(1, depth / 90));
}

/** Moves a point that ended up inside rock or lava to the closest open ground. */
export function escapeRock(x: number, y: number): { x: number; y: number } {
  if (x < CAVE_X || y < 0) return { x, y };
  const grid = getSolid();
  const open = (cx: number, cy: number) => cx >= 0 && cy >= 0 && cx < solidW && cy < solidH && !grid[cy * solidW + cx];
  const cx = Math.floor((x - CAVE_X) / CELL);
  const cy = Math.floor(y / CELL);
  if (open(cx, cy)) return { x, y };
  let best = { x, y };
  let bestD = Infinity;
  for (let dy = -12; dy <= 12; dy += 1) {
    for (let dx = -12; dx <= 12; dx += 1) {
      const d = dx * dx + dy * dy;
      if (d >= bestD || !open(cx + dx, cy + dy)) continue;
      bestD = d;
      best = { x: CAVE_X + (cx + dx + 0.5) * CELL, y: (cy + dy + 0.5) * CELL };
    }
  }
  return best;
}

/** Rock stops flying shots; lava does not. */
export function isRock(x: number, y: number): boolean {
  if (x < CAVE_X || y < 0) return false;
  return getSolid()[Math.floor(y / CELL) * solidW + Math.floor((x - CAVE_X) / CELL)] === 1;
}
