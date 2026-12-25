import { getRodLevel } from './fish';
import { readLook } from './heroLook';
import { readClothes, readWorn } from './wardrobe';
import { readGearSets } from './gear';
import { readFruits, readPicked } from './fruit';
import { readStats } from './stats';
import { createInitialSave, MAX_COMBO_SLOTS } from './data';
import { readLessons, readPractice } from './lessons';
import { TUTORIAL } from './tutorial';
import { LanguageCode, PlayerSave } from './types';
import { ROPE_KINDS } from './ropes';
import { CHORES } from './daily';
import { TROUGH_ROOM, readBox } from './petWork';
import { readJuice, readPress } from './press';
import { readYard, readYardStock } from './yard';
import { readFelled, readWoods } from './wood';
import { readBook, readSlain, writeBookFor } from './handbook';
import { readTower } from './tower';
import { readBoat } from './boat';
import { readHives, readShells, readShore } from './gather';
import { readStory } from './story';
import { readFavors } from './favors';
import { readOres, readTrades } from './trades';
import { readArms, readFamily, readHeld } from './weapons';
import { TEAM_SIZE, TRAITS, pickActive, sizeFromUid, traitsFromUid } from './pets';

// These keep the game's first name, or saves made under it would be lost
const STORAGE_KEY = 'wildhearth_online_save_v1';

const LANGUAGE_KEY = 'wildhearth_language_v1';

/** The language is a player preference: it is picked before a save exists and outlives a reset. */
export function saveLanguage(language: LanguageCode): void {
  try {
    localStorage.setItem(LANGUAGE_KEY, language);
  } catch {
    // ignore quota errors
  }
}

function loadLanguage(): LanguageCode | null {
  try {
    const stored = localStorage.getItem(LANGUAGE_KEY);
    return stored === 'vi' || stored === 'en' ? stored : null;
  } catch {
    return null;
  }
}

/** For whoever has not picked a language yet: the one their browser speaks. */
const guessLanguage = (): LanguageCode => (/^vi\b/i.test(navigator.language) ? 'vi' : 'en');

function createFreshSave(): PlayerSave {
  const base = createInitialSave();
  const language = loadLanguage() ?? guessLanguage();
  // Pets are named in the language they are met in
  const pets = base.pets.map((pet) => (language === 'vi' ? { ...pet, nickname: 'Slime Lá' } : pet));
  return { ...base, language, pets };
}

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
    return (raw && parseSave(raw)) || createFreshSave();
  } catch {
    return createFreshSave();
  }
}

/** Reads a stored save and mends what is missing or out of range. Null when it is not a save at all. */
export function parseSave(raw: string): PlayerSave | null {
  try {
    const parsed = JSON.parse(raw) as Partial<PlayerSave> | null;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.cards) || !Array.isArray(parsed.pets)) return null;
    const base = createFreshSave();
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
    const pets = (Array.isArray(parsed.pets) && parsed.pets.length > 0 ? parsed.pets : base.pets).map((p) => ({
      ...p,
      evolutionStage: (p.evolutionStage === 2 ? 2 : p.evolutionStage === 1 ? 1 : 0) as 0 | 1 | 2,
      traits: Array.isArray(p.traits) ? p.traits.filter((id) => id in TRAITS) : traitsFromUid(p.uid),
      size: p.size !== undefined && [0, 1, 2, 3].includes(p.size) ? p.size : sizeFromUid(p.uid, Boolean(p.alpha)),
      rarity: p.rarity !== undefined && [1, 2, 3].includes(p.rarity) ? p.rarity : undefined,
    }));
    const cards = Array.isArray(parsed.cards) && parsed.cards.length > 0 ? parsed.cards : base.cards;
    const level = Number.isFinite(parsed.level) ? Math.max(1, Math.floor(parsed.level as number)) : base.level;
    const cottageLevel = Number.isFinite(parsed.cottageLevel)
      ? Math.max(1, Math.min(4, Math.floor(parsed.cottageLevel as number)))
      : base.cottageLevel;
    const hp = Number.isFinite(parsed.hp) ? Math.max(1, Math.round(parsed.hp as number)) : base.hp;
    const count = (v: unknown) => (Number.isFinite(v) ? Math.max(0, Math.floor(v as number)) : 0);
    // Saves from before there were teams: whoever was out, then the first ones caught
    const wanted = Array.isArray(parsed.team) ? parsed.team : [parsed.activePetUid, ...pets.map((p) => p.uid)];
    const team = Array.from(new Set(wanted)).filter((uid): uid is string => pets.some((p) => p.uid === uid)).slice(0, TEAM_SIZE);
    if (!team.length) team.push(pets[0].uid);
    const activePetUid = pickActive({ ...base, pets, team, activePetUid: parsed.activePetUid ?? null });
    const activePreset: 0 | 1 = parsed.activePreset === 1 ? 1 : 0;

    const validPassives = new Set([
      'aura_ember',
      'aura_spring',
      'aura_wind',
      'pas_iron_guard',
      'pas_combo_flow',
      'pas_lucky_harvest',
    ]);
    const unlockedPassives = Array.isArray(parsed.unlockedPassives)
      ? Array.from(new Set(parsed.unlockedPassives.filter((id): id is NonNullable<PlayerSave['activeAura']> => typeof id === 'string' && validPassives.has(id))))
      : base.unlockedPassives;
    const activeAura =
      typeof parsed.activeAura === 'string' && validPassives.has(parsed.activeAura)
        ? parsed.activeAura
        : parsed.activeAura === null
          ? null
          : base.activeAura;
    const cavernBossDefeats = Number.isFinite(parsed.cavernBossDefeats)
      ? Math.max(0, Math.floor(parsed.cavernBossDefeats as number))
      : 0;
    const clampWeaponLvl = (v: unknown) =>
      Number.isFinite(v) ? Math.max(1, Math.min(5, Math.floor(v as number))) : 1;
    const weaponLevels = {
      sword: clampWeaponLvl(parsed.weaponLevels?.sword),
      bow: clampWeaponLvl(parsed.weaponLevels?.bow),
      staff: clampWeaponLvl(parsed.weaponLevels?.staff),
    };
    const arms = readArms(parsed.arms);
    const clothes = readClothes(parsed.clothes);
    const rawBuff = parsed.activeMealBuff;
    const activeMealBuff =
      rawBuff &&
      typeof rawBuff === 'object' &&
      typeof rawBuff.recipeId === 'string' &&
      Number.isFinite(rawBuff.remainingSec) &&
      rawBuff.remainingSec > 0
        ? {
            recipeId: rawBuff.recipeId,
            remainingSec: Math.max(0, rawBuff.remainingSec),
            maxSec: Number.isFinite(rawBuff.maxSec) && rawBuff.maxSec > 0 ? rawBuff.maxSec : 120,
            dmgPct: Number.isFinite(rawBuff.dmgPct) ? rawBuff.dmgPct : 0,
            hpBonus: Number.isFinite(rawBuff.hpBonus) ? rawBuff.hpBonus : 0,
            catchBonus: Number.isFinite(rawBuff.catchBonus) ? rawBuff.catchBonus : 0,
            speedPct: Number.isFinite(rawBuff.speedPct) ? rawBuff.speedPct : 0,
          }
        : null;

    return writeBookFor({
      ...base,
      ...parsed,
      weapon: readFamily(parsed.weapon),
      arms,
      held: readHeld(parsed.held, arms),
      book: parsed.book === undefined ? undefined : readBook(parsed.book),
      slain: parsed.slain === undefined ? undefined : readSlain(parsed.slain),
      level,
      stats: readStats(parsed.stats, level),
      cottageLevel,
      hp,
      activePetUid,
      team,
      orbs: { silver: count(parsed.orbs?.silver), gold: count(parsed.orbs?.gold) },
      orbKind: ROPE_KINDS.find((k) => k === parsed.orbKind) ?? 'heart',
      caughtCount: parsed.caughtCount && typeof parsed.caughtCount === 'object'
        ? parsed.caughtCount
        : pets.reduce<NonNullable<PlayerSave['caughtCount']>>((sum, p) => ({ ...sum, [p.species]: (sum[p.species] ?? 0) + 1 }), {}),
      friends: parsed.friends && typeof parsed.friends === 'object' ? parsed.friends : {},
      giftDay: parsed.giftDay && typeof parsed.giftDay === 'object' ? parsed.giftDay : {},
      guidePaid: Array.isArray(parsed.guidePaid) ? parsed.guidePaid : [],
      workers: (Array.isArray(parsed.workers) ? parsed.workers : []).filter((uid) => pets.some((p) => p.uid === uid) && !team.includes(uid)),
      farmBox: readBox(parsed.farmBox),
      trough: Number.isFinite(parsed.trough) ? Math.max(0, Math.min(TROUGH_ROOM, Math.floor(parsed.trough as number))) : 0,
      wool: count(parsed.wool),
      juice: readJuice(parsed.juice),
      press: readPress(parsed.press),
      saddle: parsed.saddle === true,
      lessons: readLessons(parsed.lessons),
      story: readStory(parsed.story),
      favors: readFavors(parsed.favors),
      tracked: typeof parsed.tracked === 'string' ? parsed.tracked : undefined,
      trades: readTrades(parsed.trades),
      ores: readOres(parsed.ores),
      axe: parsed.axe === true,
      yardStock: readYardStock(parsed.yardStock),
      yard: readYard(parsed.yard),
      wood: readWoods(parsed.wood),
      treeSeeds: readWoods(parsed.treeSeeds),
      felled: readFelled(parsed.felled, Number.isFinite(parsed.dayCount) ? (parsed.dayCount as number) : base.dayCount),
      shells: readShells(parsed.shells),
      shore: readShore(parsed.shore),
      tower: readTower(parsed.tower),
      boat: readBoat(parsed.boat),
      honey: count(parsed.honey),
      hives: readHives(parsed.hives, Number.isFinite(parsed.dayCount) ? (parsed.dayCount as number) : base.dayCount),
      mined: parsed.mined && typeof parsed.mined === 'object' ? parsed.mined : {},
      practice: readPractice(parsed.practice),
      baitBox: parsed.baitBox === true,
      camps: Array.isArray(parsed.camps) ? parsed.camps.filter((id) => typeof id === 'string') : [],
      openings: Array.isArray(parsed.openings) ? parsed.openings.filter((id) => typeof id === 'string') : [],
      chests: Array.isArray(parsed.chests) ? parsed.chests.filter((id) => typeof id === 'string') : [],
      activePreset,
      presets: [
        sanitizePreset(parsed.presets?.[0]),
        sanitizePreset(parsed.presets?.[1]),
      ],
      seeds: { ...base.seeds, ...(parsed.seeds ?? {}) },
      harvested: { ...base.harvested, ...(parsed.harvested ?? {}) },
      // Saves from before the guide existed belong to people who know the game
      tutorial: Number.isFinite(parsed.tutorial) ? Math.max(0, Math.min(TUTORIAL.length, Math.floor(parsed.tutorial as number))) : TUTORIAL.length,
      fruits: readFruits(parsed.fruits),
      picked: readPicked(parsed.picked, Number.isFinite(parsed.dayCount) ? (parsed.dayCount as number) : base.dayCount),
      plots: Array.isArray(parsed.plots) && parsed.plots.length === 12 ? parsed.plots : base.plots,
      weather:
        parsed.weather === 'rain' ||
        parsed.weather === 'autumn' ||
        parsed.weather === 'sunny' ||
        parsed.weather === 'snow' ||
        parsed.weather === 'fog'
          ? parsed.weather
          : base.weather,
      fishCaught: { ...base.fishCaught, ...(parsed.fishCaught ?? {}) },
      dailyQuests: Array.isArray(parsed.dailyQuests) && parsed.dailyQuests.length > 0 && parsed.dailyQuests.every((q) => q?.kind in CHORES) ? parsed.dailyQuests : base.dailyQuests,
      bossDefeats: Number.isFinite(parsed.bossDefeats) ? Math.max(0, Math.floor(parsed.bossDefeats as number)) : 0,
      cavernBossDefeats,
      hawkDefeats: Number.isFinite(parsed.hawkDefeats) ? Math.max(0, Math.floor(parsed.hawkDefeats as number)) : 0,
      frostBossDefeats: Number.isFinite(parsed.frostBossDefeats)
        ? Math.max(0, Math.floor(parsed.frostBossDefeats as number))
        : 0,
      nightMiniBossDefeats: Number.isFinite(parsed.nightMiniBossDefeats)
        ? Math.max(0, Math.floor(parsed.nightMiniBossDefeats as number))
        : 0,
      unlockedPassives,
      activeAura,
      weaponLevels,
      activeMealBuff,
      bossMaterials: {
        ember_core: Number.isFinite(parsed.bossMaterials?.ember_core) ? Math.max(0, Math.floor(parsed.bossMaterials!.ember_core)) : 0,
        frost_core: Number.isFinite(parsed.bossMaterials?.frost_core) ? Math.max(0, Math.floor(parsed.bossMaterials!.frost_core)) : 0,
        moonfang_shard: Number.isFinite(parsed.bossMaterials?.moonfang_shard) ? Math.max(0, Math.floor(parsed.bossMaterials!.moonfang_shard)) : 0,
      },
      unlockedRelics: Array.isArray(parsed.unlockedRelics)
        ? Array.from(
            new Set(
              parsed.unlockedRelics.filter(
                (r): r is 'ember_blade' | 'glacier_bow' | 'storm_staff' =>
                  r === 'ember_blade' || r === 'glacier_bow' || r === 'storm_staff'
              )
            )
          )
        : [],
      equippedRelic: {
        sword: parsed.equippedRelic?.sword === 'ember_blade' ? 'ember_blade' : null,
        bow: parsed.equippedRelic?.bow === 'glacier_bow' ? 'glacier_bow' : null,
        staff: parsed.equippedRelic?.staff === 'storm_staff' ? 'storm_staff' : null,
      },
      language: loadLanguage() ?? (parsed.language === 'vi' ? 'vi' : 'en'),
      heroName: typeof parsed.heroName === 'string' && parsed.heroName.trim() ? parsed.heroName.trim().slice(0, 18) : base.heroName,
      heroTint: typeof parsed.heroTint === 'string' ? parsed.heroTint : base.heroTint,
      look: readLook(parsed.look),
      worn: readWorn(parsed.worn, clothes),
      clothes,
      gearSets: readGearSets(parsed.gearSets, arms, clothes),
      presetNames:
        Array.isArray(parsed.presetNames) && parsed.presetNames.length === 2
          ? [String(parsed.presetNames[0] || 'Deck 1'), String(parsed.presetNames[1] || 'Deck 2')]
          : base.presetNames,
      caughtSpecies: Array.isArray(parsed.caughtSpecies)
        ? Array.from(new Set([...parsed.caughtSpecies, ...pets.map((p) => p.species)]))
        : Array.from(new Set(pets.map((p) => p.species))),
      fishBest: parsed.fishBest && typeof parsed.fishBest === 'object' ? parsed.fishBest : {},
      fishDay: parsed.fishDay && typeof parsed.fishDay === 'object' ? parsed.fishDay : undefined,
      fishSets: Array.isArray(parsed.fishSets) ? parsed.fishSets : [],
      rod: getRodLevel({ rod: Number(parsed.rod) || 1 } as PlayerSave),
      bait: { worm: Math.max(0, Number(parsed.bait?.worm) || 0), shiny: Math.max(0, Number(parsed.bait?.shiny) || 0) },
      baitOn: parsed.baitOn === 'worm' || parsed.baitOn === 'shiny' ? parsed.baitOn : null,
      caughtFishSpecies: Array.isArray(parsed.caughtFishSpecies) ? parsed.caughtFishSpecies : [],
      cards,
      pets,
    });
  } catch {
    return null;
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
  const fresh = createFreshSave();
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

const SCREEN_SHAKE_KEY = 'wildhearth_screen_shake_v1';

export function loadScreenShake(): boolean {
  try {
    return localStorage.getItem(SCREEN_SHAKE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function saveScreenShake(enabled: boolean): void {
  try {
    localStorage.setItem(SCREEN_SHAKE_KEY, enabled ? 'on' : 'off');
  } catch {
    // ignore quota errors
  }
}
