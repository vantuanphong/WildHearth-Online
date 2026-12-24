/** Repaints one part of a sprite: every pixel in the hue, saturation, lightness and height range. */
export interface SpriteTint {
  /** Degrees. A start above the end wraps through red. */
  hue: [number, number];
  sat: number;
  light: [number, number];
  /** Fraction of the sprite's height, from the top. */
  y: [number, number];
  to: string;
}

function toHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function toRgb(h: number, s: number, l: number): [number, number, number] {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return [f(0), f(8), f(4)];
}

export function tintSprite(sprite: HTMLCanvasElement, tints: SpriteTint[]): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = sprite.width;
  out.height = sprite.height;
  const ctx = out.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(sprite, 0, 0);
  const image = ctx.getImageData(0, 0, out.width, out.height);
  const px = image.data;

  for (const tint of tints) {
    const [h0, h1] = tint.hue;
    const hits: Array<[index: number, light: number]> = [];
    let total = 0;
    for (let y = Math.floor(tint.y[0] * out.height); y < Math.ceil(tint.y[1] * out.height); y += 1) {
      for (let x = 0; x < out.width; x += 1) {
        const i = (y * out.width + x) * 4;
        if (px[i + 3] < 20) continue;
        const [h, s, l] = toHsl(px[i], px[i + 1], px[i + 2]);
        const inHue = h0 <= h1 ? h >= h0 && h <= h1 : h >= h0 || h <= h1;
        if (!inHue || s < tint.sat || l < tint.light[0] || l > tint.light[1]) continue;
        hits.push([i, l]);
        total += l;
      }
    }
    if (hits.length === 0) continue;
    // Keep the shading: shift every pixel by the same factor around the new colour
    const [h, s, l] = toHsl(
      parseInt(tint.to.slice(1, 3), 16),
      parseInt(tint.to.slice(3, 5), 16),
      parseInt(tint.to.slice(5, 7), 16)
    );
    const scale = l / (total / hits.length);
    for (const [i, light] of hits) {
      const [r, g, b] = toRgb(h, s, Math.min(0.96, light * scale));
      px[i] = r;
      px[i + 1] = g;
      px[i + 2] = b;
    }
  }
  ctx.putImageData(image, 0, 0);
  return out;
}
