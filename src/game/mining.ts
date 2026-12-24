import { getLoadedSprite } from './assetLoader';
import { hash2 } from './noise';
import { ORES, OreRock } from './trades';
import { OreId } from './types';

/** Digging at one rock: first the few steps to its side, then blow after blow until it breaks. */
export interface Dig {
  rock: OreRock;
  /** Which side the hero stands on: 1 swings to the right. */
  side: 1 | -1;
  walk: number;
  /** Seconds into this blow. */
  t: number;
  struck: boolean;
  hp: number;
}

export const BLOW = 0.6;
/** The moment in a blow when the pick meets the rock. */
export const IMPACT = 0.4;
/** How far from the middle of the rock one stands to reach it. */
export const STAND = 38;

const mix = (a: number, b: number, k: number) => a + (b - a) * Math.max(0, Math.min(1, k));
const easeOut = (k: number) => 1 - (1 - k) ** 3;

/** The body and the pick at a moment of the blow, facing right. Angles in radians, 0 is a handle straight up. */
export function getDigPose(t: number): { handX: number; handY: number; angle: number; lean: number; squash: number; striking: boolean; lunge: boolean } {
  const REST = { handX: 9, handY: -17, angle: 0.5, lean: 0 };
  const HIGH = { handX: 1, handY: -33, angle: -1.05, lean: -0.13 };
  const DOWN = { handX: 13, handY: -22, angle: 1.42, lean: 0.12 };
  const between = (a: typeof REST, b: typeof REST, k: number) => ({
    handX: mix(a.handX, b.handX, k), handY: mix(a.handY, b.handY, k), angle: mix(a.angle, b.angle, k), lean: mix(a.lean, b.lean, k),
  });
  // Up slowly over the shoulder, a breath at the top, down fast, a kick back off the stone
  if (t < 0.25) return { ...between(REST, HIGH, easeOut(t / 0.25)), squash: 0, striking: false, lunge: false };
  if (t < 0.32) return { ...HIGH, squash: 0.03, striking: false, lunge: false };
  if (t < IMPACT) return { ...between(HIGH, DOWN, ((t - 0.32) / (IMPACT - 0.32)) ** 2), squash: 0, striking: true, lunge: true };
  if (t < 0.5) {
    const kick = Math.sin(((t - IMPACT) / (0.5 - IMPACT)) * Math.PI);
    return { ...DOWN, angle: DOWN.angle - kick * 0.24, squash: kick * 0.07, striking: false, lunge: true };
  }
  return { ...between(DOWN, REST, easeOut((t - 0.5) / (BLOW - 0.5))), squash: 0, striking: false, lunge: false };
}

/** The pick in the hero's hands. The context stands at the hero's feet, already mirrored for facing left. */
export function drawPick(ctx: CanvasRenderingContext2D, t: number) {
  const pose = getDigPose(t);
  const pick = getLoadedSprite('pickaxe');
  if (pose.striking) {
    // One pale sweep behind the head of the pick
    const from = getDigPose(Math.max(0.32, t - 0.035)).angle;
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#FFF3CC';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(pose.handX, pose.handY, 25, from - Math.PI / 2, pose.angle - Math.PI / 2);
    ctx.stroke();
    ctx.restore();
  }
  if (!pick) return;
  ctx.save();
  ctx.translate(pose.handX, pose.handY);
  ctx.rotate(pose.angle);
  // Held a little above the end of the handle
  ctx.drawImage(pick, -15, -28, 30, 34);
  ctx.restore();
}

const SPRITE = { copper: 'oreCopper', iron: 'oreIron', crystal: 'oreCrystal' } as const;
const stumps = new Map<OreId, HTMLCanvasElement>();
const WIDE = 46;

/** What is left of a rock: its foot, broken off unevenly. */
function getStump(ore: OreId, sprite: HTMLImageElement | HTMLCanvasElement): HTMLCanvasElement {
  const known = stumps.get(ore);
  if (known) return known;
  const canvas = document.createElement('canvas');
  canvas.width = sprite.width;
  canvas.height = sprite.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(sprite, 0, 0);
  const cell = Math.max(1, Math.round(sprite.width / 26));
  // One broken line across, in blocks a few cells wide, over the lowest third
  const cols = Math.ceil(sprite.width / cell);
  const rows = Math.ceil(sprite.height / cell);
  const cutAt = (c: number) => Math.round(rows * 0.66 + (hash2(Math.floor(c / 4), 5) - 0.5) * rows * 0.14);
  for (let c = 0; c < cols; c += 1) {
    const top = cutAt(c);
    ctx.clearRect(c * cell, 0, cell, top * cell);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = '#2A2024';
    ctx.fillRect(c * cell, top * cell, cell, cell);
    ctx.fillStyle = 'rgba(255, 240, 220, 0.22)';
    ctx.fillRect(c * cell, (top + 1) * cell, cell, cell * 2);
    ctx.globalCompositeOperation = 'source-over';
  }
  stumps.set(ore, canvas);
  return canvas;
}

/** `shake` runs from 1 to 0 after a blow, `worn` from 0 to 1 as it gives way. */
export function drawOreRock(ctx: CanvasRenderingContext2D, rock: OreRock, mined: boolean, shake: number, worn: number, elapsed: number) {
  const sprite = getLoadedSprite(SPRITE[rock.ore]);
  if (!sprite) return;
  const h = Math.round((sprite.height / sprite.width) * WIDE);
  ctx.fillStyle = 'rgba(20, 26, 20, 0.3)';
  ctx.beginPath();
  ctx.ellipse(rock.x, rock.y + 5, WIDE * 0.5, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  const dx = Math.round(Math.sin(shake * 22) * shake * 3);
  const left = rock.x - WIDE / 2 + dx;
  const top = rock.y + 10 - h;
  if (mined) {
    ctx.drawImage(getStump(rock.ore, sprite), left, top, WIDE, h);
    return;
  }
  ctx.drawImage(sprite, left, top, WIDE, h);
  // Cracks run further with every blow
  ctx.fillStyle = 'rgba(30, 20, 24, 0.85)';
  for (let i = 0; i < Math.round(worn * 3); i += 1) {
    let x = rock.x + dx + (i - 1) * 9;
    let y = top + h * 0.3;
    for (let k = 0; k < 7; k += 1) {
      ctx.fillRect(Math.round(x), Math.round(y), 2, 3);
      x += (hash2(i * 9 + k, rock.x) - 0.5) * 6;
      y += 3;
    }
  }
  // A glint now and then, so ore can be told from plain stone
  const beat = (elapsed * 0.45 + hash2(rock.x, rock.y)) % 1;
  if (beat < 0.13) {
    const r = Math.sin((beat / 0.13) * Math.PI) * 5;
    const gx = Math.round(rock.x + (hash2(rock.y, 3) - 0.5) * 20);
    const gy = Math.round(top + h * 0.42);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(gx - Math.round(r), gy, Math.round(r) * 2 + 1, 1);
    ctx.fillRect(gx, gy - Math.round(r), 1, Math.round(r) * 2 + 1);
    ctx.fillStyle = ORES[rock.ore].color;
    ctx.fillRect(gx - 1, gy - 1, 3, 3);
  }
}

/** Ore on its way from the broken rock into the bag. */
export interface FlyingOre { ore: OreId; x: number; y: number; vx: number; wait: number; t: number }
const HOP = 0.45;
const REEL = 0.28;

/** Hops off the rock, rests a moment, then flies to the hero. True once it has arrived. */
export function moveOre(o: FlyingOre, dt: number): boolean {
  o.t += dt;
  return o.t >= HOP + o.wait + REEL;
}

export function drawFlyingOre(ctx: CanvasRenderingContext2D, o: FlyingOre, heroX: number, heroY: number) {
  const sprite = getLoadedSprite(`${SPRITE[o.ore]}Bit`);
  if (!sprite) return;
  const hop = Math.min(1, o.t / HOP);
  const gone = Math.max(0, Math.min(1, (o.t - HOP - o.wait) / REEL)) ** 2;
  const x = mix(o.x + o.vx * hop, heroX, gone);
  const y = mix(o.y - Math.sin(hop * Math.PI) * 26, heroY - 14, gone);
  const size = Math.round(18 * (1 - gone * 0.4));
  if (!gone) {
    ctx.fillStyle = 'rgba(20, 26, 20, 0.25)';
    ctx.fillRect(Math.round(o.x + o.vx * hop - 5), Math.round(o.y + 7), 10, 3);
  }
  ctx.drawImage(sprite, Math.round(x - size / 2), Math.round(y - size / 2), size, size);
}
