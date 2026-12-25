import { mixHex } from './scenery';

/** What a guard at the Misty Wood is doing. */
export interface Guard {
  /** Seconds into a thrust, or none. */
  thrust: number;
  /** Which way the spear points. */
  aim: number;
  /** Seconds before the next thrust. */
  rest: number;
  /** On the way to a monster, spear lowered. */
  runs?: boolean;
}
/** Guards by the id of the villager. */
export const GUARDS: Record<string, Guard> = {
  doran: { thrust: -1, aim: 0, rest: 0 },
  sela: { thrust: -1, aim: Math.PI, rest: 0 },
};
export const GUARD_BEAT = {
  /** How far from the post they go to meet a monster, how close they must get, and how long a thrust takes. */
  watch: 330, reach: 58, thrust: 0.46, land: 0.2, rest: 0.9,
};

const px = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, w, h);
};

/** An iron cap over the hood, and the spear: upright at rest, level in both hands for a thrust. Feet at the origin, facing right. */
export function drawGuardGear(ctx: CanvasRenderingContext2D, height: number, g: Guard, elapsed: number, running: boolean) {
  const steel = '#8D9AA3';
  const top = -height;
  px(ctx, -9, top + 1, 18, 3, '#1E242A');
  px(ctx, -10, top + 3, 20, 7, steel);
  px(ctx, -8, top + 2, 10, 3, '#C6D0D6');
  px(ctx, -12, top + 9, 24, 3, '#59646D');
  px(ctx, -2, top - 1, 4, 3, '#C6D0D6');

  const f = g.thrust < 0 ? 0 : g.thrust / GUARD_BEAT.thrust;
  // Draws back, stabs, holds, comes home
  const push = g.thrust < 0 ? 0 : f < 0.32 ? -9 * (f / 0.32) : f < 0.48 ? -9 + 31 * ((f - 0.32) / 0.16) : 22 * (1 - (f - 0.48) / 0.52);
  const level = g.thrust >= 0 || running;
  ctx.save();
  if (level) {
    const slope = g.thrust >= 0 ? Math.max(-0.9, Math.min(0.9, g.aim)) : -0.35 + Math.sin(elapsed * 14) * 0.04;
    ctx.translate(4 + push * Math.cos(slope), -height * 0.36 + push * Math.sin(slope));
    ctx.rotate(slope);
  } else {
    ctx.translate(15, -height * 0.34);
    ctx.rotate(-Math.PI / 2 + 0.05);
  }
  px(ctx, -26, -2, 62, 6, '#23150C');
  px(ctx, -24, 0, 58, 2, '#A5743F');
  px(ctx, -24, 0, 12, 2, '#7A5230');
  px(ctx, 34, -4, 4, 10, '#23150C');
  px(ctx, 34, -4, 14, 10, '#23150C');
  px(ctx, 48, -2, 6, 6, '#23150C');
  px(ctx, 36, -2, 12, 6, steel);
  px(ctx, 36, -2, 12, 2, '#DCE5EA');
  px(ctx, 48, 0, 4, 2, '#DCE5EA');
  px(ctx, 30, -2, 4, 6, mixHex('#B8432F', '#23150C', 0.1));
  ctx.restore();
}
