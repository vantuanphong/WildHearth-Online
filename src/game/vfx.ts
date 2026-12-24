import { clearFrame, composite, createFrame, createFx } from '../vendor/pixelfx/core/index.js';
import * as swordSlash from '../vendor/pixelfx/fx/melee/sword-slash.js';
import * as thrust from '../vendor/pixelfx/fx/melee/thrust.js';
import * as spinSlash from '../vendor/pixelfx/fx/melee/spin-slash.js';
import * as groundSlam from '../vendor/pixelfx/fx/impacts/ground-slam.js';
import * as hitSpark from '../vendor/pixelfx/fx/impacts/hit-spark.js';
import * as critHit from '../vendor/pixelfx/fx/impacts/crit-hit.js';
import * as parry from '../vendor/pixelfx/fx/impacts/parry.js';
import * as earthSpike from '../vendor/pixelfx/fx/nature/earth-spike.js';
import * as rootSnare from '../vendor/pixelfx/fx/nature/root-snare.js';
import * as healAoe from '../vendor/pixelfx/fx/holy/heal-aoe.js';
import * as meteor from '../vendor/pixelfx/fx/fire/meteor.js';
import * as fireRing from '../vendor/pixelfx/fx/fire/fire-ring.js';
import * as manaBurst from '../vendor/pixelfx/fx/arcane/mana-burst.js';
import * as stunned from '../vendor/pixelfx/fx/status/stunned.js';

/** Seconds between casting a ground slam and the blow landing. */
export const SLAM_IMPACT_DELAY = 0.18;

const BAKE_FPS = 24;
const FADE_OUT = 0.16;

interface VfxDef {
  mod: unknown;
  options?: Record<string, unknown>;
  /** Pixels baked around the effect's origin: left, top, right, bottom. */
  box: [number, number, number, number];
  /** The point of the effect that sits on the position it is played at. */
  pivot: [number, number];
  /** The part of the effect to play, in its own seconds, and how fast. */
  from: number;
  to: number;
  rate: number;
  /** Seconds before the effect starts; or, with `hitAt`, how long it runs at normal speed up to that moment. */
  lead?: number;
  hitAt?: number;
  /** World radius the effect is drawn at when played at scale 1. */
  radius?: number;
  /** Turns to face the aim direction. */
  aimed?: boolean;
  /** Takes the skill's colour instead of its own. */
  tinted?: boolean;
  light?: number;
}

const EARTH = '#5b4632';

const DEFS = {
  arc: {
    mod: swordSlash, options: { radius: 60 }, box: [-76, -96, 92, 40], pivot: [6, -26],
    from: 0, to: 0.46, rate: 1.15, radius: 62, aimed: true, tinted: true, light: 0.7,
  },
  thrust: {
    mod: thrust, options: { reach: 88 }, box: [-34, -62, 150, 14], pivot: [0, -24],
    from: 0, to: 0.4, rate: 1, radius: 88, aimed: true, light: 0.7,
  },
  spin: {
    mod: spinSlash, options: { radius: 74 }, box: [-120, -84, 120, 40], pivot: [0, -18],
    from: 0.02, to: 0.62, rate: 1.15, radius: 76, light: 0.7,
  },
  launch: {
    mod: earthSpike, options: { height: 58 }, box: [-84, -100, 84, 18], pivot: [0, 0],
    from: 0.3, to: 2.5, rate: 2.8, light: 0.8,
  },
  quake: {
    mod: groundSlam, options: { stone: EARTH, reach: 92 }, box: [-120, -110, 120, 44], pivot: [0, 0],
    from: 0, to: 1.2, rate: 1.7, lead: SLAM_IMPACT_DELAY, radius: 92, light: 0.55,
  },
  meteor: {
    mod: meteor, options: { stone: EARTH }, box: [-130, -170, 90, 24], pivot: [0, 0],
    from: 0.44, to: 2, rate: 1.6, lead: SLAM_IMPACT_DELAY, hitAt: 0.62, radius: 88, light: 0.55,
  },
  nova: {
    mod: fireRing, options: { reach: 92 }, box: [-112, -70, 112, 40], pivot: [0, 0],
    from: 0.24, to: 1.9, rate: 2.2, radius: 92, light: 0.7,
  },
  vine: {
    mod: rootSnare, box: [-58, -58, 58, 16], pivot: [0, 0],
    from: 0.1, to: 2.4, rate: 2.7, radius: 76, light: 0.8,
  },
  spirit: {
    mod: manaBurst, box: [-90, -118, 90, 22], pivot: [0, -48],
    from: 0.18, to: 1.3, rate: 1.9, radius: 62, tinted: true, light: 0.6,
  },
  heal: {
    mod: healAoe, options: { reach: 72 }, box: [-90, -84, 90, 34], pivot: [0, 0],
    from: 0.16, to: 1.7, rate: 1.9, radius: 70, light: 0.7,
  },
  healSmall: {
    mod: healAoe, options: { reach: 34 }, box: [-50, -76, 50, 20], pivot: [0, 0],
    from: 0.16, to: 1.7, rate: 1.9, radius: 34, light: 0.6,
  },
  parry: {
    mod: parry, box: [-80, -90, 80, 16], pivot: [0, -30],
    from: 0, to: 0.6, rate: 1.3, light: 0.6,
  },
  hit: {
    mod: hitSpark, options: { aim: 0 }, box: [-30, -56, 80, 14], pivot: [0, -20],
    from: 0, to: 0.36, rate: 1.2, aimed: true, light: 0.6,
  },
  crit: {
    mod: critHit, options: { aim: 0 }, box: [-70, -90, 110, 20], pivot: [0, -26],
    from: 0, to: 0.5, rate: 1.2, aimed: true, light: 0.45,
  },
  stun: {
    mod: stunned, box: [-28, -56, 28, -20], pivot: [0, -38],
    from: 0, to: 2, rate: 1, light: 0.5,
  },
} satisfies Record<string, VfxDef>;

export type VfxKind = keyof typeof DEFS;

const defOf = (kind: VfxKind): VfxDef => DEFS[kind];

export const isVfxKind = (kind: string): kind is VfxKind => kind in DEFS;

/** How long the effect stays on screen, in seconds. */
export function vfxDuration(kind: VfxKind): number {
  const d = defOf(kind);
  return (d.lead ?? 0) + (d.to - (d.hitAt ?? d.from)) / d.rate;
}

const toHex = (c: number[]) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

/** A dark-to-white ramp built around one colour. */
function rampOf(hex: string): string[] {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const toward = (target: number, k: number) => toHex(rgb.map((v) => v + (target - v) * k));
  return [toward(0, 0.68), toward(0, 0.42), toward(0, 0.16), toHex(rgb), toward(255, 0.45), toward(255, 0.8), '#ffffff'];
}

interface Strip {
  canvas: HTMLCanvasElement;
  frames: number;
  w: number;
  h: number;
  /** Bakes one more frame; false once the strip is complete. */
  step: () => boolean;
}

const strips = new Map<string, Strip>();

/** Runs the simulation once and keeps every frame, so playing an effect is a single drawImage. */
function getStrip(kind: VfxKind, color: string): Strip {
  const def = defOf(kind);
  const key = def.tinted ? `${kind}${color}` : kind;
  const existing = strips.get(key);
  if (existing) return existing;

  const [left, top, right, bottom] = def.box;
  const w = right - left;
  const h = bottom - top;
  const frames = Math.max(1, Math.round((def.to - def.from) * BAKE_FPS));
  const canvas = document.createElement('canvas');
  canvas.width = w * frames;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(w, h);
  const frame = createFrame(w, h);
  const fx = createFx(def.mod as Parameters<typeof createFx>[0], {
    ...def.options,
    ...(def.tinted ? { palette: rampOf(color) } : {}),
    x: -left,
    y: -top,
    light: def.light ?? 1,
  });
  if (def.from > 0) fx.update(def.from);
  let done = 0;
  const step = () => {
    if (done >= frames) return false;
    fx.update(1 / BAKE_FPS);
    clearFrame(frame);
    fx.draw(frame, undefined);
    composite(frame, image.data);
    ctx.putImageData(image, done * w, 0);
    done += 1;
    return true;
  };
  const strip = { canvas, frames, w, h, step };
  strips.set(key, strip);
  return strip;
}

/** Bakes the given effects in slices of a few milliseconds, so the game never stutters for it. */
export function prewarmVfx(wanted: Array<[VfxKind, string]>): () => void {
  const queue = [...wanted];
  let timer = 0;
  const work = () => {
    const until = performance.now() + 4;
    while (queue.length > 0 && performance.now() < until) {
      if (!getStrip(queue[0][0], queue[0][1]).step()) queue.shift();
    }
    if (queue.length > 0) timer = window.setTimeout(work, 16);
  };
  timer = window.setTimeout(work, 100);
  return () => window.clearTimeout(timer);
}

export function drawVfx(
  ctx: CanvasRenderingContext2D,
  kind: VfxKind,
  play: { age: number; x: number; y: number; angle?: number; radius?: number; color?: string; loop?: boolean }
): void {
  const def = defOf(kind);
  const lead = def.lead ?? 0;
  const { age } = play;
  let time: number;
  if (def.hitAt !== undefined) {
    time = age < lead ? def.hitAt - lead + age : def.hitAt + (age - lead) * def.rate;
  } else {
    if (age < lead) return;
    time = def.from + (age - lead) * def.rate;
  }
  const strip = getStrip(kind, play.color ?? '#ffffff');
  while (strip.step());
  let index = Math.floor((time - def.from) * BAKE_FPS);
  if (play.loop) index %= strip.frames;
  if (index < 0 || index >= strip.frames) return;

  const [left, top] = def.box;
  const scale = def.radius && play.radius ? play.radius / def.radius : 1;
  const remaining = vfxDuration(kind) - age;
  ctx.save();
  if (!play.loop && remaining < FADE_OUT) ctx.globalAlpha *= Math.max(0, remaining / FADE_OUT);
  ctx.translate(Math.round(play.x), Math.round(play.y));
  if (def.aimed && play.angle !== undefined) {
    // Mirror when aiming left, so the effect is never upside down
    const flip = Math.cos(play.angle) < 0;
    if (flip) ctx.scale(-1, 1);
    ctx.rotate(flip ? Math.PI - play.angle : play.angle);
  }
  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    strip.canvas,
    index * strip.w, 0, strip.w, strip.h,
    left - def.pivot[0], top - def.pivot[1], strip.w, strip.h
  );
  ctx.restore();
}
