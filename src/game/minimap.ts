import { TOWN_NPCS, WORLD_HEIGHT, WORLD_MIN_X, WORLD_WIDTH } from './data';
import { getZoneLabel } from './i18n';
import { ActiveMonster, LanguageCode } from './types';

export interface MinimapParams {
  vw: number;
  px: number;
  py: number;
  camX: number;
  camY: number;
  camZoom: number;
  canvasWidth: number;
  canvasHeight: number;
  monsters: ActiveMonster[];
  language?: LanguageCode;
}

export function drawWorldMinimap(ctx: CanvasRenderingContext2D, params: MinimapParams): void {
  const { vw, px, py, camX, camY, camZoom, canvasWidth, canvasHeight, monsters, language = 'en' } = params;
  const mw = 164;
  const mh = 104;
  const x = vw - mw - 16;
  const y = vw < 980 ? 114 : 66;
  const totalW = WORLD_WIDTH - WORLD_MIN_X;
  const sx = mw / totalW;
  const sy = mh / WORLD_HEIGHT;
  const mx = (wx: number) => x + (wx - WORLD_MIN_X) * sx;

  ctx.save();
  // Carved honey-oak wood outer frame
  ctx.fillStyle = '#2A170C';
  ctx.fillRect(x - 5, y - 5, mw + 10, mh + 10);
  ctx.fillStyle = '#985E33';
  ctx.fillRect(x - 3, y - 3, mw + 6, mh + 6);
  ctx.fillStyle = '#E5B44C';
  ctx.fillRect(x - 2, y - 2, mw + 4, mh + 4);

  // Meadow, Forest, Ember Cavern & Frost Cavern zones
  ctx.fillStyle = '#6BA858';
  ctx.fillRect(x, y, mw, mh);
  // Sunset Beach sand & Western Ocean
  ctx.fillStyle = '#E8CA88';
  ctx.fillRect(x, y, (55 - WORLD_MIN_X) * sx, mh);
  ctx.fillStyle = '#1B7EA6';
  ctx.fillRect(x, y, (-190 - WORLD_MIN_X) * sx, mh);
  ctx.fillStyle = '#12567E';
  ctx.fillRect(x, y, (-320 - WORLD_MIN_X) * sx, mh);

  ctx.fillStyle = '#427A40';
  ctx.fillRect(mx(660), y, 900 * sx, 920 * sy);
  ctx.fillStyle = '#2B2230';
  ctx.fillRect(mx(1560), y, (WORLD_WIDTH - 1560) * sx, 875 * sy);
  // Frost Cavern (Southeast)
  ctx.fillStyle = '#1B3048';
  ctx.fillRect(mx(1120), y + 865 * sy, (WORLD_WIDTH - 1120) * sx, (WORLD_HEIGHT - 865) * sy);
  // Cavern lava accent line
  ctx.fillStyle = '#FF6B4A';
  ctx.fillRect(mx(1835), y + 440 * sy, 140 * sx, 2);
  // Frost underground spring pool
  ctx.fillStyle = '#5CE1C9';
  ctx.beginPath();
  ctx.ellipse(mx(1320), y + 1070 * sy, 96 * sx, 62 * sy, 0, 0, Math.PI * 2);
  ctx.fill();

  // Town cobble square
  ctx.fillStyle = '#D6C8AF';
  ctx.fillRect(mx(150), y + 200 * sy, 440 * sx, 280 * sy);
  // Farm plot area
  ctx.fillStyle = '#8F633B';
  ctx.fillRect(mx(240), y + 585 * sy, 265 * sx, 200 * sy);
  // Forest Pond
  ctx.fillStyle = '#53A8D8';
  ctx.beginPath();
  ctx.ellipse(mx(810), y + 560 * sy, 82 * sx, 54 * sy, 0, 0, Math.PI * 2);
  ctx.fill();
  // Roads & Beach Pier
  ctx.fillStyle = '#CAA26E';
  ctx.fillRect(mx(-148), y + 328 * sy, 304 * sx, 52 * sy);
  ctx.fillRect(mx(590), y + 328 * sy, 975 * sx, 44 * sy);
  ctx.fillRect(mx(344), y + 480 * sy, 56 * sx, 118 * sy);
  ctx.fillStyle = '#9C6335';
  ctx.fillRect(mx(-295), y + 336 * sy, 160 * sx, 40 * sy);
  ctx.fillStyle = '#9BC2D8';
  ctx.fillRect(mx(1330), y + 815 * sy, 46 * sx, 100 * sy);

  // NPC dots
  for (const npc of TOWN_NPCS) {
    ctx.fillStyle = '#FFE082';
    ctx.fillRect(mx(npc.x) - 2, y + npc.y * sy - 2, 4, 4);
  }

  // Monsters & distinct Boss / Night Mini-Boss markers
  for (const m of monsters) {
    if (m.boss) {
      ctx.fillStyle =
        m.bossId === 'cavern'
          ? '#FF4769'
          : m.bossId === 'frost'
            ? '#6CD4FF'
            : m.bossId === 'night_alpha'
              ? '#C084FC'
              : '#FFD166';
      ctx.fillRect(mx(m.x) - 3, y + m.y * sy - 3, 6, 6);
      continue;
    }
    const catchable = m.hp / m.maxHp <= 0.42;
    ctx.fillStyle = catchable ? '#FF5C8D' : m.elite ? '#FFA94D' : '#E05A47';
    const r = catchable ? 3 : 2;
    ctx.fillRect(mx(m.x) - r / 2, y + m.y * sy - r / 2, r, r);
  }

  // Hero marker
  const hx = mx(px);
  const hy = y + py * sy;
  ctx.fillStyle = '#24160E';
  ctx.fillRect(hx - 4, hy - 4, 8, 8);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(hx - 3, hy - 3, 6, 6);
  ctx.fillStyle = '#48C97E';
  ctx.fillRect(hx - 2, hy - 2, 4, 4);

  // Viewport camera outline
  const vRectX = mx(Math.max(WORLD_MIN_X, camX));
  const vRectY = y + Math.max(0, camY) * sy;
  const vRectW = Math.min(mw, (canvasWidth / camZoom) * sx);
  const vRectH = Math.min(mh, (canvasHeight / camZoom) * sy);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 1;
  ctx.strokeRect(vRectX, vRectY, vRectW, vRectH);

  // Subtle minimap caption
  ctx.fillStyle = '#FFF3CE';
  ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(language === 'vi' ? 'Bản đồ' : 'Map', x + 4, y + mh - 4);
  ctx.textAlign = 'right';
  const curZone =
    px < 85
      ? 'beach'
      : px >= 1120 && py >= 865
        ? 'frost_cavern'
        : px >= 1560
          ? 'cavern'
          : px >= 660
            ? 'forest'
            : py >= 520
              ? 'farm'
              : 'town';
  ctx.fillStyle = '#DDE8FF';
  ctx.fillText(getZoneLabel(curZone, language), x + mw - 4, y + mh - 4);
  ctx.restore();
}
