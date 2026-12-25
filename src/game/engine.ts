import { BEDTIME, HOURS_PER_SECOND, WAKE_AT, getHour, getWeatherAt, passTime } from './clock';
import { ensureSpritesLoaded, getLoadedSprite, getLoadedTile, getTileRevision } from './assetLoader';
import { sfx } from './audio';
import { BEACH_BONFIRE, BUSHES, CAVERN_CRYSTALS, FROST_CRYSTALS, LANTERNS, PALM_TREES, SPAWN_POINTS, TREES } from './constants';
import {
  BOSS_MATERIAL_META,
  CARD_ACTIONS,
  COOKING_RECIPES,
  COTTAGE_UPGRADES,
  DRY_GROWTH, getHoursToRipe, CROP_META,
  ELEMENT_META,
  FISH_META,
  MAX_WEAPON_LEVEL,
  MONSTER_META,
  PASSIVE_SKILLS,
  PET_EVOLVED_META,
  PET_EVOLUTION_REQUIREMENTS,
  RELIC_WEAPONS,
  WEATHER_META,
  WEAPON_META,
  WORLD_HEIGHT,
  WORLD_MIN_X,
  WORLD_WIDTH,
  createUid,
  findElementReaction,
  generateCard,
  getCardMilestoneBonus,
  getCardPowerMultiplier,
  getCardSlotCooldown,
  getDayPhase,
  getEveningGlowValue,
  getBedsBeside,
  getFarmPlotPosition,
  getUnlockedSlots,
  getWeaponDamageBonus,
  getWeaponUpgradeCost,
  getXpForNextLevel,
  isPassiveCardAction,
  isStrikeCard,
} from './data';
import { NAMELESS, localize } from './content';
import {
  BAITS, BITES_A_DAY, BaitId, FishPlace, PLACE_NAME, RODS, getBaitOn, getBitesToday, getPulls, getRodLevel, getSetPrize, getWait, landFish, pickFish, rollSize as rollFishSize,
} from './fish';
import {
  BITE_TIME, RARITY, TIE_LEASH, TIE_REACH, Tied, getFill, getLuck, getResist, getTameNeed, listTameFood, rollRarity, rollSize,
} from './taming';
import { HOUSES, LAKE, NpcService, TOWN_NPCS, VILLAGE_PROPS, VILLAGE_STALLS, WorldNpc, getNpcName } from './village';
import { getHouseImage, getNpcImage, getStallImage, getVillageItems } from './villageScene';
import { getQuestTitle, getWeaponLabel, getWeatherLabel, t } from './i18n';
import { SLAM_IMPACT_DELAY, drawVfx, isVfxKind, prewarmVfx, vfxDuration } from './vfx';
import {
  DOORS, Door, Furniture, Room, drawRoom, getDoorAt, getFurnitureAt, getFurnitureNear, getHomeSpots, getRoom, getRoomLights, getRoomView, isNearExit, moveInRoom, roomLabel,
} from './interior';
import { getMinimapRect, isTouchLayout } from './layout';
import { drawWorldMinimap } from './minimap';
import {
  drawBenchPixel,
  drawBushPixel,
  drawCottagePixel,
  drawCrateClusterPixel,
  drawCropPixel,
  drawFlowerPotPixel,
  drawFountainPixel,
  drawGreenhousePixel,
  drawLanternPixel,
  drawMarketStallPixel,
  drawTreePixel,
  drawWeaponOnHero,
  getHeroSprite,
  getLanternHalo,
  getMonsterSprite,
} from './sprites';
import { writeSave } from './storage';
import { getShorelineX, paintWorldGround } from './terrain';
import { getWorldGround } from './worldGround';
import {
  ActiveMonster,
  BossMaterialId,
  CardElement,
  CaughtPet,
  ComboCard,
  CookingRecipeId,
  CropId,
  DailyQuestKind,
  FishId,
  PetRarity,
  PetSize,
  PetTrait,
  FloatingText,
  LanguageCode,
  LiveHudSnapshot,
  MonsterSpecies, PetSpecies,
  Particle,
  PassiveSkillId,
  PlayerSave,
  Projectile,
  RelicWeaponId,
  SlashEffect,
  WaterSkill,
  WeatherType,
  WeaponType,
  WorldDrop,
  ZoneId,
  RopeKind,
  YardId,
  YardPiece,
} from './types';
import { BOSSES, BossId, HazardKind, MOVES, MoveId, SPECIES_MOVES, Variant, getVariantName, levelDmg, levelGold, levelHp, levelXp, pickLevel } from './bestiary';
import { CAVE_X, LAVA_POOLS, eachCaveBlock, escapeRock, getCave, getShelter, isRock } from './caves';
import { BarCaster, Caster, drawGroundCover, drawSnowCap, drawSunShadows } from './groundCover';
import { Light, drawLighting, getDarkness, getSkyColor, getSun } from './lighting';
import { BUSH_PLANT, FRUIT_META, FRUIT_PLANTS, FruitPlant, TREE_PLANT, getFruitLook, isRipe, pickFruit } from './fruit';
import { TUTORIAL, TutorialStep, getTutorialStep } from './tutorial';
import { GIRTH, HOVER, ROPE_AT, MONSTER_HEIGHT, getMonsterImage, getStep, hasPoses, whiten } from './monsterArt';
import { CHEST, FARM_SOLIDS, FarmScene, PRESS, PRESS_SOLID, TROUGH } from './farmScene';
import { CARD_KEYS, findAction, plainCode } from './keys';
import { Pace } from './pace';
import { fillKeys, getSettings, onSettings } from './settings';
import { JUICES, JUICE_REGEN, JUICE_SECONDS, countJuice, emptyPress, runPress } from './press';
import { TROUGH_ROOM, emptyChest, getGrowthHelp, getPressHand, listBox, runFarm } from './petWork';
import { ROPES, ROPE_KINDS, addRopes, countRopes, getRopeInHand, nextRope } from './ropes';
import { getThingName } from './things';
import { BACK_AT, EPITHETS, MEETING_TIME, Meeting, RISE_AT, ROAR_AT, SKIP_FROM, getMeetId, getMeetingHeight, getMeetingPose } from './meeting';
import { Gain, HOP, LANDED, addGain, drawDrop, drawDropNames, getDropColor, getDropRank, getDropReach, getInk, isDropGone, moveDrop, share, throwDrop } from './drops';
import {
  TEAM_SIZE, TRAITS, getPetHp, getPetMaxHp, getTeam, getTraitEffect, hasGivenName, isPenFull, isResting, pickActive, rollTraits, strokePet, trainPet, SIZES, rollTraitsFor,
  renamePets,
} from './pets';
import { takeItem } from './petFood';
import { MOUNTS, whyNotRide } from './riding';
import { RunFrame, getCarry, getRunFrame } from './run';
import {
  BEE_TENT, BRIDGE, CAMPS, CLIFF_Y, FALLS, HOP_END, HOP_START, HOP_STONES, NORTH_CHESTS, NORTH_TOP, UNDER_FALLS, VALLEY_TOP, WALL_TREES, getFlow, getPondDepth, getRiverDepth, getWhirl, isOnBridge, isOnLedge, getLyingSnow, keepInValley,
} from './north';
import { drawNorthCover, drawNorthGround, getNorthOverview } from './northGround';
import { countSlain, getBeastId, note, noteBag } from './handbook';
import { CLOTHES, canRun, getBody, getClothesDue, getSleeve, getWornId } from './wardrobe';
import { getZoneAt } from './zones';
import { GUARD_POST, OLD_GATE, getMist, getPlaceName } from './places';
import { GUARDS, GUARD_BEAT, Guard, drawGuardGear } from './guards';
import { drawDragonflies, getNorthLife, updateNorthLife } from './northLife';
import { CLIFFS, RUBBLE, getSnowline, isOnCliff, setRubbleCleared } from './mountain';
import { drawNorthWater, getNorthItems, getTent } from './northScene';
import { Drill, DrillKind, isBalance, drawDrill, pressDrill, startDrill, stepDrill } from './drills';
import {
  BAIT_BOX, BUOYS, LEARNED, SKILL_NAMES, TEACHERS, WADE, getLessonStep, getSurfing, getSwimming, getWaterLevel, hasOtherWork, isLessonDue, knows, setStep, KICKS, PUPIL,
} from './lessons';
import { LOOKOUT, Vista, drawVistaLife, getLedgeTop, isByLookout, paintLedge, paintVista } from './vista';
import { drawBaitBox, drawBuoy, drawShower } from './lessonScene';
import { hash2 } from './noise';
import { POINTS_PER_LEVEL, getFreePoints, getHeroMaxHp, getHeroMaxStamina, getStatBonus } from './stats';
import { FENCES_H, FENCES_V, SIGNS, getStructureCasters, getStructures } from './structures';
import {
  FEAST, FEAST_LINE, HEARTH, CHAPTERS, advanceStory, getHearthLevel, getReward, getStory, getStoryStep,
} from './story';
import { countDaily, createDailyQuests } from './daily';
import {
  ORES, ORE_ROCKS, OreRock, getForgeOre, getTradeLevel, hasKnack, isMined, practise, TRADES,
} from './trades';
import type { JuiceId, TradeId } from './types';
import {
  CLOUD_GATES, Flight, LENT_SWORD, PartingSword, STEP_ON, TAKE_OFF_COST, drawCloudGate, drawFlyingSword, drawLentSword, drawPartingSword, getFlying, startFlight, steer, stepFlight,
} from './flight';
import { getDressedHero } from './heroLook';
import { YARD, YARD_ROOM, addYard, countYard, drawGhost, getYardBars, getYardSolids, getYardStanding, isTaken, snapPiece } from './yard';
import {
  CAIRN, CAIRN_DUST, GATHER_STEPS, Gather, GatherTarget, HIVES, HONEY_HEALS, SHELLS, WILD_CHESTS, WILD_SOLIDS, WildChest, getGatherNear, getHoneyWait, takeHoney, takeShell,
} from './gather';
import { getGatherItems, getReachLean, getStoop } from './gatherScene';
import {
  ANSWER_LINE, BUILT, CREW, LIGHTING_HOUR, NIGHT, NIGHT_BITE, PLACES, THANKS, TORCH, TOWER, buildOvernight, canLight, getHaul, getTowerStage, getTowerTalk, isBlow, isTowerDue, isTowerLit,
  isWorkTime, lightTower,
} from './tower';
import { drawBeam, drawCrewTool, drawFarLights, getCrewLean, getTowerImage, getTowerItems, getTowerLights } from './towerScene';
import { BLOW_CARDS, BLOW_END, BladePose, Blow, DROP, FREE, FLAT, HOLD, ON_BACK, READY, SHOULDER, TOUCH, TRAILING, WALL, getBladeLine, getBlowPose, getBlowWalk, getFling, isCommitted } from './heavy';
import { STROKES, getSeated, getSwimmer } from './posture';
import { BENCHES, Seat, getBenchNear } from './seats';
import { Blocked, findRoom, findWay, rememberBlocked } from './walk';
import { Gust, drawGust, isGustOver, makeGust } from './gust';
import { getNoticeBoard, getWildPlot } from './signpost';
import { PEARLS, SEA_CHESTS, SEA_MIN_X, SEA_TOP, SEA_BOTTOM, SWELL_X, CALM_X, getSeaDepth } from './sea';
import { drawSeaGround, drawSeaWaves, getSeaOverview } from './seaGround';
import { ROWING, SAILING, hasWind, Boat, COST, HULL, LAUNCHED, REPAIR, SLIP, canAfford, canRepair, isAfloat, launchOvernight, makeBoat, orderBoat, repairBoat, sail } from './boat';
import { drawBoat, drawSlip } from './boatScene';
import { SEA_HOUSES } from './islanders';
import { JETTY, SEA_FIRE, SEA_RECTS, SEA_SOLIDS, getSeaItems, getSeaLights, isOnJetty } from './seaScene';
import { FORGET, RETURN, SEA_SPAWNS, WAKE, drawFin, isSeaKind, keepInSea } from './seaLife';
import { WEAPONS, WeaponId, getChosen, getHeld, holdWeapon, ownsWeapon } from './weapons';
import { GROW_DAYS, TreeStage, WOODS, WOOD_TREES, WoodTree, countSeeds, fell, getTreeStage, plantTree, readWoods, tidyTrees } from './wood';
import { BITE, CHOP, CHOP_STAND, Chop, PUNCH, DOWN_AT, FALL_TIME, Falling, FlyingWood, drawAxe, drawFalling, drawFlyingWood, drawNotch, drawYoung, getChopPose, moveWood } from './woodScene';
import { FEATHER_REACH, Flyover, LANDINGS, drawFeather, drawFlyover, hasLanded, isFlyoverDue, startFlyover } from './flyover';
import {
  BELL_COST, BELL_REST, CHALK, CHALK_REACH, CRACKS, HANG, Ring, STUCK, drawBell, drawChalk, drawCrack, drawHum, drawRing, getBell, isOpen, moveRing, startDive,
} from './bell';
import { CALM_TIME, NEAR, SPARE_RATE, Sit, drawAir, getBreath, getSitPose, getTurn, getUp, startSit, stepSit } from './breath';
import { CLEAR, Jump, JUMP_COST, getJumpPose, kickOff, startFall, startJump, stepJump, touchDown, vault } from './jump';
import { REACH, Roof, getRoofHeight, getRoofs, isOverHouse, isOverTiles, keepOffChimney } from './roofs';
import { BLOW, Dig, FlyingOre, IMPACT, STAND, drawFlyingOre, drawOreRock, drawPick, getDigPose, moveOre } from './mining';
import { countFavor, getFavorTalk } from './favors';
import { Place, getTracked, listQuests, pickForScreen } from './quests';
import { SCENERY, drawFlame, drawHearthFire, drawProp, getCrystalImage, getPropImage } from './scenery';
import { drawCloudShadows, drawWeather } from './weather';

/** Ground areas are seen at an angle: their height on screen relative to their width. */
const GROUND_SQUASH = 0.75;

/** Open cobbles beside the fountain, clear of the benches and lamps. */
/** A villager as they are right now: where they stand and where their walk is taking them. */
interface Villager extends WorldNpc {
  /** Where they spend the day. */
  post: { x: number; y: number };
  /** In bed, or on the way there or back: how many corners of the way are behind them. */
  asleep: boolean;
  wayHome: number;
  stop: number;
  rest: number;
  walking: boolean;
  facingLeft: boolean;
  /** Helping at the tower: how many corners of the way there are behind them. */
  job: number;
  atWork: boolean;
  /** The way round things to where they are going, and where the last step left them. */
  path?: { to: [number, number]; corners: Array<[number, number]>; x: number; y: number; around: Blocked };
}

/** Crates, barrels and pots about the square and the farm. */
const SQUARE_PROPS: Array<{ kind: 'apples' | 'greens' | 'barrel' | 'pot'; x: number; y: number; color?: string }> = [
  { kind: 'apples', x: 196, y: 226 },
  { kind: 'greens', x: 298, y: 226 },
  { kind: 'barrel', x: 438, y: 222 },
  { kind: 'barrel', x: 544, y: 224 },
  { kind: 'apples', x: 196, y: 756 },
  { kind: 'barrel', x: 84, y: 728 },
  { kind: 'pot', x: 108, y: 736, color: '#FF9EC6' },
  { kind: 'pot', x: 176, y: 738, color: '#FFD966' },
  { kind: 'pot', x: 526, y: 682, color: '#88C8FF' },
  { kind: 'pot', x: 218, y: 274, color: '#FF9EC6' },
  { kind: 'pot', x: 528, y: 272, color: '#FFE07D' },
  { kind: 'pot', x: 318, y: 500, color: '#FF9EC6' },
  { kind: 'pot', x: 426, y: 500, color: '#FFE07D' },
];
/** What people walk round though the hero may brush past it: x, y, half the width, half the depth. */
const VILLAGE_CLUTTER: Array<[x: number, y: number, w: number, h: number]> = [
  ...BENCHES.map(([x, y]): [number, number, number, number] => [x, y - 10, 30, 8]),
  ...VILLAGE_PROPS.map(({ kind, x, y }): [number, number, number, number] => (kind === 'bench' ? [x, y - 10, 30, 8] : [x, y - 9, 12, 7])),
  ...SQUARE_PROPS.map(({ x, y }): [number, number, number, number] => [x, y - 9, 12, 7]),
  [204, 304, 24, 7],
  ...BUSHES.map(([x, y]): [number, number, number, number] => [x, y - 8, 17, 8]),
  ...LANTERNS.map(({ x, y }): [number, number, number, number] => [x, y - 6, 4, 5]),
  ...PALM_TREES.map(({ x, y }): [number, number, number, number] => [x, y - 6, 8, 6]),
  ...SIGNS.map(({ x, y }): [number, number, number, number] => [x, y + 10, 6, 6]),
  [BEACH_BONFIRE.x, BEACH_BONFIRE.y - 6, 20, 12],
];
interface NpcGround { yard: PlayerSave['yard']; press: PlayerSave['press']; cottage: number; blocked: Blocked; row: number }
/** Half the room somebody takes up. */
const NPC_GIRTH = 9;

const NPC_REACH = 76;

const TOWN_SPAWN = { x: 418, y: 412 };

const treeHeight = (kind: (typeof TREES)[number]['kind']) =>
  kind === 'pine' ? 152 : kind === 'cherry' ? 144 : kind === 'autumn' ? 146 : kind === 'apple' || kind === 'orange' ? 128 : 140;

export interface EngineCallbacks {
  onHudUpdate: (snapshot: LiveHudSnapshot) => void;
  onSaveChange: (save: PlayerSave) => void;
  onOpenModal: (modal: NpcService | 'bag' | 'press' | 'book', host?: string) => void;
  /** Frames have been coming slowly for a while, and nobody has been told yet. */
  onSlow: () => void;
}

const HAZARD_COLOR: Record<HazardKind, string> = { rock: '#F2A33C', fire: '#FF5A2E', ice: '#7CD8FF', spore: '#C070E0', moon: '#B07CFF', bolt: '#E08A14', wave: '#5FC8F0', toll: '#C98BE0' };

/** World pixels per pixel of the hero's drawings. */
const HERO_SCALE = 58 / 88;
/** How long a thrown monster is in the air. */
const LIFT_TIME = 0.62;
/** Low enough to jump over. */
const LOW_PROPS = new Set(['boulder', 'log', 'stump']);

export class WildHearthEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  public save: PlayerSave;

  private rafId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private hitstop = 0;
  private shakeTime = 0;
  private shakePower = 0;
  private stopPrewarm = () => {};
  private shakeDuration = 0;
  private shakeEnabled = true;
  private saveTimer = 0;
  private hudTimer = 0;
  private entityId = 1;
  private toastId = 1;
  private paused = false;

  // Offscreen cached layers for zero-lag 60 FPS rendering
  private groundCanvas: HTMLCanvasElement | null = null;
  private bakedTileRev = -1;
  private seenTileRev = -1;
  private tilesSettleAt = 0;
  private minimapGround: HTMLCanvasElement | null = null;
  private touchLayout = false;
  private vignetteCanvas: HTMLCanvasElement | null = null;
  private flashCache = new Map<string, HTMLCanvasElement>();

  // Player live state (spawned cleanly on the sunlit plaza in front of the fountain)
  private px = TOWN_SPAWN.x;
  private py = TOWN_SPAWN.y;
  private pFacing = 0;
  private pBob = 0;
  private pMoveAmp = 0;
  private goal: Place | null = null;
  /** Runs one way while aiming the other. */
  private backwards = false;
  private stamina = 100;
  /** A heavy weapon on its way up, down or out. See heavy.ts. */
  private blow: Blow | null = null;
  private swingTimer = 0;
  private swingAngleOffset = 0;
  private heroPose: 'none' | 'spin' | 'slam' | 'lunge' | 'uppercut' | 'cast' = 'none';
  private heroPoseTimer = 0;
  private heroPoseDuration = 0.25;
  private heroPoseColor = '#FFE082';
  private heroPoseTierRank = 0;
  private weaponGlowTimer = 0;
  private attackCooldown = 0;
  private dashTimer = 0;
  private dashCooldown = 0;
  private dashDx = 0;
  private dashDy = 0;
  private invulnTimer = 0;
  private blocking = false;
  private blockStartTime = -10;
  private parryBuffTimer = 0;
  private tameCooldown = 0;
  private hitFlash = 0;

  // Combo state
  private comboCursor = 0;
  private lastActionId: string | null = null;
  private lastElement: CardElement | null = null;
  private comboResetTimer = 0;
  private activeCardUid: string | null = null;
  private lastSynergy: string | null = null;
  private rhythmElapsed = 0;
  private rhythmPeriod = 0.58;
  private rhythmActive = false;
  private cardCooldowns = new Map<string, number>();
  private cardMaxCooldowns = new Map<string, number>();
  private bufferedAction: { type: 'attack' | 'card' | 'dash' | 'jump'; slot?: number; timer: number } | null = null;
  private lowStamWarnCd = 0;

  // Pet companion live state
  private riding = false;
  /** 0..1 while a sheep is over a fence. */
  private leap = 0;
  private jump: Jump | null = null;
  /** The roof the hero stands on. */
  private roof: Roof | null = null;
  /** Over the edge of a house: eased past the wall instead of thrown clear of it. */
  private slipping = false;
  private airSteps: Array<{ x: number; y: number; t: number }> = [];
  private hintShown = false;
  private flight: Flight | null = null;
  private boat: Boat | null = null;
  private aboard = false;
  /** Seconds the skiff has been on its way to whoever whistled for it. */
  private hailed = 0;
  /** From 0 on land to 1 at sea: how far the camera may look west. */
  private seaView = 0;
  private seaRest: number[] = SEA_SPAWNS.map(() => 0);
  /** Asked once before the wood and gold are handed over. */
  private askedBuild = -9;
  private partingSword: PartingSword | null = null;
  private flyover: Flyover | null = null;
  private flyoverWait = 6;
  /** Seconds the last bottle of juice still works. */
  private juiceTimer = 0;
  private gatesPassed = 0;
  private rammed = new Set<number>();
  private petX = 336;
  private petY = 432;
  private guideWalked = 0;
  private petBob = 0;
  private petWalked = 0;
  private petWalkedAt = -1;
  private petActionTimer = 0;

  // Camera (Stardew / Dimraeth style crisp close-up follow camera)
  private camX = 0;
  private camY = 0;
  /** The house the hero is in, and where to put them when they step out. */
  private indoors: { room: Room; door: Door; people: Villager[] } | null = null;
  /** Fades in from black after going through a door. */
  private doorFade = 0;
  /** Size of the view as the page sees it. */
  private wide = 1280;
  private tall = 760;
  /** Picture dots per page dot. With low graphics the world is painted one to one and the browser enlarges it. */
  private sharp = 1;
  private camZoom = 1.65;
  private targetZoom = 1.65;

  // Input
  private keys = new Set<string>();
  private mouseX = 0;
  private mouseY = 0;
  // False while playing by touch or keyboard alone: aim then follows movement and the nearest monster
  private pointerAim = false;
  private lastTouchAt = -Infinity;
  private mouseDownLeft = false;
  private mouseDownRight = false;
  private joyX = 0;
  private joyY = 0;

  // World entities
  private monsters: ActiveMonster[] = [];
  private spawnCooldowns: number[] = [];
  private drops: WorldDrop[] = [];
  /** What just went into the bag, for the list on the screen. */
  private gains: Gain[] = [];
  private gainId = 1;
  private projectiles: Projectile[] = [];
  private slashes: SlashEffect[] = [];
  private particles: Particle[] = [];
  private texts: FloatingText[] = [];
  private toast: LiveHudSnapshot['toast'] = null;
  private toastTimer = 0;

  // Decorative flowers & living world soul state
  private flowers: Array<{ x: number; y: number; color: string; sway: number }> = [];
  private bushSway: number[] = BUSHES.map(() => 0);
  private butterflies: Array<{ x: number; y: number; homeX: number; homeY: number; color: string; phase: number; speed: number }> = [];
  private birds: Array<{ x: number; y: number; homeX: number; homeY: number; state: 'peck' | 'fly' | 'return'; alt: number; vx: number; vy: number; timer: number; wing: number }> = [];
  private koi: Array<{ phase: number; speed: number; rx: number; ry: number; color: string; accent: string; size: number }> = [];
  private heroIdleTime = 0;
  private petEmote: null | { glyph: string; color: string; life: number; maxLife: number } = null;
  private petEmoteCooldown = 2.0;
  private farm = new FarmScene();
  private petStuck = 0;
  private petHurtAt = -9;
  private petActedAt = -9;
  /** Damage the pet's shield still takes for the hero. */
  private petShield = 0;
  private npcs: Villager[] = TOWN_NPCS.map((npc, i) => ({ ...npc, post: { x: npc.x, y: npc.y }, asleep: Boolean(npc.recluse), wayHome: 0, stop: 0, rest: 1 + (i % 4), walking: false, facingLeft: false, job: 0, atWork: false }));
  private npcSpeech: Record<string, { text: string; timer: number }> = {};
  private npcSpeechCooldown = 2.6;
  private lastBobSign = 0;

  // Dash ghost trails, pond fishing, cottage sleep fade & forest boss timer
  private dashGhosts: Array<{ x: number; y: number; facingLeft: boolean; key: 'hero' | 'heroWalk' | 'heroAttack'; life: number; maxLife: number }> = [];
  private hoveredTarget: null | { kind: 'npc' | 'noticeboard' | 'cottage' | 'plot'; x: number; y: number; rx: number; ry: number } = null;
  private fishingState: 'idle' | 'waiting' | 'bite' = 'idle';
  private fishingTimer = 0;
  private fishingReelCursor = 0.5;
  private fishingReelDir = 1;
  private fishingReelTarget = 0.5;
  private fishingReelWidth = 0.22;
  private baitUsed: BaitId | null = null;
  /** What is on the hook, how many good pulls it still takes and how many slips the line will stand. */
  private hooked: { id: FishId; pulls: number; slips: number; clean: boolean } | null = null;
  private sleepFade = 0;
  private knockoutFade = 0;
  private bossRespawnTimer = 0;
  private cavernBossRespawnTimer = 0;
  private frostBossRespawnTimer = 0;
  private hawkRespawnTimer = 0;
  private nightMiniBossSpawnedNight = -1;
  private relicHitCounter = 0;
  /** What the forecast says for this hour. */
  private dueWeather: WeatherType = 'sunny';
  private prevWeather: WeatherType = 'sunny';
  private weatherBlend = 1;
  /** Marked ground that is about to erupt. */
  private hazards: Array<{ x: number; y: number; r: number; delay: number; maxDelay: number; dmg: number; kind: HazardKind; owner: ActiveMonster }> = [];
  /** Beaten monsters, falling apart. */
  private fallen: Array<{ image: HTMLCanvasElement; x: number; y: number; vx: number; vy: number; w: number; h: number; flip: boolean; life: number }> = [];
  private chillTimer = 0;
  private fight = 0;
  private bossMusic = 0;
  /** How wet and how snowed-in the ground is, 0 to 1. Both lag behind the sky. */
  private wetness = 0;
  private snowCover = 0;
  private weatherRippleTimer = 0;
  private nightSpawnTimer = 8;
  private auraTickTimer = 0;
  private castHealUsed = 0;
  private heroEmote: null | { glyph: string; color: string; life: number; maxLife: number } = null;

  // Impact UX & living environment feedback state (bounded caps for rock-solid 60 FPS)
  private zoomPunch = 0;
  private pace = new Pace();
  private slowMoTimer = 0;
  private hitCombo = 0;
  private hitComboTimer = 0;
  private lastCardFiredAt = 0;
  private lastCardSlot = -1;
  private hurtFlash = 0;
  private decals: Array<{
    x: number;
    y: number;
    kind: 'crack' | 'scorch' | 'bloom';
    radius: number;
    life: number;
    maxLife: number;
    seed: number;
    tierRank?: number;
    tintColor?: string;
  }> = [];
  private shockwaves: Array<{
    x: number;
    y: number;
    maxR: number;
    color: string;
    secondaryColor: string;
    life: number;
    maxLife: number;
    lineWidth: number;
    seed: number;
    glow: boolean;
  }> = [];
  private pendingSlams: Array<{
    x: number;
    y: number;
    angle: number;
    radius: number;
    baseDmg: number;
    critPct: number;
    lifesteal: number;
    seedDrop: number;
    isFire: boolean;
    color: string;
    element: CardElement;
    tierRank: number;
    delay: number;
    maxDelay: number;
    /** From a weapon that throws what it hits. */
    heavy?: boolean;
  }> = [];
  private waterRipples: Array<{ x: number; y: number; life: number; maxLife: number; maxR: number }> = [];
  private dynamicLights: Array<{
    x: number;
    y: number;
    radius: number;
    color: string;
    intensity: number;
    life: number;
    maxLife: number;
  }> = [];
  private treeShake: number[] = TREES.map(() => 0);
  private treeAlpha: number[] = TREES.map(() => 1);
  private palmAlpha: number[] = PALM_TREES.map(() => 1);
  private bushBurn: number[] = BUSHES.map(() => 0);
  private lanternShake: number[] = LANTERNS.map(() => 0);

  constructor(
    canvas: HTMLCanvasElement,
    initialSave: PlayerSave,
    callbacks: EngineCallbacks
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.callbacks = callbacks;
    this.save = initialSave;
    this.translateNames(this.save.language ?? 'en');

    this.stamina = getHeroMaxStamina(this.save);
    this.spawnCooldowns = SPAWN_POINTS.map(() => 0);

    // Deterministic cozy wildflowers (with springy sway when brushed past)
    const flowerPalette = ['#FFE066', '#FF9EC6', '#FFFFFF', '#A3E4D7', '#C5B4E3'];
    for (let i = 0; i < 110; i += 1) {
      const fy = 80 + ((i * 313) % 1760);
      // South of the frost cave's rim the woods are narrower
      const fx = 670 + ((i * 197) % (fy < 860 ? 820 : 420));
      this.flowers.push({ x: fx, y: fy, color: flowerPalette[i % flowerPalette.length], sway: 0 });
    }
    // Add extra meadow wildflowers around town plaza & farm edges for lively butterflies
    for (let i = 0; i < 20; i += 1) {
      const fx = 80 + ((i * 137) % 540);
      const fy = 150 + ((i * 193) % 720);
      if (fx > 140 && fx < 600 && fy > 185 && fy < 495) continue;
      if (fx > 228 && fx < 530 && fy > 568 && fy < 808) continue;
      this.flowers.push({ x: fx, y: fy, color: flowerPalette[i % flowerPalette.length], sway: 0 });
    }

    // Pastel fluttering butterflies drifting around sunlit gardens & forest pond
    const bColors = ['#FFE082', '#FFB0CB', '#AEE6FF', '#E2C4FF', '#FFF3CE'];
    const bAnchors: Array<[number, number]> = [
      [180, 260], [560, 290], [285, 515], [460, 510], [340, 660],
      [480, 740], [135, 760], [740, 530], [880, 590], [1040, 380],
      [330, 1150], [430, 1190], [150, 1500], [250, 1780], [500, 1620],
      [360, -220], [560, -380], [420, -560], [760, -640], [640, -820], [300, -900], [820, -1010], [520, -1180], [700, -1330],
    ];
    bAnchors.forEach(([bx, by], i) => {
      this.butterflies.push({
        x: bx, y: by, homeX: bx, homeY: by,
        color: bColors[i % bColors.length],
        phase: i * 1.4,
        speed: 0.9 + (i % 3) * 0.25,
      });
    });

    // Cute pecking village sparrows that startle and flutter away when approached
    const birdSpots: Array<[number, number]> = [
      [330, 305], [435, 395], [225, 420], [520, 445], [372, 540], [635, 355],
      [260, 1200], [480, 1250], [350, 1420], [470, 1540],
      [520, -240], [530, -258], [330, -700], [720, -1060], [735, -1046], [640, -1640], [900, -2010], [800, -2660], [815, -2676], [1180, -3420], [1330, -3860], [1250, -4260],
    ];
    birdSpots.forEach(([bx, by], i) => {
      this.birds.push({
        x: bx, y: by, homeX: bx, homeY: by,
        state: 'peck', alt: 0, vx: 0, vy: 0,
        timer: 1 + (i % 3) * 1.2, wing: i * 0.8,
      });
    });

    // Graceful Koi carp gliding under the sunlit pond water
    this.koi = [
      { phase: 0.2, speed: 0.36, rx: 46, ry: 24, color: '#FF7844', accent: '#FFF5E0', size: 1.0 },
      { phase: 2.1, speed: 0.28, rx: 32, ry: 18, color: '#FFD466', accent: '#FFFFFF', size: 0.85 },
      { phase: 4.0, speed: 0.33, rx: 52, ry: 28, color: '#FFF2DC', accent: '#E85342', size: 0.95 },
      { phase: 5.2, speed: 0.24, rx: 24, ry: 14, color: '#FF9A52', accent: '#FFE8B0', size: 0.78 },
    ];

    // Spawn initial monsters + Forest Mini-Boss
    for (let i = 0; i < SPAWN_POINTS.length; i += 1) {
      this.spawnMonsterAtSlot(i);
    }
    this.spawnBoss('forest');
    this.spawnBoss('cavern');
    this.spawnBoss('frost');
    this.spawnBoss('summit');

    ensureSpritesLoaded();
    this.bakeGround();
    this.bindEvents();
    this.resize();
    this.checkTrees(true);
    this.snapCamera();
    this.giveClothes();
    this.pushHud();
  }

  public start() {
    const { sweep, dash_strike, spirit_burst } = CARD_ACTIONS;
    this.stopPrewarm = prewarmVfx([
      ['arc', sweep.accent], ['hit', ''], ['crit', ''], ['thrust', ''], ['launch', ''], ['quake', ''], ['meteor', ''],
      ['nova', ''], ['spin', ''], ['vine', ''], ['heal', ''], ['healSmall', ''], ['parry', ''], ['stun', ''],
      ['arc', dash_strike.accent], ['spirit', spirit_burst.accent],
    ]);
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      if (this.pace.isSlow(rawDt, this.paused)) this.callbacks.onSlow();
      if (!this.paused) {
        this.update(dt);
      }
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy() {
    this.stopPrewarm();
    cancelAnimationFrame(this.rafId);
    sfx.stopAmbience();
    this.unbindEvents();
    writeSave(this.save);
  }

  public setPaused(p: boolean) {
    this.paused = p;
    if (p) {
      if (this.blow) this.blow.block = false;
      this.keys.clear();
      this.mouseDownLeft = false;
      this.mouseDownRight = false;
      this.blocking = false;
    }
  }

  public replaceSave(next: PlayerSave) {
    const deckChanged =
      next.activePreset !== this.save.activePreset ||
      next.controlMode !== this.save.controlMode ||
      next.presets[next.activePreset].join('|') !== this.save.presets[this.save.activePreset].join('|');
    if (getHeld(next).id !== getHeld(this.save).id) this.dropBlow();
    this.save = next;
    const mount = this.riding && this.getActivePet();
    if (this.riding && (!mount || whyNotRide(next, mount))) this.dismount();
    if (deckChanged) {
      this.comboCursor = 0;
      this.lastActionId = null;
      this.lastSynergy = null;
      this.rhythmActive = false;
    }
    const maxHp = this.getEffectiveMaxHp();
    if (this.save.hp > maxHp) this.save.hp = maxHp;
    this.save.hp = Math.max(1, this.save.hp);
    writeSave(this.save);
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  public resetToFresh(fresh: PlayerSave) {
    this.save = fresh;
    this.dismount();
    this.indoors = null;
    this.guideWalked = 0;
    this.px = TOWN_SPAWN.x;
    this.py = TOWN_SPAWN.y;
    this.petX = this.px - 36;
    this.petY = this.py + 8;
    this.stamina = getHeroMaxStamina(this.save);
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.tameCooldown = 0;
    this.invulnTimer = 0;
    this.blocking = false;
    this.parryBuffTimer = 0;
    this.hitstop = 0;
    this.shakeTime = 0;
    this.zoomPunch = 0;
    this.slowMoTimer = 0;
    this.hitCombo = 0;
    this.hitComboTimer = 0;
    this.lastCardFiredAt = 0;
    this.lastCardSlot = -1;
    this.hurtFlash = 0;
    this.decals = [];
    this.shockwaves = [];
    this.pendingSlams = [];
    this.blow = null;
    this.flyover = null;
    this.flyoverWait = 6;
    this.sit = null;
    this.spareBreath = 0;
    this.bellRest = 0;
    this.kicks = 0;
    this.chalked.clear();
    this.rings = [];
    this.juiceTimer = 0;
    this.dynamicLights = [];
    this.cardCooldowns.clear();
    this.cardMaxCooldowns.clear();
    this.bufferedAction = null;
    this.waterRipples = [];
    this.stopWork();
    this.rockHp.clear();
    this.flyingOre = [];
    this.news = [];
    this.treeShake = TREES.map(() => 0);
    this.treeStage = TREES.map(() => 0);
    this.treePop = TREES.map(() => 0);
    this.treeHp.clear();
    this.falling = [];
    this.flyingWood = [];
    this.checkTrees(true);
    this.bushBurn = BUSHES.map(() => 0);
    this.lanternShake = LANTERNS.map(() => 0);
    this.keys.clear();
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.meeting = null;
    this.nameCard = null;
    this.drops = [];
    this.gains = [];
    this.projectiles = [];
    this.slashes = [];
    this.particles = [];
    this.texts = [];
    this.monsters = [];
    this.hazards = [];
    this.fallen = [];
    this.chillTimer = 0;
    this.spawnCooldowns = SPAWN_POINTS.map(() => 0);
    for (let i = 0; i < SPAWN_POINTS.length; i += 1) {
      this.spawnMonsterAtSlot(i);
    }
    this.spawnBoss('forest');
    this.spawnBoss('cavern');
    this.spawnBoss('frost');
    this.spawnBoss('summit');
    this.stones = [];
    this.gust = null;
    this.hawkRespawnTimer = 0;
    this.boat = null;
    this.aboard = false;
    this.bossRespawnTimer = 0;
    this.cavernBossRespawnTimer = 0;
    this.frostBossRespawnTimer = 0;
    this.nightMiniBossSpawnedNight = -1;
    this.relicHitCounter = 0;
    this.prevWeather = this.save.weather;
    this.weatherBlend = 1;
    this.save.weatherSeed ??= Math.floor(Math.random() * 1e9);
    this.dueWeather = this.getDueWeather();
    this.save.weather = this.prevWeather = this.dueWeather;
    this.wetness = this.save.weather === 'rain' ? 1 : 0;
    this.snowCover = this.save.weather === 'snow' ? 1 : 0;
    this.nightSpawnTimer = 8;
    this.auraTickTimer = 0;
    this.fishingState = 'idle';
    this.dashGhosts = [];
    this.comboCursor = 0;
    this.lastActionId = null;
    this.lastElement = null;
    this.lastSynergy = null;
    this.heroPose = 'none';
    this.heroPoseTimer = 0;
    this.heroPoseTierRank = 0;
    this.weaponGlowTimer = 0;
    this.rhythmActive = false;
    this.snapCamera();
    this.showToast(this.tr('Started a new adventure!', 'Bắt đầu chuyến phiêu lưu mới!'), 'good');
    this.giveClothes();
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  public setJoystick(x: number, y: number) {
    if (x || y) this.pointerAim = false;
    this.joyX = x;
    this.joyY = y;
  }

  /** On-screen attack button: tap for one hit, hold to keep the combo going. */
  public setAttackHeld(held: boolean) {
    if (this.paused || (held && this.skipMeeting())) return;
    this.mouseDownLeft = held;
    if (held) this.performAttack();
  }

  public setScreenShake(enabled: boolean) {
    this.shakeEnabled = enabled;
    if (!enabled) this.shakeTime = 0;
  }

  public triggerManualCard(slotIndex: number) {
    if (this.indoors || this.drill || this.jump?.dive) return;
    const wanted = this.save.presets[this.save.activePreset][slotIndex];
    if (wanted && this.save.cards.find((c) => c.uid === wanted)?.actionId === 'sword_flight') {
      if (slotIndex < getUnlockedSlots(this.save.level)) this.toggleFlight(wanted);
      return;
    }
    if (this.isBusySwimming()) return;
    const unlocked = getUnlockedSlots(this.save.level);
    if (slotIndex < 0 || slotIndex >= unlocked) return;
    const preset = this.save.presets[this.save.activePreset];
    const uid = preset[slotIndex];
    const card = this.save.cards.find((c) => c.uid === uid);
    if (!card) {
      this.showToast(this.tr(`Slot ${slotIndex + 1} is empty`, `Ô ${slotIndex + 1} chưa có thẻ`), 'warn');
      return;
    }
    if (isPassiveCardAction(card.actionId)) {
      this.showToast(this.tr(`${CARD_ACTIONS[card.actionId].name} is always on while equipped`, `${localize(CARD_ACTIONS[card.actionId].name, 'vi')} tự kích hoạt khi trang bị`), 'info');
      return;
    }
    const cd = this.cardCooldowns.get(card.uid) ?? 0;
    if (cd > 0.08) {
      if (cd <= 0.2) {
        this.bufferedAction = { type: 'card', slot: slotIndex, timer: 0.2 };
      } else {
        this.showToast(this.tr(`${CARD_ACTIONS[card.actionId].name} is not ready (${cd.toFixed(1)}s)`, `${localize(CARD_ACTIONS[card.actionId].name, 'vi')} chưa hồi xong (${cd.toFixed(1)}s)`), 'warn');
      }
      return;
    }
    if (this.attackCooldown <= 0 && !this.blocking) {
      this.executeCard(card, slotIndex, 1.0);
    } else {
      this.bufferedAction = { type: 'card', slot: slotIndex, timer: 0.18 };
    }
  }

  /** Off the ground, whether high or low. */
  private isAloft(): boolean {
    return this.jump?.phase === 'air' || Boolean(this.flight) || Boolean(this.roof);
  }

  /** Height of the hero's feet. */
  private getLift(): number {
    return this.flight?.z ?? this.jump?.z ?? this.getFloor();
  }

  /** The house right below the hero, once it is high enough to be above the edge of the roof. */
  private getHouseBelow(): Roof | null {
    if (this.roof) return this.roof;
    const z = this.flight?.z ?? (this.jump?.phase === 'air' ? this.jump.z : 0);
    if (!z || this.indoors) return null;
    return getRoofs(this.save.cottageLevel).find((r) => isOverHouse(r, this.px, this.py) && z >= getRoofHeight(r, this.px, this.py) - REACH) ?? null;
  }

  /** Height of what the hero stands on or would come down on. */
  private getFloor(): number {
    const house = this.getHouseBelow();
    return house && isOverTiles(house, this.px, this.py) ? getRoofHeight(house, this.px, this.py) : 0;
  }

  /** High enough for what runs or bursts along the ground to miss. */
  private isClear(): boolean {
    return this.isAloft() && this.getLift() > CLEAR;
  }

  /** Whether the "use" button has no work here, so that a controller can jump with it. */
  public hasNothingToUse(): boolean {
    return !this.hintShown && this.fishingState === 'idle' && !this.drill && !this.vista && !this.indoors;
  }

  /** The same for the button that ties up and gives. */
  public hasNothingToTie(): boolean {
    return !this.drill && !this.indoors && !this.vista && !this.getTameTarget() && !this.getGiftTarget();
  }

  /** Off again when it is already in the air. */
  private toggleFlight(cardUid: string | null) {
    if (this.flight) {
      this.landFlight();
      return;
    }
    if (this.standUp()) return;
    if (this.isBusySwimming(false) || this.washed || this.sunk || this.plunge > 0 || (this.jump && this.jump.phase === 'air')) return;
    if (cardUid && (this.cardCooldowns.get(cardUid) ?? 0) > 0) return;
    if (this.isUnderRoof(this.px, this.py)) {
      this.showToast(this.tr('No room to fly in here', 'Trong này thấp quá, không bay được'), 'warn');
      return;
    }
    if (this.stamina < TAKE_OFF_COST * 2) {
      this.showToast(this.tr('Too tired to fly', 'Mệt quá, chưa bay nổi'), 'warn');
      return;
    }
    this.stamina -= TAKE_OFF_COST;
    this.dismount();
    this.aboard = false;
    this.stopWork();
    const from = this.getFloor();
    this.jump = null;
    this.roof = null;
    this.fishingState = 'idle';
    this.mouseDownLeft = false;
    this.bufferedAction = null;
    if (this.blocking) this.setBlockingState(false);
    this.flight = startFlight(Math.cos(this.pFacing) < 0);
    this.flight.z = from;
    this.gatesPassed = 0;
    if (cardUid) {
      this.cardCooldowns.set(cardUid, getCardSlotCooldown('sword_flight'));
      this.cardMaxCooldowns.set(cardUid, getCardSlotCooldown('sword_flight'));
    }
    sfx.swordRise();
    this.pushHud();
  }

  /** The caves and the rock they are cut into. */
  private isUnderRoof(x: number, y: number): boolean {
    return Boolean(getCave(x, y)) || isRock(x, y);
  }

  private canStandAt(x: number, y: number): boolean {
    if ((y >= 0 && (x < SEA_MIN_X + 60 || (x < -276 && y < SEA_TOP))) || x > WORLD_WIDTH - 46 || y > WORLD_HEIGHT - 44 || this.isUnderRoof(x, y) || this.isTooDeep(x, y) || isOnCliff(x, y)) return false;
    const free = this.resolveWorldCollisions(x, y, 15, false);
    const kept = keepInValley(x, y, 15);
    return Math.abs(free.x - x) + Math.abs(free.y - y) + Math.abs(kept.x - x) + Math.abs(kept.y - y) < 0.5;
  }

  /** Heads for the closest ground to stand on. */
  private landFlight() {
    const f = this.flight;
    if (!f || f.phase === 'drop') return;
    f.phase = 'drop';
    f.goal = { x: this.px, y: this.py };
    if (getRoofs(this.save.cottageLevel).some((r) => isOverTiles(r, this.px, this.py))) return;
    for (let r = 0; r < 1500; r += r < 200 ? 12 : 30) {
      for (let i = 0; i < (r ? 16 : 1); i += 1) {
        const a = (i / 16) * Math.PI * 2;
        const [x, y] = [this.px + Math.cos(a) * r, this.py + Math.sin(a) * r];
        if (!this.canStandAt(x, y)) continue;
        f.goal = { x, y };
        return;
      }
    }
  }

  private steerFlight(f: Flight, dt: number) {
    const { speed } = getFlying(getWaterLevel(this.save, 'fly'));
    if (f.phase === 'drop' && f.goal) {
      const dx = f.goal.x - this.px;
      const dy = f.goal.y - this.py;
      const d = Math.hypot(dx, dy);
      const go = Math.min(d, 340 * dt);
      if (d > 0.01) {
        this.px += (dx / d) * go;
        this.py += (dy / d) * go;
      }
      steer(f, { x: d > 20 ? dx / d : 0, y: d > 20 ? dy / d : 0 }, speed, dt);
      return;
    }
    steer(f, this.getMoveVector(), speed * (1 + (this.save.activeMealBuff?.speedPct ?? 0) / 100), dt);
    if (this.isUnderRoof(this.px + f.vx * dt + Math.sign(f.vx) * 16, this.py)) f.vx = 0;
    if (this.isUnderRoof(this.px, this.py + f.vy * dt + Math.sign(f.vy) * 16)) f.vy = 0;
    const x = this.px + f.vx * dt;
    const y = this.py + f.vy * dt;
    if ((!f.vx && !f.vy) || this.isUnderRoof(x, y)) {
      const move = this.getMoveVector();
      if (this.deepWarning <= 0 && (move.x || move.y)) {
        this.deepWarning = 9;
        this.showToast(this.tr('The rock hangs too low. Walk in.', 'Trần hang thấp quá, phải đi bộ vào.'), 'info');
      }
      return;
    }
    this.px = x;
    this.py = y;
    if (Math.hypot(f.vx, f.vy) > 30) this.pFacing = Math.atan2(f.vy, f.vx);
  }

  /** After the hero has moved: height, breath, the wind behind, and setting down. */
  private updateFlight(dt: number) {
    if (this.partingSword && (this.partingSword.t += dt * 1.9) >= 1) this.partingSword = null;
    const f = this.flight;
    if (!f) return;
    if (this.indoors || this.drill || this.vista || this.riding || this.plunge > 0) {
      this.flight = null;
      return;
    }
    this.pMoveAmp = 0;
    this.heroIdleTime = 0;
    this.deepWarning = Math.max(0, this.deepWarning - dt);
    const far = f.goal ? Math.hypot(f.goal.x - this.px, f.goal.y - this.py) : 0;
    const goal = f.goal;
    const house = goal ? getRoofs(this.save.cottageLevel).find((r) => isOverTiles(r, goal.x, goal.y)) : undefined;
    const down = stepFlight(f, dt, far, house && goal ? getRoofHeight(house, goal.x, goal.y) : 0);
    const pace = Math.hypot(f.vx, f.vy);
    if (f.phase !== 'drop') {
      const level = getWaterLevel(this.save, 'fly');
      this.stamina = Math.max(0, this.stamina - this.atSea(getFlying(level).drain, 5 + level * 0.5) * (pace > 40 ? 1 : 0.5) * dt);
      if (pace > 40) this.practise('fly', dt);
      this.watchGates();
      if (this.stamina <= 0) {
        this.showToast(this.tr('Out of breath. The sword takes you down.', 'Hết hơi rồi, kiếm đưa bạn xuống đất.'), 'warn');
        this.landFlight();
      }
    }
    if (pace > 120 && Math.random() < dt * 26) {
      const back = f.left ? 1 : -1;
      this.spawnParticle(this.px + back * (30 + Math.random() * 12), this.py + 10 - f.z + Math.random() * 6, -f.vx * 0.22, -f.vy * 0.22, Math.random() < 0.5 ? '#E9FFF6' : '#9FE3C8', 2 + Math.random() * 2, 0.35, 'circle', { drag: 0.92 });
    }
    if (!down) return;
    this.flight = null;
    this.roof = house ?? null;
    if (this.roof) this.py = keepOffChimney(this.roof, this.px, this.py);
    const floor = this.getFloor();
    this.partingSword = { x: this.px, y: this.py + 10 - floor, left: f.left, t: 0 };
    this.pFacing = f.left ? Math.PI : 0;
    this.jump = startJump(this.px, this.py, false);
    this.jump.z = floor;
    touchDown(this.jump);
    this.petX = this.px + (f.left ? 28 : -28);
    this.petY = house ? house.front + 26 : this.py + 6;
    sfx.land();
    for (let i = 0; i < 8; i += 1) this.spawnParticle(this.px + (i - 3.5) * 5, this.py + 12 - floor, (i - 3.5) * 24, -14 - Math.random() * 18, i % 2 ? '#F2ECE1' : '#D4C7B2', 3.6, 0.32, 'circle', { drag: 0.88 });
    if (this.gatesPassed && getLessonStep(this.save, 'fly') === 3) this.showToast(this.tr('You touched the ground. From the first cloud again.', 'Chạm đất rồi. Bay lại từ vòng đầu nhé.'), 'info');
    this.gatesPassed = 0;
    this.pushHud();
  }

  private watchGates() {
    if (getLessonStep(this.save, 'fly') !== 3) return;
    const [x, y] = CLOUD_GATES[this.gatesPassed];
    if (Math.hypot(x - this.px, y - this.py) > 52) return;
    this.gatesPassed += 1;
    sfx.pickup();
    this.stamina = Math.min(getHeroMaxStamina(this.save), this.stamina + 18);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      this.spawnParticle(x + Math.cos(a) * 34, y - 76 + Math.sin(a) * 40, Math.cos(a) * 70, Math.sin(a) * 70, i % 2 ? '#FFFFFF' : '#FFE9A8', 4, 0.5, 'circle', { drag: 0.9 });
    }
    if (this.gatesPassed < CLOUD_GATES.length) this.pushHud();
    else this.passLesson('fly', 4, this.tr('All six! Come down and have some tea.', 'Đủ sáu vòng! Xuống đây uống trà đã.'));
  }

  public triggerJump() {
    if (this.skipMeeting()) return;
    if (this.standUp() || this.jump?.dive && (this.jump.phase === 'air' || this.jump.t < STUCK)) return;
    if (this.flight) {
      this.landFlight();
      return;
    }
    if (this.indoors || this.drill || this.aboard || this.swimming || this.washed || this.sunk || this.plunge > 0) return;
    if (this.riding) {
      this.showToast(this.tr('Get off your pet to jump ({ride})', 'Xuống thú rồi mới nhảy được ({ride})'), 'info');
      return;
    }
    if (this.jump?.phase === 'air' && !this.jump.twice && this.dashTimer <= 0 && this.stamina >= JUMP_COST) {
      // Kicks off the air itself
      this.stamina -= JUMP_COST;
      const { x, y } = this.getMoveVector();
      if (x || y) this.pFacing = Math.atan2(y, x);
      kickOff(this.jump, Boolean(x || y));
      if (getLessonStep(this.save, 'bell') === 1) this.countTry();
      sfx.kickOff();
      this.airSteps.push({ x: this.px, y: this.py + 13 - this.jump.z, t: 0 });
      return;
    }
    if (this.dashTimer > 0 || (this.jump && this.jump.phase !== 'land') || isCommitted(this.blow)) {
      this.bufferedAction = { type: 'jump', timer: isCommitted(this.blow) ? FREE - this.blow!.t + 0.05 : 0.14 };
      return;
    }
    if (this.isTooDeep(this.px, this.py)) return;
    if (this.stamina < JUMP_COST) {
      this.showToast(this.tr('Not enough stamina to jump', 'Không đủ thể lực để nhảy'), 'warn');
      return;
    }
    // A raised blade comes along and lands with the feet
    if (this.blow?.struck) this.dropBlow();
    this.stamina -= JUMP_COST;
    this.wantDive = false;
    this.stopWork();
    this.fishingState = 'idle';
    if (this.blocking) this.setBlockingState(false);
    const move = this.getMoveVector();
    if (move.x || move.y) this.pFacing = Math.atan2(move.y, move.x);
    this.jump = startJump(this.px, this.py, Boolean(move.x || move.y));
    this.jump.z = this.getFloor();
    this.heroIdleTime = 0;
  }

  /** Runs once the frame's walking and bumping into things is done. */
  private updateJump(dt: number) {
    this.airSteps = this.airSteps.filter((s) => (s.t += dt * 3.2) < 1);
    if (this.indoors || this.drill || this.riding || this.plunge > 0 || this.vista || this.save.hp <= 0) {
      this.jump = null;
      this.roof = null;
      return;
    }
    if (this.roof && this.jump?.phase !== 'air') this.walkRoof(this.roof);
    const j = this.jump;
    if (!j) return;
    const move = this.getMoveVector();
    const house = this.getHouseBelow();
    const floor = this.getFloor();
    const event = stepJump(j, dt, Boolean(move.x || move.y), floor);
    const puff = (n: number, speed: number, back: number) => {
      const wet = floor ? null : this.getWater(this.px, this.py);
      for (let i = 0; i < n; i += 1) {
        const side = (i / (n - 1)) * 2 - 1;
        const color = wet && wet.depth > 0 ? (i % 2 ? '#F2FBFF' : '#A9DDF2') : i % 2 ? '#F2ECE1' : '#D4C7B2';
        this.spawnParticle(this.px + side * 9, this.py + 12 - floor, side * speed - Math.cos(this.pFacing) * back, -12 - Math.random() * 22, color, 3 + Math.random() * 2.4, 0.26 + Math.random() * 0.12, 'circle', { drag: 0.88 });
      }
    };
    if (event === 'off') {
      this.roof = null;
      sfx.jump();
      if (this.wantDive) this.startDive();
      else if (getLessonStep(this.save, 'bell') >= PUPIL) this.pushHud();
      puff(6, 46, 60);
    } else if (event === 'done') this.jump = null;
    if (event !== 'down') return;
    if (house && floor) {
      this.roof = house;
      this.walkRoof(house);
      touchDown(j);
      if (j.dive) this.strikeBell(true);
      sfx.footstep('stone');
      sfx.land();
      puff(6, 60, 0);
      return;
    }

    // Coming down on a rail or a rock: push off it and carry on
    const free = this.resolveWorldCollisions(this.px, this.py, 15, false);
    if (j.vaults < 3 && Math.hypot(free.x - this.px, free.y - this.py) > 1) {
      j.dive = undefined;
      vault(j, this.pFacing);
      sfx.footstep('wood');
      return;
    }
    if (this.isTooDeep(this.px, this.py)) {
      sfx.splash();
      for (let i = 0; i < 14; i += 1) this.spawnParticle(this.px + (Math.random() - 0.5) * 24, this.py + 8, (Math.random() - 0.5) * 130, -70 - Math.random() * 90, i % 2 ? '#F2FBFF' : '#A9DDF2', 4.5, 0.5, 'circle');
      this.px = j.from.x;
      this.py = j.from.y;
      this.jump = null;
      this.doorFade = 0.7;
      this.showToast(this.tr('Too deep. You climb back out where you jumped.', 'Nước sâu quá, bạn leo lại lên chỗ vừa nhảy.'), 'info');
      return;
    }
    touchDown(j);
    const water = this.getWater(this.px, this.py);
    if (water && water.depth > 0) {
      sfx.splash();
      this.waterRings.push({ x: this.px, y: this.py + 12, life: 0.9 });
    } else sfx.land();
    puff(8, 85, 0);
    if (j.dive) this.strikeBell(false);
  }

  /** The taught moves share one button: the bell in the air, sitting still on the ground. */
  public triggerArt() {
    if (this.skipMeeting()) return;
    if (this.standUp() || this.drill || this.feast || this.placing || this.aboard) return;
    if (this.sit) {
      getUp(this.sit);
      return;
    }
    if (this.jump?.dive) return;
    // Pressed a moment before the feet leave the ground, or just as they come back to it
    if (this.jump?.phase === 'crouch') {
      this.wantDive = getLessonStep(this.save, 'bell') >= PUPIL;
      return;
    }
    if (this.jump?.phase === 'air' || this.flight) this.startDive();
    else if (!this.jump) this.startSitting();
  }

  private getArt(): LiveHudSnapshot['art'] {
    const bell = getLessonStep(this.save, 'bell') >= PUPIL;
    const breath = getLessonStep(this.save, 'breath') >= PUPIL;
    if (!bell && !breath) return null;
    const high = this.jump?.phase === 'air' || Boolean(this.flight);
    const skill = bell && (high || !breath) ? 'bell' : 'breath';
    return { skill, ready: skill === 'bell' ? high : !high && !this.swimming && !this.surfing && !this.wading, sitting: Boolean(this.sit), rest: skill === 'bell' ? this.bellRest : 0 };
  }

  private wantDive = false;
  private bellRest = 0;
  private rings: Ring[] = [];
  /** Jumps done and chalk rings struck, for the two lessons that count. */
  private kicks = 0;
  private chalked = new Set<number>();
  private crackTold = 0;

  /** Whether the hero can come straight down here: on a roof, or on ground with room to stand. */
  private canDropAt(x: number, y: number): boolean {
    if (getRoofs(this.save.cottageLevel).some((r) => isOverTiles(r, x, y))) return true;
    if (this.isTooDeep(x, y) || isOnCliff(x, y)) return false;
    const free = this.resolveWorldCollisions(x, y, 15, false);
    const kept = keepInValley(x, y, 15);
    return Math.hypot(free.x - x, free.y - y) + Math.hypot(kept.x - x, kept.y - y) < 0.5;
  }

  private startDive() {
    this.wantDive = false;
    if (getLessonStep(this.save, 'bell') < PUPIL || this.bellRest > 0 || this.indoors) return;
    if (this.stamina < BELL_COST) {
      this.showToast(this.tr('Too tired to strike the bell', 'Mệt quá, chưa dậm nổi'), 'warn');
      return;
    }
    if (!this.canDropAt(this.px, this.py)) {
      this.showToast(this.tr('No ground to land on here', 'Dưới này không có chỗ đáp'), 'info');
      return;
    }
    const f = this.flight;
    if (f) {
      this.partingSword = { x: this.px, y: this.py + 10 - f.z, left: f.left, t: 0 };
      this.pFacing = f.left ? Math.PI : 0;
      this.flight = null;
      this.gatesPassed = 0;
      this.jump = startFall(this.px, this.py, f.z);
      this.petX = this.px + (f.left ? 28 : -28);
      this.petY = this.py + 6;
    }
    const j = this.jump;
    if (!j) return;
    this.stamina -= BELL_COST;
    this.blow = null;
    this.bellRest = BELL_REST;
    j.push = null;
    j.dive = startDive(j.z, this.getFloor());
    this.dashTimer = 0;
    this.swingTimer = 0;
    this.heroPose = 'none';
    this.heroPoseTimer = 0;
    this.bufferedAction = null;
    if (this.blocking) this.setBlockingState(false);
    sfx.bellDrop();
    this.pushHud();
  }

  /** The hero meets the ground, and everything near it hears about it. */
  private strikeBell(onRoof: boolean) {
    const level = getWaterLevel(this.save, 'bell');
    const { reach, stun, power } = getBell(level);
    sfx.bell();
    this.rings.push({ x: this.px, y: this.py - this.getFloor(), t: 0, reach: onRoof ? 40 : reach });
    this.triggerShake(onRoof ? 3 : 6.5, 0.24);
    this.pushLight(this.px, this.py - this.getFloor(), 150, '#FFD873', 0.6, 0.45);
    if (onRoof) return;
    this.zoomPunch = Math.max(this.zoomPunch, 0.04);
    if (!this.getWater(this.px, this.py)) this.triggerEnvImpact(this.px, this.py + 8, reach * 0.8, 'crack', -Math.PI / 2, 1, 'earth');
    const weapon = getHeld(this.save);
    const relicId = this.getEquippedRelicId();
    const dmg = (weapon.dmg + getWeaponDamageBonus(this.save.weaponLevels?.[this.save.weapon] ?? 1) + (relicId ? RELIC_WEAPONS[relicId].dmgBonus : 0))
      * (1 + (this.save.level - 1) * 0.12) * getStatBonus(this.save).damage * power;
    let hits = 0;
    for (const m of [...this.monsters]) {
      if (m.tied || !this.isSameGround(m) || Math.hypot(m.x - this.px, (m.y - this.py) / 0.8) > reach + m.radius) continue;
      hits += 1;
      const firm = (m.steady ?? 0) > 0;
      this.applyHitToMonster(m, dmg, 5, 0, 0, Math.atan2(m.y - this.py, m.x - this.px), 90, 'stun', 'earth');
      if (!firm && m.state === 'stunned') m.stateTimer = Math.max(m.stateTimer, m.boss ? stun * 0.5 : stun);
      // Whatever it was winding up is forgotten
      if (!firm) this.hazards = this.hazards.filter((h) => h.owner !== m);
    }
    if (hits) this.hitstop = Math.max(this.hitstop, 0.05);
    this.practise('bell', 1.5 + hits * 2.5);
    const step = getLessonStep(this.save, 'bell');
    if (step === 2) {
      const i = CHALK.findIndex(([x, y], k) => !this.chalked.has(k) && Math.hypot(x - this.px, y - this.py) < CHALK_REACH);
      if (i >= 0) {
        this.chalked.add(i);
        this.countTry();
      }
    }
    const crack = step >= 3 && CRACKS.find((c) => !isOpen(this.save, c) && Math.hypot(c.x - this.px, c.y - this.py) < 56);
    if (crack) this.breakCrack(crack);
  }

  private breakCrack(crack: (typeof CRACKS)[number]) {
    this.save.chests = [...(this.save.chests ?? []), crack.id];
    this.save.gold += crack.gold;
    this.save.ores = { copper: 0, iron: 0, crystal: 0, ...this.save.ores, [crack.ore]: (this.save.ores?.[crack.ore] ?? 0) + crack.count };
    sfx.crack();
    for (let i = 0; i < 18; i += 1) this.spawnParticle(crack.x + (Math.random() - 0.5) * 40, crack.y + 6, (Math.random() - 0.5) * 190, -80 - Math.random() * 130, i % 3 ? '#8A6B49' : '#C9A877', 4 + (i % 3), 0.6, 'square', { gravity: 320 });
    for (let i = 0; i < crack.count; i += 1) this.flyingOre.push({ ore: crack.ore, x: crack.x, y: crack.y, vx: (i - (crack.count - 1) / 2) * 34, wait: 0.2 + i * 0.12, t: 0 });
    this.callbacks.onSaveChange({ ...this.save });
    if (getLessonStep(this.save, 'bell') === 3) this.passLesson('bell', 4, this.tr('The ground gave way. Go and tell Nora.', 'Đất vỡ rồi! Về kể cho Nora nghe đi.'));
    const [en, vi] = ORES[crack.ore].name;
    this.tell(this.tr(`Under the ground: ${crack.gold} gold and ${crack.count} ${en}`, `Dưới đất có ${crack.gold} vàng và ${crack.count} ${vi}`), 'gold');
    this.pushHud();
  }

  private countTry() {
    const step = getLessonStep(this.save, 'bell');
    sfx.pickup();
    if (step === 1) this.kicks += 1;
    if (step === 1 && this.kicks >= KICKS) {
      this.kicks = 0;
      this.chalked.clear();
      this.passLesson('bell', 2, this.tr('High enough. Now the chalk rings on the lane by the gate. Jump, then strike down.', 'Đủ cao rồi. Giờ tới mấy vòng phấn trên đường ra cổng. Nhảy lên rồi lao xuống.'));
    } else if (step === 2 && this.chalked.size >= CHALK.length) {
      this.chalked.clear();
      this.passLesson('bell', 3, this.tr('That is it! Now find cracked ground out in the woods.', 'Đúng rồi đó! Giờ ra rừng tìm chỗ đất nứt đi.'));
    } else this.pushHud();
  }

  private updateBell(dt: number) {
    this.bellRest = Math.max(0, this.bellRest - dt);
    this.crackTold = Math.max(0, this.crackTold - dt);
    if (this.rings.length) this.rings = this.rings.filter((r) => moveRing(r, dt));
    if (this.crackTold > 0 || this.indoors || this.isAloft() || !CRACKS.some((c) => !isOpen(this.save, c) && Math.hypot(c.x - this.px, c.y - this.py) < 60)) return;
    this.crackTold = 25;
    this.showToast(getLessonStep(this.save, 'bell') >= 3
      ? this.tr('Cracked ground. Drop on it from above.', 'Đất chỗ này nứt rồi. Lao từ trên cao xuống là vỡ.')
      : this.tr('Cracked ground, hollow below. Nora at the gate knows how to break it.', 'Đất chỗ này nứt, bên dưới rỗng. Nora ở cổng biết cách dậm vỡ.'), 'info');
  }

  /** On a bench or a chair. */
  private seat: Seat | null = null;

  private takeSeat(x: number, y: number, up: number) {
    this.dismount();
    this.stopWork();
    this.jump = null;
    this.sit = null;
    this.fishingState = 'idle';
    this.swingTimer = 0;
    this.heroPose = 'none';
    this.heroPoseTimer = 0;
    this.bufferedAction = null;
    if (this.blocking) this.setBlockingState(false);
    this.seat = { x, y, from: { x: this.px, y: this.py }, since: this.elapsed, up };
    [this.px, this.py] = [x, y];
    this.pFacing = Math.PI / 2;
    sfx.pickup();
    this.pushHud();
  }

  /** Back to where he stood before, which is always free ground. */
  private leaveSeat() {
    if (!this.seat) return;
    [this.px, this.py] = [this.seat.from.x, this.seat.from.y];
    this.seat = null;
    this.pushHud();
  }

  /** Keeps him in place, or lets him up as soon as he does anything else. */
  private updateSeat(dt: number) {
    const s = this.seat;
    if (!s) return;
    // Carried off somewhere: a door, the map, a night's sleep
    if (Math.hypot(this.px - s.x, this.py - s.y) > 60) {
      this.seat = null;
      return;
    }
    const move = this.getMoveVector();
    if (move.x || move.y || this.sit || this.jump || this.flight || this.riding || this.blocking || this.blow || this.swingTimer > 0 || this.dashTimer > 0 || this.heroPoseTimer > 0 || this.hitFlash > 0 || this.vista || this.placing) {
      this.leaveSeat();
      return;
    }
    [this.px, this.py] = [s.x, s.y];
    this.pMoveAmp = 0;
    this.heroIdleTime = 0;
    if (!this.getPrey(260).length) this.save.hp = Math.min(this.getEffectiveMaxHp(), this.save.hp + this.getEffectiveMaxHp() * 0.012 * dt);
  }

  /** Seated, breathing. */
  private sit: Sit | null = null;
  /** Breath kept back for when stamina runs low. */
  private spareBreath = 0;

  private startSitting() {
    if (getLessonStep(this.save, 'breath') < PUPIL) return;
    if (this.indoors || this.swimming || this.surfing || this.wading || this.washed || this.sunk || this.plunge > 0) {
      this.showToast(this.indoors ? this.tr('Sit outside, in the open', 'Ra ngoài trời rồi ngồi') : this.tr('Find a dry spot to sit', 'Tìm chỗ khô mà ngồi'), 'info');
      return;
    }
    const move = this.getMoveVector();
    if (move.x || move.y || this.dashTimer > 0 || this.blow) return;
    this.dismount();
    this.stopWork();
    this.fishingState = 'idle';
    this.swingTimer = 0;
    this.heroPose = 'none';
    this.heroPoseTimer = 0;
    this.bufferedAction = null;
    if (this.blocking) this.setBlockingState(false);
    this.sit = startSit();
    this.pushHud();
  }

  private updateSit(dt: number) {
    const s = this.sit;
    if (!s) return;
    if (this.indoors || this.riding || this.jump || this.flight || this.swimming || this.surfing || this.plunge > 0 || this.vista || this.blocking || this.dashTimer > 0) {
      this.sit = null;
      return;
    }
    this.heroIdleTime = 0;
    this.pMoveAmp = Math.max(0, this.pMoveAmp - dt * 8);
    const move = this.getMoveVector();
    if (!this.drill && (move.x || move.y)) getUp(s);
    const before = s.t;
    if (stepSit(s, dt)) {
      this.sit = null;
      this.pushHud();
      return;
    }
    if (s.phase !== 'breathe') return;
    const turn = getTurn(s.t < before ? 0 : before, s.t);
    if (turn === 'in') sfx.breatheIn();
    else if (turn) sfx.breatheOut();
    if (this.drill) return;
    const { regen, spare } = getBreath(getWaterLevel(this.save, 'breath'));
    const most = getHeroMaxStamina(this.save);
    if (this.stamina < most) this.stamina = Math.min(most, this.stamina + regen * dt);
    else if (this.spareBreath < spare) this.spareBreath = Math.min(spare, this.spareBreath + SPARE_RATE * dt);
    else return;
    this.practise('breath', dt);
  }

  /** An animal that minds its own business comes to see who sits there. Says whether it did. */
  private comeCloser(m: ActiveMonster, far: number, dt: number): boolean {
    if (m.boss || m.state !== 'idle') return false;
    const seated = Boolean(this.sit) && this.sit?.phase !== 'up' && !this.drill;
    if (!seated) return (m.calm ?? 0) > 0;
    if (far > getBreath(getWaterLevel(this.save, 'breath')).reach) return false;
    if (far > NEAR + m.radius * 0.4) {
      // A few steps, a pause to look, a few more
      if (Math.sin(m.bobPhase * 0.4 + m.id) > -0.5) {
        const pace = MONSTER_META[m.species].speed * 0.8 * dt;
        m.x += ((this.px - m.x) / far) * pace;
        m.y += ((this.py - m.y) / far) * pace;
      }
    }
    if (far > NEAR + m.radius * 0.4 + 14) return true;
    if (!m.calm) {
      this.spawnParticle(m.x, m.y - 30, 0, -26, '#FF9EC6', 6, 0.8, 'heart');
      if (getLessonStep(this.save, 'breath') === 2) this.passLesson('breath', 4, this.tr('It is not afraid of you. Go and tell Maple.', 'Nó không sợ bạn nữa. Về kể cho bà Maple đi.'));
    }
    m.calm = CALM_TIME;
    return true;
  }

  /** Keeps the feet on the tiles, and lets go of them past the edge. */
  private walkRoof(roof: Roof) {
    if (isOverTiles(roof, this.px, this.py)) {
      this.py = keepOffChimney(roof, this.px, this.py);
      if (this.jump) this.jump.z = getRoofHeight(roof, this.px, this.py);
      return;
    }
    this.roof = null;
    // Taken away to somewhere else rather than fallen
    this.jump = isOverHouse(roof, this.px, this.py) ? startFall(this.px, this.py, getRoofHeight(roof, this.px, this.py)) : null;
  }

  private getHero(key: Parameters<typeof getDressedHero>[0]) {
    return getDressedHero(key, this.save.look, this.save.worn);
  }

  /** Names the outline of a pose, which changes with the clothes. */
  private getHeroShape(key: string): string {
    return key + getWornId(this.save.worn);
  }

  /** Somebody passes overhead on a sword. */
  private updateFlyover(dt: number) {
    const f = this.flyover;
    if (!f) {
      if (this.indoors || this.vista || this.feast || this.drill || this.py < 0 || getTutorialStep(this.save.tutorial) || !isFlyoverDue(this.save, getHour(this.save.timeOfDay)) || getCave(this.px, this.py) || this.getPrey(320).length) return;
      // Not the moment the day begins or a panel closes
      if ((this.flyoverWait -= dt) > 0) return;
      // Open ground all round, within reach
      const spot = LANDINGS.map(([dx, dy]) => ({ x: this.px + dx, y: this.py + dy })).find(({ x, y }) => [[0, 0], [-24, 0], [24, 0], [0, 22], [0, -14]].every(([dx, dy]) => this.canStandAt(x + dx, y + dy)));
      if (!spot) return;
      this.flyover = startFlyover(this.px, this.py, spot.x, spot.y);
      sfx.swordRise();
      this.heroEmote = { glyph: '!', color: '#FFE082', life: 1.6, maxLife: 1.6 };
      return;
    }
    const before = f.t;
    f.t += dt;
    if (before < 2.2 && f.t >= 2.2) this.tell(this.tr('Was that somebody on a sword?', 'Ai vừa đứng trên kiếm bay qua vậy?'));
    if (this.indoors) return;
    if (!hasLanded(f) || Math.hypot(f.fx - this.px, f.fy - this.py - 8) > FEATHER_REACH || this.isAloft()) return;
    this.flyover = null;
    this.save.openings = [...(this.save.openings ?? []), 'feather'];
    sfx.pickup();
    this.tell(this.tr('A crane feather, still cold. It came from the mountain in the north.', 'Một chiếc lông hạc, còn lạnh buốt. Nó từ ngọn núi phía bắc rơi xuống.'));
    this.callbacks.onSaveChange({ ...this.save });
  }

  /** A burst of speed on the sword. */
  private dartFlight(f: Flight) {
    if (this.dashCooldown > 0 || f.phase === 'drop' || this.stamina < 16) return;
    this.stamina -= 16;
    this.dashCooldown = 0.85;
    const move = this.getMoveVector();
    const still = !move.x && !move.y;
    f.vx = (still ? (f.left ? -1 : 1) : move.x) * 780;
    f.vy = (still ? 0 : move.y) * 780;
    this.invulnTimer = Math.max(this.invulnTimer, 0.24);
    sfx.dash();
  }

  public triggerDash() {
    if (this.standUp()) return;
    if (this.flight && !this.drill && !this.indoors) {
      this.dartFlight(this.flight);
      return;
    }
    if (this.indoors || this.drill || this.jump?.dive) return;
    if (this.aboard) {
      this.pullOars();
      return;
    }
    this.sit = null;
    if (this.dashCooldown > 0 || this.dashTimer > 0) {
      if (this.dashCooldown <= 0.2) {
        this.bufferedAction = { type: 'dash', timer: 0.18 };
      }
      return;
    }
    if (isCommitted(this.blow)) {
      this.bufferedAction = { type: 'dash', timer: FREE - this.blow!.t + 0.05 };
      return;
    }
    const maxStam = getHeroMaxStamina(this.save);
    if (this.stamina < 16) {
      this.showToast(this.tr('Not enough stamina to dash', 'Không đủ thể lực để lướt'), 'warn');
      return;
    }
    this.dropBlow();
    this.attackCooldown = Math.min(this.attackCooldown, 0.05);
    this.stamina = Math.max(0, this.stamina - 16);
    const move = this.getMoveVector();
    if (move.x !== 0 || move.y !== 0) {
      this.dashDx = move.x;
      this.dashDy = move.y;
    } else {
      this.dashDx = Math.cos(this.pFacing);
      this.dashDy = Math.sin(this.pFacing);
    }
    this.finishStep('dash');
    this.dashTimer = this.riding ? 0.24 : this.swimming ? getSwimming(getWaterLevel(this.save, 'swim')).dive : 0.16;
    this.rammed.clear();
    this.invulnTimer = Math.max(this.invulnTimer, 0.24);
    const windCard = this.getEquippedAuraCard();
    const windCdMul = windCard?.actionId === 'aura_wind' ? Math.max(0.68, 1 - 0.13 * this.getPassiveScale(windCard)) : 1.0;
    this.dashCooldown = 0.85 * windCdMul;
    this.fishingState = 'idle';
    sfx.dash();
    const facingLeft = Math.cos(this.pFacing) < -0.15;
    if (!this.riding) this.dashGhosts.push({ x: this.px, y: this.py, facingLeft, key: 'heroAttack', life: 0.28, maxLife: 0.28 });
    const backX = -this.dashDx;
    const backY = -this.dashDy;
    for (let i = 0; i < 6; i += 1) {
      this.spawnParticle(
        this.px + backX * 8 + (Math.random() - 0.5) * 10,
        this.py + 12 + (Math.random() - 0.5) * 6,
        backX * (55 + Math.random() * 55) + (Math.random() - 0.5) * 28,
        backY * (28 + Math.random() * 35) - 12,
        i % 2 === 0 ? '#F2ECE1' : '#D4C7B2',
        i < 3 ? 5.2 : 3.6,
        0.28 + Math.random() * 0.14,
        'circle',
        { drag: 0.9 }
      );
    }
    this.spawnParticle(
      this.px + backX * 14,
      this.py + 4,
      backX * 110,
      backY * 50,
      this.save.heroTint ?? '#FFE082',
      10,
      0.16,
      'spark',
      { rot: Math.atan2(this.dashDy, this.dashDx), glow: true }
    );
    void maxStam;
  }

  public setBlockingState(active: boolean) {
    if (active && (this.indoors || this.swimming || this.drill || this.flight || this.jump?.dive)) return;
    if (this.blow && (isCommitted(this.blow) || !active)) {
      this.blow.block = active;
      if (active) return;
    }
    if (active) this.dropBlow();
    if (active) this.dismount();
    if (active && !this.blocking) {
      this.blockStartTime = this.elapsed;
      this.attackCooldown = Math.min(this.attackCooldown, 0.04);
    }
    this.blocking = active;
  }

  /** The villager at the hero's side. Not while there is something to catch. */
  private getGiftTarget(): Villager | null {
    if (this.indoors) return this.getHostNear();
    return this.getPrey(290).length ? null : this.getNearestNpc();
  }

  public triggerTame() {
    if (this.drill) return;
    const friend = this.getGiftTarget();
    if (friend) {
      this.callbacks.onOpenModal('gift', friend.id);
      return;
    }
    if (this.indoors || this.tameCooldown > 0 || this.isBusySwimming()) return;
    const worn = this.getTameTarget();
    if (worn) {
      if (worn.tied) this.feedTied(worn, worn.tied);
      else this.tieUp(worn);
      return;
    }
    const near = this.getPrey(TIE_REACH + 60).some((m) => !m.boss && !isSeaKind(m.species));
    if (near) this.showToast(this.tr('Wear it down first, then tie it up', 'Đánh cho nó mệt đã rồi mới trói được'), 'info');
  }

  public triggerPotion() {
    const maxHp = this.getEffectiveMaxHp();
    if (this.save.hp >= maxHp) {
      this.showToast(this.tr('Health is already full', 'Máu đang đầy'), 'info');
      return;
    }
    if (this.save.potions <= 0) {
      this.showToast(this.tr('Out of healing potions', 'Hết bình máu'), 'warn');
      return;
    }
    this.save.potions -= 1;
    const heal = Math.round(maxHp * 0.45);
    this.save.hp = Math.min(maxHp, this.save.hp + heal);
    sfx.farmPop();
    this.spawnText(this.px, this.py - 22, `+${heal} HP`, '#7CE68D', true);
    const pet = this.getActivePet();
    if (pet) pet.hp = Math.min(getPetMaxHp(pet), getPetHp(pet) + Math.round(getPetMaxHp(pet) * 0.45));
    this.addSlash({
      id: this.entityId++,
      x: this.px,
      y: this.py,
      angle: 0,
      radius: 34,
      spread: Math.PI * 2,
      color: '#7CE68D',
      kind: 'healSmall',
      life: 0.45,
      maxLife: 0.45,
    });
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  public cycleWeapon() {
    const order: WeaponType[] = ['sword', 'bow', 'staff'];
    const idx = order.indexOf(this.save.weapon);
    this.dropBlow();
    this.save.weapon = order[(idx + 1) % order.length];
    const lvl = this.save.weaponLevels?.[this.save.weapon] ?? 1;
    this.showToast(this.tr(`${getHeld(this.save).name[0]} (Lv.${lvl})`, `${getHeld(this.save).name[1]} (Lv.${lvl})`), 'info');
    sfx.pickup();
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  /** Gets on the pet being led along, or off it. */
  public toggleRide() {
    if (this.standUp()) return;
    if (this.drill) return;
    if (this.riding) {
      this.dismount();
      sfx.pickup();
      this.pushHud();
      return;
    }
    const pet = this.getActivePet();
    if (this.indoors || !pet || this.aboard || this.isBusySwimming()) return;
    const why = whyNotRide(this.save, pet);
    if (why) {
      this.showToast(this.tr(...why), 'info');
      return;
    }
    this.riding = true;
    this.blocking = false;
    this.fishingState = 'idle';
    this.petEmote = null;
    this.petX = this.px;
    this.petY = this.py;
    sfx.monster(pet.species, 'attack', 0, false);
    this.pushHud();
  }

  private dismount() {
    if (!this.riding) return;
    this.riding = false;
    this.leap = 0;
    this.petX = this.px - Math.cos(this.pFacing) * 26;
    this.petY = this.py + 8;
  }

  public cyclePet() {
    const team = getTeam(this.save);
    const at = team.findIndex((p) => p.uid === this.save.activePetUid);
    const nextPet = [...team.slice(at + 1), ...team.slice(0, Math.max(0, at))].find((p) => !isResting(p));
    if (!nextPet) {
      this.showToast(
        team.length > 1
          ? this.tr('The others are resting until morning', 'Mấy con kia đang nghỉ, sáng mai mới khỏe')
          : this.tr('No one else in your team. Press {pets} to add more.', 'Đội chưa có con nào khác. Bấm {pets} để thêm.'),
        'info'
      );
      return;
    }
    this.dismount();
    this.save.activePetUid = nextPet.uid;
    this.petShield = 0;
    const maxHp = this.getEffectiveMaxHp();
    this.save.hp = Math.min(maxHp, this.save.hp);
    this.petEmote = { glyph: '♥', color: '#FF7AA8', life: 1.2, maxLife: 1.2 };
    sfx.pickup();
    this.showToast(this.tr(`${nextPet.nickname} (Lv.${nextPet.level}) joins you`, `${nextPet.nickname} (Lv.${nextPet.level}) đi cùng bạn`), 'good');
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  public upgradeWeapon(weapon: WeaponType) {
    const levels = this.save.weaponLevels ?? { sword: 1, bow: 1, staff: 1 };
    const current = levels[weapon] ?? 1;
    if (current >= MAX_WEAPON_LEVEL) {
      this.showToast(this.tr(`${WEAPON_META[weapon].name} is already max level`, `${getWeaponLabel(weapon, 'vi')} đã đạt cấp tối đa`), 'info');
      return;
    }
    const cost = getWeaponUpgradeCost(current);
    if (this.save.gold < cost.gold || this.save.dust < cost.dust) {
      this.showToast(this.tr(`Need ${cost.gold}g and ${cost.dust} dust`, `Cần ${cost.gold} vàng và ${cost.dust} bụi`), 'warn');
      return;
    }
    const ore = getForgeOre(current);
    if (ore && (this.save.ores?.[ore.ore] ?? 0) < ore.qty) {
      this.showToast(this.tr(`Need ${ore.qty} ${ORES[ore.ore].name[0].toLowerCase()}`, `Cần ${ore.qty} ${ORES[ore.ore].name[1].toLowerCase()}`), 'warn');
      return;
    }
    if (ore) this.save.ores = { ...this.save.ores!, [ore.ore]: this.save.ores![ore.ore] - ore.qty };
    this.save.gold -= cost.gold;
    this.save.dust -= cost.dust;
    this.save.weaponLevels = { ...levels, [weapon]: current + 1 };
    sfx.upgrade();
    this.heroEmote = { glyph: '★', color: '#FFE066', life: 1.4, maxLife: 1.4 };
    this.showToast(this.tr(`${WEAPON_META[weapon].name} is now Lv.${current + 1}`, `${getWeaponLabel(weapon, 'vi')} lên Lv.${current + 1}`), 'gold');
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  public cookRecipe(recipeId: CookingRecipeId) {
    const recipe = COOKING_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return;
    for (const [cropId, qty] of Object.entries(recipe.crops ?? {})) {
      if ((this.save.harvested[cropId as CropId] ?? 0) < (qty ?? 0)) {
        this.showToast(this.tr(`${recipe.name} needs ${CROP_META[cropId as CropId].name}`, `${localize(recipe.name, 'vi')} còn thiếu ${localize(CROP_META[cropId as CropId].name, 'vi')}`), 'warn');
        return;
      }
    }
    for (const [fishId, qty] of Object.entries(recipe.fish ?? {})) {
      if ((this.save.fishCaught[fishId as FishId] ?? 0) < (qty ?? 0)) {
        this.showToast(this.tr(`${recipe.name} needs ${FISH_META[fishId as FishId].name}`, `${localize(recipe.name, 'vi')} còn thiếu ${localize(FISH_META[fishId as FishId].name, 'vi')}`), 'warn');
        return;
      }
    }
    const thrifty = hasKnack(this.save, 'cook', 'five', 0) && Math.random() < 1 / 3;
    if (!thrifty) for (const [cropId, qty] of Object.entries(recipe.crops ?? {})) {
      this.save.harvested[cropId as CropId] = Math.max(0, (this.save.harvested[cropId as CropId] ?? 0) - (qty ?? 0));
    }
    if (!thrifty) for (const [fishId, qty] of Object.entries(recipe.fish ?? {})) {
      this.save.fishCaught[fishId as FishId] = Math.max(0, (this.save.fishCaught[fishId as FishId] ?? 0) - (qty ?? 0));
    }
    this.advanceQuest('cook_meal');
    const lasts = Math.round(recipe.durationSec * (1 + (getTradeLevel(this.save, 'cook') - 1) * 0.05));
    const strong = (n: number) => Math.round(n * (hasKnack(this.save, 'cook', 'ten', 0) ? 1.4 : 1));
    this.save.activeMealBuff = {
      recipeId: recipe.id,
      remainingSec: lasts,
      maxSec: lasts,
      dmgPct: strong(recipe.dmgPct),
      hpBonus: strong(recipe.hpBonus),
      catchBonus: strong(recipe.catchBonus),
      speedPct: strong(recipe.speedPct),
    };
    const maxHp = this.getEffectiveMaxHp();
    this.save.hp = Math.min(maxHp, this.save.hp + Math.round(maxHp * (hasKnack(this.save, 'cook', 'five', 1) ? 1 : 0.35)));
    if (hasKnack(this.save, 'cook', 'ten', 1)) {
      for (const pet of getTeam(this.save)) {
        pet.hp = undefined;
        pet.bond = Math.min(100, pet.bond + 5);
      }
    }
    this.learn('cook', 20);
    if (thrifty) this.spawnText(this.px, this.py - 48, this.tr('Nothing used up', 'Không tốn nguyên liệu'), '#9BF0BA');
    sfx.farmPop();
    sfx.upgrade();
    this.spawnText(this.px, this.py - 28, `${recipe.name}!`, '#FFD166', true);
    this.showToast(this.tr(`Ate ${recipe.name}: ${recipe.desc}`, `Đã ăn ${localize(recipe.name, 'vi')}`), 'gold');
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  /** Bram makes one weapon of a kind, and it goes straight into the hand. */
  public forgeWeapon(id: WeaponId) {
    const { forge, name } = WEAPONS[id];
    if (!forge || ownsWeapon(this.save, id)) return;
    const ore = this.save.ores?.[forge.ore] ?? 0;
    if (ore < forge.qty || this.save.gold < forge.gold) {
      this.showToast(ore < forge.qty
        ? this.tr(`Need ${forge.qty} ${ORES[forge.ore].name[0].toLowerCase()}`, `Cần ${forge.qty} ${ORES[forge.ore].name[1].toLowerCase()}`)
        : this.tr(`Need ${forge.gold}g`, `Cần ${forge.gold} vàng`), 'warn');
      return;
    }
    this.save.gold -= forge.gold;
    this.save.ores = { ...this.save.ores!, [forge.ore]: ore - forge.qty };
    this.save.arms = [...(this.save.arms ?? []), id];
    this.dropBlow();
    Object.assign(this.save, holdWeapon(this.save, id));
    sfx.thud();
    sfx.upgrade();
    this.showToast(this.tr(`Bram hands you the ${name[0]}`, `Bram trao cho bạn ${name[1]}`), 'gold');
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  public setWeapon(weapon: WeaponType) {
    this.dropBlow();
    this.save.weapon = weapon;
    sfx.pickup();
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  /** Names nobody chose follow the language; chosen ones stay. */
  private translateNames(lang: LanguageCode) {
    renamePets(this.save.pets, lang);
    if (!this.save.heroName || NAMELESS.includes(this.save.heroName)) this.save.heroName = this.tr(...NAMELESS);
  }

  public setLanguage(lang: LanguageCode) {
    this.save.language = lang;
    this.npcSpeech = {};
    this.translateNames(lang);
    writeSave(this.save);
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  public evolvePet(petUid: string) {
    const pet = this.save.pets.find((p) => p.uid === petUid);
    if (!pet) return;
    const currentStage = (pet.evolutionStage ?? 0) as 0 | 1 | 2;
    const lang = this.save.language ?? 'en';
    if (currentStage >= 2) {
      this.showToast(t(lang, `${pet.nickname} is already at max evolution!`, `${pet.nickname} đã đạt cấp tiến hóa tối đa!`), 'info');
      return;
    }
    const nextStage = (currentStage + 1) as 1 | 2;
    const req = PET_EVOLUTION_REQUIREMENTS[nextStage];
    if (pet.level < req.reqLevel || pet.bond < req.reqBond) {
      this.showToast(
        t(
          lang,
          `Need Lv.${req.reqLevel} & Bond ${req.reqBond} to evolve.`,
          `Cần Lv.${req.reqLevel} & Thân thiết ${req.reqBond} để tiến hóa.`
        ),
        'warn'
      );
      return;
    }
    const evoMeta = PET_EVOLVED_META[pet.species];
    pet.evolutionStage = nextStage;
    pet.bonusDmg += req.bonusDmg;
    pet.bonusHp += req.bonusHp;
    if (hasGivenName(pet)) pet.nickname = lang === 'vi' ? evoMeta.titlesVi[nextStage] : evoMeta.titles[nextStage];
    const maxHp = this.getEffectiveMaxHp();
    this.save.hp = Math.min(maxHp, this.save.hp + req.bonusHp);
    sfx.levelUp();
    this.heroEmote = { glyph: '★', color: req.auraColor, life: 1.6, maxLife: 1.6 };
    this.petEmote = { glyph: '✦', color: req.auraColor, life: 2.0, maxLife: 2.0 };
    for (let i = 0; i < 18; i += 1) {
      const a = (i / 18) * Math.PI * 2;
      this.spawnParticle(this.petX, this.petY - 6, Math.cos(a) * 95, Math.sin(a) * 65 - 20, req.auraColor, 5, 0.55, 'star', { glow: true });
    }
    this.showToast(
      t(
        lang,
        `${pet.nickname} evolved to Stage ${nextStage + 1}! (+${req.bonusDmg} DMG, +${req.bonusHp} HP)`,
        `${pet.nickname} tiến hóa Bậc ${nextStage + 1}! (+${req.bonusDmg} DMG, +${req.bonusHp} HP)`
      ),
      'gold'
    );
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  public craftRelic(relicId: RelicWeaponId) {
    const lang = this.save.language ?? 'en';
    const meta = RELIC_WEAPONS[relicId];
    if (!meta) return;
    const unlocked = new Set(this.save.unlockedRelics ?? []);
    if (unlocked.has(relicId)) {
      this.equipRelic(meta.weapon, relicId);
      return;
    }
    const mats = this.save.bossMaterials ?? { ember_core: 0, frost_core: 0, moonfang_shard: 0 };
    if (this.save.gold < meta.goldCost) {
      this.showToast(t(lang, `Need ${meta.goldCost}g to forge ${meta.name}.`, `Cần ${meta.goldCost}g để rèn ${meta.nameVi}.`), 'warn');
      return;
    }
    for (const [mKey, reqQty] of Object.entries(meta.materials)) {
      if ((mats[mKey as BossMaterialId] ?? 0) < (reqQty ?? 0)) {
        const bm = BOSS_MATERIAL_META[mKey as BossMaterialId];
        this.showToast(
          t(lang, `Missing ${bm.name} (${bm.source}).`, `Thiếu ${bm.nameVi} (${bm.source}).`),
          'warn'
        );
        return;
      }
    }
    this.save.gold -= meta.goldCost;
    const nextMats = { ...mats };
    for (const [mKey, reqQty] of Object.entries(meta.materials)) {
      const k = mKey as BossMaterialId;
      nextMats[k] = Math.max(0, (nextMats[k] ?? 0) - (reqQty ?? 0));
    }
    this.save.bossMaterials = nextMats;
    unlocked.add(relicId);
    this.save.unlockedRelics = Array.from(unlocked);
    const eq = { ...(this.save.equippedRelic ?? { sword: null, bow: null, staff: null }) };
    eq[meta.weapon] = relicId;
    this.save.equippedRelic = eq;
    this.save.weapon = meta.weapon;
    sfx.levelUp();
    this.showToast(
      t(lang, `Forged & equipped ${meta.name}!`, `Đã rèn và trang bị ${meta.nameVi}!`),
      'gold'
    );
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  public equipRelic(weapon: WeaponType, relicId: RelicWeaponId | null) {
    const lang = this.save.language ?? 'en';
    if (relicId && !(this.save.unlockedRelics ?? []).includes(relicId)) return;
    const eq = { ...(this.save.equippedRelic ?? { sword: null, bow: null, staff: null }) };
    eq[weapon] = relicId;
    this.save.equippedRelic = eq;
    if (relicId) this.save.weapon = weapon;
    sfx.pickup();
    if (relicId) {
      const meta = RELIC_WEAPONS[relicId];
      this.showToast(t(lang, `Equipped ${meta.name}`, `Đã trang bị ${meta.nameVi}`), 'good');
    }
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  private getEquippedRelicId(): RelicWeaponId | null {
    return this.save.equippedRelic?.[this.save.weapon] ?? null;
  }

  private isNearFrostSpringBridge(): boolean {
    return Math.hypot(this.px - 1320, this.py - 1020) < 68;
  }

  private enterHouse(door: Door) {
    this.drill = null;
    this.jump = null;
    this.roof = null;
    this.flight = null;
    this.settleNpcs();
    const room = getRoom(door.id, this.save.cottageLevel);
    const spots = getHomeSpots(room);
    const people = this.npcs.filter((n) => n.asleep && n.home === door.id)
      .sort((a, b) => Number(b.id === door.id) - Number(a.id === door.id))
      .map((n, i) => ({ ...n, ...spots[i], walking: false }));
    this.dismount();
    this.indoors = { room, door, people };
    this.npcSpeech = {};
    if (people[0]?.recluse) this.say(people[0]);
    else if (people[0]) this.npcSpeech[people[0].id] = { text: this.tr('Come in, come in.', 'Vào chơi đi.'), timer: 3.8 };
    this.px = room.w / 2;
    this.py = room.h - 34;
    this.pFacing = -Math.PI / 2;
    this.arriveThroughDoor();
    if (room.cave) sfx.splash();
    this.showToast(roomLabel(room.name, this.save.language), 'info');
  }

  private leaveHouse() {
    if (!this.indoors) return;
    const { door } = this.indoors;
    this.indoors = null;
    this.npcSpeech = {};
    this.settleNpcs();
    this.px = door.x;
    this.py = door.y + 18;
    this.pFacing = Math.PI / 2;
    this.camZoom = this.targetZoom;
    this.arriveThroughDoor();
  }

  private arriveThroughDoor() {
    this.petX = this.px - 26;
    this.petY = this.py + (this.indoors ? 0 : 10);
    this.doorFade = 1;
    this.blocking = false;
    this.mouseDownLeft = false;
    this.bufferedAction = null;
    this.dashTimer = 0;
    this.stopWork();
    this.flyingOre = [];
    this.dashGhosts = [];
    this.blow = null;
    this.swingTimer = 0;
    this.heroPoseTimer = 0;
    this.heroPose = 'none';
    // Sparks and numbers belong to the place they happened in
    this.particles = [];
    this.texts = [];
    this.hoveredTarget = null;
    this.fishingState = 'idle';
    sfx.door();
    this.snapCamera();
    this.pushHud();
  }

  private useFurniture(piece: Furniture) {
    const { use } = piece;
    if (!use) return;
    if ('sleep' in use) this.sleepUntilMorning();
    else if ('sit' in use) this.takeSeat(piece.x, piece.y - 11, 5);
    else if ('seeds' in use) this.gatherSeeds();
    else if ('open' in use) this.callbacks.onOpenModal(use.open, this.indoors?.door.id);
    else {
      sfx.pickup();
      this.showToast(roomLabel(use.say, this.save.language), 'info');
    }
  }

  /** The greenhouse gives a few seeds, once a day. */
  private gatherSeeds() {
    if (this.save.greenhouseDay === this.save.dayCount) {
      this.showToast(this.tr('Nothing has gone to seed yet. Come back tomorrow.', 'Chưa có hạt mới. Mai ghé lại nhé.'), 'info');
      return;
    }
    const crops = Object.keys(CROP_META) as CropId[];
    const crop = crops[this.save.dayCount % crops.length];
    this.save.greenhouseDay = this.save.dayCount;
    this.save.seeds = { ...this.save.seeds, [crop]: (this.save.seeds[crop] ?? 0) + 2 };
    sfx.pickup();
    this.showToast(this.tr(`2 ${CROP_META[crop].name} seeds`, `Được 2 hạt ${localize(CROP_META[crop].name, 'vi')}`), 'good');
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  /** Whoever of the household is within reach. */
  private getHostNear(): Villager | null {
    const near = (this.indoors?.people ?? []).filter((n) => Math.hypot(n.x - this.px, n.y - this.py) < 44);
    return near.sort((a, b) => Math.hypot(a.x - this.px, a.y - this.py) - Math.hypot(b.x - this.px, b.y - this.py))[0] ?? null;
  }

  /** Life indoors: walk about, use the furniture. Outside, only the clock and the crops go on. */
  private updateIndoors(dt: number, { room }: { room: Room }) {
    this.passTime(dt);
    this.passFarmTime(dt * HOURS_PER_SECOND);
    this.fadeSpeech(dt);
    if (this.sleepFade > 0) this.sleepFade = Math.max(0, this.sleepFade - dt * 0.62);
    if (this.doorFade > 0) this.doorFade = Math.max(0, this.doorFade - dt * 3.2);
    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.heroEmote) {
      this.heroEmote.life -= dt;
      if (this.heroEmote.life <= 0) this.heroEmote = null;
    }

    const move = this.getMoveVector();
    if (move.x !== 0 || move.y !== 0) {
      const before = Math.sin(this.pBob) >= 0;
      this.pBob += dt * 11;
      if (Math.sin(this.pBob) >= 0 !== before) sfx.footstep('wood');
      this.pMoveAmp = Math.min(1, this.pMoveAmp + dt * 9);
      this.pFacing = Math.atan2(move.y, move.x);
      this.heroIdleTime = 0;
    } else {
      this.pMoveAmp = Math.max(0, this.pMoveAmp - dt * 8);
      this.heroIdleTime += dt;
    }
    this.updateSeat(dt);
    const spot = this.seat ? { ...this.seat, leaving: false } : moveInRoom(room, this.px + move.x * 150 * dt, this.py + move.y * 150 * dt, 12);
    this.px = spot.x;
    this.py = spot.y;
    if (spot.leaving && move.y > 0) {
      this.leaveHouse();
      return;
    }

    const petGap = Math.hypot(this.px - this.petX, this.py - this.petY);
    if (petGap > 34) {
      const step = Math.min(petGap - 34, 140 * dt);
      const next = moveInRoom(room, this.petX + ((this.px - this.petX) / petGap) * step, this.petY + ((this.py - this.petY) / petGap) * step, 10);
      this.petX = next.x;
      this.petY = Math.min(next.y, room.h - 17);
      this.petWalked += step;
      this.petWalkedAt = this.elapsed;
      this.petBob += dt * 9;
    }

    this.updateSoundscape(dt);
    this.snapCamera();
    this.tickSaveAndHud(dt);
  }

  private renderIndoors({ room, people }: { room: Room; people: Villager[] }) {
    const { ctx } = this;
    const vw = this.wide;
    const vh = this.tall;
    const sky = getSkyColor(this.save.timeOfDay, this.save.weather, this.prevWeather, this.weatherBlend);
    const night = getDarkness(sky);
    this.snapCamera();
    ctx.save();
    ctx.fillStyle = '#17100C';
    ctx.fillRect(0, 0, vw, vh);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -this.camY);
    const near = getFurnitureNear(room, this.px, this.py);
    const items = drawRoom(ctx, room, 1 - night, this.elapsed, this.getHostNear() ? null : near);
    for (const person of people) items.push({ y: person.y + 13, draw: () => this.drawVillager(ctx, person) });
    items.push({ y: this.py + 13, draw: () => this.drawPlayer(ctx) });
    const pet = this.getActivePet();
    if (pet) items.push({ y: this.petY + 11, draw: () => this.drawPet(ctx, pet) });
    items.sort((a, b) => a.y - b.y);
    for (const item of items) item.draw();
    this.drawParticles(ctx);
    ctx.restore();

    // Walls keep out most of the day's colour as well as most of the night
    const inside = room.glass
      ? (sky.map((c) => c + (255 - c) * 0.35) as [number, number, number])
      : ([255, 246, 232].map((c, i) => c + ([128, 104, 116][i] - c) * night) as [number, number, number]);
    drawLighting(ctx, { vw, vh, camX: this.camX, camY: this.camY, zoom: this.camZoom, sky: inside, lights: getRoomLights(room, this.elapsed) });
    ctx.save();
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -this.camY);
    this.drawTexts(ctx);
    ctx.restore();
    this.drawFades(ctx, vw, vh);
  }

  private castLine() {
    this.dismount();
    this.fishingState = 'idle';
    const spot = this.getFishingSpot();
    const { place } = spot;
    this.castSpot = { ...spot, fromX: this.px, fromY: this.py };
    this.fishingState = 'waiting';
    const bait = getBaitOn(this.save);
    this.fishingTimer = getWait(this.save, place, bait) * (hasKnack(this.save, 'fish', 'five', 0) ? 0.6 : 1) * (place === 'sea' && this.getFlame() > 0 ? NIGHT_BITE : 1);
    this.baitUsed = bait;
    if (bait) {
      const left = { worm: 0, shiny: 0, ...this.save.bait };
      left[bait] -= 1;
      this.save.bait = left;
      this.callbacks.onSaveChange({ ...this.save });
    }
    sfx.splash();
    if (getBitesToday(this.save, place) >= BITES_A_DAY) this.showToast(this.tr('The fish here are wary now. Try other water, or tomorrow.', 'Cá ở đây nhát rồi, cắn chậm lắm. Đổi chỗ khác hoặc mai quay lại.'), 'info');
    else this.showToast(this.tr('Line cast. Wait for a bite.', 'Đã thả câu. Đợi cá cắn nhé.'), 'info');
    this.pushHud();
  }

  /** Sitting on the summit, looking back over the whole way up. */
  private vista: { view: Vista; ledge: HTMLCanvasElement; since: number } | null = null;

  private canLookOut(): boolean {
    return !this.indoors && !this.riding && isByLookout(this.px, this.py) && !this.getPrey(300).some((m) => m.state !== 'idle');
  }

  private paintView() {
    const scale = this.wide < this.tall ? this.tall / 330 : this.tall / 230;
    const { weather } = this.save;
    const look = {
      w: Math.ceil(this.wide / scale), h: Math.ceil(this.tall / scale), hour: getHour(this.save.timeOfDay) % 24,
      gloom: weather === 'sunny' || weather === 'autumn' ? 0 : weather === 'snow' ? 0.6 : 1, snow: weather === 'snow',
    };
    const view = paintVista(look);
    return { view, ledge: paintLedge(look, view.night) };
  }

  private sitDown() {
    this.jump = null;
    this.vista = { ...this.paintView(), since: this.elapsed };
    this.mouseDownLeft = false;
    this.blocking = false;
    this.doorFade = 1;
    sfx.pickup();
    if (!this.save.openings?.includes('vista')) {
      this.save.openings = [...(this.save.openings ?? []), 'vista'];
      const pet = this.getActivePet();
      if (pet) pet.bond = Math.min(100, pet.bond + 10);
      this.gainXp(120);
      this.showToast(pet
        ? this.tr(`You and ${pet.nickname} look back at how far you have come. Bond +10`, `Bạn và ${pet.nickname} ngồi nhìn lại cả đoạn đường đã đi. Thân thiết +10`)
        : this.tr('You look back at how far you have come', 'Bạn ngồi nhìn lại cả đoạn đường đã đi'), 'gold');
      this.callbacks.onSaveChange({ ...this.save });
    }
    this.pushHud();
  }

  /** True when there was a view to leave. */
  private standUp(): boolean {
    if (!this.vista) return false;
    if (this.elapsed - this.vista.since < 0.4) return true;
    this.vista = null;
    this.doorFade = 1;
    this.pushHud();
    return true;
  }

  private renderVista({ view, ledge }: { view: Vista; ledge: HTMLCanvasElement }) {
    const ctx = this.ctx;
    const { w, h } = view.look;
    const scale = this.tall / h;
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(scale * this.sharp, 0, 0, scale * this.sharp, 0, 0);
    ctx.drawImage(view.image, 0, 0);
    drawVistaLife(ctx, view, this.elapsed);
    ctx.drawImage(ledge, 0, 0);
    // The two of them on the ledge, seen small against all that
    const hero = this.getHero('hero');
    const pet = this.getActivePet();
    const seat = 0.3;
    const stand = (image: HTMLCanvasElement, x: number, tall: number, sink: number) => {
      const iw = Math.round((image.width / image.height) * tall);
      const y = Math.round(getLedgeTop(x, w, h)) + 3;
      ctx.fillStyle = 'rgba(20, 30, 60, 0.28)';
      ctx.fillRect(Math.round(x - iw * 0.42), y - 2, Math.round(iw * 0.84), 3);
      if (view.night > 0.1) ctx.filter = `brightness(${1 - view.night * 0.45}) saturate(${1 - view.night * 0.35})`;
      ctx.drawImage(image, 0, 0, image.width, image.height * (1 - sink), Math.round(x - iw / 2), Math.round(y - tall * (1 - sink)), iw, Math.round(tall * (1 - sink)));
      ctx.filter = 'none';
    };
    if (hero) stand(hero, w * seat, (28 * hero.height) / getBody(hero).height, 0.2);
    const petImage = pet && this.getPetPose(pet).standing;
    if (pet && petImage) stand(petImage, w * seat - 24 - this.getPetHeight(pet) * 0.1, Math.min(38, this.getPetHeight(pet) * 0.55), 0);
    ctx.setTransform(this.sharp, 0, 0, this.sharp, 0, 0);
    if (this.doorFade > 0) {
      ctx.fillStyle = `rgba(16, 12, 20, ${Math.min(1, this.doorFade)})`;
      ctx.fillRect(0, 0, this.wide, this.tall);
    }
  }

  public triggerInteract() {
    if (this.flight) {
      this.landFlight();
      return;
    }
    if (this.isAloft()) return;
    if (this.aboard) {
      this.stepOff();
      return;
    }
    if (this.feast) {
      // On to the next line
      if (this.feast.t % FEAST_LINE > 0.5) this.updateFeast(FEAST_LINE - (this.feast.t % FEAST_LINE) + 0.01);
      return;
    }
    if (this.standUp() || this.dig || this.chop || this.planting || this.gather) return;
    if (this.placing) {
      this.putDown();
      return;
    }
    if (this.getStoryNow()?.kind === 'hearth' && this.isByHearth()) {
      this.callbacks.onOpenModal('story');
      return;
    }
    if (this.seat) {
      // One's own bench can be taken along while it is in hand
      const own = this.indoors ? null : this.getPieceNear();
      this.leaveSeat();
      if (own?.id === 'bench') this.pickUpPiece(own);
      return;
    }
    if (this.sit && !this.drill) {
      getUp(this.sit);
      return;
    }
    if (this.canLookOut()) {
      this.sitDown();
      return;
    }
    if (this.drill) {
      this.pressBeat(this.drill);
      return;
    }
    const drill = this.getDrillHere();
    if (drill) {
      this.beginDrill(drill);
      return;
    }
    if (this.isByLentSword(3)) {
      this.toggleFlight(null);
      return;
    }
    if (this.isByBaitBox()) {
      this.save.baitBox = true;
      sfx.catchSuccess();
      this.showToast(this.tr("Finn's bait box. Take it back to the village.", 'Hộp mồi của Finn đây rồi. Mang về làng thôi.'), 'gold');
      this.callbacks.onSaveChange({ ...this.save });
      this.pushHud();
      return;
    }
    if (this.indoors) {
      const { room } = this.indoors;
      const host = this.getHostNear();
      const piece = getFurnitureNear(room, this.px, this.py);
      if (host) this.talkTo(host);
      else if (piece) this.useFurniture(piece);
      else if (isNearExit(room, this.px, this.py)) this.leaveHouse();
      return;
    }
    if (this.fishingState === 'bite') {
      this.pullLine();
      return;
    }
    if (this.fishingState === 'waiting') {
      this.fishingState = 'idle';
      this.showToast(this.tr('Too early! Wait for the bobber to dip.', 'Kéo sớm quá! Đợi phao chìm đã.'), 'info');
      return;
    }
    if (this.isByBoat()) {
      this.board();
      return;
    }
    if (this.isNearPondBridge()) {
      this.castLine();
      return;
    }
    if (this.isTowerInHand()) {
      this.useTower();
      return;
    }
    if (this.isPressInHand()) {
      this.usePress();
      return;
    }
    const close = this.getPlantInHand();
    if (close) {
      this.pick(close);
      return;
    }
    const door = this.getDoorInHand();
    if (door) {
      this.enterHouse(door);
      return;
    }
    const npc = this.getNearestNpc();
    if (npc) {
      this.talkTo(npc);
      return;
    }
    if (this.isBy(CHEST)) {
      this.openChest();
      return;
    }
    if (this.isBy(TROUGH)) {
      this.callbacks.onOpenModal('pets', 'farm');
      return;
    }
    const unlockedPlots = COTTAGE_UPGRADES[this.save.cottageLevel - 1]?.plots ?? 6;
    let bestPlotIdx = -1;
    let bestD = 58;
    for (let i = 0; i < unlockedPlots; i += 1) {
      const pos = getFarmPlotPosition(i);
      const d = Math.hypot(pos.x - this.px, pos.y - this.py);
      if (d < bestD) {
        bestD = d;
        bestPlotIdx = i;
      }
    }
    if (bestPlotIdx >= 0) {
      this.interactFarmPlot(bestPlotIdx);
      return;
    }
    if (this.isByWildPlot()) {
      this.showToast(this.tr('Make your house bigger and this bed can be dug', 'Nâng cấp nhà thì mới có thêm luống này'), 'info');
      return;
    }
    if (Math.hypot(204 - this.px, 314 - this.py) < 72) {
      this.callbacks.onOpenModal('quests');
      return;
    }
    if (this.useSea()) return;
    if (this.isAtOldGate()) {
      sfx.monster('wisp', 'alert', 0, false);
      this.triggerShake(1.6, 0.5);
      this.tell(this.tr('Far behind the stone, a bell rings once. The gate does not move.', 'Tít sau lớp đá có tiếng chuông ngân một hồi. Cổng vẫn đứng im.'));
      return;
    }
    const camp = this.getCampNear();
    if (camp) {
      this.useCamp(camp);
      return;
    }
    const chest = this.getWildChest();
    if (chest) {
      this.openWildChest(chest);
      return;
    }
    const found = this.getFind();
    if (found) {
      this.startGather(found);
      return;
    }
    const rock = this.getRockNear();
    if (rock) {
      this.startDig(rock);
      return;
    }
    const plant = this.getRipePlant();
    if (plant) {
      this.pick(plant);
      return;
    }
    const wild = this.getWoodNear();
    if (wild) {
      if (this.treeStage[wild.index] === 1) this.planting = { tree: wild, t: 0 };
      else this.startChop(wild);
      return;
    }
    const bench = this.getBench();
    if (bench) {
      this.takeSeat(bench.x, bench.y - 4, 5);
      return;
    }
    const dear = this.getPetToStroke();
    if (dear) {
      let gain = strokePet(dear.pet, this.save.dayCount);
      if (hasKnack(this.save, 'care', 'five', 1)) {
        dear.pet.bond = Math.min(100, dear.pet.bond + gain);
        gain *= 2;
      }
      this.learn('care', 8);
      this.advanceQuest('stroke_pet');
      if (dear.pet === this.getActivePet()) this.petEmote = { glyph: '♥', color: '#FF7AA8', life: 1.6, maxLife: 1.6 };
      this.petEmoteCooldown = 5;
      sfx.emote();
      this.spawnParticle(dear.x, dear.y - 26, 0, -30, '#FF7DA8', 7, 0.75, 'heart');
      this.spawnText(dear.x, dear.y - 40, this.tr(`Bond +${gain}`, `Thân thiết +${gain}`), '#FF9EC6');
      this.callbacks.onSaveChange({ ...this.save });
      return;
    }
    if (this.canFish()) {
      this.castLine();
      return;
    }
    const piece = this.getPieceNear();
    if (piece) {
      this.pickUpPiece(piece);
      return;
    }
    this.showToast(this.tr('Nothing to do here', 'Ở đây không có gì để làm'), 'info');
  }

  private getBench() {
    if (this.indoors || this.isAloft() || this.swimming || this.riding || this.fishingState !== 'idle' || this.getPrey(200).length) return null;
    return getBenchNear(this.save, this.px, this.py);
  }

  private isBy(spot: { x: number; y: number }): boolean {
    return Math.hypot(spot.x - this.px, spot.y - this.py) < 46;
  }

  private getCampNear() {
    return [...CAMPS, SEA_FIRE].find((c) => Math.hypot(c.x - this.px, c.y - this.py) < 62) ?? null;
  }

  private isAtOldGate(): boolean {
    return Math.abs(this.px - OLD_GATE.x) < 58 && this.py > OLD_GATE.y - 10 && this.py < OLD_GATE.y + 62;
  }

  private getWildChest() {
    return [...NORTH_CHESTS, ...SEA_CHESTS, ...WILD_CHESTS.filter((c) => !c.buried)].find((c) => !this.save.chests?.includes(c.id) && Math.hypot(c.x - this.px, c.y - this.py) < 54) ?? null;
  }

  /** Lights the fire, or rests at it once it burns. */
  private useCamp(camp: { id: string; x: number; y: number; name: [string, string] | readonly [string, string] }) {
    if (!this.save.camps?.includes(camp.id)) {
      this.save.camps = [...(this.save.camps ?? []), camp.id];
      sfx.levelUp();
      this.pushLight(camp.x, camp.y - 10, 220, '#FFB059', 0.9, 1);
      for (let i = 0; i < 18; i += 1) this.spawnParticle(camp.x, camp.y - 8, (Math.random() - 0.5) * 70, -50 - Math.random() * 80, i % 2 ? '#FFD873' : '#F58A2E', 4, 0.9, 'circle', { glow: true });
      this.showToast(this.tr(`${camp.name[0]} is lit. You can come back here from the map ({map}).`, `Đã nhóm lửa ${camp.name[1]}. Từ giờ mở bản đồ ({map}) là về đây được.`), 'gold');
      const told = this.getStoryNow();
      if (told?.kind === 'camp' && told.camp === camp.id) this.moveStory();
    } else {
      this.save.hp = this.getEffectiveMaxHp();
      this.stamina = getHeroMaxStamina(this.save);
      sfx.catchSuccess();
      this.showToast(this.tr('Warm and rested', 'Ấm người, khỏe lại rồi'), 'good');
    }
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  private openWildChest(chest: Pick<WildChest, 'id' | 'gold' | 'orbs'>) {
    this.save.chests = [...(this.save.chests ?? []), chest.id];
    this.save.gold += chest.gold;
    Object.assign(this.save, addRopes(this.save, 'silver', chest.orbs));
    sfx.catchSuccess();
    this.showToast(this.tr(`Found ${chest.gold} gold and ${chest.orbs} Leather Rope${chest.orbs > 1 ? 's' : ''}`, `Được ${chest.gold} vàng và ${chest.orbs} Dây Da`), 'gold');
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  private openChest() {
    const found = listBox(this.save.farmBox);
    if (!found.length) {
      this.showToast(this.tr('The chest is empty. Pets at work on the farm fill it.', 'Rương trống. Cho pet làm việc ở nông trại thì sẽ có đồ.'), 'info');
      return;
    }
    this.save = emptyChest(this.save);
    sfx.catchSuccess();
    for (const { id, qty } of found) this.gain(id, qty);
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  /** Beside the press, and nobody and nothing ripe is closer. */
  /** Where the camera looks out past the painted shore. */
  private isOut(): boolean {
    return !this.indoors && this.py >= 0 && (this.aboard || this.px < -290);
  }

  /** Far from every shore, and from one's own boat. */
  private isFarOut(): boolean {
    const water = this.aboard || this.px > -200 ? null : this.getWater(this.px, this.py);
    if (water?.place !== 'sea' || water.depth < 250) return false;
    return !this.boat || Math.hypot(this.boat.x - this.px, this.boat.y - this.py) > 350;
  }

  /** Stamina a second: as usual by the shore, all of it within `lasts` seconds far out. */
  private atSea(usual: number, lasts: number): number {
    return this.isFarOut() ? Math.max(usual, getHeroMaxStamina(this.save) / lasts) : usual;
  }

  private splash(x: number, y: number, n: number) {
    this.waterRings.push({ x, y: y + 6, life: 1 });
    for (let i = 0; i < n; i += 1) this.spawnParticle(x + (Math.random() - 0.5) * 34, y + 6, (Math.random() - 0.5) * 170, -70 - Math.random() * 130, i % 3 ? '#E9FBFF' : '#8FD3EE', 4, 0.55, 'circle', { gravity: 320 });
  }

  private isByBoat(): boolean {
    const b = this.boat;
    return Boolean(b && !this.aboard && !this.indoors && !this.flight && !this.riding && Math.hypot(b.x - this.px, (b.y - this.py) * 1.15) < 92);
  }

  private calmTold = false;

  private board() {
    if (!this.boat) return;
    if (this.fishingState !== 'idle') this.fishingState = 'idle';
    this.aboard = true;
    this.hailed = 0;
    Object.assign(this, { jump: null, sit: null, seat: null, swimming: false, surfing: false, wading: false, washed: false, sunk: false, blocking: false, dashTimer: 0 });
    this.boat.vx = 0;
    this.boat.vy = 0;
    this.placeInBoat();
    if (!hasWind(this.save) && !this.calmTold) {
      this.calmTold = true;
      this.showToast(this.tr('Not a breath of wind. You will have to row, and only around the bay.', 'Không có chút gió nào. Đành chèo tay, loanh quanh trong vịnh thôi.'), 'info');
    }
    sfx.footstep('wood');
    sfx.pickup();
    this.pushHud();
  }

  private placeInBoat() {
    const b = this.boat!;
    // Aft of the mast
    this.px = b.x - Math.cos(b.dir) * 26;
    this.py = b.y - 8;
  }

  /** Dry ground, or a place shallow enough to stand, within a long step of the hull. */
  private findLanding(): { x: number; y: number } | null {
    const b = this.boat!;
    let shallow: { x: number; y: number } | null = null;
    for (let r = 34; r <= 124; r += 10) {
      for (let i = 0; i < 20; i += 1) {
        const a = this.pFacing + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 10);
        const [x, y] = [b.x + Math.cos(a) * r, b.y + Math.sin(a) * r];
        const water = this.getWater(x, y);
        if (water && water.depth > 9) continue;
        const free = this.resolveWorldCollisions(x, y, 15, false);
        if (Math.hypot(free.x - x, free.y - y) >= 0.5) continue;
        if (!water) return { x, y };
        shallow ??= { x, y };
      }
    }
    return shallow;
  }

  private stepOff() {
    const land = this.findLanding();
    if (!land && !this.maySwim('sea')) {
      this.showToast(this.tr('No ground near enough to step onto', 'Chưa đủ gần bờ để bước lên'), 'info');
      return;
    }
    const b = this.boat!;
    this.aboard = false;
    b.vx = 0;
    b.vy = 0;
    if (land) Object.assign(this, { px: land.x, py: land.y });
    else Object.assign(this, { px: b.x + Math.cos(this.pFacing) * 48, py: Math.max(SEA_TOP + 4, b.y + Math.sin(this.pFacing) * 34) });
    this.petX = this.px - 24;
    this.petY = this.py + 6;
    if (land) sfx.land();
    else this.splash(this.px, this.py, 12);
    this.pushHud();
  }

  /** The skiff is back at the pier whenever its owner gets away without it. */
  private leaveBoat() {
    this.aboard = false;
    this.hailed = 0;
    if (this.boat) this.boat = makeBoat();
  }

  /** Lays the skiff in the closest water deep enough for it. */
  private moorNear(x: number, y: number) {
    if (!this.boat) return;
    for (let r = 40; r < 700; r += 14) {
      for (let i = 0; i < 24; i += 1) {
        const a = Math.PI / 2 + (i / 24) * Math.PI * 2;
        const [bx, by] = [x + Math.cos(a) * r, y + Math.sin(a) * r];
        if (by < SEA_TOP + 20 || by > SEA_BOTTOM - 20 || getSeaDepth(bx, by) < 34) continue;
        Object.assign(this.boat, { x: bx, y: by, vx: 0, vy: 0 });
        return;
      }
    }
  }

  private steerBoat(dt: number) {
    const b = this.boat!;
    const broken = this.save.boat!.hull <= 0;
    const hit = sail(b, this.getMoveVector(), (hasWind(this.save) ? (broken ? SAILING / 2 : SAILING) : broken ? ROWING / 2 : ROWING) * (this.blocking ? 0.45 : 1), dt);
    if (hit) {
      sfx.wallSlam();
      this.triggerShake(4, 0.2);
      this.splash(b.x + Math.cos(b.dir) * 40, b.y + Math.sin(b.dir) * 20, 10);
      this.hurtHull(Math.round(hit / 22));
    }
    this.pMoveAmp = 0;
    this.heroIdleTime = 0;
    if (Math.hypot(b.vx, b.vy) > 60 && (this.swimStroke -= dt) <= 0) {
      this.swimStroke = 0.7;
      sfx.footstep('water');
    }
  }

  private hurtHull(by: number) {
    const state = this.save.boat;
    if (!state || state.hull <= 0) return;
    this.save.boat = { hull: Math.max(0, state.hull - by) };
    for (let i = 0; i < 7; i += 1) this.spawnParticle(this.px + (Math.random() - 0.5) * 50, this.py + 8, (Math.random() - 0.5) * 120, -50 - Math.random() * 80, i % 2 ? '#A5743F' : '#6B4426', 5, 0.6, 'square', { gravity: 300, vrot: 8 });
    if (this.save.boat.hull <= 0) this.showToast(this.tr('The skiff is leaking and slow. Mend it on the beach.', 'Xuồng thủng rồi, chạy chậm hẳn. Về bãi biển vá lại đi.'), 'warn');
  }

  private pullOars() {
    const b = this.boat!;
    if (this.dashCooldown > 0) return;
    if (this.stamina < 16) {
      this.showToast(this.tr('Not enough stamina to row hard', 'Không đủ thể lực để chèo mạnh'), 'warn');
      return;
    }
    this.stamina -= 16;
    this.dashCooldown = 1.1;
    this.invulnTimer = Math.max(this.invulnTimer, 0.3);
    b.vx += Math.cos(b.dir) * 210;
    b.vy += Math.sin(b.dir) * 210;
    sfx.dash();
    this.splash(b.x - Math.cos(b.dir) * 44, b.y - Math.sin(b.dir) * 24, 12);
  }

  /** Too tired to swim on, far from land. */
  private rescue() {
    const b = this.boat;
    if (b && Math.hypot(b.x - this.px, b.y - this.py) < 900) {
      this.moorNear(this.px, this.py);
      this.board();
      this.doorFade = 0.8;
      this.stamina = 20;
      this.showToast(this.tr('You drag yourself back into the skiff', 'Bạn gắng bò lên lại được xuồng'), 'warn');
      return;
    }
    const fire = this.save.camps?.includes(SEA_FIRE.id) && Math.hypot(SEA_FIRE.x - this.px, SEA_FIRE.y - this.py) < Math.abs(this.px + 120);
    this.px = fire ? SEA_FIRE.x + 34 : -60;
    this.py = fire ? SEA_FIRE.y + 26 : 470;
    Object.assign(this, { swimming: false, washed: false, sunk: false });
    this.petX = this.px - 30;
    this.petY = this.py + 8;
    this.stamina = 40;
    this.leaveBoat();
    if (fire) this.moorNear(this.px, this.py);
    this.knockoutFade = 1;
    this.snapCamera();
    this.showToast(this.tr('The waves carried you ashore', 'Sóng đánh bạn dạt vào bờ'), 'warn');
    this.pushHud();
  }

  private updateSea(dt: number) {
    if (isAfloat(this.save) !== Boolean(this.boat)) {
      this.boat = isAfloat(this.save) ? makeBoat() : null;
      this.aboard = false;
    }
    const b = this.boat;
    // The swell out west throws back whatever is small
    const shove = this.aboard && b ? b.x : this.px;
    if (shove < SWELL_X && this.py >= 0) {
      const push = Math.min(420, (SWELL_X - shove) * 2 + 120);
      if (this.aboard && b) b.vx += push * 2.4 * dt;
      else this.px += push * dt;
      if (this.deepWarning <= 0) {
        this.deepWarning = 9;
        this.showToast(this.tr('The swell is as high as a house. The skiff is too small for it.', 'Sóng cao bằng cái nhà. Xuồng nhỏ vầy không qua nổi đâu.'), 'info');
      }
    }
    // Without wind the current out there carries everything home again
    const afloat = this.aboard || this.flight || (this.py >= 0 && this.getWater(this.px, this.py));
    if (shove < CALM_X && shove >= SWELL_X && this.py >= 0 && afloat && !hasWind(this.save)) {
      const push = Math.min(300, (CALM_X - shove) * 1.4 + 90);
      if (this.aboard && b) b.vx += push * 1.8 * dt;
      else this.px += push * dt;
      if (this.deepWarning <= 0) {
        this.deepWarning = 9;
        this.showToast(this.tr('No wind, and the current pushes back. Somebody up on the mountain is keeping it.', 'Lặng gió, dòng nước cứ đẩy về. Có kẻ trên núi đang giữ hết gió rồi.'), 'info');
      }
    }
    if (!b) return;
    if (this.aboard) {
      this.deepWarning = Math.max(0, this.deepWarning - dt);
      b.x = Math.max(SEA_MIN_X + 80, b.x);
      b.y = Math.max(SEA_TOP + 10, Math.min(SEA_BOTTOM - 10, b.y));
      // Slides along the planks of the jetty
      if (b.y > JETTY.y0 && b.y < JETTY.y1 + 18 && b.x > JETTY.x0 - 34 && b.x < JETTY.x1 + 34) {
        const side = Math.abs(b.x - (JETTY.x0 + JETTY.x1) / 2);
        if (b.y > JETTY.y1 - 14 && side < 30) b.y = JETTY.y1 + 18;
        else b.x = b.x < (JETTY.x0 + JETTY.x1) / 2 ? JETTY.x0 - 34 : JETTY.x1 + 34;
        b.vx *= 0.5;
        b.vy *= 0.5;
      }
      this.placeInBoat();
      return;
    }
    // Somebody brings it home when its owner is long gone
    if (Math.hypot(b.x - this.px, b.y - this.py) > 3000) this.leaveBoat();
    if (this.hailed > 0) {
      this.hailed += dt;
      const [dx, dy] = [this.px - b.x, this.py - b.y];
      const d = Math.hypot(dx, dy);
      if (d < 70 || !this.swimming) this.hailed = 0;
      // Caught on something on the way
      else if (this.hailed > 7) {
        this.moorNear(this.px, this.py);
        this.hailed = 0;
      }
      sail(b, d < 90 ? { x: 0, y: 0 } : { x: dx / d, y: dy / d }, 250, dt);
    } else if (Math.hypot(b.vx, b.vy) > 1) sail(b, { x: 0, y: 0 }, 0, dt);
  }

  private updateSeaSpawns(dt: number) {
    if (this.px > 900 || this.py < -200) {
      if (this.monsters.some((m) => m.seaSlot !== undefined)) this.monsters = this.monsters.filter((m) => m.seaSlot === undefined);
      return;
    }
    this.monsters = this.monsters.filter((m) => m.seaSlot === undefined || Math.hypot(m.x - this.px, m.y - this.py) < FORGET);
    SEA_SPAWNS.forEach((sp, i) => {
      if (this.seaRest[i] > 0) {
        this.seaRest[i] -= dt;
        return;
      }
      const d = Math.hypot(sp.x - this.px, sp.y - this.py);
      if (d > WAKE || d < 420 || (sp.night && !getDayPhase(this.save.timeOfDay).isNight) || this.monsters.some((m) => m.seaSlot === i)) return;
      const at = keepInSea(sp.species, sp.x, sp.y, MONSTER_META[sp.species].radius);
      const m = this.createMonster(sp.species, at.x, at.y, pickLevel(sp.level, this.save.level), { elite: Math.random() < 0.1 });
      m.seaSlot = i;
      m.weakElement = ({ crab: 'earth', jelly: 'fire', puffer: 'wind', shark: 'spirit' } as const)[sp.species];
      this.monsters.push(m);
    });
  }

  private isBySlip(): boolean {
    return this.isBy({ x: SLIP.x, y: SLIP.y + 8 });
  }

  private getPearl() {
    return PEARLS.find((p) => this.save.pearls?.[p.id] !== this.save.dayCount && Math.hypot(p.x - this.px, p.y - this.py) < 40) ?? null;
  }

  private getSeaHint(): string | null {
    if (this.aboard) return this.findLanding() ? this.tr('Step ashore', 'Lên bờ') : this.maySwim('sea') ? this.tr('Dive in', 'Nhảy xuống nước') : null;
    if (this.isByBoat()) return this.tr('Get into the skiff', 'Lên xuồng');
    if (this.isBySlip()) {
      const { boat } = this.save;
      if (!boat) return this.tr(`Build a skiff (${this.getCost()})`, `Đóng xuồng (${this.getCost()})`);
      if (boat.due !== undefined) return this.tr('The skiff is ready tomorrow morning', 'Sáng mai là đóng xong xuồng');
      if (boat.hull < HULL) return this.tr(`Mend the skiff (${REPAIR.qty} pine)`, `Vá xuồng (${REPAIR.qty} gỗ thông)`);
      return null;
    }
    if (this.getPearl()) return this.tr('Open the oyster', 'Cạy con hàu');
    if (this.swimming && this.boat && this.px < -330 && !this.hailed) return this.tr('Whistle for the skiff', 'Huýt sáo gọi xuồng');
    return null;
  }

  private getCost(): string {
    const { pine = 0, maple = 0 } = COST.wood;
    return this.tr(`${pine} pine, ${maple} maple, ${COST.wool} wool, ${COST.gold} gold`, `${pine} gỗ thông, ${maple} gỗ phong, ${COST.wool} len, ${COST.gold} vàng`);
  }

  /** Whatever E does at the slipway, on the reef and out in the water. */
  private useSea(): boolean {
    const { boat } = this.save;
    if (this.isBySlip()) {
      if (!boat) {
        if (!canAfford(this.save)) {
          this.showToast(this.tr(`A skiff takes ${this.getCost()}`, `Đóng xuồng cần ${this.getCost()}`), 'info');
        } else if (this.elapsed - this.askedBuild > 5) {
          this.askedBuild = this.elapsed;
          this.showToast(this.tr(`Hand over ${this.getCost()}? Press again.`, `Đưa ${this.getCost()} nhé? Bấm lần nữa.`), 'info');
        } else {
          this.save = orderBoat(this.save);
          sfx.levelUp();
          this.showToast(this.tr('The keel is laid. Come back tomorrow morning.', 'Dựng xong khung rồi. Sáng mai quay lại nhé.'), 'gold');
          this.callbacks.onSaveChange({ ...this.save });
          this.pushHud();
        }
        return true;
      }
      if (boat.due !== undefined) {
        this.showToast(this.tr('The skiff is ready tomorrow morning', 'Sáng mai là đóng xong xuồng'), 'info');
        return true;
      }
      if (boat.hull < HULL) {
        if (canRepair(this.save)) {
          this.save = repairBoat(this.save);
          sfx.catchSuccess();
          this.showToast(this.tr('The skiff is sound again', 'Xuồng lành lặn lại rồi'), 'good');
          this.callbacks.onSaveChange({ ...this.save });
          this.pushHud();
        } else this.showToast(this.tr(`Mending takes ${REPAIR.qty} pine`, `Vá xuồng cần ${REPAIR.qty} gỗ thông`), 'info');
        return true;
      }
    }
    const pearl = this.getPearl();
    if (pearl) {
      this.save.pearls = { ...this.save.pearls, [pearl.id]: this.save.dayCount };
      const gold = 45 + Math.floor(Math.random() * 40);
      this.save.gold += gold;
      this.gain('gold', gold, this.tr('gold', 'vàng'));
      sfx.treasure();
      this.splash(pearl.x, pearl.y, 6);
      this.showToast(this.tr(`A pearl, worth ${gold} gold!`, `Có ngọc trai, đáng giá ${gold} vàng!`), 'gold');
      this.callbacks.onSaveChange({ ...this.save });
      this.pushHud();
      return true;
    }
    if (this.swimming && this.boat && this.px < -330 && !this.hailed) {
      const b = this.boat;
      if (Math.hypot(b.x - this.px, b.y - this.py) > 620) {
        // Comes into sight from the side it lies on
        const a = Math.atan2(b.y - this.py, b.x - this.px);
        this.moorNear(this.px + Math.cos(a) * 480, this.py + Math.sin(a) * 300);
      }
      this.hailed = 0.01;
      sfx.emote();
      this.pushHud();
      return true;
    }
    return false;
  }

  /** At the foot of the tower, and nobody nearer to talk to. */
  private isTowerInHand(): boolean {
    const stage = getTowerStage(this.save);
    const away = Math.hypot(TOWER.x - this.px, TOWER.y + 14 - this.py);
    if (this.indoors || stage < 1 || isTowerLit(this.save) || away > 66) return false;
    return !this.npcsOutside.some((n) => Math.hypot(n.x - this.px, n.y - this.py) < away * 0.7);
  }

  private getTowerHint(): string {
    if (canLight(this.save)) return this.tr('Light the lantern', 'Thắp đèn');
    return BUILT[getTowerStage(this.save) + 1] ? this.tr('Lantern Tower', 'Tháp Đèn') : this.tr(`Wait for dusk, ${LIGHTING_HOUR}:00`, `Đợi trời tối, ${LIGHTING_HOUR}:00`);
  }

  private useTower() {
    if (canLight(this.save)) this.beginNight();
    else if (BUILT[getTowerStage(this.save) + 1]) this.callbacks.onOpenModal('tower', 'otto');
    else this.showToast(this.tr('The whole village comes at dusk. Wait until then.', 'Trời tối cả làng mới ra. Đợi chút nha.'), 'info');
  }

  private isPressInHand(): boolean {
    if (!this.save.press || this.indoors || !this.isBy(PRESS)) return false;
    const d = Math.hypot(PRESS.x - this.px, PRESS.y - this.py);
    return [this.getNearestNpc(), this.getRipePlant()].every((o) => !o || Math.hypot(o.x - this.px, o.y - this.py) >= d);
  }

  /** Finished bottles first; with none it opens. */
  private usePress() {
    const { press } = this.save;
    if (!press) return;
    if (press.ready > 0 && press.juice) {
      const [n, id] = [press.ready, press.juice];
      this.save = emptyPress(this.save);
      sfx.catchSuccess();
      this.gain(id, n);
      this.callbacks.onSaveChange({ ...this.save });
      this.pushHud();
      return;
    }
    this.callbacks.onSaveChange({ ...this.save });
    this.callbacks.onOpenModal('press');
  }

  public drinkJuice(id: JuiceId | 'honey') {
    if (id === 'honey') {
      this.eatHoney();
      return;
    }
    if (countJuice(this.save, id) <= 0) return;
    this.save = { ...this.save, juice: { ...this.save.juice, [id]: countJuice(this.save, id) - 1 } };
    this.stamina = getHeroMaxStamina(this.save);
    this.juiceTimer = JUICE_SECONDS;
    sfx.farmPop();
    this.showToast(this.tr('Refreshing! Stamina comes back faster.', 'Mát quá! Thể lực hồi nhanh hơn một lúc.'), 'good');
    for (let i = 0; i < 8; i += 1) this.spawnParticle(this.px + (i - 3.5) * 5, this.py - 18, (i - 3.5) * 12, -40 - Math.random() * 30, JUICES[id].color, 4, 0.5, 'circle', { gravity: 160 });
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  private eatHoney() {
    if (!this.save.honey) return;
    this.save = { ...this.save, honey: this.save.honey - 1 };
    this.stamina = getHeroMaxStamina(this.save);
    const most = this.getEffectiveMaxHp();
    this.save.hp = Math.min(most, Math.round(this.save.hp + most * HONEY_HEALS));
    sfx.farmPop();
    this.showToast(this.tr('Sweet! You feel better.', 'Ngọt lịm! Khỏe hẳn ra.'), 'good');
    for (let i = 0; i < 8; i += 1) this.spawnParticle(this.px + (i - 3.5) * 5, this.py - 18, (i - 3.5) * 12, -40 - Math.random() * 30, '#FFC93E', 4, 0.5, 'circle', { gravity: 160 });
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  /** What the hero is bent over right now: a shell, a hive, sand, the cairn. */
  private gather: Gather | null = null;
  private buzzIn = 0;

  private getFind(): GatherTarget | null {
    return this.indoors || this.isAloft() || this.swimming ? null : getGatherNear(this.save, this.px, this.py);
  }

  private getFindHint(what: GatherTarget): string {
    if (what.kind === 'shell') return this.tr(`Pick up the ${SHELLS[what.id].name[0].toLowerCase()}`, `Nhặt ${SHELLS[what.id].name[1].toLowerCase()}`);
    if (what.kind === 'buried') return this.tr('Dig in the sand', 'Đào chỗ cát này');
    if (what.kind === 'cairn') return this.tr('Leave a stone', 'Đặt một viên đá');
    const wait = getHoneyWait(this.save, what.id);
    if (wait <= 0) return this.tr('Take the honey', 'Lấy mật ong');
    return wait > 1 ? this.tr('Honey the day after tomorrow', 'Mốt mới có mật') : this.tr('Honey in a day', 'Chừng một ngày nữa có mật');
  }

  private startGather(what: GatherTarget) {
    if (what.kind === 'hive' && getHoneyWait(this.save, what.id) > 0) {
      this.showToast(this.tr('The bees are still filling it', 'Ong còn đang làm, chưa đầy đâu'), 'info');
      return;
    }
    this.dismount();
    this.gather = { what, t: 0, done: 0 };
  }

  private updateGather(dt: number) {
    if ((this.buzzIn -= dt) <= 0) {
      this.buzzIn = 1.6 + Math.random() * 2.2;
      const near = Math.min(...HIVES.map((h) => Math.hypot(h.x - this.px, h.y - this.py)));
      if (near < 190 && !this.indoors && this.areBeesOut()) sfx.buzz(1 - near / 190);
    }
    const g = this.gather;
    if (!g) return;
    const move = this.getMoveVector();
    if (move.x || move.y || this.blocking || this.dashTimer > 0 || this.swingTimer > 0 || this.indoors || this.isAloft() || this.swimming) {
      this.gather = null;
      return;
    }
    const { what } = g;
    const { all, at } = GATHER_STEPS[what.kind];
    g.t += dt;
    this.heroIdleTime = 0;
    this.pMoveAmp = Math.max(0, this.pMoveAmp - dt * 8);
    if (Math.abs(what.x - this.px) > 3) this.pFacing = what.x > this.px ? 0 : Math.PI;
    while (g.done < at.length && g.t >= at[g.done]) {
      g.done += 1;
      this.doGather(what, g.done, at.length);
    }
    if (g.t >= all) this.gather = null;
  }

  private areBeesOut(): boolean {
    return !this.isBedtime() && this.save.weather !== 'rain' && this.save.weather !== 'snow';
  }

  /** The moment the hand closes, the lid comes off, or a handful of sand flies. */
  private doGather(what: GatherTarget, nth: number, last: number) {
    const spray = (n: number, y: number, colors: string[], up: number) => {
      for (let i = 0; i < n; i += 1) this.spawnParticle(what.x + (Math.random() - 0.5) * 22, y, (Math.random() - 0.5) * 90, -up - Math.random() * up, colors[i % colors.length], 3 + (i % 2), 0.45, 'square', { gravity: 300 });
    };
    if (what.kind === 'hive') {
      if (nth === 2) {
        takeHoney(this.save, what.id);
        sfx.pickup();
        spray(7, what.y - 34, ['#FFC93E', '#F0A92A'], 24);
        this.gain('honey', 1);
        this.gainXp(4);
      } else {
        sfx.land();
        return;
      }
    } else if (what.kind === 'shell') {
      takeShell(this.save, what);
      sfx.pickup();
      spray(5, what.y + 3, ['#F6E3B4', '#DDBF85'], 26);
      const rare = what.id === 'shell_pearl';
      if (rare) sfx.catchSuccess();
      this.gain(what.id, 1, undefined, rare ? '#BFE6FF' : undefined);
      this.gainXp(rare ? 6 : 2);
    } else if (what.kind === 'cairn') {
      this.save.openings = [...(this.save.openings ?? []), 'cairn'];
      this.save.dust += CAIRN_DUST;
      this.stamina = getHeroMaxStamina(this.save);
      sfx.land();
      this.triggerShake(1, 0.08);
      this.tell(this.tr(`Your stone lies on top now. Somebody had tucked ${CAIRN_DUST} dust in between.`, `Viên đá của bạn nằm trên cùng rồi. Ai đó còn giấu ${CAIRN_DUST} bụi trong kẽ đá.`), 'gold');
    } else {
      sfx.sand();
      spray(11, what.y - 2, ['#F6E3B4', '#DDBF85', '#C9A668'], 52);
      if (nth < last) return;
      this.openWildChest(what);
      return;
    }
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  /** A pet within reach that has not been stroked today, while nothing is hunting them. */
  private getPetToStroke(): { pet: CaughtPet; x: number; y: number } | null {
    if (this.indoors || this.riding || this.heroIdleTime < 0.5 || this.getPrey(260).length) return null;
    const active = this.getActivePet();
    const beside = active && Math.hypot(this.petX - this.px, this.petY - this.py) < 70 ? { pet: active, x: this.petX, y: this.petY } : null;
    return [beside, this.farm.getNear(this.save, this.px, this.py)].find((s) => s && s.pet.strokedDay !== this.save.dayCount) ?? null;
  }

  /** Moves the guide on, if this is the step it is waiting for. */
  private finishStep(step: TutorialStep) {
    if (getTutorialStep(this.save.tutorial) !== step) return;
    this.save.tutorial = (this.save.tutorial ?? 0) + 1;
    const next = getTutorialStep(this.save.tutorial);
    if (next === 'catch' && this.save.heartOrbs < 3) this.save.heartOrbs = 3;
    if (next === 'catch' && (this.save.harvested.moon_berry ?? 0) < 2) this.save.harvested.moon_berry = 2;
    if (!next) {
      this.save.gold += 60;
      this.save.potions += 2;
      sfx.synergy();
      this.showToast(this.tr('Maple gives you 60 gold and 2 potions', 'Bà Maple tặng bạn 60 vàng và 2 bình máu'), 'gold');
    } else if (step !== 'catch') sfx.pickup();
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  public skipTutorial() {
    this.save.tutorial = TUTORIAL.length;
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  /** Where the current step happens; null when it can be done on the spot. */
  private getGuideTarget(): { x: number; y: number; top: number } | null {
    const step = getTutorialStep(this.save.tutorial);
    const nearest = <T extends { x: number; y: number }>(list: T[]): T | null =>
      list.reduce<T | null>((best, o) => (!best || Math.hypot(o.x - this.px, o.y - this.py) < Math.hypot(best.x - this.px, best.y - this.py) ? o : best), null);
    if (step === 'pick') {
      const bush = nearest(FRUIT_PLANTS.filter((p) => p.kind === 'bush' && isRipe(this.save, p)));
      return bush && { x: bush.x, y: bush.y, top: 48 };
    }
    if (step === 'sell' || step === 'elder') {
      const npc = this.npcs.find((n) => n.id === (step === 'sell' ? 'mina' : 'maple'));
      return npc ? { x: npc.x, y: npc.y, top: 62 } : null;
    }
    if (step === 'hunt' || step === 'catch') {
      // Out through the village gate first, then the closest one of a fitting level
      if (this.px < 660) return { x: 690, y: 372, top: 30 };
      const prey = this.monsters.filter((m) => !m.boss && this.isSameGround(m));
      const fair = prey.filter((m) => m.level <= this.save.level + 2);
      const slimes = step === 'catch' ? fair.filter((m) => m.species === 'slime') : [];
      const m = slimes.find((s) => s.tied) ?? nearest(slimes.length ? slimes : fair.length ? fair : prey);
      return m && { x: m.x, y: m.y, top: this.getMonsterHeight(m) + 22 };
    }
    return null;
  }

  private drawGuide(ctx: CanvasRenderingContext2D, isVisible: (x: number, y: number) => boolean) {
    const target = this.getGuideTarget();
    if (!target) return;
    const arrow = (x: number, y: number, angle: number) => {
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.rotate(angle);
      // Stepped edges, so it sits with the rest of the pixel art
      ctx.fillStyle = '#2A170C';
      for (let i = 0; i < 5; i += 1) ctx.fillRect(-7 + i * 3, -10 + i * 2, 5, 20 - i * 4);
      ctx.fillStyle = '#FFD166';
      for (let i = 0; i < 4; i += 1) ctx.fillRect(-5 + i * 3, -7 + i * 2, 3, 14 - i * 4);
      ctx.restore();
    };
    const away = Math.hypot(target.x - this.px, target.y - this.py);
    if (isVisible(target.x, target.y)) arrow(target.x, target.y - target.top - Math.abs(Math.sin(this.elapsed * 4)) * 6, Math.PI / 2);
    if (away > 150) {
      const angle = Math.atan2(target.y - this.py, target.x - this.px);
      const r = 50 + Math.sin(this.elapsed * 5) * 3;
      arrow(this.px + Math.cos(angle) * r, this.py - 8 + Math.sin(angle) * r, angle);
    }
  }

  private getRipePlant(): FruitPlant | null {
    let nearest: FruitPlant | null = null;
    let best = 52;
    for (const plant of FRUIT_PLANTS) {
      // Crowns are wide: a tree can be reached from a little further
      const d = Math.hypot(plant.x - this.px, plant.y - this.py) - (plant.kind === 'tree' ? 16 : 0);
      if (d < best && isRipe(this.save, plant)) {
        best = d;
        nearest = plant;
      }
    }
    return nearest;
  }

  /** A ripe plant right next to the hero, closer than anybody to talk to. */
  private getPlantInHand(): FruitPlant | null {
    const plant = this.getRipePlant();
    if (!plant) return null;
    const d = Math.hypot(plant.x - this.px, plant.y - this.py);
    const npc = this.getNearestNpc();
    if (npc && Math.hypot(npc.x - this.px, npc.y - this.py) < d) return null;
    return d < 48 ? plant : null;
  }

  private pick(plant: FruitPlant) {
    const fruit = FRUIT_META[plant.fruit];
    const count = pickFruit(this.save, plant);
    this.finishStep('pick');
    this.advanceQuest('pick_fruit');
    const top = plant.kind === 'tree' ? 78 : 26;
    if (plant.kind === 'tree') this.treeShake[plant.index] = 0.8;
    else this.bushSway[plant.index] = this.px < plant.x ? 0.3 : -0.3;
    for (let i = 0; i < count * 2; i += 1) {
      this.spawnParticle(plant.x + (Math.random() - 0.5) * 44, plant.y - top + Math.random() * 16, (Math.random() - 0.5) * 40, 20 + Math.random() * 30, i % 2 ? '#6DBB5A' : fruit.color, 5, 0.6);
    }
    sfx.pickup();
    this.gainXp(plant.kind === 'tree' ? 4 : 2);
    this.gain(plant.fruit, count);
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  /** The door the hero is standing at, unless they are closer to someone they could talk to. */
  private getDoorInHand(): Door | null {
    const door = getDoorAt(this.px, this.py);
    if (!door) return null;
    const away = Math.hypot(door.x - this.px, door.y + 16 - this.py);
    return this.npcsOutside.some((n) => Math.hypot(n.x - this.px, n.y - this.py) < away) ? null : door;
  }

  private getNearestNpc(): Villager | null {
    let nearest: Villager | null = null;
    let best = NPC_REACH;
    for (const npc of this.npcsOutside) {
      const distance = Math.hypot(npc.x - this.px, npc.y - this.py);
      if (distance >= NPC_REACH) continue;
      // A child running past should not get between the hero and a shopkeeper
      const d = npc.service ? distance - NPC_REACH : distance;
      if (d < best) {
        best = d;
        nearest = npc;
      }
    }
    return nearest;
  }

  private say(npc: Villager) {
    const news = getTowerTalk(this.save, npc.id);
    const lines = news.length && Math.random() < 0.5 ? news : npc.lines;
    const [en, vi] = lines[Math.floor(Math.random() * lines.length)];
    this.npcSpeech[npc.id] = { text: this.tr(en, vi), timer: 3.8 };
  }

  /** The main story waits until the first five minutes are over. */
  private getStoryNow() {
    return getTutorialStep(this.save.tutorial) ? null : getStoryStep(this.save);
  }

  private isStoryWith(npcId: string): boolean {
    const step = this.getStoryNow();
    return step?.kind === 'talk' && step.who === npcId;
  }

  private isByHearth(reach = 98): boolean {
    return !this.indoors && Math.hypot(this.px - HEARTH.x, (this.py - HEARTH.y) / 0.8) < reach;
  }

  /** Where the quest being followed leads. */
  public getGoal(): { x: number; y: number } | null {
    const place = this.goal;
    return place && 'who' in place ? this.npcs.find((n) => n.id === place.who) ?? null : place;
  }

  /** The answer given in the story window. */
  public answerStory() {
    const step = this.getStoryNow();
    if (step?.kind !== 'talk' && step?.kind !== 'hearth') return;
    const last = getHearthLevel(this.save);
    this.moveStory();
    if (getHearthLevel(this.save) > last) {
      sfx.levelUp();
      this.pushLight(HEARTH.x, HEARTH.y - 20, 320, '#FFB059', 1, 1.2);
      this.triggerShake(3, 0.3);
    }
    if (getHearthLevel(this.save) === 4) this.beginFeast();
  }

  private moveStory(word?: [string, string]) {
    const { save, ended, skipped } = advanceStory(this.save);
    this.save = save;
    if (ended !== null) {
      const { gold, dust, card } = getReward(ended);
      this.tell(this.tr(
        `Chapter ${ended + 1} done: ${CHAPTERS[ended].name[0]}. ${gold} gold, ${dust} dust and ${card === 'legend' ? 'a legendary' : 'an epic'} card`,
        `Xong chương ${ended + 1}: ${CHAPTERS[ended].name[1]}. Nhận ${gold} vàng, ${dust} bụi và 1 thẻ ${card === 'legend' ? 'huyền thoại' : 'sử thi'}`
      ), 'gold');
    } else if (skipped ?? word) this.tell(this.tr(...(skipped ?? word)!));
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  /** One more of what the story asks for. */
  private countForStory(kind: 'embers' | 'ice_fish') {
    const step = this.getStoryNow();
    if (step?.kind !== kind) return;
    const { count, step: at } = getStory(this.save);
    this.save.story = { step: at, count: count + 1 };
    if (count + 1 < step.need) {
      this.callbacks.onSaveChange({ ...this.save });
      return;
    }
    this.moveStory(kind === 'embers' ? ['That is enough coals. Bram is waiting.', 'Đủ than rồi. Bram đang đợi đó.'] : ['Its scales shine in a strange way. Show it to Iris.', 'Vảy con này sáng lạ lắm. Đem cho Iris xem.']);
  }

  /** The night the fire is woken: everybody stands round it until the last line is told. */
  private feast: { t: number; /** The other night: the tower is lit. */ tower?: true; before: Array<Pick<Villager, 'id' | 'x' | 'y' | 'asleep' | 'wayHome' | 'walking'>> } | null = null;

  private getNightLines() {
    return this.feast?.tower ? NIGHT : FEAST;
  }

  /** The night the tower is lit. Everybody comes down to the sea. */
  private beginNight() {
    const before = this.npcs.map(({ id, x, y, asleep, wayHome, walking, atWork }) => ({ id, x, y, asleep, wayHome, walking, atWork }));
    this.stopWork();
    this.dismount();
    this.save = lightTower(this.save);
    this.feast = { t: 0, tower: true, before };
    this.save.timeOfDay = Math.max(this.save.timeOfDay, 0.86);
    this.nightMiniBossSpawnedNight = this.save.dayCount;
    this.doorFade = 1;
    this.toast = null;
    this.news = [];
    this.npcSpeech = {};
    for (const npc of this.npcs) {
      const place = PLACES[npc.id];
      npc.atWork = false;
      npc.walking = false;
      npc.asleep = !place;
      if (!place) continue;
      [npc.x, npc.y] = place;
      npc.facingLeft = npc.x > TOWER.x;
    }
    [this.px, this.py] = [TORCH.x, TORCH.y];
    this.pFacing = 0;
    this.petX = this.px - 34;
    this.petY = this.py + 22;
    this.pMoveAmp = 0;
    this.snapCamera();
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  /** The lantern this very moment, 0 to 1. */
  private getFlame(): number {
    if (!isTowerLit(this.save)) return 0;
    if (this.feast?.tower) return Math.max(0, Math.min(1, (this.feast.t - FEAST_LINE) * 1.4));
    const { timeOfDay } = this.save;
    return timeOfDay > 0.72 || timeOfDay < 0.06 ? 1 : 0;
  }

  /** Seconds since the first light out at sea showed. */
  private getAnswered(): number {
    return this.feast?.tower ? this.feast.t - ANSWER_LINE * FEAST_LINE : 99;
  }

  /** The eye follows the lamp out over the sea, and comes back at the end. */
  private lookOut(dt: number) {
    const { t } = this.feast!;
    const viewW = this.wide / this.camZoom;
    const out = t > (ANSWER_LINE - 0.4) * FEAST_LINE && t < (NIGHT.length - 0.5) * FEAST_LINE;
    const want = Math.max(WORLD_MIN_X, (out ? -330 : this.px) - viewW / 2);
    this.camX += (want - this.camX) * Math.min(1, dt * 1.3);
  }

  private beginFeast() {
    this.dismount();
    this.feast = { t: 0, before: this.npcs.map(({ id, x, y, asleep, wayHome, walking }) => ({ id, x, y, asleep, wayHome, walking })) };
    this.save.timeOfDay = 0.86;
    // Not tonight
    this.nightMiniBossSpawnedNight = this.save.dayCount;
    this.doorFade = 1;
    this.toast = null;
    this.news = [];
    this.npcSpeech = {};
    const guests = this.npcs.filter((n) => !n.islander);
    const taken: Array<[number, number]> = [];
    const ground = this.getNpcGround();
    const full: Blocked = (cx, cy) => ground(cx, cy) || taken.some(([x, y]) => Math.abs(cx * 10 - x) < 24 && Math.abs(cy * 10 - y) < 16);
    guests.forEach((npc, i) => {
      // An open place at the front, where you stand
      const a = Math.PI * (0.72 + (i / (guests.length - 1)) * 1.56);
      npc.asleep = false;
      npc.walking = false;
      npc.facingLeft = Math.cos(a) > 0;
      npc.x = HEARTH.x + Math.cos(a) * (i % 2 ? 128 : 104);
      npc.y = HEARTH.y + 10 + Math.sin(a) * (i % 2 ? 82 : 62);
      [npc.x, npc.y] = findRoom(full, npc.x, npc.y);
      taken.push([npc.x, npc.y]);
    });
    this.px = HEARTH.x + 6;
    this.py = HEARTH.y + 84;
    this.pFacing = -Math.PI / 2;
    this.petX = this.px - 38;
    this.petY = this.py + 4;
    this.pMoveAmp = 0;
    this.snapCamera();
    this.pushHud();
  }

  private updateFeast(dt: number) {
    const feast = this.feast!;
    const line = Math.floor(feast.t / FEAST_LINE);
    feast.t += dt;
    this.doorFade = Math.max(0, this.doorFade - dt * 0.9);
    if (feast.tower) this.lookOut(dt);
    if (Math.floor(feast.t / FEAST_LINE) === line) return;
    if (feast.tower) {
      if (line === 0) {
        sfx.lampLit();
        this.triggerShake(2, 0.3);
      } else if (line + 1 === ANSWER_LINE) sfx.synergy();
    } else if (line === 0) {
      sfx.levelUp();
      this.triggerShake(6, 0.5);
      this.pushLight(HEARTH.x, HEARTH.y - 40, 620, '#FFB059', 1, 2.4);
    }
    if (line + 1 >= this.getNightLines().length) this.endFeast();
    this.pushHud();
  }

  private endFeast() {
    for (const was of this.feast!.before) Object.assign(this.npcs.find((n) => n.id === was.id)!, was);
    const { tower } = this.feast!;
    this.feast = null;
    this.settleNpcs();
    this.doorFade = 1;
    if (tower) {
      this.snapCamera();
      this.showToast(this.tr(`From everybody: ${THANKS.gold} gold, ${THANKS.dust} dust and an epic card`, `Cả làng góp tặng bạn ${THANKS.gold} vàng, ${THANKS.dust} bụi và 1 thẻ sử thi`), 'gold');
      this.tell(this.tr('The tower burns every night now. Fish come to the light, and the tide brings more shells.', 'Từ giờ đêm nào tháp cũng sáng. Cá bu lại gần cầu tàu, sáng ra vỏ sò dạt vào nhiều hơn.'));
      this.callbacks.onSaveChange({ ...this.save });
      return;
    }
    const { gold, dust } = getReward(3);
    this.showToast(this.tr(`Keeper of the Hearth. ${gold} gold, ${dust} dust and a legendary card`, `Bạn là Người Giữ Lửa. Nhận ${gold} vàng, ${dust} bụi và 1 thẻ huyền thoại`), 'gold');
    this.callbacks.onSaveChange({ ...this.save });
  }

  private getFlare(): number {
    if (!this.feast || this.feast.tower) return 0;
    const t = this.feast.t - FEAST_LINE;
    return t < 0 ? 0 : Math.min(1, t * 1.6) * (0.45 + 0.55 * Math.exp(-Math.max(0, t - 2.5) * 0.35));
  }

  private talkTo(npc: Villager) {
    if (note(this.save, `met_${npc.id}`)) this.callbacks.onSaveChange({ ...this.save });
    if (npc.id === 'mina') this.finishStep('sell');
    if (npc.id === 'maple') this.finishStep('elder');
    if (this.isStoryWith(npc.id)) {
      this.callbacks.onOpenModal('story', npc.id);
      return;
    }
    if (npc.id === 'bo' && this.boat && this.save.boat!.hull < HULL && canRepair(this.save)) {
      this.save = repairBoat(this.save);
      sfx.catchSuccess();
      this.npcSpeech[npc.id] = { text: this.tr('Three planks, and she is sound.', 'Ba tấm ván là lành lại ngay.'), timer: 4 };
      this.showToast(this.tr('The skiff is sound again', 'Xuồng lành lặn lại rồi'), 'good');
      this.callbacks.onSaveChange({ ...this.save });
      this.pushHud();
      return;
    }
    const taught = TEACHERS[npc.id];
    if (taught && !knows(this.save, taught) && (!hasOtherWork(taught) || isLessonDue(this.save, npc.id))) {
      this.callbacks.onOpenModal('lesson', npc.id);
      return;
    }
    if (getFavorTalk(this.save, npc.id)) {
      this.callbacks.onOpenModal('favor', npc.id);
      return;
    }
    if (isTowerDue(this.save, npc.id)) {
      this.callbacks.onOpenModal('tower', npc.id);
      return;
    }
    if (npc.service) {
      this.callbacks.onOpenModal(npc.service, npc.id);
      return;
    }
    this.say(npc);
    sfx.pickup();
  }

  private get npcsOutside(): Villager[] {
    return this.npcs.filter((npc) => !npc.asleep);
  }

  private isBedtime(): boolean {
    return this.save.timeOfDay >= 0.8 || this.save.timeOfDay < 0.08;
  }

  /** From their post to their front door. */
  private getWayHome(npc: Villager): Array<[number, number]> | null {
    const door = npc.tent ?? (npc.home && DOORS.find((d) => d.id === npc.home));
    return door ? [[npc.post.x, npc.post.y], ...(npc.homeVia ?? []), [door.x, door.y + 6]] : null;
  }

  private npcGround: NpcGround | null = null;
  /** The new one, while it is still being worked out. */
  private nextGround: NpcGround | null = null;

  /** Ways looked for this frame. When the whole village sets out at once, they take turns. */
  private searches = 0;

  private surveyGround(): NpcGround {
    const { yard, press, cottageLevel: cottage } = this.save;
    const blocked = rememberBlocked((x, y) => {
      if (VILLAGE_CLUTTER.some(([cx, cy, w, h]) => Math.abs(x - cx) < w + NPC_GIRTH && Math.abs(y - cy) < h + NPC_GIRTH)) return true;
      if (y >= 0 && x < getShorelineX(y) + NPC_GIRTH && getSeaDepth(x, y) > 0 && !isOnJetty(x, y)) return true;
      const free = this.resolveWorldCollisions(x, y, NPC_GIRTH, true, false, false, true);
      return Math.hypot(free.x - x, free.y - y) > 0.5;
    });
    return { yard, press, cottage, blocked, row: 0 };
  }

  /** Where the villagers cannot go. */
  private getNpcGround(): Blocked {
    return (this.npcGround ??= this.surveyGround()).blocked;
  }

  /** Looks the village over a little every frame, and again when the yard was changed, so nobody's first step costs a stutter. */
  private updateNpcGround() {
    this.searches = 0;
    this.getNpcGround();
    const fits = (g: NpcGround | null) => g && g.yard === this.save.yard && g.press === this.save.press && g.cottage === this.save.cottageLevel;
    if (fits(this.npcGround)) this.nextGround = null;
    else if (!fits(this.nextGround)) this.nextGround = this.surveyGround();
    const ground = this.nextGround ?? this.npcGround!;
    if (ground.row <= 185) {
      for (let x = -14; x <= 66; x += 1) ground.blocked(x, ground.row);
      ground.row += 1;
    } else if (this.nextGround) {
      this.npcGround = this.nextGround;
      this.nextGround = null;
    }
  }

  /** One step towards a spot, round whatever stands in between. Says whether they are there. */
  private walkNpc(npc: Villager, x: number, y: number, step: number, exact = false): boolean {
    const around = this.getNpcGround();
    let { path } = npc;
    if (!path || path.to[0] !== x || path.to[1] !== y || path.x !== npc.x || path.y !== npc.y || path.around !== around) {
      if (this.searches >= 2) {
        npc.walking = false;
        return false;
      }
      this.searches += 1;
      const goal = exact ? ([x, y] as [number, number]) : findRoom(around, x, y);
      path = { to: [x, y], corners: findWay(around, [npc.x, npc.y], goal) ?? [goal], x: npc.x, y: npc.y, around };
      npc.path = path;
    }
    npc.walking = true;
    while (path.corners.length) {
      const [dx, dy] = [path.corners[0][0] - npc.x, path.corners[0][1] - npc.y];
      const left = Math.hypot(dx, dy);
      if (Math.abs(dx) > 2) npc.facingLeft = dx < 0;
      if (left > step) {
        npc.x += (dx / left) * step;
        npc.y += (dy / left) * step;
        break;
      }
      step -= left;
      [npc.x, npc.y] = path.corners.shift()!;
    }
    [path.x, path.y] = [npc.x, npc.y];
    return !path.corners.length;
  }

  /** To the tower in the morning and back at midday. Says whether that is what they are doing. */
  private help(npc: Villager, dt: number): boolean {
    const crew = CREW[npc.id];
    if (!crew) return false;
    const on = isWorkTime(this.save);
    if (!on && !npc.job && !npc.atWork) return false;
    if (npc.asleep || npc.wayHome > 0) return false;
    if (npc.atWork && on) {
      if (crew.does === 'carry') {
        const h = getHaul(this.elapsed);
        Object.assign(npc, { x: h.x, y: h.y, walking: h.walking, facingLeft: h.left });
      } else if (isBlow(npc.id, this.elapsed - dt, this.elapsed)) {
        const near = 1 - Math.hypot(npc.x - this.px, npc.y - this.py) / 330;
        if (near > 0) {
          sfx.hammer(near);
          for (let i = 0; i < 3; i += 1) this.spawnParticle(npc.x + (crew.left ? -20 : 20), npc.y - 2, (Math.random() - 0.5) * 60, -30 - Math.random() * 40, i ? '#D9B27A' : '#A8713E', 3, 0.4, 'square', { gravity: 260 });
        }
      }
      return true;
    }
    npc.atWork = false;
    const { way } = crew;
    // Those who stroll about set out from wherever they are, straight to the first corner on the lane
    const next = on ? npc.job : npc.job - 1;
    if (on ? next >= way.length : next < 0) {
      npc.job = on ? way.length : 0;
      npc.atWork = on;
      npc.walking = false;
      npc.rest = 0;
      npc.stop = 0;
      if (on) npc.facingLeft = Boolean(crew.left);
      return on;
    }
    const [tx, ty] = way[next];
    if (this.walkNpc(npc, tx, ty, 58 * dt, next === 0 || next === way.length - 1)) npc.job = on ? next + 1 : next;
    return true;
  }

  /** Puts everybody where they belong at this hour, for when nobody was watching. */
  private settleNpcs() {
    const bedtime = this.isBedtime();
    const work = isWorkTime(this.save);
    for (const npc of this.npcs) {
      const crew = CREW[npc.id];
      if (crew && !work && npc.job) Object.assign(npc, { job: 0, atWork: false, walking: false, x: npc.post.x, y: npc.post.y, stop: 0, asleep: false, wayHome: 0 });
      if (crew && work && !npc.atWork) {
        const [x, y] = crew.way[crew.way.length - 1];
        Object.assign(npc, { job: crew.way.length, atWork: true, walking: false, x, y, asleep: false, wayHome: 0, facingLeft: Boolean(crew.left) });
      }
      if (npc.atWork) continue;
      const way = this.getWayHome(npc);
      if (npc.recluse || !way || (npc.asleep === bedtime && (bedtime || npc.wayHome === 0))) continue;
      npc.asleep = bedtime;
      npc.wayHome = bedtime ? way.length - 1 : 0;
      [npc.x, npc.y] = way[npc.wayHome];
      npc.walking = false;
      npc.stop = 0;
    }
  }

  /** Walks home at night and back in the morning. Returns whether that is what they are doing. */
  private commute(npc: Villager, dt: number): boolean {
    if (npc.recluse) return true;
    const way = this.getWayHome(npc);
    if (!way) return false;
    const bedtime = this.isBedtime();
    if (npc.asleep && bedtime) return true;
    if (!bedtime && !npc.asleep && npc.wayHome === 0) return false;
    npc.asleep = false;
    const next = bedtime ? Math.min(way.length - 1, npc.wayHome + 1) : Math.max(0, npc.wayHome - 1);
    const [tx, ty] = way[next];
    if (!this.walkNpc(npc, tx, ty, 46 * dt, next === 0 || next === way.length - 1)) return true;
    npc.wayHome = next;
    if (bedtime && next === way.length - 1) npc.asleep = true;
    if (!bedtime && next === 0) {
      npc.walking = false;
      npc.stop = 0;
    }
    return true;
  }

  /** Now and then something wanders out of the mist. */
  private strayIn = 9;

  private updateStrays(dt: number) {
    if (Math.hypot(this.px - GUARD_POST.x, this.py - GUARD_POST.y) > 900 || (this.strayIn -= dt) > 0) return;
    this.strayIn = 20 + Math.random() * 16;
    const near = this.monsters
      .filter((m) => m.variant === 'mist' && !m.boss && !m.tied && !m.flee && m.state === 'idle' && m.hp > 0)
      .sort((a, b) => Math.hypot(a.x - GUARD_POST.x, a.y - GUARD_POST.y) - Math.hypot(b.x - GUARD_POST.x, b.y - GUARD_POST.y));
    const pick = near[Math.floor(Math.random() * Math.min(3, near.length))];
    if (pick) pick.astray = true;
  }

  /** Runs to meet whatever comes near the post, and sends it home with the spear. Never kills. */
  private updateGuard(npc: Villager, g: Guard, dt: number) {
    if (Math.hypot(this.px - npc.post.x, this.py - npc.post.y) > 1500) return;
    npc.walking = false;
    g.rest = Math.max(0, g.rest - dt);
    const foes = this.monsters
      .filter((m) => m.hp > 0 && !m.boss && !m.tied && !m.flee && (m.astray || m.state !== 'idle') && Math.hypot(m.x - GUARD_POST.x, m.y - GUARD_POST.y) < GUARD_BEAT.watch)
      .sort((a, b) => Math.hypot(a.x - npc.x, a.y - npc.y) - Math.hypot(b.x - npc.x, b.y - npc.y));
    const foe = foes[0];
    const away = foe ? Math.hypot(foe.x - npc.x, foe.y - npc.y) : 0;
    if (g.thrust >= 0) {
      const before = g.thrust;
      g.thrust += dt;
      if (before < GUARD_BEAT.land && g.thrust >= GUARD_BEAT.land && foe && away < GUARD_BEAT.reach + 26) {
        const a = Math.atan2(foe.y - npc.y, foe.x - npc.x);
        // Leaves plenty for the hero, and a push from a guard never counts as a slam
        foe.hp = Math.max(Math.min(foe.hp, Math.ceil(foe.maxHp * 0.4)), Math.round(foe.hp - foe.maxHp * 0.12));
        foe.hitFlash = 0.16;
        foe.wallSlamCd = 1;
        foe.bowlingCd = 1;
        foe.vx = Math.cos(a) * 330;
        foe.vy = Math.sin(a) * 330;
        foe.state = 'stunned';
        foe.stateTimer = 0.4;
        foe.jump = null;
        foe.rush = 0;
        foe.astray = false;
        foe.flee = 7;
        if (Math.hypot(this.px - npc.x, this.py - npc.y) < 520) sfx.hit(false);
        for (let i = 0; i < 7; i += 1) this.spawnParticle(foe.x, foe.y - 10, Math.cos(a) * 90 + (Math.random() - 0.5) * 90, Math.sin(a) * 90 - 20 - Math.random() * 50, i % 2 ? '#FFF6E0' : '#C6D0D6', 3.5, 0.3, 'circle');
        if (Math.random() < 0.5) this.npcSpeech[npc.id] = { text: npc.id === 'doran' ? this.tr('Back in there!', 'Về rừng đi!') : this.tr('Not this way.', 'Lối này không được qua.'), timer: 2 };
      }
      if (g.thrust >= GUARD_BEAT.thrust) {
        g.thrust = -1;
        g.rest = GUARD_BEAT.rest;
      }
      return;
    }
    const [tx, ty] = foe ? [foe.x, foe.y] : [npc.post.x, npc.post.y];
    const left = Math.hypot(tx - npc.x, ty - npc.y);
    if (Math.abs(tx - npc.x) > 3) npc.facingLeft = tx < npc.x;
    if (foe && away < GUARD_BEAT.reach) {
      if (g.rest > 0) return;
      g.thrust = 0;
      g.aim = Math.atan2(foe.y - npc.y, Math.abs(foe.x - npc.x));
      return;
    }
    if (!foe && left < 5) return;
    const step = Math.min(left, (foe ? npc.speed ?? 150 : 64) * dt);
    const free = this.resolveWorldCollisions(npc.x + ((tx - npc.x) / left) * step, npc.y + ((ty - npc.y) / left) * step, 11, true);
    Object.assign(npc, free, { walking: true });
    g.runs = Boolean(foe);
  }

  private updateNpcs(dt: number) {
    this.updateStrays(dt);
    this.updateNpcGround();
    for (const npc of this.npcs) {
      if (npc.guard) {
        this.updateGuard(npc, GUARDS[npc.id], dt);
        continue;
      }
      if (this.help(npc, dt) || this.commute(npc, dt) || !npc.route) continue;
      const nearHero = Math.hypot(npc.x - this.px, npc.y - this.py) < 58;
      npc.walking = false;
      if (nearHero) continue;
      if (npc.rest > 0) {
        npc.rest -= dt;
        continue;
      }
      const [tx, ty] = npc.route[npc.stop];
      if (this.walkNpc(npc, tx, ty, (npc.speed ?? 30) * dt)) {
        npc.stop = (npc.stop + 1) % npc.route.length;
        // Mostly keep going, sometimes stop to look around
        npc.rest = Math.random() < 0.4 ? 1.5 + Math.random() * 3 : 0;
        npc.walking = npc.rest <= 0;
      }
    }
  }

  public sleepUntilMorning() {
    if (getHour(this.save.timeOfDay) < BEDTIME) {
      this.showToast(this.tr(`Not sleepy yet. Bed is from ${BEDTIME}:00.`, `Chưa buồn ngủ. Từ ${BEDTIME}:00 mới ngủ được.`), 'info');
      return;
    }
    if (this.indoors?.door.id !== 'home') this.enterHouse(DOORS[0]);
    this.sleepFade = 1.0;
    this.heroEmote = { glyph: 'Zzz', color: '#D8E6FF', life: 1.8, maxLife: 1.8 };
    sfx.sleepChime();
    this.advanceToNextDay(true);
  }

  public claimQuest(questId: string) {
    const q = this.save.dailyQuests.find((entry) => entry.id === questId);
    if (!q || q.claimed || q.progress < q.target) return;
    q.claimed = true;
    this.save.gold += q.rewardGold;
    this.save.dust += q.rewardDust;
    this.save.heartOrbs += q.rewardOrbs;
    sfx.upgrade();
    this.showToast(this.tr(`+${q.rewardGold} gold, +${q.rewardDust} dust, +${q.rewardOrbs} Hemp Rope`, `+${q.rewardGold} vàng, +${q.rewardDust} bụi, +${q.rewardOrbs} Dây Gai`), 'gold');
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  /** Practice at a trade. A new level is told, and a knack waiting to be picked. */
  private learn(trade: TradeId, xp: number) {
    const level = practise(this.save, trade, xp);
    if (level === null) return;
    sfx.synergy();
    const [en, vi] = TRADES[trade].name;
    const pick = level === 5 || level === 10;
    this.tell(this.tr(
      `${en} level ${level}${pick ? '. Pick a knack in the Hero window.' : ''}`,
      `${vi} lên cấp ${level}${pick ? '. Vào bảng Nhân vật chọn tài lẻ nhé.' : ''}`
    ));
    this.giveClothes();
  }

  /** Clothes that come with a trade. Saves from before there were any get theirs when they are opened. */
  private giveClothes() {
    const due = getClothesDue(this.save);
    if (!due.length) return;
    this.save.clothes = [...(this.save.clothes ?? []), ...due];
    const list = (i: 0 | 1) => due.map((id) => CLOTHES[id].name[i].toLowerCase()).join(', ');
    this.tell(this.tr(`New to wear: ${list(0)}. Open the Hero window.`, `Có đồ mới: ${list(1)}. Mở bảng Nhân vật để mặc.`));
  }

  private dig: Dig | null = null;
  /** Blows each rock can still take; a rock left half done stays so for the day. */
  private rockHp = new Map<string, number>();
  private rockShake: { id: string; left: number } | null = null;
  private flyingOre: FlyingOre[] = [];

  private getBlows(rock: OreRock): number {
    return ORES[rock.ore].blows - (hasKnack(this.save, 'mine', 'five', 0) ? 1 : 0);
  }

  private getRockNear(): OreRock | null {
    if (this.indoors) return null;
    let near: OreRock | null = null;
    let best = 62;
    for (const rock of ORE_ROCKS) {
      const d = Math.hypot(rock.x - this.px, rock.y - this.py);
      if (d < best && !isMined(this.save, rock.id)) [near, best] = [rock, d];
    }
    return near;
  }

  private startDig(rock: OreRock) {
    const { level, name } = ORES[rock.ore];
    if (getTradeLevel(this.save, 'mine') < level) {
      this.showToast(this.tr(`${name[0]} needs Mining level ${level}`, `${name[1]} cần Khai mỏ cấp ${level}`), 'warn');
      return;
    }
    this.dismount();
    const side = this.px <= rock.x ? 1 : -1;
    this.dig = { rock, side, walk: 0, t: -1, struck: false, hp: Math.min(this.getBlows(rock), this.rockHp.get(rock.id) ?? 99) };
  }

  private updateDig(dt: number) {
    if (this.rockShake && (this.rockShake.left -= dt * 3.4) <= 0) this.rockShake = null;
    if (this.flyingOre.length) {
      this.flyingOre = this.flyingOre.filter((o) => {
        // Left behind by a trip across the map: it is in the bag already
        if (Math.hypot(o.x - this.px, o.y - this.py) > 400) return false;
        if (!moveOre(o, dt)) return true;
        sfx.pickup();
        return false;
      });
    }
    const dig = this.dig;
    if (!dig) return;
    const move = this.getMoveVector();
    if (move.x || move.y || this.blocking || this.dashTimer > 0 || this.swingTimer > 0 || this.indoors || this.plunge > 0
      || Math.hypot(dig.rock.x - this.px, dig.rock.y - this.py) > 90) {
      this.dig = null;
      return;
    }
    this.heroIdleTime = 0;
    if (dig.t < 0) {
      // Step up to its side, at a walk
      const dx = dig.rock.x - dig.side * STAND - this.px;
      const dy = dig.rock.y + 9 - this.py;
      const far = Math.hypot(dx, dy);
      dig.walk += dt;
      if (far > 2 && dig.walk < 0.9) {
        const step = Math.min(far, 150 * dt);
        this.px += (dx / far) * step;
        this.py += (dy / far) * step;
        this.pFacing = Math.atan2(dy, dx);
        this.pBob += dt * 12;
        this.pMoveAmp = Math.min(1, this.pMoveAmp + dt * 17);
        return;
      }
      dig.t = 0;
    }
    this.pMoveAmp = Math.max(0, this.pMoveAmp - dt * 8);
    this.pFacing = dig.side > 0 ? 0 : Math.PI;
    dig.t += dt;
    if (!dig.struck && dig.t >= IMPACT) {
      dig.struck = true;
      this.strikeRock(dig);
    }
    if (dig.t < BLOW) return;
    if (dig.hp <= 0) this.dig = null;
    else Object.assign(dig, { t: 0, struck: false });
  }

  /** The pick meets the rock. */
  private strikeRock(dig: Dig) {
    const { rock, side } = dig;
    const { color, xp } = ORES[rock.ore];
    dig.hp -= 1;
    this.rockHp.set(rock.id, dig.hp);
    this.rockShake = { id: rock.id, left: 1 };
    const last = dig.hp <= 0;
    sfx.pick();
    this.triggerShake(last ? 3 : 1.4, last ? 0.2 : 0.1);
    // Chips fly back off the face that was hit
    const hitX = rock.x - side * 13;
    for (let i = 0; i < (last ? 20 : 9); i += 1) {
      const spread = last ? (Math.random() - 0.5) * 170 : -side * (30 + Math.random() * 90);
      this.spawnParticle(hitX + (last ? (Math.random() - 0.5) * 34 : 0), rock.y - 12, spread, -50 - Math.random() * 110, i % 3 ? '#8E8487' : color, 3 + (i % 3), 0.5);
    }
    this.spawnParticle(hitX, rock.y - 14, -side * 40, -60, '#FFF3CC', 5, 0.18, 'star', { glow: true });
    if (!last) return;
    sfx.crack();
    this.rockHp.delete(rock.id);
    const level = getTradeLevel(this.save, 'mine');
    const count = 1 + (Math.random() < (level - 1) * 0.04 ? 1 : 0) + (hasKnack(this.save, 'mine', 'ten', 0) ? 1 : 0);
    const again = hasKnack(this.save, 'mine', 'ten', 1) && Math.random() < 1 / 3;
    if (!again) {
      // Older days are of no use any more
      const today = Object.entries(this.save.mined ?? {}).filter(([, day]) => day === this.save.dayCount);
      this.save.mined = { ...Object.fromEntries(today), [rock.id]: this.save.dayCount };
    }
    this.save.ores = { copper: 0, iron: 0, crystal: 0, ...this.save.ores, [rock.ore]: (this.save.ores?.[rock.ore] ?? 0) + count };
    if (hasKnack(this.save, 'mine', 'five', 1)) this.save.dust += 8;
    for (let i = 0; i < count; i += 1) this.flyingOre.push({ ore: rock.ore, x: rock.x, y: rock.y - 6, vx: -side * (14 + i * 17), wait: 0.12 + i * 0.12, t: 0 });
    this.gain(rock.ore, count, this.tr(...ORES[rock.ore].name));
    this.gainXp(6);
    this.learn('mine', xp);
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  private stopWork() {
    this.sit = null;
    this.dig = null;
    this.chop = null;
    this.planting = null;
    this.gather = null;
    this.placing = null;
  }

  /** What the hero is about to set down. */
  private placing: YardId | null = null;

  public startPlacing(id: YardId) {
    if (this.indoors || this.flight || this.swimming || countYard(this.save, id) < 1) {
      this.showToast(this.tr('Step outside first', 'Ra ngoài đất trống đã nhé'), 'warn');
      return;
    }
    this.dismount();
    this.stopWork();
    this.placing = id;
    this.pushHud();
  }

  public stopPlacing() {
    this.placing = null;
    this.pushHud();
  }

  private getGhost(): YardPiece | null {
    return this.placing && snapPiece(this.placing, this.px, this.py, this.pFacing);
  }

  /** Why it cannot stand there, or null when it can. */
  private whyNotThere(piece: YardPiece): [string, string] | null {
    const { x, y } = piece;
    const zone = this.getZone(piece);
    if (zone === 'town' || zone === 'lakeside' || (zone === 'farm' && Math.abs(x - 372) < 40)) return ['This ground belongs to the whole village', 'Chỗ này là đất chung của làng'];
    if (zone === 'cavern' || zone === 'frost_cavern' || zone === 'peak' || getCave(x, y)) return ['The ground here is too hard', 'Đất ở đây cứng quá, không cắm được'];
    if ((this.save.yard?.length ?? 0) >= YARD_ROOM) return [`That is ${YARD_ROOM} things already. Pick some up first.`, `Bạn đặt tới ${YARD_ROOM} món rồi. Cất bớt đã nhé.`];
    if (this.getWater(x, y) || !this.canStandAt(x, y) || isTaken(this.save, piece) || getDoorAt(x, y)
      || CAMPS.some((c) => Math.hypot(c.x - x, c.y - y) < 70) || ORE_ROCKS.some((r) => Math.hypot(r.x - x, r.y - y) < 44)) return ['There is no room here', 'Chỗ này vướng rồi'];
    return null;
  }

  private putDown() {
    const piece = this.getGhost();
    if (!piece) return;
    const why = this.whyNotThere(piece);
    if (why) {
      this.showToast(this.tr(...why), 'warn');
      return;
    }
    this.save.yard = [...(this.save.yard ?? []), piece];
    this.save.yardStock = addYard(this.save, piece.id, -1);
    if (!countYard(this.save, piece.id)) this.placing = null;
    sfx.chop();
    for (let i = 0; i < 8; i += 1) this.spawnParticle(piece.x + (i - 3.5) * 6, piece.y + 8, (i - 3.5) * 18, -16 - Math.random() * 20, i % 2 ? '#D4C7B2' : '#A98B66', 4, 0.35, 'circle', { drag: 0.9 });
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  private getPieceNear(): YardPiece | null {
    if (this.indoors || this.isAloft() || this.swimming) return null;
    let near: YardPiece | null = null;
    let best = 40;
    for (const piece of this.save.yard ?? []) {
      // The one the hero looks at, when several are in reach
      const d = Math.hypot(piece.x - this.px - Math.cos(this.pFacing) * 14, piece.y - this.py - 8 - Math.sin(this.pFacing) * 14);
      if (d < best) [near, best] = [piece, d];
    }
    return near;
  }

  private pickUpPiece(piece: YardPiece) {
    this.save.yard = (this.save.yard ?? []).filter((p) => p !== piece);
    this.save.yardStock = addYard(this.save, piece.id, 1);
    sfx.pickup();
    this.showToast(this.tr(`Back in the bag: ${YARD[piece.id].name[0].toLowerCase()}`, `Đã cất ${YARD[piece.id].one[1]} vào túi`));
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  private chop: Chop | null = null;
  private planting: { tree: WoodTree; t: number } | null = null;
  /** What each tree of TREES looks like now, and how much it still bounces after a change. */
  private treeStage: TreeStage[] = TREES.map(() => 0);
  private treePop: number[] = TREES.map(() => 0);
  /** Blows each tree can still take. */
  private treeHp = new Map<string, number>();
  private falling: Falling[] = [];
  private flyingWood: FlyingWood[] = [];
  private treeCheck = 0;

  private getChops(tree: WoodTree): number {
    return WOODS[tree.wood].blows - (hasKnack(this.save, 'wood', 'five', 0) ? 1 : 0);
  }

  /** A tree to cut, or a stump there is a seed for. */
  private getWoodNear(): WoodTree | null {
    // By the water the rod goes first; the tree has another side
    if (this.indoors || this.isAloft() || this.swimming || this.canFish()) return null;
    let near: WoodTree | null = null;
    // Something the hero set down goes before a tree further off
    const piece = this.getPieceNear();
    let best = piece ? Math.min(62, Math.hypot(piece.x - this.px, piece.y - this.py)) : 62;
    for (const tree of WOOD_TREES.values()) {
      const d = Math.hypot(tree.x - this.px, tree.y + 4 - this.py);
      if (d >= best || this.falling.some((f) => f.tree === tree)) continue;
      const stage = this.treeStage[tree.index];
      if (stage === 0 || (stage === 1 && !this.save.felled?.[tree.id]?.planted && countSeeds(this.save, tree.wood) > 0)) [near, best] = [tree, d];
    }
    return near;
  }

  private getWoodHint(tree: WoodTree): string {
    const { tree: name, level } = WOODS[tree.wood];
    if (this.treeStage[tree.index] === 1) return this.tr(`Plant a ${name[0].toLowerCase()} again`, `Trồng lại ${name[1].toLowerCase()}`);
    if (this.save.axe && getTradeLevel(this.save, 'wood') < level) return this.tr(`${name[0]}, needs Woodcutting ${level}`, `${name[1]}, cần Đốn củi cấp ${level}`);
    return this.tr(`Cut the ${name[0].toLowerCase()}`, `Chặt ${name[1].toLowerCase()}`);
  }

  private startChop(tree: WoodTree) {
    const { level, tree: name } = WOODS[tree.wood];
    if (!this.save.axe) {
      this.showToast(this.tr('You need an axe. Otto the carpenter lends his.', 'Cần có rìu. Thợ mộc Otto ở Xóm Hồ cho mượn đó.'), 'warn');
      return;
    }
    if (getTradeLevel(this.save, 'wood') < level) {
      this.showToast(this.tr(`${name[0]} needs Woodcutting level ${level}`, `${name[1]} cần Đốn củi cấp ${level}`), 'warn');
      return;
    }
    this.dismount();
    this.chop = { tree, side: this.px <= tree.x ? 1 : -1, walk: 0, t: -1, struck: false, helped: false, hp: Math.min(this.getChops(tree), this.treeHp.get(tree.id) ?? 99) };
  }

  /** Lets the trees look their age. Nothing solid grows into the hero. */
  private checkTrees(first = false) {
    for (const tree of WOOD_TREES.values()) {
      const stage = getTreeStage(this.save, tree);
      const was = this.treeStage[tree.index];
      if (stage === was) continue;
      if (!first && (stage === 0 || stage === 3) && Math.hypot(tree.x - this.px, tree.y - this.py) < 46) continue;
      this.treeStage[tree.index] = stage;
      if (!first) this.treePop[tree.index] = 1;
      if (stage === 0) tidyTrees(this.save, tree);
    }
  }

  private updateWood(dt: number) {
    if ((this.treeCheck -= dt) <= 0) {
      this.treeCheck = 0.4;
      this.checkTrees();
    }
    for (const { index } of WOOD_TREES.values()) if (this.treePop[index] > 0) this.treePop[index] = Math.max(0, this.treePop[index] - dt * 1.8);
    for (const f of this.falling) {
      f.t += dt;
      if (f.landed || f.t < DOWN_AT) continue;
      f.landed = true;
      this.landTree(f);
    }
    if (this.falling.length) this.falling = this.falling.filter((f) => f.t < FALL_TIME);
    if (this.flyingWood.length) {
      this.flyingWood = this.flyingWood.filter((o) => {
        if (Math.hypot(o.x - this.px, o.y - this.py) > 460) return false;
        if (!moveWood(o, dt)) return true;
        sfx.pickup();
        this.gain(`${o.seed ? 'cone' : 'wood'}_${o.kind}`, 1);
        return false;
      });
    }
    this.updatePlanting(dt);
    this.updateGather(dt);
    const { chop } = this;
    if (!chop) return;
    const move = this.getMoveVector();
    if (move.x || move.y || this.blocking || this.dashTimer > 0 || this.swingTimer > 0 || this.indoors || this.plunge > 0 || this.isAloft()
      || Math.hypot(chop.tree.x - this.px, chop.tree.y - this.py) > 90) {
      this.chop = null;
      return;
    }
    this.heroIdleTime = 0;
    if (chop.t < 0) {
      const dx = chop.tree.x - chop.side * CHOP_STAND - this.px;
      const dy = chop.tree.y + 9 - this.py;
      const far = Math.hypot(dx, dy);
      chop.walk += dt;
      if (far > 2 && chop.walk < 0.9) {
        const step = Math.min(far, 150 * dt);
        this.px += (dx / far) * step;
        this.py += (dy / far) * step;
        this.pFacing = Math.atan2(dy, dx);
        this.pBob += dt * 12;
        this.pMoveAmp = Math.min(1, this.pMoveAmp + dt * 17);
        return;
      }
      chop.t = 0;
    }
    this.pMoveAmp = Math.max(0, this.pMoveAmp - dt * 8);
    this.pFacing = chop.side > 0 ? 0 : Math.PI;
    chop.t += dt;
    if (!chop.struck && chop.t >= BITE) {
      chop.struck = true;
      this.strikeTree(chop);
    }
    if (!chop.helped && chop.t >= PUNCH) {
      chop.helped = true;
      this.punchTree(chop);
    }
    if (chop.t < CHOP) return;
    if (chop.hp <= 0) this.chop = null;
    else Object.assign(chop, { t: 0, struck: false, helped: false });
  }

  /** Where a golem walking along stands to help: across the trunk, until the tree is about to come down that way. */
  private getPunchSpot(): { x: number; y: number } | null {
    const { chop } = this;
    if (!chop || chop.hp <= 0 || this.riding || this.getActivePet()?.species !== 'golem') return null;
    return { x: chop.tree.x + chop.side * 38, y: chop.tree.y + 14 };
  }

  /** The last blow is always the hero's. */
  private punchTree(chop: Chop) {
    const spot = this.getPunchSpot();
    if (!spot || chop.hp < 2 || Math.hypot(spot.x - this.petX, spot.y - this.petY) > 20) return;
    const { tree, side } = chop;
    chop.hp -= 1;
    this.treeHp.set(tree.id, chop.hp);
    this.petActedAt = this.elapsed;
    this.treeShake[tree.index] = 0.7;
    sfx.land();
    for (let i = 0; i < 6; i += 1) this.spawnParticle(tree.x + side * 10, tree.y - 4, side * (20 + Math.random() * 60), -30 - Math.random() * 60, i % 2 ? '#E9C58A' : '#8A5A34', 4, 0.45, 'square', { gravity: 320 });
  }

  /** The axe bites. */
  private strikeTree(chop: Chop) {
    const { tree, side } = chop;
    const { leaf } = WOODS[tree.wood];
    chop.hp -= 1;
    this.treeHp.set(tree.id, chop.hp);
    this.treeShake[tree.index] = 0.55;
    sfx.chop();
    this.triggerShake(1.6, 0.09);
    const hitX = tree.x - side * 9;
    for (let i = 0; i < 8; i += 1) this.spawnParticle(hitX, tree.y - 4, -side * (30 + Math.random() * 90), -40 - Math.random() * 90, i % 3 ? '#E9C58A' : '#8A5A34', 3 + (i % 3), 0.5, 'square', { gravity: 320 });
    for (let i = 0; i < 5; i += 1) this.spawnParticle(tree.x + (Math.random() - 0.5) * 70, tree.y - 66 - Math.random() * 40, (Math.random() - 0.5) * 30, 20 + Math.random() * 26, leaf, 4, 1.1);
    if (chop.hp > 0) return;
    this.treeHp.delete(tree.id);
    fell(this.save, tree);
    this.treeStage[tree.index] = 1;
    this.falling.push({ tree, dir: side, t: 0, landed: false });
    sfx.treeCreak();
    const level = getTradeLevel(this.save, 'wood');
    // A goat walking along takes one more on its back
    const goat = !this.riding && this.getActivePet()?.species === 'goat' ? 1 : 0;
    const count = 3 + goat + (Math.random() < (level - 1) * 0.05 ? 1 : 0) + (hasKnack(this.save, 'wood', 'ten', 0) ? 1 : 0);
    const seeds = 1 + (Math.random() < 0.4 ? 1 : 0);
    this.save.wood = { ...readWoods(this.save.wood), [tree.wood]: (this.save.wood?.[tree.wood] ?? 0) + count };
    this.save.treeSeeds = { ...readWoods(this.save.treeSeeds), [tree.wood]: countSeeds(this.save, tree.wood) + seeds };
    // They come out of the crown once it is down
    const wait = DOWN_AT + 0.25;
    for (let i = 0; i < count + seeds; i += 1) {
      const seed = i >= count;
      this.flyingWood.push({ kind: tree.wood, seed, goat: goat > 0 && i === 0, x: tree.x + side * (34 + i * 20), y: tree.y + 4, vx: (Math.random() - 0.5) * 16, wait: 0.15 + i * 0.09, t: -wait });
    }
    if (hasKnack(this.save, 'wood', 'five', 1) && Math.random() < 1 / 3) {
      this.save = { ...this.save, ...addRopes(this.save, 'heart', 1) };
      this.tell(this.tr('The bark gave a Hemp Rope', 'Tước vỏ cây được 1 Dây Gai'));
    }
    this.gainXp(6);
    this.learn('wood', WOODS[tree.wood].xp);
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  /** The crown hits the ground, and whoever stands under it. */
  private landTree(f: Falling) {
    const { tree, dir } = f;
    const long = treeHeight(TREES[tree.index].kind) * 0.95;
    sfx.treeFall();
    this.triggerShake(5, 0.28);
    for (let i = 0; i < 26; i += 1) {
      const at = Math.random();
      this.spawnParticle(tree.x + dir * at * long, tree.y + 6 + (Math.random() - 0.5) * 22, (Math.random() - 0.5) * 90, -30 - Math.random() * 90, i % 3 ? WOODS[tree.wood].leaf : '#D9C6A0', 4 + (i % 3), 0.75, i % 3 ? 'square' : 'circle', { gravity: 120, drag: 0.94 });
    }
    for (const m of [...this.monsters]) {
      const along = (m.x - tree.x) * dir;
      if (along < 8 || along > long + m.radius || Math.abs(m.y - tree.y - 6) > 26 + m.radius) continue;
      this.applyHitToMonster(m, 30 + this.save.level * 8, 0, 0, 0, m.y < tree.y + 6 ? -Math.PI / 2 : Math.PI / 2, 150, 'stun');
    }
    const { wood } = WOODS[tree.wood];
    this.spawnText(tree.x + dir * long * 0.5, tree.y - 34, this.tr(...wood), '#FFE3A8', true);
  }

  /** Down on one knee, the seed goes in, up again. */
  private updatePlanting(dt: number) {
    const p = this.planting;
    if (!p) return;
    const move = this.getMoveVector();
    if (move.x || move.y || this.blocking || this.dashTimer > 0 || this.swingTimer > 0 || this.indoors || this.isAloft()) {
      this.planting = null;
      return;
    }
    const before = p.t;
    p.t += dt;
    this.heroIdleTime = 0;
    this.pMoveAmp = 0;
    this.pFacing = p.tree.x >= this.px ? 0 : Math.PI;
    if (before < 0.42 && p.t >= 0.42 && plantTree(this.save, p.tree, hasKnack(this.save, 'wood', 'ten', 1) ? 2 : GROW_DAYS)) {
      this.treeStage[p.tree.index] = 2;
      this.treePop[p.tree.index] = 1;
      sfx.farmPop();
      for (let i = 0; i < 9; i += 1) this.spawnParticle(p.tree.x + (i - 4) * 4, p.tree.y + 8, (i - 4) * 16, -40 - Math.random() * 40, i % 2 ? '#7A5230' : '#9CCB5E', 4, 0.45, 'square', { gravity: 260 });
      this.learn('wood', 4);
      this.callbacks.onSaveChange({ ...this.save });
      this.pushHud();
    }
    if (p.t >= 0.72) this.planting = null;
  }

  /** Things friends asked for that have just come true. */
  private noteForFriends(happened: Parameters<typeof countFavor>[1]) {
    const { save, ready, changed } = countFavor(this.save, happened);
    if (!changed) return;
    this.save = save;
    const who = this.npcs.find((n) => n.id === ready[0]);
    if (who) {
      this.tell(this.tr(`Done. ${getNpcName(who, 'en')} will want to hear about it.`, `Xong rồi, về kể cho ${getNpcName(who, 'vi')} nghe đi.`), 'good');
      sfx.synergy();
    }
    this.callbacks.onSaveChange({ ...this.save });
  }

  private advanceQuest(kind: DailyQuestKind, amount = 1) {
    const { quests, changed, done } = countDaily(this.save, kind, amount);
    this.save.dailyQuests = quests;
    if (done) {
      this.tell(this.tr(`Quest done: ${getQuestTitle(kind)}`, `Xong nhiệm vụ: ${getQuestTitle(kind, 'vi')}`), 'good');
      sfx.synergy();
    }
    if (changed) this.callbacks.onSaveChange({ ...this.save });
  }

  /** How deep in the water a point is, and which water; null on land and on every dock and bridge. */
  private getWater(x: number, y: number): { place: FishPlace; depth: number } | null {
    if (y < 0) {
      if (isOnBridge(x, y) || isOnLedge(x, y)) return null;
      const depth = getRiverDepth(x, y);
      return depth > 0 ? { place: getPondDepth(x, y) > 0 ? 'lake' : 'river', depth } : null;
    }
    const inPool = (cx: number, cy: number, rx: number, ry: number) => (1 - Math.hypot((x - cx) / rx, (y - cy) / ry)) * ry;
    const onDock = (x > 776 && x < 844 && y > 488 && y < 550) || (Math.abs(x - LAKE.x) < 30 && y < LAKE.y - LAKE.ry + 54) || (Math.abs(x - 1320) < 32 && y < 1046 && y > 990)
      || (y >= 328 && y <= 386 && x > -300);
    if (onDock) return null;
    const pond = inPool(810, 560, 88, 58);
    if (pond > 0) return { place: 'lake', depth: pond };
    const lake = inPool(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry);
    if (lake > 0) return { place: 'lake', depth: lake };
    const spring = inPool(1320, 1070, 92, 58);
    if (spring > 0) return { place: 'spring', depth: spring };
    if (x > getShorelineX(y) + 6 || isOnJetty(x, y)) return null;
    const sea = getSeaDepth(x, y);
    return sea > 0 ? { place: 'sea', depth: sea } : null;
  }

  /** The way to the nearest bank. */
  private getBank(x: number, y: number): { x: number; y: number } {
    const at = (ax: number, ay: number) => (ay < 0 ? getRiverDepth(ax, ay) : this.getWater(ax, ay)?.depth ?? 0);
    const gx = at(x - 8, y) - at(x + 8, y);
    const gy = at(x, y - 8) - at(x, y + 8);
    const len = Math.hypot(gx, gy);
    return len > 0.01 ? { x: gx / len, y: gy / len } : { x: 0, y: 1 };
  }

  /** Over the falls and down into the pool. */
  private goOverFalls(dt: number): boolean {
    if (this.plunge <= 0) {
      if (!(this.swimming || this.surfing || this.ferried) || this.py > FALLS.top || this.py < FALLS.top - 34 || Math.abs(this.px - FALLS.x) > FALLS.half) return false;
      this.plunge = 1;
      this.dismount();
      this.dashTimer = 0;
      this.showToast(this.tr('Over the falls!', 'Rớt thác rồi!'), 'warn');
      sfx.dash();
    }
    this.plunge = Math.max(0, this.plunge - dt / 1.1);
    this.invulnTimer = Math.max(this.invulnTimer, 0.3);
    this.px += (FALLS.x + 30 - this.px) * dt * 2;
    this.py = FALLS.top - 20 + (1 - this.plunge) ** 2 * (FALLS.foot + 60 - FALLS.top);
    if (this.plunge > 0) return true;
    sfx.splash();
    this.triggerShake(6, 0.25);
    this.stamina = Math.max(this.stamina, 45);
    for (let i = 0; i < 26; i += 1) this.spawnParticle(this.px + (Math.random() - 0.5) * 40, this.py + 6, (Math.random() - 0.5) * 190, -90 - Math.random() * 130, i % 2 ? '#F2FBFF' : '#A9DDF2', 5, 0.6, 'circle');
    return true;
  }
  /** Counts down from 1 while falling. */
  private plunge = 0;

  private ferried = false;

  private updateSwim(dt: number) {
    if (this.plunge > 0) return;
    const water = this.aboard || this.drill?.kind === 'hop' || (this.dashTimer > 0 && !this.swimming && !this.surfing) || this.isAloft() ? null : this.getWater(this.px, this.py);
    const was = this.swimming;
    const wet = Boolean(water && water.depth > (was || this.surfing ? 5 : 10));
    if (!wet) this.sunk = false;
    // An otter swims for its rider, who has to know how in case of falling off
    this.ferried = wet && !this.sunk && this.riding && this.getActivePet()?.species === 'otter' && this.maySwim(water!.place);
    this.updateSurf(dt, wet && !this.sunk && !this.ferried && this.maySurf(water!.place));
    this.swimming = wet && !this.surfing && !this.ferried && (this.sunk || this.maySwim(water!.place));
    this.wading = Boolean(water && water.depth > 0 && !this.swimming && !this.surfing);
    if (this.swimming !== was) {
      sfx.splash();
      this.washed = false;
      if (this.swimming) {
        this.jump = null;
        this.dismount();
        this.blocking = false;
        this.fishingState = 'idle';
      }
      for (let i = 0; i < 9; i += 1) {
        this.spawnParticle(this.px + (Math.random() - 0.5) * 22, this.py + 6, (Math.random() - 0.5) * 90, -50 - Math.random() * 60, i % 2 ? '#D6F3FB' : '#8FD3EE', 4, 0.4, 'circle');
      }
      this.pushHud();
    }
    if (this.wading && this.pMoveAmp > 0.5 && (this.swimStroke -= dt) <= 0) {
      this.swimStroke = 0.3;
      this.waterRings.push({ x: this.px, y: this.py + 12, life: 0.7 });
    }
    if (!this.swimming) return;
    const level = getWaterLevel(this.save, 'swim');
    const skill = getSwimming(level);
    const whirl = getWhirl(this.px, this.py);
    this.px += whirl.x * dt;
    this.py += whirl.y * dt;
    if (this.py < 0 && skill.drifts) {
      const flow = getFlow(this.px, this.py);
      this.px += flow.x * dt;
      this.py += flow.y * dt;
    }
    const moving = this.pMoveAmp > 0.2;
    this.stamina = Math.max(0, this.stamina - this.atSea(skill.drain, 6 + level * 0.6) * (moving ? 1 : 0.36) * dt);
    if (moving && !this.washed) this.practise('swim', dt);
    if (this.stamina <= 0 && !this.washed) {
      this.washed = true;
      this.showToast(getLessonStep(this.save, 'swim') === 3
        ? this.tr('Finn pulls you out. Catch your breath and try again.', 'Finn kéo bạn vào bờ. Nghỉ lấy hơi rồi thử lại.')
        : this.tr('Worn out. The water carries you to the bank.', 'Đuối sức rồi, nước đẩy bạn vào bờ.'), 'warn');
    }
    if (this.washed && water?.place === 'sea' && water.depth > 250) {
      this.rescue();
      return;
    }
    if (this.washed) {
      const bank = this.getBank(this.px, this.py);
      this.px += bank.x * 125 * dt;
      this.py += bank.y * 125 * dt;
    }
    this.swimStroke -= dt * (moving ? 1 : 0.35);
    this.armRound = (this.armRound + dt * (moving ? 1.25 : 0.5)) % 1;
    if (this.swimStroke <= 0) {
      this.swimStroke = 0.55;
      this.waterRings.push({ x: this.px, y: this.py + 4, life: 1 });
      if (moving) sfx.footstep('water');
    }
  }

  /** On top of the water for as long as the breath lasts; then in it. */
  private updateSurf(dt: number, on: boolean) {
    if (on !== this.surfing) {
      this.surfing = on;
      this.swimStroke = 0;
      if (on) {
        if (this.riding && !getSurfing(getWaterLevel(this.save, 'surf')).rides) this.dismount();
        this.fishingState = 'idle';
      }
      this.pushHud();
    }
    if (!on) return;
    const surf = getWaterLevel(this.save, 'surf');
    this.stamina = Math.max(0, this.stamina - this.atSea(getSurfing(surf).drain, 3 + surf * 0.6) * dt);
    const moving = this.pMoveAmp > 0.2 || this.dashTimer > 0;
    if (moving) this.practise('surf', dt);
    if (this.stamina <= 0) {
      this.sunk = true;
      this.surfing = false;
      sfx.splash();
      // Whoever can swim has some breath left for it
      const swims = this.maySwim(this.getWater(this.px, this.py)?.place ?? 'river');
      if (swims) this.stamina = Math.round(getHeroMaxStamina(this.save) * 0.4);
      this.showToast(swims ? this.tr('You fall in. Swim for it!', 'Rớt xuống nước rồi. Bơi vào thôi!') : this.tr('You fall in, and the water carries you to the bank.', 'Rớt xuống nước rồi, nước đẩy bạn vào bờ.'), 'warn');
      return;
    }
    this.swimStroke -= dt * (moving ? 1 : 0.3);
    if (this.swimStroke > 0) return;
    this.swimStroke = 0.17;
    this.surfFoot = -this.surfFoot;
    const move = { x: Math.cos(this.pFacing), y: Math.sin(this.pFacing) };
    this.waterRings.push({ x: this.px - move.y * 5 * this.surfFoot, y: this.py + 13 + move.x * 3 * this.surfFoot, life: 0.62 });
    if (!moving) return;
    sfx.footstep('water');
    for (let i = 0; i < 4; i += 1) {
      this.spawnParticle(this.px - move.x * 8 + (Math.random() - 0.5) * 12, this.py + 12, -move.x * 70 + (Math.random() - 0.5) * 50, -move.y * 40 - 38 - Math.random() * 46, i % 2 ? '#F2FBFF' : '#A9DDF2', 4, 0.36, 'circle');
    }
  }

  private maySurf(place: FishPlace): boolean {
    const step = getLessonStep(this.save, 'surf');
    // The floats are for swimming
    if (place === 'lake' && getLessonStep(this.save, 'swim') === 3) return false;
    return !this.washed && (step >= LEARNED || (step === 4 && place === 'river'));
  }

  private surfing = false;
  /** Fell through the surface, until the next bank. */
  private sunk = false;
  private surfFoot = 1;
  /** On the way from the pool to the bridge, for the last lesson. */
  private onTheRun = false;

  /** Pupils swim where the lesson is. */
  private maySwim(place: FishPlace): boolean {
    const step = getLessonStep(this.save, 'swim');
    return step >= LEARNED || (step === 3 && place === 'lake') || (step === 4 && (place === 'lake' || place === 'river'));
  }

  /** Deep water turns back whoever cannot cross it. */
  private isTooDeep(x: number, y: number): boolean {
    const water = this.getWater(x, y);
    return Boolean(water && water.depth > WADE && !this.maySwim(water.place) && !this.maySurf(water.place));
  }

  private stayInShallows(from: { x: number; y: number }, dt: number) {
    const deep = (x: number, y: number) => this.isTooDeep(x, y);
    this.deepWarning = Math.max(0, this.deepWarning - dt);
    if (!deep(this.px, this.py)) return;
    if (!deep(this.px, from.y)) this.py = from.y;
    else if (!deep(from.x, this.py)) this.px = from.x;
    else if (!deep(from.x, from.y)) Object.assign(this, { px: from.x, py: from.y });
    else {
      const bank = this.getBank(this.px, this.py);
      this.px += bank.x * 150 * dt;
      this.py += bank.y * 150 * dt;
    }
    if (this.deepWarning > 0 || this.drill) return;
    this.deepWarning = 9;
    this.showToast(this.tr('Too deep. Finn at the lake teaches swimming.', 'Nước sâu quá. Finn ở Xóm Hồ có dạy bơi.'), 'info');
  }

  private practise(skill: WaterSkill, dt: number) {
    if (!knows(this.save, skill)) return;
    const before = getWaterLevel(this.save, skill);
    this.save.practice = { ...this.save.practice, [skill]: (this.save.practice?.[skill] ?? 0) + dt };
    const level = getWaterLevel(this.save, skill);
    if (level === before) return;
    sfx.levelUp();
    const [en, vi] = SKILL_NAMES[skill];
    this.showToast(this.tr(`${en} is now level ${level}`, `${vi} lên cấp ${level}`), 'gold');
    this.callbacks.onSaveChange({ ...this.save });
  }

  /** The exercise that starts from where the hero stands. */
  private getDrillHere(): DrillKind | null {
    if (this.indoors || this.swimming || this.riding || this.fishingState !== 'idle') return null;
    if (getLessonStep(this.save, 'swim') === 2 && this.wading && Math.hypot(this.px - LAKE.x, this.py - LAKE.y) < LAKE.rx + 20) return 'breath';
    const surf = getLessonStep(this.save, 'surf');
    if (surf === 2 && Math.hypot(this.px - UNDER_FALLS.x, this.py - UNDER_FALLS.y) < 34) return 'balance';
    if (surf === 3 && Math.hypot(this.px - HOP_START.x, this.py - HOP_START.y) < 44) return 'hop';
    if (this.isByLentSword(2)) return 'sword';
    if (getLessonStep(this.save, 'breath') === 1 && !this.isAloft() && !this.wading && this.npcsOutside.some((n) => n.id === 'maple' && !n.walking && Math.hypot(n.x - this.px, n.y - this.py) < NPC_REACH)) return 'calm';
    return null;
  }

  /** Next to the master's sword, on the step that uses it. */
  private isByLentSword(step: number): boolean {
    return !this.indoors && !this.flight && getLessonStep(this.save, 'fly') === step && Math.hypot(LENT_SWORD.x - this.px, LENT_SWORD.y - this.py) < 46;
  }

  private isByBaitBox(): boolean {
    return !this.indoors && getLessonStep(this.save, 'swim') === 4 && !this.save.baitBox && Math.hypot(BAIT_BOX.x - this.px, BAIT_BOX.y - this.py) < 46;
  }

  private getLessonHint(): string | null {
    if (this.flight) return this.flight.phase === 'drop' ? null : this.tr('Land', 'Đáp xuống');
    if (this.drill) return isBalance(this.drill.kind) ? this.tr('Left and right to stay upright', 'Qua trái, qua phải để giữ thăng bằng') : this.tr('Now, as the ring closes', 'Bấm khi vòng khép lại');
    const here = this.getDrillHere();
    if (here === 'breath') return this.tr('Hold your breath', 'Tập nín thở');
    if (here === 'balance') return this.tr('Stand under the falls', 'Đứng dưới thác');
    if (here === 'hop') return this.tr('Jump the stones', 'Nhảy qua đá');
    if (here === 'calm') return this.tr('Sit down beside Maple', 'Ngồi xuống cạnh bà Maple');
    if (this.sit) return this.tr('Stand up', 'Đứng dậy');
    if (here === 'sword') return this.tr('Stand on the sword', 'Đứng lên kiếm');
    if (this.isByLentSword(3)) return this.tr('Fly', 'Bay lên');
    if (this.feast) return this.tr('Go on', 'Tiếp');
    const told = this.getStoryNow();
    if (told?.kind === 'hearth' && this.isByHearth()) return this.tr(...told.hint);
    if (this.vista) return this.tr('Get up', 'Đứng dậy');
    if (this.canLookOut()) return this.tr('Sit and look at the view', 'Ngồi ngắm cảnh');
    return this.isByBaitBox() ? this.tr('Pick up the bait box', 'Nhặt hộp mồi') : null;
  }

  private beginDrill(kind: DrillKind) {
    this.drill = startDrill(kind);
    this.dismount();
    this.pMoveAmp = 0;
    if (kind === 'balance') Object.assign(this, { px: UNDER_FALLS.x, py: UNDER_FALLS.y, pFacing: Math.PI / 2 });
    if (kind === 'sword') Object.assign(this, { px: LENT_SWORD.x, py: LENT_SWORD.y, pFacing: 0 });
    this.hopFrom = { x: this.px, y: this.py };
    this.hopTime = 1;
    this.blocking = false;
    this.mouseDownLeft = false;
    this.bufferedAction = null;
    if (kind === 'calm') this.sit = startSit();
    else if (kind === 'sword') sfx.jump();
    else sfx.splash();
    this.pushHud();
  }

  private pressBeat(drill: Drill) {
    if (isBalance(drill.kind)) return;
    if (!pressDrill(drill)) {
      sfx.footstep('water');
      return;
    }
    sfx.perfectBlock();
    if (drill.kind !== 'hop') return;
    this.hopFrom = { x: this.px, y: this.py };
    this.hopTime = 0;
    sfx.dash();
  }

  private updateLesson(dt: number) {
    if (this.drill) {
      const state = stepDrill(this.drill, dt, this.getMoveVector().x);
      if (state === 'lost' || (state === 'won' && this.hopTime >= 1)) this.endDrill(this.drill.kind, state === 'won');
    }
    this.updateHop(dt);
    this.watchRun();
    if (getLessonStep(this.save, 'swim') !== 3) return;
    if (!this.swimming || this.washed) {
      if (this.floatsPassed.size) this.floatsPassed.clear();
      return;
    }
    BUOYS.forEach((b, i) => {
      if (this.floatsPassed.has(i) || Math.hypot(b.x - this.px, b.y - this.py) > 30) return;
      this.floatsPassed.add(i);
      sfx.pickup();
      this.waterRings.push({ x: b.x, y: b.y, life: 1 });
      if (this.floatsPassed.size < BUOYS.length) return;
      this.floatsPassed.clear();
      this.passLesson('swim', 4, this.tr('Good. Come here, one more thing.', 'Được đó. Lên đây, còn một bài nữa.'));
    });
  }

  /** From one stone to the next. */
  private updateHop(dt: number) {
    if (this.drill?.kind !== 'hop' || this.hopTime >= 1) return;
    const [x, y] = HOP_STONES[Math.min(HOP_STONES.length, this.drill.hits) - 1];
    this.hopTime = Math.min(1, this.hopTime + dt / 0.26);
    this.px = this.hopFrom.x + (x - this.hopFrom.x) * this.hopTime;
    this.py = this.hopFrom.y + (y - this.hopFrom.y) * this.hopTime;
    this.pFacing = Math.atan2(y - this.hopFrom.y, x - this.hopFrom.x);
    if (this.hopTime >= 1) this.waterRings.push({ x, y: y + 14, life: 0.9 });
  }

  /** The last lesson: from the pool to the bridge in one go. */
  private watchRun() {
    if (getLessonStep(this.save, 'surf') !== 4) return;
    if (!this.onTheRun) {
      if (!this.surfing || this.py > -4540) return;
      this.onTheRun = true;
      this.showToast(this.tr('Run! Down to the wooden bridge.', 'Chạy đi! Xuống tới cầu gỗ.'), 'gold');
      return;
    }
    if (this.py > BRIDGE.y - BRIDGE.half - 40) {
      this.onTheRun = false;
      this.passLesson('surf', LEARNED, this.tr('You learned Wave Running', 'Bạn đã học được Lướt Sóng'));
      sfx.levelUp();
      this.pushLight(this.px, this.py, 220, '#8FE0FF', 0.9, 1);
      return;
    }
    if (this.surfing || this.dashTimer > 0) return;
    this.onTheRun = false;
    this.showToast(this.tr('Off the water. Start again from the pool.', 'Rời mặt nước rồi. Chạy lại từ vực thác nhé.'), 'info');
  }

  private hopFrom = { x: 0, y: 0 };
  /** 0..1 through the jump. */
  private hopTime = 1;

  private endDrill(kind: DrillKind, won: boolean) {
    this.drill = null;
    if (kind === 'calm') {
      if (this.sit) getUp(this.sit);
      if (won) this.passLesson('breath', 2, this.tr('There. Now do the same out in the woods, alone.', 'Đó, vậy đó. Giờ cháu ra rừng ngồi một mình thử xem.'));
      else this.showToast(this.tr('Too hurried. Once more.', 'Thở vội quá. Làm lại nhé.'), 'info');
      this.pushHud();
      return;
    }
    if (kind === 'hop') Object.assign(this, won ? { px: HOP_END.x, py: HOP_END.y } : { px: HOP_START.x, py: HOP_START.y });
    if (!won && kind === 'sword') {
      sfx.land();
      this.showToast(this.tr('Into the snow. Once more.', 'Té xuống tuyết rồi. Làm lại nhé.'), 'info');
      this.pushHud();
      return;
    }
    if (!won) {
      sfx.splash();
      this.showToast(kind === 'breath'
        ? this.tr('Out of breath. Once more.', 'Hụt hơi rồi. Làm lại nhé.')
        : kind === 'balance' ? this.tr('The water knocks you over. Once more.', 'Nước xô ngã rồi. Làm lại nhé.') : this.tr('You slip into the pool. Once more.', 'Trượt chân xuống vực rồi. Làm lại nhé.'), 'info');
      this.pushHud();
      return;
    }
    if (kind === 'balance') this.passLesson('surf', 3, this.tr('You stood it. Now the stones in the pool, by the right bank.', 'Đứng được rồi. Giờ tới mấy tảng đá trong vực, phía bờ phải.'));
    if (kind === 'sword') this.passLesson('fly', 3, this.tr('Good feet. Now up, through the six clouds.', 'Đứng vững rồi. Giờ bay lên, qua đủ sáu vòng mây.'));
    if (kind === 'hop') this.passLesson('surf', 4, this.tr('Your feet have it. Step onto the water and run to the bridge.', 'Chân quen rồi đó. Bước lên mặt nước, chạy xuống tới cầu.'));
    if (kind === 'breath') this.passLesson('swim', 3, this.tr('That will do. Now swim past the floats.', 'Vậy là được. Giờ bơi qua mấy cái phao đi.'));
  }

  private passLesson(skill: WaterSkill, step: number, word: string) {
    this.save = setStep(this.save, skill, step);
    sfx.synergy();
    const teacher = this.npcs.find((n) => TEACHERS[n.id] === skill);
    if (teacher && !teacher.asleep) this.npcSpeech[teacher.id] = { text: word, timer: 5 };
    this.showToast(word, 'gold');
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  private drill: Drill | null = null;
  private floatsPassed = new Set<number>();
  private deepWarning = 0;
  /** Ankle deep, on foot. */
  private wading = false;
  private waterRings: Array<{ x: number; y: number; life: number }> = [];
  private swimming = false;
  private washed = false;
  private swimStroke = 0;
  /** How far round both arms are, in turns. */
  private armRound = 0;

  /** Not while in the water. Says so, but not every time. */
  private isBusySwimming(roofToo = true): boolean {
    if (roofToo && this.getFloor() > 0) {
      this.showToast(this.tr('Not up here on the roof', 'Đang ở trên mái nhà, xuống đất đã'), 'info');
      return true;
    }
    if (this.flight) {
      this.showToast(this.tr('Your hands are full flying', 'Đang bay, không rảnh tay'), 'info');
      return true;
    }
    if (!this.swimming) return false;
    this.showToast(this.tr('Your hands are full swimming', 'Đang bơi, không rảnh tay'), 'info');
    return true;
  }

  private isNearBeachPier(): boolean {
    return this.px <= -185 && this.px >= -295 && this.py >= 325 && this.py <= 390;
  }

  private isOnLakeDock(): boolean {
    return Math.abs(this.px - LAKE.x) < 40 && this.py > LAKE.y - LAKE.ry - 26 && this.py < LAKE.y - LAKE.ry + 60;
  }

  private isNearPondBridge(): boolean {
    return Math.hypot(this.px - 810, this.py - 518) < 62 || this.isOnLakeDock() || this.isNearFrostSpringBridge() || this.isNearBeachPier();
  }

  /** Where a line would land when cast from the bank the hero stands on. */
  private getShoreSpot(): { place: FishPlace; x: number; y: number } | null {
    if (this.indoors || this.swimming || this.riding || this.getWater(this.px, this.py)) return null;
    let best: { place: FishPlace; x: number; y: number } | null = null;
    let most = 0;
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      const x = this.px + Math.cos(a) * 62;
      const y = this.py + Math.sin(a) * 50;
      const water = this.getWater(x, y);
      if (!water || water.depth < 12) continue;
      const score = Math.min(40, water.depth) + Math.cos(a - this.pFacing) * 22 + 30;
      if (score > most) [best, most] = [{ place: water.place, x, y }, score];
    }
    return best;
  }

  /** By a dock, or on a bank with nothing hunting the hero. */
  private canFish(): boolean {
    return this.isNearPondBridge() || (!this.getPrey(230).length && Boolean(this.getShoreSpot()));
  }

  private castSpot: { place: FishPlace; x: number; y: number; fromX: number; fromY: number } | null = null;

  /** The water at the hero's feet, and where the float lands in it. */
  private getFishingSpot(): { place: FishPlace; x: number; y: number } {
    if (this.castSpot && this.fishingState !== 'idle') return this.castSpot;
    if (this.isNearBeachPier()) return { place: 'sea', x: -326, y: 358 };
    if (this.isNearFrostSpringBridge()) return { place: 'spring', x: 1320, y: 1068 };
    if (this.isOnLakeDock()) return { place: 'lake', x: LAKE.x + 6, y: Math.min(LAKE.y + 20, Math.max(this.py + 44, LAKE.y - 14)) };
    return (!this.isNearPondBridge() && this.getShoreSpot()) || { place: 'lake', x: 812, y: 556 };
  }

  private setMark() {
    if (!this.hooked) return;
    const rod = RODS[getRodLevel(this.save) - 1];
    this.fishingTimer = 4.4;
    this.fishingReelWidth = rod.mark * (1 - FISH_META[this.hooked.id].fight * 0.25) * (1 + (getTradeLevel(this.save, 'fish') - 1) * 0.02);
    const last = this.fishingReelTarget;
    // Always somewhere new, so the second pull is not a repeat of the first
    do this.fishingReelTarget = 0.2 + Math.random() * 0.6; while (Math.abs(this.fishingReelTarget - last) < 0.12);
  }

  private hookFish() {
    const { place } = this.getFishingSpot();
    const rod = getRodLevel(this.save);
    const id = pickFish(place, getHour(this.save.timeOfDay), this.save.weather, rod, this.baitUsed, Math.random(), this.py < CLIFF_Y + 300, hasKnack(this.save, 'fish', 'ten', 0) ? 3 : 1);
    this.hooked = { id, pulls: getPulls(id), slips: RODS[rod - 1].slips, clean: true };
    this.fishingState = 'bite';
    this.fishingReelCursor = 0.08;
    this.fishingReelDir = 1;
    this.setMark();
    this.heroEmote = { glyph: '!', color: '#FFE066', life: 2.5, maxLife: 2.5 };
    if (FISH_META[id].king) this.spawnText(this.px, this.py - 46, this.tr('Something huge!', 'Con gì to lắm!'), '#FFD166', true);
    sfx.fishBite();
  }

  private pullLine() {
    const fish = this.hooked;
    if (!fish) return;
    if (Math.abs(this.fishingReelCursor - this.fishingReelTarget) > this.fishingReelWidth / 2) {
      fish.clean = false;
      if (fish.slips <= 0) {
        this.loseFish();
        return;
      }
      fish.slips -= 1;
      this.spawnText(this.px, this.py - 30, this.tr('Slipped', 'Trượt'), '#F2B8A0', false);
      sfx.splash();
      this.pushHud();
      return;
    }
    fish.pulls -= 1;
    if (fish.pulls > 0) {
      this.spawnText(this.px, this.py - 30, this.tr('Again!', 'Kéo nữa!'), '#FFD166', true);
      sfx.splash();
      this.setMark();
      this.pushHud();
      return;
    }
    this.landHooked(fish.id, fish.clean);
  }

  private loseFish() {
    this.fishingState = 'idle';
    this.hooked = null;
    this.showToast(this.tr('The fish got away', 'Cá thoát mất rồi'), 'warn');
    this.pushHud();
  }

  private landHooked(id: FishId, clean: boolean) {
    const spot = this.getFishingSpot();
    this.fishingState = 'idle';
    this.hooked = null;
    const fish = FISH_META[id];
    const cm = Math.max(rollFishSize(id, clean), hasKnack(this.save, 'fish', 'five', 1) ? rollFishSize(id, clean) : 0);
    const { save, isNew, record, big, finished } = landFish(this.save, id, cm);
    this.save = save;
    if (!fish.king && hasKnack(this.save, 'fish', 'ten', 1) && Math.random() < 0.25) {
      this.save.fishCaught = { ...this.save.fishCaught, [id]: this.save.fishCaught[id] + 1 };
      this.spawnText(this.px, this.py - 46, this.tr('And another!', 'Thêm 1 con nữa!'), '#FFE3A8');
    }
    this.learn('fish', fish.king ? 40 : clean ? 12 : 8);
    this.gainXp(fish.king ? 80 : clean ? 30 : 18);
    const pet = this.getActivePet();
    if (pet) pet.bond = Math.min(100, pet.bond + (clean ? 7 : 4));
    this.heroEmote = { glyph: '★', color: '#FFE066', life: 1.3, maxLife: 1.3 };
    this.advanceQuest('catch_fish', 1);
    if (clean) this.advanceQuest('clean_catch');
    if (fish.place === 'spring') this.countForStory('ice_fish');
    sfx.catchSuccess();
    const name = localize(fish.name, this.save.language);
    this.spawnText(this.px, this.py - 28, `${name} ${cm} cm`, clean ? '#FFD166' : fish.color, true);
    if (finished) {
      sfx.levelUp();
      const [en, vi] = getSetPrize(finished);
      this.showToast(this.tr(`Every fish of the ${PLACE_NAME[finished][0].toLowerCase()}! You get ${en}.`, `Đủ bộ cá ${PLACE_NAME[finished][1].toLowerCase()}! Bạn được ${vi}.`), 'gold');
    } else if (isNew) this.showToast(this.tr(`New in your fish book: ${name}`, `Loài mới trong sổ cá: ${name}`), 'gold');
    else if (big) this.showToast(this.tr(`A big one! It counts as two.`, `Con này to, tính bằng 2 con!`), 'gold');
    else if (record) this.showToast(this.tr(`Your longest ${name}: ${cm} cm`, `Kỷ lục mới: ${name} ${cm} cm`), 'gold');
    const splash = { lake: '#B8ECFF', river: '#C4EEFA', spring: '#7CE8FF', sea: '#8CEEFF' }[spot.place];
    for (let i = 0; i < (clean ? 14 : 10); i += 1) {
      this.spawnParticle(spot.x, spot.y, (Math.random() - 0.5) * 90, -Math.random() * 80, clean && i % 2 ? '#FFE066' : splash, 4, 0.45);
    }
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  /** Puts the next kind of bait on the hook, or none. */
  private cycleBait() {
    const all: Array<BaitId | null> = [null, ...(Object.keys(BAITS) as BaitId[]).filter((b) => (this.save.bait?.[b] ?? 0) > 0)];
    this.save.baitOn = all[(all.indexOf(getBaitOn(this.save)) + 1) % all.length];
    sfx.pickup();
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  private passTime(dt: number) {
    this.save.timeOfDay = passTime(this.save.timeOfDay, dt);
    if (this.save.timeOfDay >= 1) this.advanceToNextDay(false);
    const due = this.getDueWeather();
    if (due === this.dueWeather) return;
    this.dueWeather = due;
    this.setWeather(due, true);
  }

  private getDueWeather(): WeatherType {
    return getWeatherAt(this.save.weatherSeed ?? 0, this.save.dayCount, getHour(this.save.timeOfDay));
  }

  private advanceToNextDay(fromSleep: boolean) {
    if (fromSleep) {
      const bed = getHour(this.save.timeOfDay);
      const rest = 24 + getHour(WAKE_AT) - bed;
      for (let h = 0; h < rest; h += 1) this.passFarmTime(Math.min(1, rest - h), bed + h);
    }
    this.save.dayCount += 1;
    this.save.timeOfDay = fromSleep ? WAKE_AT : 0;
    this.dueWeather = this.getDueWeather();
    this.setWeather(this.dueWeather, false);
    this.save.dailyQuests = createDailyQuests(this.save.dayCount);
    this.rockHp.clear();
    // The soil is dry again every morning, unless it rains
    const built = buildOvernight(this.save);
    if (launchOvernight(this.save)) this.tell(this.tr(...LAUNCHED), 'gold');
    for (const plot of this.save.plots) plot.watered = plot.cropId !== null && (this.save.weather === 'rain' || hasKnack(this.save, 'farm', 'ten', 0));

    // Everyone wakes up rested
    for (const pet of this.save.pets) pet.hp = undefined;
    this.save.activePetUid = pickActive(this.save);

    const maxHp = this.getEffectiveMaxHp();
    if (fromSleep) {
      this.save.hp = maxHp;
      this.stamina = getHeroMaxStamina(this.save);
      this.save.gold += 25;
      this.save.heartOrbs += 1;
      const wMeta = WEATHER_META[this.save.weather];
      this.showToast(
        this.tr(
          `Day ${this.save.dayCount}, ${wMeta.label.toLowerCase()}. You find 25 gold and a Hemp Rope.`,
          `Ngày ${this.save.dayCount}, ${getWeatherLabel(this.save.weather, 'vi').toLowerCase()}. Bạn nhận 25 vàng và 1 Dây Gai.`
        ),
        'gold'
      );
    } else {
      this.showToast(
        this.tr(
          `Day ${this.save.dayCount}, ${WEATHER_META[this.save.weather].label.toLowerCase()}`,
          `Ngày ${this.save.dayCount}, ${getWeatherLabel(this.save.weather, 'vi').toLowerCase()}`
        ),
        'info'
      );
    }
    if (built) this.tell(this.tr(...BUILT[getTowerStage(this.save)]), 'gold');
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  public teleportZone(zone: ZoneId) {
    this.vista = null;
    this.drill = null;
    this.sit = null;
    this.dismount();
    this.leaveBoat();
    this.fishingState = 'idle';
    this.doorFade = 1;
    this.indoors = null;
    this.camZoom = this.targetZoom;
    if (zone === 'beach') {
      this.px = -105;
      this.py = 358;
    } else if (zone === 'town') {
      this.px = TOWN_SPAWN.x;
      this.py = TOWN_SPAWN.y;
    } else if (zone === 'farm') {
      this.px = 370;
      this.py = 595;
    } else if (zone === 'lakeside') {
      this.px = 372;
      this.py = 1050;
    } else if (zone === 'cavern') {
      this.px = 1630;
      this.py = 365;
    } else if (zone === 'meadow') {
      this.px = 374;
      this.py = -90;
    } else if (zone === 'pinewood' || zone === 'falls' || zone === 'foothill' || zone === 'peak') {
      const camp = CAMPS[['pinewood', 'falls', 'foothill', 'peak'].indexOf(zone)];
      this.px = camp.x + 34;
      this.py = camp.y + 26;
    } else if (zone === 'sea') {
      this.px = SEA_FIRE.x + 34;
      this.py = SEA_FIRE.y + 26;
      this.moorNear(this.px, this.py);
    } else if (zone === 'frost_cavern') {
      this.px = 1320;
      this.py = 965;
    } else {
      this.px = 890;
      this.py = 352;
    }
    this.petX = this.px - 32;
    this.petY = this.py + 16;
    this.snapCamera();
    sfx.dash();
    this.pushHud();
  }

  public toggleMute(): boolean {
    sfx.setMuted(!sfx.muted);
    return sfx.muted;
  }

  public showToast(text: string, tone: 'info' | 'good' | 'gold' | 'warn' = 'info') {
    if (this.toast?.text === text) return;
    this.toast = { id: this.toastId++, text, tone };
    this.toastTimer = 2.6;
    this.pushHud();
  }

  /** News that must not be lost under the next message: each waits for its turn. */
  private news: Array<{ text: string; tone: 'good' | 'gold' }> = [];

  private tell(text: string, tone: 'good' | 'gold' = 'gold') {
    this.news.push({ text, tone });
  }

  private getActivePet(): CaughtPet | null {
    return this.save.pets.find((p) => p.uid === this.save.activePetUid) ?? null;
  }

  private getEffectiveMaxHp(): number {
    return getHeroMaxHp(this.save);
  }

  private getPassiveScale(card: ComboCard | null): number {
    if (!card) return 0;
    return Math.min(1.85, 0.85 + getCardPowerMultiplier(card) * 0.25);
  }

  private getEquippedAuraCard(): ComboCard | null {
    const unlocked = getUnlockedSlots(this.save.level);
    const preset = this.save.presets[this.save.activePreset];
    let best: ComboCard | null = null;
    let bestPow = -1;
    for (let i = 0; i < unlocked; i += 1) {
      const uid = preset[i];
      if (!uid) continue;
      const card = this.save.cards.find((c) => c.uid === uid);
      if (!card || CARD_ACTIONS[card.actionId].role !== 'aura') continue;
      const pow = getCardPowerMultiplier(card);
      if (pow > bestPow) {
        best = card;
        bestPow = pow;
      }
    }
    return best;
  }

  private getEquippedPassiveCard(id: PassiveSkillId): ComboCard | null {
    const unlocked = getUnlockedSlots(this.save.level);
    const preset = this.save.presets[this.save.activePreset];
    let best: ComboCard | null = null;
    let bestPow = -1;
    for (let i = 0; i < unlocked; i += 1) {
      const uid = preset[i];
      if (!uid) continue;
      const card = this.save.cards.find((c) => c.uid === uid);
      if (!card || card.actionId !== id) continue;
      const pow = getCardPowerMultiplier(card);
      if (pow > bestPow) {
        best = card;
        bestPow = pow;
      }
    }
    return best;
  }

  private getActiveAura(): PassiveSkillId | null {
    const auraCard = this.getEquippedAuraCard();
    return auraCard && isPassiveCardAction(auraCard.actionId) ? auraCard.actionId : null;
  }

  private hasPassive(id: PassiveSkillId): boolean {
    return Boolean(this.getEquippedPassiveCard(id));
  }

  private toHero({ x, y }: { x: number; y: number }) {
    return { px: x, py: y };
  }

  private getZone({ x, y } = this.getHeroPosition()): ZoneId {
    return getZoneAt(x, y);
  }

  private getMoveVector(): { x: number; y: number } {
    let mx = this.joyX;
    let my = this.joyY;
    const { keys } = getSettings();
    if (this.keys.has(keys.up) || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has(keys.down) || this.keys.has('ArrowDown')) my += 1;
    if (this.keys.has(keys.left) || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has(keys.right) || this.keys.has('ArrowRight')) mx += 1;
    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }
    return { x: mx, y: my };
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.paused) return;
    sfx.startAmbience();
    // Copying, reloading and the like are the browser's business
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const code = plainCode(e.code);
    const action = findAction(getSettings().keys, code);
    // Or the page would scroll, search or jump to its next button
    if (action || code.startsWith('Arrow') || code === 'Tab') e.preventDefault();
    this.keys.add(code);
    if (this.meeting) {
      if (!e.repeat && !code.startsWith('Arrow') && !['up', 'left', 'down', 'right'].includes(action ?? '')) this.skipMeeting();
      return;
    }

    if (action === 'block') this.setBlockingState(true);
    if (action === 'attack') this.performAttack();

    // Prevent key-repeat from spamming consumables, ropes, modals, or weapon swaps
    if (e.repeat) return;
    if (code === 'Escape' && this.placing) this.stopPlacing();
    if (action === 'dash') this.triggerDash();
    if (action === 'jump') this.triggerJump();
    if (action === 'art') this.triggerArt();
    if (action === 'pet') this.cyclePet();
    if (action === 'tie') this.triggerTame();
    if (action === 'other') this.cycleHeld();
    if (action === 'ride') this.toggleRide();
    if (action === 'use') this.triggerInteract();
    if (action === 'weapon') this.cycleWeapon();
    if (action === 'potion') this.triggerPotion();
    if (action === 'bag') this.callbacks.onOpenModal('bag');
    if (action === 'deck') this.callbacks.onOpenModal('deck');
    if (action === 'pets') this.callbacks.onOpenModal('pets');
    if (action === 'map') this.callbacks.onOpenModal('map');
    if (action === 'book') this.callbacks.onOpenModal('book');
    if (action?.startsWith('card')) this.triggerManualCard(CARD_KEYS.indexOf(action));
  };

  private onKeyUp = (e: KeyboardEvent) => {
    const code = plainCode(e.code);
    this.keys.delete(code);
    if (code === getSettings().keys.block) {
      if (!this.mouseDownRight) this.setBlockingState(false);
    }
  };

  private onTouchStart = () => {
    this.lastTouchAt = performance.now();
    this.pointerAim = false;
    this.hoveredTarget = null;
  };

  /** Browsers replay a tap as mouse events; those must not take over aiming. */
  private isEmulatedMouse(): boolean {
    return performance.now() - this.lastTouchAt < 900;
  }

  private getAimPoint(): { x: number; y: number } {
    if (this.pointerAim) return this.screenToWorld(this.mouseX, this.mouseY);
    let target: ActiveMonster | null = null;
    let best = 280;
    for (const m of this.monsters) {
      const d = Math.hypot(m.x - this.px, m.y - this.py);
      if (d < best) {
        best = d;
        target = m;
      }
    }
    if (target) return { x: target.x, y: target.y };
    return { x: this.px + Math.cos(this.pFacing) * 140, y: this.py + Math.sin(this.pFacing) * 140 };
  }

  private onMouseMove = (e: MouseEvent) => {
    if (this.isEmulatedMouse()) return;
    this.pointerAim = true;
    const rect = this.canvas.getBoundingClientRect();
    this.mouseX = e.clientX - rect.left;
    this.mouseY = e.clientY - rect.top;
    if (this.paused) {
      this.hoveredTarget = null;
      this.canvas.style.cursor = 'default';
      return;
    }
    const { x: worldX, y: worldY } = this.screenToWorld(this.mouseX, this.mouseY);
    if (this.indoors) {
      this.canvas.style.cursor = getFurnitureAt(this.indoors.room, worldX, worldY) ? 'pointer' : 'default';
      return;
    }
    let nextHover: typeof this.hoveredTarget = null;
    for (const npc of this.npcsOutside) {
      if (Math.hypot(npc.x - worldX, npc.y - worldY) < 34 && Math.hypot(npc.x - this.px, npc.y - this.py) < 140) {
        nextHover = { kind: 'npc', x: npc.x, y: npc.y + 13, rx: 19, ry: 8 };
        break;
      }
    }
    if (!nextHover && Math.hypot(204 - worldX, 294 - worldY) < 36 && Math.hypot(204 - this.px, 314 - this.py) < 140) {
      nextHover = { kind: 'noticeboard', x: 204, y: 315, rx: 28, ry: 9 };
    }
    const door = DOORS.find((d) => Math.abs(worldX - d.x) < 58 && Math.abs(worldY - d.y + 34) < 48 && Math.hypot(d.x - this.px, d.y - this.py) < 110);
    if (!nextHover && door) nextHover = { kind: 'cottage', x: door.x, y: door.y, rx: 56, ry: 12 };
    if (!nextHover) {
      const unlockedPlots = COTTAGE_UPGRADES[this.save.cottageLevel - 1]?.plots ?? 6;
      for (let i = 0; i < unlockedPlots; i += 1) {
        const pos = getFarmPlotPosition(i);
        if (Math.abs(worldX - pos.x) < 28 && Math.abs(worldY - pos.y) < 28 && Math.hypot(pos.x - this.px, pos.y - this.py) < 115) {
          nextHover = { kind: 'plot', x: pos.x, y: pos.y, rx: 27, ry: 27 };
          break;
        }
      }
    }
    this.hoveredTarget = nextHover;
    this.canvas.style.cursor = nextHover ? 'pointer' : 'crosshair';
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.paused) return;
    sfx.startAmbience();
    const rect = this.canvas.getBoundingClientRect();
    this.mouseX = e.clientX - rect.left;
    this.mouseY = e.clientY - rect.top;
    if (this.skipMeeting()) return;
    if (e.button === 2) {
      this.mouseDownRight = true;
      this.setBlockingState(true);
      return;
    }
    if (e.button === 0) {
      // Allow clicking directly on nearby NPCs, noticeboard, cottage door, or farm plots!
      const { x: worldX, y: worldY } = this.screenToWorld(this.mouseX, this.mouseY);
      if (this.indoors) {
        const piece = getFurnitureAt(this.indoors.room, worldX, worldY);
        if (piece && Math.hypot(piece.x - this.px, piece.y - this.py) < 110) this.useFurniture(piece);
        return;
      }
      for (const npc of this.npcsOutside) {
        if (Math.hypot(npc.x - worldX, npc.y - worldY) < 34 && Math.hypot(npc.x - this.px, npc.y - this.py) < 140) {
          this.talkTo(npc);
          return;
        }
      }
      // Click directly on Village Noticeboard to open quests
      if (Math.hypot(204 - worldX, 294 - worldY) < 36 && Math.hypot(204 - this.px, 314 - this.py) < 140) {
        this.callbacks.onOpenModal('quests');
        return;
      }
      const door = DOORS.find((d) => Math.abs(worldX - d.x) < 58 && Math.abs(worldY - d.y + 34) < 48 && Math.hypot(d.x - this.px, d.y - this.py) < 110);
      if (door) {
        this.enterHouse(door);
        return;
      }
      const unlockedPlots = COTTAGE_UPGRADES[this.save.cottageLevel - 1]?.plots ?? 6;
      for (let i = 0; i < unlockedPlots; i += 1) {
        const pos = getFarmPlotPosition(i);
        if (Math.abs(worldX - pos.x) < 28 && Math.abs(worldY - pos.y) < 28 && Math.hypot(pos.x - this.px, pos.y - this.py) < 115) {
          this.interactFarmPlot(i);
          return;
        }
      }
      this.mouseDownLeft = true;
      this.performAttack();
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) this.mouseDownLeft = false;
    if (e.button === 2) {
      this.mouseDownRight = false;
      if (!this.keys.has(getSettings().keys.block)) {
        this.setBlockingState(false);
      }
    }
  };

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private onResize = () => this.resize();

  private screenToWorld(sx: number, sy: number): { x: number; y: number } {
    return {
      x: sx / this.camZoom + this.camX,
      y: sy / this.camZoom + this.camY,
    };
  }

  /** Returns the zoom level it settled on. */
  public adjustZoom(delta: number): number {
    this.targetZoom = Math.max(1.2, Math.min(2.2, this.targetZoom + delta));
    if (this.sharp < 1 && delta) this.resize();
    return this.targetZoom;
  }

  private onWheel = (e: WheelEvent) => {
    if (this.paused) return;
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.14 : 0.14;
    this.adjustZoom(delta);
  };

  private onBlur = () => {
    if (this.blow) this.blow.block = false;
    this.keys.clear();
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.blocking = false;
  };

  private snapCamera() {
    if (this.indoors) {
      const view = getRoomView(this.indoors.room, this.wide, this.tall, { x: this.px, y: this.py });
      this.camZoom = view.zoom;
      this.camX = view.camX;
      this.camY = view.camY;
      return;
    }
    this.seaView = this.isOut() ? 1 : 0;
    const at = this.getCameraAt(this.px, this.py);
    this.camX = at.x;
    this.camY = at.y;
  }

  private stopSettings = () => {};
  private onLeave = () => writeSave(this.save);

  private bindEvents() {
    this.stopSettings = onSettings(() => {
      this.keys.clear();
      this.resize();
    });
    window.addEventListener('pagehide', this.onLeave);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('touchstart', this.onTouchStart, { passive: true });
    this.canvas.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('mouseup', this.onMouseUp);
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
  }

  private unbindEvents() {
    this.stopSettings();
    window.removeEventListener('pagehide', this.onLeave);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('touchstart', this.onTouchStart);
    this.canvas.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    this.canvas.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('mouseup', this.onMouseUp);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
  }

  private resize() {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect?.width ?? window.innerWidth));
    const h = Math.max(240, Math.floor(rect?.height ?? window.innerHeight));
    this.wide = w;
    this.tall = h;
    this.sharp = getSettings().lowGraphics ? Math.max(0.45, Math.min(1, 1 / this.targetZoom)) : 1;
    this.canvas.width = Math.round(w * this.sharp);
    this.canvas.height = Math.round(h * this.sharp);
    this.touchLayout = isTouchLayout();
    this.ctx.imageSmoothingEnabled = false;
    this.bakeVignette(w, h);
  }

  private bakeGround() {
    const { ground, mini, tiles } = getWorldGround();
    this.groundCanvas = ground;
    this.minimapGround = mini;
    this.bakedTileRev = tiles;
  }

  private bakeVignette(w: number, h: number) {
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const vctx = off.getContext('2d')!;
    const vig = vctx.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.36,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.72
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(42, 32, 16, 0.13)');
    vctx.fillStyle = vig;
    vctx.fillRect(0, 0, w, h);
    this.vignetteCanvas = off;
  }

  private getWhiteSilhouette(key: string, source: HTMLCanvasElement): HTMLCanvasElement {
    const cached = this.flashCache.get(key);
    if (cached) return cached;
    const off = document.createElement('canvas');
    off.width = source.width;
    off.height = source.height;
    const fctx = off.getContext('2d')!;
    fctx.drawImage(source, 0, 0);
    fctx.globalCompositeOperation = 'source-in';
    fctx.fillStyle = '#FFFFFF';
    fctx.fillRect(0, 0, off.width, off.height);
    this.flashCache.set(key, off);
    return off;
  }

  private getTintedSilhouette(key: string, source: HTMLCanvasElement, tint: string): HTMLCanvasElement {
    const cacheKey = `${key}__${tint}`;
    const cached = this.flashCache.get(cacheKey);
    if (cached) return cached;
    if (this.flashCache.size > 48) this.flashCache.clear();
    const off = document.createElement('canvas');
    off.width = source.width;
    off.height = source.height;
    const fctx = off.getContext('2d')!;
    fctx.drawImage(source, 0, 0);
    fctx.globalCompositeOperation = 'source-in';
    fctx.fillStyle = tint;
    fctx.fillRect(0, 0, off.width, off.height);
    this.flashCache.set(cacheKey, off);
    return off;
  }

  private interactFarmPlot(index: number) {
    const plot = this.save.plots[index];
    if (!plot) return;
    const pos = getFarmPlotPosition(index);

    if (!plot.cropId) {
      // Plant first available seed (prefer highest value seed player owns? No, moon_berry first or any available)
      const order: CropId[] = ['moss_fruit', 'ember_flower', 'gold_shroom', 'moon_berry'];
      const chosen = order.find((id) => (this.save.seeds[id] ?? 0) > 0);
      if (!chosen) {
        this.showToast(this.tr('Out of seeds. Mina sells more.', 'Hết hạt giống. Mua thêm ở quầy Mina nhé.'), 'warn');
        return;
      }
      this.save.seeds[chosen] -= 1;
      plot.cropId = chosen;
      plot.progress = 0.05;
      plot.watered = true;
      this.advanceQuest('plant_seeds');
      this.learn('farm', 2);
      sfx.farmPop();
      this.spawnText(pos.x, pos.y - 18, this.tr(`Planted ${CROP_META[chosen].name}`, `Đã trồng ${localize(CROP_META[chosen].name, 'vi')}`), '#9BF0BA');
      this.callbacks.onSaveChange({ ...this.save });
      return;
    }

    if (plot.progress >= 1) {
      const crop = CROP_META[plot.cropId];
      const more = (Math.random() < (getTradeLevel(this.save, 'farm') - 1) * 0.03 ? 1 : 0) + (hasKnack(this.save, 'farm', 'ten', 1) ? 1 : 0);
      this.save.harvested[plot.cropId] = (this.save.harvested[plot.cropId] ?? 0) + 1 + more;
      if (hasKnack(this.save, 'farm', 'five', 1) && Math.random() < 1 / 3) {
        this.save.seeds[plot.cropId] = (this.save.seeds[plot.cropId] ?? 0) + 1;
        this.gain(`seed_${plot.cropId}`, 1);
      }
      this.learn('farm', 10);
      this.save.dust += crop.dustReward;
      this.gainXp(14);
      sfx.pickup();
      this.gain(plot.cropId, 1 + more);
      this.gain('dust', crop.dustReward);
      for (let i = 0; i < 8; i += 1) {
        this.spawnParticle(pos.x, pos.y - 4, (Math.random() - 0.5) * 90, -Math.random() * 80, crop.color, 5, 0.45);
      }
      plot.cropId = null;
      plot.progress = 0;
      plot.watered = false;
      this.advanceQuest('harvest_crops', 1);
      this.callbacks.onSaveChange({ ...this.save });
      return;
    }

    if (!plot.watered) {
      const beds = [index];
      if (this.save.worn?.outfit === 'farmer') {
        const open = COTTAGE_UPGRADES[this.save.cottageLevel - 1]?.plots ?? 6;
        beds.push(...getBedsBeside(index, open).filter((i) => {
          const near = this.save.plots[i];
          return near.cropId && !near.watered && near.progress < 1;
        }));
      }
      for (const i of beds) {
        this.save.plots[i].watered = true;
        const at = getFarmPlotPosition(i);
        this.spawnText(at.x, at.y - 18, this.tr('Watered', 'Đã tưới'), '#7EC4FF');
      }
      this.learn('farm', 2 * beds.length);
      sfx.farmPop();
      this.callbacks.onSaveChange({ ...this.save });
    } else if (plot.tendedDay !== this.save.dayCount) {
      plot.tendedDay = this.save.dayCount;
      plot.progress = Math.min(1, plot.progress + 0.1);
      this.learn('farm', 2);
      sfx.farmPop();
      this.spawnText(pos.x, pos.y - 18, this.tr('Weeded +10%', 'Nhổ cỏ +10%'), '#9BF0BA');
      this.callbacks.onSaveChange({ ...this.save });
    } else {
      this.spawnText(pos.x, pos.y - 18, this.tr(`Ripe in about ${getHoursToRipe(plot)}h`, `Khoảng ${getHoursToRipe(plot)} tiếng nữa chín`), '#FFF1D0');
    }
  }

  private performAttack() {
    if (this.standUp() || this.jump?.dive) return;
    if (this.placing) {
      if (this.attackCooldown > 0) return;
      this.attackCooldown = 0.35;
      this.putDown();
      return;
    }
    if (this.blocking || this.indoors || this.drill || this.isBusySwimming()) return;
    this.stopWork();
    this.dismount();
    if (this.attackCooldown > 0) {
      if (this.attackCooldown <= 0.18) {
        this.bufferedAction = { type: 'attack', timer: 0.18 };
      }
      return;
    }

    const mode = this.save.controlMode;
    const unlocked = getUnlockedSlots(this.save.level);
    const preset = this.save.presets[this.save.activePreset];
    const equippedCards: Array<{ card: ComboCard; slot: number }> = [];
    for (let i = 0; i < unlocked; i += 1) {
      const uid = preset[i];
      if (!uid) continue;
      const found = this.save.cards.find((c) => c.uid === uid);
      // Nobody wastes a healing on a scratch; pressed by hand it always works
      if (found?.actionId === 'heal_bloom' && this.save.hp >= this.getEffectiveMaxHp() * 0.8) continue;
      if (found && isStrikeCard(found.actionId)) equippedCards.push({ card: found, slot: i });
    }

    if (mode === 'manual' || equippedCards.length === 0) {
      // Crisp basic weapon swing (still adapts to Sword / Bow / Staff!)
      const dummyCard: ComboCard = {
        uid: 'basic',
        actionId: 'sweep',
        tier: 'common',
        level: 1,
        affixes: [],
      };
      this.executeCard(dummyCard, -1, 1.0);
      return;
    }

    // Pick next READY card starting from comboCursor (skip cards still recharging!)
    let chosenIdx = -1;
    for (let offset = 0; offset < equippedCards.length; offset += 1) {
      const candIdx = (this.comboCursor + offset) % equippedCards.length;
      const cand = equippedCards[candIdx].card;
      const cd = this.cardCooldowns.get(cand.uid) ?? 0;
      const minStam = CARD_ACTIONS[cand.actionId].staminaCost * 0.55;
      if (cd <= 0 && this.stamina >= minStam) {
        chosenIdx = candIdx;
        break;
      }
    }

    if (chosenIdx === -1) {
      // All equipped cards on cooldown or low stamina: crisp free basic swing so player is never stuck!
      if (this.lowStamWarnCd <= 0 && equippedCards.some((e) => (this.cardCooldowns.get(e.card.uid) ?? 0) <= 0)) {
        this.lowStamWarnCd = 1.1;
        this.spawnText(this.px, this.py - 32, this.tr('Low stamina', 'Hết thể lực'), '#9ECBFF');
      }
      const basic: ComboCard = {
        uid: 'basic',
        actionId: 'sweep',
        tier: 'common',
        level: 1,
        affixes: [],
      };
      this.executeCard(basic, -1, 1.0);
      return;
    }

    let rhythmMul = 1.0;
    if (mode === 'rhythm' && this.rhythmActive) {
      const phase = Math.min(1, this.rhythmElapsed / this.rhythmPeriod);
      if (phase >= 0.58 && phase <= 0.94) {
        rhythmMul = 1.32;
        this.stamina = Math.min(getHeroMaxStamina(this.save), this.stamina + 16);
        this.spawnText(this.px, this.py - 38, this.tr('Perfect! +32%', 'Đúng nhịp! +32%'), '#FFD166', true);
        sfx.synergy();
      } else if (phase < 0.48) {
        this.spawnText(this.px, this.py - 28, this.tr('Early', 'Sớm quá'), '#E5D4B2');
      }
    }

    const entry = equippedCards[chosenIdx];
    this.executeCard(entry.card, entry.slot, rhythmMul);
    if (this.blow) this.blow.cursor = chosenIdx;
    this.comboCursor = (chosenIdx + 1) % equippedCards.length;
    this.comboResetTimer = 2.4;
    this.rhythmActive = mode === 'rhythm';
    this.rhythmElapsed = 0;
  }

  private startBlow(card: ComboCard, slot: number, rhythm: number) {
    const speed = (this.save.activeMealBuff?.speedPct ?? 0) + card.affixes.reduce((sum, a) => sum + (a.type === 'speed_pct' ? a.value : 0), 0);
    const aim = this.getAimPoint();
    this.blow = {
      t: 0, rate: 1 + speed / 100, card, slot, rhythm, cursor: null, aim, angle: Math.atan2(aim.y - this.py, aim.x - this.px), struck: false, wet: false, block: false, from: this.bladePose,
    };
    this.pFacing = this.blow.angle;
    this.heroPose = 'none';
    this.heroPoseTimer = 0;
    this.rhythmPeriod = READY / this.blow.rate + 0.24;
    this.attackCooldown = READY / this.blow.rate;
    this.swingTimer = 0.1;
    sfx.heave();
  }

  /** Lets go of a blow. One that never landed costs nothing, and its card is still there. */
  private dropBlow() {
    const { blow } = this;
    if (!blow) return;
    this.blow = null;
    this.swingTimer = 0;
    if (blow.struck) return;
    if (blow.cursor !== null) this.comboCursor = blow.cursor;
    this.rhythmActive = false;
    this.attackCooldown = Math.min(this.attackCooldown, 0.2);
  }

  /** The card of a blow is being played: what it hits is thrown by weight. */
  private releasing = false;
  /** How the blade was last held, so that the next move starts from there. */
  private bladePose: BladePose = SHOULDER;

  private updateBlow(dt: number) {
    const { blow } = this;
    if (!blow) {
      this.bladePose = SHOULDER;
      return;
    }
    const { heavy } = getHeld(this.save);
    if (!heavy || this.indoors || this.drill || this.riding || this.flight || this.sit || this.swimming || this.plunge > 0 || this.jump?.dive || (this.getFloor() > 0 && this.jump?.phase !== 'air')) {
      this.dropBlow();
      return;
    }
    const before = blow.t;
    blow.t += dt * blow.rate;
    // Off the ground there is nothing to hit yet
    const { jump } = this;
    if (jump && jump.phase !== 'land' && (jump.vz >= 0 || jump.z - this.getFloor() > 26) && before <= HOLD) blow.t = Math.min(blow.t, HOLD);
    if (blow.t < DROP && !blow.struck) {
      blow.aim = this.getAimPoint();
      blow.angle = Math.atan2(blow.aim.y - this.py, blow.aim.x - this.px);
    }
    this.pFacing = blow.t < READY ? blow.angle : this.pFacing;
    if (before < DROP && blow.t >= DROP) sfx.heavySwing();
    // Slams bring their own short delay
    const slam = blow.card.actionId === 'meteor_slam' || blow.card.actionId === 'ember_nova';
    if (!blow.struck && blow.t >= TOUCH - (slam ? SLAM_IMPACT_DELAY * blow.rate : 0)) this.strikeBlow(blow);
    if (before < TOUCH && blow.t >= TOUCH) this.landBlow(blow, heavy.reach);
    this.attackCooldown = Math.max(0, READY - blow.t) / blow.rate;
    this.swingTimer = Math.max(0.02, BLOW_END - blow.t);
    this.bladePose = getBlowPose(blow.t, blow.from);
    if (blow.block && !isCommitted(blow)) {
      this.dropBlow();
      this.setBlockingState(true);
    } else if (blow.t >= BLOW_END) this.dropBlow();
  }

  private strikeBlow(blow: Blow) {
    blow.struck = true;
    this.releasing = true;
    this.executeCard(blow.card, blow.slot, blow.rhythm);
    this.releasing = false;
    this.heroPose = 'none';
    this.heroPoseTimer = 0;
    this.rhythmPeriod = READY / blow.rate + 0.24;
  }

  /** The point meets the ground: earth flies, or water. */
  private landBlow(blow: Blow, reach: number) {
    const x = this.px + Math.cos(blow.angle) * (reach + 20);
    const y = this.py + 11 + Math.sin(blow.angle) * (reach + 14) * GROUND_SQUASH;
    const wet = Boolean(this.getWater(x, y)?.depth);
    const snow = !wet && (this.snowCover > 0.4 || getSnowline(y) > 0.5 || getCave(x, y) === 'frost');
    blow.wet = wet;
    sfx.thud(wet);
    this.hitstop = Math.max(this.hitstop, 0.06);
    this.triggerShake(6.5, 0.18);
    if (wet) {
      this.waterRings.push({ x, y, life: 1 });
      this.waterRings.push({ x, y, life: 0.7 });
    } else this.pushDecal(x, y, 'crack', 24, 3.2, 0, '#8A7350');
    const tones = wet ? ['#F2FBFF', '#A9DDF2', '#D6F3FB'] : snow ? ['#FFFFFF', '#DCE8F2', '#B9CBDA'] : ['#D9C292', '#B3925E', '#8A6B44'];
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2;
      this.spawnParticle(x + Math.cos(a) * 7, y + Math.sin(a) * 4, Math.cos(a) * (70 + Math.random() * 70), Math.sin(a) * 40 - 24 - Math.random() * 40, tones[i % 3], 4 + (i % 3), 0.42, wet ? 'circle' : 'square', { gravity: 150, drag: 0.9 });
    }
    for (let i = 0; i < 7; i += 1) this.spawnParticle(x + (Math.random() - 0.5) * 14, y, (Math.random() - 0.5) * 120, -120 - Math.random() * 90, tones[2 - (i % 2)], 4, 0.55, wet ? 'circle' : 'square', { gravity: 420 });
  }

  private executeCard(card: ComboCard, slotIndex: number, rhythmMul: number) {
    this.dismount();
    if (!isStrikeCard(card.actionId)) return;
    const meta = CARD_ACTIONS[card.actionId];
    const held = getHeld(this.save);
    if (!this.releasing) this.dropBlow();
    const { blow } = this;
    // A heavy weapon has to go up first; the card is played, and paid for, when it comes down
    if (held.heavy && !blow && BLOW_CARDS.has(card.actionId) && (card.uid === 'basic' || this.stamina >= meta.staminaCost * 0.55)) {
      this.startBlow(card, slotIndex, rhythmMul);
      return;
    }
    const activePet = this.getActivePet();

    // Aggregate affixes on this card (+ active cooking meal buffs)
    let dmgPct = this.save.activeMealBuff?.dmgPct ?? 0;
    const stat = getStatBonus(this.save);
    let critPct = 10 + stat.crit;
    let speedPct = this.save.activeMealBuff?.speedPct ?? 0;
    let lifesteal = 0;
    let seedDrop = 0;
    let staminaGain = 0;
    let areaPct = 0;
    for (const af of card.affixes) {
      if (af.type === 'dmg_pct') dmgPct += af.value;
      else if (af.type === 'crit_pct') critPct += af.value;
      else if (af.type === 'speed_pct') speedPct += af.value;
      else if (af.type === 'lifesteal') lifesteal += af.value;
      else if (af.type === 'seed_drop') seedDrop += af.value;
      else if (af.type === 'stamina_gain') staminaGain += af.value;
      else if (af.type === 'area_pct') areaPct += af.value;
    }

    const isBasicSwing = card.uid === 'basic';
    const minStamRequired = isBasicSwing ? 0 : meta.staminaCost * 0.55;
    if (!isBasicSwing && this.stamina < minStamRequired) {
      if (this.lowStamWarnCd <= 0) {
        this.lowStamWarnCd = 0.85;
        this.spawnText(this.px, this.py - 32, this.tr('Low stamina', 'Hết thể lực'), '#9ECBFF');
      }
      return;
    }
    const tierRankBase =
      card.tier === 'legend' ? 3 : card.tier === 'epic' ? 2 : card.tier === 'rare' ? 1 : 0;
    const tierRank = Math.min(3.5, tierRankBase + (card.level >= 9 ? 0.5 : card.level >= 6 ? 0.35 : 0));

    // Apply per-card individual cooldown (prevents 1-button ultimate / heal spam!)
    if (!isBasicSwing) {
      const flowCard = this.getEquippedPassiveCard('pas_combo_flow');
      const flowCdMul = flowCard ? Math.max(0.8, 1 - 0.09 * this.getPassiveScale(flowCard)) : 1.0;
      const slotCd = (getCardSlotCooldown(card.actionId) / (1 + speedPct / 200) / stat.recharge) * flowCdMul;
      this.cardCooldowns.set(card.uid, slotCd);
      this.cardMaxCooldowns.set(card.uid, slotCd);
    }

    // Sequence Synergy bonus (elemental reactions now trigger ONLY when actually hitting a marked enemy!)
    let synMul = 1.0;
    if (!isBasicSwing && meta.synergyFrom && this.lastActionId === meta.synergyFrom.prev) {
      synMul = meta.synergyFrom.dmgMul;
      critPct += meta.synergyFrom.critBonus;
      this.lastSynergy = meta.synergyFrom.bonusText;
      this.spawnText(this.px, this.py - 46, localize(meta.synergyFrom.bonusText, this.save.language), '#FFD166', true);
      sfx.synergy();
    } else {
      this.lastSynergy = null;
    }

    // Perfect Block buff!
    let parryMul = 1.0;
    if (this.parryBuffTimer > 0) {
      parryMul = 1.5;
      critPct += 35;
      this.parryBuffTimer = 0;
      this.spawnText(this.px, this.py - 34, this.tr('Parry +50%', 'Phản đòn +50%'), '#FFE066', true);
    }

    const levelScale = 1 + (this.save.level - 1) * 0.12;
    const weaponLevelBonus = getWeaponDamageBonus(this.save.weaponLevels?.[this.save.weapon] ?? 1);
    const equippedRelicId = this.getEquippedRelicId();
    const relicMeta = equippedRelicId ? RELIC_WEAPONS[equippedRelicId] : null;
    if (relicMeta) critPct += relicMeta.critBonus;
    const baseDmg =
      (held.dmg + weaponLevelBonus + (relicMeta?.dmgBonus ?? 0) + (activePet?.bonusDmg ?? 0)) *
      levelScale *
      stat.damage *
      meta.dmgMul *
      (blow ? (isBasicSwing ? held.heavy!.power : held.heavy!.cards) : 1) *
      getCardPowerMultiplier(card) *
      (1 + dmgPct / 100) *
      synMul *
      parryMul *
      rhythmMul;

    const areaScale = (1 + areaPct / 100 + Math.min(0.18, tierRank * 0.045)) * (blow ? 1.12 : 1);
    const speedFactor = held.speed * (1 + speedPct / 100);
    this.attackCooldown = Math.max(0.18, meta.cooldown / speedFactor);
    this.rhythmPeriod = this.attackCooldown + 0.24;
    this.swingTimer = 0.22 + (tierRank >= 2 ? 0.04 : 0);
    this.swingAngleOffset = (slotIndex % 2 === 0 ? -1 : 1) * (0.72 + tierRank * 0.06);
    this.activeCardUid = isBasicSwing ? this.activeCardUid : card.uid;
    if (!isBasicSwing) {
      this.lastActionId = card.actionId;
      this.lastElement = meta.element;
    }
    this.heroPoseColor = tierRank >= 3 ? '#FFD87A' : meta.accent;
    this.heroPoseTierRank = tierRank;
    this.weaponGlowTimer = Math.max(this.weaponGlowTimer, 0.35 + tierRank * 0.16);
    if (card.actionId === 'spin') {
      this.heroPose = 'spin';
      this.heroPoseDuration = 0.34 + tierRank * 0.025;
    } else if (card.actionId === 'meteor_slam' || card.actionId === 'ember_nova') {
      this.heroPose = 'slam';
      this.heroPoseDuration = 0.38 + tierRank * 0.02;
    } else if (card.actionId === 'dash_strike' || card.actionId === 'thrust') {
      this.heroPose = 'lunge';
      this.heroPoseDuration = 0.24;
    } else if (card.actionId === 'launch') {
      this.heroPose = 'uppercut';
      this.heroPoseDuration = 0.27;
    } else if (card.actionId === 'heal_bloom' || card.actionId === 'bind_vine' || card.actionId === 'spirit_burst') {
      this.heroPose = 'cast';
      this.heroPoseDuration = 0.3;
    } else {
      this.heroPose = 'none';
      this.heroPoseDuration = 0.2;
    }
    this.heroPoseTimer = this.heroPoseDuration;
    if (slotIndex >= 0) {
      this.lastCardSlot = slotIndex;
      this.lastCardFiredAt = this.elapsed;
    }

    // Milestone crit bonus (+3/+6/+9) and reset per-cast lifesteal cap
    const milestone = getCardMilestoneBonus(card);
    critPct += milestone.critBonus;
    this.castHealUsed = 0;

    // Gentle stamina use + gain affix (free basic swing restores stamina slightly!)
    if (isBasicSwing) {
      this.stamina = Math.min(getHeroMaxStamina(this.save), this.stamina + 4);
    } else {
      this.stamina = Math.max(0, Math.min(getHeroMaxStamina(this.save), this.stamina - meta.staminaCost * 0.8 + staminaGain));
    }

    // Aim toward cursor in zoomed world coordinates
    const { x: worldX, y: worldY } = blow?.aim ?? this.getAimPoint();
    this.pFacing = blow?.angle ?? Math.atan2(worldY - this.py, worldX - this.px);

    if (!blow) sfx.swing(this.save.weapon);
    if (!isBasicSwing) {
      sfx.elementCast(meta.element, tierRank);
    }

    // Action-specific adaptive execution!
    const w = this.save.weapon;
    const angle = this.pFacing;
    const color = meta.accent;

    // Epic elemental cast particles + motion afterimages for higher-tier cards!
    if (!blow || !isBasicSwing) this.spawnElementalCastBurst(this.px, this.py, angle, meta.element, color, tierRank);
    if (!isBasicSwing) {
      this.pushLight(this.px + Math.cos(angle) * 20, this.py + Math.sin(angle) * 16, 72 + tierRank * 24, ELEMENT_META[meta.element].color, 0.24 + tierRank * 0.08, 0.26 + tierRank * 0.06);
    }
    if (tierRank >= 2 && card.actionId !== 'heal_bloom') {
      this.dashGhosts.push({
        x: this.px,
        y: this.py,
        facingLeft: Math.cos(angle) < -0.15,
        key: 'heroAttack',
        life: 0.24,
        maxLife: 0.24,
      });
      if (tierRank >= 3) {
        this.zoomPunch = Math.max(this.zoomPunch, 0.032);
      }
    }

    if (card.actionId === 'heal_bloom') {
      const maxHp = this.getEffectiveMaxHp();
      const healAmt = Math.round((w === 'staff' ? 33 : 18) * getCardPowerMultiplier(card) * stat.healing * (1 + (this.save.level - 1) * 0.08));
      this.save.hp = Math.min(maxHp, this.save.hp + healAmt);
      this.spawnText(this.px, this.py - 20, `+${healAmt} HP`, '#84D98E', true);
      this.addSlash({
        id: this.entityId++,
        x: this.px,
        y: this.py,
        angle: Math.random() * Math.PI,
        radius: 66 * areaScale,
        spread: Math.PI * 2,
        color: '#84D98E',
        kind: 'heal',
        life: 0.52,
        maxLife: 0.52,
        tierRank,
      });
      // It waters nearby crops too
      for (let i = 0; i < this.save.plots.length; i += 1) {
        const plot = this.save.plots[i];
        if (plot.cropId && plot.progress < 1) {
          const pos = getFarmPlotPosition(i);
          if (Math.hypot(pos.x - this.px, pos.y - this.py) < 220) {
            plot.watered = true;
          }
        }
      }
      this.damageEnemiesInArc(angle, 68 * areaScale, Math.PI * 2, baseDmg * 0.7, critPct, lifesteal, seedDrop, 60, undefined, this.px, this.py, meta.element);
      this.triggerEnvImpact(this.px, this.py, 72 * areaScale, 'bloom', angle, tierRank, meta.element);
      return;
    }

    if (card.actionId === 'dash_strike') {
      const startX = this.px;
      const startY = this.py;
      const dir = w === 'bow' ? -1 : 1;
      const dist = w === 'bow' ? 42 : 54;
      this.px = Math.max(this.py < 0 ? WORLD_MIN_X + 60 : SEA_MIN_X + 60, Math.min(WORLD_WIDTH - 48, this.px + Math.cos(angle) * dist * dir));
      this.py = Math.min(WORLD_HEIGHT - 48, this.py + Math.sin(angle) * dist * dir);
      Object.assign(this, this.toHero(keepInValley(this.px, this.py, 15)));
      const fixed = this.resolveWorldCollisions(this.px, this.py, 15, false);
      this.px = fixed.x;
      this.py = fixed.y;
      this.invulnTimer = Math.max(this.invulnTimer, 0.2);
      if (tierRank >= 1) {
        this.dashGhosts.push({
          x: (startX + this.px) * 0.5,
          y: (startY + this.py) * 0.5,
          facingLeft: Math.cos(angle) < -0.15,
          key: 'heroAttack',
          life: 0.22,
          maxLife: 0.22,
        });
      }
      // Speed ribbon behind dash path
      this.addSlash({
        id: this.entityId++,
        x: startX,
        y: startY,
        angle: Math.atan2(this.py - startY, this.px - startX),
        radius: Math.max(52, Math.hypot(this.px - startX, this.py - startY) + 28),
        spread: 0.5,
        color,
        kind: 'dash',
        life: 0.28,
        maxLife: 0.28,
        tierRank,
      });
      if (w === 'sword') {
        this.spawnSlashArc(angle, 76 * areaScale, 1.95, color, 'arc', tierRank);
        this.damageEnemiesInArc(angle, 80 * areaScale, 2.0, baseDmg, critPct, lifesteal, seedDrop, 115, undefined, this.px, this.py, meta.element);
      } else {
        this.spawnProjectile(angle, w === 'bow' ? 460 : 340, baseDmg, w === 'bow' ? 'arrow' : 'orb', color, true, undefined, critPct, lifesteal, seedDrop, tierRank, meta.element);
      }
      this.triggerEnvImpact(this.px + Math.cos(angle) * 28, this.py + Math.sin(angle) * 28, 70 * areaScale, 'wind', angle, tierRank, meta.element);
      return;
    }

    if (card.actionId === 'spin') {
      this.addSlash({
        id: this.entityId++,
        x: this.px,
        y: this.py,
        angle,
        radius: (w === 'sword' ? 84 : 74) * areaScale,
        spread: Math.PI * 2,
        color,
        kind: 'spin',
        life: 0.38 + tierRank * 0.03,
        maxLife: 0.38 + tierRank * 0.03,
        tierRank,
      });
      if (w === 'sword') {
        this.damageEnemiesInArc(0, 86 * areaScale, Math.PI * 2, baseDmg, critPct, lifesteal, seedDrop, 155, undefined, this.px, this.py, meta.element);
      } else {
        const count = 8;
        for (let i = 0; i < count; i += 1) {
          const a = angle + (i / count) * Math.PI * 2;
          this.spawnProjectile(a, w === 'bow' ? 360 : 280, baseDmg * 0.72, w === 'bow' ? 'arrow' : 'orb', color, false, undefined, critPct, lifesteal, seedDrop, tierRank, meta.element);
        }
      }
      this.triggerEnvImpact(this.px, this.py, 94 * areaScale, 'wind', angle, tierRank, meta.element);
      return;
    }

    if (card.actionId === 'meteor_slam' || card.actionId === 'ember_nova') {
      const isFire = card.actionId === 'ember_nova';
      const bonusSeed = !isFire ? seedDrop + 25 : seedDrop;
      // Drop AoE blast toward cursor/aim point (clamped by weapon reach!) with crisp 0.12s anticipation!
      const cursorDist = Math.hypot(worldX - this.px, worldY - this.py);
      const maxSlamDist = w === 'sword' ? 82 : w === 'bow' ? 195 : 175;
      const slamDist = Math.max(36, Math.min(maxSlamDist, cursorDist));
      const slamX = Math.max(this.py < 0 ? WORLD_MIN_X + 60 : SEA_MIN_X + 60, Math.min(WORLD_WIDTH - 48, this.px + Math.cos(angle) * slamDist));
      const slamY = Math.max(NORTH_TOP, Math.min(WORLD_HEIGHT - 48, this.py + Math.sin(angle) * slamDist));
      const delay = SLAM_IMPACT_DELAY;
      if (!isFire) {
        // Starts with the cast; the effect itself lands together with the damage
        this.addSlash({
          id: this.entityId++,
          x: slamX,
          y: slamY,
          angle: 0,
          radius: (w === 'sword' ? 98 : 88) * areaScale,
          spread: Math.PI * 2,
          color,
          kind: w === 'sword' ? 'quake' : 'meteor',
          life: 1,
          maxLife: 1,
          tierRank,
        });
      }
      this.pendingSlams.push({
        x: slamX,
        y: slamY,
        angle,
        radius: (w === 'sword' ? 98 : 88) * areaScale,
        baseDmg: w === 'sword' ? baseDmg : baseDmg * 0.92,
        critPct,
        lifesteal,
        seedDrop: bonusSeed,
        isFire,
        color,
        element: meta.element,
        tierRank,
        delay,
        maxDelay: delay,
        heavy: Boolean(blow),
      });
      if (w !== 'sword') {
        const count = isFire ? 3 : 2;
        const struck = w === 'bow' ? new Set<number>() : undefined;
        for (let i = 0; i < count; i += 1) {
          const spread = (i - (count - 1) / 2) * 0.22;
          this.spawnProjectile(
            angle + spread,
            400,
            baseDmg * 0.55,
            isFire ? 'fire' : 'orb',
            color,
            isFire,
            isFire ? 'burn' : 'stun',
            critPct,
            lifesteal,
            bonusSeed,
            tierRank,
            meta.element,
            struck
          );
        }
      }
      return;
    }

    if (card.actionId === 'bind_vine') {
      this.addSlash({
        id: this.entityId++,
        x: this.px + Math.cos(angle) * 48,
        y: this.py + Math.sin(angle) * 40 + 10,
        angle,
        radius: 90 * areaScale,
        spread: 1.5,
        color,
        kind: 'vine',
        life: 0.44,
        maxLife: 0.44,
        seed: Math.random() * 100,
        tierRank,
      });
      if (w === 'sword') {
        this.damageEnemiesInArc(angle, 88 * areaScale, 2.2, baseDmg, critPct, lifesteal, seedDrop, 45, 'slow', this.px, this.py, meta.element);
      } else {
        this.spawnProjectile(angle, 350, baseDmg, 'vine', color, true, 'slow', critPct, lifesteal, seedDrop, tierRank, meta.element);
      }
      this.triggerEnvImpact(this.px + Math.cos(angle) * 44, this.py + Math.sin(angle) * 44, 64 * areaScale, 'bloom', angle, tierRank, meta.element);
      return;
    }

    if (card.actionId === 'thrust') {
      if (w === 'sword') {
        this.addSlash({
          id: this.entityId++,
          x: this.px,
          y: this.py,
          angle,
          radius: 102 * areaScale,
          spread: 0.65,
          color,
          kind: 'thrust',
          life: 0.24 + tierRank * 0.02,
          maxLife: 0.24 + tierRank * 0.02,
          tierRank,
        });
        this.damageEnemiesInArc(angle, 102 * areaScale, 0.9, baseDmg, critPct, lifesteal, seedDrop, 165, undefined, this.px, this.py, meta.element);
      } else {
        this.spawnProjectile(angle, 520, baseDmg, w === 'bow' ? 'arrow' : 'wave', color, true, undefined, critPct, lifesteal, seedDrop, tierRank, meta.element);
      }
      this.triggerEnvImpact(this.px + Math.cos(angle) * 48, this.py + Math.sin(angle) * 48, 56 * areaScale, 'wind', angle, tierRank, meta.element);
      return;
    }

    if (card.actionId === 'launch') {
      this.addSlash({
        id: this.entityId++,
        x: this.px + Math.cos(angle) * 34,
        y: this.py + Math.sin(angle) * 34,
        angle,
        radius: (w === 'sword' ? 84 : 66) * areaScale,
        spread: 1.8,
        color,
        kind: 'launch',
        life: 0.36,
        maxLife: 0.36,
        seed: Math.random() * 100,
        tierRank,
      });
      if (w === 'sword') {
        this.damageEnemiesInArc(angle, 86 * areaScale, 1.85, baseDmg, critPct, lifesteal, seedDrop, 120, 'lift', this.px, this.py, meta.element);
        this.triggerEnvImpact(this.px + Math.cos(angle) * 42, this.py + Math.sin(angle) * 42, 72 * areaScale, 'crack', angle, tierRank, meta.element);
      } else {
        this.spawnProjectile(angle, 380, baseDmg, w === 'bow' ? 'arrow' : 'orb', color, false, 'lift', critPct, lifesteal, seedDrop, tierRank, meta.element);
        if (tierRank >= 1) {
          this.triggerEnvImpact(this.px + Math.cos(angle) * 32, this.py + Math.sin(angle) * 32, 62 * areaScale, 'crack', angle, tierRank, meta.element);
        }
      }
      return;
    }

    if (card.actionId === 'spirit_burst') {
      this.addSlash({
        id: this.entityId++,
        x: this.px + Math.cos(angle) * 26,
        y: this.py + Math.sin(angle) * 26,
        angle,
        radius: 58 * areaScale,
        spread: Math.PI * 2,
        color,
        kind: 'spirit',
        life: 0.38 + tierRank * 0.03,
        maxLife: 0.38 + tierRank * 0.03,
        tierRank,
      });
      this.spawnProjectile(angle, 410, baseDmg, w === 'sword' ? 'wave' : 'orb', color, true, undefined, critPct + 15, lifesteal, seedDrop, tierRank, meta.element);
      this.triggerEnvImpact(this.px + Math.cos(angle) * 36, this.py + Math.sin(angle) * 36, 66 * areaScale, 'wind', angle, tierRank, meta.element);
      return;
    }

    // Default: sweep
    if (blow) {
      const { reach, radius } = held.heavy!;
      this.damageEnemiesInArc(0, radius * areaScale, Math.PI * 2, baseDmg, critPct, lifesteal, seedDrop, 105, undefined, this.px + Math.cos(angle) * reach, this.py + Math.sin(angle) * reach * GROUND_SQUASH, isBasicSwing ? undefined : meta.element, GROUND_SQUASH);
    } else if (w === 'sword') {
      this.spawnSlashArc(angle, 74 * areaScale, 1.95, color, 'arc', tierRank);
      this.damageEnemiesInArc(angle, 76 * areaScale, 1.95, baseDmg, critPct, lifesteal, seedDrop, 105, undefined, this.px, this.py, isBasicSwing ? undefined : meta.element);
      if (!isBasicSwing || tierRank >= 1) {
        this.triggerEnvImpact(this.px + Math.cos(angle) * 38, this.py + Math.sin(angle) * 38, 66 * areaScale, 'wind', angle, tierRank, meta.element);
      }
    } else if (w === 'bow') {
      // One shot, three arrows: whoever has one in them is passed over by the others
      const struck = new Set<number>();
      for (const offset of [0, -0.18, 0.18]) {
        this.spawnProjectile(angle + offset, 430, baseDmg * 0.92, 'arrow', color, false, undefined, critPct, lifesteal, seedDrop, tierRank, isBasicSwing ? undefined : meta.element, struck);
      }
      if (tierRank >= 2) {
        this.triggerEnvImpact(this.px + Math.cos(angle) * 28, this.py + Math.sin(angle) * 28, 56 * areaScale, 'wind', angle, tierRank, meta.element);
      }
    } else {
      this.spawnProjectile(angle, 320, baseDmg, 'wave', color, true, undefined, critPct, lifesteal, seedDrop, tierRank, isBasicSwing ? undefined : meta.element);
      if (tierRank >= 2) {
        this.triggerEnvImpact(this.px + Math.cos(angle) * 28, this.py + Math.sin(angle) * 28, 60 * areaScale, 'wind', angle, tierRank, meta.element);
      }
    }
  }

  /** Baked effects run for their own length; the shapes still drawn by hand keep the life they are given. */
  private addSlash(slash: SlashEffect) {
    if (isVfxKind(slash.kind)) {
      slash.life = vfxDuration(slash.kind);
      slash.maxLife = slash.life;
    }
    this.slashes.push(slash);
  }

  private spawnSlashArc(
    angle: number,
    radius: number,
    spread: number,
    color: string,
    kind: SlashEffect['kind'] = 'arc',
    tierRank = 0
  ) {
    this.addSlash({
      id: this.entityId++,
      x: this.px,
      y: this.py,
      angle,
      radius,
      spread,
      color,
      kind,
      life: 0.22 + tierRank * 0.025,
      maxLife: 0.22 + tierRank * 0.025,
      tierRank,
    });
  }

  private spawnProjectile(
    angle: number,
    speed: number,
    dmg: number,
    kind: Projectile['kind'],
    color: string,
    pierce: boolean,
    statusEffect: Projectile['statusEffect'],
    critBonus: number,
    lifesteal: number,
    seedDropBonus: number,
    tierRank = 0,
    element?: CardElement,
    hitIds = new Set<number>()
  ) {
    this.projectiles.push({
      id: this.entityId++,
      fromPlayer: true,
      x: this.px + Math.cos(angle) * 18,
      y: this.py + Math.sin(angle) * 18,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      dmg,
      radius: (kind === 'wave' ? 16 : kind === 'fire' ? 13 : 9) + (tierRank >= 2 ? 2 : 0),
      color,
      kind,
      life: 0.75,
      maxLife: 0.75,
      hitIds,
      pierce,
      statusEffect,
      critBonus,
      lifesteal,
      seedDropBonus,
      tierRank,
      element,
    });
  }

  private damageEnemiesInArc(
    angle: number,
    radius: number,
    spread: number,
    baseDmg: number,
    critPct: number,
    lifesteal: number,
    seedDropBonus: number,
    knockback = 60,
    status?: Projectile['statusEffect'],
    originX = this.px,
    originY = this.py,
    element?: CardElement,
    squashY = 1
  ) {
    let hitAny = false;
    // Iterate over a snapshot because applyHitToMonster splices defeated monsters from this.monsters
    for (const m of [...this.monsters]) {
      const dx = m.x - originX;
      const dy = m.y - originY;
      const d = Math.hypot(dx, dy / squashY);
      if (d > radius + m.radius) continue;
      if (spread < Math.PI * 1.95) {
        const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - angle), Math.cos(Math.atan2(dy, dx) - angle)));
        if (diff > spread / 2) continue;
      }
      this.applyHitToMonster(m, baseDmg, critPct, lifesteal, seedDropBonus, Math.atan2(dy, dx), knockback, status, element);
      hitAny = true;
    }
    if (hitAny) {
      this.hitstop = Math.max(this.hitstop, 0.032);
      this.triggerShake(3.2, 0.09);
    }
  }

  private applyHitToMonster(
    m: ActiveMonster,
    baseDmg: number,
    critPct: number,
    lifesteal: number,
    seedDropBonus: number,
    hitAngle: number,
    knockback: number,
    status?: Projectile['statusEffect'],
    element?: CardElement
  ) {
    if (m.tied) return;
    m.calm = 0;
    // Real aura-based Elemental Reaction + Elemental Weakness/Resistance + Relic passives
    const lang = this.save.language ?? 'en';
    const equippedRelicId = this.getEquippedRelicId();
    let effDmg = baseDmg;
    let effCrit = critPct;
    if ((m.lift ?? 0) > 0) effDmg *= 1.25;
    if (element) {
      if (m.weakElement === element) {
        effDmg *= 1.5;
        this.spawnText(m.x, m.y - 34, t(lang, 'WEAK!', 'YẾU!'), '#7CE8FF', true);
      } else if (m.resistElement === element) {
        effDmg *= 0.65;
        this.spawnText(m.x, m.y - 34, t(lang, 'RESIST', 'KHÁNG'), '#C4B7B0');
      }
      const reaction = m.elementMark ? findElementReaction(m.elementMark, element) : null;
      if (reaction) {
        const staffBonus = equippedRelicId === 'storm_staff' ? 1.18 : 1.0;
        effDmg *= reaction.dmgMul * staffBonus;
        effCrit += reaction.critBonus;
        m.elementMark = null;
        m.elementMarkTimer = 0;
        this.lastSynergy = reaction.bonusText;
        this.spawnText(m.x, m.y - 44, localize(reaction.bonusText, this.save.language), reaction.color, true);
        this.triggerEnvImpact(m.x, m.y, 76, reaction.impactKind, hitAngle, 2, element);
        this.pushLight(m.x, m.y, 128, reaction.color, 0.45, 0.38);
        sfx.elementReaction();
      } else {
        m.elementMark = element;
        m.elementMarkTimer = equippedRelicId === 'storm_staff' ? 7.5 : 5.5;
      }
    }

    // Relic weapon combat passives
    if (equippedRelicId === 'ember_blade') {
      this.relicHitCounter += 1;
      if (this.relicHitCounter % 3 === 0) {
        status = 'burn';
      }
    } else if (equippedRelicId === 'glacier_bow') {
      m.slowTimer = 2.6;
    }

    const thrown = status === 'lift';
    if (thrown) status = 'stun';

    const flowCard = this.getEquippedPassiveCard('pas_combo_flow');
    if (flowCard) {
      const step = Math.round(10 * this.getPassiveScale(flowCard));
      effCrit += Math.min(48, Math.floor(this.hitCombo / 5) * step);
    }
    const isCrit = Math.random() * 100 < effCrit;
    const auraCard = this.getEquippedAuraCard();
    const critMul =
      auraCard?.actionId === 'aura_ember'
        ? 1.65 * (1 + Math.min(0.22, 0.1 * this.getPassiveScale(auraCard)))
        : 1.65;
    const dmg = Math.max(1, Math.round(effDmg * (isCrit ? critMul : 1) * (0.94 + Math.random() * 0.12)));
    m.hp -= dmg;
    m.hitFlash = 0.14;
    // Weighted knockback by monster tier: light monsters fly far, Boss resists unless stunned
    const weightMul = m.boss
      ? status === 'stun' ? 0.35 : 0.16
      : m.species === 'golem'
      ? 0.42
      : m.species === 'slime' || m.species === 'mushroom'
      ? 1.28
      : 0.96;
    const shove = this.releasing ? getFling(m) : knockback * weightMul;
    const away = this.releasing ? Math.atan2(m.y - this.py, m.x - this.px) : hitAngle;
    m.vx += Math.cos(away) * shove;
    m.vy += Math.sin(away) * shove;
    if (this.releasing && shove > 300 && m.state !== 'stunned') {
      // Off its feet for a moment, whatever it was about to do
      m.state = 'recover';
      m.stateTimer = 0.4;
      m.jump = null;
      m.rush = 0;
    }

    this.hitCombo += 1;
    this.hitComboTimer = 2.6;
    if (isCrit) {
      this.zoomPunch = Math.max(this.zoomPunch, 0.036);
      this.hitstop = Math.max(this.hitstop, 0.042);
      this.pushLight(m.x, m.y, 82, '#FFE082', 0.38, 0.22);
    }

    // Nobody can be held helpless forever: bosses shrug off most of it, others for a moment
    const firm = (m.steady ?? 0) > 0;
    if ((status === 'stun' || status === 'slow') && !firm) m.steady = m.boss ? 7 : 1.8;
    if (status === 'stun' && m.state !== 'stunned' && !firm) {
      m.state = 'stunned';
      m.stateTimer = 0.85;
      if (thrown && !m.boss) {
        m.lift = LIFT_TIME;
        m.jump = null;
        m.rush = 0;
        for (let i = 0; i < 7; i += 1) this.spawnParticle(m.x + (i - 3) * 6, m.y + 10, (i - 3) * 22, -60 - Math.random() * 60, i % 2 ? '#E6D3A8' : '#B99B6B', 3.5, 0.4, 'square', { gravity: 260 });
      } else this.spawnText(m.x, m.y - 36, this.tr('Stunned', 'Choáng'), '#FFE066');
    } else if (status === 'slow' && !firm) {
      m.state = 'recover';
      m.stateTimer = 0.7;
      m.slowTimer = 2.5;
      this.spawnText(m.x, m.y - 36, this.tr('Rooted', 'Trói chân'), '#84D98E');
    } else if (status === 'burn') {
      m.burnTimer = this.save.weather === 'rain' ? 2.2 : 4.2;
      m.burnTick = 0.55;
      this.spawnText(m.x, m.y - 36, this.tr('Burning', 'Cháy'), '#FF8A4C');
    }

    if (lifesteal > 0 && this.castHealUsed < lifesteal) {
      const maxHp = this.getEffectiveMaxHp();
      const healNow = Math.min(lifesteal, Math.max(0, Math.round(lifesteal * 1.4) - this.castHealUsed));
      if (healNow > 0) {
        this.save.hp = Math.min(maxHp, this.save.hp + healNow);
        this.castHealUsed += healNow;
      }
    }

    sfx.hit(isCrit, this.hitCombo, knockback >= 170);
    this.spawnText(m.x + (Math.random() - 0.5) * 14, m.y - 20, `${dmg}${isCrit ? '!' : ''}`, isCrit ? '#FFD166' : '#FFFFFF', isCrit);
    this.addSlash({
      id: this.entityId++,
      x: m.x,
      y: m.y - 4,
      angle: hitAngle,
      radius: 0,
      spread: 0,
      color: '#FFFFFF',
      kind: isCrit ? 'crit' : 'hit',
      life: 1,
      maxLife: 1,
    });

    if (m.hp <= 0) {
      this.handleMonsterDefeated(m, seedDropBonus);
    }
  }

  private addFallen(m: ActiveMonster) {
    const image = getMonsterImage(m.species, { variant: m.variant, bossId: m.bossId, time: 0, pose: 'Hurt' });
    const standing = getMonsterImage(m.species, { variant: m.variant, bossId: m.bossId, time: 0 });
    if (image && standing) {
      const h = Math.round((image.height / standing.height) * this.getMonsterHeight(m));
      const push = Math.min(260, Math.hypot(m.vx, m.vy)) / Math.max(1, Math.hypot(m.vx, m.vy));
      this.fallen.push({
        image, x: m.x, y: m.y + 14 - (HOVER[m.species] ?? 0), vx: m.vx * push, vy: m.vy * push, h, w: (image.width / image.height) * h, flip: this.px < m.x, life: m.boss ? 2.2 : 1,
      });
    }
  }

  /** A lucky pet, or an evolved mushroom, finds more gold. */
  private getPetGold(): number {
    const pet = this.getActivePet();
    return pet ? getTraitEffect(pet, 'gold') * (pet.species === 'mushroom' && (pet.evolutionStage ?? 0) >= 1 ? 1.15 : 1) : 1;
  }

  private handleMonsterDefeated(m: ActiveMonster, seedDropBonus = 0) {
    const meta = MONSTER_META[m.species];
    const lang = this.save.language ?? 'en';
    const eveningBoost = this.getEveningGlow() > 0.4 ? 1.5 : 1.0;
    this.save.monstersDefeated += 1;
    countSlain(this.save, m.bossId ? `boss_${m.bossId}` : getBeastId(m.species, m.variant));
    this.finishStep('hunt');
    sfx.monster(m.species, 'die', m.x - this.px, Boolean(m.boss));
    this.addFallen(m);
    this.advanceQuest('defeat_monsters', 1);
    if (m.boss) {
      const isCavern = m.bossId === 'cavern';
      const isFrost = m.bossId === 'frost';
      const isNightAlpha = m.bossId === 'night_alpha';
      const isHawk = m.bossId === 'summit';
      const luckyCard = this.getEquippedPassiveCard('pas_lucky_harvest');
      const luckyMul = luckyCard ? 1 + Math.min(0.4, 0.18 * this.getPassiveScale(luckyCard)) : 1.0;
      if (isCavern) {
        this.save.cavernBossDefeats = (this.save.cavernBossDefeats ?? 0) + 1;
      } else if (isFrost) {
        this.save.frostBossDefeats = (this.save.frostBossDefeats ?? 0) + 1;
      } else if (isNightAlpha) {
        this.save.nightMiniBossDefeats = (this.save.nightMiniBossDefeats ?? 0) + 1;
      } else if (isHawk) {
        if (!hasWind(this.save)) this.tell(this.tr('The wind blows out to sea again. A sail will carry you far now.', 'Gió thổi ra tới biển rồi. Giờ căng buồm là đi xa được.'), 'gold');
        this.save.hawkDefeats = (this.save.hawkDefeats ?? 0) + 1;
      } else {
        this.save.bossDefeats += 1;
      }
      this.gainXp(Math.round(meta.xp * levelXp(m.level, this.save.level) * (isHawk ? 8 : isFrost ? 7 : isCavern ? 6.5 : isNightAlpha ? 7 : 5)));
      for (const value of share(Math.round((isHawk ? 260 : isFrost ? 200 : isCavern ? 190 : isNightAlpha ? 160 : 140) * luckyMul * levelGold(m.level)), 5)) this.dropFrom(m, { kind: 'gold', value });
      this.dropFrom(m, { kind: 'dust', value: Math.round((isHawk ? 120 : isFrost ? 95 : isCavern ? 85 : isNightAlpha ? 68 : 45) * luckyMul) });
      this.dropFrom(m, { kind: 'card', card: generateCard(undefined, Math.random() < (isHawk ? 0.6 : isCavern || isFrost ? 0.42 : 0.25) ? 'legend' : 'epic') });
      this.dropFrom(m, { kind: 'rope_hemp' });
      // Guaranteed boss material drop (forest boss has 35% chance for moonfang shard)
      const matDrop: BossMaterialId | null = isCavern
        ? 'ember_core'
        : isFrost
          ? 'frost_core'
          : isNightAlpha || isHawk
            ? 'moonfang_shard'
            : Math.random() < 0.35
              ? 'moonfang_shard'
              : null;
      if (matDrop) {
        this.dropFrom(m, { kind: 'boss_material', materialId: matDrop });
      }
      // Chance to drop a locked Relic weapon straight from Cavern / Frost Bosses!
      const unlocked = new Set(this.save.unlockedRelics ?? []);
      const relicPool: RelicWeaponId[] = isCavern
        ? ['ember_blade']
        : isFrost
          ? ['glacier_bow', 'storm_staff']
          : isHawk
            ? ['storm_staff']
            : [];
      const dropCandidate = relicPool.find((r) => !unlocked.has(r));
      if (dropCandidate && Math.random() < 0.24) {
        this.dropFrom(m, { kind: 'relic', relicId: dropCandidate });
      }
      if (isCavern) {
        this.cavernBossRespawnTimer = 120;
      } else if (isFrost) {
        this.frostBossRespawnTimer = 125;
      } else if (isHawk) {
        this.hawkRespawnTimer = 150;
      } else if (!isNightAlpha) {
        this.bossRespawnTimer = 105;
      }
      this.slowMoTimer = 0.55;
      this.zoomPunch = 0.08;
      this.triggerEnvImpact(m.x, m.y, 130, isCavern ? 'fire' : 'crack', 0);
      this.showToast(
        isCavern
          ? t(lang, 'Defeated Emberclaw Behemoth! Ember Core dropped!', 'Hạ Quái Thú Vuốt Lửa! Rơi Lõi Hỏa Diệm!')
          : isFrost
            ? t(lang, 'Defeated Glacier Warden! Frost Core dropped!', 'Hạ Kẻ Canh Băng! Rơi Lõi Băng Tâm!')
            : isHawk
              ? this.tr('The Storm Hawk is beaten! The sky over the mountain clears.', 'Hạ được Chim Ưng Bão rồi! Trời trên núi quang hẳn.')
            : isNightAlpha
              ? t(lang, 'Defeated Moonfang Alpha! Moonfang Shard dropped!', 'Hạ Sói Nanh Trăng! Rơi Mảnh Nanh Trăng!')
              : t(lang, 'Defeated Elder Moss Golem! Epic/Legend loot dropped!', 'Hạ Golem Rêu Cổ! Rơi thẻ Sử Thi/Huyền Thoại!'),
        'gold'
      );
      this.triggerShake(9, 0.4);
      sfx.levelUp();
      const bIdx = this.monsters.indexOf(m);
      if (bIdx >= 0) this.monsters.splice(bIdx, 1);
      this.dismissHelpers(m);
      const told = this.getStoryNow();
      if (told?.kind === 'boss' && told.boss === m.bossId) this.moveStory(told.got);
      this.callbacks.onSaveChange({ ...this.save });
      return;
    }
    if (m.variant === 'ember') this.countForStory('embers');
    this.noteForFriends({ beat: m.species });
    if (m.elite) this.advanceQuest('beat_elite');
    this.gainXp(Math.round(meta.xp * levelXp(m.level, this.save.level) * (m.elite ? 1.8 : 1)));
    const luckyCard = this.getEquippedPassiveCard('pas_lucky_harvest');
    const luckyMul = luckyCard ? 1 + Math.min(0.4, 0.18 * this.getPassiveScale(luckyCard)) : 1.0;

    // Gold drop
    this.dropFrom(m, { kind: 'gold', value: Math.round(meta.gold * levelGold(m.level) * eveningBoost * (m.elite ? 1.5 : 1) * luckyMul * this.getPetGold()) });

    // Seed drop
    if (Math.random() < Math.min(0.95, 0.58 * eveningBoost + seedDropBonus / 100)) {
      this.dropFrom(m, { kind: 'seed', cropId: meta.seed });
    }

    // Crafting dust drop
    if (Math.random() < 0.65) {
      this.dropFrom(m, { kind: 'dust', value: Math.round((6 + Math.random() * 8) * eveningBoost * luckyMul) });
    }

    // Combo Card drop (rebalanced rates)
    if (Math.random() < (m.elite ? 0.36 : 0.15 * eveningBoost)) {
      const card = generateCard();
      this.dropFrom(m, { kind: 'card', card });
    }

    // Small chance to drop Hemp Rope or Potion
    if (Math.random() < 0.16) {
      this.dropFrom(m, { kind: Math.random() < 0.65 ? 'rope_hemp' : 'potion' });
    }

    for (let i = 0; i < 10; i += 1) {
      this.spawnParticle(m.x, m.y, (Math.random() - 0.5) * 140, (Math.random() - 0.5) * 140, meta.color, 6, 0.42);
    }

    const idx = this.monsters.indexOf(m);
    if (idx >= 0) this.monsters.splice(idx, 1);

    // Schedule respawn (accelerated at night / rain / fog!)
    const slot = SPAWN_POINTS.findIndex((sp) => Math.hypot(sp.x - m.homeX, sp.y - m.homeY) < 40);
    const spawnMul = WEATHER_META[this.save.weather].spawnRateMul * getDayPhase(this.save.timeOfDay).spawnRateMul;
    if (m.seaSlot !== undefined) this.seaRest[m.seaSlot] = RETURN;
    else if (slot >= 0) this.spawnCooldowns[slot] = Math.max(3.2, 6.5 / spawnMul);

    this.callbacks.onSaveChange({ ...this.save });
  }

  private getMonsterName(m: ActiveMonster): string {
    const [en, vi] = (m.bossId ? BOSSES[m.bossId].name : getVariantName(m.species, m.variant)) ?? [MONSTER_META[m.species].name, localize(MONSTER_META[m.species].name, 'vi')];
    return this.tr(en, vi);
  }

  private getMonsterHeight(m: ActiveMonster): number {
    const size = m.boss ? (m.bossId === 'forest' ? 1.75 : m.bossId === 'night_alpha' ? 1.6 : m.bossId === 'summit' ? 1.8 : 2) : SIZES[m.size].scale;
    return Math.round(MONSTER_HEIGHT[m.species] * size);
  }

  /** Worn out enough for the rope in hand. */
  private canTie = (m: ActiveMonster): boolean => !m.boss && !isSeaKind(m.species) && (this.isWorn(m) || (!m.elite && m.state === 'idle' && (m.calm ?? 0) > 0));
  private isWorn = (m: ActiveMonster): boolean => m.hp / m.maxHp <= ROPES[getRopeInHand(this.save)].below;

  /** How much more each bite fills, from cards, a meal and the bow. */
  private getTameBonus(): number {
    let bonus = this.save.weapon === 'bow' ? 10 : 0;
    for (const uid of this.save.presets[this.save.activePreset].slice(0, getUnlockedSlots(this.save.level))) {
      for (const af of this.save.cards.find((c) => c.uid === uid)?.affixes ?? []) if (af.type === 'catch_bonus') bonus += af.value;
    }
    const luckyCard = this.getEquippedPassiveCard('pas_lucky_harvest');
    bonus += luckyCard ? Math.min(20, Math.round(9 * this.getPassiveScale(luckyCard))) : 0;
    return (bonus + (getTradeLevel(this.save, 'care') - 1) * 2 + (this.save.activeMealBuff?.catchBonus ?? 0)) / 100;
  }

  /** Switches what is in hand: the food for one on a rope, the bait by the water, or else the rope. */
  public cycleHeld() {
    const held = this.getTameTarget();
    if (held?.tied) {
      this.foodPick += 1;
      sfx.pickup();
      this.pushHud();
      return;
    }
    if (!this.indoors && this.canFish()) {
      if (this.fishingState === 'idle') this.cycleBait();
      return;
    }
    this.save.orbKind = nextRope(this.save);
    sfx.pickup();
    const { name } = ROPES[this.save.orbKind];
    this.showToast(this.tr(`${name[0]}: ${countRopes(this.save, this.save.orbKind)} left`, `${name[1]}: còn ${countRopes(this.save, this.save.orbKind)}`), 'info');
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  private getTameHud(): LiveHudSnapshot['tame'] {
    const m = this.getTameTarget();
    if (!m || (!m.tied && Math.hypot(m.x - this.px, m.y - this.py) > TIE_REACH + 40)) return null;
    const foods = listTameFood(this.save, m.species as PetSpecies);
    const next = foods[this.foodPick % Math.max(1, foods.length)];
    return {
      name: this.getMonsterName(m), tied: Boolean(m.tied), opening: m.tied?.opening !== undefined,
      food: next ? { id: next.food.id, count: next.count, liked: next.liked } : null, choices: foods.length, ropes: ROPE_KINDS.filter((k) => countRopes(this.save, k) > 0).length,
    };
  }

  /** What the hero would tie up or feed: one already on a rope first, then the nearest that is worn out. */
  private getTameTarget(): ActiveMonster | null {
    if (this.indoors) return null;
    let best: ActiveMonster | null = null;
    let bestD = Infinity;
    for (const m of this.monsters) {
      if (m.boss || m.hp <= 0 || !this.isSameGround(m)) continue;
      const d = Math.hypot(m.x - this.px, m.y - this.py);
      if (m.tied ? d > TIE_LEASH : !this.canTie(m) || d > 260) continue;
      const cost = d - (m.tied ? 1000 : 0);
      if (cost < bestD) [best, bestD] = [m, cost];
    }
    return best;
  }

  private tieUp(m: ActiveMonster) {
    const name = this.getMonsterName(m);
    if (Math.hypot(m.x - this.px, m.y - this.py) > TIE_REACH) {
      this.showToast(this.tr(`Get closer to tie up ${name}`, `Lại gần hơn để trói ${name}`), 'info');
      return;
    }
    const rope = getRopeInHand(this.save);
    if (countRopes(this.save, rope) <= 0) {
      this.showToast(this.tr('Out of rope. Mina sells more.', 'Hết dây rồi. Mua thêm ở quầy Mina nhé.'), 'warn');
      return;
    }
    if (isPenFull(this.save)) {
      this.showToast(this.tr('Your pen is full. Let some pets go ({pets}) or sell them to Lila.', 'Chuồng đầy rồi. Thả bớt ({pets}) hoặc đem bán cho Lila đã.'), 'warn');
      return;
    }
    Object.assign(this.save, addRopes(this.save, rope, -1));
    this.tameCooldown = 0.35;
    const need = getTameNeed(m.size, m.elite);
    // One that fought back remembers half of what it was given
    const start = m.resisted ? need * 0.5 : 0;
    // One that is not worn out pulls harder
    const hold = ROPES[rope].hold * (hasKnack(this.save, 'care', 'five', 0) ? 1.3 : 1) * (this.isWorn(m) ? 1 : 0.7);
    m.tied = { rope, fill: start, shown: start, need, left: hold, hold, chewing: 0, meals: 0, liked: 0 };
    m.vx = 0;
    m.vy = 0;
    m.burnTimer = 0;
    m.move = undefined;
    m.rush = 0;
    this.hazards = this.hazards.filter((h) => h.owner !== m);
    this.foodPick = 0;
    sfx.ropeThrow();
    this.spawnText(m.x, m.y - 40, this.tr('Tied!', 'Trói được rồi!'), '#FFE0A8', true);
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  private feedTied(m: ActiveMonster, tied: Tied) {
    if (tied.chewing > 0 || tied.opening !== undefined) return;
    if (Math.hypot(m.x - this.px, m.y - this.py) > TIE_REACH) {
      this.showToast(this.tr('Get closer to feed it', 'Lại gần hơn để cho ăn'), 'info');
      return;
    }
    const foods = listTameFood(this.save, m.species as PetSpecies);
    if (!foods.length) {
      this.showToast(this.tr('Nothing to feed it. Berries grow on the bushes nearby.', 'Không có gì cho nó ăn. Bụi dâu gần đây hái được đó.'), 'warn');
      return;
    }
    const { food, liked } = foods[this.foodPick % foods.length];
    Object.assign(this.save, takeItem(this.save, food, 1));
    tied.fill = Math.min(tied.need, tied.fill + getFill(m.species as PetSpecies, food) * (1 + this.getTameBonus()));
    tied.chewing = BITE_TIME;
    tied.meals += 1;
    if (liked) tied.liked += 1;
    // Eating keeps it busy, so it pulls at the rope less
    tied.left = Math.min(tied.hold, tied.left + 1.5);
    sfx.farmPop();
    this.spawnText(m.x, m.y - 44, liked ? this.tr('Loves it!', 'Món tủ!') : this.tr('Yum', 'Măm măm'), liked ? '#FF9EC6' : '#FFE9A0', liked);
    for (let i = 0; i < (liked ? 7 : 3); i += 1) this.spawnParticle(m.x, m.y - 14, (Math.random() - 0.5) * 70, -30 - Math.random() * 40, liked ? '#FF7DA8' : '#F2D38C', 5, 0.6, liked ? 'heart' : 'circle');
    if (tied.fill >= tied.need) tied.opening = 1.5;
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  private updateTied(m: ActiveMonster, tied: Tied, dt: number) {
    m.vx = 0;
    m.vy = 0;
    m.walking = false;
    m.hitFlash = 0;
    m.bobPhase += dt * (tied.chewing > 0 ? 9 : tied.left < 5 ? 7 : 2.2);
    tied.shown += (tied.fill - tied.shown) * Math.min(1, dt * 6);
    if (tied.chewing > 0) tied.chewing -= dt;
    if (tied.opening !== undefined) {
      tied.opening -= dt;
      if (tied.opening <= 0) this.untie(m, tied);
      return;
    }
    tied.left -= dt;
    const gone = Math.hypot(m.x - this.px, m.y - this.py) > TIE_LEASH || this.indoors;
    if (tied.left > 0 && !gone) return;
    m.tied = null;
    m.state = 'chase';
    m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.25);
    sfx.catchFail();
    this.spawnText(m.x, m.y - 34, this.tr('It slipped the rope', 'Nó tuột dây rồi'), '#FFB3C6');
    this.pushHud();
  }

  /** The rope comes off: now it shows what it is, and whether it stays. */
  private untie(m: ActiveMonster, tied: Tied) {
    const rarity = m.rarity ?? rollRarity(getLuck(tied, m.elite));
    const resists = Math.random() < getResist(rarity, m.size, tied, m.resisted ?? 0) * (hasKnack(this.save, 'care', 'ten', 1) ? 0.5 : 1);
    const { name, color } = RARITY[rarity];
    m.rarity = rarity;
    m.tied = null;
    this.pushLight(m.x, m.y, 120 + rarity * 60, color, 0.5 + rarity * 0.15, 0.7 + rarity * 0.3);
    for (let i = 0; i < 10 + rarity * 14; i += 1) {
      const a = Math.random() * Math.PI * 2;
      this.spawnParticle(m.x, m.y - 12, Math.cos(a) * (60 + rarity * 25), Math.sin(a) * (40 + rarity * 20) - 40, color, 4 + rarity, 0.7 + rarity * 0.2, rarity ? 'star' : 'circle', { glow: rarity > 0 });
    }
    if (rarity >= 2) {
      sfx.levelUp();
      this.triggerShake(3 + rarity, 0.25);
    }
    if (!resists) {
      this.tame(m, rarity);
      return;
    }
    m.resisted = (m.resisted ?? 0) + 1;
    m.hp = Math.max(m.hp, m.maxHp * 0.6);
    m.state = 'chase';
    m.steady = 1.2;
    const d = Math.max(1, Math.hypot(m.x - this.px, m.y - this.py));
    m.vx = ((m.x - this.px) / d) * 240;
    m.vy = ((m.y - this.py) / d) * 240;
    sfx.monster(m.species, 'attack', m.x - this.px, false);
    this.spawnText(m.x, m.y - 44, this.tr('It fights back!', 'Nó vùng lên!'), '#FF8A73', true);
    this.showToast(this.tr(`${name[0]}! But it fights back. Wear it down and tie it again.`, `${name[1]}! Mà nó vùng lên rồi, đánh mệt rồi trói lại nhé.`), rarity ? 'gold' : 'warn');
    this.pushHud();
  }

  private foodPick = 0;

  /** It joins the hero for good. */
  private tame(m: ActiveMonster, rarity: PetRarity, natures: PetTrait[] = rollTraitsFor(rarity, m.elite)) {
    const meta = MONSTER_META[m.species];
    const species = m.species as PetSpecies;
    const level = Math.max(1, Math.min(this.save.level, m.level) - 1);
    const pet: CaughtPet = {
      uid: createUid('pet'),
      species,
      nickname: `${this.getMonsterName(m)} #${this.save.pets.length + 1}`,
      level,
      traits: natures,
      size: m.size,
      rarity: rarity || undefined,
      alpha: m.elite || undefined,
      bond: 25,
      variant: m.variant,
      bonusDmg: meta.petBonusDmg + (level - 1) * 3 + (m.elite ? 4 : 0),
      bonusHp: meta.petBonusHp + (level - 1) * 10 + (m.elite ? 14 : 0),
    };
    this.save.pets.push(pet);
    this.save.petsCaught += 1;
    this.save.caughtCount = { ...this.save.caughtCount, [species]: (this.save.caughtCount?.[species] ?? 0) + 1 };
    this.finishStep('catch');
    this.learn('care', 25);
    this.advanceQuest('catch_pet');
    this.noteForFriends({ caught: species });
    note(this.save, `beast_${getBeastId(species, m.variant)}`);
    const speciesSet = new Set(this.save.caughtSpecies ?? []);
    speciesSet.add(species);
    this.save.caughtSpecies = Array.from(speciesSet);
    if (getTeam(this.save).length < TEAM_SIZE) this.save.team = [...(this.save.team ?? []), pet.uid];
    this.save.activePetUid = pickActive(this.save);
    this.heroEmote = { glyph: '♥', color: '#FF7AA8', life: 1.6, maxLife: 1.6 };
    this.gainXp(40);
    sfx.catchSuccess();
    const traits = pet.traits ?? [];
    this.showToast(
      this.tr(
        `${rarity ? `${RARITY[rarity].name[0]}! ` : ''}${this.getMonsterName(m)} is now your pet: ${SIZES[m.size].name[0].toLowerCase()}, ${traits.map((id) => TRAITS[id].name[0].toLowerCase()).join(', ')}`,
        `${rarity ? `${RARITY[rarity].name[1]}! ` : ''}Đã thu phục ${this.getMonsterName(m)} cỡ ${SIZES[m.size].name[1].toLowerCase()}, tính ${traits.map((id) => TRAITS[id].name[1].toLowerCase()).join(', ')}`
      ),
      'gold'
    );
    this.spawnText(m.x, m.y - 34, this.tr('Tamed!', 'Thu phục!'), '#FF9EC6', true);
    for (let i = 0; i < 14; i += 1) {
      this.spawnParticle(m.x, m.y, (Math.random() - 0.5) * 120, -40 - Math.random() * 80, '#FF7DA8', 7, 0.75, 'heart');
    }

    const idx = this.monsters.indexOf(m);
    if (idx >= 0) this.monsters.splice(idx, 1);
    const slot = SPAWN_POINTS.findIndex((sp) => Math.hypot(sp.x - m.homeX, sp.y - m.homeY) < 40);
    const spawnMul = WEATHER_META[this.save.weather].spawnRateMul * getDayPhase(this.save.timeOfDay).spawnRateMul;
    if (slot >= 0) this.spawnCooldowns[slot] = Math.max(3.6, 7.5 / spawnMul);
    this.callbacks.onSaveChange({ ...this.save });
  }

  private playLevelUp() {
    this.spawnText(this.px, this.py - 40, this.tr('Level up', 'Lên cấp'), '#FFD166', true);
    this.addSlash({ id: this.entityId++, x: this.px, y: this.py + 6, angle: 0, radius: 82, spread: Math.PI * 2, color: '#FFD166', kind: 'spirit', life: 1, maxLife: 1 });
    this.pushLight(this.px, this.py, 240, '#FFD98A', 0.8, 1.1);
    for (let i = 0; i < 26; i += 1) {
      const a = (i / 26) * Math.PI * 2;
      this.spawnParticle(this.px + Math.cos(a) * 24, this.py + 10 + Math.sin(a) * 11, Math.cos(a) * 16, -70 - Math.random() * 90, i % 3 ? '#FFD166' : '#FFF6D0', 4, 0.7 + Math.random() * 0.5, 'star', { drag: 0.96, glow: true });
    }
    // Pushes nearby monsters off, so a level gained mid-fight gives some air
    for (const m of this.monsters) {
      const d = Math.hypot(m.x - this.px, m.y - this.py);
      if (d > 130 || m.boss) continue;
      m.vx += ((m.x - this.px) / Math.max(1, d)) * 230;
      m.vy += ((m.y - this.py) / Math.max(1, d)) * 230;
    }
    this.invulnTimer = Math.max(this.invulnTimer, 0.8);
  }

  /** The pet that is out learns most; the rest of the team watches. */
  private trainTeam(amount: number) {
    for (const pet of getTeam(this.save)) {
      if (isResting(pet)) continue;
      const out = pet.uid === this.save.activePetUid;
      if (trainPet(pet, amount * (out ? 0.6 : 0.3), this.save.level) > 0 && out) {
        this.petEmote = { glyph: '★', color: '#FFD166', life: 1.6, maxLife: 1.6 };
        this.spawnText(this.petX, this.petY - 44, `Lv.${pet.level}`, '#FFD166', true);
      }
    }
  }

  private gainXp(amount: number) {
    this.trainTeam(amount);
    this.save.xp += amount;
    let needed = getXpForNextLevel(this.save.level);
    while (this.save.xp >= needed) {
      this.save.xp -= needed;
      const oldSlots = getUnlockedSlots(this.save.level);
      this.save.level += 1;
      const newSlots = getUnlockedSlots(this.save.level);
      const maxHp = this.getEffectiveMaxHp();
      this.save.hp = maxHp;
      this.stamina = getHeroMaxStamina(this.save);
      sfx.levelUp();
      this.playLevelUp();
      this.showToast(
        newSlots > oldSlots
          ? this.tr(`Level ${this.save.level}. ${POINTS_PER_LEVEL} stat points, combo slot ${newSlots} open.`, `Lên cấp ${this.save.level}. Thêm ${POINTS_PER_LEVEL} điểm và ô combo ${newSlots}.`)
          : this.tr(`Level ${this.save.level}. ${POINTS_PER_LEVEL} stat points to spend.`, `Lên cấp ${this.save.level}. Có ${POINTS_PER_LEVEL} điểm để cộng.`),
        'gold'
      );
      needed = getXpForNextLevel(this.save.level);
    }
  }

  private setWeather(next: WeatherType, notify: boolean) {
    if (this.save.weather === next) return;
    this.prevWeather = this.save.weather;
    this.save.weather = next;
    this.weatherBlend = 0;
    if (notify) {
      const meta = WEATHER_META[next];
      this.showToast(this.tr(`${meta.label}: ${meta.effectHint}`, `Thời tiết: ${getWeatherLabel(next, 'vi')}`), 'info');
      this.callbacks.onSaveChange({ ...this.save });
    }
  }

  private pickSpeciesForConditions(baseList: MonsterSpecies[], isCavern: boolean): MonsterSpecies {
    const phase = getDayPhase(this.save.timeOfDay);
    const weather = this.save.weather;
    const weighted: Array<{ species: MonsterSpecies; weight: number }> = [];
    const pool = new Set<MonsterSpecies>(baseList);
    if (!isCavern) {
      if (weather === 'snow') {
        pool.add('sheep');
        pool.add('golem');
      } else if (weather === 'rain') {
        pool.add('slime');
        pool.add('mushroom');
      } else if (weather === 'fog' || phase.isNight) {
        pool.add('fox');
        pool.add('mushroom');
        if (phase.isNight) pool.add('golem');
      }
    }
    pool.forEach((sp) => {
      let w = baseList.includes(sp) ? 1.0 : 0.45;
      if (weather === 'snow' && (sp === 'sheep' || sp === 'golem' || sp === 'goat')) w *= 1.8;
      if (weather === 'rain' && (sp === 'slime' || sp === 'mushroom' || sp === 'otter')) w *= 1.75;
      if (weather === 'fog' && (sp === 'fox' || sp === 'mushroom')) w *= 1.65;
      if (phase.isNight && (sp === 'fox' || sp === 'golem')) w *= 1.55;
      weighted.push({ species: sp, weight: w });
    });
    const total = weighted.reduce((acc, e) => acc + e.weight, 0);
    let r = Math.random() * total;
    for (const entry of weighted) {
      r -= entry.weight;
      if (r <= 0) return entry.species;
    }
    return baseList[0];
  }

  private createMonster(
    species: MonsterSpecies,
    x: number,
    y: number,
    level: number,
    opts: { elite?: boolean; bossId?: BossId; variant?: Variant; hp?: number; dmg?: number; size?: PetSize } = {}
  ): ActiveMonster {
    const meta = MONSTER_META[species];
    const boss = opts.bossId && BOSSES[opts.bossId];
    const size = boss ? 1 : opts.size ?? rollSize(Boolean(opts.elite));
    const maxHp = Math.round(meta.hp * levelHp(level) * (boss ? boss.hp : (opts.elite ? 1.35 : 1) * [0.85, 1, 1.2, 1.5][size]) * (opts.hp ?? 1));
    return {
      id: this.entityId++,
      species,
      x,
      y,
      homeX: x,
      homeY: y,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      dmg: Math.round(meta.dmg * levelDmg(level) * (boss ? boss.dmg : opts.elite ? 1.25 : 1) * (opts.dmg ?? 1)),
      radius: boss ? boss.radius : meta.radius,
      state: 'idle',
      stateTimer: 1 + Math.random(),
      hitFlash: 0,
      attackAngle: 0,
      bobPhase: Math.random() * Math.PI * 2,
      elite: Boolean(opts.elite || boss),
      size,
      boss: Boolean(boss),
      bossId: opts.bossId,
      level,
      variant: opts.variant,
      weakElement: boss ? boss.weak : opts.variant === 'ember' ? 'spirit' : opts.variant === 'frost' ? 'fire' : opts.variant === 'mist' ? 'wind' : undefined,
      resistElement: boss ? boss.resist : opts.variant === 'ember' ? 'fire' : opts.variant === 'frost' ? 'spirit' : undefined,
    };
  }

  private spawnMonsterAtSlot(slotIndex: number) {
    const sp = SPAWN_POINTS[slotIndex];
    const inCave = sp.zone !== 'forest';
    const eliteChance = Math.min(
      0.45,
      (inCave ? 0.18 : 0.1) + getDayPhase(this.save.timeOfDay).eliteBonus + WEATHER_META[this.save.weather].eliteBonus
    );
    const m = this.createMonster(
      this.pickSpeciesForConditions(sp.species, inCave),
      sp.x + (Math.random() - 0.5) * 40,
      sp.y + (Math.random() - 0.5) * 40,
      pickLevel(sp.level, this.save.level),
      {
        // The first steps into the woods should not meet a champion
        elite: this.save.level >= 3 && Math.random() < eliteChance,
        variant: sp.zone === 'cavern' ? 'ember' : sp.zone === 'frost_cavern' ? 'frost' : sp.zone === 'mist' ? 'mist' : undefined,
      }
    );
    m.homeX = sp.x;
    m.homeY = sp.y;
    this.monsters.push(m);
  }

  private dismissHelpers(boss: ActiveMonster) {
    const helpers = this.monsters.filter((h) => h.summoner === boss.id);
    for (const h of helpers) {
      this.addFallen(h);
      // Marked dead so its spells go too
      h.hp = 0;
    }
    if (helpers.length) this.monsters = this.monsters.filter((h) => h.summoner !== boss.id);
  }

  private spawnBoss(bossId: BossId) {
    if (this.monsters.some((m) => m.bossId === bossId)) return;
    const { species, x, y, level } = BOSSES[bossId];
    this.monsters.push(this.createMonster(species, x, y, pickLevel(level, this.save.level), { bossId }));
  }

  /** Picks an attack that can reach the hero, preferring not to repeat the last one. */
  private pickMove(m: ActiveMonster, distance: number): MoveId | null {
    const moves = m.bossId ? BOSSES[m.bossId].moves : SPECIES_MOVES[m.species];
    const able = moves.filter((id) => distance <= MOVES[id].range + (m.boss ? 0 : m.radius * 0.4) && (!MOVES[id].late || m.phase2));
    if (!able.length) return null;
    // Up close, a monster with a short attack uses it
    if (!m.boss && distance < 58 && able.includes('bite')) return 'bite';
    const fresh = able.filter((id) => id !== m.move && !(id === 'bite' && able.length > 1));
    const pool = fresh.length ? fresh : able;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  private addHazard(owner: ActiveMonster, x: number, y: number, r: number, delay: number, power: number, kind: HazardKind) {
    if (isRock(x, y)) return;
    this.hazards.push({ x, y, r, delay, maxDelay: delay, dmg: Math.round(owner.dmg * power), kind, owner });
  }

  private shootAt(m: ActiveMonster, angle: number, speed: number, power: number, color: string, chill = false) {
    this.projectiles.push({
      id: this.entityId++,
      fromPlayer: false,
      x: m.x,
      y: m.y - 6,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      dmg: Math.round(m.dmg * power),
      radius: m.boss ? 9 : 8,
      color,
      kind: 'enemy_shot',
      life: 1.4,
      maxLife: 1.4,
      hitIds: new Set(),
      pierce: false,
      statusEffect: chill ? 'slow' : undefined,
    });
  }

  /** The end of a windup: the attack itself. */
  private releaseMove(m: ActiveMonster) {
    const id = m.move ?? 'bite';
    const move = MOVES[id];
    const angle = m.attackAngle;
    const boss = m.bossId ? BOSSES[m.bossId] : null;
    const kind: HazardKind = boss?.hazard ?? (m.variant === 'ember' ? 'fire' : m.variant === 'frost' ? 'ice' : 'rock');
    const icy = kind === 'ice';
    const [color, pale] = {
      rock: ['#FF9A4A', '#FFD08A'], fire: ['#FF6B3D', '#FFB86B'], ice: ['#6FD0FF', '#C8F1FF'], spore: ['#C98BE0', '#E9C6F5'], moon: ['#B07CFF', '#DCC4FF'], bolt: ['#7FB4D6', '#E8F4FF'], wave: ['#5FC8F0', '#E9FBFF'], toll: ['#C98BE0', '#F0D6FA'],
    }[kind];
    m.state = 'attack';
    m.stateTimer = 0.24;
    sfx.monster(m.species, 'attack', m.x - this.px, Boolean(m.boss));

    if (id === 'bite') {
      m.vx += Math.cos(angle) * 210;
      m.vy += Math.sin(angle) * 210;
      if (!this.flight && !(this.jump?.dive && this.jump.phase === 'air') && Math.hypot(this.px - m.x - Math.cos(angle) * 24, this.py - m.y - Math.sin(angle) * 24) < move.reach + 8) this.damagePlayer(m.dmg, m, angle);
      if (Math.hypot(this.petX - m.x - Math.cos(angle) * 24, this.petY - m.y - Math.sin(angle) * 24) < move.reach) this.hurtPet(m.dmg);
    } else if (id === 'leap' || id === 'charge' || id === 'swoop' || id === 'pounce') {
      m.rush = id === 'leap' ? 0.3 : id === 'charge' ? 0.55 : 0.4;
      m.rushHit = false;
      m.stateTimer = m.rush;
    } else if (id === 'slam' || id === 'quake') {
      const r = move.reach;
      this.addSlash({
        id: this.entityId++, x: m.x, y: m.y + 8, angle: 0, radius: r, spread: Math.PI * 2, color,
        kind: kind === 'fire' ? 'nova' : 'quake', life: 1, maxLife: 1,
      });
      this.triggerEnvImpact(m.x, m.y, r, kind === 'fire' ? 'fire' : 'crack', 0, 1);
      this.triggerShake(boss ? 7 : 4, 0.22);
      if (!this.isClear() && Math.hypot(this.px - m.x, (this.py - m.y) / 0.72) < r + 8) this.damagePlayer(Math.round(m.dmg * move.power), m, Math.atan2(this.py - m.y, this.px - m.x));
      if (Math.hypot(this.petX - m.x, (this.petY - m.y) / 0.72) < r) this.hurtPet(m.dmg * move.power);
    } else if (id === 'spores') {
      this.addHazard(m, this.px, this.py, move.reach, 0.75, move.power, 'spore');
    } else if (id === 'shot') {
      this.shootAt(m, angle, 250, move.power, icy ? '#8FE0FF' : '#FF6B4A', icy);
    } else if (id === 'orbs' || id === 'fan') {
      const count = id === 'orbs' ? (m.elite ? 5 : 3) : m.phase2 ? 7 : 5;
      const spread = id === 'orbs' ? 0.7 : m.bossId === 'night_alpha' ? 0.8 : 1.25;
      for (let i = 0; i < count; i += 1) {
        this.shootAt(m, angle + (i / (count - 1) - 0.5) * spread, id === 'orbs' ? 185 : 255, move.power, i % 2 ? pale : color, icy);
      }
    } else if (id === 'boulders' || id === 'moonfall' || id === 'storm') {
      const count = (id === 'storm' ? 9 : 4) + (m.phase2 ? 2 : 0);
      for (let i = 0; i < count; i += 1) {
        // The first one goes for the hero, the rest cut off the ways out
        const a = Math.random() * Math.PI * 2;
        const d = i === 0 ? 0 : 50 + Math.random() * (id === 'storm' ? 170 : 95);
        this.addHazard(m, this.px + Math.cos(a) * d, this.py + Math.sin(a) * d * 0.8, move.reach, 0.8 + i * 0.14, move.power, kind);
      }
    } else if (id === 'fissure') {
      const lines = m.phase2 ? [-0.42, 0, 0.42] : [0];
      for (const off of lines) {
        for (let i = 1; i <= 6; i += 1) {
          this.addHazard(m, m.x + Math.cos(angle + off) * i * 58, m.y + Math.sin(angle + off) * i * 58, move.reach, 0.4 + i * 0.12, move.power, kind);
        }
      }
    } else if (id === 'cross') {
      for (let arm = 0; arm < (m.phase2 ? 6 : 4); arm += 1) {
        const a = angle + (arm / (m.phase2 ? 6 : 4)) * Math.PI * 2;
        for (let i = 1; i <= 4; i += 1) this.addHazard(m, m.x + Math.cos(a) * i * 56, m.y + Math.sin(a) * i * 50, move.reach, 0.5 + i * 0.13, move.power, kind);
      }
    } else if (id === 'vault' || id === 'dive') {
      const high = id === 'dive' ? 150 : 46;
      const total = id === 'dive' ? 0.8 : 0.55;
      const d = Math.min(move.range + 40, Math.hypot(this.px - m.x, this.py - m.y));
      const to = { x: m.x + Math.cos(angle) * d, y: m.y + Math.sin(angle) * d };
      m.jump = { x: m.x, y: m.y, tx: to.x, ty: to.y, total, high };
      m.stateTimer = total;
      this.addHazard(m, to.x, to.y, id === 'dive' ? move.reach : 46, total, move.power, 'rock');
      // In its second half the storm comes down with it
      if (id === 'dive' && m.phase2) {
        for (let i = 0; i < 5; i += 1) {
          const a = (i / 5) * Math.PI * 2 + 0.3;
          this.addHazard(m, to.x + Math.cos(a) * 118, to.y + Math.sin(a) * 88, 36, total + 0.35 + i * 0.09, 0.8, 'bolt');
        }
      }
    } else if (id === 'breach') {
      const d = Math.min(move.range + 30, Math.hypot(this.px - m.x, this.py - m.y));
      const to = keepInSea('shark', m.x + Math.cos(angle) * d, m.y + Math.sin(angle) * d, m.radius);
      m.jump = { x: m.x, y: m.y, tx: to.x, ty: to.y, total: 0.72, high: 74 };
      m.stateTimer = 0.72;
      this.splash(m.x, m.y, 14);
      this.addHazard(m, to.x, to.y, move.reach, 0.72, move.power, 'wave');
    } else if (id === 'toll') {
      this.addHazard(m, m.x, m.y, 92, 0.12, move.power, 'toll');
      this.addHazard(m, m.x, m.y, move.reach, 0.75, move.power, 'toll');
    } else if (id === 'spines') {
      for (let i = 0; i < 10; i += 1) this.shootAt(m, angle + (i / 10) * Math.PI * 2, 215, move.power, i % 2 ? '#FFD08A' : '#F2862E');
    } else if (id === 'skim') {
      // One stone, three bounces, one of them right at the hero's feet
      const away = Math.hypot(this.px - m.x, this.py - m.y);
      const gap = Math.max(42, away / (away > 110 ? 3 : 2));
      const hops = [{ x: m.x, y: m.y, t: 0 }];
      for (let i = 1; i <= 3; i += 1) {
        const p = { x: m.x + Math.cos(angle) * i * gap, y: m.y + Math.sin(angle) * i * gap, t: 0.12 + i * 0.22 };
        hops.push(p);
        this.addHazard(m, p.x, p.y, move.reach, p.t, move.power, 'rock');
      }
      this.stones.push({ hops, age: 0 });
    } else if (id === 'gust') {
      this.gust = makeGust(m.x, m.y - 10, angle, 0.85);
      sfx.gust(m.x - this.px);
      this.triggerShake(3, 0.5);
      for (let i = 0; i < (m.phase2 ? 5 : 3); i += 1) {
        const off = (i - (m.phase2 ? 2 : 1)) * 62;
        this.addHazard(m, this.px + Math.cos(angle) * 118 - Math.sin(angle) * off, this.py + Math.sin(angle) * 118 + Math.cos(angle) * off, move.reach, 0.95 + i * 0.05, move.power, kind);
      }
    } else if (id === 'ring') {
      for (let i = 0; i < 9; i += 1) {
        const a = (i / 9) * Math.PI * 2;
        this.addHazard(m, this.px + Math.cos(a) * 104, this.py + Math.sin(a) * 78, move.reach, 0.7 + i * 0.07, move.power, kind);
      }
      this.addHazard(m, this.px, this.py, move.reach, 1.5, move.power, kind);
    }
  }

  /** A monster in full rush: hits once, and knocks itself silly on walls and trees. */
  private updateRush(m: ActiveMonster, dt: number) {
    const id = m.move ?? 'charge';
    const move = MOVES[id];
    const total = id === 'leap' ? 0.3 : id === 'charge' ? 0.55 : 0.4;
    const speed = move.reach / total;
    const x = m.x + Math.cos(m.attackAngle) * speed * dt;
    const y = m.y + Math.sin(m.attackAngle) * speed * dt;
    const free = isSeaKind(m.species) ? keepInSea(m.species, x, y, m.radius) : this.resolveWorldCollisions(x, y, Math.max(12, m.radius * 0.7), true, m.species === 'otter');
    m.x = free.x;
    m.y = free.y;
    m.rush = (m.rush ?? 0) - dt;
    if (Math.random() < dt * 40) this.spawnParticle(m.x, m.y + 10, (Math.random() - 0.5) * 40, -14, m.bossId === 'night_alpha' ? '#B9A6FF' : '#D9C6A0', 4, 0.32, 'circle');
    if (Math.hypot(this.petX - m.x, this.petY - m.y) < m.radius + 10) this.hurtPet(m.dmg * move.power);
    const under = this.isClear() && !HOVER[m.species] && id !== 'swoop';
    if (!m.rushHit && !under && Math.hypot(this.px - m.x, this.py - m.y) < m.radius + 16) {
      m.rushHit = true;
      this.damagePlayer(Math.round(m.dmg * move.power), m, m.attackAngle);
    }
    if (Math.hypot(free.x - x, free.y - y) > 3 && id !== 'leap' && !HOVER[m.species]) {
      m.rush = 0;
      m.state = 'stunned';
      m.stateTimer = m.boss ? 1.6 : 1.2;
      sfx.wallSlam();
      this.triggerShake(m.boss ? 7 : 4, 0.2);
      this.triggerEnvImpact(m.x, m.y, 44, 'crack', m.attackAngle);
      this.spawnText(m.x, m.y - 40, this.tr('Dazed', 'Choáng váng'), '#FFE066', true);
    }
  }

  private updateSoundscape(dt: number) {
    let fighting = false;
    let bossNear = false;
    for (const m of this.monsters) {
      if (m.state === 'idle') continue;
      const d = Math.hypot(m.x - this.px, m.y - this.py);
      if (d < 420) fighting = true;
      if (m.boss && d < 620) bossNear = true;
    }
    // In quickly, out slowly, so the drums do not stutter between two monsters
    this.fight = fighting ? Math.min(1, this.fight + dt * 1.6) : Math.max(0, this.fight - dt * 0.22);
    // Catching your breath once the fight is over
    if (this.fight === 0) {
      const maxHp = this.getEffectiveMaxHp();
      if (this.save.hp < maxHp) this.save.hp = Math.min(maxHp, this.save.hp + maxHp * 0.025 * dt);
    }
    this.bossMusic = bossNear ? 3 : Math.max(0, this.bossMusic - dt);

    const zone = this.getZone();
    const evening = this.getEveningGlow();
    const night = evening > 0.5;
    const near = (d: number, reach: number) => Math.max(0, Math.min(1, 1 - d / reach));
    let lava = 0;
    for (const pool of LAVA_POOLS) lava = Math.max(lava, near(Math.hypot(this.px - pool.x, this.py - pool.y) - pool.rx, 260));
    sfx.setScene({
      song:
        this.bossMusic > 0
          ? 'boss'
          : zone === 'cavern'
            ? 'ember'
            : zone === 'frost_cavern' || zone === 'peak'
              ? 'frost'
              : zone === 'forest' || zone === 'pinewood' || zone === 'falls' || zone === 'foothill'
                ? night ? 'forestNight' : 'forest'
                : zone === 'beach' && !night
                  ? 'beach'
                  : night ? 'villageNight' : 'village',
      fight: this.fight,
      evening,
      weather: this.save.weather,
      sea: near(this.px + 200, 420),
      pond: Math.max(
        this.py < -4000 ? near(Math.hypot(this.px - FALLS.x, this.py - FALLS.foot), 900) * 1.6 : 0,
        this.py < -2000 ? near(-getRiverDepth(this.px, this.py), 190) : 0,
        near(Math.hypot(this.px - 810, this.py - 560), 300),
        near(Math.hypot(this.px - LAKE.x, this.py - LAKE.y) - LAKE.rx, 160),
        near(Math.hypot(this.px - 372, this.py - 368), 200)
      ),
      lava,
      cave: getShelter(this.px, this.py),
    });
  }

  /** Stones on their way: `t` is when each hop comes down. */
  private stones: Array<{ hops: Array<{ x: number; y: number; t: number }>; age: number; onLand?: () => void }> = [];
  private strikes: Array<{ x: number; y: number; life: number }> = [];
  /** Wind from the hawk's wings. */
  private gust: Gust | null = null;

  /** An otter's stone goes from one monster to the next. */
  private skipStone(from: { x: number; y: number }, to: ActiveMonster, dmg: number, bounces: number, hit: Set<number>) {
    hit.add(to.id);
    this.stones.push({
      hops: [{ ...from, t: 0 }, { x: to.x, y: to.y, t: 0.2 }],
      age: 0,
      onLand: () => {
        if (to.hp <= 0 || to.tied) return;
        const at = { x: to.x, y: to.y };
        this.applyHitToMonster(to, dmg, 14, 0, 0, Math.atan2(to.y - from.y, to.x - from.x), 60);
        const next = bounces > 1 && this.getPrey(320).filter((m) => !hit.has(m.id) && Math.hypot(m.x - at.x, m.y - at.y) < 150)
          .sort((a, b) => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y))[0];
        if (next) this.skipStone(at, next, dmg * 0.85, bounces - 1, hit);
      },
    });
  }

  private updateGust(dt: number) {
    for (const m of this.monsters) {
      // Drawing breath: the air runs in under the wings
      if (m.move !== 'gust' || m.state !== 'windup' || Math.random() > dt * 60) continue;
      const a = m.attackAngle + (Math.random() - 0.5) * 1.5;
      const d = 90 + Math.random() * 80;
      this.spawnParticle(m.x + Math.cos(a) * d, m.y - 14 + Math.sin(a) * d * 0.8, -Math.cos(a) * d * 2.6, -Math.sin(a) * d * 2.1, Math.random() < 0.5 ? '#F6FDFF' : '#8FB9D6', 4, 0.36, 'square');
    }
    const g = this.gust;
    if (!g) return;
    g.age += dt;
    if (isGustOver(g)) this.gust = null;
    if (g.age >= g.blows) return;
    // Behind a raised guard the hero stands firm
    const push = this.blocking ? 40 : 205;
    const [cos, sin] = [Math.cos(g.angle), Math.sin(g.angle)];
    this.px += cos * push * dt;
    this.py += sin * push * dt;
    // What lies about is torn along: snow up here, now and then a leaf or a stone
    if (Math.random() < dt * 55) {
      const from = 20 + Math.random() * 260;
      const side = (Math.random() - 0.5) * (60 + from * 0.6);
      const loose = Math.random() < 0.25;
      this.spawnParticle(g.x + cos * from - sin * side, g.y + 8 + sin * from + cos * side, cos * (340 + Math.random() * 200), sin * (340 + Math.random() * 200) - 40 - Math.random() * 60, loose ? (Math.random() < 0.5 ? '#6E8F4A' : '#7D7568') : Math.random() < 0.5 ? '#FFFFFF' : '#BFD8E6', loose ? 5 : 4, 0.5, 'square', { gravity: 160, vrot: 9 });
    }
    // Dug in, the ground gives under the heels
    if (Math.random() < dt * 24) this.spawnParticle(this.px + (Math.random() - 0.5) * 16, this.py + 13, cos * 150, sin * 110 - 30, '#D8E4EC', 4, 0.35, 'circle');
  }

  private drawStone(ctx: CanvasRenderingContext2D, s: { hops: Array<{ x: number; y: number; t: number }>; age: number }) {
    const i = Math.max(1, s.hops.findIndex((h) => h.t > s.age));
    const [a, b] = [s.hops[i - 1], s.hops[i]];
    const part = Math.min(1, (s.age - a.t) / (b.t - a.t));
    const x = Math.round(a.x + (b.x - a.x) * part);
    const ground = Math.round(a.y + (b.y - a.y) * part) + 8;
    const y = ground - Math.round(Math.sin(part * Math.PI) * 24 / i) - 6;
    ctx.fillStyle = 'rgba(20, 26, 20, 0.28)';
    ctx.fillRect(x - 4, ground - 1, 8, 3);
    ctx.fillStyle = '#33383C';
    ctx.fillRect(x - 5, y - 3, 10, 6);
    ctx.fillRect(x - 3, y - 5, 6, 10);
    ctx.fillStyle = '#8C969C';
    ctx.fillRect(x - 3, y - 3, 6, 6);
    ctx.fillStyle = '#C3CBCE';
    ctx.fillRect(x - 3, y - 3, 3, 2);
  }

  /** A jagged bolt from the top of the screen down to where it struck. */
  private drawStrike(ctx: CanvasRenderingContext2D, s: { x: number; y: number; life: number }) {
    const seed = Math.floor(s.x + s.y);
    const beat = s.life > 0.12 ? 0 : 1;
    let x = s.x;
    for (let y = s.y + 6, i = 0; y > s.y - 330; y -= 6, i += 1) {
      x += (hash2(i >> 2, seed + beat) - 0.5) * 17;
      const w = s.life > 0.08 ? 4 : 2;
      ctx.fillStyle = '#2F4C74';
      ctx.fillRect(Math.round(x) - w - 2, Math.round(y), w * 2 + 5, 7);
      ctx.fillStyle = '#FFD84A';
      ctx.fillRect(Math.round(x) - w, Math.round(y), w * 2 + 1, 7);
      ctx.fillStyle = '#FFFDF0';
      ctx.fillRect(Math.round(x) - w / 2, Math.round(y), w, 7);
    }
  }

  private updateHazards(dt: number) {
    if (this.chillTimer > 0) this.chillTimer -= dt;
    this.hazards = this.hazards.filter((h) => {
      // A beaten boss takes its spells along
      if (h.owner.hp <= 0) return false;
      h.delay -= dt;
      if (h.delay > 0) return true;
      const look = {
        rock: ['launch', '#E6B255'], fire: ['nova', '#FF7A3D'], ice: ['spirit', '#7CE8FF'], spore: ['spirit', '#C98BE0'], moon: ['spirit', '#C084FC'], bolt: ['spirit', '#FFE27A'], wave: ['launch', '#8FD8F4'], toll: ['spirit', '#D9A6F0'],
      } as const;
      const [kind, color] = look[h.kind];
      this.addSlash({ id: this.entityId++, x: h.x, y: h.y + 4, angle: 0, radius: h.r * 1.1, spread: Math.PI * 2, color, kind, life: 1, maxLife: 1 });
      this.pushLight(h.x, h.y, h.r * 2.2, color, 0.5, 0.35);
      if (h.kind === 'fire' || h.kind === 'rock') this.pushDecal(h.x, h.y, h.kind === 'fire' ? 'scorch' : 'crack', h.r * 0.8, 4, 0, color);
      if (h.kind === 'wave') this.splash(h.x, h.y, 22);
      if (h.kind === 'bolt') this.strikes.push({ x: h.x, y: h.y, life: 0.22 });
      sfx.burst(h.kind, h.x - this.px);
      if (Math.hypot(this.petX - h.x, (this.petY - h.y) / 0.72) < h.r) this.hurtPet(h.dmg);
      if (!this.isClear() && Math.hypot(this.px - h.x, (this.py - h.y) / 0.72) < h.r) {
        this.damagePlayer(h.dmg, null, Math.atan2(this.py - h.y, this.px - h.x));
        if (h.kind === 'ice') this.chillTimer = 1.8;
      }
      return false;
    });
    this.fallen = this.fallen.filter((f) => {
      f.life -= dt * 2.4;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vx *= 0.92;
      f.vy *= 0.92;
      return f.life > 0;
    });
    this.strikes = this.strikes.filter((s) => (s.life -= dt) > 0);
    for (const s of this.stones) s.age += dt;
    const landed = this.stones.filter((s) => s.age >= s.hops[s.hops.length - 1].t);
    this.stones = this.stones.filter((s) => !landed.includes(s));
    // Landing may send the stone on again
    for (const s of landed) s.onLand?.();
  }

  private triggerShake(power: number, time: number) {
    if (!this.shakeEnabled) return;
    // A finished shake must not lend its strength to the next one
    this.shakePower = this.shakeTime > 0 ? Math.max(this.shakePower, power) : power;
    this.shakeTime = Math.max(this.shakeTime, time);
    this.shakeDuration = this.shakeTime;
  }

  private pushDecal(
    x: number,
    y: number,
    kind: 'crack' | 'scorch' | 'bloom',
    radius: number,
    life: number,
    tierRank = 0,
    tintColor?: string
  ) {
    // Deduplicate nearby overlapping decals of the same kind so battleground stays clean & legible
    const existingIdx = this.decals.findIndex(
      (d) => d.kind === kind && Math.hypot(d.x - x, d.y - y) < Math.max(36, radius * 0.65)
    );
    if (existingIdx >= 0) {
      const prev = this.decals[existingIdx];
      prev.x = (prev.x + x) * 0.5;
      prev.y = (prev.y + y) * 0.5;
      prev.radius = Math.max(prev.radius, radius);
      prev.life = Math.max(prev.life, life);
      prev.maxLife = Math.max(prev.maxLife, life);
      prev.tierRank = Math.max(prev.tierRank ?? 0, tierRank);
      if (tintColor) prev.tintColor = tintColor;
      return;
    }
    if (this.decals.length >= 10) this.decals.shift();
    this.decals.push({ x, y, kind, radius, life, maxLife: life, seed: Math.random() * 100, tierRank, tintColor });
  }

  private pushShockwave(
    x: number,
    y: number,
    maxR: number,
    color: string,
    secondaryColor: string,
    life = 0.44,
    lineWidth = 4.5,
    glow = true
  ) {
    if (this.shockwaves.length >= 8) this.shockwaves.shift();
    this.shockwaves.push({
      x,
      y,
      maxR,
      color,
      secondaryColor,
      life,
      maxLife: life,
      lineWidth,
      seed: Math.random() * 100,
      glow,
    });
  }

  private pushRipple(x: number, y: number, maxR = 46) {
    if (this.waterRipples.length >= 18) this.waterRipples.shift();
    this.waterRipples.push({ x, y, life: 0.9, maxLife: 0.9, maxR });
  }

  private triggerEnvImpact(
    x: number,
    y: number,
    radius: number,
    kind: 'wind' | 'fire' | 'crack' | 'bloom',
    angle: number,
    tierRank = 0,
    element?: CardElement
  ) {
    const isRain = this.save.weather === 'rain';
    const isHighTier = tierRank >= 2;
    const isLegend = tierRank >= 3;
    const tierScale = 1 + Math.min(0.45, tierRank * 0.12);

    const elemColors =
      element === 'fire' || kind === 'fire'
        ? { main: '#FF8542', sub: '#FFE082', scorchTint: '#FF8C3B' }
        : element === 'spirit'
        ? { main: '#76B5FF', sub: '#D39BFF', scorchTint: '#7AB8FF' }
        : element === 'earth' || kind === 'crack'
        ? { main: '#E6B255', sub: '#FFF0B8', scorchTint: '#FFB85C' }
        : element === 'nature' || kind === 'bloom'
        ? { main: '#74E086', sub: '#FFE885', scorchTint: '#7EE88E' }
        : { main: '#96F0D8', sub: '#FFFFFF', scorchTint: '#B2F5E5' };

    // 0. Dynamic crisp ground shockwave rings expanding flat across the battlefield
    if (tierRank >= 1 || kind === 'fire' || kind === 'crack') {
      const waveR = radius * (1.02 + tierRank * 0.2);
      this.pushShockwave(
        x,
        y,
        waveR,
        isLegend ? '#FFE885' : elemColors.main,
        elemColors.sub,
        0.38 + tierRank * 0.06,
        3.8 + tierRank * 1.1,
        tierRank >= 2 || kind === 'fire'
      );
      if (isLegend) {
        this.pushShockwave(x, y, waveR * 1.32, '#FFF2B2', elemColors.main, 0.56, 2.2, true);
      }
    }

    // 1. Ground decals (sculpted craters, clean scorch bowls, crisp bloom rings — no messy stacking)
    if (kind === 'crack') {
      this.pushDecal(x, y, 'crack', radius * 0.62 * tierScale, 6.2 + tierRank * 1.1, tierRank, elemColors.scorchTint);
      sfx.crack();
      for (let i = 0; i < 12 + Math.round(tierRank * 3); i += 1) {
        const a = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * (130 + tierRank * 25);
        this.spawnParticle(
          x,
          y,
          Math.cos(a) * spd,
          Math.sin(a) * spd - 20,
          isLegend && i % 4 === 0 ? '#FFE082' : i % 2 === 0 ? '#7D6A52' : '#A89476',
          4.5,
          0.42
        );
      }
    } else if (kind === 'fire') {
      this.pushDecal(
        x,
        y,
        'scorch',
        radius * 0.72 * tierScale,
        isRain ? 4.2 + tierRank * 0.5 : 9.5 + tierRank * 2.2,
        tierRank,
        elemColors.scorchTint
      );
      if (isRain) {
        sfx.sizzle();
        for (let i = 0; i < 10 + Math.round(tierRank * 3); i += 1) {
          this.spawnParticle(x + (Math.random() - 0.5) * radius * 0.8, y + (Math.random() - 0.5) * 26, (Math.random() - 0.5) * 35, -35 - Math.random() * 45, '#EBF7FF', 7, 0.65, 'circle');
        }
      } else {
        for (let i = 0; i < 12 + Math.round(tierRank * 4); i += 1) {
          const a = Math.random() * Math.PI * 2;
          const spd = 45 + Math.random() * (95 + tierRank * 30);
          this.spawnParticle(
            x,
            y,
            Math.cos(a) * spd,
            Math.sin(a) * spd - 30,
            i % 3 === 0 ? '#FFE066' : i % 2 === 0 ? '#FF7D3B' : '#5E534C',
            i % 2 === 0 ? 4.5 : 6,
            0.55 + tierRank * 0.08,
            i % 2 === 0 ? 'ember' : 'circle',
            { gravity: i % 2 === 0 ? -50 : -20, glow: i % 2 === 0 }
          );
        }
      }
    } else if (kind === 'bloom') {
      this.pushDecal(x, y, 'bloom', radius * 0.66 * tierScale, 6.8 + tierRank * 1.1, tierRank, elemColors.scorchTint);
      if (isLegend) {
        this.pushDecal(x, y, 'scorch', radius * 0.42, isRain ? 4.0 : 7.5, tierRank, '#9CF0A6');
      }
      for (let i = 0; i < 8 + Math.round(tierRank * 2); i += 1) {
        const a = Math.random() * Math.PI * 2;
        this.spawnParticle(x + Math.cos(a) * 18, y + Math.sin(a) * 14, Math.cos(a) * 30, -28 - Math.random() * 25, i % 2 === 0 ? '#FFB8D6' : '#8CE89A', 4.5, 0.7, 'petal', { vrot: 6, glow: isHighTier });
      }
    } else if (isHighTier) {
      // High-tier Wind/Spirit elemental spells sear a glowing scorch mark into the battlefield ground!
      this.pushDecal(
        x,
        y,
        'scorch',
        radius * 0.54 * tierScale,
        isRain ? 4.0 : 7.5 + tierRank * 1.6,
        tierRank,
        elemColors.scorchTint
      );
    }

    // 2. Pond water ripples & Koi scatter when skill lands near or over the pond
    const pondDist = Math.hypot((x - 810) / 1.45, y - 560);
    if (pondDist < radius + 72) {
      const rx = Math.max(756, Math.min(864, x));
      const ry = Math.max(526, Math.min(594, y));
      this.pushRipple(rx, ry, 34 + Math.min(34, radius * 0.35));
      for (let i = 0; i < 6; i += 1) {
        this.spawnParticle(rx, ry, (Math.random() - 0.5) * 80, -35 - Math.random() * 55, '#C4EEFF', 3.5, 0.45, 'circle');
      }
    }

    // 3. Push bushes & wildflowers along blast direction + scorch bushes on fire
    const pushDirX = Math.cos(angle);
    for (let i = 0; i < BUSHES.length; i += 1) {
      const [bx, by] = BUSHES[i];
      if (Math.hypot(bx - x, by - y) < radius + 48) {
        const dir = pushDirX !== 0 ? Math.sign(pushDirX) : bx >= x ? 1 : -1;
        this.bushSway[i] = dir * (kind === 'crack' ? 0.36 : 0.3);
        if (kind === 'fire' && !isRain) {
          this.bushBurn[i] = 9.0;
          this.spawnParticle(bx, by - 12, (Math.random() - 0.5) * 28, -42, '#FF8C42', 4.5, 0.55);
          this.spawnParticle(bx, by - 18, (Math.random() - 0.5) * 18, -32, '#5C544F', 6.5, 0.7, 'circle');
        } else {
          this.spawnParticle(bx, by - 10, dir * 55, -26 - Math.random() * 20, '#72C26C', 4, 0.48);
        }
      }
    }
    for (const f of this.flowers) {
      if (Math.hypot(f.x - x, f.y - y) < radius + 44) {
        f.sway = (f.x >= x ? 1 : -1) * 0.42;
      }
    }

    // 4. Shake nearby trees (dropping leaves/blossoms!)
    for (let i = 0; i < TREES.length; i += 1) {
      const t = TREES[i];
      if (this.treeStage[i]) continue;
      if (Math.hypot(t.x - x, t.y - y) < radius + 68) {
        this.treeShake[i] = Math.max(this.treeShake[i], kind === 'crack' ? 1.0 : 0.65);
        const leafColor =
          t.kind === 'cherry' ? '#FFB5C8' : t.kind === 'autumn' ? '#FF944D' : t.kind === 'pine' ? '#5BA36C' : '#8AD175';
        const count = kind === 'crack' ? 7 : 3;
        for (let k = 0; k < count; k += 1) {
          this.spawnParticle(
            t.x + (Math.random() - 0.5) * 48,
            t.y - 68 + Math.random() * 28,
            (Math.random() - 0.5) * 65,
            24 + Math.random() * 35,
            leafColor,
            4.5,
            0.95
          );
        }
      }
    }

    // 5. Sway nearby hanging lanterns
    for (let i = 0; i < LANTERNS.length; i += 1) {
      const l = LANTERNS[i];
      if (Math.hypot(l.x - x, l.y - y) < radius + 82) {
        this.lanternShake[i] = Math.max(this.lanternShake[i], 0.9);
      }
    }

    // 6. Startle perched birds into flight!
    for (const b of this.birds) {
      if (b.state === 'peck' && Math.hypot(b.x - x, b.y - y) < radius + 125) {
        b.state = 'fly';
        const away = Math.atan2(b.y - y, b.x - x);
        b.vx = Math.cos(away) * (105 + Math.random() * 40);
        b.vy = Math.sin(away) * (95 + Math.random() * 30) - 25;
        b.timer = 2.6;
        sfx.flutter();
      }
    }
  }

  private pushLight(x: number, y: number, radius: number, color: string, intensity: number, life: number) {
    if (this.dynamicLights.length >= 14) {
      this.dynamicLights.shift();
    }
    this.dynamicLights.push({ x, y, radius, color, intensity: getSettings().flashes ? intensity : intensity * 0.35, life, maxLife: life });
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    color: string,
    size: number,
    life: number,
    shape: Particle['shape'] = 'square',
    opts?: { gravity?: number; drag?: number; rot?: number; vrot?: number; glow?: boolean }
  ) {
    if (this.particles.length >= 280) {
      this.particles.shift();
    }
    this.particles.push({
      x,
      y,
      vx,
      vy,
      color,
      size,
      life,
      maxLife: life,
      shape,
      gravity: opts?.gravity,
      drag: opts?.drag,
      rot: opts?.rot ?? Math.random() * Math.PI * 2,
      vrot: opts?.vrot,
      glow: opts?.glow,
    });
  }

  private spawnElementalCastBurst(
    x: number,
    y: number,
    angle: number,
    element: CardElement,
    color: string,
    tierRank: number
  ) {
    const baseCount = Math.round(5 + tierRank * 5);
    const isEpic = tierRank >= 2;
    const isLegend = tierRank >= 3;

    // Expanding shock ring for Rare/Epic/Legend casts
    if (tierRank >= 1) {
      this.spawnParticle(
        x,
        y,
        0,
        0,
        isLegend ? '#FFE082' : color,
        14 + tierRank * 10,
        0.26 + tierRank * 0.05,
        'ring',
        { drag: 1, glow: isEpic }
      );
    }

    for (let i = 0; i < baseCount; i += 1) {
      const spread = (Math.random() - 0.5) * (element === 'wind' ? 1.8 : Math.PI * 2);
      const a = element === 'wind' ? angle + spread : Math.random() * Math.PI * 2;
      const spd = (element === 'fire' ? 75 : 62) + Math.random() * (95 + tierRank * 48);

      if (element === 'fire') {
        const useStar = isLegend && i % 4 === 0;
        this.spawnParticle(
          x + (Math.random() - 0.5) * 14,
          y + (Math.random() - 0.5) * 10,
          Math.cos(a) * spd,
          Math.sin(a) * spd - 35,
          useStar ? '#FFF2A8' : i % 2 === 0 ? '#FF8A42' : '#FFD166',
          useStar ? 8 : 5 + tierRank * 0.8,
          0.36 + Math.random() * 0.28,
          useStar ? 'star' : 'ember',
          { gravity: -60, drag: 0.93, glow: true }
        );
      } else if (element === 'nature') {
        const useStar = isEpic && i % 3 === 0;
        this.spawnParticle(
          x + (Math.random() - 0.5) * 18,
          y + (Math.random() - 0.5) * 12,
          Math.cos(a) * spd * 0.85,
          Math.sin(a) * spd * 0.7 - 28,
          useStar ? '#C8FFD0' : i % 2 === 0 ? '#7CE08A' : '#FFB8D6',
          useStar ? 7.5 : 5.5 + tierRank * 0.7,
          0.48 + Math.random() * 0.34,
          useStar ? 'star' : 'petal',
          { gravity: 38, drag: 0.94, vrot: (Math.random() - 0.5) * 9, glow: isEpic }
        );
      } else if (element === 'earth') {
        const useStar = isLegend && i % 4 === 0;
        this.spawnParticle(
          x + (Math.random() - 0.5) * 14,
          y + 6,
          Math.cos(a) * spd * 0.9,
          -65 - Math.random() * (65 + tierRank * 25),
          useStar ? '#FFE082' : i % 2 === 0 ? '#C98F36' : '#8E6234',
          useStar ? 8 : 4.5 + Math.random() * 2.5,
          0.38 + Math.random() * 0.25,
          useStar ? 'star' : 'square',
          { gravity: 280, drag: 0.96, glow: useStar }
        );
      } else if (element === 'spirit') {
        this.spawnParticle(
          x + (Math.random() - 0.5) * 16,
          y + (Math.random() - 0.5) * 14,
          Math.cos(a) * spd,
          Math.sin(a) * spd - 16,
          i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? '#85C1FF' : '#D39BFF',
          5.5 + tierRank * 1.1,
          0.34 + Math.random() * 0.28,
          i % 2 === 0 ? 'star' : 'circle',
          { drag: 0.92, vrot: (Math.random() - 0.5) * 6, glow: true }
        );
      } else {
        // wind
        const usePetal = i % 3 === 0;
        this.spawnParticle(
          x + (Math.random() - 0.5) * 14,
          y + (Math.random() - 0.5) * 10,
          Math.cos(a) * (spd * 1.25),
          Math.sin(a) * (spd * 1.25),
          i % 2 === 0 ? '#E8FFF9' : '#78E0C2',
          usePetal ? 5.5 : 5 + tierRank * 0.8,
          0.26 + Math.random() * 0.2,
          usePetal ? 'petal' : 'ember',
          { drag: 0.92, vrot: (Math.random() - 0.5) * 10, glow: isEpic }
        );
      }
    }

    // Extra golden radiant star halo for Legend cards!
    if (isLegend) {
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI * 2 + Math.random() * 0.5;
        this.spawnParticle(
          x + Math.cos(a) * 12,
          y + Math.sin(a) * 10,
          Math.cos(a) * 130,
          Math.sin(a) * 130 - 15,
          '#FFF4B0',
          9.5,
          0.42,
          'star',
          { drag: 0.9, vrot: 6, glow: true }
        );
      }
    }
  }

  private spawnText(x: number, y: number, text: string, color: string, big = false) {
    // Anti-overlap stacking: nudge vertically away from recent nearby text popups
    let ty = y;
    for (let i = 0; i < 4; i += 1) {
      const collides = this.texts.some((t) => Math.abs(t.x - x) < 52 && Math.abs(t.y - ty) < 15);
      if (!collides) break;
      ty -= 15;
    }
    this.texts.push({ x, y: ty, vy: -38, text, color, life: big ? 0.95 : 0.72, maxLife: big ? 0.95 : 0.72, big });
  }

  private getEveningGlow(): number {
    return getEveningGlowValue(this.save.timeOfDay);
  }

  private resolveWorldCollisions(x: number, y: number, radius: number, _isMonster: boolean, swims = false, over = false, villager = false): { x: number; y: number } {
    let rx = x;
    let ry = y;

    const pushCircle = (cx: number, cy: number, cr: number) => {
      const dx = rx - cx;
      const dy = ry - cy;
      const minD = cr + radius;
      const d2 = dx * dx + dy * dy;
      if (d2 >= minD * minD) return;
      if (d2 < 0.0001) {
        ry = cy + minD;
        return;
      }
      const d = Math.sqrt(d2);
      const push = minD - d;
      rx += (dx / d) * push;
      ry += (dy / d) * push;
    };

    const pushRect = (x1: number, y1: number, x2: number, y2: number) => {
      const nearX = Math.max(x1, Math.min(rx, x2));
      const nearY = Math.max(y1, Math.min(ry, y2));
      const dx = rx - nearX;
      const dy = ry - nearY;
      const d2 = dx * dx + dy * dy;
      if (d2 >= radius * radius) return;
      if (d2 < 0.0001) {
        const left = rx - x1;
        const right = x2 - rx;
        const top = ry - y1;
        const bottom = y2 - ry;
        const m = Math.min(left, right, top, bottom);
        if (m === left) rx = x1 - radius;
        else if (m === right) rx = x2 + radius;
        else if (m === top) ry = y1 - radius;
        else ry = y2 + radius;
        return;
      }
      const d = Math.sqrt(d2);
      const push = radius - d;
      rx += (dx / d) * push;
      ry += (dy / d) * push;
    };

    // High up the hero passes over a house; sinking past its edge it is eased out
    const below = over && !this.flight ? this.getHouseBelow() : null;
    if (below) this.slipping = true;
    let slid = false;
    const ease = (push: () => void) => {
      if (below) return;
      const [ox, oy] = [rx, ry];
      push();
      const far = Math.hypot(rx - ox, ry - oy);
      if (!over || !this.slipping || far < 7) return;
      slid = true;
      rx = ox + ((rx - ox) / far) * 7;
      ry = oy + ((ry - oy) / far) * 7;
    };
    const pushHouse = (x1: number, y1: number, x2: number, y2: number) => ease(() => pushRect(x1, y1, x2, y2));

    // Circle colliders: fountain, well, tree trunks
    pushCircle(372, 366, 36);
    pushCircle(558, 752, 24);
    pushCircle(HEARTH.x, HEARTH.y + 2, 40);
    pushCircle(TOWER.x - 14, TOWER.y - 8, 25);
    pushCircle(TOWER.x + 14, TOWER.y - 8, 25);
    for (const rock of ORE_ROCKS) pushCircle(rock.x, rock.y, 17);
    for (const [wx, wy, wr] of WILD_SOLIDS) pushCircle(wx, wy, wr);
    for (const [fx, fy, fr] of FARM_SOLIDS) pushCircle(fx, fy, fr);
    if (this.save.press) pushCircle(...PRESS_SOLID);
    TREES.forEach((t, i) => {
      // Trunks beside a wall end below the roof; saplings bend
      if (below || this.treeStage[i] === 2) return;
      const r = this.treeStage[i] ? 9 : 13;
      if (over && this.slipping) ease(() => pushCircle(t.x, t.y + 4, r));
      else pushCircle(t.x, t.y + 4, r);
    });
    for (const c of CAVERN_CRYSTALS) {
      pushCircle(c.x, c.y + 4, 14);
    }
    for (const c of FROST_CRYSTALS) {
      pushCircle(c.x, c.y + 4, 14);
    }
    for (const prop of SCENERY) {
      if (over && LOW_PROPS.has(prop.kind)) continue;
      if (prop.solid) pushCircle(prop.x, prop.y - 2, prop.solid);
    }

    // Building AABBs (cottage scales with level, stalls, greenhouse)
    const cottageScale = 1 + (this.save.cottageLevel - 1) * 0.065;
    const cottageHalfW = 142 * cottageScale * 0.39;
    pushHouse(136 - cottageHalfW, 674, 136 + cottageHalfW, 716);
    pushRect(198, 182, 298, 214);
    pushRect(442, 180, 542, 212);
    pushRect(514, 608, 630, 666);
    pushRect(184, 302, 224, 322);
    pushRect(OLD_GATE.x - 62, OLD_GATE.y - 26, OLD_GATE.x + 62, OLD_GATE.y + 2);

    // Timber rail fences (matching visible segments with wide gates)
    if (!over && (_isMonster || !this.canLeap())) {
      for (const [x1, x2, y] of FENCES_H) pushRect(x1, y - 6, x2, y + 6);
      for (const [x, y1, y2] of FENCES_V) pushRect(x - 6, y1, x + 6, y2);
      for (const [x1, y1, x2, y2] of getYardSolids(this.save)) pushRect(x1, y1, x2, y2);
    }
    for (const h of HOUSES) pushHouse(h.x - h.w * 0.44, h.y - 62, h.x + h.w * 0.44, h.y - 4);
    if (!below && over) this.slipping = slid;
    for (const stall of VILLAGE_STALLS) pushRect(stall.x - 50, stall.y - 24, stall.x + 50, stall.y + 4);

    // Ponds: solid water, except where a dock crosses the bank
    const pushWater = (cx: number, cy: number, halfW: number, halfH: number, onDock: boolean) => {
      if (onDock) return;
      const erx = halfW + radius;
      const ery = halfH + radius;
      const nx = (rx - cx) / erx;
      const ny = (ry - cy) / ery;
      const n2 = nx * nx + ny * ny;
      if (n2 >= 1) return;
      if (n2 < 0.0001) {
        ry = cy - ery;
        return;
      }
      const inv = 1 / Math.sqrt(n2);
      rx = cx + nx * inv * erx;
      ry = cy + ny * inv * ery;
    };
    // Only the hero and their pet can swim
    if (_isMonster) pushWater(810, 560, 78, 48, rx >= 780 && rx <= 840 && ry >= 492 && ry <= 546);
    const dockEnd = LAKE.y - LAKE.ry + 48;
    if (ry > LAKE.y - LAKE.ry - 6 && ry < dockEnd + 14 && Math.abs(rx - LAKE.x) < 32) {
      // Stay on the planks once past the bank
      rx = Math.max(LAKE.x - 20, Math.min(LAKE.x + 20, rx));
      ry = Math.min(ry, dockEnd);
    } else if (_isMonster) {
      pushWater(LAKE.x, LAKE.y, LAKE.rx - 6, LAKE.ry - 6, false);
    }
    if (_isMonster && !swims && ry < 0 && !isOnBridge(rx, ry)) {
      const depth = getRiverDepth(rx, ry) + radius;
      if (depth > 0) {
        const out = this.getBank(rx, ry);
        rx += out.x * depth;
        ry += out.y * depth;
      }
    }

    if (rx < -330 && ry >= 0) for (const [sx, sy, sr] of SEA_SOLIDS) pushCircle(sx, sy, sr);
    if (rx < -330 && ry >= 0) for (const [x1, y1, x2, y2] of SEA_RECTS) pushRect(x1, y1, x2, y2);
    // Only the hero and their pet go into the sea
    if (_isMonster && !villager && ry >= 0) rx = Math.max(rx, getShorelineX(ry) + 14 + radius);
    const freed = escapeRock(rx, ry);
    rx = freed.x;
    ry = freed.y;
    eachCaveBlock(rx, ry, radius, pushRect);
    // Keep monsters out of the peaceful beach/town west side
    if (_isMonster && !villager && rx < 640 && ry >= 0) rx = 640;

    return { x: rx, y: ry };
  }

  private canClimb(): boolean {
    return this.riding && this.getActivePet()?.species === 'goat';
  }

  private canLeap(): boolean {
    return this.riding && this.getActivePet()?.species === 'sheep';
  }

  private isOverFence(): boolean {
    const { px, py } = this;
    return FENCES_H.some(([x1, x2, y]) => px > x1 - 14 && px < x2 + 14 && Math.abs(py - y) < 24)
      || FENCES_V.some(([x, y1, y2]) => py > y1 - 14 && py < y2 + 14 && Math.abs(px - x) < 24);
  }

  /** A golem at full tilt throws aside whatever stands in the way. */
  private ram() {
    const pet = this.getActivePet();
    if (pet?.species !== 'golem') return;
    if (!this.save.openings?.includes('rubble') && Math.hypot(RUBBLE.x - this.px, RUBBLE.y - this.py) < 84) {
      this.save.openings = [...(this.save.openings ?? []), 'rubble'];
      setRubbleCleared(true);
      sfx.wallSlam();
      this.triggerShake(7, 0.3);
      for (let i = 0; i < 34; i += 1) this.spawnParticle(RUBBLE.x + (Math.random() - 0.5) * 70, RUBBLE.y - 8, (Math.random() - 0.5) * 230, -60 - Math.random() * 170, ['#69747B', '#87918F', '#A7AFA8'][i % 3], 5 + (i % 3) * 2, 0.8, 'circle');
      this.showToast(this.tr('The way is clear, and stays so', 'Mở được lối tắt rồi, từ giờ đi thẳng luôn'), 'gold');
      this.callbacks.onSaveChange({ ...this.save });
    }
    for (const m of [...this.monsters]) {
      if (m.hp <= 0 || m.tied || this.rammed.has(m.id) || Math.hypot(m.x - this.px, m.y - this.py) > m.radius + 30) continue;
      this.rammed.add(m.id);
      this.applyHitToMonster(m, (16 + pet.level * 3.6) * getTraitEffect(pet, 'damage'), 30, 0, 0, Math.atan2(this.dashDy, this.dashDx), 320);
      this.triggerShake(4, 0.14);
    }
  }

  /** Pets take half of what the hero would. Out of health, one goes to rest and the next steps in. */
  private hurtPet(rawDmg: number) {
    const pet = this.getActivePet();
    // Whatever lands on the two of them together is the hero's to take
    if (!pet || this.riding || this.petHurtAt + 0.6 > this.elapsed) return;
    this.petHurtAt = this.elapsed;
    const dmg = Math.max(1, Math.round(rawDmg * 0.5 * getTraitEffect(pet, 'hurt')));
    pet.hp = Math.max(0, getPetHp(pet) - dmg);
    this.spawnText(this.petX, this.petY - 26, `-${dmg}`, '#FFB38A');
    if (pet.hp > 0) return;
    this.dismount();
    this.petShield = 0;
    this.save.activePetUid = pickActive(this.save);
    this.save.hp = Math.min(this.save.hp, this.getEffectiveMaxHp());
    const next = this.getActivePet();
    this.showToast(
      next
        ? this.tr(`${pet.nickname} needs rest, ${next.nickname} steps in`, `${pet.nickname} mệt rồi, ${next.nickname} vào thay`)
        : this.tr(`${pet.nickname} needs rest. It will be fine by morning.`, `${pet.nickname} mệt rồi. Sáng mai nó khỏe lại.`),
      'warn'
    );
    this.callbacks.onSaveChange({ ...this.save });
  }

  private damagePlayer(rawDmg: number, attacker: ActiveMonster | null, fromAngle: number) {
    if (this.invulnTimer > 0) return;
    this.stopWork();

    const activePet = this.getActivePet();
    const sheepDef = activePet?.species === 'sheep' ? 0.82 : activePet?.species === 'golem' && (activePet.evolutionStage ?? 0) >= 2 ? 0.85 : 1.0;
    const ironCard = this.getEquippedPassiveCard('pas_iron_guard');
    const ironScale = this.getPassiveScale(ironCard);
    const ironDef = ironCard ? Math.max(0.68, 1 - 0.16 * ironScale) : 1.0;

    if (this.blocking) {
      const sinceBlock = this.elapsed - this.blockStartTime;
      const baseParryWin = this.save.weapon === 'sword' ? 0.34 : 0.3;
      const parryWindow = baseParryWin + (ironCard ? Math.min(0.16, 0.07 * ironScale) : 0);
      const isPerfect = sinceBlock <= parryWindow;
      if (isPerfect) {
        // Forgiving, super satisfying Perfect Block!
        this.save.perfectBlocks += 1;
        this.advanceQuest('perfect_block');
        this.parryBuffTimer = 3.2;
        this.invulnTimer = 0.35;
        const stamGain = 28 + (ironCard ? Math.round(12 * ironScale) : 0);
        this.stamina = Math.min(getHeroMaxStamina(this.save), this.stamina + stamGain);
        sfx.perfectBlock();
        this.hitstop = 0.068;
        this.zoomPunch = Math.max(this.zoomPunch, 0.055);
        this.triggerShake(5.5, 0.16);
        this.triggerEnvImpact(this.px, this.py, 76, 'wind', fromAngle + Math.PI);
        this.spawnText(this.px, this.py - 32, this.tr('Parry!', 'Phản đòn!'), '#FFE066', true);
        this.addSlash({
          id: this.entityId++,
          x: this.px,
          y: this.py,
          angle: 0,
          radius: 44,
          spread: Math.PI * 2,
          color: '#FFE066',
          kind: 'parry',
          life: 0.28,
          maxLife: 0.28,
        });
        if (attacker) {
          attacker.state = 'stunned';
          attacker.stateTimer = 1.45;
          attacker.vx += Math.cos(fromAngle + Math.PI) * 140;
          attacker.vy += Math.sin(fromAngle + Math.PI) * 140;
        }
        return;
      }

      const blockFactor = this.save.weapon === 'sword' ? 0.22 : 0.28;
      const reduced = Math.max(1, Math.round(rawDmg * blockFactor * sheepDef * ironDef));
      this.save.hp = Math.max(1, this.save.hp - reduced);
      this.stamina = Math.max(0, this.stamina - 10);
      this.invulnTimer = 0.22;
      sfx.block();
      this.spawnText(this.px, this.py - 22, this.tr(`Block -${reduced}`, `Đỡ -${reduced}`), '#A6CEF7');
      return;
    }

    const full = Math.max(1, Math.round(rawDmg * sheepDef * ironDef));
    const soaked = Math.min(this.petShield, full);
    this.petShield -= soaked;
    if (soaked === full) {
      this.invulnTimer = 0.4;
      sfx.block();
      this.spawnText(this.px, this.py - 22, this.tr('Shielded', 'Khiên đỡ'), '#8FE0FF');
      return;
    }
    const dmg = full - soaked;
    this.save.hp -= dmg;
    if (this.aboard) this.hurtHull(8);
    // Knocked out of the hands on its way up; once falling it falls
    if (this.blow && !this.blow.struck && !isCommitted(this.blow)) {
      this.dropBlow();
      this.attackCooldown = 0.25;
    }
    this.dismount();
    this.hitFlash = getSettings().flashes ? 0.18 : 0;
    this.hurtFlash = 1.0;
    this.invulnTimer = 0.55;
    this.triggerShake(4.5, 0.14);
    sfx.hit(false);
    this.spawnText(this.px, this.py - 22, `-${dmg}`, '#FF7D7D', true);

    if (this.save.hp <= 0) {
      const lost = Math.min(Math.floor(this.save.gold * 0.1), 40 * this.save.level);
      this.save.gold -= lost;
      this.save.hp = this.getEffectiveMaxHp();
      this.knockoutFade = 1.0;
      this.blow = null;
      this.jump = null;
      this.roof = null;
      this.flight = null;
      this.hazards = [];
      this.projectiles = [];
      this.chillTimer = 0;
      sfx.faint();
      // Whoever won goes home to rest
      for (const m of this.monsters) {
        m.state = 'idle';
        m.rush = 0;
        if (m.boss) {
          m.hp = m.maxHp;
          m.phase2 = false;
          this.dismissHelpers(m);
        }
      }
      // In the valley, by the closest fire that burns
      const fires = (this.py < 0 ? CAMPS : this.px < -330 ? [SEA_FIRE] : []).filter((c) => this.save.camps?.includes(c.id));
      const fire = fires.sort((a, b) => Math.abs(a.y - this.py) - Math.abs(b.y - this.py))[0];
      this.leaveBoat();
      this.px = fire ? fire.x + 34 : TOWN_SPAWN.x;
      this.py = fire ? fire.y + 26 : TOWN_SPAWN.y;
      this.petX = this.px - 36;
      this.petY = this.py + 8;
      if (fire === SEA_FIRE) this.moorNear(this.px, this.py);
      this.blocking = false;
      this.mouseDownLeft = false;
      this.mouseDownRight = false;
      this.invulnTimer = 1.6;
      this.heroEmote = { glyph: 'Zzz', color: '#D8E6FF', life: 1.8, maxLife: 1.8 };
      this.snapCamera();
      this.callbacks.onSaveChange({ ...this.save });
      const place = fire ? fire.name : (['town', 'làng'] as const);
      this.showToast(
        lost > 0
          ? this.tr(`You fainted and woke up at ${place[0]}, ${lost} gold lighter`, `Bạn ngất đi và tỉnh lại ở ${place[1]}, rơi mất ${lost} vàng`)
          : this.tr(`You fainted and woke up at ${place[0]}`, `Bạn ngất đi và tỉnh lại ở ${place[1]}`),
        'warn'
      );
    }
  }

  private update(dt: number) {
    this.elapsed += dt;
    if (this.gains.length) this.gains = this.gains.map((g) => ({ ...g, left: g.left - dt })).filter((g) => g.left > 0);
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast = null;
    } else if (this.news.length) {
      const { text, tone } = this.news.shift()!;
      this.showToast(text, tone);
    }
    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.zoomPunch > 0) this.zoomPunch = Math.max(0, this.zoomPunch - dt * 0.28);
    if (this.hurtFlash > 0) this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.2);
    if (this.hitComboTimer > 0) {
      this.hitComboTimer -= dt;
      if (this.hitComboTimer <= 0) this.hitCombo = 0;
    }
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      // Non-blocking hitstop: keep shockwaves and floating feedback alive while bodies freeze momentarily
      this.shockwaves = this.shockwaves.filter((sw) => {
        sw.life -= dt * 0.45;
        return sw.life > 0;
      });
      this.texts = this.texts.filter((t) => {
        t.life -= dt * 0.35;
        t.y += t.vy * dt * 0.25;
        return t.life > 0;
      });
      return;
    }
    if (this.slowMoTimer > 0) {
      this.slowMoTimer -= dt;
      dt *= 0.28;
    }

    if (this.indoors) {
      this.updateIndoors(dt, this.indoors);
      return;
    }
    if (this.nameCard && (this.nameCard.left -= dt) <= 0) this.nameCard = null;
    if (this.meeting) {
      this.updateMeeting(dt);
      return;
    }
    if (this.feast) {
      this.updateFeast(dt);
      return;
    }
    if (this.vista) {
      if (this.doorFade > 0) this.doorFade = Math.max(0, this.doorFade - dt * 1.6);
      const { x, y } = this.getMoveVector();
      const { look } = this.vista.view;
      // A turned phone or a resized window needs a new picture
      if (Math.abs(look.w / look.h - this.wide / this.tall) > 0.03) Object.assign(this.vista, this.paintView());
      if (Math.hypot(x, y) > 0.3) this.standUp();
      return;
    }
    if (this.doorFade > 0) this.doorFade = Math.max(0, this.doorFade - dt * 3.2);

    // Update decaying environmental decals, ripples, tree shakes, scorched bushes & lanterns
    const isRain = this.save.weather === 'rain';
    this.decals = this.decals.filter((d) => {
      d.life -= isRain && d.kind === 'scorch' ? dt * 1.9 : dt;
      const dTier = d.tierRank ?? 0;
      if (d.kind === 'scorch' && d.life > 1.2 && Math.random() < dt * (isRain ? 2.8 : 1.6 + dTier * 0.7)) {
        this.spawnParticle(
          d.x + (Math.random() - 0.5) * d.radius * 1.15,
          d.y + (Math.random() - 0.5) * d.radius * 0.58,
          (Math.random() - 0.5) * 16,
          -22 - Math.random() * (24 + dTier * 6),
          isRain ? '#E6F5FF' : Math.random() < 0.5 ? d.tintColor ?? '#FF9233' : '#6A615B',
          isRain ? 5 : 3.2 + (dTier >= 2 ? 0.8 : 0),
          0.52,
          !isRain && dTier >= 2 && Math.random() < 0.4 ? 'ember' : 'circle',
          { glow: !isRain && dTier >= 2 }
        );
      }
      return d.life > 0;
    });
    this.shockwaves = this.shockwaves.filter((sw) => {
      sw.life -= dt;
      return sw.life > 0;
    });
    this.waterRipples = this.waterRipples.filter((r) => {
      r.life -= dt;
      return r.life > 0;
    });
    for (let i = 0; i < this.treeShake.length; i += 1) {
      if (this.treeShake[i] > 0) this.treeShake[i] = Math.max(0, this.treeShake[i] - dt * 1.9);
    }
    for (let i = 0; i < this.bushBurn.length; i += 1) {
      if (this.bushBurn[i] > 0) {
        this.bushBurn[i] = Math.max(0, this.bushBurn[i] - (isRain ? dt * 2.2 : dt));
        if (Math.random() < dt * 1.6) {
          const [bx, by] = BUSHES[i];
          this.spawnParticle(bx + (Math.random() - 0.5) * 18, by - 14, (Math.random() - 0.5) * 12, -26, isRain ? '#EBF7FF' : '#69625C', 4.5, 0.55, 'circle');
        }
      }
    }
    for (let i = 0; i < this.lanternShake.length; i += 1) {
      if (this.lanternShake[i] > 0) this.lanternShake[i] = Math.max(0, this.lanternShake[i] - dt * 1.6);
    }

    // Smooth crossfade when weather transitions mid-day or at dawn
    if (this.weatherBlend < 1) {
      this.weatherBlend = Math.min(1, this.weatherBlend + dt * 0.45);
    }
    const settle = (now: number, active: boolean, rise: number, fall: number) =>
      Math.max(0, Math.min(1, now + (active ? dt / rise : -dt / fall)));
    this.wetness = settle(this.wetness, this.save.weather === 'rain', 7, 22);
    this.snowCover = settle(this.snowCover, this.save.weather === 'snow', 14, 18);

    this.passTime(dt);

    // Rain automatically keeps all crops happily watered & sparks gentle pond ripples
    if (this.save.weather === 'rain') {
      const unlockedPlots = COTTAGE_UPGRADES[this.save.cottageLevel - 1]?.plots ?? 6;
      for (let i = 0; i < unlockedPlots; i += 1) {
        if (this.save.plots[i].cropId) this.save.plots[i].watered = true;
      }
      this.weatherRippleTimer -= dt;
      if (this.weatherRippleTimer <= 0) {
        this.weatherRippleTimer = 0.22 + Math.random() * 0.28;
        this.pushRipple(765 + Math.random() * 90, 530 + Math.random() * 64, 10 + Math.random() * 8);
      }
    }

    // Active cooking meal buff countdown
    if (this.save.activeMealBuff) {
      this.save.activeMealBuff.remainingSec -= dt;
      if (this.save.activeMealBuff.remainingSec <= 0) {
        this.save.activeMealBuff = null;
        const maxHp = this.getEffectiveMaxHp();
        if (this.save.hp > maxHp) this.save.hp = maxHp;
        this.showToast(this.tr('Meal buff wore off', 'Món ăn hết tác dụng'), 'info');
        this.callbacks.onSaveChange({ ...this.save });
      }
    }

    // Fishing bobber + active reel-in gauge oscillation when a fish bites
    if (this.fishingState !== 'idle') {
      if (!this.castSpot || Math.hypot(this.px - this.castSpot.fromX, this.py - this.castSpot.fromY) > 30) {
        this.fishingState = 'idle';
      } else {
        this.fishingTimer -= dt;
        if (this.fishingState === 'waiting' && this.fishingTimer <= 0) {
          this.hookFish();
        } else if (this.fishingState === 'bite') {
          const fight = this.hooked ? FISH_META[this.hooked.id].fight : 0;
          // A wild one turns when it likes
          if (Math.random() < dt * Math.max(0, fight - 0.4) * 2.2) this.fishingReelDir *= -1;
          this.fishingReelCursor += this.fishingReelDir * dt * (0.75 + fight * 0.75);
          if (this.fishingReelCursor >= 0.96) {
            this.fishingReelCursor = 0.96;
            this.fishingReelDir = -1;
          } else if (this.fishingReelCursor <= 0.04) {
            this.fishingReelCursor = 0.04;
            this.fishingReelDir = 1;
          }
          if (this.fishingTimer <= 0) this.loseFish();
        }
      }
    }

    // Sleep dawn fade, knockout fade & hero emote decay
    if (this.sleepFade > 0) this.sleepFade = Math.max(0, this.sleepFade - dt * 0.62);
    if (this.knockoutFade > 0) this.knockoutFade = Math.max(0, this.knockoutFade - dt * 0.9);
    if (this.heroEmote) {
      this.heroEmote.life -= dt;
      if (this.heroEmote.life <= 0) this.heroEmote = null;
    }

    // Dash afterimage ghost fade & spawn trail
    this.dashGhosts = this.dashGhosts.filter((g) => {
      g.life -= dt;
      return g.life > 0;
    });
    if (this.dashTimer > 0 && !this.riding && Math.random() < dt * 28) {
      this.dashGhosts.push({
        x: this.px,
        y: this.py,
        facingLeft: Math.cos(this.pFacing) < -0.15,
        key: 'heroAttack',
        life: 0.22,
        maxLife: 0.22,
      });
    }

    // Forest mini-boss, Cavern boss & Frost boss respawn timers
    const curLang = this.save.language ?? 'en';
    if (this.bossRespawnTimer > 0) {
      this.bossRespawnTimer -= dt;
      if (this.bossRespawnTimer <= 0) {
        this.spawnBoss('forest');
        this.showToast(t(curLang, 'Elder Moss Golem has awakened in the Hunting Woods!', 'Golem Rêu Cổ đã thức tỉnh trong Rừng Săn!'), 'warn');
        sfx.bossAlert();
      }
    }
    if (this.cavernBossRespawnTimer > 0) {
      this.cavernBossRespawnTimer -= dt;
      if (this.cavernBossRespawnTimer <= 0) {
        this.spawnBoss('cavern');
        this.showToast(t(curLang, 'Emberclaw Behemoth has awakened in Ember Cavern!', 'Quái Thú Vuốt Lửa đã thức tỉnh trong Hang Lửa!'), 'warn');
        sfx.bossAlert();
      }
    }
    if (this.frostBossRespawnTimer > 0) {
      this.frostBossRespawnTimer -= dt;
      if (this.frostBossRespawnTimer <= 0) {
        this.spawnBoss('frost');
        this.showToast(t(curLang, 'Glacier Warden has awakened in Frost Cavern!', 'Kẻ Canh Băng đã thức tỉnh trong Hang Băng!'), 'warn');
        sfx.bossAlert();
      }
    }
    if (this.hawkRespawnTimer > 0 && (this.hawkRespawnTimer -= dt) <= 0) {
      this.spawnBoss('summit');
      if (this.py < VALLEY_TOP) {
        this.showToast(this.tr('The Storm Hawk is back on the summit!', 'Chim Ưng Bão đã về lại đỉnh núi!'), 'warn');
        sfx.bossAlert();
      }
    }
    // Night Mini-Boss: Moonfang Alpha stalks deep Hunting Woods once per night, retreats at dawn
    const phaseNow = getDayPhase(this.save.timeOfDay);
    if (phaseNow.isNight && this.nightMiniBossSpawnedNight !== this.save.dayCount) {
      this.nightMiniBossSpawnedNight = this.save.dayCount;
      this.spawnBoss('night_alpha');
      this.showToast(
        t(curLang, 'Moonfang Alpha appeared in deep Hunting Woods!', 'Sói Nanh Trăng đã xuất hiện trong Rừng Săn!'),
        'warn'
      );
      sfx.bossAlert();
    } else if (!phaseNow.isNight) {
      const alphaIdx = this.monsters.findIndex((m) => m.boss && m.bossId === 'night_alpha');
      if (alphaIdx >= 0) {
        const a = this.monsters[alphaIdx];
        for (let i = 0; i < 12; i += 1) {
          this.spawnParticle(a.x, a.y, (Math.random() - 0.5) * 60, -Math.random() * 60, '#C084FC', 4, 0.55);
        }
        this.monsters.splice(alphaIdx, 1);
      }
    }

    // Timers
    if (this.attackCooldown > 0) this.attackCooldown -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.tameCooldown > 0) this.tameCooldown -= dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (this.swingTimer > 0) this.swingTimer -= dt;
    if (this.heroPoseTimer > 0) {
      this.heroPoseTimer = Math.max(0, this.heroPoseTimer - dt);
      if (this.heroPoseTimer <= 0) this.heroPose = 'none';
    }
    if (this.parryBuffTimer > 0) this.parryBuffTimer -= dt;
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) {
        this.comboCursor = 0;
        this.lastActionId = null;
        this.lastElement = null;
        this.lastSynergy = null;
        this.rhythmActive = false;
      }
    }
    if (this.rhythmActive) {
      this.rhythmElapsed += dt;
      if (this.rhythmElapsed > this.rhythmPeriod) {
        this.rhythmActive = false;
      }
    }

    // Per-card cooldowns & low-stamina warning decay
    if (this.lowStamWarnCd > 0) this.lowStamWarnCd -= dt;
    for (const [uid, rem] of this.cardCooldowns) {
      const next = rem - dt;
      if (next <= 0) this.cardCooldowns.delete(uid);
      else this.cardCooldowns.set(uid, next);
    }

    this.updateBlow(dt);

    // Delayed aimed heavy slams (crisp anticipation windup -> massive impact!)
    if (this.pendingSlams.length > 0) {
      const remaining: typeof this.pendingSlams = [];
      for (const ps of this.pendingSlams) {
        ps.delay -= dt;
        if (ps.delay <= 0) {
          if (ps.isFire) {
            this.addSlash({
              id: this.entityId++,
              x: ps.x,
              y: ps.y,
              angle: 0,
              radius: ps.radius,
              spread: Math.PI * 2,
              color: ps.color,
              kind: 'nova',
              life: 0.44 + ps.tierRank * 0.03,
              maxLife: 0.44 + ps.tierRank * 0.03,
              seed: Math.random() * 100,
              tierRank: ps.tierRank,
            });
          }
          this.spawnElementalCastBurst(ps.x, ps.y, ps.angle, ps.element, ps.color, ps.tierRank + 0.4);
          this.pushLight(ps.x, ps.y, ps.radius * 1.45, ps.isFire ? '#FF9442' : '#FFE082', 0.46 + ps.tierRank * 0.08, 0.42);
          this.triggerShake(5.5 + ps.tierRank * 1.1, 0.2);
          this.zoomPunch = Math.max(this.zoomPunch, 0.048 + ps.tierRank * 0.008);
          this.hitstop = Math.max(this.hitstop, 0.048 + ps.tierRank * 0.006);
          this.releasing = Boolean(ps.heavy);
          this.damageEnemiesInArc(
            0,
            ps.radius,
            Math.PI * 2,
            ps.baseDmg,
            ps.critPct,
            ps.lifesteal,
            ps.seedDrop,
            190,
            ps.isFire ? 'burn' : 'stun',
            ps.x,
            ps.y,
            ps.element,
            GROUND_SQUASH
          );
          this.releasing = false;
          this.triggerEnvImpact(ps.x, ps.y, ps.radius, ps.isFire ? 'fire' : 'crack', ps.angle, ps.tierRank, ps.element);
        } else {
          remaining.push(ps);
        }
      }
      this.pendingSlams = remaining;
    }

    // Stamina regen (slower while blocking; boosted by Hào Quang Suối Ngọc card)
    const maxStam = getHeroMaxStamina(this.save);
    const activeAuraCard = this.getEquippedAuraCard();
    const activeAura = activeAuraCard && isPassiveCardAction(activeAuraCard.actionId) ? activeAuraCard.actionId : null;
    const auraScale = this.getPassiveScale(activeAuraCard);
    const staffRegenBonus = this.getEquippedRelicId() === 'storm_staff' ? 1.2 : 1.0;
    const regen = (this.blocking ? 9 : 30) * (activeAura === 'aura_spring' ? 1 + Math.min(0.35, 0.16 * auraScale) : 1.0) * staffRegenBonus * (this.juiceTimer > 0 ? JUICE_REGEN : 1);
    this.juiceTimer = Math.max(0, this.juiceTimer - dt);
    if (this.ferried && this.isFarOut()) {
      // Even an otter tires out there
      this.stamina = Math.max(0, this.stamina - (maxStam / 10) * dt);
      if (this.stamina <= 0) this.dismount();
    } else if (!this.swimming && !this.surfing && !this.flight) this.stamina = Math.min(maxStam, this.stamina + regen * dt);
    if (this.spareBreath > 0 && this.stamina < maxStam * 0.5) {
      const give = Math.min(this.spareBreath, 45 * dt);
      this.spareBreath -= give;
      this.stamina += give;
    }

    // Periodic Aura skill pulses (Ember burn ring / Spring heal pulse scaled by card tier/level)
    if (activeAura === 'aura_ember' || activeAura === 'aura_spring') {
      this.auraTickTimer += dt;
      if (activeAura === 'aura_ember' && this.auraTickTimer >= 1.2 && !this.sit) {
        this.auraTickTimer = 0;
        let hitAny = false;
        for (const m of [...this.monsters]) {
          if (Math.hypot(m.x - this.px, m.y - this.py) <= 110 + m.radius) {
            hitAny = true;
            const bDmg = Math.max(4, Math.round((5 + this.save.level * 1.6) * auraScale));
            m.hp -= bDmg;
            m.burnTimer = Math.max(m.burnTimer ?? 0, 1.8);
            m.burnTick = Math.min(m.burnTick ?? 0.6, 0.6);
            this.spawnText(m.x, m.y - 28, `-${bDmg}`, '#FF9248');
            this.spawnParticle(m.x, m.y, (Math.random() - 0.5) * 40, -34, '#FF7D3B', 4, 0.35, 'ember', { glow: true });
            if (m.hp <= 0) this.handleMonsterDefeated(m, 0);
          }
        }
        if (hitAny) {
          this.pushLight(this.px, this.py, 118, '#FF7D3B', 0.24, 0.28);
        }
      } else if (activeAura === 'aura_spring' && this.auraTickTimer >= 4.0) {
        this.auraTickTimer = 0;
        const maxHp = this.getEffectiveMaxHp();
        if (this.save.hp < maxHp) {
          const healAmt = Math.max(3, Math.round(maxHp * Math.min(0.06, 0.028 * auraScale)));
          this.save.hp = Math.min(maxHp, this.save.hp + healAmt);
          this.spawnText(this.px, this.py - 32, `+${healAmt} HP`, '#6CE08A');
          for (let i = 0; i < 4; i += 1) {
            this.spawnParticle(
              this.px + (Math.random() - 0.5) * 26,
              this.py + 4,
              (Math.random() - 0.5) * 18,
              -32 - Math.random() * 18,
              '#8CEB9F',
              4,
              0.5,
              'star'
            );
          }
        }
      }
    }

    // Input Buffer execution (crisp zero-dropped-input combat feel!)
    if (this.bufferedAction) {
      this.bufferedAction.timer -= dt;
      const ba = this.bufferedAction;
      if (ba.type === 'dash' && this.dashCooldown <= 0 && this.dashTimer <= 0 && !isCommitted(this.blow)) {
        this.bufferedAction = null;
        this.triggerDash();
      } else if (ba.type === 'jump' && this.dashTimer <= 0 && !isCommitted(this.blow) && (!this.jump || this.jump.phase === 'land')) {
        this.bufferedAction = null;
        this.triggerJump();
      } else if (ba.type === 'card' && ba.slot !== undefined && this.attackCooldown <= 0 && !this.blocking) {
        const uid = this.save.presets[this.save.activePreset][ba.slot];
        const card = uid ? this.save.cards.find((c) => c.uid === uid) : null;
        if (!card || (this.cardCooldowns.get(card.uid) ?? 0) <= 0) {
          this.bufferedAction = null;
          this.triggerManualCard(ba.slot);
        }
      } else if (ba.type === 'attack' && this.attackCooldown <= 0 && !this.blocking) {
        this.bufferedAction = null;
        this.performAttack();
      } else if (ba.timer <= 0) {
        this.bufferedAction = null;
      }
    }

    // Held left-click keeps chaining combo smoothly!
    if (this.mouseDownLeft && this.attackCooldown <= 0 && !this.blocking) {
      this.performAttack();
    }

    // Player movement
    const from = { x: this.px, y: this.py };
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.px += this.dashDx * 440 * dt;
      this.py += this.dashDy * 440 * dt;
      this.pMoveAmp = Math.max(0, this.pMoveAmp - dt * 5);
      if (this.riding) this.ram();
    } else if (this.flight) {
      this.steerFlight(this.flight, dt);
    } else if (this.aboard) {
      this.steerBoat(dt);
    } else {
      const move = this.drill || this.plunge > 0 || this.sit || (this.jump?.dive && (this.jump.phase === 'air' || this.jump.t < STUCK)) ? { x: 0, y: 0 } : this.jump?.push ?? this.getMoveVector();
      const baseSpeed = getHeld(this.save).walk * (this.blow && !(this.jump && this.jump.phase !== 'land') ? getBlowWalk(this.blow.t) : 1);
      if (this.blow && this.blow.t >= DROP && this.blow.t < TOUCH) {
        // One step into it
        this.px += Math.cos(this.blow.angle) * 100 * dt;
        this.py += Math.sin(this.blow.angle) * 75 * dt;
      }
      const windSpeedMul = activeAura === 'aura_wind' ? 1 + Math.min(0.24, 0.12 * auraScale) : 1.0;
      const mealSpeedMul = 1 + (this.save.activeMealBuff?.speedPct ?? 0) / 100;
      const chill = this.chillTimer > 0 ? 0.62 : 1;
      const leaping = !this.jump ? 1 : this.jump.phase === 'air' ? 1.26 : 0.7;
      const mount = this.riding ? this.getActivePet() : null;
      const speed = (this.washed ? 0 : this.swimming ? getSwimming(getWaterLevel(this.save, 'swim')).speed : this.blocking ? 105 : mount ? 210 * (mount.species === 'goat' && isOnCliff(this.px, this.py) ? 0.62 : MOUNTS[mount.species].speed) : baseSpeed) * windSpeedMul * mealSpeedMul * getStatBonus(this.save).speed * chill * leaping;
      this.px += move.x * speed * dt;
      this.py += move.y * speed * dt;
      if (move.x !== 0 || move.y !== 0) {
        this.heroIdleTime = 0;
        this.backwards = Math.cos(this.pFacing) < -0.15 ? move.x > 0.2 : move.x < -0.2;
        const prevBobSign = this.lastBobSign;
        this.pBob += dt * 12;
        const curBobSign = Math.sin(this.pBob) >= 0 ? 1 : -1;
        this.lastBobSign = curBobSign;
        this.pMoveAmp = Math.min(1, this.pMoveAmp + dt * 9);
        // Tactile surface-aware footsteps synced to stride peaks
        if (curBobSign !== prevBobSign && this.pMoveAmp > 0.4 && !this.swimming && !this.surfing && !this.jump) {
          const onBridge = isOnBridge(this.px, this.py) || this.px >= 780 && this.px <= 840 && this.py >= 492 && this.py <= 546;
          const onPlaza = this.px >= 150 && this.px <= 590 && this.py >= 200 && this.py <= 480;
          const cave = getCave(this.px, this.py);
          sfx.footstep(
            this.roof
              ? 'stone'
              : onBridge || isOnJetty(this.px, this.py) || this.isOnLakeDock() || this.isNearBeachPier()
              ? 'wood'
              : this.wading ? 'water'
              : cave
                ? cave === 'frost' ? 'snow' : 'stone'
                : onPlaza
                  ? 'cobble'
                  : this.snowCover > 0.4 || getSnowline(this.py) > 0.5
                    ? 'snow'
                    : this.py < CLIFFS[1].foot ? 'stone' : this.px < 60 ? 'sand' : 'grass'
          );
        }
        // Subtle sunlit footstep dust puffs while walking briskly
        if (this.pMoveAmp > 0.65 && !this.swimming && !this.wading && !this.surfing && !this.jump && Math.random() < dt * 7.5) {
          this.spawnParticle(
            this.px + (Math.random() - 0.5) * 10,
            this.py + 12 - this.getFloor(),
            -move.x * 16 + (Math.random() - 0.5) * 12,
            -8 - Math.random() * 8,
            Math.random() < 0.5 ? '#F5E7C1' : '#E2D0A4',
            3,
            0.28
          );
        }
      } else {
        this.heroIdleTime += dt;
        // Smoothly settle back onto ground shadow so hero never floats when stopped
        this.pMoveAmp = Math.max(0, this.pMoveAmp - dt * 8);
      }
    }

    setRubbleCleared(Boolean(this.save.openings?.includes('rubble')));
    this.updateDig(dt);
    this.updateSwim(dt);
    this.updateGust(dt);
    this.updateSeat(dt);
    if (!this.indoors) this.noteForFriends({ at: { x: this.px, y: this.py } });
    // The better the fire burns, the more good it does to stand by it
    if (this.isByHearth(120) && !this.getPrey(260).length) this.save.hp = Math.min(this.getEffectiveMaxHp(), this.save.hp + this.getEffectiveMaxHp() * 0.012 * getHearthLevel(this.save) * dt);
    this.waterRings = this.waterRings.filter((r) => (r.life -= dt * 1.3) > 0);
    // Resolve smooth solid collisions & clamp player within world bounds (including west Sunset Beach & pier)
    const pCol = this.flight ? { x: this.px, y: this.py } : this.resolveWorldCollisions(this.px, this.py, 15, false, false, this.isAloft());
    if (this.save.tutorial === 0) {
      const { x, y } = this.getMoveVector();
      this.guideWalked += Math.hypot(x, y) * dt;
      if (this.guideWalked > 0.5) this.finishStep('walk');
    }
    const out = pCol.x < -276 && pCol.y > -60;
    this.px = Math.max(pCol.y < 0 && !out ? WORLD_MIN_X : SEA_MIN_X + 60, Math.min(WORLD_WIDTH - 46, pCol.x));
    this.py = Math.max(out ? SEA_TOP : -Infinity, Math.min(out ? SEA_BOTTOM : WORLD_HEIGHT - 44, pCol.y));
    this.updateSea(dt);
    if (!this.aboard && !this.goOverFalls(dt)) Object.assign(this, this.toHero(keepInValley(this.px, this.py, 15, this.canClimb(), Boolean(this.flight))));
    if (this.plunge <= 0 && !this.aboard && !this.swimming && this.drill?.kind !== 'hop' && !this.isAloft()) this.stayInShallows(from, dt);
    this.updateFlight(dt);
    this.updateJump(dt);
    this.updateBell(dt);
    this.updateSit(dt);
    this.updateLesson(dt);
    this.updateFlyover(dt);
    this.updateWood(dt);

    this.fadeTrees(dt);

    this.updateSoundscape(dt);

    // Update living world details: butterflies, startled birds, reactive bushes/flowers, NPC chatter
    this.updateLivingWorld(dt);

    // Update facing toward mouse in zoomed world space
    if (this.dig || this.chop || this.planting || this.gather || this.sit || (this.blow && this.blow.t < READY)) {
      // Eyes on the work
    } else if (this.pointerAim) {
      const { x: wx, y: wy } = this.screenToWorld(this.mouseX, this.mouseY);
      this.pFacing = Math.atan2(wy - this.py, wx - this.px);
    } else if (this.swingTimer <= 0 && !this.blocking) {
      const move = this.getMoveVector();
      if (move.x !== 0 || move.y !== 0) this.pFacing = Math.atan2(move.y, move.x);
    }

    this.passFarmTime(dt * HOURS_PER_SECOND);
    const dayPhase = getDayPhase(this.save.timeOfDay);
    const weatherMeta = WEATHER_META[this.save.weather];

    // It waits lying down in the boat
    if (this.aboard) Object.assign(this, { petX: this.px - 24, petY: this.py });
    else this.updatePet(dt);

    // Update Monsters & Respawns (faster at night, rain & fog!)
    const respawnRate = weatherMeta.spawnRateMul * dayPhase.spawnRateMul;
    for (let i = 0; i < this.spawnCooldowns.length; i += 1) {
      if (this.spawnCooldowns[i] > 0) {
        this.spawnCooldowns[i] -= dt * respawnRate;
        if (this.spawnCooldowns[i] <= 0) {
          this.spawnMonsterAtSlot(i);
        }
      }
    }
    // Bonus roaming monsters during night or dense fog
    if (dayPhase.isNight || this.save.weather === 'fog') {
      this.nightSpawnTimer -= dt;
      if (this.nightSpawnTimer <= 0) {
        this.nightSpawnTimer = 14 + Math.random() * 8;
        const nonBossCount = this.monsters.filter((m) => !m.boss).length;
        const cap = SPAWN_POINTS.length + (dayPhase.isNight ? 3 : 2);
        if (nonBossCount < cap) {
          const forestSlots = SPAWN_POINTS.map((sp, idx) => ({ sp, idx })).filter((x) => x.sp.zone === 'forest');
          const pick = forestSlots[Math.floor(Math.random() * forestSlots.length)];
          if (pick) this.spawnMonsterAtSlot(pick.idx);
        }
      }
    }
    this.updateSeaSpawns(dt);
    this.updateMonsters(dt);
    this.checkMeeting();
    this.updateHazards(dt);

    // Update Projectiles
    this.updateProjectiles(dt);

    // Update Drops
    this.updateDrops(dt);

    this.ageEffects(dt);

    this.seaView = Math.max(0, Math.min(1, this.seaView + (this.isOut() ? dt : -dt) / 1.4));
    // Smooth Stardew / Dimraeth-style follow camera with gentle zoom & subtle cursor look-ahead
    this.camZoom += (this.targetZoom - this.camZoom) * Math.min(1, dt * 10);
    const lookX = this.pointerAim ? ((this.mouseX / Math.max(1, this.wide)) - 0.5) * 44 : 0;
    const lookY = this.pointerAim ? ((this.mouseY / Math.max(1, this.tall)) - 0.5) * 28 : 0;
    const to = this.getCameraAt(this.px + lookX, this.py + lookY);
    this.camX += (to.x - this.camX) * Math.min(1, dt * 9);
    this.camY += (to.y - this.camY) * Math.min(1, dt * 9);

    this.tickSaveAndHud(dt);
  }

  /** Where the camera stands to have a spot in the middle, without showing what lies past the edge of the world. */
  private getCameraAt(x: number, y: number): { x: number; y: number } {
    const viewW = this.wide / this.camZoom;
    const viewH = this.tall / this.camZoom;
    const maxX = Math.max(WORLD_MIN_X, WORLD_WIDTH - viewW);
    const ease = this.seaView * this.seaView * (3 - 2 * this.seaView);
    const at = (min: number) => Math.max(min, Math.min(maxX, x - viewW / 2));
    const maxY = Math.max(0, WORLD_HEIGHT - viewH);
    return {
      x: WORLD_WIDTH - WORLD_MIN_X > viewW || ease > 0 ? at(WORLD_MIN_X) + (at(SEA_MIN_X) - at(WORLD_MIN_X)) * ease : (WORLD_MIN_X + WORLD_WIDTH - viewW) / 2,
      y: maxY > 0 ? Math.max(NORTH_TOP, Math.min(maxY, y - viewH / 2)) : (WORLD_HEIGHT - viewH) / 2,
    };
  }

  /** Thins out any tree the hero or a boss is standing behind. */
  private fadeTrees(dt: number) {
    const step = Math.min(1, dt * 9);
    const bosses = this.monsters.filter((m) => m.boss && Math.hypot(m.x - this.px, m.y - this.py) < 420);
    const fade = (alpha: number, x: number, y: number, height: number) => {
      const hides = (hx: number, hy: number, wide: number) => hy < y && hy > y - height + 6 && Math.abs(hx - x) < height * 0.52 + wide;
      const shown = !this.flight && hides(this.px, this.py, 0);
      const boss = bosses.find((m) => hides(m.x, m.y, m.radius * 0.6));
      const to = boss && this.meeting ? 0 : shown || boss ? 0.38 : 1;
      return alpha + (to - alpha) * step;
    };
    TREES.forEach((tree, i) => {
      this.treeAlpha[i] = fade(this.treeAlpha[i], tree.x, tree.y, this.treeStage[i] ? 0 : treeHeight(tree.kind));
    });
    PALM_TREES.forEach((palm, i) => {
      this.palmAlpha[i] = fade(this.palmAlpha[i], palm.x, palm.y, 142 * palm.scale);
    });
  }

  private ageEffects(dt: number) {
    this.slashes = this.slashes.filter((s) => {
      s.life -= dt;
      return s.life > 0;
    });
    if (this.weaponGlowTimer > 0) this.weaponGlowTimer = Math.max(0, this.weaponGlowTimer - dt);
    this.dynamicLights = this.dynamicLights.filter((dl) => {
      dl.life -= dt;
      return dl.life > 0;
    });
    this.particles = this.particles.filter((p) => {
      p.life -= dt;
      if (p.gravity) p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const d = Math.pow(p.drag ?? 0.94, dt * 60);
      p.vx *= d;
      p.vy *= d;
      if (p.vrot) p.rot = (p.rot ?? 0) + p.vrot * dt;
      return p.life > 0;
    });
    this.texts = this.texts.filter((t) => {
      t.life -= dt;
      t.y += t.vy * dt;
      t.vy *= Math.pow(0.95, dt * 60);
      return t.life > 0;
    });
  }

  private meeting: Meeting | null = null;
  /** The name on the screen, and for how much longer. */
  private nameCard: { boss: BossId; left: number } | null = null;

  /** A boss notices the hero. Hit from afar first, it has no time for manners. */
  private checkMeeting() {
    if (this.indoors || this.drill || this.flight || this.plunge > 0 || this.isAloft() || this.dashTimer > 0 || this.save.hp <= 0) return;
    const boss = this.monsters.find((m) => m.bossId && !m.met && Math.hypot(this.px - m.x, this.py - m.y) < 240
      && Math.hypot(this.px - m.homeX, this.py - m.homeY) < 360 && this.isSameGround(m));
    if (!boss?.bossId) return;
    boss.met = true;
    if (boss.hp < boss.maxHp) return;
    const id = getMeetId(boss.bossId);
    if (this.save.openings?.includes(id)) {
      boss.state = 'recover';
      boss.stateTimer = 0.6;
      this.roar(boss);
      return;
    }
    this.save.openings = [...(this.save.openings ?? []), id];
    this.meeting = { boss, t: 0 };
    boss.state = 'idle';
    boss.move = undefined;
    this.mouseDownLeft = false;
    this.setBlockingState(false);
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  private roar(m: ActiveMonster) {
    const { hazard } = BOSSES[m.bossId!];
    const color = HAZARD_COLOR[hazard];
    this.nameCard = { boss: m.bossId!, left: 2.2 };
    sfx.bossAlert();
    sfx.monster(m.species, 'attack', m.x - this.px, true);
    this.triggerShake(8, 0.7);
    for (const [reach, life] of [[70, 0.5], [120, 0.7], [180, 0.95]]) this.pushShockwave(m.x, m.y + 8, reach, color, '#FFF1D0', life, 4);
    this.triggerEnvImpact(m.x, m.y + 6, 74, m.species === 'hawk' ? 'wind' : 'crack', 0);
    this.pushLight(m.x, m.y - 30, 260, color, 0.9, 0.9);
    for (let i = 0; i < 26; i += 1) {
      const a = (i / 26) * Math.PI * 2;
      const push = 110 + Math.random() * 90;
      this.spawnParticle(m.x + Math.cos(a) * 20, m.y + 6 + Math.sin(a) * 9, Math.cos(a) * push, Math.sin(a) * push * 0.5 - 24, i % 3 ? color : '#E6D6B0', 4 + (i % 3), 0.6, 'square', { gravity: 120 });
    }
    this.pushHud();
  }

  private updateMeeting(dt: number) {
    const scene = this.meeting!;
    const { boss } = scene;
    const was = scene.t;
    scene.t += dt;
    const passed = (at: number) => was < at && scene.t >= at;
    if (passed(RISE_AT) && boss.species !== 'hawk') {
      sfx.thud();
      this.triggerShake(3, 0.5);
      for (let i = 0; i < 10; i += 1) this.spawnParticle(boss.x + (Math.random() - 0.5) * 60, boss.y + 10, (Math.random() - 0.5) * 50, -20 - Math.random() * 30, '#CDB88C', 4, 0.7, 'circle');
    }
    if (passed(ROAR_AT)) this.roar(boss);
    // The hero finishes the step or the swing, and looks up
    this.pMoveAmp = Math.max(0, this.pMoveAmp - dt * 8);
    this.swingTimer = Math.max(0, this.swingTimer - dt);
    this.heroPoseTimer = Math.max(0, this.heroPoseTimer - dt);
    if (this.heroPoseTimer <= 0) this.heroPose = 'none';
    this.pFacing = Math.atan2(boss.y - this.py, boss.x - this.px);
    // Something of its own hangs in the air around it
    if (scene.t > RISE_AT && Math.random() < dt * 22) {
      this.spawnParticle(boss.x + (Math.random() - 0.5) * 90, boss.y + 8, (Math.random() - 0.5) * 14, -30 - Math.random() * 30, HAZARD_COLOR[BOSSES[boss.bossId!].hazard], 3, 0.9);
    }
    this.ageEffects(dt);
    this.fadeTrees(dt);
    this.shockwaves = this.shockwaves.filter((w) => (w.life -= dt) > 0);
    const back = scene.t >= BACK_AT;
    this.camZoom += (this.targetZoom * (back ? 1 : 1.22) - this.camZoom) * Math.min(1, dt * 4);
    const to = back ? this.getCameraAt(this.px, this.py) : this.getCameraAt(boss.x, boss.y - 34);
    this.camX += (to.x - this.camX) * Math.min(1, dt * 5.5);
    this.camY += (to.y - this.camY) * Math.min(1, dt * 5.5);
    if (scene.t >= MEETING_TIME) this.endMeeting();
    this.tickSaveAndHud(dt);
  }

  private endMeeting() {
    const { boss } = this.meeting!;
    this.meeting = null;
    // Both get a breath before it starts
    boss.state = 'recover';
    boss.stateTimer = 0.45;
    this.invulnTimer = Math.max(this.invulnTimer, 0.8);
    this.pushHud();
  }

  /** Whether a press was for the scene. It is over at once, or not yet ready to be. */
  private skipMeeting(): boolean {
    if (!this.meeting) return false;
    if (this.meeting.t >= SKIP_FROM) this.endMeeting();
    return true;
  }

  /** Crops grow and the pets on the farm work. Without `hour` it is now, and what they finish shows. */
  private passFarmTime(hours: number, hour?: number) {
    const now = hour === undefined ? getHour(this.save.timeOfDay) : hour >= 28 ? hour - 24 : hour;
    this.growCrops(hours, now);
    const bottles = runPress(this.save, hours, getPressHand(this.save, now) ? 2 : 1);
    const done = runFarm(this.save, hours, now);
    if (hour !== undefined) return;
    if (bottles && !this.indoors && this.py > 0 && Math.hypot(PRESS.x - this.px, PRESS.y - this.py) < 620) {
      sfx.farmPop();
      for (let i = 0; i < 6; i += 1) this.spawnParticle(PRESS.x + 16, PRESS.y - 8, (i - 2.5) * 18, -36 - Math.random() * 20, '#FFE7A3', 4, 0.45, 'star');
    }
    this.farm.update(hours / HOURS_PER_SECOND, this.save, now);
    if (this.indoors) return;
    for (const round of done) {
      if (round.pet.species === 'wisp') continue;
      const at = this.farm.cheer(round);
      if (!at || Math.hypot(at.x - this.px, at.y - this.py) > 420) continue;
      if (round.pet.species === 'slime') {
        for (let i = 0; i < 8; i += 1) this.spawnParticle(at.x + (Math.random() - 0.5) * 34, at.y - 22, (Math.random() - 0.5) * 20, 50, '#7EC4FF', 4, 0.4, 'circle');
      } else if (round.got === 'dust') {
        this.spawnParticle(at.x - 16, at.y - 10, -30, -50, '#C78BFF', 5, 0.5, 'star', { glow: true });
      } else for (let i = 0; i < 5; i += 1) this.spawnParticle(at.x, at.y - 8, (Math.random() - 0.5) * 60, -30 - Math.random() * 30, '#FFE7A3', 4, 0.45, 'star');
    }
  }

  /** Crops grow faster when watered, in kind weather and by day. */
  private growCrops(hours: number, hour: number) {
    // Over a usual day weather and light come to about 1.18, so growHours holds on average
    const rate = WEATHER_META[this.save.weather].cropMul * getDayPhase(this.save.timeOfDay).cropMul / 1.18 * getGrowthHelp(this.save, hour) * (hasKnack(this.save, 'farm', 'five', 0) ? 1.2 : 1);
    const unlockedPlots = COTTAGE_UPGRADES[this.save.cottageLevel - 1]?.plots ?? 6;
    for (const plot of this.save.plots.slice(0, unlockedPlots)) {
      if (!plot.cropId || plot.progress >= 1) continue;
      plot.progress = Math.min(1, plot.progress + (hours / CROP_META[plot.cropId].growHours) * (plot.watered ? 1 : DRY_GROWTH) * rate);
    }
  }

  private tickSaveAndHud(dt: number) {
    this.saveTimer += dt;
    if (this.saveTimer >= 4.0) {
      this.saveTimer = 0;
      writeSave(this.save);
    }
    this.hudTimer += dt;
    if (this.hudTimer >= 0.14) {
      this.hudTimer = 0;
      this.pushHud();
    }
  }

  private updatePet(dt: number) {
    const pet = this.getActivePet();
    if (!pet) return;

    // Expressive pet emotions: affectionately cuddles with heart/note when idle, drifts Zzz at twilight
    if (this.petEmote) {
      this.petEmote.life -= dt;
      if (this.petEmote.life <= 0) this.petEmote = null;
    }
    this.petEmoteCooldown -= dt;
    if (this.heroIdleTime > 2.2 && !this.petEmote && this.petEmoteCooldown <= 0) {
      const evening = this.getEveningGlow();
      if (evening > 0.45 && this.heroIdleTime > 4.5) {
        this.petEmote = { glyph: 'Zzz', color: '#D8E6FF', life: 2.2, maxLife: 2.2 };
        this.petEmoteCooldown = 6.0;
      } else {
        const isHeart = Math.random() < 0.65;
        this.petEmote = {
          glyph: isHeart ? '♥' : '♪',
          color: isHeart ? '#FF7AA8' : '#FFE066',
          life: 1.7,
          maxLife: 1.7,
        };
        sfx.emote();
        this.petEmoteCooldown = 7.5 + Math.random() * 4;
      }
    }

    if (pet.hp !== undefined && this.elapsed - this.petHurtAt > 5) {
      pet.hp = Math.min(getPetMaxHp(pet), pet.hp + getPetMaxHp(pet) * 0.02 * dt);
    }

    if (this.flight) {
      // Tucked away under the cape until they land
      this.petX = this.px;
      this.petY = this.py;
      return;
    }
    if (this.riding) {
      const moving = this.pMoveAmp > 0.2 || this.dashTimer > 0;
      this.petX = this.px;
      this.petY = this.py;
      if (moving) {
        this.petWalked += 125 * dt;
        this.petWalkedAt = this.elapsed;
        this.petBob += dt * 9;
      }
      this.leap += ((this.canLeap() && this.isOverFence() ? 1 : 0) - this.leap) * Math.min(1, dt * 13);
      return;
    }

    const cuddleOffset = this.heroIdleTime > 2.2 ? 28 : 42;
    const work = this.getPunchSpot();
    const targetX = work ? work.x : this.px - Math.cos(this.pFacing) * cuddleOffset;
    // Waits by the door while the hero is on the roof
    const targetY = work ? work.y : this.roof ? this.roof.front + 26 : this.py - Math.sin(this.pFacing) * (cuddleOffset * 0.72) + 12;
    const d = Math.hypot(targetX - this.petX, targetY - this.petY);
    if (d > 10) {
      const speed = d > 180 ? 290 : 175;
      const nx = this.petX + ((targetX - this.petX) / d) * speed * dt;
      const ny = this.petY + ((targetY - this.petY) / d) * speed * dt;
      const resolved = this.resolveWorldCollisions(nx, ny, 13, false);
      // Keeps a lively pace without its feet turning into a blur
      this.petWalked += Math.min(speed * dt, 90 * dt);
      this.petWalkedAt = this.elapsed;
      // Held up by a fence or a wall: it finds its own way round and turns up at the hero's side
      const gained = Math.hypot(resolved.x - this.petX, resolved.y - this.petY);
      this.petStuck = d > 80 && gained < speed * dt * 0.5 ? this.petStuck + dt : 0;
      this.petX = resolved.x;
      this.petY = resolved.y;
      if (this.petStuck > 1 || d > 700) {
        this.petStuck = 0;
        this.petX = this.px;
        this.petY = this.roof ? targetY : this.py + 6;
      }
      this.petBob += dt * 9;
    }

    this.petActionTimer -= dt;
    if (this.petActionTimer > 0) return;

    const stage = (pet.evolutionStage ?? 0) as 0 | 1 | 2;
    const lang = this.save.language ?? 'en';
    const power = getTraitEffect(pet, 'damage') * (hasKnack(this.save, 'care', 'ten', 0) ? 1.15 : 1);

    if (pet.species === 'slime') {
      // Auto-water nearby dry plots or heal player (stronger + brief shield wave when evolved)
      let acted = false;
      const unlockedPlots = COTTAGE_UPGRADES[this.save.cottageLevel - 1]?.plots ?? 6;
      for (let i = 0; i < unlockedPlots; i += 1) {
        const plot = this.save.plots[i];
        const pos = getFarmPlotPosition(i);
        if (plot.cropId && !plot.watered && Math.hypot(pos.x - this.petX, pos.y - this.petY) < 190 + stage * 45) {
          plot.watered = true;
          this.spawnText(pos.x, pos.y - 16, t(lang, 'Pet watered!', 'Pet tưới cây!'), '#7EC4FF');
          acted = true;
          break;
        }
      }
      if (!acted) {
        const maxHp = this.getEffectiveMaxHp();
        if (this.save.hp < maxHp * (stage >= 2 ? 0.95 : 0.85)) {
          const heal = Math.round((6 + pet.level * 2) * (stage === 2 ? 2.2 : stage === 1 ? 1.65 : 1));
          this.save.hp = Math.min(maxHp, this.save.hp + heal);
          this.spawnText(this.px, this.py - 20, `+${heal} HP`, '#9BF0BA');
          if (stage >= 2) {
            this.addSlash({
              id: this.entityId++,
              x: this.px,
              y: this.py,
              angle: 0,
              radius: 56,
              spread: Math.PI * 2,
              color: '#9BF0BA',
              kind: 'healSmall',
              life: 0.4,
              maxLife: 0.4,
            });
          }
        }
      }
      if (stage >= 2 && this.getPrey(260).length) this.raiseShield(12 + pet.level * 2);
      this.petActionTimer = stage >= 2 ? 3.2 : 4.2;
    } else if (pet.species === 'mushroom') {
      // Pull nearby drops directly to player (+ bonus gold & stun spores when evolved)
      const range = 210 + stage * 95;
      for (const drop of this.drops) {
        if (Math.hypot(drop.x - this.px, drop.y - this.py) < range) drop.called = true;
      }
      if (stage >= 2) {
        const stunTarget = this.getPrey(155)[0];
        if (stunTarget && stunTarget.state !== 'stunned') {
          this.applyHitToMonster(stunTarget, (8 + pet.level * 2) * power, 10, 0, 0, 0, 40, 'stun', 'nature');
        }
      }
      this.petActionTimer = stage >= 1 ? 1.2 : 1.6;
    } else if (pet.species === 'sheep') {
      // Cloud Sheep restores hero stamina + frost slow pulse when evolved
      const maxStam = getHeroMaxStamina(this.save);
      this.stamina = Math.min(maxStam, this.stamina + 14 + stage * 10);
      if (stage >= 1) {
        const chillR = stage >= 2 ? 150 : 105;
        for (const m of this.monsters) {
          if (Math.hypot(m.x - this.px, m.y - this.py) < chillR) {
            m.slowTimer = Math.max(m.slowTimer ?? 0, 2.2 + stage * 0.8);
          }
        }
      }
      if (stage >= 2 && this.getPrey(260).length) this.raiseShield(16 + pet.level * 2);
      this.petActionTimer = stage >= 2 ? 2.4 : 3.2;
    } else if (pet.species === 'fox' || pet.species === 'golem') {
      const target = this.getPrey(220 + stage * 35)[0];
      if (target) {
        this.petActedAt = this.elapsed;
        const a = Math.atan2(target.y - this.petY, target.x - this.petX);
        if (pet.species === 'fox') {
          const bolts = stage >= 2 ? 3 : stage === 1 ? 2 : 1;
          for (let b = 0; b < bolts; b += 1) {
            const off = bolts > 1 ? (b / (bolts - 1) - 0.5) * 0.28 : 0;
            this.projectiles.push({
              id: this.entityId++,
              fromPlayer: true,
              x: this.petX,
              y: this.petY,
              vx: Math.cos(a + off) * 340,
              vy: Math.sin(a + off) * 340,
              dmg: (10 + pet.level * 4 + pet.bonusDmg * 0.6) * (1 + stage * 0.22) * power,
              radius: stage >= 2 ? 10 : 8,
              color: stage >= 2 ? '#C084FC' : '#FF9248',
              kind: 'fire',
              life: 0.82,
              maxLife: 0.82,
              hitIds: new Set(),
              pierce: stage >= 2,
              critBonus: 10 + stage * 6,
              statusEffect: stage >= 1 ? 'burn' : undefined,
              element: 'fire',
            });
          }
        } else {
          this.addSlash({
            id: this.entityId++,
            x: target.x,
            y: target.y,
            angle: 0,
            radius: 36 + stage * 14,
            spread: Math.PI * 2,
            color: stage >= 2 ? '#FFD166' : stage === 1 ? '#7CE8FF' : '#9AE17B',
            kind: 'ring',
            life: 0.32,
            maxLife: 0.32,
          });
          this.applyHitToMonster(target, (12 + pet.level * 3) * (1 + stage * 0.35) * power, 10 + stage * 5, 0, 0, a, 70 + stage * 28, 'stun', 'earth');
        }
        this.petActionTimer = stage >= 2 ? 1.9 : 2.4;
      } else {
        this.petActionTimer = 0.6;
      }
    } else if (pet.species === 'bat') {
      const prey = this.getPrey(190).slice(0, stage >= 2 ? 2 : 1);
      for (const m of prey) {
        this.applyHitToMonster(m, (11 + pet.level * 3.4) * (1 + stage * 0.3) * power, 14, 0, 0, Math.atan2(m.y - this.petY, m.x - this.petX), 40);
      }
      if (prey.length) {
        this.petX = prey[0].x;
        this.petY = prey[0].y - 8;
        const heal = 3 + pet.level + stage * 3;
        this.save.hp = Math.min(this.getEffectiveMaxHp(), this.save.hp + heal);
        this.spawnText(this.px, this.py - 20, `+${heal}`, '#9BF0BA');
      }
      this.petActionTimer = prey.length ? 2.6 : 0.6;
    } else if (pet.species === 'otter') {
      const prey = this.getPrey(230)[0];
      if (prey) {
        this.petActedAt = this.elapsed;
        this.skipStone({ x: this.petX, y: this.petY }, prey, (11 + pet.level * 3.6 + pet.bonusDmg * 0.5) * (1 + stage * 0.2) * power, [2, 3, 5][stage], new Set());
      }
      this.petActionTimer = prey ? 2.3 : 0.6;
    } else if (pet.species === 'goat') {
      const prey = this.getPrey(170)[0];
      if (prey) {
        this.petActedAt = this.elapsed;
        const a = Math.atan2(prey.y - this.petY, prey.x - this.petX);
        this.petX = prey.x - Math.cos(a) * 22;
        this.petY = prey.y - Math.sin(a) * 22;
        const hit = stage >= 2 ? this.getPrey(260).filter((m) => m === prey || Math.hypot(m.x - prey.x, m.y - prey.y) < 90) : [prey];
        for (const m of hit) this.applyHitToMonster(m, (13 + pet.level * 3.8) * (1 + stage * 0.28) * power, 14, 0, 0, a, 300 + stage * 70, stage >= 1 ? 'stun' : undefined, 'earth');
        sfx.wallSlam();
      }
      this.petActionTimer = prey ? 2.7 : 0.6;
    } else if (pet.species === 'wisp') {
      const prey = this.getPrey(230)[0];
      if (prey) {
        const a = Math.atan2(prey.y - this.petY, prey.x - this.petX);
        for (let i = 0; i <= stage; i += 1) {
          const off = (i - stage / 2) * 0.22;
          this.projectiles.push({
            id: this.entityId++, fromPlayer: true, x: this.petX, y: this.petY - 8,
            vx: Math.cos(a + off) * 280, vy: Math.sin(a + off) * 280,
            dmg: (9 + pet.level * 3.6 + pet.bonusDmg * 0.5) * (1 + stage * 0.2) * power, radius: 9, color: '#8FE0FF', kind: 'orb',
            life: 1, maxLife: 1, hitIds: new Set(), pierce: stage >= 2, critBonus: 10, statusEffect: 'slow', element: 'spirit',
          });
        }
      }
      this.petActionTimer = prey ? 2.8 : 0.6;
    } else {
      this.petActionTimer = 3.0;
    }
  }

  /** Monsters within reach of the hero, the closest to the pet first. */
  private getPrey(range: number): ActiveMonster[] {
    return this.monsters
      .filter((m) => m.hp > 0 && !m.tied && !(m.state === 'idle' && !m.boss && (this.sit || m.calm)) && Math.hypot(m.x - this.px, m.y - this.py) < range && this.isSameGround(m))
      .sort((a, b) => Math.hypot(a.x - this.petX, a.y - this.petY) - Math.hypot(b.x - this.petX, b.y - this.petY));
  }

  /** Every pulse rebuilds a third of the shield. */
  private raiseShield(most: number) {
    this.petShield = Math.max(this.petShield, Math.min(most, this.petShield + most / 3));
  }

  /** Cave monsters stay in their cave, and forest ones outside. */
  private isSameGround(m: ActiveMonster): boolean {
    return getCave(m.homeX, m.homeY) === getCave(this.px, this.py);
  }

  private updateMonsters(dt: number) {
    for (const m of [...this.monsters]) {
      if (m.tied) {
        this.updateTied(m, m.tied, dt);
        continue;
      }
      // Nothing far off needs to be thought about until somebody comes near
      if (m.state === 'idle' && !m.boss && !m.astray && !m.flee && !m.burnTimer && !m.lift && Math.hypot(m.vx, m.vy) < 1 && Math.hypot(m.x - this.px, m.y - this.py) > 1500) {
        m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.06 * dt);
        continue;
      }
      m.bobPhase += dt * 4.5;
      const covered = Math.hypot(m.x - (m.lastX ?? m.x), m.y - (m.lastY ?? m.y));
      m.walking = covered > 8 * dt;
      if (m.walking) m.walked = (m.walked ?? 0) + Math.min(covered, 6);
      m.lastX = m.x;
      m.lastY = m.y;
      if (m.hitFlash > 0) m.hitFlash -= dt;
      if (m.lift && (m.lift -= dt) <= 0) {
        m.lift = 0;
        sfx.land();
        for (let i = 0; i < 6; i += 1) this.spawnParticle(m.x + (i - 2.5) * 6, m.y + 12, (i - 2.5) * 30, -16 - Math.random() * 14, '#E6D3A8', 3.4, 0.3, 'circle', { drag: 0.88 });
      }
      if (m.wallSlamCd && m.wallSlamCd > 0) m.wallSlamCd -= dt;
      if (m.bowlingCd && m.bowlingCd > 0) m.bowlingCd -= dt;
      if (m.slowTimer && m.slowTimer > 0) m.slowTimer -= dt;
      if (m.steady && m.steady > 0) m.steady -= dt;
      if (m.elementMarkTimer && m.elementMarkTimer > 0) {
        m.elementMarkTimer -= dt;
        if (m.elementMarkTimer <= 0) m.elementMark = null;
      }

      // Burn damage over time (faster cooling in rain!)
      if (m.burnTimer && m.burnTimer > 0) {
        m.burnTimer -= this.save.weather === 'rain' ? dt * 1.8 : dt;
        m.burnTick = (m.burnTick ?? 0.5) - dt;
        if (Math.random() < dt * 7) {
          this.spawnParticle(
            m.x + (Math.random() - 0.5) * m.radius,
            m.y - 6,
            (Math.random() - 0.5) * 20,
            -26 - Math.random() * 24,
            this.save.weather === 'rain' ? '#EBF7FF' : Math.random() < 0.5 ? '#FF9233' : '#FF5A36',
            3.5,
            0.35,
            'circle'
          );
        }
        if (m.burnTick <= 0) {
          m.burnTick = 0.65;
          const bDmg = Math.max(3, Math.round(4 + this.save.level * 1.4));
          m.hp -= bDmg;
          this.spawnText(m.x, m.y - 24, `-${bDmg}`, '#FF8A4C');
          if (m.hp <= 0) {
            this.handleMonsterDefeated(m, 0);
            continue;
          }
        }
      }

      // Damping knockback velocity & detect Wall Slam / Bowling collisions!
      const speedBefore = Math.hypot(m.vx, m.vy);
      const preX = m.x + m.vx * dt;
      const preY = m.y + m.vy * dt;
      const knockbackDamping = Math.pow(0.86, dt * 60);
      m.vx *= knockbackDamping;
      m.vy *= knockbackDamping;

      // Resolve obstacle collision & keep monsters inside their home hunting ground
      const atSea = isSeaKind(m.species);
      const hold = (x: number, y: number) => (isSeaKind(m.species) ? keepInSea(m.species, x, y, m.radius) : this.resolveWorldCollisions(x, y, Math.max(12, m.radius * 0.72), true, m.species === 'otter'));
      const mc1 = hold(preX, preY);
      const isCavernMon = m.homeX >= 1560 && m.homeY < 865 || m.bossId === 'cavern';
      const isFrostMon = (m.homeX >= 1120 && m.homeY >= 865) || m.bossId === 'frost';
      const isNorthMon = m.homeY < 0;
      const minX = atSea ? SEA_MIN_X : isNorthMon ? WORLD_MIN_X : isCavernMon ? 1585 : isFrostMon ? 1135 : 675;
      const maxX = isNorthMon || isCavernMon || isFrostMon ? WORLD_WIDTH - 48 : 1518;
      const minY = atSea ? SEA_TOP : isNorthMon ? NORTH_TOP : isFrostMon ? 880 : 85;
      const clampedX = Math.max(minX, Math.min(maxX, mc1.x));
      const clampedY = Math.max(minY, Math.min(WORLD_HEIGHT - 48, mc1.y));
      const pushDist = Math.hypot(clampedX - preX, clampedY - preY);
      m.x = clampedX;
      m.y = clampedY;
      if (isNorthMon) Object.assign(m, keepInValley(m.x, Math.min(-40, m.y), m.radius));

      // Wall Slam! Heavy knockback into trees, fences, rocks or world walls deals +20% impact damage + stun!
      if (!atSea && speedBefore > 115 && pushDist > 1.8 && (!m.wallSlamCd || m.wallSlamCd <= 0) && !m.boss) {
        m.wallSlamCd = 0.65;
        const slamDmg = Math.max(6, Math.round(m.maxHp * 0.08 + this.save.level * 2));
        m.hp -= slamDmg;
        m.vx *= -0.25;
        m.vy *= -0.25;
        m.state = 'stunned';
        m.stateTimer = Math.max(m.stateTimer, 0.42);
        sfx.wallSlam();
        this.triggerShake(4.2, 0.14);
        this.spawnText(m.x, m.y - 38, this.tr(`Slam -${slamDmg}`, `Va đập -${slamDmg}`), '#FFD166', true);
        this.triggerEnvImpact(m.x, m.y, 44, 'crack', Math.atan2(m.vy, m.vx));
        if (m.hp <= 0) {
          this.handleMonsterDefeated(m, 0);
          continue;
        }
      }

      // Monster Bowling! Knocked-back monster slamming into another monster transfers momentum + splash dmg!
      if (speedBefore > 125 && (!m.bowlingCd || m.bowlingCd <= 0)) {
        for (const other of [...this.monsters]) {
          if (other.id === m.id || other.tied || (other.bowlingCd && other.bowlingCd > 0)) continue;
          const dist = Math.hypot(other.x - m.x, other.y - m.y);
          if (dist < m.radius + other.radius - 2) {
            m.bowlingCd = 0.45;
            other.bowlingCd = 0.45;
            const ba = Math.atan2(other.y - m.y, other.x - m.x);
            const colDmg = Math.max(4, Math.round(8 + this.save.level * 1.6));
            other.vx += Math.cos(ba) * speedBefore * 0.68;
            other.vy += Math.sin(ba) * speedBefore * 0.68;
            other.hp -= colDmg;
            other.hitFlash = 0.12;
            sfx.hit(false);
            this.spawnText(other.x, other.y - 26, `-${colDmg}`, '#FFE082');
            if (other.hp <= 0) {
              this.handleMonsterDefeated(other, 0);
            }
            break;
          }
        }
      }

      const distToPlayer = Math.hypot(this.px - m.x, this.py - m.y);
      // Nobody chases further than this from home
      const inReach = Math.hypot(this.px - m.homeX, this.py - m.homeY) < (m.boss ? 360 : 520);
      const playerInForest = (atSea ? this.px < -330 && !this.indoors : this.px >= 630 || this.py < 0) && inReach && this.isSameGround(m);
      const meta = MONSTER_META[m.species];

      if (m.state === 'stunned') {
        m.stateTimer -= dt;
        if (m.stateTimer <= 0) m.state = 'chase';
        continue;
      }

      if (m.state === 'recover') {
        m.stateTimer -= dt;
        if (m.stateTimer <= 0) m.state = 'chase';
        continue;
      }

      if (m.bossId && !m.phase2 && m.hp / m.maxHp <= 0.5) {
        const def = BOSSES[m.bossId];
        m.phase2 = true;
        m.move = m.bossId === 'summit' ? 'storm' : 'quake';
        m.jump = null;
        m.state = 'windup';
        m.stateTimer = 1.1;
        sfx.bossAlert();
        this.triggerShake(7.5, 0.34);
        this.zoomPunch = 0.05;
        this.pushLight(m.x, m.y, 260, '#FF7A3D', 0.6, 0.7);
        this.showToast(this.tr(`${def.name[0]} is furious!`, `${def.name[1]} nổi điên!`), 'warn');
        def.helpers.forEach((species, k) => {
          const helper = this.createMonster(species, m.x + (k ? 80 : -80), m.y + 50, Math.max(1, m.level - 2), {
            hp: 0.7,
            variant: m.bossId === 'cavern' ? 'ember' : m.bossId === 'frost' || m.bossId === 'summit' ? 'frost' : undefined,
          });
          helper.homeX = m.homeX;
          helper.homeY = m.homeY;
          helper.state = 'chase';
          helper.summoner = m.id;
          this.monsters.push(helper);
        });
        continue;
      }

      if (m.state === 'windup') {
        m.stateTimer -= dt;
        // Turns with the hero at first, then commits
        if (m.stateTimer > MOVES[m.move ?? 'bite'].windup * 0.45) m.attackAngle = Math.atan2(this.py - m.y, this.px - m.x);
        if (m.stateTimer <= 0) this.releaseMove(m);
        continue;
      }

      if (m.state === 'attack') {
        m.stateTimer -= dt;
        if (m.rush && m.rush > 0) this.updateRush(m, dt);
        if (m.jump) {
          const part = Math.min(1, 1 - m.stateTimer / m.jump.total);
          m.x = m.jump.x + (m.jump.tx - m.jump.x) * part;
          m.y = m.jump.y + (m.jump.ty - m.jump.y) * part;
          if (part >= 1) m.jump = null;
        }
        if (m.state === 'attack' && m.stateTimer <= 0) {
          m.state = 'recover';
          m.stateTimer = MOVES[m.move ?? 'bite'].recover * (m.phase2 ? 0.75 : 1);
        }
        continue;
      }

      const monPhase = getDayPhase(this.save.timeOfDay);
      const monWeather = WEATHER_META[this.save.weather];
      const aggroRadius = Math.round(260 * monPhase.aggroMul * monWeather.aggroMul);
      const slowMul = m.slowTimer && m.slowTimer > 0 ? 0.58 : 1.0;
      if (m.calm) m.calm = Math.max(0, m.calm - dt);
      const chaseSpeed = meta.speed * monPhase.speedMul * slowMul;
      if (m.flee && m.flee > 0) {
        // Had enough of the spear
        const a = Math.atan2(m.homeY - m.y, m.homeX - m.x);
        m.state = 'idle';
        m.flee = Math.hypot(m.homeX - m.x, m.homeY - m.y) < 50 ? 0 : m.flee - dt;
        m.x += Math.cos(a) * meta.speed * 1.35 * slowMul * dt;
        m.y += Math.sin(a) * meta.speed * 1.35 * slowMul * dt;
      } else if (m.astray && !(playerInForest && distToPlayer < aggroRadius)) {
        const a = Math.atan2(GUARD_POST.y - m.y, GUARD_POST.x - m.x);
        m.state = 'idle';
        m.x += Math.cos(a) * meta.speed * 0.7 * dt;
        m.y += Math.sin(a) * meta.speed * 0.7 * dt;
        if (Math.hypot(m.x - GUARD_POST.x, m.y - GUARD_POST.y) < 70) m.astray = false;
      } else if (playerInForest && this.comeCloser(m, distToPlayer, dt)) {
        // Curious, or not yet done being so
      } else if (playerInForest && distToPlayer < aggroRadius) {
        if (m.state === 'idle') sfx.monster(m.species, 'alert', m.x - this.px, Boolean(m.boss));
        m.state = 'chase';
        const angle = Math.atan2(this.py - m.y, this.px - m.x);
        const next = this.pickMove(m, distToPlayer);
        // Two at a time: the others wait for an opening
        const busy = !m.boss && next !== null && this.monsters.filter((o) => o !== m && !o.boss && (o.state === 'windup' || o.state === 'attack')).length >= 2;
        if (busy) {
          // Circle around the hero, each to its own side
          const side = m.id % 2 ? 1 : -1;
          const away = distToPlayer < 90 ? -0.5 : 0;
          m.x += (Math.cos(angle) * away - Math.sin(angle) * side) * chaseSpeed * 0.6 * dt;
          m.y += (Math.sin(angle) * away + Math.cos(angle) * side) * chaseSpeed * 0.6 * dt;
        } else if (next) {
          m.move = next;
          m.state = 'windup';
          m.stateTimer = MOVES[next].windup * (m.phase2 ? 0.82 : 1);
          m.attackAngle = angle;
        } else {
          m.x += Math.cos(angle) * chaseSpeed * dt;
          m.y += Math.sin(angle) * chaseSpeed * dt;
          if (Math.random() < dt * 4) {
            this.spawnParticle(
              m.x + (Math.random() - 0.5) * 10,
              m.y + 11,
              (Math.random() - 0.5) * 14,
              -8,
              this.save.weather === 'snow' ? '#EBF7FF' : '#E6D6B0',
              2.5,
              0.24
            );
          }
        }
      } else {
        m.state = 'idle';
        if (m.hp < m.maxHp) {
          m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.06 * dt);
          if (m.hp === m.maxHp && m.phase2) {
            m.phase2 = false;
            this.dismissHelpers(m);
          }
        }
        // Gentle wandering near home
        const dh = Math.hypot(m.homeX - m.x, m.homeY - m.y);
        if (dh > 55) {
          const a = Math.atan2(m.homeY - m.y, m.homeX - m.x);
          m.x += Math.cos(a) * meta.speed * 0.45 * dt;
          m.y += Math.sin(a) * meta.speed * 0.45 * dt;
        }
      }
      const mc2 = hold(m.x, m.y);
      m.x = Math.max(minX, Math.min(maxX, mc2.x));
      m.y = Math.max(minY, Math.min(WORLD_HEIGHT - 48, mc2.y));
      if (isNorthMon) Object.assign(m, keepInValley(m.x, Math.min(-40, m.y), m.radius));
    }
  }

  private updateProjectiles(dt: number) {
    const reflected: Projectile[] = [];
    this.projectiles = this.projectiles.filter((p) => {
      p.life -= dt;
      if (p.life <= 0) return false;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (isRock(p.x, p.y)) {
        this.spawnParticle(p.x, p.y, 0, 0, p.color, 12, 0.2, 'ring', { drag: 1, glow: true });
        return false;
      }

      // Dynamic projectile trails & water ripples when skimming over the pond!
      const pTier = p.tierRank ?? 0;
      if (
        (p.kind === 'fire' || p.kind === 'orb' || p.kind === 'wave' || (pTier >= 1 && p.kind === 'arrow') || p.kind === 'vine') &&
        Math.random() < dt * (24 + pTier * 14)
      ) {
        const trailShape: Particle['shape'] =
          p.kind === 'fire'
            ? Math.random() < 0.35 ? 'star' : 'ember'
            : p.kind === 'vine'
            ? 'petal'
            : pTier >= 2 && Math.random() < 0.45
            ? 'star'
            : p.kind === 'arrow'
            ? 'ember'
            : 'circle';
        this.spawnParticle(
          p.x,
          p.y,
          (Math.random() - 0.5) * 32 - p.vx * 0.06,
          (Math.random() - 0.5) * 32 - p.vy * 0.06,
          p.kind === 'fire' ? (Math.random() < 0.4 ? '#FFE082' : '#FF8533') : pTier >= 3 && Math.random() < 0.3 ? '#FFE885' : p.color,
          (p.kind === 'fire' ? 4.5 : 3.5) + pTier * 0.8,
          0.24 + pTier * 0.05,
          trailShape,
          { drag: 0.92, vrot: trailShape === 'petal' || trailShape === 'star' ? 6 : 0, glow: pTier >= 1 || p.kind === 'fire' || p.kind === 'orb' }
        );
      }
      if (Math.hypot((p.x - 810) / 1.4, p.y - 560) < 52 && Math.random() < dt * 8) {
        this.pushRipple(p.x, p.y, 26);
      }

      if (p.fromPlayer) {
        for (const m of [...this.monsters]) {
          if (p.hitIds.has(m.id)) continue;
          if (Math.hypot(m.x - p.x, m.y - p.y) < m.radius + p.radius) {
            p.hitIds.add(m.id);
            this.applyHitToMonster(
              m,
              p.dmg,
              p.critBonus ?? 10,
              p.lifesteal ?? 0,
              p.seedDropBonus ?? 0,
              Math.atan2(p.vy, p.vx),
              p.kind === 'fire' ? 115 : 85,
              p.statusEffect,
              p.element
            );
            // Rich projectile hit burst scaled by card tier!
            const burstN = 3 + Math.round(pTier * 3);
            for (let k = 0; k < burstN; k += 1) {
              const ba = Math.random() * Math.PI * 2;
              const bspd = 55 + Math.random() * (95 + pTier * 35);
              this.spawnParticle(
                p.x,
                p.y,
                Math.cos(ba) * bspd,
                Math.sin(ba) * bspd,
                pTier >= 3 && k % 2 === 0 ? '#FFE885' : p.kind === 'fire' ? '#FF943D' : p.color,
                4.5 + pTier * 1.0,
                0.28 + Math.random() * 0.16,
                pTier >= 2 && k % 2 === 0 ? 'star' : p.kind === 'vine' ? 'petal' : 'ember',
                { drag: 0.91, glow: pTier >= 1 || p.kind === 'fire' || p.kind === 'orb' }
              );
            }
            if (pTier >= 2) {
              this.spawnParticle(p.x, p.y, 0, 0, pTier >= 3 ? '#FFE082' : p.color, 18 + pTier * 6, 0.24, 'ring', { drag: 1, glow: true });
            }
            if (p.kind === 'fire') {
              this.triggerEnvImpact(p.x, p.y, 62 + pTier * 8, 'fire', Math.atan2(p.vy, p.vx), pTier, 'fire');
            } else if (pTier >= 2 && (p.kind === 'orb' || p.kind === 'wave')) {
              this.triggerEnvImpact(p.x, p.y, 52 + pTier * 6, 'wind', Math.atan2(p.vy, p.vx), pTier, p.kind === 'orb' ? 'spirit' : 'wind');
            }
            if (!p.pierce) return false;
          }
        }
      } else {
        if (Math.hypot(this.px - p.x, this.py - p.y) < 18 + p.radius) {
          const parries = this.save.perfectBlocks;
          const vulnerable = this.invulnTimer <= 0;
          this.damagePlayer(p.dmg, null, Math.atan2(p.vy, p.vx));
          if (this.save.perfectBlocks > parries) {
            // A parried shot goes back where it came from
            reflected.push({ ...p, id: this.entityId++, fromPlayer: true, vx: -p.vx * 1.6, vy: -p.vy * 1.6, dmg: p.dmg * 2.2, life: 1.2, hitIds: new Set(), statusEffect: undefined });
          } else if (vulnerable) {
            if (p.statusEffect === 'slow') this.chillTimer = 1.6;
            this.triggerEnvImpact(p.x, p.y, 36, p.statusEffect === 'slow' ? 'wind' : 'fire', Math.atan2(p.vy, p.vx));
          }
          return false;
        }
      }
      return true;
    });
    this.projectiles.push(...reflected);
  }

  /** Lets something fall out of a beaten monster; each lands on a spot of its own around it. */
  private dropFrom(m: ActiveMonster, what: Omit<WorldDrop, 'id' | 'x' | 'y' | 'vx' | 'vy' | 'age'>) {
    const id = this.entityId++;
    const drop: WorldDrop = { ...what, id, x: m.x, y: m.y, vx: 0, vy: 0, age: 0 };
    let spot: [number, number] = [m.x, m.y];
    let room = -1;
    for (let i = 0; i < 8; i += 1) {
      // The golden angle never comes back to the same side
      const a = id * 2.4 + i * 1.1;
      const far = (m.boss ? 46 : 24) + Math.random() * (m.boss ? 34 : 16);
      const [x, y] = [m.x + Math.cos(a) * far, m.y + Math.sin(a) * far * 0.7];
      const free = this.resolveWorldCollisions(x, y, 8, false);
      if (Math.hypot(free.x - x, free.y - y) > 2) continue;
      const near = Math.min(...this.drops.map((d) => Math.hypot(d.x + d.vx * Math.max(0, HOP - d.age) - x, d.y + d.vy * Math.max(0, HOP - d.age) - y)));
      if (near > room) [spot, room] = [[x, y], near];
      if (near >= 26) break;
    }
    throwDrop(drop, ...spot);
    this.drops.push(drop);
  }

  private getDropName(d: WorldDrop): string {
    const lang = this.save.language ?? 'en';
    if (d.kind === 'card' && d.card) return localize(CARD_ACTIONS[d.card.actionId].name, lang);
    if (d.kind === 'relic' && d.relicId) return this.tr(RELIC_WEAPONS[d.relicId].name, RELIC_WEAPONS[d.relicId].nameVi);
    if (d.kind === 'gold') return this.tr('gold', 'vàng');
    if (d.kind === 'potion') return this.tr('Healing potion', 'Bình máu');
    return getThingName(d.kind === 'seed' ? `seed_${d.cropId}` : d.kind === 'boss_material' ? d.materialId! : d.kind, lang);
  }

  /** Puts a line in the list of what went into the bag. */
  private gain(icon: string, qty: number, name = getThingName(icon, this.save.language ?? 'en'), color?: string) {
    this.gains = addGain(this.gains, this.gainId++, { key: icon, icon, name: name.charAt(0).toUpperCase() + name.slice(1), qty, color });
  }

  private updateDrops(dt: number) {
    if (!this.drops.length) return;
    const windCard = this.getEquippedAuraCard();
    const wind = windCard?.actionId === 'aura_wind' ? this.getPassiveScale(windCard) : 0;
    const reach = wind > 0 ? 88 + Math.min(115, 72 * wind) : 88;
    const speed = wind > 0 ? 280 + Math.min(130, 82 * wind) : 280;
    const left: WorldDrop[] = [];
    let taken = false;
    for (const d of this.drops) {
      moveDrop(d, dt);
      const dist = Math.hypot(this.px - d.x, this.py - d.y);
      // What is precious stays where it fell until somebody walks up to it
      const pulls = d.age > LANDED && (d.called || d.pulled || dist < getDropReach(d, reach));
      if (pulls) {
        d.pulled = (d.pulled ?? 0) + dt;
        const step = Math.min(dist, speed * Math.min(1.7, 0.35 + d.pulled * 3.2) * dt);
        if (dist > 0) {
          d.x += ((this.px - d.x) / dist) * step;
          d.y += ((this.py - d.y) / dist) * step;
        }
      }
      if (d.age > LANDED && dist < 24) {
        this.takeDrop(d);
        taken = true;
      } else if (!isDropGone(d)) left.push(d);
    }
    this.drops = left;
    if (taken) this.callbacks.onSaveChange({ ...this.save });
  }

  private takeDrop(d: WorldDrop) {
    const rank = getDropRank(d);
    const color = getDropColor(d);
    if (rank >= 2) sfx.treasure();
    else if (d.kind === 'gold') sfx.coin();
    else sfx.pickup();
    for (let i = 0; i < 4 + rank * 4; i += 1) {
      const a = Math.random() * Math.PI * 2;
      this.spawnParticle(this.px, this.py - 14, Math.cos(a) * (40 + rank * 22), Math.sin(a) * (40 + rank * 22) - 20, color, 3, 0.3 + rank * 0.08, 'square', { drag: 0.9 });
    }
    if (d.kind === 'gold') {
      const n = d.value ?? 10;
      this.save.gold += n;
      this.gain('gold', n, this.getDropName(d));
    } else if (d.kind === 'dust') {
      const n = d.value ?? 5;
      this.save.dust += n;
      this.gain('dust', n);
    } else if (d.kind === 'seed' && d.cropId) {
      this.save.seeds[d.cropId] = (this.save.seeds[d.cropId] ?? 0) + 1;
      this.gain(`seed_${d.cropId}`, 1);
    } else if (d.kind === 'card' && d.card) {
      const { actionId, tier } = d.card;
      this.save.cards.push(d.card);
      this.gains = addGain(this.gains, this.gainId++, { key: `card-${actionId}-${tier}`, card: actionId, name: this.getDropName(d), qty: 1, color: rank ? getInk(color) : undefined });
    } else if (d.kind === 'rope_hemp') {
      this.save.heartOrbs += 1;
      this.gain('rope_hemp', 1);
    } else if (d.kind === 'potion') {
      this.save.potions += 1;
      this.gain('potion', 1, this.getDropName(d));
    } else if (d.kind === 'boss_material' && d.materialId) {
      const had = this.save.bossMaterials ?? { ember_core: 0, frost_core: 0, moonfang_shard: 0 };
      this.save.bossMaterials = { ...had, [d.materialId]: (had[d.materialId] ?? 0) + 1 };
      this.gain(d.materialId, 1, undefined, getInk(color));
    } else if (d.kind === 'relic' && d.relicId) {
      this.save.unlockedRelics = [...new Set([...(this.save.unlockedRelics ?? []), d.relicId])];
      const name = this.getDropName(d);
      this.showToast(this.tr(`A relic weapon: ${name}!`, `Thần khí: ${name}!`), 'gold');
      this.gain(`relic_${RELIC_WEAPONS[d.relicId].weapon}`, 1, name, getInk(color));
    }
  }

  private pushHud() {
    const bell = getLessonStep(this.save, 'bell');
    const counts = { floats: this.floatsPassed.size, gates: this.gatesPassed, tries: bell === 1 ? this.kicks : this.chalked.size };
    const quests = listQuests(this.save, this.save.language ?? 'en', counts, this.touchLayout);
    const followed = getTracked(this.save, quests);
    this.goal = followed?.place ?? null;
    const activePet = this.getActivePet();
    const maxHp = this.getEffectiveMaxHp();
    const unlocked = getUnlockedSlots(this.save.level);
    let hint: string | null = this.getLessonHint();
    const door = this.indoors ? null : this.getDoorInHand();
    const npc = this.indoors || door ? null : this.getNearestNpc();
    const close = this.indoors || this.isNearPondBridge() ? null : this.getPlantInHand();
    if (!hint && !this.indoors && (this.aboard || this.isByBoat())) hint = this.getSeaHint();
    if (hint) {
      // The lesson goes before whatever else is in reach
    } else if (this.isTowerInHand()) {
      hint = this.getTowerHint();
    } else if (this.isPressInHand()) {
      hint = this.save.press!.ready > 0 ? this.tr('Take the juice', 'Lấy nước ép') : this.tr('Fruit press', 'Máy ép');
    } else if (close) {
      hint = this.tr(`Pick ${FRUIT_META[close.fruit].name}`, `Hái ${localize(FRUIT_META[close.fruit].name, 'vi')}`);
    } else if (door) {
      hint = door.id === 'grotto' ? this.tr('Step through the falls', 'Bước qua màn nước') : this.tr('Go inside', 'Vào nhà');
    } else if (npc) {
      hint = `${getNpcName(npc, this.save.language)}, ${this.tr(npc.role[0], npc.role[1])}`;
    } else if (!this.indoors && this.isBy(CHEST)) {
      hint = this.tr('Farm chest', 'Rương nông trại');
    } else if (!this.indoors && this.isBy(TROUGH)) {
      hint = this.tr(`Feeding trough (${this.save.trough ?? 0}/${TROUGH_ROOM})`, `Máng ăn (${this.save.trough ?? 0}/${TROUGH_ROOM})`);
    } else if (this.indoors) {
      const { room } = this.indoors;
      const piece = getFurnitureNear(room, this.px, this.py);
      const host = this.getHostNear();
      if (host) hint = `${getNpcName(host, this.save.language)}, ${this.tr(host.role[0], host.role[1])}`;
      else if (piece?.label) hint = roomLabel(piece.label, this.save.language);
      else if (isNearExit(room, this.px, this.py)) hint = this.tr('Go outside', 'Ra ngoài');
    } else {
      const unlockedPlots = COTTAGE_UPGRADES[this.save.cottageLevel - 1]?.plots ?? 6;
      for (let i = 0; i < unlockedPlots; i += 1) {
        const pos = getFarmPlotPosition(i);
        if (Math.hypot(pos.x - this.px, pos.y - this.py) < 58) {
          const plot = this.save.plots[i];
          if (!plot.cropId) hint = this.tr('Plant a seed', 'Gieo hạt');
          else if (plot.progress >= 1) hint = this.tr(`Harvest ${CROP_META[plot.cropId].name}`, `Thu hoạch ${localize(CROP_META[plot.cropId].name, 'vi')}`);
          else if (!plot.watered) hint = this.tr(`Water (${Math.round(plot.progress * 100)}%)`, `Tưới (${Math.round(plot.progress * 100)}%)`);
          else if (plot.tendedDay !== this.save.dayCount) hint = this.tr(`Weed (${Math.round(plot.progress * 100)}%)`, `Nhổ cỏ (${Math.round(plot.progress * 100)}%)`);
          else hint = this.tr(`Ripe in about ${getHoursToRipe(plot)}h`, `Khoảng ${getHoursToRipe(plot)} tiếng nữa chín`);
          break;
        }
      }
    }
    if (!hint && !this.indoors && this.isByWildPlot()) hint = this.tr('Untouched soil', 'Đất chưa khai hoang');
    if (!hint && !this.indoors && this.isNearPondBridge()) {
      hint =
        this.fishingState === 'bite'
          ? this.tr('Reel in!', 'Kéo cần!')
          : this.fishingState === 'waiting'
            ? t(this.save.language ?? 'en', 'Waiting for a bite...', 'Đang chờ cá cắn câu...')
            : this.isNearBeachPier()
              ? t(this.save.language ?? 'en', 'Fish off the pier', 'Câu cá biển')
              : t(this.save.language ?? 'en', 'Fish here', 'Câu cá');
    }
    if (!hint && !this.indoors && Math.hypot(204 - this.px, 314 - this.py) < 72) {
      hint = this.tr('Notice board', 'Bảng nhiệm vụ');
    }
    const camp = hint || this.indoors ? null : this.getCampNear();
    if (!hint && !this.indoors) hint = this.getSeaHint();
    if (!hint && !this.indoors && this.isAtOldGate()) hint = this.tr('Listen at the old gate', 'Áp tai vào cổng đá');
    if (camp) hint = this.save.camps?.includes(camp.id) ? this.tr('Rest by the fire', 'Nghỉ bên bếp lửa') : this.tr('Light the fire', 'Nhóm lửa');
    if (!hint && !this.indoors && !this.save.openings?.includes('rubble') && Math.hypot(RUBBLE.x - this.px, RUBBLE.y + 24 - this.py) < 74) {
      hint = this.tr('Too heavy. A golem at a run could break it.', 'Nặng quá. Cưỡi golem lướt vào may ra vỡ.');
    }
    if (!hint && !this.indoors && this.getWildChest()) hint = this.tr('Open the chest', 'Mở rương');
    const found = hint || this.gather ? null : this.getFind();
    if (found) hint = this.getFindHint(found);
    const rock = hint || this.dig ? null : this.getRockNear();
    if (rock) hint = this.tr(`Mine ${ORES[rock.ore].name[0].toLowerCase()}`, `Đào ${ORES[rock.ore].name[1].toLowerCase()}`);
    if (this.dig) return null;
    const ripe = hint || this.indoors ? null : this.getRipePlant();
    if (ripe) hint = this.tr(`Pick ${FRUIT_META[ripe.fruit].name}`, `Hái ${localize(FRUIT_META[ripe.fruit].name, 'vi')}`);
    const wild = hint || this.dig || this.chop || this.planting || this.fishingState !== 'idle' ? null : this.getWoodNear();
    if (wild) hint = this.getWoodHint(wild);
    if (!hint && this.getBench()) hint = this.tr('Sit down', 'Ngồi nghỉ');
    const dear = hint ? null : this.getPetToStroke();
    if (dear) hint = this.tr(`Stroke ${dear.pet.nickname}`, `Vuốt ve ${dear.pet.nickname}`);
    if (!hint && this.fishingState !== 'idle') hint = this.fishingState === 'bite' ? this.tr('Reel in!', 'Kéo cần!') : this.tr('Waiting for a bite...', 'Đang chờ cá cắn câu...');
    if (!hint && !this.indoors && this.canFish()) hint = this.tr('Fish here', 'Câu cá');
    const piece = hint ? null : this.getPieceNear();
    if (piece) hint = this.tr(`Pick up ${YARD[piece.id].one[0]}`, `Cất ${YARD[piece.id].one[1]}`);

    const curZone = this.getZone();
    const curLang = this.save.language ?? 'en';
    const zoneBoss: BossId = curZone === 'cavern' ? 'cavern' : curZone === 'frost_cavern' ? 'frost' : curZone === 'peak' ? 'summit' : 'forest';
    const boss =
      this.monsters.find((m) => m.boss && m.state !== 'idle' && Math.hypot(m.x - this.px, m.y - this.py) < 620) ??
      this.monsters.find((m) => m.bossId === zoneBoss);
    const nightMiniBossAlive = this.monsters.some((m) => m.boss && m.bossId === 'night_alpha');
    const activeSynergySlots: number[] = [];
    const preset = this.save.presets[this.save.activePreset];
    for (let i = 1; i < unlocked; i += 1) {
      const prev = preset[i - 1] ? this.save.cards.find((c) => c.uid === preset[i - 1]) : null;
      const cur = preset[i] ? this.save.cards.find((c) => c.uid === preset[i]) : null;
      if (prev && cur && isStrikeCard(prev.actionId) && isStrikeCard(cur.actionId)) {
        const hasPair = CARD_ACTIONS[cur.actionId].synergyFrom?.prev === prev.actionId;
        const hasElem = Boolean(findElementReaction(CARD_ACTIONS[prev.actionId].element, CARD_ACTIONS[cur.actionId].element));
        if (hasPair || hasElem) {
          activeSynergySlots.push(i);
        }
      }
    }
    const windAuraCard = this.getEquippedAuraCard();
    const dashCdMax =
      windAuraCard?.actionId === 'aura_wind'
        ? 0.85 * Math.max(0.68, 1 - 0.13 * this.getPassiveScale(windAuraCard))
        : 0.85;
    if (this.seat) hint = !this.indoors && this.getPieceNear()?.id === 'bench' ? this.tr('Pick up the bench', 'Cất ghế gỗ') : this.tr('Stand up', 'Đứng dậy');
    // Out of reach of everything below
    if (this.roof) hint = null;
    this.hintShown = Boolean(hint);
    this.callbacks.onHudUpdate({
      hp: Math.round(this.save.hp),
      maxHp,
      stamina: Math.round(this.stamina + this.spareBreath),
      maxStamina: getHeroMaxStamina(this.save),
      level: this.save.level,
      freePoints: getFreePoints(this.save),
      xp: this.save.xp,
      xpNext: getXpForNextLevel(this.save.level),
      gold: this.save.gold,
      dust: this.save.dust,
      potions: this.save.potions,
      giftTo: (!this.drill && this.getGiftTarget()?.name) || null,
      tame: this.getTameHud(),
      swimming: this.swimming,
      art: this.indoors || this.riding || this.drill ? null : this.getArt(),
      quiet: this.vista !== null || this.feast !== null || this.meeting !== null,
      bars: this.meeting !== null && this.meeting.t < BACK_AT,
      nameCard: this.nameCard && { name: this.tr(...BOSSES[this.nameCard.boss].name), told: this.tr(...EPITHETS[this.nameCard.boss]) },
      caption: this.feast ? this.tr(...this.getNightLines()[Math.min(this.getNightLines().length - 1, Math.floor(this.feast.t / FEAST_LINE))]) : null,
      quests: pickForScreen(this.save, quests).map((q) => ({ id: q.id, line: q.line, followed: q === followed })),
      lessonCounts: counts,
      ride: this.riding ? 'down' : !this.indoors && this.getActivePet() && !whyNotRide(this.save, this.getActivePet()!) ? 'up' : null,
      orbKind: getRopeInHand(this.save),
      heartOrbs: countRopes(this.save, getRopeInHand(this.save)),
      zone: curZone,
      place: this.indoors ? null : getPlaceName(this.px, this.py),
      indoors: Boolean(this.indoors),
      timeOfDay: this.save.timeOfDay,
      dayCount: this.save.dayCount,
      weapon: this.save.weapon,
      heldWeapon: getHeld(this.save).id,
      controlMode: this.save.controlMode,
      comboCursor: this.comboCursor,
      comboSlotCount: unlocked,
      activeCardUid: this.activeCardUid,
      lastSynergy: this.lastSynergy,
      blocking: this.blocking,
      parryBuff: this.parryBuffTimer > 0,
      rhythmWindow: Math.min(1, this.rhythmElapsed / Math.max(0.1, this.rhythmPeriod)),
      rhythmActive: this.rhythmActive,
      dashCooldown: Math.max(0, Math.min(1, this.dashCooldown / dashCdMax)),
      interactHint: this.meeting ? null : this.placing ? this.tr(`Set down ${YARD[this.placing].one[0]} (${countYard(this.save, this.placing)} left)`, `Đặt ${YARD[this.placing].one[1]} (còn ${countYard(this.save, this.placing)})`) : hint,
      placing: Boolean(this.placing),
      tutorial: getTutorialStep(this.save.tutorial),
      toast: this.toast,
      gains: this.gains,
      activePet,
      weather: this.save.weather,
      fishingState: this.fishingState,
      nearBridge: this.canFish(),
      dailyQuests: this.save.dailyQuests,
      bossAlive: Boolean(boss),
      bossHpPct: boss ? Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100)) : 0,
      bossPhase2: Boolean(boss?.phase2),
      invulnActive: this.invulnTimer > 0.1,
      dashCooldownSec: Math.max(0, Number(this.dashCooldown.toFixed(1))),
      knockoutFade: this.knockoutFade,
      heroName: this.save.heroName ?? this.tr(...NAMELESS),
      heroTint: this.save.heroTint ?? '#F2C864',
      look: this.save.look,
      worn: this.save.worn,
      activeSynergySlots,
      hitCombo: this.hitCombo,
      lastCardFiredAt: this.lastCardFiredAt,
      lastCardSlot: this.lastCardSlot,
      hurtFlash: this.hurtFlash,
      slotCooldowns: Array.from({ length: unlocked }, (_, i) => {
        const uid = preset[i];
        return uid ? Math.max(0, Number((this.cardCooldowns.get(uid) ?? 0).toFixed(2))) : 0;
      }),
      slotMaxCooldowns: Array.from({ length: unlocked }, (_, i) => {
        const uid = preset[i];
        return uid ? Math.max(0, this.cardMaxCooldowns.get(uid) ?? 0) : 0;
      }),
      activeAura: this.getActiveAura(),
      bossName: BOSSES[boss?.bossId ?? zoneBoss].name[0],
      bossRespawnSec: boss
        ? 0
        : curZone === 'cavern'
          ? Math.max(0, Math.ceil(this.cavernBossRespawnTimer))
          : curZone === 'frost_cavern'
            ? Math.max(0, Math.ceil(this.frostBossRespawnTimer))
            : curZone === 'peak'
            ? Math.max(0, Math.ceil(this.hawkRespawnTimer))
            : curZone === 'forest'
              ? Math.max(0, Math.ceil(this.bossRespawnTimer))
              : 0,
      dayPhaseLabel: getDayPhase(this.save.timeOfDay).label,
      nightActive: getDayPhase(this.save.timeOfDay).isNight,
      cropGrowthRate: Math.round(
        WEATHER_META[this.save.weather].cropMul * getDayPhase(this.save.timeOfDay).cropMul * 100
      ),
      spawnRatePct: Math.round(
        WEATHER_META[this.save.weather].spawnRateMul * getDayPhase(this.save.timeOfDay).spawnRateMul * 100
      ),
      activeMealBuff: this.save.activeMealBuff ? { ...this.save.activeMealBuff } : null,
      fishingReelCursor: this.fishingReelCursor,
      fishingReelTarget: this.fishingReelTarget,
      fishingReelWidth: this.fishingReelWidth,
      fishingPulls: this.hooked?.pulls ?? 0,
      fishingSlips: this.hooked?.slips ?? 0,
      fishingBait:
        !this.indoors && this.fishingState === 'idle' && this.canFish() && (this.save.bait?.worm || this.save.bait?.shiny)
          ? { id: getBaitOn(this.save), count: this.save.bait[getBaitOn(this.save) ?? 'worm'] }
          : null,
      weaponLevels: this.save.weaponLevels ?? { sword: 1, bow: 1, staff: 1 },
      language: curLang,
      nightMiniBossAlive,
      equippedRelic: this.getEquippedRelicId(),
    });
  }

  private render() {
    this.ctx.setTransform(this.sharp, 0, 0, this.sharp, 0, 0);
    if (this.vista) {
      this.renderVista(this.vista);
      return;
    }
    if (this.indoors) {
      this.renderIndoors(this.indoors);
      return;
    }
    const ctx = this.ctx;
    const vw = this.wide;
    const vh = this.tall;
    ctx.imageSmoothingEnabled = false;

    const shake = this.shakeTime > 0 ? this.shakePower * (this.shakeTime / this.shakeDuration) * 2 : 0;
    const sx = (Math.random() - 0.5) * shake;
    const sy = (Math.random() - 0.5) * shake;

    const viewW = vw / this.camZoom;
    const viewH = vh / this.camZoom;
    const cullLeft = this.camX - 180;
    const cullRight = this.camX + viewW + 180;
    const cullTop = this.camY - 180;
    const cullBottom = this.camY + viewH + 180;
    const plain = getSettings().lowGraphics;
    const isVisible = (x: number, y: number) =>
      x >= cullLeft && x <= cullRight && y >= cullTop && y <= cullBottom;

    ctx.save();
    ctx.fillStyle = this.camX < -40 ? '#0E5CA4' : '#4B7D44';
    ctx.fillRect(0, 0, vw, vh);
    const activeZoom = this.camZoom + (this.shakeEnabled ? this.zoomPunch : 0);
    // Punch in around the middle of the screen, not its top-left corner
    ctx.translate((vw / 2) * (1 - activeZoom / this.camZoom), (vh / 2) * (1 - activeZoom / this.camZoom));
    ctx.scale(activeZoom, activeZoom);
    ctx.translate(Math.round(-this.camX + sx), Math.round(-this.camY + sy));

    // Re-bake ground once whenever seamless AI terrain tiles finish loading
    // (they arrive in a burst, so wait for a short lull instead of baking for each one)
    if (getTileRevision() !== this.seenTileRev) {
      this.seenTileRev = getTileRevision();
      this.tilesSettleAt = performance.now() + 250;
    }
    if (this.seenTileRev !== this.bakedTileRev && performance.now() > this.tilesSettleAt) this.bakeGround();

    // 1. Baked static ground layer (1 single GPU blit for the visible viewport, including west ocean & beach!)
    if (this.groundCanvas) {
      const srcX = Math.max(0, Math.floor(this.camX - WORLD_MIN_X - 8));
      const srcY = Math.max(0, Math.floor(this.camY - 8));
      const dstX = srcX + WORLD_MIN_X;
      const gw = Math.min(this.groundCanvas.width - srcX, Math.ceil(viewW + 24));
      const gh = Math.min(WORLD_HEIGHT - srcY, Math.ceil(viewH + 24));
      if (gw > 0 && gh > 0) {
        ctx.drawImage(this.groundCanvas, srcX, srcY, gw, gh, dstX, srcY, gw, gh);
      }
    } else {
      paintWorldGround(ctx);
    }

    const view = { x: this.camX, y: this.camY, w: viewW, h: viewH };
    drawSeaGround(ctx, view);
    drawSeaWaves(ctx, view, this.elapsed);
    drawNorthGround(ctx, view);
    drawNorthCover(ctx, 'puddles', this.wetness, view);
    drawNorthCover(ctx, 'snow', this.snowCover, view);
    if (this.camY < 0) drawNorthWater(ctx, this.elapsed, isVisible);
    for (const r of this.waterRings) {
      const t = 1 - r.life;
      ctx.strokeStyle = `rgba(222, 246, 252, ${r.life * 0.7})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, 12 + t * 22, 5 + t * 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawGroundCover(ctx, 'puddles', this.wetness, view);
    drawGroundCover(ctx, 'snow', this.snowCover, view);
    this.drawLavaBubbles(ctx, isVisible);
    for (const c of CRACKS) if (isVisible(c.x, c.y)) drawCrack(ctx, c, isOpen(this.save, c));
    if (getLessonStep(this.save, 'bell') === 2) CHALK.forEach(([x, y], i) => isVisible(x, y) && drawChalk(ctx, x, y, this.chalked.has(i)));
    for (const r of this.rings) drawRing(ctx, r);

    // 1a. Live animated ocean waves, rolling foam, sunset/moonlight sea shimmer, swaying palms & beach bonfire
    const sky = getSkyColor(this.save.timeOfDay, this.save.weather, this.prevWeather, this.weatherBlend);
    // How brightly lamps and windows should burn
    const eveningGlow = getDarkness(sky);
    if (this.camX < 180 && this.camX + viewW > WORLD_MIN_X) {
      this.drawAnimatedOceanAndBeach(ctx, eveningGlow);
    }
    for (const d of this.decals) {
      if (!isVisible(d.x, d.y)) continue;
      const age = d.maxLife - d.life;
      const alpha = Math.min(1, d.life / Math.min(1.8, d.maxLife * 0.45));
      const dTier = d.tierRank ?? 0;
      const tint = d.tintColor ?? '#FF8A30';
      const heatAlpha = Math.max(0, 1 - age / (1.1 + dTier * 0.45));

      ctx.save();
      ctx.globalAlpha = alpha;

      // Helper to draw tapering tectonic fissure wedge (wide at core, razor-sharp tip)
      const drawWedgeFissure = (
        angle: number,
        startR: number,
        len: number,
        baseWidth: number,
        coreColor: string,
        rimColor: string,
        glowTint: string | null,
        glowPower: number
      ) => {
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const px = -sin;
        const py = cos;
        const midR = startR + len * 0.52;
        const bend = Math.sin(d.seed + angle * 3.1) * baseWidth * 1.4;
        const x0 = d.x + cos * startR;
        const y0 = d.y + sin * startR * 0.56;
        const xm = d.x + cos * midR + px * bend;
        const ym = d.y + (sin * midR + py * bend) * 0.56;
        const x1 = d.x + cos * (startR + len);
        const y1 = d.y + sin * (startR + len) * 0.56;

        // Subtle sunlit earth lip along one edge for 3D carved depth
        ctx.fillStyle = rimColor;
        ctx.beginPath();
        ctx.moveTo(x0 + px * (baseWidth + 1.2), y0 + py * (baseWidth + 1.2) * 0.56 + 1.2);
        ctx.lineTo(xm + px * (baseWidth * 0.58 + 0.8), ym + py * (baseWidth * 0.58 + 0.8) * 0.56 + 1.0);
        ctx.lineTo(x1, y1 + 0.8);
        ctx.lineTo(xm - px * baseWidth * 0.35, ym - py * baseWidth * 0.35 * 0.56);
        ctx.lineTo(x0 - px * baseWidth * 0.5, y0 - py * baseWidth * 0.5 * 0.56);
        ctx.closePath();
        ctx.fill();

        // Deep carved dark fissure wedge
        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.moveTo(x0 + px * baseWidth, y0 + py * baseWidth * 0.56);
        ctx.lineTo(xm + px * (baseWidth * 0.48), ym + py * (baseWidth * 0.48) * 0.56);
        ctx.lineTo(x1, y1);
        ctx.lineTo(xm - px * (baseWidth * 0.48), ym - py * (baseWidth * 0.48) * 0.56);
        ctx.lineTo(x0 - px * baseWidth, y0 - py * baseWidth * 0.56);
        ctx.closePath();
        ctx.fill();

        // Short-lived cooling elemental energy deep inside the core fissure
        if (glowTint && glowPower > 0.04) {
          ctx.save();
          ctx.globalAlpha = alpha * glowPower;
          ctx.fillStyle = glowTint;
          ctx.beginPath();
          ctx.moveTo(x0 + px * (baseWidth * 0.42), y0 + py * (baseWidth * 0.42) * 0.56);
          ctx.lineTo(xm + px * (baseWidth * 0.2), ym + py * (baseWidth * 0.2) * 0.56);
          ctx.lineTo(x0 + cos * (len * 0.72), y0 + sin * (len * 0.72) * 0.56);
          ctx.lineTo(xm - px * (baseWidth * 0.2), ym - py * (baseWidth * 0.2) * 0.56);
          ctx.lineTo(x0 - px * (baseWidth * 0.42), y0 - py * (baseWidth * 0.42) * 0.56);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      };

      if (d.kind === 'scorch') {
        // Soft clean soot blast bowl (no noisy jagged mud polygon)
        const sg = ctx.createRadialGradient(d.x, d.y, 2, d.x, d.y, d.radius);
        sg.addColorStop(0, 'rgba(18, 12, 10, 0.78)');
        sg.addColorStop(0.5, 'rgba(38, 22, 16, 0.48)');
        sg.addColorStop(0.82, 'rgba(48, 30, 20, 0.16)');
        sg.addColorStop(1, 'rgba(20, 12, 8, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.radius, d.radius * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();

        // Subtle heat bloom only in the fresh impact moment
        if (heatAlpha > 0.05 && this.save.weather !== 'rain') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const gg = ctx.createRadialGradient(d.x, d.y, 2, d.x, d.y, d.radius * 0.85);
          gg.addColorStop(0, `${tint}${Math.round((0.18 + eveningGlow * 0.08) * heatAlpha * 255).toString(16).padStart(2, '0')}`);
          gg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = gg;
          ctx.beginPath();
          ctx.ellipse(d.x, d.y, d.radius * 0.85, d.radius * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 4-5 clean tapering obsidian cracks cooling from bright core tint -> charcoal
        const fissureCount = dTier >= 2 ? 5 : 4;
        for (let f = 0; f < fissureCount; f += 1) {
          const fa = d.seed + f * ((Math.PI * 2) / fissureCount) + Math.sin(f * 2.1 + d.seed) * 0.18;
          drawWedgeFissure(
            fa,
            3,
            d.radius * (0.58 + (f % 2) * 0.18),
            dTier >= 2 ? 3.2 : 2.3,
            'rgba(20, 12, 10, 0.85)',
            'rgba(116, 86, 62, 0.42)',
            this.save.weather !== 'rain' ? tint : null,
            heatAlpha * 0.9
          );
        }
      } else if (d.kind === 'crack') {
        // Sculpted 3D impact crater depression: lower sunlit rim + dark inner pit
        ctx.fillStyle = 'rgba(196, 168, 122, 0.45)';
        ctx.beginPath();
        ctx.ellipse(d.x, d.y + 2.5, d.radius * 0.46, d.radius * 0.25, 0, 0, Math.PI * 2);
        ctx.fill();

        const cg = ctx.createRadialGradient(d.x, d.y - 1, 2, d.x, d.y, d.radius * 0.48);
        cg.addColorStop(0, 'rgba(20, 14, 10, 0.85)');
        cg.addColorStop(0.65, 'rgba(42, 30, 20, 0.65)');
        cg.addColorStop(1, 'rgba(72, 54, 38, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.radius * 0.48, d.radius * 0.27, 0, 0, Math.PI * 2);
        ctx.fill();

        // Crisp tapering wedge fissures radiating out from the carved pit
        const rays = dTier >= 2 ? 6 : 5;
        for (let r = 0; r < rays; r += 1) {
          const a = d.seed + r * ((Math.PI * 2) / rays) + Math.sin(r * 2.7 + d.seed) * 0.2;
          drawWedgeFissure(
            a,
            d.radius * 0.14,
            d.radius * (0.68 + (r % 2) * 0.24),
            dTier >= 2 ? 4.2 : 3.2,
            'rgba(24, 16, 10, 0.88)',
            'rgba(204, 174, 128, 0.48)',
            dTier >= 1 ? tint : null,
            heatAlpha * 0.82
          );
        }

        // Grounded angular stone debris chips framing the crater for tactile mass
        const chipCount = dTier >= 2 ? 6 : 4;
        for (let c = 0; c < chipCount; c += 1) {
          const ca = d.seed * 1.7 + c * ((Math.PI * 2) / chipCount) + 0.35;
          const cr = d.radius * (0.48 + (c % 2) * 0.22);
          const cx = Math.round(d.x + Math.cos(ca) * cr);
          const cy = Math.round(d.y + Math.sin(ca) * cr * 0.56);
          const sz = c % 2 === 0 ? 4.5 : 3.2;
          ctx.fillStyle = 'rgba(20, 14, 10, 0.35)';
          ctx.fillRect(cx - sz * 0.5 + 1, cy + 1, sz + 1, 2.5);
          ctx.fillStyle = '#5A4A38';
          ctx.fillRect(cx - sz * 0.5, cy - sz * 0.5, sz, sz * 0.72);
          ctx.fillStyle = '#B89E7C';
          ctx.fillRect(cx - sz * 0.5, cy - sz * 0.5, sz * 0.8, 1.5);
        }
      } else {
        // Clean botanical bloom ring
        const bg = ctx.createRadialGradient(d.x, d.y, 4, d.x, d.y, d.radius);
        bg.addColorStop(0, 'rgba(132, 232, 154, 0.14)');
        bg.addColorStop(0.75, 'rgba(132, 224, 146, 0.26)');
        bg.addColorStop(1, 'rgba(132, 224, 146, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.radius, d.radius * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 236, 158, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.radius * 0.82, d.radius * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 1c. Crisp weighty ground shockwave rings (clean dust band + bright leading rim, NO messy stick ticks)
    for (const sw of this.shockwaves) {
      if (!isVisible(sw.x, sw.y)) continue;
      const t = 1 - sw.life / sw.maxLife;
      const easeOut = 1 - Math.pow(1 - t, 3.2);
      const rx = 10 + easeOut * sw.maxR;
      const ry = rx * 0.56;
      const fade = Math.max(0, 1 - t);
      ctx.save();
      // Soft grounded dust compression band for physical weight
      ctx.globalAlpha = fade * 0.34;
      ctx.strokeStyle = '#3B2C1D';
      ctx.lineWidth = Math.max(2, sw.lineWidth * 2.1 * fade);
      ctx.beginPath();
      ctx.ellipse(sw.x, sw.y + 1.5, rx * 0.96, ry * 0.96, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Primary crisp pressure wave ring
      if (sw.glow) ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fade * 0.78;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = Math.max(1.2, sw.lineWidth * fade);
      ctx.beginPath();
      ctx.ellipse(sw.x, sw.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Razor-thin specular inner edge
      ctx.globalAlpha = fade * 0.6;
      ctx.strokeStyle = sw.secondaryColor;
      ctx.lineWidth = Math.max(0.8, sw.lineWidth * 0.35 * fade);
      ctx.beginPath();
      ctx.ellipse(sw.x, sw.y, rx * 0.9, ry * 0.9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 1d. Crisp subtle golden hover highlight ring for direct on-map interactivity
    if (this.hoveredTarget) {
      const ht = this.hoveredTarget;
      const pulse = 0.7 + Math.sin(this.elapsed * 6) * 0.25;
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = '#FFE082';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      if (ht.kind === 'plot') {
        ctx.roundRect(ht.x - ht.rx, ht.y - ht.ry, ht.rx * 2, ht.ry * 2, 7);
      } else {
        ctx.ellipse(ht.x, ht.y, ht.rx, ht.ry, 0, 0, Math.PI * 2);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Tiny animated pond sparkles & dynamic skill water ripples when visible
    if (isVisible(LAKE.x, LAKE.y)) {
      // Same carp and glints as the forest pond, spread over the wider water
      ctx.save();
      ctx.translate(LAKE.x - 810 * 1.4, LAKE.y - 560 * 1.4 + 12);
      ctx.scale(1.4, 1.4);
      this.drawPondSparkles(ctx);
      ctx.restore();
    }
    if (isVisible(810, 560)) {
      this.drawPondSparkles(ctx);
      for (const rip of this.waterRipples) {
        const t = 1 - rip.life / rip.maxLife;
        ctx.strokeStyle = `rgba(215, 245, 255, ${(1 - t) * 0.75})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(rip.x, rip.y, 6 + t * rip.maxR, 3 + t * rip.maxR * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 2. Farm plots
    if (this.camX < 620 && this.camY + viewH > 540) {
      this.drawFarmPlots(ctx);
    }

    // 3. Town center fountain with animated expanding water ripples
    if (isVisible(372, 368)) {
      const fountainSprite = getLoadedSprite('fountain');
      if (fountainSprite) {
        const fw = 98;
        const fh = Math.round((fountainSprite.height / fountainSprite.width) * fw);
        ctx.fillStyle = 'rgba(20, 26, 20, 0.25)';
        ctx.beginPath();
        ctx.ellipse(372, 380, 48, 24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(fountainSprite, Math.round(372 - fw / 2), Math.round(390 - fh), fw, fh);
        // Animated expanding ripple rings & sparkles inside basin
        const r1 = ((this.elapsed * 0.7) % 1);
        const r2 = ((this.elapsed * 0.7 + 0.5) % 1);
        ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - r1) * 0.55})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(372, 355, 14 + r1 * 18, 6 + r1 * 8, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - r2) * 0.48})`;
        ctx.beginPath();
        ctx.ellipse(372, 355, 14 + r2 * 18, 6 + r2 * 8, 0, 0, Math.PI * 2);
        ctx.stroke();
        const sp = 0.45 + Math.sin(this.elapsed * 5.2) * 0.45;
        ctx.fillStyle = `rgba(255, 255, 255, ${sp})`;
        ctx.fillRect(354, 344 + Math.round(Math.sin(this.elapsed * 6) * 2), 3, 3);
        ctx.fillRect(388, 350 + Math.round(Math.cos(this.elapsed * 5.5) * 2), 3, 2);
        ctx.fillRect(370, 366, 4, 2);
      } else {
        drawFountainPixel(ctx, 372, 368, this.elapsed);
      }
    }

    // 4. Depth-sorted draw list with frustum culling (trees, cottage, NPCs, monsters, player, pet, lanterns)
    const evening = eveningGlow;
    const snow = Math.max(this.snowCover, getLyingSnow(this.py));
    drawSunShadows(ctx, this.getShadowCasters(isVisible), getSun(this.save.timeOfDay, this.save.weather), view, plain);
    const renderList: Array<{ y: number; draw: () => void }> = getStructures(ctx, view, this.save.language ?? 'en', snow);
    for (const prop of SCENERY) {
      if (!isVisible(prop.x, prop.y)) continue;
      const image = getPropImage(prop);
      renderList.push({
        y: prop.y,
        draw: () => {
          drawProp(ctx, image, prop.x, prop.y);
          if (!getCave(prop.x, prop.y) && prop.kind !== 'brazier') {
            const w = image.width * 2;
            const h = image.height * 2;
            drawSnowCap(ctx, image, Math.round(prop.x - w / 2), Math.round(prop.y + 4 - h), w, h, snow);
          }
          if (prop.kind === 'brazier') drawFlame(ctx, prop.x, prop.y - 38, this.elapsed);
        },
      });
    }

    const cottageSprite = getLoadedSprite('cottage');
    const cottageX = 136;
    const cottageY = 720;
    const cottageScale = 1 + (this.save.cottageLevel - 1) * 0.065;
    const cottageW = Math.round(142 * cottageScale);
    const cottageH = cottageSprite ? Math.round((cottageSprite.height / cottageSprite.width) * cottageW) : 130;
    if (isVisible(cottageX, cottageY - 40)) {
      renderList.push({
        y: cottageY,
        draw: () => {
          if (cottageSprite) {
            const dx = Math.round(cottageX - cottageW / 2);
            const dy = Math.round(cottageY - cottageH);
            // Grounded flat-foundation contact shadow flush under the stone base
            ctx.fillStyle = 'rgba(24, 18, 10, 0.22)';
            ctx.beginPath();
            ctx.roundRect(dx + 2, cottageY - 4, cottageW - 4, 15 * cottageScale, 7);
            ctx.fill();
            ctx.fillStyle = 'rgba(18, 12, 8, 0.34)';
            ctx.beginPath();
            ctx.roundRect(dx + 4, cottageY - 5, cottageW - 8, 9, 4);
            ctx.fill();
            // Soft golden flickering hearth window warmth
            if (evening > 0.08) {
              const flicker = 0.88 + Math.sin(this.elapsed * 6.5) * 0.08 + Math.sin(this.elapsed * 11.3) * 0.04;
              ctx.fillStyle = `rgba(255, 206, 108, ${evening * 0.32 * flicker})`;
              ctx.beginPath();
              ctx.ellipse(cottageX, cottageY - 26, cottageW * 0.56, 46 * cottageScale, 0, 0, Math.PI * 2);
              ctx.fill();
              // Warm hearth light spilling onto porch stones
              ctx.fillStyle = `rgba(255, 222, 140, ${evening * 0.24 * flicker})`;
              ctx.beginPath();
              ctx.ellipse(cottageX, cottageY + 4, 34 * cottageScale, 13, 0, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.drawImage(cottageSprite, dx, dy, cottageW, cottageH);
            drawSnowCap(ctx, cottageSprite, dx, dy, cottageW, cottageH, snow, 0.56);
          } else {
            drawCottagePixel(ctx, cottageX, cottageY, this.save.cottageLevel, evening);
          }
        },
      });
    }

    const stallSprite = getStallImage();
    const greenhouseSprite = getLoadedSprite('greenhouse');
    const wellSprite = getLoadedSprite('well');
    // Cozy front-facing market stalls grounded flat behind town NPCs
    if (isVisible(248, 206)) {
      renderList.push({
        y: 212,
        draw: () => {
          if (stallSprite) {
            const sw = 128;
            const sh = Math.round((stallSprite.height / stallSprite.width) * sw);
            const sdx = Math.round(248 - sw / 2);
            const baseY = 216;
            ctx.fillStyle = 'rgba(24, 18, 10, 0.24)';
            ctx.beginPath();
            ctx.roundRect(sdx + 6, baseY - 3, sw - 12, 12, 6);
            ctx.fill();
            ctx.fillStyle = 'rgba(18, 12, 8, 0.36)';
            ctx.beginPath();
            ctx.roundRect(sdx + 10, baseY - 4, sw - 20, 7, 3);
            ctx.fill();
            ctx.drawImage(stallSprite, sdx, Math.round(baseY - sh), sw, sh);
            drawSnowCap(ctx, stallSprite, sdx, Math.round(baseY - sh), sw, sh, snow, 0.34);
          } else {
            drawMarketStallPixel(ctx, 248, 206, '#D9534F');
          }
        },
      });
    }
    if (isVisible(492, 202)) {
      renderList.push({
        y: 210,
        draw: () => {
          if (stallSprite) {
            const sw = 128;
            const sh = Math.round((stallSprite.height / stallSprite.width) * sw);
            const sdx = Math.round(492 - sw / 2);
            const baseY = 214;
            ctx.fillStyle = 'rgba(24, 18, 10, 0.24)';
            ctx.beginPath();
            ctx.roundRect(sdx + 6, baseY - 3, sw - 12, 12, 6);
            ctx.fill();
            ctx.fillStyle = 'rgba(18, 12, 8, 0.36)';
            ctx.beginPath();
            ctx.roundRect(sdx + 10, baseY - 4, sw - 20, 7, 3);
            ctx.fill();
            ctx.save();
            ctx.translate(492, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(stallSprite, Math.round(-sw / 2), Math.round(baseY - sh), sw, sh);
            drawSnowCap(ctx, stallSprite, Math.round(-sw / 2), Math.round(baseY - sh), sw, sh, snow, 0.34);
            ctx.restore();
          } else {
            drawMarketStallPixel(ctx, 492, 202, '#4A89A8');
          }
        },
      });
    }
    // Glowing front-facing glass greenhouse grounded flat next to the farm
    if (isVisible(572, 650)) {
      renderList.push({
        y: 668,
        draw: () => {
          if (greenhouseSprite) {
            const gw = 148;
            const gh = Math.round((greenhouseSprite.height / greenhouseSprite.width) * gw);
            const gdx = Math.round(572 - gw / 2);
            const baseY = 668;
            ctx.fillStyle = 'rgba(20, 28, 20, 0.24)';
            ctx.beginPath();
            ctx.roundRect(gdx + 4, baseY - 4, gw - 8, 14, 7);
            ctx.fill();
            ctx.fillStyle = 'rgba(16, 22, 16, 0.36)';
            ctx.beginPath();
            ctx.roundRect(gdx + 8, baseY - 4, gw - 16, 8, 4);
            ctx.fill();
            ctx.drawImage(greenhouseSprite, gdx, Math.round(baseY - gh), gw, gh);
            drawSnowCap(ctx, greenhouseSprite, gdx, Math.round(baseY - gh), gw, gh, snow, 0.5);
          } else {
            drawGreenhousePixel(ctx, 572, 652);
          }
        },
      });
    }
    renderList.push(...getGatherItems(ctx, this.save, {
      elapsed: this.elapsed, snow, busy: this.areBeesOut(), gather: this.gather, hero: { x: this.px, y: this.py }, isVisible,
    }));
    if (this.camY < 200) renderList.push(...getNorthItems(ctx, this.save, this.elapsed, snow, isVisible), ...getNorthLife(ctx, isVisible));
    renderList.push(...this.farm.getItems(ctx, this.save, getHour(this.save.timeOfDay), this.elapsed, snow, isVisible));
    // Charming cobblestone farm well near plots
    if (wellSprite && isVisible(558, 760)) {
      renderList.push({
        y: 760,
        draw: () => {
          const ww = 66;
          const wh = Math.round((wellSprite.height / wellSprite.width) * ww);
          ctx.fillStyle = 'rgba(20, 28, 20, 0.25)';
          ctx.beginPath();
          ctx.ellipse(558, 758, 28, 11, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.drawImage(wellSprite, Math.round(558 - ww / 2), Math.round(766 - wh), ww, wh);
          drawSnowCap(ctx, wellSprite, Math.round(558 - ww / 2), Math.round(766 - wh), ww, wh, snow, 0.45);
        },
      });
    }
    // Lush flowering berry bushes with springy rustle when Hero/Pet brushes past
    const plainBush = getLoadedSprite('berryBushBare') ?? getLoadedSprite('bush');
    for (let bi = 0; bi < BUSHES.length; bi += 1) {
      const [bx, by, ber] = BUSHES[bi];
      if (!isVisible(bx, by)) continue;
      const bearing = BUSH_PLANT.get(bi);
      const bushKey = bearing?.fruit === 'blue_berry' ? 'blueberryBush' as const : 'berryBush' as const;
      const bushSprite = (bearing && getLoadedSprite(`${bushKey}${getFruitLook(this.save, bearing)}`)) || plainBush;
      const swayAmt = this.bushSway[bi] ?? 0;
      const burnedAmt = Math.min(1, (this.bushBurn[bi] ?? 0) / 5);
      renderList.push({
        y: by,
        draw: () => {
          if (bushSprite) {
            const bh = ber ? 46 : 42;
            const bw = Math.round((bushSprite.width / bushSprite.height) * bh);
            ctx.fillStyle = 'rgba(18, 26, 18, 0.24)';
            ctx.beginPath();
            ctx.ellipse(bx, by + 6, bw * 0.44, 8, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.save();
            ctx.translate(Math.round(bx), Math.round(by + 10));
            ctx.transform(1, 0, swayAmt, 1, 0, 0);
            if (burnedAmt > 0.05) {
              ctx.filter = `brightness(${1 - burnedAmt * 0.45}) sepia(${burnedAmt * 0.7})`;
            }
            ctx.drawImage(bushSprite, Math.round(-bw / 2), Math.round(-bh), bw, bh);
            drawSnowCap(ctx, bushSprite, Math.round(-bw / 2), Math.round(-bh), bw, bh, snow, 0.86, 3);
            ctx.filter = 'none';
            ctx.restore();
          } else {
            drawBushPixel(ctx, bx, by, ber);
          }
        },
      });
    }

    const cherrySprite = getLoadedSprite('cherryTree');
    const pineSprite = getLoadedSprite('pineTree');
    const oakSprite = getLoadedSprite('oakTree');
    const autumnSprite = getLoadedSprite('autumnTree');
    const birchSprite = getLoadedSprite('birchTree');
    for (let ti = 0; ti < TREES.length; ti += 1) {
      const t = TREES[ti];
      if (!isVisible(t.x, t.y)) continue;
      const shakePower = this.treeShake[ti] ?? 0;
      const stage = this.treeStage[ti];
      const cut = WOOD_TREES.get(ti);
      if (stage && cut) {
        renderList.push({
          y: stage === 1 ? t.y - 6 : t.y,
          draw: () => drawYoung(ctx, cut, stage, getLoadedSprite(`${t.kind}Tree`), treeHeight(t.kind), Math.sin(this.elapsed * 1.9 + t.x) * 0.035, this.treePop[ti]),
        });
        continue;
      }
      const chopped = this.treeHp.get(cut?.id ?? '');
      const pop = this.treePop[ti];
      const fruitTree = TREE_PLANT.get(ti);
      const fruitSprite = fruitTree && getLoadedSprite(`${t.kind as 'apple' | 'orange'}Tree${getFruitLook(this.save, fruitTree)}`);
      renderList.push({
        y: t.y,
        draw: () => {
          const sp =
            fruitSprite ? fruitSprite
              : t.kind === 'birch' && birchSprite ? birchSprite
              : t.kind === 'cherry'
              ? cherrySprite
              : t.kind === 'pine'
              ? pineSprite
              : t.kind === 'autumn'
              ? autumnSprite
              : oakSprite;
          if (sp) {
            const targetH = treeHeight(t.kind);
            const dw = Math.round((sp.width / sp.height) * targetH);
            // Tight dark root-anchor contact shadow right under trunk base
            ctx.fillStyle = 'rgba(18, 12, 8, 0.36)';
            ctx.beginPath();
            ctx.ellipse(t.x, t.y + 11, t.kind === 'pine' ? 14 : 18, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            // Breeze sway + impact shake pivoted from trunk base!
            const sway =
              Math.sin(this.elapsed * 1.45 + t.x * 0.04) * 0.02 +
              (shakePower > 0 ? Math.sin(this.elapsed * 42) * shakePower * 0.095 : 0);
            ctx.save();
            ctx.translate(Math.round(t.x), Math.round(t.y + 12));
            ctx.transform(1, 0, sway, 1 - Math.sin(pop * Math.PI * 2) * pop * 0.12, 0, 0);
            ctx.globalAlpha = this.treeAlpha[ti];
            ctx.drawImage(sp, Math.round(-dw / 2), Math.round(-targetH), dw, targetH);
            drawSnowCap(ctx, sp, Math.round(-dw / 2), Math.round(-targetH), dw, targetH, snow, 0.8);
            ctx.restore();
            if (cut && chopped !== undefined) drawNotch(ctx, t.x, t.y, this.chop?.tree === cut ? this.chop.side : 1, 1 - chopped / this.getChops(cut));
          } else {
            drawTreePixel(ctx, t.x, t.y, t.kind === 'cherry' || t.kind === 'pine' ? t.kind : 'oak');
          }
        },
      });
    }

    for (const f of this.falling) {
      const kind = TREES[f.tree.index].kind;
      const sprite = getLoadedSprite(`${kind}Tree`);
      if (sprite) renderList.push({ y: f.tree.y + 1, draw: () => drawFalling(ctx, f, sprite, treeHeight(kind)) });
    }
    for (const o of this.flyingWood) if (o.t > 0) renderList.push({ y: o.y + 30, draw: () => drawFlyingWood(ctx, o, o.goat ? this.petX : this.px, o.goat ? this.petY : this.py) });

    const palmSprite = getLoadedSprite('palmTree');
    for (let pi = 0; pi < PALM_TREES.length; pi += 1) {
      const p = PALM_TREES[pi];
      if (!isVisible(p.x, p.y)) continue;
      renderList.push({
        y: p.y,
        draw: () => {
          if (!palmSprite) return;
          const targetH = Math.round(142 * p.scale);
          const dw = Math.round((palmSprite.width / palmSprite.height) * targetH);
          // Grounded trunk base contact shadow
          ctx.fillStyle = 'rgba(72, 46, 22, 0.38)';
          ctx.beginPath();
          ctx.ellipse(p.x, p.y + 8, 15 * p.scale, 5.5 * p.scale, 0, 0, Math.PI * 2);
          ctx.fill();
          // Gentle ocean breeze sway pivoted from base
          const sway = Math.sin(this.elapsed * 1.55 + pi * 1.2) * 0.032;
          ctx.save();
          ctx.translate(Math.round(p.x), Math.round(p.y + 10));
          ctx.transform(p.flip ? -1 : 1, 0, sway, 1, 0, 0);
          ctx.globalAlpha = this.palmAlpha[pi];
          ctx.drawImage(palmSprite, Math.round(-dw / 2), Math.round(-targetH), dw, targetH);
          drawSnowCap(ctx, palmSprite, Math.round(-dw / 2), Math.round(-targetH), dw, targetH, snow, 0.5);
          ctx.restore();
        },
      });
    }

    renderList.push(...getYardStanding(ctx, this.save, isVisible, snow, (gx, gy) => {
      const r = 38 + evening * 18 + Math.sin(this.elapsed * 3.4 + gx) * 3.5;
      ctx.save();
      ctx.globalAlpha = 0.24 + evening * 0.72;
      ctx.drawImage(getLanternHalo(), Math.round(gx - r), Math.round(gy - r), r * 2, r * 2);
      ctx.restore();
    }));
    const ghost = this.getGhost();
    if (ghost) renderList.push({ y: ghost.y + 3, draw: () => drawGhost(ctx, ghost, !this.whyNotThere(ghost), this.elapsed) });

    const lanternSprite = getLoadedSprite('lanternPost');
    for (let li = 0; li < LANTERNS.length; li += 1) {
      const l = LANTERNS[li];
      if (!isVisible(l.x, l.y)) continue;
      const lShake = this.lanternShake[li] ?? 0;
      renderList.push({
        y: l.y,
        draw: () => {
          if (lanternSprite) {
            const lh = 64;
            const lw = Math.round((lanternSprite.width / lanternSprite.height) * lh);
            const flip = l.x > 372 && l.x < 600;
            const lSway = lShake > 0 ? Math.sin(this.elapsed * 26 + li) * lShake * 0.08 : 0;
            ctx.fillStyle = 'rgba(24, 18, 10, 0.28)';
            ctx.beginPath();
            ctx.ellipse(l.x, l.y + 6, 13, 5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.save();
            ctx.translate(Math.round(l.x), Math.round(l.y + 8));
            ctx.transform(1, 0, lSway, 1, 0, 0);
            if (flip) ctx.scale(-1, 1);
            ctx.drawImage(lanternSprite, Math.round(-lw * 0.42), Math.round(-lh), lw, lh);
            drawSnowCap(ctx, lanternSprite, Math.round(-lw * 0.42), Math.round(-lh), lw, lh, snow, 0.3, 2);
            ctx.restore();
            // Warm glowing amber halo anchored to the hanging glass lantern
            const glowStrength = 0.24 + evening * 0.72 + lShake * 0.15;
            const r = 38 + evening * 18 + Math.sin(this.elapsed * 3.4 + l.x) * 3.5;
            const gx = l.x + (flip ? -lw * 0.22 : lw * 0.22) + lSway * 22;
            const gy = l.y - lh * 0.48;
            ctx.save();
            ctx.globalAlpha = Math.min(1, glowStrength);
            ctx.drawImage(getLanternHalo(), Math.round(gx - r), Math.round(gy - r), r * 2, r * 2);
            ctx.restore();
          } else {
            drawLanternPixel(ctx, l.x, l.y, evening, this.elapsed);
          }
        },
      });
    }

    // Cozy depth-sorted village dressing props (AI Pixel 2D sprites with warm shadows & crisp fallbacks)
    const benchSprite = getLoadedSprite('bench');
    const crateSprite = getLoadedSprite('crate');
    const barrelSprite = getLoadedSprite('barrel');
    const flowerPotSprite = getLoadedSprite('flowerPot');

    const drawBench = (bx: number, by: number) => {
      if (benchSprite) {
        const bw = 64;
        const bh = Math.round((benchSprite.height / benchSprite.width) * bw);
        const baseY = by + 8;
        // Soft flat bench shadow + tight anchor ovals under both pairs of iron legs
        ctx.fillStyle = 'rgba(32, 22, 12, 0.24)';
        ctx.beginPath();
        ctx.roundRect(bx - bw * 0.44, baseY - 3, bw * 0.88, 9, 4.5);
        ctx.fill();
        ctx.fillStyle = 'rgba(20, 14, 8, 0.36)';
        ctx.beginPath();
        ctx.ellipse(bx - bw * 0.37, baseY, 7, 3.2, 0, 0, Math.PI * 2);
        ctx.ellipse(bx + bw * 0.37, baseY, 7, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(benchSprite, Math.round(bx - bw / 2), Math.round(baseY - bh), bw, bh);
        drawSnowCap(ctx, benchSprite, Math.round(bx - bw / 2), Math.round(baseY - bh), bw, bh, snow, 0.7, 2);
      } else {
        drawBenchPixel(ctx, bx, by);
      }
    };
    const drawCrateOrBarrel = (cx: number, cy: number, variant: 'apples' | 'greens' | 'barrel') => {
      const sp = variant === 'barrel' ? barrelSprite : crateSprite;
      if (sp) {
        const w = variant === 'barrel' ? 30 : 36;
        const h = Math.round((sp.height / sp.width) * w);
        const baseY = cy + 7;
        ctx.fillStyle = 'rgba(26, 18, 10, 0.28)';
        ctx.beginPath();
        if (variant === 'barrel') {
          ctx.ellipse(cx, baseY - 1, w * 0.46, 5.5, 0, 0, Math.PI * 2);
        } else {
          ctx.roundRect(cx - w * 0.48, baseY - 3, w * 0.96, 7, 3.5);
        }
        ctx.fill();
        ctx.save();
        if (variant === 'greens') {
          ctx.translate(cx, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(sp, Math.round(-w / 2), Math.round(baseY - h), w, h);
        } else {
          ctx.translate(cx, 0);
          ctx.drawImage(sp, Math.round(-w / 2), Math.round(baseY - h), w, h);
        }
        drawSnowCap(ctx, sp, Math.round(-w / 2), Math.round(baseY - h), w, h, snow, 0.4, 2);
        ctx.restore();
      } else {
        drawCrateClusterPixel(ctx, cx, cy, variant);
      }
    };
    const drawPot = (fx: number, fy: number, fallbackColor: string) => {
      if (flowerPotSprite) {
        const w = 24;
        const h = Math.round((flowerPotSprite.height / flowerPotSprite.width) * w);
        ctx.fillStyle = 'rgba(28, 20, 10, 0.28)';
        ctx.beginPath();
        ctx.ellipse(fx, fy + 5, 10, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(flowerPotSprite, Math.round(fx - w / 2), Math.round(fy + 6 - h), w, h);
        drawSnowCap(ctx, flowerPotSprite, Math.round(fx - w / 2), Math.round(fy + 6 - h), w, h, snow, 0.4, 3);
      } else {
        drawFlowerPotPixel(ctx, fx, fy, fallbackColor);
      }
    };

    const drawNoticeboard = (nx: number, ny: number) => {
      ctx.fillStyle = 'rgba(24, 16, 10, 0.28)';
      ctx.beginPath();
      ctx.ellipse(nx, ny + 3, 31, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(getNoticeBoard(), nx - 37, ny - 71);
      if (this.snowCover > 0.03) {
        // Lying in steps down both sides of the roof
        ctx.globalAlpha = this.snowCover;
        for (const [tone, deep] of [['#AFC3DA', 7], ['#EDF4FA', 5]] as const) {
          ctx.fillStyle = tone;
          for (let i = 1; i < 9; i += 1) {
            const out = 3 + i * 3;
            const h = deep + (i % 3 === 1 ? 2 : 0);
            ctx.fillRect(nx - out, ny - 69 + i * 2, 3, h);
            ctx.fillRect(nx + out - 3, ny - 69 + i * 2, 3, h);
          }
          ctx.fillRect(nx - 3, ny - 69, 6, deep + 2);
        }
        ctx.globalAlpha = 1;
      }
      // Pulsing golden/wax-seal indicator when quests are ready to claim
      const readyQ = this.save.dailyQuests.filter((q) => q.progress >= q.target && !q.claimed).length;
      if (readyQ > 0) {
        const bob = Math.sin(this.elapsed * 5) * 2;
        ctx.fillStyle = '#3B120C';
        ctx.beginPath();
        ctx.arc(nx, ny - 82 + bob, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#D94330';
        ctx.beginPath();
        ctx.arc(nx, ny - 82 + bob, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF5DE';
        ctx.font = '14px "VT323", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('!', nx, ny - 78 + bob);
      }
    };

    const props: Array<{ y: number; x: number; draw: () => void }> = [
      { x: 204, y: 314, draw: () => drawNoticeboard(204, 314) },
      ...BENCHES.map(([x, y]) => ({ x, y, draw: () => drawBench(x, y) })),
      ...SQUARE_PROPS.map(({ kind, x, y, color }) => ({ x, y, draw: () => (kind === 'pot' ? drawPot(x, y, color!) : drawCrateOrBarrel(x, y, kind)) })),
    ];
    for (const p of VILLAGE_PROPS) {
      const draw =
        p.kind === 'bench'
          ? () => drawBench(p.x, p.y)
          : p.kind === 'pot'
            ? () => drawPot(p.x, p.y, '#FF9EC6')
            : () => drawCrateOrBarrel(p.x, p.y, p.kind as 'apples' | 'greens' | 'barrel');
      props.push({ x: p.x, y: p.y, draw });
    }
    const houseBelow = this.getHouseBelow();
    /** On a roof the hero is in front of the house. */
    const heroDepth = this.seat ? this.seat.y + 5 : houseBelow ? Math.max(this.py, houseBelow.front + 1) : this.py;
    renderList.push(
      ...getVillageItems(ctx, {
        elapsed: this.elapsed,
        evening,
        snow,
        hero: { x: this.px, y: heroDepth },
        isVisible,
      })
    );
    renderList.push(...getTowerItems(ctx, this.save, { snow, flame: this.getFlame(), hero: { x: this.px, y: heroDepth }, isVisible }));
    if (this.camX < -300) renderList.push(...getSeaItems(ctx, { elapsed: this.elapsed, evening, snow, hero: { x: this.px, y: heroDepth }, isVisible }, this.save));
    if (isVisible(SLIP.x, SLIP.y)) renderList.push({ y: SLIP.y - 4, draw: () => drawSlip(ctx, this.save.boat) });
    const { boat } = this;
    if (boat && this.save.boat && isVisible(boat.x, boat.y)) {
      renderList.push({ y: boat.y + 8, draw: () => drawBoat(ctx, boat, this.save.boat!, this.elapsed, hasWind(this.save), this.aboard ? () => this.drawPlayer(ctx) : undefined) });
    }
    for (const p of props) {
      if (isVisible(p.x, p.y)) renderList.push({ y: p.y, draw: p.draw });
    }

    for (const cr of [...CAVERN_CRYSTALS, ...FROST_CRYSTALS]) {
      if (!isVisible(cr.x, cr.y)) continue;
      renderList.push({ y: cr.y, draw: () => drawProp(ctx, getCrystalImage(cr.color, cr.glow, cr.h), cr.x, cr.y + 4) });
    }

    for (const npc of this.npcsOutside) {
      if (!isVisible(npc.x, npc.y)) continue;
      renderList.push({ y: Math.round(npc.y), draw: () => this.drawVillager(ctx, npc) });
    }

    this.drawTelegraphs(ctx, isVisible);
    for (const m of this.monsters) {
      if (!isVisible(m.x, m.y)) continue;
      if (m.species === 'shark' && (m.state === 'idle' || m.state === 'chase') && m.hitFlash <= 0) {
        renderList.push({ y: m.y, draw: () => drawFin(ctx, m.x, m.y, m.state === 'idle' ? m.homeX < m.x : this.px < m.x, Boolean(m.walking), this.elapsed) });
        continue;
      }
      const wet = (m.species === 'crab' ? false : isSeaKind(m.species) && !m.jump) || m.y < 0 && !HOVER[m.species] && !m.jump && getRiverDepth(m.x, m.y) > 8;
      const veil = this.getVeil(m);
      if (veil < 1) {
        renderList.push({ y: m.y, draw: () => { ctx.save(); ctx.globalAlpha = veil; this.drawMonster(ctx, m); ctx.restore(); } });
        continue;
      }
      renderList.push({ y: m.y, draw: () => (wet ? this.drawAfloat(ctx, m.x, m.y, 9, () => this.drawMonster(ctx, m)) : this.drawMonster(ctx, m)) });
    }
    for (const s of this.stones) renderList.push({ y: s.hops[s.hops.length - 1].y, draw: () => this.drawStone(ctx, s) });
    for (const s of this.strikes) renderList.push({ y: s.y, draw: () => this.drawStrike(ctx, s) });
    for (const f of this.fallen) renderList.push({ y: f.y - 14, draw: () => this.drawFallen(ctx, f) });

    const activePet = this.getActivePet();
    if (activePet && this.riding) {
      renderList.push({ y: this.py, draw: () => (this.ferried ? this.drawAfloat(ctx, this.px, this.py, 14, () => this.drawRider(ctx, activePet)) : this.drawRider(ctx, activePet)) });
    } else if (activePet && !this.flight && !this.aboard && isVisible(this.petX, this.petY)) {
      const wet = !['bat', 'wisp'].includes(activePet.species) && (this.getWater(this.petX, this.petY)?.depth ?? 0) > 8;
      renderList.push({ y: this.petY, draw: () => (wet ? this.drawAfloat(ctx, this.petX, this.petY, 6, () => this.drawPet(ctx, activePet)) : this.drawPet(ctx, activePet)) });
    }
    if (this.petShield >= 1) {
      renderList.push({
        y: this.py + 1,
        draw: () => {
          ctx.strokeStyle = '#8FE0FF';
          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.45 + Math.sin(this.elapsed * 4) * 0.12;
          ctx.beginPath();
          ctx.ellipse(this.px, this.py - 8, 24, 30, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        },
      });
    }

    for (const r of this.rings) renderList.push({ y: heroDepth + 0.6, draw: () => drawHum(ctx, r) });
    const dive = this.jump?.phase === 'air' ? this.jump.dive : undefined;
    if (dive && dive.t > HANG - 0.06) {
      // The sound takes shape above and catches up with the hero
      const k = Math.min(1, (dive.t - HANG + 0.06) / 0.1);
      renderList.push({ y: heroDepth + 0.6, draw: () => drawBell(ctx, this.px, this.py + 18 - this.getLift() - (1 - k) * 34, k * 0.42) });
    }
    for (const s of this.airSteps) renderList.push({ y: heroDepth - 0.5, draw: () => this.drawAirStep(ctx, s) });
    if (this.aboard) {
      // Drawn with the boat
    } else if (this.swimming) {
      // A dive leaves only bubbles
      if (this.dashTimer <= 0) renderList.push({ y: this.py, draw: () => this.drawAfloat(ctx, this.px, this.py, 11, () => this.drawPlayer(ctx)) });
    } else if (this.drill?.kind === 'breath') {
      renderList.push({ y: this.py, draw: () => this.drawAfloat(ctx, this.px, this.py, 27, () => this.drawPlayer(ctx)) });
    } else if (this.flight) {
      const f = this.flight;
      // Over the tree tops
      renderList.push({ y: 1e6, draw: () => this.drawFlyer(ctx, f) });
    } else if (this.drill?.kind === 'sword') {
      const { lean } = this.drill;
      renderList.push({ y: this.py, draw: () => this.drawOnSword(ctx, 13 + Math.sin(this.elapsed * 2) * 2, lean * 0.42, 1, false) });
    } else if (this.drill?.kind === 'hop' || this.drill?.kind === 'balance') {
      const { kind, lean } = this.drill;
      renderList.push({
        y: this.py,
        draw: () => {
          ctx.save();
          ctx.translate(this.px, this.py + 12 - (kind === 'hop' ? Math.round(Math.sin(this.hopTime * Math.PI) * 26) : 0));
          if (kind === 'balance') ctx.rotate(lean * 0.42);
          ctx.translate(-this.px, -this.py - 12);
          this.drawPlayer(ctx);
          ctx.restore();
          if (kind === 'balance') drawShower(ctx, this.px, this.py, this.elapsed);
        },
      });
    } else if (!this.riding || !activePet) {
      renderList.push({
        y: heroDepth,
        draw: () => {
          // Everything about the hero is drawn from the surface under its feet
          ctx.save();
          ctx.translate(0, -Math.round(this.getFloor()));
          this.drawPlayer(ctx);
          if (this.sit) drawAir(ctx, this.sit, this.px, this.py + 13);
          if (evening > 0.45 && !this.seat) this.drawHandLantern(ctx);
          ctx.restore();
        },
      });
    }

    // Drops
    for (const d of this.drops) {
      if (!isVisible(d.x, d.y)) continue;
      renderList.push({ y: d.y, draw: () => drawDrop(ctx, d, this.elapsed) });
    }
    const named = this.drops.filter((d) => d.age > LANDED && !d.pulled && getDropRank(d) > 0 && Math.hypot(d.x - this.px, d.y - this.py) < 230);
    if (named.length) renderList.push({ y: 1e6 - 1, draw: () => drawDropNames(ctx, named.map((drop) => ({ drop, name: this.getDropName(drop) }))) });

    const flying = getLessonStep(this.save, 'fly');
    if ((flying === 2 || flying === 3) && this.drill?.kind !== 'sword' && !this.flight && isVisible(LENT_SWORD.x, LENT_SWORD.y)) renderList.push({ y: LENT_SWORD.y, draw: () => drawLentSword(ctx, this.elapsed) });
    if (flying === 3) {
      CLOUD_GATES.forEach(([x, y], i) => {
        if (isVisible(x, y)) renderList.push({ y: 1e6 - 1, draw: () => drawCloudGate(ctx, x, y, this.elapsed + i, i < this.gatesPassed ? 'passed' : i === this.gatesPassed ? 'next' : 'later') });
      });
    }
    const over = this.flyover;
    if (over) {
      // On top of whatever it came down on
      renderList.push({ y: 1e6, draw: () => drawFeather(ctx, over) });
      renderList.push({ y: 1e6, draw: () => drawFlyover(ctx, over) });
    }
    const parting = this.partingSword;
    if (parting) renderList.push({ y: parting.y + 60, draw: () => drawPartingSword(ctx, parting) });
    if (getLessonStep(this.save, 'swim') === 3) {
      BUOYS.forEach((b, i) => renderList.push({ y: b.y, draw: () => drawBuoy(ctx, b.x, b.y, this.elapsed + i, this.floatsPassed.has(i)) }));
    }
    for (const rock of ORE_ROCKS) {
      if (!isVisible(rock.x, rock.y)) continue;
      renderList.push({
        y: rock.y,
        draw: () => drawOreRock(
          ctx, rock, isMined(this.save, rock.id), this.rockShake?.id === rock.id ? this.rockShake.left : 0,
          1 - (this.rockHp.get(rock.id) ?? 99) / this.getBlows(rock), this.elapsed
        ),
      });
    }
    for (const o of this.flyingOre) renderList.push({ y: o.y + 30, draw: () => drawFlyingOre(ctx, o, this.px, this.py) });
    if (isVisible(HEARTH.x, HEARTH.y)) renderList.push({ y: HEARTH.y + 14, draw: () => this.drawHearth(ctx) });
    if (isVisible(LOOKOUT.x, LOOKOUT.y)) {
      const bench = getLoadedSprite('bench');
      if (bench) {
        const [bx, by, bw] = [LOOKOUT.x, LOOKOUT.y, 62];
        const bh = Math.round((bench.height / bench.width) * bw);
        renderList.push({
          y: by,
          draw: () => {
            ctx.fillStyle = 'rgba(20, 28, 50, 0.26)';
            ctx.beginPath();
            ctx.ellipse(bx, by, bw * 0.5, 7, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.drawImage(bench, bx - bw / 2, by + 4 - bh, bw, bh);
            drawSnowCap(ctx, bench, bx - bw / 2, by + 4 - bh, bw, bh, 1, 0.3);
          },
        });
      }
    }
    if (getLessonStep(this.save, 'swim') === 4 && !this.save.baitBox) renderList.push({ y: BAIT_BOX.y, draw: () => drawBaitBox(ctx, BAIT_BOX.x, BAIT_BOX.y) });

    renderList.sort((a, b) => a.y - b.y);
    for (const item of renderList) item.draw();
    if (this.drill) drawDrill(ctx, this.drill, this.px, this.py);

    // Gentle curling chimney smoke puffs + occasional warm hearth ember sparks at dusk
    if (isVisible(cottageX, cottageY - cottageH)) {
      const smokeBaseX = cottageSprite ? Math.round(cottageX + cottageW * 0.27) : cottageX + 36;
      const smokeBaseY = cottageSprite ? Math.round(cottageY - cottageH * 0.94) : cottageY - 122;
      for (let i = 0; i < 4; i += 1) {
        const phase = (this.elapsed * 0.45 + i * 0.25) % 1;
        const sx2 = smokeBaseX + Math.sin(this.elapsed * 1.4 + i) * 6 + phase * 18;
        const sy2 = smokeBaseY - phase * 46;
        const rad = 5 + phase * 9;
        ctx.fillStyle = `rgba(255, 250, 240, ${(1 - phase) * 0.5})`;
        ctx.beginPath();
        ctx.arc(sx2, sy2, rad, 0, Math.PI * 2);
        ctx.fill();
        if (evening > 0.2 && i % 2 === 0) {
          ctx.fillStyle = `rgba(255, 200, 108, ${(1 - phase) * evening * 0.8})`;
          ctx.fillRect(Math.round(sx2 + Math.sin(this.elapsed * 5 + i) * 4), Math.round(sy2 + 4), 2, 2);
        }
      }
    }

    // Living world wildlife: fluttering pastel butterflies & startled pecking sparrows
    this.drawWildlife(ctx, isVisible);
    if (this.camY < -1500 && this.save.weather !== 'rain' && this.save.weather !== 'snow') drawDragonflies(ctx, this.elapsed, 1 - evening, isVisible);

    // Contracting ground impact telegraph rings for delayed heavy slams
    for (const ps of this.pendingSlams) {
      const prog = Math.max(0, Math.min(1, 1 - ps.delay / ps.maxDelay));
      ctx.save();
      ctx.fillStyle = `${ps.color}26`;
      ctx.strokeStyle = ps.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(ps.x, ps.y, ps.radius, ps.radius * GROUND_SQUASH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(ps.x, ps.y, ps.radius * (1 - prog * 0.65), ps.radius * GROUND_SQUASH * (1 - prog * 0.65), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Subtle pixel-crisp ground aim reticle when holding ranged weapons in hunting zones
    const zNow = this.getZone();
    if (this.pointerAim && (zNow === 'forest' || zNow === 'cavern' || zNow === 'frost_cavern') && (this.save.weapon === 'bow' || this.save.weapon === 'staff')) {
      const { x: mx, y: my } = this.screenToWorld(this.mouseX, this.mouseY);
      const aimA = Math.atan2(my - this.py, mx - this.px);
      const aimD = Math.min(this.save.weapon === 'bow' ? 195 : 175, Math.hypot(mx - this.px, my - this.py));
      const rx = Math.round(this.px + Math.cos(aimA) * aimD);
      const ry = Math.round(this.py + Math.sin(aimA) * aimD);
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = '#FFE082';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(rx, ry, 11, 6.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#FFE082';
      ctx.fillRect(rx - 1, ry - 1, 2, 2);
      ctx.restore();
    }

    if (this.gust) drawGust(ctx, this.gust);
    this.drawParticles(ctx);

    // Drifting pink cherry blossom petals in Town (culled!)
    if (this.camX < 680 && this.camY < 560) {
      for (let i = 0; i < 16; i += 1) {
        const px = (i * 47 + this.elapsed * (18 + (i % 5) * 3)) % 640;
        const py = (i * 63 + this.elapsed * (10 + (i % 3) * 4) + Math.sin(this.elapsed * 2 + i) * 14) % 520;
        if (!isVisible(px, py)) continue;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 194, 217, 0.85)' : 'rgba(255, 227, 238, 0.8)';
        ctx.fillRect(Math.round(px), Math.round(py), 4, 3);
      }
    }
    // Reactive swaying meadow/forest wildflowers (bend away smoothly when walked through)
    for (const f of this.flowers) {
      if (!isVisible(f.x, f.y)) continue;
      const breeze = Math.sin(this.elapsed * 2.2 + f.x * 0.05) * 1.1;
      const lean = Math.round(breeze + f.sway);
      ctx.fillStyle = '#3B7836';
      ctx.beginPath();
      ctx.ellipse(f.x + 2, f.y + 4, 5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = f.color;
      ctx.fillRect(f.x - 1 + lean, f.y - 1, 3, 3);
      ctx.fillRect(f.x + 2 + lean, f.y - 2, 3, 3);
      ctx.fillRect(f.x + 1 + lean, f.y + 1, 3, 3);
      ctx.fillStyle = '#FFF9D6';
      ctx.fillRect(f.x + 1 + lean, f.y, 2, 2);
    }

    // Twinkling morning-dew star glints scattered across sunlit grass & flowers
    if (evening < 0.65 && snow < 0.2) {
      const dewFade = Math.max(0, 1 - evening * 1.45);
      for (let i = 0; i < 16; i += 1) {
        const sx2 = (i * 97 + 41) % (WORLD_WIDTH - 80) + 40;
        const sy2 = (i * 131 + 57) % (WORLD_HEIGHT - 120) + 60 + this.getPage(viewH);
        if (!isVisible(sx2, sy2) || getCave(sx2, sy2)) continue;
        const pulse = Math.pow(Math.max(0, Math.sin(this.elapsed * (2.2 + (i % 4) * 0.5) + i * 2.1)), 3);
        if (pulse < 0.12) continue;
        const arm = 2 + pulse * 4;
        ctx.save();
        ctx.globalAlpha = pulse * 0.85 * dewFade;
        ctx.fillStyle = i % 3 === 0 ? '#FFFFFF' : '#FFF4B8';
        ctx.fillRect(Math.round(sx2 - arm), Math.round(sy2 - 0.8), arm * 2, 1.6);
        ctx.fillRect(Math.round(sx2 - 0.8), Math.round(sy2 - arm), 1.6, arm * 2);
        ctx.restore();
      }
    }

    const air = {
      camX: this.camX,
      camY: this.camY,
      viewW,
      viewH,
      elapsed: this.elapsed,
      shelter: getShelter(this.px, this.py),
      daylight: 1 - evening,
    };
    if (!plain && (this.save.weather === 'sunny' || this.save.weather === 'autumn')) drawCloudShadows(ctx, air, this.weatherBlend);
    if (this.prevWeather !== this.save.weather) drawWeather(ctx, this.prevWeather, 1 - this.weatherBlend, air, plain);
    drawWeather(ctx, this.save.weather, this.weatherBlend, air, plain);
    // The mist in the wood never lifts
    const mist = getMist(this.px, this.py) * (this.save.weather === 'fog' ? 0.35 : 0.95);
    if (mist > 0.02) drawWeather(ctx, 'fog', mist, air, plain);
    // It snows a little up there on any day
    if (this.save.weather !== 'snow' && this.py < -6900) drawWeather(ctx, 'snow', getSnowline(this.py) * 0.7, air, plain);

    ctx.restore();

    // Pond, Frost Spring & Ocean Pier fishing rod line, floating bobber & urgent golden "!!" splash cue
    if (this.fishingState !== 'idle') {
      const { x: bobX, y: baseBobY } = this.getFishingSpot();
      const bobY = baseBobY + Math.sin(this.elapsed * (this.fishingState === 'bite' ? 18 : 3.5)) * (this.fishingState === 'bite' ? 4.5 : 1.5);
      ctx.save();
      ctx.scale(this.camZoom, this.camZoom);
      ctx.translate(Math.round(-this.camX), Math.round(-this.camY));
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(this.px, this.py - 10);
      ctx.quadraticCurveTo((this.px + bobX) / 2, Math.min(this.py, bobY) - 18, bobX, bobY);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(bobX, bobY, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E84848';
      ctx.beginPath();
      ctx.arc(bobX, bobY - 1.2, 4, Math.PI, Math.PI * 2);
      ctx.fill();
      if (this.fishingState === 'bite') {
        const ring = (this.elapsed * 3) % 1;
        ctx.strokeStyle = `rgba(255, 255, 255, ${1 - ring})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(bobX, bobY + 2, 6 + ring * 18, 3 + ring * 8, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = '24px "VT323", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#2A170C';
        ctx.fillText('!!', bobX + 1, bobY - 13);
        ctx.fillStyle = '#FFE066';
        ctx.fillText('!!', bobX, bobY - 14);
      }
      ctx.restore();
    }

    drawLighting(ctx, { vw, vh, camX: this.camX, camY: this.camY, zoom: this.camZoom, sky, lights: this.getLights(), plain });

    // Magic, sparks and numbers give off their own light, so they go on top of the shading
    ctx.save();
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(Math.round(-this.camX + sx), Math.round(-this.camY + sy));
    if (this.camX < 520 && this.py > -300) {
      const flame = this.getFlame();
      drawBeam(ctx, this.elapsed, flame, evening);
      // From the boat one is past them
      if (flame > 0 && this.seaView < 0.05) drawFarLights(ctx, this.elapsed, this.getAnswered(), evening);
    }
    this.drawFloatingLights(ctx, evening, isVisible);
    this.drawSlashes(ctx);
    this.drawProjectiles(ctx);
    if (!this.meeting) for (const m of this.monsters) if (isVisible(m.x, m.y) && this.getVeil(m) > 0.7) this.drawMonsterInfo(ctx, m);
    this.drawGuide(ctx, isVisible);
    this.drawTexts(ctx);
    ctx.restore();

    this.drawFades(ctx, vw, vh);

    if (this.feast) return;
    // Cozy wooden-framed corner minimap (delegated to ./minimap)
    if (!this.meeting) drawWorldMinimap(ctx, {
      rect: getMinimapRect(vw, this.touchLayout),
      ground: this.minimapGround,
      sea: this.px < 0 && this.py > -200 ? getSeaOverview() : null,
      north: this.py < 420 ? getNorthOverview() : null,
      npcs: this.npcsOutside,
      goal: this.getGoal(),
      px: this.px,
      py: this.py,
      camX: this.camX,
      camY: this.camY,
      viewW,
      viewH,
      monsters: this.monsters,
    });
  }

  private drawDueMark(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const by = Math.round(y + Math.sin(this.elapsed * 3.4) * 2);
    ctx.fillStyle = '#2A170C';
    ctx.fillRect(x - 4, by - 2, 8, 20);
    ctx.fillStyle = '#FFD166';
    ctx.fillRect(x - 2, by, 4, 9);
    ctx.fillRect(x - 2, by + 12, 4, 4);
  }

  private drawHearth(ctx: CanvasRenderingContext2D) {
    const sprite = getLoadedSprite('hearth');
    if (!sprite) return;
    const w = 104;
    const h = Math.round((sprite.height / sprite.width) * w);
    ctx.fillStyle = 'rgba(20, 26, 20, 0.3)';
    ctx.beginPath();
    ctx.ellipse(HEARTH.x, HEARTH.y + 12, w * 0.52, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(sprite, HEARTH.x - w / 2, HEARTH.y + 28 - h, w, h);
    // Dark for a breath, then higher than the roofs
    const waking = this.feast && !this.feast.tower && this.feast.t < FEAST_LINE;
    drawHearthFire(ctx, HEARTH.x, HEARTH.y + 2, this.elapsed, waking ? 0 : getHearthLevel(this.save), this.getFlare());
    if (this.getStoryNow()?.kind === 'hearth') this.drawDueMark(ctx, HEARTH.x, HEARTH.y - 82);
  }

  private drawFades(ctx: CanvasRenderingContext2D, vw: number, vh: number) {
    if (this.vignetteCanvas && this.sharp === 1) ctx.drawImage(this.vignetteCanvas, 0, 0);
    if (this.doorFade > 0) {
      ctx.fillStyle = `rgba(23, 16, 12, ${this.doorFade})`;
      ctx.fillRect(0, 0, vw, vh);
    }

    // Cozy golden-white morning fade overlay when waking up from sleeping at cottage
    if (this.sleepFade > 0) {
      ctx.fillStyle = `rgba(255, 244, 212, ${Math.min(1, this.sleepFade) * 0.92})`;
      ctx.fillRect(0, 0, vw, vh);
    }
    // Gentle dark fade when waking back up in town after knocking out
    if (this.knockoutFade > 0) {
      ctx.fillStyle = `rgba(22, 12, 10, ${Math.min(1, this.knockoutFade) * 0.88})`;
      ctx.fillRect(0, 0, vw, vh);
    }
  }

  /** Paint the whole world, scenery included, onto the map screen's canvas. */
  public paintWorldMap(target: HTMLCanvasElement, region: 'home' | 'valley' | 'mountain' | 'sea' = 'home') {
    const ctx = target.getContext('2d');
    if (!ctx || !this.groundCanvas) return;
    if (region === 'sea') {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(getSeaOverview(), 0, 0, target.width, target.height);
      return;
    }
    if (region !== 'home') {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      const all = getNorthOverview();
      const cut = Math.round(all.height * (1 - VALLEY_TOP / NORTH_TOP));
      ctx.drawImage(all, 0, region === 'valley' ? cut : 0, all.width, region === 'valley' ? all.height - cut : cut, 0, 0, target.width, target.height);
      return;
    }
    const scale = target.width / this.groundCanvas.width;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.groundCanvas, 0, 0, target.width, target.height);
    ctx.setTransform(scale, 0, 0, scale, -WORLD_MIN_X * scale, 0);

    const props: Array<{ key?: Parameters<typeof getLoadedSprite>[0]; image?: HTMLCanvasElement | null; x: number; y: number; h: number }> = [
      ...TREES.filter((_, i) => !this.treeStage[i]).map((tree) => ({ key: `${tree.kind}Tree` as const, x: tree.x, y: tree.y, h: treeHeight(tree.kind) })),
      ...PALM_TREES.map((palm) => ({ key: 'palmTree' as const, x: palm.x, y: palm.y, h: 142 * palm.scale })),
      { key: 'fountain', x: 372, y: 380, h: 100 },
      { key: 'cottage', x: 136, y: 706, h: 190 },
      { image: getStallImage(), x: 248, y: 206, h: 110 },
      { image: getStallImage(), x: 492, y: 202, h: 110 },
      { key: 'greenhouse', x: 572, y: 656, h: 150 },
      ...HOUSES.map((h) => ({ image: getHouseImage(h.roof), x: h.x, y: h.y, h: h.w * 0.9 })),
      { image: getTowerImage(getTowerStage(this.save), false), x: TOWER.x, y: TOWER.y, h: getTowerImage(getTowerStage(this.save), false)?.height ?? 0 },
      ...VILLAGE_STALLS.map((stall) => ({ image: getStallImage(stall.awning), x: stall.x, y: stall.y, h: 100 })),
    ];
    props.sort((a, b) => a.y - b.y);
    for (const prop of props) {
      const sprite = prop.key ? getLoadedSprite(prop.key) : prop.image;
      if (!sprite) continue;
      const width = (sprite.width / sprite.height) * prop.h;
      ctx.drawImage(sprite, prop.x - width / 2, prop.y + 10 - prop.h, width, prop.h);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  /** Where the hero is on the map; indoors, that is the house. */
  public getHeroPosition(): { x: number; y: number } {
    return this.indoors ? this.indoors.door : { x: this.px, y: this.py };
  }

  private tr(en: string, vi: string): string {
    const text = t(this.save.language, en, vi);
    return text.includes('{') ? fillKeys(text) : text;
  }

  private bookIn = 0;
  private updateLivingWorld(dt: number) {
    if ((this.bookIn -= dt) <= 0) {
      this.bookIn = 1;
      if (noteBag(this.save)) this.callbacks.onSaveChange({ ...this.save });
    }
    // Reactive bush rustle spring decay when Hero or Pet brushes past
    for (let i = 0; i < BUSHES.length; i += 1) {
      const [bx, by] = BUSHES[i];
      const dp = Math.hypot(this.px - bx, this.py - by);
      if (dp < 34 && this.pMoveAmp > 0.2) {
        const push = (this.px >= bx ? -1 : 1) * 0.19;
        this.bushSway[i] += (push - this.bushSway[i]) * Math.min(1, dt * 12);
      } else {
        this.bushSway[i] *= Math.max(0, 1 - dt * 5.2);
      }
    }
    // Reactive wildflower sway spring decay
    for (const f of this.flowers) {
      const dp = Math.hypot(this.px - f.x, this.py - f.y);
      if (dp < 26 && this.pMoveAmp > 0.15) {
        const dir = this.px >= f.x ? -1 : 1;
        f.sway += (dir * 4.5 - f.sway) * Math.min(1, dt * 14);
      } else {
        f.sway *= Math.max(0, 1 - dt * 5.5);
      }
    }

    updateNorthLife(dt, this.px, this.py);
    // Drifting pastel butterflies around sunlit gardens
    for (const b of this.butterflies) {
      b.phase += dt * b.speed;
      b.x = b.homeX + Math.sin(b.phase * 1.1) * 34 + Math.cos(b.phase * 0.43) * 18;
      b.y = b.homeY + Math.cos(b.phase * 1.35) * 20;
    }

    // Cute pecking sparrows that startle and swoop into the sky when Hero approaches
    for (const b of this.birds) {
      b.wing += dt * (b.state === 'peck' ? 4 : 20);
      if (b.state === 'peck') {
        const dist = Math.hypot(this.px - b.x, this.py - b.y);
        if (dist < 76) {
          const ang = Math.atan2(b.y - this.py, b.x - this.px) + (Math.random() - 0.5) * 0.6;
          b.state = 'fly';
          b.vx = Math.cos(ang) * 95;
          b.vy = Math.sin(ang) * 70 - 45;
          b.timer = 2.6 + Math.random() * 1.4;
          sfx.flutter();
        }
      } else if (b.state === 'fly') {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.alt = Math.min(82, b.alt + dt * 54);
        b.timer -= dt;
        if (b.timer <= 0) {
          b.state = 'return';
        }
      } else {
        const dx = b.homeX - b.x;
        const dy = b.homeY - b.y;
        const d = Math.hypot(dx, dy);
        if (d < 8 && b.alt < 4) {
          b.state = 'peck';
          b.x = b.homeX;
          b.y = b.homeY;
          b.alt = 0;
        } else {
          if (d > 2) {
            b.x += (dx / d) * 62 * dt;
            b.y += (dy / d) * 62 * dt;
          }
          b.alt = Math.max(0, b.alt - dt * 28);
        }
      }
    }

    this.updateNpcs(dt);
    // Someone within earshot says something now and then
    this.fadeSpeech(dt);
    this.npcSpeechCooldown -= dt;
    if (this.npcSpeechCooldown <= 0) {
      const audience = this.npcsOutside.filter((n) => Math.hypot(n.x - this.px, n.y - this.py) < 220);
      const speaker = audience[Math.floor(Math.random() * audience.length)];
      if (speaker) this.say(speaker);
      this.npcSpeechCooldown = 5 + Math.random() * 3;
    }
  }

  private fadeSpeech(dt: number) {
    for (const key of Object.keys(this.npcSpeech)) {
      this.npcSpeech[key].timer -= dt;
      if (this.npcSpeech[key].timer <= 0) delete this.npcSpeech[key];
    }
  }

  private drawWildlife(ctx: CanvasRenderingContext2D, isVisible: (x: number, y: number) => boolean) {
    // Fluttering pastel butterflies
    for (const b of this.butterflies) {
      if (!isVisible(b.x, b.y)) continue;
      const flap = Math.abs(Math.sin(this.elapsed * 14 + b.phase));
      const wingW = 1.5 + flap * 3.5;
      ctx.save();
      ctx.fillStyle = 'rgba(28, 22, 12, 0.16)';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y + 10, 3, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = b.color;
      ctx.fillRect(Math.round(b.x - wingW), Math.round(b.y - 2), Math.max(1, Math.round(wingW)), 4);
      ctx.fillRect(Math.round(b.x + 1), Math.round(b.y - 2), Math.max(1, Math.round(wingW)), 4);
      ctx.fillStyle = '#3B2818';
      ctx.fillRect(Math.round(b.x), Math.round(b.y - 1), 1, 3);
      ctx.restore();
    }

    // Pecking / soaring village sparrows
    for (const b of this.birds) {
      if (!isVisible(b.x, b.y)) continue;
      const peckDip = b.state === 'peck' && Math.sin(this.elapsed * 5 + b.homeX) > 0.7 ? 2 : 0;
      const shScale = Math.max(0.35, 1 - b.alt / 100);
      ctx.save();
      ctx.fillStyle = `rgba(28, 22, 12, ${0.22 * shScale})`;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y + 5, 5.5 * shScale, 2.2 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();
      const by = b.y - b.alt + peckDip;
      const flapY = b.state === 'peck' ? 0 : Math.sin(b.wing) * 5;
      // Wings
      ctx.fillStyle = '#5E4634';
      ctx.beginPath();
      ctx.moveTo(b.x, by - 2);
      ctx.lineTo(b.x - 8, by - 4 + flapY);
      ctx.lineTo(b.x - 4, by + 1);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(b.x, by - 2);
      ctx.lineTo(b.x + 8, by - 4 + flapY);
      ctx.lineTo(b.x + 4, by + 1);
      ctx.fill();
      // Plump sparrow body & warm cream breast
      ctx.fillStyle = '#7D5E44';
      ctx.beginPath();
      ctx.ellipse(b.x, by, 5, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F5E8CE';
      ctx.fillRect(Math.round(b.x - 2), Math.round(by), 4, 2);
      ctx.fillStyle = '#F2B84B';
      ctx.fillRect(Math.round(b.x + 4), Math.round(by - 1), 2, 1.5);
      ctx.restore();
    }
  }

  private getShadowCasters(isVisible: (x: number, y: number) => boolean): Array<Caster | BarCaster> {
    const casters: Array<Caster | BarCaster> = getStructureCasters(isVisible, this.save.language ?? 'en');
    const add = (sprite: HTMLCanvasElement | null, x: number, y: number, size: { w?: number; h?: number }, shade?: number, leafy?: boolean) => {
      if (!sprite || !isVisible(x, y)) return;
      const ratio = sprite.width / sprite.height;
      const h = size.h ?? size.w! / ratio;
      const w = size.w ?? h * ratio;
      casters.push({ sprite, x, y, w, h, shade: shade && w * shade, leafy });
    };
    TREES.forEach((tree, i) => {
      const stage = this.treeStage[i];
      if (stage === 0 || stage === 3) add(getLoadedSprite(`${tree.kind}Tree`), tree.x, tree.y + 10, { h: treeHeight(tree.kind) * (stage ? 0.56 : 1) }, 0.5, true);
    });
    for (const tree of WALL_TREES) add(getLoadedSprite(`${tree.kind}Tree`), tree.x, tree.y + 10, { h: tree.h }, 0.5, true);
    for (const palm of PALM_TREES) add(getLoadedSprite('palmTree'), palm.x, palm.y + 8, { h: 142 * palm.scale }, 0.4, true);
    casters.push(...getYardBars(this.save, isVisible));
    for (const p of this.save.yard ?? []) if (p.id !== 'fence') add(getLoadedSprite(p.id === 'bench' ? 'bench' : 'lanternPost'), p.x, p.y + 6, p.id === 'bench' ? { w: 64 } : { h: 64 });
    for (const lantern of LANTERNS) add(getLoadedSprite('lanternPost'), lantern.x, lantern.y + 7, { h: 64 });
    if (this.camX < -300) for (const house of SEA_HOUSES) add(getHouseImage(house.roof), house.x, house.y - 3, { w: house.w });
    for (const house of HOUSES) add(getHouseImage(house.roof), house.x, house.y - 3, { w: house.w });
    for (const stall of VILLAGE_STALLS) add(getStallImage(stall.awning), stall.x, stall.y + 5, { w: 120 });
    add(getStallImage(), 248, 213, { w: 128 });
    add(getStallImage(), 492, 211, { w: 128 });
    add(getLoadedSprite('greenhouse'), 572, 665, { w: 148 });
    add(getLoadedSprite('cottage'), 136, 717, { w: 142 * (1 + (this.save.cottageLevel - 1) * 0.065) });
    for (const prop of SCENERY) {
      if (getCave(prop.x, prop.y)) continue;
      const image = getPropImage(prop);
      add(image, prop.x, prop.y + 2, { h: image.height * 2 }, 0.5);
    }
    for (const [x, y] of BENCHES) add(getLoadedSprite('bench'), x, y + 4, { w: 64 });
    for (const p of VILLAGE_PROPS) {
      const sprite = p.kind === 'pot' ? 'flowerPot' : p.kind === 'bench' ? 'bench' : p.kind === 'barrel' ? 'barrel' : 'crate';
      add(getLoadedSprite(sprite), p.x, p.y + 4, { w: p.kind === 'bench' ? 64 : p.kind === 'pot' ? 24 : p.kind === 'barrel' ? 30 : 36 });
    }
    for (const h of HIVES) add(getLoadedSprite('beehive'), h.x, h.y + 5, { w: 43 });
    add(getTent('#E3AE3C'), BEE_TENT.x, BEE_TENT.y + 3, { w: 96 });
    add(getLoadedSprite('well'), 558, 772, { h: 70 }, 0.5);
    const tower = getTowerImage(getTowerStage(this.save), false);
    if (tower) add(tower, TOWER.x, TOWER.y + 4, { h: tower.height });
    if (isVisible(HEARTH.x, HEARTH.y)) add(getLoadedSprite('hearth'), HEARTH.x, HEARTH.y + 26, { w: 104 });
    for (const [x, y] of BUSHES) add(getLoadedSprite('bush'), x, y + 8, { h: 36 }, 0.52);
    for (const plant of FRUIT_PLANTS) if (plant.kind === 'bush') add(getLoadedSprite('bush'), plant.x, plant.y + 8, { h: 38 }, 0.52);

    // Everyone on their feet; caves have no sun
    const outside = (x: number, y: number) => !getCave(x, y);
    for (const npc of this.npcsOutside) add(getNpcImage(npc), npc.x, npc.y + 13, { h: npc.height ?? 50 });
    if (outside(this.px, this.py) && !this.swimming && !this.aboard) this.addHeroShadow(casters);
    const pet = this.getActivePet();
    if (pet && !this.aboard && outside(this.petX, this.petY)) add(getMonsterImage(pet.species, { variant: pet.variant, stage: pet.evolutionStage, rarity: pet.rarity, time: this.elapsed }), this.petX, this.petY + 11, { h: 34 });
    for (const m of this.monsters) {
      if (HOVER[m.species] || (isSeaKind(m.species) && m.species !== 'crab') || !outside(m.x, m.y)) continue;
      add(getMonsterImage(m.species, { variant: m.variant, bossId: m.bossId, rarity: m.rarity, time: this.elapsed + m.id * 0.13 }), m.x, m.y + 13, { h: this.getMonsterHeight(m) });
    }
    return casters;
  }

  /** In the air it leaves the feet and slides off to the side away from the sun. */
  private addHeroShadow(casters: Array<Caster | BarCaster>) {
    if (this.getFloor() > 0) return;
    const pose = this.flight ? { sprite: 'heroFly' as const } : this.jump && getJumpPose(this.jump);
    const sprite = this.getHero(pose?.sprite ?? 'hero');
    if (!sprite) return;
    const z = this.getLift();
    const h = pose ? sprite.height * HERO_SCALE : (56 * sprite.height) / getBody(sprite).height;
    const { lean } = getSun(this.save.timeOfDay, this.save.weather);
    casters.push({ sprite, x: this.px + lean * z, y: this.py + 13 - z * 0.42, w: (h * sprite.width) / sprite.height, h });
  }

  private getLights(): Light[] {
    const lights: Light[] = [];
    const flicker = (seed: number) => 0.92 + Math.sin(this.elapsed * 9 + seed) * 0.04 + Math.sin(this.elapsed * 14.3 + seed * 2) * 0.04;
    for (const l of LANTERNS) lights.push({ x: l.x, y: l.y - 14, radius: 135, color: '#FFB059', power: 0.6 });
    for (const p of this.save.yard ?? []) if (p.id === 'lamp') lights.push({ x: p.x, y: p.y - 14, radius: 150, color: '#FFB059', power: 0.66 });
    lights.push({ x: 136, y: 706, radius: 170, color: '#FFA24D', power: 0.9 * flicker(3) });
    for (const h of HOUSES) lights.push({ x: h.x, y: h.y - 14, radius: 150, color: '#FFA24D', power: 0.66 });
    for (const stall of VILLAGE_STALLS) lights.push({ x: stall.x, y: stall.y - 20, radius: 110, color: '#FFB765', power: 0.55 });
    lights.push({ x: HEARTH.x, y: HEARTH.y - 16, radius: this.feast && !this.feast.tower && this.feast.t < FEAST_LINE ? 54 : 84 + getHearthLevel(this.save) * 20 + this.getFlare() * 190, color: '#FF9440', power: flicker(7) * 0.85 });
    for (const c of [...CAMPS, SEA_FIRE]) if (this.save.camps?.includes(c.id)) lights.push({ x: c.x, y: c.y - 12, radius: 230, color: '#FF9440', power: flicker(c.y) });
    lights.push({ x: BEACH_BONFIRE.x, y: BEACH_BONFIRE.y - 8, radius: 210, color: '#FF8A3C', power: flicker(1) });
    // A little lantern light around the hero, so nobody walks blind
    const inCave = getShelter(this.px, this.py);
    lights.push({ x: this.px, y: this.py - 8, radius: 200, color: '#FFD09A', power: this.indoors || this.swimming ? 0.3 : 0.56 });
    if (inCave > 0) lights.push({ x: this.px, y: this.py - 8, radius: 170, color: '#C9B09A', power: 0.42 * inCave, constant: true });

    if (this.camX + this.wide / this.camZoom > CAVE_X - 200) {
      for (const prop of SCENERY) {
        if (prop.kind === 'brazier') lights.push({ x: prop.x, y: prop.y - 36, radius: 170, color: '#FF9440', power: 0.8 * flicker(prop.x), constant: true });
      }
      for (const cr of CAVERN_CRYSTALS) lights.push({ x: cr.x, y: cr.y - cr.h * 0.35, radius: 120, color: cr.color, power: 0.55, constant: true });
      for (const cr of FROST_CRYSTALS) lights.push({ x: cr.x, y: cr.y - cr.h * 0.35, radius: 130, color: cr.color, power: 0.5, constant: true });
      for (const pool of LAVA_POOLS) {
        const heat = 0.86 + Math.sin(this.elapsed * 1.7 + pool.x) * 0.08;
        lights.push({ x: pool.x, y: pool.y, radius: Math.max(pool.rx, pool.ry) * 2.1 + 40, color: '#FF6A2A', power: heat, constant: true });
      }
      lights.push({ x: 1320, y: 1070, radius: 210, color: '#4FD9C4', power: 0.62, constant: true });
    }
    for (const h of this.hazards) lights.push({ x: h.x, y: h.y, radius: h.r * 1.9, color: HAZARD_COLOR[h.kind], power: 0.35 + 0.4 * (1 - h.delay / h.maxDelay), constant: true });
    for (const m of this.monsters) {
      if (m.species === 'wisp') lights.push({ x: m.x, y: m.y - 24, radius: 105, color: m.variant === 'ember' ? '#FF9A4A' : '#8FE0FF', power: 0.6 * flicker(m.id), constant: true });
      else if (m.bossId) lights.push({ x: m.x, y: m.y - 30, radius: 150, color: HAZARD_COLOR[BOSSES[m.bossId].hazard], power: m.phase2 ? 0.55 : 0.32, constant: true });
    }
    for (const d of this.drops) if (d.age > LANDED && getDropRank(d) > 0) lights.push({ x: d.x, y: d.y - 14, radius: 56 + getDropRank(d) * 14, color: getDropColor(d), power: 0.45, constant: true });
    for (const p of this.projectiles) {
      if (!p.fromPlayer) lights.push({ x: p.x, y: p.y, radius: 70, color: p.color, power: 0.55, constant: true });
    }
    for (const dl of this.dynamicLights) {
      const fade = Math.max(0, dl.life / dl.maxLife);
      lights.push({ x: dl.x, y: dl.y, radius: dl.radius * 1.3, color: dl.color, power: Math.min(1, dl.intensity * fade * 1.8), constant: true });
    }
    if (this.camX < WORLD_MIN_X) lights.push(...getSeaLights(this.elapsed, this.save));
    if (this.boat && !this.aboard) lights.push({ x: this.boat.x, y: this.boat.y - 20, radius: 90, color: '#FFB059', power: 0.4 });
    if (this.feast?.tower) for (const l of lights) l.power *= 0.34;
    lights.push(...getTowerLights(this.elapsed, this.getFlame()));
    if (this.feast && !this.feast.tower) {
      // The village has put its own lamps out for this
      const dim = this.feast.t < FEAST_LINE ? 0.1 : 0.22;
      for (const l of lights) if (l.x !== HEARTH.x || l.y !== HEARTH.y - 16) l.power *= dim;
    }
    return lights;
  }

  private drawLavaBubbles(ctx: CanvasRenderingContext2D, isVisible: (x: number, y: number) => boolean) {
    for (const pool of LAVA_POOLS) {
      if (!isVisible(pool.x, pool.y)) continue;
      for (let i = 0; i < 7; i += 1) {
        const clock = this.elapsed * (0.45 + (i % 3) * 0.12) + i * 0.37;
        const turn = Math.floor(clock);
        const age = clock - turn;
        const a = hash2(i + pool.x, turn) * Math.PI * 2;
        const reach = Math.sqrt(hash2(turn, i + pool.y)) * 0.66;
        const x = Math.round(pool.x + Math.cos(a) * pool.rx * reach);
        const y = Math.round(pool.y + Math.sin(a) * pool.ry * reach);
        const size = 2 + Math.floor(age * 4) * 2;
        ctx.fillStyle = age > 0.82 ? '#FFF0B8' : '#FFB44E';
        if (age > 0.82) {
          ctx.fillRect(x - size, y - 2, 2, 2);
          ctx.fillRect(x + size - 2, y - 2, 2, 2);
          ctx.fillRect(x - 1, y - size, 2, 2);
        } else {
          ctx.fillRect(x - size / 2, y - size / 2, size, size);
          ctx.fillStyle = '#FFE39A';
          ctx.fillRect(x - size / 2, y - size / 2, 2, 2);
        }
      }
    }
  }

  /** Dew and fireflies are strewn over one map's height; further north the same ones serve again. */
  private getPage(viewH: number): number {
    return Math.floor((this.camY + viewH / 2) / WORLD_HEIGHT) * WORLD_HEIGHT;
  }

  /** Fireflies on dry nights, embers and frost dust in the caves. */
  private drawFloatingLights(ctx: CanvasRenderingContext2D, evening: number, isVisible: (x: number, y: number) => boolean) {
    const dry = this.save.weather !== 'rain' && this.save.weather !== 'snow';
    if (evening > 0.45 && dry) {
      const amount = (evening - 0.45) / 0.55;
      for (let i = 0; i < 90; i += 1) {
        const x = 90 + hash2(i, 1) * 1400 + Math.sin(this.elapsed * 0.6 + i) * 26;
        const y = 90 + hash2(i, 2) * 1740 + Math.cos(this.elapsed * 0.5 + i * 2) * 20 + this.getPage(this.tall / this.camZoom);
        if (!isVisible(x, y) || getCave(x, y)) continue;
        const pulse = Math.max(0, Math.sin(this.elapsed * 1.5 + i * 2.4)) * amount;
        if (pulse < 0.05) continue;
        ctx.globalAlpha = pulse * 0.28;
        ctx.fillStyle = '#C9F06A';
        ctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, 8, 8);
        ctx.globalAlpha = pulse;
        ctx.fillStyle = '#F3FFB4';
        ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
      }
    }
    if (this.camX + this.wide / this.camZoom > CAVE_X) {
      for (let i = 0; i < 110; i += 1) {
        const x = CAVE_X + hash2(i, 5) * 1090 + Math.sin(this.elapsed * 0.9 + i) * 16;
        const y = WORLD_HEIGHT - ((hash2(i, 6) * WORLD_HEIGHT + this.elapsed * (14 + (i % 4) * 6)) % WORLD_HEIGHT);
        const cave = getCave(x, y);
        if (!cave || !isVisible(x, y)) continue;
        ctx.globalAlpha = 0.35 + Math.abs(Math.sin(this.elapsed * 2.4 + i)) * 0.55;
        ctx.fillStyle = cave === 'ember' ? (i % 3 ? '#FFA648' : '#FF6B3D') : i % 3 ? '#BFEBFF' : '#FFFFFF';
        ctx.fillRect(Math.round(x), Math.round(y), i % 5 ? 2 : 3, i % 5 ? 2 : 3);
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawPondSparkles(ctx: CanvasRenderingContext2D) {
    const pondX = 810;
    const pondY = 560;
    // Graceful swimming Koi carp beneath the sunlit pond surface
    for (const k of this.koi) {
      const t = this.elapsed * k.speed + k.phase;
      const kx = pondX + Math.cos(t) * k.rx;
      const ky = pondY + Math.sin(t * 2) * (k.ry * 0.65);
      const vx = -Math.sin(t) * k.rx * k.speed;
      const vy = Math.cos(t * 2) * (k.ry * 1.3) * k.speed;
      const ang = Math.atan2(vy, vx);
      const wag = Math.sin(this.elapsed * 9 + k.phase) * 0.28;
      ctx.save();
      ctx.translate(kx, ky);
      ctx.rotate(ang);
      ctx.scale(k.size, k.size);
      // Soft underwater shadow
      ctx.fillStyle = 'rgba(20, 48, 72, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 3, 9, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tail fin gently swishing
      ctx.fillStyle = k.color;
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(-14, -4 + wag * 8);
      ctx.lineTo(-14, 4 + wag * 8);
      ctx.closePath();
      ctx.fill();
      // Plump Koi body + signature pattern spot
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = k.accent;
      ctx.beginPath();
      ctx.ellipse(2.5, 0, 3.5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Gentle expanding water shimmer ripples & bright sun glints
    const sp = 0.45 + Math.sin(this.elapsed * 4.5) * 0.45;
    ctx.fillStyle = `rgba(255,255,255,${sp})`;
    ctx.fillRect(pondX - 34, pondY - 12, 6, 3);
    ctx.fillRect(pondX + 18, pondY + 8, 5, 2);
    ctx.fillRect(pondX - 6, pondY + 20, 4, 2);
    const rr = (this.elapsed * 0.5) % 1;
    ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - rr) * 0.36})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(pondX + 14, pondY - 4, 6 + rr * 22, 3 + rr * 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  private drawAnimatedOceanAndBeach(ctx: CanvasRenderingContext2D, evening: number) {
    const t = this.elapsed;
    const tod = ((this.save.timeOfDay % 1) + 1) % 1;
    const sunsetPeak = tod >= 0.52 && tod <= 0.78 ? Math.sin(((tod - 0.52) / 0.26) * Math.PI) : 0;
    const dawnPeak = tod >= 0.06 && tod <= 0.28 ? Math.sin(((tod - 0.06) / 0.22) * Math.PI) : 0;

    // 1. Live scrolling sunlit azure caustic wave crests across the blue sea
    ctx.save();
    for (let row = 0; row < 5; row += 1) {
      const drift = (t * (13 + row * 2.2) + row * 68) % 240;
      ctx.strokeStyle =
        sunsetPeak > 0.15
          ? `rgba(255, 224, 178, ${0.18 + row * 0.045})`
          : `rgba(218, 248, 255, ${0.22 + row * 0.045})`;
      ctx.lineWidth = row === 4 ? 3 : 2;
      ctx.beginPath();
      for (let y = 0; y <= WORLD_HEIGHT; y += 22) {
        const shore = getShorelineX(y);
        const wx = shore - 260 + drift + Math.sin(y * 0.025 + t * 1.45 + row) * 9;
        if (wx > shore - 8) continue;
        if (y === 0) ctx.moveTo(wx, y);
        else ctx.lineTo(wx, y);
      }
      ctx.stroke();
    }

    // 2. Breathing white surf & scalloped foam licking the wet golden sand
    const surge = Math.sin(t * 1.6) * 8 + Math.cos(t * 0.85) * 3;
    ctx.strokeStyle = 'rgba(246, 253, 255, 0.84)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    for (let y = 0; y <= WORLD_HEIGHT; y += 10) {
      const fx = getShorelineX(y) + surge + Math.sin(y * 0.075 + t * 2.1) * 3.5;
      if (y === 0) ctx.moveTo(fx, y);
      else ctx.lineTo(fx, y);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(138, 234, 255, 0.56)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let y = 0; y <= WORLD_HEIGHT; y += 12) {
      const fx = getShorelineX(y) + surge - 14 + Math.cos(y * 0.06 + t * 1.7) * 4;
      if (y === 0) ctx.moveTo(fx, y);
      else ctx.lineTo(fx, y);
    }
    ctx.stroke();

    // 3. Sparkling sunlit diamond glints / sunset gold / silver moonlight across the vibrant blue sea
    for (let i = 0; i < 36; i += 1) {
      const sy = ((i * 37 + Math.sin(t * 0.55 + i) * 14) % (WORLD_HEIGHT - 56)) + 28;
      const shore = getShorelineX(sy);
      const sx = WORLD_MIN_X + 20 + ((i * 73 + t * 8) % Math.max(80, shore - WORLD_MIN_X - 36));
      const twinkle = 0.22 + 0.78 * Math.pow(Math.max(0, Math.sin(t * (2.3 + (i % 4) * 0.45) + i * 1.7)), 2);
      const w = 8 + (i % 4) * 6;
      if (sunsetPeak > 0.1) {
        ctx.fillStyle = `rgba(255, 224, 132, ${twinkle * (0.34 + sunsetPeak * 0.56)})`;
      } else if (evening > 0.35) {
        ctx.fillStyle = `rgba(202, 232, 255, ${twinkle * (0.32 + evening * 0.4)})`;
      } else if (dawnPeak > 0.1) {
        ctx.fillStyle = `rgba(255, 230, 196, ${twinkle * (0.28 + dawnPeak * 0.4)})`;
      } else {
        ctx.fillStyle = `rgba(255, 255, 255, ${twinkle * 0.62})`;
      }
      ctx.fillRect(Math.round(sx), Math.round(sy), w, 2.2);
    }

    // 4. Sunset on the water: rows of short gold dashes, thinning out towards the shore
    if (sunsetPeak > 0.05) {
      const top = Math.floor(this.camY / 12) * 12;
      const bottom = Math.min(WORLD_HEIGHT, this.camY + this.tall / this.camZoom);
      for (let y = Math.max(0, top); y < bottom; y += 12) {
        const reach = getShorelineX(y) - WORLD_MIN_X - 30;
        for (let i = 0; i < 9; i += 1) {
          const at = (i * 61 + y * 7.3 + t * 5) % 400;
          if (at > reach) continue;
          const glint = Math.sin(t * 1.8 + i * 2.3 + y * 0.6) * 0.5 + 0.5;
          ctx.fillStyle = `rgba(255, 206, 120, ${sunsetPeak * glint * 0.6 * (1 - at / (reach + 40))})`;
          ctx.fillRect(Math.round(WORLD_MIN_X + at), y + ((i * 5) % 10), 8 + ((i * 7) % 14), 2);
        }
      }
    }

    // 5. Cozy crackling beach bonfire near the sandy cove
    const bx = BEACH_BONFIRE.x;
    const by = BEACH_BONFIRE.y;
    const flicker = 0.85 + Math.sin(t * 11) * 0.1 + Math.cos(t * 17) * 0.05;
    const fg = ctx.createRadialGradient(bx, by - 4, 4, bx, by - 4, 66 * flicker);
    fg.addColorStop(0, `rgba(255, 192, 86, ${0.32 + evening * 0.36})`);
    fg.addColorStop(0.55, `rgba(255, 118, 46, ${0.14 + evening * 0.16})`);
    fg.addColorStop(1, 'rgba(255, 100, 30, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(bx, by - 4, 66 * flicker, 0, Math.PI * 2);
    ctx.fill();
    for (let s = 0; s < 8; s += 1) {
      const ang = (s / 8) * Math.PI * 2;
      ctx.fillStyle = s % 2 === 0 ? '#78716C' : '#57534E';
      ctx.beginPath();
      ctx.ellipse(bx + Math.cos(ang) * 14, by + Math.sin(ang) * 7, 4.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5E381E';
    ctx.fillRect(bx - 10, by - 3, 20, 4.5);
    ctx.fillStyle = '#7C4B29';
    ctx.fillRect(bx - 8, by - 6, 16, 4);
    ctx.fillStyle = '#FF6A2B';
    ctx.beginPath();
    ctx.ellipse(bx, by - 10, 7 * flicker, 11 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFC857';
    ctx.beginPath();
    ctx.ellipse(bx + Math.sin(t * 9) * 1.5, by - 9, 4 * flicker, 7 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF5C4';
    ctx.beginPath();
    ctx.arc(bx, by - 7, 2.4 * flicker, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /** Standing at a bed that comes with a bigger house. */
  private isByWildPlot(): boolean {
    for (let i = COTTAGE_UPGRADES[this.save.cottageLevel - 1]?.plots ?? 6; i < 12; i += 1) {
      const pos = getFarmPlotPosition(i);
      if (Math.hypot(pos.x - this.px, pos.y - this.py) < 40) return true;
    }
    return false;
  }

  private drawFarmPlots(ctx: CanvasRenderingContext2D) {
    const unlockedPlots = COTTAGE_UPGRADES[this.save.cottageLevel - 1]?.plots ?? 6;
    const soilImg = getLoadedTile('soilTile');

    for (let i = 0; i < 12; i += 1) {
      const pos = getFarmPlotPosition(i);
      const locked = i >= unlockedPlots;
      const plot = this.save.plots[i];

      if (locked) {
        ctx.drawImage(getWildPlot(i), pos.x - 26, pos.y - 30);
        continue;
      }

      // Rounded wooden garden bed border
      ctx.fillStyle = '#2A1A12';
      ctx.beginPath();
      ctx.roundRect(pos.x - 25, pos.y - 25, 50, 50, 6);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(pos.x - 23, pos.y - 23, 46, 46, 4);
      ctx.clip();
      if (soilImg) {
        ctx.drawImage(soilImg, pos.x - 24, pos.y - 24, 48, 48);
        // Subtle dark moisture tint when watered vs sunlit warmth when dry
        ctx.fillStyle = plot.watered ? 'rgba(22, 12, 6, 0.34)' : 'rgba(225, 170, 105, 0.16)';
        ctx.fillRect(pos.x - 24, pos.y - 24, 48, 48);
      } else {
        ctx.fillStyle = plot.watered ? '#5F3B22' : '#8F623B';
        ctx.fillRect(pos.x - 24, pos.y - 24, 48, 48);
        ctx.fillStyle = plot.watered ? '#492B16' : '#734B2A';
        ctx.fillRect(pos.x - 19, pos.y - 14, 38, 5);
        ctx.fillRect(pos.x - 19, pos.y - 2, 38, 5);
        ctx.fillRect(pos.x - 19, pos.y + 10, 38, 5);
      }
      // Frost sheen when snowing, subtle wet gleam when raining
      if (this.save.weather === 'snow') {
        ctx.fillStyle = 'rgba(232, 244, 255, 0.28)';
        ctx.fillRect(pos.x - 24, pos.y - 24, 48, 48);
      } else if (this.save.weather === 'rain') {
        ctx.fillStyle = 'rgba(130, 175, 225, 0.14)';
        ctx.fillRect(pos.x - 24, pos.y - 24, 48, 48);
      }
      ctx.restore();

      // Subtle inner wood bevel rim around each fertile bed
      ctx.strokeStyle = plot.watered ? '#6B4628' : '#A67243';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(pos.x - 23, pos.y - 23, 46, 46, 4);
      ctx.stroke();

      if (plot.cropId) {
        drawCropPixel(ctx, plot.cropId, pos.x, pos.y, plot.progress, this.elapsed);
      }
    }
  }

  /** After dark it hangs at the hero's back hip and swings with every step. */
  private drawHandLantern(ctx: CanvasRenderingContext2D) {
    // On the run the hand with the weapon is there
    const run = this.getRun();
    const side = (Math.cos(this.pFacing) < 0 ? 1 : -1) * (run ? -0.3 : 1);
    const x = Math.round(this.px + side * 13 + Math.sin(this.pBob) * 2 * this.pMoveAmp);
    const y = Math.round(this.py - (run ? 6 + run.lift * HERO_SCALE : 19) - (this.getLift() - this.getFloor()));
    const box = (dx: number, dy: number, w: number, h: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(x + dx, y + dy, w, h);
    };
    box(-1, -4, 2, 4, '#3A2418');
    box(-5, 0, 10, 12, '#2A170C');
    box(-3, 2, 6, 8, '#FFB84A');
    box(-1, 3, 2, 5, '#FFF3C0');
    box(-3, 0, 6, 2, '#8A5A2E');
  }

  /** What the kick leaves in the air: a flat ring that opens and thins out. */
  private drawAirStep(ctx: CanvasRenderingContext2D, s: { x: number; y: number; t: number }) {
    const r = 9 + (1 - (1 - s.t) ** 2) * 19;
    ctx.fillStyle = s.t < 0.45 ? '#FFFFFF' : '#CFE6EA';
    for (let i = 0; i < 18; i += 1) {
      const a = (i / 18) * Math.PI * 2;
      // Breaks up as it goes
      if (s.t > 0.4 && i % 3 === 0) continue;
      const size = s.t < 0.3 ? 4 : s.t < 0.7 ? 3 : 2;
      ctx.fillRect(Math.round(s.x + Math.cos(a) * r), Math.round(s.y + Math.sin(a) * r * 0.36), size, 2);
    }
  }

  private drawFlyer(ctx: CanvasRenderingContext2D, f: Flight) {
    ctx.fillStyle = 'rgba(20, 26, 40, 0.22)';
    ctx.beginPath();
    ctx.ellipse(this.px, this.py + 13, 34 - f.z * 0.16, 7 - f.z * 0.03, 0, 0, Math.PI * 2);
    ctx.fill();
    const hover = f.phase === 'fly' ? Math.sin(this.elapsed * 3.1) * 2.4 : 0;
    const on = f.phase === 'rise' ? Math.min(1, f.t / STEP_ON) : 1;
    this.drawOnSword(ctx, f.z + hover, f.tilt, on, f.left);
  }

  /** The hero on the blade. `on` runs to 1 while the blade slides in and the hero hops up. */
  private drawOnSword(ctx: CanvasRenderingContext2D, z: number, tilt: number, on: number, left: boolean) {
    const sprite = this.getHero(on < 1 ? 'heroUp' : 'heroFly');
    ctx.save();
    ctx.translate(Math.round(this.px), Math.round(this.py + 9 - z));
    if (left) ctx.scale(-1, 1);
    ctx.rotate(tilt);
    ctx.save();
    ctx.globalAlpha = on;
    drawFlyingSword(ctx, 6 - (1 - on) * 80, 0);
    ctx.restore();
    if (this.invulnTimer > 0.3 && Math.floor(this.elapsed * 18) % 2 === 0) ctx.globalAlpha = 0.55;
    if (sprite) {
      const w = Math.round(sprite.width * HERO_SCALE);
      const h = Math.round(sprite.height * HERO_SCALE);
      const y = -h + 3 - Math.sin(on * Math.PI) * 14;
      ctx.drawImage(sprite, Math.round(-w / 2), Math.round(y), w, h);
      if (this.hitFlash > 0) {
        ctx.globalAlpha = 0.65;
        ctx.drawImage(this.getWhiteSilhouette(this.getHeroShape(on < 1 ? 'heroUp' : 'heroFly'), sprite), Math.round(-w / 2), Math.round(y), w, h);
      }
    }
    ctx.restore();
  }

  /** The picture of the run to show, if he is running and his hands are free. */
  private getRun(): RunFrame | null {
    if (this.pMoveAmp <= 0.25 || this.swimming || this.jump || this.sit || this.blow || this.blocking || this.dig || this.chop || this.gather || this.planting) return null;
    if (this.swingTimer > 0 || this.dashTimer > 0 || (this.heroPose !== 'none' && this.heroPoseTimer > 0) || !canRun(this.save.worn)) return null;
    const run = getRunFrame(this.pBob, this.backwards);
    return getLoadedSprite(run.key) && run;
  }

  /** Held back and out of the way, behind the body, while jumping. */
  private drawTrailingWeapon(ctx: CanvasRenderingContext2D, [x, y, angle]: [number, number, number]) {
    if (getHeld(this.save).heavy) {
      this.drawHeavyBlade(ctx, ON_BACK, 0, 1);
      return;
    }
    ctx.save();
    ctx.translate(x, y);
    this.drawHeldWeapon(ctx, angle);
    ctx.restore();
  }

  /** The weapon in hand, with the hand at the origin. */
  private drawHeldWeapon(ctx: CanvasRenderingContext2D, angle: number, hold?: [x: number, y: number]) {
    const { sprite: key, tall, grip: usual, turn } = getHeld(this.save);
    const grip = hold ?? usual;
    const sprite = getLoadedSprite(key);
    if (!sprite) return;
    const wide = (sprite.width / sprite.height) * tall;
    ctx.rotate(angle + turn);
    ctx.drawImage(sprite, Math.round(-wide * grip[0]), Math.round(-tall * grip[1]), Math.round(wide), tall);
  }

  /** A heavy blade by the pose of the arms. The context stands at the hero's feet, not mirrored. */
  private drawHeavyBlade(ctx: CanvasRenderingContext2D, pose: BladePose, angle: number, side: 1 | -1 | 0) {
    const { sprite: key, tall, grip } = getHeld(this.save);
    const sprite = getLoadedSprite(key);
    if (!sprite) return;
    const { blow } = this;
    const length = tall * grip[1];
    if (blow && blow.t > DROP + 0.02 && blow.t < TOUCH + 0.05) {
      // The air behind the edge
      const edge: Array<[number, number]> = [];
      const inner: Array<[number, number]> = [];
      for (let i = 0; i <= 6; i += 1) {
        const l = getBladeLine(getBlowPose(Math.max(DROP, Math.min(blow.t, TOUCH) - (6 - i) * 0.008), blow.from), angle, length, side);
        edge.push([l.x + l.dx, l.y + l.dy]);
        inner.unshift([l.x + l.dx * 0.55, l.y + l.dy * 0.55]);
      }
      ctx.save();
      ctx.globalAlpha *= blow.t < TOUCH ? 0.5 : 0.5 * (1 - (blow.t - TOUCH) / 0.05);
      ctx.fillStyle = '#FFF3CC';
      ctx.beginPath();
      [...edge, ...inner].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.fill();
      ctx.restore();
    }
    const line = getBladeLine(pose, angle, length, side);
    // The point is under the ground while it is stuck
    const sunk = blow && blow.t >= TOUCH && blow.t < 0.76 ? 0.14 : 0;
    const wide = (sprite.width / sprite.height) * tall;
    ctx.save();
    ctx.translate(Math.round(line.x), Math.round(line.y));
    ctx.rotate(Math.atan2(line.dy, line.dx) + Math.PI / 2);
    ctx.scale(1, Math.max(0.5, Math.min(1, Math.hypot(line.dx, line.dy) / length)));
    ctx.drawImage(sprite, 0, sprite.height * sunk, sprite.width, sprite.height * (1 - sunk), Math.round(-wide / 2), Math.round(-tall * (grip[1] - sunk)), Math.round(wide), Math.round(tall * (1 - sunk)));
    ctx.restore();
    if (!sunk || blow!.wet) return;
    // Earth heaped up round it
    const k = 1 - sunk / grip[1];
    ctx.fillStyle = '#6E5436';
    for (const [x, y, w] of [[-9, 0, 18], [-6, -3, 12], [-3, -5, 5]]) ctx.fillRect(Math.round(line.x + line.dx * k + x), Math.round(line.y + line.dy * k + y), w, 4);
    ctx.fillStyle = '#9A7B50';
    for (const [x, y, w] of [[-8, -1, 6], [-4, -4, 5], [3, -1, 4]]) ctx.fillRect(Math.round(line.x + line.dx * k + x), Math.round(line.y + line.dy * k + y), w, 2);
  }

  private drawPlayer(ctx: CanvasRenderingContext2D) {
    // Sleek tapered dash afterimage ghosts tinted with Hero's cloak hue
    const heroTint = this.save.heroTint ?? '#F2C864';
    for (const g of this.dashGhosts) {
      const sp = this.getHero(g.key) ?? this.getHero('hero');
      if (!sp) continue;
      const gRatio = g.life / g.maxLife;
      const alpha = gRatio * 0.38;
      const th = Math.round((56 * sp.height) / getBody(sp).height);
      const dw = Math.round((sp.width / sp.height) * th);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(Math.round(g.x), Math.round(g.y + 13));
      if (g.facingLeft) ctx.scale(-1, 1);
      ctx.scale(0.95 + gRatio * 0.08, 0.94 + gRatio * 0.06);
      ctx.drawImage(this.getTintedSilhouette(this.getHeroShape(g.key), sp, heroTint), Math.round(-dw / 2), Math.round(-th), dw, th);
      ctx.restore();
    }

    const z = this.getLift() - this.getFloor();
    const run = this.getRun();
    // The run has its own ups and downs
    const bob = run ? run.lift * HERO_SCALE : this.jump ? 0 : Math.abs(Math.sin(this.pBob)) * 4.0 * this.pMoveAmp;
    const shadowScale = Math.max(0.3, 1 - bob * 0.04 - z * 0.009);
    // Grounded dynamic shadow that shrinks subtly when hopping
    ctx.fillStyle = 'rgba(20, 26, 20, 0.24)';
    ctx.beginPath();
    ctx.ellipse(this.px, this.py + 13, 15 * shadowScale, 6.2 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(14, 18, 14, 0.36)';
    ctx.beginPath();
    ctx.ellipse(this.px, this.py + 13, 10 * shadowScale, 3.8 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Active Aura rotating rune ring & rising element motes under Hero
    const activeAura = this.getActiveAura();
    if (activeAura) {
      const auraMeta = PASSIVE_SKILLS.find((p) => p.id === activeAura);
      if (auraMeta) {
        ctx.save();
        const pulse = 0.65 + Math.sin(this.elapsed * 4.5) * 0.25;
        ctx.strokeStyle = auraMeta.color;
        ctx.globalAlpha = 0.38 * pulse;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.lineDashOffset = -this.elapsed * 18;
        ctx.beginPath();
        ctx.ellipse(this.px, this.py + 13, 30, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 0.72 * pulse;
        for (let i = 0; i < 3; i += 1) {
          const ang = this.elapsed * 2.2 + (i * Math.PI * 2) / 3;
          const mx = this.px + Math.cos(ang) * 28;
          const my = this.py + 12 + Math.sin(ang) * 12 - ((this.elapsed * 14 + i * 7) % 14);
          ctx.fillStyle = auraMeta.color;
          ctx.fillRect(Math.round(mx) - 1, Math.round(my) - 1, 3, 3);
        }
        ctx.restore();
      }
    }

    // Subtle personal Hero aura ring & aim chevron
    ctx.save();
    ctx.strokeStyle = `${heroTint}55`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(this.px, this.py + 13, 17, 7.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    const chevDist = 23;
    const cx = this.px + Math.cos(this.pFacing) * chevDist;
    const cy = this.py + 10 + Math.sin(this.pFacing) * (chevDist * 0.55);
    ctx.fillStyle = heroTint;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(this.pFacing) * 5, cy + Math.sin(this.pFacing) * 3.2);
    ctx.lineTo(cx + Math.cos(this.pFacing + 2.3) * 4.5, cy + Math.sin(this.pFacing + 2.3) * 2.8);
    ctx.lineTo(cx + Math.cos(this.pFacing - 2.3) * 4.5, cy + Math.sin(this.pFacing - 2.3) * 2.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Rhythm ring when active
    if (this.rhythmActive && this.save.controlMode === 'rhythm') {
      const phase = Math.min(1, this.rhythmElapsed / this.rhythmPeriod);
      const rad = 22 + (1 - phase) * 28;
      const inSweet = phase >= 0.58 && phase <= 0.94;
      ctx.strokeStyle = inSweet ? '#FFD166' : 'rgba(255,255,255,0.5)';
      ctx.lineWidth = inSweet ? 3.5 : 2;
      ctx.beginPath();
      ctx.arc(this.px, this.py, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    const poseActive = this.heroPose !== 'none' && this.heroPoseTimer > 0;
    const poseP = poseActive ? 1 - this.heroPoseTimer / Math.max(0.05, this.heroPoseDuration) : 0;
    // The slam jump comes back down exactly when the blow lands
    const slamLand = SLAM_IMPACT_DELAY / Math.max(0.05, this.heroPoseDuration);
    const poseJumpY = z +
      (this.heroPose === 'slam'
        ? poseP < slamLand ? Math.sin((poseP / slamLand) * Math.PI) * 18 : 0
        : this.heroPose === 'uppercut'
        ? Math.sin(poseP * Math.PI) * 10
        : this.heroPose === 'cast'
        ? Math.sin(poseP * Math.PI) * 4
        : 0);
    const poseSpinRot = this.heroPose === 'spin' ? poseP * Math.PI * 2 : 0;
    const poseLean =
      this.heroPose === 'lunge'
        ? 0.28 * Math.sin(poseP * Math.PI)
        : this.heroPose === 'uppercut'
        ? -0.22 * Math.sin(poseP * Math.PI)
        : this.heroPose === 'slam'
        ? poseP < slamLand ? -0.18 * (poseP / slamLand) : 0.24 * (1 - (poseP - slamLand) / (1 - slamLand))
        : 0;

    // Subtle cast ring underneath Hero during support/control/spirit casts
    if (this.heroPose === 'cast' && poseActive) {
      ctx.save();
      ctx.globalAlpha = 0.55 * (1 - poseP * 0.6);
      ctx.strokeStyle = this.heroPoseColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(this.px, this.py + 12, 16 + poseP * 18, 9 + poseP * 9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const dig = this.dig && this.dig.t >= 0 ? getDigPose(this.dig.t) : this.chop && this.chop.t >= 0 ? getChopPose(this.chop.t) : null;
    const { heavy } = getHeld(this.save);
    const blowPose = this.blow && heavy ? getBlowPose(this.blow.t, this.blow.from) : null;
    const isAttacking = this.swingTimer > 0 || this.dashTimer > 0 || poseActive || Boolean(dig?.lunge);
    const stoop = this.gather && getStoop(this.gather);
    const kneel = this.planting ? Math.sin(Math.min(1, this.planting.t / 0.72) * Math.PI) : stoop ?? 0;
    const leap = this.planting || (stoop ?? 0) > 0.12
      ? { sprite: 'heroLand' as const, turn: 0, wide: 1 + kneel * 0.04, tall: 1 - kneel * 0.08, lift: 0, hand: [-13, -18, 3.5] as [number, number, number] }
      : this.sit ? getSitPose(this.sit) : this.jump && !isAttacking && !this.blocking ? getJumpPose(this.jump) : null;
    const isWalkingFrame = this.pMoveAmp > 0.25 && Math.sin(this.pBob) > 0;
    const activeHeroKey = blowPose ? blowPose.sprite === 'hero' && isWalkingFrame ? 'heroWalk' : blowPose.sprite : leap ? leap.sprite : isAttacking ? 'heroAttack' : run ? run.key : isWalkingFrame ? 'heroWalk' : 'hero';
    const standing = this.getHero('hero');
    const paddles = this.swimming && this.pMoveAmp > 0.3;
    const stroke = Math.floor(this.armRound * STROKES) % STROKES;
    // Now and then a foot swings
    const idle = this.seat ? (this.elapsed - this.seat.since) % 7 : 0;
    const foot = idle > 3 && idle < 5.4 ? (Math.floor(idle / 0.3) % 2 ? (Math.floor(idle / 0.6) % 2 ? 1 : -1) : 0) : 0;
    const posture = !standing ? null : this.swimming ? getSwimmer(standing, stroke, paddles, getSleeve(this.save.worn)) : this.seat ? getSeated(standing, foot) : null;
    const heroSprite = posture ?? this.getHero(activeHeroKey) ?? standing;
    const heroFlashKey = posture ? (this.swimming ? `swim${stroke}${paddles}` : `seat${foot}`) : getLoadedSprite(activeHeroKey) ? activeHeroKey : 'hero';
    const facingLeft = Math.cos(this.pFacing) < -0.15;
    const invulnBlink = this.invulnTimer > 0.08 && Math.floor(this.elapsed * 18) % 2 === 0;
    // Snappy cubic swing curve: anticipation windup -> explosive whip-through -> soft settle
    const swingProg = this.swingTimer > 0 && !blowPose ? Math.max(0, Math.min(1, 1 - this.swingTimer / 0.22)) : 0;
    const swingEase = swingProg < 0.22
      ? -0.35 * (swingProg / 0.22)
      : -0.35 + (1 - Math.pow(1 - (swingProg - 0.22) / 0.78, 3)) * 1.35;
    const blockElapsed = Math.max(0, this.elapsed - this.blockStartTime);
    const blockSpring = this.blocking ? Math.min(1, blockElapsed / 0.09) : 0;
    const blockBrace = this.blocking ? 1 + Math.sin(blockSpring * Math.PI) * 0.08 : 1;

    // A heavy blade rests on the shoulder, and blocks standing upright in front
    const blade: BladePose | null = !heavy || dig || leap || run || this.swimming ? null : blowPose ?? (this.heroPose === 'spin' ? FLAT : this.swingTimer > 0 ? null : this.blocking ? WALL : this.dashTimer > 0 ? TRAILING : SHOULDER);
    const bladeAngle = this.blow ? this.blow.angle : this.heroPose === 'spin' ? this.pFacing + poseSpinRot : facingLeft ? Math.PI : 0;
    const bladeBehind = Boolean(blade) && !this.blocking && (blade!.tilt > 1.6 || Math.sin(bladeAngle) < (blade === FLAT ? 0 : -0.4));
    const jolt = blowPose ? Math.round(Math.sin(this.elapsed * 75) * blowPose.jolt) : 0;
    const putBlade = () => {
      if (!blade) return;
      ctx.save();
      if (invulnBlink) ctx.globalAlpha = 0.55;
      ctx.translate(Math.round(this.px) + jolt, Math.round(this.py + 13 - bob - poseJumpY));
      ctx.rotate((facingLeft ? -1 : 1) * (blowPose?.lean ?? 0));
      this.drawHeavyBlade(ctx, blade, bladeAngle, blade === FLAT ? 0 : facingLeft ? -1 : 1);
      ctx.restore();
    };
    if (bladeBehind) putBlade();

    ctx.save();
    if (invulnBlink) ctx.globalAlpha = 0.55;
    ctx.translate(Math.round(this.px) + jolt, Math.round(this.py + 13 - (run ? 0 : bob) - poseJumpY - (this.seat?.up ?? 0)));
    if (facingLeft) {
      ctx.scale(-1, 1);
    }
    if (heroSprite) {
      const targetH = leap || blowPose || run ? Math.round(heroSprite.height * HERO_SCALE) : Math.round(((isAttacking ? 58 : 56) * heroSprite.height) / getBody((posture && standing) || heroSprite).height);
      const dw = Math.round((heroSprite.width / heroSprite.height) * targetH);
      const breath = 1 + Math.sin(this.elapsed * 3.8) * 0.022;
      const waddle = isAttacking || this.blocking || run ? 0 : this.swimming ? Math.sin(this.armRound * Math.PI * 4) * 0.05 + 0.1 * this.pMoveAmp : Math.sin(this.pBob) * 0.072 * this.pMoveAmp;
      const swingLean = blowPose ? blowPose.lean : this.swingTimer > 0 ? 0.16 * swingEase : 0;
      const slamSquash = this.heroPose === 'slam' && poseP > slamLand ? Math.sin(((poseP - slamLand) / (1 - slamLand)) * Math.PI) : 0;
      const blockSquashX = this.blocking ? 1.07 * blockBrace : 1;
      const blockSquashY = this.blocking ? 0.93 / Math.max(0.95, blockBrace * 0.98) : 1;
      const stretchX = ((this.dashTimer > 0 || this.heroPose === 'lunge' ? 1.18 : run ? 1 : (2 - breath) - bob * 0.015) + slamSquash * 0.2) * blockSquashX;
      const stretchY = ((this.dashTimer > 0 || this.heroPose === 'lunge' ? 0.86 : run ? 1 : breath + bob * 0.015) - slamSquash * 0.16 - (dig?.squash ?? 0) - (blowPose?.squash ?? 0)) * blockSquashY;
      if (leap) {
        const mid = (targetH * getBody(heroSprite).height) / heroSprite.height / 2;
        const planted = leap.sprite === 'heroLand' || leap.sprite === 'heroSit';
        ctx.translate(0, -leap.lift - (planted ? 0 : mid));
        ctx.rotate(leap.turn);
        ctx.scale(leap.wide, leap.tall);
        if (!planted) ctx.translate(0, mid);
        this.drawTrailingWeapon(ctx, leap.hand);
      } else ctx.rotate(waddle + swingLean + poseLean + (dig?.lean ?? 0) + getReachLean(this.gather) + (this.dashTimer > 0 ? 0.2 : 0) + (this.blocking ? -0.1 : 0));
      if (!leap) ctx.scale(stretchX, stretchY);
      ctx.drawImage(heroSprite, Math.round(-dw / 2), Math.round(-targetH), dw, targetH);
      if (this.hitFlash > 0) {
        ctx.globalAlpha = 0.65;
        ctx.drawImage(
          this.getWhiteSilhouette(this.getHeroShape(heroFlashKey), heroSprite),
          Math.round(-dw / 2),
          Math.round(-targetH),
          dw,
          targetH
        );
        ctx.globalAlpha = 1;
      }
    } else {
      const hero = getHeroSprite(2);
      ctx.drawImage(hero, -16, -33);
      if (this.hitFlash > 0) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.fillRect(-10, -27, 20, 24);
      }
    }
    ctx.restore();

    if (blade && !bladeBehind) putBlade();
    if (posture || leap) return;
    if (dig) {
      // The weapon hangs away while both hands are on the pick or the axe
      ctx.save();
      ctx.translate(Math.round(this.px), Math.round(this.py + 13));
      if (facingLeft) ctx.scale(-1, 1);
      if (this.dig) drawPick(ctx, this.dig.t);
      else if (this.chop) drawAxe(ctx, this.chop.t);
      ctx.restore();
      return;
    }

    // Draw authentic Pixel 2D weapon sprite anchored right to Hero's hand with crisp smear arc
    const handOffsetX = isAttacking ? (facingLeft ? -11 : 11) : (facingLeft ? -6 : 6);
    const handOffsetY = isAttacking ? 6 : (heroSprite ? 5 : 0);
    const swing = this.swingTimer > 0 ? this.swingAngleOffset * (1 - swingEase * 0.92) : 0;
    const wSprite = getLoadedSprite(getHeld(this.save).sprite);
    const weaponAngle = this.pFacing + swing + poseSpinRot + poseLean * 1.4;

    // Crisp tapered weapon motion smear ribbon while swinging melee/staff
    if (!blade && this.swingTimer > 0 && swingProg > 0.16 && swingProg < 0.85 && this.save.weapon !== 'bow') {
      const smearFade = Math.sin(((swingProg - 0.16) / 0.69) * Math.PI);
      const smearColor = this.heroPoseTierRank >= 1 ? this.heroPoseColor : '#FFF3CC';
      const smearR = heavy ? 52 : this.save.weapon === 'staff' ? 32 : 34;
      const arcStart = weaponAngle - (this.swingAngleOffset >= 0 ? 1.15 : -1.15);
      ctx.save();
      ctx.translate(Math.round(this.px), Math.round(this.py - bob - poseJumpY));
      ctx.globalAlpha = smearFade * 0.6;
      ctx.strokeStyle = smearColor;
      ctx.lineWidth = 6 * smearFade + 1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -4, smearR, Math.min(arcStart, weaponAngle), Math.max(arcStart, weaponAngle));
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.2 * smearFade;
      ctx.beginPath();
      ctx.arc(0, -4, smearR + 2, Math.min(arcStart, weaponAngle), Math.max(arcStart, weaponAngle));
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    if (run) {
      ctx.translate(Math.round(this.px), Math.round(this.py + 13 - poseJumpY));
      if (facingLeft) ctx.scale(-1, 1);
      ctx.translate(run.hand[0] * HERO_SCALE, run.hand[1] * HERO_SCALE);
    } else ctx.translate(Math.round(this.px + handOffsetX), Math.round(this.py - bob - handOffsetY - poseJumpY));
    if (this.weaponGlowTimer > 0 && this.heroPoseTierRank >= 1) {
      const gAlpha = Math.min(1, this.weaponGlowTimer * 2.2) * (0.28 + this.heroPoseTierRank * 0.14);
      const gR = 16 + this.heroPoseTierRank * 5;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const wg = ctx.createRadialGradient(0, -8, 2, 0, -8, gR);
      wg.addColorStop(0, this.heroPoseTierRank >= 3 ? `rgba(255, 224, 122, ${gAlpha})` : `rgba(255, 255, 255, ${gAlpha * 0.85})`);
      wg.addColorStop(0.55, `${this.heroPoseColor}${Math.round(gAlpha * 180).toString(16).padStart(2, '0')}`);
      wg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(0, -8, gR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (blade) {
      // Already drawn
    } else if (wSprite && run) {
      const { angle, grip } = getCarry(getHeld(this.save));
      ctx.save();
      this.drawHeldWeapon(ctx, angle + Math.sin(this.pBob) * 0.1, grip);
      ctx.restore();
      if (heroSprite && this.hitFlash <= 0 && !invulnBlink) {
        // The fingers close over it
        const r = 6;
        ctx.beginPath();
        ctx.arc(0, 0, r * HERO_SCALE, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(heroSprite, heroSprite.width / 2 + run.hand[0] - r, heroSprite.height + run.hand[1] - r, r * 2, r * 2, -r * HERO_SCALE, -r * HERO_SCALE, r * 2 * HERO_SCALE, r * 2 * HERO_SCALE);
      }
    } else if (wSprite) {
      this.drawHeldWeapon(ctx, weaponAngle);
    } else {
      drawWeaponOnHero(ctx, this.save.weapon, this.pFacing + poseSpinRot, swing);
    }
    ctx.restore();

    // Spring-animated Weapon-adaptive Block Shield Arc with crisp parry-ready glint!
    if (this.blocking) {
      ctx.save();
      ctx.translate(this.px, this.py + 2 - z);
      const ironShieldCard = this.getEquippedPassiveCard('pas_iron_guard');
      const parryWindow =
        (this.save.weapon === 'sword' ? 0.34 : 0.3) +
        (ironShieldCard ? Math.min(0.16, 0.07 * this.getPassiveScale(ironShieldCard)) : 0);
      const isParryWin = blockElapsed <= parryWindow;
      const shieldR = 23 + blockSpring * 4;
      const color = isParryWin ? '#FFE47A' : WEAPON_META[this.save.weapon].color;
      // Soft filled shield dome
      ctx.fillStyle = isParryWin ? 'rgba(255, 228, 122, 0.28)' : `${color}28`;
      ctx.beginPath();
      ctx.arc(0, 0, shieldR, this.pFacing - 1.12, this.pFacing + 1.12);
      ctx.lineTo(Math.cos(this.pFacing) * 6, Math.sin(this.pFacing) * 6);
      ctx.closePath();
      ctx.fill();
      // Embossed dark border + glowing outer crest rim
      ctx.strokeStyle = 'rgba(28, 18, 10, 0.75)';
      ctx.lineWidth = isParryWin ? 6.5 : 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, shieldR, this.pFacing - 1.1, this.pFacing + 1.1);
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = isParryWin ? 4 : 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, shieldR, this.pFacing - 1.08, this.pFacing + 1.08);
      ctx.stroke();
      if (isParryWin) {
        const spark = 0.7 + Math.sin(this.elapsed * 28) * 0.3;
        ctx.strokeStyle = `rgba(255, 255, 255, ${spark})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, shieldR + 3, this.pFacing - 0.65, this.pFacing + 0.65);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Golden aura when Perfect Block buff is active
    if (this.parryBuffTimer > 0) {
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.px, this.py + 4, 18 + Math.sin(this.elapsed * 12) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Expressive Hero emote bubble (!, ♥, ★, Zzz)
    if (this.heroEmote) {
      const t = 1 - this.heroEmote.life / this.heroEmote.maxLife;
      const alpha = t > 0.75 ? Math.max(0, (1 - t) * 4) : 1;
      const ey = this.py - 56 - t * 14;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(42, 23, 12, 0.85)';
      ctx.beginPath();
      ctx.roundRect(this.px - 14, ey - 10, 28, 19, 8);
      ctx.fill();
      ctx.strokeStyle = this.heroEmote.color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = this.heroEmote.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.heroEmote.glyph, this.px, ey);
      ctx.restore();
    }
  }

  /** Someone from the village, with their name or what they are saying. */
  private drawVillager(ctx: CanvasRenderingContext2D, npc: Villager) {
    const x = Math.round(npc.x);
    const y = Math.round(npc.y);
    const height = npc.height ?? 50;
    const near = Math.hypot(this.px - npc.x, this.py - npc.y) < 145;
    const tool = npc.atWork ? CREW[npc.id].does : null;
    const gear = npc.guard ? GUARDS[npc.id] : null;
    const lookLeft = npc.walking || (gear && gear.thrust >= 0) || tool || this.feast?.tower ? npc.facingLeft : near ? this.px < npc.x - 6 : npc.facingLeft;
    ctx.fillStyle = 'rgba(20, 16, 10, 0.32)';
    ctx.beginPath();
    ctx.ellipse(x, y + 13, height * 0.23, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const sprite = getNpcImage(npc);
    if (sprite) {
      const width = Math.round((sprite.width / sprite.height) * height);
      const stride = this.elapsed * Math.min(70, npc.speed ?? 30) * 0.24;
      const breath = npc.walking ? 1 : 1 + Math.sin(this.elapsed * 2.8 + npc.y) * 0.015;
      ctx.save();
      ctx.translate(x, y + 14 - (npc.walking ? Math.round(Math.abs(Math.sin(stride)) * 3) : 0));
      if (npc.walking) ctx.rotate(Math.sin(stride) * 0.05);
      if (lookLeft) ctx.scale(-1, 1);
      if (tool) ctx.rotate(getCrewLean(npc.id, tool, this.elapsed));
      ctx.scale(1, breath);
      ctx.drawImage(sprite, Math.round(-width / 2), -height, width, height);
      if (tool) drawCrewTool(ctx, npc.id, tool, this.elapsed, height);
      if (gear) drawGuardGear(ctx, height, gear, this.elapsed, npc.walking && Boolean(gear.runs));
      ctx.restore();
    }

    const speech = this.npcSpeech[npc.id];
    if (!speech && !this.feast && (this.isStoryWith(npc.id) || isTowerDue(this.save, npc.id) || isLessonDue(this.save, npc.id) || getFavorTalk(this.save, npc.id))) this.drawDueMark(ctx, x, y - height - (near ? 24 : 6));
    if (this.feast) return;
    if (!speech && !near) return;
    const text = speech ? speech.text : getNpcName(npc, this.save.language);
    ctx.save();
    ctx.globalAlpha = speech ? Math.min(1, speech.timer / 0.3) : 1;
    ctx.font = '14px "VT323", monospace';
    ctx.textAlign = 'center';
    const w = Math.ceil(ctx.measureText(text).width) + 14;
    const top = y + 14 - height - 22;
    ctx.fillStyle = '#2A170C';
    ctx.fillRect(x - Math.round(w / 2) - 2, top - 2, w + 4, 20);
    ctx.fillStyle = speech ? '#FFF6E0' : '#6B4123';
    ctx.fillRect(x - Math.round(w / 2), top, w, 16);
    if (speech) {
      ctx.fillStyle = '#2A170C';
      ctx.fillRect(x - 4, top + 18, 8, 3);
      ctx.fillStyle = '#FFF6E0';
      ctx.fillRect(x - 2, top + 15, 4, 4);
    }
    ctx.fillStyle = speech ? '#2A170C' : '#FFF1D0';
    ctx.fillText(text, x, top + 11.5);
    ctx.restore();
  }

  /** Whatever is below the water line is out of sight. */
  private drawAfloat(ctx: CanvasRenderingContext2D, x: number, y: number, sunk: number, draw: () => void) {
    const line = Math.round(y + 4 + Math.sin(this.elapsed * 2.6) * 1.5);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 90, y - 170, 180, line - y + 170);
    ctx.clip();
    ctx.translate(0, sunk);
    draw();
    ctx.restore();
    ctx.fillStyle = 'rgba(222, 246, 252, 0.75)';
    for (let i = -3; i <= 3; i += 1) {
      const w = 4 + ((i + Math.floor(this.elapsed * 5)) & 1) * 2;
      ctx.fillRect(Math.round(x + i * 5 - 2), line - Math.round((9 - i * i) * 0.12) + 1, w, 2);
    }
  }

  private getPetHeight(pet: CaughtPet): number {
    const base = { golem: 50, fox: 44, sheep: 42, mushroom: 38, slime: 36, bat: 36, wisp: 36, otter: 42, goat: 47 }[pet.species];
    return base * (1 + (pet.evolutionStage ?? 0) * 0.14) * SIZES[pet.size ?? 1].scale;
  }

  private getPetPose(pet: CaughtPet) {
    const look = { variant: pet.variant, stage: pet.evolutionStage, rarity: pet.rarity };
    const standing = getMonsterImage(pet.species, { ...look, time: this.elapsed });
    const custom = this.elapsed - this.petActedAt < 0.3
      ? getMonsterImage(pet.species, { ...look, time: this.elapsed, pose: 'Slam' })
      : hasPoses(pet.species) && this.elapsed - this.petWalkedAt < 0.12
      ? getMonsterImage(pet.species, { ...look, pose: getStep(this.petWalked) })
      : standing;
    return { standing, custom };
  }

  /** Astride the pet's back, one leg down its near side. */
  private drawRider(ctx: CanvasRenderingContext2D, pet: CaughtPet) {
    const h = this.getPetHeight(pet);
    const mount = MOUNTS[pet.species];
    const [across, up] = (this.elapsed - this.petActedAt < 0.3 ? mount.slam ?? mount.run : this.elapsed - this.petWalkedAt < 0.12 ? mount.run : null) ?? mount.seat;
    const side = Math.cos(this.pFacing) < -0.15 ? -1 : 1;
    const hop = Math.abs(Math.sin(this.petBob + this.elapsed * 3.2)) * 3;
    const air = this.leap * 20;
    ctx.fillStyle = 'rgba(20, 26, 20, 0.3)';
    ctx.beginPath();
    ctx.ellipse(this.px, this.py + 12, h * 0.42 * (1 - this.leap * 0.2), h * 0.15 * (1 - this.leap * 0.2), 0, 0, Math.PI * 2);
    ctx.fill();
    const sprite = this.getHero('heroRide') ?? this.getHero('hero');
    ctx.save();
    ctx.translate(0, -Math.round(air));
    this.drawPet(ctx, pet);
    if (sprite) {
      const k = HERO_SCALE * 0.94;
      ctx.save();
      ctx.translate(Math.round(this.px + side * across * h), Math.round(this.py + 12 - up * h - hop));
      ctx.scale(side, 1);
      ctx.rotate(this.dashTimer > 0 ? 0.16 : Math.sin(this.petBob) * 0.03 * this.pMoveAmp);
      // The seat of the trousers in the drawing
      const body = getBody(sprite);
      ctx.drawImage(sprite, Math.round((-23 - (sprite.width - body.width) / 2) * k), Math.round((-63 - sprite.height + body.height) * k), Math.round(sprite.width * k), Math.round(sprite.height * k));
      ctx.restore();
    }
    ctx.restore();
  }

  private drawPet(ctx: CanvasRenderingContext2D, pet: CaughtPet) {
    const posed = hasPoses(pet.species);
    const hop = Math.abs(Math.sin(this.petBob + this.elapsed * 3.2)) * (posed ? 0.3 : 1);
    const bob = hop * 3.5;
    if (!this.riding) {
      const wide = this.getPetHeight(pet) / 40;
      ctx.fillStyle = 'rgba(20, 26, 20, 0.22)';
      ctx.beginPath();
      ctx.ellipse(this.petX, this.petY + 11, 13 * wide * (1 - hop * 0.14), 5.2 * wide * (1 - hop * 0.14), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const stage = (pet.evolutionStage ?? 0) as 0 | 1 | 2;
    const scaleBoost = (1 + stage * 0.14) * SIZES[pet.size ?? 1].scale;
    // The grown ones leave a few sparks behind
    if (stage === 2 && Math.random() < 0.06) this.spawnParticle(this.petX + (Math.random() - 0.5) * 26, this.petY - Math.random() * 24, 0, -14, '#FFE7A3', 3, 0.6, 'star', { glow: true });

    const { standing, custom } = this.getPetPose(pet);
    if (custom && standing) {
      const targetH = Math.round((custom.height / standing.height) * this.getPetHeight(pet));
      const dw = Math.round((custom.width / custom.height) * targetH);
      const sqY = 0.94 + hop * 0.12;
      const sqX = 2 - sqY;
      ctx.save();
      ctx.translate(Math.round(this.petX), Math.round(this.petY + 12 - bob));
      if (this.riding ? Math.cos(this.pFacing) < -0.15 : this.px < this.petX - 18) ctx.scale(-1, 1);
      ctx.rotate(Math.sin(this.petBob + this.elapsed * 3.2) * (posed ? 0.015 : 0.06));
      ctx.scale(sqX, sqY);
      ctx.drawImage(custom, Math.round(-dw / 2), Math.round(-targetH), dw, targetH);
      ctx.restore();
    } else {
      const sp = getMonsterSprite(pet.species, true, 1.5 * scaleBoost);
      ctx.drawImage(sp, Math.round(this.petX - sp.width / 2), Math.round(this.petY - sp.height / 2 - bob));
    }

    if (getPetHp(pet) < getPetMaxHp(pet) && this.elapsed - this.petHurtAt < 6) {
      const x = Math.round(this.petX - 15);
      const y = Math.round(this.petY + 18);
      ctx.fillStyle = '#2A170C';
      ctx.fillRect(x, y, 30, 5);
      ctx.fillStyle = '#7CC45A';
      ctx.fillRect(x + 1, y + 1, Math.max(1, Math.round((28 * getPetHp(pet)) / getPetMaxHp(pet))), 3);
    }

    // Floating cozy heart / music note / twilight Zzz emote bubble above companion pet
    if (this.petEmote) {
      const ratio = Math.max(0, this.petEmote.life / this.petEmote.maxLife);
      // Over the rider's head, not across their face
      const ey = this.petY - (this.riding ? this.getPetHeight(pet) * MOUNTS[pet.species].seat[1] + 36 : 38) - (1 - ratio) * 14;
      ctx.save();
      ctx.globalAlpha = Math.min(1, ratio * 2.2);
      ctx.font = '17px "VT323", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#2A170C';
      ctx.fillText(this.petEmote.glyph, Math.round(this.petX + 1), Math.round(ey + 1));
      ctx.fillStyle = this.petEmote.color;
      ctx.fillText(this.petEmote.glyph, Math.round(this.petX), Math.round(ey));
      ctx.restore();
    }
  }

  /** Shows on the ground where every blow is going to land, filling up until it does. */
  private drawTelegraphs(ctx: CanvasRenderingContext2D, isVisible: (x: number, y: number) => boolean) {
    const disc = (x: number, y: number, r: number, full: number, color: string) => {
      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.2;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.3;
      ctx.beginPath();
      ctx.ellipse(x, y, r * full, r * 0.72 * full, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
    };
    ctx.save();
    for (const h of this.hazards) {
      if (isVisible(h.x, h.y)) disc(h.x, h.y, h.r, 1 - h.delay / h.maxDelay, HAZARD_COLOR[h.kind]);
    }
    for (const m of this.monsters) {
      if (m.state !== 'windup' || !isVisible(m.x, m.y)) continue;
      const id = m.move ?? 'bite';
      const move = MOVES[id];
      const full = Math.max(0, Math.min(1, 1 - m.stateTimer / move.windup));
      const color = m.bossId ? HAZARD_COLOR[BOSSES[m.bossId].hazard] : '#F0503C';
      const dx = Math.cos(m.attackAngle);
      const dy = Math.sin(m.attackAngle);
      if (id === 'slam' || id === 'quake' || id === 'toll') disc(m.x, m.y, id === 'toll' ? 92 : move.reach, full, color);
      else if (id === 'bite') disc(m.x + dx * 24, m.y + dy * 24, move.reach, full, color);
      else if (id === 'spores' || id === 'boulders' || id === 'moonfall' || id === 'storm' || id === 'ring' || id === 'vault' || id === 'dive' || id === 'spines') disc(m.x, m.y + 6, m.radius + 8, full, color);
      else {
        // Rushes and shots show the line they will take
        const rush = move.reach > 60 || id === 'breach';
        const length = id === 'breach' ? Math.min(move.range, Math.hypot(this.px - m.x, this.py - m.y)) : rush ? move.reach : id === 'cross' || id === 'fissure' || id === 'gust' ? 240 : id === 'skim' ? 190 : 150;
        const half = rush ? m.radius + 8 : id === 'gust' ? 64 : id === 'fan' || id === 'orbs' ? 26 : id === 'skim' ? 16 : 10;
        const lane = (to: number, alpha: number) => {
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.moveTo(m.x - dy * half * 0.6, m.y + dx * half * 0.6);
          ctx.lineTo(m.x + dx * to - dy * half, m.y + dy * to + dx * half);
          ctx.lineTo(m.x + dx * (to + half * 0.7), m.y + dy * (to + half * 0.7));
          ctx.lineTo(m.x + dx * to + dy * half, m.y + dy * to - dx * half);
          ctx.lineTo(m.x + dy * half * 0.6, m.y - dx * half * 0.6);
          ctx.closePath();
          ctx.fill();
        };
        ctx.fillStyle = color;
        lane(length, 0.2);
        lane(length * full, 0.3);
      }
    }
    ctx.restore();
  }

  /** Tips over, then crumbles from the top down. */
  private drawFallen(ctx: CanvasRenderingContext2D, f: { image: HTMLCanvasElement; x: number; y: number; w: number; h: number; flip: boolean; life: number }) {
    const t = 1 - Math.min(1, f.life);
    const rows = Math.max(1, Math.round(f.image.height / 3));
    ctx.save();
    ctx.translate(Math.round(f.x), Math.round(f.y));
    if (f.flip) ctx.scale(-1, 1);
    ctx.rotate(-t * 0.5);
    ctx.scale(1 + t * 0.12, 1 - t * 0.3);
    for (let i = 0; i < rows; i += 1) {
      const gone = t * 1.5 - (i / rows) * 0.9;
      const alpha = 1 - Math.max(0, gone) * 2.2;
      if (alpha <= 0) continue;
      const drift = Math.max(0, gone) * (hash2(i, 7) - 0.5) * f.w * 0.9;
      const sy = (i / rows) * f.image.height;
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.drawImage(t < 0.12 ? whiten(f.image) : f.image, 0, sy, f.image.width, f.image.height / rows, -f.w / 2 + drift, -f.h + (i / rows) * f.h - Math.max(0, gone) * 14, f.w, f.h / rows + 0.5);
    }
    ctx.restore();
  }

  /** Arms go up through the windup and come down with the blow; null is the standing picture. */
  private getMonsterPose(m: ActiveMonster) {
    if (this.meeting?.boss === m) return getMeetingPose(m.species, this.meeting.t);
    if (m.species === 'hawk') {
      if (m.jump) return m.stateTimer / m.jump.total > 0.5 ? null : 'Raise' as const;
      // Beats hard for as long as the wind blows
      if (this.gust && m.move === 'gust' && m.state !== 'windup' && this.gust.age < this.gust.blows) return Math.floor(this.gust.age * 10) % 2 ? null : 'Step1' as const;
      // Gathers its wings, then flings them open
      if (m.state === 'windup') return 'Slam' as const;
      if (m.state === 'attack') return null;
      if (m.state === 'stunned' || m.hitFlash > 0) return 'Hurt' as const;
      // Slow beats while it catches its breath: that is the moment to strike
      return Math.floor(this.elapsed * (m.state === 'recover' ? 2.4 : 4.4)) % 2 ? 'Step1' as const : null;
    }
    if (m.state === 'windup') {
      return 1 - m.stateTimer / MOVES[m.move ?? 'bite'].windup < 0.35 ? 'Windup' as const : 'Raise' as const;
    }
    if (m.state === 'attack') return m.species === 'golem' && (m.rush ?? 0) > 0 ? getStep(m.walked ?? 0) : 'Slam' as const;
    if (m.state === 'recover') {
      const left = m.stateTimer / MOVES[m.move ?? 'bite'].recover;
      return m.move === 'charge' || left < 0.3 ? null : left > 0.5 ? 'Slam' as const : 'Windup' as const;
    }
    if (m.state === 'stunned' || m.hitFlash > 0) return 'Hurt' as const;
    return m.walking ? getStep(m.walked ?? 0) : null;
  }

  /** Those of the misty wood are only a shape until they are close, or about to strike. */
  private getVeil(m: ActiveMonster): number {
    if (m.variant !== 'mist' || m.boss || m.tied || m.hitFlash > 0 || (m.state !== 'idle' && m.state !== 'chase')) return 1;
    const mist = getMist(m.x, m.y);
    return 1 - mist * 0.86 * Math.max(0, Math.min(1, (Math.hypot(m.x - this.px, m.y - this.py) - 120) / 130));
  }

  private drawMonster(ctx: CanvasRenderingContext2D, m: ActiveMonster) {
    const look = { variant: m.variant, bossId: m.bossId, rarity: m.rarity, time: this.elapsed + m.id * 0.13 };
    const posed = hasPoses(m.species);
    const standing = getMonsterImage(m.species, look);
    const image = getMonsterImage(m.species, { ...look, pose: this.getMonsterPose(m) });
    // A drawn windup or bite needs no squashing on top
    const drawn = posed || image !== standing;
    const hover = HOVER[m.species] ?? 0;
    const hop = Math.abs(Math.sin(m.bobPhase));
    const rushing = m.state === 'attack' && (m.rush ?? 0) > 0;
    const leap = rushing && m.move === 'leap' ? Math.sin(((m.rush ?? 0) / 0.3) * Math.PI) * 26 : m.jump ? Math.sin((1 - m.stateTimer / m.jump.total) * Math.PI) * m.jump.high : this.meeting?.boss === m ? getMeetingHeight(m.species, this.meeting.t) : 0;
    // Thrown up it turns half over, the heavy ones less high
    const air = m.lift && !m.tied ? 1 - m.lift / LIFT_TIME : 0;
    const lifted = Math.sin(air * Math.PI) * (m.species === 'golem' ? 26 : 50);
    const bob = (hover ? Math.sin(this.elapsed * 3 + m.id) * 3 : posed || m.state === 'windup' ? 0 : hop * 3.8) + leap + lifted;
    const targetH = this.getMonsterHeight(m);

    ctx.fillStyle = 'rgba(20, 26, 20, 0.26)';
    ctx.beginPath();
    ctx.ellipse(m.x, m.y + 12, m.radius * (hover ? 0.7 : 1.02) * (1 - hop * 0.12), m.boss ? 9 : hover ? 4.5 : 6, 0, 0, Math.PI * 2);
    ctx.fill();

    const topY = Math.round(m.y + 14 - hover - targetH - bob);
    if (image && standing) {
      // Every pose at the scale of the standing one
      const scale = targetH / standing.height;
      const dw = Math.round(image.width * scale);
      const dh = Math.round(image.height * scale);
      // Look at the hero while fighting, along the path while wandering
      const faceLeft = m.state === 'idle' ? m.homeX < m.x - 6 : rushing ? Math.cos(m.attackAngle) < 0 : this.px < m.x - 4;
      const windup = m.state === 'windup' ? 1 - m.stateTimer / MOVES[m.move ?? 'bite'].windup : 0;
      const sqY = drawn ? 1 + Math.sin(m.bobPhase * 0.6) * 0.012 : m.state === 'windup' ? 1 - 0.18 * Math.min(1, windup * 1.6) : m.state === 'attack' ? 1.1 : hover ? 1 : 0.94 + hop * 0.1;
      const lean = drawn ? 0 : m.state === 'attack' ? 0.2 : m.state === 'windup' ? -0.1 : 0;
      // Trembles right before the blow lands
      // A leaping shark noses up, then comes down head first
      const dive = m.species === 'shark' && m.jump ? (1 - (m.stateTimer / m.jump.total) * 2) * 0.75 : 0;
      const shiver = windup > 0.6 ? Math.round(Math.sin(this.elapsed * 70)) * (m.boss ? 2 : 1) : 0;

      ctx.save();
      ctx.translate(Math.round(m.x) + shiver, Math.round(m.y + 14 - hover - bob));
      if (faceLeft) ctx.scale(-1, 1);
      ctx.rotate((hover || drawn ? 0 : Math.sin(m.bobPhase) * 0.055) + lean + dive - Math.sin(air * Math.PI) * 0.42);
      ctx.scale(2 - sqY, sqY);
      ctx.drawImage(image, Math.round(-dw / 2), -dh, dw, dh);
      const bright = getSettings().flashes ? 1 : 0.3;
      const flash = (m.hitFlash > 0 ? 0.65 : m.state === 'windup' && m.stateTimer < 0.14 ? 0.45 : 0) * bright;
      if (flash > 0) {
        ctx.globalAlpha = flash;
        ctx.drawImage(whiten(image), Math.round(-dw / 2), -dh, dw, dh);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    } else {
      const sp = getMonsterSprite(m.species, false, 2);
      ctx.drawImage(sp, Math.round(m.x - sp.width / 2), Math.round(m.y - sp.height / 2 - bob));
    }
    if (m.tied) this.drawRope(ctx, m, m.tied, hover + bob);
  }

  /** Two turns of rope round its middle, tight, with a loose end that jerks when it pulls. */
  private drawRope(ctx: CanvasRenderingContext2D, m: ActiveMonster, tied: Tied, lift: number) {
    const h = this.getMonsterHeight(m);
    const foot = m.y + 14 - lift;
    const w = Math.round(h * GIRTH[m.species]);
    const tones = { heart: ['#5C3A1C', '#C99A5B', '#EBCB8E'], silver: ['#2E1B12', '#7A4A2C', '#B07848'], gold: ['#33557A', '#A9D3EE', '#F4FCFF'] }[tied.rope];
    const pull = tied.left < 5 ? Math.round(Math.sin(this.elapsed * 40)) : 0;
    const slack = tied.opening !== undefined ? Math.max(0, 0.5 - tied.opening) * 24 : 0;
    const turns = ROPE_AT[m.species] ?? [0.34, 0.52];
    for (const at of turns) {
      const y0 = foot - h * at + slack;
      for (let x = -w; x <= w; x += 2) {
        const y = Math.round(y0 + Math.sqrt(1 - (x / (w + 1)) ** 2) * h * 0.09);
        const px = Math.round(m.x + x) + pull;
        ctx.fillStyle = tones[0];
        ctx.fillRect(px, y - 1, 2, 6);
        ctx.fillStyle = (Math.floor((x + w) / 2) + (at === turns[1] ? 1 : 0)) % 3 ? tones[1] : tones[2];
        ctx.fillRect(px, y, 2, 4);
      }
    }
    const side = this.px < m.x ? -1 : 1;
    for (let i = 0; i < 9; i += 1) {
      const x = Math.round(m.x + side * (w + i * 2)) + pull;
      const y = Math.round(foot - h * 0.3 + i * 1.5 + Math.sin(this.elapsed * 5 + i * 0.8) * 1.5 + slack);
      ctx.fillStyle = tones[0];
      ctx.fillRect(x, y - 1, 2, 5);
      ctx.fillStyle = tones[i % 3 ? 1 : 2];
      ctx.fillRect(x, y, 2, 3);
    }
  }

  /** How full it is, and under that how long the rope will hold. */
  private drawTameBar(ctx: CanvasRenderingContext2D, m: ActiveMonster, tied: Tied, topY: number) {
    const w = 62;
    const x = Math.round(m.x - w / 2);
    const y = topY - 20;
    ctx.fillStyle = '#2A170C';
    ctx.fillRect(x - 2, y - 2, w + 4, 15);
    ctx.fillStyle = '#5A3A24';
    ctx.fillRect(x, y, w, 7);
    ctx.fillStyle = '#F0607F';
    ctx.fillRect(x, y, Math.round(w * Math.min(1, tied.shown / tied.need)), 7);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x, y, Math.round(w * Math.min(1, tied.shown / tied.need)), 2);
    ctx.fillStyle = tied.left < 5 ? '#FF8A73' : '#E2C48A';
    ctx.fillRect(x, y + 9, Math.round((w * Math.max(0, tied.left)) / tied.hold), 2);
  }

  /** Level, health and marks, drawn over the shading so they stay readable in the dark. */
  private drawMonsterInfo(ctx: CanvasRenderingContext2D, m: ActiveMonster) {
    const topY = Math.round(m.y + 14 - (HOVER[m.species] ?? 0) - this.getMonsterHeight(m));
    const ratio = Math.max(0, m.hp / m.maxHp);
    const barW = m.boss ? 64 : m.elite ? 44 : 34;
    const near = Math.hypot(m.x - this.px, m.y - this.py) < 170;
    if (m.tied) {
      this.drawTameBar(ctx, m, m.tied, topY);
      return;
    }
    const worn = this.canTie(m);
    // Bosses have their bar at the top of the screen
    if (!m.boss && (near || ratio < 1 || m.elite)) {
      const left = Math.round(m.x - barW / 2);
      ctx.fillStyle = '#2A170C';
      ctx.fillRect(left - 1, topY - 9, barW + 2, 6);
      ctx.fillStyle = worn ? '#FF75A0' : m.elite ? '#E8A33C' : '#D0452F';
      ctx.fillRect(left, topY - 8, Math.round(barW * ratio), 4);
      // Red when it is out of your league, grey when you have outgrown it
      const gap = m.level - this.save.level;
      const label = near ? `${m.rarity ? `${this.tr(...RARITY[m.rarity].name)} ` : ''}${m.elite ? this.tr('Leader ', 'Đầu đàn ') : ''}${this.getMonsterName(m)} ${m.level}` : `${m.level}`;
      ctx.font = '13px VT323, monospace';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#2A170C';
      ctx.strokeText(label, Math.round(m.x), topY - 12);
      ctx.fillStyle = gap >= 3 ? '#FF8A73' : gap <= -4 && !m.rarity ? '#C9C2B4' : m.rarity ? RARITY[m.rarity].color : m.elite ? '#FFD166' : '#FFF1D0';
      ctx.fillText(label, Math.round(m.x), topY - 12);
    }

    // Weak enough to be tied up
    if (worn && (near || ratio <= 0.45)) {
      const text = this.tr('♥ Worn out', '♥ Mệt rồi');
      const hy = Math.round(topY - 26 - Math.abs(Math.sin(this.elapsed * 4)) * 2);
      ctx.font = '16px VT323, monospace';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#2A170C';
      ctx.strokeText(text, Math.round(m.x), hy);
      ctx.fillStyle = '#A8E07A';
      ctx.fillText(text, Math.round(m.x), hy);
    }

    if (m.state === 'stunned') {
      drawVfx(ctx, 'stun', { age: this.elapsed, x: m.x, y: topY - (m.elite ? 16 : 8), loop: true });
    }

    // Crisp Elemental Aura Mark diamond above marked enemies (signals next reaction!)
    if (m.elementMark && (m.elementMarkTimer ?? 0) > 0) {
      const emColor = ELEMENT_META[m.elementMark].color;
      const mx = Math.round(m.x + barW / 2 + 8);
      const my = Math.round(topY - 6 + Math.sin(this.elapsed * 7) * 1.5);
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#261D19';
      ctx.fillRect(-5, -5, 10, 10);
      ctx.fillStyle = emColor;
      ctx.fillRect(-3.5, -3.5, 7, 7);
      ctx.restore();
    }

    // Non-hue-only Elemental Weakness indicator (↑ / dot) beside HP bar for elites/bosses
    if (m.weakElement && (near || m.boss)) {
      const wc = ELEMENT_META[m.weakElement].color;
      const wx = Math.round(m.x - barW / 2 - 11);
      const wy = Math.round(topY - 5);
      ctx.fillStyle = '#261D19';
      ctx.fillRect(wx - 5, wy - 5, 10, 10);
      ctx.fillStyle = wc;
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('▲', wx, wy + 3);
    }
  }

  private drawSlashes(ctx: CanvasRenderingContext2D) {
    for (const s of this.slashes) {
      if (isVfxKind(s.kind)) {
        drawVfx(ctx, s.kind, { age: s.maxLife - s.life, x: s.x, y: s.y, angle: s.angle, radius: s.radius, color: s.color });
        continue;
      }
      const alpha = Math.max(0, s.life / s.maxLife);
      const tr = s.tierRank ?? 0;
      const isEpic = tr >= 2;
      const isLegend = tr >= 3;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(s.x, s.y);

      if (s.kind === 'dash') {
        // Speed ribbon streak + glowing wind chevrons for higher-tier cards
        ctx.rotate(s.angle);
        ctx.fillStyle = s.color;
        ctx.globalAlpha = alpha * (0.55 + tr * 0.08);
        ctx.beginPath();
        ctx.moveTo(0, -(14 + tr * 2.5) * alpha);
        ctx.lineTo(s.radius, -3);
        ctx.lineTo(s.radius, 3);
        ctx.lineTo(0, (14 + tr * 2.5) * alpha);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = isLegend ? '#FFE885' : '#FFFFFF';
        ctx.lineWidth = 2 + tr * 0.4;
        ctx.beginPath();
        ctx.moveTo(6, -5);
        ctx.lineTo(s.radius - 4, -2);
        ctx.moveTo(12, 5);
        ctx.lineTo(s.radius - 8, 2);
        ctx.stroke();
        if (tr >= 1) {
          for (let c = 0; c < (isEpic ? 3 : 2); c += 1) {
            const cx = s.radius * (0.28 + c * 0.25);
            ctx.beginPath();
            ctx.moveTo(cx - 8, -10 * alpha);
            ctx.lineTo(cx, 0);
            ctx.lineTo(cx - 8, 10 * alpha);
            ctx.stroke();
          }
        }
      } else if (s.kind === 'ring') {
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * (1.15 - alpha * 0.25), 0, Math.PI * 2);
        ctx.stroke();
      } else if (s.kind === 'boom') {
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * (1.1 - alpha * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D) {
    const evening = this.getEveningGlow();
    for (const p of this.projectiles) {
      const pTier = p.tierRank ?? 0;
      // Dynamic warm light glow illuminating grass under fire/magic & high-tier projectiles
      if (p.kind === 'fire' || p.kind === 'orb' || p.kind === 'wave' || pTier >= 2) {
        const gr = (p.kind === 'fire' ? 42 : 28) + pTier * 8 + evening * 14;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const lg = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, gr);
        lg.addColorStop(
          0,
          p.kind === 'fire'
            ? `rgba(255, 148, 60, ${0.38 + pTier * 0.06 + evening * 0.25})`
            : pTier >= 3
            ? `rgba(255, 224, 122, ${0.35 + evening * 0.2})`
            : `rgba(140, 210, 255, ${0.24 + pTier * 0.05 + evening * 0.2})`
        );
        lg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(p.x, p.y, gr, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy, p.vx));
      if (p.kind === 'arrow') {
        if (pTier >= 1) {
          ctx.fillStyle = `${p.color}55`;
          ctx.fillRect(-19 - pTier * 3, -2, 12 + pTier * 3, 4);
        }
        ctx.fillStyle = '#261D19';
        ctx.fillRect(-11, -1.5, 21, 3);
        ctx.fillStyle = p.color;
        ctx.fillRect(-11, -3.5, 5, 2);
        ctx.fillRect(-11, 1.5, 5, 2);
        ctx.fillStyle = pTier >= 3 ? '#FFE885' : '#FFF7DE';
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(5, -4);
        ctx.lineTo(5, 4);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'wave') {
        // Curved crescent blade wave (layered on higher tiers)
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 7 + pTier * 1.4;
        ctx.beginPath();
        ctx.arc(-8, 0, 16 + pTier * 2, -0.95, 0.95);
        ctx.stroke();
        ctx.strokeStyle = pTier >= 3 ? '#FFF4B0' : '#FFFFFF';
        ctx.lineWidth = 2.5 + pTier * 0.4;
        ctx.beginPath();
        ctx.arc(-6, 0, 16 + pTier * 2, -0.82, 0.82);
        ctx.stroke();
      } else if (p.kind === 'fire') {
        // Teardrop flaming fireball with jagged flickering tail
        const flick = Math.sin(this.elapsed * 32 + p.id) * 2.5;
        ctx.fillStyle = '#FF5526';
        ctx.beginPath();
        ctx.moveTo(p.radius + 3, 0);
        ctx.quadraticCurveTo(0, -p.radius * 1.25, -p.radius * (2.4 + pTier * 0.35), flick);
        ctx.quadraticCurveTo(0, p.radius * 1.25, p.radius + 3, 0);
        ctx.fill();
        ctx.fillStyle = '#FFD166';
        ctx.beginPath();
        ctx.arc(1, 0, p.radius * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(3, -1, p.radius * 0.34, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'vine') {
        // Spinning thorny vine seed whip
        ctx.rotate(this.elapsed * 12 + p.id);
        ctx.fillStyle = '#2E6E38';
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pTier >= 3 ? '#FFE082' : '#7CE08A';
        for (let i = 0; i < (pTier >= 2 ? 6 : 4); i += 1) {
          const a = (i / (pTier >= 2 ? 6 : 4)) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * (p.radius + 3), Math.sin(a) * (p.radius + 3), 4, 2, a, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (p.kind === 'orb') {
        // Faceted glowing spirit crystal orb + orbiting sparkle for Epic/Legend
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(p.radius + 3, 0);
        ctx.lineTo(0, -p.radius - 2);
        ctx.lineTo(-p.radius - 3, 0);
        ctx.lineTo(0, p.radius + 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(p.radius * 0.6, 0);
        ctx.lineTo(0, -p.radius * 0.55);
        ctx.lineTo(-p.radius * 0.4, 0);
        ctx.lineTo(0, p.radius * 0.55);
        ctx.closePath();
        ctx.fill();
        if (pTier >= 2) {
          const oa = this.elapsed * 14 + p.id;
          ctx.fillStyle = pTier >= 3 ? '#FFE885' : '#FFFFFF';
          ctx.beginPath();
          ctx.arc(Math.cos(oa) * (p.radius + 5), Math.sin(oa) * (p.radius + 5), 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const r = p.radius;
        const flick = Math.sin(this.elapsed * 30 + p.id) * 2;
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = p.color;
        ctx.fillRect(-r * 3.2 + flick, -2, r * 2.4, 4);
        ctx.fillRect(-r * 2.2, -r * 0.6 + flick, r * 1.6, 3);
        ctx.globalAlpha = 1;
        const bolt = (size: number) => {
          ctx.beginPath();
          ctx.moveTo(size * 1.35, 0);
          ctx.lineTo(0, -size);
          ctx.lineTo(-size * 1.2, 0);
          ctx.lineTo(0, size);
          ctx.closePath();
          ctx.fill();
        };
        ctx.fillStyle = '#2A170C';
        bolt(r + 2.5);
        ctx.fillStyle = p.color;
        bolt(r);
        ctx.fillStyle = '#FFFFFF';
        bolt(r * 0.45);
      }
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D) {
    const viewW = this.wide / this.camZoom;
    const viewH = this.tall / this.camZoom;
    const minX = this.camX - 48;
    const maxX = this.camX + viewW + 48;
    const minY = this.camY - 48;
    const maxY = this.camY + viewH + 48;
    for (const p of this.particles) {
      if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      if (p.glow) ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = p.glow ? alpha * 0.72 : alpha;
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;
      if (p.shape === 'heart') {
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText('♥', p.x, p.y);
      } else if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1, p.size * 0.5 * (0.65 + alpha * 0.35)), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'star') {
        const r = Math.max(2, p.size * (0.5 + alpha * 0.5));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot ?? 0);
        ctx.beginPath();
        for (let i = 0; i < 8; i += 1) {
          const rr = i % 2 === 0 ? r : r * 0.28;
          const a = (i / 8) * Math.PI * 2;
          if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
          else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'petal') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot ?? 0);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.65, p.size * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'ember') {
        const a = Math.atan2(p.vy, p.vx);
        const len = Math.max(p.size, Math.hypot(p.vx, p.vy) * 0.055);
        ctx.translate(p.x, p.y);
        ctx.rotate(a);
        ctx.fillRect(-len * 0.5, -Math.max(1, p.size * 0.26), len, Math.max(1.8, p.size * 0.52));
      } else if (p.shape === 'ring') {
        const prog = 1 - alpha;
        ctx.lineWidth = Math.max(1, 3.5 * alpha);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + prog * 1.1), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.restore();
    }
  }

  private drawTexts(ctx: CanvasRenderingContext2D) {
    for (const t of this.texts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
      ctx.font = t.big ? '19px "VT323", monospace' : '16px "VT323", monospace';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(20, 14, 10, 0.92)';
      ctx.strokeText(t.text, Math.round(t.x), Math.round(t.y));
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, Math.round(t.x), Math.round(t.y));
      ctx.restore();
    }
  }
}
