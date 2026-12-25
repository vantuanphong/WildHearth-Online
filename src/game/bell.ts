import { hash2 } from './noise';
import { bake, step } from './scenery';
import { OreId, PlayerSave } from './types';

/** The Falling Bell: hang in the air, ball up, drop, and ring the ground. */
export interface Dive {
  t: number;
  /** Where the hang starts and the height it holds. */
  from: number;
  top: number;
}

export const BELL_COST = 14;
export const BELL_REST = 1.4;
/** The hang: long enough for one turn head over heels. */
export const HANG = 0.26;
/** The part of the hang spent rolled up. */
const ROLL = 0.2;
/** Down on one hand before getting up; for the first part of it the hero is stuck to the spot. */
export const RISE = 0.36;
export const STUCK = 0.16;

export const startDive = (z: number, floor: number): Dive => ({ t: 0, from: z, top: Math.max(z, floor + 40) + 10 });

/** Height of a dive after a frame, and how fast it falls. */
export function stepDive(d: Dive, z: number, vz: number, dt: number): { z: number; vz: number } {
  d.t += dt;
  if (d.t < HANG) return { z: d.from + (d.top - d.from) * Math.sin(Math.min(1, d.t / ROLL) * (Math.PI / 2)), vz: -260 };
  const speed = Math.max(-1150, vz - 4600 * dt);
  return { z: z + speed * dt, vz: speed };
}

/** 0..1 through the roll, then 1 for the drop. */
export const getRoll = (d: Dive): number => Math.min(1, d.t / ROLL);

/** What a level is worth. Level 0 is a pupil. */
export const getBell = (level: number) => ({ reach: 84 + level * 5, stun: 1.2 + level * 0.09, power: 1.15 + level * 0.07 });

/** Chalk rings on the lane through the gate, for practice. */
export const CHALK: Array<[x: number, y: number]> = [[574, 1176], [690, 1138], [748, 1140]];
export const CHALK_REACH = 34;

/** Thin ground over something someone once buried. Each opens once; kept with the chests in the save. */
export interface Crack { id: string; x: number; y: number; gold: number; ore: OreId; count: number }
export const CRACKS: Crack[] = [
  { id: 'crack_gate', x: 1040, y: 1004, gold: 60, ore: 'copper', count: 3 },
  { id: 'crack_wood', x: 1324, y: 424, gold: 80, ore: 'iron', count: 2 },
  { id: 'crack_field', x: 420, y: -1164, gold: 100, ore: 'iron', count: 3 },
  { id: 'crack_pine', x: 704, y: -3028, gold: 120, ore: 'crystal', count: 2 },
];
export const isOpen = (save: PlayerSave, crack: Crack): boolean => Boolean(save.chests?.includes(crack.id));

/** Ground that has been rung, still trembling. */
export interface Ring { x: number; y: number; t: number; reach: number }
const RING_TIME = 0.62;
const HUM = 0.24;
export const moveRing = (r: Ring, dt: number): boolean => (r.t += dt) < RING_TIME;

function getBellImage(): HTMLCanvasElement {
  const [w, h] = [44, 46];
  return bake('falling-bell', w, h, '#3A1F0C', (x, y) => {
    const d = x - (w - 1) / 2;
    if (y < 7) {
      const r = Math.hypot(d, y - 4);
      return r < 4.4 && r > 1.6 ? (d < 0 ? '#E9B94A' : '#A8702A') : null;
    }
    const f = (y - 7) / (h - 8);
    const half = f < 0.16 ? 8 + (f / 0.16) ** 0.55 * 6 : 14 + (f - 0.16) * 3.4 + Math.max(0, f - 0.74) ** 1.3 * 26;
    if (Math.abs(d) > Math.min(half, w / 2)) return null;
    if (y === 17 || y === 18 || y === 34) return d < half * 0.3 ? '#8A561F' : '#5E3714';
    if (y > h - 4) return d < 0 ? '#FFE9A0' : '#C08A34';
    const light = 0.74 - (d / half) * 0.42 - Math.abs(d / half + 0.42) * 0.3;
    // Bosses round the waist, as on a temple bell
    if (y > 19 && y < 26 && (x + 1) % 7 < 3 && y % 4 < 3) return light > 0.5 ? '#FFE9A0' : '#B27A2C';
    return step(['#7A4A1B', '#A8702A', '#D29A3A', '#F0C559', '#FFE9A0'], light);
  });
}

/** Sound given a shape, over the hero as it drops and for a moment after. `foot` is its rim. */
export function drawBell(ctx: CanvasRenderingContext2D, x: number, foot: number, alpha: number, sway = 0) {
  const image = getBellImage();
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(Math.round(x), Math.round(foot));
  ctx.rotate(sway);
  ctx.drawImage(image, -image.width, -image.height * 2, image.width * 2, image.height * 2);
  ctx.restore();
}

/** The bell still standing where it struck, fading as it hums. */
export function drawHum(ctx: CanvasRenderingContext2D, r: Ring) {
  if (r.t > HUM) return;
  drawBell(ctx, r.x, r.y + 18, 0.5 * (1 - r.t / HUM), Math.sin(r.t * 70) * 0.05 * (1 - r.t / HUM));
}

/** Two waves of square sparks along the ground, one after the other. */
export function drawRing(ctx: CanvasRenderingContext2D, r: Ring) {
  for (const [late, color, size] of [[0, '#FFE9A0', 4], [0.13, '#E0A63C', 3]] as const) {
    const p = (r.t - late) / (RING_TIME - late);
    if (p <= 0 || p >= 1) continue;
    const far = r.reach * (1 - (1 - p) ** 2.4);
    ctx.globalAlpha = (1 - p) * 0.85;
    ctx.fillStyle = color;
    const n = 44;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      const wide = size + (hash2(i, 5) > 0.6 ? 4 : 0);
      ctx.fillRect(Math.round((r.x + Math.cos(a) * far) / 2) * 2 - wide / 2, Math.round((r.y + 12 + Math.sin(a) * far * 0.56) / 2) * 2 - 1, wide, size - 1);
    }
  }
  ctx.globalAlpha = 1;
}

export function drawChalk(ctx: CanvasRenderingContext2D, x: number, y: number, struck: boolean) {
  ctx.fillStyle = struck ? '#A9E07A' : '#FFF6E0';
  ctx.globalAlpha = struck ? 0.55 : 0.85;
  for (const r of [24, 9]) {
    const n = r * 2;
    for (let i = 0; i < n; i += 1) {
      // Worn in places, like chalk on earth
      if (hash2(i + r, x) < 0.16) continue;
      const a = (i / n) * Math.PI * 2;
      ctx.fillRect(Math.round((x + Math.cos(a) * r) / 2) * 2, Math.round((y + 12 + Math.sin(a) * r * 0.56) / 2) * 2, 3, 2);
    }
  }
  ctx.globalAlpha = 1;
}

const ARMS = 7;
/** A star of cracks; once broken, a shallow hole with the slabs pushed out. */
export function drawCrack(ctx: CanvasRenderingContext2D, { x, y }: Crack, open: boolean) {
  const seed = Math.round(x);
  if (open) {
    const oval = (rx: number, ry: number, dy: number, color: string) => {
      ctx.fillStyle = color;
      for (let row = -ry; row <= ry; row += 2) {
        const half = Math.round((rx * Math.sqrt(Math.max(0, 1 - (row / ry) ** 2)) + (hash2(row, seed) - 0.5) * 6) / 2) * 2;
        ctx.fillRect(x - half, Math.round(y + dy + row), half * 2, 2);
      }
    };
    oval(30, 15, 4, '#6E5236');
    oval(24, 11, 5, '#3A281B');
    oval(18, 7, 8, '#24170F');
    for (let i = 0; i < ARMS; i += 1) {
      const a = (i / ARMS) * Math.PI * 2 + hash2(i, seed);
      const sx = Math.round(x + Math.cos(a) * 31);
      const sy = Math.round(y + 4 + Math.sin(a) * 16);
      const w = 8 + Math.round(hash2(i, 3) * 3) * 2;
      ctx.fillStyle = '#4A3524';
      ctx.fillRect(sx - w / 2, sy, w, 6);
      ctx.fillStyle = '#A58560';
      ctx.fillRect(sx - w / 2, sy - 3, w, 5);
    }
    return;
  }
  for (const [dy, color] of [[2, 'rgba(255, 240, 205, 0.35)'], [0, '#3A281B']] as const) {
    ctx.fillStyle = color;
    for (let i = 0; i < ARMS; i += 1) {
      let a = (i / ARMS) * Math.PI * 2 + hash2(i, seed) * 0.7;
      let [cx, cy] = [x, y + 4];
      const long = 9 + Math.round(hash2(i, 9) * 5);
      for (let k = 0; k < long; k += 1) {
        a += (hash2(k, i * 7 + seed) - 0.5) * 1.1;
        cx += Math.cos(a) * 3;
        cy += Math.sin(a) * 1.8;
        const w = k < long * 0.4 ? 4 : 2;
        ctx.fillRect(Math.round(cx / 2) * 2, Math.round(cy / 2) * 2 + dy, w, 2);
      }
    }
  }
}
