import { CAVE_AIR_SCALE, CAVE_X, getCaveAir } from './caves';
import { WeatherType } from './types';

type Rgb = [number, number, number];

/** What colour daylight has at each hour. Everything on screen is multiplied by it. */
const SKY: Array<[time: number, color: Rgb]> = [
  [0, [84, 102, 166]],
  [0.05, [92, 106, 168]],
  [0.11, [172, 134, 164]],
  [0.18, [246, 200, 172]],
  [0.27, [255, 244, 226]],
  [0.38, [255, 255, 252]],
  [0.5, [255, 248, 230]],
  [0.6, [255, 228, 190]],
  [0.69, [250, 192, 160]],
  [0.76, [196, 146, 172]],
  [0.84, [114, 114, 174]],
  [0.92, [84, 102, 166]],
  [1, [84, 102, 166]],
];

const WEATHER_TINT: Record<WeatherType, Rgb> = {
  sunny: [1, 1, 1],
  autumn: [1, 0.98, 0.93],
  rain: [0.72, 0.79, 0.9],
  snow: [0.9, 0.95, 1],
  fog: [0.88, 0.92, 0.95],
};

export function getSkyColor(timeOfDay: number, weather: WeatherType, prev: WeatherType, blend: number): Rgb {
  const t = ((timeOfDay % 1) + 1) % 1;
  let i = 1;
  while (SKY[i][0] < t) i += 1;
  const [t0, a] = SKY[i - 1];
  const [t1, b] = SKY[i];
  const f = (t - t0) / (t1 - t0);
  return a.map((v, k) => (v + (b[k] - v) * f) * (WEATHER_TINT[prev][k] * (1 - blend) + WEATHER_TINT[weather][k] * blend)) as Rgb;
}

/** How much lamps matter: 0 in full daylight, 1 at night. */
export function getDarkness([r, g, b]: Rgb): number {
  return Math.max(0, Math.min(1, (225 - (r * 0.35 + g * 0.5 + b * 0.15)) / 130));
}

/** Where the sun puts shadows. `lean` is sideways per unit of height, negative in the morning. */
export function getSun(timeOfDay: number, weather: WeatherType): { lean: number; alpha: number } {
  const p = (timeOfDay - 0.1) / 0.66;
  if (p <= 0 || p >= 1) return { lean: 0, alpha: 0 };
  const cover = weather === 'sunny' || weather === 'autumn' ? 1 : 0.25;
  const d = p * 2 - 1;
  // Swings past noon quickly: with the sun straight overhead, shadows would hide behind what casts them
  return { lean: Math.tanh(d * 9) * 0.42 + d * 0.8, alpha: Math.min(1, Math.sin(p * Math.PI) * 2.6) * 0.36 * cover };
}

export interface Light {
  x: number;
  y: number;
  radius: number;
  color: string;
  power: number;
  /** Burns at the same strength whatever the hour, like lava. */
  constant?: boolean;
}

const glows = new Map<string, HTMLCanvasElement>();

function getGlow(color: string): HTMLCanvasElement {
  const known = glows.get(color);
  if (known) return known;
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  g.addColorStop(0, color);
  g.addColorStop(0.3, `${color}B0`);
  g.addColorStop(0.65, `${color}40`);
  g.addColorStop(1, `${color}00`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
  glows.set(color, canvas);
  return canvas;
}

const DOWNSCALE = 4;
let map: HTMLCanvasElement | null = null;

interface LightingView {
  vw: number;
  vh: number;
  camX: number;
  camY: number;
  zoom: number;
  sky: Rgb;
  lights: Light[];
  /** Leaves out what the eye hardly misses. */
  plain?: boolean;
}

/** Multiplies the finished scene by a small map of the light falling on it. */
export function drawLighting(ctx: CanvasRenderingContext2D, view: LightingView) {
  const { vw, vh, camX, camY, zoom, sky, lights, plain } = view;
  const darkness = getDarkness(sky);
  const inCave = camX + vw / zoom > CAVE_X;
  // Around noon there is next to nothing to shade
  if (plain && !inCave && Math.min(...sky) > 240) return;
  map ??= document.createElement('canvas');
  const w = Math.ceil(vw / DOWNSCALE);
  const h = Math.ceil(vh / DOWNSCALE);
  if (map.width !== w || map.height !== h) {
    map.width = w;
    map.height = h;
  }
  const m = map.getContext('2d')!;
  const scale = zoom / DOWNSCALE;
  m.globalCompositeOperation = 'source-over';
  m.globalAlpha = 1;
  m.imageSmoothingEnabled = true;
  m.fillStyle = `rgb(${sky.map(Math.round).join(',')})`;
  m.fillRect(0, 0, w, h);
  if (inCave) {
    const air = getCaveAir();
    const half = CAVE_AIR_SCALE / 2;
    m.drawImage(
      air,
      (CAVE_X - half - camX) * scale,
      (-half - camY) * scale,
      air.width * CAVE_AIR_SCALE * scale,
      air.height * CAVE_AIR_SCALE * scale
    );
  }

  const visible = lights
    .map((light) => ({ ...light, power: light.power * (light.constant ? 1 : darkness) }))
    .filter(
      (l) =>
        l.power > 0.02 &&
        l.x + l.radius > camX && l.x - l.radius < camX + vw / zoom &&
        l.y + l.radius > camY && l.y - l.radius < camY + vh / zoom
    );
  m.globalCompositeOperation = 'lighter';
  for (const l of visible) {
    m.globalAlpha = Math.min(1, l.power);
    const r = l.radius * scale;
    // Seen from above and in front, a pool of light on the ground is wider than it is deep
    m.drawImage(getGlow(l.color), (l.x - camX) * scale - r, (l.y - camY) * scale - r * 0.8, r * 2, r * 1.6);
  }

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(map, 0, 0, w * DOWNSCALE, h * DOWNSCALE);
  if (plain) {
    ctx.restore();
    return;
  }
  // A little of each flame spills into the air around it
  ctx.globalCompositeOperation = 'lighter';
  for (const l of visible) {
    ctx.globalAlpha = Math.min(0.24, l.power * 0.2);
    const r = l.radius * 0.5 * zoom;
    ctx.drawImage(getGlow(l.color), (l.x - camX) * zoom - r, (l.y - camY) * zoom - r, r * 2, r * 2);
  }
  ctx.restore();
}
