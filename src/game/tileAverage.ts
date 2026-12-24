type Rgb = [number, number, number];

const averages = new WeakMap<HTMLCanvasElement, Rgb>();
const originals = new WeakMap<HTMLCanvasElement, CanvasImageSource>();

/** The picture a tile was made from. Reading that is quick; reading a canvas back makes the graphics card finish everything first. */
export const rememberOriginal = (tile: HTMLCanvasElement, from: CanvasImageSource) => originals.set(tile, from);

export function readPixels(picture: HTMLCanvasElement): ImageData {
  const c = document.createElement('canvas');
  c.width = picture.width;
  c.height = picture.height;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(originals.get(picture) ?? picture, 0, 0);
  return ctx.getImageData(0, 0, c.width, c.height);
}

/** The one colour a tile comes down to from far away. */
export function getAverage(tile: HTMLCanvasElement): Rgb {
  const known = averages.get(tile);
  if (known) return known;
  const { data } = readPixels(tile);
  const sum = [0, 0, 0];
  for (let i = 0; i < data.length; i += 4) for (let k = 0; k < 3; k += 1) sum[k] += data[i + k];
  const average = sum.map((v) => Math.round((v * 4) / data.length)) as Rgb;
  averages.set(tile, average);
  return average;
}
