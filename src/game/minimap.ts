import { WORLD_HEIGHT, WORLD_MIN_X, WORLD_WIDTH } from './data';
import { NORTH_TOP } from './north';
import { SEA_MIN_X } from './sea';
import { ActiveMonster } from './types';

export interface MinimapParams {
  rect: { x: number; y: number; w: number; h: number };
  ground: HTMLCanvasElement | null;
  /** The sea, once the hero is on the beach or beyond. */
  sea: HTMLCanvasElement | null;
  /** The valley to the north, once the hero is close to it. */
  north: HTMLCanvasElement | null;
  px: number;
  py: number;
  camX: number;
  camY: number;
  viewW: number;
  viewH: number;
  monsters: ActiveMonster[];
  npcs: Array<{ x: number; y: number }>;
  /** Where the story goes on. */
  goal: { x: number; y: number } | null;
}

const BOSS_COLORS: Record<string, string> = {
  forest: '#FFD166',
  cavern: '#FF4769',
  frost: '#6CD4FF',
  night_alpha: '#C084FC',
  summit: '#FFE27A',
};

export function drawWorldMinimap(ctx: CanvasRenderingContext2D, params: MinimapParams): void {
  const { rect, ground, sea, north, px, py, camX, camY, viewW, viewH, monsters, npcs, goal } = params;
  const { x, y, w, h } = rect;
  const scale = w / (WORLD_WIDTH - WORLD_MIN_X);
  // Slides west with the hero in the same way
  const span = WORLD_WIDTH - WORLD_MIN_X;
  const west = sea ? Math.max(SEA_MIN_X - WORLD_MIN_X, Math.min(0, px - span * 0.62 - WORLD_MIN_X)) * Math.min(1, Math.max(0, -px) / 700) : 0;
  const mx = (wx: number) => Math.round(x + (wx - WORLD_MIN_X - west) * scale);
  // Slides north with the hero, looking further ahead than behind
  const past = Math.max(0, 420 - py);
  const top = north ? -Math.min(-NORTH_TOP, past + Math.min(620, past * 0.8)) : 0;
  const my = (wy: number) => Math.round(y + (wy - top) * scale);
  const dot = (wx: number, wy: number, size: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(mx(wx) - (size >> 1), my(wy) - (size >> 1), size, size);
  };

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  if (sea && west < 0) {
    ctx.fillStyle = '#1A5E9C';
    ctx.fillRect(x, y, w, h);
    ctx.drawImage(sea, mx(SEA_MIN_X), my(0), mx(WORLD_MIN_X) - mx(SEA_MIN_X), h);
  }
  if (ground) ctx.drawImage(ground, mx(WORLD_MIN_X), my(0), w, h);
  if (north && top < 0) ctx.drawImage(north, x, my(NORTH_TOP), w, my(0) - my(NORTH_TOP));

  ctx.strokeStyle = 'rgba(255, 250, 235, 0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx(camX) + 0.5, my(camY) + 0.5, Math.round(viewW * scale), Math.round(viewH * scale));

  for (const npc of npcs) dot(npc.x, npc.y, 3, '#FFE082');
  for (const m of monsters) {
    if (!m.boss) dot(m.x, m.y, 2, m.hp / m.maxHp <= 0.42 ? '#FF8DB0' : '#E8503F');
  }
  for (const m of monsters) {
    if (m.boss) {
      dot(m.x, m.y, 6, '#2A170C');
      dot(m.x, m.y, 4, BOSS_COLORS[m.bossId ?? 'forest']);
    }
  }
  if (goal) {
    // On the rim, pointing outward, while it is off the map
    const gx = Math.max(x + 7, Math.min(x + w - 7, mx(goal.x)));
    const gy = Math.max(y + 7, Math.min(y + h - 7, my(goal.y)));
    const off = Math.abs(gx - mx(goal.x)) + Math.abs(gy - my(goal.y)) > 2;
    const a = Math.atan2(my(goal.y) - gy, mx(goal.x) - gx);
    const [dx, dy] = off ? [Math.round(Math.cos(a)), Math.round(Math.sin(a))] : [0, 0];
    for (const [size, color] of [[9, '#2A170C'], [5, '#FFD166']] as const) {
      ctx.fillStyle = color;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-size / 2, -size / 2, size, size);
      ctx.restore();
      if (off) ctx.fillRect(gx + dx * 6 - (size >> 2), gy + dy * 6 - (size >> 2), size >> 1, size >> 1);
    }
  }
  dot(px, py, 6, '#2A170C');
  dot(px, py, 4, '#FFFFFF');
  ctx.restore();
}
