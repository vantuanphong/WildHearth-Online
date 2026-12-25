import { PALM_TREES } from './constants';
import { getDayWeather } from './clock';
import { hash2 } from './noise';
import { BEE_TENT } from './north';
import { SCENERY } from './scenery';
import { getShorelineX } from './terrain';
import { getLitShells, isOnSite } from './tower';
import { HiveId, PlayerSave, ShellId } from './types';

type Text = [en: string, vi: string];

/** What the tide leaves on the beach. `odds` out of 100. */
export const SHELLS: Record<ShellId, { name: Text; price: number; odds: number }> = {
  shell_fan: { name: ['Fan shell', 'Vỏ điệp'], price: 5, odds: 46 },
  shell_spiral: { name: ['Spiral shell', 'Vỏ ốc xoắn'], price: 8, odds: 30 },
  shell_star: { name: ['Dried starfish', 'Sao biển khô'], price: 11, odds: 18 },
  shell_pearl: { name: ['Pearl shell', 'Vỏ trai ngọc'], price: 40, odds: 6 },
};
export const SHELL_IDS = Object.keys(SHELLS) as ShellId[];
export const countShells = (save: PlayerSave, id: ShellId): number => save.shells?.[id] ?? 0;

export interface ShellSpot { kind: 'shell'; index: number; id: ShellId; x: number; y: number }
export interface WildChest { id: string; x: number; y: number; gold: number; orbs: number; /** Has to be dug out first. */ buried?: true }

export const WILD_CHESTS: WildChest[] = [
  { id: 'beach', x: 2, y: 744, gold: 80, orbs: 1, buried: true },
  { id: 'meadow', x: 960, y: -1262, gold: 120, orbs: 2 },
  { id: 'terrace', x: 1120, y: -7764, gold: 320, orbs: 3 },
  { id: 'lilies', x: -232, y: -1092, gold: 110, orbs: 2 },
  { id: 'mistwood', x: 1890, y: -4060, gold: 340, orbs: 4 },
  { id: 'ledges', x: 60, y: -5560, gold: 280, orbs: 3 },
  { id: 'hollow', x: 1640, y: -7560, gold: 400, orbs: 4 },
  { id: 'snowfield', x: 1334, y: -8640, gold: 460, orbs: 4 },
];

const isWet = (seed: number, day: number) => {
  const { first, later } = getDayWeather(seed, day);
  return first === 'rain' || later === 'rain';
};
/** Clear of the pier, the bonfire, the chest and the boats, and not lost behind a palm. */
const isFree = (x: number, y: number) =>
  !(y > 318 && y < 396) && !isOnSite(x, y) && Math.hypot(x + 78, y - 454) > 60 && Math.hypot(x - WILD_CHESTS[0].x, y - WILD_CHESTS[0].y) > 60
  && !PALM_TREES.some((p) => Math.abs(p.x - x) < 78 && y > p.y - 150 * p.scale && y < p.y + 26) && !SCENERY.some((s) => s.x < 90 && Math.abs(s.x - x) < (s.kind === 'boat' ? 76 : 40) && y > s.y - 46 && y < s.y + 30);

let washed: { key: string; spots: ShellSpot[] } = { key: '', spots: [] };
/** Everything the sea left this morning, picked up or not. More of it the day after rain. */
function getWashedUp(save: PlayerSave): ShellSpot[] {
  const seed = save.weatherSeed ?? 0;
  const day = save.dayCount;
  const extra = getLitShells(save);
  const key = `${seed}.${day}.${extra}`;
  if (washed.key === key) return washed.spots;
  const most = (day > 1 && isWet(seed, day - 1) ? 9 : 5) + extra;
  const spots: ShellSpot[] = [];
  const a = seed % 9973;
  for (let i = 0; i < 260 && spots.length < most; i += 1) {
    const y = Math.round(110 + hash2(day * 97 + i, a) * 1720);
    const x = Math.round(getShorelineX(y) + 26 + hash2(a + i, day * 89 + 3) * 74);
    if (!isFree(x, y) || spots.some((s) => Math.hypot(s.x - x, s.y - y) < (i < 90 ? 90 : 56))) continue;
    let roll = hash2(day * 61 + i, a + 5) * 100;
    const id = SHELL_IDS.find((k) => (roll -= SHELLS[k].odds) < 0) ?? 'shell_fan';
    spots.push({ kind: 'shell', index: spots.length, id, x, y });
  }
  washed = { key, spots };
  return spots;
}

/** Those still lying there. */
export function getShells(save: PlayerSave): ShellSpot[] {
  const taken = save.shore?.day === save.dayCount ? save.shore.taken : [];
  return getWashedUp(save).filter((s) => !taken.includes(s.index));
}

export function takeShell(save: PlayerSave, { index, id }: ShellSpot) {
  const taken = save.shore?.day === save.dayCount ? save.shore.taken : [];
  save.shore = { day: save.dayCount, taken: [...taken, index] };
  save.shells = { ...readShells(save.shells), [id]: countShells(save, id) + 1 };
}

export const HIVES: Array<{ kind: 'hive'; id: HiveId; x: number; y: number }> = [
  { kind: 'hive', id: 'west', x: 322, y: -1058 },
  { kind: 'hive', id: 'middle', x: 344, y: -988 },
  { kind: 'hive', id: 'south', x: 400, y: -940 },
];
export type Hive = (typeof HIVES)[number];
export const HONEY_DAYS = 2;
export const HONEY_PRICE = 24;
/** Part of full health a spoonful brings back. */
export const HONEY_HEALS = 0.2;

const now = (save: PlayerSave) => save.dayCount + save.timeOfDay;
/** Days until the next jar, 0 when it is there. */
export const getHoneyWait = (save: PlayerSave, id: HiveId): number => Math.max(0, (save.hives?.[id] ?? -HONEY_DAYS) + HONEY_DAYS - now(save));
export function takeHoney(save: PlayerSave, id: HiveId) {
  save.hives = { ...save.hives, [id]: now(save) };
  save.honey = (save.honey ?? 0) + 1;
}

/** Every climber leaves a stone on it. */
export const CAIRN = { kind: 'cairn' as const, x: 1128, y: -8490 };
export const hasStone = (save: PlayerSave): boolean => Boolean(save.openings?.includes('cairn'));
export const CAIRN_DUST = 60;

/** What of all this one bumps into. */
export const WILD_SOLIDS: Array<[x: number, y: number, r: number]> = [
  ...HIVES.map(({ x, y }): [number, number, number] => [x, y - 4, 16]),
  [BEE_TENT.x, BEE_TENT.y - 8, 26],
  [CAIRN.x, CAIRN.y - 3, 19],
];

export type GatherTarget = ShellSpot | Hive | typeof CAIRN | (WildChest & { kind: 'buried' });
export interface Gather { what: GatherTarget; t: number; done: number }
/** Seconds from bending down to standing again, and the moments something happens. */
export const GATHER_STEPS: Record<GatherTarget['kind'], { all: number; at: number[] }> = {
  shell: { all: 0.72, at: [0.3] },
  hive: { all: 1.7, at: [0.34, 0.98, 1.42] },
  cairn: { all: 0.95, at: [0.52] },
  buried: { all: 1.62, at: [0.3, 0.64, 0.98, 1.34] },
};

/** What lies in reach here, the nearest first. */
export function getGatherNear(save: PlayerSave, px: number, py: number): GatherTarget | null {
  let near: GatherTarget | null = null;
  let best = 1;
  const look = (what: GatherTarget, reach: number) => {
    const d = Math.hypot(what.x - px, what.y - py) / reach;
    if (d < best) [near, best] = [what, d];
  };
  if (py >= 0 && px < 120) {
    for (const s of getShells(save)) look(s, 40);
    for (const c of WILD_CHESTS) if (c.buried && !save.chests?.includes(c.id)) look({ ...c, kind: 'buried' }, 48);
  } else if (py < 0) {
    for (const h of HIVES) look(h, 54);
    if (!hasStone(save)) look(CAIRN, 56);
  }
  return near;
}

const count = (v: unknown) => (Number.isFinite(v) ? Math.max(0, Math.floor(v as number)) : 0);
export const readShells = (raw: unknown): Record<ShellId, number> => {
  const from = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return Object.fromEntries(SHELL_IDS.map((id) => [id, count(from[id])])) as Record<ShellId, number>;
};
export function readShore(raw: unknown): PlayerSave['shore'] {
  const from = raw as { day?: unknown; taken?: unknown } | null | undefined;
  if (!from || !Number.isFinite(from.day) || !Array.isArray(from.taken)) return undefined;
  return { day: from.day as number, taken: from.taken.filter((n) => Number.isInteger(n)) };
}
/** No date from the future, or the honey would never come. */
export function readHives(raw: unknown, today: number): PlayerSave['hives'] {
  const from = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return Object.fromEntries(HIVES.filter(({ id }) => Number.isFinite(from[id])).map(({ id }) => [id, Math.min(from[id] as number, today + 1)]));
}
