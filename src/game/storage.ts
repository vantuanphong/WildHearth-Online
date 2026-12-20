import { createInitialSave, MAX_COMBO_SLOTS } from './data';
import { PlayerSave } from './types';

const STORAGE_KEY = 'wildhearth_online_save_v1';

export function hasSavedGame(): boolean {
  try {
    return Boolean(localStorage.getItem(STORAGE_KEY));
  } catch {
    return false;
  }
}

export function loadSave(): PlayerSave {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSave();
    const parsed = JSON.parse(raw) as Partial<PlayerSave>;
    const base = createInitialSave();
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) {
      return base;
    }
    // Ensure presets always have length 10
    const sanitizePreset = (arr: unknown): Array<string | null> => {
      const next: Array<string | null> = Array(MAX_COMBO_SLOTS).fill(null);
      if (Array.isArray(arr)) {
        for (let i = 0; i < MAX_COMBO_SLOTS; i += 1) {
          next[i] = typeof arr[i] === 'string' ? arr[i] : null;
        }
      }
      return next;
    };
    const pets = Array.isArray(parsed.pets) && parsed.pets.length > 0 ? parsed.pets : base.pets;
    const cards = Array.isArray(parsed.cards) && parsed.cards.length > 0 ? parsed.cards : base.cards;
    const level = Number.isFinite(parsed.level) ? Math.max(1, Math.floor(parsed.level as number)) : base.level;
    const cottageLevel = Number.isFinite(parsed.cottageLevel)
      ? Math.max(1, Math.min(4, Math.floor(parsed.cottageLevel as number)))
      : base.cottageLevel;
    const hp = Number.isFinite(parsed.hp) ? Math.max(1, Math.round(parsed.hp as number)) : base.hp;
    const activePetUid =
      parsed.activePetUid && pets.some((p) => p.uid === parsed.activePetUid)
        ? parsed.activePetUid
        : pets[0]?.uid ?? null;
    const activePreset: 0 | 1 = parsed.activePreset === 1 ? 1 : 0;

    return {
      ...base,
      ...parsed,
      level,
      cottageLevel,
      hp,
      activePetUid,
      activePreset,
      presets: [
        sanitizePreset(parsed.presets?.[0]),
        sanitizePreset(parsed.presets?.[1]),
      ],
      seeds: { ...base.seeds, ...(parsed.seeds ?? {}) },
      harvested: { ...base.harvested, ...(parsed.harvested ?? {}) },
      plots: Array.isArray(parsed.plots) && parsed.plots.length === 12 ? parsed.plots : base.plots,
      weather: parsed.weather === 'rain' || parsed.weather === 'autumn' || parsed.weather === 'sunny' ? parsed.weather : base.weather,
      fishCaught: { ...base.fishCaught, ...(parsed.fishCaught ?? {}) },
      dailyQuests: Array.isArray(parsed.dailyQuests) && parsed.dailyQuests.length > 0 ? parsed.dailyQuests : base.dailyQuests,
      bossDefeats: Number.isFinite(parsed.bossDefeats) ? Math.max(0, Math.floor(parsed.bossDefeats as number)) : 0,
      heroName: typeof parsed.heroName === 'string' && parsed.heroName.trim() ? parsed.heroName.trim().slice(0, 18) : base.heroName,
      heroTint: typeof parsed.heroTint === 'string' ? parsed.heroTint : base.heroTint,
      presetNames:
        Array.isArray(parsed.presetNames) && parsed.presetNames.length === 2
          ? [String(parsed.presetNames[0] || 'Bộ 1'), String(parsed.presetNames[1] || 'Bộ 2')]
          : base.presetNames,
      caughtSpecies: Array.isArray(parsed.caughtSpecies)
        ? Array.from(new Set([...parsed.caughtSpecies, ...pets.map((p) => p.species)]))
        : Array.from(new Set(pets.map((p) => p.species))),
      caughtFishSpecies: Array.isArray(parsed.caughtFishSpecies) ? parsed.caughtFishSpecies : [],
      cards,
      pets,
    };
  } catch {
    return createInitialSave();
  }
}

export function writeSave(save: PlayerSave): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetSave(): PlayerSave {
  const fresh = createInitialSave();
  writeSave(fresh);
  return fresh;
}

const AUDIO_KEY = 'wildhearth_audio_prefs_v1';
export interface AudioPrefs {
  muted: boolean;
  bgmVolume: number;
  sfxVolume: number;
}

export function loadAudioPrefs(): AudioPrefs {
  try {
    const raw = localStorage.getItem(AUDIO_KEY);
    if (!raw) return { muted: false, bgmVolume: 0.6, sfxVolume: 0.8 };
    const p = JSON.parse(raw) as Partial<AudioPrefs>;
    return {
      muted: Boolean(p.muted),
      bgmVolume: typeof p.bgmVolume === 'number' ? Math.max(0, Math.min(1, p.bgmVolume)) : 0.6,
      sfxVolume: typeof p.sfxVolume === 'number' ? Math.max(0, Math.min(1, p.sfxVolume)) : 0.8,
    };
  } catch {
    return { muted: false, bgmVolume: 0.6, sfxVolume: 0.8 };
  }
}

export function saveAudioPrefs(prefs: AudioPrefs): void {
  try {
    localStorage.setItem(AUDIO_KEY, JSON.stringify(prefs));
  } catch {
    // ignore quota errors
  }
}
