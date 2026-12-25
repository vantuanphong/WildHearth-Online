import { SAGE } from './flight';
import { BEE_TENT } from './north';
import { LoadedSpriteKey } from './assetLoader';
import { SpriteTint } from './spriteTint';
import { LanguageCode } from './types';

/** What opens when the hero talks to someone. Villagers without a service just chat. */
export type NpcService = 'shop' | 'forge' | 'deck' | 'kitchen' | 'home' | 'quests' | 'pets' | 'map' | 'tv' | 'gift' | 'lesson' | 'story' | 'favor' | 'tower';

export interface WorldNpc {
  id: string;
  name: string;
  /** Where the name means something, it is said in Vietnamese too. */
  nameVi?: string;
  /** English, then Vietnamese. */
  role: [string, string];
  service?: NpcService;
  /** When the counter is open. Without it, whenever they are found. */
  hours?: [number, number];
  x: number;
  y: number;
  sprite: Extract<LoadedSpriteKey, 'merchant' | 'blacksmith' | 'farmer' | 'hero' | 'sage'>;
  tint?: SpriteTint[];
  height?: number;
  /** Where they sleep: an id from HOUSE_IDS, and the corners to walk round on the way. The rest keep night hours outside. */
  home?: string;
  homeVia?: Array<[number, number]>;
  /** Sleeps in a tent out there instead of a house. */
  tent?: { x: number; y: number };
  /** Holds the path into the Misty Wood, with a spear. */
  guard?: boolean;
  /** Never leaves the house. */
  recluse?: boolean;
  /** Stops on a walk around the village, visited in order. */
  route?: Array<[number, number]>;
  speed?: number;
  /** English, then Vietnamese. */
  lines: Array<[string, string]>;
}

const hair = (to: string): SpriteTint => ({ hue: [8, 36], sat: 0.25, light: [0.14, 0.5], y: [0, 0.42], to });
const dress = (to: string): SpriteTint => ({ hue: [345, 18], sat: 0.4, light: [0.14, 0.6], y: [0.4, 0.93], to });
const hood = (to: string): SpriteTint => ({ hue: [340, 12], sat: 0.35, light: [0.12, 0.55], y: [0, 0.93], to });
const tunic = (to: string): SpriteTint => ({ hue: [190, 230], sat: 0.25, light: [0.2, 0.8], y: [0.4, 0.9], to });
const overalls = (to: string): SpriteTint => ({ hue: [85, 175], sat: 0.08, light: [0.15, 0.75], y: [0.4, 0.95], to });

export const TOWN_NPCS: WorldNpc[] = [
  {
    id: 'mina', home: 'hana', homeVia: [[300, 262], [300, 400], [372, 440], [372, 1092], [556, 1092]], hours: [6, 20], name: 'Mina', role: ['market', 'tạp hóa'], service: 'shop', x: 248, y: 230, sprite: 'merchant',
    lines: [
      ['Fresh apples, just picked!', 'Táo mới hái đây!'],
      ['I buy crops and fish.', 'Mình mua nông sản và cá đó.'],
      ['Out of rope? I have some.', 'Hết Dây Gai thì ghé mình nha.'],
    ],
  },
  {
    id: 'bram', home: 'otto', homeVia: [[448, 262], [448, 400], [372, 440], [372, 1092], [330, 1130], [330, 1494], [222, 1474]], hours: [8, 18], name: 'Bram', role: ['blacksmith', 'thợ rèn'], service: 'forge', x: 492, y: 224, sprite: 'blacksmith',
    lines: [
      ['That blade needs work.', 'Lưỡi kiếm đó cần mài lại rồi.'],
      ['Bring me boss cores.', 'Có lõi boss thì mang tới đây.'],
      ['The forge is hot.', 'Lò đang đỏ lửa đây.'],
    ],
  },
  {
    id: 'rowan', home: 'finn', homeVia: [[372, 540], [372, 1092], [330, 1130], [330, 1584], [500, 1584], [515, 1600], [515, 1668]], hours: [6, 18], name: 'Rowan', role: ['farmer', 'nông dân'], service: 'shop', x: 196, y: 530, sprite: 'farmer',
    lines: [
      ['Water them and they grow.', 'Tưới đều là cây lớn nhanh.'],
      ['Rain does half my work.', 'Trời mưa là đỡ phải tưới.'],
      ['Moon berries sell well.', 'Dâu trăng dễ bán lắm.'],
    ],
  },
  {
    id: 'maple', home: 'maple', name: 'Maple', role: ['village elder', 'trưởng làng'], service: 'quests', x: 92, y: 1000, sprite: 'merchant',
    tint: [hair('#D9D3C7'), dress('#75518C')],
    lines: [
      ['There is work, if you want it.', 'Có việc cho cháu đây.'],
      ['I planted that cherry tree.', 'Cây anh đào kia là bà trồng.'],
      ['Come back every morning.', 'Sáng nào cũng ghé bà nhé.'],
    ],
  },
  {
    id: 'poppy', home: 'lila', homeVia: [[235, 1130], [235, 1584], [222, 1672]], hours: [8, 19], name: 'Poppy', role: ['flower stall', 'quầy hoa'], service: 'shop', x: 262, y: 1084, sprite: 'merchant',
    tint: [hair('#C98A2E'), dress('#D0668C')],
    lines: [
      ['Seeds are cheap today.', 'Hạt giống hôm nay rẻ lắm.'],
      ['Smell this one!', 'Ngửi thử bông này đi!'],
    ],
  },
  {
    id: 'hana', home: 'hana', homeVia: [[556, 1092]], name: 'Hana', role: ['cook', 'đầu bếp'], service: 'kitchen', x: 482, y: 1084, sprite: 'merchant',
    tint: [hair('#33302F'), dress('#3F7F88')],
    lines: [
      ['Never fight hungry.', 'Đói bụng thì đừng đi đánh quái.'],
      ['Got a moon fish? I can cook it.', 'Có cá trăng không? Mình nấu cho.'],
      ['The stew is nearly ready.', 'Nồi hầm sắp chín rồi.'],
      ['My honey comes from Wren, up in the Flower Fields.', 'Mật ong mình dùng là của Wren, trên Đồng Hoa đó.'],
    ],
  },
  {
    id: 'nora', name: 'Nora', role: ['gate guard', 'lính gác'], service: 'map', x: 612, y: 1112, sprite: 'hero',
    tint: [hood('#4C6B45'), tunic('#8E8A7C')],
    lines: [
      ['Monsters past this gate.', 'Qua cổng này là có quái đó.'],
      ['Block just before they hit.', 'Đỡ ngay trước lúc nó đánh.'],
      ['Moonfang hunts at night.', 'Sói Nanh Trăng đi săn ban đêm.'],
    ],
  },
  {
    id: 'doran', guard: true, name: 'Doran', role: ['wood guard', 'lính canh rừng'], x: 1512, y: -3702, sprite: 'hero', speed: 150,
    tint: [hood('#3E5A66'), tunic('#9A8F78')],
    lines: [
      ['Keep to the path. The mist moves the trees.', 'Đi theo đường mòn nha. Sương nó dời cây đó.'],
      ['Pale foxes only show when they are close. Listen.', 'Cáo Sương tới sát bên mới thấy. Phải lắng nghe.'],
      ['Nothing gets past this spear.', 'Không con nào qua được cây giáo này đâu.'],
    ],
  },
  {
    id: 'sela', guard: true, name: 'Sela', role: ['wood guard', 'lính canh rừng'], x: 1548, y: -3596, sprite: 'hero', speed: 158,
    tint: [hood('#6A4A3E'), tunic('#8A9A86'), hair('#2F2A2C')],
    lines: [
      ['We push them back. There is no need to kill them.', 'Tụi tôi chỉ đẩy lùi tụi nó thôi, đâu cần giết.'],
      ['The old gate at the far end never opens.', 'Cuối rừng có cái cổng đá, không ai mở được.'],
      ['Wind clears the mist. Bring wind.', 'Sương sợ gió. Nhớ mang chiêu gió theo.'],
    ],
  },
  {
    id: 'otto', home: 'otto', name: 'Otto', role: ['carpenter', 'thợ mộc'], service: 'home', x: 222, y: 1474, sprite: 'blacksmith',
    tint: [
      { hue: [185, 260], sat: 0, light: [0.12, 0.6], y: [0, 0.3], to: '#A5512B' },
      { hue: [185, 240], sat: 0.05, light: [0.15, 0.7], y: [0.4, 0.68], to: '#8A9A4B' },
    ],
    lines: [
      ['I can make your house bigger.', 'Mình sửa nhà cho rộng hơn nhé.'],
      ['Measure twice, cut once.', 'Đo hai lần, cưa một lần.'],
      ['Need wood? Borrow my axe. The trees in the village stay where they are.', 'Cần gỗ hả? Mượn rìu tôi nè. Mà cây trong làng thì để yên đó.'],
    ],
  },
  {
    id: 'iris', home: 'iris', name: 'Iris', role: ['card mage', 'pháp sư thẻ'], service: 'deck', x: 522, y: 1474, sprite: 'hero',
    tint: [hood('#4B4A86'), tunic('#B48AC9')],
    lines: [
      ['Three of a kind make one better.', 'Ba thẻ giống nhau ghép ra thẻ xịn.'],
      ['Leaf, then fire. Try it.', 'Đánh hệ cây rồi tới lửa thử xem.'],
    ],
  },
  {
    id: 'finn', home: 'finn', homeVia: [[500, 1584], [515, 1600], [515, 1668]], hours: [9, 23], name: 'Finn', role: ['fisher', 'ngư dân'], service: 'shop', x: 286, y: 1562, sprite: 'farmer',
    tint: [overalls('#47739C')],
    lines: [
      ['Quiet. You will scare the fish.', 'Khẽ thôi, cá chạy hết.'],
      ['Eels bite in the rain.', 'Trời mưa lươn cắn câu nhiều.'],
      ['Moon fish come after dark.', 'Tối đến mới có cá trăng.'],
    ],
  },
  {
    id: 'kelda', home: 'grotto', recluse: true, name: 'Kelda', role: ['hermit', 'ẩn sĩ'], x: 1100, y: -4770, sprite: 'merchant',
    tint: [hair('#D9E2E4'), dress('#3F8C93')],
    lines: [
      ['The falls are loud. You stop hearing them after a year.', 'Thác ồn lắm. Ở một năm là hết nghe thấy.'],
      ['Mind the wet floor.', 'Coi chừng sàn trơn.'],
      ['The crystals hum before rain.', 'Sắp mưa là pha lê kêu ù ù.'],
    ],
  },
  {
    id: 'sage', name: 'Crane', nameVi: 'Hạc', role: ['old master', 'sư phụ'], x: SAGE.x, y: SAGE.y, sprite: 'sage', height: 56,
    lines: [
      ['Thin air, good tea.', 'Trên này không khí loãng, được cái trà ngon.'],
      ['Walking down takes me all day. So I do not walk.', 'Đi bộ xuống núi mất cả ngày. Nên tôi không đi bộ.'],
      ['The clouds are lower than usual.', 'Hôm nay mây xuống thấp hơn mọi khi.'],
    ],
  },
  {
    id: 'lila', home: 'lila', name: 'Lila', role: ['buys pets', 'mua thú cưng'], service: 'pets', x: 218, y: 1690, sprite: 'merchant',
    tint: [hair('#E0BC62'), dress('#6E9A4C')],
    lines: [
      ['They all have names.', 'Đứa nào cũng có tên hết đó.'],
      ['Feed your pet every day.', 'Nhớ cho thú cưng ăn mỗi ngày.'],
    ],
  },
  {
    id: 'wren', tent: BEE_TENT, name: 'Wren', role: ['beekeeper', 'nuôi ong'], x: 446, y: -1024, sprite: 'farmer',
    tint: [overalls('#D9A032')],
    lines: [
      ['Walk slowly. They only mind the hurry.', 'Đi chậm thôi. Tụi nó chỉ ghét người hấp tấp.'],
      ['A jar from each hive every two days.', 'Cứ hai ngày mỗi tổ đầy một hũ.'],
      ['The oak flowers make it taste of rain.', 'Mật hoa sồi có mùi như trời mới mưa.'],
      ['Help yourself, they made plenty.', 'Cứ lấy đi, tụi nó làm nhiều lắm.'],
    ],
  },
  {
    id: 'timo', home: 'maple', homeVia: [[196, 1100]], name: 'Timo', role: ['village kid', 'nhóc trong xóm'], x: 250, y: 1130, sprite: 'farmer', height: 38, speed: 58,
    tint: [overalls('#B5503C')],
    route: [[250, 1130], [262, 1240], [372, 1264], [494, 1262], [506, 1130], [494, 1262], [372, 1264], [262, 1240]],
    lines: [
      ['You cannot catch me!', 'Đố bắt được em!'],
      ['I saw a golem once!', 'Em từng thấy golem rồi đó!'],
    ],
  },
  {
    id: 'bee', home: 'maple', homeVia: [[196, 1100]], name: 'Bee', role: ['village kid', 'nhóc trong xóm'], x: 270, y: 1230, sprite: 'merchant', height: 38, speed: 54,
    tint: [hair('#D2743A'), dress('#E0A33E')],
    route: [[262, 1232], [366, 1258], [490, 1258], [500, 1140], [490, 1258], [366, 1258], [262, 1232], [244, 1144]],
    lines: [
      ['Wait for me, Timo!', 'Timo ơi chờ với!'],
      ['Is your slime ticklish?', 'Slime của anh chị có nhột không?'],
    ],
  },
  {
    id: 'jun', name: 'Jun', role: ['traveller', 'lữ khách'], x: 372, y: 920, sprite: 'hero', speed: 34,
    tint: [hood('#8A6A45'), tunic('#C7B48C')],
    route: [[372, 860], [372, 1000], [346, 1096], [240, 1156], [300, 1262], [372, 1300], [372, 1500], [440, 1556], [372, 1500], [372, 1300], [500, 1262], [520, 1156], [398, 1096], [372, 1000]],
    lines: [
      ['Nice village. I may stay.', 'Làng này dễ thương ghê.'],
      ['The frost cave goes deep.', 'Hang Băng còn sâu lắm.'],
      ['The road was long.', 'Đi đường xa mệt quá.'],
    ],
  },
];

export const getNpcName = (npc: Pick<WorldNpc, 'name' | 'nameVi'>, lang?: LanguageCode): string => (lang === 'vi' && npc.nameVi) || npc.name;

export interface House {
  x: number;
  y: number;
  w: number;
  roof?: string;
}

/** Who lives where, in the order of HOUSES. */
export const HOUSE_IDS = ['maple', 'hana', 'otto', 'iris', 'lila', 'finn'];

export const HOUSES: House[] = [
  { x: 156, y: 962, w: 142, roof: '#5B7F95' },
  { x: 576, y: 962, w: 146, roof: '#B98338' },
  { x: 152, y: 1442, w: 138, roof: '#5F8455' },
  { x: 586, y: 1442, w: 138, roof: '#77628F' },
  { x: 148, y: 1660, w: 130 },
  { x: 584, y: 1656, w: 118, roof: '#4F7F86' },
];

export const VILLAGE_STALLS = [
  { x: 262, y: 1068, awning: '#4E7FA8' },
  { x: 482, y: 1068, awning: '#B5483A' },
];

export const VILLAGE_PROPS: Array<{ kind: 'bench' | 'apples' | 'greens' | 'barrel' | 'pot'; x: number; y: number }> = [
  { kind: 'bench', x: 300, y: 1190 },
  { kind: 'bench', x: 444, y: 1190 },
  { kind: 'bench', x: 470, y: 1566 },
  { kind: 'apples', x: 206, y: 1078 },
  { kind: 'greens', x: 540, y: 1078 },
  { kind: 'barrel', x: 500, y: 968 },
  { kind: 'barrel', x: 84, y: 1450 },
  { kind: 'apples', x: 232, y: 1428 },
  { kind: 'barrel', x: 520, y: 1654 },
  { kind: 'pot', x: 112, y: 976 },
  { kind: 'pot', x: 204, y: 976 },
  { kind: 'pot', x: 544, y: 976 },
  { kind: 'pot', x: 610, y: 976 },
  { kind: 'pot', x: 324, y: 1306 },
  { kind: 'pot', x: 420, y: 1306 },
  { kind: 'pot', x: 554, y: 1456 },
  { kind: 'pot', x: 618, y: 1456 },
];

export const LAKE = { x: 372, y: 1700, rx: 134, ry: 82 };

/** Fence runs, drawn on the ground and used as walls. */
export const VILLAGE_FENCES_H: Array<[x1: number, x2: number, y: number]> = [
  [96, 132, 1724], [184, 228, 1724], [96, 228, 1836],
];
export const VILLAGE_FENCES_V: Array<[x: number, y1: number, y2: number]> = [
  [656, 876, 1112], [656, 1204, 1846], [96, 1724, 1836], [228, 1724, 1836],
];

export const PEN_ANIMALS: Array<{ sprite: 'sheep' | 'slime' | 'fox'; x: number; y: number; h: number }> = [
  { sprite: 'sheep', x: 132, y: 1766, h: 36 },
  { sprite: 'sheep', x: 192, y: 1804, h: 36 },
  { sprite: 'slime', x: 152, y: 1812, h: 26 },
];
