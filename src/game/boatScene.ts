import { getLoadedSprite } from './assetLoader';
import { Boat, HULL, SLIP } from './boat';
import { BoatState } from './types';

const px = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, w, h);
};
const OUT = '#23150C';
/** Height of the side picture on screen, mast and all. */
export const BOAT_H = 104;

type Side = 'side' | 'front' | 'back';
export const getSide = (dir: number): Side => (Math.abs(Math.cos(dir)) > 0.5 ? 'side' : Math.sin(dir) > 0 ? 'front' : 'back');

/** How the skiff rides the waves just now. */
export function getSway(b: Boat, elapsed: number): { up: number; tilt: number } {
  const speed = Math.hypot(b.vx, b.vy);
  return { up: Math.sin(elapsed * 1.9) * 2, tilt: Math.sin(elapsed * 1.4 + 1) * (0.022 + speed * 0.00006) };
}

/** Out, down, back through the water and up again. Held still over the water when nobody pulls. */
function drawOars(ctx: CanvasRenderingContext2D, b: Boat, side: Side, elapsed: number, up: number, speed: number) {
  const t = speed > 14 ? (elapsed * (0.7 + speed / 260)) % 1 : 0.75;
  // The blade is in the water for the first half of the stroke
  const pull = t < 0.5 ? 1 - t * 4 : -1 + (t - 0.5) * 4;
  const lift = t < 0.5 ? 0 : Math.sin((t - 0.5) * Math.PI * 2) * 11;
  const fore = Math.cos(b.dir) < 0 ? -1 : 1;
  const oar = (x: number, y: number, bx: number, by: number) => {
    const n = Math.ceil(Math.max(Math.abs(bx - x), Math.abs(by - y)) / 2);
    for (const [w, off, light] of [[6, -1, false], [2, 1, true]] as const) {
      for (let i = 0; i <= n; i += 1) {
        const f = i / n;
        const blade = f > 0.72 ? 2 : 0;
        px(ctx, x + (bx - x) * f + off - blade, y + (by - y) * f + off - blade, w + blade * 2, w + blade * 2, light ? (blade ? '#C99A5B' : '#A5743F') : OUT);
      }
    }
    if (t < 0.5 && speed > 14) {
      px(ctx, bx - 9, by + 4, 20, 2, '#E9FBFF');
      px(ctx, bx - 5, by + 8, 12, 2, '#A9DDF2');
    }
  };
  if (side === 'side') oar(b.x + fore * 4, b.y - 6 + up, b.x + fore * (4 + pull * 22), b.y + 28 - lift);
  else for (const arm of [-1, 1]) oar(b.x + arm * 22, b.y - 8 + up, b.x + arm * 46, b.y + 10 + pull * 10 * (side === 'front' ? 1 : -1) - lift);
}

/** The skiff, with whoever stands in it between the far side and the near side of the hull. */
export function drawBoat(ctx: CanvasRenderingContext2D, b: Boat, state: BoatState, elapsed: number, wind: boolean, crew?: () => void) {
  const side = getSide(b.dir);
  const name = side === 'side' ? 'boat' : side === 'front' ? 'boatFront' : 'boatBack';
  const image = getLoadedSprite(wind ? name : `${name}Bare`);
  const { up, tilt } = getSway(b, elapsed);
  const left = side === 'side' && Math.cos(b.dir) < 0;
  const speed = Math.hypot(b.vx, b.vy);

  // Its shade on the water, and the white it pushes aside
  ctx.fillStyle = 'rgba(6, 26, 58, 0.4)';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + 10, side === 'side' ? 56 : 34, side === 'side' ? 13 : 17, 0, 0, Math.PI * 2);
  ctx.fill();
  const reach = side === 'side' ? 50 : 26;
  for (let i = 0; i < (speed > 30 ? 12 : 4); i += 1) {
    const t = (elapsed * (speed > 30 ? 1.3 : 0.35) + i / 12) % 1;
    const arm = i % 2 ? 1 : -1;
    ctx.globalAlpha = (1 - t) * Math.min(1, 0.4 + speed / 200) * 0.85;
    // A wedge that opens towards the stern
    const back = reach - t * (reach * 1.7 + speed * 0.28);
    const wide = 8 + t * (14 + speed * 0.07);
    const x = b.x + Math.cos(b.dir) * back - Math.sin(b.dir) * arm * wide;
    const y = b.y + 9 + Math.sin(b.dir) * back * 0.7 + Math.cos(b.dir) * arm * wide * 0.6;
    px(ctx, x - 5, y, 6 + (i % 3) * 4, 2, i % 3 ? '#E9FBFF' : '#A9DDF2');
  }
  ctx.globalAlpha = 1;

  if (!image) {
    crew?.();
    return;
  }
  const h = side === 'side' ? BOAT_H : BOAT_H * 1.04;
  const w = Math.round((image.width / image.height) * h);
  const pic = (from: number) => {
    ctx.save();
    ctx.translate(Math.round(b.x), Math.round(b.y + 16 + up));
    ctx.rotate(tilt);
    if (left) ctx.scale(-1, 1);
    const sy = Math.round(image.height * from);
    ctx.drawImage(image, 0, sy, image.width, image.height - sy, Math.round(-w / 2), Math.round(-h + h * from), w, Math.round(h * (1 - from)));
    ctx.restore();
  };
  pic(0);
  if (crew) {
    ctx.save();
    ctx.translate(0, Math.round(up));
    crew();
    ctx.restore();
    // The near side of the hull hides the feet
    pic(side === 'side' ? 0.83 : 0.8);
    if (!wind) drawOars(ctx, b, side, elapsed, up, speed);
  }
  if (state.hull < HULL) {
    const [x, y] = [Math.round(b.x) - 24, Math.round(b.y) + 30];
    px(ctx, x - 2, y - 2, 52, 8, OUT);
    px(ctx, x, y, 48, 4, '#4A3426');
    px(ctx, x, y, Math.round((48 * state.hull) / HULL), 4, state.hull < 30 ? '#E8603C' : '#D9A45A');
  }
}

/** The building place on the sand: two trestles, then the ribs of the skiff, later only a few planks. */
export function drawSlip(ctx: CanvasRenderingContext2D, state: BoatState | undefined) {
  const { x, y } = SLIP;
  ctx.fillStyle = 'rgba(60, 40, 18, 0.25)';
  ctx.fillRect(x - 46, y - 2, 92, 10);
  for (const side of [-30, 26]) {
    for (const leg of [-8, 8]) {
      for (let i = 0; i < 7; i += 1) px(ctx, x + side + (leg * (i + 2)) / 8, y - 14 + i * 2, 4, 2, i % 2 ? '#8A5A32' : '#74492A');
    }
    px(ctx, x + side - 8, y - 18, 20, 6, OUT);
    px(ctx, x + side - 6, y - 16, 16, 2, '#B98350');
  }
  if (!state) {
    // Nothing yet: a keel laid across
    px(ctx, x - 46, y - 24, 92, 8, OUT);
    px(ctx, x - 44, y - 22, 88, 4, '#A5743F');
    px(ctx, x - 44, y - 22, 88, 2, '#C99A5B');
  } else if (state.due !== undefined) {
    // Ribs like a row of fingers, planked up to the middle
    for (let i = 0; i <= 18; i += 1) {
      const f = i / 18;
      const rise = Math.pow(Math.abs(f - 0.5) * 2, 2.4) * 14;
      const cx = x - 54 + f * 108;
      px(ctx, cx, y - 28 - rise, 6, 12, OUT);
      px(ctx, cx, y - 26 - rise, 6, 8, i % 3 ? '#A5743F' : '#8A5A32');
      px(ctx, cx, y - 26 - rise, 6, 2, '#D0A468');
      if (i % 3 === 0) {
        px(ctx, cx, y - 46 - rise, 6, 20, OUT);
        px(ctx, cx + 2, y - 44 - rise, 2, 18, '#C99A5B');
      }
    }
  } else {
    for (let i = 0; i < 3; i += 1) {
      px(ctx, x - 34 + i * 6, y - 22 - i * 4, 62, 6, OUT);
      px(ctx, x - 32 + i * 6, y - 20 - i * 4, 58, 2, i % 2 ? '#B98350' : '#A5743F');
    }
  }
}
