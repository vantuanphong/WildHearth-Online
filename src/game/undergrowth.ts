import { hash2, noise } from './noise';
import { bake } from './scenery';

/** Small plants pressed into the ground picture: never in the way, never moving. Each is drawn from a picture in letters. */
const plants: Record<string, { rows: string[]; ink: Record<string, string> }> = {
  fern: {
    rows: ['....g......', '.g..g..l...', '..g.gl.l.l.', 'gg.ggl.ll.l', '..gggllll..', 'g..ggll...l', '.gg.gl..ll.', '...ggll....', '....gl.....'],
    ink: { g: '#4A8A42', l: '#82C257' },
  },
  bracken: {
    rows: ['l.....l...l', '.l.l..l.ll.', '..lg.lgl...', 'll.gglg.lll', '...ggg.g...', '.lg.gg.gl..', 'l...g....l.'],
    ink: { g: '#417A42', l: '#6EB052' },
  },
  tuft: { rows: ['..l....', 'l.l..l.', 'g.g.lg.', 'gggggg.', '.gggg..'], ink: { g: '#4C8A3E', l: '#93CB5C' } },
  leaves: { rows: ['..o...r', '.oo..rr', '.o.....', '....b..', 'r..bb.o', '.......'], ink: { o: '#D98A3C', r: '#B8522F', b: '#A8743E' } },
  caps: { rows: ['.rr....', 'rwrr...', '.cc.rr.', '.cc.cr.', '....c..'], ink: { r: '#C9543A', w: '#FFF1D8', c: '#E8D3B0' } },
  stars: { rows: ['.w...w.', 'wyw.wyw', '.w...w.', '.g.w.g.', '..wyw..', '...w...'], ink: { w: '#F4F6EA', y: '#F2C94A', g: '#4C8A3E' } },
  bells: { rows: ['.b...b.', 'bb..bb.', 'b.g.b..', '..g..g.', '..g.g..', '..gg...'], ink: { b: '#8FA2F0', g: '#4C8A3E' } },
  reeds: {
    rows: ['....b......', '....b..b...', '.b..b..b...', '.b..g..b.l.', '.b..g..g.l.', '.g.lg..g.l.', '.g.lg.lg.g.', '.g.lg.lg.g.', '.g..g.lg.g.', '..g.g.g.g..', '..g.ggg.g..', '...ggggg...'],
    ink: { b: '#7A4A28', g: '#4F8241', l: '#86B858' },
  },
  pebbles: { rows: ['.ll....', 'lmm..l.', '.dd.lmm', '.....d.'], ink: { l: '#C9C2AE', m: '#9C9686', d: '#5E5648' } },
};

function getPlant(kind: string): HTMLCanvasElement {
  const { rows, ink } = plants[kind];
  return bake(`plant-${kind}`, rows[0].length, rows.length, kind === 'reeds' || kind === 'fern' || kind === 'bracken' ? '#2F5C36' : 'rgba(30, 44, 24, 0.55)', (x, y) => ink[rows[y][x]] ?? null);
}

export function drawPlant(ctx: CanvasRenderingContext2D, kind: string, x: number, y: number) {
  const image = getPlant(kind);
  const w = image.width * 2;
  const h = image.height * 2;
  ctx.drawImage(image, Math.round((x - w / 2) / 2) * 2, Math.round((y - h) / 2) * 2, w, h);
}

const GRID = 24;
/** The floor of the woods. Ferns and leaves gather in drifts, so there is bare moss to rest the eye on between them. */
export function growWoods(ctx: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, isWoods: (x: number, y: number) => boolean) {
  for (let gy = Math.floor(y0 / GRID) * GRID; gy < y0 + h + 32; gy += GRID) {
    for (let gx = Math.floor((x0 - 24) / GRID) * GRID; gx < x0 + w + 24; gx += GRID) {
      const r = hash2(gx + 5, gy);
      const x = gx + Math.floor(hash2(gx, gy + 9) * GRID);
      const y = gy + Math.floor(hash2(gx + 9, gy) * GRID);
      const ferns = noise(x * 0.42 + 30, y * 0.55 + 200);
      const litter = noise(x * 0.5 + 170, y * 0.5 + 20);
      const kind = r < (ferns - 0.5) * 1.5 ? (hash2(gx, gy + 3) < 0.6 ? 'fern' : 'bracken')
        : r < 0.1 + Math.max(0, litter - 0.55) * 1.2 ? (hash2(gx, gy + 4) < 0.72 ? 'leaves' : 'tuft')
          : r > 0.985 ? 'caps' : r > 0.955 ? 'stars' : r > 0.94 ? 'bells' : r > 0.88 ? 'tuft' : null;
      if (kind && isWoods(x, y)) drawPlant(ctx, kind, x - x0, y - y0);
    }
  }
}

/** Sunlight that finds its way through the leaves: sharp-edged spots in loose groups. */
export function addDapples(ctx: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number) {
  ctx.fillStyle = 'rgba(226, 238, 128, 0.17)';
  for (let y = Math.floor(y0 / 4) * 4; y < y0 + h; y += 4) {
    let run = 0;
    for (let x = Math.floor(x0 / 4) * 4; x <= x0 + w; x += 4) {
      const lit = x < x0 + w && noise(x * 0.34 + 90, y * 0.42 + 60) > 0.55 && noise(x * 1.5, y * 1.9 + 33) > 0.6;
      if (lit) run += 4;
      else if (run) {
        ctx.fillRect(x - run - x0, y - y0, run, 4);
        run = 0;
      }
    }
  }
}
