import { getLoadedSprite } from './assetLoader';
import { drawSnowCap } from './groundCover';
import { RUBBLE } from './mountain';
import { hash2, noise } from './noise';
import { BRIDGE, CAMPS, FALLS, HOP_STONES, NORTH_CHESTS, PONDS, getLyingSnow, WALL_TREES, getFlow, getRiverDepth } from './north';
import { bake, drawFlame, drawProp, getPropImage, mixHex, step } from './scenery';
import { GUARD_POST, OLD_GATE } from './places';
import { PlayerSave } from './types';

type Visible = (x: number, y: number) => boolean;
interface Item { y: number; draw: () => void }

export function getFirePit(): HTMLCanvasElement {
  return bake('fire-pit', 26, 13, '#1C120C', (x, y) => {
    const d = Math.hypot((x - 12.5) / 12.5, (y - 7) / 5.6);
    if (d > 1) return null;
    if (d > 0.66) return (Math.floor((Math.atan2(y - 7, x - 12.5) + 4) * 2.6) % 2 ? ['#8B8F8A', '#646B6C'] : ['#A4A79E', '#767C7A'])[y > 8 ? 1 : 0];
    const log = Math.abs(y - 7 - (x - 12.5) * 0.35) < 1.6 || Math.abs(y - 7 + (x - 12.5) * 0.35) < 1.6;
    return log ? (y < 7 ? '#8A5A31' : '#5F3B20') : '#2A1B14';
  });
}

/** Red canvas, or whatever colour someone brought along. */
export function getTent(cloth?: string): HTMLCanvasElement {
  const lit = cloth ? [mixHex(cloth, '#3A1C10', 0.14), cloth, mixHex(cloth, '#FFF2C8', 0.22)] : ['#C9503C', '#DB6A4C', '#E98A62'];
  const dark = cloth ? [0.5, 0.42, 0.34].map((k) => mixHex(cloth, '#3A1C10', k)) : ['#8E3328', '#A83F31', '#BE4E3B'];
  return bake(`tent-${cloth ?? ''}`, 46, 32, '#2A1610', (x, y) => {
    const half = 2 + y * 0.66;
    const d = x - 22.5;
    if (Math.abs(d) > half || y > 30) return null;
    if (y > 9 && Math.abs(d + 2) < (y - 9) * 0.34) return d < -2 ? '#3B2317' : '#24140D';
    if (Math.abs(Math.abs(d) - half) < 1.6) return '#F0DDB0';
    return step(d < 0 ? lit : dark, ((x * 3 + y) % 11) / 11);
  });
}

/** Two posts and a lintel, with a slab let in between them that has not moved in an age. */
function getOldGate(): HTMLCanvasElement {
  const [w, h] = [66, 62];
  return bake('old-gate', w, h, '#161C1C', (x, y) => {
    const n = noise(x * 9, y * 9 + 300);
    const mossy = (reach: number) => noise(x * 6 + 40, y * 7) > reach;
    const tones = ['#39423F', '#4C5754', '#66726D', '#87938C', '#A5AFA6'];
    const side = Math.abs(x - 32.5);
    const sag = Math.round(Math.sin(x * 0.09 + 0.6) * 1.5);
    if (y > 5 + sag && y < 17 + sag) {
      // The lintel sticks out on both sides
      if (y < 9 + sag && mossy(0.4)) return y < 7 + sag ? '#8DB455' : '#5F8A3F';
      return side > 32 ? null : step(tones, 0.86 - (y - sag) * 0.035 + (n - 0.5) * 0.4);
    }
    if (y <= 5 + sag) return side < 5 && y > 1 ? step(tones, 0.7 + (n - 0.5) * 0.3) : null;
    if (side > 17 && side < 29) {
      const block = Math.floor((y + (x < 32 ? 0 : 5)) / 11);
      if ((y + (x < 32 ? 0 : 5)) % 11 === 0) return tones[0];
      if (y > h - 16 && mossy(0.5)) return y % 3 ? '#4C7038' : '#7BA04A';
      return step(tones, 0.62 - ((x < 32 ? x - 4 : x - 50) / 12) * 0.34 + (hash2(block, x < 32 ? 1 : 2) - 0.5) * 0.24 + (n - 0.5) * 0.3);
    }
    if (side <= 17 && y > 16) {
      if (side > 15 || y < 19 + sag) return '#1B2323';
      // A sword inside a ring, worn nearly smooth
      const d = Math.hypot(x - 32.5, y - 37);
      if (Math.abs(d - 11) < 0.9 || (side < 1 && y > 24 && y < 50) || (Math.abs(y - 44) < 1 && side < 4)) return '#B9D8C4';
      if (y > h - 9 && mossy(0.35)) return '#5F8A3F';
      return step(tones, 0.36 - side * 0.006 + (n - 0.5) * 0.26);
    }
    return null;
  });
}

/** Leaves that lie on still water, some with a flower, and rings where something rose. */
function drawPonds(ctx: CanvasRenderingContext2D, elapsed: number, isVisible: Visible) {
  PONDS.forEach((p, k) => {
    if (!isVisible(p.x, p.y) && !isVisible(p.x - p.rx, p.y) && !isVisible(p.x + p.rx, p.y)) return;
    for (let i = 0; i < p.lilies; i += 1) {
      const a = hash2(i, k + 11) * Math.PI * 2;
      const r = 0.42 + hash2(i, k + 31) * 0.42;
      const sway = Math.round(Math.sin(elapsed * 0.7 + i * 1.7));
      const x = Math.round((p.x + Math.cos(a) * r * p.rx) / 2) * 2 + sway;
      const y = Math.round((p.y + Math.sin(a) * r * p.ry) / 2) * 2;
      const big = hash2(i, k + 51) > 0.4;
      const w = big ? 18 : 12;
      ctx.fillStyle = 'rgba(18, 48, 78, 0.4)';
      ctx.fillRect(x - w / 2 + 2, y + 2, w, big ? 8 : 6);
      ctx.fillStyle = '#2F6B3C';
      ctx.fillRect(x - w / 2, y - 2, w, big ? 8 : 6);
      ctx.fillRect(x - w / 2 + 2, y - 4, w - 4, big ? 12 : 10);
      ctx.fillStyle = '#5FA34E';
      ctx.fillRect(x - w / 2 + 2, y - 2, w - 6, big ? 4 : 2);
      ctx.fillStyle = '#3E93C9';
      ctx.fillRect(x + (i % 2 ? 2 : -4), y + (big ? 2 : 0), 2, big ? 6 : 4);
      if (big && i % 3 === 0) {
        const petal = i % 2 ? '#F58FB4' : '#FFF6F0';
        ctx.fillStyle = petal;
        ctx.fillRect(x - 5, y - 6, 10, 4);
        ctx.fillRect(x - 3, y - 10, 6, 8);
        ctx.fillStyle = '#F7C948';
        ctx.fillRect(x - 1, y - 6, 2, 2);
      }
    }
    for (let i = 0; i < 3; i += 1) {
      const t = (elapsed * 0.22 + i / 3 + k * 0.17) % 1;
      const seed = Math.floor(elapsed * 0.22 + i / 3 + k * 0.17) * 3 + i;
      const x = p.x + (hash2(seed, k) - 0.5) * p.rx;
      const y = p.y + (hash2(k, seed) - 0.5) * p.ry;
      const r = 3 + t * 15;
      ctx.globalAlpha = (1 - t) * 0.6;
      ctx.fillStyle = '#CDEEF8';
      for (let j = 0; j < 10; j += 1) ctx.fillRect(Math.round((x + Math.cos(j * 0.628) * r) / 2) * 2, Math.round((y + Math.sin(j * 0.628) * r * 0.5) / 2) * 2, 4, 2);
    }
    ctx.globalAlpha = 1;
  });
}

/** A flat stone, wet and worn. */
export function getSlab(variant: number): HTMLCanvasElement {
  const w = [21, 26, 18][variant];
  return bake(`slab-${variant}`, w, 11, '#1B2A33', (x, y) => {
    const d = Math.hypot((x - w / 2 + 0.5) / (w / 2), (y - 4.5) / 4.6) + (hash2(x + variant * 40, 3) - 0.5) * 0.12;
    if (y < 9 && d < 1) return step(['#59676A', '#748386', '#8E9C9B', '#A9B5B0'], 0.75 - y * 0.07 + (hash2(x >> 1, y + variant * 9) - 0.5) * 0.42);
    const below = Math.hypot((x - w / 2 + 0.5) / (w / 2), (y - 6.5) / 4.6);
    return below < 1 ? '#3C4A50' : null;
  });
}

function drawSlab(ctx: CanvasRenderingContext2D, x: number, y: number, variant: number, elapsed: number) {
  const image = getSlab(variant);
  const w = image.width * 2;
  const lap = Math.sin(elapsed * 2.4 + x) > 0 ? 2 : 0;
  ctx.fillStyle = 'rgba(20, 52, 84, 0.45)';
  ctx.fillRect(x - w / 2 - 2, y + 2, w + 4, 12);
  ctx.drawImage(image, Math.round(x - w / 2), Math.round(y - 10), w, image.height * 2);
  ctx.fillStyle = '#DDF4FB';
  ctx.fillRect(x - w / 2 - lap, y + 10, 10, 2);
  ctx.fillRect(x - w / 2 + 12, y + 14, w - 26, 2);
  ctx.fillRect(x + w / 2 - 12 + lap, y + 10, 12, 2);
}

/** A chest somebody left out there. */
export function drawChest(ctx: CanvasRenderingContext2D, x: number, y: number, shaded = true) {
  const sprite = getLoadedSprite('farmChest');
  if (!sprite) return;
  const w = 38;
  const h = Math.round((sprite.height / sprite.width) * w);
  if (shaded) {
    ctx.fillStyle = 'rgba(18, 12, 8, 0.34)';
    ctx.beginPath();
    ctx.ellipse(x, y, 19, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.drawImage(sprite, x - w / 2, y + 4 - h, w, h);
}

/** Everything of the valley that stands up from the ground. */
export function getNorthItems(ctx: CanvasRenderingContext2D, save: PlayerSave, elapsed: number, snow: number, isVisible: Visible): Item[] {
  const items: Item[] = [];
  for (const tree of WALL_TREES) {
    if (!isVisible(tree.x, tree.y)) continue;
    items.push({
      y: tree.y,
      draw: () => {
        const sprite = getLoadedSprite(`${tree.kind}Tree`);
        if (!sprite) return;
        const w = Math.round((sprite.width / sprite.height) * tree.h);
        ctx.fillStyle = 'rgba(18, 12, 8, 0.36)';
        ctx.beginPath();
        ctx.ellipse(tree.x, tree.y + 11, 17, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        const x = Math.round(tree.x - w / 2);
        const y = tree.y + 12 - tree.h;
        ctx.drawImage(sprite, x, y, w, tree.h);
        drawSnowCap(ctx, sprite, x, y, w, tree.h, Math.max(snow, getLyingSnow(tree.y)), 0.8);
      },
    });
  }
  if (!save.openings?.includes('rubble') && isVisible(RUBBLE.x, RUBBLE.y)) {
    [[-26, 0, 1], [24, 4, 1], [0, 14, 0], [-4, -16, 1]].forEach(([dx, dy, variant]) => {
      items.push({ y: RUBBLE.y + dy, draw: () => drawProp(ctx, getPropImage({ x: 0, y: 0, kind: 'boulder', ground: 'forest', variant }), RUBBLE.x + dx, RUBBLE.y + dy) });
    });
  }
  for (const camp of CAMPS) {
    if (!isVisible(camp.x, camp.y)) continue;
    const lit = save.camps?.includes(camp.id);
    items.push({ y: camp.y - 26, draw: () => drawProp(ctx, getTent(), camp.x - 62, camp.y - 26) });
    items.push({
      y: camp.y,
      draw: () => {
        drawProp(ctx, getFirePit(), camp.x, camp.y + 4);
        if (lit) drawFlame(ctx, camp.x, camp.y - 6, elapsed, 1.15);
      },
    });
  }
  if (isVisible(OLD_GATE.x, OLD_GATE.y - 40)) items.push({ y: OLD_GATE.y, draw: () => drawProp(ctx, getOldGate(), OLD_GATE.x, OLD_GATE.y) });
  if (isVisible(GUARD_POST.x, GUARD_POST.y - 60)) items.push({ y: GUARD_POST.y - 74, draw: () => drawProp(ctx, getTent('#4F6E78'), GUARD_POST.x - 40, GUARD_POST.y - 74) });
  for (const chest of NORTH_CHESTS) {
    if (!isVisible(chest.x, chest.y) || save.chests?.includes(chest.id)) continue;
    items.push({
      y: chest.y,
      draw: () => drawChest(ctx, chest.x, chest.y),
    });
  }
  return items;
}

type Spot = { x: number; y: number; seed: number };
/** Points of the river, worked out once. */
const strew = (count: number, seed: number, from: number, to: number) => {
  let list: Spot[] | null = null;
  return () => (list ??= Array.from({ length: count }, (_, i) => ({ x: 760 + hash2(i, seed) * 1400, y: -4740 + hash2(i, seed + 6) * 2440, seed: hash2(i, seed + 14) }))
    .filter((g) => getRiverDepth(g.x, g.y) > from && getRiverDepth(g.x, g.y) < to && !(Math.abs(g.y - BRIDGE.y) < 90 && g.x < BRIDGE.x2 + 60)));
};
const getWaves = strew(1500, 3, 14, 999);
const getStones = strew(210, 51, 4, 24);
const WAVES = [[[4, 0, 8], [0, 1, 4], [12, 1, 4]], [[2, 0, 5], [7, 1, 6]], [[0, 1, 5], [5, 0, 9], [14, 1, 6]]];

/** The river's surface: small waves carried down with the current, stones with foam about them, and the falls themselves. */
export function drawNorthWater(ctx: CanvasRenderingContext2D, elapsed: number, isVisible: Visible) {
  drawPonds(ctx, elapsed, isVisible);
  for (const g of getWaves()) {
    if (!isVisible(g.x, g.y)) continue;
    const flow = getFlow(g.x, g.y);
    const t = (elapsed * (0.26 + g.seed * 0.12) + g.seed * 7) % 1;
    const x = Math.round((g.x + flow.x * (t - 0.5) * 2.6) / 2) * 2;
    const y = Math.round((g.y + flow.y * (t - 0.5) * 2.6) / 2) * 2;
    if (getRiverDepth(x, y) < 12 || (Math.abs(y - BRIDGE.y) < BRIDGE.half + 18 && x > BRIDGE.x1 && x < BRIDGE.x2)) continue;
    const wave = WAVES[Math.floor(g.seed * 3)];
    ctx.globalAlpha = Math.sin(t * Math.PI) * 0.75;
    for (const [dx, dy, w] of wave) {
      ctx.fillStyle = '#A9DDF2';
      ctx.fillRect(x + dx * 2 - 16, y + dy * 2, w * 2, 2);
      ctx.fillStyle = '#2E78AE';
      ctx.fillRect(x + dx * 2 - 16, y + dy * 2 + 2, w * 2, 2);
    }
  }
  ctx.globalAlpha = 1;
  for (const s of getStones()) {
    if (!isVisible(s.x, s.y)) continue;
    const image = getPropImage({ x: 0, y: 0, kind: 'boulder', ground: 'forest', variant: s.seed > 0.7 ? 1 : 0 });
    const w = image.width * 2;
    const h = image.height * 2;
    const lap = Math.sin(elapsed * 2 + s.seed * 9) > 0 ? 2 : 0;
    const x = Math.round(s.x / 2) * 2;
    const y = Math.round(s.y / 2) * 2;
    ctx.fillStyle = 'rgba(20, 52, 84, 0.42)';
    ctx.fillRect(x - w / 2 + 2, y - 2, w - 4, 8);
    // Only what stands out of the water is drawn
    ctx.drawImage(image, 0, 0, image.width, image.height - 4, x - w / 2, y - h + 8, w, h - 8);
    ctx.fillStyle = '#DDF4FB';
    ctx.fillRect(x - w / 2 - lap, y, 8, 2);
    ctx.fillRect(x - w / 2 + 8, y + 2, w - 18, 2);
    ctx.fillRect(x + w / 2 - 10 + lap, y, 10, 2);
  }
  ctx.globalAlpha = 1;
  if (!isVisible(FALLS.x, FALLS.foot - 120) && !isVisible(FALLS.x, FALLS.foot) && !isVisible(FALLS.x, FALLS.top)) return;

  const { x: mid, half, top, foot } = FALLS;
  const tones = ['#4FA3D6', '#74C0E6', '#A6DDF2', '#E4F7FD'];
  for (let col = -half; col < half; col += 4) {
    const edge = 1 - Math.abs(col) / half;
    const wobble = hash2(col, 1);
    const start = top - 4 + Math.round(wobble * 4) * 2;
    const end = foot + Math.round(edge * 8 + wobble * 8);
    ctx.fillStyle = tones[wobble > 0.55 ? 1 : 0];
    ctx.fillRect(mid + col, start, 4, end - start);
    const pace = 210 + wobble * 90;
    for (let i = 0; i < 5; i += 1) {
      const len = 26 + hash2(col, i + 5) * 50;
      const run = end - start + len;
      const y = start - len + ((elapsed * pace + hash2(col, i + 30) * run + (i * run) / 5) % run);
      const from = Math.max(start, y);
      const to = Math.min(end, y + len);
      if (to <= from) continue;
      ctx.fillStyle = tones[hash2(col, i + 60) > 0.6 ? 3 : 2];
      ctx.globalAlpha = 0.5 + hash2(col + 1, i) * 0.4;
      ctx.fillRect(mid + col, Math.round(from / 2) * 2, hash2(i, col) > 0.5 ? 4 : 2, Math.round((to - from) / 2) * 2);
    }
    ctx.globalAlpha = 1;
  }
  // Foam boiling at the foot
  const frame = Math.floor(elapsed * 9);
  for (let i = 0; i < 74; i += 1) {
    const a = hash2(i, 2) * Math.PI * 2;
    const r = Math.sqrt(hash2(i, 4));
    const x = mid + Math.cos(a) * r * (half + 26);
    const y = foot + 12 + Math.sin(a) * r * 17;
    const s = 4 + Math.floor(hash2(i, frame + i) * 4) * 2;
    ctx.fillStyle = hash2(i, 8) > 0.45 ? '#FFFFFF' : '#CDEEF8';
    ctx.globalAlpha = 0.55 + hash2(i, frame) * 0.4;
    ctx.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, s, s - 2);
  }
  for (let i = 0; i < 5; i += 1) drawSlab(ctx, 1018 + i * 38, foot + 44 + (i % 2) * 6, i % 3, elapsed);
  HOP_STONES.forEach(([x, y], i) => drawSlab(ctx, x, y + 12, (i + 1) % 3, elapsed));
  const whirl = NORTH_CHESTS[2];
  for (let i = 0; i < 46; i += 1) {
    const t = (elapsed * 0.7 + hash2(i, 91)) % 1;
    const a = hash2(i, 92) * Math.PI * 2 + t * 0.9;
    ctx.globalAlpha = (1 - t) * 0.85;
    ctx.fillStyle = i % 3 ? '#FFFFFF' : '#A9DDF2';
    ctx.fillRect(Math.round((whirl.x + Math.cos(a) * (30 + t * 58)) / 2) * 2, Math.round((whirl.y + 6 + Math.sin(a) * (18 + t * 42)) / 2) * 2, 6 - Math.floor(t * 4), 2);
  }
  ctx.globalAlpha = 1;
  drawSlab(ctx, whirl.x, whirl.y + 4, 1, elapsed);
  // Mist that drifts off
  for (let i = 0; i < 16; i += 1) {
    const t = (elapsed * 0.24 + hash2(i, 40)) % 1;
    ctx.globalAlpha = Math.sin(t * Math.PI) * 0.16;
    ctx.fillStyle = '#F2FBFF';
    const r = 16 + t * 30;
    ctx.beginPath();
    ctx.ellipse(mid + (hash2(i, 41) - 0.5) * half * 2.4 + Math.sin(elapsed + i) * 6, foot + 6 - t * 58, r, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
