import { DailyQuest, DailyQuestKind, PlayerSave } from './types';

interface Chore { name: [en: string, vi: string]; target: number; gold: number; dust: number; ropes: number }

export const CHORES: Record<DailyQuestKind, Chore> = {
  defeat_monsters: { name: ['Defeat monsters', 'Hạ quái'], target: 4, gold: 60, dust: 20, ropes: 1 },
  catch_pet: { name: ['Tame a wild one', 'Thuần 1 con thú hoang'], target: 1, gold: 70, dust: 25, ropes: 2 },
  perfect_block: { name: ['Block just in time', 'Đỡ đúng lúc'], target: 3, gold: 60, dust: 30, ropes: 1 },
  beat_elite: { name: ['Beat an elite monster', 'Hạ 1 quái tinh anh'], target: 1, gold: 90, dust: 30, ropes: 1 },
  harvest_crops: { name: ['Harvest crops', 'Thu hoạch'], target: 2, gold: 45, dust: 15, ropes: 1 },
  plant_seeds: { name: ['Plant seeds', 'Gieo hạt'], target: 3, gold: 40, dust: 15, ropes: 1 },
  pick_fruit: { name: ['Pick from bushes and trees', 'Hái quả'], target: 4, gold: 40, dust: 12, ropes: 1 },
  cook_meal: { name: ['Cook a meal', 'Nấu 1 món'], target: 1, gold: 55, dust: 18, ropes: 1 },
  catch_fish: { name: ['Catch fish', 'Câu cá'], target: 2, gold: 55, dust: 18, ropes: 1 },
  clean_catch: { name: ['Land a fish without a slip', 'Câu 1 con không trượt nhịp'], target: 1, gold: 60, dust: 20, ropes: 1 },
  give_gift: { name: ['Give somebody a gift', 'Tặng quà cho 1 người'], target: 1, gold: 45, dust: 15, ropes: 1 },
  stroke_pet: { name: ['Stroke a pet', 'Vuốt ve thú cưng'], target: 1, gold: 35, dust: 12, ropes: 1 },
};

/** One to fight, one to grow, one to take slowly. */
const TURNS: DailyQuestKind[][] = [
  ['defeat_monsters', 'catch_pet', 'perfect_block', 'beat_elite'],
  ['harvest_crops', 'pick_fruit', 'plant_seeds', 'cook_meal'],
  ['catch_fish', 'give_gift', 'clean_catch', 'stroke_pet'],
];

/** Never the same chore two days running, and sixteen days before a day comes round again. */
export function createDailyQuests(day: number): DailyQuest[] {
  const round = Math.floor((day - 1) / 4);
  return TURNS.map((kinds, i) => {
    const kind = kinds[(day - 1 + round * i) % 4];
    const { name, target, gold, dust, ropes } = CHORES[kind];
    return { id: `q_${kind}_${day}`, kind, title: name[0], progress: 0, target, rewardGold: gold, rewardDust: dust, rewardOrbs: ropes, claimed: false };
  });
}

/** Adds to a chore; `done` is set when that finished it. */
export function countDaily(save: PlayerSave, kind: DailyQuestKind, amount = 1): { quests: DailyQuest[]; changed: boolean; done: boolean } {
  let changed = false;
  let done = false;
  const quests = save.dailyQuests.map((q) => {
    if (q.kind !== kind || q.claimed || q.progress >= q.target) return q;
    changed = true;
    const progress = Math.min(q.target, q.progress + amount);
    done ||= progress >= q.target;
    return { ...q, progress };
  });
  return { quests, changed, done };
}
