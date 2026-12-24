import { getLoadedSprite } from './assetLoader';
import { drawSnowCap } from './groundCover';
import { hash2 } from './noise';
import { BRIDGE, CAMPS, FALLS, NORTH_CHESTS, WALL_TREES, getFlow, getRiverDepth } from './north';
import { bake, drawFlame, drawProp, step } from './scenery';
import { PlayerSave } from './types';

type Visible = (x: number, y: number) => boolean;
interface Item { y: number; draw: () => void }

function getFirePit(): HTMLCanvasElement {
  return bake('fire-pit', 26, 13, '#1C120C', (x, y) => {
    const d = Math.hypot((x - 12.5) / 12.5, (y - 7) / 5.6);
    if (d > 1) return null;
    if (d > 0.66) return (Math.floor((Math.atan2(y - 7, x - 12.5) + 4) * 2.6) % 2 ? ['#8B8F8A', '#646B6C'] : ['#A4A79E', '#767C7A'])[y > 8 ? 1 : 0];
    const log = Math.abs(y - 7 - (x - 12.5) * 0.35) < 1.6 || Math.abs(y - 7 + (x - 12.5) * 0.35) < 1.6;
    return log ? (y < 7 ? '#8A5A31' : '#5F3B20') : '#2A1B14';
  });
}

function getTent(): HTMLCanvasElement {
  return bake('tent', 46, 32, '#2A1610', (x, y) => {
    const half = 2 + y * 0.66;
    const d = x - 22.5;
    if (Math.abs(d) > half || y > 30) return null;
    if (y > 9 && Math.abs(d + 2) < (y - 9) * 0.34) return d < -2 ? '#3B2317' : '#24140D';
    if (Math.abs(Math.abs(d) - half) < 1.6) return '#F0DDB0';
    return step(d < 0 ? ['#C9503C', '#DB6A4C', '#E98A62'] : ['#8E3328', '#A83F31', '#BE4E3B'], ((x * 3 + y) % 11) / 11);
  });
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
        drawSnowCap(ctx, sprite, x, y, w, tree.h, snow, 0.8);
      },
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
  for (const chest of NORTH_CHESTS) {
    if (!isVisible(chest.x, chest.y) || save.chests?.includes(chest.id)) continue;
    items.push({
      y: chest.y,
      draw: () => {
        const sprite = getLoadedSprite('farmChest');
        if (!sprite) return;
        const w = 38;
        const h = Math.round((sprite.height / sprite.width) * w);
        ctx.fillStyle = 'rgba(18, 12, 8, 0.34)';
        ctx.beginPath();
        ctx.ellipse(chest.x, chest.y, 19, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(sprite, chest.x - w / 2, chest.y + 4 - h, w, h);
      },
    });
  }
  return items;
}

const onWater = (() => {
  // Only the ones that start in the river; worked out once
  let list: Array<{ x: number; y: number; seed: number }> | null = null;
  return () => (list ??= Array.from({ length: 900 }, (_, i) => ({ x: 760 + hash2(i, 3) * 1400, y: -4760 + hash2(i, 9) * 2460, seed: hash2(i, 17) }))
    .filter((g) => getRiverDepth(g.x, g.y) > 18));
})();

/** The river's surface: light running down with the current, and the falls themselves. */
export function drawNorthWater(ctx: CanvasRenderingContext2D, elapsed: number, isVisible: Visible) {
  for (const g of onWater()) {
    if (!isVisible(g.x, g.y)) continue;
    const flow = getFlow(g.x, g.y);
    const speed = Math.hypot(flow.x, flow.y);
    if (speed < 4) continue;
    const t = (elapsed * 0.42 + g.seed * 7) % 1;
    const x = g.x + flow.x * (t - 0.5) * 2;
    const y = g.y + flow.y * (t - 0.5) * 2;
    if (getRiverDepth(x, y) < 8 || (Math.abs(y - BRIDGE.y) < BRIDGE.half + 18 && x > BRIDGE.x1 && x < BRIDGE.x2)) continue;
    ctx.globalAlpha = Math.sin(t * Math.PI) * 0.6;
    ctx.fillStyle = '#D6F3FB';
    // Pixel streaks laid along the current
    const n = 3 + Math.floor(g.seed * 4);
    for (let i = 0; i < n; i += 1) {
      ctx.fillRect(Math.round((x + (flow.x / speed) * i * 4) / 2) * 2, Math.round((y + (flow.y / speed) * i * 4) / 2) * 2, Math.abs(flow.x) > Math.abs(flow.y) ? 4 : 2, Math.abs(flow.x) > Math.abs(flow.y) ? 2 : 4);
    }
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
