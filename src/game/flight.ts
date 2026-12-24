import { getLoadedSprite } from './assetLoader';
import { SUMMIT } from './mountain';

/** Standing on a sword in the air. It steps on, flies, and comes down somewhere it can stand. */
export interface Flight {
  phase: 'rise' | 'fly' | 'drop';
  t: number;
  z: number;
  vx: number;
  vy: number;
  left: boolean;
  /** Leans into the way it goes. */
  tilt: number;
  /** Where it will come down. */
  goal: { x: number; y: number } | null;
}

export const FLY_HIGH = 62;
export const TAKE_OFF_COST = 12;
/** How long the hero is still hopping up onto the blade. */
export const STEP_ON = 0.24;
/** The blade is drawn at the same scale as the hero. */
const SCALE = 58 / 88;

export const startFlight = (left: boolean): Flight => ({ phase: 'rise', t: 0, z: 0, vx: 0, vy: 0, left, tilt: 0, goal: null });

/** Where the old master stands, the sword he lends beside him, and the clouds to fly through. */
export const SAGE = { x: 1240, y: SUMMIT.y - 170 };
export const LENT_SWORD = { x: SAGE.x - 64, y: SAGE.y + 22 };
export const CLOUD_GATES: Array<[x: number, y: number]> = [
  [1000, SUMMIT.y + 60], [860, SUMMIT.y + 330], [800, SUMMIT.y + 720], [1060, SUMMIT.y + 900], [1300, SUMMIT.y + 640], [1290, SUMMIT.y + 230],
];

/** What a level is worth. Level 0 is a pupil. */
export const getFlying = (level: number) => ({ speed: 330 + level * 14, drain: level ? 10.8 - level * 0.72 : 11 });

/** Glides rather than steps: it takes a moment to gather way and to lose it. */
export function steer(f: Flight, move: { x: number; y: number }, speed: number, dt: number) {
  const k = Math.min(1, dt * (move.x || move.y ? 4.2 : 2.6));
  f.vx += (move.x * speed - f.vx) * k;
  f.vy += (move.y * speed - f.vy) * k;
  if (Math.abs(f.vx) > 24) f.left = f.vx < 0;
}

/** Height and lean. True once it has touched the ground, or the roof it is coming down on. */
export function stepFlight(f: Flight, dt: number, far: number, floor = 0): boolean {
  f.t += dt;
  const lean = Math.max(-0.2, Math.min(0.2, (f.vy / 330) * 0.17));
  f.tilt += (lean - f.tilt) * Math.min(1, dt * 7);
  if (f.phase === 'drop') {
    // Stays up until it is nearly over the spot
    const want = far > 70 ? FLY_HIGH : floor;
    f.z += Math.sign(want - f.z) * Math.min(Math.abs(want - f.z), dt * 190);
    return want === floor && f.z === want;
  }
  f.z += (FLY_HIGH - f.z) * Math.min(1, dt * 5);
  if (f.phase === 'rise' && f.t > 0.5) f.phase = 'fly';
  return false;
}

/** The sword lying flat with its middle at 0, its upper edge at 0, pointing right. */
export function drawFlyingSword(ctx: CanvasRenderingContext2D, x = 0, y = 0) {
  const sword = getLoadedSprite('flySword');
  if (!sword) return;
  const w = Math.round(sword.width * SCALE);
  const h = Math.round(sword.height * SCALE);
  ctx.drawImage(sword, Math.round(x - w / 2), Math.round(y - h * 0.36), w, h);
}

/** Left behind when the hero jumps off: it shoots away into the sky. */
export interface PartingSword { x: number; y: number; left: boolean; t: number }
export function drawPartingSword(ctx: CanvasRenderingContext2D, s: PartingSword) {
  const k = s.t * s.t;
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - s.t);
  ctx.translate(s.x + (s.left ? -1 : 1) * k * 190, s.y - 14 - k * 150);
  if (s.left) ctx.scale(-1, 1);
  ctx.rotate(-0.62 * Math.min(1, s.t * 2.5));
  drawFlyingSword(ctx);
  ctx.restore();
}

/** The master's sword, waiting a hand above the snow. */
export function drawLentSword(ctx: CanvasRenderingContext2D, elapsed: number) {
  const { x, y } = LENT_SWORD;
  const bob = Math.sin(elapsed * 2) * 2;
  ctx.fillStyle = 'rgba(20, 26, 40, 0.26)';
  ctx.beginPath();
  ctx.ellipse(x, y + 13, 34, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  drawFlyingSword(ctx, x, y - 4 + bob);
}

/** A ring of cloud in the air, with its shadow on the ground below. The next one glows. */
export function drawCloudGate(ctx: CanvasRenderingContext2D, x: number, y: number, elapsed: number, state: 'passed' | 'next' | 'later') {
  const cy = y - FLY_HIGH - 14;
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#141A30';
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = state === 'passed' ? 0.28 : state === 'next' ? 1 : 0.62;
  const puffs = 15;
  for (const [grow, dy, color] of [[3, 2, state === 'next' ? '#C98F3C' : '#7E93B4'], [0, 0, state === 'next' ? '#FFE9A8' : '#DDE8F4'], [-3, -2, '#FFFFFF']] as const) {
    ctx.fillStyle = color;
    for (let i = 0; i < puffs; i += 1) {
      const a = (i / puffs) * Math.PI * 2 + elapsed * 0.25;
      const r = Math.max(2, 7 + (i % 3) * 2 + grow);
      // Square puffs on a two pixel grid, like the rest of the drawings
      const px = Math.round((x + Math.cos(a) * 34) / 2) * 2;
      const py = Math.round((cy + Math.sin(a) * 40 + dy) / 2) * 2;
      ctx.fillRect(px - r, py - r + 2, r * 2, r * 2 - 4);
      ctx.fillRect(px - r + 2, py - r, r * 2 - 4, r * 2);
    }
  }
  ctx.restore();
}
