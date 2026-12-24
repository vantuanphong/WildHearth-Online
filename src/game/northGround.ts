import { getLoadedSprite, getLoadedTile, getTileRevision } from './assetLoader';
import { WORLD_MIN_X, WORLD_WIDTH } from './data';
import { CLIFFS, getRockiness, getSnowline, isByCliff } from './mountain';
import { getHighCover, getHighTrail, getMountainDetail } from './mountainGround';
import { hash2, noise, noiseTexture } from './noise';
import { BRIDGE, CLIFF_Y, FALLS, FAR_TREES, NORTH_TOP, getRiverDepth, getSeaEdge, getTrailDistance, getValley } from './north';
import { getGrassTile } from './sprites';
import { WOODS_LIGHT, getForestBorderX } from './terrain';
import { addDapples, drawPlant, growWoods } from './undergrowth';

/** The ground of the northern valley, painted a square at a time shortly before it comes into view. */
const CHUNK = 512;
const ART = 2;
const KEEP = 28;
/** Neighbours lie a little over each other, or a hairline shows between them when the view is scaled. */
const LAP = 4;
const WIDE = CHUNK + LAP;
/** The bottom row reaches a little into the old map and thins out there, so no line shows between the two. */
const OVERLAP = 104;

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const pick = <T>(tones: T[], v: number): T => tones[Math.max(0, Math.min(tones.length - 1, Math.floor(v * tones.length)))];
const smooth = (from: number, to: number, v: number) => {
  const f = Math.max(0, Math.min(1, (v - from) / (to - from)));
  return f * f * (3 - 2 * f);
};

const DIRT = ['#6F5333', '#856540', '#9A774D', '#AD8A5C'].map(rgb);
const BANK = ['#6E6A5A', '#8C8770', '#ABA58A', '#C6C0A2'].map(rgb);
const WATER = ['#7CC9E6', '#56AEDB', '#3E93C9', '#317DB4'].map(rgb);
const SHINE = rgb('#BDE9F7');
const SAND = ['#D9B878', '#E6C98C', '#F0D9A0', '#F7E6B8'].map(rgb);
const SEA = ['#5CC8E8', '#2F9BD8', '#1C7CC4', '#1468B0'].map(rgb);
const ROCK = ['#3A4148', '#505A60', '#6B777A', '#889493', '#A8B3AC'].map(rgb);
const MOSS = ['#4C7038', '#638C45'].map(rgb);
const FLOWERS = [['#FFFFFF', '#F6E27A'], ['#F58FB4', '#FFD1E1'], ['#F7C948', '#FFE89A'], ['#9C8CF0', '#CFC6FF'], ['#EE6A5A', '#FFB49C']].map((pair) => pair.map(rgb));
const STEM = rgb('#3F7F36');

/** How much the floor is that of the woods, from 0 in the open fields to 1 under the trees. */
function getShade(x: number, y: number): number {
  const north = Math.min(0, y);
  const { left, right } = getValley(north);
  const open = Math.min(x - left, right - x) + (noise(x * 0.7, y * 0.7) - 0.5) * 130;
  const fields = smooth(-1640, -1240, y + (noise(x * 0.5 + 60, y * 0.5) - 0.5) * 260);
  const glade = smooth(0.62, 0.78, noise(x * 0.32 + 20, y * 0.4 + 90)) * 0.6 * smooth(0, 90, open);
  const wild = 1 - Math.max(fields * smooth(-70, 60, open), glade);
  const old = smooth(-110, 110, x - getForestBorderX(y));
  return (old + (wild - old) * smooth(0, 260, -y)) * (1 - smooth(-5100, -5950, y));
}

/** Everything lying on top of the grass at a point, or null where the grass shows. */
function getDetail(x: number, y: number): [Rgb, number] | null {
  // The coast swings away to the west and out of sight
  if (y > -560 && x < 160) {
    const edge = getSeaEdge(y);
    const past = x - edge + (noise(x, y * 1.3) - 0.5) * 24;
    if (past < 0) return [past > -8 ? SHINE : pick(SEA, Math.min(0.99, -past / 300 + (noise(x * 0.7, y * 1.6) - 0.5) * 0.25)), 1];
    const beach = 250 + Math.max(0, y) * 0.6 + (noise(x * 1.1, y * 1.1 + 70) - 0.5) * 80;
    if (past < beach) {
      if (past > beach - 34 && hash2(x, y) < (past - beach + 34) / 34) return null;
      return [pick(SAND, noise(x * 1.7, y * 1.5) * 0.8 + (past > 26 ? 0.18 : 0)), 1];
    }
  }

  if (y < CLIFF_Y + 40) {
    const high = getMountainDetail(x, y);
    if (high) return high;
    const foot = CLIFF_Y + (noise(x * 1.3, 8) - 0.5) * 34;
    const rim = FALLS.top + (noise(x * 1.1, 60) - 0.5) * 30;
    if (y < foot && y > rim) {
      const chute = Math.abs(x - FALLS.x) < FALLS.half + 8;
      // Tall slabs, each lit on its left side, with ledges across them
      const slab = noise(x * 1.6, y * 0.24);
      const lit = noise((x + 9) * 1.6, y * 0.24) - slab;
      const ledge = noise(x * 0.5, y * 2.2 + 30);
      const v = 0.42 + lit * 2.4 + (slab - 0.5) * 0.5 - smooth(foot - 70, foot, y) * 0.22 + (y < rim + 10 ? 0.3 : 0) - (chute ? 0.26 : 0);
      if (!chute && (ledge > 0.74 || y < rim + 8) && noise(x * 2.2, y * 2.2) > 0.36) return [pick(MOSS, noise(x * 3, y * 3)), 1];
      if (ledge > 0.66 && ledge < 0.7) return [ROCK[0], 1];
      return [pick(ROCK, v), 1];
    }
    if (y >= foot && y < foot + 26 && getRiverDepth(x, y) < -4) {
      if (hash2(x, y) < (y - foot) / 26) return null;
      return [pick(ROCK, noise(x * 2, y * 2) * 0.7), 1];
    }
  }

  const depth = getRiverDepth(x, y) + (noise(x * 1.2, y * 1.2) - 0.5) * 13;
  if (depth > -17) {
    if (depth <= 0) {
      if (depth < -10 && hash2(x, y) < (-depth - 10) / 7) return null;
      return [pick(BANK, noise(x * 2.4, y * 2.4 + 50) * 0.95), 1];
    }
    // The far bank overhangs the water
    if (getRiverDepth(x, y - 12) < 0 && y > CLIFF_Y + 60) return [WATER[3].map((c) => c * 0.72) as Rgb, 1];
    const ripple = noise(x * 0.8 + 30, y * 2.6);
    // A broken line of foam along the edge
    if (depth < 4 && noise(x * 1.9 + 50, y * 1.9) > 0.42) return [SHINE, 1];
    return [pick(WATER, Math.min(1, depth / 60) * 0.78 + ripple * 0.24), 1];
  }

  if (y < CLIFFS[0].rim) return getHighTrail(x, y) ?? getHighCover(x, y);
  const trail = getTrailDistance(x + (noise(y * 0.5, 40) - 0.5) * 40, y) / 21 + (noise(x * 1.6, y * 1.6) - 0.5) * 0.9;
  if (trail < 1 && !(trail > 0.72 && hash2(x, y) < (trail - 0.72) / 0.28)) return [pick(DIRT, noise(x * 1.4 + 20, y * 1.8) * 0.75 + (1 - trail) * 0.3), 0.92];
  return null;
}

/** Drifts of flowers in the fields, reeds in the shallows, stones and grass along the path, and the floor of the woods. */
function* plant(ctx: CanvasRenderingContext2D, x0: number, y0: number, h: number): Generator<void, void> {
  const dot = (x: number, y: number, color: Rgb, w = 2, tall = 2) => {
    ctx.fillStyle = `rgb(${color.join()})`;
    ctx.fillRect(x - x0, y - y0, w, tall);
  };
  // The grid is that of the world, and a little is drawn past each edge, so nothing is cut in two between squares
  const start = Math.floor((x0 - 20) / 10) * 10;
  for (let gy = Math.floor(y0 / 10) * 10; gy < y0 + h + 30; gy += 10) {
    for (let gx = start; gx < x0 + WIDE + 20; gx += 10) {
      const r = hash2(gx, gy);
      const x = gx + Math.floor(hash2(gx + 1, gy) * 5) * 2;
      const y = gy + Math.floor(hash2(gx, gy + 1) * 5) * 2;
      if (y > -4) continue;
      const depth = getRiverDepth(x, y);
      if (depth > -60) {
        const crossing = Math.abs(y - BRIDGE.y) < 70 && x > BRIDGE.x1 - 50 && x < BRIDGE.x2 + 50;
        if (depth > -9 && depth < 7 && y > CLIFF_Y + 90 && !crossing && r < 0.34 && noise(x * 0.45 + 200, y * 0.45) > 0.55) drawPlant(ctx, 'reeds', x - x0, y - y0);
        else if (depth > -16 && depth < -6 && r > 0.88) drawPlant(ctx, 'pebbles', x - x0, y - y0);
        if (depth > -16) continue;
      }
      if (isByCliff(y, 12, 34)) continue;
      const snowy = getSnowline(y) > 0.25;
      const trail = getTrailDistance(x, y);
      if (trail < 30) {
        if (trail < 17 ? r < 0.028 : r < 0.02) drawPlant(ctx, 'pebbles', x - x0, y - y0);
        else if (!snowy && trail > 15 && r > 0.8) drawPlant(ctx, 'tuft', x - x0, y - y0);
        continue;
      }
      if (getShade(x, y) >= 0.4) continue;
      const drift = noise(x * 0.55 + 130, y * 0.75);
      if (r > smooth(0.42, 0.72, drift) * 0.62 + 0.025 || getDetail(x, y)) {
        if (r > 0.985 && !getDetail(x, y)) drawPlant(ctx, 'tuft', x - x0, y - y0);
        continue;
      }
      const [petal, light] = FLOWERS[Math.floor(noise(x * 0.22, y * 0.22 + 40) * 6.5 + r * 2) % FLOWERS.length];
      dot(x, y + 4, STEM, 2, 4);
      dot(x - 2, y, petal, 6, 2);
      dot(x, y - 2, petal, 2, 6);
      dot(x, y, light);
    }
    if (gy % 80 === 0) yield;
  }
  growWoods(ctx, x0, y0, WIDE, h, (x, y) => y < -4 && getShade(x, y) > 0.55 && getRockiness(y) < 0.5 && !getDetail(x, y) && getTrailDistance(x, y) > 32 && !isByCliff(y, 10, 60));
}

interface Chunk {
  canvas: HTMLCanvasElement | null;
  work: Generator<void, HTMLCanvasElement> | null;
  used: number;
  h: number;
  y: number;
  snow?: HTMLCanvasElement;
  puddles?: HTMLCanvasElement;
}

const averages = new WeakMap<HTMLCanvasElement, Rgb>();
function getAverage(tile: HTMLCanvasElement): Rgb {
  const known = averages.get(tile);
  if (known) return known;
  const c = document.createElement('canvas');
  c.width = 1;
  c.height = 1;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(tile, 0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  averages.set(tile, [r, g, b]);
  return [r, g, b];
}

let clouds: [HTMLCanvasElement, HTMLCanvasElement] | null = null;
const makeCanvas = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [canvas, ctx];
};

/** Paints one square in small portions, so that walking never stutters. */
function* paintChunk(x0: number, y0: number, tall: number): Generator<void, HTMLCanvasElement> {
  const h = tall + LAP;
  const [canvas, ctx] = makeCanvas(WIDE, h);
  const lay = (tile: HTMLCanvasElement, to: CanvasRenderingContext2D, fromX: number) => {
    const s = tile.width;
    // The same grid as the old map uses, so the tiles run on across the border
    const ox = -((((x0 - fromX) % s) + s) % s);
    const oy = -(((y0 % s) + s) % s);
    for (let y = oy; y < h; y += s) for (let x = ox; x < WIDE; x += s) to.drawImage(tile, x, y);
  };
  const meadow = getLoadedTile('meadowTile') ?? getGrassTile('meadow');
  lay(meadow, ctx, -140);
  // Over a whole field the tile's own tufts would line up in rows
  if (y0 < 0) {
    ctx.fillStyle = `rgba(${getAverage(meadow).join()}, 0.5)`;
    ctx.fillRect(0, 0, WIDE, h);
    addDapples(ctx, x0, y0, WIDE, h);
  }

  const forest = getLoadedTile('forestTile') ?? getGrassTile('forest');
  const [woods, wctx] = makeCanvas(WIDE, h);
  lay(forest, wctx, 460);
  wctx.fillStyle = `rgba(${getAverage(forest).join()}, 0.46)`;
  wctx.fillRect(0, 0, WIDE, h);
  clouds ??= [noiseTexture([150, 190, 84], 0.52, 0.86), noiseTexture([16, 46, 40], 0.5, 0.88)];
  const cx = -((((x0 - 460) % 512) + 512) % 512);
  for (let x = cx; x < WIDE; x += 512) {
    wctx.globalAlpha = 0.42;
    wctx.drawImage(clouds[0], x, 0, 512, 512);
    wctx.globalAlpha = 0.24;
    wctx.drawImage(clouds[1], x - 170, -230, 512, 512);
    wctx.drawImage(clouds[1], x + 342, -230, 512, 512);
    wctx.drawImage(clouds[1], x - 170, 282, 512, 512);
    wctx.drawImage(clouds[1], x + 342, 282, 512, 512);
  }
  wctx.globalAlpha = 1;
  wctx.fillStyle = WOODS_LIGHT;
  wctx.fillRect(0, 0, WIDE, h);
  addDapples(wctx, x0, y0, WIDE, h);
  yield;
  const MASK = 4;
  const [mask, mctx] = makeCanvas(WIDE / MASK, Math.ceil(h / MASK));
  const shade = mctx.createImageData(mask.width, mask.height);
  for (let y = 0; y < mask.height; y += 1) {
    for (let x = 0; x < mask.width; x += 1) shade.data[(y * mask.width + x) * 4 + 3] = getShade(x0 + x * MASK, y0 + y * MASK) * 255;
    if (y % 32 === 31) yield;
  }
  mctx.putImageData(shade, 0, 0);
  wctx.globalCompositeOperation = 'destination-in';
  wctx.imageSmoothingEnabled = true;
  wctx.drawImage(mask, 0, 0, WIDE, mask.height * MASK);
  ctx.drawImage(woods, 0, 0);
  yield;

  const rows = Math.ceil(h / ART);
  const [detail, dctx] = makeCanvas(WIDE / ART, rows);
  const image = dctx.createImageData(WIDE / ART, rows);
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < WIDE / ART; x += 1) {
      const hit = getDetail(x0 + x * ART, y0 + y * ART);
      if (!hit) continue;
      const i = (y * WIDE / ART + x) * 4;
      image.data[i] = hit[0][0];
      image.data[i + 1] = hit[0][1];
      image.data[i + 2] = hit[0][2];
      image.data[i + 3] = hit[1] * 255;
    }
    if (y % 14 === 13) yield;
  }
  dctx.putImageData(image, 0, 0);
  ctx.drawImage(detail, 0, 0, WIDE, rows * ART);
  yield;
  yield* plant(ctx, x0, y0, h);
  yield;
  if (y0 <= BRIDGE.y && y0 + h > BRIDGE.y - 60) paintBridge(ctx, x0, y0);

  for (const tree of FAR_TREES) {
    if (tree.y < y0 - 10 || tree.y - tree.h > y0 + h || tree.x < x0 - 110 || tree.x > x0 + WIDE + 110) continue;
    const sprite = getLoadedSprite(`${tree.kind}Tree`);
    if (!sprite) continue;
    const w = Math.round((sprite.width / sprite.height) * tree.h);
    ctx.fillStyle = 'rgba(12, 22, 18, 0.34)';
    ctx.beginPath();
    ctx.ellipse(tree.x - x0 + 10, tree.y - y0 + 10, w * 0.4, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(sprite, tree.x - x0 - Math.round(w / 2), tree.y - y0 + 12 - tree.h, w, tree.h);
  }

  if (y0 === 0) {
    ctx.globalCompositeOperation = 'destination-in';
    const fade = ctx.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, '#000');
    fade.addColorStop(1, 'transparent');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, WIDE, h);
    // The caves keep their own rock
    if (x0 + WIDE > 1520) ctx.clearRect(1520 - x0, 0, WIDE, h);
  }
  return canvas;
}

function paintBridge(ctx: CanvasRenderingContext2D, x0: number, y0: number) {
  const { x1, x2, y, half } = BRIDGE;
  const box = (x: number, top: number, w: number, tall: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x - x0, top - y0, w, tall);
  };
  box(x1 - 4, y + half, x2 - x1 + 8, 14, 'rgba(12, 30, 48, 0.45)');
  box(x1 - 6, y - half - 2, x2 - x1 + 12, half * 2 + 6, '#2A1A12');
  for (let x = x1 - 4; x < x2 + 4; x += 12) {
    const tone = Math.floor(hash2(x, 3) * 3);
    box(x, y - half, 10, half * 2 + 2, ['#8D5E34', '#9C6B3D', '#7F532D'][tone]);
    box(x, y - half, 10, 2, '#C08A52');
    box(x + 2 + tone * 2, y - half + 10 + tone * 8, 2, 12, '#6A4425');
  }
  for (const side of [y - half - 4, y + half - 4]) {
    box(x1 - 6, side, x2 - x1 + 12, 8, '#2A1A12');
    box(x1 - 4, side + 2, x2 - x1 + 8, 4, '#B07A45');
  }
}

const chunks = new Map<string, Chunk>();
let revision = -1;
let tick = 0;

function getChunk(cx: number, cy: number): Chunk {
  const key = `${cx},${cy}`;
  const known = chunks.get(key);
  if (known) return known;
  const y = cy * CHUNK;
  const h = cy === 0 ? OVERLAP : CHUNK;
  const chunk: Chunk = { canvas: null, work: paintChunk(WORLD_MIN_X + cx * CHUNK, y, h), used: tick, h, y };
  chunks.set(key, chunk);
  return chunk;
}

const COLUMNS = Math.ceil((WORLD_WIDTH - WORLD_MIN_X) / CHUNK);
const ROWS = NORTH_TOP / CHUNK;
interface View { x: number; y: number; w: number; h: number }

function eachChunk(view: View, margin: number, visit: (cx: number, cy: number) => void) {
  const left = Math.max(0, Math.floor((view.x - margin - WORLD_MIN_X) / CHUNK));
  const right = Math.min(COLUMNS - 1, Math.floor((view.x + view.w + margin - WORLD_MIN_X) / CHUNK));
  const top = Math.max(ROWS, Math.floor((view.y - margin) / CHUNK));
  const bottom = Math.min(0, Math.floor((view.y + view.h + margin) / CHUNK));
  for (let cy = bottom; cy >= top; cy -= 1) for (let cx = left; cx <= right; cx += 1) visit(cx, cy);
}

/** Draws what is in view, and spends a few milliseconds on what will be soon. */
export function drawNorthGround(ctx: CanvasRenderingContext2D, view: View) {
  if (view.y > CHUNK * 1.4) return;
  if (revision !== getTileRevision()) {
    revision = getTileRevision();
    chunks.clear();
  }
  tick += 1;
  // Anything missing on screen is finished at once: after a jump by map there is a dark moment to hide it
  eachChunk(view, 0, (cx, cy) => {
    const chunk = getChunk(cx, cy);
    chunk.used = tick;
    while (chunk.work) advance(chunk);
    const x = WORLD_MIN_X + cx * CHUNK;
    if (chunk.canvas) ctx.drawImage(chunk.canvas, x, chunk.y);
  });
  const until = performance.now() + 2.5;
  eachChunk(view, 460, (cx, cy) => {
    const chunk = getChunk(cx, cy);
    chunk.used = tick;
    while (chunk.work && performance.now() < until) advance(chunk);
  });
  if (chunks.size > KEEP) {
    const oldest = [...chunks].sort((a, b) => a[1].used - b[1].used).slice(0, chunks.size - KEEP);
    for (const [key, chunk] of oldest) if (chunk.used < tick) chunks.delete(key);
  }
}

function advance(chunk: Chunk) {
  const done = chunk.work!.next();
  if (!done.done) return;
  chunk.canvas = done.value;
  chunk.work = null;
}

export const isNorthReady = (view: View): boolean => {
  let ready = true;
  eachChunk(view, 0, (cx, cy) => {
    if (!chunks.get(`${cx},${cy}`)?.canvas) ready = false;
  });
  return ready;
};

/** Snow and puddles, in the manner of the old map. */
export function drawNorthCover(ctx: CanvasRenderingContext2D, kind: 'snow' | 'puddles', amount: number, view: View) {
  if (amount <= 0.01 || view.y > 0) return;
  ctx.globalAlpha = amount;
  eachChunk(view, 0, (cx, cy) => {
    if (cy === 0) return;
    const chunk = getChunk(cx, cy);
    chunk[kind] ??= paintCover(kind, WORLD_MIN_X + cx * CHUNK, chunk.y);
    ctx.drawImage(chunk[kind], WORLD_MIN_X + cx * CHUNK, chunk.y, WIDE, WIDE);
  });
  ctx.globalAlpha = 1;
}

function paintCover(kind: 'snow' | 'puddles', x0: number, y0: number): HTMLCanvasElement {
  const side = WIDE / ART;
  const [canvas, ctx] = makeCanvas(side, side);
  const image = ctx.createImageData(side, side);
  for (let y = 0; y < side; y += 1) {
    for (let x = 0; x < side; x += 1) {
      const wx = x0 + x * ART;
      const wy = y0 + y * ART;
      const n = kind === 'snow' ? noise(wx * 0.62, wy * 0.8) : noise(wx * 0.85 + 90, wy * 1.7 + 40);
      if (n < (kind === 'snow' ? 0.28 : 0.79)) continue;
      if (getRiverDepth(wx, wy) > -4 || wx < getSeaEdge(wy) + 24 || isByCliff(wy)) continue;
      const i = (y * side + x) * 4;
      if (kind === 'snow') {
        const depth = n + (hash2(x, y) - 0.5) * 0.16;
        if (depth < 0.36) continue;
        const tone = n < 0.4 ? 0 : n > 0.62 ? 2 : 1;
        image.data.set([[196, 214, 234], [214, 232, 243], [236, 243, 250]][tone], i);
        image.data[i + 3] = depth < 0.45 ? 160 : 226;
      } else {
        const rim = n < 0.808;
        image.data.set(rim ? [58, 70, 82] : noise(wx * 0.5, wy * 3) > 0.62 ? [178, 204, 226] : [108, 142, 176], i);
        image.data[i + 3] = rim ? 120 : 176;
      }
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

let overview: HTMLCanvasElement | null = null;
const OVERVIEW = 12;
/** The whole valley at a glance, for the maps. */
export function getNorthOverview(): HTMLCanvasElement {
  if (overview) return overview;
  const w = Math.ceil((WORLD_WIDTH - WORLD_MIN_X) / OVERVIEW);
  const h = Math.ceil(-NORTH_TOP / OVERVIEW);
  const [canvas, ctx] = makeCanvas(w, h);
  const image = ctx.createImageData(w, h);
  const grass = [rgb('#7DB84C'), rgb('#8BC655')];
  const woods = [rgb('#2F5F3A'), rgb('#3E7343'), rgb('#4C8148')];
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const wx = WORLD_MIN_X + x * OVERVIEW;
      const wy = NORTH_TOP + y * OVERVIEW;
      const { left, right } = getValley(wy);
      const outside = wx < left - 30 || wx > right + 30;
      const hit = getDetail(wx, wy);
      const speck = hash2(x, y);
      const color = hit && hit[1] > 0.5 && !(outside && getRiverDepth(wx, wy) < -10 && wy > FALLS.top - 700 && wy < -600)
        ? hit[0]
        : outside && wy > -6000 ? pick(woods, speck * 0.7) : getShade(wx, wy) > 0.5 ? pick(woods, 0.5 + speck * 0.5) : pick(grass, speck);
      const i = (y * w + x) * 4;
      image.data.set(color, i);
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  overview = canvas;
  return canvas;
}
