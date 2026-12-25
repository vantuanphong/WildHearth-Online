import { getLoadedSprite } from './assetLoader';
import { BUSHES, TREES } from './constants';
import { isOnSite } from './tower';
import { getFarmPlotPosition } from './data';
import { BarCaster } from './groundCover';
import { SCENERY } from './scenery';
import { drawFenceSegmentH, drawFenceSegmentV } from './sprites';
import { Standing, drawSnowLine } from './structures';
import { PlayerSave, WoodId, YardId, YardPiece } from './types';

type Text = [en: string, vi: string];
/** What Otto makes for people to set down where they like. */
export const YARD: Record<YardId, { name: Text; one: Text; about: Text; makes: number; gold: number; wood: Partial<Record<WoodId, number>> }> = {
  fence: { name: ['Fence posts', 'Cọc rào'], one: ['a fence post', 'cọc rào'], about: ['Four posts. Set side by side they join up; leave one out for a gate.', 'Một bó bốn cọc. Cắm liền nhau là tự nối thành rào, chừa một chỗ làm cổng.'], makes: 4, gold: 20, wood: { pine: 2 } },
  bench: { name: ['Bench', 'Ghế gỗ'], one: ['the bench', 'ghế gỗ'], about: ['Maple, room for two.', 'Gỗ phong, hai người ngồi vừa.'], makes: 1, gold: 60, wood: { maple: 4 } },
  lamp: { name: ['Lamp post', 'Cột đèn'], one: ['the lamp post', 'cột đèn'], about: ['Lights up by itself at dusk, out in the woods too.', 'Trời tối là tự sáng, cắm giữa rừng cũng được.'], makes: 1, gold: 90, wood: { birch: 3 } },
};
export const YARD_IDS = Object.keys(YARD) as YardId[];
export const YARD_ROOM = 120;
const CELL = 32;

export const countYard = (save: PlayerSave, id: YardId): number => save.yardStock?.[id] ?? 0;
export function readYardStock(raw: unknown): Record<YardId, number> {
  const from = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const n = (id: YardId) => (Number.isFinite(from[id]) ? Math.max(0, Math.floor(from[id] as number)) : 0);
  return { fence: n('fence'), bench: n('bench'), lamp: n('lamp') };
}
export function readYard(raw: unknown): YardPiece[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((p) => p && YARD_IDS.includes(p.id) && Number.isFinite(p.x) && Number.isFinite(p.y))
    .slice(0, YARD_ROOM)
    .map(({ id, x, y }) => ({ id, x: Math.round(x), y: Math.round(y) }));
}
export const addYard = (save: PlayerSave, id: YardId, n: number) => ({ ...readYardStock(save.yardStock), [id]: countYard(save, id) + n });

/** The place in front of someone, on the grid. Fence posts keep a wider one, so they always meet. */
export function snapPiece(id: YardId, x: number, y: number, facing: number): YardPiece {
  const step = id === 'fence' ? CELL : CELL / 2;
  return { id, x: Math.round((x + Math.cos(facing) * 42) / step) * step, y: Math.round((y + 10 + Math.sin(facing) * 38) / step) * step };
}

const WIDE: Record<YardId, number> = { fence: 14, bench: 30, lamp: 12 };
/** Too close to something set down earlier, a tree's roots, a bush or a plot. */
export function isTaken(save: PlayerSave, piece: YardPiece): boolean {
  const near = (x: number, y: number, w: number, h: number) => Math.abs(x - piece.x) < w && Math.abs(y - piece.y) < h;
  if ((save.yard ?? []).some((p) => near(p.x, p.y, WIDE[p.id] + WIDE[piece.id], 20))) return true;
  if (isOnSite(piece.x, piece.y)) return true;
  if (TREES.some((t) => near(t.x, t.y, 20 + WIDE[piece.id], 26))) return true;
  if (BUSHES.some(([x, y]) => near(x, y, 14 + WIDE[piece.id], 22)) || SCENERY.some((s) => near(s.x, s.y, 14 + WIDE[piece.id], 20))) return true;
  for (let i = 0; i < 12; i += 1) {
    const plot = getFarmPlotPosition(i);
    if (near(plot.x, plot.y, 20 + WIDE[piece.id], 34)) return true;
  }
  return false;
}

type Rect = [x1: number, y1: number, x2: number, y2: number];
interface Laid { from: YardPiece[] | undefined; solid: Rect[]; right: Set<YardPiece>; down: Set<YardPiece> }
let laid: Laid = { from: undefined, solid: [], right: new Set(), down: new Set() };
/** Which posts are joined, and what one bumps into. Worked out again only when something was moved. */
function lay(yard: YardPiece[] | undefined): Laid {
  if (laid.from === yard) return laid;
  const posts = new Set((yard ?? []).filter((p) => p.id === 'fence').map((p) => `${p.x},${p.y}`));
  laid = { from: yard, solid: [], right: new Set(), down: new Set() };
  for (const p of yard ?? []) {
    if (p.id === 'bench') laid.solid.push([p.x - 28, p.y - 4, p.x + 28, p.y + 8]);
    else laid.solid.push([p.x - 5, p.y - 5, p.x + 5, p.y + 6]);
    if (p.id !== 'fence') continue;
    if (posts.has(`${p.x + CELL},${p.y}`)) {
      laid.right.add(p);
      laid.solid.push([p.x, p.y - 5, p.x + CELL, p.y + 6]);
    }
    if (posts.has(`${p.x},${p.y + CELL}`)) {
      laid.down.add(p);
      laid.solid.push([p.x - 5, p.y, p.x + 5, p.y + CELL]);
    }
  }
  return laid;
}
export const getYardSolids = (save: PlayerSave): Rect[] => lay(save.yard).solid;

const LAMP_H = 64;
function drawPiece(ctx: CanvasRenderingContext2D, p: YardPiece, snow: number, halo: ((x: number, y: number) => void) | null) {
  if (p.id === 'fence') {
    drawFenceSegmentH(ctx, p.x, p.x, p.y);
    drawSnowLine(ctx, p.x - 5, p.y - 18, 10, snow);
    return;
  }
  const sprite = getLoadedSprite(p.id === 'bench' ? 'bench' : 'lanternPost');
  if (!sprite) return;
  const w = p.id === 'bench' ? 64 : Math.round((sprite.width / sprite.height) * LAMP_H);
  const h = p.id === 'bench' ? Math.round((sprite.height / sprite.width) * w) : LAMP_H;
  const left = Math.round(p.x - w * (p.id === 'bench' ? 0.5 : 0.42));
  ctx.fillStyle = 'rgba(24, 18, 10, 0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 7, p.id === 'bench' ? 29 : 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(sprite, left, p.y + 8 - h, w, h);
  if (p.id === 'lamp') halo?.(p.x + w * 0.22, p.y - LAMP_H * 0.48);
}

/** Everything set down, piece by piece, for drawing in depth order. */
export function getYardStanding(ctx: CanvasRenderingContext2D, save: PlayerSave, isVisible: (x: number, y: number) => boolean, snow: number, halo: (x: number, y: number) => void): Standing[] {
  const { right, down } = lay(save.yard);
  return (save.yard ?? []).filter((p) => isVisible(p.x, p.y)).map((p) => ({
    y: p.y + 4,
    draw: () => {
      if (down.has(p)) drawFenceSegmentV(ctx, p.x, p.y, p.y + CELL, CELL);
      if (right.has(p)) {
        drawFenceSegmentH(ctx, p.x, p.x + CELL, p.y, CELL);
        drawSnowLine(ctx, p.x, p.y - 12, CELL, snow);
      }
      drawPiece(ctx, p, snow, halo);
    },
  }));
}

export function getYardBars(save: PlayerSave, isVisible: (x: number, y: number) => boolean): BarCaster[] {
  const { right } = lay(save.yard);
  return (save.yard ?? []).filter((p) => p.id === 'fence' && isVisible(p.x, p.y)).map((p) => ({
    x: p.x, y: p.y + 7, bars: [[-4, 8, 0, 25], ...(right.has(p) ? [[0, CELL, 5, 9], [0, CELL, 14, 18]] : [])] as BarCaster['bars'],
  }));
}

/** Where it would go: the piece itself, see-through, on a marked patch of ground. */
export function drawGhost(ctx: CanvasRenderingContext2D, piece: YardPiece, fits: boolean, time: number) {
  const w = WIDE[piece.id] + 2;
  ctx.save();
  ctx.fillStyle = fits ? 'rgba(214, 240, 150, 0.42)' : 'rgba(226, 84, 62, 0.45)';
  ctx.fillRect(piece.x - w, piece.y - 8, w * 2, 18);
  ctx.fillStyle = fits ? '#F3FFD0' : '#FFC2B0';
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const cx = piece.x + sx * w;
    const cy = piece.y + 1 + sy * 9;
    ctx.fillRect(sx < 0 ? cx : cx - 6, cy - 1, 6, 2);
    ctx.fillRect(sx < 0 ? cx : cx - 2, sy < 0 ? cy : cy - 6, 2, 6);
  }
  ctx.globalAlpha = 0.62 + Math.sin(time * 5) * 0.1;
  ctx.translate(0, fits ? Math.round(Math.sin(time * 5) * 1.5) - 3 : 0);
  drawPiece(ctx, piece, 0, null);
  ctx.restore();
}
