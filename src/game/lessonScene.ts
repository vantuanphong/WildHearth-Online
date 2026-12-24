import { bake } from './scenery';

const paint = (key: string, rows: string[], tones: Record<string, string>) =>
  bake(key, rows[0].length, rows.length, '#2A170C', (x, y) => tones[rows[y][x]] ?? null);

const BUOY = [
  '....ff....',
  '....fff...',
  '....ffff..',
  '....fff...',
  '....p.....',
  '....p.....',
  '..rRRRr...',
  '.rRRRRrr..',
  '.wWWWWww..',
  '.wWWWWww..',
  '.rRRRRrr..',
  '..rrrrr...',
];

/** A float with a flag, which turns green once the hero has been round it. */
export function drawBuoy(ctx: CanvasRenderingContext2D, x: number, y: number, elapsed: number, passed: boolean) {
  const flag = passed ? '#7FB857' : '#F0B63E';
  const image = paint(`buoy-${passed}`, BUOY, { f: flag, p: '#7A4A26', r: '#9E3429', R: '#CE4B38', w: '#D8C9A8', W: '#FFF6E0' });
  const bob = Math.round(Math.sin(elapsed * 2.2) * 2);
  ctx.strokeStyle = 'rgba(222, 246, 252, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x - 1, y + 5, 15 + bob, 6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.drawImage(image, Math.round(x - image.width), Math.round(y + 8 - image.height * 2 + bob), image.width * 2, image.height * 2);
}

const BOX = [
  '....hhhhh....',
  '...h.....h...',
  'LLLLLLLLLLLLL',
  'LllllllllllLL',
  'DDDDDDgDDDDDD',
  'bbbbbbgbbbbbd',
  'bBBBBBBBBBBbd',
  'bbbbbbbbbbbbd',
  'ddddddddddddd',
];

export function drawBaitBox(ctx: CanvasRenderingContext2D, x: number, y: number) {
  const image = paint('bait-box', BOX, { h: '#B9BDB6', L: '#7FB0A4', l: '#5D9187', D: '#35584F', b: '#4A7A70', B: '#5D9187', d: '#35584F', g: '#F0B63E' });
  ctx.fillStyle = 'rgba(20, 16, 10, 0.32)';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(image, Math.round(x - image.width), Math.round(y + 4 - image.height * 2), image.width * 2, image.height * 2);
}
