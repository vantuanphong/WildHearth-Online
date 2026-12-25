import type { CardActionId, ComboCard } from './types';

/** One blow of a heavy weapon: up onto the shoulders, a breath, down into the ground, and out again. */
export interface Blow {
  t: number;
  /** Faster with a speed bonus. */
  rate: number;
  card: ComboCard;
  slot: number;
  rhythm: number;
  /** Which card of the combo to go back to if nothing comes of it. */
  cursor: number | null;
  /** Follows the target until the blade starts to fall. */
  angle: number;
  aim: { x: number; y: number };
  struck: boolean;
  /** Came down in water. */
  wet: boolean;
  /** Block was pressed while the blade was stuck. */
  block: boolean;
  /** How the blade was held when it began. */
  from: BladePose;
}

/** Cards that come down with the blade. The others are quick and work as with any sword. */
export const BLOW_CARDS: ReadonlySet<CardActionId> = new Set<CardActionId>(['sweep', 'thrust', 'launch', 'meteor_slam', 'ember_nova']);

/** How fast a monster is thrown off, by weight. Bosses stand where they stand. */
export function getFling(m: { boss?: boolean; species: string; size: number }): number {
  if (m.boss) return 0;
  const bySize = [560, 450, 110, 40][m.size] ?? 450;
  return m.species === 'golem' ? Math.min(60, bySize) : bySize;
}

export interface BladePose {
  /** Of the hand: ahead of the feet, and above them. */
  ahead: number;
  up: number;
  /** Of the blade: 0 lies out in front, a right angle stands upright, more hangs over the back. */
  tilt: number;
}

export interface BlowPose extends BladePose {
  sprite: 'hero' | 'heroStomp' | 'heroAttack' | 'heroLand';
  lean: number;
  squash: number;
  /** Shaking, in pixels. */
  jolt: number;
}

/** In the air the blade waits here until the feet are nearly down. */
export const HOLD = 0.36;
export const DROP = 0.41;
export const TOUCH = 0.5;
/** The blade is stuck until now, and so is the hero. */
export const FREE = 0.66;
/** Pulled out far enough to go again. */
export const READY = 0.92;
export const BLOW_END = 1.08;

export const SHOULDER: BladePose = { ahead: 8, up: 16, tilt: 1.95 };
const LOW: BladePose = { ahead: 9, up: 13, tilt: 2.3 };
const OVER: BladePose = { ahead: -5, up: 58, tilt: 2.95 };
const HUNG: BladePose = { ahead: -6, up: 58, tilt: 3.2 };
/** Streaming behind in a dash, over the back in a jump, planted like a wall to block. */
export const TRAILING: BladePose = { ahead: -4, up: 27, tilt: 2.8 };
export const ON_BACK: BladePose = { ahead: 3, up: 22, tilt: 2.4 };
export const WALL: BladePose = { ahead: 17, up: 9, tilt: 1.52 };
/** Held out flat to turn with. */
export const FLAT: BladePose = { ahead: 14, up: 24, tilt: 0.06 };
const FRONT: BladePose = { ahead: 26, up: 34, tilt: 0.95 };
const DOWN: BladePose = { ahead: 21, up: 13, tilt: -0.2 };
const LOOSE: BladePose = { ahead: 11, up: 17, tilt: 0.02 };

const mix = (a: number, b: number, k: number) => a + (b - a) * Math.max(0, Math.min(1, k));
const blend = (a: BladePose, b: BladePose, k: number): BladePose => ({ ahead: mix(a.ahead, b.ahead, k), up: mix(a.up, b.up, k), tilt: mix(a.tilt, b.tilt, k) });
const easeOut = (k: number) => 1 - (1 - Math.min(1, k)) ** 3;
const easeBoth = (k: number) => k * k * (3 - 2 * k);

export function getBlowPose(t: number, from: BladePose): BlowPose {
  if (t < 0.1) {
    // Knees first: both hands close round the grip
    const k = t / 0.1;
    return { ...blend(from, LOW, easeOut(k)), sprite: 'hero', lean: 0.07 * k, squash: 0.09 * k, jolt: 0 };
  }
  if (t < 0.3) {
    // Heaved up over the head with the back
    const k = easeOut((t - 0.1) / 0.2);
    return { ...blend(LOW, OVER, k), sprite: t < 0.15 ? 'hero' : 'heroStomp', lean: mix(0.07, -0.1, k), squash: mix(0.09, -0.03, k), jolt: 0 };
  }
  if (t < DROP) {
    // The weight hangs behind and pulls
    const k = (t - 0.3) / (DROP - 0.3);
    return { ...blend(OVER, HUNG, k), sprite: 'heroStomp', lean: mix(-0.1, -0.16, k), squash: -0.03, jolt: 0.6 };
  }
  if (t < TOUCH) {
    const k = ((t - DROP) / (TOUCH - DROP)) ** 1.6;
    const pose = k < 0.55 ? blend(HUNG, FRONT, k / 0.55) : blend(FRONT, DOWN, (k - 0.55) / 0.45);
    return { ...pose, sprite: k < 0.25 ? 'heroStomp' : 'heroAttack', lean: mix(-0.12, 0.16, k), squash: 0, jolt: 0 };
  }
  if (t < FREE) {
    // In the ground: a jolt runs back up the arms
    const k = (t - TOUCH) / (FREE - TOUCH);
    return { ...DOWN, tilt: DOWN.tilt + Math.sin(k * 26) * 0.05 * (1 - k), sprite: 'heroLand', lean: 0, squash: 0.1 * (1 - k) ** 2, jolt: 2.2 * (1 - k) };
  }
  if (t < 0.82) {
    // Two tugs, leaning away
    const k = (t - FREE) / (0.82 - FREE);
    const tug = Math.abs(Math.sin(k * Math.PI * 1.5));
    return { ...blend(DOWN, LOOSE, k), ahead: mix(DOWN.ahead, LOOSE.ahead, k) - tug * 2, sprite: k < 0.45 ? 'heroLand' : 'hero', lean: -0.1 * tug, squash: 0.04 * tug, jolt: 0 };
  }
  // Out, and back up on the shoulder
  const k = easeBoth(Math.min(1, (t - 0.82) / (BLOW_END - 0.82)));
  return { ...blend(LOOSE, SHOULDER, k), sprite: 'hero', lean: -0.05 * (1 - k), squash: 0, jolt: 0 };
}

/** From the end of the wait until the blade is loose there is no taking it back. */
export const isCommitted = (b: Blow | null): boolean => Boolean(b && b.t > HOLD && b.t < FREE);

/** How fast the feet go, against walking. */
export const getBlowWalk = (t: number): number => (t < 0.1 ? 0.7 : t < DROP ? 0.5 : t < FREE ? 0 : t < READY ? 0.4 : 0.9);

/** Where grip and point of the blade are on the screen, from the feet. The ground is seen aslant. No side means it turns all the way round. */
export function getBladeLine(pose: BladePose, angle: number, length: number, side: 1 | -1 | 0): { x: number; y: number; dx: number; dy: number } {
  // Seen from the side the body never turns fully away, so neither does the blade
  const across = side ? side * Math.max(0.3, Math.abs(Math.cos(angle))) : Math.cos(angle);
  const along = Math.sin(angle) * 0.75;
  return {
    x: pose.ahead * (side ? side * Math.max(0.6, Math.abs(Math.cos(angle))) : Math.cos(angle)),
    y: -pose.up + pose.ahead * along * 0.5,
    dx: Math.cos(pose.tilt) * across * length,
    dy: (Math.cos(pose.tilt) * along - Math.sin(pose.tilt)) * length,
  };
}
