import type { TreeProp } from './constants';
import { WORLD_MIN_X, WORLD_WIDTH } from './data';
import { CLIFFS, SUMMIT, getSnowline, isByCliff, keepOnTerraces } from './mountain';
import { hash2, noise } from './noise';
import { CLEARINGS, getMist } from './places';

/** The land north of the village, all below y = 0: flower fields, pine woods with a river, the falls it comes from, and the mountain. */
export const NORTH_TOP = -10240;
/** Where the maps are divided between the valley and the mountain. */
export const VALLEY_TOP = -5120;
/** Where the hero comes to a stop in front of the falls. */
export const CLIFF_Y = -4800;
export const FALLS = { x: 1030, half: 84, foot: CLIFF_Y + 26, top: -5052 };
const BASIN = { x: 1030, y: -4668, rx: 196, ry: 118 };
export const ISLAND = { x: 1168, y: -3860, rx: 62, ry: 40 };

type Edge = [y: number, left: number, right: number];
/** Left and right edge of the open ground at a given height. */
const EDGES: Edge[] = [
  [-10240, 800, 1260], [-9860, 780, 1280], [-9400, 640, 1420], [-8960, 640, 1430], [-8500, 420, 1600], [-8000, 300, 1700], [-7500, 220, 1760],
  [-7000, 200, 1780], [-6500, 140, 1760], [-6000, 80, 1740], [-5500, -20, 1780], [-5000, 20, 1760], [-4640, -60, 1800], [-4200, -180, 2010], [-3800, -160, 2050],
  [-3400, -200, 2060], [-3000, -180, 2050], [-2650, -220, 2030], [-2350, -180, 1960], [-2050, -140, 1800], [-1700, -180, 1820], [-1480, -160, 1740],
  [-1200, -280, 1740], [-750, -340, 1700], [-420, -60, 1420], [-80, 140, 660], [0, 170, 590],
];
/** Where they ran before the land was widened. What grew inside stays where it is, since saves remember felled trees by their place. */
const FIRST_EDGES: Edge[] = [
  [-10240, 800, 1260], [-9860, 780, 1280], [-9400, 640, 1420], [-8960, 640, 1430], [-8500, 540, 1420], [-8000, 500, 1440], [-7500, 460, 1480],
  [-7000, 520, 1500], [-6500, 480, 1500], [-6000, 500, 1470], [-5500, 500, 1500], [-5000, 640, 1480], [-4640, 640, 1480], [-4200, 700, 1500], [-3800, 640, 1560], [-3400, 600, 1500], [-3000, 540, 1420],
  [-2650, 520, 1500], [-2350, 560, 1480], [-2050, 480, 1180], [-1700, 470, 1010], [-1480, 460, 860], [-1200, 200, 1080],
  [-750, 60, 1180], [-300, 70, 960], [-80, 140, 660], [0, 170, 590],
];

export function getValley(y: number, edges = EDGES): { left: number; right: number } {
  let i = 1;
  while (i < edges.length - 1 && edges[i][0] < y) i += 1;
  const [y0, l0, r0] = edges[i - 1];
  const [y1, l1, r1] = edges[i];
  const f = Math.max(0, Math.min(1, (y - y0) / (y1 - y0)));
  const s = f * f * (3 - 2 * f);
  const calm = Math.min(1, -y / 240);
  return {
    left: l0 + (l1 - l0) * s + Math.sin(y * 0.013) * 26 * calm + Math.sin(y * 0.031 + 2) * 12 * calm,
    right: r0 + (r1 - r0) * s + Math.sin(y * 0.011 + 1) * 28 * calm + Math.sin(y * 0.029) * 12 * calm,
  };
}

/** From the falls down to where it runs off into the woods. */
const RIVER: Array<[x: number, y: number, half: number]> = [
  [1030, -4660, 92], [1000, -4420, 78], [1110, -4120, 84], [1168, -3860, 142], [1090, -3600, 84], [980, -3400, 74], [905, -3160, 78],
  [960, -2860, 86], [1130, -2580, 82], [1440, -2440, 78], [1800, -2400, 80], [2300, -2420, 84],
];
export const BRIDGE = { y: -3400, x1: 872, x2: 1088, half: 25 };

export const NORTH_TRAIL: Array<[number, number]> = [
  [370, 150], [372, -60], [470, -330], [620, -620], [520, -900], [600, -1200], [650, -1480], [700, -1760], [820, -2060], [760, -2400],
  [700, -2740], [690, -3040], [760, -3300], [872, -3400], [1088, -3400], [1240, -3480], [1390, -3720], [1360, -4040], [1300, -4320], [1330, -4560],
  [1350, -4740], [1350, -5090], [1320, -5290], [1190, -5520], [900, -5590], [690, -5730], [640, -5870], [640, -6110], [720, -6330], [960, -6470],
  [1180, -6560], [1330, -6760], [1330, -7070], [1250, -7280], [980, -7400], [760, -7540], [620, -7720], [620, -8030], [700, -8260], [900, -8420],
  [1040, -8640], [1040, -8990], [1030, -9180],
];

/** Fires to light. A lit one can be travelled to from the map, and wakes whoever falls nearby. */
export const CAMPS = [
  { id: 'river', x: 640, y: -2560, name: ['Riverside camp', 'Trại Bờ Sông'] as [string, string] },
  { id: 'falls', x: 1420, y: -4480, name: ['Falls camp', 'Trại Chân Thác'] as [string, string] },
  { id: 'foot', x: 1400, y: -5440, name: ['Foothill camp', 'Trại Chân Núi'] as [string, string] },
  { id: 'peak', x: 800, y: -8620, name: ['High camp', 'Trại Gần Đỉnh'] as [string, string] },
] as const;
export type CampId = (typeof CAMPS)[number]['id'];

/** Where the beekeeper of the Flower Fields sleeps. */
export const BEE_TENT = { x: 412, y: -1112 };

/** Washed up where only a swimmer gets to. */
export const NORTH_CHESTS = [
  { id: 'island', x: ISLAND.x, y: ISLAND.y - 6, gold: 180, orbs: 2 },
  { id: 'west_bank', x: 742, y: -4130, gold: 260, orbs: 3 },
  { id: 'whirl', x: 950, y: -4690, gold: 420, orbs: 4 },
];

/** Slabs along the cliff, by which one walks in behind the falls. */
export const LEDGE = { x1: 1000, x2: 1182, y: -4730 };
export const isOnLedge = (x: number, y: number): boolean => x > LEDGE.x1 && x < LEDGE.x2 && y < LEDGE.y && y > CLIFF_Y;
/** Where the hero stands under the falls for the balance lesson. */
export const UNDER_FALLS = { x: 1032, y: -4752 };
/** Out into the pool and back to the same bank. */
export const HOP_START = { x: 1218, y: -4690 };
export const HOP_STONES: Array<[number, number]> = [[1164, -4684], [1112, -4662], [1062, -4676], [1070, -4622], [1124, -4606], [1174, -4628]];
export const HOP_END = { x: 1232, y: -4632 };

/** White water round the rock in the pool throws a swimmer back; whoever runs on top does not feel it. */
export function getWhirl(x: number, y: number): { x: number; y: number } {
  const dx = x - 950;
  const dy = y + 4690;
  const d = Math.hypot(dx, dy);
  return d > 96 || d < 1 ? { x: 0, y: 0 } : { x: (dx / d) * 250, y: (dy / d) * 250 };
}

function alongLine(x: number, y: number, line: Array<readonly number[]>, reach: number): { d: number; half: number; i: number } | null {
  let best: { d: number; half: number; i: number } | null = null;
  for (let i = 1; i < line.length; i += 1) {
    const [ax, ay, ah = 0] = line[i - 1];
    const [bx, by, bh = 0] = line[i];
    if (y < Math.min(ay, by) - reach || y > Math.max(ay, by) + reach) continue;
    const f = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    const d = Math.hypot(x - ax - (bx - ax) * f, y - ay - (by - ay) * f);
    const half = ah + (bh - ah) * f;
    if (!best || d - half < best.d - best.half) best = { d, half, i };
  }
  return best;
}

const getMainTrail = (x: number, y: number): number => alongLine(x, y, NORTH_TRAIL, 120)?.d ?? 999;
/** Footpaths that leave the trail, to what lies on either side. */
const SIDE_TRAILS: Array<Array<[number, number]>> = [
  [[1390, -3720], [1500, -3660], [1640, -3700], [1760, -3570], [1880, -3440], [2000, -3410]],
  [[1760, -3570], [1720, -3280], [1840, -3020], [1760, -2760]],
  [[520, -900], [300, -980], [60, -1040], [-150, -1070]],
  [[600, -1200], [860, -1160], [1120, -1040], [1320, -900]],
  [[690, -3040], [460, -3120], [240, -3300], [130, -3440]],
  [[690, -5730], [460, -5700], [270, -5600]],
  [[1250, -7280], [1440, -7330], [1590, -7400]],
];
export const getTrailDistance = (x: number, y: number): number =>
  SIDE_TRAILS.reduce((best, line) => Math.min(best, alongLine(x, y, line, 120)?.d ?? 999), getMainTrail(x, y));

/** Still water. The last number is how thickly lilies grow on it. */
export const PONDS = [
  { x: -150, y: -900, rx: 150, ry: 84, lilies: 26 },
  { x: -170, y: -1230, rx: 84, ry: 48, lilies: 12 },
  { x: 1480, y: -820, rx: 122, ry: 66, lilies: 7 },
  { x: 180, y: -2700, rx: 128, ry: 70, lilies: 6 },
  { x: 1800, y: -3920, rx: 112, ry: 60, lilies: 9 },
  { x: 220, y: -5470, rx: 104, ry: 54, lilies: 0 },
];
export const getPondDepth = (x: number, y: number): number => {
  let depth = -999;
  for (const p of PONDS) if (Math.abs(y - p.y) < 400 && Math.abs(x - p.x) < 500) depth = Math.max(depth, (1 - Math.hypot((x - p.x) / p.rx, (y - p.y) / p.ry)) * p.ry);
  return depth;
};

const fromIsland = (x: number, y: number) => (Math.hypot((x - ISLAND.x) / ISLAND.rx, (y - ISLAND.y) / ISLAND.ry) - 1) * ISLAND.ry;

/** Above the falls: the lake the river runs out of. */
const TARN = { x: 1010, y: -5350, rx: 142, ry: 78 };
const SOURCE: Array<[x: number, y: number, half: number]> = [[1030, -5040, 80], [1012, -5180, 58], [1010, -5330, 50]];

/** How far inside the river's edge a point lies; below zero is dry land. */
export const getRiverDepth = (x: number, y: number): number => Math.max(getStreamDepth(x, y), getPondDepth(x, y));

function getStreamDepth(x: number, y: number): number {
  if (y > -2150) return -999;
  if (y < CLIFF_Y) {
    if (y > FALLS.top || y < -5560) return -999;
    const run = alongLine(x, y, SOURCE, 260);
    return Math.max(run ? run.half - run.d : -999, (1 - Math.hypot((x - TARN.x) / TARN.rx, (y - TARN.y) / TARN.ry)) * TARN.ry);
  }
  const near = alongLine(x, y, RIVER, 260);
  let depth = near ? near.half - near.d : -999;
  if (y < -4480) depth = Math.max(depth, (1 - Math.hypot((x - BASIN.x) / BASIN.rx, (y - BASIN.y) / BASIN.ry)) * BASIN.ry);
  if (y < -3700 && y > -4020) depth = Math.min(depth, fromIsland(x, y));
  return depth;
}

export const isOnBridge = (x: number, y: number): boolean => Math.abs(y - BRIDGE.y) < BRIDGE.half && x > BRIDGE.x1 - 8 && x < BRIDGE.x2 + 8;

/** Which way the water carries things, in pixels a second. It races where it is narrow and under the falls. */
export function getFlow(x: number, y: number): { x: number; y: number } {
  if (getPondDepth(x, y) > 0) return { x: 0, y: 0 };
  if (y < FALLS.top) return { x: (FALLS.x - x) * 0.12, y: y > -5290 ? 58 : 10 };
  const near = alongLine(x, y, RIVER, 260);
  if (!near) return { x: 0, y: 0 };
  const [ax, ay] = RIVER[near.i - 1];
  const [bx, by] = RIVER[near.i];
  const len = Math.hypot(bx - ax, by - ay);
  const fast = (y < -4560 ? 62 : 34 * Math.min(1.5, 84 / near.half)) * Math.max(0.35, 1 - near.d / (near.half * 1.2));
  return { x: ((bx - ax) / len) * fast, y: ((by - ay) / len) * fast };
}

/** Keeps a point on the open ground of the valley, or south of it. */
export function keepInValley(x: number, y: number, radius: number, climbs = false, flies = false): { x: number; y: number } {
  if (y >= 76) return { x, y };
  const { left, right } = getValley(Math.min(0, y));
  const cx = Math.max(left + radius, Math.min(right - radius, x));
  // Along the top of the village and the woods it is nearer to step back down
  if (y > -240 && Math.abs(cx - x) > 76 - y) return { x, y: 76 };
  return flies ? { x: cx, y: Math.max(SUMMIT.top + 30, y) } : keepOnTerraces(cx, y, radius, climbs);
}

const spots = <T>(from: number, to: number, stepY: number, seed: number, make: (x: number, y: number, r: number) => T | null): T[] => {
  const out: T[] = [];
  for (let y = from, i = 0; y > to; y -= stepY, i += 1) {
    const { left, right } = getValley(y, FIRST_EDGES);
    const r = hash2(i * 7 + seed, seed);
    const x = Math.round(left + 60 + (right - left - 120) * hash2(i * 13 + seed, seed + 5));
    if (getMainTrail(x, y) < 78 || getRiverDepth(x, y) > -46 || isByCliff(y, 56, 76) || CAMPS.some((c) => Math.hypot(c.x - x, c.y - y) < 130)) continue;
    if (NORTH_CHESTS.some((c) => Math.hypot(c.x - x, c.y - y) < 70)) continue;
    const made = make(x, Math.round(y), r);
    if (made) out.push(made);
  }
  return out;
};

/** Out in the wider land: points on a loose grid, none of them inside the first valley. */
const outer = (step: number, seed: number): Array<{ x: number; y: number; r: number }> => {
  const out: Array<{ x: number; y: number; r: number }> = [];
  for (let gy = -430; gy > -8600; gy -= step) {
    for (let gx = -400; gx < WORLD_WIDTH; gx += step) {
      const x = Math.round(gx + (hash2(gx + seed, gy) - 0.5) * step * 0.8);
      const y = Math.round(gy + (hash2(gy, gx + seed) - 0.5) * step * 0.8);
      const now = getValley(y);
      const first = getValley(y, FIRST_EDGES);
      if (x < now.left + 50 || x > now.right - 50 || (x > first.left - 34 && x < first.right + 34)) continue;
      if (getTrailDistance(x, y) < 64 || getRiverDepth(x, y) > -46 || isByCliff(y, 56, 76) || CLEARINGS.some((c) => Math.hypot(c.x - x, c.y - y) < c.r)) continue;
      if (CAMPS.some((c) => Math.hypot(c.x - x, c.y - y) < 130)) continue;
      out.push({ x, y, r: hash2(x + seed, y) });
    }
  }
  return out;
};
const OUTER_TREES: TreeProp[] = outer(92, 41).flatMap(({ x, y, r }): TreeProp[] => {
  // Groves with open ground between them; the misty wood is thick throughout, and nothing much grows high up
  const grove = noise(x * 0.3 + 40, y * 0.3 + 10);
  const thick = getMist(x, y) > 0.5 ? 0.86 : y < -6900 ? 0.08 : y < -5100 ? 0.2 : grove > 0.55 ? 0.72 : 0.1;
  if (r > thick) return [];
  const pick = hash2(y, x);
  const kinds: Array<TreeProp['kind']> = getMist(x, y) > 0.5 ? ['pine', 'pine', 'birch', 'pine', 'birch'] : y > -1500 ? ['oak', 'cherry', 'birch', 'oak', 'autumn'] : ['pine', 'pine', 'birch', 'pine', 'autumn'];
  return [{ x, y, kind: kinds[Math.floor(pick * 5)] }];
});

/** Trees standing in the open, which can be bumped into. */
export const NORTH_TREES: TreeProp[] = [
  ...spots(-170, -1430, 92, 3, (x, y, r) => ({ x, y, kind: (['oak', 'cherry', 'apple', 'birch', 'orange', 'cherry'] as const)[Math.floor(r * 6)] })),
  ...spots(-1560, -4600, 84, 9, (x, y, r) => ({ x, y, kind: (['pine', 'pine', 'birch', 'pine', 'autumn'] as const)[Math.floor(r * 5)] })),
  ...spots(-5150, -5860, 62, 13, (x, y, r) => ({ x, y, kind: r < 0.75 ? 'pine' as const : 'birch' as const })),
  ...spots(-6100, -7800, 118, 17, (x, y) => ({ x, y, kind: 'pine' as const })),
  ...OUTER_TREES,
];
const isByTree = (x: number, y: number) => NORTH_TREES.some((tree) => Math.abs(tree.x - x) < 60 && Math.hypot(tree.x - x, tree.y - y) < 60);

export const NORTH_BUSHES: Array<[number, number, boolean]> = [...spots(-230, -5860, 236, 21, (x, y, r) =>
  NORTH_TREES.some((tree) => Math.hypot(tree.x - x, tree.y - y) < 60) ? null : ([x, y, r < 0.75] as [number, number, boolean])),
...outer(330, 87).filter(({ x, y }) => y > -5800 && !isByTree(x, y)).map(({ x, y, r }): [number, number, boolean] => [x, y, r < 0.7])];

export const NORTH_ROCKS = [...spots(-600, -9000, 122, 33, (x, y, r) =>
  NORTH_TREES.some((tree) => Math.hypot(tree.x - x, tree.y - y) < 60) ? null : { x, y, r }),
...outer(250, 61).filter(({ x, y, r }) => r > 0.25 && !isByTree(x, y) && !NORTH_BUSHES.some((b) => Math.hypot(b[0] - x, b[1] - y) < 70))];

export interface WallTree { x: number; y: number; kind: TreeProp['kind']; h: number }

/** Snow that lies there in any weather. */
export const getLyingSnow = (y: number): number => (y < CLIFFS[2].foot && y > SUMMIT.top ? getSnowline(y) : 0);

export const getSeaEdge = (y: number): number => -195 + Math.min(0, y) * 1.15 + Math.sin(y * 0.03) * 14;

/** The woods on both sides, row by row. The first ones are drawn with everything else, those further back lie in the ground picture. */
const wall = (() => {
  const near: WallTree[] = [];
  const far: WallTree[] = [];
  for (let row = 0, y = -14; y > NORTH_TOP - 40; row += 1, y -= 52) {
    for (let x = WORLD_MIN_X + (row % 2) * 40; x < WORLD_WIDTH + 60; x += 80) {
      const tx = Math.round(x + (hash2(row, x) - 0.5) * 46);
      const ty = Math.round(y + (hash2(x, row + 77) - 0.5) * 30);
      const { left, right } = getValley(Math.min(0, ty));
      const out = Math.max(left - tx, tx - right);
      if (out < 16 || isByCliff(ty, 0, 30)) continue;
      // Trees grow thinner towards the top, and stop
      if (ty < -5930 || (ty < -5100 && hash2(tx + 5, ty) < (-5100 - ty) / 1700)) continue;
      if (tx < getSeaEdge(ty) + 190 || getRiverDepth(tx, ty) > -22) continue;
      const r = hash2(tx, ty);
      const sunny = ty > -1450 + (noise(tx, ty) - 0.5) * 300;
      const kind = sunny ? (['oak', 'pine', 'birch', 'oak', 'autumn', 'pine'] as const)[Math.floor(r * 6)] : r < 0.86 ? 'pine' : r < 0.94 ? 'birch' : 'autumn';
      (out < 96 ? near : far).push({ x: tx, y: ty, kind, h: 132 + Math.round(hash2(ty, tx) * 34) });
    }
  }
  return { near, far };
})();
export const WALL_TREES = wall.near;
/** Already in the order they are painted. */
export const FAR_TREES = wall.far.sort((a, b) => a.y - b.y);
