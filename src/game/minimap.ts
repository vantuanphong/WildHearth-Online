import { WORLD_HEIGHT, WORLD_MIN_X, WORLD_WIDTH } from './data';
import { ActiveMonster } from './types';

export interface MinimapParams {
  rect: { x: number; y: number; w: number; h: number };
  ground: HTMLCanvasElement | null;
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
};

export function drawWorldMinimap(ctx: CanvasRenderingContext2D, params: MinimapParams): void {
  const { rect, ground, px, py, camX, camY, viewW, viewH, monsters, npcs } = params;
  const { x, y, w, h } = rect;
  const scale = w / (WORLD_WIDTH - WORLD_MIN_X);
  const mx = (wx: number) => Math.round(x + (wx - WORLD_MIN_X) * scale);
  const my = (wy: number) => Math.round(y + wy * scale);
  const dot = (wx: number, wy: number, size: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(mx(wx) - (size >> 1), my(wy) - (size >> 1), size, size);
  };

  ctx.save();
  ctx.fillStyle = '#2A170C';
  ctx.fillRect(x - 5, y - 5, w + 10, h + 10);
  ctx.fillStyle = '#A8713F';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = '#2A170C';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);

  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  if (ground) ctx.drawImage(ground, x, y, w, h);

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
