/** The short exercises of the lessons: two are pressed in time, the others are a matter of balance. */
export type DrillKind = 'breath' | 'hop' | 'balance' | 'sword' | 'calm';
/** The ones where the hero must not tip over. */
export const isBalance = (kind: DrillKind): kind is 'balance' | 'sword' => kind === 'balance' || kind === 'sword';

export interface Drill {
  kind: DrillKind;
  /** Runs to 1 at the beat. */
  t: number;
  hits: number;
  misses: number;
  /** -1..1, how far the hero has tipped over. */
  lean: number;
  time: number;
  flash: { good: boolean; life: number } | null;
}

const NEED = { breath: 6, hop: 6, calm: 5 };
const MISSES = 3;
/** Either side of the beat, as part of the way there. */
const WINDOW = 0.17;
export const BALANCE_TIME = 12;

export const startDrill = (kind: DrillKind): Drill => ({ kind, t: 0, hits: 0, misses: 0, lean: 0, time: 0, flash: null });

const score = (d: Drill, good: boolean) => {
  if (good) d.hits += 1;
  else d.misses += 1;
  d.t = 0;
  d.flash = { good, life: 0.3 };
};

/** The player says "now". */
export function pressDrill(d: Drill): boolean {
  if (isBalance(d.kind) || d.t < 0.2) return false;
  const good = Math.abs(d.t - 1) < WINDOW;
  score(d, good);
  return good;
}

export function stepDrill(d: Drill, dt: number, steer: number): 'on' | 'won' | 'lost' {
  d.time += dt;
  if (d.flash && (d.flash.life -= dt) <= 0) d.flash = null;
  if (isBalance(d.kind)) {
    const push = Math.sin(d.time * 1.3) * 0.6 + Math.sin(d.time * 2.9 + 1) * 0.4;
    const ease = Math.min(1, d.time / 1.5);
    d.lean += (d.lean * 0.8 + push * 0.6 * ease + steer * 1.35) * dt;
    if (Math.abs(d.lean) >= 1) return 'lost';
    return d.time >= BALANCE_TIME ? 'won' : 'on';
  }
  // Each good one brings the next a little sooner
  d.t += dt / (1.25 - d.hits * 0.07);
  if (d.t > 1 + WINDOW) score(d, false);
  if (d.hits >= NEED[d.kind]) return 'won';
  return d.misses >= MISSES ? 'lost' : 'on';
}

export function drawDrill(ctx: CanvasRenderingContext2D, d: Drill, x: number, y: number) {
  const ink = '#2A170C';
  ctx.save();
  if (isBalance(d.kind)) {
    const w = 92;
    const top = Math.round(y - 74);
    const left = Math.round(x - w / 2);
    ctx.fillStyle = ink;
    ctx.fillRect(left - 2, top - 2, w + 4, 12);
    ctx.fillStyle = '#A8443A';
    ctx.fillRect(left, top, w, 8);
    ctx.fillStyle = '#E3B25A';
    ctx.fillRect(left + 14, top, w - 28, 8);
    ctx.fillStyle = '#7FA65A';
    ctx.fillRect(left + 30, top, w - 60, 8);
    const at = Math.round(x + d.lean * (w / 2));
    ctx.fillStyle = ink;
    ctx.fillRect(at - 4, top - 5, 8, 18);
    ctx.fillStyle = '#FFF6E0';
    ctx.fillRect(at - 2, top - 3, 4, 14);
    ctx.fillStyle = ink;
    ctx.fillRect(left - 2, top + 14, w + 4, 6);
    ctx.fillStyle = '#8FD3EE';
    ctx.fillRect(left, top + 16, Math.round(w * Math.min(1, d.time / BALANCE_TIME)), 2);
    ctx.restore();
    return;
  }
  const cy = y - 6;
  const ring = (r: number, color: string, width: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(x, cy, r, r * 0.8, 0, 0, Math.PI * 2);
    ctx.stroke();
  };
  const near = Math.abs(d.t - 1) < WINDOW;
  const goal = d.flash ? (d.flash.good ? '#A9E07A' : '#E8705A') : '#FFF6E0';
  ring(27, ink, 6);
  ring(27, goal, 2);
  const r = 27 + Math.max(-6, (1 - d.t) * 44);
  ring(r, ink, 5);
  ring(r, near ? '#FFD166' : '#8FD3EE', 3);
  const need = NEED[d.kind];
  for (let i = 0; i < need; i += 1) {
    const px = Math.round(x - need * 6 + i * 12);
    ctx.fillStyle = ink;
    ctx.fillRect(px, Math.round(cy - 62), 10, 10);
    ctx.fillStyle = i < d.hits ? '#A9E07A' : '#6B4A32';
    ctx.fillRect(px + 2, Math.round(cy - 60), 6, 6);
  }
  ctx.fillStyle = '#E8705A';
  for (let i = 0; i < d.misses; i += 1) ctx.fillRect(Math.round(x - 16 + i * 12), Math.round(cy - 48), 8, 4);
  ctx.restore();
}
