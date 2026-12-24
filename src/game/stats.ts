import { getMaxHp, getMaxStamina } from './data';
import { PlayerSave } from './types';

export type StatId = 'str' | 'vit' | 'agi' | 'spi';
export type Stats = Record<StatId, number>;

export const POINTS_PER_LEVEL = 3;
export const NO_STATS: Stats = { str: 0, vit: 0, agi: 0, spi: 0 };

export const STAT_META: Record<StatId, { name: [string, string]; effect: [string, string] }> = {
  str: { name: ['Strength', 'Sức mạnh'], effect: ['+2% damage', '+2% sát thương'] },
  vit: { name: ['Vitality', 'Thể chất'], effect: ['+7 health', '+7 máu'] },
  agi: { name: ['Agility', 'Nhanh nhẹn'], effect: ['+0.5% crit, a little faster', '+0,5% chí mạng, chạy nhanh hơn chút'] },
  spi: { name: ['Spirit', 'Tinh thần'], effect: ['+2 stamina, quicker cards, better healing', '+2 thể lực, thẻ hồi nhanh, hồi máu khoẻ hơn'] },
};

export const getStatPoints = (level: number) => (level - 1) * POINTS_PER_LEVEL;

export function getFreePoints(save: PlayerSave): number {
  const s = save.stats ?? NO_STATS;
  return getStatPoints(save.level) - s.str - s.vit - s.agi - s.spi;
}

export const getResetCost = (level: number) => 30 * level;

/** What the spent points add up to. */
export function getStatBonus(save: PlayerSave) {
  const s = save.stats ?? NO_STATS;
  return {
    damage: 1 + s.str * 0.02,
    hp: s.vit * 7,
    crit: s.agi * 0.5,
    speed: 1 + Math.min(0.2, s.agi * 0.004),
    stamina: s.spi * 2,
    healing: 1 + s.spi * 0.015,
    /** Card cooldowns are divided by this. */
    recharge: 1 + Math.min(0.4, s.spi * 0.008),
  };
}

export function getHeroMaxHp(save: PlayerSave): number {
  const pet = save.pets.find((p) => p.uid === save.activePetUid);
  return getMaxHp(save.level, save.cottageLevel, pet?.bonusHp ?? 0, save.activeMealBuff?.hpBonus ?? 0) + getStatBonus(save).hp;
}

export const getHeroMaxStamina = (save: PlayerSave) => getMaxStamina(save.level) + getStatBonus(save).stamina;

/** Points from a stored save, or none when they do not add up. */
export function readStats(raw: unknown, level: number): Stats {
  const from = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<StatId, unknown>>;
  const read = (id: StatId) => (Number.isFinite(from[id]) ? Math.max(0, Math.floor(from[id] as number)) : 0);
  const stats: Stats = { str: read('str'), vit: read('vit'), agi: read('agi'), spi: read('spi') };
  return stats.str + stats.vit + stats.agi + stats.spi <= getStatPoints(level) ? stats : { ...NO_STATS };
}
