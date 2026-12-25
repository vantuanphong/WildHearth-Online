import { BarCaster } from './groundCover';
import { getZoneLabel } from './i18n';
import { SignWay, drawSignpost, getSignWidth } from './signpost';
import { drawFenceSegmentH, drawFenceSegmentV } from './sprites';
import { LanguageCode, ZoneId } from './types';
import { VILLAGE_FENCES_H, VILLAGE_FENCES_V } from './village';

/** Fences and signposts. They stand up from the ground, so snow settles on them instead of burying them. */
export const FENCES_H: Array<[x1: number, x2: number, y: number]> = [
  [148, 224, 194], [514, 594, 194],
  [238, 336, 576], [408, 520, 576], [238, 336, 798], [408, 520, 798],
  ...VILLAGE_FENCES_H,
];
export const FENCES_V: Array<[x: number, y1: number, y2: number]> = [
  [238, 576, 798], [656, 152, 294], [656, 412, 876],
  ...VILLAGE_FENCES_V,
];

export const SIGNS: Array<{ x: number; y: number; way: SignWay; zone: ZoneId }> = [
  { x: -10, y: 318, way: 'left', zone: 'beach' },
  { x: 630, y: 312, way: 'right', zone: 'forest' },
  { x: 426, y: 524, way: 'down', zone: 'farm' },
  { x: 462, y: 62, way: 'up', zone: 'meadow' },
  { x: 590, y: -1530, way: 'up', zone: 'pinewood' },
  { x: 1180, y: -3570, way: 'up', zone: 'falls' },
  { x: 1286, y: -4650, way: 'up', zone: 'foothill' },
  { x: 696, y: -7690, way: 'up', zone: 'peak' },
  { x: 282, y: 850, way: 'down', zone: 'lakeside' },
  { x: 712, y: 1100, way: 'right', zone: 'forest' },
  { x: 1424, y: 312, way: 'right', zone: 'cavern' },
  { x: 1348, y: 845, way: 'down', zone: 'frost_cavern' },
];

const SNOW = '#EDF4FA';
const POST_GAP_H = 36;
const POST_GAP_V = 46;

/** Snow lying along a flat edge, a little uneven. */
export function drawSnowLine(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, amount: number) {
  if (amount <= 0.03) return;
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * amount;
  ctx.fillStyle = SNOW;
  ctx.fillRect(x, y - 2, w, 4);
  for (let at = 4; at < w - 8; at += 18) ctx.fillRect(x + at, y - 4, 8, 2);
  ctx.globalAlpha = alpha;
}

/** Shadows of the fences and signposts. */
export function getStructureCasters(isVisible: (x: number, y: number) => boolean, language: LanguageCode): BarCaster[] {
  const list: BarCaster[] = [];
  for (const [x1, x2, y] of FENCES_H) {
    if (!isVisible((x1 + x2) / 2, y) && !isVisible(x1, y) && !isVisible(x2, y)) continue;
    const bars: BarCaster['bars'] = [[0, x2 - x1, 5, 9], [0, x2 - x1, 14, 18]];
    for (let x = x1; x <= x2; x += POST_GAP_H) bars.push([x - x1 - 4, 8, 0, 25]);
    list.push({ x: x1, y: y + 7, bars });
  }
  for (const [x, y1, y2] of FENCES_V) {
    for (let y = y1; y <= y2; y += POST_GAP_V) if (isVisible(x, y)) list.push({ x, y: y + 7, bars: [[-4, 8, 0, 22]] });
  }
  for (const sign of SIGNS) {
    if (!isVisible(sign.x, sign.y)) continue;
    const w = getSignWidth(getZoneLabel(sign.zone, language), sign.way);
    list.push({ x: sign.x, y: sign.y + 22, bars: [[-5, 10, 0, 54], [-w / 2, w, 20, 44]] });
  }
  return list;
}

export interface Standing {
  /** Where it meets the ground, for drawing in depth order. */
  y: number;
  draw: () => void;
}

export function getStructures(
  ctx: CanvasRenderingContext2D,
  view: { x: number; y: number; w: number; h: number },
  language: LanguageCode,
  snow: number
): Standing[] {
  const list: Standing[] = [];
  const seen = (x1: number, x2: number, y1: number, y2: number) =>
    x2 > view.x - 20 && x1 < view.x + view.w + 20 && y2 > view.y - 30 && y1 < view.y + view.h + 40;

  for (const [x1, x2, y] of FENCES_H) {
    if (!seen(x1, x2, y, y)) continue;
    list.push({
      y: y + 4,
      draw: () => {
        drawFenceSegmentH(ctx, x1, x2, y, POST_GAP_H);
        drawSnowLine(ctx, x1, y - 12, x2 - x1, snow);
        for (let x = x1; x <= x2; x += POST_GAP_H) drawSnowLine(ctx, x - 5, y - 18, 10, snow);
      },
    });
  }
  for (const [x, y1, y2] of FENCES_V) {
    // One piece per post, so you can stand in front of one and behind the next
    for (let y = y1; y < y2; y += POST_GAP_V) {
      const end = Math.min(y2, y + POST_GAP_V);
      if (!seen(x, x, y, end)) continue;
      list.push({
        y: y + 4,
        draw: () => {
          drawFenceSegmentV(ctx, x, y, end, POST_GAP_V);
          if (snow > 0.03) {
            const alpha = ctx.globalAlpha;
            ctx.globalAlpha = alpha * snow;
            ctx.fillStyle = SNOW;
            ctx.fillRect(x - 2, y + 10, 2, Math.max(0, end - y - 22));
            ctx.globalAlpha = alpha;
          }
          drawSnowLine(ctx, x - 5, y - 12, 10, snow);
          if (end === y2) drawSnowLine(ctx, x - 5, end - 12, 10, snow);
        },
      });
    }
  }
  for (const sign of SIGNS) {
    if (!seen(sign.x - 80, sign.x + 80, sign.y, sign.y)) continue;
    list.push({
      y: sign.y + 22,
      draw: () => {
        const name = getZoneLabel(sign.zone, language);
        const w = getSignWidth(name, sign.way);
        drawSignpost(ctx, sign.x, sign.y, name, sign.way);
        // Not on the slope of the point
        drawSnowLine(ctx, sign.x - w / 2 + (sign.way === 'left' ? 14 : 2), sign.y - 23, w - (sign.way === 'left' || sign.way === 'right' ? 16 : 4), snow);
      },
    });
  }
  return list;
}
