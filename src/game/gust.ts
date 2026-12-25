/** Wind one can see: fronts thrown off a pair of wings, and long streaks that curl over as they die. */

interface Streak {
  /** Off to the side of the middle of the wind. */
  side: number;
  /** When it sets out, in seconds. */
  at: number;
  speed: number;
  long: number;
  /** Which way it curls over at its head, and how far. */
  curl: number;
  wave: number;
  thick: number;
}

export interface Gust {
  x: number;
  y: number;
  angle: number;
  age: number;
  /** How long it pushes. It can be seen a little longer. */
  blows: number;
  streaks: Streak[];
}

const FADE = 0.4;
const FRONTS = [0, 0.2, 0.4, 0.6];
/** The ground is seen aslant. */
const SQUASH = 0.8;

export function makeGust(x: number, y: number, angle: number, blows: number): Gust {
  const streaks: Streak[] = [];
  for (let i = 0; i < 30; i += 1) {
    streaks.push({
      side: (((i * 7) % 30) / 29) * 2 - 1 + (Math.random() - 0.5) * 0.12,
      at: (i / 30) * (blows - 0.1),
      speed: 520 + Math.random() * 190,
      long: 70 + Math.random() * 120,
      curl: (i % 2 ? 1 : -1) * (11 + Math.random() * 9),
      wave: Math.random() * 6,
      thick: i % 3 === 0 ? 6 : 2,
    });
  }
  return { x, y, angle, age: 0, blows, streaks };
}

export const isGustOver = (g: Gust): boolean => g.age > g.blows + FADE;

/** All of it in blocks of two pixels, dark first and light on top, so it also shows on snow. */
export function drawGust(ctx: CanvasRenderingContext2D, g: Gust) {
  const cos = Math.cos(g.angle);
  const sin = Math.sin(g.angle);
  const over = Math.max(0, (g.age - g.blows) / FADE);
  const dots: Array<[x: number, y: number, size: number, alpha: number]> = [];
  /** Along the wind and across it. */
  const add = (along: number, across: number, size: number, alpha: number) => {
    if (alpha > 0.04) dots.push([Math.round((g.x + cos * along - sin * across) / 2) * 2, Math.round((g.y + (sin * along + cos * across) * SQUASH) / 2) * 2, size, alpha]);
  };

  // Fronts: pale sickles, solid at the lip and thinning out behind it
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.scale(1, SQUASH);
  ctx.rotate(g.angle);
  for (const at of FRONTS) {
    const t = (g.age - at) / 0.55;
    if (t <= 0 || t >= 1) continue;
    const r = 34 + t * 300;
    const open = 0.7 - t * 0.12;
    const deep = 22 + t * 30;
    const steps = Math.ceil((open * 2 * r) / 6);
    for (let i = 0; i < steps; i += 1) {
      const a = -open + ((i + 0.5) / steps) * open * 2;
      const k = 1 - (a / open) ** 2;
      const back = deep * k * (0.7 + 0.3 * Math.sin(i * 1.7 + at * 40));
      const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
      for (const [tone, from, to, alpha] of [['#3F86B8', -0.08, 0.02, 0.6], ['#5B9FCB', 0.6, 1, 0.4], ['#8CC4E6', 0.28, 0.6, 0.65], ['#FFFFFF', 0.02, 0.28, 0.95]] as const) {
        ctx.globalAlpha = alpha * (1 - t) ** 0.6;
        ctx.fillStyle = tone;
        ctx.fillRect(Math.round(x - back * to), Math.round(y) - 3, Math.max(2, Math.round(back * (to - from))), 7);
      }
    }
  }
  ctx.restore();

  for (const s of g.streaks) {
    const t = g.age - s.at;
    if (t <= 0) continue;
    const head = 26 + t * s.speed;
    const life = Math.min(1, t * 8) * Math.max(0, 1 - Math.max(0, head - 330) / 150) * (1 - over * 0.8);
    if (life <= 0) continue;
    const spread = (along: number) => s.side * (22 + along * 0.33) + Math.sin(along * 0.022 + s.wave) * 7;
    for (let d = 0; d < s.long; d += 3) {
      const along = head - d;
      if (along < 22) break;
      const k = 1 - d / s.long;
      add(along, spread(along), k > 0.6 && s.thick > 4 ? 4 : 2, life * Math.min(1, k * 1.5));
    }
    // The head rolls up on itself once it slows
    const turn = s.thick < 6 ? 0 : Math.min(1, Math.max(0, (head - 170) / 130)) * 4.9;
    for (let a = 0; a < turn; a += 0.22) {
      const r = Math.abs(s.curl) * (1 - a / 7.5);
      add(head + Math.sin(a) * r, spread(head) + Math.sign(s.curl) * (Math.abs(s.curl) - Math.cos(a) * r), a < 1.2 ? 4 : 2, life * (1 - a / 9));
    }
  }

  ctx.save();
  ctx.fillStyle = '#3F7FB2';
  for (const [x, y, size, alpha] of dots) {
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.fillRect(x, y + size, size, size > 2 ? 4 : 2);
  }
  ctx.fillStyle = '#FFFFFF';
  for (const [x, y, size, alpha] of dots) {
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.fillRect(x, y, size, size);
  }
  ctx.restore();
}
