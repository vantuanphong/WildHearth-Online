import { hash2 } from './noise';
import { CLIFF_Y, getRiverDepth, getValley, keepInValley } from './north';
import { bake } from './scenery';

/** The small animals of the valley. They mind their own business until someone comes too near. */
interface Rabbit { x: number; y: number; hx: number; hy: number; coat: number; left: boolean; hop: number; wait: number; tx: number; ty: number; fear: number }
interface Fly { x: number; y: number; hx: number; hy: number; tx: number; ty: number; wait: number; color: string; left: boolean }

const place = (i: number, seed: number, from: number, to: number) => {
  const y = from + (to - from) * hash2(i, seed);
  const { left, right } = getValley(y);
  return { x: left + 50 + (right - left - 100) * hash2(i, seed + 1), y };
};

const rabbits: Rabbit[] = Array.from({ length: 40 }, (_, i) => ({ ...place(i, 71, -140, CLIFF_Y + 160), i }))
  .filter((p) => getRiverDepth(p.x, p.y) < -50)
  .map(({ x, y, i }) => ({ x, y, hx: x, hy: y, coat: i % 3, left: i % 2 === 0, hop: 0, wait: 1 + hash2(i, 5) * 4, tx: x, ty: y, fear: 0 }));

const flies: Fly[] = Array.from({ length: 260 }, (_, i) => ({ ...place(i, 91, -2200, CLIFF_Y + 80), i }))
  .filter((p) => Math.abs(getRiverDepth(p.x, p.y)) < 22)
  .map(({ x, y, i }) => ({ x, y, hx: x, hy: y, tx: x, ty: y, wait: hash2(i, 6) * 2, color: ['#4FC3E8', '#E8624A', '#8ED35A'][i % 3], left: false }));

const COATS = [['#7A5638', '#A67C52', '#D9BC94'], ['#6E6A66', '#9A958E', '#D8D3C8'], ['#B9B2A6', '#EDE7DA', '#FFFFFF']];
const SIT = ['..mm.m.......', '..ml.ml......', '..ml.ml......', '..mm.mm......', '.mmmmmm......', 'mmkmmmmmm....', 'mmmmmmmmmmm..', '.lmmmmmmmmmm.', '..lmmmdmmmmll', '..lmmddmmmdll', '..ll.ddddd...'];
const RUN = ['...mmm........', '..mllmm.......', '.mmmmmm.......', 'mmkmmmmmmmm...', 'mmmmmmmmmmmmll', '.lmmmmmmmmmmll', '..lmmmmmmmdd..', '.dd.....dddd..', 'dd.........dd.'];

function getRabbit(coat: number, running: boolean): HTMLCanvasElement {
  const rows = running ? RUN : SIT;
  const [d, m, l] = COATS[coat];
  const ink: Record<string, string> = { d, m, l, k: '#22140C' };
  return bake(`rabbit-${coat}-${running}`, rows[0].length, rows.length, '#3A2618', (x, y) => ink[rows[y][x]] ?? null);
}

export function updateNorthLife(dt: number, px: number, py: number) {
  if (py > 700) return;
  for (const r of rabbits) {
    if (Math.abs(r.y - py) > 700) continue;
    const d = Math.hypot(r.x - px, r.y - py);
    if (d < 86 && r.fear <= 0) {
      const a = Math.atan2(r.y - py, r.x - px) + (Math.random() - 0.5) * 0.9;
      const to = keepInValley(r.x + Math.cos(a) * 230, Math.min(-90, r.y + Math.sin(a) * 180), 40);
      if (getRiverDepth(to.x, to.y) < -20) [r.tx, r.ty] = [to.x, to.y];
      r.fear = 2.4;
      r.wait = 0;
    }
    r.fear = Math.max(0, r.fear - dt);
    if (r.wait > 0) {
      r.wait -= dt;
      if (r.wait <= 0 && r.fear <= 0) {
        const to = keepInValley(r.hx + (Math.random() - 0.5) * 150, Math.min(-90, r.hy + (Math.random() - 0.5) * 110), 40);
        if (getRiverDepth(to.x, to.y) < -30) [r.tx, r.ty] = [to.x, to.y];
      }
      continue;
    }
    const away = Math.hypot(r.tx - r.x, r.ty - r.y);
    const step = (r.fear > 0 ? 190 : 42) * dt;
    if (away <= step) {
      r.wait = 1.5 + Math.random() * 5;
      r.hop = 0;
      continue;
    }
    const nx = r.x + ((r.tx - r.x) / away) * step;
    const ny = r.y + ((r.ty - r.y) / away) * step;
    r.left = r.tx < r.x;
    r.hop += dt * (r.fear > 0 ? 15 : 8);
    // Rabbits do not swim: it stays on its own side
    if (getRiverDepth(nx, ny) > -12) [r.tx, r.ty] = [r.x, r.y];
    else [r.x, r.y] = [nx, ny];
  }
  for (const f of flies) {
    if (Math.abs(f.y - py) > 600) continue;
    if (Math.hypot(f.x - px, f.y - py) < 50) f.wait = 0;
    f.wait -= dt;
    if (f.wait <= 0) {
      f.tx = f.hx + (Math.random() - 0.5) * 120;
      f.ty = f.hy + (Math.random() - 0.5) * 80;
      f.wait = 0.8 + Math.random() * 2.2;
      f.left = f.tx < f.x;
    }
    f.x += (f.tx - f.x) * Math.min(1, dt * 5);
    f.y += (f.ty - f.y) * Math.min(1, dt * 5);
  }
}

type Visible = (x: number, y: number) => boolean;
export function getNorthLife(ctx: CanvasRenderingContext2D, isVisible: Visible): Array<{ y: number; draw: () => void }> {
  return rabbits.filter((r) => isVisible(r.x, r.y)).map((r) => ({
    y: r.y,
    draw: () => {
      const lift = r.hop ? Math.abs(Math.sin(r.hop)) * 7 : 0;
      const image = getRabbit(r.coat, lift > 2.5);
      ctx.fillStyle = 'rgba(18, 24, 12, 0.28)';
      ctx.beginPath();
      ctx.ellipse(r.x, r.y + 1, 11, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(Math.round(r.x), Math.round(r.y + 3 - lift));
      if (!r.left) ctx.scale(-1, 1);
      ctx.drawImage(image, -image.width, -image.height * 2, image.width * 2, image.height * 2);
      ctx.restore();
    },
  }));
}

/** Dragonflies hang over the banks by day. */
export function drawDragonflies(ctx: CanvasRenderingContext2D, elapsed: number, daylight: number, isVisible: Visible) {
  if (daylight < 0.3) return;
  for (const f of flies) {
    if (!isVisible(f.x, f.y)) continue;
    const x = Math.round(f.x);
    const y = Math.round(f.y - 22 + Math.sin(elapsed * 3 + f.hx) * 3);
    const side = f.left ? -1 : 1;
    ctx.fillStyle = 'rgba(16, 26, 30, 0.2)';
    ctx.fillRect(x - 5, y + 24, 10, 2);
    ctx.fillStyle = 'rgba(232, 248, 255, 0.72)';
    const up = Math.floor(elapsed * 22 + f.hy) % 2 ? 4 : 2;
    ctx.fillRect(x - 2, y - up, 2, up);
    ctx.fillRect(x + 2, y - up, 2, up);
    ctx.fillRect(x, y + 2, 2, up);
    ctx.fillStyle = '#1E2A30';
    ctx.fillRect(x + side * 5 - 1, y - 1, 4, 4);
    ctx.fillStyle = f.color;
    ctx.fillRect(side > 0 ? x - 8 : x - 4, y, 12, 2);
  }
}
