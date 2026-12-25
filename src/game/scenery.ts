import { BRAZIERS } from './caves';
import { hash2, noise } from './noise';
import { NORTH_ROCKS } from './north';
import { GUARD_POST, RING_STONES } from './places';

/** Small hand-shaped props, drawn pixel by pixel at half the world's resolution. */
type Shader = (x: number, y: number) => string | null;

const cache = new Map<string, HTMLCanvasElement>();

export function bake(key: string, w: number, h: number, outline: string, shade: Shader): HTMLCanvasElement {
  const known = cache.get(key);
  if (known) return known;
  const canvas = document.createElement('canvas');
  canvas.width = w + 2;
  canvas.height = h + 2;
  const ctx = canvas.getContext('2d')!;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? null : shade(x, y));
  for (let y = -1; y <= h; y += 1) {
    for (let x = -1; x <= w; x += 1) {
      const color = at(x, y) ?? (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) ? outline : null);
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x + 1, y + 1, 1, 1);
    }
  }
  cache.set(key, canvas);
  return canvas;
}

export const step = (tones: string[], v: number) => tones[Math.max(0, Math.min(tones.length - 1, Math.floor(v * tones.length)))];

export function mixHex(a: string, b: string, t: number): string {
  const p = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
}

/** A cluster of three shards, lit from the left. */
export function getCrystalImage(color: string, glow: string, height: number): HTMLCanvasElement {
  const h = Math.round(height / 2);
  const w = 24;
  const shards = [
    { foot: 6, tip: 2, half: 3, tall: 0.52 },
    { foot: 18, tip: 22, half: 3.4, tall: 0.62 },
    { foot: 12, tip: 10.5, half: 4.4, tall: 1 },
  ];
  return bake(`crystal-${color}-${h}`, w, h, mixHex(color, '#120A18', 0.74), (x, y) => {
    let found: string | null = null;
    for (const s of shards) {
      const top = h - h * s.tall;
      if (y < top) continue;
      const f = (y - top) / (h - top);
      const mid = s.tip + (s.foot - s.tip) * f;
      const half = Math.min(s.half, (y - top) * 0.62 + 0.5);
      const d = x - mid;
      if (Math.abs(d) > half) continue;
      if (d < -half * 0.45) found = glow;
      else if (d < half * 0.2) found = mixHex(color, glow, f < 0.35 ? 0.45 : 0.12);
      else found = mixHex(color, '#1A0E22', 0.34);
      if (d > -half * 0.45 && d < -half * 0.45 + 1 && f < 0.7) found = '#FFFFFF';
      if (f > 0.86) found = mixHex(found, '#1A0E22', 0.3);
    }
    return found;
  });
}

const STONE = {
  forest: ['#3E4440', '#59605A', '#79817A', '#9BA39A'],
  ember: ['#2B1D24', '#443038', '#63494D', '#836565'],
  frost: ['#33587A', '#5788AC', '#8DB9D6', '#D8ECF7'],
  beach: ['#7B6A55', '#9C8A70', '#BDAA8B', '#DBCBAC'],
};

type Ground = keyof typeof STONE;

function getBoulder(ground: Ground, variant: number): HTMLCanvasElement {
  const w = 22 + variant * 5;
  const h = 15 + variant * 3;
  return bake(`boulder-${ground}-${variant}`, w, h, mixHex(STONE[ground][0], '#0C0A10', 0.55), (x, y) => {
    const dx = (x - w / 2 + 0.5) / (w / 2);
    const dy = (y - h * 0.62) / (y < h * 0.62 ? h * 0.62 : h * 0.4);
    const bump = (noise(x * 9 + variant * 70, y * 9) - 0.5) * 0.34;
    if (Math.hypot(dx, dy) + bump > 0.96) return null;
    const light = 0.62 - dy * 0.42 - dx * 0.22 + (noise(x * 12 + 40, y * 16 + variant * 33) - 0.5) * 0.4;
    if (ground === 'forest' && dy < -0.25 && noise(x * 8 + 11, y * 8 + variant * 50) > 0.42) return dy < -0.6 ? '#86AE52' : '#5F8A3F';
    return step(STONE[ground], light);
  });
}

function getSpire(ground: Ground, variant: number): HTMLCanvasElement {
  const w = 16 + variant * 4;
  const h = 30 + variant * 9;
  return bake(`spire-${ground}-${variant}`, w, h, mixHex(STONE[ground][0], '#0C0A10', 0.55), (x, y) => {
    const f = y / h;
    const mid = w / 2 + Math.sin(f * 4 + variant) * 1.4 * (1 - f);
    const half = 0.8 + Math.pow(f, 1.25) * (w / 2 - 1) + (noise(y * 14, variant * 60) - 0.5) * 2;
    const d = (x - mid) / Math.max(1, half);
    if (Math.abs(d) > 1) return null;
    const ring = noise(y * 13 + 20, variant * 40 + x * 2) - 0.5;
    return step(STONE[ground], 0.6 - d * 0.42 + ring * 0.5 - f * 0.12);
  });
}

/** A tall stone set on end by somebody, long ago. */
function getMenhir(variant: number): HTMLCanvasElement {
  const w = 17 + variant * 2;
  const h = 34 + variant * 7;
  return bake(`menhir-${variant}`, w, h, '#1B211F', (x, y) => {
    const lean = (variant - 1) * (1 - y / h) * 2.4;
    const half = w / 2 - 1.4 + (noise(y * 5, variant * 70) - 0.5) * 2.6 - Math.max(0, 5 - y) * (0.9 + variant * 0.3);
    const d = x - w / 2 + 0.5 - lean;
    if (Math.abs(d) > half) return null;
    // One spiral or ring each, cut deep
    const r = Math.hypot(d, y - h * 0.42);
    if (Math.abs(r - 4.4) < 0.6 || (variant === 1 ? r < 1 : variant === 2 && Math.abs(d) < 0.7 && r < 8 && y > h * 0.42)) return '#2E3633';
    if (noise(x * 6 + variant * 30, y * 6 + 200) > (y > h - 9 || y < 7 ? 0.45 : 0.72)) return d < 0 ? '#86AE52' : '#5F8A3F';
    return step(STONE.forest, 0.62 - (d / half) * 0.34 + (noise(x * 10, y * 7 + variant * 50) - 0.5) * 0.4);
  });
}

function getLog(): HTMLCanvasElement {
  return bake('log', 40, 13, '#22140C', (x, y) => {
    if (x > 32) {
      const d = Math.hypot((x - 34) / 4.6, (y - 6.5) / 6);
      return d > 1 ? null : d > 0.78 ? '#6B4526' : Math.floor(d * 6) % 2 ? '#C79A62' : '#DDB57C';
    }
    if (y < 1 + (noise(x * 9, 5) > 0.6 ? 1 : 0) || y > 12 || x < 1) return null;
    if (y < 5 && noise(x * 7, y * 9 + 30) > 0.52) return y < 3 ? '#8DB455' : '#648C41';
    return step(['#3F2817', '#5B3A20', '#7A5230'], 1 - y / 13 + (noise(x * 3, y * 30) - 0.5) * 0.5);
  });
}

function getStump(): HTMLCanvasElement {
  return bake('stump', 20, 17, '#22140C', (x, y) => {
    const top = Math.hypot((x - 9.5) / 7.5, (y - 4.5) / 4.2);
    if (top < 1) return top > 0.82 ? '#7A5230' : Math.floor(top * 5) % 2 ? '#C79A62' : '#DDB57C';
    const half = 7.5 + Math.max(0, y - 11) * 0.5;
    if (y < 5 || Math.abs(x - 9.5) > half) return null;
    return step(['#7A5230', '#5B3A20', '#3F2817'], (x / 20) * 0.8 + (noise(x * 22, y * 4) - 0.5) * 0.5);
  });
}

function getMushrooms(): HTMLCanvasElement {
  const caps = [{ x: 5, y: 7, r: 4.6 }, { x: 13, y: 4, r: 5.4 }, { x: 18, y: 10, r: 3.2 }];
  return bake('mushrooms', 23, 17, '#2A1610', (x, y) => {
    for (const c of caps) {
      const d = Math.hypot((x - c.x) / c.r, (y - c.y) / (c.r * 0.72));
      if (d < 1 && y <= c.y + 1) return hash2(x + 3, y * 7) > 0.84 ? '#FFF1D8' : y < c.y - 1 ? '#E0654A' : '#B8432F';
    }
    for (const c of caps) if (Math.abs(x - c.x) < 1.4 && y > c.y && y < c.y + c.r * 1.7) return x < c.x ? '#F2E3C4' : '#CDB68F';
    return null;
  });
}

function getBoat(): HTMLCanvasElement {
  return bake('boat', 54, 25, '#23140C', (x, y) => {
    const t = (x - 27) / 27;
    const rim = 5 + t * t * -4 + 1;
    const keel = 23 - Math.pow(Math.abs(t), 3) * 13;
    if (y < rim || y > keel) return null;
    const well = Math.hypot(t / 0.84, (y - rim - 5) / 5.2);
    if (well < 1) {
      if (Math.abs(x - 18) < 2.5 || Math.abs(x - 35) < 2.5) return y < rim + 6 ? '#C48D54' : '#9A6937';
      return y < rim + 4 ? '#3B2415' : '#54351E';
    }
    if (y < rim + 2) return '#D9A567';
    if (y > 13 && y < 16) return '#C9503C';
    return (y + Math.round(t * t * 5)) % 5 === 0 ? '#6A4425' : x < 27 ? '#A87342' : '#8D5E34';
  });
}

function getBrazier(): HTMLCanvasElement {
  return bake('brazier', 16, 24, '#120C10', (x, y) => {
    const d = Math.abs(x - 7.5);
    if (y < 8) return d < 7.5 - y * 0.35 ? (y < 2 ? '#8C7A78' : x < 7 ? '#5F5054' : '#43363C') : null;
    if (y < 20) return d < 2 ? (x < 7 ? '#5F5054' : '#392D33') : null;
    return d < 2 + (y - 19) * 1.3 ? '#4C3E43' : null;
  });
}

type PropKind = 'boulder' | 'menhir' | 'spire' | 'log' | 'stump' | 'mushrooms' | 'boat' | 'brazier';

export interface Prop {
  x: number;
  y: number;
  kind: PropKind;
  ground?: Ground;
  variant?: number;
  /** Radius of the part you bump into; leave out for things you can step over. */
  solid?: number;
}

const boulders = (ground: Ground, spots: Array<[number, number, number]>): Prop[] =>
  spots.map(([x, y, variant]) => ({ x, y, kind: 'boulder', ground, variant, solid: 15 + variant * 4 }));
const spires = (ground: Ground, spots: Array<[number, number, number]>): Prop[] =>
  spots.map(([x, y, variant]) => ({ x, y, kind: 'spire', ground, variant, solid: 11 + variant * 3 }));
const small = (kind: PropKind, spots: Array<[number, number]>, solid?: number): Prop[] =>
  spots.map(([x, y]) => ({ x, y, kind, solid }));

export const SCENERY: Prop[] = [
  ...NORTH_ROCKS.map(({ x, y, r }): Prop => {
    if (y < -5900) return r < 0.7 ? { x, y, kind: 'boulder', ground: y < -7500 ? 'frost' : 'forest', variant: r < 0.4 ? 0 : 1, solid: r < 0.4 ? 15 : 19 } : { x, y, kind: 'spire', ground: 'frost', variant: r < 0.85 ? 0 : 1, solid: 12 };
    if (r < 0.5) return { x, y, kind: 'boulder', ground: 'forest', variant: r < 0.25 ? 0 : 1, solid: r < 0.25 ? 15 : 19 };
    return r < 0.68 ? { x, y, kind: 'log', solid: 15 } : r < 0.84 ? { x, y, kind: 'stump', solid: 13 } : { x, y, kind: 'mushrooms' };
  }),
  { x: GUARD_POST.x + 26, y: GUARD_POST.y - 34, kind: 'brazier', solid: 10 },
  ...RING_STONES.map(([x, y, variant]): Prop => ({ x, y, kind: 'menhir', variant, solid: 12 + variant * 2 })),
  ...BRAZIERS.map((b): Prop => ({ ...b, kind: 'brazier', solid: 10 })),
  ...spires('ember', [[1622, 246, 1], [1700, 118, 2], [1840, 330, 0], [2056, 160, 1], [2070, 640, 2], [1968, 772, 1], [1742, 600, 1], [1658, 646, 0], [2024, 238, 0]]),
  ...boulders('ember', [[1740, 180, 1], [1664, 420, 0], [1966, 640, 1], [1796, 560, 0], [2050, 730, 0], [1990, 118, 0], [1720, 776, 1]]),
  ...spires('frost', [
    [1216, 1062, 1], [1452, 976, 0], [1666, 1046, 1], [2050, 1062, 2], [1462, 1402, 2], [1664, 1330, 1], [1874, 1492, 1],
    [1306, 1560, 2], [1420, 1640, 0], [1620, 1802, 2], [1784, 1716, 1], [1940, 1808, 1], [2050, 1338, 0], [1202, 1742, 1], [1784, 1330, 0],
  ]),
  ...boulders('frost', [
    [1250, 1230, 1], [1580, 1130, 0], [1990, 1160, 1], [1440, 1492, 0], [1660, 1470, 1], [2010, 1436, 0], [1304, 1700, 1],
    [1500, 1790, 0], [1868, 1690, 1], [1200, 1440, 0], [1740, 1408, 0],
  ]),
  ...boulders('forest', [[1000, 180, 0], [1420, 430, 1], [900, 660, 0], [1140, 760, 1], [822, 950, 0], [1030, 1080, 1], [780, 1360, 1], [1090, 1540, 0], [830, 1720, 0], [1090, 1300, 0]]),
  ...small('log', [[1080, 575], [1440, 700], [905, 1318], [840, 1572], [1000, 1510]], 15),
  ...small('stump', [[985, 400], [1312, 600], [1040, 842], [800, 1060], [1030, 1420], [700, 1730]], 13),
  ...small('mushrooms', [[768, 156], [1110, 470], [1395, 235], [890, 798], [1088, 900], [705, 1040], [960, 1430], [752, 1520], [1040, 1700], [905, 1800]]),
  ...boulders('beach', [[30, 170, 0], [28, 604, 0], [14, 930, 1], [10, 1140, 0], [4, 1500, 0], [22, 1640, 1]]),
  { x: -168, y: 640, kind: 'boat', solid: 24 },
  { x: -140, y: 1300, kind: 'boat', solid: 24 },
];

export function getPropImage(prop: Prop): HTMLCanvasElement {
  const { kind, ground = 'forest', variant = 0 } = prop;
  if (kind === 'boulder') return getBoulder(ground, variant);
  if (kind === 'menhir') return getMenhir(variant);
  if (kind === 'spire') return getSpire(ground, variant);
  if (kind === 'log') return getLog();
  if (kind === 'stump') return getStump();
  if (kind === 'mushrooms') return getMushrooms();
  if (kind === 'boat') return getBoat();
  return getBrazier();
}

/** Stands an image up in the world with its foot at (x, y), over a soft contact shadow. */
export function drawProp(ctx: CanvasRenderingContext2D, image: HTMLCanvasElement, x: number, y: number) {
  const w = image.width * 2;
  const h = image.height * 2;
  ctx.fillStyle = 'rgba(10, 10, 18, 0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y, w * 0.48, Math.max(3, w * 0.13), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(image, Math.round(x - w / 2), Math.round(y + 4 - h), w, h);
}

/** Chunky flame, redrawn a dozen times a second like a sprite animation. */
/** The village fire: `level` from 0, coals and a few licks, to 4; `flare` is for the night it is woken. */
export function drawHearthFire(ctx: CanvasRenderingContext2D, x: number, y: number, elapsed: number, level: number, flare = 0) {
  // With three stones and no wind it keeps losing its breath
  const breath = level === 3 ? 0.55 + noise(elapsed * 26, 3) * 0.6 : 1;
  const half = [7, 13, 18, 22, 24][level] + flare * 10;
  const tall = ([9, 26, 42, 58, 66][level] + flare * 120) * breath;
  const lean = level === 3 ? (noise(elapsed * 18, 90) - 0.5) * 30 : Math.sin(elapsed * 1.7) * 3;
  const layers: Array<[string, number, number]> = [['#B8321A', 1, 1], ['#E8602A', 0.82, 0.84], ['#FFA63F', 0.6, 0.62], ['#FFE08A', 0.36, 0.36]];
  layers.forEach(([color, wide, high], k) => {
    ctx.fillStyle = color;
    for (let row = 0; row < tall * high; row += 3) {
      const up = row / (tall * high);
      const edge = half * wide * (1 - up) ** 0.62 * (0.8 + noise(row * 3 + k * 40, elapsed * 210 - row * 2.6) * 0.55);
      const sway = lean * up * up + (noise(row * 2.2, elapsed * 130 - row * 2) - 0.5) * 12 * up;
      const x0 = Math.round((x + sway - edge) / 3) * 3;
      const w = Math.max(3, Math.round((edge * 2) / 3) * 3);
      ctx.fillRect(x0, Math.round(y - row), w, 3);
    }
  });
  const sparks = 3 + level * 2 + Math.round(flare * 40);
  for (let i = 0; i < sparks; i += 1) {
    const t = (elapsed * (0.32 + hash2(i, 70) * 0.4) + hash2(i, 71)) % 1;
    const reach = tall * 1.1 + 24 + flare * 90;
    ctx.globalAlpha = 1 - t;
    ctx.fillStyle = i % 3 ? '#FFB648' : '#FFE9A8';
    ctx.fillRect(Math.round(x + (hash2(i, 72) - 0.5) * half * 2.4 + Math.sin(t * 6 + i) * (6 + flare * 26)), Math.round(y - t * reach), i % 4 ? 2 : 3, i % 4 ? 2 : 3);
  }
  ctx.globalAlpha = 1;
}

export function drawFlame(ctx: CanvasRenderingContext2D, x: number, y: number, elapsed: number, size = 1) {
  const frame = Math.floor(elapsed * 11 + x);
  const layers: Array<[string, number, number]> = [['#D9481F', 7, 13], ['#F58A2E', 5, 9], ['#FFD873', 3, 5]];
  for (const [color, half, tall] of layers) {
    ctx.fillStyle = color;
    for (let col = -half; col < half; col += 2) {
      const reach = tall * (1 - Math.abs(col + 1) / (half + 1)) * (0.75 + hash2(col, frame) * 0.6);
      const h = Math.max(1, Math.round(reach)) * 2 * size;
      ctx.fillRect(Math.round(x + col * size), Math.round(y - h), 2 * size, h);
    }
  }
}
