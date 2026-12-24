import { DailyQuestKind, LanguageCode, WeaponType, WeatherType, WorldNpc, ZoneId } from './types';

export function t(lang: LanguageCode | undefined, en: string, vi: string): string {
  return lang === 'vi' ? vi : en;
}

export function getZoneLabel(zone: ZoneId, lang: LanguageCode = 'en'): string {
  if (lang === 'vi') {
    if (zone === 'beach') return 'Bãi Biển';
    if (zone === 'town') return 'Làng Lửa Ấm';
    if (zone === 'farm') return 'Nông Trại';
    if (zone === 'forest') return 'Rừng Săn';
    if (zone === 'cavern') return 'Hang Lửa';
    return 'Hang Băng';
  }
  if (zone === 'beach') return 'Sunset Beach';
  if (zone === 'town') return 'Hearthwood';
  if (zone === 'farm') return 'Farmstead';
  if (zone === 'forest') return 'Hunting Woods';
  if (zone === 'cavern') return 'Ember Cavern';
  return 'Frost Cavern';
}

export function getWeatherLabel(weather: WeatherType, lang: LanguageCode = 'en'): string {
  if (lang === 'vi') {
    if (weather === 'sunny') return 'Nắng';
    if (weather === 'autumn') return 'Gió Thu';
    if (weather === 'rain') return 'Mưa';
    if (weather === 'snow') return 'Tuyết';
    return 'Sương Mù';
  }
  if (weather === 'sunny') return 'Sunny';
  if (weather === 'autumn') return 'Autumn';
  if (weather === 'rain') return 'Rain';
  if (weather === 'snow') return 'Snow';
  return 'Fog';
}

export function getDayPhaseLabel(phase: string, lang: LanguageCode = 'en'): string {
  if (lang !== 'vi') return phase;
  if (phase === 'Dawn') return 'Bình Minh';
  if (phase === 'Day') return 'Ban Ngày';
  if (phase === 'Sunset') return 'Chiều Tà';
  if (phase === 'Dusk') return 'Hoàng Hôn';
  if (phase === 'Night') return 'Ban Đêm';
  return phase;
}

export function getQuestTitle(kind: DailyQuestKind, lang: LanguageCode = 'en'): string {
  if (kind === 'defeat_monsters') return t(lang, 'Defeat monsters', 'Hạ quái');
  if (kind === 'harvest_crops') return t(lang, 'Harvest crops', 'Thu hoạch');
  return t(lang, 'Catch fish', 'Câu cá');
}

export function getWeaponLabel(weapon: WeaponType, lang: LanguageCode = 'en'): string {
  if (weapon === 'sword') return t(lang, 'Sword', 'Kiếm');
  if (weapon === 'bow') return t(lang, 'Bow', 'Cung');
  return t(lang, 'Staff', 'Gậy phép');
}

export function getNpcRoleLabel(id: WorldNpc['id']): string {
  if (id === 'merchant') return 'tạp hóa';
  if (id === 'blacksmith') return 'thợ rèn';
  return 'nông dân';
}

const BONUS_LABELS_VI: Record<string, string> = {
  'WILDFIRE! +35% DMG': 'Cháy rừng! +35% sát thương',
  'FIRESTORM! +25% DMG': 'Bão lửa! +25% sát thương',
  'SANDSTORM! +25% DMG': 'Bão cát! +25% sát thương',
  'PIERCE! +30% CRIT': 'Xuyên thấu! +30% chí mạng',
  'THORNBLOOM! +20% DMG': 'Gai nở! +20% sát thương',
  'Chain strike +40% crit': 'Nối đòn +40% chí mạng',
  'Vortex boost +35% dmg': 'Lốc xoáy +35% sát thương',
  'Burst +35% dmg': 'Bùng nổ +35% sát thương',
  'Wildfire +45% dmg': 'Cháy rừng +45% sát thương',
};

export function getBonusLabel(text: string, lang: LanguageCode = 'en'): string {
  return lang === 'vi' ? BONUS_LABELS_VI[text] ?? text : text;
}
