import { addRopes } from './ropes';
import { FishId, LanguageCode, PlayerSave, WeatherType } from './types';

export type FishPlace = 'lake' | 'river' | 'spring' | 'sea';
export const FISH_PLACES: FishPlace[] = ['lake', 'river', 'spring', 'sea'];
export const PLACE_NAME: Record<FishPlace, [string, string]> = {
  lake: ['Lake and pond', 'Hồ và ao'], river: ['River', 'Sông'], spring: ['Frost spring', 'Suối băng'], sea: ['Sea', 'Biển'],
};

export interface FishKind {
  name: string;
  sellPrice: number;
  color: string;
  petXp: number;
  place: FishPlace;
  /** How often it takes the hook, next to the others that are biting. */
  common: number;
  /** 0 comes in quietly, 1 darts about. */
  fight: number;
  /** Centimetres, smallest and largest. */
  size: [number, number];
  /** Only between these hours, on a clock that runs from 4 to 28. */
  hours?: [number, number];
  /** Only in this weather. With hours as well, either will do. */
  weather?: WeatherType[];
  /** The one big old fish of its water. Needs a better rod. */
  king?: boolean;
}

const NIGHT: [number, number] = [19, 28];
const MORNING: [number, number] = [4, 10];

export const FISH_META: Record<FishId, FishKind> = {
  perch: { name: 'Perch', sellPrice: 16, color: '#A9B45A', petXp: 11, place: 'lake', common: 10, fight: 0.1, size: [12, 26] },
  golden_carp: { name: 'Golden Carp', sellPrice: 24, color: '#FFD466', petXp: 15, place: 'lake', common: 8, fight: 0.2, size: [22, 58] },
  catfish: { name: 'Catfish', sellPrice: 34, color: '#A08C78', petXp: 21, place: 'lake', common: 7, fight: 0.5, size: [30, 85], hours: [17, 28], weather: ['rain'] },
  river_prawn: { name: 'River Prawn', sellPrice: 38, color: '#6FB6D8', petXp: 23, place: 'lake', common: 6, fight: 0.3, size: [9, 24], hours: MORNING },
  koi_flower: { name: 'Blossom Koi', sellPrice: 40, color: '#FF8562', petXp: 25, place: 'lake', common: 4, fight: 0.4, size: [25, 62], hours: [6, 19] },
  forest_eel: { name: 'Forest Eel', sellPrice: 48, color: '#7AE09B', petXp: 28, place: 'lake', common: 9, fight: 0.65, size: [40, 95], weather: ['rain'] },
  moon_fish: { name: 'Moon Fish', sellPrice: 62, color: '#9AD4FF', petXp: 35, place: 'lake', common: 7, fight: 0.55, size: [20, 48], hours: NIGHT, weather: ['fog'] },
  old_snakehead: { name: 'Old Snakehead', sellPrice: 220, color: '#C79A62', petXp: 70, place: 'lake', common: 0.7, fight: 0.9, size: [90, 140], king: true },

  river_goby: { name: 'River Goby', sellPrice: 22, color: '#A9794C', petXp: 14, place: 'river', common: 10, fight: 0.25, size: [8, 22] },
  stone_crab: { name: 'Stone Crab', sellPrice: 40, color: '#8494A0', petXp: 24, place: 'river', common: 6, fight: 0.3, size: [7, 20], hours: NIGHT, weather: ['rain'] },
  river_pike: { name: 'River Pike', sellPrice: 54, color: '#8CB45A', petXp: 31, place: 'river', common: 6, fight: 0.75, size: [40, 110] },
  red_salmon: { name: 'Red Salmon', sellPrice: 70, color: '#E8604C', petXp: 40, place: 'river', common: 5, fight: 0.8, size: [45, 95], hours: [4, 12], weather: ['autumn'] },
  falls_arowana: { name: 'Falls Arowana', sellPrice: 420, color: '#F2B03C', petXp: 90, place: 'river', common: 0.6, fight: 1, size: [110, 210], king: true },

  ice_minnow: { name: 'Ice Minnow', sellPrice: 20, color: '#D8F2FF', petXp: 13, place: 'spring', common: 10, fight: 0.25, size: [6, 14] },
  crystal_char: { name: 'Crystal Char', sellPrice: 58, color: '#6FD8D0', petXp: 34, place: 'spring', common: 7, fight: 0.55, size: [24, 60], hours: MORNING, weather: ['snow'] },
  frost_koi: { name: 'Frost Koi', sellPrice: 78, color: '#7AE8FF', petXp: 45, place: 'spring', common: 3.5, fight: 0.65, size: [25, 66] },
  glacier_sturgeon: { name: 'Glacier Sturgeon', sellPrice: 320, color: '#6C9BE8', petXp: 80, place: 'spring', common: 0.5, fight: 1, size: [140, 260], king: true },

  mackerel: { name: 'Mackerel', sellPrice: 18, color: '#7FC0C8', petXp: 12, place: 'sea', common: 10, fight: 0.3, size: [18, 40] },
  crab: { name: 'Beach Crab', sellPrice: 32, color: '#FF8A5C', petXp: 20, place: 'sea', common: 7, fight: 0.15, size: [8, 22], hours: [4, 17] },
  octopus: { name: 'Octopus', sellPrice: 44, color: '#E79BD0', petXp: 27, place: 'sea', common: 8, fight: 0.45, size: [20, 60], hours: NIGHT },
  pufferfish: { name: 'Pufferfish', sellPrice: 50, color: '#F6D55C', petXp: 29, place: 'sea', common: 5, fight: 0.5, size: [12, 34], weather: ['sunny'] },
  coral_bream: { name: 'Coral Bream', sellPrice: 56, color: '#FF9078', petXp: 32, place: 'sea', common: 5, fight: 0.5, size: [24, 60] },
  seahorse: { name: 'Seahorse', sellPrice: 66, color: '#FFCB5C', petXp: 38, place: 'sea', common: 3, fight: 0.2, size: [6, 18], hours: MORNING },
  baby_shark: { name: 'Baby Shark', sellPrice: 90, color: '#8FB4D6', petXp: 48, place: 'sea', common: 4, fight: 0.85, size: [55, 110], hours: NIGHT, weather: ['rain', 'fog'] },
  swordfish: { name: 'Swordfish', sellPrice: 360, color: '#5C86D8', petXp: 85, place: 'sea', common: 0.5, fight: 1, size: [160, 320], king: true },
};

export const FISHES = Object.keys(FISH_META) as FishId[];
export const listFishOf = (place: FishPlace): FishId[] => FISHES.filter((id) => FISH_META[id].place === place);

/** A better rod gives a wider mark and forgives more slips. */
export const RODS: Array<{ name: [string, string]; cost: number; mark: number; slips: number; note: [string, string] }> = [
  { name: ['Bamboo rod', 'Cần tre'], cost: 0, mark: 0.22, slips: 1, note: ['Good for small fish', 'Câu cá nhỏ thì đủ'] },
  { name: ['Oak rod', 'Cần gỗ sồi'], cost: 260, mark: 0.27, slips: 2, note: ['Strong enough for a king fish', 'Kéo nổi cá chúa'] },
  { name: ['Moonsilver rod', 'Cần bạc trăng'], cost: 950, mark: 0.33, slips: 3, note: ['King fish bite twice as often', 'Cá chúa cắn nhiều gấp đôi'] },
];
export const getRodLevel = (save: PlayerSave): number => Math.min(RODS.length, Math.max(1, save.rod ?? 1));

export type BaitId = 'worm' | 'shiny';
export const BAITS: Record<BaitId, { name: [string, string]; note: [string, string]; cost: number }> = {
  worm: { name: ['Worms', 'Giun'], note: ['Fish bite twice as fast', 'Cá cắn nhanh gấp đôi'], cost: 20 },
  shiny: { name: ['Golden lure', 'Mồi vàng'], note: ['Rare fish bite far more', 'Cá hiếm cắn nhiều hơn hẳn'], cost: 60 },
};
export const BAIT_PACK = 5;
/** What goes on the next hook; nothing once it has run out. */
export const getBaitOn = (save: PlayerSave): BaitId | null => (save.baitOn && (save.bait?.[save.baitOn] ?? 0) > 0 ? save.baitOn : null);

export function isBiting(id: FishId, hour: number, weather: WeatherType): boolean {
  const f = FISH_META[id];
  if (!f.hours && !f.weather) return true;
  return (!!f.hours && hour >= f.hours[0] && hour < f.hours[1]) || (f.weather?.includes(weather) ?? false);
}

/** Every water has so many good bites a day. After that the fish are wary. */
export const BITES_A_DAY = 8;
export const getBitesToday = (save: PlayerSave, place: FishPlace): number => (save.fishDay?.day === save.dayCount ? save.fishDay[place] ?? 0 : 0);

export function getWait(save: PlayerSave, place: FishPlace, bait: BaitId | null, roll = Math.random()): number {
  return (2.5 + roll * 3.5) * (bait === 'worm' ? 0.5 : 1) * (getBitesToday(save, place) >= BITES_A_DAY ? 3 : 1);
}

/** `deep` is the pool under the falls, the only place its king lives. */
export function pickFish(place: FishPlace, hour: number, weather: WeatherType, rod: number, bait: BaitId | null, roll = Math.random(), deep = false, kings = 1): FishId {
  const weigh = (id: FishId) => {
    const f = FISH_META[id];
    if (!isBiting(id, hour, weather) || (f.king && rod < 2) || (id === 'falls_arowana' && !deep)) return 0;
    return f.common * (f.king ? kings : 1) * (f.king && rod >= 3 ? 2 : 1) * (bait === 'shiny' && f.common <= 5 ? (f.king ? 1.4 : 3) : 1);
  };
  const all = listFishOf(place);
  let left = roll * all.reduce((sum, id) => sum + weigh(id), 0);
  for (const id of all) {
    left -= weigh(id);
    if (left < 0) return id;
  }
  return all[0];
}

/** Most are middling. A clean catch, with no slips, brings in bigger ones. */
export function rollSize(id: FishId, clean: boolean, roll = Math.random()): number {
  const [least, most] = FISH_META[id].size;
  return Math.round(least + (most - least) * (clean ? 0.15 + 0.85 * roll ** 1.2 : 0.75 * roll ** 1.4));
}
/** So big that it makes two portions, for the pot and at the market. */
export const isBigFish = (id: FishId, cm: number): boolean => {
  const [least, most] = FISH_META[id].size;
  return !FISH_META[id].king && cm >= least + (most - least) * 0.75;
};

export const getPulls = (id: FishId): number => (FISH_META[id].king ? 3 : FISH_META[id].fight >= 0.6 ? 2 : 1);

const SET_PRIZE: Record<FishPlace, { text: [string, string]; gold: number; orbs: number }> = {
  lake: { text: ['300 gold and a Silver Rope', '300 vàng và 1 Dây Bạc'], gold: 300, orbs: 1 },
  river: { text: ['400 gold and a Silver Rope', '400 vàng và 1 Dây Bạc'], gold: 400, orbs: 1 },
  spring: { text: ['250 gold and a Silver Rope', '250 vàng và 1 Dây Bạc'], gold: 250, orbs: 1 },
  sea: { text: ['500 gold and 2 Silver Ropes', '500 vàng và 2 Dây Bạc'], gold: 500, orbs: 2 },
};
export const getSetPrize = (place: FishPlace): [string, string] => SET_PRIZE[place].text;

/** Puts a fish in the bag and in the book. */
export function landFish(save: PlayerSave, id: FishId, cm: number): { save: PlayerSave; isNew: boolean; record: boolean; big: boolean; finished: FishPlace | null } {
  const place = FISH_META[id].place;
  const known = new Set(save.caughtFishSpecies ?? []);
  const isNew = !known.has(id);
  known.add(id);
  const best = save.fishBest?.[id] ?? 0;
  const big = isBigFish(id, cm);
  const today = save.fishDay?.day === save.dayCount ? save.fishDay : { day: save.dayCount };
  let next: PlayerSave = {
    ...save,
    fishCaught: { ...save.fishCaught, [id]: (save.fishCaught[id] ?? 0) + (big ? 2 : 1) },
    caughtFishSpecies: [...known],
    fishBest: { ...save.fishBest, [id]: Math.max(best, cm) },
    fishDay: { ...today, [place]: getBitesToday(save, place) + 1 },
  };
  const finished = !save.fishSets?.includes(place) && listFishOf(place).every((f) => known.has(f)) ? place : null;
  if (finished) {
    const prize = SET_PRIZE[finished];
    next = { ...next, gold: next.gold + prize.gold, ...addRopes(next, 'gold', prize.orbs), fishSets: [...(save.fishSets ?? []), finished] };
  }
  return { save: next, isNew, record: !isNew && cm > best, big, finished };
}

const WEATHER_WORD: Record<WeatherType, [string, string]> = {
  sunny: ['on sunny days', 'trời nắng'], rain: ['in the rain', 'trời mưa'], autumn: ['on windy days', 'trời gió'], snow: ['in the snow', 'trời tuyết'], fog: ['in fog', 'trời sương'],
};

/** When to look for it, for the fish book. */
export function getFishHint(id: FishId, lang: LanguageCode): string {
  const f = FISH_META[id];
  const vi = lang === 'vi';
  if (id === 'falls_arowana') return vi ? 'Vực dưới Thác Bạc. Cần gỗ sồi trở lên' : 'The pool under Silver Falls. Needs an oak rod';
  if (f.king) return vi ? 'Rất hiếm. Cần gỗ sồi trở lên' : 'Very rare. Needs an oak rod';
  const when: string[] = [];
  if (f.hours) when.push(f.hours === NIGHT ? (vi ? 'ban đêm' : 'at night') : `${f.hours[0]}:00–${f.hours[1] % 24}:00`);
  for (const w of f.weather ?? []) when.push(WEATHER_WORD[w][vi ? 1 : 0]);
  const text = when.length ? when.join(vi ? ' hoặc ' : ' or ') : vi ? 'lúc nào cũng có' : 'any time';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Worth a word on television: what only this day's weather, or its night, brings. */
export function getFishNews(weathers: WeatherType[]): FishId[] {
  return FISHES.filter((id) => FISH_META[id].weather?.some((w) => weathers.includes(w)));
}
