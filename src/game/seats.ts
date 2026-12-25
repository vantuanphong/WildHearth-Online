import { VILLAGE_PROPS } from './village';
import { PlayerSave } from './types';

/** Benches around the fountain. */
export const BENCHES: Array<[number, number]> = [[274, 344], [470, 344], [372, 458]];

export interface Seat {
  /** Where he sits, and the spot he came from and goes back to. */
  x: number;
  y: number;
  from: { x: number; y: number };
  since: number;
  /** Pixels between his feet and the ground. */
  up: number;
}

const REACH = 40;
/** Two fit on a bench: he takes the half he stands at. */
const HALF = 14;

const PUBLIC = [...BENCHES.map(([x, y]) => ({ x, y })), ...VILLAGE_PROPS.filter((p) => p.kind === 'bench')];

/** The nearest place on a bench out of doors, close enough to sit down on. */
export function getBenchNear(save: PlayerSave, x: number, y: number): { x: number; y: number } | null {
  let near: { x: number; y: number } | null = null;
  let best = REACH;
  for (const b of [...PUBLIC, ...(save.yard ?? []).filter((p) => p.id === 'bench')]) {
    const d = Math.hypot(Math.max(0, Math.abs(b.x - x) - 22), b.y + 4 - y);
    if (d < best) [near, best] = [b, d];
  }
  return near && { x: near.x + (x < near.x ? -HALF : HALF), y: near.y };
}
