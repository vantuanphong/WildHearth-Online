import { BossId } from './bestiary';
import { MonsterPose } from './assetLoader';
import { ActiveMonster, MonsterSpecies } from './types';

/** The first time a boss is met everything stops to look at it. After that it only roars. */
export interface Meeting {
  boss: ActiveMonster;
  t: number;
}

/** Up off the ground, or down out of the sky. */
export const RISE_AT = 0.8;
export const ROAR_AT = 1.6;
/** The eye goes back to the hero. */
export const BACK_AT = 3;
export const MEETING_TIME = 3.6;
/** From when on a key can cut it short; before that it was meant for the fight. */
export const SKIP_FROM = 0.7;

export const getMeetId = (id: BossId): string => `met_${id}`;

/** Said under the name. */
export const EPITHETS: Record<BossId, [en: string, vi: string]> = {
  forest: ['It was asleep before the first tree grew', 'Ngủ ở đây từ hồi rừng chưa có cây nào'],
  night_alpha: ['Leads the hunt while the moon is up', 'Trăng lên là dẫn cả bầy đi săn'],
  cavern: ['Every crack in this cave is its work', 'Vết nứt nào trong hang cũng do nó cào ra'],
  frost: ['Nobody has gone past it yet', 'Chưa ai đi qua được chỗ nó đứng'],
  summit: ['It keeps the wind up here for itself', 'Giữ hết gió trên đỉnh núi cho riêng mình'],
};

export function getMeetingPose(species: MonsterSpecies, t: number): MonsterPose | null {
  if (species === 'hawk') {
    if (t < RISE_AT + 0.45) return 'Raise';
    if (t < ROAR_AT) return 'Slam';
    return t < BACK_AT && Math.floor(t * 9) % 2 ? 'Step1' : null;
  }
  if (species === 'golem') {
    // Hunched over asleep, stands, lifts both fists and brings them down
    if (t < RISE_AT) return 'Slam';
    if (t < RISE_AT + 0.25) return null;
    if (t < RISE_AT + 0.45) return 'Windup';
    if (t < ROAR_AT) return 'Raise';
    return t < ROAR_AT + 0.75 ? 'Slam' : null;
  }
  if (t < RISE_AT + 0.4) return 'Windup';
  if (t < ROAR_AT) return null;
  return t < ROAR_AT + 0.8 ? 'Slam' : null;
}

/** How far over the ground it is: only the hawk comes from above. */
export function getMeetingHeight(species: MonsterSpecies, t: number): number {
  if (species !== 'hawk' || t >= ROAR_AT) return 0;
  const way = Math.max(0, (t - RISE_AT * 0.6) / (ROAR_AT - RISE_AT * 0.6));
  return 230 * (1 - way * way);
}
