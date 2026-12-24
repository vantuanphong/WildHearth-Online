/** Tiling noise in a lookup table, so whole landscapes can be shaded without a hitch. */
const SIZE = 256;

export function hash2(x: number, y: number): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const table = (() => {
  const out = new Float32Array(SIZE * SIZE);
  let amp = 0.5;
  let sum = 0;
  for (let cell = 64, octave = 0; octave < 5; octave += 1, cell /= 2, amp /= 2) {
    const n = SIZE / cell;
    sum += amp;
    for (let y = 0; y < SIZE; y += 1) {
      for (let x = 0; x < SIZE; x += 1) {
        const gx = Math.floor(x / cell);
        const gy = Math.floor(y / cell);
        let fx = (x % cell) / cell;
        let fy = (y % cell) / cell;
        fx = fx * fx * (3 - 2 * fx);
        fy = fy * fy * (3 - 2 * fy);
        const at = (i: number, j: number) => hash2((i % n) + octave * 91, (j % n) + octave * 57);
        const top = at(gx, gy) * (1 - fx) + at(gx + 1, gy) * fx;
        const bottom = at(gx, gy + 1) * (1 - fx) + at(gx + 1, gy + 1) * fx;
        out[y * SIZE + x] += amp * (top * (1 - fy) + bottom * fy);
      }
    }
  }
  // Bend the noise by itself, otherwise its square grid shows in every patch
  const straight = out.slice();
  const read = (x: number, y: number) => straight[((Math.round(y) & 255) << 8) | (Math.round(x) & 255)];
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      out[y * SIZE + x] = read(x + (read(x + 71, y + 13) - 0.5) * 110, y + (read(x + 17, y + 139) - 0.5) * 110);
    }
  }
  let min = 1;
  let max = 0;
  for (let i = 0; i < out.length; i += 1) {
    out[i] /= sum;
    min = Math.min(min, out[i]);
    max = Math.max(max, out[i]);
  }
  for (let i = 0; i < out.length; i += 1) out[i] = (out[i] - min) / (max - min);
  return out;
})();

/** Cloudy noise from 0 to 1. One feature is roughly 60 units wide; it repeats every 256. */
export function noise(x: number, y: number): number {
  return table[((Math.floor(y) & 255) << 8) | (Math.floor(x) & 255)];
}

/** The same noise as a white texture whose alpha runs from `from` (clear) to `to` (solid). */
export function noiseTexture(color: [number, number, number], from: number, to: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(SIZE, SIZE);
  for (let i = 0; i < table.length; i += 1) {
    const a = Math.max(0, Math.min(1, (table[i] - from) / (to - from)));
    image.data[i * 4] = color[0];
    image.data[i * 4 + 1] = color[1];
    image.data[i * 4 + 2] = color[2];
    image.data[i * 4 + 3] = a * a * (3 - 2 * a) * 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}
