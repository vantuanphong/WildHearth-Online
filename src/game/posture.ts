/** The hero seated and swimming, put together from the standing picture so that every outfit, hat and dye comes along. */

type Box = readonly [left: number, top: number, right: number, bottom: number];
type Tone = readonly [light: string, dark: string];

/** Size of the standing picture without a hat; rows and columns below are counted in it. */
const WIDE = 44;
const TALL = 84;
const INK = '#1B0E16';
const SKIN: Box = [7, 57, 10, 60];
/** Where the sleeve of the traveller's tunic shows. */
export const SLEEVE: Box = [10, 51, 13, 55];

const made = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>();

function getMade(hero: HTMLCanvasElement, name: string, side: number, paint: (ctx: CanvasRenderingContext2D, left: number, top: number) => void): HTMLCanvasElement {
  let own = made.get(hero);
  if (!own) made.set(hero, (own = new Map()));
  const known = own.get(name);
  if (known) return known;
  const canvas = document.createElement('canvas');
  canvas.width = hero.width + side * 2;
  canvas.height = hero.height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  // A hat adds room above and on both sides
  paint(ctx, side + (hero.width - WIDE) / 2, hero.height - TALL);
  own.set(name, canvas);
  return canvas;
}

/** Legs shorten when he sits: these rows of the boots are left out. */
const CUT = { from: 74, to: 78 };
const HEM = 63;
const LAP = 5;

/** Facing us on a bench or a chair. `foot` is the one that swings, 0 for none. */
export function getSeated(hero: HTMLCanvasElement, foot: -1 | 0 | 1): HTMLCanvasElement {
  return getMade(hero, `seat${foot}`, 0, (ctx, left, top) => {
    const down = TALL - (HEM + LAP + TALL - 70 - (CUT.to - CUT.from));
    ctx.drawImage(hero, 0, 0, hero.width, top + HEM, 0, down, hero.width, top + HEM);
    // The cloak lies on the seat behind him and ends there
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = INK;
    ctx.fillRect(0, top + HEM - 1 + down, left + 11, 1);
    ctx.fillRect(left + 37, top + HEM - 1 + down, hero.width, 1);
    ctx.globalCompositeOperation = 'source-over';
    const lap = top + HEM + down;
    ctx.drawImage(hero, left + 11, top + 64, 26, LAP, left + 10, lap, 28, LAP);
    // Light on the knees
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255, 214, 160, 0.2)';
    ctx.fillRect(left + 13, lap + 1, 8, 2);
    ctx.fillRect(left + 25, lap + 1, 9, 2);
    ctx.globalCompositeOperation = 'source-over';
    for (const [side, x, w] of [[-1, 10, 13], [1, 23, 16]]) {
      const y = lap + LAP - (foot === side ? 2 : 0);
      ctx.drawImage(hero, left + x, top + 71, w, CUT.from - 71, left + x, y, w, CUT.from - 71);
      ctx.drawImage(hero, left + x, top + CUT.to, w, TALL - CUT.to, left + x, y + CUT.from - 71, w, TALL - CUT.to);
    }
  });
}

function getTone(hero: HTMLCanvasElement, [l, t, r, b]: Box, left: number, top: number): Tone {
  const { data } = hero.getContext('2d')!.getImageData(left + l, top + t, r - l + 1, b - t + 1);
  const found: Array<[light: number, color: string]> = [];
  for (let i = 0; i < data.length; i += 4) {
    const light = data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11;
    if (data[i + 3] > 200 && light > 62) found.push([light, `rgb(${data[i]}, ${data[i + 1]}, ${data[i + 2]})`]);
  }
  found.sort((a, b2) => a[0] - b2[0]);
  if (!found.length) return ['#69AEDB', '#4478A4'];
  const at = (part: number) => found[Math.floor((found.length - 1) * part)][1];
  return [at(0.8), at(0.2)];
}

/** Pictures of one round of both arms. */
export const STROKES = 12;
const ARM = 8.5;
const SIDE = 14;
const SHOULDER = { near: 14, far: 31, y: 47 };

/** Where a hand is. Each arm goes round on its own side, up, out and down through the water; treading water they only fan to and fro. */
function getHand(round: number, side: -1 | 1, moving: boolean): [x: number, y: number] {
  const a = (round + (moving && side > 0 ? 0.5 : 0)) * Math.PI * 2;
  return moving ? [side * (11 - Math.cos(a) * 6), 1 - Math.sin(a) * 13] : [side * (12 + Math.cos(a) * 4), 4 - Math.sin(a) * 2];
}

export function getSwimmer(hero: HTMLCanvasElement, stroke: number, moving: boolean, sleeve: Box = SLEEVE): HTMLCanvasElement {
  return getMade(hero, `swim${stroke}${moving}`, SIDE, (ctx, left, top) => {
    ctx.drawImage(hero, SIDE, 0);
    const cloth = getTone(hero, sleeve, left - SIDE, top);
    const skin = getTone(hero, SKIN, left - SIDE, top);
    for (const side of [-1, 1] as const) {
      const [sx, sy] = [side < 0 ? SHOULDER.near : SHOULDER.far, SHOULDER.y];
      const [dx, dy] = getHand(stroke / STROKES, side, moving);
      const far = Math.min(ARM * 2 - 0.5, Math.hypot(dx, dy));
      const [ux, uy] = [dx / Math.hypot(dx, dy), dy / Math.hypot(dx, dy)];
      const out = Math.sqrt(ARM * ARM - (far / 2) ** 2);
      // The elbow points up and away from the body
      const turn = side;
      const elbow = [sx + ux * (far / 2) + uy * out * turn, sy + uy * (far / 2) - ux * out * turn];
      const hand = [sx + ux * far, sy + uy * far];
      const limbs: Array<[number[], number[], number, Tone]> = [[[sx, sy], elbow, 3.4, cloth], [elbow, hand, 2.6, skin], [hand, hand, 2.8, skin]];
      const reach = (x: number, y: number, [[ax, ay], [bx, by]]: [number[], number[], number, Tone]) => {
        const long = (bx - ax) ** 2 + (by - ay) ** 2;
        const f = long ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / long)) : 0;
        return [Math.hypot(x - ax - (bx - ax) * f, y - ay - (by - ay) * f), y - ay - (by - ay) * f];
      };
      for (const line of [1.2, 0]) {
        for (let y = 24; y < TALL; y += 1) {
          for (let x = -SIDE; x < WIDE + SIDE; x += 1) {
            for (const limb of limbs) {
              const [d, below] = reach(x + 0.5, y + 0.5, limb);
              if (d > limb[2] + line) continue;
              ctx.fillStyle = line ? INK : limb[3][below > 0.8 ? 1 : 0];
              ctx.fillRect(left + x, top + y, 1, 1);
            }
          }
        }
      }
    }
  });
}
