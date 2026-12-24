import { WORLD_HEIGHT, WORLD_MIN_X, WORLD_WIDTH } from './data';
import { NORTH_TOP } from './north';
import { ActiveMonster } from './types';

export interface MinimapParams {
  rect: { x: number; y: number; w: number; h: number };
  ground: HTMLCanvasElement | null;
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
}

const BOSS_COLORS: Record<string, string> = {
  forest: '#FFD166',
  cavern: '#FF4769',
  frost: '#6CD4FF',
  night_alpha: '#C084FC',
  summit: '#FFE27A',
};

export function drawWorldMinimap(ctx: CanvasRenderingContext2D, params: MinimapParams): void {
  const { rect, ground, north, px, py, camX, camY, viewW, viewH, monsters, npcs } = params;
  const { x, y, w, h } = rect;
  const scale = w / (WORLD_WIDTH - WORLD_MIN_X);
  const mx = (wx: number) => Math.round(x + (wx - WORLD_MIN_X) * scale);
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
  if (ground) ctx.drawImage(ground, x, my(0), w, h);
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
  dot(px, py, 6, '#2A170C');
  dot(px, py, 4, '#FFFFFF');
  ctx.restore();
}
