/** Wooden signposts, put together pixel by pixel so that each board is as long as its name and points where it leads. */

export type SignWay = 'left' | 'right' | 'up' | 'down';

const LINE = '#2A1A12';
const TIP = 13;
const HIGH = 25;
/** Of one letter of the 16px pixel font. */
const LETTER = 6.4;
const POST_TOP = 34;
const FOOT = 24;

const isSide = (way: SignWay) => way === 'left' || way === 'right';

export function getSignWidth(text: string, way: SignWay): number {
  return Math.ceil(text.length * LETTER) + (isSide(way) ? 18 + TIP : 38);
}

/** The same number for the same place every time, 0 to 1. */
const grain = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Pointing up. Turned over for down. */
const ARROW = ['....X....', '...XXX...', '..XXXXX..', '.XXXXXXX.', 'XXXXXXXXX', '...XXX...', '...XXX...', '...XXX...', '...XXX...'];

const boards = new Map<string, HTMLCanvasElement>();

function makeBoard(w: number, way: SignWay, seed: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = HIGH;
  const ctx = canvas.getContext('2d')!;
  const middle = (HIGH - 1) / 2;
  // How far in the wood begins on each row: a sawn point, or an end that has split a little
  const chip = (y: number, end: number) => (y === 0 || y === HIGH - 1 ? 2 : [0, 1, 0, 0, 2, 0][Math.floor(y / 3 + end * 2 + seed) % 6]);
  const point = (y: number) => Math.floor((Math.abs(y - middle) / middle) * TIP);
  const from = (y: number) => (way === 'left' ? point(y) : chip(y, 0));
  const to = (y: number) => w - 1 - (way === 'right' ? point(y) : chip(y, 1));
  const inside = (x: number, y: number) => y >= 0 && y < HIGH && x >= from(y) && x <= to(y);

  for (let y = 0; y < HIGH; y += 1) {
    for (let x = from(y); x <= to(y); x += 1) {
      const edge = !inside(x - 2, y) || !inside(x + 2, y) || !inside(x, y - 2) || !inside(x, y + 2);
      if (edge) ctx.fillStyle = LINE;
      else if (!inside(x, y - 3)) ctx.fillStyle = '#EBC58B';
      else if (!inside(x, y + 4)) ctx.fillStyle = '#8A5730';
      else ctx.fillStyle = '#CB9A5E';
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // Grain: long broken lines, kept faint behind the letters
  for (const y of [5, 8, 12, 16, 19]) {
    let x = 4 + Math.floor(grain(y, seed) * 10);
    while (x < w - 6) {
      const run = 6 + Math.floor(grain(x, y + seed) * 20);
      ctx.fillStyle = grain(x + 3, y) > 0.35 ? '#BD8A50' : '#D8AB70';
      for (let i = 0; i < run; i += 1) if (inside(x + i - 3, y) && inside(x + i + 3, y)) ctx.fillRect(x + i, y, 1, 1);
      x += run + 5 + Math.floor(grain(y, x) * 14);
    }
  }
  // A crack running in from the blunt end
  const blunt = way === 'left' ? -1 : 1;
  const start = blunt === 1 ? 2 : w - 3;
  ctx.fillStyle = '#7A4A28';
  for (let i = 0; i < 7; i += 1) ctx.fillRect(start + i * blunt, 17 + (i > 3 ? 1 : 0), 1, 1);
  return canvas;
}

let post: HTMLCanvasElement | null = null;

/** The post with stones and grass around its foot, seen from the middle of the ground line. */
function getPost(): HTMLCanvasElement {
  if (post) return post;
  post = document.createElement('canvas');
  post.width = 34;
  post.height = POST_TOP + FOOT;
  const ctx = post.getContext('2d')!;
  const px = (color: string, x: number, y: number, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const tall = POST_TOP + FOOT - 4;
  // Sawn off at a slant
  for (let x = 0; x < 11; x += 1) px(LINE, 12 + x, Math.floor(x / 3), 1, tall - Math.floor(x / 3));
  for (let x = 0; x < 7; x += 1) {
    const top = 2 + Math.floor((x + 2) / 3);
    px(['#B98550', '#A87340', '#99653A', '#99653A', '#8A5730', '#7A4A28', '#673C20'][x], 14 + x, top, 1, tall - top);
    px('#E3BC82', 14 + x, top, 1, 2);
  }
  for (const [x, y, h] of [[16, 30, 6], [18, 38, 7], [15, 44, 5], [17, 8, 4]]) px('#7A4A28', x, y, 1, h);
  const stone = (x: number, y: number, w: number, h: number) => {
    px(LINE, x + 1, y, w - 2, h);
    px(LINE, x, y + 1, w, h - 2);
    px('#8D8B85', x + 1, y + 1, w - 2, h - 2);
    px('#B9B6AC', x + 1, y + 1, w - 4, 2);
    px('#6A6862', x + 2, y + h - 2, w - 3, 1);
  };
  stone(7, tall - 6, 9, 7);
  stone(20, tall - 5, 8, 6);
  stone(14, tall - 3, 8, 6);
  for (const [x, h, tone] of [[4, 6, '#3F7A33'], [6, 8, '#569943'], [8, 5, '#3F7A33'], [26, 5, '#3F7A33'], [28, 8, '#569943'], [30, 5, '#3F7A33']] as const) {
    px(tone, x, tall + 2 - h, 1, h);
    px(tone, x + 1, tall + 4 - h, 1, h - 2);
  }
  return post;
}

/** x, y: the middle of the board's lower edge, 22 above the ground. */
export function drawSignpost(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, way: SignWay) {
  const w = getSignWidth(text, way);
  const key = `${w}${way}`;
  let board = boards.get(key);
  if (!board) {
    board = makeBoard(w, way, w % 7);
    boards.set(key, board);
  }
  ctx.fillStyle = 'rgba(24, 18, 10, 0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + 21, 15, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(getPost(), x - 17, y - POST_TOP);
  const left = Math.round(x - w / 2);
  const top = y - HIGH + 2;
  ctx.drawImage(board, left, top);

  // Nailed to the post, above and below the letters
  for (const at of [top + 3, top + HIGH - 5]) {
    ctx.fillStyle = '#4A3A33';
    ctx.fillRect(x - 1, at, 2, 2);
    ctx.fillStyle = '#D9D2C3';
    ctx.fillRect(x - 1, at, 1, 1);
  }

  let start = left + (way === 'left' ? TIP + 7 : 11);
  if (!isSide(way)) {
    for (const [light, shift] of [[true, 1], [false, 0]] as const) {
      ctx.fillStyle = light ? '#E8C08A' : '#3A2010';
      ARROW.forEach((row, i) => {
        const at = top + 8 + shift + (way === 'up' ? i : 8 - i);
        for (const run of row.matchAll(/X+/g)) ctx.fillRect(start + run.index, at, run[0].length, 1);
      });
    }
    start += 16;
  }
  ctx.font = '16px "VT323", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // Cut into the wood: light catches the lower lip
  ctx.fillStyle = '#E8C08A';
  ctx.fillText(text, start, top + 18);
  ctx.fillStyle = '#3A2010';
  ctx.fillText(text, start, top + 17);
}

let notices: HTMLCanvasElement | null = null;

/** The village notice board: 74 by 80, its feet on row 76. */
export function getNoticeBoard(): HTMLCanvasElement {
  if (notices) return notices;
  notices = document.createElement('canvas');
  notices.width = 74;
  notices.height = 80;
  const ctx = notices.getContext('2d')!;
  const px = (color: string, x: number, y: number, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  for (const x of [11, 54]) {
    px(LINE, x, 18, 9, 58);
    px('#B98550', x + 2, 18, 2, 56);
    px('#99653A', x + 4, 18, 2, 56);
    px('#673C20', x + 6, 18, 1, 56);
    px('#7A4A28', x + 3, 60, 1, 7);
    // Stones wedged round the foot
    for (const [dx, w, h] of [[-4, 7, 6], [6, 7, 5], [1, 7, 5]]) {
      px(LINE, x + dx, 77 - h, w, h);
      px('#8D8B85', x + dx + 1, 78 - h, w - 2, h - 2);
      px('#B9B6AC', x + dx + 1, 78 - h, w - 3, 1);
    }
  }
  // Boards in a frame
  px(LINE, 5, 20, 64, 38);
  px('#CB9A5E', 7, 22, 60, 34);
  px('#EBC58B', 7, 22, 60, 1);
  px('#8A5730', 7, 54, 60, 2);
  px(LINE, 10, 25, 54, 28);
  px('#8C5C36', 11, 26, 52, 26);
  for (const y of [34, 43]) {
    px('#6B4225', 11, y, 52, 1);
    px('#A06C42', 11, y + 1, 52, 1);
  }
  for (const [x, y, w] of [[13, 30, 9], [40, 39, 12], [24, 48, 14], [50, 29, 8]]) px('#7D5030', x, y, w, 1);
  for (const [x, y] of [[8, 23], [64, 23], [8, 52], [64, 52]]) px('#4A3A33', x, y, 2, 2);

  const paper = (x: number, y: number, w: number, h: number, tone = '#F6E7C1') => {
    px('#5A3820', x + 1, y + 1, w, h);
    px(tone, x, y, w, h);
    px('#D9BF8C', x, y + h - 1, w, 1);
    px('#C93A2B', x + Math.floor(w / 2) - 1, y - 1, 2, 2);
  };
  const lines = (x: number, y: number, widths: number[]) => widths.forEach((w, i) => px('#9A7650', x, y + i * 2, w, 1));
  // A list of chores, a drawing of a slime with what it is worth, a sealed letter, and a torn-off corner
  paper(14, 29, 14, 19);
  lines(16, 33, [10, 8, 10, 6]);
  px('#C93A2B', 22, 42, 4, 4);
  px('#E8705C', 22, 42, 2, 1);
  paper(31, 28, 14, 16, '#FFF3D4');
  px('#4F9E63', 35, 33, 6, 1);
  px('#4F9E63', 34, 34, 8, 4);
  px('#2F6B45', 34, 38, 8, 1);
  px('#23402C', 36, 35);
  px('#23402C', 39, 35);
  px('#9A7650', 35, 41, 6, 1);
  paper(48, 30, 12, 13);
  lines(50, 34, [8, 6, 8]);
  px('#8C5C36', 58, 41, 2, 2);
  px('#D9BF8C', 57, 41, 1, 1);
  paper(35, 47, 8, 4);
  paper(51, 47, 9, 4, '#E9D6A8');

  // Shingled roof, steep enough for rain
  for (let y = 0; y < 21; y += 1) {
    const half = Math.min(36, 5 + Math.floor(y / 2) * 3 + (y % 2));
    for (let x = 37 - half; x < 37 + half; x += 1) {
      const rim = x < 39 - half || x >= 35 + half || y < 2 || y > 18;
      const row = Math.floor((y - 2) / 4);
      const along = x + (row % 2) * 4 + 80;
      const tile = Math.floor(along / 8);
      if (rim) px(LINE, x, y);
      else if (along % 8 === 0 || (y - 2) % 4 === 3) px('#7E2F22', x, y);
      else px((y - 2) % 4 === 0 ? '#DE7E57' : grain(tile, row) > 0.55 ? '#C25B3E' : '#AF4A33', x, y);
    }
  }
  // Moss on one side
  for (const [x, y, w] of [[10, 17, 6], [13, 14, 4], [17, 17, 3], [12, 16, 5]]) px('#6E9A45', x, y, w, 1);
  return notices;
}

/** A bed nobody has dug yet: tall weeds, a few stones, the corners staked out. */
const wild: HTMLCanvasElement[] = [];
export function getWildPlot(index: number): HTMLCanvasElement {
  const kind = index % 4;
  if (wild[kind]) return wild[kind];
  const canvas = document.createElement('canvas');
  canvas.width = 52;
  canvas.height = 56;
  const ctx = canvas.getContext('2d')!;
  const px = (color: string, x: number, y: number, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  // Uneven patch of green
  for (let y = 7; y < 54; y += 1) {
    const off = Math.abs(y - 30) / 24;
    const round = Math.floor(off ** 4 * 11);
    const l = 3 + round + Math.floor(grain(y >> 1, kind) * 4);
    const r = 49 - round - Math.floor(grain(kind + 9, y >> 1) * 4);
    for (let x = l; x < r; x += 1) {
      const rim = x < l + 1 || x >= r - 1;
      px(rim ? '#46702F' : ['#5C8A3E', '#5C8A3E', '#5C8A3E', '#669645', '#527C39'][Math.floor(grain((x >> 1) + kind * 50, y >> 1) * 5)], x, y);
    }
  }
  for (let i = 0; i < 13; i += 1) {
    const x = 8 + grain(i, kind + 1) * 36;
    const y = 18 + (i / 13) * 32;
    const h = 5 + Math.floor(grain(i, kind + 5) * 5);
    px('#2F5426', x - 3, y, 7, 1);
    px('#3C6B2D', x, y - h, 1, h);
    px('#7DB04E', x - 2, y - h + 2, 1, h - 2);
    px('#4F8237', x + 2, y - h + 3, 1, h - 3);
    if (i % 5 === kind) {
      px('#F4EBC8', x - 1, y - h - 2, 3, 3);
      px('#E2B23E', x, y - h - 1);
    }
  }
  // One stone in the way, low and lopsided
  const x = Math.round(10 + grain(kind + 20, 1) * 20);
  const y = 20 + kind * 6;
  [[4, 5], [2, 9], [1, 12], [0, 14], [0, 14], [0, 14], [1, 12]].forEach(([from, w], row) => {
    px('#4A4742', x + from, y + row, w, 1);
    if (row > 0 && row < 6) px(row < 3 ? '#B9B6AC' : row < 5 ? '#94918A' : '#74716A', x + from + 1, y + row, w - 2, 1);
  });
  px('#94918A', x + 9, y + 2, 3, 1);
  for (const dx of [-1, 3, 12]) px('#4F8237', x + dx, y + 4, 1, 4);
  for (const [cx, cy] of [[1, 2], [47, 2], [1, 45], [47, 45]]) {
    px(LINE, cx, cy, 4, 10);
    px('#B98550', cx + 1, cy + 1, 1, 8);
    px('#8A5730', cx + 2, cy + 1, 1, 8);
  }
  wild[kind] = canvas;
  return canvas;
}
