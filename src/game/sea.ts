import { hash2, noise } from './noise';
import { getShorelineX } from './shoreline';

type Text = [en: string, vi: string];

/** The sea west of the beach. It is not part of the painted village map, see seaGround.ts. */
export const SEA_MIN_X = -4572;
export const SEA_TOP = 76;
export const SEA_BOTTOM = 1850;
/** Past this line the swell throws a small boat back. */
export const SWELL_X = -4240;
/** As far as anybody gets under oars, before the wind is back. */
export const CALM_X = -1900;

export type IsleId = 'gull' | 'rest' | 'bar' | 'keeper' | 'wreck';
export interface Isle { id: IsleId; name: Text; x: number; y: number; rx: number; ry: number; ground: 'rock' | 'grass' | 'sand' }
export const ISLES: Isle[] = [
  { id: 'gull', name: ['Gull Rock', 'Hòn Hải Âu'], x: -1060, y: 270, rx: 112, ry: 68, ground: 'rock' },
  { id: 'rest', name: ['Lantern Rest', 'Đảo Nhóm Lửa'], x: -1240, y: 780, rx: 290, ry: 176, ground: 'grass' },
  { id: 'bar', name: ['Driftsand Bar', 'Cồn Cát Nổi'], x: -1000, y: 1450, rx: 230, ry: 78, ground: 'sand' },
  { id: 'keeper', name: ["Keepers' Isle", 'Đảo Người Giữ Đèn'], x: -2760, y: 500, rx: 440, ry: 250, ground: 'grass' },
  { id: 'wreck', name: ['Wreck of the Kestrel', 'Xác Tàu Chim Cắt'], x: -2420, y: 1490, rx: 196, ry: 96, ground: 'sand' },
];
/** Coral just under the surface: one can stand on it, and a boat cannot cross it. */
export const REEF = { name: ['Sevenhue Reef', 'Rạn Bảy Màu'] as Text, x: -3620, y: 1090, rx: 330, ry: 210 };

/** Distance outside an island's shore, below zero on land. */
export function getIsleDistance(isle: { x: number; y: number; rx: number; ry: number }, x: number, y: number): number {
  const dx = (x - isle.x) / isle.rx;
  const dy = (y - isle.y) / isle.ry;
  const r = Math.hypot(dx, dy);
  const a = Math.atan2(dy, dx);
  // Bays and points, the same on every visit
  const wave = Math.sin(a * 3 + isle.x) * 0.07 + Math.sin(a * 5 + isle.y) * 0.05 + Math.sin(a * 2 + isle.rx) * 0.05;
  const stretch = r < 0.001 ? isle.ry : Math.hypot(x - isle.x, y - isle.y) / r;
  return (r - 1 - wave) * stretch;
}

export const isSea = (x: number, y: number): boolean => y >= 0 && x < getShorelineX(y) + 6;

/** How far a point at sea lies from the closest shore, and so how deep it is; zero or less on land. */
export function getSeaDepth(x: number, y: number): number {
  let depth = getShorelineX(y) + 6 - x;
  for (const isle of ISLES) {
    if (Math.abs(x - isle.x) > isle.rx * 2 + 900 || depth <= 0) continue;
    depth = Math.min(depth, getIsleDistance(isle, x, y));
  }
  // Knee deep all over the reef
  const reef = getIsleDistance(REEF, x, y);
  return Math.min(depth, reef < 0 ? 8 : 8 + reef);
}

export const getIsleAt = (x: number, y: number, reach = 60): Isle | null => ISLES.find((i) => getIsleDistance(i, x, y) < reach) ?? null;
export const isOnReef = (x: number, y: number, reach = 40): boolean => getIsleDistance(REEF, x, y) < reach;

export function getSeaName(x: number, y: number): Text {
  const isle = getIsleAt(x, y);
  if (isle) return isle.name;
  if (isOnReef(x, y)) return REEF.name;
  return x > CALM_X ? ['Lantern Bay', 'Vịnh Đèn'] : ['Coral Shelf', 'Thềm San Hô'];
}

/** The way to the closest shore. */
export function getSeaBank(x: number, y: number): { x: number; y: number } {
  const gx = getSeaDepth(x - 8, y) - getSeaDepth(x + 8, y);
  const gy = getSeaDepth(x, y - 8) - getSeaDepth(x, y + 8);
  const len = Math.hypot(gx, gy);
  return len > 0.01 ? { x: gx / len, y: gy / len } : { x: 1, y: 0 };
}

export interface SeaChest { id: string; x: number; y: number; gold: number; orbs: number }
export const SEA_CHESTS: SeaChest[] = [
  { id: 'gull', x: -1066, y: 262, gold: 260, orbs: 3 },
  { id: 'bar', x: -1150, y: 1452, gold: 240, orbs: 3 },
  { id: 'kestrel', x: -2486, y: 1500, gold: 620, orbs: 5 },
];

/** Oysters on the reef, open again a day after they were taken. */
export const PEARLS: Array<{ id: string; x: number; y: number }> = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2 + 0.3;
  const r = 0.5 + hash2(i, 5) * 0.3;
  return { id: `pearl${i}`, x: Math.round(REEF.x + Math.cos(a) * REEF.rx * r), y: Math.round(REEF.y + Math.sin(a) * REEF.ry * r) };
});

/** Lie of the land for the painter: 0 to 1. */
export const getGrain = (x: number, y: number): number => noise(x * 1.5, y * 1.5);
