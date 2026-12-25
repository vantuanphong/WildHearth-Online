import { getCave } from './caves';
import { noiseTexture } from './noise';
import { WeatherType } from './types';

export interface WeatherView {
  camX: number;
  camY: number;
  viewW: number;
  viewH: number;
  elapsed: number;
  /** 0 under the open sky, 1 inside a cave. */
  shelter: number;
  /** 0 at night, 1 in full daylight. */
  daylight: number;
}

const mod = (v: number, m: number) => ((v % m) + m) % m;
const seed = (i: number) => mod(Math.sin(i * 127.1 + 311.7) * 43758.5453, 1);

let mist: HTMLCanvasElement | null = null;
let cloud: HTMLCanvasElement | null = null;

/** Tiles a noise texture over the view, fixed to the world and drifting with the wind. */
function drawDrift(ctx: CanvasRenderingContext2D, v: WeatherView, texture: HTMLCanvasElement, size: number, speedX: number, speedY: number, alpha: number) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  // One repeating fill: separate squares leave a thin line wherever two of them meet
  const pattern = ctx.createPattern(texture, 'repeat')!;
  const scale = size / texture.width;
  pattern.setTransform(new DOMMatrix([scale, 0, 0, scale, mod(v.elapsed * speedX, size), mod(v.elapsed * speedY, size)]));
  ctx.fillStyle = pattern;
  ctx.fillRect(v.camX - 20, v.camY - 20, v.viewW + 40, v.viewH + 40);
  ctx.restore();
}

/** Large soft shadows of passing clouds, laid on the ground on bright days. */
export function drawCloudShadows(ctx: CanvasRenderingContext2D, v: WeatherView, amount: number) {
  cloud ??= noiseTexture([28, 40, 66], 0.52, 0.74);
  drawDrift(ctx, v, cloud, 1250, 16, 5, 0.27 * amount * v.daylight * (1 - v.shelter));
}

/** Rain, snow, leaves and mist. Drawn in world units, over the scene and under its lighting. */
export function drawWeather(ctx: CanvasRenderingContext2D, type: WeatherType, amount: number, v: WeatherView, plain = false) {
  if (amount <= 0.01) return;
  const { camX, camY, viewW, viewH, elapsed } = v;
  // Wrapping around the view keeps the count fixed while each drop still belongs to a place in the world
  const place = (i: number, vx: number, vy: number, pad = 40): [number, number] => [
    camX - pad + mod(seed(i) * 4000 + elapsed * vx - camX, viewW + pad * 2),
    camY - pad + mod(seed(i + 500) * 4000 + elapsed * vy - camY, viewH + pad * 2),
  ];
  const area = ((viewW * viewH) / 400000) * (plain ? 0.6 : 1);

  ctx.save();
  if (type === 'rain') {
    for (let i = 0; i < 230 * area; i += 1) {
      const far = i % 3 === 0;
      const [x, y] = place(i, far ? -90 : -130, far ? 520 : 700);
      if (getCave(x, y)) continue;
      ctx.globalAlpha = amount * (far ? 0.5 : 0.9);
      ctx.strokeStyle = '#CFE3F7';
      ctx.lineWidth = far ? 1 : 1.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - (far ? 2 : 4), y + (far ? 12 : 22));
      ctx.stroke();
    }
    ctx.fillStyle = '#E4F1FC';
    for (let i = 0; i < 130 * area; i += 1) {
      const clock = elapsed * 2.4 + seed(i + 900);
      const turn = Math.floor(clock);
      const age = clock - turn;
      if (age > 0.55) continue;
      const x = camX + mod(seed(i * 3.1 + turn * 7.7) * 4000 - camX, viewW);
      const y = camY + mod(seed(i * 5.3 + turn * 3.9) * 4000 - camY, viewH);
      if (getCave(x, y)) continue;
      const spread = Math.round(1 + age * 7);
      ctx.globalAlpha = amount * (0.75 - age);
      ctx.fillRect(Math.round(x) - spread, Math.round(y - Math.sin(age * 5.7) * 6), 2, 2);
      ctx.fillRect(Math.round(x) + spread, Math.round(y - Math.sin(age * 5.7) * 6), 2, 2);
      if (age < 0.2) ctx.fillRect(Math.round(x) - 2, Math.round(y) - 1, 6, 2);
    }
  } else if (type === 'snow') {
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 150 * area; i += 1) {
      const near = i % 4 === 0;
      const [x, y] = place(i, near ? -26 : -14, near ? 62 : 36);
      const sx = x + Math.sin(elapsed * 1.1 + i) * 9;
      if (getCave(sx, y)) continue;
      ctx.globalAlpha = amount * (near ? 0.95 : 0.7);
      const size = near ? 3 : i % 2 ? 2 : 1.4;
      ctx.fillRect(sx, y, size, size);
    }
  } else if (type === 'autumn') {
    const colors = ['#D9622F', '#EB9A3E', '#B93E34', '#F0C257'];
    for (let i = 0; i < 26 * area; i += 1) {
      const [x, y] = place(i, 34 + (i % 4) * 7, 24 + (i % 3) * 6);
      const flip = Math.sin(elapsed * 3 + i);
      const ly = y + Math.sin(elapsed * 1.5 + i) * 10;
      if (getCave(x, ly)) continue;
      ctx.globalAlpha = amount;
      ctx.fillStyle = colors[i % 4];
      ctx.fillRect(Math.round(x), Math.round(ly), 2 + Math.abs(flip) * 3, 3);
    }
  } else if (type === 'fog') {
    mist ??= noiseTexture([226, 234, 240], 0.3, 0.86);
    const a = amount * (1 - v.shelter);
    ctx.fillStyle = `rgba(212, 222, 230, ${a * 0.2})`;
    ctx.fillRect(camX - 20, camY - 20, viewW + 40, viewH + 40);
    drawDrift(ctx, v, mist, 900, 20, 3, a * 0.62);
    if (!plain) drawDrift(ctx, v, mist, 560, -13, 5, a * 0.36);
  }
  ctx.restore();
}
