import { LoadedSpriteKey } from './assetLoader';
import { JumpPose } from './jump';

/** Still Breath: down onto crossed legs, in, out, and up again. */
export interface Sit { phase: 'down' | 'breathe' | 'up'; t: number }

const DOWN = 0.3;
const UP = 0.16;
/** One breath, in and out. */
const BREATH = 3.4;
/** Where a curious animal stops, close enough for a rope. */
export const NEAR = 58;
/** Seconds one that came close stays calm after the hero gets up. */
export const CALM_TIME = 2.5;

export const startSit = (): Sit => ({ phase: 'down', t: 0 });

/** True once the hero is back on both feet. */
export function stepSit(s: Sit, dt: number): boolean {
  s.t += dt;
  if (s.phase === 'down' && s.t >= DOWN) Object.assign(s, { phase: 'breathe', t: 0 });
  return s.phase === 'up' && s.t >= UP;
}

export function getUp(s: Sit) {
  if (s.phase !== 'up') Object.assign(s, { phase: 'up', t: 0 });
}

/** What a level is worth. Level 0 is a pupil. */
export const getBreath = (level: number) => ({ regen: 34 + level * 5, spare: level ? 30 + level * 6 : 0, reach: 330 + level * 12 });
/** Spare breath gathers slower than stamina returns. */
export const SPARE_RATE = 14;

/** The moment a breath turns, between two frames. */
export function getTurn(before: number, after: number): 'in' | 'out' | null {
  const [a, b] = [before / BREATH, after / BREATH];
  if (before === 0 || Math.floor(b) > Math.floor(a)) return 'in';
  return a % 1 < 0.42 && b % 1 >= 0.42 ? 'out' : null;
}

/** -1 empty, 1 full; draws in quicker than it lets go. */
function getLungs(t: number): number {
  const p = (t % BREATH) / BREATH;
  return p < 0.42 ? -Math.cos((p / 0.42) * Math.PI) : Math.cos(((p - 0.42) / 0.58) * Math.PI);
}

const pose = (sprite: LoadedSpriteKey, wide: number, tall: number, hand: JumpPose['hand']): JumpPose => ({ sprite, turn: 0, wide, tall, lift: 0, hand });
/** The weapon lies on the ground behind the hero. */
const LAID: JumpPose['hand'] = [-14, -2, -1.75];

export function getSitPose(s: Sit): JumpPose {
  if (s.phase === 'up') return pose('heroLand', 0.98, 0.96 + (s.t / UP) * 0.1, [-13, -18, 3.5]);
  if (s.phase === 'breathe') {
    const air = getLungs(s.t);
    return pose('heroSit', 1 - air * 0.008, 1 + air * 0.022, LAID);
  }
  const p = s.t / DOWN;
  if (p < 0.42) return pose('heroLand', 1 + p * 0.06, 1 - p * 0.12, [-13, -18, 3.5]);
  const give = Math.sin(((p - 0.42) / 0.58) * Math.PI);
  return pose('heroSit', 1 + give * 0.06, 1 - give * 0.09, LAID);
}

/** Threads of air: drawn in along the ground, let go upwards. `foot` is the ground under the hero. */
export function drawAir(ctx: CanvasRenderingContext2D, s: Sit, x: number, foot: number) {
  if (s.phase !== 'breathe') return;
  const p = (s.t % BREATH) / BREATH;
  const inwards = p < 0.42;
  const k = inwards ? p / 0.42 : (p - 0.42) / 0.58;
  const fade = Math.min(1, Math.sin(k * Math.PI) * 1.7) * Math.min(1, s.t * 2);
  for (let i = 0; i < 6; i += 1) {
    const side = i % 2 ? 1 : -1;
    const lane = Math.floor(i / 2);
    for (let j = 0; j < 9; j += 1) {
      const q = Math.max(0, Math.min(1, k * 1.25 - j * 0.035 - lane * 0.06));
      const a = (inwards ? 1 - q : q) * 2.4;
      const far = inwards ? 52 * (1 - q) + 6 : 8 + q * 30;
      const px = x + side * far * Math.cos(a * 0.55) + Math.sin(a * 2 + lane * 2) * 4;
      const py = foot - (inwards ? 6 + q * 22 + lane * 7 : 28 + q * 34 + lane * 8) + Math.sin(a * 2.2 + lane) * 5;
      ctx.globalAlpha = Math.max(0, fade * (1 - j * 0.09));
      ctx.fillStyle = j < 2 ? '#F1FFE6' : '#A9E0B4';
      ctx.fillRect(Math.round(px / 2) * 2, Math.round(py / 2) * 2, j < 5 ? 4 : 2, j < 3 ? 4 : 2);
    }
  }
  ctx.globalAlpha = 1;
}
