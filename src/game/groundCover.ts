import { getCave, getCaveAir, getCaveGround } from './caves';
import { WORLD_HEIGHT, WORLD_MIN_X, WORLD_WIDTH } from './data';
import { hash2, noise } from './noise';
import { getShorelineX, paintWoodTrails } from './terrain';
import { LAKE } from './village';

/** What weather leaves behind: puddles, snow on the ground, snow on trees and roofs. */
const SCALE = 2;
type Cover = 'snow' | 'puddles';
const covers = new Map<Cover, HTMLCanvasElement>();

const inWater = (x: number, y: number) =>
  x < getShorelineX(y) + 34 ||
  Math.hypot((x - 810) / 92, (y - 560) / 62) < 1 ||
  Math.hypot((x - LAKE.x) / (LAKE.rx + 8), (y - LAKE.y) / (LAKE.ry + 8)) < 1;

function getCover(kind: Cover): HTMLCanvasElement {
  const known = covers.get(kind);
  if (known) return known;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil((WORLD_WIDTH - WORLD_MIN_X) / SCALE);
  canvas.height = Math.ceil(WORLD_HEIGHT / SCALE);
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(canvas.width, canvas.height);
  const px = image.data;
  for (let y = 0; y < canvas.height; y += 1) {
    const wy = y * SCALE;
    for (let x = 0; x < canvas.width; x += 1) {
      const wx = WORLD_MIN_X + x * SCALE;
      if (wx < -260 || getCave(wx, wy) || inWater(wx, wy)) continue;
      const i = (y * canvas.width + x) * 4;
      if (kind === 'snow') {
        const n = noise(wx * 0.62, wy * 0.8);
        const depth = n + (hash2(x, y) - 0.5) * 0.16;
        if (depth < 0.36) continue;
        const shade = n < 0.4 ? 0 : n > 0.62 ? 2 : 1;
        px[i] = [196, 222, 240][shade];
        px[i + 1] = [214, 232, 246][shade];
        px[i + 2] = [234, 243, 250][shade];
        px[i + 3] = depth < 0.45 ? 160 : 226;
      } else {
        const n = noise(wx * 0.85 + 90, wy * 1.7 + 40);
        if (n < 0.79) continue;
        const rim = n < 0.808;
        const shine = noise(wx * 0.5, wy * 3) > 0.62;
        px[i] = rim ? 58 : shine ? 178 : 108;
        px[i + 1] = rim ? 70 : shine ? 204 : 142;
        px[i + 2] = rim ? 82 : shine ? 226 : 176;
        px[i + 3] = rim ? 120 : 176;
      }
    }
  }
  ctx.putImageData(image, 0, 0);
  covers.set(kind, canvas);
  return canvas;
}

export function drawGroundCover(
  ctx: CanvasRenderingContext2D,
  kind: Cover,
  amount: number,
  view: { x: number; y: number; w: number; h: number }
) {
  if (amount <= 0.01) return;
  const cover = getCover(kind);
  const sx = Math.max(0, Math.floor((view.x - WORLD_MIN_X) / SCALE) - 4);
  const sy = Math.max(0, Math.floor(view.y / SCALE) - 4);
  const sw = Math.min(cover.width - sx, Math.ceil(view.w / SCALE) + 8);
  const sh = Math.min(cover.height - sy, Math.ceil(view.h / SCALE) + 8);
  if (sw <= 0 || sh <= 0) return;
  ctx.globalAlpha = amount;
  ctx.drawImage(cover, sx, sy, sw, sh, WORLD_MIN_X + sx * SCALE, sy * SCALE, sw * SCALE, sh * SCALE);
  ctx.globalAlpha = 1;
}

type Sprite = HTMLCanvasElement;
const caps = new WeakMap<Sprite, HTMLCanvasElement>();

/** White that settles wherever a sprite's outline or its highlights face the sky. */
function getSnowCap(sprite: Sprite, reach: number, thick: number): HTMLCanvasElement {
  const known = caps.get(sprite);
  if (known) return known;
  const h = 110;
  const w = Math.max(1, Math.round((sprite.width / sprite.height) * h));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(sprite, 0, 0, w, h);
  const image = ctx.getImageData(0, 0, w, h);
  const src = new Uint8ClampedArray(image.data);
  const solid = (x: number, y: number) => y >= 0 && src[(y * w + x) * 4 + 3] > 120;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4;
      image.data[i + 3] = 0;
      if (!solid(x, y) || y > h * reach) continue;
      const light = (src[i] * 0.3 + src[i + 1] * 0.55 + src[i + 2] * 0.15) / 255;
      let edge = 0;
      while (edge < 6 * thick && solid(x, y - edge - 1)) edge += 1;
      const settled = edge < (2 + noise(x * 7, 4) * 3) * thick;
      const lit = light > 0.36 + (y / h) * 0.2 && noise(x * 5, y * 6) > 0.46;
      if (!settled && !lit) continue;
      const bright = settled ? 1 : 0.86 + light * 0.14;
      image.data[i] = 236 * bright;
      image.data[i + 1] = 244 * bright;
      image.data[i + 2] = 252;
      image.data[i + 3] = settled ? 245 : 205;
    }
  }
  ctx.putImageData(image, 0, 0);
  caps.set(sprite, canvas);
  return canvas;
}

export function drawSnowCap(ctx: CanvasRenderingContext2D, sprite: Sprite, x: number, y: number, w: number, h: number, amount: number, reach = 0.86, thick = 1) {
  if (amount <= 0.03) return;
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * amount;
  ctx.drawImage(getSnowCap(sprite, reach, thick), x, y, w, h);
  ctx.globalAlpha = alpha;
}

export interface Caster {
  sprite: Sprite;
  x: number;
  /** Where the sprite touches the ground. */
  y: number;
  w: number;
  h: number;
  /** Half the width of the shade right under it, for what has leaves overhead or sits heavy on the ground. */
  shade?: number;
  /** Leaves let spots of sun through. */
  leafy?: boolean;
}

/** Bars standing on a line, such as the posts and rails of a fence: x from the foot, bottom and top height. */
export interface BarCaster {
  x: number;
  y: number;
  bars: Array<[x: number, w: number, low: number, high: number]>;
}

const silhouettes = new WeakMap<Sprite, HTMLCanvasElement>();

function getSilhouette(sprite: Sprite): HTMLCanvasElement {
  const known = silhouettes.get(sprite);
  if (known) return known;
  const canvas = document.createElement('canvas');
  canvas.height = 80;
  canvas.width = Math.max(1, Math.round((sprite.width / sprite.height) * 80));
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(sprite, 0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#141A30';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  silhouettes.set(sprite, canvas);
  return canvas;
}

const POOL_W = 64;
const POOL_H = 28;
const pools = new Map<string, HTMLCanvasElement>();

/** A patch of shade with a ragged rim, in a few shapes so a row of trees does not repeat itself. */
function getPool(shape: number, leafy: boolean): HTMLCanvasElement {
  const key = `${shape}${leafy}`;
  const known = pools.get(key);
  if (known) return known;
  const canvas = document.createElement('canvas');
  canvas.width = POOL_W;
  canvas.height = POOL_H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#141A30';
  for (let y = 0; y < POOL_H; y += 1) {
    for (let x = 0; x < POOL_W; x += 1) {
      const dx = (x + 0.5) / (POOL_W / 2) - 1;
      const dy = (y + 0.5) / (POOL_H / 2) - 1;
      const far = Math.hypot(dx, dy);
      const rim = leafy ? 0.72 + noise(x * 9 + shape * 90, y * 15) * 0.42 : 0.9 + noise(x * 6, y * 9) * 0.1;
      if (far > rim) continue;
      if (leafy && far > 0.3 && noise(x * 17 + 40, y * 26 + shape * 70) > 0.71) continue;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  pools.set(key, canvas);
  return canvas;
}

let layer: HTMLCanvasElement | null = null;

/** Long shadows that swing round with the sun. Overlapping ones merge instead of doubling up. */
export function drawSunShadows(
  ctx: CanvasRenderingContext2D,
  casters: Array<Caster | BarCaster>,
  sun: { lean: number; alpha: number },
  view: { x: number; y: number; w: number; h: number },
  /** Only the shade right under things, a little darker. */
  plain = false
) {
  if (!casters.length) return;
  layer ??= document.createElement('canvas');
  const w = Math.ceil(view.w / SCALE) + 4;
  const h = Math.ceil(view.h / SCALE) + 4;
  if (layer.width !== w || layer.height !== h) {
    layer.width = w;
    layer.height = h;
  }
  const l = layer.getContext('2d')!;
  l.setTransform(1, 0, 0, 1, 0, 0);
  l.clearRect(0, 0, w, h);
  const x0 = Math.floor(view.x / SCALE) * SCALE - SCALE;
  const y0 = Math.floor(view.y / SCALE) * SCALE - SCALE;
  const drawPools = (lean: number) => {
    l.setTransform(1 / SCALE, 0, 0, 1 / SCALE, -x0 / SCALE, -y0 / SCALE);
    for (const c of casters) {
      if ('bars' in c || !c.shade) continue;
      const tall = c.shade * (c.leafy ? 0.44 : 0.3);
      const x = c.x + lean * c.h * (c.leafy ? 0.3 : 0);
      l.drawImage(getPool(Math.abs(Math.round(c.x + c.y)) % 4, Boolean(c.leafy)), x - c.shade, c.y - 4 - tall, c.shade * 2, tall * 2);
    }
  };
  // Shade right under things is there in any weather, or they would seem to float
  l.imageSmoothingEnabled = false;
  drawPools(0);
  ctx.globalAlpha = plain ? 0.36 : 0.27;
  ctx.drawImage(layer, x0, y0, w * SCALE, h * SCALE);
  ctx.globalAlpha = 1;
  if (plain || sun.alpha <= 0.01) return;
  l.setTransform(1, 0, 0, 1, 0, 0);
  l.clearRect(0, 0, w, h);
  drawPools(sun.lean);
  l.imageSmoothingEnabled = true;
  for (const c of casters) {
    l.setTransform(1 / SCALE, 0, -sun.lean / SCALE, 0.42 / SCALE, (c.x - x0) / SCALE, (c.y - y0) / SCALE);
    if ('bars' in c) {
      l.fillStyle = '#141A30';
      for (const [x, w, low, high] of c.bars) l.fillRect(x, -high, w, high - low);
    } else l.drawImage(getSilhouette(c.sprite), -c.w / 2, -c.h, c.w, c.h);
  }
  ctx.globalAlpha = sun.alpha;
  ctx.drawImage(layer, x0, y0, w * SCALE, h * SCALE);
  ctx.globalAlpha = 1;
}

/** Paints the slow one-off pieces while the title screen is up, a bit at a time. */
export function prepareGround(): () => void {
  const jobs = [() => getCaveGround(), () => paintWoodTrails(null), () => getCover('snow'), () => getCover('puddles'), () => getCaveAir()];
  let timer = 0;
  const next = () => {
    jobs.shift()?.();
    if (jobs.length) timer = window.setTimeout(next, 60);
  };
  timer = window.setTimeout(next, 300);
  return () => window.clearTimeout(timer);
}
