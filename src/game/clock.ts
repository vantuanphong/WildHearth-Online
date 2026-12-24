import { WeatherType } from './types';

/** Real seconds in one day. */
const DAY_SECONDS = 12 * 60;
export const HOURS_PER_SECOND = 24 / DAY_SECONDS;
/** When the hero may go to bed, and wakes up again. */
export const BEDTIME = 18;
export const WAKE_AT = 0.14;

/** The light follows `timeOfDay`; this is the hour each part of it stands for. A day runs from 4:00 to 4:00. */
const HOURS: Array<[number, number]> = [[0, 4], [0.06, 5], [0.26, 8], [0.56, 17], [0.74, 19.5], [0.8, 20.5], [0.85, 21.5], [1, 28]];

const leg = (timeOfDay: number) => {
  const i = HOURS.findIndex(([t]) => t > timeOfDay);
  const n = i < 0 ? HOURS.length - 1 : Math.max(1, i);
  return [HOURS[n - 1], HOURS[n]];
};

/** 4 to 28: the small hours still belong to the day before. */
export function getHour(timeOfDay: number): number {
  const [[t0, h0], [t1, h1]] = leg(timeOfDay);
  return h0 + ((timeOfDay - t0) / (t1 - t0)) * (h1 - h0);
}

/** Moves the light on so that every hour lasts the same. */
export function passTime(timeOfDay: number, dt: number): number {
  const [[t0, h0], [t1, h1]] = leg(timeOfDay);
  return timeOfDay + dt * HOURS_PER_SECOND * ((t1 - t0) / (h1 - h0));
}

/** "14:20", in steps of ten minutes. */
export function formatHour(hour: number): string {
  const tens = Math.floor(hour * 6 + 1e-6);
  return `${Math.floor(tens / 6) % 24}:${tens % 6}0`;
}

const SKIES: WeatherType[] = ['sunny', 'sunny', 'sunny', 'sunny', 'autumn', 'autumn', 'rain', 'rain', 'rain', 'snow'];

export interface DayWeather { first: WeatherType; later: WeatherType; turnsAt: number }

/** Decided by the save's seed, so the forecast is always right. */
export function getDayWeather(seed: number, day: number): DayWeather {
  if (day <= 1) return { first: 'sunny', later: 'sunny', turnsAt: 12 };
  let n = (seed ^ Math.imul(day, 0x9e3779b1)) >>> 0;
  const roll = () => {
    n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d) >>> 0;
    n = Math.imul(n ^ (n >>> 12), 0x297a2d39) >>> 0;
    n = (n ^ (n >>> 15)) >>> 0;
    return n / 2 ** 32;
  };
  const sky = SKIES[Math.floor(roll() * SKIES.length)];
  // Fog burns off during the morning
  if (roll() < 0.15) return { first: 'fog', later: sky, turnsAt: 9 + Math.floor(roll() * 2) };
  if (roll() < 0.3) return { first: sky, later: sky === 'sunny' ? 'rain' : 'sunny', turnsAt: 12 + Math.floor(roll() * 5) };
  return { first: sky, later: sky, turnsAt: 12 };
}

export function getWeatherAt(seed: number, day: number, hour: number): WeatherType {
  const w = getDayWeather(seed, day);
  return hour < w.turnsAt ? w.first : w.later;
}
