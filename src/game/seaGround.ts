import { getLoadedTile, getTileRevision } from './assetLoader';
import { WORLD_HEIGHT, WORLD_MIN_X } from './data';
import { hash2, noise } from './noise';
import { ISLES, Isle, REEF, SEA_MIN_X, SWELL_X, getIsleDistance } from './sea';
import { drawPlant } from './undergrowth';

const TILE = 576;
const ART = 2;
interface View { x: number; y: number; w: number; h: number }
type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const pick = <T>(tones: T[], v: number): T => tones[Math.max(0, Math.min(tones.length - 1, Math.floor(v * tones.length)))];

const SAND = ['#D9B878', '#E6C98C', '#F0D9A0', '#F7E6B8'].map(rgb);
const GRASS = ['#4F8F3A', '#5DA243', '#6DB44B', '#7DC255'].map(rgb);
const ROCK = ['#3E4A50', '#56636A', '#74838A', '#96A4A6', '#B9C4C0'].map(rgb);
const MOSS = ['#5F8A3F', '#7FAE4E'].map(rgb);
const DIRT = ['#9A774D', '#AD8A5C', '#BE9A6A'].map(rgb);
const SHALLOW = ['#8FF0EA', '#5FDCE4', '#3FC0E0'].map(rgb);
const CORAL = [['#C9506A', '#F07A8A', '#FFB0B4'], ['#C8703A', '#F2A25C', '#FFD29A'], ['#7A4E9C', '#B07ACF', '#DDB4F0'], ['#2E8A74', '#5AC8A8', '#A6EFD2'], ['#C9A23A', '#F2D25C', '#FFF0A8']].map((c) => c.map(rgb));

/** Paths and yards on the keepers' island. */
const PATHS: Array<Array<[number, number]>> = [
  [[-2930, 452], [-2830, 520], [-2740, 560], [-2620, 520], [-2560, 470]],
  [[-2740, 396], [-2740, 560], [-2756, 700]],
];
const getPath = (x: number, y: number): number => {
  let best = 999;
  for (const line of PATHS) {
    for (let i = 1; i < line.length; i += 1) {
      const [ax, ay] = line[i - 1];
      const [bx, by] = line[i];
      const f = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
      best = Math.min(best, Math.hypot(x - ax - (bx - ax) * f, y - ay - (by - ay) * f));
    }
  }
  return best;
};

/** What lies at a point of an island, or of the clear water round it. */
function getIslePixel(isle: Isle, x: number, y: number): [Rgb, number] | null {
  const d = getIsleDistance(isle, x, y) + (noise(x * 1.6, y * 1.6) - 0.5) * 12;
  if (d >= 0) {
    if (d < 4) return [rgb('#E9FBFF'), 0.85];
    const reach = isle.ground === 'rock' ? 46 : 88;
    if (d > reach) return null;
    const v = d / reach + (noise(x * 1.1 + 60, y * 1.4) - 0.5) * 0.3;
    // Sand shows through close in
    return v < 0.22 && isle.ground !== 'rock' ? [SAND[2], 0.5 - v] : [pick(SHALLOW, v), Math.max(0, 0.62 * (1 - v))];
  }
  const inside = -d;
  if (isle.ground === 'rock') {
    const slab = noise(x * 1.3, y * 0.9);
    const lit = noise((x + 8) * 1.3, y * 0.9) - slab;
    if (inside > 14 && noise(x * 0.9 + 80, y * 1.3) > 0.6) return [pick(MOSS, noise(x * 3, y * 3)), 1];
    return [pick(ROCK, 0.5 + lit * 2.2 + (slab - 0.5) * 0.5 + Math.min(0.16, inside / 300)), 1];
  }
  const beach = isle.ground === 'sand' ? 999 : 36 + (noise(x * 0.8 + 30, y * 0.8) - 0.5) * 44;
  if (inside < beach) {
    if (inside < 12) return [SAND[0], 1];
    if (inside > beach - 14 && hash2(x, y) < (inside - beach + 14) / 14) return [pick(GRASS, 0.5), 1];
    return [pick(SAND, 0.35 + noise(x * 1.7, y * 1.5) * 0.62), 1];
  }
  if (isle.id === 'keeper') {
    const path = getPath(x, y) + (noise(x * 1.4, y * 1.4) - 0.5) * 16;
    if (path < 17 && !(path > 12 && hash2(x, y) < (path - 12) / 5)) return [pick(DIRT, noise(x * 1.6 + 20, y * 1.8)), 1];
  }
  return [pick(GRASS, 0.2 + noise(x * 0.6, y * 0.8) * 0.5 + (noise(x * 2.4, y * 2.4) - 0.5) * 0.36), 1];
}

function getReefPixel(x: number, y: number): [Rgb, number] | null {
  const d = getIsleDistance(REEF, x, y) + (noise(x * 1.2, y * 1.2) - 0.5) * 22;
  if (d > 96) return null;
  if (d > 0) return [pick(SHALLOW, d / 96), 0.6 * (1 - d / 96)];
  // One bush of coral to a cell, of its own kind and size, darker towards its foot
  for (let cy = Math.floor(y / 22) - 1; cy <= Math.floor(y / 22) + 1; cy += 1) {
    for (let cx = Math.floor(x / 26) - 1; cx <= Math.floor(x / 26) + 1; cx += 1) {
      const seed = hash2(cx, cy + 70);
      if (seed < 0.42 || noise(cx * 9, cy * 9) < 0.4) continue;
      const [bx, by] = [cx * 26 + hash2(cx + 5, cy) * 20, cy * 22 + hash2(cx, cy + 5) * 16];
      const r = 6 + seed * 9;
      const dx = x - bx;
      const dy = (y - by) * 1.25;
      const a = Math.atan2(dy, dx);
      const edge = r * (0.72 + 0.28 * Math.sin(a * (5 + Math.floor(seed * 4)) + seed * 9));
      const far = Math.hypot(dx, dy);
      if (far > edge) continue;
      const kind = CORAL[Math.floor(hash2(cx + 31, cy) * CORAL.length)];
      return [far > edge - 2 ? rgb('#2A4E74') : pick(kind, 0.55 - dy / (r * 2.4) + (noise(x * 5, y * 5) - 0.5) * 0.6), 0.82];
    }
  }
  const patch = noise(x * 0.9 + 15, y * 0.9 + 44);
  if (patch > 0.6) return [rgb('#2C8FB0'), 0.5];
  return noise(x * 2, y * 2) > 0.62 ? [SAND[2], 0.52] : [SHALLOW[0], 0.56];
}

interface Patch { x: number; y: number; w: number; h: number; paint: () => Generator<void, HTMLCanvasElement>; canvas: HTMLCanvasElement | null; work: Generator<void, HTMLCanvasElement> | null }

const makePatch = (at: { x: number; y: number; rx: number; ry: number }, get: (x: number, y: number) => [Rgb, number] | null, plants: boolean): Patch => {
  const [w, h] = [Math.ceil((at.rx * 1.25 + 120) / 8) * 16, Math.ceil((at.ry * 1.25 + 110) / 8) * 16];
  const [x0, y0] = [Math.round((at.x - w / 2) / 2) * 2, Math.round((at.y - h / 2) / 2) * 2];
  function* paint(): Generator<void, HTMLCanvasElement> {
    const small = document.createElement('canvas');
    small.width = w / ART;
    small.height = h / ART;
    const sctx = small.getContext('2d')!;
    const image = sctx.createImageData(small.width, small.height);
    for (let y = 0; y < small.height; y += 1) {
      for (let x = 0; x < small.width; x += 1) {
        const hit = get(x0 + x * ART, y0 + y * ART);
        if (!hit) continue;
        const i = (y * small.width + x) * 4;
        [image.data[i], image.data[i + 1], image.data[i + 2]] = hit[0];
        image.data[i + 3] = Math.round(hit[1] * 255);
      }
      if (y % 12 === 11) yield;
    }
    sctx.putImageData(image, 0, 0);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, w, h);
    if (plants) {
      for (let y = 20; y < h; y += 14) {
        for (let x = 10; x < w; x += 14) {
          const [wx, wy, r] = [x0 + x, y0 + y, hash2(x, y + w)];
          const d = getIsleDistance(at, wx, wy);
          if (d > -58 || (at.x < -2500 && getPath(wx, wy) < 26)) continue;
          if (r > 0.86) drawPlant(ctx, r > 0.985 ? 'pebbles' : 'tuft', x, y);
          else if (r < 0.05) {
            const petal = ['#FFFFFF', '#F7C948', '#F58FB4'][Math.floor(r * 60)];
            ctx.fillStyle = '#3F7F36';
            ctx.fillRect(x, y + 4, 2, 4);
            ctx.fillStyle = petal;
            ctx.fillRect(x - 2, y, 6, 2);
            ctx.fillRect(x, y - 2, 2, 6);
          }
        }
      }
    }
    return canvas;
  }
  return { x: x0, y: y0, w, h, paint, canvas: null, work: null };
};
const PATCHES: Patch[] = [
  ...ISLES.map((isle) => makePatch(isle, (x, y) => getIslePixel(isle, x, y), isle.ground === 'grass')),
  makePatch(REEF, getReefPixel, false),
];

let water: HTMLCanvasElement | null = null;
let revision = -1;
/** One stretch of open water, the same everywhere: it lines up with the sea in the village picture. */
function getWaterTile(): HTMLCanvasElement {
  if (water && revision === getTileRevision()) return water;
  revision = getTileRevision();
  water = document.createElement('canvas');
  water.width = TILE;
  water.height = TILE;
  const ctx = water.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const tile = getLoadedTile('oceanTile');
  if (tile) for (let y = 0; y < TILE; y += tile.height) for (let x = 0; x < TILE; x += tile.width) ctx.drawImage(tile, x, y);
  else {
    ctx.fillStyle = '#1B7FD0';
    ctx.fillRect(0, 0, TILE, TILE);
  }
  ctx.fillStyle = 'rgba(6, 56, 128, 0.48)';
  ctx.fillRect(0, 0, TILE, TILE);
  return water;
}

const advance = (p: Patch) => {
  p.work ??= p.paint();
  const step = p.work.next();
  if (!step.done) return;
  p.canvas = step.value;
  p.work = null;
};

/** Everything west of the village picture. */
export function drawSeaGround(ctx: CanvasRenderingContext2D, view: View) {
  if (view.x > -300) return;
  if (view.x < WORLD_MIN_X) {
    const tile = getWaterTile();
    const right = Math.min(WORLD_MIN_X, view.x + view.w + 30);
    ctx.save();
    ctx.beginPath();
    ctx.rect(view.x - 30, view.y - 30, right - view.x + 30, view.h + 60);
    ctx.clip();
    const x0 = WORLD_MIN_X - Math.ceil((WORLD_MIN_X - view.x + 30) / TILE) * TILE;
    for (let y = Math.floor((view.y - 30) / TILE) * TILE; y < view.y + view.h + 30; y += TILE) {
      for (let x = x0; x < right; x += TILE) ctx.drawImage(tile, x, y);
    }
    // The bottom falls away towards the west
    const deep = ctx.createLinearGradient(-1500, 0, SEA_MIN_X, 0);
    deep.addColorStop(0, 'rgba(4, 26, 72, 0)');
    deep.addColorStop(0.7, 'rgba(4, 26, 72, 0.22)');
    deep.addColorStop(1, 'rgba(3, 14, 46, 0.72)');
    ctx.fillStyle = deep;
    ctx.fillRect(view.x - 30, view.y - 30, right - view.x + 30, view.h + 60);
    ctx.restore();
  }
  const until = performance.now() + 2.5;
  for (const p of PATCHES) {
    const seen = (m: number) => p.x < view.x + view.w + m && p.x + p.w > view.x - m && p.y < view.y + view.h + m && p.y + p.h > view.y - m;
    if (seen(20)) while (!p.canvas) advance(p);
    else if (seen(760)) while (!p.canvas && performance.now() < until) advance(p);
    if (p.canvas && seen(20)) ctx.drawImage(p.canvas, p.x, p.y);
  }
}

const WAVES = [[[4, 0, 8], [0, 1, 4], [12, 1, 4]], [[2, 0, 5], [7, 1, 6]], [[0, 1, 5], [5, 0, 9], [14, 1, 6]]];
const CELL = 92;
/** Small waves that rise and lie down again, larger ones where the swell begins, and a white line round every island. */
export function drawSeaWaves(ctx: CanvasRenderingContext2D, view: View, elapsed: number) {
  if (view.x > WORLD_MIN_X + 40) return;
  for (let cy = Math.floor(view.y / CELL) - 1; cy * CELL < view.y + view.h; cy += 1) {
    for (let cx = Math.floor(view.x / CELL) - 1; cx * CELL < Math.min(WORLD_MIN_X - 20, view.x + view.w); cx += 1) {
      const seed = hash2(cx, cy);
      const t = (elapsed * (0.2 + seed * 0.12) + seed * 7) % 1;
      const x = Math.round((cx * CELL + hash2(cx + 9, cy) * CELL + t * 16) / 2) * 2;
      const y = Math.round((cy * CELL + hash2(cx, cy + 9) * CELL) / 2) * 2;
      if (x > WORLD_MIN_X - 24 || PATCHES.some((p) => x > p.x + 90 && x < p.x + p.w - 90 && y > p.y + 80 && y < p.y + p.h - 80)) continue;
      const rough = x < SWELL_X + 160 ? 2 : 1;
      ctx.globalAlpha = Math.sin(t * Math.PI) * 0.7;
      for (const [dx, dy, w] of WAVES[Math.floor(seed * 3)]) {
        ctx.fillStyle = rough > 1 ? '#E9FBFF' : '#8FD0F2';
        ctx.fillRect(x + dx * 2 * rough, y + dy * 2 * rough, w * 2 * rough, 2 * rough);
        ctx.fillStyle = '#0F4F92';
        ctx.fillRect(x + dx * 2 * rough, y + dy * 2 * rough + 2 * rough, w * 2 * rough, 2);
      }
    }
  }
  ISLES.forEach((isle) => {
    if (isle.x + isle.rx * 1.3 < view.x || isle.x - isle.rx * 1.3 > view.x + view.w || isle.y + isle.ry * 1.5 < view.y || isle.y - isle.ry * 1.5 > view.y + view.h) return;
    const steps = Math.round((isle.rx + isle.ry) / 7);
    const lap = 5 + Math.sin(elapsed * 1.5 + isle.x) * 4;
    ctx.fillStyle = '#F2FCFF';
    for (let i = 0; i < steps; i += 1) {
      const a = (i / steps) * Math.PI * 2;
      const wave = 1 + Math.sin(a * 3 + isle.x) * 0.07 + Math.sin(a * 5 + isle.y) * 0.05 + Math.sin(a * 2 + isle.rx) * 0.05;
      const off = lap + Math.sin(elapsed * 2 + i * 0.9) * 2;
      ctx.globalAlpha = 0.45 + 0.4 * hash2(i, Math.floor(elapsed * 2 + i * 0.3));
      ctx.fillRect(Math.round((isle.x + Math.cos(a) * (isle.rx * wave + off)) / 2) * 2 - 6, Math.round((isle.y + Math.sin(a) * (isle.ry * wave + off)) / 2) * 2, 8 + Math.floor(hash2(i, 3) * 4) * 2, 2);
    }
  });
  ctx.globalAlpha = 1;
}

let overview: HTMLCanvasElement | null = null;
const SCALE = 12;
/** The sea at a glance, from its western edge to the village picture. */
export function getSeaOverview(): HTMLCanvasElement {
  if (overview) return overview;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil((WORLD_MIN_X - SEA_MIN_X) / SCALE);
  canvas.height = Math.ceil(WORLD_HEIGHT / SCALE);
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(canvas.width, canvas.height);
  const tones = ['#1468B0', '#1A72BC', '#1F7CC6'].map(rgb);
  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      const [wx, wy] = [SEA_MIN_X + x * SCALE, y * SCALE];
      const base = pick(tones, noise(wx * 0.4, wy * 0.9) * 0.8 + hash2(x, y) * 0.2);
      const dark = Math.max(0.62, Math.min(1, 1 - (-1900 - wx) / 7000));
      let hit: [Rgb, number] | null = getReefPixel(wx, wy);
      for (const isle of ISLES) if (Math.abs(wx - isle.x) < isle.rx * 1.6 && Math.abs(wy - isle.y) < isle.ry * 2) hit = getIslePixel(isle, wx, wy) ?? hit;
      const i = (y * canvas.width + x) * 4;
      for (let c = 0; c < 3; c += 1) image.data[i + c] = hit ? base[c] * dark * (1 - hit[1]) + hit[0][c] * hit[1] : base[c] * dark;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  overview = canvas;
  return canvas;
}
