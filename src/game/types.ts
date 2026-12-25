import type { Tied } from './taming';
import type { BossId, MoveId, Variant } from './bestiary';
import type { Gain } from './drops';
import type { TutorialStep } from './tutorial';
import type { VfxKind } from './vfx';

import type { WeaponId } from './weapons';

export type WeaponType = 'sword' | 'bow' | 'staff';

export type ControlMode = 'auto_combo' | 'manual' | 'rhythm';

export type CardTier = 'common' | 'rare' | 'epic' | 'legend';

export type CardElement = 'wind' | 'earth' | 'nature' | 'spirit' | 'fire';

export type CardRole = 'attack' | 'control' | 'mobility' | 'support' | 'aura' | 'passive';

/** What masters teach. */
export type WaterSkill = 'swim' | 'surf' | 'fly' | 'bell' | 'breath';
export type PassiveSkillId =
  | 'aura_ember'
  | 'aura_spring'
  | 'aura_wind'
  | 'pas_iron_guard'
  | 'pas_combo_flow'
  | 'pas_lucky_harvest';

export type CardActionId =
  | 'sweep'
  | 'thrust'
  | 'launch'
  | 'spin'
  | 'dash_strike'
  | 'meteor_slam'
  | 'heal_bloom'
  | 'bind_vine'
  | 'spirit_burst'
  | 'ember_nova'
  | 'sword_flight'
  | 'aura_ember'
  | 'aura_spring'
  | 'aura_wind'
  | 'pas_iron_guard'
  | 'pas_combo_flow'
  | 'pas_lucky_harvest';

export type AffixType =
  | 'dmg_pct'
  | 'crit_pct'
  | 'speed_pct'
  | 'lifesteal'
  | 'seed_drop'
  | 'catch_bonus'
  | 'stamina_gain'
  | 'area_pct';

export interface CardAffix {
  id: string;
  type: AffixType;
  value: number;
  locked?: boolean;
}

export interface ComboCard {
  uid: string;
  actionId: CardActionId;
  tier: CardTier;
  level: number;
  affixes: CardAffix[];
  locked?: boolean;
}

export type PetSpecies = 'slime' | 'mushroom' | 'fox' | 'sheep' | 'golem' | 'bat' | 'wisp' | 'otter' | 'goat';
/** The hawk only comes as a boss and is nobody's pet. */
export type MonsterSpecies = PetSpecies | WildOnly;
/** Those nobody can keep. */
export type WildOnly = 'hawk' | 'crab' | 'jelly' | 'puffer' | 'shark';

export type PetTrait = 'fierce' | 'sturdy' | 'timid' | 'bright' | 'cuddly' | 'glutton' | 'lucky' | 'handsome' | 'diligent' | 'lazy' | 'hearthborn';

/** Small, medium, large, giant. */
export type PetSize = 0 | 1 | 2 | 3;
/** Common, rare, precious, legendary. */
export type PetRarity = 0 | 1 | 2 | 3;

export interface CaughtPet {
  uid: string;
  species: PetSpecies;
  nickname: string;
  level: number;
  bond: number; // 0..100
  xp?: number;
  /** Missing means unhurt. At 0 it rests until the next morning. */
  hp?: number;
  traits?: PetTrait[];
  size?: PetSize;
  rarity?: PetRarity;
  /** Kept safe from being sold or let go. */
  locked?: boolean;
  /** Meals eaten on `mealDay`. */
  meals?: number;
  mealDay?: number;
  strokedDay?: number;
  /** Was the leader of its pack: bigger, stronger and worth more. */
  alpha?: boolean;
  /** 0..100, how full it is while it works on the farm. */
  belly?: number;
  /** Part of the current round of work already done. */
  workDone?: number;
  bonusDmg: number;
  bonusHp: number;
  evolutionStage?: 0 | 1 | 2;
  /** Set when it was caught in a cave, so it keeps those colours. */
  variant?: Variant;
}

export type FruitId = 'red_berry' | 'blue_berry' | 'apple' | 'orange';
export type CropId = 'moon_berry' | 'gold_shroom' | 'ember_flower' | 'moss_fruit';

export type WeatherType = 'sunny' | 'rain' | 'autumn' | 'snow' | 'fog';

export type FishId =
  | 'perch' | 'golden_carp' | 'catfish' | 'river_prawn' | 'koi_flower' | 'forest_eel' | 'moon_fish' | 'old_snakehead'
  | 'ice_minnow' | 'crystal_char' | 'frost_koi' | 'glacier_sturgeon'
  | 'mackerel' | 'crab' | 'octopus' | 'pufferfish' | 'coral_bream' | 'seahorse' | 'baby_shark' | 'swordfish'
  | 'river_goby' | 'stone_crab' | 'river_pike' | 'red_salmon' | 'falls_arowana';

/** What the farm hands put aside until the player opens the chest. */
/** Which step of the main story comes next, and how much of it is done. */
export interface StoryState {
  step: number;
  count: number;
}

export type JuiceId = 'juice_red_berry' | 'juice_blue_berry' | 'juice_apple' | 'juice_orange' | 'juice_moon_berry';
export interface PressState {
  juice: JuiceId | null;
  /** Bottles still to come, how far the next one is (0 to 1), and those standing ready. */
  left: number;
  done: number;
  ready: number;
}

export interface FarmBox {
  crops: Partial<Record<CropId, number>>;
  fruits: Partial<Record<FruitId, number>>;
  cores: Partial<Record<BossMaterialId, number>>;
  fish: Partial<Record<FishId, number>>;
  seeds: Partial<Record<CropId, number>>;
  wool: number;
  dust: number;
  orbs: number;
}

export type RopeKind = 'heart' | 'silver' | 'gold';

export type FoodId = CropId | FruitId | FishId;

export type BossMaterialId = 'ember_core' | 'frost_core' | 'moonfang_shard';

export type RelicWeaponId = 'ember_blade' | 'glacier_bow' | 'storm_staff';

export type LanguageCode = 'en' | 'vi';

export type DailyQuestKind =
  | 'defeat_monsters' | 'catch_pet' | 'perfect_block' | 'beat_elite'
  | 'harvest_crops' | 'plant_seeds' | 'pick_fruit' | 'cook_meal'
  | 'catch_fish' | 'clean_catch' | 'give_gift' | 'stroke_pet';

export type TradeId = 'fish' | 'farm' | 'cook' | 'care' | 'mine' | 'wood';
export type YardId = 'fence' | 'bench' | 'lamp';
export interface YardPiece { id: YardId; x: number; y: number }
export type WoodId = 'pine' | 'maple' | 'birch' | 'oak';
/** Left on the beach by the sea. */
/** What the lantern tower by the sea is built from. */
export type TowerNeed = 'pine' | 'maple' | 'juice' | 'wool' | 'honey' | 'copper' | 'gold';
/** `litOn` is the day it was lit. */
export interface TowerState { stage: number; given: Partial<Record<TowerNeed, number>>; litOn?: number }
export type ShellId = 'shell_fan' | 'shell_spiral' | 'shell_star' | 'shell_pearl';
export type HiveId = 'west' | 'middle' | 'south';
export type OreId = 'copper' | 'iron' | 'crystal';
export interface TradeState {
  xp: number;
  /** The knack picked at level 5 and at level 10. */
  five?: 0 | 1;
  ten?: 0 | 1;
}

/** Something a friend asked for. */
export interface FavorState {
  count: number;
  done: boolean;
}

export interface DailyQuest {
  id: string;
  kind: DailyQuestKind;
  title: string;
  progress: number;
  target: number;
  rewardGold: number;
  rewardDust: number;
  rewardOrbs: number;
  claimed: boolean;
}

export type CookingRecipeId = 'berry_pie' | 'shroom_stew' | 'ember_skewer' | 'moon_sashimi';

export interface ActiveMealBuff {
  recipeId: CookingRecipeId;
  remainingSec: number;
  maxSec: number;
  dmgPct: number;
  hpBonus: number;
  catchBonus: number;
  speedPct: number;
}

export interface FarmPlot {
  id: number;
  cropId: CropId | null;
  progress: number; // 0..1
  watered: boolean;
  /** The day it was last weeded. */
  tendedDay?: number;
}

export interface PlayerSave {
  version: number;
  level: number;
  xp: number;
  gold: number;
  dust: number;
  hp: number;
  potions: number;
  heartOrbs: number;
  /** The better ropes (once orbs, hence the name), made at the forge. */
  orbs?: { silver: number; gold: number };
  orbKind?: RopeKind;
  /** How many of each kind were ever caught, and which kinds the guide has paid for. */
  caughtCount?: Partial<Record<PetSpecies, number>>;
  guidePaid?: PetSpecies[];
  /** How fond each villager is of the hero, 0..100, and the day of the last gift. */
  friends?: Record<string, number>;
  giftDay?: Record<string, number>;
  cottageLevel: number; // 1..4
  weapon: WeaponType;
  controlMode: ControlMode;
  activePreset: 0 | 1;
  presets: [Array<string | null>, Array<string | null>]; // length 10 each
  cards: ComboCard[];
  pets: CaughtPet[];
  /** Up to three that travel with the hero; one of them is out at a time. */
  team?: string[];
  /** The one that is out; null while the whole team rests. */
  activePetUid: string | null;
  /** Pets living and working on the farm. */
  workers?: string[];
  farmBox?: FarmBox;
  /** Meals left in the feeding trough. */
  trough?: number;
  wool?: number;
  juice?: Partial<Record<JuiceId, number>>;
  /** The fruit press on the farm, once Otto has built it. */
  press?: PressState;
  /** Made by Otto, fits any pet big enough. */
  saddle?: boolean;
  /** Camp fires lit and chests opened in the northern valley. */
  camps?: string[];
  /** How far the hero is with each water teacher, and seconds spent practising what they taught. */
  lessons?: Partial<Record<WaterSkill, number>>;
  story?: StoryState;
  favors?: Record<string, FavorState>;
  /** The quest being followed, see quests.ts. */
  tracked?: string;
  trades?: Partial<Record<TradeId, TradeState>>;
  ores?: Record<OreId, number>;
  /** Lent by Otto. */
  axe?: boolean;
  wood?: Record<WoodId, number>;
  treeSeeds?: Record<WoodId, number>;
  /** Things made by Otto: still in the bag, and set down somewhere. */
  yardStock?: Record<YardId, number>;
  yard?: YardPiece[];
  /** Trees that were cut: when, or when they were planted again, as day + time of day. */
  felled?: Record<string, { at: number; planted: boolean; days?: number }>;
  /** The day each rock was last mined out. */
  mined?: Record<string, number>;
  practice?: Partial<Record<WaterSkill, number>>;
  /** Carrying Finn's bait box. */
  baitBox?: boolean;
  chests?: string[];
  /** What is written in the notebook: people met, things found, animals tamed. */
  book?: string[];
  /** How often each kind of monster was beaten. */
  slain?: Record<string, number>;
  shells?: Record<ShellId, number>;
  /** The village's lantern tower, from the day Otto spoke of it. */
  tower?: TowerState;
  /** The skiff: being built until the morning of `due`, afterwards how sound its hull is. */
  boat?: BoatState;
  /** Day on which each oyster was last opened. */
  pearls?: Record<string, number>;
  /** Which of that day's shells are picked up already. */
  shore?: { day: number; taken: number[] };
  honey?: number;
  /** When each of Wren's hives was last emptied, as day + time of day. */
  hives?: Partial<Record<HiveId, number>>;
  /** Ways opened for good. */
  openings?: string[];
  seeds: Record<CropId, number>;
  harvested: Record<CropId, number>;
  /** Picked from wild bushes and trees. */
  fruits?: Record<FruitId, number>;
  /** When each picked plant bears again, as day + time of day. */
  picked?: Record<string, number>;
  /** Step of the first-minutes guide; past the end when finished or skipped. */
  tutorial?: number;
  /** The day seeds were last gathered in the greenhouse. */
  greenhouseDay?: number;
  /** Decides the weather of every day to come. */
  weatherSeed?: number;
  plots: FarmPlot[];
  monstersDefeated: number;
  petsCaught: number;
  perfectBlocks: number;
  dayCount: number;
  timeOfDay: number; // 0..1 (0.0 dawn, 0.35 noon, 0.75 dusk, 0.92 night)
  weather: WeatherType;
  fishCaught: Record<FishId, number>;
  dailyQuests: DailyQuest[];
  bossDefeats: number;
  heroName?: string;
  heroTint?: string;
  /** Places in the lists of colours in heroLook.ts. */
  look?: HeroLook;
  worn?: Worn;
  /** Clothes owned so far, see wardrobe.ts. */
  clothes?: ClothesId[];
  gearSets?: [GearSet | null, GearSet | null];
  presetNames?: [string, string];
  caughtSpecies?: PetSpecies[];
  caughtFishSpecies?: FishId[];
  /** The longest of each kind so far, in centimetres. */
  fishBest?: Partial<Record<FishId, number>>;
  /** Catches made today in each water. */
  fishDay?: { day: number; lake?: number; river?: number; spring?: number; sea?: number };
  /** Waters whose every fish has been caught and rewarded. */
  fishSets?: Array<'lake' | 'river' | 'spring' | 'sea'>;
  rod?: number;
  bait?: { worm: number; shiny: number };
  baitOn?: 'worm' | 'shiny' | null;
  unlockedPassives?: PassiveSkillId[];
  activeAura?: PassiveSkillId | null;
  cavernBossDefeats?: number;
  frostBossDefeats?: number;
  hawkDefeats?: number;
  nightMiniBossDefeats?: number;
  weaponLevels?: Record<WeaponType, number>;
  activeMealBuff?: ActiveMealBuff | null;
  bossMaterials?: Record<BossMaterialId, number>;
  unlockedRelics?: RelicWeaponId[];
  /** Weapons forged so far, and which one of each family is in use. See weapons.ts. */
  arms?: WeaponId[];
  held?: Partial<Record<WeaponType, WeaponId>>;
  equippedRelic?: Record<WeaponType, RelicWeaponId | null>;
  language?: LanguageCode;
  /** Points spent on each stat; the free ones follow from the level. */
  stats?: { str: number; vit: number; agi: number; spi: number };
}

export interface BoatState { hull: number; due?: number }

export type ZoneId = 'sea' | 'beach' | 'town' | 'farm' | 'lakeside' | 'forest' | 'cavern' | 'frost_cavern' | 'meadow' | 'pinewood' | 'mistwood' | 'falls' | 'foothill' | 'peak';

export interface LiveHudSnapshot {
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  level: number;
  /** Stat points waiting to be spent. */
  freePoints: number;
  xp: number;
  xpNext: number;
  gold: number;
  dust: number;
  potions: number;
  /** The kind that would be thrown now, and how many there are. */
  orbKind: RopeKind;
  heartOrbs: number;
  zone: ZoneId;
  /** A named spot inside the zone. English, then Vietnamese. */
  place: [string, string] | null;
  /** Inside a house: no fighting, no map. */
  indoors: boolean;
  timeOfDay: number;
  dayCount: number;
  weapon: WeaponType;
  heldWeapon: WeaponId;
  controlMode: ControlMode;
  comboCursor: number;
  comboSlotCount: number;
  activeCardUid: string | null;
  lastSynergy: string | null;
  blocking: boolean;
  parryBuff: boolean;
  rhythmWindow: number; // 0..1 (0.62..0.92 sweet spot)
  rhythmActive: boolean;
  dashCooldown: number; // 0..1
  interactHint: string | null;
  /** Something in hand that is being set down. */
  placing: boolean;
  /** The villager close enough to give something to. */
  giftTo: string | null;
  /** Set while the pet at the hero's side could carry them, or already does. */
  ride: 'up' | 'down' | null;
  swimming: boolean;
  /** The taught move on its own button: the bell in the air, sitting down on the ground. */
  art: { skill: 'bell' | 'breath'; ready: boolean; sitting: boolean; rest: number } | null;
  /** What to do, the quest being followed first. */
  quests: Array<{ id: string; line: string; followed: boolean }>;
  lessonCounts: { floats: number; gates: number; tries: number };
  /** Nothing but the view is wanted now. */
  quiet: boolean;
  /** Dark bars above and below, while a boss shows itself. */
  bars: boolean;
  /** A boss that has just made itself heard. */
  nameCard: { name: string; told: string } | null;
  /** Told at the foot of the screen while something happens. */
  caption: string | null;
  /** The worn-out or tied monster in reach, and what it would be fed next. */
  tame: { name: string; tied: boolean; opening: boolean; food: { id: FoodId; count: number; liked: boolean } | null; choices: number; ropes: number; } | null;
  tutorial: TutorialStep | null;
  toast: { id: number; text: string; tone: 'info' | 'good' | 'gold' | 'warn' } | null;
  /** What went into the bag these last seconds. */
  gains: Gain[];
  activePet: CaughtPet | null;
  weather: WeatherType;
  fishingState: 'idle' | 'waiting' | 'bite';
  nearBridge: boolean;
  dailyQuests: DailyQuest[];
  bossAlive: boolean;
  bossHpPct: number;
  bossPhase2: boolean;
  invulnActive: boolean;
  dashCooldownSec: number;
  knockoutFade: number;
  heroName: string;
  heroTint: string;
  look?: HeroLook;
  worn?: Worn;
  activeSynergySlots: number[];
  hitCombo: number;
  lastCardFiredAt: number;
  lastCardSlot: number;
  hurtFlash: number;
  slotCooldowns: number[];
  slotMaxCooldowns: number[];
  activeAura: PassiveSkillId | null;
  bossName: string | null;
  bossRespawnSec: number;
  dayPhaseLabel: string;
  nightActive: boolean;
  cropGrowthRate: number;
  spawnRatePct: number;
  activeMealBuff: ActiveMealBuff | null;
  fishingReelCursor: number;
  fishingReelTarget: number;
  fishingReelWidth: number;
  /** Good pulls still to go, and slips the line will stand. */
  fishingPulls: number;
  fishingSlips: number;
  /** Bait on the hook while standing at the water; null when not there or without any bait. */
  fishingBait: { id: 'worm' | 'shiny' | null; count: number } | null;
  weaponLevels: Record<WeaponType, number>;
  language: LanguageCode;
  nightMiniBossAlive: boolean;
  equippedRelic: RelicWeaponId | null;
}

export type OutfitId = 'farmer';
export type HatId = 'straw';
/** What the hero has on. Without an outfit, the traveller's cloak he came in. */
export interface Worn {
  outfit?: OutfitId;
  hat?: HatId;
  hatHidden?: boolean;
}
export type ClothesId = OutfitId | HatId;

/** Everything the hero has on, to be put on again with one press. */
export interface GearSet {
  weapon: WeaponId;
  worn?: Worn;
}

export interface HeroLook {
  hair: number;
  skin: number;
  cloak: number;
  tunic: number;
}

export interface ActiveMonster {
  id: number;
  /** A boss that has already shown itself to the hero. */
  met?: boolean;
  species: MonsterSpecies;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  dmg: number;
  radius: number;
  state: 'idle' | 'chase' | 'windup' | 'attack' | 'recover' | 'stunned';
  stateTimer: number;
  hitFlash: number;
  attackAngle: number;
  bobPhase: number;
  /** Distance covered on foot, and whether it is on the move right now. */
  walked?: number;
  walking?: boolean;
  lastX?: number;
  lastY?: number;
  elite: boolean;
  size: PetSize;
  /** While it is held by a rope. */
  tied?: Tied | null;
  /** Known once the rope has come off, even if it then fought back; and how often it has. */
  rarity?: PetRarity;
  resisted?: number;
  boss?: boolean;
  bossId?: BossId;
  level: number;
  variant?: Variant;
  /** The attack being wound up or carried out. */
  move?: MoveId;
  /** Seconds left of a rush, and whether it already struck. */
  rush?: number;
  rushHit?: boolean;
  /** On its way through the air to where it will land. */
  jump?: { x: number; y: number; tx: number; ty: number; total: number; high: number } | null;
  /** Seconds left in the air after being thrown up. */
  lift?: number;
  /** Seconds before it can be stunned or rooted again. */
  steady?: number;
  phase2?: boolean;
  /** The boss that called it; it leaves together with that boss. */
  summoner?: number;
  burnTimer?: number;
  burnTick?: number;
  wallSlamCd?: number;
  bowlingCd?: number;
  elementMark?: CardElement | null;
  elementMarkTimer?: number;
  weakElement?: CardElement;
  resistElement?: CardElement;
  slowTimer?: number;
  /** Seconds it stays calm next to a hero who sat still. */
  calm?: number;
  /** Seconds it runs for home with its tail between its legs. */
  flee?: number;
  /** Wandered off towards the guards' post. */
  astray?: boolean;
  /** Index into SEA_SPAWNS of what belongs to the sea. */
  seaSlot?: number;
}

export interface WorldDrop {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: 'gold' | 'dust' | 'seed' | 'card' | 'rope_hemp' | 'potion' | 'boss_material' | 'relic';
  value?: number;
  cropId?: CropId;
  materialId?: BossMaterialId;
  relicId?: RelicWeaponId;
  card?: ComboCard;
  age: number;
  /** A pet has called it over, from however far. */
  called?: boolean;
  /** Seconds it has been on its way to the hero. */
  pulled?: number;
}

export interface Projectile {
  id: number;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  radius: number;
  color: string;
  kind: 'arrow' | 'orb' | 'fire' | 'vine' | 'enemy_shot' | 'wave';
  life: number;
  maxLife: number;
  hitIds: Set<number>;
  pierce: boolean;
  targetMonsterId?: number;
  /** `lift` throws them into the air, where every blow bites deeper. */
  statusEffect?: 'stun' | 'slow' | 'burn' | 'lift';
  critBonus?: number;
  lifesteal?: number;
  seedDropBonus?: number;
  tierRank?: number;
  element?: CardElement;
}

export interface SlashEffect {
  id: number;
  x: number;
  y: number;
  angle: number;
  radius: number;
  spread: number;
  color: string;
  kind: VfxKind | 'dash' | 'ring' | 'boom';
  life: number;
  maxLife: number;
  seed?: number;
  tierRank?: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  shape?: 'square' | 'heart' | 'spark' | 'circle' | 'star' | 'petal' | 'ember' | 'ring';
  gravity?: number;
  drag?: number;
  rot?: number;
  vrot?: number;
  glow?: boolean;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  big?: boolean;
}
