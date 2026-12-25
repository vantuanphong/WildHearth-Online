import { getLoadedSprite } from './assetLoader';
import { CAIRN, GATHER_STEPS, Gather, HIVES, Hive, WILD_CHESTS, getHoneyWait, getShells, hasStone } from './gather';
import { drawSnowCap } from './groundCover';
import { hash2 } from './noise';
import { BEE_TENT } from './north';
import { drawChest, getSlab, getTent } from './northScene';
import { bake, drawProp } from './scenery';
import { PlayerSave, ShellId } from './types';

interface Item { y: number; draw: () => void }
interface View {
  elapsed: number;
  snow: number;
  /** The bees are out: by day, and dry. */
  busy: boolean;
  gather: Gather | null;
  hero: { x: number; y: number };
  isVisible: (x: number, y: number) => boolean;
}

const ease = (from: number, to: number, v: number) => {
  const f = Math.max(0, Math.min(1, (v - from) / (to - from)));
  return f * f * (3 - 2 * f);
};

/** How far down the hero is, 0 to 1; null while they stay on their feet. */
export function getStoop({ what, t }: Gather): number | null {
  if (what.kind === 'hive') return null;
  const { all } = GATHER_STEPS[what.kind];
  // Down fast, up slower, and digging they rock with every handful
  const down = ease(0, 0.2, t) * (1 - ease(all - 0.24, all, t));
  return what.kind === 'buried' ? down * (0.8 + Math.abs(Math.sin((t - 0.13) * 9.2)) * 0.35) : down;
}
/** Leaning in over the open hive. */
export const getReachLean = (g: Gather | null): number => (g?.what.kind === 'hive' ? 0.17 * ease(0.1, 0.34, g.t) * (1 - ease(1.3, 1.6, g.t)) + Math.sin(g.t * 13) * 0.018 * ease(0.4, 0.6, g.t) * (1 - ease(0.9, 1, g.t)) : 0);

/** 0 shut, 1 lifted off and set aside. */
const getLid = (g: Gather | null, hive: Hive) => (g?.what === hive ? ease(0.18, 0.5, g.t) * (1 - ease(1.2, 1.42, g.t)) : 0);

let tide = { day: -1, at: -99 };
let bees = { out: 0, at: 0 };

function drawBee(ctx: CanvasRenderingContext2D, x: number, y: number, left: boolean, flap: boolean) {
  const bx = Math.round(x);
  const by = Math.round(y);
  ctx.fillStyle = '#2B1A0E';
  ctx.fillRect(bx - 2, by, 5, 3);
  ctx.fillStyle = '#F7C433';
  ctx.fillRect(bx + (left ? 1 : -2), by, 2, 3);
  ctx.fillRect(bx, by, 1, 3);
  ctx.fillStyle = 'rgba(240, 250, 255, 0.85)';
  ctx.fillRect(bx - 1, by - (flap ? 3 : 1), 3, flap ? 3 : 1);
}

function drawBees(ctx: CanvasRenderingContext2D, hive: Hive, i: number, many: number, elapsed: number, stirred: number) {
  for (let b = 0; b < many; b += 1) {
    const s = hash2(b + i * 20, 5);
    const pace = 0.7 + s * 0.8 + stirred * 1.2;
    const wide = (24 + hash2(b, i + 9) * 34) * bees.out;
    const a = elapsed * pace * (b % 2 ? 1 : -1) + s * 40;
    const x = hive.x + Math.cos(a) * wide + Math.sin(elapsed * 5.3 + s * 30) * 4 * bees.out;
    const y = hive.y - 18 + (-14 + Math.sin(a * 1.7) * 17 + Math.sin(elapsed * 7 + s * 9) * 3) * bees.out;
    drawBee(ctx, x, y, Math.sin(a) * (b % 2 ? 1 : -1) > 0, Math.floor(elapsed * 18 + b) % 2 === 0);
  }
}

function drawHive(ctx: CanvasRenderingContext2D, hive: Hive, i: number, save: PlayerSave, view: View) {
  const sprite = getLoadedSprite('beehive');
  if (!sprite) return;
  const { elapsed, gather, snow } = view;
  const [w, h] = [sprite.width, sprite.height];
  const x = Math.round(hive.x - w / 2);
  const y = hive.y + 6 - h;
  ctx.fillStyle = 'rgba(18, 26, 12, 0.3)';
  ctx.beginPath();
  ctx.ellipse(hive.x, hive.y + 3, w * 0.52, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  const lid = getLid(gather, hive);
  const roof = HIVE_LID;
  const full = getHoneyWait(save, hive.id) <= 0;
  if (lid > 0) {
    ctx.drawImage(sprite, 0, roof, w, h - roof, x, y + roof, w, h - roof);
    // Combs standing in the open box
    ctx.fillStyle = '#2B180A';
    ctx.fillRect(x + 5, y + roof - 1, w - 10, 4);
    ctx.fillStyle = full ? '#F0A92A' : '#8A5A2C';
    for (let cx = x + 7; cx < x + w - 8; cx += 4) ctx.fillRect(cx, y + roof - 1, 2, 3);
    const side = gather!.what === hive && view.hero.x < hive.x ? 1 : -1;
    ctx.save();
    ctx.translate(hive.x + side * lid * 13, y + roof - lid * 12);
    ctx.rotate(side * lid * 0.42);
    ctx.drawImage(sprite, 0, 0, w, roof, -w / 2, -roof, w, roof);
    ctx.restore();
  } else {
    ctx.drawImage(sprite, x, y);
    drawSnowCap(ctx, sprite, x, y, w, h, snow, 0.5);
  }
  if (full) {
    // So full that it runs out over the front
    const run = 4 + Math.round((Math.sin(elapsed * 0.8 + i) + 1) * 1.5);
    ctx.fillStyle = '#C97A12';
    ctx.fillRect(hive.x - 9, y + roof, 3, run + 1);
    ctx.fillRect(hive.x + 5, y + roof, 3, run - 1);
    ctx.fillStyle = '#FFC93E';
    ctx.fillRect(hive.x - 9, y + roof, 2, run);
    ctx.fillRect(hive.x + 5, y + roof, 2, run - 2);
  }
}
/** Rows of the picture that belong to the roof. */
const HIVE_LID = 17;

/** Sand heaped round whatever sticks out of it. */
function getSandHeap() {
  return bake('sand-heap', 28, 9, '#A98A5C', (x, y) => {
    const d = Math.hypot((x - 13.5) / 14, (y - 8) / (7 + hash2(x >> 1, 4) * 1.5));
    return d > 1 ? null : hash2(x, y + 60) > 0.86 ? '#C9AC78' : y < 4 ? '#F6E3B4' : '#E8CF98';
  });
}

const drawBit = (ctx: CanvasRenderingContext2D, id: ShellId, x: number, y: number) => {
  const sprite = getLoadedSprite(`bit_${id}`);
  if (sprite) ctx.drawImage(sprite, Math.round(x - sprite.width / 2), Math.round(y - sprite.height / 2));
};

/** Shells, hives, chests and the cairn: what is out there to stop for. */
export function getGatherItems(ctx: CanvasRenderingContext2D, save: PlayerSave, view: View): Item[] {
  const { elapsed, gather, hero, isVisible, snow } = view;
  const items: Item[] = [];
  if (tide.day !== save.dayCount) tide = { day: save.dayCount, at: tide.day < 0 ? -99 : elapsed };
  for (const s of getShells(save)) {
    if (!isVisible(s.x, s.y)) continue;
    items.push({
      // Flat on the sand, everything else walks over it
      y: -1,
      draw: () => {
        const roll = 1 - ease(0, 1, (elapsed - tide.at - s.index * 0.35) / 1.4);
        ctx.globalAlpha = 1 - roll;
        ctx.fillStyle = 'rgba(96, 66, 34, 0.32)';
        ctx.beginPath();
        ctx.ellipse(s.x + 1 - roll * 46, s.y + 6, 9, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        drawBit(ctx, s.id, s.x - roll * 46, s.y);
        ctx.globalAlpha = 1;
        const glint = (elapsed + s.index * 1.7) % 4.2;
        if (glint < 0.36 && roll <= 0) {
          const r = glint < 0.12 || glint > 0.24 ? 2 : 4;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(s.x + 3 - r, s.y - 5, r * 2 + 1, 1);
          ctx.fillRect(s.x + 3, s.y - 5 - r, 1, r * 2 + 1);
        }
      },
    });
  }
  // On the way from the sand, or out of the box, into the bag
  if (gather && gather.done > 0 && (gather.what.kind === 'shell' || (gather.what.kind === 'hive' && gather.done > 1))) {
    const { what, t } = gather;
    const from = GATHER_STEPS[what.kind].at[what.kind === 'hive' ? 1 : 0];
    const f = ease(from, from + 0.3, t);
    const start = what.kind === 'hive' ? what.y - 34 : what.y;
    items.push({
      y: Math.max(hero.y, what.y) + 2,
      draw: () => {
        ctx.globalAlpha = 1 - ease(from + 0.34, from + 0.46, t);
        const [x, y] = [what.x + (hero.x - what.x) * f, start + (hero.y - 42 - start) * f - Math.sin(f * Math.PI) * 8];
        if (what.kind === 'shell') drawBit(ctx, what.id, x, y);
        else {
          const jar = getLoadedSprite('bit_honey');
          if (jar) ctx.drawImage(jar, Math.round(x - jar.width / 2), Math.round(y - jar.height / 2));
        }
        ctx.globalAlpha = 1;
      },
    });
  }
  for (const c of WILD_CHESTS) {
    if (!isVisible(c.x, c.y) || save.chests?.includes(c.id)) continue;
    if (!c.buried) {
      items.push({ y: c.y, draw: () => drawChest(ctx, c.x, c.y) });
      continue;
    }
    // Each handful of sand brings a little more of it out
    const out = gather?.what.kind === 'buried' ? gather.done / 3 : 0;
    items.push({
      y: c.y,
      draw: () => {
        const show = 12 + Math.round(out * 14);
        ctx.save();
        ctx.beginPath();
        ctx.rect(c.x - 30, c.y - 60, 60, 60);
        ctx.clip();
        drawChest(ctx, c.x, c.y + 30 - show, false);
        ctx.restore();
        ctx.drawImage(getSandHeap(), c.x - 30, c.y - 11 + Math.round(out * 4), 60, 22);
      },
    });
  }
  const goal = view.busy ? 1 : 0;
  const dt = Math.max(0, Math.min(0.1, elapsed - bees.at));
  bees = { at: elapsed, out: bees.out + Math.sign(goal - bees.out) * Math.min(Math.abs(goal - bees.out), dt * 0.5) };
  HIVES.forEach((hive, i) => {
    if (!isVisible(hive.x, hive.y)) return;
    items.push({ y: hive.y, draw: () => drawHive(ctx, hive, i, save, view) });
    if (bees.out > 0.02) items.push({ y: hive.y + 12, draw: () => drawBees(ctx, hive, i, getHoneyWait(save, hive.id) > 0 ? 4 : 7, elapsed, getLid(gather, hive)) });
  });
  if (isVisible(BEE_TENT.x, BEE_TENT.y)) items.push({ y: BEE_TENT.y, draw: () => drawProp(ctx, getTent('#E3AE3C'), BEE_TENT.x, BEE_TENT.y) });
  if (isVisible(CAIRN.x, CAIRN.y)) {
    items.push({
      y: CAIRN.y,
      draw: () => {
        ctx.fillStyle = 'rgba(20, 30, 48, 0.3)';
        ctx.beginPath();
        ctx.ellipse(CAIRN.x, CAIRN.y + 5, 32, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        const own = hasStone(save) || (gather?.what === CAIRN && gather.done > 0);
        const drop = gather?.what === CAIRN ? Math.max(0, 1 - (gather.t - GATHER_STEPS.cairn.at[0]) / 0.12) * 8 : 0;
        const layers: Array<[variant: number, dx: number, up: number, k: number]> = [[1, 0, 0, 1], [0, -3, 11, 1], [2, 4, 21, 1], [2, -2, 31, 0.75], [2, 2, 38, 0.5]];
        layers.forEach(([variant, dx, up, k], i) => {
          const image = getSlab(variant);
          const [w, h] = [Math.round(image.width * k) * 2, Math.round(image.height * k) * 2];
          ctx.drawImage(image, Math.round(CAIRN.x + dx - w / 2), CAIRN.y + 8 - up - h, w, h);
          if (snow > 0.1 && i === 0) {
            ctx.fillStyle = `rgba(237, 244, 250, ${snow * 0.9})`;
            ctx.fillRect(CAIRN.x - 24, CAIRN.y + 3, 48, 3);
          }
        });
        if (own) ctx.drawImage(getPebble(), CAIRN.x - 6, Math.round(CAIRN.y - 47 - drop), 14, 10);
      },
    });
  }
  return items;
}

/** The hero's own, a river stone from down in the valley. */
const getPebble = () => bake('pebble', 5, 3, '#2A1F1B', (x, y) => ((x === 0 || x === 4) && y !== 1 ? null : y === 0 ? '#E3A06E' : x < 3 ? '#C77B4E' : '#A4603B'));
