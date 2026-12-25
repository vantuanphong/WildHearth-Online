import { useSyncExternalStore } from 'react';
import { Action, DEFAULT_KEYS, getCodeLabel, readKeys } from './keys';

/** What belongs to this device and not to a save: keys, letter size, how much gets drawn. */
export interface Settings {
  keys: Record<Action, string>;
  bigText: boolean;
  lowGraphics: boolean;
  /** White blinks on whatever is hit, and the red edge of the screen. */
  flashes: boolean;
  /** Low graphics has been offered once, and will not be again. */
  offered: boolean;
}

const KEY = 'wildhearth_device_v1';

function load(): Settings {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let from: Record<string, unknown> = {};
  try {
    from = (JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}) as Record<string, unknown>;
  } catch {
    // An unreadable entry counts as none
  }
  return {
    keys: readKeys(from.keys),
    bigText: from.bigText === true,
    lowGraphics: from.lowGraphics === true,
    flashes: typeof from.flashes === 'boolean' ? from.flashes : !still,
    offered: from.offered === true,
  };
}

let now = load();
const listeners = new Set<() => void>();

export const getSettings = (): Settings => now;

/** Runs after every change; returns the way to stop listening. */
export function onSettings(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function apply() {
  document.documentElement.toggleAttribute('data-big', now.bigText);
  document.documentElement.toggleAttribute('data-calm', !now.flashes);
}
apply();

export function changeSettings(change: Partial<Settings>) {
  now = { ...now, ...change };
  apply();
  try {
    localStorage.setItem(KEY, JSON.stringify(now));
  } catch {
    // Private windows may refuse; the choice then lasts until the page closes
  }
  for (const listener of listeners) listener();
}

export const resetKeys = () => changeSettings({ keys: { ...DEFAULT_KEYS } });

export const useSettings = (): Settings => useSyncExternalStore(onSettings, getSettings);

export const keyLabel = (id: Action): string => getCodeLabel(now.keys[id]);
/** Puts the player's own keys into a text: "{use}" becomes E, "{walk}" all four. */
export const fillKeys = (text: string): string =>
  text.replace(/\{(\w+)\}/g, (all, id: string) => (id === 'walk' ? (['up', 'left', 'down', 'right'] as const).map(keyLabel).join(' ') : id in now.keys ? keyLabel(id as Action) : all));
