import { MONSTER_META, PET_EVOLVED_META, getXpForNextLevel } from './data';
import { getVariantName } from './bestiary';
import { localize } from './content';
import { FoodChoice, getFoodBond, takeItem } from './petFood';
import { CaughtPet, FoodId, PetSpecies, PetRarity, PetSize, PetTrait, LanguageCode, PlayerSave } from './types';

export const TEAM_SIZE = 3;
const PEN_ROOM = [20, 26, 32, 40];
const MEALS_A_DAY = 2;
const PETTING_BOND = 6;

interface TraitMeta {
  name: [string, string];
  effect: [string, string];
  /** Each is a multiplier; missing means 1. */
  damage?: number;
  health?: number;
  hurt?: number;
  xp?: number;
  bond?: number;
  gold?: number;
  price?: number;
  meals?: number;
  work?: number;
  hunger?: number;
}

export const TRAITS: Record<PetTrait, TraitMeta> = {
  fierce: { name: ['Fierce', 'Hung hăng'], effect: ['Hits 20% harder, gets hurt 15% more', 'Đánh mạnh hơn 20%, bị đau hơn 15%'], damage: 1.2, hurt: 1.15 },
  sturdy: { name: ['Sturdy', 'Lì đòn'], effect: ['35% more health', 'Nhiều hơn 35% máu'], health: 1.35 },
  timid: { name: ['Timid', 'Nhát gan'], effect: ['Hits 15% softer, gets hurt 30% less', 'Đánh nhẹ hơn 15%, ít đau hơn 30%'], damage: 0.85, hurt: 0.7 },
  bright: { name: ['Bright', 'Sáng dạ'], effect: ['Learns 30% faster', 'Lên cấp nhanh hơn 30%'], xp: 1.3 },
  cuddly: { name: ['Cuddly', 'Quấn người'], effect: ['Grows fond of you 40% faster', 'Thân thiết nhanh hơn 40%'], bond: 1.4 },
  glutton: { name: ['Big eater', 'Háu ăn'], effect: ['Eats one more meal a day', 'Mỗi ngày ăn thêm được 1 bữa'], meals: 1 },
  lucky: { name: ['Lucky', 'May mắn'], effect: ['Monsters drop 15% more gold while it is out', 'Quái rơi thêm 15% vàng khi nó ra trận'], gold: 1.15 },
  handsome: { name: ['Handsome', 'Đẹp mã'], effect: ['Sells for 60% more', 'Bán được giá hơn 60%'], price: 1.6 },
  diligent: { name: ['Diligent', 'Chăm chỉ'], effect: ['Works 35% faster on the farm', 'Làm việc ở nông trại nhanh hơn 35%'], work: 1.35 },
  hearthborn: { name: ['Hearthborn', 'Con của lửa'], effect: ['Learns 30% faster and brings 20% more gold', 'Lên cấp nhanh hơn 30%, quái rơi thêm 20% vàng'], xp: 1.3, gold: 1.2 },
  lazy: { name: ['Lazy', 'Lười'], effect: ['Works 25% slower, eats half as much', 'Làm việc chậm hơn 25%, ăn ít đi một nửa'], work: 0.75, hunger: 0.5 },
};
const TRAIT_IDS = (Object.keys(TRAITS) as PetTrait[]).filter((id) => id !== 'hearthborn');

type Boost = Pick<TraitMeta, 'damage' | 'health' | 'price' | 'work' | 'hunger'>;
/** Every size is good for something: small ones at farm work, big ones in a fight. */
export const SIZES: Array<Boost & { name: [string, string]; scale: number; note: [string, string] }> = [
  { name: ['Small', 'Nhỏ'], scale: 0.8, note: ['Eats little and works fast', 'Ăn ít, làm vườn nhanh'], health: 0.85, work: 1.15, hunger: 0.8, price: 0.85 },
  { name: ['Medium', 'Vừa'], scale: 1, note: ['Good at a bit of everything', 'Việc gì cũng làm được'] },
  { name: ['Large', 'Lớn'], scale: 1.28, note: ['Tougher, but eats more', 'Khỏe hơn, ăn nhiều hơn'], health: 1.2, damage: 1.08, hunger: 1.3, price: 1.3 },
  { name: ['Giant', 'Khổng lồ'], scale: 1.6, note: ['Very tough, slow at farm work', 'Rất khỏe, làm vườn chậm'], health: 1.45, damage: 1.18, work: 0.9, hunger: 1.6, price: 2 },
];
const RARITY_BOOST: Boost[] = [
  {}, { health: 1.06, damage: 1.06, price: 1.4 }, { health: 1.14, damage: 1.12, price: 2.2 }, { health: 1.25, damage: 1.22, work: 1.2, price: 5 },
];
/** Traits nobody would be glad to see on a precious pet. */
const PLAIN: PetTrait[] = ['timid', 'lazy', 'glutton'];

/** The better the find, the better its nature. */
export function rollTraitsFor(rarity: PetRarity, leader: boolean): PetTrait[] {
  if (rarity === 0) return rollTraits(Math.random, leader).slice(0, leader ? 2 : 1);
  if (rarity === 1) return rollTraits(Math.random, true);
  const good = rollTraits(Math.random, true, PLAIN);
  return rarity === 3 ? ['hearthborn', good[0]] : good;
}

export const FAVOURITE_FOOD: Record<PetSpecies, FoodId> = {
  slime: 'moon_berry', mushroom: 'apple', fox: 'golden_carp', sheep: 'gold_shroom', golem: 'moss_fruit', bat: 'orange', wisp: 'ember_flower', otter: 'river_goby', goat: 'red_berry',
};

/** One or two traits, always two for `both`. Pass `random` to always get the same ones. */
export function rollTraits(random: () => number = Math.random, both = false, never: PetTrait[] = []): PetTrait[] {
  const pool: PetTrait[] = TRAIT_IDS.filter((id) => !never.includes(id));
  const take = () => pool.splice(Math.floor(random() * pool.length), 1)[0];
  const first = take();
  // Nobody is both fierce and timid, or diligent and lazy
  const opposite = ({ fierce: 'timid', timid: 'fierce', diligent: 'lazy', lazy: 'diligent' } as Partial<Record<PetTrait, PetTrait>>)[first];
  if (opposite && pool.includes(opposite)) pool.splice(pool.indexOf(opposite), 1);
  return both || random() < 0.4 ? [first, take()] : [first];
}

/** For pets caught before there were traits: always the same for the same pet. */
export function traitsFromUid(uid: string): PetTrait[] {
  let seed = 7;
  for (const ch of uid) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
  return rollTraits(() => {
    seed = (seed * 48271 + 11) % 2147483647;
    return seed / 2147483647;
  });
}

/** Pets from before there were sizes get one that never changes. Leaders were always big. */
export function sizeFromUid(uid: string, leader: boolean): PetSize {
  let seed = 11;
  for (const ch of uid) seed = (seed * 33 + ch.charCodeAt(0)) % 1000003;
  const roll = (seed % 1000) / 1000;
  return leader ? (roll < 0.75 ? 2 : 3) : roll < 0.3 ? 0 : roll < 0.8 ? 1 : 2;
}

type Multiplier = 'damage' | 'health' | 'hurt' | 'xp' | 'bond' | 'gold' | 'price' | 'work' | 'hunger';
export const getTraitEffect = (pet: CaughtPet, kind: Multiplier): number =>
  (pet.traits ?? []).reduce((total, id) => total * (TRAITS[id][kind] ?? 1), 1)
  * ((SIZES[pet.size ?? 1] as Partial<Record<Multiplier, number>>)[kind] ?? 1) * ((RARITY_BOOST[pet.rarity ?? 0] as Partial<Record<Multiplier, number>>)[kind] ?? 1);

export const getPetMaxHp = (pet: CaughtPet): number =>
  Math.round((46 + pet.level * 14 + (pet.evolutionStage ?? 0) * 40) * getTraitEffect(pet, 'health'));
export const getPetHp = (pet: CaughtPet): number => Math.min(getPetMaxHp(pet), pet.hp ?? Infinity);
/** Out of health; it sleeps until the next morning. */
export const isResting = (pet: CaughtPet): boolean => pet.hp !== undefined && pet.hp <= 0;

export const getPetXpNeeded = (level: number): number => Math.round(getXpForNextLevel(level) * 0.5);

/** Trains a pet in place, up to the hero's own level. Returns the levels gained. */
export function trainPet(pet: CaughtPet, amount: number, heroLevel: number): number {
  const before = pet.level;
  pet.xp = (pet.xp ?? 0) + amount * getTraitEffect(pet, 'xp');
  while (pet.level < heroLevel && pet.xp >= getPetXpNeeded(pet.level)) {
    pet.xp -= getPetXpNeeded(pet.level);
    pet.level += 1;
    pet.bonusDmg += 3;
    pet.bonusHp += 10;
  }
  pet.xp = Math.min(pet.xp, getPetXpNeeded(pet.level));
  return pet.level - before;
}

/** Still carries a name the game gave it, not one of the player's. */
export function hasGivenName(pet: CaughtPet): boolean {
  const { titles, titlesVi } = PET_EVOLVED_META[pet.species];
  return / #\d+$/.test(pet.nickname) || [...titles, ...titlesVi, MONSTER_META[pet.species].name].includes(pet.nickname);
}

const STARTER = ['Sprout Slime', 'Slime Lá'];
/** Every name the game gives by itself, in both languages. */
const getGivenNames = (species: CaughtPet['species']): Array<[string, string]> => {
  const { titles, titlesVi } = PET_EVOLVED_META[species];
  const plain = MONSTER_META[species].name;
  const variants = (['ember', 'frost'] as const).flatMap((v) => getVariantName(species, v) ?? []);
  return [
    ...titles.map((en, i): [string, string] => [en, titlesVi[i]]), [plain, localize(plain, 'vi')], [STARTER[0], STARTER[1]],
    ...(variants.length ? Array.from({ length: variants.length / 2 }, (_, i): [string, string] => [variants[i * 2], variants[i * 2 + 1]]) : []),
  ];
};
/** Names the game gave change with the language; those the player chose stay. */
export function renamePets(pets: CaughtPet[], lang: LanguageCode) {
  const [from, to] = lang === 'vi' ? [0, 1] : [1, 0];
  for (const pet of pets) {
    const [, name, tail] = /^(.*?)( #\d+)?$/.exec(pet.nickname)!;
    const pair = getGivenNames(pet.species).find((p) => p[from] === name);
    if (pair) pet.nickname = pair[to] + (tail ?? '');
  }
}

export function getMealsLeft(pet: CaughtPet, day: number): number {
  const most = MEALS_A_DAY + (pet.traits ?? []).reduce((sum, id) => sum + (TRAITS[id].meals ?? 0), 0);
  return most - (pet.mealDay === day ? pet.meals ?? 0 : 0);
}

/** How much closer this food brings this pet. */
export const getMealBond = (pet: CaughtPet, food: FoodChoice): number =>
  Math.max(4, Math.round(getFoodBond(food) * 0.4 * (FAVOURITE_FOOD[pet.species] === food.id ? 2 : 1) * getTraitEffect(pet, 'bond')));

const patchPet = (save: PlayerSave, uid: string, patch: Partial<CaughtPet>): PlayerSave => ({
  ...save, pets: save.pets.map((p) => (p.uid === uid ? { ...p, ...patch } : p)),
});

/** The save after a pet eats one. Nothing changes when it is full for the day. */
export function feedPet(save: PlayerSave, pet: CaughtPet, food: FoodChoice): { save: PlayerSave; gain: number } {
  if (getMealsLeft(pet, save.dayCount) <= 0) return { save, gain: 0 };
  const gain = getMealBond(pet, food);
  const meals = (pet.mealDay === save.dayCount ? pet.meals ?? 0 : 0) + 1;
  return {
    save: patchPet({ ...save, ...takeItem(save, food, 1) }, pet.uid, { bond: Math.min(100, pet.bond + gain), meals, mealDay: save.dayCount }),
    gain,
  };
}

/** Strokes a pet in place, once a day. Returns how much closer it brought it. */
export function strokePet(pet: CaughtPet, day: number): number {
  if (pet.strokedDay === day) return 0;
  const gain = Math.round(PETTING_BOND * getTraitEffect(pet, 'bond'));
  pet.strokedDay = day;
  pet.bond = Math.min(100, pet.bond + gain);
  return gain;
}

export const getPenRoom = (save: PlayerSave): number => PEN_ROOM[save.cottageLevel - 1] ?? PEN_ROOM[0];
export const isPenFull = (save: PlayerSave): boolean => save.pets.length >= getPenRoom(save);

export const getTeam = (save: PlayerSave): CaughtPet[] =>
  (save.team ?? []).map((uid) => save.pets.find((p) => p.uid === uid)).filter((p): p is CaughtPet => Boolean(p));

/** The one that is out, or the first in the team fit to go. */
export function pickActive(save: PlayerSave): string | null {
  const fit = getTeam(save).filter((p) => !isResting(p));
  return (fit.find((p) => p.uid === save.activePetUid) ?? fit[0])?.uid ?? null;
}

/** Puts a pet in the team, in the place of `instead` when that is given. */
export function joinTeam(save: PlayerSave, uid: string, instead?: string): PlayerSave {
  const team = getTeam(save).map((p) => p.uid);
  if (team.includes(uid) || (team.length >= TEAM_SIZE && !instead)) return save;
  const next = { ...save, workers: (save.workers ?? []).filter((id) => id !== uid), team: instead ? team.map((id) => (id === instead ? uid : id)) : [...team, uid] };
  return { ...next, activePetUid: pickActive(next) };
}

export function leaveTeam(save: PlayerSave, uid: string): PlayerSave {
  const team = getTeam(save).map((p) => p.uid);
  if (team.length <= 1) return save;
  const next = { ...save, team: team.filter((id) => id !== uid) };
  return { ...next, activePetUid: pickActive(next) };
}

/** Locked pets, farm hands and the team never leave. The team always has someone in it, so neither does the last pet. */
export const canPart = (save: PlayerSave, pet: CaughtPet): boolean => !pet.locked && !(save.team ?? []).includes(pet.uid) && !(save.workers ?? []).includes(pet.uid);

export function getPetPrice(pet: CaughtPet): number {
  const { petBonusDmg, petBonusHp } = MONSTER_META[pet.species];
  const base = 11 + petBonusDmg * 1.2 + petBonusHp * 0.3;
  return Math.round(base * (1 + (pet.level - 1) * 0.12) * (1 + (pet.evolutionStage ?? 0) * 0.6) * (pet.variant ? 1.25 : 1) * (pet.alpha ? 1.4 : 1) * getTraitEffect(pet, 'price'));
}

export const getReleaseDust = (pet: CaughtPet): number => 3 + pet.level;

/** Lets pets go, back to the wild or to Lila. Any that may not leave stay. */
export function partWith(save: PlayerSave, uids: string[], how: 'sell' | 'release'): { save: PlayerSave; gone: number; gold: number; dust: number; orbs: number } {
  const leaving = save.pets.filter((p) => uids.includes(p.uid) && canPart(save, p));
  const gold = how === 'sell' ? leaving.reduce((sum, p) => sum + getPetPrice(p), 0) : 0;
  const dust = how === 'release' ? leaving.reduce((sum, p) => sum + getReleaseDust(p), 0) : 0;
  const orbs = how === 'release' ? leaving.length : 0;
  return {
    save: { ...save, pets: save.pets.filter((p) => !leaving.includes(p)), gold: save.gold + gold, dust: save.dust + dust, heartOrbs: save.heartOrbs + orbs },
    gone: leaving.length, gold, dust, orbs,
  };
}
