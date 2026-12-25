import { FurnitureSpriteKey, LoadedSpriteKey, getLoadedSprite } from './assetLoader';
import { Light } from './lighting';
import { noise } from './noise';
import { getCrystalImage } from './scenery';
import { LanguageCode } from './types';
import { SEA_HOUSES } from './islanders';
import { HOUSES, HOUSE_IDS, NpcService } from './village';

/** What a piece of furniture does: opens a screen, puts the hero to bed, gives seeds, or says something. */
export type FurnitureUse = { open: NpcService } | { sleep: true } | { seeds: true } | { sit: true } | { say: [string, string] };

export interface Furniture {
  sprite: Extract<LoadedSpriteKey, FurnitureSpriteKey | 'slime' | 'sheep' | 'fox' | 'flowerPot' | 'berryBush' | 'blueberryBush' | 'barrel'>;
  /** Middle of the foot. Things on the wall hang with their foot above the floor line, y < 0. */
  x: number;
  y: number;
  h: number;
  /** English, then Vietnamese. */
  label?: [string, string];
  use?: FurnitureUse;
}

export interface Room {
  id: string;
  /** Floor size. x runs 0..w and y runs 0 (back wall) .. h (front wall). */
  w: number;
  h: number;
  /** English, then Vietnamese. */
  name: [string, string];
  wall: string;
  /** Panes for walls, stone underfoot and beds of soil. */
  glass?: { beds: Array<{ x: number; y: number; w: number; h: number }> };
  /** Bare rock, lit by what grows out of it. */
  cave?: { crystals: Array<{ x: number; y: number; h: number; color: string; glow: string }> };
  rug?: { x: number; y: number; w: number; h: number; color: string; trim: string };
  furniture: Furniture[];
}

export interface Door {
  id: string;
  x: number;
  y: number;
}

const HOME = { x: 136, y: 720 };

export const DOORS: Door[] = [
  { id: 'home', ...HOME },
  ...HOUSES.map((h, i) => ({ id: HOUSE_IDS[i], x: h.x, y: h.y })),
  ...SEA_HOUSES.map(({ id, x, y }) => ({ id, x, y })),
  { id: 'greenhouse', x: 572, y: 666 },
  { id: 'grotto', x: 1104, y: -4772 },
];

/** The front door within reach, if any. */
export function getDoorAt(x: number, y: number): Door | null {
  return DOORS.find((d) => Math.abs(d.x - x) < 38 && y > d.y - 12 && y < d.y + 46) ?? null;
}

const CHAIR: [[string, string], FurnitureUse] = [['Sit down', 'Ngồi nghỉ'], { sit: true }];
const at = (sprite: Furniture['sprite'], x: number, y: number, h: number, label?: [string, string], use?: FurnitureUse): Furniture =>
  ({ sprite, x, y, h, label, use });

const say = (en: string, vi: string): FurnitureUse => ({ say: [en, vi] });
const RED = { color: '#A8443A', trim: '#E3B25A' };
const BLUE = { color: '#3F6E8C', trim: '#D9C79A' };
const GREEN = { color: '#55794A', trim: '#E0C987' };
const PURPLE = { color: '#6A4E8A', trim: '#D8B65C' };

const TEAL = { color: '#3FA7B8', glow: '#B8F4F2' };
const VIOLET = { color: '#7D68C4', glow: '#DCCBFF' };

const VILLAGE: Record<string, Omit<Room, 'id'>> = {
  grotto: {
    w: 340, h: 190, name: ['Cave behind the falls', 'Hang sau thác'], wall: '#4B5A68',
    cave: { crystals: [{ x: 30, y: 12, h: 58, ...TEAL }, { x: 118, y: 8, h: 40, ...VIOLET }, { x: 208, y: 10, h: 66, ...TEAL }, { x: 322, y: 100, h: 44, ...VIOLET }, { x: 18, y: 150, h: 48, ...TEAL }] },
    furniture: [
      at('inBed', 288, 78, 78, ['Bed', 'Giường'], say('Moss under a wool blanket. Dry, somehow.', 'Rêu lót dưới chăn len. Vậy mà khô ráo.')),
      at('inBasket', 74, 34, 32, ['Basket', 'Giỏ'], say('Smoked salmon, wrapped in leaves.', 'Cá hồi hun khói gói lá.')),
      at('inShelf', 162, 16, 84, ['Notebooks', 'Sổ tay'], say('"Day 212. Eleven steps. Then the river remembered me."', '"Ngày 212. Mười một bước. Rồi con sông nhớ ra mình."')),
      at('inBarrels', 300, 172, 44),
    ],
  },
  greenhouse: {
    w: 330, h: 190, name: ['Greenhouse', 'Nhà kính'], wall: '#A9D6DC',
    glass: { beds: [{ x: 76, y: 38, w: 124, h: 30 }, { x: 254, y: 38, w: 124, h: 30 }, { x: 165, y: 116, w: 150, h: 34 }] },
    furniture: [
      at('berryBush', 46, 40, 40), at('berryBush', 106, 40, 40), at('blueberryBush', 224, 40, 40), at('blueberryBush', 284, 40, 40),
      at('flowerPot', 118, 120, 32), at('inPlant', 150, 120, 44), at('flowerPot', 182, 120, 32), at('inPlant', 212, 120, 44),
      at('inWorkbench', 46, 126, 50, ['Gather seeds', 'Lấy hạt giống'], { seeds: true }),
      at('barrel', 300, 130, 38, ['Water barrel', 'Thùng nước'], say('Rainwater, a little warm.', 'Nước mưa, hơi âm ấm.')),
      at('flowerPot', 22, 178, 30), at('flowerPot', 308, 178, 30),
    ],
  },
  maple: {
    w: 320, h: 190, name: ["Maple's house", 'Nhà bà Maple'], wall: '#C9A98A', rug: { x: 160, y: 116, w: 120, h: 62, ...PURPLE },
    furniture: [
      at('inWindow', 88, -18, 42), at('inWindow', 226, -18, 42),
      at('inBed', 40, 74, 82, ['Bed', 'Giường'], say('The quilt smells of dried lavender.', 'Chăn thơm mùi oải hương khô.')),
      at('inShelf', 156, 16, 92, ['Old books', 'Tủ sách cũ'], say('"The first hearth was lit beside the great cherry tree."', '"Bếp lửa đầu tiên được nhóm bên gốc anh đào lớn."')),
      at('inWheel', 282, 40, 58, ['Cart wheel', 'Bánh xe cũ'], say('From the cart that brought the first villagers here.', 'Của chiếc xe chở những người đầu tiên tới làng.')),
      at('inTable', 160, 118, 50, ['Quests', 'Nhiệm vụ'], { open: 'quests' }),
      at('inChair', 112, 122, 44, ...CHAIR), at('inPlant', 300, 176, 44), at('inPlant', 20, 176, 44),
    ],
  },
  hana: {
    w: 330, h: 180, name: ["Hana's kitchen", 'Bếp của Hana'], wall: '#D6B68C', rug: { x: 210, y: 122, w: 104, h: 54, ...RED },
    furniture: [
      at('inWindow', 160, -18, 42),
      at('inStove', 64, 26, 100, ['Cook', 'Nấu ăn'], { open: 'kitchen' }),
      at('inCounter', 222, 26, 60, ['Worktop', 'Bàn bếp'], say('Carrots, chopped very evenly.', 'Cà rốt thái đều tăm tắp.')),
      at('inBarrels', 296, 30, 50, ['Stores', 'Đồ dự trữ'], say('Flour, salted fish and pickles.', 'Bột mì, cá muối với dưa chua.')),
      at('inTable', 210, 124, 50), at('inChair', 164, 128, 44, ...CHAIR), at('inPlant', 22, 168, 42),
    ],
  },
  otto: {
    w: 320, h: 180, name: ["Otto's workshop", 'Xưởng của Otto'], wall: '#BE9A72',
    furniture: [
      at('inWindow', 156, -18, 42),
      at('inWorkbench', 70, 30, 60, ['Improve your house', 'Sửa nhà'], { open: 'home' }),
      at('inBarrels', 144, 26, 48, ['Barrels', 'Thùng gỗ'], say('Nails, sorted by size.', 'Đinh, xếp theo từng cỡ.')),
      at('inWardrobe', 224, 18, 86, ['Wardrobe', 'Tủ áo'], say('Six identical green shirts.', 'Sáu cái áo xanh y như nhau.')),
      at('inBed', 278, 112, 82, ['Bed', 'Giường'], say('He built it himself. It does not creak.', 'Otto tự đóng, nằm không kêu cót két.')),
      at('inChair', 80, 112, 44, ...CHAIR), at('inChest', 34, 168, 38, ['Chest', 'Rương'], say('Locked. Otto keeps the key.', 'Khoá rồi. Otto giữ chìa.')),
    ],
  },
  iris: {
    w: 310, h: 180, name: ["Iris's study", 'Phòng của Iris'], wall: '#8D86A8', rug: { x: 155, y: 112, w: 128, h: 70, ...PURPLE },
    furniture: [
      at('inShelf', 44, 16, 92, ['Spell books', 'Sách phép'], say('"Leaf burns. Water carries lightning."', '"Lá thì cháy. Nước thì dẫn sét."')),
      at('inShelf', 112, 16, 92), at('inWindow', 176, -18, 42),
      at('inWardrobe', 244, 18, 86, ['Wardrobe', 'Tủ áo'], say('Something inside is humming.', 'Có gì trong tủ đang ngân nga.')),
      at('inCardtable', 155, 116, 54, ['Skill cards', 'Thẻ kỹ năng'], { open: 'deck' }),
      at('inPlant', 290, 168, 44), at('inChest', 28, 166, 38, ['Chest', 'Rương'], say('Blank cards, ready to paint.', 'Toàn thẻ trắng chờ vẽ.')),
    ],
  },
  lila: {
    w: 310, h: 180, name: ["Lila's house", 'Nhà của Lila'], wall: '#A9BE8C', rug: { x: 178, y: 118, w: 116, h: 60, ...GREEN },
    furniture: [
      at('inWindow', 110, -18, 42), at('inWindow', 206, -18, 42),
      at('inBed', 40, 74, 82, ['Bed', 'Giường'], say('Covered in fur of four colours.', 'Dính lông đủ bốn màu.')),
      at('inBasket', 150, 34, 34, ['Your pets', 'Thú cưng'], { open: 'pets' }),
      at('slime', 132, 62, 24),
      at('inBasket', 214, 34, 34), at('fox', 226, 66, 34),
      at('inCounter', 276, 30, 54, ['Pet food', 'Đồ ăn cho thú'], say('Three bowls, three names.', 'Ba cái bát, ba cái tên.')),
      at('sheep', 178, 122, 34, ['Pet the sheep', 'Vuốt cừu'], say('Baa.', 'Bê ê ê.')),
      at('inPlant', 290, 168, 44),
    ],
  },
  finn: {
    w: 300, h: 176, name: ["Finn's hut", 'Nhà của Finn'], wall: '#8FA9AE', rug: { x: 150, y: 112, w: 96, h: 50, ...BLUE },
    furniture: [
      at('inRack', 90, 0, 60, ['Trade fish', 'Mua bán cá'], { open: 'shop' }), at('inWindow', 166, -18, 42),
      at('inBarrels', 36, 32, 50, ['Barrels', 'Thùng gỗ'], say('Do not open. Bait.', 'Đừng mở. Mồi câu đó.')),
      at('inBed', 260, 76, 82, ['Bed', 'Giường'], say('There is sand in the sheets.', 'Ga giường toàn cát.')),
      at('inTable', 150, 114, 48), at('inChair', 104, 118, 44, ...CHAIR),
      at('inChest', 32, 164, 38, ['Chest', 'Rương'], say('A map with one corner torn off.', 'Tấm bản đồ rách mất một góc.')),
    ],
  },
  orla: {
    w: 300, h: 180, name: ["Orla's house", 'Nhà của Orla'], wall: '#A9B7BC', rug: { x: 158, y: 116, w: 112, h: 58, ...BLUE },
    furniture: [
      at('inShelf', 44, 16, 92, ['Log books', 'Sổ trực đèn'], say('"Lamp lit at dusk. Fog. Nobody came." Forty years of it.', '"Chập tối thắp đèn. Sương mù. Không ai tới." Bốn chục năm trang nào cũng vậy.')),
      at('inWindow', 122, -18, 42), at('inWindow', 196, -18, 42),
      at('inBed', 260, 76, 82, ['Bed', 'Giường'], say('Made up for the day. Orla sleeps when the sun is up.', 'Trải sẵn cho ban ngày. Trời sáng Orla mới ngủ.')),
      at('inTable', 158, 118, 50, ['Sea chart', 'Hải đồ'], say('The reef is drawn in seven colours. West of it there is only the word "no".', 'Rạn san hô tô đủ bảy màu. Phía tây rạn chỉ ghi đúng một chữ "đừng".')),
      at('inChair', 110, 122, 44, ...CHAIR),
      at('inBarrels', 34, 162, 46, ['Lamp oil', 'Dầu đèn'], say('Enough for one winter.', 'Đủ thắp một mùa đông.')),
    ],
  },
  bo: {
    w: 320, h: 180, name: ["Bo's workshop", 'Xưởng của Bo'], wall: '#C2A27C',
    furniture: [
      at('inWorkbench', 72, 30, 60, ['Workbench', 'Bàn thợ'], say('Tar, oakum, and half a rudder.', 'Nhựa đường, xơ dừa với nửa cái bánh lái.')),
      at('inWindow', 158, -18, 42),
      at('inWheel', 214, 36, 60, ["Ship's wheel", 'Bánh lái tàu'], say('From the Kestrel. It still turns to starboard on its own.', 'Của tàu Chim Cắt. Để yên nó vẫn tự quay qua phải.')),
      at('inBed', 280, 108, 82, ['Bed', 'Giường'], say('Bolted to the floor, just in case.', 'Bắt vít xuống sàn cho chắc ăn.')),
      at('inTable', 142, 120, 48), at('inChair', 96, 124, 44, ...CHAIR),
      at('inBarrels', 34, 164, 46, ['Nails', 'Đinh'], say('Copper ones. Iron rusts out here.', 'Đinh đồng đó. Ngoài này đinh sắt gỉ hết.')),
    ],
  },
  runa: {
    w: 320, h: 184, name: ["Runa's house", 'Nhà của Runa'], wall: '#B9A98A', rug: { x: 186, y: 120, w: 112, h: 58, ...GREEN },
    furniture: [
      at('inStove', 60, 26, 100, ['Cook', 'Nấu ăn'], { open: 'kitchen' }),
      at('inRack', 136, 0, 60, ['Trade fish', 'Mua bán cá'], { open: 'shop' }), at('inWindow', 208, -18, 42),
      at('inBed', 280, 76, 82, ['Bed', 'Giường'], say('Smells of smoke and salt.', 'Mùi khói với mùi muối biển.')),
      at('inTable', 186, 122, 50), at('inChair', 138, 126, 44, ...CHAIR),
      at('inBasket', 36, 168, 32, ["Pip's treasures", 'Kho báu của Pip'], say('Nine shells, a bent spoon and one shoe.', 'Chín vỏ sò, một cái muỗng cong và một chiếc giày.')),
    ],
  },
};

/** Where people stand when they are at home: the owner first, then the children. */
export function getHomeSpots(room: Room): Array<{ x: number; y: number }> {
  return [{ x: room.w * 0.74, y: room.h - 50 }, { x: room.w * 0.3, y: room.h - 34 }, { x: room.w * 0.2, y: room.h - 62 }];
}

/** The hero's own house fills up as it is improved. */
function getHome(level: number): Omit<Room, 'id'> {
  const w = 300 + level * 24;
  const furniture = [
    at('inWindow', 96, -18, 42),
    at('inBed', 42, 76, 84, ['Sleep until morning', 'Ngủ tới sáng'], { sleep: true }),
    at('inStove', w - 58, 26, 100, ['Cook', 'Nấu ăn'], { open: 'kitchen' }),
    at('inChest', 124, 24, 40, ['Improve your house', 'Sửa nhà'], { open: 'home' }),
    at('inTable', w / 2 + 16, 116, 50),
    at('inChair', w / 2 - 32, 120, 44, ...CHAIR),
    at('inBasket', 36, 166, 34, ['Your pets', 'Thú cưng'], { open: 'pets' }),
    at('inTv', w - 62, 150, 50, ['Watch the forecast', 'Xem dự báo thời tiết'], { open: 'tv' }),
  ];
  if (level >= 2) furniture.push(at('inShelf', 172, 16, 92, ['Skill cards', 'Thẻ kỹ năng'], { open: 'deck' }), at('inPlant', w - 22, 176, 44));
  if (level >= 3) furniture.push(at('inWardrobe', 232, 18, 80, ['Wardrobe', 'Tủ áo'], say('Three cloaks, all alike.', 'Ba cái áo choàng y chang nhau.')));
  if (level >= 4) furniture.push(at('inWheel', w - 34, 104, 56), at('inPlant', 86, 176, 42));
  return {
    w, h: 186, name: ['Home', 'Nhà của bạn'], wall: '#D9BE94', furniture,
    rug: { x: w / 2 + 10, y: 116, w: 124, h: 64, ...RED },
  };
}

export function getRoom(id: string, cottageLevel: number): Room {
  return { id: id === 'home' ? `home${cottageLevel}` : id, ...(id === 'home' ? getHome(cottageLevel) : VILLAGE[id]) };
}

const WALL_H = 84;
const SIDE = 10;
const DOOR_HALF = 24;
/** Room around the floor that has to fit on screen. */
const FRAME = { x: SIDE + 16, top: WALL_H + 14, bottom: 34 };

export interface RoomView { zoom: number; camX: number; camY: number }

/** Shows as much of the room as fits, centred, and follows the hero where it does not. */
export function getRoomView(room: Room, vw: number, vh: number, hero: { x: number; y: number }): RoomView {
  const w = room.w + FRAME.x * 2;
  const h = room.h + FRAME.top + FRAME.bottom;
  const zoom = Math.max(1.5, Math.min(3, Math.min(vw / w, (vh - 120) / h)));
  const viewW = vw / zoom;
  const viewH = vh / zoom;
  const follow = (view: number, size: number, start: number, focus: number) =>
    view >= size ? start - (view - size) / 2 : Math.max(start, Math.min(start + size - view, focus - view / 2));
  return { zoom, camX: follow(viewW, w, -FRAME.x, hero.x), camY: follow(viewH, h, -FRAME.top, hero.y) };
}

const widthOf = (f: Furniture): number => {
  const sprite = getLoadedSprite(f.sprite);
  return sprite ? (sprite.width / sprite.height) * f.h : f.h;
};

/** Where the hero's feet stand below its position. */
const FEET = 13;

export function moveInRoom(room: Room, x: number, y: number, radius: number): { x: number; y: number; leaving: boolean } {
  const inDoorway = Math.abs(x - room.w / 2) < DOOR_HALF - 6;
  let rx = Math.max(radius, Math.min(room.w - radius, x));
  let fy = Math.max(10, Math.min(inDoorway ? room.h + 16 : room.h - 4, y + FEET));
  for (const f of room.furniture) {
    if (f.y <= 0) continue;
    const half = widthOf(f) * 0.42 + radius * 0.6;
    // The bed lies along the floor; everything else only takes up its foot
    const depth = f.sprite === 'inBed' ? f.h * 0.72 : f.y < 40 ? f.y + 10 : 16;
    const top = f.y - depth;
    const bottom = f.y + 5;
    if (rx <= f.x - half || rx >= f.x + half || fy <= top || fy >= bottom) continue;
    const out = [rx - (f.x - half), f.x + half - rx, f.y < 40 ? Infinity : fy - top, bottom - fy];
    const least = Math.min(...out);
    if (least === out[0]) rx = f.x - half;
    else if (least === out[1]) rx = f.x + half;
    else if (least === out[2]) fy = top;
    else fy = bottom;
  }
  for (const c of room.cave?.crystals ?? []) {
    if (Math.abs(rx - c.x) > 26 || fy < c.y - 12 || fy > c.y + 8) continue;
    if (c.y < 40) fy = c.y + 8;
    else rx = c.x + (rx < c.x ? -26 : 26);
  }
  rx = Math.max(radius, Math.min(room.w - radius, rx));
  return { x: rx, y: fy - FEET, leaving: inDoorway && fy > room.h + 8 };
}

/** The closest thing to use from here. */
export function getFurnitureNear(room: Room, x: number, y: number): Furniture | null {
  let best: Furniture | null = null;
  let least = 34;
  for (const f of room.furniture) {
    if (!f.use) continue;
    const dx = Math.max(0, Math.abs(f.x - x) - widthOf(f) * 0.42);
    const dy = Math.max(0, Math.abs(Math.max(f.y, 14) - (y + FEET)) - (f.sprite === 'inBed' ? f.h * 0.4 : 0));
    const d = Math.hypot(dx, dy);
    if (d < least) {
      least = d;
      best = f;
    }
  }
  return best;
}

export function isNearExit(room: Room, x: number, y: number): boolean {
  return Math.abs(x - room.w / 2) < 30 && y + FEET > room.h - 26;
}

/** What is under the mouse. */
export function getFurnitureAt(room: Room, x: number, y: number): Furniture | null {
  return room.furniture.find((f) => f.use && Math.abs(f.x - x) < widthOf(f) / 2 && y < f.y + 4 && y > f.y - f.h) ?? null;
}

const shells = new Map<string, HTMLCanvasElement>();
const PX = 2;

const shade = (hex: string, by: number): string => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${[n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.max(0, Math.min(255, Math.round(c * by)))).join(',')})`;
};

/** Floor, walls, rug and doorway, painted once at two world units per pixel. */
function getShell(room: Room): HTMLCanvasElement {
  const known = shells.get(room.id);
  if (known) return known;
  const W = Math.round((room.w + FRAME.x * 2) / PX);
  const H = Math.round((room.h + FRAME.top + FRAME.bottom) / PX);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d')!;
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  const ox = FRAME.x / PX;
  const oy = Math.round(FRAME.top / PX);
  const fw = room.w / PX;
  const fh = room.h / PX;
  const wall = WALL_H / PX;
  const side = SIDE / PX;
  let seed = room.id.length * 97 + room.w;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  if (room.cave) {
    paintCave(rect, { ox, oy, fw, fh, wall, side });
    shells.set(room.id, canvas);
    return canvas;
  }
  if (room.glass) {
    paintGlasshouse(rect, rand, room.glass.beds, { ox, oy, fw, fh, wall, side });
    paintDoorway(rect, ox, oy, fw, fh, side);
    shells.set(room.id, canvas);
    return canvas;
  }

  // Beams all round
  rect(ox - side, oy - wall - 5, fw + side * 2, wall + fh + side + 5, '#2A170C');
  rect(ox - side + 1, oy - wall - 4, fw + side * 2 - 2, wall + fh + side + 3, '#7A4A26');
  rect(ox - side + 1, oy - wall - 4, fw + side * 2 - 2, 1, '#B07A45');
  for (let y = oy - wall + 6; y < oy + fh; y += 17) {
    rect(ox - side + 2, y, 1, 9, '#5E3519');
    rect(ox + fw + side - 3, y + 6, 1, 9, '#5E3519');
  }

  // Plaster over panelling
  rect(ox, oy - wall, fw, wall, room.wall);
  rect(ox, oy - wall, fw, 3, shade(room.wall, 0.68));
  for (let i = 0; i < fw * 0.5; i += 1) rect(ox + Math.floor(rand() * (fw - 3)), oy - wall + 4 + Math.floor(rand() * (wall - 18)), 1 + Math.floor(rand() * 3), 1, shade(room.wall, rand() < 0.5 ? 0.93 : 1.05));
  const dado = 13;
  rect(ox, oy - dado, fw, dado, '#8A5730');
  rect(ox, oy - dado, fw, 1, '#C08A54');
  rect(ox, oy - dado + 1, fw, 1, '#5E3519');
  for (let x = 0; x < fw; x += 9) rect(ox + x, oy - dado + 2, 1, dado - 3, '#693D1E');
  rect(ox, oy - 2, fw, 2, '#4A2912');
  for (const x of [Math.round(fw * 0.36), Math.round(fw * 0.68)]) {
    rect(ox + x - 2, oy - wall, 5, wall - dado, '#5E3519');
    rect(ox + x - 1, oy - wall, 3, wall - dado, '#8A5730');
    rect(ox + x - 1, oy - wall, 1, wall - dado, '#A9713D');
  }

  // Planks, each its own shade, with staggered ends
  const PLANK = 8;
  for (let row = 0; row * PLANK < fh; row += 1) {
    const y = oy + row * PLANK;
    const h = Math.min(PLANK, oy + fh - y);
    let x = -Math.floor(rand() * 40);
    while (x < fw) {
      const len = 34 + Math.floor(rand() * 26);
      const from = Math.max(0, x);
      const to = Math.min(fw, x + len);
      const tone = 0.94 + rand() * 0.12;
      rect(ox + from, y, to - from, h, shade('#B27B47', tone));
      rect(ox + from, y, to - from, 1, shade('#C9935A', tone));
      rect(ox + from, y + h - 1, to - from, 1, '#7E4F29');
      for (let g = 0; g < 3; g += 1) {
        const gx = from + Math.floor(rand() * Math.max(1, to - from - 12));
        rect(ox + gx, y + 2 + Math.floor(rand() * 4), Math.min(5 + Math.floor(rand() * 8), to - gx), 1, shade('#9D6A3A', tone));
      }
      if (x > 0) rect(ox + x, y, 1, h, '#7E4F29');
      if (x > 0 && x + 2 < fw) rect(ox + x + 2, y + 3, 1, 1, '#6B4020');
      x += len;
    }
  }
  // The walls keep the light off the edge of the floor
  c.fillStyle = 'rgba(40, 20, 10, 0.3)';
  c.fillRect(ox, oy, fw, 4);
  c.fillRect(ox, oy + 4, 3, fh - 4);
  c.fillStyle = 'rgba(40, 20, 10, 0.16)';
  c.fillRect(ox, oy + 4, fw, 3);
  c.fillRect(ox + 3, oy + 7, 2, fh - 7);

  if (room.rug) {
    const { color, trim } = room.rug;
    const w = room.rug.w / PX;
    const h = room.rug.h / PX;
    const x = Math.round(ox + room.rug.x / PX - w / 2);
    const y = Math.round(oy + room.rug.y / PX - h / 2);
    for (let fy = 1; fy < h - 1; fy += 2) {
      rect(x - 2, y + fy, 2, 1, trim);
      rect(x + w, y + fy, 2, 1, trim);
    }
    rect(x, y, w, h, shade(color, 0.72));
    rect(x, y, w, h - 1, color);
    rect(x + 2, y + 2, w - 4, h - 5, trim);
    rect(x + 3, y + 3, w - 6, h - 7, shade(color, 0.86));
    for (let gx = x + 7; gx < x + w - 6; gx += 8) {
      for (let gy = y + 7; gy < y + h - 6; gy += 8) {
        rect(gx, gy - 1, 1, 3, trim);
        rect(gx - 1, gy, 3, 1, trim);
      }
    }
  }

  paintDoorway(rect, ox, oy, fw, fh, side);
  shells.set(room.id, canvas);
  return canvas;
}

type Rect = (x: number, y: number, w: number, h: number, color: string) => void;

function paintGlasshouse(
  rect: Rect, rand: () => number, beds: Array<{ x: number; y: number; w: number; h: number }>,
  { ox, oy, fw, fh, wall, side }: { ox: number; oy: number; fw: number; fh: number; wall: number; side: number }
) {
  rect(ox - side, oy - wall - 5, fw + side * 2, wall + fh + side + 5, '#2A170C');
  rect(ox - side + 1, oy - wall - 4, fw + side * 2 - 2, wall + fh + side + 3, '#8A5730');
  rect(ox - side + 1, oy - wall - 4, fw + side * 2 - 2, 1, '#C08A54');
  // The garden outside, seen through the panes
  rect(ox, oy - wall, fw, wall, '#A6DCE6');
  for (let x = 0; x < fw; x += 1) {
    const tall = 9 + Math.round(Math.sin(x * 0.16) * 3 + Math.sin(x * 0.43) * 2);
    rect(ox + x, oy - 6 - tall, 1, tall, '#6FAE72');
    rect(ox + x, oy - 6 - Math.round(tall * 0.55), 1, Math.round(tall * 0.55), '#4F9158');
  }
  for (let x = 0; x < fw; x += 22) {
    for (let i = 0; i < 9; i += 1) {
      rect(ox + Math.min(fw - 4, x + 14 - i), oy - wall + 5 + i, 3, 1, '#D8F3F5');
      if (i < 5) rect(ox + Math.min(fw - 2, x + 19 - i), oy - wall + 5 + i, 1, 1, '#D8F3F5');
    }
    rect(ox + x - 1, oy - wall, 3, wall, '#5E3519');
    rect(ox + x, oy - wall, 1, wall, '#A9713D');
  }
  rect(ox, oy - wall + 20, fw, 3, '#5E3519');
  rect(ox, oy - wall + 20, fw, 1, '#A9713D');
  rect(ox, oy - 6, fw, 6, '#7D7468');
  rect(ox, oy - 6, fw, 1, '#A89E8E');
  for (let x = 5; x < fw; x += 13) rect(ox + x, oy - 5, 1, 5, '#5C554C');

  // Flagstones
  rect(ox, oy, fw, fh, '#7C735F');
  for (let row = 0; row * 11 < fh; row += 1) {
    for (let x = row % 2 ? -8 : 0; x < fw; x += 17) {
      const from = Math.max(0, x);
      const w = Math.min(fw, x + 16) - from;
      const h = Math.min(10, fh - row * 11);
      if (w <= 0 || h <= 0) continue;
      const tone = 0.93 + rand() * 0.14;
      rect(ox + from, oy + row * 11, w, h, shade('#A89D86', tone));
      rect(ox + from, oy + row * 11, w, 1, shade('#C2B79E', tone));
      if (rand() < 0.3) rect(ox + from + Math.floor(rand() * Math.max(1, w - 4)), oy + row * 11 + Math.min(h - 1, 8), 4, 2, '#7F9A5E');
    }
  }
  for (const bed of beds) {
    const w = bed.w / PX;
    const h = bed.h / PX;
    const x = Math.round(ox + bed.x / PX - w / 2);
    const y = Math.round(oy + bed.y / PX - h / 2);
    rect(x - 2, y - 2, w + 4, h + 5, '#2A170C');
    rect(x - 1, y - 1, w + 2, h + 3, '#8A5730');
    rect(x - 1, y - 1, w + 2, 1, '#C08A54');
    rect(x, y, w, h, '#4E2F1C');
    for (let i = 0; i < w * 0.8; i += 1) rect(x + Math.floor(rand() * (w - 2)), y + Math.floor(rand() * h), 2, 1, rand() < 0.5 ? '#3C2314' : '#65402A');
  }
}

function paintCave(rect: Rect, { ox, oy, fw, fh, wall, side }: { ox: number; oy: number; fw: number; fh: number; wall: number; side: number }) {
  const ROCK = ['#26303C', '#323E4B', '#40505D', '#546673', '#6C808A'];
  const FLOOR = ['#4A5560', '#55626C', '#616F78', '#6F7E85'];
  const tone = (list: string[], v: number) => list[Math.max(0, Math.min(list.length - 1, Math.floor(v * list.length)))];
  const dw = DOOR_HALF / PX;
  const mid = fw / 2;
  for (let y = -wall - 5; y < fh + side + 1; y += 1) {
    for (let x = -side - 4; x < fw + side + 4; x += 1) {
      // The rock leans in here and there, never as far as anyone walks
      const bulge = (noise(x * 7 + 900, y * 7) - 0.5) * 7;
      const doorway = Math.abs(x - mid + 0.5) < dw && y >= fh - 1;
      const inside = x > bulge && x < fw + bulge && y < fh + Math.min(0, bulge) + 1;
      if (doorway) {
        // Falling water across the way out
        const streak = noise(x * 34, y * 3 + 40);
        rect(ox + x, oy + y, 1, 1, streak > 0.6 ? '#E4F7FD' : streak > 0.4 ? '#A6DDF2' : '#74C0E6');
      } else if (inside && y >= 0) {
        const n = noise(x * 5, y * 8) * 0.62 + noise(x * 17 + 60, y * 21) * 0.38;
        const pool = noise(x * 2.6 + 300, y * 4.4 + 80);
        const wet = pool > 0.67 && y > 12 && y < fh - 8;
        const rim = pool > 0.65 && y > 12 && y < fh - 8;
        rect(ox + x, oy + y, 1, 1, wet ? (noise(x * 6 + 9, y * 60) > 0.8 ? '#7DB8CD' : '#3D7F9B') : rim ? '#3A444E' : y < 3 ? '#38434E' : tone(FLOOR, n * 1.3 - 0.12));
      } else {
        const n = noise(x * 8 + 20, y * 11) * 0.6 + noise(x * 26, y * 30 + 9) * 0.4;
        const lit = y < 0 && inside ? 0.12 + (1 + y / wall) * 0.2 : -0.14;
        const crack = Math.abs(noise(x * 4 + 70, y * 6 + 500) - 0.5) < 0.012;
        rect(ox + x, oy + y, 1, 1, crack ? '#1D2530' : tone(ROCK, n + lit));
      }
    }
  }
  // Stone teeth hang from the roof
  for (let i = 0; i < 15; i += 1) {
    const x = Math.round((i + 0.5) * (fw / 15) + (noise(i * 90, 4) - 0.5) * 9);
    const long = 5 + Math.round(noise(i * 70, 30) * 16);
    for (let y = 0; y < long; y += 1) {
      const half = Math.max(0, Math.round((1 - y / long) * 3));
      rect(ox + x - half - 1, oy - wall - 3 + y, half * 2 + 3, 1, '#1D2530');
      rect(ox + x - half, oy - wall - 3 + y, half * 2 + 1, 1, '#40505D');
      rect(ox + x - half, oy - wall - 3 + y, 1, 1, '#6C808A');
    }
  }
}

/** The gap in the front wall, with a mat. */
function paintDoorway(rect: Rect, ox: number, oy: number, fw: number, fh: number, side: number) {
  const dw = (DOOR_HALF * 2) / PX;
  const dx = Math.round(ox + fw / 2 - dw / 2);
  rect(dx - 2, oy + fh, dw + 4, side + 1, '#2A170C');
  rect(dx, oy + fh, dw, side + 1, '#E9D9A6');
  rect(dx, oy + fh, dw, 1, '#5E3519');
  rect(dx + 2, oy + fh - 9, dw - 4, 8, '#5C6B3C');
  rect(dx + 3, oy + fh - 8, dw - 6, 6, '#7C8D50');
  for (let x = dx + 5; x < dx + dw - 5; x += 3) rect(x, oy + fh - 6, 1, 2, '#5C6B3C');
}

export interface RoomItem { y: number; draw: () => void }

/** Paints the empty room and returns its furniture for depth sorting. `day` is 1 at noon, 0 at night. */
export function drawRoom(ctx: CanvasRenderingContext2D, room: Room, day: number, elapsed: number, active: Furniture | null): RoomItem[] {
  const shell = getShell(room);
  ctx.drawImage(shell, -FRAME.x, -Math.round(FRAME.top / PX) * PX, shell.width * PX, shell.height * PX);

  // Sun through the windows, falling across the boards
  if (day > 0.05) {
    ctx.fillStyle = `rgba(255, 232, 170, ${0.26 * day})`;
    for (const f of room.furniture) {
      if (f.sprite !== 'inWindow') continue;
      for (let row = 0; row < 26; row += 1) {
        if (row === 12 || row === 13) continue;
        const x = f.x - 16 + row;
        ctx.fillRect(Math.round(x), 8 + row * 2, 15, 2);
        ctx.fillRect(Math.round(x) + 18, 8 + row * 2, 15, 2);
      }
    }
  }

  const crystals = (room.cave?.crystals ?? []).map((c) => ({
    y: c.y,
    draw: () => {
      const image = getCrystalImage(c.color, c.glow, c.h);
      ctx.fillStyle = 'rgba(10, 14, 22, 0.35)';
      ctx.fillRect(c.x - 20, c.y - 2, 40, 6);
      ctx.drawImage(image, Math.round(c.x - image.width), Math.round(c.y + 2 - image.height * 2), image.width * 2, image.height * 2);
    },
  }));
  return [...crystals, ...room.furniture.map((f) => ({
    y: f.y <= 0 ? -1 : f.y,
    draw: () => {
      const sprite = getLoadedSprite(f.sprite);
      if (!sprite) return;
      const w = Math.round((sprite.width / sprite.height) * f.h);
      const x = Math.round(f.x - w / 2);
      const live = f.sprite === 'slime' || f.sprite === 'sheep' || f.sprite === 'fox';
      const h = live ? Math.round(f.h * (1 + Math.sin(elapsed * 2.4 + f.x) * 0.03)) : f.h;
      ctx.fillStyle = 'rgba(36, 18, 10, 0.3)';
      if (f.y > 0) {
        ctx.fillRect(x + 3, f.y - 4, w - 2, 7);
        ctx.fillRect(x + 7, f.y + 3, w - 8, 2);
      } else if (f.sprite === 'inWindow') ctx.fillRect(x + 3, f.y - h + 5, w, h);
      ctx.drawImage(sprite, x, f.y - h, w, h);
      if (f.sprite === 'inTv') {
        // A picture rolls across the screen
        const sx = x + Math.round(w * 0.14), sy = f.y - Math.round(h * 0.6), sw = Math.round(w * 0.5), sh = Math.round(h * 0.34);
        ctx.fillStyle = '#7CC4DC';
        ctx.fillRect(sx, sy, sw, sh);
        ctx.fillStyle = '#6FAE72';
        ctx.fillRect(sx, sy + sh - 5, sw, 5);
        ctx.fillStyle = '#FFE07A';
        ctx.fillRect(sx + 3, sy + 3, 5, 5);
        ctx.fillStyle = '#FFFFFF';
        const cloud = Math.floor(elapsed * 3) % (sw - 8);
        ctx.fillRect(sx + cloud, sy + 5, 8, 3);
        ctx.fillStyle = 'rgba(20, 40, 50, 0.22)';
        for (let i = 1; i < sh; i += 3) ctx.fillRect(sx, sy + i, sw, 1);
      }
      if (f === active) {
        const by = f.y - f.h - 12 + Math.round(Math.sin(elapsed * 4) * 2);
        ctx.fillStyle = '#2A170C';
        for (let i = 0; i < 5; i += 1) ctx.fillRect(f.x - 9 + i * 2, by + i * 2, 18 - i * 4, 4);
        ctx.fillStyle = '#FFD166';
        for (let i = 0; i < 3; i += 1) ctx.fillRect(f.x - 6 + i * 2, by + 2 + i * 2, 12 - i * 4, 2);
      }
    },
  }))];
}

/** Lamps and fire. Their weight against the daylight is worked out by the lighting pass. */
export function getRoomLights(room: Room, elapsed: number): Light[] {
  const lights: Light[] = [{ x: room.w / 2, y: room.h * 0.45, radius: room.w * 0.62, color: '#FFC98A', power: 0.55 }];
  room.cave?.crystals.forEach((c, i) => {
    lights.push({ x: c.x, y: c.y - c.h * 0.5, radius: 60 + c.h, color: c.color, power: 0.5 + Math.sin(elapsed * 1.6 + i * 2) * 0.07, constant: true });
  });
  for (const f of room.furniture) {
    if (f.sprite === 'inStove') lights.push({ x: f.x, y: f.y - 14, radius: 130, color: '#FF9A4A', power: 0.5 + Math.sin(elapsed * 9) * 0.03 + Math.sin(elapsed * 14.3) * 0.03, constant: true });
    if (f.sprite === 'inTv') lights.push({ x: f.x, y: f.y - 20, radius: 74, color: '#9FD8E8', power: 0.34 + Math.sin(elapsed * 11) * 0.02 + Math.sin(elapsed * 3.1) * 0.03, constant: true });
    if (f.sprite === 'inCardtable') lights.push({ x: f.x, y: f.y - 40, radius: 70, color: '#B08CFF', power: 0.4, constant: true });
  }
  return lights;
}

export const roomLabel = (pair: [string, string], lang: LanguageCode | undefined): string => pair[lang === 'vi' ? 1 : 0];
