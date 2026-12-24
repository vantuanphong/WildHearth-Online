import { OreId, PlayerSave, TradeId, TradeState } from './types';

type Text = [en: string, vi: string];
interface Knack { name: Text; does: Text }
interface Trade {
  name: Text;
  how: Text;
  /** What every level brings, for that level. */
  each: (level: number) => Text;
  /** One of two at level 5, one of two at level 10. */
  five: [Knack, Knack];
  ten: [Knack, Knack];
}

export const TRADE_IDS: TradeId[] = ['fish', 'farm', 'cook', 'care', 'mine', 'wood'];
export const MAX_TRADE = 10;
export const RELEARN_COST = 200;

export const TRADES: Record<TradeId, Trade> = {
  fish: {
    name: ['Fishing', 'Câu cá'], how: ['Land fish. No slips teach you more.', 'Câu được cá là lên. Không trượt nhịp thì lên nhanh hơn.'],
    each: (l) => [`The mark is ${(l - 1) * 2}% wider`, `Vạch kéo rộng hơn ${(l - 1) * 2}%`],
    five: [
      { name: ['Quiet feet', 'Đi nhẹ'], does: ['Fish bite in 40% less time', 'Cá cắn nhanh hơn 40%'] },
      { name: ['Patient hand', 'Tay kiên nhẫn'], does: ['Fish come up bigger', 'Câu lên con to hơn'] },
    ],
    ten: [
      { name: ['Old rivals', 'Đối thủ già'], does: ['King fish bite 3 times as often', 'Cá chúa cắn nhiều gấp 3'] },
      { name: ['Two on a line', 'Một cần hai con'], does: ['1 in 4 catches brings a second fish', 'Cứ 4 lần câu có 1 lần được thêm 1 con'] },
    ],
  },
  farm: {
    name: ['Gardening', 'Làm vườn'], how: ['Plant, water, weed and harvest.', 'Gieo, tưới, nhổ cỏ, thu hoạch.'],
    each: (l) => [`${(l - 1) * 3}% chance of one more at harvest`, `${(l - 1) * 3}% được thêm 1 quả khi thu hoạch`],
    five: [
      { name: ['Good soil', 'Đất tốt'], does: ['Crops grow 20% faster', 'Cây lớn nhanh hơn 20%'] },
      { name: ['Seed keeper', 'Giữ giống'], does: ['1 in 3 harvests gives the seed back', 'Cứ 3 lần thu hoạch có 1 lần được lại hạt'] },
    ],
    ten: [
      { name: ['Morning dew', 'Sương sớm'], does: ['Every bed is wet when you wake', 'Sáng dậy luống nào cũng ướt sẵn'] },
      { name: ['Heavy branches', 'Cành trĩu quả'], does: ['Always one more at harvest', 'Thu hoạch lúc nào cũng thêm 1 quả'] },
    ],
  },
  cook: {
    name: ['Cooking', 'Nấu ăn'], how: ['Cook any dish.', 'Nấu món nào cũng lên.'],
    each: (l) => [`Meals last ${(l - 1) * 5}% longer`, `Món ăn có tác dụng lâu hơn ${(l - 1) * 5}%`],
    five: [
      { name: ['Nothing wasted', 'Không bỏ phí'], does: ['1 in 3 dishes uses up nothing', 'Cứ 3 món có 1 món không tốn nguyên liệu'] },
      { name: ['Big bowls', 'Tô lớn'], does: ['A meal heals you all the way', 'Ăn xong đầy máu'] },
    ],
    ten: [
      { name: ['Strong broth', 'Nước dùng đậm'], does: ['Meals do 40% more', 'Món ăn mạnh hơn 40%'] },
      { name: ['Table for all', 'Cả nhà cùng ăn'], does: ['Your team eats too: healed, and bond +5', 'Cả đội thú ăn cùng: đầy máu, thân thiết +5'] },
    ],
  },
  care: {
    name: ['Pet keeping', 'Nuôi thú'], how: ['Tame wild ones and stroke your own.', 'Thuần thú hoang và vuốt ve thú của mình.'],
    each: (l) => [`Each bite fills a wild one ${(l - 1) * 2}% more`, `Mỗi miếng ăn làm đầy cây thêm ${(l - 1) * 2}%`],
    five: [
      { name: ['Good knots', 'Thắt nút chắc'], does: ['Ropes hold 30% longer', 'Dây trói lâu hơn 30%'] },
      { name: ['Warm hands', 'Bàn tay ấm'], does: ['Stroking brings twice the bond', 'Vuốt ve được gấp đôi thân thiết'] },
    ],
    ten: [
      { name: ['Side by side', 'Kề vai'], does: ['Pets hit 15% harder', 'Thú cưng đánh mạnh hơn 15%'] },
      { name: ['They trust you', 'Tụi nó tin bạn'], does: ['Half as likely to fight back when untied', 'Cởi dây ít phản kháng hơn một nửa'] },
    ],
  },
  mine: {
    name: ['Mining', 'Khai mỏ'], how: ['Break ore out of the rock.', 'Đào quặng.'],
    each: (l) => [`${(l - 1) * 4}% chance of one more ore`, `${(l - 1) * 4}% được thêm 1 quặng`],
    five: [
      { name: ['Strong arm', 'Tay khỏe'], does: ['One blow less for every rock', 'Mỗi mỏ đào ít hơn 1 nhát'] },
      { name: ['Glitter', 'Bụi lấp lánh'], does: ['Every rock also gives 8 dust', 'Mỗi mỏ cho thêm 8 bụi'] },
    ],
    ten: [
      { name: ['Rich vein', 'Mạch lớn'], does: ['Always one more ore', 'Lúc nào cũng thêm 1 quặng'] },
      { name: ['Deep vein', 'Mạch sâu'], does: ['1 rock in 3 can be mined again the same day', 'Cứ 3 mỏ có 1 mỏ đào lại được trong ngày'] },
    ],
  },
  wood: {
    name: ['Woodcutting', 'Đốn củi'], how: ['Cut trees out in the woods, and plant them again.', 'Chặt cây ngoài rừng, rồi trồng lại.'],
    each: (l) => [`${(l - 1) * 5}% chance of one more log`, `${(l - 1) * 5}% được thêm 1 khúc gỗ`],
    five: [
      { name: ['Clean cut', 'Nhát ngọt'], does: ['One blow less for every tree', 'Mỗi cây chặt ít hơn 1 nhát'] },
      { name: ['Bark fibre', 'Sợi vỏ cây'], does: ['1 tree in 3 gives a Hemp Rope', 'Cứ 3 cây có 1 cây cho Dây Gai'] },
    ],
    ten: [
      { name: ['Thick trunks', 'Thân đầy'], does: ['Always one more log', 'Lúc nào cũng thêm 1 khúc gỗ'] },
      { name: ['Green hand', 'Mát tay'], does: ['What you plant is grown in 2 days, not 3', 'Cây bạn trồng 2 ngày là lớn, khỏi đợi 3'] },
    ],
  },
};

const xpFor = (level: number) => 15 * (level - 1) * level;
export const getTradeXp = (save: PlayerSave, id: TradeId): number => save.trades?.[id]?.xp ?? 0;

export function getTradeLevel(save: PlayerSave, id: TradeId): number {
  let level = 1;
  while (level < MAX_TRADE && getTradeXp(save, id) >= xpFor(level + 1)) level += 1;
  return level;
}

/** 0..1 on the way to the next level. */
export function getTradePart(save: PlayerSave, id: TradeId): number {
  const level = getTradeLevel(save, id);
  return level >= MAX_TRADE ? 1 : (getTradeXp(save, id) - xpFor(level)) / (xpFor(level + 1) - xpFor(level));
}

export type Rank = 'five' | 'ten';
export const RANK_LEVEL: Record<Rank, number> = { five: 5, ten: 10 };

/** Whether this knack was chosen, and the level for it reached. */
export const hasKnack = (save: PlayerSave, id: TradeId, rank: Rank, which: 0 | 1): boolean =>
  save.trades?.[id]?.[rank] === which && getTradeLevel(save, id) >= RANK_LEVEL[rank];

export const canChoose = (save: PlayerSave, id: TradeId, rank: Rank): boolean =>
  getTradeLevel(save, id) >= RANK_LEVEL[rank] && save.trades?.[id]?.[rank] === undefined;
export const hasChoiceLeft = (save: PlayerSave): boolean => TRADE_IDS.some((id) => canChoose(save, id, 'five') || canChoose(save, id, 'ten'));

/** The first choice is free, changing your mind costs gold. */
export function chooseKnack(save: PlayerSave, id: TradeId, rank: Rank, which: 0 | 1): PlayerSave {
  const now = save.trades?.[id];
  if (!now || getTradeLevel(save, id) < RANK_LEVEL[rank] || now[rank] === which) return save;
  const cost = now[rank] === undefined ? 0 : RELEARN_COST;
  if (save.gold < cost) return save;
  return { ...save, gold: save.gold - cost, trades: { ...save.trades, [id]: { ...now, [rank]: which } } };
}

/** Returns the new level when this brought one. */
export function practise(save: PlayerSave, id: TradeId, xp: number): number | null {
  const before = getTradeLevel(save, id);
  save.trades = { ...save.trades, [id]: { ...save.trades?.[id], xp: getTradeXp(save, id) + xp } };
  const after = getTradeLevel(save, id);
  return after > before ? after : null;
}

export const ORES: Record<OreId, { name: Text; level: number; blows: number; xp: number; color: string }> = {
  copper: { name: ['Copper ore', 'Quặng đồng'], level: 1, blows: 3, xp: 10, color: '#E08A45' },
  iron: { name: ['Iron ore', 'Quặng sắt'], level: 3, blows: 4, xp: 16, color: '#B9C2CC' },
  crystal: { name: ['Raw crystal', 'Pha lê thô'], level: 5, blows: 4, xp: 24, color: '#9C8CF0' },
};
export const ORE_IDS = Object.keys(ORES) as OreId[];

export interface OreRock { id: string; ore: OreId; x: number; y: number }
const at = (ore: OreId, spots: Array<[number, number]>): OreRock[] => spots.map(([x, y]) => ({ id: `${ore}${x}_${y}`, ore, x, y }));
/** Copper near home, iron by the fire and up the valley, crystal in the ice and near the summit. All clear of tree crowns. */
export const ORE_ROCKS: OreRock[] = [
  ...at('copper', [[907, 431], [665, -166], [851, -536], [1189, 206], [1209, 520], [1905, 446]]),
  ...at('iron', [[1744, 656], [1908, 783], [885, -1307], [1354, -2203], [1195, -8007], [858, -8037]]),
  ...at('crystal', [[1599, 1622], [2021, 1679], [1321, 1303], [1801, 1172], [1286, -9110], [847, -8840]]),
];
/** Mined out until the next morning. */
export const isMined = (save: PlayerSave, id: string): boolean => save.mined?.[id] === save.dayCount;

/** What Bram needs besides gold and dust to take a weapon up from this level. */
export function getForgeOre(level: number): { ore: OreId; qty: number } | null {
  return level < 2 ? null : { ore: ORE_IDS[Math.min(2, level - 2)], qty: 3 };
}

export function readTrades(raw: unknown): Partial<Record<TradeId, TradeState>> {
  const out: Partial<Record<TradeId, TradeState>> = {};
  for (const id of TRADE_IDS) {
    const v = (raw as Record<string, Partial<TradeState>> | undefined)?.[id];
    if (!v) continue;
    out[id] = { xp: Math.max(0, Math.floor(Number(v.xp) || 0)) };
    for (const rank of ['five', 'ten'] as const) if (v[rank] === 0 || v[rank] === 1) out[id]![rank] = v[rank];
  }
  return out;
}

export function readOres(raw: unknown): Record<OreId, number> {
  const from = (raw ?? {}) as Partial<Record<OreId, number>>;
  const n = (id: OreId) => Math.max(0, Math.floor(Number(from[id]) || 0));
  return { copper: n('copper'), iron: n('iron'), crystal: n('crystal') };
}
