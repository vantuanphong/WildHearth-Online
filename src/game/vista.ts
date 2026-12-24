import { hash2, noise } from './noise';

/** The seat on the summit with the whole way back in view. */
export const LOOKOUT = { x: 880, y: -9075 };
export const isByLookout = (x: number, y: number): boolean => Math.hypot(x - LOOKOUT.x, y - LOOKOUT.y) < 58;

type Rgb = [number, number, number];
const hex = (s: string): Rgb => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: Rgb) => `rgb(${c.map((v) => Math.round(v)).join()})`;

/** Hour, colour high up, colour at the horizon. */
const SKY: Array<[number, Rgb, Rgb]> = [
  [0, hex('#0C1230'), hex('#26335F')], [4.6, hex('#141B42'), hex('#3B4274')], [6, hex('#5C7DB4'), hex('#F6B98C')], [8, hex('#5DA9DF'), hex('#D4EDF2')],
  [15, hex('#4C9BD8'), hex('#CDE9F1')], [17.6, hex('#5B77B8'), hex('#F9B070')], [19, hex('#3C3A78'), hex('#D9707A')], [20.4, hex('#141B42'), hex('#3B4274')], [24, hex('#0C1230'), hex('#26335F')],
];

export interface VistaLook { w: number; h: number; hour: number; gloom: number; snow: boolean }
interface Lamp { x: number; y: number; size: number }
export interface Vista { image: HTMLCanvasElement; look: VistaLook; night: number; horizon: number; haze: Rgb; lamps: Lamp[]; smoke: Array<{ x: number; y: number }> }

export function paintVista(look: VistaLook): Vista {
  const { w, h, hour, gloom } = look;
  const image = document.createElement('canvas');
  image.width = w;
  image.height = h;
  const ctx = image.getContext('2d')!;
  let i = 1;
  while (SKY[i][0] < hour) i += 1;
  const f = (hour - SKY[i - 1][0]) / (SKY[i][0] - SKY[i - 1][0]);
  const grey: Rgb = [146, 158, 170];
  const night = Math.max(0, Math.min(1, hour < 12 ? (6.4 - hour) / 1.6 : (hour - 18) / 2));
  const high = mix(mix(SKY[i - 1][1], SKY[i][1], f), mix(grey, [22, 28, 46], night), gloom * 0.65);
  const haze = mix(mix(SKY[i - 1][2], SKY[i][2], f), mix([190, 198, 204], [44, 52, 74], night), gloom * 0.65);
  /** Darkened for the hour, then lost in the air the further off it is. */
  const lit = (c: string, far: number): string => {
    const dim = mix(hex(c), [18, 28, 62], night * 0.74);
    return css(mix(dim, haze, Math.min(0.9, far)));
  };
  const horizon = Math.round(h * 0.34);
  const narrow = w < h;
  /** Everything on the land is laid out in halves of this from the middle. */
  const span = narrow ? h * 0.42 : Math.max(w * 0.5, h * 0.8);
  const mid = w / 2;
  const dot = (x: number, y: number, bw: number, bh: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), bw, bh);
  };

  // Sky in bands with a broken edge between them
  const bands = 9;
  for (let y = 0; y < horizon; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const t = (y / horizon) * bands + (((x + y * 2) % 4) / 4 - 0.4) * 0.7;
      const c = mix(high, haze, Math.max(0, Math.min(1, Math.floor(t) / bands)) ** 1.35);
      dot(x, y, 1, 1, css(c));
    }
  }
  if (night > 0.35 && gloom < 0.5) {
    for (let k = 0; k < w * 0.4; k += 1) {
      const y = hash2(k, 3) ** 1.4 * horizon * 0.92;
      ctx.globalAlpha = night * (0.35 + hash2(k, 5) * 0.65);
      dot(hash2(k, 4) * w, y, 1, 1, k % 5 ? '#DCE6FF' : '#FFE9B8');
    }
    ctx.globalAlpha = 1;
  }
  // The sun goes down over the sea, on the right when you look back south
  if (gloom < 0.5) {
    const sunUp = hour > 5.6 && hour < 19;
    const t = sunUp ? (hour - 5.6) / 13.4 : ((hour + 5) % 24) / 11;
    const sx = Math.round(mid + (t - 0.5) * span * 1.5);
    const sy = Math.round(horizon * (1.02 - Math.sin(Math.max(0, Math.min(1, t)) * Math.PI) * 0.8));
    const r = sunUp ? 8 : 6;
    for (let y = -r; y <= r; y += 1) {
      for (let x = -r; x <= r; x += 1) {
        if (Math.hypot(x, y) > r + 0.2 || sy + y >= horizon) continue;
        if (!sunUp && Math.hypot(x - 3, y + 2) < r - 1) continue;
        dot(sx + x, sy + y, 1, 1, sunUp ? (Math.hypot(x + 2, y + 2) < r * 0.6 ? '#FFFBE4' : '#FFE79A') : '#F1F3FF');
      }
    }
  }

  const depth = h - horizon;
  /** 0 at the horizon, 1 at the foot of the picture. */
  const near = (y: number) => (y - horizon) / depth;
  const shore = (v: number) => mid + span * (0.3 + v * 2.1 + Math.sin(v * 38) * 0.018);
  const river = (v: number) => {
    // From the pool under the falls, round two bends and off to the left
    const k = Math.max(0, Math.min(1, (v - 0.3) / 0.7));
    return mid - span * (0.95 * (1 - k) ** 2.6) + Math.sin(k * 7.4 + 0.6) * span * 0.12 * (0.35 + k);
  };
  const riverHalf = (v: number) => (v < 0.3 ? 0 : 1.2 + (v - 0.3) * h * 0.1);
  const meadow = (x: number, v: number) => Math.hypot((x - mid - span * 0.03) / (span * 0.2), (v - 0.235) / 0.06) + (noise(x * 5, v * 900) - 0.5) * 0.5;
  const village = (x: number, v: number) => Math.hypot((x - mid - span * 0.1) / (span * 0.165), (v - 0.115) / 0.042) + (noise(x * 6, v * 1200) - 0.5) * 0.35;
  const trail = (v: number) => mid + span * (0.06 + Math.sin(v * 17) * 0.05 * (0.4 + v));

  for (let y = horizon; y < h; y += 1) {
    const v = near(y);
    const far = 0.8 * (1 - v) ** 3.2;
    for (let x = 0; x < w; x += 1) {
      const n = noise(x * 3 / (0.3 + v), y * 9 / (0.3 + v));
      let c: string;
      if (x > shore(v) && v < 0.5) {
        const sand = x - shore(v) < 1.5 + v * 14;
        c = sand ? '#E6CF93' : x - shore(v) < 3 + v * 26 ? '#6CC4DC' : n > 0.62 ? '#4C9FD0' : '#3B87BE';
      } else if (Math.abs(x - river(v)) < riverHalf(v)) {
        const edge = Math.abs(x - river(v)) > riverHalf(v) - 1 - v * 1.4;
        c = edge ? '#8CCBE4' : n > 0.6 ? '#66B0DA' : '#4590C4';
      } else if (village(x, v) < 1) c = n > 0.55 ? '#86B254' : '#789F4C';
      else if (meadow(x, v) < 1) c = n > 0.66 ? '#C7D672' : n > 0.36 ? '#9CC45C' : '#8AB453';
      else c = n > 0.55 ? '#3F7644' : '#356A3E';
      if (look.snow && x < shore(v) && Math.abs(x - river(v)) > riverHalf(v)) c = n > 0.5 ? '#EFF6FA' : '#DCE8F0';
      dot(x, y, 1, 1, lit(c, far));
    }
  }
  // Blue hills behind the village, and the two caves under them
  for (let x = 0; x < w; x += 1) {
    if (x > shore(0) + 4) break;
    const part = x / span;
    const top = 1 + (Math.max(0, Math.sin(part * 5.1 + 0.8)) * 0.6 + Math.max(0, Math.sin(part * 11.3)) * 0.4) * horizon * 0.2 * Math.min(1, (shore(0) + 4 - x) / 26) + noise(x * 13, 70) * 4;
    for (let y = 0; y < top; y += 1) dot(x, horizon - y, 1, 1, lit(y > top - 2 ? '#7E9DB4' : '#64869E', 0.42));
  }
  const cave = (cx: number, v: number, rx: number, tones: string[], glow: string) => {
    const by = horizon + v * depth;
    for (let x = -rx; x <= rx; x += 1) {
      const top = Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) * rx * 0.62 + (noise(x * 21 + cx, 9) - 0.5) * 4;
      for (let y = 0; y < top; y += 1) dot(cx + x, by - y, 1, 1, lit(tones[y > top - 2 ? 2 : (noise(x * 24, y * 20 + cx) + (x < 0 ? 0.2 : -0.1)) > 0.5 ? 1 : 0], 0.36));
    }
    for (let x = -2; x <= 2; x += 1) dot(cx + x, by - 4 + Math.abs(x), 1, 4 - Math.abs(x), glow);
  };
  cave(mid - span * 0.3, 0.075, Math.round(span * 0.075), ['#4C3438', '#6A464A', '#8C6062'], '#FF9A48');
  cave(mid - span * 0.13, 0.05, Math.round(span * 0.06), ['#5E86AC', '#8FB4D2', '#E6F4FC'], '#9BE6FF');

  const lamps: Lamp[] = [];
  const smoke: Vista['smoke'] = [];
  const house = (x: number, y: number, roof: string, size: number) => {
    const bw = Math.round(6 * size);
    const wall = Math.round(3 * size);
    const top = Math.round(4 * size);
    dot(x - bw / 2 - 1, y - wall - 1, bw + 2, wall + 2, lit('#3A2A26', 0.2));
    dot(x - bw / 2, y - wall, bw, wall, lit('#E2C79C', 0.2));
    for (let k = 0; k < top; k += 1) {
      const rw = bw + 2 - Math.round((k / top) * bw * 0.7);
      dot(x - rw / 2 - 1, y - wall - k - 1, rw + 2, 1, lit('#3A2A26', 0.2));
      dot(x - rw / 2, y - wall - k - 1, rw, 1, lit(roof, 0.16));
    }
    lamps.push({ x: Math.round(x - bw / 4), y: Math.round(y - wall + 1), size: Math.max(1, Math.round(size)) });
    if (size > 0.9) smoke.push({ x: Math.round(x + bw / 3), y: Math.round(y - wall - top) });
  };
  const at = (fx: number, v: number): [number, number] => [mid + span * fx, horizon + v * depth];
  const roofs = ['#4E74B0', '#8A5FA8', '#3E8C62', '#C99A3C', '#B8483C'];
  // Far first: the lake hamlet, the square, the hero's cottage nearest
  const homes: Array<[number, number, number]> = [[0.02, 0.087, 0], [0.17, 0.086, 1], [0.0, 0.1, 2], [0.19, 0.101, 3], [0.03, 0.118, 0], [0.16, 0.121, 4], [0.22, 0.132, 4]];
  const plaza = at(0.095, 0.135);
  for (let y = -3; y <= 3; y += 1) dot(plaza[0] - 11 + Math.abs(y) * 2, plaza[1] + y, 22 - Math.abs(y) * 4, 1, lit(y % 2 ? '#E3CFA4' : '#D6BE90', 0.2));
  const lake = at(0.09, 0.088);
  for (let y = -2; y <= 2; y += 1) dot(lake[0] - 8 + Math.abs(y) * 2, lake[1] + y, 16 - Math.abs(y) * 4, 1, lit(y ? '#5AA6D2' : '#9AD2EA', 0.3));
  for (const [fx, v, roof] of homes) house(...at(fx, v), roofs[roof], Math.max(0.9, h / 230) * (0.75 + v * 2.4));
  dot(plaza[0] - 1, plaza[1] - 3, 3, 4, lit('#8FD3EE', 0.1));
  for (let k = 0; k < 9; k += 1) dot(...at(0.24 + hash2(k, 40) * 0.05 - 0.27 * (k % 2), 0.09 + hash2(k, 41) * 0.05), 2, 2, lit('#E9A0BE', 0.2));

  // The trail down through the meadow
  for (let y = Math.round(horizon + 0.15 * depth); y < horizon + 0.72 * depth; y += 1) {
    const v = near(y);
    const tw = Math.max(1, Math.round(v * 6));
    if (hash2(y, 8) > 0.12) dot(trail(v) - tw / 2, y, tw, 1, lit('#C6A36C', 0.5 * (1 - v) ** 2));
  }

  // Conifers, row upon row, small and pale far away
  const cone = (x: number, y: number, size: number, far: number, seed: number) => {
    const tall = Math.max(2, Math.round(size * 1.9));
    const tones = seed > 0.8 ? ['#2C5B3C', '#417A48', '#5F9A56'] : seed > 0.05 ? ['#214B36', '#31673F', '#4B8550'] : ['#8A4A26', '#B9682E', '#DB8F3E'];
    for (let k = 0; k < tall; k += 1) {
      const tier = size > 6 ? (k % 5) / 5 : 0;
      const half = Math.max(0.5, ((k + 1) / tall) * size * 0.56 + tier * size * 0.16 - 0.4);
      const x0 = Math.round(x - half);
      const bw = Math.max(1, Math.round(half * 2));
      dot(x0, y - tall + k, bw, 1, lit(tones[1], far));
      if (bw > 2) {
        dot(x0 + Math.ceil(bw * 0.62), y - tall + k, Math.floor(bw * 0.38), 1, lit(tones[0], far));
        if (k % 5 === 1 || size < 5) dot(x0, y - tall + k, Math.ceil(bw * 0.3), 1, lit(tones[2], far));
      }
      if (look.snow && (size > 6 ? k % 5 === 0 || k < 3 : k < tall * 0.4)) dot(x0, y - tall + k, Math.max(1, Math.ceil(bw * 0.62)), 1, lit('#EAF4FB', far));
    }
  };
  /** Would a tree this tall hide the river behind it? */
  const hides = (x: number, y: number, size: number) => [0, 0.7, 1.4, 2.1].some((k) => {
    const v = near(y - k * size);
    return v > 0.3 && Math.abs(x - river(v)) < riverHalf(v) + size * (0.6 - k * 0.2);
  });
  for (let y = horizon + 3, row = 0; y < h + 26; row += 1) {
    const v = near(y);
    const size = 1.4 + v * v * 17 + v * 3;
    for (let x = -size; x < w + size; x += size * (0.95 + hash2(row, Math.round(x)) * 0.75)) {
      const r = hash2(Math.round(x * 3), row);
      const clear = r > 0.9 || village(x, v) < 1.05 || meadow(x, v) < 1.05 || (v < 0.55 && x > shore(v) - 2 - v * 8)
        || hides(x, y, size) || (v < 0.74 && Math.abs(x - trail(v)) < size * 0.6 + 2)
        || Math.abs(x - mid + span * 0.3) < span * 0.075 && v < 0.08;
      if (!clear) cone(x, y + (r - 0.5) * size * 0.6, size * (0.8 + r * 0.45), 0.72 * (1 - v) ** 3, hash2(row, Math.round(x * 5)));
    }
    y += Math.max(1.4, size * 0.5);
  }
  return { image, look, night, horizon, haze, lamps, smoke };
}

/** Clouds below, smoke, lights and birds, over the painted view. */
export function drawVistaLife(ctx: CanvasRenderingContext2D, v: Vista, time: number) {
  const { w, h } = v.look;
  const dot = (x: number, y: number, bw: number, bh: number) => ctx.fillRect(Math.round(x), Math.round(y), bw, bh);
  if (v.night > 0.15) {
    v.lamps.forEach((l, i) => {
      const on = v.night * (0.85 + Math.sin(time * 3 + i * 2) * 0.1);
      ctx.fillStyle = '#FFB648';
      ctx.globalAlpha = on * 0.3;
      dot(l.x - 2, l.y - 1, l.size + 4, l.size + 2);
      ctx.fillStyle = '#FFE08A';
      ctx.globalAlpha = on;
      dot(l.x, l.y, l.size, l.size);
    });
  }
  ctx.fillStyle = css(mix(v.haze, [255, 255, 255], 0.5 * (1 - v.night)));
  for (const s of v.smoke) {
    for (let k = 0; k < 6; k += 1) {
      const t = (time * 0.13 + k / 6) % 1;
      ctx.globalAlpha = 0.6 * (1 - t);
      dot(s.x + Math.sin(t * 5 + s.x) * 1.4 + t * 5, s.y - t * 13, t > 0.5 ? 2 : 1, 1);
    }
  }
  // Long flat banks of cloud, the near ones larger and faster
  const pale = css(mix([255, 255, 255], [70, 84, 130], v.night * 0.82));
  const shade = css(mix([206, 222, 236], [46, 56, 98], v.night * 0.82));
  for (let k = 0; k < 7; k += 1) {
    const near = 0.1 + hash2(k * 7 + 2, 66) * 0.82;
    const size = 14 + near * 60;
    const y = v.horizon + near * near * (h - v.horizon) * 0.95 - 6;
    const x = ((((k * 0.381 + 0.12) % 1) * (w + size * 4) + time * (0.7 + near * 3.4)) % (w + size * 4)) - size * 2;
    ctx.globalAlpha = 0.5 + near * 0.26;
    for (let p = 0; p < 7; p += 1) {
      const px = x + (p - 3) * size * 0.3;
      const r = size * (0.12 + hash2(k * 9 + p, 61) * 0.13) * (1 - Math.abs(p - 2 - hash2(k, 62) * 2) * 0.17);
      for (let row = -Math.round(r); row <= 1; row += 1) {
        const half = Math.sqrt(Math.max(0, r * r - row * row)) * 1.7;
        ctx.fillStyle = row > -r * 0.3 ? shade : pale;
        dot(px - half, y + row, Math.round(half * 2), 1);
      }
    }
  }
  ctx.globalAlpha = 1;
  if (v.night < 0.5) {
    ctx.fillStyle = '#33415A';
    for (let k = 0; k < 5; k += 1) {
      const x = ((time * 7 + k * 9 + 60) % (w + 80)) - 40;
      const y = v.horizon * 0.72 + Math.abs(k - 2) * 4 + Math.sin(time * 0.7) * 3;
      const up = Math.floor(time * 3.4 + k * 0.7) % 2;
      dot(x, y, 1, 1);
      dot(x - 2, y - (up ? 1 : -1), 2, 1);
      dot(x + 1, y - (up ? 1 : -1), 2, 1);
    }
  }
}

/** The snowy ledge you sit on, `foot` being how high it stands at a point. */
export function getLedgeTop(x: number, w: number, h: number): number {
  const part = x / w;
  return h * (0.9 + Math.max(0, part - 0.42) * 0.34) + (noise(x * 2.2, 510) - 0.5) * 9 + (noise(x * 11, 520) - 0.5) * 3;
}
export function paintLedge(look: VistaLook, night: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = look.w;
  canvas.height = look.h;
  const ctx = canvas.getContext('2d')!;
  for (let x = 0; x < look.w; x += 1) {
    const top = Math.round(getLedgeTop(x, look.w, look.h));
    for (let y = top; y < look.h; y += 1) {
      const d = y - top;
      const lip = 5 + noise(x * 6, 530) * 7;
      const n = noise(x * 7, y * 12);
      const c = d < 1 ? '#FFFFFF' : d < lip ? (n > 0.6 ? '#DCE9F3' : '#F1F7FB') : d < lip + 1 ? '#2E363C' : n > 0.6 ? '#7C878C' : n > 0.35 ? '#5F6A70' : '#475157';
      ctx.fillStyle = css(mix(hex(c), [20, 28, 60], night * 0.66));
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
}
