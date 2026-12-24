import { hash2, noise } from './noise';

/** Pixel-textured water and trails for the baked ground. */
const ART = 2;
type Rgb = [number, number, number];

export interface WaterStyle {
  bank: string[];
  /** Shallow to deep. */
  water: string[];
  shine: string;
}

export const POND: WaterStyle = {
  bank: ['#8A7048', '#A88A5A', '#C4A873'],
  water: ['#7CC9E6', '#56AEDB', '#3E93C9', '#317DB4'],
  shine: '#BDE9F7',
};

export const SPRING: WaterStyle = {
  bank: ['#4F7896', '#78A3BF', '#B4D5E6'],
  water: ['#9FF3E2', '#62DCCB', '#3FBFB8', '#2C9CA6'],
  shine: '#DEFFF8',
};

const rgb = (hex: string): Rgb => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const step = (tones: Rgb[], v: number) => tones[Math.max(0, Math.min(tones.length - 1, Math.floor(v * tones.length)))];

// The ground is baked again whenever a terrain tile arrives; these pieces never change in between
const painted = new Map<string, HTMLCanvasElement>();

function paint(ctx: CanvasRenderingContext2D | null, x0: number, y0: number, w: number, h: number, shade: (x: number, y: number) => [Rgb, number] | null) {
  const left = Math.floor(x0 / ART) * ART;
  const top = Math.floor(y0 / ART) * ART;
  const key = [left, top, w, h].join();
  const canvas = painted.get(key) ?? shadePixels(left, top, w, h, shade);
  painted.set(key, canvas);
  if (!ctx) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(canvas, left, top, canvas.width * ART, canvas.height * ART);
  ctx.restore();
}

function shadePixels(left: number, top: number, w: number, h: number, shade: (x: number, y: number) => [Rgb, number] | null): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w / ART);
  canvas.height = Math.ceil(h / ART);
  const c = canvas.getContext('2d')!;
  const image = c.createImageData(canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      const hit = shade(left + x * ART, top + y * ART);
      if (!hit) continue;
      const i = (y * canvas.width + x) * 4;
      image.data.set([...hit[0], hit[1] * 255], i);
    }
  }
  c.putImageData(image, 0, 0);
  return canvas;
}

/** A pool whose water line sits at (rx, ry), with a bank about 16 units wide around it. */
export function paintWater(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, style: WaterStyle) {
  const bank = style.bank.map(rgb);
  const water = style.water.map(rgb);
  const shine = rgb(style.shine);
  paint(ctx, cx - rx - 30, cy - ry - 30, rx * 2 + 60, ry * 2 + 60, (x, y) => {
    const nx = (x - cx) / rx;
    const ny = (y - cy) / ry;
    const d = Math.hypot(nx, ny);
    // Distance past the water line, roughly in world units
    const out = (d - 1) * Math.min(rx, ry) * (0.75 + 0.25 * Math.abs(nx)) + (noise(x * 1.2, y * 1.2) - 0.5) * 13;
    if (out > 15) return null;
    if (out > 0) {
      if (out > 9 && hash2(x, y) < (out - 9) / 6) return null;
      return [step(bank, noise(x * 2.4, y * 2.4 + 50) * 0.8 + (ny > 0 ? 0.2 : 0)), 1];
    }
    // The near bank overhangs, so the far edge of the water lies in shade
    if (out > (ny < 0 ? -7 : -2.5)) return [step(water, 1).map((v) => v * 0.72) as Rgb, 1];
    const ripple = noise(x * 0.8 + 30, y * 2.6);
    if (ripple > 0.72 && ripple < 0.755) return [shine, 1];
    return [step(water, Math.min(1, -out / 46) * 0.8 + ripple * 0.24), 1];
  });
}

const DIRT = ['#6F5333', '#856540', '#9A774D', '#AD8A5C'].map(rgb);

/** A worn footpath through the given points, frayed at the edges. */
export function paintTrail(ctx: CanvasRenderingContext2D | null, points: Array<[number, number]>, width: number) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const pad = width + 20;
  const x0 = Math.min(...xs) - pad;
  const y0 = Math.min(...ys) - pad;
  paint(ctx, x0, y0, Math.max(...xs) + pad - x0, Math.max(...ys) + pad - y0, (x, y) => {
    let near = Infinity;
    const wx = x + (noise(y * 0.5, 40) - 0.5) * 46;
    for (let i = 1; i < points.length; i += 1) {
      const [ax, ay] = points[i - 1];
      const [bx, by] = points[i];
      if (y < Math.min(ay, by) - width || y > Math.max(ay, by) + width) continue;
      const f = Math.max(0, Math.min(1, ((wx - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
      near = Math.min(near, Math.hypot(wx - ax - (bx - ax) * f, y - ay - (by - ay) * f));
    }
    const edge = near / (width / 2) + (noise(x * 1.6, y * 1.6) - 0.5) * 0.9;
    if (edge > 1 || (edge > 0.72 && hash2(x, y) < (edge - 0.72) / 0.28)) return null;
    return [step(DIRT, noise(x * 1.4 + 20, y * 1.8) * 0.75 + (1 - edge) * 0.3), 0.92];
  });
}

/** Ring of low stones marking a boss's ground. */
export function paintArena(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, stone: string[], rune: string) {
  const tones = stone.map(rgb);
  const mark = rgb(rune);
  paint(ctx, cx - rx - 14, cy - ry - 14, rx * 2 + 28, ry * 2 + 28, (x, y) => {
    const nx = (x - cx) / rx;
    const ny = (y - cy) / ry;
    const d = Math.hypot(nx, ny) + (noise(x * 1.8, y * 1.8) - 0.5) * 0.03;
    if (d > 1.05) return null;
    const turn = ((Math.atan2(ny, nx) / (Math.PI * 2)) * 28 + 28) % 1;
    if (d > 0.93) {
      if (turn < 0.09 || turn > 0.93) return null;
      return [step(tones, noise(x * 3, y * 3) * 0.6 + (d > 1.01 ? 0 : 0.35)), 1];
    }
    if (d > 0.72 && d < 0.75 && turn > 0.2 && turn < 0.8) return [mark, 0.55];
    return [step(tones, noise(x, y) * 0.4), 0.42];
  });
}
