import { CROP_META } from './data';
import { FRUIT_META } from './fruit';
import type { FoodChoice } from './petFood';
import { JuiceId, PlayerSave, PressState } from './types';

type Text = [en: string, vi: string];
interface Juice { name: Text; from: Extract<FoodChoice, { kind: 'fruit' | 'crop' }>; color: string }

export const JUICES: Record<JuiceId, Juice> = {
  juice_red_berry: { name: ['Wild Berry Juice', 'Nước dâu rừng'], from: { kind: 'fruit', id: 'red_berry' }, color: '#C8203A' },
  juice_blue_berry: { name: ['Blueberry Juice', 'Nước việt quất'], from: { kind: 'fruit', id: 'blue_berry' }, color: '#3358C8' },
  juice_apple: { name: ['Apple Juice', 'Nước táo'], from: { kind: 'fruit', id: 'apple' }, color: '#F2B632' },
  juice_orange: { name: ['Orange Juice', 'Nước cam'], from: { kind: 'fruit', id: 'orange' }, color: '#F5782A' },
  juice_moon_berry: { name: ['Moon Berry Juice', 'Nước dâu trăng'], from: { kind: 'crop', id: 'moon_berry' }, color: '#46D2E8' },
};
export const JUICE_IDS = Object.keys(JUICES) as JuiceId[];

export const PRESS_COST = { gold: 250, copper: 3 };
export const FRUIT_PER_BOTTLE = 3;
/** Bottles in one load. */
export const LOAD = 5;
/** Hours of the game for one, a real minute. */
const HOURS = 2;
/** Seconds stamina comes back faster after a drink. */
export const JUICE_SECONDS = 60;
export const JUICE_REGEN = 1.5;

/** Half as much again as the fruit would have brought. */
export const getJuicePrice = (id: JuiceId): number => {
  const { from } = JUICES[id];
  return Math.round((from.kind === 'crop' ? CROP_META[from.id] : FRUIT_META[from.id]).sellPrice * FRUIT_PER_BOTTLE * 1.5);
};
export const countJuice = (save: PlayerSave, id: JuiceId): number => save.juice?.[id] ?? 0;
export const countFruitFor = (save: PlayerSave, id: JuiceId): number => {
  const { from } = JUICES[id];
  return (from.kind === 'crop' ? save.harvested[from.id] : save.fruits?.[from.id]) ?? 0;
};

export const isPressing = (press: PressState | undefined): boolean => Boolean(press?.juice && press.left > 0);
/** How many more bottles of this could go in now. One kind at a time. */
export function getRoom(save: PlayerSave, id: JuiceId): number {
  const { press } = save;
  if (!press || (press.juice && press.juice !== id)) return 0;
  return Math.max(0, Math.min(LOAD - press.left - press.ready, Math.floor(countFruitFor(save, id) / FRUIT_PER_BOTTLE)));
}
export const getSecondsLeft = (press: PressState, speed: number): number => Math.ceil(((press.left - press.done) * HOURS * 30) / speed);

/** Puts fruit in for so many bottles. */
export function fillPress(save: PlayerSave, id: JuiceId, bottles: number): PlayerSave {
  const n = Math.min(bottles, getRoom(save, id));
  if (n <= 0 || !save.press) return save;
  const { from } = JUICES[id];
  const used = n * FRUIT_PER_BOTTLE;
  const paid = from.kind === 'crop'
    ? { harvested: { ...save.harvested, [from.id]: save.harvested[from.id] - used } }
    : { fruits: { ...save.fruits!, [from.id]: save.fruits![from.id] - used } };
  return { ...save, ...paid, press: { ...save.press, juice: id, left: save.press.left + n } };
}

/** Lets the press run for some hours, in place. Returns the bottles that came out. */
export function runPress(save: PlayerSave, hours: number, speed: number): number {
  const { press } = save;
  if (!press || !isPressing(press)) return 0;
  press.done += (hours * speed) / HOURS;
  const out = Math.min(press.left, Math.floor(press.done));
  press.left -= out;
  press.ready += out;
  press.done = press.left > 0 ? press.done - out : 0;
  return out;
}

/** Takes the finished bottles along. */
export function emptyPress(save: PlayerSave): PlayerSave {
  const { press } = save;
  if (!press?.juice || !press.ready) return save;
  return {
    ...save,
    juice: { ...save.juice, [press.juice]: countJuice(save, press.juice) + press.ready },
    press: { ...press, ready: 0, juice: press.left > 0 ? press.juice : null },
  };
}

const count = (v: unknown, most = 9999) => (Number.isFinite(v) ? Math.max(0, Math.min(most, Math.floor(v as number))) : 0);
export function readJuice(raw: unknown): PlayerSave['juice'] {
  const from = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return Object.fromEntries(JUICE_IDS.map((id) => [id, count(from[id])]));
}
export function readPress(raw: unknown): PressState | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const from = raw as Partial<PressState>;
  const juice = JUICE_IDS.find((id) => id === from.juice) ?? null;
  const left = juice ? count(from.left, LOAD) : 0;
  const ready = juice ? count(from.ready, LOAD - left) : 0;
  const done = left && Number.isFinite(from.done) ? Math.max(0, Math.min(1, from.done!)) : 0;
  return { juice: left || ready ? juice : null, left, ready, done };
}

/** The press as it stands on the farm, drawn over its picture. Units are the picture's own pixels, from its top left corner. */
export function drawPressWork(ctx: CanvasRenderingContext2D, sprite: HTMLCanvasElement, press: PressState, elapsed: number, speed: number) {
  const working = isPressing(press);
  const color = press.juice ? JUICES[press.juice].color : null;
  // The screw goes down over one bottle and springs back up at the end
  const p = working ? press.done : 0;
  const down = p < 0.9 ? (p / 0.9) * 5 : (1 - (p - 0.9) / 0.1) * 5;
  const KNOB = 5;
  ctx.drawImage(sprite, 0, KNOB, sprite.width, sprite.height - KNOB, 0, KNOB, sprite.width, sprite.height - KNOB);

  if (working && color) {
    // Fruit in the basket, sinking under the plate
    ctx.fillStyle = color;
    ctx.fillRect(14, Math.round(35 + down * 0.5), 23, 5);
    ctx.fillStyle = 'rgba(255, 244, 214, 0.55)';
    for (const x of [16, 21, 29, 34]) ctx.fillRect(x, Math.round(35 + down * 0.5), 2, 1);
    ctx.fillStyle = '#2A170C';
    ctx.fillRect(14, Math.round(30 + down), 23, 4);
    ctx.fillStyle = '#A9713C';
    ctx.fillRect(15, Math.round(30 + down), 21, 2);
    ctx.fillStyle = '#7A4A26';
    ctx.fillRect(15, Math.round(32 + down), 21, 1);
  }
  // The bar through the head of the screw, seen from the side as it goes round
  const turn = working ? elapsed * 2.4 * speed : 0.5;
  const half = Math.max(3, Math.round(Math.abs(Math.cos(turn)) * 13));
  const y = Math.round(down * 0.6) - 3;
  ctx.fillStyle = '#2A170C';
  ctx.fillRect(25 - half - 1, y, half * 2 + 2, 5);
  ctx.fillStyle = '#B77C44';
  ctx.fillRect(25 - half, y + 1, half * 2, 1);
  ctx.fillStyle = '#7D4B28';
  ctx.fillRect(25 - half, y + 2, half * 2, 2);
  ctx.drawImage(sprite, 0, 0, sprite.width, KNOB, 0, y, sprite.width, KNOB);

  if (working && color) {
    // Drips off the edge of the table into the bottle below
    const drop = (elapsed * 1.6 * speed) % 1;
    ctx.fillStyle = color;
    ctx.fillRect(38, 58, 2, 2);
    if (drop < 0.75) ctx.fillRect(38, Math.round(60 + drop * 8), 2, 2);
    drawBottle(ctx, 39, 77, color, p);
  }
  for (let i = 0; i < press.ready; i += 1) if (color) drawBottle(ctx, 52 + i * 8, 77 + (i % 2) * 2, color, 1);
}

/** A small one, its foot at x and y, filled so far. */
function drawBottle(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, full: number) {
  ctx.fillStyle = '#2A170C';
  ctx.fillRect(x - 4, y - 8, 8, 8);
  ctx.fillRect(x - 2, y - 11, 4, 3);
  ctx.fillStyle = '#DCE7EA';
  ctx.fillRect(x - 3, y - 7, 6, 6);
  const h = Math.round(full * 5);
  ctx.fillStyle = color;
  ctx.fillRect(x - 3, y - 1 - h, 6, h);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.fillRect(x - 2, y - 6, 1, 3);
  if (full < 1) return;
  ctx.fillStyle = '#C98F50';
  ctx.fillRect(x - 1, y - 10, 2, 2);
}
