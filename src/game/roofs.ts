import { HOUSES } from './village';

/** A house roof the hero can stand on. Everything about it is measured from the width of the house as drawn. */
export interface Roof {
  x: number;
  /** Where the front wall meets the ground. */
  front: number;
  w: number;
}

const VILLAGE_ROOFS: Roof[] = HOUSES.map(({ x, y, w }) => ({ x, front: y, w }));
/** The hero's feet are drawn this far below its position. */
const FEET = 13;
/** Reaching this close below the edge is enough to pull up onto it. */
export const REACH = 8;

export const getCottageWidth = (level: number) => Math.round(142 * (1 + (level - 1) * 0.065));
export const getRoofs = (cottageLevel: number): Roof[] => [{ x: 136, front: 720, w: getCottageWidth(cottageLevel) }, ...VILLAGE_ROOFS];

/** The part of the ground plan that has tiles above it. */
const getEdges = (r: Roof) => ({ left: r.x - r.w * 0.46 + 5, right: r.x + r.w * 0.46 - 5, back: r.front - r.w * 0.31 - 9, near: r.front - FEET - 3 });

export function isOverTiles(r: Roof, x: number, y: number): boolean {
  const e = getEdges(r);
  return x >= e.left && x <= e.right && y >= e.back && y <= e.near;
}

/** Over the house or so close that its walls would push the hero away. */
export const isOverHouse = (r: Roof, x: number, y: number) => Math.abs(x - r.x) < r.w * 0.44 + 16 && y > r.front - 79 && y < r.front + 13;

/** Height of the tiles there: level with the eaves, and up over the gable above the door. */
export function getRoofHeight(r: Roof, x: number, y: number): number {
  const e = getEdges(r);
  const feet = r.front - Math.max(e.back, Math.min(e.near, y)) - FEET;
  const gable = r.w * 0.58 - Math.abs(x - r.x) * 0.98;
  return Math.max(r.w * 0.39, gable - feet);
}

/** The chimney stands in the way. */
export function keepOffChimney(r: Roof, x: number, y: number): number {
  const dx = (x - r.x) / r.w;
  return dx > 0.17 && dx < 0.37 ? Math.max(y, r.front - FEET - r.w * 0.21) : y;
}
