import { getLoadedSprite } from './assetLoader';
import { getDigPose } from './mining';
import { TreeStage, WoodTree } from './wood';
import { WoodId } from './types';

/** Cutting one tree: a few steps to its side, then blow after blow. */
export interface Chop { tree: WoodTree; side: 1 | -1; walk: number; t: number; struck: boolean; helped: boolean; hp: number }

export const CHOP = 0.78;
/** The moment the axe bites. */
export const BITE = 0.4;
/** A golem punches while the hero pulls the axe out. */
export const PUNCH = 0.62;
/** How far from the middle of the trunk one stands. */
export const CHOP_STAND = 30;

const mix = (a: number, b: number, k: number) => a + (b - a) * Math.max(0, Math.min(1, k));
const easeOut = (k: number) => 1 - (1 - k) ** 3;

/** The body and the axe at a moment of the blow, facing right. 0 is a handle straight up. */
export function getChopPose(t: number): ReturnType<typeof getDigPose> {
  const REST = { handX: 8, handY: -17, angle: 0.35, lean: 0 };
  const BACK = { handX: -7, handY: -25, angle: -1.35, lean: -0.15 };
  const IN = { handX: 5, handY: -14, angle: 1.05, lean: 0.13 };
  const between = (a: typeof REST, b: typeof REST, k: number) => ({
    handX: mix(a.handX, b.handX, k), handY: mix(a.handY, b.handY, k), angle: mix(a.angle, b.angle, k), lean: mix(a.lean, b.lean, k),
  });
  // Drawn back round the shoulder, held, swung slantwise into the trunk
  if (t < 0.24) return { ...between(REST, BACK, easeOut(t / 0.24)), squash: 0, striking: false, lunge: false };
  if (t < 0.31) return { ...BACK, squash: 0.03, striking: false, lunge: false };
  if (t < BITE) return { ...between(BACK, IN, ((t - 0.31) / (BITE - 0.31)) ** 2), squash: 0, striking: true, lunge: true };
  // It sticks: a jolt, then a pull with the whole body until it comes free
  if (t < 0.5) return { ...IN, handX: IN.handX + Math.sin((t - BITE) * 90) * (0.5 - t) * 14, squash: Math.sin(((t - BITE) / 0.1) * Math.PI) * 0.05, striking: false, lunge: true };
  if (t < 0.6) return { ...IN, handX: IN.handX - ((t - 0.5) / 0.1) * 2, lean: mix(IN.lean, -0.09, (t - 0.5) / 0.1), squash: 0.03, striking: false, lunge: false };
  return { ...between({ ...IN, handX: IN.handX - 5, lean: -0.09 }, REST, easeOut((t - 0.6) / (CHOP - 0.6))), squash: 0, striking: false, lunge: false };
}

/** The axe in the hero's hands. The context stands at the hero's feet, already mirrored for facing left. */
export function drawAxe(ctx: CanvasRenderingContext2D, t: number) {
  const pose = getChopPose(t);
  const axe = getLoadedSprite('axe');
  if (pose.striking) {
    const from = getChopPose(Math.max(0.31, t - 0.03)).angle;
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#FFF3CC';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(pose.handX, pose.handY, 25, from - Math.PI / 2, pose.angle - Math.PI / 2);
    ctx.stroke();
    ctx.restore();
  }
  if (!axe) return;
  const h = 36;
  const w = Math.round((axe.width / axe.height) * h);
  ctx.save();
  ctx.translate(pose.handX, pose.handY);
  ctx.rotate(pose.angle);
  ctx.drawImage(axe, Math.round(-w * 0.46), -29, w, h);
  ctx.restore();
}

/** A tree on its way down, away from whoever cut it. */
export interface Falling { tree: WoodTree; dir: 1 | -1; t: number; landed: boolean }
const CREAK = 0.5;
const DROP = 0.75;
const SETTLE = 0.3;
const LIE = 0.55;
export const DOWN_AT = CREAK + DROP;
export const FALL_TIME = CREAK + DROP + SETTLE + LIE;

/** How far over it leans, 0 upright to 1 flat. */
export function getFall(t: number): number {
  if (t < CREAK) return 0.045 * (t / CREAK) ** 2 + Math.sin(t * 46) * 0.004 * (t / CREAK);
  const p = (t - CREAK) / DROP;
  if (p < 1) return 0.045 + 0.955 * p ** 2.6;
  const s = (t - DOWN_AT) / SETTLE;
  return s < 1 ? 1 - Math.sin(s * Math.PI) * 0.055 : 1;
}

export function drawFalling(ctx: CanvasRenderingContext2D, f: Falling, sprite: HTMLCanvasElement, height: number) {
  const { x, y } = f.tree;
  const fall = getFall(f.t);
  const w = Math.round((sprite.width / sprite.height) * height);
  // Its shadow stretches out to where it is going to lie
  ctx.fillStyle = `rgba(18, 12, 8, ${0.12 + fall * 0.2})`;
  ctx.beginPath();
  ctx.ellipse(x + f.dir * height * 0.46 * fall, y + 12, 18 + height * 0.44 * fall, 7 + fall * 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  const gone = Math.max(0, (f.t - (FALL_TIME - 0.22)) / 0.22);
  ctx.globalAlpha = 1 - gone;
  // Turns on the cut, a little above the ground, and drops onto it
  ctx.translate(Math.round(x + f.dir * 5 * fall), Math.round(y + 2 + fall * 4));
  ctx.rotate(f.dir * fall * Math.PI * 0.5);
  // Seen from above, a crown lying down is flatter than it was wide
  ctx.scale(1 - fall * 0.3, 1);
  ctx.drawImage(sprite, 0, 0, sprite.width, sprite.height * 0.955, Math.round(-w / 2), Math.round(-height * 0.955) + 2, w, Math.round(height * 0.955));
  ctx.restore();
}

const SAPLING = { pine: 'saplingPine', maple: 'saplingMaple', birch: 'saplingLeaf', oak: 'saplingLeaf' } as const;

/** What stands there until the tree is back. `pop` runs from 1 to 0 after a change. */
export function drawYoung(ctx: CanvasRenderingContext2D, tree: WoodTree, stage: Exclude<TreeStage, 0>, full: HTMLCanvasElement | null, height: number, sway: number, pop: number) {
  const { x, y, wood } = tree;
  const sprite = stage === 1 ? getLoadedSprite(wood === 'birch' ? 'stumpBirch' : 'stumpWood') : stage === 2 ? getLoadedSprite(SAPLING[wood]) : full;
  if (!sprite) return;
  const h = stage === 1 ? 28 : stage === 2 ? 36 : Math.round(height * 0.56);
  const w = Math.round((sprite.width / sprite.height) * h);
  ctx.fillStyle = 'rgba(18, 12, 8, 0.32)';
  ctx.beginPath();
  ctx.ellipse(x, y + 10, stage === 1 ? 20 : stage === 2 ? 11 : 13, stage === 1 ? 7 : 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + 12));
  const bounce = Math.sin(pop * Math.PI * 2) * pop * 0.28;
  ctx.transform(1 + bounce, 0, stage === 1 ? 0 : sway, 1 - bounce, 0, 0);
  ctx.drawImage(sprite, Math.round(-w / 2), -h, w, h);
  ctx.restore();
}

/** Marks of the axe in the trunk, deeper with every blow. */
export function drawNotch(ctx: CanvasRenderingContext2D, x: number, y: number, side: 1 | -1, worn: number) {
  const deep = Math.round(3 + worn * 8);
  // Cut on the side the hero stands
  const edge = x - side * 8;
  const left = side > 0 ? edge : edge - deep;
  ctx.fillStyle = '#2A170C';
  ctx.fillRect(Math.round(left), y - 7, deep, 6);
  ctx.fillStyle = '#F0D49A';
  ctx.fillRect(Math.round(left), y - 5, Math.max(1, deep - 2), 2);
}

/** Wood and seeds on their way to the hero. */
export interface FlyingWood { kind: WoodId; seed: boolean; /** Goes onto the goat's back. */ goat?: boolean; x: number; y: number; vx: number; wait: number; t: number }
const HOP = 0.45;
const REEL = 0.28;
export const moveWood = (o: FlyingWood, dt: number): boolean => (o.t += dt) >= HOP + o.wait + REEL;

export function drawFlyingWood(ctx: CanvasRenderingContext2D, o: FlyingWood, heroX: number, heroY: number) {
  const sprite = getLoadedSprite(`${o.seed ? 'seedBit' : 'woodBit'}_${o.kind}`);
  if (!sprite) return;
  const hop = Math.min(1, o.t / HOP);
  const gone = Math.max(0, Math.min(1, (o.t - HOP - o.wait) / REEL)) ** 2;
  const x = mix(o.x + o.vx * hop, heroX, gone);
  const y = mix(o.y - Math.sin(hop * Math.PI) * 26, heroY - 14, gone);
  const size = Math.round((o.seed ? 16 : 24) * (1 - gone * 0.4));
  if (!gone) {
    ctx.fillStyle = 'rgba(20, 26, 20, 0.25)';
    ctx.fillRect(Math.round(o.x + o.vx * hop - 6), Math.round(o.y + 8), 12, 3);
  }
  ctx.drawImage(sprite, Math.round(x - size / 2), Math.round(y - size / 2), size, size);
}
