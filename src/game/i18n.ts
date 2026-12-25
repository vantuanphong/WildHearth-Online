import { CHORES } from './daily';
import { DailyQuestKind, LanguageCode, WeaponType, WeatherType, ZoneId } from './types';

export function t(lang: LanguageCode | undefined, en: string, vi: string): string {
  return lang === 'vi' ? vi : en;
}

export function getZoneLabel(zone: ZoneId, lang: LanguageCode = 'en'): string {
  if (lang === 'vi') {
    if (zone === 'sea') return 'Biển Khơi';
    if (zone === 'beach') return 'Bãi Biển';
    if (zone === 'town') return 'Làng Lửa Ấm';
    if (zone === 'farm') return 'Nông Trại';
    if (zone === 'lakeside') return 'Xóm Hồ';
    if (zone === 'forest') return 'Rừng Săn';
    if (zone === 'cavern') return 'Hang Lửa';
    if (zone === 'meadow') return 'Đồng Hoa';
    if (zone === 'pinewood') return 'Rừng Thông';
    if (zone === 'mistwood') return 'Rừng Sương Mù';
    if (zone === 'falls') return 'Thác Bạc';
    if (zone === 'foothill') return 'Sườn Đá';
    if (zone === 'peak') return 'Đỉnh Bão';
    return 'Hang Băng';
  }
  if (zone === 'sea') return 'Open Sea';
  if (zone === 'beach') return 'Sunset Beach';
  if (zone === 'town') return 'Hearthwood';
  if (zone === 'farm') return 'Farmstead';
  if (zone === 'lakeside') return 'Lakeside';
  if (zone === 'forest') return 'Hunting Woods';
  if (zone === 'cavern') return 'Ember Cavern';
  if (zone === 'meadow') return 'Flower Fields';
  if (zone === 'pinewood') return 'Pinewood';
  if (zone === 'mistwood') return 'Mistwood';
  if (zone === 'falls') return 'Silver Falls';
  if (zone === 'foothill') return 'Stone Slopes';
  if (zone === 'peak') return 'Storm Peak';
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
  return t(lang, ...CHORES[kind].name);
}

export function getWeaponLabel(weapon: WeaponType, lang: LanguageCode = 'en'): string {
  if (weapon === 'sword') return t(lang, 'Sword', 'Kiếm');
  if (weapon === 'bow') return t(lang, 'Bow', 'Cung');
  return t(lang, 'Staff', 'Gậy phép');
}
