import { BoatState, PlayerSave, WoodId } from './types';
import { getSeaBank, getSeaDepth } from './sea';
import { readWoods } from './wood';

type Text = [en: string, vi: string];

/** On the sand north of the pier, where the frame stands until the skiff is done. */
export const SLIP = { x: -92, y: 286 };
/** Where the skiff lies when nobody is out in it. */
export const BERTH = { x: -318, y: 424 };
export const HULL = 100;
/** Half the width of the hull below the water. */
const DRAUGHT = 24;

export const COST: { wood: Partial<Record<WoodId, number>>; wool: number; gold: number } = { wood: { pine: 12, maple: 6 }, wool: 4, gold: 300 };
export const REPAIR: { id: WoodId; qty: number } = { id: 'pine', qty: 3 };

export const canAfford = (save: PlayerSave): boolean =>
  save.gold >= COST.gold && (save.wool ?? 0) >= COST.wool && (Object.entries(COST.wood) as Array<[WoodId, number]>).every(([id, n]) => (save.wood?.[id] ?? 0) >= n);

export function orderBoat(save: PlayerSave): PlayerSave {
  if (!canAfford(save) || save.boat) return save;
  const wood = readWoods(save.wood);
  for (const [id, n] of Object.entries(COST.wood) as Array<[WoodId, number]>) wood[id] -= n;
  return { ...save, gold: save.gold - COST.gold, wool: (save.wool ?? 0) - COST.wool, wood, boat: { hull: HULL, due: save.dayCount + 1 } };
}
export const isAfloat = (save: PlayerSave): boolean => Boolean(save.boat && save.boat.due === undefined);

/** In the morning. Says whether the skiff was finished. */
export function launchOvernight(save: PlayerSave): boolean {
  if (save.boat?.due === undefined || save.dayCount < save.boat.due) return false;
  save.boat = { hull: HULL };
  return true;
}
export const canRepair = (save: PlayerSave): boolean => (save.wood?.[REPAIR.id] ?? 0) >= REPAIR.qty;
export const repairBoat = (save: PlayerSave): PlayerSave =>
  ({ ...save, boat: { hull: HULL }, wood: { ...readWoods(save.wood), [REPAIR.id]: save.wood![REPAIR.id] - REPAIR.qty } });

export function readBoat(raw: unknown): BoatState | undefined {
  const from = raw as Partial<BoatState> | undefined;
  if (!from || typeof from !== 'object') return undefined;
  const hull = Math.max(0, Math.min(HULL, Number(from.hull) || 0));
  return Number.isFinite(from.due) ? { hull: HULL, due: Number(from.due) } : { hull };
}

export const LAUNCHED: Text = ['Your skiff is in the water, by the pier.', 'Xuồng đóng xong rồi, neo cạnh cầu tàu đó.'];

/** The hawk kept the wind on its mountain; until it is beaten a sail only hangs there. */
export const hasWind = (save: PlayerSave): boolean => (save.hawkDefeats ?? 0) > 0;
export const SAILING = 265;
export const ROWING = 120;

export interface Boat { x: number; y: number; vx: number; vy: number; /** Where the bow points. */ dir: number; /** Seconds until it can be hurt by a rock again. */ bumped: number }
export const makeBoat = (): Boat => ({ ...BERTH, vx: 0, vy: 0, dir: Math.PI, bumped: 0 });

/** Turns towards the way pushed and gathers speed; drifts on when let go. Returns how hard it ran aground, 0 for not at all. */
export function sail(b: Boat, push: { x: number; y: number }, top: number, dt: number): number {
  const want = Math.hypot(push.x, push.y);
  let goal = 0;
  if (want > 0.1) {
    const to = Math.atan2(push.y, push.x);
    const off = Math.atan2(Math.sin(to - b.dir), Math.cos(to - b.dir));
    b.dir += Math.max(-1, Math.min(1, off * 3)) * 3 * dt;
    // Loses way in a turn, and brakes when asked to go back
    goal = top * Math.min(1, want) * Math.max(0, Math.cos(off));
  }
  const [cos, sin] = [Math.cos(b.dir), Math.sin(b.dir)];
  let along = b.vx * cos + b.vy * sin;
  // A keel: what slides sideways is soon gone
  const aside = (b.vy * cos - b.vx * sin) * Math.pow(0.03, dt);
  if (goal > along) along = Math.min(goal, along + 170 * dt);
  else along = Math.max(goal, along - (want > 0.1 ? 260 : 40 + Math.abs(along) * 0.7) * dt);
  b.vx = cos * along - sin * aside;
  b.vy = sin * along + cos * aside;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.bumped = Math.max(0, b.bumped - dt);
  const short = DRAUGHT - getSeaDepth(b.x, b.y);
  if (short <= 0) return 0;
  const bank = getSeaBank(b.x, b.y);
  b.x -= bank.x * short;
  b.y -= bank.y * short;
  const into = b.vx * bank.x + b.vy * bank.y;
  if (into <= 0) return 0;
  b.vx -= bank.x * into * 1.15;
  b.vy -= bank.y * into * 1.15;
  if (into < 130 || b.bumped > 0) return 0;
  b.bumped = 1.2;
  return into;
}
