import { LoadedSpriteKey, getLoadedSprite } from './assetLoader';
import { drawSnowCap } from './groundCover';
import { SEA_HOUSES } from './islanders';
import { Light } from './lighting';
import { hash2, noise } from './noise';
import { drawChest, getFirePit, getTent } from './northScene';
import { bake, drawFlame, drawProp, getPropImage, mixHex, step } from './scenery';
import { PEARLS, SEA_CHESTS } from './sea';
import { PlayerSave } from './types';
import { SceneItem, getHouseImage } from './villageScene';

/** The fire on Lantern Rest, lit like those in the valley. */
export const SEA_FIRE = { id: 'rest', x: -1240, y: 800, name: ['Lantern Rest', 'Đảo Nhóm Lửa'] as [string, string] };
export const LIGHTHOUSE = { x: -3062, y: 470 };
/** Dry planks out over the water, for walking on. */
export const JETTY = { x0: -2776, y0: 700, x1: -2736, y1: 836 };
export const isOnJetty = (x: number, y: number): boolean => x >= JETTY.x0 && x <= JETTY.x1 && y >= JETTY.y0 && y <= JETTY.y1;

const DINGHY = { x: -2884, y: 622 };
const RACKS = [{ x: -2666, y: 606 }, { x: -2536, y: 602 }];
const NETS = [{ x: -2462, y: 526 }];
const LINE = { x: -2822, y: 442 };
const POTS: Array<[number, number]> = [[-2812, 694], [-2796, 706], [-2700, 700]];
const WRECK = { x: -2404, y: 1452 };
const DRIFTWOOD: Array<[number, number]> = [[-918, 1428], [-1096, 1484], [-2316, 1540], [-1384, 900], [-2560, 1524]];
const GULLS: Array<[number, number]> = [[-1094, 246], [-1030, 262], [-1006, 290], [-1112, 288], [-2722, 830], [-2450, 1430], [-960, 1462]];

type Plant = [kind: 'palmTree' | 'pineTree' | 'bush' | 'barrel', x: number, y: number, h: number, flip?: 1];
const PLANTS: Plant[] = [
  ['palmTree', -1436, 716, 146], ['palmTree', -1398, 852, 130, 1], ['palmTree', -1038, 716, 138, 1], ['palmTree', -1066, 838, 150], ['palmTree', -1250, 660, 128],
  ['bush', -1340, 742, 40], ['bush', -1126, 760, 44], ['bush', -1180, 866, 36],
  ['palmTree', -902, 1448, 134], ['palmTree', -1082, 1436, 122, 1],
  ['palmTree', -3104, 560, 134, 1], ['palmTree', -2416, 440, 142], ['palmTree', -2416, 610, 130, 1], ['palmTree', -3036, 620, 136],
  ['pineTree', -2838, 348, 118], ['pineTree', -2642, 356, 126], ['bush', -2996, 402, 38], ['bush', -2482, 398, 42], ['bush', -2650, 660, 36],
  ['barrel', -2658, 398, 38], ['barrel', -2704, 672, 36], ['barrel', -2908, 652, 34],
  ['palmTree', -2558, 1474, 126, 1], ['palmTree', -2300, 1476, 118],
];
/** Of the trunk, or the whole of what one cannot walk through. */
const SOLID: Record<Plant[0], number> = { palmTree: 9, pineTree: 11, bush: 0, barrel: 14 };

/** x, y, radius */
export const SEA_SOLIDS: Array<[number, number, number]> = [
  ...PLANTS.filter(([kind]) => SOLID[kind]).map(([kind, x, y]): [number, number, number] => [x, y + 2, SOLID[kind]]),
  [SEA_FIRE.x, SEA_FIRE.y, 18], [SEA_FIRE.x - 62, SEA_FIRE.y - 34, 30],
];
/** Left, top, right, bottom */
export const SEA_RECTS: Array<[number, number, number, number]> = [
  ...SEA_HOUSES.map(({ x, y, w }): [number, number, number, number] => [x - w * 0.44, y - 62, x + w * 0.44, y - 4]),
  [LIGHTHOUSE.x - 30, LIGHTHOUSE.y - 24, LIGHTHOUSE.x + 30, LIGHTHOUSE.y + 6],
  [DINGHY.x - 38, DINGHY.y - 14, DINGHY.x + 38, DINGHY.y + 4],
  ...RACKS.map(({ x, y }): [number, number, number, number] => [x - 42, y - 8, x + 42, y + 4]),
  ...NETS.map(({ x, y }): [number, number, number, number] => [x - 44, y - 6, x + 44, y + 4]),
  [WRECK.x - 88, WRECK.y - 34, WRECK.x + 84, WRECK.y + 4],
];

const TIMBER = ['#5B3A20', '#7A4F2B', '#96683B', '#B4854E', '#CDA468'];
const GREY = ['#4A443E', '#655C52', '#81766A', '#9E9284', '#B9AE9E'];

/** Whitewashed stone with two red bands, a gallery and the lamp room on top. */
function getLighthouse(lit: boolean): HTMLCanvasElement {
  const [w, h] = [40, 96];
  return bake(`lighthouse-${lit}`, w, h, '#1E1A1C', (x, y) => {
    const d = x - 19.5;
    const side = Math.abs(d);
    const shade = 0.72 - d * 0.032 + (noise(x * 8, y * 8 + 90) - 0.5) * 0.22;
    if (y < 3) return side < 1 ? '#8D9AA3' : null;
    if (y < 11) return side < 1.5 + (y - 2) * 1.02 ? step(['#7C2A24', '#9E382E', '#C04C3B', '#D9694E'], shade) : null;
    if (y < 13) return side < 11 ? '#59303A' : null;
    if (y < 23) {
      if (side > 8.6) return null;
      if (side > 7.6 || Math.abs(side - 3) < 0.6) return '#3A3338';
      return lit ? (Math.hypot(d, y - 18) < 3.4 ? '#FFFBE2' : side < 5 ? '#FFE08A' : '#F5B04A') : d < -4 ? '#C6E2EA' : y < 16 ? '#8FB9C8' : '#5E8799';
    }
    // Railing, then the ledge it stands on
    if (y < 28) return side < 13 && (y === 23 || Math.round(side) % 4 === 0) ? '#4A3F42' : side < 8.6 ? step(['#8E8A84', '#B8B2A6', '#DAD4C4', '#F2EDDE'], shade - 0.2) : null;
    if (y < 31) return side < 14 ? step(['#5E5652', '#857A70', '#A99C8C'], shade) : null;
    const half = 9.4 + ((y - 31) / 65) * 6.4;
    if (side > half) return null;
    if (y > 90) return step(['#4F5250', '#6C706C', '#8B908A', '#A6AAA2'], shade - (Math.floor(x / 5 + (y > 92 ? 0.5 : 0)) % 2) * 0.14);
    if (y > 74 && Math.abs(d) < 4.6 && (y > 78 || Math.hypot(d, y - 79) < 5)) return Math.abs(d) > 3.4 || y < 76 ? '#3F2A1E' : x === 22 && y === 84 ? '#E3B25A' : x % 3 ? '#7A4F2B' : '#5B3A20';
    if ((y > 40 && y < 47 && Math.abs(d + 1) < 2) || (y > 60 && y < 67 && Math.abs(d - 2) < 2)) return lit ? '#FFD983' : '#3C5868';
    const curve = y - (side * side) / 60;
    const band = (curve > 34 && curve < 38) || (curve > 50 && curve < 57) || (curve > 69 && curve < 73);
    if (band) return step(['#7C2A24', '#9E382E', '#C04C3B', '#D9694E'], shade);
    if (y % 7 === 0 && noise(x * 11, y * 3) > 0.62) return '#A8A294';
    return step(['#8E8A84', '#B8B2A6', '#DAD4C4', '#F2EDDE', '#FBF8EE'], shade);
  });
}

const FISH = [['#7E5A34', '#B98A4A', '#E2BD78'], ['#6B4630', '#9C6B3E', '#CC9A58'], ['#5F6E72', '#8CA0A2', '#C2D0CC']];
/** Split fish over two rails. */
function getRack(variant: number): HTMLCanvasElement {
  return bake(`fish-rack-${variant}`, 44, 32, '#22150C', (x, y) => {
    const post = x < 3 || x > 40;
    if (post && y > 0) return x % 40 === 0 ? TIMBER[3] : TIMBER[1];
    if (y > 2 && y < 5) return y === 3 ? TIMBER[4] : TIMBER[2];
    if (y > 16 && y < 19) return y === 17 ? TIMBER[3] : TIMBER[1];
    const row = y < 17 ? 0 : 1;
    const top = row ? 19 : 5;
    const i = Math.floor((x - 4) / 6);
    const u = x - 4 - i * 6;
    if (i < 0 || i > 5 || u > 4 || hash2(i + row * 7, variant + 3) > 0.86) return null;
    const v = y - top;
    const long = 9 + Math.floor(hash2(i, row + variant * 5) * 3);
    if (v < 0 || v >= long) return null;
    const tones = FISH[Math.floor(hash2(i + 9, row + variant) * 3)];
    // Hung by the tail
    if (v < 2) return u === 2 ? tones[0] : (v === 0 && (u === 1 || u === 3)) ? tones[1] : null;
    if (v === long - 1) return u > 0 && u < 4 ? tones[0] : null;
    if (u === 0 || u === 4) return v > 2 && v < long - 2 ? tones[u ? 0 : 1] : null;
    return u === 1 ? tones[2] : v === long - 3 && u === 2 ? '#1E1410' : tones[1];
  });
}

/** A net hung up to dry between three poles, sagging in between, with cork floats. */
function getNet(): HTMLCanvasElement {
  return bake('net', 48, 32, '#22150C', (x, y) => {
    if (x < 2 || x > 45 || (x > 22 && x < 25)) return x % 2 ? TIMBER[1] : TIMBER[3];
    const f = ((x - 2) % 22) / 22;
    const top = 4 + Math.sin(f * Math.PI) * 5;
    const end = 25 + Math.sin(f * Math.PI) * 3;
    if (y < top || y > end) return null;
    if (y < top + 1.4) return x % 7 < 2 ? '#D9694E' : '#D8C79A';
    if (y > end - 1.4) return x % 6 < 2 ? '#6C706C' : '#8A7C58';
    // Only the threads, the rest is see-through
    return (x + y) % 5 === 0 || (x - y + 60) % 5 === 0 ? '#A99B6E' : '#4D5A46';
  });
}

/** Keel up on two logs, half of it freshly tarred. */
function getDinghy(): HTMLCanvasElement {
  return bake('dinghy', 42, 20, '#22150C', (x, y) => {
    const t = (x - 20.5) / 21;
    if (y > 15) return (Math.abs(x - 10) < 3 || Math.abs(x - 31) < 3) && y < 19 ? (y === 16 ? TIMBER[3] : TIMBER[0]) : null;
    const top = 1.5 + Math.pow(Math.abs(t), 2.4) * 13;
    if (y < top || y > 15) return null;
    if (y > 13) return '#D9A567';
    if (y < top + 1.3) return x > 18 ? '#5A5450' : TIMBER[4];
    const plank = Math.floor((y - top) / 3);
    const tar = x > 21 + Math.round(noise(3, y * 30) * 5);
    const tones = tar ? ['#28262A', '#38363A', '#4B494C'] : [TIMBER[1], TIMBER[2], TIMBER[3]];
    if ((y - Math.floor(top)) % 3 === 0) return tones[0];
    return tones[plank === 0 ? 2 : 1];
  });
}

/** Withies bent over a round base. */
function getPot(): HTMLCanvasElement {
  return bake('crab-pot', 15, 12, '#22150C', (x, y) => {
    if (Math.hypot((x - 7) / 7.4, (y - 11) / 10.6) > 1) return null;
    if (y > 9) return y === 10 ? TIMBER[3] : TIMBER[1];
    if (y < 3 && Math.abs(x - 7) < 2) return '#D9694E';
    return x % 3 === 1 ? TIMBER[3] : y % 3 === 0 ? TIMBER[2] : '#2E2018';
  });
}

function getDriftwood(): HTMLCanvasElement {
  return bake('driftwood', 34, 12, '#2E2822', (x, y) => {
    const mid = 8 - Math.sin(x * 0.12) * 2.4;
    const thick = 2.8 * Math.sqrt(Math.max(0, 1 - ((x - 16) / 18) ** 2)) + 0.5;
    const twig = (x > 20 && x < 27 && Math.abs(y - (mid - (x - 20) * 0.9)) < 1) || (x > 7 && x < 11 && Math.abs(y - (mid - (11 - x) * 1.3)) < 1);
    if (Math.abs(y - mid) > thick) return twig ? GREY[3] : null;
    return step(GREY, 0.75 - (y - mid + thick) / (thick * 2.6) + (noise(x * 3, y * 22) - 0.5) * 0.4);
  });
}

/** What the sand left of the Kestrel: the bow and the ribs behind it, broken open to the sky. */
function getWreck(): HTMLCanvasElement {
  const [w, h] = [96, 74];
  return bake('wreck', w, h, '#1C1612', (x, y) => {
    // The mast leans out of the hold, with a rag of sail
    const lean = 40 + (62 - y) * 0.3;
    if (y > 3 && y < 60 && Math.abs(x - lean) < 1.8) return x < lean ? TIMBER[3] : TIMBER[1];
    if (y > 12 && y < 15 && x > 42 && x < 72 - (y - 12)) return y === 12 ? TIMBER[3] : TIMBER[2];
    const drop = 15 + Math.floor(hash2(x >> 2, 8) * 9) + (x - 56) * 0.2;
    if (y >= 15 && y < 15 + drop && x > 56 && x < 71) return x % 5 === 0 ? '#A89C82' : y < 18 ? '#E2D8BE' : hash2(x >> 1, y >> 1) > 0.9 ? null : '#CFC4A6';
    const keel = 69 + Math.sin(x * 0.2) * 1.4;
    if (y > keel) return null;
    // The bow post rears up on the right
    const bow = 82 + Math.sqrt(Math.max(0, 69 - y)) * 1.7;
    const rail = x > 54 ? 47 - ((x - 54) / 42) ** 1.6 * 22 : 0;
    if (x > 54 && x < bow && y > rail) {
      if (x > bow - 3) return TIMBER[2];
      if (y < rail + 3) return y < rail + 1.4 ? TIMBER[4] : TIMBER[2];
      const jag = 56 + Math.floor(hash2(1, Math.floor((y - rail) / 5)) * 9);
      if (x < jag) return x > jag - 3 ? TIMBER[3] : null;
      if (Math.hypot((x - 74) / 6, (y - 57) / 5) < 1 - noise(x * 20, y * 20) * 0.3) return '#17110E';
      if (Math.floor(y - rail) % 5 === 0) return TIMBER[0];
      if (y > 63 && noise(x * 9, y * 9) > 0.45) return '#5F8A4A';
      return step(TIMBER.slice(0, 4), 0.72 - (y - rail) * 0.014 + (noise(x * 3, y * 16) - 0.5) * 0.5);
    }
    // Ribs, shorter towards the stern
    if (x < 58 && x > 3) {
      const i = Math.floor((x - 3) / 9);
      const tall = 13 + i * 4.4 + hash2(i, 2) * 6;
      const up = 69 - y;
      const at = 3 + i * 9 + 3 + Math.sin(Math.min(1, up / tall) * 1.7) * 4;
      if (up < tall && Math.abs(x - at) < 1.8) return x < at ? TIMBER[3] : TIMBER[1];
      if (up < 7) return up > 5 ? TIMBER[3] : up % 3 === 0 ? TIMBER[0] : TIMBER[1];
    }
    return null;
  });
}

/** Two rough shells lying on the coral, ribbed from the hinge outwards. */
function getOyster(open: boolean): HTMLCanvasElement {
  return bake(`oyster-${open}`, 17, 13, '#1F2530', (x, y) => {
    // The hinge is at the back on the left; ribs and rings spread from it
    const shell = (cy: number, ry: number, light: number) => {
      const d = Math.hypot((x - 8) / 8.4, (y - cy) / ry) + Math.sin(x * 1.3 + cy) * 0.05;
      if (d > 1) return null;
      const from = Math.hypot(x - 2, (y - cy + 2) * 1.5);
      const rib = Math.sin(Math.atan2((y - cy + 2) * 1.5, x - 2) * 9);
      return step(['#5B6472', '#7C8794', '#A3ADB4', '#CBD0CE'], light - d * 0.3 + (Math.floor(from) % 4 === 0 ? -0.22 : 0) + rib * 0.16);
    };
    if (!open) return y > 8 ? (shell(8, 5, 0.42) && (y === 9 ? '#2C333F' : shell(8, 5, 0.42))) : shell(7.5, 5.6, 0.95);
    const lid = Math.hypot((x - 8) / 8.2, (y - 5) / 5.4);
    if (y < 7 && lid < 1) return lid > 0.76 ? '#7C8794' : y > 4 ? '#D9C6D6' : '#F3E6EE';
    const dish = Math.hypot((x - 8) / 6.4, (y - 8) / 1.9);
    return dish < 1 ? (y < 8 ? '#C7A9BE' : '#F3E6EE') : shell(8.5, 4.2, 0.6);
  });
}

const px = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, w, h);
};

/** Stands about, pecks, looks the other way; takes off when the hero comes too near. */
function drawGull(ctx: CanvasRenderingContext2D, x: number, y: number, i: number, elapsed: number, scare: number) {
  const beat = Math.floor(elapsed * 0.7 + i * 1.3);
  const left = scare > 0 ? i % 2 === 0 : hash2(beat, i) > 0.5;
  const s = left ? -1 : 1;
  // From the left edge of a piece, mirrored when it looks left
  const bit = (dx: number, dy: number, w: number, h: number, color: string) => px(ctx, s > 0 ? x + dx : x - dx - w, y + dy, w, h, color);
  if (scare > 0) {
    const up = scare * 120;
    const [fx, fy] = [s * scare * 90, -up - 10];
    ctx.save();
    ctx.translate(Math.round(fx), Math.round(fy));
    ctx.globalAlpha = Math.max(0, 1 - scare * 0.9);
    const flap = Math.floor(elapsed * 9 + i) % 2;
    bit(-8, -8, 18, 6, '#2B3038');
    bit(-6, -6, 14, 2, '#FFFFFF');
    bit(10, -8, 4, 2, '#F2A33A');
    for (const k of [-1, 1]) {
      px(ctx, x + (k > 0 ? 2 : -18), y + (flap ? -16 : -4), 16, 4, '#2B3038');
      px(ctx, x + (k > 0 ? 2 : -16), y + (flap ? -14 : -4), 14, 2, '#B9C4CC');
    }
    ctx.restore();
    return;
  }
  const peck = hash2(beat, i + 40) > 0.76 && (elapsed * 0.7 + i * 1.3) % 1 < 0.5;
  ctx.fillStyle = 'rgba(10, 10, 18, 0.3)';
  ctx.fillRect(Math.round(x) - 8, Math.round(y) - 1, 16, 4);
  bit(-2, -4, 2, 4, '#E58A2E');
  bit(2, -4, 2, 4, '#E58A2E');
  bit(-10, -14, 18, 12, '#2B3038');
  bit(-8, -12, 14, 8, '#F7F9FA');
  bit(-12, -12, 12, 6, '#2B3038');
  bit(-10, -12, 10, 4, '#A9B5BF');
  bit(-14, -10, 4, 2, '#2B3038');
  const [hx, hy] = peck ? [6, -8] : [2, -20];
  bit(hx - 2, hy - 2, 12, 10, '#2B3038');
  bit(hx, hy, 8, peck ? 6 : 8, '#FFFFFF');
  bit(hx + 4, hy + 2, 2, 2, '#1B1E24');
  bit(hx + 8, hy + 2, 6, 4, '#2B3038');
  bit(hx + 8, hy + 2, 4, 2, '#F2A33A');
}

/** Two poles and a line with the week's washing in the wind. */
function drawWashing(ctx: CanvasRenderingContext2D, x: number, y: number, elapsed: number) {
  ctx.fillStyle = 'rgba(10, 10, 18, 0.24)';
  ctx.fillRect(x - 46, y - 2, 92, 6);
  for (const at of [-46, 42]) {
    px(ctx, x + at - 2, y - 54, 8, 56, '#22150C');
    px(ctx, x + at, y - 52, 4, 52, TIMBER[2]);
    px(ctx, x + at, y - 52, 2, 52, TIMBER[4]);
  }
  const lineAt = (dx: number) => y - 48 + Math.round((1 - (dx / 44) ** 2) * 4) * 2;
  for (let dx = -40; dx < 42; dx += 2) px(ctx, x + dx, lineAt(dx), 2, 2, '#E6DBBE');
  const wash: Array<[dx: number, w: number, h: number, color: string]> = [[-36, 16, 22, '#C9574A'], [-14, 22, 28, '#EFE7D2'], [14, 12, 18, '#5D88A8'], [28, 10, 14, '#E0B04C']];
  wash.forEach(([dx, w, h, color], k) => {
    for (let c = 0; c < w; c += 2) {
      const top = lineAt(dx + c);
      const blow = (row: number) => Math.sin(elapsed * 2.6 + k * 1.4 + c * 0.16 - row * 0.09) * (row / h) * 4;
      const tone = Math.sin(elapsed * 2.6 + k * 1.4 + c * 0.4);
      for (let row = 0; row < h; row += 2) {
        const edge = c === 0 || c === w - 2 || row >= h - 2;
        px(ctx, x + dx + c + blow(row), top + row, 2, 2, edge ? mixHex(color, '#22150C', 0.62) : tone > 0.45 ? mixHex(color, '#FFFFFF', 0.22) : tone < -0.5 ? mixHex(color, '#22150C', 0.18) : color);
      }
    }
  });
}

/** Planks on posts, out over the water. It lies flat, so everything else is drawn over it. */
function drawJetty(ctx: CanvasRenderingContext2D, elapsed: number) {
  const { x0, y0, x1, y1 } = JETTY;
  ctx.fillStyle = 'rgba(8, 40, 84, 0.4)';
  ctx.fillRect(x0 + 6, y0 + 50, x1 - x0, y1 - y0 - 40);
  ctx.fillStyle = '#22150C';
  ctx.fillRect(x0 - 2, y0, x1 - x0 + 4, y1 - y0 + 8);
  for (let y = y0; y < y1; y += 8) {
    const n = hash2(y, 12);
    px(ctx, x0, y, x1 - x0, 6, n > 0.66 ? '#A87B4A' : n > 0.3 ? '#9C6F41' : '#8F6439');
    px(ctx, x0, y, x1 - x0, 2, n > 0.5 ? '#C79C64' : '#BB8E57');
    px(ctx, x0 + 6 + Math.floor(n * 20), y + 2, 6, 2, '#7A5230');
    px(ctx, x0 + 2, y + 2, 2, 2, '#4A3323');
    px(ctx, x1 - 4, y + 2, 2, 2, '#4A3323');
  }
  px(ctx, x0, y1, x1 - x0, 6, '#5F4026');
  for (const y of [y0 + 52, y0 + 96, y1 - 2]) {
    for (const x of [x0 - 8, x1]) {
      px(ctx, x - 2, y - 14, 12, 28, '#22150C');
      px(ctx, x, y - 12, 8, 24, TIMBER[1]);
      px(ctx, x, y - 12, 2, 24, TIMBER[3]);
      px(ctx, x, y - 12, 8, 4, TIMBER[4]);
      const lap = Math.sin(elapsed * 2 + y) > 0 ? 2 : 0;
      px(ctx, x - 4 - lap, y + 14, 16 + lap * 2, 2, '#DDF4FB');
    }
  }
}

/** On a post at the end of the jetty, for whoever comes home late. */
function drawJettyLamp(ctx: CanvasRenderingContext2D, evening: number) {
  const [x, y] = [JETTY.x1 + 4, JETTY.y1 - 4];
  px(ctx, x - 4, y - 50, 8, 52, '#22150C');
  px(ctx, x - 2, y - 48, 4, 48, TIMBER[2]);
  px(ctx, x - 14, y - 50, 14, 4, '#22150C');
  px(ctx, x - 20, y - 46, 12, 18, '#22150C');
  px(ctx, x - 18, y - 42, 8, 10, evening > 0.15 ? '#FFD983' : '#8FB0B8');
  px(ctx, x - 18, y - 42, 2, 10, evening > 0.15 ? '#FFF6D0' : '#C6DCE0');
}

const smoke = (ctx: CanvasRenderingContext2D, x: number, y: number, elapsed: number, seed: number) => {
  for (let puff = 0; puff < 4; puff += 1) {
    const rise = (elapsed * 0.22 + puff / 4 + seed * 0.37) % 1;
    ctx.globalAlpha = Math.sin(rise * Math.PI) * 0.34;
    const size = 6 + Math.round(rise * 5) * 2;
    px(ctx, x + rise * 18 + Math.sin(elapsed + puff + seed) * 4 - size / 2, y - rise * 58, size, size - 2, '#EDE8DE');
  }
  ctx.globalAlpha = 1;
};

interface View {
  elapsed: number;
  evening: number;
  /** Snow lying on roofs, 0 to 1. */
  snow: number;
  hero: { x: number; y: number };
  isVisible: (x: number, y: number) => boolean;
}

/** How far each gull has flown off, 0 sitting. */
const flown = GULLS.map(() => 0);
let gullTime = 0;

/** Everything that stands on the islands, the houses of the hamlet among it. */
export function getSeaItems(ctx: CanvasRenderingContext2D, view: View, save: PlayerSave): SceneItem[] {
  const { elapsed, evening, snow, hero, isVisible } = view;
  const items: SceneItem[] = [];
  // How solid something tall is drawn while the hero stands behind it
  const seeThrough = (x: number, y: number, half: number, h: number) => (hero.y < y - 8 && hero.y > y - h && Math.abs(hero.x - x) < half ? 0.45 : 1);

  SEA_HOUSES.forEach((house, i) => {
    if (!isVisible(house.x, house.y - 50)) return;
    const sprite = getHouseImage(house.roof);
    if (!sprite) return;
    const h = Math.round((sprite.height / sprite.width) * house.w);
    items.push({
      y: house.y,
      draw: () => {
        const left = Math.round(house.x - house.w / 2);
        ctx.fillStyle = 'rgba(24, 18, 10, 0.24)';
        ctx.fillRect(left + 3, house.y - 4, house.w - 6, 12);
        if (evening > 0.08) {
          ctx.fillStyle = `rgba(255, 210, 120, ${evening * 0.26})`;
          ctx.beginPath();
          ctx.ellipse(house.x, house.y + 5, 40, 13, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = seeThrough(house.x, house.y, house.w / 2, h);
        ctx.drawImage(sprite, left, house.y - h, house.w, h);
        drawSnowCap(ctx, sprite, left, house.y - h, house.w, h, snow, 0.56);
        ctx.globalAlpha = 1;
        smoke(ctx, house.x + house.w * 0.27, house.y - h * 0.94, elapsed, i);
      },
    });
  });

  if (isVisible(LIGHTHOUSE.x, LIGHTHOUSE.y - 80)) {
    items.push({
      y: LIGHTHOUSE.y,
      draw: () => {
        const image = getLighthouse(evening > 0.15);
        ctx.globalAlpha = seeThrough(LIGHTHOUSE.x, LIGHTHOUSE.y, 34, 176);
        drawProp(ctx, image, LIGHTHOUSE.x, LIGHTHOUSE.y);
        ctx.globalAlpha = 1;
      },
    });
  }
  if (isVisible(JETTY.x0, (JETTY.y0 + JETTY.y1) / 2)) {
    items.push({ y: -1, draw: () => drawJetty(ctx, elapsed) }, { y: JETTY.y1 + 2, draw: () => drawJettyLamp(ctx, evening) });
  }
  const prop = (at: { x: number; y: number }, image: () => HTMLCanvasElement) => {
    if (isVisible(at.x, at.y)) items.push({ y: at.y, draw: () => drawProp(ctx, image(), at.x, at.y) });
  };
  prop(DINGHY, getDinghy);
  RACKS.forEach((rack, i) => {
    if (!isVisible(rack.x, rack.y)) return;
    items.push({
      y: rack.y,
      draw: () => {
        drawProp(ctx, getRack(i), rack.x, rack.y);
        // Embers under the fish
        px(ctx, rack.x - 16, rack.y - 2, 32, 6, '#2A1B14');
        for (let k = 0; k < 7; k += 1) px(ctx, rack.x - 14 + k * 4, rack.y - 2 + (k % 2) * 2, 4, 2, hash2(k, Math.floor(elapsed * 3 + k)) > 0.5 ? '#F58A2E' : '#A8401F');
        smoke(ctx, rack.x - 14, rack.y - 6, elapsed, i + 5);
        smoke(ctx, rack.x + 12, rack.y - 6, elapsed, i + 8);
      },
    });
  });
  NETS.forEach((net) => prop(net, getNet));
  if (isVisible(LINE.x, LINE.y)) items.push({ y: LINE.y, draw: () => drawWashing(ctx, LINE.x, LINE.y, elapsed) });
  POTS.forEach(([x, y]) => prop({ x, y }, getPot));
  DRIFTWOOD.forEach(([x, y]) => prop({ x, y }, getDriftwood));
  if (isVisible(WRECK.x, WRECK.y - 40)) {
    items.push({
      y: WRECK.y,
      draw: () => {
        ctx.globalAlpha = seeThrough(WRECK.x, WRECK.y, 88, 130);
        const image = getWreck();
        ctx.fillStyle = 'rgba(40, 28, 14, 0.3)';
        ctx.fillRect(WRECK.x - 90, WRECK.y - 4, 172, 10);
        ctx.fillRect(WRECK.x - 80, WRECK.y + 6, 150, 4);
        ctx.drawImage(image, WRECK.x - image.width, WRECK.y + 4 - image.height * 2, image.width * 2, image.height * 2);
        ctx.globalAlpha = 1;
      },
    });
  }
  prop({ x: -1118, y: 262 }, () => getPropImage({ x: 0, y: 0, kind: 'boulder', ground: 'beach', variant: 1 }));
  prop({ x: -1010, y: 244 }, () => getPropImage({ x: 0, y: 0, kind: 'boulder', ground: 'beach', variant: 0 }));

  PLANTS.forEach(([kind, x, y, h, flip], i) => {
    if (!isVisible(x, y - h / 2)) return;
    items.push({
      y,
      draw: () => {
        const sprite = getLoadedSprite(kind as LoadedSpriteKey);
        if (!sprite) return;
        const w = Math.round((sprite.width / sprite.height) * h);
        const tree = kind === 'palmTree' || kind === 'pineTree';
        ctx.fillStyle = 'rgba(40, 28, 14, 0.34)';
        ctx.beginPath();
        ctx.ellipse(x, y + (tree ? 8 : 4), tree ? 15 : w * 0.46, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.translate(x, y + (tree ? 10 : 5));
        ctx.transform(flip ? -1 : 1, 0, tree ? Math.sin(elapsed * 1.55 + i * 1.2) * (kind === 'palmTree' ? 0.032 : 0.012) : 0, 1, 0, 0);
        ctx.globalAlpha = tree ? seeThrough(x, y, h * 0.4, h) : 1;
        // The palm leans: its foot is not in the middle of the picture
        const left = Math.round(-w / 2 + (kind === 'palmTree' ? h * 0.22 : 0));
        ctx.drawImage(sprite, left, -h, w, h);
        drawSnowCap(ctx, sprite, left, -h, w, h, snow, tree ? 0.5 : 0.34);
        ctx.restore();
      },
    });
  });

  if (isVisible(SEA_FIRE.x, SEA_FIRE.y)) {
    items.push({ y: SEA_FIRE.y - 26, draw: () => drawProp(ctx, getTent('#B98A3C'), SEA_FIRE.x - 62, SEA_FIRE.y - 26) });
    items.push({
      y: SEA_FIRE.y,
      draw: () => {
        drawProp(ctx, getFirePit(), SEA_FIRE.x, SEA_FIRE.y + 4);
        if (save.camps?.includes(SEA_FIRE.id)) drawFlame(ctx, SEA_FIRE.x, SEA_FIRE.y - 6, elapsed, 1.15);
      },
    });
  }
  for (const c of SEA_CHESTS) if (!save.chests?.includes(c.id)) {
    if (isVisible(c.x, c.y)) items.push({ y: c.y, draw: () => drawChest(ctx, c.x, c.y) });
  }
  for (const p of PEARLS) {
    if (!isVisible(p.x, p.y)) continue;
    const taken = save.pearls?.[p.id] === save.dayCount;
    items.push({
      y: p.y,
      draw: () => {
        drawProp(ctx, getOyster(taken), p.x, p.y);
        const lap = Math.sin(elapsed * 2 + p.x) > 0 ? 2 : 0;
        px(ctx, p.x - 20 - lap, p.y + 6, 12, 2, '#DDF4FB');
        px(ctx, p.x + 8 + lap, p.y + 6, 12, 2, '#DDF4FB');
        const glint = (elapsed + p.x * 0.7) % 3.6;
        if (!taken && glint > 0 && glint < 0.4) {
          const r = glint < 0.13 || glint > 0.27 ? 2 : 6;
          px(ctx, p.x + 4 - r, p.y - 14, r * 2 + 2, 2, '#FFFFFF');
          px(ctx, p.x + 4, p.y - 14 - r, 2, r * 2 + 2, '#FFFFFF');
        }
      },
    });
  }

  const dt = Math.max(0, Math.min(0.1, elapsed - gullTime));
  gullTime = elapsed;
  GULLS.forEach(([x, y], i) => {
    const near = Math.hypot(hero.x - x, hero.y - y);
    if (flown[i] > 0 || near < 74) flown[i] = near < 260 ? Math.min(1.2, flown[i] + dt * 0.9) : 0;
    if (flown[i] >= 1.1 || !isVisible(x, y)) return;
    items.push({ y: flown[i] > 0 ? y + 60 : y, draw: () => drawGull(ctx, x, y, i, elapsed, flown[i]) });
  });
  return items;
}

/** Windows, embers, the fire if it burns, and the lamp of the lighthouse going round. */
export function getSeaLights(elapsed: number, save: PlayerSave): Light[] {
  const flicker = (seed: number) => 0.86 + Math.sin(elapsed * 9 + seed) * 0.08 + Math.sin(elapsed * 15.7 + seed * 2) * 0.05;
  const lamp = { x: LIGHTHOUSE.x, y: LIGHTHOUSE.y - 150 };
  const lights: Light[] = [
    ...SEA_HOUSES.map((h) => ({ x: h.x, y: h.y - 14, radius: 150, color: '#FFA24D', power: 0.66 })),
    ...RACKS.map((r) => ({ x: r.x, y: r.y - 2, radius: 74, color: '#FF7A33', power: 0.5 * flicker(r.x) })),
    { x: JETTY.x1 - 10, y: JETTY.y1 - 40, radius: 120, color: '#FFC46A', power: 0.7 },
    { ...lamp, radius: 110, color: '#FFD98A', power: 0.95 },
    { x: LIGHTHOUSE.x, y: LIGHTHOUSE.y, radius: 190, color: '#FFB765', power: 0.4 },
  ];
  const a = elapsed * 0.46;
  for (let i = 0; i < 6; i += 1) {
    const far = 96 + i * 62;
    lights.push({ x: LIGHTHOUSE.x + Math.cos(a) * far, y: LIGHTHOUSE.y - 40 + Math.sin(a) * far * 0.62, radius: 62 + i * 13, color: '#FFE2A6', power: 0.56 * (1 - i * 0.1) });
  }
  if (save.camps?.includes(SEA_FIRE.id)) lights.push({ x: SEA_FIRE.x, y: SEA_FIRE.y - 12, radius: 230, color: '#FF9440', power: flicker(3) });
  return lights;
}
