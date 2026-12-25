import { getSeaName } from './sea';
import type { ZoneId } from './types';

type Text = [en: string, vi: string];
/** Ground with a name of its own inside a larger zone. */
interface Place { name: Text; x1: number; x2: number; y1: number; y2: number; /** Where the map writes it. */ at: [x: number, y: number] }

export const PLACES: Place[] = [
  { name: ['Lily Meadow', 'Đồng Súng'], x1: -540, x2: 130, y1: -1420, y2: -430, at: [-130, -700] },
  { name: ['Fox Hollow', 'Trũng Cáo'], x1: 1130, x2: 2160, y1: -1460, y2: -300, at: [1430, -1130] },
  { name: ['River Bend', 'Khúc Sông Cong'], x1: 1240, x2: 2160, y1: -2380, y2: -1470, at: [1560, -1900] },
  { name: ['Old Stones', 'Bãi Đá Cũ'], x1: -540, x2: 440, y1: -4180, y2: -1480, at: [90, -3260] },
  { name: ['Goat Ledges', 'Gờ Dê Núi'], x1: -540, x2: 480, y1: -7000, y2: -5060, at: [230, -6320] },
  { name: ['Snow Hollow', 'Lõm Tuyết'], x1: 1440, x2: 2160, y1: -8790, y2: -7040, at: [1500, -7700] },
];
export const getPlaceName = (x: number, y: number): Text | null => (y >= 0 && x < -330 ? getSeaName(x, y) : null) ?? PLACES.find((p) => x > p.x1 && x < p.x2 && y > p.y1 && y < p.y2)?.name ?? null;

const smooth = (from: number, to: number, v: number) => {
  const f = Math.max(0, Math.min(1, (v - from) / (to - from)));
  return f * f * (3 - 2 * f);
};
/** The Misty Wood, across the river to the east: 0 outside it, 1 where the mist never lifts. */
export const getMist = (x: number, y: number): number => smooth(1430, 1640, x) * smooth(-2500, -2660, y) * smooth(-4330, -4130, y);
export const MISTWOOD: ZoneId = 'mistwood';

/** Where the path goes in. The guards keep a fire here. */
export const GUARD_POST = { x: 1452, y: -3600 };
/** At the far end of the wood: the way beyond is shut for now. */
export const OLD_GATE = { x: 2004, y: -3440 };
/** A ring of stones nobody remembers putting up. */
export const STONE_RING = { x: 100, y: -3560, r: 104 };
export const RING_STONES: Array<[x: number, y: number, variant: number]> = Array.from({ length: 7 }, (_, i) => {
  const a = (i / 7) * Math.PI * 2 + 0.4;
  return [Math.round(STONE_RING.x + Math.cos(a) * STONE_RING.r), Math.round(STONE_RING.y + Math.sin(a) * STONE_RING.r * 0.62), i % 3];
});

/** Kept free of trees and rocks. */
export const CLEARINGS = [
  { ...GUARD_POST, r: 150 }, { ...OLD_GATE, r: 120 }, { x: STONE_RING.x, y: STONE_RING.y, r: 175 },
  { x: 1890, y: -4060, r: 60 }, { x: -230, y: -1090, r: 60 }, { x: 1640, y: -7560, r: 60 }, { x: 60, y: -5560, r: 60 },
];
