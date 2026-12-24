import { COTTAGE_UPGRADES, CROP_META } from './data';
import { FRUITS, readFruits } from './fruit';
import { FoodChoice, takeItem } from './petFood';
import { isPressing } from './press';
import { getTeam, getTraitEffect, trainPet } from './pets';
import { BossMaterialId, CaughtPet, CropId, FarmBox, FishId, FruitId, PetSpecies, PlayerSave } from './types';

const WORK_ROOM = [2, 3, 4, 6];
export const TROUGH_ROOM = 30;
/** How much of its belly an hour of work takes, and a meal fills. */
const HUNGER = 3.5;
const MEAL = 50;
const WORK_XP = 9;
export const WOOL_PRICE = 32;

interface Job {
  name: [string, string];
  about: [string, string];
  /** Hours one round takes a beginner. */
  hours: number;
  night?: boolean;
}

export const JOBS: Record<PetSpecies, Job> = {
  slime: { name: ['Waters', 'Tưới cây'], about: ['Waters every dry plot during the day', 'Ban ngày tưới hết các ô đất khô'], hours: 0.5 },
  mushroom: { name: ['Sows and tends', 'Gieo và chăm cây'], about: ['Sows your seeds in empty plots; crops grow 10% faster', 'Lấy hạt của bạn gieo vào ô trống, cây lớn nhanh hơn 10%'], hours: 1 },
  fox: { name: ['Forages', 'Đi tìm đồ'], about: ['Brings back fruit, now and then a Hemp Rope', 'Tha trái cây về, lâu lâu được một Dây Gai'], hours: 3 },
  sheep: { name: ['Grows wool', 'Cho len'], about: ['Gives wool that sells well', 'Cho len, bán được giá'], hours: 7 },
  golem: { name: ['Digs', 'Đào mỏ'], about: ['Digs up dust, very rarely a boss core', 'Đào ra bụi, rất hiếm khi trúng lõi boss'], hours: 2 },
  bat: { name: ['Harvests', 'Thu hoạch'], about: ['Carries ripe crops into the chest at night', 'Ban đêm hái cây chín bỏ vào rương'], hours: 0.75, night: true },
  wisp: { name: ['Lights the night', 'Soi đèn'], about: ['Crops grow 45% faster at night', 'Ban đêm cây lớn nhanh hơn 45%'], hours: 1, night: true },
  otter: { name: ['Fishes', 'Bắt cá'], about: ['Brings fish from the lake and the river', 'Bắt cá hồ, cá sông bỏ vào rương'], hours: 3.5 },
  goat: { name: ['Finds seeds', 'Tìm hạt giống'], about: ['Comes back from the slopes with seeds in its coat', 'Đi rong trên núi, mang hạt giống về'], hours: 2.5 },
};

export const getStars = (pet: CaughtPet): number => 1 + (pet.evolutionStage ?? 0);
export const getWorkRoom = (save: PlayerSave): number => WORK_ROOM[save.cottageLevel - 1] ?? WORK_ROOM[0];
export const getWorkers = (save: PlayerSave): CaughtPet[] =>
  (save.workers ?? []).map((uid) => save.pets.find((p) => p.uid === uid)).filter((p): p is CaughtPet => Boolean(p)).slice(0, getWorkRoom(save));
export const getBelly = (pet: CaughtPet): number => pet.belly ?? 80;
/** Hour runs from 4 to 28, like the clock. */
export const isOnShift = (pet: CaughtPet, hour: number): boolean => (JOBS[pet.species].night ? hour >= 18 || hour < 6 : hour >= 6 && hour < 20);

/** 1 is a beginner with a full belly. Hungry pets slow down, but never stop. */
export const getWorkSpeed = (pet: CaughtPet): number =>
  (0.5 + getStars(pet) * 0.5) * (1 + pet.bond / 250) * getTraitEffect(pet, 'work') * (getBelly(pet) <= 0 ? 0.4 : 1);

export function setWorking(save: PlayerSave, uid: string, on: boolean): PlayerSave {
  const now = getWorkers(save).map((p) => p.uid);
  if (!on) return { ...save, workers: now.filter((id) => id !== uid) };
  if (now.includes(uid) || now.length >= getWorkRoom(save) || getTeam(save).some((p) => p.uid === uid)) return save;
  return { ...save, workers: [...now, uid] };
}

const OTTER_CATCH: FishId[] = ['perch', 'perch', 'golden_carp', 'golden_carp', 'river_goby', 'river_goby', 'river_prawn', 'catfish', 'river_pike'];

const emptyBox = (): FarmBox => ({ crops: {}, fruits: {}, cores: {}, fish: {}, seeds: {}, wool: 0, dust: 0, orbs: 0 });
export function readBox(raw: unknown): FarmBox {
  const from = (raw && typeof raw === 'object' ? raw : {}) as Partial<FarmBox>;
  const count = (v: unknown) => (Number.isFinite(v) ? Math.max(0, Math.floor(v as number)) : 0);
  return {
    crops: from.crops && typeof from.crops === 'object' ? from.crops : {},
    fruits: from.fruits && typeof from.fruits === 'object' ? from.fruits : {},
    cores: from.cores && typeof from.cores === 'object' ? from.cores : {},
    fish: from.fish && typeof from.fish === 'object' ? from.fish : {},
    seeds: from.seeds && typeof from.seeds === 'object' ? from.seeds : {},
    wool: count(from.wool), dust: count(from.dust), orbs: count(from.orbs),
  };
}

type BoxItem = CropId | FruitId | FishId | BossMaterialId | `seed_${CropId}` | 'wool' | 'dust' | 'rope_hemp';
export function listBox(box: FarmBox | undefined): Array<{ id: BoxItem; qty: number }> {
  if (!box) return [];
  return [
    ...(Object.entries({ ...box.crops, ...box.fruits, ...box.fish, ...box.cores }) as Array<[BoxItem, number]>).map(([id, qty]) => ({ id, qty })),
    ...(Object.entries(box.seeds) as Array<[CropId, number]>).map(([id, qty]) => ({ id: `seed_${id}` as const, qty })),
    { id: 'wool' as const, qty: box.wool }, { id: 'dust' as const, qty: box.dust }, { id: 'rope_hemp' as const, qty: box.orbs },
  ].filter((i) => i.qty > 0);
}

/** Everything in the chest goes into the bag. */
export function emptyChest(save: PlayerSave): PlayerSave {
  const box = save.farmBox;
  if (!box) return save;
  const add = <K extends string>(have: Record<K, number>, more: Partial<Record<K, number>>): Record<K, number> => {
    const sum = { ...have };
    for (const id of Object.keys(more) as K[]) sum[id] = (sum[id] ?? 0) + (more[id] ?? 0);
    return sum;
  };
  return {
    ...save, farmBox: emptyBox(),
    harvested: add(save.harvested, box.crops),
    fishCaught: { ...save.fishCaught, ...add(save.fishCaught, box.fish) },
    seeds: { ...save.seeds, ...add(save.seeds, box.seeds) },
    fruits: add(readFruits(save.fruits), box.fruits),
    bossMaterials: add(save.bossMaterials ?? { ember_core: 0, frost_core: 0, moonfang_shard: 0 }, box.cores),
    wool: (save.wool ?? 0) + box.wool, dust: save.dust + box.dust, heartOrbs: save.heartOrbs + box.orbs,
  };
}

/** A fruit is one meal; crops and fish are two. */
export const getMealsIn = (food: FoodChoice): number => (food.kind === 'fruit' ? 1 : 2);
export function fillTrough(save: PlayerSave, food: FoodChoice): PlayerSave {
  const meals = (save.trough ?? 0) + getMealsIn(food);
  return meals > TROUGH_ROOM ? save : { ...save, ...takeItem(save, food, 1), trough: meals };
}

/** What helping pets do to growth: tending counts all day, lights only at night. */
export function getGrowthHelp(save: PlayerSave, hour: number): number {
  let help = 1;
  for (const pet of getWorkers(save)) {
    if (!isOnShift(pet, hour)) continue;
    if (pet.species === 'mushroom') help += 0.1 * getWorkSpeed(pet);
    if (pet.species === 'wisp') help += 0.45 * getWorkSpeed(pet);
  }
  return Math.min(2.2, help);
}

/** The plot a pet is busy with. Two of a kind never pick the same one. */
export function getPlotInHand(save: PlayerSave, pet: CaughtPet): number {
  const open = save.plots.slice(0, COTTAGE_UPGRADES[save.cottageLevel - 1]?.plots ?? 6);
  const fits = open.flatMap((plot, i) => {
    if (pet.species === 'slime') return plot.cropId && !plot.watered && plot.progress < 1 ? [i] : [];
    if (pet.species === 'mushroom') return !plot.cropId ? [i] : [];
    if (pet.species === 'bat') return plot.cropId && plot.progress >= 1 ? [i] : [];
    return [];
  });
  const place = getWorkers(save).filter((p) => p.species === pet.species).indexOf(pet);
  return fits[place] ?? -1;
}

const pickSeed = (save: PlayerSave): CropId | null =>
  (Object.keys(CROP_META) as CropId[]).reduce<CropId | null>((best, id) => ((save.seeds[id] ?? 0) > (best ? save.seeds[best] : 0) ? id : best), null);

export interface WorkDone {
  pet: CaughtPet;
  plot: number;
  got?: BoxItem;
}

/** One finished round. Null when there was nothing to do. */
function finishRound(save: PlayerSave, box: FarmBox, pet: CaughtPet): WorkDone | null {
  const at = getPlotInHand(save, pet);
  const plot = save.plots[at];
  switch (pet.species) {
    case 'slime':
      if (!plot) return null;
      plot.watered = true;
      return { pet, plot: at };
    case 'mushroom': {
      const seed = plot && pickSeed(save);
      if (!seed) return null;
      save.seeds[seed] -= 1;
      Object.assign(plot, { cropId: seed, progress: 0.05, watered: save.weather === 'rain' });
      return { pet, plot: at };
    }
    case 'bat': {
      const crop = plot?.cropId;
      if (!crop) return null;
      box.crops[crop] = (box.crops[crop] ?? 0) + 1;
      Object.assign(plot, { cropId: null, progress: 0, watered: false });
      return { pet, plot: at, got: crop };
    }
    case 'fox': {
      if (Math.random() < 0.12) {
        box.orbs += 1;
        return { pet, plot: -1, got: 'rope_hemp' };
      }
      const fruit = FRUITS[Math.floor(Math.random() * FRUITS.length)];
      box.fruits[fruit] = (box.fruits[fruit] ?? 0) + 1;
      return { pet, plot: -1, got: fruit };
    }
    case 'sheep':
      box.wool += 1;
      return { pet, plot: -1, got: 'wool' };
    case 'golem': {
      if (Math.random() < 0.012) {
        const cores: BossMaterialId[] = ['ember_core', 'frost_core', 'moonfang_shard'];
        const core = cores[Math.floor(Math.random() * cores.length)];
        box.cores[core] = (box.cores[core] ?? 0) + 1;
        return { pet, plot: -1, got: core };
      }
      box.dust += 4;
      return { pet, plot: -1, got: 'dust' };
    }
    case 'otter': {
      const fish = OTTER_CATCH[Math.floor(Math.random() * OTTER_CATCH.length)];
      box.fish[fish] = (box.fish[fish] ?? 0) + 1;
      return { pet, plot: -1, got: fish };
    }
    case 'goat': {
      // The dearer the crop, the rarer its seed
      const r = Math.random();
      const seed: CropId = r < 0.4 ? 'moon_berry' : r < 0.7 ? 'gold_shroom' : r < 0.9 ? 'ember_flower' : 'moss_fruit';
      box.seeds[seed] = (box.seeds[seed] ?? 0) + 1;
      return { pet, plot: -1, got: `seed_${seed}` };
    }
    case 'wisp':
      return { pet, plot: -1 };
  }
}

/** The strong one that turns the press while there is fruit in it, instead of its own work. */
export const getPressHand = (save: PlayerSave, hour: number): CaughtPet | null =>
  (isPressing(save.press) && getWorkers(save).find((p) => (p.species === 'golem' || p.species === 'goat') && isOnShift(p, hour) && getBelly(p) > 0)) || null;

/** Lets the farm hands work for some hours, in place. `hour` is when that starts. */
export function runFarm(save: PlayerSave, hours: number, hour: number): WorkDone[] {
  const done: WorkDone[] = [];
  const box = (save.farmBox ??= emptyBox());
  const turning = getPressHand(save, hour);
  for (const pet of getWorkers(save)) {
    if (!isOnShift(pet, hour)) continue;
    // Gardeners with nothing to do wait without getting hungry
    if ((pet.species === 'slime' || pet.species === 'bat') && getPlotInHand(save, pet) < 0) continue;
    let belly = getBelly(pet) - hours * HUNGER * getTraitEffect(pet, 'hunger');
    if (belly <= 50 && (save.trough ?? 0) > 0) {
      save.trough = (save.trough ?? 0) - 1;
      belly = Math.min(100, Math.max(0, belly) + MEAL);
    }
    pet.belly = Math.max(0, belly);
    if (pet === turning) {
      trainPet(pet, WORK_XP * hours, save.level);
      continue;
    }
    pet.workDone = (pet.workDone ?? 0) + (hours * getWorkSpeed(pet)) / JOBS[pet.species].hours;
    while (pet.workDone >= 1) {
      pet.workDone -= 1;
      const round = finishRound(save, box, pet);
      if (!round) {
        pet.workDone = 0;
        break;
      }
      done.push(round);
      trainPet(pet, WORK_XP * JOBS[pet.species].hours, save.level);
    }
  }
  return done;
}
