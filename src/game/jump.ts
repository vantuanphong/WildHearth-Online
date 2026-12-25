import { LoadedSpriteKey } from './assetLoader';
import { Dive, HANG, RISE as GET_UP, getRoll, stepDive } from './bell';

/** A leap: a quick dip, up and over, and down on one hand. */
export interface Jump {
  phase: 'crouch' | 'air' | 'land';
  t: number;
  /** Height above the ground, and how fast it changes. */
  z: number;
  vz: number;
  /** Speed at the start of this arc. */
  rise: number;
  /** Turns head over heels; standing jumps go straight up. */
  flip: boolean;
  /** Set for a spring off a fence rail: that hop always goes on forwards. */
  push: { x: number; y: number } | null;
  /** Wedged between two of them, it gives up after a few. */
  vaults: number;
  /** Has already kicked off the air once. */
  twice: boolean;
  /** The ground it started from. */
  from: { x: number; y: number };
  /** Once it has turned into the Falling Bell. */
  dive?: Dive;
}

export const JUMP_COST = 12;
const CROUCH = 0.05;
const GRAVITY = 1500;
const RISE = 420;
const KICK = 400;
const VAULT = 215;
/** High enough for blows along the ground to pass underneath. */
export const CLEAR = 10;

export const startJump = (x: number, y: number, flip: boolean): Jump => ({ phase: 'crouch', t: 0, z: 0, vz: 0, rise: RISE, flip, push: null, vaults: 0, twice: false, from: { x, y } });

/** Off the edge of a roof without jumping. */
export const startFall = (x: number, y: number, z: number): Jump => ({ ...startJump(x, y, false), phase: 'air', z });

/** A second push, off nothing but air. */
export function kickOff(j: Jump, flip: boolean) {
  Object.assign(j, { t: 0, vz: KICK, rise: KICK, flip, push: null, twice: true });
}

/** Moves it on by a frame and says what just happened. The floor is what lies below: the ground or a roof. */
export function stepJump(j: Jump, dt: number, moving: boolean, floor = 0): 'off' | 'down' | 'done' | null {
  j.t += dt;
  if (j.phase === 'crouch') {
    if (j.t < CROUCH) return null;
    j.phase = 'air';
    j.vz = j.rise;
    return 'off';
  }
  if (j.phase === 'land') return j.t > (j.dive ? GET_UP : moving ? 0.09 : 0.2) ? 'done' : null;
  if (j.dive) Object.assign(j, stepDive(j.dive, j.z, j.vz, dt));
  else {
    j.z += j.vz * dt - (GRAVITY * dt * dt) / 2;
    j.vz -= GRAVITY * dt;
  }
  if (j.z > floor || j.vz > 0) return null;
  j.z = floor;
  return 'down';
}

export function touchDown(j: Jump) {
  j.phase = 'land';
  j.t = 0;
  j.push = null;
}

/** A foot on the rail, and off again. */
export function vault(j: Jump, angle: number) {
  j.rise = VAULT;
  j.vz = VAULT;
  j.flip = false;
  j.vaults += 1;
  j.push = { x: Math.cos(angle), y: Math.sin(angle) };
}

export interface JumpPose {
  sprite: LoadedSpriteKey;
  /** Turned about the middle of the body. */
  turn: number;
  wide: number;
  tall: number;
  /** The tucked body is shorter: lifts it so that its middle stays on the arc. */
  lift: number;
  /** Where the weapon trails, from between the feet, and the way it points. */
  hand: [x: number, y: number, angle: number];
}

const smooth = (p: number) => p * p * (3 - 2 * p);

export function getJumpPose(j: Jump): JumpPose {
  if (j.phase === 'crouch') return { sprite: 'heroLand', turn: 0, wide: 1.04, tall: 0.94, lift: 0, hand: [-12, -16, 2.9] };
  if (j.phase === 'land' && j.dive) {
    // Pressed flat by the blow, then slowly up
    const give = Math.max(0, 1 - j.t / 0.18);
    const up = Math.max(0, (j.t - 0.24) / (GET_UP - 0.24));
    return { sprite: 'heroLand', turn: 0, wide: 1 + give * 0.2 - up * 0.03, tall: 1 - give * 0.24 + up * 0.1, lift: 0, hand: [-13, -18, 3.5] };
  }
  if (j.phase === 'land') {
    const give = Math.max(0, 1 - j.t / 0.09);
    return { sprite: 'heroLand', turn: 0, wide: 1 + give * 0.1, tall: 1 - give * 0.12, lift: 0, hand: [-13, -18, 3.5] };
  }
  if (j.dive) {
    const p = getRoll(j.dive);
    if (p < 1) return { sprite: 'heroTuck', turn: smooth(p) * Math.PI * 2, wide: 1, tall: 1, lift: 5, hand: [-10, -20, 3.1] };
    // Stretches out, then is drawn long by the fall
    const open = Math.min(1, (j.dive.t - HANG) / 0.05);
    return { sprite: 'heroStomp', turn: 0, wide: 1.04 - Math.max(0, open) * 0.1, tall: 0.94 + Math.max(0, open) * 0.14, lift: 0, hand: [18, -52, -0.5] };
  }
  const p = Math.max(0, Math.min(1, (j.rise - j.vz) / (2 * j.rise)));
  if (!j.flip) {
    return p < 0.55
      ? { sprite: 'heroUp', turn: -0.2, wide: 0.97, tall: 1.05, lift: 0, hand: [-13, -22, 2.7] }
      : { sprite: 'heroFall', turn: 0, wide: 1, tall: 1.02, lift: 0, hand: [-17, -30, 3.7] };
  }
  if (p < 0.2) return { sprite: 'heroUp', turn: p * 0.6, wide: 0.96, tall: 1.06, lift: 0, hand: [-13, -22, 2.7] };
  if (p < 0.76) return { sprite: 'heroTuck', turn: 0.12 + smooth((p - 0.2) / 0.56) * (Math.PI * 2 - 0.12), wide: 1, tall: 1, lift: 5, hand: [-10, -20, 3.1] };
  return { sprite: 'heroFall', turn: 0, wide: 0.98, tall: 1.04, lift: 0, hand: [-17, -30, 3.7] };
}
