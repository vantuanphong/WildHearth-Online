import { getLoadedSprite } from './assetLoader';
import { drawFlyingSword } from './flight';
import { getStory } from './story';
import { PlayerSave } from './types';

/** Early on somebody crosses the sky standing on a sword, and loses a feather. A promise of what can be learned. */
export interface Flyover {
  t: number;
  /** Where the hero stood when it began. */
  x: number;
  y: number;
  /** Where the feather comes down. */
  fx: number;
  fy: number;
}

const CROSSING = 3.4;
const DROPPED = 1.75;
const FALL = 3.2;
/** Only the shadow and the figure high above. */
const HIGH = 118;
export const FEATHER_REACH = 30;

/** Where the feather may land, seen from the hero. */
export const LANDINGS = [[58, 34], [-58, 34], [30, 66], [-30, 66], [78, -6], [-78, -6], [0, -62]];
export const startFlyover = (x: number, y: number, fx: number, fy: number): Flyover => ({ t: 0, x, y, fx, fy });
export const hasLanded = (f: Flyover) => f.t > DROPPED + FALL;
export const isOverhead = (f: Flyover) => f.t < CROSSING;

/** By day, once the hero knows the way about, and not for those who fly already. */
export const isFlyoverDue = (save: PlayerSave, hour: number): boolean =>
  !save.openings?.includes('feather') && !save.lessons?.fly && hour >= 8 && hour < 17 && save.weather !== 'fog' && (save.dayCount >= 2 || getStory(save).step >= 3);

const smooth = (p: number) => p * p * (3 - 2 * p);
const getSpot = (f: Flyover) => {
  const p = f.t / CROSSING;
  return { x: f.x - 760 + p * 1520, y: f.y + 150 - p * 330 };
};

/** Drawn over everything: it passes above the trees. */
export function drawFlyover(ctx: CanvasRenderingContext2D, f: Flyover) {
  if (!isOverhead(f)) return;
  const sage = getLoadedSprite('sage');
  const { x, y } = getSpot(f);
  ctx.save();
  ctx.fillStyle = 'rgba(20, 26, 40, 0.24)';
  ctx.beginPath();
  ctx.ellipse(x, y, 34, 8, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(Math.round(x), Math.round(y - HIGH + Math.sin(f.t * 5) * 3));
  // Air parting behind the blade, thinning out in steps
  for (let i = 0; i < 9; i += 1) {
    ctx.fillStyle = i < 4 ? 'rgba(240, 255, 250, 0.7)' : 'rgba(190, 232, 220, 0.42)';
    ctx.fillRect(-58 - i * 17, Math.round(4 + i * 3.6 + Math.sin(f.t * 12 + i) * 2), 13 - i, 2);
  }
  ctx.rotate(-0.13);
  if (sage) {
    const h = 72;
    const w = Math.round((sage.width / sage.height) * h);
    ctx.drawImage(sage, Math.round(-w / 2), -h + 2, w, h);
  }
  drawFlyingSword(ctx);
  ctx.restore();
}

/** White with a black tip, like a crane's. */
export function drawFeather(ctx: CanvasRenderingContext2D, f: Flyover) {
  const p = (f.t - DROPPED) / FALL;
  if (p < 0) return;
  const down = Math.min(1, p);
  const from = { x: f.x + 20, y: f.y - HIGH };
  // Rocks from side to side, less and less as it nears the ground
  const swing = Math.sin(down * Math.PI * 5) * (1 - down) * 34;
  const x = from.x + (f.fx - from.x) * smooth(down) + swing;
  const y = from.y + (f.fy - from.y) * down;
  const lying = p >= 1;
  ctx.save();
  ctx.fillStyle = 'rgba(20, 26, 20, 0.22)';
  ctx.fillRect(Math.round(f.fx + swing * 0.6) - 8, Math.round(f.fy) + 3, 16, 3);
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(lying ? -0.3 : -0.3 + Math.cos(down * Math.PI * 5) * (1 - down) * 0.9);
  const rows: Array<[number, number, number, string]> = [
    [-13, -1, 26, '#2A2420'], [-10, -3, 18, '#2A2420'], [-10, 1, 16, '#2A2420'],
    [-9, -2, 16, '#FFFFFF'], [-11, -1, 17, '#F4F1E6'], [-9, 0, 14, '#D9DDE2'], [6, -2, 4, '#4A5160'], [6, -1, 6, '#39404E'],
  ];
  for (const [rx, ry, w, color] of rows) {
    ctx.fillStyle = color;
    ctx.fillRect(rx, ry, w, 2);
  }
  // Catches the light now and then, so it is found again
  if (lying && f.t % 1.6 < 0.24) {
    ctx.fillStyle = '#FFF6D0';
    ctx.fillRect(-1, -9, 2, 7);
    ctx.fillRect(-4, -6, 8, 2);
  }
  ctx.restore();
}
