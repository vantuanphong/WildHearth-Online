import { ensureSpritesLoaded, getLoadedSprite, getLoadedTile, getTileRevision } from './assetLoader';
import { sfx } from './audio';
import {
  CARD_ACTIONS,
  COTTAGE_UPGRADES,
  CROP_META,
  ELEMENT_META,
  FISH_META,
  MONSTER_META,
  PASSIVE_SKILLS,
  TOWN_NPCS,
  WEATHER_META,
  WEAPON_META,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  createDailyQuests,
  createUid,
  findElementReaction,
  generateCard,
  getCardMilestoneBonus,
  getCardPowerMultiplier,
  getCardSlotCooldown,
  getFarmPlotPosition,
  getMaxHp,
  getMaxStamina,
  getUnlockedSlots,
  getXpForNextLevel,
  isPassiveCardAction,
} from './data';
import {
  drawBenchPixel,
  drawBushPixel,
  drawCottagePixel,
  drawCrateClusterPixel,
  drawCropPixel,
  drawFenceSegmentH,
  drawFenceSegmentV,
  drawFlowerPotPixel,
  drawFountainPixel,
  drawGreenhousePixel,
  drawLanternPixel,
  drawMarketStallPixel,
  drawTreePixel,
  drawWeaponOnHero,
  getCobbleTile,
  getGrassTile,
  getHeroSprite,
  getLanternHalo,
  getMonsterSprite,
  getNpcSprite,
} from './sprites';
import { writeSave } from './storage';
import {
  ActiveMonster,
  CardElement,
  CaughtPet,
  ComboCard,
  CropId,
  DailyQuestKind,
  FishId,
  FloatingText,
  LiveHudSnapshot,
  MonsterSpecies,
  Particle,
  PassiveSkillId,
  PlayerSave,
  Projectile,
  SlashEffect,
  WeatherType,
  WeaponType,
  WorldDrop,
  ZoneId,
} from './types';

export interface EngineCallbacks {
  onHudUpdate: (snapshot: LiveHudSnapshot) => void;
  onSaveChange: (save: PlayerSave) => void;
  onOpenModal: (modal: 'deck' | 'pets' | 'shop' | 'blacksmith' | 'farm' | 'quests') => void;
}

interface TreeProp {
  x: number;
  y: number;
  kind: 'cherry' | 'pine' | 'oak' | 'autumn';
}

const TREES: TreeProp[] = [
  // Town cherry blossoms & sunlit accents
  { x: 110, y: 120, kind: 'cherry' },
  { x: 370, y: 115, kind: 'cherry' },
  { x: 605, y: 145, kind: 'cherry' },
  { x: 96, y: 360, kind: 'cherry' },
  { x: 580, y: 465, kind: 'cherry' },
  // Farm borders (echoing concept art cherry + oak + warm autumn maple behind farm)
  { x: 95, y: 690, kind: 'oak' },
  { x: 108, y: 845, kind: 'cherry' },
  { x: 616, y: 520, kind: 'autumn' },
  { x: 550, y: 880, kind: 'cherry' },
  // Forest pines, oaks & warm crimson/gold autumn maples
  { x: 740, y: 115, kind: 'pine' },
  { x: 830, y: 106, kind: 'autumn' },
  { x: 920, y: 100, kind: 'pine' },
  { x: 1035, y: 118, kind: 'autumn' },
  { x: 1130, y: 112, kind: 'oak' },
  { x: 1250, y: 126, kind: 'autumn' },
  { x: 1360, y: 120, kind: 'pine' },
  { x: 1480, y: 260, kind: 'pine' },
  { x: 775, y: 420, kind: 'oak' },
  { x: 915, y: 245, kind: 'autumn' },
  { x: 1040, y: 350, kind: 'pine' },
  { x: 1175, y: 440, kind: 'autumn' },
  { x: 1290, y: 390, kind: 'pine' },
  { x: 1465, y: 555, kind: 'pine' },
  { x: 825, y: 740, kind: 'pine' },
  { x: 1075, y: 690, kind: 'oak' },
  { x: 1215, y: 695, kind: 'autumn' },
  { x: 1320, y: 755, kind: 'pine' },
  { x: 1465, y: 845, kind: 'pine' },
  { x: 735, y: 875, kind: 'autumn' },
  { x: 1170, y: 885, kind: 'pine' },
];

const LANTERNS = [
  { x: 292, y: 315 },
  { x: 452, y: 315 },
  { x: 292, y: 430 },
  { x: 452, y: 430 },
  { x: 575, y: 345 },
  { x: 695, y: 345 },
  { x: 218, y: 560 },
  { x: 536, y: 556 },
];

const BUSHES: Array<[number, number, boolean]> = [
  [148, 255, true], [148, 435, false], [590, 260, true], [592, 425, true],
  [252, 575, true], [516, 575, false], [715, 290, true], [720, 425, true],
  [885, 310, false], [1160, 290, true], [1100, 445, false], [920, 620, true],
];

const SPAWN_POINTS: Array<{ x: number; y: number; species: MonsterSpecies[]; zone?: 'forest' | 'cavern' }> = [
  { x: 830, y: 250, species: ['slime', 'mushroom'], zone: 'forest' },
  { x: 960, y: 500, species: ['slime', 'fox'], zone: 'forest' },
  { x: 1120, y: 245, species: ['mushroom', 'sheep'], zone: 'forest' },
  { x: 1200, y: 545, species: ['fox', 'slime'], zone: 'forest' },
  { x: 1365, y: 280, species: ['fox', 'golem'], zone: 'forest' },
  { x: 1370, y: 645, species: ['sheep', 'mushroom'], zone: 'forest' },
  { x: 960, y: 790, species: ['slime', 'sheep'], zone: 'forest' },
  { x: 1235, y: 805, species: ['golem', 'fox'], zone: 'forest' },
  // Hang Đá Lửa guardians (Cavern East Zone)
  { x: 1690, y: 250, species: ['fox', 'golem'], zone: 'cavern' },
  { x: 1715, y: 660, species: ['golem', 'mushroom'], zone: 'cavern' },
  { x: 1990, y: 235, species: ['fox', 'golem'], zone: 'cavern' },
];

const CAVERN_CRYSTALS: Array<{ x: number; y: number; h: number; color: string; glow: string }> = [
  { x: 1625, y: 170, h: 64, color: '#FF5C77', glow: '#FF8A9E' },
  { x: 1795, y: 145, h: 72, color: '#FF8E42', glow: '#FFC185' },
  { x: 1965, y: 140, h: 68, color: '#E04868', glow: '#FF8FA8' },
  { x: 2090, y: 260, h: 78, color: '#FF6B4A', glow: '#FFB085' },
  { x: 2095, y: 675, h: 74, color: '#D94885', glow: '#FF94C2' },
  { x: 1630, y: 785, h: 66, color: '#FF7D4D', glow: '#FFC294' },
  { x: 1850, y: 810, h: 70, color: '#E04868', glow: '#FF8FA8' },
  { x: 1785, y: 390, h: 52, color: '#FF9E57', glow: '#FFD59E' },
  { x: 2015, y: 540, h: 56, color: '#FF5C77', glow: '#FF9EB0' },
];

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
  private saveTimer = 0;
  private hudTimer = 0;
  private entityId = 1;
  private toastId = 1;
  private paused = false;

  // Offscreen cached layers for zero-lag 60 FPS rendering
  private groundCanvas: HTMLCanvasElement | null = null;
  private bakedTileRev = -1;
  private vignetteCanvas: HTMLCanvasElement | null = null;
  private flashCache = new Map<string, HTMLCanvasElement>();

  // Player live state (spawned cleanly on the sunlit plaza in front of the fountain)
  private px = 372;
  private py = 424;
  private pFacing = 0;
  private pBob = 0;
  private pMoveAmp = 0;
  private stamina = 100;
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
  private orbCooldown = 0;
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
  private bufferedAction: { type: 'attack' | 'card' | 'dash'; slot?: number; timer: number } | null = null;
  private lowStamWarnCd = 0;

  // Pet companion live state
  private petX = 336;
  private petY = 432;
  private petBob = 0;
  private petActionTimer = 0;

  // Camera (Stardew / Dimraeth style crisp close-up follow camera)
  private camX = 0;
  private camY = 0;
  private camZoom = 1.65;
  private targetZoom = 1.65;

  // Input
  private keys = new Set<string>();
  private mouseX = 0;
  private mouseY = 0;
  private mouseDownLeft = false;
  private mouseDownRight = false;
  private joyX = 0;
  private joyY = 0;

  // World entities
  private monsters: ActiveMonster[] = [];
  private spawnCooldowns: number[] = [];
  private drops: WorldDrop[] = [];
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
  private npcSpeech: Record<string, { text: string; timer: number }> = {};
  private npcSpeechCooldown = 2.6;
  private lastBobSign = 0;

  // Dash ghost trails, pond fishing, cottage sleep fade & forest boss timer
  private dashGhosts: Array<{ x: number; y: number; facingLeft: boolean; key: 'hero' | 'heroWalk' | 'heroAttack'; life: number; maxLife: number }> = [];
  private hoveredTarget: null | { kind: 'npc' | 'noticeboard' | 'cottage' | 'plot'; x: number; y: number; rx: number; ry: number } = null;
  private fishingState: 'idle' | 'waiting' | 'bite' = 'idle';
  private fishingTimer = 0;
  private sleepFade = 0;
  private knockoutFade = 0;
  private bossRespawnTimer = 0;
  private bossSummonedPhase2 = false;
  private cavernBossRespawnTimer = 0;
  private cavernBossPhase2 = false;
  private auraTickTimer = 0;
  private castHealUsed = 0;
  private heroEmote: null | { glyph: string; color: string; life: number; maxLife: number } = null;

  // Impact UX & living environment feedback state (bounded caps for rock-solid 60 FPS)
  private zoomPunch = 0;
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

    this.stamina = getMaxStamina(this.save.level);
    this.spawnCooldowns = SPAWN_POINTS.map(() => 0);

    // Deterministic cozy wildflowers (with springy sway when brushed past)
    const flowerPalette = ['#FFE066', '#FF9EC6', '#FFFFFF', '#A3E4D7', '#C5B4E3'];
    for (let i = 0; i < 65; i += 1) {
      const fx = 660 + ((i * 197) % 830);
      const fy = 80 + ((i * 313) % 820);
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
    this.spawnForestBoss();
    this.spawnCavernBoss();

    ensureSpritesLoaded();
    this.bakeGround();
    this.bindEvents();
    this.resize();
    this.snapCamera();
    this.pushHud();
  }

  public start() {
    this.lastTime = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      if (!this.paused) {
        this.update(dt);
      }
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy() {
    cancelAnimationFrame(this.rafId);
    sfx.stopAmbience();
    this.unbindEvents();
    writeSave(this.save);
  }

  public setPaused(p: boolean) {
    this.paused = p;
    if (p) {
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
    this.save = next;
    if (deckChanged) {
      this.comboCursor = 0;
      this.lastActionId = null;
      this.lastSynergy = null;
      this.rhythmActive = false;
    }
    const activePet = this.getActivePet();
    const maxHp = getMaxHp(this.save.level, this.save.cottageLevel, activePet?.bonusHp ?? 0);
    if (this.save.hp > maxHp) this.save.hp = maxHp;
    this.save.hp = Math.max(1, this.save.hp);
    writeSave(this.save);
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  public resetToFresh(fresh: PlayerSave) {
    this.save = fresh;
    this.px = 372;
    this.py = 424;
    this.petX = 336;
    this.petY = 432;
    this.stamina = getMaxStamina(this.save.level);
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.orbCooldown = 0;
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
    this.dynamicLights = [];
    this.cardCooldowns.clear();
    this.cardMaxCooldowns.clear();
    this.bufferedAction = null;
    this.waterRipples = [];
    this.treeShake = TREES.map(() => 0);
    this.bushBurn = BUSHES.map(() => 0);
    this.lanternShake = LANTERNS.map(() => 0);
    this.keys.clear();
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.drops = [];
    this.projectiles = [];
    this.slashes = [];
    this.particles = [];
    this.texts = [];
    this.monsters = [];
    this.spawnCooldowns = SPAWN_POINTS.map(() => 0);
    for (let i = 0; i < SPAWN_POINTS.length; i += 1) {
      this.spawnMonsterAtSlot(i);
    }
    this.spawnForestBoss();
    this.spawnCavernBoss();
    this.bossRespawnTimer = 0;
    this.cavernBossRespawnTimer = 0;
    this.cavernBossPhase2 = false;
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
    this.showToast('Đã tạo hành trình mới!', 'good');
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  public setJoystick(x: number, y: number) {
    this.joyX = x;
    this.joyY = y;
  }

  public triggerAttack() {
    this.performAttack();
  }

  public triggerManualCard(slotIndex: number) {
    const unlocked = getUnlockedSlots(this.save.level);
    if (slotIndex < 0 || slotIndex >= unlocked) return;
    const preset = this.save.presets[this.save.activePreset];
    const uid = preset[slotIndex];
    const card = this.save.cards.find((c) => c.uid === uid);
    if (!card) {
      this.showToast(`Ô ${slotIndex + 1} chưa lắp thẻ`, 'warn');
      return;
    }
    if (isPassiveCardAction(card.actionId)) {
      this.showToast(`${CARD_ACTIONS[card.actionId].name} tự kích hoạt khi lắp vào bộ!`, 'info');
      return;
    }
    const cd = this.cardCooldowns.get(card.uid) ?? 0;
    if (cd > 0.08) {
      // Allow crisp input buffer if card is almost ready
      if (cd <= 0.2) {
        this.bufferedAction = { type: 'card', slot: slotIndex, timer: 0.2 };
      } else {
        this.showToast(`${CARD_ACTIONS[card.actionId].name} đang hồi (${cd.toFixed(1)}s)`, 'warn');
      }
      return;
    }
    if (this.attackCooldown <= 0 && !this.blocking) {
      this.executeCard(card, slotIndex, 1.0);
    } else {
      this.bufferedAction = { type: 'card', slot: slotIndex, timer: 0.18 };
    }
  }

  public triggerDash() {
    if (this.dashCooldown > 0 || this.dashTimer > 0) {
      if (this.dashCooldown <= 0.2) {
        this.bufferedAction = { type: 'dash', timer: 0.18 };
      }
      return;
    }
    const maxStam = getMaxStamina(this.save.level);
    if (this.stamina < 16) {
      this.showToast('Thiếu thể lực để lướt', 'warn');
      return;
    }
    // Defense-first cancel: dash cleanly cancels trailing attack recovery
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
    this.dashTimer = 0.16;
    this.invulnTimer = Math.max(this.invulnTimer, 0.24);
    const windCard = this.getEquippedAuraCard();
    const windCdMul = windCard?.actionId === 'aura_wind' ? Math.max(0.68, 1 - 0.13 * this.getPassiveScale(windCard)) : 1.0;
    this.dashCooldown = 0.85 * windCdMul;
    this.fishingState = 'idle';
    sfx.dash();
    const facingLeft = Math.cos(this.pFacing) < -0.15;
    this.dashGhosts.push({ x: this.px, y: this.py, facingLeft, key: 'heroAttack', life: 0.28, maxLife: 0.28 });
    // Crisp directional kickback dust puffs + subtle wind streaks opposite dash vector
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
    if (active && !this.blocking) {
      this.blockStartTime = this.elapsed;
      // Defense-first cancel: raising shield cuts attack recovery immediately
      this.attackCooldown = Math.min(this.attackCooldown, 0.04);
    }
    this.blocking = active;
  }

  public triggerThrowHeartOrb() {
    if (this.orbCooldown > 0) return;
    if (this.save.heartOrbs <= 0) {
      this.showToast('Hết Tinh Thể Tim — mua ở Cô Mây nhé!', 'warn');
      return;
    }
    this.save.heartOrbs -= 1;
    this.orbCooldown = 0.7;
    sfx.orbToss();

    // Auto-aim nearest catchable monster inside 280px, else face cursor
    let target: ActiveMonster | null = null;
    let bestD = 290;
    for (const m of this.monsters) {
      if (m.hp / m.maxHp <= 0.42) {
        const d = Math.hypot(m.x - this.px, m.y - this.py);
        if (d < bestD) {
          bestD = d;
          target = m;
        }
      }
    }
    const angle = target
      ? Math.atan2(target.y - this.py, target.x - this.px)
      : this.pFacing;
    this.pFacing = angle;

    this.projectiles.push({
      id: this.entityId++,
      fromPlayer: true,
      x: this.px + Math.cos(angle) * 16,
      y: this.py + Math.sin(angle) * 16,
      vx: Math.cos(angle) * 340,
      vy: Math.sin(angle) * 340,
      dmg: 0,
      radius: 10,
      color: '#FF6B9C',
      kind: 'capture_orb',
      life: 0.9,
      maxLife: 0.9,
      hitIds: new Set(),
      pierce: false,
      targetMonsterId: target?.id,
    });
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  public triggerPotion() {
    const activePet = this.getActivePet();
    const maxHp = getMaxHp(this.save.level, this.save.cottageLevel, activePet?.bonusHp ?? 0);
    if (this.save.hp >= maxHp) {
      this.showToast('Máu đã đầy rồi!', 'info');
      return;
    }
    if (this.save.potions <= 0) {
      this.showToast('Hết thuốc hồi máu!', 'warn');
      return;
    }
    this.save.potions -= 1;
    const heal = Math.round(maxHp * 0.45);
    this.save.hp = Math.min(maxHp, this.save.hp + heal);
    sfx.farmPop();
    this.spawnText(this.px, this.py - 22, `+${heal} HP`, '#7CE68D', true);
    this.slashes.push({
      id: this.entityId++,
      x: this.px,
      y: this.py,
      angle: 0,
      radius: 34,
      spread: Math.PI * 2,
      color: '#7CE68D',
      kind: 'heal',
      life: 0.45,
      maxLife: 0.45,
    });
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  public cycleWeapon() {
    const order: WeaponType[] = ['sword', 'bow', 'staff'];
    const idx = order.indexOf(this.save.weapon);
    this.save.weapon = order[(idx + 1) % order.length];
    this.showToast(`Đổi vũ khí: ${WEAPON_META[this.save.weapon].name}`, 'info');
    sfx.pickup();
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  public setWeapon(weapon: WeaponType) {
    this.save.weapon = weapon;
    sfx.pickup();
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  public triggerInteract() {
    // 0. If currently fishing on the bridge, handle reel-in / cancel cleanly
    if (this.fishingState === 'bite') {
      this.completeFishingCatch();
      return;
    }
    if (this.fishingState === 'waiting') {
      this.fishingState = 'idle';
      this.showToast('Kéo cần quá sớm — chờ phao nhún "!!" nhé!', 'info');
      return;
    }
    // 0b. Start fishing when standing near the pond footbridge
    if (this.isNearPondBridge()) {
      this.fishingState = 'waiting';
      this.fishingTimer = 1.9 + Math.random() * 1.9;
      sfx.splash();
      this.showToast('Đang thả câu... chờ phao rung "!!" rồi bấm E!', 'info');
      this.pushHud();
      return;
    }
    // 1. Check NPCs
    for (const npc of TOWN_NPCS) {
      if (Math.hypot(npc.x - this.px, npc.y - this.py) < 76) {
        if (npc.id === 'merchant') this.callbacks.onOpenModal('shop');
        else if (npc.id === 'blacksmith') this.callbacks.onOpenModal('deck');
        else this.callbacks.onOpenModal('farm');
        return;
      }
    }
    // 2. Check farm plots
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
    // 3. Check Village Noticeboard on plaza
    if (Math.hypot(204 - this.px, 314 - this.py) < 72) {
      this.callbacks.onOpenModal('quests');
      return;
    }
    // 4. Check cottage door
    if (Math.hypot(136 - this.px, 720 - this.py) < 105) {
      this.callbacks.onOpenModal('shop');
      return;
    }
    this.showToast('Lại gần ô đất, bảng nhiệm vụ, cầu gỗ hoặc NPC để tương tác (E)', 'info');
  }

  public sleepUntilMorning() {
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
    this.showToast(`Nhận thưởng nhiệm vụ: +${q.rewardGold}v, +${q.rewardDust} bụi, +${q.rewardOrbs}♥`, 'gold');
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  private advanceQuest(kind: DailyQuestKind, amount = 1) {
    let changed = false;
    for (const q of this.save.dailyQuests) {
      if (q.kind === kind && !q.claimed && q.progress < q.target) {
        q.progress = Math.min(q.target, q.progress + amount);
        changed = true;
        if (q.progress >= q.target) {
          this.showToast(`Hoàn thành "${q.title}" — bấm nhận thưởng!`, 'good');
          sfx.synergy();
        }
      }
    }
    if (changed) this.callbacks.onSaveChange({ ...this.save });
  }

  private isNearPondBridge(): boolean {
    return Math.hypot(this.px - 810, this.py - 518) < 62;
  }

  private completeFishingCatch() {
    this.fishingState = 'idle';
    const roll = Math.random();
    const id: FishId =
      this.getEveningGlow() > 0.3 && roll < 0.34
        ? 'moon_fish'
        : roll < 0.22
        ? 'koi_flower'
        : roll < 0.42
        ? 'forest_eel'
        : 'golden_carp';
    const fish = FISH_META[id];
    this.save.fishCaught[id] = (this.save.fishCaught[id] ?? 0) + 1;
    const caughtFish = new Set(this.save.caughtFishSpecies ?? []);
    caughtFish.add(id);
    this.save.caughtFishSpecies = Array.from(caughtFish);
    this.gainXp(18);
    const activePet = this.getActivePet();
    if (activePet) {
      activePet.bond = Math.min(100, activePet.bond + 4);
    }
    this.heroEmote = { glyph: '★', color: '#FFE066', life: 1.3, maxLife: 1.3 };
    this.advanceQuest('catch_fish', 1);
    sfx.catchSuccess();
    this.spawnText(this.px, this.py - 28, `Câu được ${fish.name}!`, fish.color, true);
    for (let i = 0; i < 10; i += 1) {
      this.spawnParticle(810, 560, (Math.random() - 0.5) * 90, -Math.random() * 80, '#B8ECFF', 4, 0.45);
    }
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  private advanceToNextDay(fromSleep: boolean) {
    this.save.dayCount += 1;
    this.save.timeOfDay = 0.24;
    const weathers: WeatherType[] = ['sunny', 'sunny', 'autumn', 'rain'];
    this.save.weather = weathers[Math.floor(Math.random() * weathers.length)];
    this.save.dailyQuests = createDailyQuests(this.save.dayCount);

    // Restore HP & Stamina + morning crop growth
    const activePet = this.getActivePet();
    const maxHp = getMaxHp(this.save.level, this.save.cottageLevel, activePet?.bonusHp ?? 0);
    if (fromSleep) {
      this.save.hp = maxHp;
      this.stamina = getMaxStamina(this.save.level);
      this.save.gold += 25;
      this.save.heartOrbs += 1;
      const unlockedPlots = COTTAGE_UPGRADES[this.save.cottageLevel - 1]?.plots ?? 6;
      for (let i = 0; i < unlockedPlots; i += 1) {
        const plot = this.save.plots[i];
        if (plot.cropId) {
          plot.progress = Math.min(1, plot.progress + 0.45);
          if (this.save.weather === 'rain') plot.watered = true;
        }
      }
      this.px = 148;
      this.py = 738;
      this.petX = 114;
      this.petY = 746;
      this.snapCamera();
      this.showToast(
        `Ngày ${this.save.dayCount} · ${WEATHER_META[this.save.weather].label}! Quà sáng +25v, +1♥`,
        'gold'
      );
    } else {
      this.showToast(
        `Ngày ${this.save.dayCount} bắt đầu · ${WEATHER_META[this.save.weather].label}!`,
        'info'
      );
    }
    this.callbacks.onSaveChange({ ...this.save });
    this.pushHud();
  }

  public teleportZone(zone: ZoneId) {
    if (zone === 'town') {
      this.px = 372;
      this.py = 424;
    } else if (zone === 'farm') {
      this.px = 370;
      this.py = 595;
    } else if (zone === 'cavern') {
      this.px = 1630;
      this.py = 365;
    } else {
      this.px = 780;
      this.py = 385;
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
    this.toast = { id: this.toastId++, text, tone };
    this.toastTimer = 2.6;
    this.pushHud();
  }

  private getActivePet(): CaughtPet | null {
    return this.save.pets.find((p) => p.uid === this.save.activePetUid) ?? this.save.pets[0] ?? null;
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

  private getZone(): ZoneId {
    if (this.px >= 1560) return 'cavern';
    if (this.px >= 660) return 'forest';
    if (this.py >= 520) return 'farm';
    return 'town';
  }

  private getMoveVector(): { x: number; y: number } {
    let mx = this.joyX;
    let my = this.joyY;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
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
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    this.keys.add(e.code);

    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.setBlockingState(true);
    if (e.code === 'KeyJ') this.performAttack();

    // Prevent key-repeat from spamming consumables, orbs, modals, or weapon swaps
    if (e.repeat) return;
    if (e.code === 'Space') this.triggerDash();
    if (e.code === 'KeyF') this.triggerThrowHeartOrb();
    if (e.code === 'KeyE') this.triggerInteract();
    if (e.code === 'KeyQ') this.cycleWeapon();
    if (e.code === 'KeyR') this.triggerPotion();
    if (e.code === 'KeyC') this.callbacks.onOpenModal('deck');
    if (e.code === 'KeyP') this.callbacks.onOpenModal('pets');
    if (e.code === 'KeyB') this.callbacks.onOpenModal('shop');

    // Direct 1..9, 0 manual card slots
    if (e.code.startsWith('Digit')) {
      const num = parseInt(e.code.replace('Digit', ''), 10);
      const slotIdx = num === 0 ? 9 : num - 1;
      if (!Number.isNaN(slotIdx)) this.triggerManualCard(slotIdx);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      if (!this.mouseDownRight) this.setBlockingState(false);
    }
  };

  private onMouseMove = (e: MouseEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseX = e.clientX - rect.left;
    this.mouseY = e.clientY - rect.top;
    if (this.paused) {
      this.hoveredTarget = null;
      this.canvas.style.cursor = 'default';
      return;
    }
    const { x: worldX, y: worldY } = this.screenToWorld(this.mouseX, this.mouseY);
    let nextHover: typeof this.hoveredTarget = null;
    for (const npc of TOWN_NPCS) {
      if (Math.hypot(npc.x - worldX, npc.y - worldY) < 34 && Math.hypot(npc.x - this.px, npc.y - this.py) < 140) {
        nextHover = { kind: 'npc', x: npc.x, y: npc.y + 13, rx: 19, ry: 8 };
        break;
      }
    }
    if (!nextHover && Math.hypot(204 - worldX, 294 - worldY) < 36 && Math.hypot(204 - this.px, 314 - this.py) < 140) {
      nextHover = { kind: 'noticeboard', x: 204, y: 315, rx: 28, ry: 9 };
    }
    if (!nextHover && Math.abs(worldX - 136) < 62 && Math.abs(worldY - 686) < 52 && Math.hypot(136 - this.px, 720 - this.py) < 145) {
      nextHover = { kind: 'cottage', x: 136, y: 720, rx: 56, ry: 12 };
    }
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
    if (e.button === 2) {
      this.mouseDownRight = true;
      this.setBlockingState(true);
      return;
    }
    if (e.button === 0) {
      // Allow clicking directly on nearby NPCs, noticeboard, cottage door, or farm plots!
      const { x: worldX, y: worldY } = this.screenToWorld(this.mouseX, this.mouseY);
      for (const npc of TOWN_NPCS) {
        if (Math.hypot(npc.x - worldX, npc.y - worldY) < 34 && Math.hypot(npc.x - this.px, npc.y - this.py) < 140) {
          if (npc.id === 'merchant') this.callbacks.onOpenModal('shop');
          else if (npc.id === 'blacksmith') this.callbacks.onOpenModal('deck');
          else this.callbacks.onOpenModal('farm');
          return;
        }
      }
      // Click directly on Village Noticeboard to open quests
      if (Math.hypot(204 - worldX, 294 - worldY) < 36 && Math.hypot(204 - this.px, 314 - this.py) < 140) {
        this.callbacks.onOpenModal('quests');
        return;
      }
      // Click directly on Cottage Door to open Village Hub
      if (Math.abs(worldX - 136) < 62 && Math.abs(worldY - 686) < 52 && Math.hypot(136 - this.px, 720 - this.py) < 145) {
        this.callbacks.onOpenModal('shop');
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
      if (!this.keys.has('ShiftLeft') && !this.keys.has('ShiftRight')) {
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

  public adjustZoom(delta: number) {
    this.targetZoom = Math.max(1.2, Math.min(2.2, this.targetZoom + delta));
  }

  private onWheel = (e: WheelEvent) => {
    if (this.paused) return;
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.14 : 0.14;
    this.adjustZoom(delta);
  };

  private onBlur = () => {
    this.keys.clear();
    this.mouseDownLeft = false;
    this.mouseDownRight = false;
    this.blocking = false;
  };

  private snapCamera() {
    const viewW = this.canvas.width / this.camZoom;
    const viewH = this.canvas.height / this.camZoom;
    const maxCamX = Math.max(0, WORLD_WIDTH - viewW);
    const maxCamY = Math.max(0, WORLD_HEIGHT - viewH);
    this.camX = maxCamX > 0 ? Math.max(0, Math.min(maxCamX, this.px - viewW / 2)) : (WORLD_WIDTH - viewW) / 2;
    this.camY = maxCamY > 0 ? Math.max(0, Math.min(maxCamY, this.py - viewH / 2)) : (WORLD_HEIGHT - viewH) / 2;
  }

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
    window.addEventListener('blur', this.onBlur);
    this.canvas.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('mouseup', this.onMouseUp);
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
  }

  private unbindEvents() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('blur', this.onBlur);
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
    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx.imageSmoothingEnabled = false;
    this.bakeVignette(w, h);
  }

  private bakeGround() {
    const off = document.createElement('canvas');
    off.width = WORLD_WIDTH;
    off.height = WORLD_HEIGHT;
    const gctx = off.getContext('2d')!;
    gctx.imageSmoothingEnabled = false;
    this.drawGround(gctx);
    this.groundCanvas = off;
    this.bakedTileRev = getTileRevision();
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
        this.showToast('Hết hạt giống! Săn quái hoặc mua ở tiệm Cô Mây.', 'warn');
        return;
      }
      this.save.seeds[chosen] -= 1;
      plot.cropId = chosen;
      plot.progress = 0.05;
      plot.watered = true;
      sfx.farmPop();
      this.spawnText(pos.x, pos.y - 18, `Gieo ${CROP_META[chosen].name}`, '#9BF0BA');
      this.callbacks.onSaveChange({ ...this.save });
      return;
    }

    if (plot.progress >= 1) {
      const crop = CROP_META[plot.cropId];
      this.save.harvested[plot.cropId] = (this.save.harvested[plot.cropId] ?? 0) + 1;
      this.save.dust += crop.dustReward;
      this.gainXp(14);
      sfx.pickup();
      this.spawnText(pos.x, pos.y - 22, `+1 ${crop.name}`, '#FFD166', true);
      this.spawnText(pos.x, pos.y - 6, `+${crop.dustReward} bụi`, '#D39BFF');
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
      plot.watered = true;
      sfx.farmPop();
      this.spawnText(pos.x, pos.y - 18, 'Đã tưới nước', '#7EC4FF');
      this.callbacks.onSaveChange({ ...this.save });
    } else {
      // Gentle boost when watering already-watered crop manually
      plot.progress = Math.min(1, plot.progress + 0.14);
      sfx.farmPop();
      this.spawnText(pos.x, pos.y - 18, 'Chăm bón +14%', '#9BF0BA');
      this.callbacks.onSaveChange({ ...this.save });
    }
  }

  private performAttack() {
    if (this.blocking) return;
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
      if (found && !isPassiveCardAction(found.actionId)) equippedCards.push({ card: found, slot: i });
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
        this.spawnText(this.px, this.py - 32, 'Hồi thể lực!', '#9ECBFF');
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
        this.stamina = Math.min(getMaxStamina(this.save.level), this.stamina + 16);
        this.spawnText(this.px, this.py - 38, 'NHỊP CHUẨN +32%!', '#FFD166', true);
        sfx.synergy();
      } else if (phase < 0.48) {
        this.spawnText(this.px, this.py - 28, 'Hơi sớm', '#E5D4B2');
      }
    }

    const entry = equippedCards[chosenIdx];
    this.executeCard(entry.card, entry.slot, rhythmMul);
    this.comboCursor = (chosenIdx + 1) % equippedCards.length;
    this.comboResetTimer = 2.4;
    this.rhythmActive = mode === 'rhythm';
    this.rhythmElapsed = 0;
  }

  private executeCard(card: ComboCard, slotIndex: number, rhythmMul: number) {
    if (isPassiveCardAction(card.actionId)) return;
    const meta = CARD_ACTIONS[card.actionId];
    const weaponMeta = WEAPON_META[this.save.weapon];
    const activePet = this.getActivePet();

    // Aggregate affixes on this card
    let dmgPct = 0;
    let critPct = 10;
    let speedPct = 0;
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

    // Pre-compute visual tier rank so reactions and casts share the same shockwave/scorch intensity
    const isBasicSwing = card.uid === 'basic';
    const minStamRequired = isBasicSwing ? 0 : meta.staminaCost * 0.55;
    if (!isBasicSwing && this.stamina < minStamRequired) {
      if (this.lowStamWarnCd <= 0) {
        this.lowStamWarnCd = 0.85;
        this.spawnText(this.px, this.py - 32, 'Thiếu thể lực!', '#9ECBFF');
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
      const slotCd = (getCardSlotCooldown(card.actionId) / (1 + speedPct / 200)) * flowCdMul;
      this.cardCooldowns.set(card.uid, slotCd);
      this.cardMaxCooldowns.set(card.uid, slotCd);
    }

    // Sequence Synergy bonus (elemental reactions now trigger ONLY when actually hitting a marked enemy!)
    let synMul = 1.0;
    if (!isBasicSwing && meta.synergyFrom && this.lastActionId === meta.synergyFrom.prev) {
      synMul = meta.synergyFrom.dmgMul;
      critPct += meta.synergyFrom.critBonus;
      this.lastSynergy = meta.synergyFrom.bonusText;
      this.spawnText(this.px, this.py - 46, meta.synergyFrom.bonusText, '#FFD166', true);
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
      this.spawnText(this.px, this.py - 34, 'PHẢN CÔNG +50%!', '#FFE066', true);
    }

    const levelScale = 1 + (this.save.level - 1) * 0.12;
    const baseDmg =
      (weaponMeta.baseDmg + (activePet?.bonusDmg ?? 0)) *
      levelScale *
      meta.dmgMul *
      getCardPowerMultiplier(card) *
      (1 + dmgPct / 100) *
      synMul *
      parryMul *
      rhythmMul;

    const areaScale = 1 + areaPct / 100 + Math.min(0.18, tierRank * 0.045);
    const speedFactor = weaponMeta.speedMul * (1 + speedPct / 100);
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
      this.stamina = Math.min(getMaxStamina(this.save.level), this.stamina + 4);
    } else {
      this.stamina = Math.max(0, Math.min(getMaxStamina(this.save.level), this.stamina - meta.staminaCost * 0.8 + staminaGain));
    }

    // Aim toward cursor in zoomed world coordinates
    const { x: worldX, y: worldY } = this.screenToWorld(this.mouseX, this.mouseY);
    this.pFacing = Math.atan2(worldY - this.py, worldX - this.px);

    sfx.swing(this.save.weapon);
    if (!isBasicSwing) {
      sfx.elementCast(meta.element, tierRank);
    }

    // Action-specific adaptive execution!
    const w = this.save.weapon;
    const angle = this.pFacing;
    const color = meta.accent;

    // Epic elemental cast particles + motion afterimages for higher-tier cards!
    this.spawnElementalCastBurst(this.px, this.py, angle, meta.element, color, tierRank);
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
      const maxHp = getMaxHp(this.save.level, this.save.cottageLevel, activePet?.bonusHp ?? 0);
      const healAmt = Math.round((w === 'staff' ? 33 : 18) * getCardPowerMultiplier(card));
      this.save.hp = Math.min(maxHp, this.save.hp + healAmt);
      this.spawnText(this.px, this.py - 20, `+${healAmt} HP`, '#84D98E', true);
      this.slashes.push({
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
      // Bonus: speed up nearby growing crops!
      for (let i = 0; i < this.save.plots.length; i += 1) {
        const plot = this.save.plots[i];
        if (plot.cropId && plot.progress < 1) {
          const pos = getFarmPlotPosition(i);
          if (Math.hypot(pos.x - this.px, pos.y - this.py) < 220) {
            plot.progress = Math.min(1, plot.progress + 0.16);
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
      this.px = Math.max(48, Math.min(WORLD_WIDTH - 48, this.px + Math.cos(angle) * dist * dir));
      this.py = Math.max(60, Math.min(WORLD_HEIGHT - 48, this.py + Math.sin(angle) * dist * dir));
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
      this.slashes.push({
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
      this.slashes.push({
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
      const slamX = Math.max(48, Math.min(WORLD_WIDTH - 48, this.px + Math.cos(angle) * slamDist));
      const slamY = Math.max(60, Math.min(WORLD_HEIGHT - 48, this.py + Math.sin(angle) * slamDist));
      const delay = 0.12;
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
      });
      if (w !== 'sword') {
        const count = isFire ? 3 : 2;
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
            meta.element
          );
        }
      }
      return;
    }

    if (card.actionId === 'bind_vine') {
      this.slashes.push({
        id: this.entityId++,
        x: this.px,
        y: this.py,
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
        this.slashes.push({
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
      this.slashes.push({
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
        this.damageEnemiesInArc(angle, 86 * areaScale, 1.85, baseDmg, critPct, lifesteal, seedDrop, 215, 'stun', this.px, this.py, meta.element);
        this.triggerEnvImpact(this.px + Math.cos(angle) * 42, this.py + Math.sin(angle) * 42, 72 * areaScale, 'crack', angle, tierRank, meta.element);
      } else {
        this.spawnProjectile(angle, 380, baseDmg, w === 'bow' ? 'arrow' : 'orb', color, false, 'stun', critPct, lifesteal, seedDrop, tierRank, meta.element);
        if (tierRank >= 1) {
          this.triggerEnvImpact(this.px + Math.cos(angle) * 32, this.py + Math.sin(angle) * 32, 62 * areaScale, 'crack', angle, tierRank, meta.element);
        }
      }
      return;
    }

    if (card.actionId === 'spirit_burst') {
      this.slashes.push({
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
    if (w === 'sword') {
      this.spawnSlashArc(angle, 74 * areaScale, 1.95, color, 'arc', tierRank);
      this.damageEnemiesInArc(angle, 76 * areaScale, 1.95, baseDmg, critPct, lifesteal, seedDrop, 105, undefined, this.px, this.py, isBasicSwing ? undefined : meta.element);
      if (!isBasicSwing || tierRank >= 1) {
        this.triggerEnvImpact(this.px + Math.cos(angle) * 38, this.py + Math.sin(angle) * 38, 66 * areaScale, 'wind', angle, tierRank, meta.element);
      }
    } else if (w === 'bow') {
      for (const offset of [-0.18, 0, 0.18]) {
        this.spawnProjectile(angle + offset, 430, baseDmg * 0.72, 'arrow', color, false, undefined, critPct, lifesteal, seedDrop, tierRank, isBasicSwing ? undefined : meta.element);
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

  private spawnSlashArc(
    angle: number,
    radius: number,
    spread: number,
    color: string,
    kind: SlashEffect['kind'] = 'arc',
    tierRank = 0
  ) {
    this.slashes.push({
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
    element?: CardElement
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
      hitIds: new Set(),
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
    status?: 'stun' | 'slow' | 'burn',
    originX = this.px,
    originY = this.py,
    element?: CardElement
  ) {
    let hitAny = false;
    // Iterate over a snapshot because applyHitToMonster splices defeated monsters from this.monsters
    for (const m of [...this.monsters]) {
      const dx = m.x - originX;
      const dy = m.y - originY;
      const d = Math.hypot(dx, dy);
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
    status?: 'stun' | 'slow' | 'burn',
    element?: CardElement
  ) {
    // Real aura-based Elemental Reaction: ONLY triggers when hitting a marked enemy!
    let effDmg = baseDmg;
    let effCrit = critPct;
    if (element) {
      const reaction = m.elementMark ? findElementReaction(m.elementMark, element) : null;
      if (reaction) {
        effDmg *= reaction.dmgMul;
        effCrit += reaction.critBonus;
        m.elementMark = null;
        m.elementMarkTimer = 0;
        this.lastSynergy = reaction.bonusText;
        this.spawnText(m.x, m.y - 42, reaction.bonusText, reaction.color, true);
        this.triggerEnvImpact(m.x, m.y, 76, reaction.impactKind, hitAngle, 2, element);
        this.pushLight(m.x, m.y, 128, reaction.color, 0.45, 0.38);
        sfx.elementReaction();
      } else {
        m.elementMark = element;
        m.elementMarkTimer = 5.5;
      }
    }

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
    m.vx += Math.cos(hitAngle) * knockback * weightMul;
    m.vy += Math.sin(hitAngle) * knockback * weightMul;

    this.hitCombo += 1;
    this.hitComboTimer = 2.6;
    if (isCrit) {
      this.zoomPunch = Math.max(this.zoomPunch, 0.036);
      this.hitstop = Math.max(this.hitstop, 0.042);
      this.pushLight(m.x, m.y, 82, '#FFE082', 0.38, 0.22);
    }

    if (status === 'stun' && m.state !== 'stunned') {
      m.state = 'stunned';
      m.stateTimer = 0.85;
      this.spawnText(m.x, m.y - 36, 'CHOÁNG!', '#FFE066');
    } else if (status === 'slow') {
      m.state = 'recover';
      m.stateTimer = 0.7;
      this.spawnText(m.x, m.y - 36, 'TRÓI CHÂN', '#84D98E');
    } else if (status === 'burn') {
      m.burnTimer = this.save.weather === 'rain' ? 2.2 : 4.2;
      m.burnTick = 0.55;
      this.spawnText(m.x, m.y - 36, 'CHÁY!', '#FF8A4C');
    }

    if (lifesteal > 0 && this.castHealUsed < lifesteal) {
      const maxHp = getMaxHp(this.save.level, this.save.cottageLevel, this.getActivePet()?.bonusHp ?? 0);
      const healNow = Math.min(lifesteal, Math.max(0, Math.round(lifesteal * 1.4) - this.castHealUsed));
      if (healNow > 0) {
        this.save.hp = Math.min(maxHp, this.save.hp + healNow);
        this.castHealUsed += healNow;
      }
    }

    sfx.hit(isCrit, this.hitCombo, knockback >= 170);
    this.spawnText(m.x + (Math.random() - 0.5) * 14, m.y - 20, `${dmg}${isCrit ? '!' : ''}`, isCrit ? '#FFD166' : '#FFFFFF', isCrit);
    // Crisp directional impact spark cone aligned to blow angle + crit diamond flash
    const sparkCount = isCrit ? 9 : 5;
    for (let i = 0; i < sparkCount; i += 1) {
      const spread = (Math.random() - 0.5) * (isCrit ? 1.5 : 1.05);
      const sa = hitAngle + spread;
      const spd = (isCrit ? 125 : 85) + Math.random() * (isCrit ? 130 : 80);
      this.spawnParticle(
        m.x,
        m.y,
        Math.cos(sa) * spd,
        Math.sin(sa) * spd,
        isCrit ? (i % 2 === 0 ? '#FFF7D0' : '#FFD166') : '#FFFFFF',
        isCrit ? 5.5 : 4,
        isCrit ? 0.28 : 0.2,
        isCrit && i % 3 === 0 ? 'star' : 'ember',
        { drag: 0.89, glow: isCrit || i === 0 }
      );
    }
    if (isCrit) {
      this.spawnParticle(m.x, m.y, 0, 0, '#FFF8D6', 18, 0.16, 'ring', { drag: 1, glow: true });
    }

    if (m.hp <= 0) {
      this.handleMonsterDefeated(m, seedDropBonus);
    }
  }

  private handleMonsterDefeated(m: ActiveMonster, seedDropBonus = 0) {
    const meta = MONSTER_META[m.species];
    const eveningBoost = this.getEveningGlow() > 0.4 ? 1.5 : 1.0;
    this.save.monstersDefeated += 1;
    this.advanceQuest('defeat_monsters', 1);
    if (m.boss) {
      const isCavern = m.bossId === 'cavern';
      const luckyCard = this.getEquippedPassiveCard('pas_lucky_harvest');
      const luckyMul = luckyCard ? 1 + Math.min(0.4, 0.18 * this.getPassiveScale(luckyCard)) : 1.0;
      if (isCavern) {
        this.save.cavernBossDefeats = (this.save.cavernBossDefeats ?? 0) + 1;
      } else {
        this.save.bossDefeats += 1;
      }
      this.gainXp(Math.round(meta.xp * (isCavern ? 5.2 : 3.8)));
      this.drops.push({
        id: this.entityId++,
        x: m.x,
        y: m.y,
        vx: (Math.random() - 0.5) * 90,
        vy: -55,
        kind: 'gold',
        value: Math.round((isCavern ? 240 : 140) * luckyMul),
        age: 0,
      });
      this.drops.push({
        id: this.entityId++,
        x: m.x,
        y: m.y,
        vx: (Math.random() - 0.5) * 100,
        vy: -60,
        kind: 'dust',
        value: Math.round((isCavern ? 85 : 45) * luckyMul),
        age: 0,
      });
      this.drops.push({
        id: this.entityId++,
        x: m.x,
        y: m.y,
        vx: (Math.random() - 0.5) * 110,
        vy: -70,
        kind: 'card',
        card: generateCard(undefined, Math.random() < (isCavern ? 0.38 : 0.22) ? 'legend' : 'epic'),
        age: 0,
      });
      this.drops.push({
        id: this.entityId++,
        x: m.x,
        y: m.y,
        vx: (Math.random() - 0.5) * 80,
        vy: -50,
        kind: 'heart_orb',
        age: 0,
      });
      if (isCavern) {
        this.cavernBossRespawnTimer = 120;
        this.cavernBossPhase2 = false;
      } else {
        this.bossRespawnTimer = 105;
        this.bossSummonedPhase2 = false;
      }
      this.slowMoTimer = 0.55;
      this.zoomPunch = 0.08;
      this.triggerEnvImpact(m.x, m.y, 130, isCavern ? 'fire' : 'crack', 0);
      this.showToast(
        isCavern
          ? 'Hạ gục Hỏa Giáp Cự Thú! Rớt kho báu & thẻ Huyền Thoại!'
          : 'Hạ gục Cổ Thụ Golem Vương! Rớt thẻ Cực Phẩm/Huyền Thoại!',
        'gold'
      );
      this.triggerShake(9, 0.4);
      sfx.levelUp();
      const bIdx = this.monsters.indexOf(m);
      if (bIdx >= 0) this.monsters.splice(bIdx, 1);
      this.callbacks.onSaveChange({ ...this.save });
      return;
    }
    this.gainXp(Math.round(meta.xp * (m.elite ? 1.6 : 1)));
    const luckyCard = this.getEquippedPassiveCard('pas_lucky_harvest');
    const luckyMul = luckyCard ? 1 + Math.min(0.4, 0.18 * this.getPassiveScale(luckyCard)) : 1.0;

    // Gold drop
    this.drops.push({
      id: this.entityId++,
      x: m.x,
      y: m.y,
      vx: (Math.random() - 0.5) * 80,
      vy: -30 - Math.random() * 40,
      kind: 'gold',
      value: Math.round(meta.gold * eveningBoost * (m.elite ? 1.5 : 1) * luckyMul),
      age: 0,
    });

    // Seed drop
    if (Math.random() < Math.min(0.95, 0.58 * eveningBoost + seedDropBonus / 100)) {
      this.drops.push({
        id: this.entityId++,
        x: m.x,
        y: m.y,
        vx: (Math.random() - 0.5) * 90,
        vy: -40 - Math.random() * 30,
        kind: 'seed',
        cropId: meta.seed,
        age: 0,
      });
    }

    // Crafting dust drop
    if (Math.random() < 0.65) {
      this.drops.push({
        id: this.entityId++,
        x: m.x,
        y: m.y,
        vx: (Math.random() - 0.5) * 90,
        vy: -35 - Math.random() * 30,
        kind: 'dust',
        value: Math.round((6 + Math.random() * 8) * eveningBoost * luckyMul),
        age: 0,
      });
    }

    // Combo Card drop (rebalanced rates)
    if (Math.random() < (m.elite ? 0.36 : 0.15 * eveningBoost)) {
      const card = generateCard();
      this.drops.push({
        id: this.entityId++,
        x: m.x,
        y: m.y,
        vx: (Math.random() - 0.5) * 100,
        vy: -60,
        kind: 'card',
        card,
        age: 0,
      });
    }

    // Small chance to drop Heart Orb or Potion
    if (Math.random() < 0.16) {
      this.drops.push({
        id: this.entityId++,
        x: m.x,
        y: m.y,
        vx: (Math.random() - 0.5) * 80,
        vy: -50,
        kind: Math.random() < 0.65 ? 'heart_orb' : 'potion',
        age: 0,
      });
    }

    for (let i = 0; i < 10; i += 1) {
      this.spawnParticle(m.x, m.y, (Math.random() - 0.5) * 140, (Math.random() - 0.5) * 140, meta.color, 6, 0.42);
    }

    const idx = this.monsters.indexOf(m);
    if (idx >= 0) this.monsters.splice(idx, 1);

    // Schedule respawn
    const slot = SPAWN_POINTS.findIndex((sp) => Math.hypot(sp.x - m.homeX, sp.y - m.homeY) < 40);
    if (slot >= 0) this.spawnCooldowns[slot] = 6.5;

    this.callbacks.onSaveChange({ ...this.save });
  }

  private attemptCapture(m: ActiveMonster) {
    const ratio = m.hp / m.maxHp;
    if (ratio > 0.45) {
      this.spawnText(m.x, m.y - 26, 'Còn khỏe quá!', '#FF9EC6');
      sfx.catchFail();
      return;
    }

    // Card catch bonus
    const unlocked = getUnlockedSlots(this.save.level);
    let bonus = 0;
    const preset = this.save.presets[this.save.activePreset];
    for (let i = 0; i < unlocked; i += 1) {
      const c = this.save.cards.find((entry) => entry.uid === preset[i]);
      if (!c) continue;
      for (const af of c.affixes) {
        if (af.type === 'catch_bonus') bonus += af.value;
      }
    }

    const bowCatchBonus = this.save.weapon === 'bow' ? 10 : 0;
    const luckyCard = this.getEquippedPassiveCard('pas_lucky_harvest');
    const luckyCatchBonus = luckyCard ? Math.min(20, Math.round(9 * this.getPassiveScale(luckyCard))) : 0;
    const chance = Math.min(0.95, (1 - ratio) * 1.1 + (bonus + bowCatchBonus + luckyCatchBonus) / 100);
    if (Math.random() < chance) {
      const meta = MONSTER_META[m.species];
      const pet: CaughtPet = {
        uid: createUid('pet'),
        species: m.species,
        nickname: `${meta.name} #${this.save.pets.length + 1}`,
        level: Math.max(1, this.save.level - 1),
        bond: 25,
        bonusDmg: meta.petBonusDmg + (m.elite ? 4 : 0),
        bonusHp: meta.petBonusHp + (m.elite ? 14 : 0),
      };
      this.save.pets.push(pet);
      this.save.petsCaught += 1;
      const speciesSet = new Set(this.save.caughtSpecies ?? []);
      speciesSet.add(m.species);
      this.save.caughtSpecies = Array.from(speciesSet);
      if (!this.save.activePetUid) this.save.activePetUid = pet.uid;
      this.heroEmote = { glyph: '♥', color: '#FF7AA8', life: 1.6, maxLife: 1.6 };
      this.gainXp(40);
      sfx.catchSuccess();
      this.showToast(`Thu phục thành công ${meta.name}!`, 'gold');
      this.spawnText(m.x, m.y - 34, `BẮT ĐƯỢC ${meta.name.toUpperCase()}!`, '#FF9EC6', true);
      for (let i = 0; i < 14; i += 1) {
        this.spawnParticle(m.x, m.y, (Math.random() - 0.5) * 120, -40 - Math.random() * 80, '#FF7DA8', 7, 0.75, 'heart');
      }

      const idx = this.monsters.indexOf(m);
      if (idx >= 0) this.monsters.splice(idx, 1);
      const slot = SPAWN_POINTS.findIndex((sp) => Math.hypot(sp.x - m.homeX, sp.y - m.homeY) < 40);
      if (slot >= 0) this.spawnCooldowns[slot] = 7.5;
      this.callbacks.onSaveChange({ ...this.save });
    } else {
      m.state = 'stunned';
      m.stateTimer = 0.65;
      sfx.catchFail();
      this.spawnText(m.x, m.y - 28, 'Hụt rồi, đánh yếu thêm!', '#FFB3C6');
    }
  }

  private gainXp(amount: number) {
    this.save.xp += amount;
    let needed = getXpForNextLevel(this.save.level);
    while (this.save.xp >= needed) {
      this.save.xp -= needed;
      const oldSlots = getUnlockedSlots(this.save.level);
      this.save.level += 1;
      const newSlots = getUnlockedSlots(this.save.level);
      const maxHp = getMaxHp(this.save.level, this.save.cottageLevel, this.getActivePet()?.bonusHp ?? 0);
      this.save.hp = maxHp;
      this.heroEmote = { glyph: '★', color: '#FFE066', life: 1.8, maxLife: 1.8 };
      sfx.levelUp();
      if (newSlots > oldSlots) {
        this.showToast(`Lên cấp ${this.save.level}! Mở thêm Ô Combo ${newSlots}/10`, 'gold');
      } else {
        this.showToast(`Lên cấp ${this.save.level}!`, 'gold');
      }
      this.spawnText(this.px, this.py - 36, `LÊN CẤP ${this.save.level}!`, '#FFD166', true);
      needed = getXpForNextLevel(this.save.level);
    }
  }

  private spawnMonsterAtSlot(slotIndex: number) {
    const sp = SPAWN_POINTS[slotIndex];
    const species = sp.species[Math.floor(Math.random() * sp.species.length)];
    const meta = MONSTER_META[species];
    const scale = 1 + (this.save.level - 1) * 0.14 + Math.min(0.45, (this.save.dayCount - 1) * 0.03);
    const elite = Math.random() < 0.16;
    const maxHp = Math.round(meta.hp * scale * (elite ? 1.48 : 1));
    this.monsters.push({
      id: this.entityId++,
      species,
      x: sp.x + (Math.random() - 0.5) * 40,
      y: sp.y + (Math.random() - 0.5) * 40,
      homeX: sp.x,
      homeY: sp.y,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      dmg: Math.round(meta.dmg * scale * (elite ? 1.28 : 1)),
      radius: meta.radius,
      state: 'idle',
      stateTimer: 1 + Math.random() * 1.5,
      hitFlash: 0,
      attackAngle: 0,
      attackRange: species === 'fox' ? 175 : 54,
      bobPhase: Math.random() * Math.PI * 2,
      elite,
    });
  }

  private spawnForestBoss() {
    if (this.monsters.some((m) => m.boss && m.bossId !== 'cavern')) return;
    const meta = MONSTER_META.golem;
    const scale = 1 + (this.save.level - 1) * 0.15 + Math.min(0.5, (this.save.dayCount - 1) * 0.035);
    const maxHp = Math.round(meta.hp * scale * 4.2);
    this.bossSummonedPhase2 = false;
    this.monsters.push({
      id: this.entityId++,
      species: 'golem',
      x: 1320,
      y: 440,
      homeX: 1320,
      homeY: 440,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      dmg: Math.round(meta.dmg * scale * 1.45),
      radius: meta.radius + 10,
      state: 'idle',
      stateTimer: 1.5,
      hitFlash: 0,
      attackAngle: 0,
      attackRange: 66,
      bobPhase: 0,
      elite: true,
      boss: true,
      bossId: 'forest',
    });
  }

  private spawnCavernBoss() {
    if (this.monsters.some((m) => m.boss && m.bossId === 'cavern')) return;
    const meta = MONSTER_META.golem;
    const scale = 1 + (this.save.level - 1) * 0.17 + Math.min(0.55, (this.save.dayCount - 1) * 0.04);
    const maxHp = Math.round(meta.hp * scale * 5.8);
    this.cavernBossPhase2 = false;
    this.monsters.push({
      id: this.entityId++,
      species: 'golem',
      x: 1910,
      y: 470,
      homeX: 1910,
      homeY: 470,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      dmg: Math.round(meta.dmg * scale * 1.78),
      radius: meta.radius + 13,
      state: 'idle',
      stateTimer: 1.5,
      hitFlash: 0,
      attackAngle: 0,
      attackRange: 195,
      bobPhase: 0,
      elite: true,
      boss: true,
      bossId: 'cavern',
    });
  }

  private triggerShake(power: number, time: number) {
    this.shakePower = Math.max(this.shakePower, power);
    this.shakeTime = Math.max(this.shakeTime, time);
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
    this.dynamicLights.push({ x, y, radius, color, intensity, life, maxLife: life });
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
    // 0 during bright day, rises smoothly to 0.72 during cozy golden-blue twilight
    const t = this.save.timeOfDay;
    if (t < 0.62) return 0;
    if (t < 0.85) return (t - 0.62) / 0.23;
    return Math.max(0, 1 - (t - 0.85) / 0.15);
  }

  private resolveWorldCollisions(x: number, y: number, radius: number, _isMonster: boolean): { x: number; y: number } {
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

    // Circle colliders: fountain, well, tree trunks
    pushCircle(372, 366, 36);
    pushCircle(558, 752, 24);
    for (const t of TREES) {
      pushCircle(t.x, t.y + 4, 13);
    }
    for (const c of CAVERN_CRYSTALS) {
      pushCircle(c.x, c.y + 4, 14);
    }
    // Cavern archway pillars (open passage between y=318 and y=418)
    pushRect(1542, 232, 1574, 314);
    pushRect(1542, 420, 1574, 510);

    // Building AABBs (cottage scales with level, stalls, greenhouse)
    const cottageScale = 1 + (this.save.cottageLevel - 1) * 0.065;
    const cottageHalfW = 142 * cottageScale * 0.39;
    pushRect(136 - cottageHalfW, 674, 136 + cottageHalfW, 716);
    pushRect(198, 182, 298, 214);
    pushRect(442, 180, 542, 212);
    pushRect(514, 608, 630, 666);
    pushRect(184, 302, 224, 322);

    // Timber rail fences (matching visible segments with wide gates)
    pushRect(148, 188, 224, 200);
    pushRect(514, 188, 594, 200);
    pushRect(238, 570, 336, 582);
    pushRect(408, 570, 520, 582);
    pushRect(238, 792, 520, 804);
    pushRect(232, 576, 244, 798);
    pushRect(650, 152, 662, 294);
    pushRect(650, 412, 662, 876);

    // Pond ellipse collider (allow smooth walking right across the wooden footbridge!)
    const onBridge = rx >= 780 && rx <= 840 && ry >= 492 && ry <= 546;
    if (!onBridge) {
      const pondX = 810;
      const pondY = 560;
      const erx = 78 + radius;
      const ery = 48 + radius;
      const nx = (rx - pondX) / erx;
      const ny = (ry - pondY) / ery;
      const n2 = nx * nx + ny * ny;
      if (n2 < 1) {
        if (n2 < 0.0001) {
          ry = pondY - ery;
        } else {
          const inv = 1 / Math.sqrt(n2);
          rx = pondX + nx * inv * erx;
          ry = pondY + ny * inv * ery;
        }
      }
    }

    return { x: rx, y: ry };
  }

  private damagePlayer(rawDmg: number, attacker: ActiveMonster | null, fromAngle: number) {
    if (this.invulnTimer > 0) return;

    const activePet = this.getActivePet();
    const sheepDef = activePet?.species === 'sheep' ? 0.82 : 1.0;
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
        this.parryBuffTimer = 3.2;
        this.invulnTimer = 0.35;
        const stamGain = 28 + (ironCard ? Math.round(12 * ironScale) : 0);
        this.stamina = Math.min(getMaxStamina(this.save.level), this.stamina + stamGain);
        sfx.perfectBlock();
        this.hitstop = 0.068;
        this.zoomPunch = Math.max(this.zoomPunch, 0.055);
        this.triggerShake(5.5, 0.16);
        this.triggerEnvImpact(this.px, this.py, 76, 'wind', fromAngle + Math.PI);
        this.spawnText(this.px, this.py - 32, 'ĐỠ CHUẨN! +50% ĐÒN KẾ', '#FFE066', true);
        this.slashes.push({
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

      // Chill normal block: 72% reduced damage (78% with Sword)!
      const blockFactor = this.save.weapon === 'sword' ? 0.22 : 0.28;
      const reduced = Math.max(1, Math.round(rawDmg * blockFactor * sheepDef * ironDef));
      this.save.hp = Math.max(1, this.save.hp - reduced);
      this.stamina = Math.max(0, this.stamina - 10);
      this.invulnTimer = 0.22;
      sfx.block();
      this.spawnText(this.px, this.py - 22, `ĐỠ -${reduced}`, '#A6CEF7');
      return;
    }

    const dmg = Math.max(1, Math.round(rawDmg * sheepDef * ironDef));
    this.save.hp -= dmg;
    this.hitFlash = 0.18;
    this.hurtFlash = 1.0;
    this.invulnTimer = 0.55;
    this.triggerShake(4.5, 0.14);
    sfx.hit(false);
    this.spawnText(this.px, this.py - 22, `-${dmg}`, '#FF7D7D', true);

    if (this.save.hp <= 0) {
      // Cozy town knockout wake-up with gentle dark-to-warm fade
      const maxHp = getMaxHp(this.save.level, this.save.cottageLevel, activePet?.bonusHp ?? 0);
      this.save.hp = maxHp;
      this.knockoutFade = 1.0;
      this.px = 372;
      this.py = 368;
      this.petX = 338;
      this.petY = 392;
      this.blocking = false;
      this.mouseDownLeft = false;
      this.mouseDownRight = false;
      this.invulnTimer = 1.6;
      this.heroEmote = { glyph: 'Zzz', color: '#D8E6FF', life: 1.8, maxLife: 1.8 };
      this.snapCamera();
      this.callbacks.onSaveChange({ ...this.save });
      this.showToast('Ngất nhẹ trong rừng — tỉnh dậy trước thị trấn và hồi đầy máu!', 'warn');
    }
  }

  private update(dt: number) {
    this.elapsed += dt;
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast = null;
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

    // Gentle day/evening cycle (~180s full cycle)
    this.save.timeOfDay += dt / 180;
    if (this.save.timeOfDay >= 1) {
      this.advanceToNextDay(false);
    }

    // Rain automatically keeps all crops happily watered!
    if (this.save.weather === 'rain') {
      const unlockedPlots = COTTAGE_UPGRADES[this.save.cottageLevel - 1]?.plots ?? 6;
      for (let i = 0; i < unlockedPlots; i += 1) {
        if (this.save.plots[i].cropId) this.save.plots[i].watered = true;
      }
    }

    // Fishing bobber state & gentle auto-cancel if walking away from the pond bridge
    if (this.fishingState !== 'idle') {
      if (!this.isNearPondBridge()) {
        this.fishingState = 'idle';
      } else {
        this.fishingTimer -= dt;
        if (this.fishingState === 'waiting' && this.fishingTimer <= 0) {
          this.fishingState = 'bite';
          this.fishingTimer = 2.5;
          this.heroEmote = { glyph: '!', color: '#FFE066', life: 2.2, maxLife: 2.2 };
          sfx.fishBite();
        } else if (this.fishingState === 'bite' && this.fishingTimer <= 0) {
          this.fishingState = 'idle';
          this.showToast('Cá bơi mất rồi! Bấm E thả câu lại nhé.', 'warn');
        }
      }
    }

    // Sleep dawn fade, knockout fade & hero emote decay
    if (this.sleepFade > 0) this.sleepFade = Math.max(0, this.sleepFade - dt * 1.15);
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
    if (this.dashTimer > 0 && Math.random() < dt * 28) {
      this.dashGhosts.push({
        x: this.px,
        y: this.py,
        facingLeft: Math.cos(this.pFacing) < -0.15,
        key: 'heroAttack',
        life: 0.22,
        maxLife: 0.22,
      });
    }

    // Forest mini-boss & Cavern boss respawn timers
    if (this.bossRespawnTimer > 0) {
      this.bossRespawnTimer -= dt;
      if (this.bossRespawnTimer <= 0) {
        this.spawnForestBoss();
        this.showToast('Cổ Thụ Golem Vương đã xuất hiện ở sâu Rừng Săn!', 'warn');
        sfx.bossAlert();
      }
    }
    if (this.cavernBossRespawnTimer > 0) {
      this.cavernBossRespawnTimer -= dt;
      if (this.cavernBossRespawnTimer <= 0) {
        this.spawnCavernBoss();
        this.showToast('Hỏa Giáp Cự Thú đã thức tỉnh trong Hang Đá Lửa!', 'warn');
        sfx.bossAlert();
      }
    }

    // Timers
    if (this.attackCooldown > 0) this.attackCooldown -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.orbCooldown > 0) this.orbCooldown -= dt;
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

    // Delayed aimed heavy slams (crisp anticipation windup -> massive impact!)
    if (this.pendingSlams.length > 0) {
      const remaining: typeof this.pendingSlams = [];
      for (const ps of this.pendingSlams) {
        ps.delay -= dt;
        if (ps.delay <= 0) {
          this.slashes.push({
            id: this.entityId++,
            x: ps.x,
            y: ps.y,
            angle: 0,
            radius: ps.radius,
            spread: Math.PI * 2,
            color: ps.color,
            kind: ps.isFire ? 'nova' : 'meteor',
            life: ps.isFire ? 0.44 + ps.tierRank * 0.03 : 0.48 + ps.tierRank * 0.03,
            maxLife: ps.isFire ? 0.44 + ps.tierRank * 0.03 : 0.48 + ps.tierRank * 0.03,
            seed: Math.random() * 100,
            tierRank: ps.tierRank,
          });
          this.spawnElementalCastBurst(ps.x, ps.y, ps.angle, ps.element, ps.color, ps.tierRank + 0.4);
          this.pushLight(ps.x, ps.y, ps.radius * 1.45, ps.isFire ? '#FF9442' : '#FFE082', 0.46 + ps.tierRank * 0.08, 0.42);
          this.triggerShake(5.5 + ps.tierRank * 1.1, 0.2);
          this.zoomPunch = Math.max(this.zoomPunch, 0.048 + ps.tierRank * 0.008);
          this.hitstop = Math.max(this.hitstop, 0.048 + ps.tierRank * 0.006);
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
            ps.element
          );
          this.triggerEnvImpact(ps.x, ps.y, ps.radius, ps.isFire ? 'fire' : 'crack', ps.angle, ps.tierRank, ps.element);
        } else {
          remaining.push(ps);
        }
      }
      this.pendingSlams = remaining;
    }

    // Stamina regen (slower while blocking; boosted by Hào Quang Suối Ngọc card)
    const maxStam = getMaxStamina(this.save.level);
    const activeAuraCard = this.getEquippedAuraCard();
    const activeAura = activeAuraCard && isPassiveCardAction(activeAuraCard.actionId) ? activeAuraCard.actionId : null;
    const auraScale = this.getPassiveScale(activeAuraCard);
    const regen = (this.blocking ? 9 : 30) * (activeAura === 'aura_spring' ? 1 + Math.min(0.35, 0.16 * auraScale) : 1.0);
    this.stamina = Math.min(maxStam, this.stamina + regen * dt);

    // Periodic Aura skill pulses (Ember burn ring / Spring heal pulse scaled by card tier/level)
    if (activeAura === 'aura_ember' || activeAura === 'aura_spring') {
      this.auraTickTimer += dt;
      if (activeAura === 'aura_ember' && this.auraTickTimer >= 1.2) {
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
        const maxHp = getMaxHp(this.save.level, this.save.cottageLevel, this.getActivePet()?.bonusHp ?? 0);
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
      if (ba.type === 'dash' && this.dashCooldown <= 0 && this.dashTimer <= 0) {
        this.bufferedAction = null;
        this.triggerDash();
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
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.px += this.dashDx * 440 * dt;
      this.py += this.dashDy * 440 * dt;
      this.pMoveAmp = Math.max(0, this.pMoveAmp - dt * 5);
    } else {
      const move = this.getMoveVector();
      const baseSpeed = this.save.weapon === 'bow' ? 231 : 210;
      const windSpeedMul = activeAura === 'aura_wind' ? 1 + Math.min(0.24, 0.12 * auraScale) : 1.0;
      const speed = (this.blocking ? 105 : baseSpeed) * windSpeedMul;
      this.px += move.x * speed * dt;
      this.py += move.y * speed * dt;
      if (move.x !== 0 || move.y !== 0) {
        this.heroIdleTime = 0;
        const prevBobSign = this.lastBobSign;
        this.pBob += dt * 12;
        const curBobSign = Math.sin(this.pBob) >= 0 ? 1 : -1;
        this.lastBobSign = curBobSign;
        this.pMoveAmp = Math.min(1, this.pMoveAmp + dt * 9);
        // Tactile surface-aware footsteps synced to stride peaks
        if (curBobSign !== prevBobSign && this.pMoveAmp > 0.4) {
          const onBridge = this.px >= 780 && this.px <= 840 && this.py >= 492 && this.py <= 546;
          const onPlaza = this.px >= 150 && this.px <= 590 && this.py >= 200 && this.py <= 480;
          sfx.footstep(onBridge ? 'wood' : onPlaza ? 'cobble' : 'grass');
        }
        // Subtle sunlit footstep dust puffs while walking briskly
        if (this.pMoveAmp > 0.65 && Math.random() < dt * 7.5) {
          this.spawnParticle(
            this.px + (Math.random() - 0.5) * 10,
            this.py + 12,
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

    // Resolve smooth solid collisions & clamp player within world bounds
    const pCol = this.resolveWorldCollisions(this.px, this.py, 15, false);
    this.px = Math.max(46, Math.min(WORLD_WIDTH - 46, pCol.x));
    this.py = Math.max(76, Math.min(WORLD_HEIGHT - 44, pCol.y));

    // Update ambient nature beds (morning birds, evening crickets, pond water closeness)
    const nearPond = Math.hypot(this.px - 810, this.py - 560) < 250 || Math.hypot(this.px - 372, this.py - 368) < 160;
    sfx.updateAmbience(this.getEveningGlow(), nearPond);

    // Update living world details: butterflies, startled birds, reactive bushes/flowers, NPC chatter
    this.updateLivingWorld(dt);

    // Update facing toward mouse in zoomed world space
    if (this.mouseX > 0 || this.mouseY > 0) {
      const { x: wx, y: wy } = this.screenToWorld(this.mouseX, this.mouseY);
      this.pFacing = Math.atan2(wy - this.py, wx - this.px);
    }

    // Update crops growth
    const unlockedPlots = COTTAGE_UPGRADES[this.save.cottageLevel - 1]?.plots ?? 6;
    for (let i = 0; i < unlockedPlots; i += 1) {
      const plot = this.save.plots[i];
      if (plot.cropId && plot.progress < 1) {
        const crop = CROP_META[plot.cropId];
        const mult = plot.watered ? 1 : 0.35;
        plot.progress = Math.min(1, plot.progress + (dt / crop.growSeconds) * mult);
      }
    }

    // Update active Pet AI
    this.updatePet(dt);

    // Update Monsters & Respawns
    for (let i = 0; i < this.spawnCooldowns.length; i += 1) {
      if (this.spawnCooldowns[i] > 0) {
        this.spawnCooldowns[i] -= dt;
        if (this.spawnCooldowns[i] <= 0) {
          this.spawnMonsterAtSlot(i);
        }
      }
    }
    this.updateMonsters(dt);

    // Update Projectiles
    this.updateProjectiles(dt);

    // Update Drops
    this.updateDrops(dt);

    // Update VFX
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
      const d = p.drag ?? 0.94;
      p.vx *= d;
      p.vy *= d;
      if (p.vrot) p.rot = (p.rot ?? 0) + p.vrot * dt;
      return p.life > 0;
    });
    this.texts = this.texts.filter((t) => {
      t.life -= dt;
      t.y += t.vy * dt;
      t.vy *= 0.95;
      return t.life > 0;
    });

    // Smooth Stardew / Dimraeth-style follow camera with gentle zoom & subtle cursor look-ahead
    this.camZoom += (this.targetZoom - this.camZoom) * Math.min(1, dt * 10);
    const viewW = this.canvas.width / this.camZoom;
    const viewH = this.canvas.height / this.camZoom;
    const lookX = this.mouseX > 0 ? ((this.mouseX / Math.max(1, this.canvas.width)) - 0.5) * 44 : 0;
    const lookY = this.mouseY > 0 ? ((this.mouseY / Math.max(1, this.canvas.height)) - 0.5) * 28 : 0;
    const desiredX = this.px + lookX - viewW / 2;
    const desiredY = this.py + lookY - viewH / 2;
    const maxCamX = Math.max(0, WORLD_WIDTH - viewW);
    const maxCamY = Math.max(0, WORLD_HEIGHT - viewH);
    const targetCamX = maxCamX > 0 ? Math.max(0, Math.min(maxCamX, desiredX)) : (WORLD_WIDTH - viewW) / 2;
    const targetCamY = maxCamY > 0 ? Math.max(0, Math.min(maxCamY, desiredY)) : (WORLD_HEIGHT - viewH) / 2;
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 9);
    this.camY += (targetCamY - this.camY) * Math.min(1, dt * 9);

    // Periodic save + HUD snapshot push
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

    const cuddleOffset = this.heroIdleTime > 2.2 ? 28 : 42;
    const targetX = this.px - Math.cos(this.pFacing) * cuddleOffset;
    const targetY = this.py - Math.sin(this.pFacing) * (cuddleOffset * 0.72) + 12;
    const d = Math.hypot(targetX - this.petX, targetY - this.petY);
    if (d > 10) {
      const speed = d > 180 ? 290 : 175;
      const nx = this.petX + ((targetX - this.petX) / d) * speed * dt;
      const ny = this.petY + ((targetY - this.petY) / d) * speed * dt;
      const resolved = this.resolveWorldCollisions(nx, ny, 13, true);
      this.petX = resolved.x;
      this.petY = resolved.y;
      this.petBob += dt * 9;
    }

    this.petActionTimer -= dt;
    if (this.petActionTimer > 0) return;

    if (pet.species === 'slime') {
      // Auto-water nearby dry plots or gently heal player in combat
      let acted = false;
      const unlockedPlots = COTTAGE_UPGRADES[this.save.cottageLevel - 1]?.plots ?? 6;
      for (let i = 0; i < unlockedPlots; i += 1) {
        const plot = this.save.plots[i];
        const pos = getFarmPlotPosition(i);
        if (plot.cropId && !plot.watered && Math.hypot(pos.x - this.petX, pos.y - this.petY) < 190) {
          plot.watered = true;
          this.spawnText(pos.x, pos.y - 16, 'Pet tưới!', '#7EC4FF');
          acted = true;
          break;
        }
      }
      if (!acted) {
        const maxHp = getMaxHp(this.save.level, this.save.cottageLevel, pet.bonusHp);
        if (this.save.hp < maxHp * 0.85) {
          const heal = 6 + pet.level * 2;
          this.save.hp = Math.min(maxHp, this.save.hp + heal);
          this.spawnText(this.px, this.py - 20, `+${heal} HP`, '#9BF0BA');
        }
      }
      this.petActionTimer = 4.2;
    } else if (pet.species === 'mushroom') {
      // Pull nearby drops directly to player!
      for (const drop of this.drops) {
        if (Math.hypot(drop.x - this.px, drop.y - this.py) < 210) {
          drop.x = this.px;
          drop.y = this.py;
          drop.age = Math.max(drop.age, 0.25);
        }
      }
      this.petActionTimer = 1.6;
    } else if (pet.species === 'fox' || pet.species === 'golem') {
      const target = this.monsters.find((m) => Math.hypot(m.x - this.px, m.y - this.py) < 220);
      if (target) {
        const a = Math.atan2(target.y - this.petY, target.x - this.petX);
        if (pet.species === 'fox') {
          this.projectiles.push({
            id: this.entityId++,
            fromPlayer: true,
            x: this.petX,
            y: this.petY,
            vx: Math.cos(a) * 320,
            vy: Math.sin(a) * 320,
            dmg: 10 + pet.level * 4 + pet.bonusDmg * 0.6,
            radius: 8,
            color: '#FF9248',
            kind: 'fire',
            life: 0.75,
            maxLife: 0.75,
            hitIds: new Set(),
            pierce: false,
            critBonus: 10,
          });
        } else {
          this.slashes.push({
            id: this.entityId++,
            x: target.x,
            y: target.y,
            angle: 0,
            radius: 36,
            spread: Math.PI * 2,
            color: '#9AE17B',
            kind: 'ring',
            life: 0.28,
            maxLife: 0.28,
          });
          this.applyHitToMonster(target, 12 + pet.level * 3, 10, 0, 0, a, 70, 'stun');
        }
        this.petActionTimer = 2.4;
      } else {
        this.petActionTimer = 0.6;
      }
    } else {
      this.petActionTimer = 3.0;
    }
  }

  private updateMonsters(dt: number) {
    for (const m of this.monsters) {
      m.bobPhase += dt * 4.5;
      if (m.hitFlash > 0) m.hitFlash -= dt;
      if (m.wallSlamCd && m.wallSlamCd > 0) m.wallSlamCd -= dt;
      if (m.bowlingCd && m.bowlingCd > 0) m.bowlingCd -= dt;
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
      m.vx *= 0.86;
      m.vy *= 0.86;

      // Resolve obstacle collision & keep monsters inside their home hunting ground
      const mc1 = this.resolveWorldCollisions(preX, preY, Math.max(12, m.radius * 0.72), true);
      const isCavernMon = m.homeX >= 1560 || m.bossId === 'cavern';
      const minX = isCavernMon ? 1585 : 675;
      const maxX = isCavernMon ? WORLD_WIDTH - 48 : 1518;
      const clampedX = Math.max(minX, Math.min(maxX, mc1.x));
      const clampedY = Math.max(85, Math.min(WORLD_HEIGHT - 48, mc1.y));
      const pushDist = Math.hypot(clampedX - preX, clampedY - preY);
      m.x = clampedX;
      m.y = clampedY;

      // Wall Slam! Heavy knockback into trees, fences, rocks or world walls deals +20% impact damage + stun!
      if (speedBefore > 115 && pushDist > 1.8 && (!m.wallSlamCd || m.wallSlamCd <= 0) && !m.boss) {
        m.wallSlamCd = 0.65;
        const slamDmg = Math.max(6, Math.round(m.maxHp * 0.08 + this.save.level * 2));
        m.hp -= slamDmg;
        m.vx *= -0.25;
        m.vy *= -0.25;
        m.state = 'stunned';
        m.stateTimer = Math.max(m.stateTimer, 0.42);
        sfx.wallSlam();
        this.triggerShake(4.2, 0.14);
        this.spawnText(m.x, m.y - 38, `VA ĐẬP! -${slamDmg}`, '#FFD166', true);
        this.triggerEnvImpact(m.x, m.y, 44, 'crack', Math.atan2(m.vy, m.vx));
        if (m.hp <= 0) {
          this.handleMonsterDefeated(m, 0);
          continue;
        }
      }

      // Monster Bowling! Knocked-back monster slamming into another monster transfers momentum + splash dmg!
      if (speedBefore > 125 && (!m.bowlingCd || m.bowlingCd <= 0)) {
        for (const other of [...this.monsters]) {
          if (other.id === m.id || (other.bowlingCd && other.bowlingCd > 0)) continue;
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
      const playerInForest = this.px >= 630;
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

      // Boss Phase 2 shockwave + summon minions below 50% HP (distinct Forest & Cavern bosses!)
      const isCavernBoss = Boolean(m.boss && m.bossId === 'cavern');
      const bossInP2 = isCavernBoss ? this.cavernBossPhase2 : this.bossSummonedPhase2;
      if (m.boss && !bossInP2 && m.hp / m.maxHp <= 0.5) {
        if (isCavernBoss) this.cavernBossPhase2 = true;
        else this.bossSummonedPhase2 = true;
        sfx.bossAlert();
        this.triggerShake(7.5, 0.34);
        this.showToast(
          isCavernBoss
            ? 'Hỏa Giáp Cự Thú bộc phát dung nham! Né vòng lửa!'
            : 'Cổ Thụ Golem Vương nổi giận! Né sóng chấn động!',
          'warn'
        );
        this.slashes.push({
          id: this.entityId++,
          x: m.x,
          y: m.y,
          angle: 0,
          radius: isCavernBoss ? 156 : 138,
          spread: Math.PI * 2,
          color: isCavernBoss ? '#FF4769' : '#FF7D4D',
          kind: isCavernBoss ? 'nova' : 'ring',
          life: 0.48,
          maxLife: 0.48,
        });
        if (Math.hypot(this.px - m.x, this.py - m.y) < (isCavernBoss ? 156 : 138)) {
          this.damagePlayer(Math.round(m.dmg * 1.15), m, Math.atan2(this.py - m.y, this.px - m.x));
        }
        const scale = 1 + (this.save.level - 1) * 0.14;
        for (let k = 0; k < 2; k += 1) {
          const spSpecies: MonsterSpecies = isCavernBoss ? 'fox' : k === 0 ? 'slime' : 'mushroom';
          const spMeta = MONSTER_META[spSpecies];
          this.monsters.push({
            id: this.entityId++,
            species: spSpecies,
            x: Math.min(WORLD_WIDTH - 60, m.x + (k === 0 ? -75 : 75)),
            y: Math.min(WORLD_HEIGHT - 60, m.y + 45),
            homeX: isCavernBoss ? 1910 : m.x,
            homeY: m.y,
            vx: 0,
            vy: 0,
            hp: Math.round(spMeta.hp * scale * (isCavernBoss ? 0.85 : 0.7)),
            maxHp: Math.round(spMeta.hp * scale * (isCavernBoss ? 0.85 : 0.7)),
            dmg: Math.round(spMeta.dmg * scale * 0.9),
            radius: spMeta.radius,
            state: 'chase',
            stateTimer: 0.6,
            hitFlash: 0,
            attackAngle: 0,
            attackRange: spSpecies === 'fox' ? 175 : 52,
            bobPhase: Math.random() * Math.PI * 2,
            elite: false,
          });
        }
      }

      if (m.state === 'windup') {
        m.stateTimer -= dt;
        if (m.stateTimer <= 0) {
          m.state = 'attack';
          m.stateTimer = 0.24;
          if (isCavernBoss) {
            // Cavern Boss: 5-orb ruby crystal fan volley (+ magma ring stomp in Phase 2!)
            const volleyCount = this.cavernBossPhase2 ? 7 : 5;
            const spread = this.cavernBossPhase2 ? 1.5 : 1.15;
            for (let v = 0; v < volleyCount; v += 1) {
              const offset = volleyCount > 1 ? (v / (volleyCount - 1) - 0.5) * spread : 0;
              const va = m.attackAngle + offset;
              this.projectiles.push({
                id: this.entityId++,
                fromPlayer: false,
                x: m.x,
                y: m.y,
                vx: Math.cos(va) * 255,
                vy: Math.sin(va) * 255,
                dmg: Math.round(m.dmg * 0.85),
                radius: 9,
                color: v % 2 === 0 ? '#FF4769' : '#FF9442',
                kind: 'enemy_shot',
                life: 1.35,
                maxLife: 1.35,
                hitIds: new Set(),
                pierce: false,
              });
            }
            if (this.cavernBossPhase2) {
              this.slashes.push({
                id: this.entityId++,
                x: m.x,
                y: m.y,
                angle: 0,
                radius: 108,
                spread: Math.PI * 2,
                color: '#FF5C40',
                kind: 'nova',
                life: 0.38,
                maxLife: 0.38,
              });
              this.triggerEnvImpact(m.x, m.y, 118, 'fire', 0);
              if (Math.hypot(this.px - m.x, this.py - m.y) < 108) {
                this.damagePlayer(m.dmg, m, Math.atan2(this.py - m.y, this.px - m.x));
              }
            }
            this.triggerShake(5.5, 0.22);
          } else if (m.boss && this.bossSummonedPhase2) {
            // Phase 2 shockwave stomp!
            this.slashes.push({
              id: this.entityId++,
              x: m.x,
              y: m.y,
              angle: 0,
              radius: 92,
              spread: Math.PI * 2,
              color: '#FF7D4D',
              kind: 'ring',
              life: 0.34,
              maxLife: 0.34,
            });
            this.triggerShake(5.5, 0.22);
            this.triggerEnvImpact(m.x, m.y, 108, 'crack', 0);
            if (Math.hypot(this.px - m.x, this.py - m.y) < 92) {
              this.damagePlayer(m.dmg, m, Math.atan2(this.py - m.y, this.px - m.x));
            }
          } else if (m.species === 'fox') {
            this.projectiles.push({
              id: this.entityId++,
              fromPlayer: false,
              x: m.x,
              y: m.y,
              vx: Math.cos(m.attackAngle) * 240,
              vy: Math.sin(m.attackAngle) * 240,
              dmg: m.dmg,
              radius: 8,
              color: '#FF6B4A',
              kind: 'enemy_shot',
              life: 1.1,
              maxLife: 1.1,
              hitIds: new Set(),
              pierce: false,
            });
          } else {
            // Match melee hit check to the red telegraph danger circle in front of the monster
            const hitX = m.x + Math.cos(m.attackAngle) * 24;
            const hitY = m.y + Math.sin(m.attackAngle) * 24;
            m.vx += Math.cos(m.attackAngle) * 210;
            m.vy += Math.sin(m.attackAngle) * 210;
            if (Math.hypot(this.px - hitX, this.py - hitY) < 46) {
              this.damagePlayer(m.dmg, m, m.attackAngle);
            }
          }
        }
        continue;
      }

      if (m.state === 'attack') {
        m.stateTimer -= dt;
        if (m.stateTimer <= 0) {
          m.state = 'recover';
          m.stateTimer = 0.55;
        }
        continue;
      }

      if (playerInForest && distToPlayer < 260) {
        m.state = 'chase';
        const angle = Math.atan2(this.py - m.y, this.px - m.x);
        if (distToPlayer <= m.attackRange) {
          m.state = 'windup';
          m.stateTimer = m.species === 'golem' ? 0.72 : 0.58;
          m.attackAngle = angle;
        } else {
          m.x += Math.cos(angle) * meta.speed * dt;
          m.y += Math.sin(angle) * meta.speed * dt;
          if (Math.random() < dt * 4) {
            this.spawnParticle(m.x + (Math.random() - 0.5) * 10, m.y + 11, (Math.random() - 0.5) * 14, -8, '#E6D6B0', 2.5, 0.24);
          }
        }
      } else {
        m.state = 'idle';
        // Gentle wandering near home
        const dh = Math.hypot(m.homeX - m.x, m.homeY - m.y);
        if (dh > 55) {
          const a = Math.atan2(m.homeY - m.y, m.homeX - m.x);
          m.x += Math.cos(a) * meta.speed * 0.45 * dt;
          m.y += Math.sin(a) * meta.speed * 0.45 * dt;
        }
      }
      const mc2 = this.resolveWorldCollisions(m.x, m.y, Math.max(12, m.radius * 0.72), true);
      const isCavMon2 = m.homeX >= 1560 || m.bossId === 'cavern';
      const minX2 = isCavMon2 ? 1585 : 675;
      const maxX2 = isCavMon2 ? WORLD_WIDTH - 48 : 1518;
      m.x = Math.max(minX2, Math.min(maxX2, mc2.x));
      m.y = Math.max(85, Math.min(WORLD_HEIGHT - 48, mc2.y));
    }
  }

  private updateProjectiles(dt: number) {
    this.projectiles = this.projectiles.filter((p) => {
      p.life -= dt;
      if (p.life <= 0) return false;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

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
            if (p.kind === 'capture_orb') {
              this.attemptCapture(m);
              return false;
            }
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
          this.damagePlayer(p.dmg, null, Math.atan2(p.vy, p.vx));
          if (p.kind === 'enemy_shot') {
            this.triggerEnvImpact(p.x, p.y, 40, 'fire', Math.atan2(p.vy, p.vx));
          }
          return false;
        }
      }
      return true;
    });
  }

  private updateDrops(dt: number) {
    this.drops = this.drops.filter((d) => {
      d.age += dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vx *= 0.88;
      d.vy *= 0.88;

      const dist = Math.hypot(this.px - d.x, this.py - d.y);
      const windCard = this.getEquippedAuraCard();
      const windScale = windCard?.actionId === 'aura_wind' ? this.getPassiveScale(windCard) : 0;
      const magnetRange = windScale > 0 ? Math.round(88 + Math.min(115, 72 * windScale)) : 88;
      const magnetSpeed = windScale > 0 ? Math.round(280 + Math.min(130, 82 * windScale)) : 280;
      if (dist < magnetRange && d.age > 0.25) {
        d.x += ((this.px - d.x) / Math.max(1, dist)) * magnetSpeed * dt;
        d.y += ((this.py - d.y) / Math.max(1, dist)) * magnetSpeed * dt;
      }
      if (dist < 28 && d.age > 0.2) {
        sfx.pickup();
        if (d.kind === 'gold') {
          this.save.gold += d.value ?? 10;
          this.spawnText(this.px, this.py - 18, `+${d.value} vàng`, '#FFD166');
        } else if (d.kind === 'dust') {
          this.save.dust += d.value ?? 5;
          this.spawnText(this.px, this.py - 18, `+${d.value} bụi`, '#D39BFF');
        } else if (d.kind === 'seed' && d.cropId) {
          this.save.seeds[d.cropId] = (this.save.seeds[d.cropId] ?? 0) + 1;
          this.spawnText(this.px, this.py - 18, `+1 Hạt ${CROP_META[d.cropId].name}`, '#9BF0BA');
        } else if (d.kind === 'card' && d.card) {
          this.save.cards.push(d.card);
          this.showToast(`Rớt thẻ ${CARD_ACTIONS[d.card.actionId].name} (${d.card.tier.toUpperCase()})!`, 'gold');
          this.spawnText(this.px, this.py - 28, `+THẺ ${CARD_ACTIONS[d.card.actionId].name}`, '#FFE066', true);
        } else if (d.kind === 'heart_orb') {
          this.save.heartOrbs += 1;
          this.spawnText(this.px, this.py - 18, '+1 Tinh Thể Tim', '#FF9EC6');
        } else if (d.kind === 'potion') {
          this.save.potions += 1;
          this.spawnText(this.px, this.py - 18, '+1 Thuốc HP', '#84D98E');
        }
        this.callbacks.onSaveChange({ ...this.save });
        return false;
      }
      return d.age < 45;
    });
  }

  private pushHud() {
    const activePet = this.getActivePet();
    const maxHp = getMaxHp(this.save.level, this.save.cottageLevel, activePet?.bonusHp ?? 0);
    const unlocked = getUnlockedSlots(this.save.level);
    const nearbyCatchable = this.monsters.some(
      (m) => m.hp / m.maxHp <= 0.42 && Math.hypot(m.x - this.px, m.y - this.py) < 260
    );

    // Check interact hint
    let hint: string | null = null;
    for (const npc of TOWN_NPCS) {
      if (Math.hypot(npc.x - this.px, npc.y - this.py) < 76) {
        hint = `E · ${npc.name} (${npc.role})`;
        break;
      }
    }
    if (!hint) {
      const unlockedPlots = COTTAGE_UPGRADES[this.save.cottageLevel - 1]?.plots ?? 6;
      for (let i = 0; i < unlockedPlots; i += 1) {
        const pos = getFarmPlotPosition(i);
        if (Math.hypot(pos.x - this.px, pos.y - this.py) < 58) {
          const plot = this.save.plots[i];
          if (!plot.cropId) hint = 'E · Gieo hạt giống';
          else if (plot.progress >= 1) hint = `E · Thu hoạch ${CROP_META[plot.cropId].name}`;
          else hint = `E · Tưới nước (${Math.round(plot.progress * 100)}%)`;
          break;
        }
      }
    }
    if (!hint && this.isNearPondBridge()) {
      hint =
        this.fishingState === 'bite'
          ? 'E · KÉO CẦN NGAY!!'
          : this.fishingState === 'waiting'
          ? 'Đang chờ cá cắn câu...'
          : 'E · Câu cá bên cầu gỗ';
    }
    if (!hint && Math.hypot(204 - this.px, 314 - this.py) < 72) {
      const readyQ = this.save.dailyQuests.filter((q) => q.progress >= q.target && !q.claimed).length;
      hint = readyQ > 0 ? `E · Bảng Nhiệm Vụ (${readyQ} thưởng chờ!)` : 'E · Bảng Nhiệm Vụ Làng';
    }
    if (!hint && Math.hypot(136 - this.px, 720 - this.py) < 105) {
      hint = 'E · Nhà Gỗ (Tiệm, Nâng cấp & Ngủ)';
    }

    const curZone = this.getZone();
    const boss =
      curZone === 'cavern'
        ? this.monsters.find((m) => m.boss && m.bossId === 'cavern')
        : this.monsters.find((m) => m.boss && m.bossId !== 'cavern');
    const activeSynergySlots: number[] = [];
    const preset = this.save.presets[this.save.activePreset];
    for (let i = 1; i < unlocked; i += 1) {
      const prev = preset[i - 1] ? this.save.cards.find((c) => c.uid === preset[i - 1]) : null;
      const cur = preset[i] ? this.save.cards.find((c) => c.uid === preset[i]) : null;
      if (prev && cur && !isPassiveCardAction(prev.actionId) && !isPassiveCardAction(cur.actionId)) {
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
    this.callbacks.onHudUpdate({
      hp: Math.round(this.save.hp),
      maxHp,
      stamina: Math.round(this.stamina),
      maxStamina: getMaxStamina(this.save.level),
      level: this.save.level,
      xp: this.save.xp,
      xpNext: getXpForNextLevel(this.save.level),
      gold: this.save.gold,
      dust: this.save.dust,
      potions: this.save.potions,
      heartOrbs: this.save.heartOrbs,
      zone: curZone,
      timeOfDay: this.save.timeOfDay,
      dayCount: this.save.dayCount,
      weapon: this.save.weapon,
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
      orbCooldown: Math.max(0, Math.min(1, this.orbCooldown / 0.7)),
      interactHint: hint,
      toast: this.toast,
      nearbyCatchable,
      activePet,
      weather: this.save.weather,
      fishingState: this.fishingState,
      nearBridge: this.isNearPondBridge(),
      dailyQuests: this.save.dailyQuests,
      bossAlive: Boolean(boss),
      bossHpPct: boss ? Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100)) : 0,
      bossPhase2: Boolean(
        boss && (boss.bossId === 'cavern' ? this.cavernBossPhase2 : this.bossSummonedPhase2)
      ),
      invulnActive: this.invulnTimer > 0.1,
      dashCooldownSec: Math.max(0, Number(this.dashCooldown.toFixed(1))),
      orbCooldownSec: Math.max(0, Number(this.orbCooldown.toFixed(1))),
      knockoutFade: this.knockoutFade,
      heroName: this.save.heroName ?? 'Lữ Khách',
      heroTint: this.save.heroTint ?? '#F2C864',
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
      bossName: boss
        ? boss.bossId === 'cavern'
          ? 'Hỏa Giáp Cự Thú'
          : 'Cổ Thụ Golem Vương'
        : curZone === 'cavern'
          ? 'Hỏa Giáp Cự Thú'
          : curZone === 'forest'
            ? 'Cổ Thụ Golem Vương'
            : null,
      bossRespawnSec: boss
        ? 0
        : curZone === 'cavern'
          ? Math.max(0, Math.ceil(this.cavernBossRespawnTimer))
          : curZone === 'forest'
            ? Math.max(0, Math.ceil(this.bossRespawnTimer))
            : 0,
    });
  }

  private render() {
    const ctx = this.ctx;
    const vw = this.canvas.width;
    const vh = this.canvas.height;
    ctx.imageSmoothingEnabled = false;

    const sx = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakePower * 2 : 0;
    const sy = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakePower * 2 : 0;

    const viewW = vw / this.camZoom;
    const viewH = vh / this.camZoom;
    const cullLeft = this.camX - 180;
    const cullRight = this.camX + viewW + 180;
    const cullTop = this.camY - 180;
    const cullBottom = this.camY + viewH + 180;
    const isVisible = (x: number, y: number) =>
      x >= cullLeft && x <= cullRight && y >= cullTop && y <= cullBottom;

    ctx.save();
    ctx.fillStyle = '#4B7D44';
    ctx.fillRect(0, 0, vw, vh);
    const activeZoom = this.camZoom + this.zoomPunch;
    ctx.scale(activeZoom, activeZoom);
    ctx.translate(Math.round(-this.camX + sx), Math.round(-this.camY + sy));

    // Re-bake ground once whenever seamless AI terrain tiles finish loading
    if (getTileRevision() !== this.bakedTileRev) {
      this.bakeGround();
    }

    // 1. Baked static ground layer (1 single GPU blit for the visible viewport!)
    if (this.groundCanvas) {
      const gx = Math.max(0, Math.floor(this.camX - 8));
      const gy = Math.max(0, Math.floor(this.camY - 8));
      const gw = Math.min(WORLD_WIDTH - gx, Math.ceil(viewW + 24));
      const gh = Math.min(WORLD_HEIGHT - gy, Math.ceil(viewH + 24));
      if (gw > 0 && gh > 0) {
        ctx.drawImage(this.groundCanvas, gx, gy, gw, gh, gx, gy, gw, gh);
      }
    } else {
      this.drawGround(ctx);
    }

    // 1b. Sculpted, high-impact & uncluttered ground decals (crisp beveled craters & tapering wedge fissures)
    const eveningGlow = this.getEveningGlow();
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
    const evening = this.getEveningGlow();
    const renderList: Array<{ y: number; draw: () => void }> = [];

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
            const sunOffX = (this.save.timeOfDay - 0.38) * 18;
            ctx.fillStyle = 'rgba(24, 18, 10, 0.22)';
            ctx.beginPath();
            ctx.roundRect(dx + 2 + sunOffX * 0.4, cottageY - 4, cottageW - 4, 15 * cottageScale, 7);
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
            // Cozy level badge plaque above cottage roof
            if (this.save.cottageLevel >= 2) {
              ctx.fillStyle = '#2A170C';
              ctx.fillRect(cottageX - 24, dy - 12, 48, 14);
              ctx.fillStyle = '#E5B44C';
              ctx.fillRect(cottageX - 24, dy - 12, 48, 1.5);
              ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
              ctx.textAlign = 'center';
              ctx.fillStyle = '#FFE082';
              ctx.fillText(`Nhà Lv.${this.save.cottageLevel}`, cottageX, dy - 2);
            }
          } else {
            drawCottagePixel(ctx, cottageX, cottageY, this.save.cottageLevel, evening);
          }
        },
      });
    }

    const stallSprite = getLoadedSprite('stall');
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
          } else {
            drawGreenhousePixel(ctx, 572, 652);
          }
        },
      });
    }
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
        },
      });
    }
    // Lush flowering berry bushes with springy rustle when Hero/Pet brushes past
    const bushSprite = getLoadedSprite('bush');
    for (let bi = 0; bi < BUSHES.length; bi += 1) {
      const [bx, by, ber] = BUSHES[bi];
      if (!isVisible(bx, by)) continue;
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
            ctx.ellipse(bx + (this.save.timeOfDay - 0.38) * 10, by + 6, bw * 0.44, 8, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.save();
            ctx.translate(Math.round(bx), Math.round(by + 10));
            ctx.transform(1, 0, swayAmt, 1, 0, 0);
            if (burnedAmt > 0.05) {
              ctx.filter = `brightness(${1 - burnedAmt * 0.45}) sepia(${burnedAmt * 0.7})`;
            }
            ctx.drawImage(bushSprite, Math.round(-bw / 2), Math.round(-bh), bw, bh);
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
    for (let ti = 0; ti < TREES.length; ti += 1) {
      const t = TREES[ti];
      if (!isVisible(t.x, t.y)) continue;
      const shakePower = this.treeShake[ti] ?? 0;
      renderList.push({
        y: t.y,
        draw: () => {
          const sp =
            t.kind === 'cherry'
              ? cherrySprite
              : t.kind === 'pine'
              ? pineSprite
              : t.kind === 'autumn'
              ? autumnSprite
              : oakSprite;
          if (sp) {
            const targetH =
              t.kind === 'pine' ? 152 : t.kind === 'cherry' ? 144 : t.kind === 'autumn' ? 146 : 140;
            const dw = Math.round((sp.width / sp.height) * targetH);
            const sunOffX = (this.save.timeOfDay - 0.38) * 34;
            const sunStretch = 1 + Math.abs(this.save.timeOfDay - 0.4) * 0.55;
            ctx.fillStyle = evening > 0.25 ? 'rgba(22, 24, 42, 0.28)' : 'rgba(28, 22, 14, 0.22)';
            ctx.beginPath();
            ctx.ellipse(
              t.x + 4 + sunOffX,
              t.y + 11,
              (t.kind === 'pine' ? 32 : 38) * sunStretch,
              12,
              0,
              0,
              Math.PI * 2
            );
            ctx.fill();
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
            ctx.transform(1, 0, sway, 1, 0, 0);
            ctx.drawImage(sp, Math.round(-dw / 2), Math.round(-targetH), dw, targetH);
            ctx.restore();
          } else {
            drawTreePixel(ctx, t.x, t.y, t.kind === 'autumn' ? 'oak' : t.kind);
          }
        },
      });
    }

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
          ctx.drawImage(sp, Math.round(cx - w / 2), Math.round(baseY - h), w, h);
        }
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
      } else {
        drawFlowerPotPixel(ctx, fx, fy, fallbackColor);
      }
    };

    const drawNoticeboard = (nx: number, ny: number) => {
      // Grounded shadow under both wooden posts
      ctx.fillStyle = 'rgba(24, 16, 10, 0.28)';
      ctx.beginPath();
      ctx.roundRect(nx - 24, ny - 2, 48, 9, 4.5);
      ctx.fill();
      ctx.fillStyle = 'rgba(16, 10, 6, 0.38)';
      ctx.beginPath();
      ctx.ellipse(nx - 14, ny + 2, 6, 2.8, 0, 0, Math.PI * 2);
      ctx.ellipse(nx + 14, ny + 2, 6, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Support posts
      ctx.fillStyle = '#2A180D';
      ctx.fillRect(nx - 17, ny - 26, 7, 29);
      ctx.fillRect(nx + 10, ny - 26, 7, 29);
      ctx.fillStyle = '#7C4B26';
      ctx.fillRect(nx - 15.5, ny - 25, 4, 27);
      ctx.fillRect(nx + 11.5, ny - 25, 4, 27);
      // Wooden board backing & sloped shingle roof
      ctx.fillStyle = '#2A180D';
      ctx.beginPath();
      ctx.roundRect(nx - 24, ny - 54, 48, 32, 4);
      ctx.fill();
      ctx.fillStyle = '#9E6838';
      ctx.beginPath();
      ctx.roundRect(nx - 22, ny - 52, 44, 28, 3);
      ctx.fill();
      ctx.fillStyle = '#6E4220';
      ctx.fillRect(nx - 20, ny - 49, 40, 22);
      // Terracotta cap roof
      ctx.fillStyle = '#2A180D';
      ctx.beginPath();
      ctx.roundRect(nx - 27, ny - 60, 54, 9, 3);
      ctx.fill();
      ctx.fillStyle = '#B85437';
      ctx.beginPath();
      ctx.roundRect(nx - 25, ny - 58, 50, 5, 2);
      ctx.fill();
      // Pinned parchment notices
      ctx.fillStyle = '#FFF2D2';
      ctx.fillRect(nx - 17, ny - 46, 12, 14);
      ctx.fillRect(nx - 2, ny - 45, 11, 12);
      ctx.fillRect(nx + 11, ny - 47, 8, 13);
      ctx.fillStyle = '#8C5B32';
      ctx.fillRect(nx - 15, ny - 42, 8, 1.5);
      ctx.fillRect(nx - 15, ny - 38, 6, 1.5);
      ctx.fillRect(nx, ny - 41, 7, 1.5);
      // Pins
      ctx.fillStyle = '#C93A2B';
      ctx.fillRect(nx - 12, ny - 46, 2.5, 2.5);
      ctx.fillRect(nx + 3, ny - 45, 2.5, 2.5);
      ctx.fillRect(nx + 14, ny - 47, 2.5, 2.5);
      // Pulsing golden/wax-seal indicator when quests are ready to claim
      const readyQ = this.save.dailyQuests.filter((q) => q.progress >= q.target && !q.claimed).length;
      if (readyQ > 0) {
        const bob = Math.sin(this.elapsed * 5) * 2;
        ctx.fillStyle = '#3B120C';
        ctx.beginPath();
        ctx.arc(nx, ny - 68 + bob, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#D94330';
        ctx.beginPath();
        ctx.arc(nx, ny - 68 + bob, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF5DE';
        ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', nx, ny - 64 + bob);
      }
    };

    const props: Array<{ y: number; x: number; draw: () => void }> = [
      { x: 204, y: 314, draw: () => drawNoticeboard(204, 314) },
      { x: 274, y: 344, draw: () => drawBench(274, 344) },
      { x: 470, y: 344, draw: () => drawBench(470, 344) },
      { x: 372, y: 458, draw: () => drawBench(372, 458) },
      { x: 196, y: 226, draw: () => drawCrateOrBarrel(196, 226, 'apples') },
      { x: 298, y: 226, draw: () => drawCrateOrBarrel(298, 226, 'greens') },
      { x: 438, y: 222, draw: () => drawCrateOrBarrel(438, 222, 'barrel') },
      { x: 544, y: 224, draw: () => drawCrateOrBarrel(544, 224, 'barrel') },
      { x: 196, y: 756, draw: () => drawCrateOrBarrel(196, 756, 'apples') },
      { x: 84, y: 728, draw: () => drawCrateOrBarrel(84, 728, 'barrel') },
      { x: 108, y: 736, draw: () => drawPot(108, 736, '#FF9EC6') },
      { x: 176, y: 738, draw: () => drawPot(176, 738, '#FFD966') },
      { x: 526, y: 682, draw: () => drawPot(526, 682, '#88C8FF') },
      { x: 218, y: 274, draw: () => drawPot(218, 274, '#FF9EC6') },
      { x: 528, y: 272, draw: () => drawPot(528, 272, '#FFE07D') },
      { x: 318, y: 500, draw: () => drawPot(318, 500, '#FF9EC6') },
      { x: 426, y: 500, draw: () => drawPot(426, 500, '#FFE07D') },
    ];
    for (const p of props) {
      if (isVisible(p.x, p.y)) renderList.push({ y: p.y, draw: p.draw });
    }

    // Hang Đá Lửa: Glowing Crystal Pillars & Basalt Archway Portal (depth-sorted!)
    for (const cr of CAVERN_CRYSTALS) {
      if (!isVisible(cr.x, cr.y)) continue;
      renderList.push({
        y: cr.y,
        draw: () => {
          const pulse = 0.68 + Math.sin(this.elapsed * 2.6 + cr.x) * 0.22;
          // Contact shadow
          ctx.fillStyle = 'rgba(10, 6, 12, 0.45)';
          ctx.beginPath();
          ctx.ellipse(cr.x, cr.y + 6, 22, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          // Ground crystal glow
          ctx.save();
          ctx.globalAlpha = 0.22 * pulse;
          ctx.fillStyle = cr.glow;
          ctx.beginPath();
          ctx.ellipse(cr.x, cr.y + 2, 34, 15, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          // Rock base
          ctx.fillStyle = '#241B29';
          ctx.beginPath();
          ctx.ellipse(cr.x, cr.y + 2, 16, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          // Main crystal spire
          ctx.fillStyle = '#2A1812';
          ctx.beginPath();
          ctx.moveTo(cr.x - 11, cr.y);
          ctx.lineTo(cr.x - 4, cr.y - cr.h);
          ctx.lineTo(cr.x + 8, cr.y - cr.h * 0.78);
          ctx.lineTo(cr.x + 12, cr.y + 1);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = cr.color;
          ctx.beginPath();
          ctx.moveTo(cr.x - 8, cr.y);
          ctx.lineTo(cr.x - 3, cr.y - cr.h + 5);
          ctx.lineTo(cr.x + 6, cr.y - cr.h * 0.76 + 3);
          ctx.lineTo(cr.x + 9, cr.y);
          ctx.closePath();
          ctx.fill();
          // Bright crystal highlight facet
          ctx.fillStyle = cr.glow;
          ctx.beginPath();
          ctx.moveTo(cr.x - 5, cr.y - 4);
          ctx.lineTo(cr.x - 3, cr.y - cr.h + 9);
          ctx.lineTo(cr.x + 1, cr.y - cr.h * 0.55);
          ctx.closePath();
          ctx.fill();
          // Secondary side shard
          ctx.fillStyle = cr.color;
          ctx.beginPath();
          ctx.moveTo(cr.x + 5, cr.y + 1);
          ctx.lineTo(cr.x + 15, cr.y - cr.h * 0.52);
          ctx.lineTo(cr.x + 16, cr.y + 2);
          ctx.closePath();
          ctx.fill();
        },
      });
    }

    if (isVisible(1558, 370)) {
      renderList.push({
        y: 300,
        draw: () => {
          // Upper basalt pillar of Hang Đá archway
          ctx.fillStyle = '#1E1520';
          ctx.fillRect(1542, 232, 32, 82);
          ctx.fillStyle = '#3B2C42';
          ctx.fillRect(1546, 236, 24, 74);
          ctx.fillStyle = '#FF6B4A';
          ctx.fillRect(1554, 250, 8, 28);
          ctx.fillStyle = '#FFD166';
          ctx.fillRect(1556, 254, 4, 16);
        },
      });
      renderList.push({
        y: 500,
        draw: () => {
          // Lower basalt pillar of Hang Đá archway
          ctx.fillStyle = '#1E1520';
          ctx.fillRect(1542, 420, 32, 88);
          ctx.fillStyle = '#3B2C42';
          ctx.fillRect(1546, 424, 24, 80);
          ctx.fillStyle = '#FF6B4A';
          ctx.fillRect(1554, 444, 8, 28);
          ctx.fillStyle = '#FFD166';
          ctx.fillRect(1556, 448, 4, 16);
        },
      });
    }

    for (const npc of TOWN_NPCS) {
      if (!isVisible(npc.x, npc.y)) continue;
      renderList.push({
        y: npc.y,
        draw: () => {
          const distHero = Math.hypot(this.px - npc.x, this.py - npc.y);
          const lookLeft = distHero < 145 && this.px < npc.x - 6;
          const bob = Math.sin(this.elapsed * 2.5 + npc.x) * 1.2;
          ctx.fillStyle = 'rgba(24, 20, 12, 0.22)';
          ctx.beginPath();
          ctx.ellipse(npc.x + (this.save.timeOfDay - 0.38) * 9, npc.y + 13, 14, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(16, 12, 8, 0.36)';
          ctx.beginPath();
          ctx.ellipse(npc.x, npc.y + 13, 10, 3.8, 0, 0, Math.PI * 2);
          ctx.fill();
          let labelTop = npc.y - 38;
          const npcSprite = getLoadedSprite(npc.id);
          if (npcSprite) {
            const targetH = 50;
            const dw = Math.round((npcSprite.width / npcSprite.height) * targetH);
            const breath = 1 + Math.sin(this.elapsed * 2.8 + npc.x) * 0.018;
            ctx.save();
            ctx.translate(Math.round(npc.x), Math.round(npc.y + 14));
            if (lookLeft) ctx.scale(-1, 1);
            ctx.scale(2 - breath, breath);
            ctx.drawImage(npcSprite, Math.round(-dw / 2), Math.round(-targetH + bob * 0.3), dw, targetH);
            ctx.restore();
            labelTop = npc.y - targetH - 4;
          } else {
            const sp = getNpcSprite(npc.color, npc.hair, 2);
            ctx.drawImage(sp, Math.round(npc.x - 16), Math.round(npc.y - 20 + bob));
          }
          // Sleek rounded brass-trimmed nameplate
          ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          const ntw = Math.max(54, ctx.measureText(npc.name).width + 14);
          ctx.fillStyle = distHero < 120 ? 'rgba(42, 23, 12, 0.94)' : 'rgba(42, 23, 12, 0.72)';
          ctx.beginPath();
          ctx.roundRect(npc.x - ntw / 2, labelTop, ntw, 15, 5);
          ctx.fill();
          ctx.strokeStyle = distHero < 120 ? '#E5B44C' : 'rgba(229, 180, 76, 0.5)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = '#FFF3CE';
          ctx.fillText(npc.name, npc.x, labelTop + 10.5);

          // Cozy warm parchment speech bubble floating softly above speaking NPC
          const speech = this.npcSpeech[npc.id];
          if (speech && speech.timer > 0) {
            const fade = Math.min(1, speech.timer / 0.45);
            ctx.save();
            ctx.globalAlpha = fade;
            ctx.font = '600 9.5px "Plus Jakarta Sans", sans-serif';
            const tw = Math.min(176, Math.max(84, ctx.measureText(speech.text).width + 16));
            const bh = 20;
            const bx = npc.x - tw / 2;
            const by = labelTop - bh - 7 - Math.sin(this.elapsed * 3) * 1.2;
            ctx.fillStyle = '#2A170C';
            ctx.beginPath();
            ctx.roundRect(bx - 1.5, by - 1.5, tw + 3, bh + 3, 6);
            ctx.fill();
            ctx.fillStyle = '#FFF6DE';
            ctx.beginPath();
            ctx.roundRect(bx, by, tw, bh, 5);
            ctx.fill();
            // Tiny speech tail
            ctx.beginPath();
            ctx.moveTo(npc.x - 4, by + bh);
            ctx.lineTo(npc.x + 4, by + bh);
            ctx.lineTo(npc.x, by + bh + 5);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#3B2311';
            ctx.textAlign = 'center';
            ctx.fillText(speech.text, npc.x, by + 13);
            ctx.restore();
          }
        },
      });
    }

    for (const m of this.monsters) {
      if (!isVisible(m.x, m.y)) continue;
      renderList.push({ y: m.y, draw: () => this.drawMonster(ctx, m) });
    }

    const activePet = this.getActivePet();
    if (activePet && isVisible(this.petX, this.petY)) {
      renderList.push({ y: this.petY, draw: () => this.drawPet(ctx, activePet) });
    }

    renderList.push({ y: this.py, draw: () => this.drawPlayer(ctx) });

    // Drops
    for (const d of this.drops) {
      if (!isVisible(d.x, d.y)) continue;
      renderList.push({ y: d.y, draw: () => this.drawDrop(ctx, d) });
    }

    renderList.sort((a, b) => a.y - b.y);
    for (const item of renderList) item.draw();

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

    // Contracting ground impact telegraph rings for delayed heavy slams
    for (const ps of this.pendingSlams) {
      const prog = Math.max(0, Math.min(1, 1 - ps.delay / ps.maxDelay));
      ctx.save();
      ctx.fillStyle = `${ps.color}26`;
      ctx.strokeStyle = ps.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(ps.x, ps.y, ps.radius, ps.radius * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(ps.x, ps.y, ps.radius * (1 - prog * 0.65), ps.radius * 0.56 * (1 - prog * 0.65), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Subtle pixel-crisp ground aim reticle when holding ranged weapons in hunting zones
    const zNow = this.getZone();
    if ((zNow === 'forest' || zNow === 'cavern') && (this.save.weapon === 'bow' || this.save.weapon === 'staff')) {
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

    // Slashes, Projectiles, Particles, Floating Text
    this.drawSlashes(ctx);
    this.drawProjectiles(ctx);
    this.drawParticles(ctx);
    this.drawTexts(ctx);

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
    // Glowing fireflies in Forest (culled!)
    if (this.camX + viewW > 640) {
      for (let i = 0; i < 18; i += 1) {
        const fx = 660 + ((i * 83 + Math.sin(this.elapsed * 0.8 + i) * 28) % 860);
        const fy = 90 + ((i * 71 + Math.cos(this.elapsed * 0.7 + i * 2) * 24) % 800);
        if (!isVisible(fx, fy)) continue;
        const twinkle = 0.35 + Math.abs(Math.sin(this.elapsed * 2.4 + i * 1.7)) * 0.65;
        ctx.fillStyle = evening > 0.15
          ? `rgba(255, 235, 130, ${twinkle * 0.9})`
          : `rgba(255, 252, 200, ${twinkle * 0.55})`;
        ctx.fillRect(Math.round(fx), Math.round(fy), 3, 3);
      }
    }
    // Rising molten embers in Hang Đá Lửa cavern (culled!)
    if (this.camX + viewW > 1550) {
      for (let i = 0; i < 20; i += 1) {
        const ex = 1585 + ((i * 79 + Math.sin(this.elapsed * 0.9 + i) * 24) % 540);
        const ey = WORLD_HEIGHT - ((i * 67 + this.elapsed * (24 + (i % 4) * 6)) % WORLD_HEIGHT);
        if (!isVisible(ex, ey)) continue;
        const glow = 0.45 + Math.abs(Math.sin(this.elapsed * 3.2 + i)) * 0.55;
        ctx.fillStyle = i % 3 === 0 ? `rgba(255, 110, 145, ${glow})` : `rgba(255, 168, 72, ${glow})`;
        ctx.fillRect(Math.round(ex), Math.round(ey), i % 4 === 0 ? 4 : 3, i % 4 === 0 ? 4 : 3);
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
    if (evening < 0.65) {
      const dewFade = Math.max(0, 1 - evening * 1.45);
      for (let i = 0; i < 16; i += 1) {
        const sx2 = (i * 97 + 41) % (WORLD_WIDTH - 80) + 40;
        const sy2 = (i * 131 + 57) % (WORLD_HEIGHT - 120) + 60;
        if (!isVisible(sx2, sy2)) continue;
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

    ctx.restore();

    // Pond fishing rod line, floating bobber & urgent golden "!!" splash cue
    if (this.fishingState !== 'idle') {
      const bobY = 556 + Math.sin(this.elapsed * (this.fishingState === 'bite' ? 18 : 3.5)) * (this.fishingState === 'bite' ? 4.5 : 1.5);
      const bobX = 812;
      ctx.save();
      ctx.setTransform(this.camZoom, 0, 0, this.camZoom, Math.round(-this.camX * this.camZoom), Math.round(-this.camY * this.camZoom));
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
        ctx.font = '900 18px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#2A170C';
        ctx.fillText('!!', bobX + 1, bobY - 13);
        ctx.fillStyle = '#FFE066';
        ctx.fillText('!!', bobX, bobY - 14);
      }
      ctx.restore();
    }

    // Dynamic weather overlays: cozy rain streaks or swirling autumn maple leaves
    if (this.save.weather === 'rain') {
      ctx.save();
      ctx.fillStyle = 'rgba(42, 62, 92, 0.14)';
      ctx.fillRect(0, 0, vw, vh);
      ctx.strokeStyle = 'rgba(206, 232, 255, 0.45)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 65; i += 1) {
        const rx = ((i * 73 - this.elapsed * 190) % (vw + 120) + (vw + 120)) % (vw + 120) - 60;
        const ry = ((i * 97 + this.elapsed * 520) % (vh + 80)) - 40;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 8, ry + 18);
        ctx.stroke();
      }
      ctx.restore();
    } else if (this.save.weather === 'autumn') {
      ctx.save();
      const leafColors = ['#E86F38', '#F2A649', '#C9443A', '#FFD166'];
      for (let i = 0; i < 24; i += 1) {
        const lx = ((i * 83 + this.elapsed * (26 + (i % 4) * 6)) % (vw + 80)) - 40;
        const ly = ((i * 61 + this.elapsed * (20 + (i % 3) * 5) + Math.sin(this.elapsed * 1.8 + i) * 18) % (vh + 80)) - 40;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(this.elapsed * 2 + i);
        ctx.fillStyle = leafColors[i % leafColors.length];
        ctx.beginPath();
        ctx.ellipse(0, 0, 5, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // Soft additive diagonal golden sunlight beams gently swaying across the valley (dimmed on rainy days)
    if (evening < 0.6 && this.save.weather !== 'rain') {
      const sunAlpha = (1 - evening * 1.65) * 0.11;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const rayGrad = ctx.createLinearGradient(0, 0, vw * 0.25, vh);
      rayGrad.addColorStop(0, `rgba(255, 246, 198, ${sunAlpha * 1.25})`);
      rayGrad.addColorStop(0.55, `rgba(255, 228, 152, ${sunAlpha * 0.72})`);
      rayGrad.addColorStop(1, 'rgba(255, 220, 140, 0)');
      ctx.fillStyle = rayGrad;
      for (let i = 0; i < 4; i += 1) {
        const sway = Math.sin(this.elapsed * 0.4 + i * 1.6) * 26;
        const bx = vw * (0.04 + i * 0.28) + sway;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx + 150, 0);
        ctx.lineTo(bx - 125, vh);
        ctx.lineTo(bx - 275, vh);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating sparkling golden sun motes / bokeh gleams drifting across the sunlit screen
    if (evening < 0.65 && this.save.weather !== 'rain') {
      const moteFade = 1 - evening * 1.4;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 24; i += 1) {
        const mx = ((i * 89 + this.elapsed * (8 + (i % 5) * 3)) % (vw + 60)) - 30;
        const my = ((i * 67 + Math.sin(this.elapsed * 0.9 + i * 1.3) * 24 - this.elapsed * (5 + (i % 3) * 2)) % (vh + 60) + (vh + 60)) % (vh + 60) - 30;
        const twinkle = 0.25 + Math.pow(Math.abs(Math.sin(this.elapsed * (1.8 + (i % 4) * 0.45) + i * 1.9)), 2) * 0.75;
        const r = i % 5 === 0 ? 4.5 : i % 3 === 0 ? 3 : 2;
        ctx.fillStyle = i % 4 === 0
          ? `rgba(255, 255, 232, ${twinkle * 0.68 * moteFade})`
          : `rgba(255, 226, 128, ${twinkle * 0.52 * moteFade})`;
        ctx.beginPath();
        ctx.arc(mx, my, r, 0, Math.PI * 2);
        ctx.fill();
        if (i % 5 === 0 && twinkle > 0.6) {
          ctx.fillStyle = `rgba(255, 255, 255, ${twinkle * 0.58 * moteFade})`;
          ctx.fillRect(mx - 6, my - 0.7, 12, 1.4);
          ctx.fillRect(mx - 0.7, my - 6, 1.4, 12);
        }
      }
      ctx.restore();
    }

    // Rich morning-to-golden-afternoon luminous glaze before gentle twilight
    const tod = this.save.timeOfDay;
    if (tod >= 0.48 && tod <= 0.76 && this.save.weather !== 'rain') {
      const goldenPeak = Math.sin(((tod - 0.48) / 0.28) * Math.PI);
      ctx.fillStyle = `rgba(255, 198, 120, ${goldenPeak * 0.14})`;
      ctx.fillRect(0, 0, vw, vh);
    } else if (evening <= 0.12 && this.save.weather !== 'rain') {
      ctx.fillStyle = 'rgba(255, 236, 168, 0.06)';
      ctx.fillRect(0, 0, vw, vh);
    }
    if (evening > 0.08) {
      ctx.fillStyle = `rgba(42, 46, 84, ${evening * 0.24})`;
      ctx.fillRect(0, 0, vw, vh);
    }

    // Dynamic screen-space combat point lights (dramatic illumination at dusk/night, subtle punch in daylight!)
    if (this.dynamicLights.length > 0) {
      const eveBoost = 1 + evening * 1.15;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (const dl of this.dynamicLights) {
        const sx = (dl.x - this.camX) * this.camZoom;
        const sy = (dl.y - this.camY) * this.camZoom;
        const sr = dl.radius * this.camZoom;
        if (sx + sr < 0 || sx - sr > vw || sy + sr < 0 || sy - sr > vh) continue;
        const fade = Math.max(0, dl.life / dl.maxLife);
        const alpha = Math.min(0.62, dl.intensity * fade * eveBoost);
        const hex = Math.round(alpha * 255).toString(16).padStart(2, '0');
        const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
        g.addColorStop(0, `${dl.color}${hex}`);
        g.addColorStop(0.55, `${dl.color}${Math.round(alpha * 0.42 * 255).toString(16).padStart(2, '0')}`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (this.vignetteCanvas) {
      ctx.drawImage(this.vignetteCanvas, 0, 0);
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

    // Cozy wooden-framed corner minimap for instant Stardew/Dimraeth spatial orientation
    this.drawMinimap(ctx, vw, vh);
  }

  private updateLivingWorld(dt: number) {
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

    // NPC friendly time-of-day chatter bubbles
    for (const key of Object.keys(this.npcSpeech)) {
      this.npcSpeech[key].timer -= dt;
      if (this.npcSpeech[key].timer <= 0) delete this.npcSpeech[key];
    }
    this.npcSpeechCooldown -= dt;
    if (this.npcSpeechCooldown <= 0) {
      const tod = this.save.timeOfDay;
      const nearby = TOWN_NPCS.find((n) => Math.hypot(n.x - this.px, n.y - this.py) < 165);
      const speaker = nearby ?? TOWN_NPCS[Math.floor(Math.random() * TOWN_NPCS.length)];
      const period = tod < 0.44 ? 'morning' : tod < 0.64 ? 'afternoon' : 'evening';
      const lines: Record<string, Record<string, string[]>> = {
        merchant: {
          morning: ['Sáng nay nắng ngọt quá!', 'Táo mới hái thơm lừng nè!'],
          afternoon: ['Nghỉ chân uống trà chút nào!', 'Hôm nay chợ đông vui ghê!'],
          evening: ['Đèn lồng lên rồi, ấm áp thật!', 'Trời tối rồi, nhớ giữ sức nhé!'],
        },
        blacksmith: {
          morning: ['Sáng sớm rèn thép là nhất!', 'Vũ khí tốt cần chủ nhân tốt!'],
          afternoon: ['Thẻ mới sẵn sàng ghép combo rồi!', 'Nắng chiều rọi lò rèn đỏ rực!'],
          evening: ['Khuya rồi mà thép vẫn ấm...', 'Đừng quên rèn thẻ trước khi ngủ!'],
        },
        farmer: {
          morning: ['Sương sớm tốt cho hoa màu lắm!', 'Đất tơi xốp rồi, gieo hạt nào!'],
          afternoon: ['Chiều rồi, nhớ tưới cây kẻo héo!', 'Vườn nhà xanh mướt thích mắt quá!'],
          evening: ['Đêm xuống cây cỏ cũng ngủ yên.', 'Ngắm đom đóm thật bình yên!'],
        },
      };
      const pool = lines[speaker.id]?.[period] ?? ['Chúc bạn một ngày vui vẻ!'];
      this.npcSpeech[speaker.id] = {
        text: pool[Math.floor(Math.random() * pool.length)],
        timer: 3.8,
      };
      this.npcSpeechCooldown = nearby ? 6.5 : 8.5;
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

  private drawMinimap(ctx: CanvasRenderingContext2D, vw: number, _vh: number) {
    const mw = 148;
    const mh = 92;
    const x = vw - mw - 16;
    const y = vw < 980 ? 114 : 66;
    const sx = mw / WORLD_WIDTH;
    const sy = mh / WORLD_HEIGHT;

    ctx.save();
    // Carved honey-oak wood outer frame matching UI skin
    ctx.fillStyle = '#2A170C';
    ctx.fillRect(x - 5, y - 5, mw + 10, mh + 10);
    ctx.fillStyle = '#985E33';
    ctx.fillRect(x - 3, y - 3, mw + 6, mh + 6);
    ctx.fillStyle = '#E5B44C';
    ctx.fillRect(x - 2, y - 2, mw + 4, mh + 4);

    // Meadow, Forest & Cavern zones
    ctx.fillStyle = '#6BA858';
    ctx.fillRect(x, y, mw, mh);
    ctx.fillStyle = '#427A40';
    ctx.fillRect(x + 660 * sx, y, 900 * sx, mh);
    ctx.fillStyle = '#2B2230';
    ctx.fillRect(x + 1560 * sx, y, (WORLD_WIDTH - 1560) * sx, mh);
    // Cavern lava accent line
    ctx.fillStyle = '#FF6B4A';
    ctx.fillRect(x + 1835 * sx, y + 440 * sy, 140 * sx, 2);

    // Town cobble square
    ctx.fillStyle = '#D6C8AF';
    ctx.fillRect(x + 150 * sx, y + 200 * sy, 440 * sx, 280 * sy);
    // Farm plot area
    ctx.fillStyle = '#8F633B';
    ctx.fillRect(x + 240 * sx, y + 585 * sy, 265 * sx, 200 * sy);
    // Pond
    ctx.fillStyle = '#53A8D8';
    ctx.beginPath();
    ctx.ellipse(x + 810 * sx, y + 560 * sy, 82 * sx, 54 * sy, 0, 0, Math.PI * 2);
    ctx.fill();
    // Roads
    ctx.fillStyle = '#CAA26E';
    ctx.fillRect(x + 590 * sx, y + 328 * sy, 975 * sx, 44 * sy);
    ctx.fillRect(x + 344 * sx, y + 480 * sy, 56 * sx, 118 * sy);

    // NPC dots
    for (const npc of TOWN_NPCS) {
      ctx.fillStyle = '#FFE082';
      ctx.fillRect(x + npc.x * sx - 2, y + npc.y * sy - 2, 4, 4);
    }

    // Monsters & catchable pulsing hearts (+ distinct Boss diamonds)
    for (const m of this.monsters) {
      if (m.boss) {
        ctx.fillStyle = m.bossId === 'cavern' ? '#FF4769' : '#FFD166';
        ctx.fillRect(x + m.x * sx - 3, y + m.y * sy - 3, 6, 6);
        continue;
      }
      const catchable = m.hp / m.maxHp <= 0.42;
      ctx.fillStyle = catchable ? '#FF5C8D' : '#E05A47';
      const r = catchable ? 3 : 2;
      ctx.fillRect(x + m.x * sx - r / 2, y + m.y * sy - r / 2, r, r);
    }

    // Hero marker (bright white-outlined diamond/dot)
    const hx = x + this.px * sx;
    const hy = y + this.py * sy;
    ctx.fillStyle = '#24160E';
    ctx.fillRect(hx - 4, hy - 4, 8, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(hx - 3, hy - 3, 6, 6);
    ctx.fillStyle = '#48C97E';
    ctx.fillRect(hx - 2, hy - 2, 4, 4);

    // Viewport camera outline
    const vRectX = x + Math.max(0, this.camX) * sx;
    const vRectY = y + Math.max(0, this.camY) * sy;
    const vRectW = Math.min(mw, (this.canvas.width / this.camZoom) * sx);
    const vRectH = Math.min(mh, (this.canvas.height / this.camZoom) * sy);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1;
    ctx.strokeRect(vRectX, vRectY, vRectW, vRectH);

    // Subtle minimap caption
    ctx.fillStyle = '#FFF3CE';
    ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Bản đồ', x + 4, y + mh - 4);
    ctx.restore();
  }

  private drawGround(ctx: CanvasRenderingContext2D) {
    // 1. Lush seamless AI-generated Pixel 2D meadow floor across West + under transition band
    const meadowImg = getLoadedTile('meadowTile');
    const forestImg = getLoadedTile('forestTile');
    const meadowFallback = getGrassTile('meadow');
    const forestFallback = getGrassTile('forest');
    const tileStep = meadowImg ? meadowImg.width : 96;
    const fTileStep = forestImg ? forestImg.width : 96;

    // Seeded pseudo-random helper for deterministic organic placement
    const hash = (n: number) => {
      const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
      return s - Math.floor(s);
    };

    for (let y = 0; y < WORLD_HEIGHT; y += tileStep) {
      for (let x = 0; x < 780; x += tileStep) {
        ctx.drawImage(meadowImg ?? meadowFallback, x, y);
      }
    }

    // 1b. Soft sunlit meadow dapples before blending forest edge
    for (let i = 0; i < 48; i += 1) {
      const dx = (i * 173) % 720;
      const dy = (i * 257) % WORLD_HEIGHT;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(218, 244, 128, 0.18)' : 'rgba(142, 216, 98, 0.14)';
      ctx.beginPath();
      ctx.ellipse(dx, dy, 52 + (i % 3) * 18, 30 + (i % 2) * 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 1c. Enchanted Forest baked onto an offscreen canvas with an organic wavy alpha-feathered left edge
    const fStartX = 560;
    const fEndX = 1660;
    const fLayer = document.createElement('canvas');
    fLayer.width = fEndX - fStartX;
    fLayer.height = WORLD_HEIGHT;
    const fctx = fLayer.getContext('2d')!;
    fctx.imageSmoothingEnabled = false;
    for (let y = 0; y < WORLD_HEIGHT; y += fTileStep) {
      for (let x = 0; x < fLayer.width; x += fTileStep) {
        fctx.drawImage(forestImg ?? forestFallback, x, y);
      }
    }
    // Forest dapples right inside the masked layer so they fade cleanly too
    for (let i = 0; i < 24; i += 1) {
      const dx = 110 + ((i * 197) % 880);
      const dy = (i * 223) % WORLD_HEIGHT;
      fctx.fillStyle = i % 2 === 0 ? 'rgba(186, 232, 118, 0.12)' : 'rgba(116, 188, 92, 0.1)';
      fctx.beginPath();
      fctx.ellipse(dx, dy, 54 + (i % 3) * 20, 32 + (i % 2) * 14, 0, 0, Math.PI * 2);
      fctx.fill();
    }
    // Soft multi-octave wavy alpha feather on left side (x in world: 575..735)
    fctx.globalCompositeOperation = 'destination-in';
    const maskGradCols = 1;
    for (let y = 0; y < WORLD_HEIGHT; y += 2) {
      const wave =
        Math.sin(y * 0.017) * 26 +
        Math.sin(y * 0.043 + 1.4) * 14 +
        Math.cos(y * 0.089 + 0.7) * 6;
      const edgeLeft = 22 + wave; // world ~582..622
      const edgeRight = edgeLeft + 118; // generous 118px organic blend!
      if (edgeLeft > 0) fctx.clearRect(0, y, edgeLeft, 2);
      const g = fctx.createLinearGradient(edgeLeft, y, edgeRight, y);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.35, 'rgba(0,0,0,0.45)');
      g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
      g.addColorStop(1, 'rgba(0,0,0,1)');
      fctx.fillStyle = g;
      fctx.fillRect(edgeLeft, y, edgeRight - edgeLeft + maskGradCols, 2);
      fctx.fillStyle = 'rgba(0,0,0,1)';
      fctx.fillRect(edgeRight, y, fLayer.width - edgeRight, 2);
    }
    ctx.drawImage(fLayer, fStartX, 0);

    // Scatter mossy tufts & wild clover along Meadow ↔ Forest transition so eye reads natural biome drift
    for (let i = 0; i < 64; i += 1) {
      const ty = hash(i * 3.1) * WORLD_HEIGHT;
      const wave =
        Math.sin(ty * 0.017) * 26 +
        Math.sin(ty * 0.043 + 1.4) * 14 +
        Math.cos(ty * 0.089 + 0.7) * 6;
      const tx = 655 + wave + (hash(i * 7.3) - 0.5) * 115;
      const r = 8 + hash(i * 11.7) * 12;
      ctx.fillStyle =
        i % 3 === 0
          ? 'rgba(72, 134, 62, 0.28)'
          : i % 3 === 1
            ? 'rgba(136, 198, 86, 0.26)'
            : 'rgba(182, 224, 110, 0.2)';
      ctx.beginPath();
      ctx.ellipse(tx, ty, r * 1.4, r * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
      if (i % 2 === 0) {
        ctx.fillStyle = '#3E7A3A';
        ctx.fillRect(Math.round(tx), Math.round(ty), 2, 4);
        ctx.fillRect(Math.round(tx + 3), Math.round(ty + 1), 2, 3);
        ctx.fillStyle = '#7DC45F';
        ctx.fillRect(Math.round(tx), Math.round(ty - 1), 2, 2);
      }
    }

    // 1d. Hang Đá Lửa cavern dark basalt floor baked onto offscreen canvas with rocky feathered left edge
    const cavStartX = 1465;
    const cavLayer = document.createElement('canvas');
    cavLayer.width = WORLD_WIDTH - cavStartX;
    cavLayer.height = WORLD_HEIGHT;
    const cctx = cavLayer.getContext('2d')!;
    const cavGrad = cctx.createLinearGradient(0, 0, cavLayer.width, 0);
    cavGrad.addColorStop(0, '#3D3540');
    cavGrad.addColorStop(0.16, '#2D2633');
    cavGrad.addColorStop(0.55, '#221B28');
    cavGrad.addColorStop(1, '#1B1421');
    cctx.fillStyle = cavGrad;
    cctx.fillRect(0, 0, cavLayer.width, WORLD_HEIGHT);

    // Soft staggered basalt flagstones (varied tones, subtle grout, no harsh grid box)
    for (let ty = 0; ty < WORLD_HEIGHT; ty += 64) {
      const rowOff = (Math.floor(ty / 64) % 2) * 32;
      for (let tx = -32; tx < cavLayer.width + 32; tx += 64) {
        const seed = hash((tx + 100) * 0.37 + ty * 0.91);
        cctx.fillStyle = seed > 0.55 ? 'rgba(255,255,255,0.032)' : seed < 0.25 ? 'rgba(0,0,0,0.1)' : 'rgba(120,96,138,0.025)';
        cctx.beginPath();
        cctx.roundRect(tx + rowOff + 3, ty + 3, 58, 58, 8);
        cctx.fill();
      }
    }

    // Craggy feathered alpha mask transitioning Forest moss → Slate scree → Deep Basalt
    cctx.globalCompositeOperation = 'destination-in';
    for (let y = 0; y < WORLD_HEIGHT; y += 2) {
      const crag =
        Math.sin(y * 0.021 + 0.5) * 24 +
        Math.cos(y * 0.053) * 14 +
        Math.sin(y * 0.11 + 2.1) * 7;
      // Widen slightly around the open archway (y = 318..418) for a natural cave mouth feel
      const inMouth = Math.max(0, 1 - Math.abs(y - 368) / 110);
      const leftEdge = 28 + crag - inMouth * 24;
      const rightEdge = leftEdge + 112 + inMouth * 20;
      if (leftEdge > 0) cctx.clearRect(0, y, leftEdge, 2);
      const cg = cctx.createLinearGradient(leftEdge, y, rightEdge, y);
      cg.addColorStop(0, 'rgba(0,0,0,0)');
      cg.addColorStop(0.32, 'rgba(0,0,0,0.4)');
      cg.addColorStop(0.68, 'rgba(0,0,0,0.88)');
      cg.addColorStop(1, 'rgba(0,0,0,1)');
      cctx.fillStyle = cg;
      cctx.fillRect(leftEdge, y, rightEdge - leftEdge + 1, 2);
      cctx.fillStyle = 'rgba(0,0,0,1)';
      cctx.fillRect(rightEdge, y, cavLayer.width - rightEdge, 2);
    }
    ctx.drawImage(cavLayer, cavStartX, 0);

    // Subtle earthy moss-slate dust + scattered flat boulders along Forest ↔ Hang Đá Lửa threshold
    for (let i = 0; i < 42; i += 1) {
      const ty = hash(i * 5.7 + 19) * WORLD_HEIGHT;
      const crag =
        Math.sin(ty * 0.021 + 0.5) * 24 +
        Math.cos(ty * 0.053) * 14 +
        Math.sin(ty * 0.11 + 2.1) * 7;
      const tx = 1545 + crag + (hash(i * 9.3 + 4) - 0.5) * 95;
      // Keep the archway walkway clear of big pebbles
      if (ty > 316 && ty < 420 && i % 3 !== 0) continue;
      const w = 10 + hash(i * 4.1) * 14;
      const h = 6 + hash(i * 2.9) * 8;
      ctx.fillStyle = 'rgba(20, 16, 22, 0.35)';
      ctx.beginPath();
      ctx.ellipse(tx + 1, ty + 2, w * 0.56, h * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i % 3 === 0 ? '#5C5863' : i % 3 === 1 ? '#4E4A47' : '#3E3A46';
      ctx.beginPath();
      ctx.ellipse(tx, ty, w * 0.5, h * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i % 3 === 0 ? '#8B8591' : '#736E6A';
      ctx.beginPath();
      ctx.ellipse(tx - w * 0.1, ty - h * 0.12, w * 0.28, h * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tiny moss tuft clinging to western boulders
      if (tx < 1558 && i % 2 === 0) {
        ctx.fillStyle = '#528A46';
        ctx.fillRect(Math.round(tx - w * 0.35), Math.round(ty - h * 0.2), 4, 3);
      }
    }

    // Glowing magma fissures running near the Boss II arena
    const drawLavaFissure = (points: Array<[number, number]>, width: number) => {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(255, 82, 48, 0.35)';
      ctx.lineWidth = width + 10;
      ctx.beginPath();
      points.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.stroke();
      ctx.strokeStyle = '#E8452C';
      ctx.lineWidth = width;
      ctx.stroke();
      ctx.strokeStyle = '#FFD166';
      ctx.lineWidth = Math.max(2, width * 0.35);
      ctx.stroke();
      ctx.restore();
    };
    drawLavaFissure([[1680, 320], [1740, 360], [1795, 345], [1845, 405]], 7);
    drawLavaFissure([[1970, 560], [2020, 610], [2085, 595]], 6);
    drawLavaFissure([[1780, 645], [1850, 625], [1925, 675], [2010, 660]], 7);

    // Boss II circular stone battle dais
    ctx.fillStyle = '#33263B';
    ctx.beginPath();
    ctx.ellipse(1910, 470, 128, 86, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 118, 72, 0.45)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Sunlit golden northern valley ridge haze matching concept art depth
    const ridgeGrad = ctx.createLinearGradient(0, 0, 0, 118);
    ridgeGrad.addColorStop(0, 'rgba(255, 246, 198, 0.32)');
    ridgeGrad.addColorStop(0.55, 'rgba(168, 224, 122, 0.12)');
    ridgeGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = ridgeGrad;
    ctx.fillRect(0, 0, WORLD_WIDTH, 118);

    // 2. Warm pebbled dirt soil pad beneath the farm zone & connecting roads
    const drawOrganicDirtRect = (x: number, y: number, w: number, h: number, r = 18) => {
      ctx.fillStyle = '#7C5734';
      ctx.beginPath();
      ctx.roundRect(x - 4, y - 4, w + 8, h + 8, r + 4);
      ctx.fill();
      ctx.fillStyle = '#BA8F59';
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fill();
      ctx.fillStyle = '#CFA66E';
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 4, w - 8, h - 8, Math.max(4, r - 4));
      ctx.fill();
    };
    drawOrganicDirtRect(576, 326, 224, 68, 16);
    drawOrganicDirtRect(786, 336, 540, 50, 18);
    drawOrganicDirtRect(338, 466, 68, 128, 14);
    drawOrganicDirtRect(232, 574, 286, 224, 22);
    // Walkway connecting farm plots right to greenhouse & well
    drawOrganicDirtRect(500, 622, 102, 152, 20);

    // Feathered dirt-to-slate trail continuing smoothly from the Forest road into Hang Đá Lửa archway
    const caveRoadGrad = ctx.createLinearGradient(1270, 362, 1705, 362);
    caveRoadGrad.addColorStop(0, 'rgba(186, 143, 89, 0.85)');
    caveRoadGrad.addColorStop(0.45, 'rgba(130, 108, 86, 0.65)');
    caveRoadGrad.addColorStop(0.75, 'rgba(78, 70, 82, 0.55)');
    caveRoadGrad.addColorStop(1, 'rgba(42, 34, 48, 0)');
    ctx.fillStyle = caveRoadGrad;
    ctx.beginPath();
    ctx.roundRect(1265, 338, 445, 48, 22);
    ctx.fill();

    // Warm sunlit stepping pebbles along dirt roads (fading to slate stones near cavern mouth)
    for (let sx = 602; sx < 1648; sx += 34) {
      const py = 352 + ((sx * 13) % 18);
      const stoneBlend = sx > 1320;
      ctx.fillStyle = stoneBlend ? '#3D3742' : '#9C7346';
      ctx.beginPath();
      ctx.ellipse(sx, py + 2, 9, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = stoneBlend ? (sx > 1520 ? '#686070' : '#8C817A') : '#E6C896';
      ctx.beginPath();
      ctx.ellipse(sx, py, 8, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let sy = 488; sy < 576; sy += 24) {
      const px = 362 + ((sy % 2) * 14);
      ctx.fillStyle = '#8C7A65';
      ctx.beginPath();
      ctx.ellipse(px, sy + 2, 11, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E4D6BE';
      ctx.beginPath();
      ctx.ellipse(px, sy, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Scattered grass tufts softening dirt road borders
    for (let i = 0; i < 32; i += 1) {
      const gx = 590 + i * 24 + (hash(i * 4.3) - 0.5) * 10;
      const topSide = i % 2 === 0;
      const gy = topSide ? 333 + (hash(i * 2.1) - 0.5) * 6 : 388 + (hash(i * 2.7) - 0.5) * 6;
      ctx.fillStyle = 'rgba(72, 128, 56, 0.55)';
      ctx.beginPath();
      ctx.ellipse(gx, gy, 7, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7DC45F';
      ctx.fillRect(Math.round(gx - 2), Math.round(gy - 3), 2, 3);
      ctx.fillRect(Math.round(gx + 1), Math.round(gy - 2), 2, 2);
    }

    // 3. Town cobblestone plaza with seamless AI flagstone texture & rounded stone curb
    const cobbleImg = getLoadedTile('cobbleTile');
    const cobbleFallback = getCobbleTile();
    const cobbleStep = cobbleImg ? cobbleImg.width : 64;

    ctx.fillStyle = 'rgba(28, 22, 14, 0.25)';
    ctx.beginPath();
    ctx.roundRect(142, 194, 456, 294, 18);
    ctx.fill();
    ctx.fillStyle = '#6B5844';
    ctx.beginPath();
    ctx.roundRect(144, 194, 452, 290, 16);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(150, 200, 440, 280, 12);
    ctx.clip();
    for (let y = 200; y < 480; y += cobbleStep) {
      for (let x = 150; x < 590; x += cobbleStep) {
        ctx.drawImage(cobbleImg ?? cobbleFallback, x, y);
      }
    }
    ctx.restore();
    // Soft stone bevel trim & tiny grass sprigs spilling onto plaza corners
    ctx.strokeStyle = '#EFE3CC';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(150, 200, 440, 280, 12);
    ctx.stroke();
    ctx.strokeStyle = '#4A3B2D';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(148, 198, 444, 284, 13);
    ctx.stroke();
    // Tiny organic grass sprigs & moss tufts creeping softly over plaza border
    const plazaSprigs: Array<[number, number]> = [
      [154, 204], [192, 199], [288, 200], [420, 199], [540, 200], [584, 206],
      [152, 472], [218, 478], [312, 479], [442, 479], [560, 476], [584, 468],
      [149, 265], [149, 392], [589, 282], [589, 412],
    ];
    for (const [sx, sy] of plazaSprigs) {
      ctx.fillStyle = 'rgba(72, 130, 58, 0.55)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 8, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#82C863';
      ctx.fillRect(sx - 2, sy - 3, 2, 3);
      ctx.fillRect(sx + 1, sy - 2, 2, 2);
    }

    // 4. Cozy cobblestone spur leading into the cottage doorway
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(130, 718, 108, 46, 12);
    ctx.clip();
    for (let x = 130; x < 248; x += cobbleStep) {
      ctx.drawImage(cobbleImg ?? cobbleFallback, x, 710);
    }
    ctx.restore();
    ctx.strokeStyle = '#6E5A46';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(130, 718, 108, 46, 12);
    ctx.stroke();

    // 5. Sparkling forest pond with sandy bank, reeds, lily pads, lotus & timber footbridge
    const pondX = 810;
    const pondY = 560;
    ctx.fillStyle = '#4E7D42';
    ctx.beginPath();
    ctx.ellipse(pondX, pondY, 102, 70, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#BFA070';
    ctx.beginPath();
    ctx.ellipse(pondX, pondY, 92, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2A5C7F';
    ctx.beginPath();
    ctx.ellipse(pondX, pondY, 82, 54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4EA6D8';
    ctx.beginPath();
    ctx.ellipse(pondX, pondY + 2, 74, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#85D4F7';
    ctx.beginPath();
    ctx.ellipse(pondX - 18, pondY - 10, 34, 16, -0.2, 0, Math.PI * 2);
    ctx.fill();
    const drawLily = (lx: number, ly: number, flower = false) => {
      ctx.fillStyle = '#2A552F';
      ctx.beginPath();
      ctx.ellipse(lx, ly + 1.5, 11, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#469F56';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 10, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#78DA7E';
      ctx.fillRect(lx - 4, ly - 3, 6, 3);
      if (flower) {
        ctx.fillStyle = '#2A1A12';
        ctx.beginPath();
        ctx.arc(lx, ly - 3, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFB0CB';
        ctx.beginPath();
        ctx.arc(lx, ly - 3, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFE082';
        ctx.fillRect(lx - 1, ly - 4, 2, 2);
      }
    };
    drawLily(pondX - 42, pondY + 12, true);
    drawLily(pondX + 38, pondY - 16, false);
    drawLily(pondX + 22, pondY + 24, true);

    // Timber plank footbridge crossing upper edge of the pond
    ctx.fillStyle = 'rgba(20, 32, 42, 0.35)';
    ctx.fillRect(pondX - 28, pondY - 58, 60, 48);
    ctx.fillStyle = '#2A1A12';
    ctx.fillRect(pondX - 30, pondY - 64, 60, 48);
    for (let by = pondY - 62; by < pondY - 18; by += 8) {
      ctx.fillStyle = by % 16 === 0 ? '#B57B48' : '#966135';
      ctx.fillRect(pondX - 27, by, 54, 6);
      ctx.fillStyle = '#D19963';
      ctx.fillRect(pondX - 27, by, 54, 1.5);
    }
    ctx.fillStyle = '#5E381E';
    ctx.fillRect(pondX - 30, pondY - 64, 6, 48);
    ctx.fillRect(pondX + 24, pondY - 64, 6, 48);

    // 6. Chunky timber rail fences framing the plaza, farm & town/forest border
    drawFenceSegmentH(ctx, 148, 224, 194, 38);
    drawFenceSegmentH(ctx, 514, 594, 194, 40);
    // North & South farm enclosure with cozy wide entry gate facing town road (clear of Lv.4 cottage)
    drawFenceSegmentH(ctx, 238, 336, 576, 35);
    drawFenceSegmentH(ctx, 408, 520, 576, 38);
    drawFenceSegmentH(ctx, 238, 520, 798, 36);
    drawFenceSegmentV(ctx, 238, 576, 798, 42);
    // Town / Forest double-rail fence border (open gateway across East road)
    drawFenceSegmentV(ctx, 656, 152, 294, 46);
    drawFenceSegmentV(ctx, 656, 412, 876, 46);

    // 7. Delicate clustered wildflowers rendered dynamically in render() so they sway & bend on contact

    // 8. Carved wooden zone signposts
    const drawSign = (x: number, y: number, text: string) => {
      ctx.fillStyle = 'rgba(24, 18, 10, 0.25)';
      ctx.beginPath();
      ctx.ellipse(x, y + 22, 14, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2A1A12';
      ctx.fillRect(x - 4, y - 2, 8, 25);
      ctx.fillStyle = '#7D4D28';
      ctx.fillRect(x - 2.5, y, 5, 22);
      ctx.fillStyle = '#2A1A12';
      ctx.beginPath();
      ctx.roundRect(x - 46, y - 20, 92, 24, 5);
      ctx.fill();
      ctx.fillStyle = '#C99660';
      ctx.beginPath();
      ctx.roundRect(x - 44, y - 18, 88, 20, 4);
      ctx.fill();
      ctx.fillStyle = '#F2DCB5';
      ctx.beginPath();
      ctx.roundRect(x - 43, y - 17, 86, 15, 3);
      ctx.fill();
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#2A170C';
      ctx.fillText(text, x, y - 5);
    };
    drawSign(625, 310, '→ Rừng Săn');
    drawSign(426, 524, '↓ Nông Trại');
    drawSign(1496, 312, '→ Hang Đá · B2');
  }

  private drawFarmPlots(ctx: CanvasRenderingContext2D) {
    const unlockedPlots = COTTAGE_UPGRADES[this.save.cottageLevel - 1]?.plots ?? 6;
    const soilImg = getLoadedTile('soilTile');

    for (let i = 0; i < 12; i += 1) {
      const pos = getFarmPlotPosition(i);
      const locked = i >= unlockedPlots;
      const plot = this.save.plots[i];

      // Rounded wooden garden bed border
      ctx.fillStyle = '#2A1A12';
      ctx.beginPath();
      ctx.roundRect(pos.x - 25, pos.y - 25, 50, 50, 6);
      ctx.fill();

      if (locked) {
        ctx.fillStyle = '#577B4A';
        ctx.beginPath();
        ctx.roundRect(pos.x - 23, pos.y - 23, 46, 46, 4);
        ctx.fill();
        ctx.fillStyle = '#6D965B';
        ctx.fillRect(pos.x - 20, pos.y - 20, 40, 6);
        ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255,248,225,0.75)';
        ctx.fillText('Khóa', pos.x, pos.y + 3);
        continue;
      }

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

  private drawPlayer(ctx: CanvasRenderingContext2D) {
    // Sleek tapered dash afterimage ghosts tinted with Hero's cloak hue
    const heroTint = this.save.heroTint ?? '#F2C864';
    for (const g of this.dashGhosts) {
      const sp = getLoadedSprite(g.key) ?? getLoadedSprite('hero');
      if (!sp) continue;
      const gRatio = g.life / g.maxLife;
      const alpha = gRatio * 0.38;
      const th = 56;
      const dw = Math.round((sp.width / sp.height) * th);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(Math.round(g.x), Math.round(g.y + 13));
      if (g.facingLeft) ctx.scale(-1, 1);
      ctx.scale(0.95 + gRatio * 0.08, 0.94 + gRatio * 0.06);
      ctx.drawImage(this.getTintedSilhouette(g.key, sp, heroTint), Math.round(-dw / 2), Math.round(-th), dw, th);
      ctx.restore();
    }

    const bob = Math.abs(Math.sin(this.pBob)) * 4.0 * this.pMoveAmp;
    const shadowScale = 1 - bob * 0.04;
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
    const poseJumpY =
      this.heroPose === 'slam'
        ? Math.sin(poseP * Math.PI) * 18
        : this.heroPose === 'uppercut'
        ? Math.sin(poseP * Math.PI) * 10
        : this.heroPose === 'cast'
        ? Math.sin(poseP * Math.PI) * 4
        : 0;
    const poseSpinRot = this.heroPose === 'spin' ? poseP * Math.PI * 2 : 0;
    const poseLean =
      this.heroPose === 'lunge'
        ? 0.28 * Math.sin(poseP * Math.PI)
        : this.heroPose === 'uppercut'
        ? -0.22 * Math.sin(poseP * Math.PI)
        : this.heroPose === 'slam'
        ? poseP < 0.5 ? -0.18 * (poseP * 2) : 0.24 * ((poseP - 0.5) * 2)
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

    const isAttacking = this.swingTimer > 0 || this.dashTimer > 0 || poseActive;
    const isWalkingFrame = this.pMoveAmp > 0.25 && Math.sin(this.pBob) > 0;
    const activeHeroKey = isAttacking ? 'heroAttack' : isWalkingFrame ? 'heroWalk' : 'hero';
    const heroSprite = getLoadedSprite(activeHeroKey) ?? getLoadedSprite('hero');
    const heroFlashKey = getLoadedSprite(activeHeroKey) ? activeHeroKey : 'hero';
    const facingLeft = Math.cos(this.pFacing) < -0.15;
    const invulnBlink = this.invulnTimer > 0.08 && Math.floor(this.elapsed * 18) % 2 === 0;
    // Snappy cubic swing curve: anticipation windup -> explosive whip-through -> soft settle
    const swingProg = this.swingTimer > 0 ? Math.max(0, Math.min(1, 1 - this.swingTimer / 0.22)) : 0;
    const swingEase = swingProg < 0.22
      ? -0.35 * (swingProg / 0.22)
      : -0.35 + (1 - Math.pow(1 - (swingProg - 0.22) / 0.78, 3)) * 1.35;
    const blockElapsed = Math.max(0, this.elapsed - this.blockStartTime);
    const blockSpring = this.blocking ? Math.min(1, blockElapsed / 0.09) : 0;
    const blockBrace = this.blocking ? 1 + Math.sin(blockSpring * Math.PI) * 0.08 : 1;

    ctx.save();
    if (invulnBlink) ctx.globalAlpha = 0.55;
    ctx.translate(Math.round(this.px), Math.round(this.py + 13 - bob - poseJumpY));
    if (facingLeft) {
      ctx.scale(-1, 1);
    }
    if (heroSprite) {
      const targetH = isAttacking ? 58 : 56;
      const dw = Math.round((heroSprite.width / heroSprite.height) * targetH);
      const breath = 1 + Math.sin(this.elapsed * 3.8) * 0.022;
      const waddle = isAttacking || this.blocking ? 0 : Math.sin(this.pBob) * 0.072 * this.pMoveAmp;
      const swingLean = this.swingTimer > 0 ? 0.16 * swingEase : 0;
      const slamSquash = this.heroPose === 'slam' && poseP > 0.72 ? Math.sin(((poseP - 0.72) / 0.28) * Math.PI) : 0;
      const blockSquashX = this.blocking ? 1.07 * blockBrace : 1;
      const blockSquashY = this.blocking ? 0.93 / Math.max(0.95, blockBrace * 0.98) : 1;
      const stretchX = ((this.dashTimer > 0 || this.heroPose === 'lunge' ? 1.18 : (2 - breath) - bob * 0.015) + slamSquash * 0.2) * blockSquashX;
      const stretchY = ((this.dashTimer > 0 || this.heroPose === 'lunge' ? 0.86 : breath + bob * 0.015) - slamSquash * 0.16) * blockSquashY;
      ctx.rotate(waddle + swingLean + poseLean + (this.dashTimer > 0 ? 0.2 : 0) + (this.blocking ? -0.1 : 0));
      ctx.scale(stretchX, stretchY);
      ctx.drawImage(heroSprite, Math.round(-dw / 2), Math.round(-targetH), dw, targetH);
      if (this.hitFlash > 0) {
        ctx.globalAlpha = 0.65;
        ctx.drawImage(
          this.getWhiteSilhouette(heroFlashKey, heroSprite),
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

    // Draw authentic Pixel 2D weapon sprite anchored right to Hero's hand with crisp smear arc
    const handOffsetX = isAttacking ? (facingLeft ? -11 : 11) : (facingLeft ? -6 : 6);
    const handOffsetY = isAttacking ? 6 : (heroSprite ? 5 : 0);
    const swing = this.swingTimer > 0 ? this.swingAngleOffset * (1 - swingEase * 0.92) : 0;
    const wSpriteKey =
      this.save.weapon === 'sword'
        ? 'weaponSword'
        : this.save.weapon === 'bow'
        ? 'weaponBow'
        : 'weaponStaff';
    const wSprite = getLoadedSprite(wSpriteKey);
    const weaponAngle = this.pFacing + swing + poseSpinRot + poseLean * 1.4;

    // Crisp tapered weapon motion smear ribbon while swinging melee/staff
    if (this.swingTimer > 0 && swingProg > 0.16 && swingProg < 0.85 && this.save.weapon !== 'bow') {
      const smearFade = Math.sin(((swingProg - 0.16) / 0.69) * Math.PI);
      const smearColor = this.heroPoseTierRank >= 1 ? this.heroPoseColor : '#FFF3CC';
      const smearR = this.save.weapon === 'staff' ? 32 : 34;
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
    ctx.translate(Math.round(this.px + handOffsetX), Math.round(this.py - bob - handOffsetY - poseJumpY));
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
    if (wSprite) {
      const rotOffset = this.save.weapon === 'bow' ? 0 : Math.PI / 4;
      ctx.rotate(weaponAngle + rotOffset);
      const sz = this.save.weapon === 'staff' ? 30 : 28;
      ctx.drawImage(wSprite, Math.round(-sz * 0.22), Math.round(-sz * 0.78), sz, sz);
    } else {
      drawWeaponOnHero(ctx, this.save.weapon, this.pFacing + poseSpinRot, swing);
    }
    ctx.restore();

    // Spring-animated Weapon-adaptive Block Shield Arc with crisp parry-ready glint!
    if (this.blocking) {
      ctx.save();
      ctx.translate(this.px, this.py + 2);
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

  private drawPet(ctx: CanvasRenderingContext2D, pet: CaughtPet) {
    const hop = Math.abs(Math.sin(this.petBob + this.elapsed * 3.2));
    const bob = hop * 3.5;
    ctx.fillStyle = 'rgba(20, 26, 20, 0.22)';
    ctx.beginPath();
    ctx.ellipse(this.petX, this.petY + 11, 13 * (1 - hop * 0.14), 5.2 * (1 - hop * 0.14), 0, 0, Math.PI * 2);
    ctx.fill();

    const custom = getLoadedSprite(pet.species);
    if (custom) {
      const targetH =
        pet.species === 'golem'
          ? 50
          : pet.species === 'fox'
          ? 44
          : pet.species === 'sheep'
          ? 42
          : pet.species === 'mushroom'
          ? 38
          : 36;
      const dw = Math.round((custom.width / custom.height) * targetH);
      const sqY = 0.94 + hop * 0.12;
      const sqX = 2 - sqY;
      ctx.save();
      ctx.translate(Math.round(this.petX), Math.round(this.petY + 12 - bob));
      if (this.px < this.petX - 18) ctx.scale(-1, 1);
      ctx.rotate(Math.sin(this.petBob + this.elapsed * 3.2) * 0.06);
      ctx.scale(sqX, sqY);
      ctx.drawImage(custom, Math.round(-dw / 2), Math.round(-targetH), dw, targetH);
      ctx.restore();
    } else {
      const sp = getMonsterSprite(pet.species, true, 1.5);
      ctx.drawImage(sp, Math.round(this.petX - sp.width / 2), Math.round(this.petY - sp.height / 2 - bob));
    }

    // Floating cozy heart / music note / twilight Zzz emote bubble above companion pet
    if (this.petEmote) {
      const ratio = Math.max(0, this.petEmote.life / this.petEmote.maxLife);
      const ey = this.petY - 38 - (1 - ratio) * 14;
      ctx.save();
      ctx.globalAlpha = Math.min(1, ratio * 2.2);
      ctx.font = 'bold 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#2A170C';
      ctx.fillText(this.petEmote.glyph, Math.round(this.petX + 1), Math.round(ey + 1));
      ctx.fillStyle = this.petEmote.color;
      ctx.fillText(this.petEmote.glyph, Math.round(this.petX), Math.round(ey));
      ctx.restore();
    }
  }

  private drawMonster(ctx: CanvasRenderingContext2D, m: ActiveMonster) {
    // Windup telegraph ground danger ring (like softer Dimraeth!)
    if (m.state === 'windup') {
      ctx.save();
      ctx.fillStyle = 'rgba(235, 76, 76, 0.28)';
      ctx.strokeStyle = '#FF5C5C';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (m.species === 'fox') {
        ctx.arc(m.x, m.y, 26, 0, Math.PI * 2);
      } else {
        ctx.arc(m.x + Math.cos(m.attackAngle) * 24, m.y + Math.sin(m.attackAngle) * 24, 34, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    const hop = Math.abs(Math.sin(m.bobPhase));
    const bob = hop * 3.8;
    const custom = getLoadedSprite(m.species);

    ctx.fillStyle = 'rgba(20, 26, 20, 0.26)';
    ctx.beginPath();
    ctx.ellipse(m.x, m.y + 12, m.radius * (custom ? 1.02 : 0.85) * (1 - hop * 0.12), 6, 0, 0, Math.PI * 2);
    ctx.fill();

    let topY = m.y - 16;

    if (custom) {
      const baseH =
        m.species === 'golem'
          ? 62
          : m.species === 'fox'
          ? 50
          : m.species === 'sheep'
          ? 48
          : m.species === 'mushroom'
          ? 45
          : 44;
      const targetH = Math.round(baseH * (m.boss ? 1.52 : m.elite ? 1.18 : 1));
      const dw = Math.round((custom.width / custom.height) * targetH);
      topY = Math.round(m.y + 14 - targetH - bob);

      // Majestic glowing ring beneath Forest / Cavern Boss
      if (m.boss) {
        const isCavBoss = m.bossId === 'cavern';
        ctx.save();
        ctx.strokeStyle = isCavBoss
          ? `rgba(255, 71, 105, ${0.65 + Math.sin(this.elapsed * 6) * 0.25})`
          : `rgba(255, 198, 92, ${0.55 + Math.sin(this.elapsed * 5) * 0.25})`;
        ctx.lineWidth = isCavBoss ? 3.2 : 2.5;
        ctx.beginPath();
        ctx.ellipse(m.x, m.y + 12, isCavBoss ? 40 : 34, isCavBoss ? 16 : 13, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Face player only during combat/windup; face movement direction while idle wandering
      const faceLeft =
        m.state === 'idle'
          ? m.homeX < m.x - 6
          : Math.abs(m.vx) > 20
          ? m.vx < 0
          : this.px < m.x - 4;
      const sqY = m.state === 'windup' ? 0.84 : m.state === 'attack' ? 1.12 : 0.94 + hop * 0.1;
      const sqX = 2 - sqY;
      const lungeLean = m.state === 'attack' ? 0.2 : m.state === 'windup' ? -0.1 : 0;

      ctx.save();
      ctx.translate(Math.round(m.x), Math.round(m.y + 14 - bob));
      if (faceLeft) ctx.scale(-1, 1);
      ctx.rotate(Math.sin(m.bobPhase) * 0.055 + lungeLean);
      ctx.scale(sqX, sqY);
      ctx.drawImage(custom, Math.round(-dw / 2), Math.round(-targetH), dw, targetH);
      // Distinct Ruby-Crystal Magma Armor overlay for Hỏa Giáp Cự Thú
      if (m.boss && m.bossId === 'cavern') {
        ctx.globalAlpha = 0.35;
        ctx.drawImage(
          this.getTintedSilhouette(m.species, custom, '#FF3E5E'),
          Math.round(-dw / 2),
          Math.round(-targetH),
          dw,
          targetH
        );
        ctx.globalAlpha = 1;
        // Glowing magma core chest crystal
        ctx.fillStyle = '#FFE082';
        ctx.fillRect(-6, -Math.round(targetH * 0.48), 12, 10);
        ctx.fillStyle = '#FF5C40';
        ctx.fillRect(-4, -Math.round(targetH * 0.46), 8, 6);
        // Ruby horns
        ctx.fillStyle = '#FF4769';
        ctx.fillRect(-Math.round(dw * 0.28), -targetH - 12, 9, 16);
        ctx.fillRect(Math.round(dw * 0.28) - 9, -targetH - 12, 9, 16);
        ctx.fillStyle = '#FFC2D1';
        ctx.fillRect(-Math.round(dw * 0.28) + 2, -targetH - 10, 3, 10);
        ctx.fillRect(Math.round(dw * 0.28) - 7, -targetH - 10, 3, 10);
      }
      if (m.hitFlash > 0) {
        ctx.globalAlpha = 0.65;
        ctx.drawImage(
          this.getWhiteSilhouette(m.species, custom),
          Math.round(-dw / 2),
          Math.round(-targetH),
          dw,
          targetH
        );
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    } else {
      const scale = m.elite ? 2.4 : m.species === 'golem' ? 2.3 : 2;
      const sp = getMonsterSprite(m.species, false, scale);
      topY = Math.round(m.y - sp.height / 2 - bob);
      ctx.drawImage(sp, Math.round(m.x - sp.width / 2), topY);
      if (m.hitFlash > 0) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.beginPath();
        ctx.arc(m.x, m.y - bob, m.radius * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // HP Bar
    const ratio = Math.max(0, m.hp / m.maxHp);
    const barW = 36;
    ctx.fillStyle = '#261D19';
    ctx.fillRect(m.x - barW / 2 - 1, topY - 9, barW + 2, 6);
    ctx.fillStyle = ratio <= 0.42 ? '#FF75A0' : '#E05A47';
    ctx.fillRect(m.x - barW / 2, topY - 8, Math.round(barW * ratio), 4);

    // Elite gold crown marker positioned cleanly above HP bar
    if (m.elite) {
      ctx.fillStyle = '#FFD166';
      ctx.fillRect(m.x - 6, topY - 17, 12, 4);
      ctx.fillRect(m.x - 6, topY - 20, 3, 3);
      ctx.fillRect(m.x - 1.5, topY - 21, 3, 4);
      ctx.fillRect(m.x + 3, topY - 20, 3, 3);
    }

    // Bouncing heart indicator when catchable (stacked cleanly above crown/bar)
    if (ratio <= 0.42) {
      const hy = topY - (m.elite ? 30 : 21) - Math.abs(Math.sin(this.elapsed * 6)) * 5;
      ctx.fillStyle = '#FF5C8D';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('♥', m.x, hy);
    }

    if (m.state === 'stunned') {
      ctx.fillStyle = '#FFE066';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦', m.x + Math.cos(this.elapsed * 8) * 14, topY - (m.elite ? 22 : 14));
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
  }

  private drawDrop(ctx: CanvasRenderingContext2D, d: WorldDrop) {
    const bob = Math.sin(this.elapsed * 5 + d.id) * 2.5;
    const x = Math.round(d.x);
    const y = Math.round(d.y + bob);

    if (d.kind === 'card' && d.card) {
      const color = d.card.tier === 'legend' ? '#FFD166' : d.card.tier === 'epic' ? '#D39BFF' : d.card.tier === 'rare' ? '#7EC4FF' : '#E8E5DC';
      ctx.fillStyle = `${color}44`;
      ctx.fillRect(x - 3, y - 48, 6, 48); // Loot beam!
      ctx.fillStyle = '#261D19';
      ctx.fillRect(x - 8, y - 10, 16, 20);
      ctx.fillStyle = color;
      ctx.fillRect(x - 6, y - 8, 12, 16);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x - 3, y - 4, 6, 6);
    } else if (d.kind === 'gold') {
      ctx.fillStyle = '#261D19';
      ctx.fillRect(x - 5, y - 5, 10, 10);
      ctx.fillStyle = '#FFD166';
      ctx.fillRect(x - 4, y - 4, 8, 8);
    } else if (d.kind === 'seed') {
      ctx.fillStyle = '#261D19';
      ctx.fillRect(x - 5, y - 5, 10, 10);
      ctx.fillStyle = '#7CE68D';
      ctx.fillRect(x - 4, y - 4, 8, 8);
    } else if (d.kind === 'dust') {
      ctx.fillStyle = '#D39BFF';
      ctx.fillRect(x - 4, y - 4, 8, 8);
    } else if (d.kind === 'heart_orb') {
      ctx.fillStyle = '#FF5C8D';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('♥', x, y + 4);
    } else {
      ctx.fillStyle = '#261D19';
      ctx.fillRect(x - 5, y - 6, 10, 12);
      ctx.fillStyle = '#5FD18B';
      ctx.fillRect(x - 4, y - 4, 8, 9);
    }
  }

  private drawSlashes(ctx: CanvasRenderingContext2D) {
    for (const s of this.slashes) {
      const alpha = Math.max(0, s.life / s.maxLife);
      const prog = 1 - alpha;
      const tr = s.tierRank ?? 0;
      const isEpic = tr >= 2;
      const isLegend = tr >= 3;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(s.x, s.y);

      if (s.kind === 'heal') {
        // Multi-ring rotating lotus bloom (6 -> 10 petals on Epic/Legend)
        const r = s.radius * (0.45 + prog * 0.65);
        const petals = isLegend ? 10 : isEpic ? 8 : 6;
        ctx.save();
        ctx.rotate(s.angle + prog * 1.5);
        if (isEpic) ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < petals; i += 1) {
          const a = (i / petals) * Math.PI * 2;
          ctx.fillStyle =
            i % 3 === 0 && isLegend
              ? 'rgba(255, 232, 132, 0.5)'
              : i % 2 === 0
              ? 'rgba(132, 232, 154, 0.48)'
              : 'rgba(255, 198, 224, 0.48)';
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, r * 0.36, r * 0.16, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        ctx.strokeStyle = isLegend ? '#FFE885' : '#9CF0A6';
        ctx.lineWidth = (3.5 + tr * 0.6) * alpha + 1;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
        ctx.stroke();
        if (isEpic) {
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([7, 7]);
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.08, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      } else if (s.kind === 'spin') {
        // Swirling vortex blades (3 -> 5 on Epic/Legend) + counter-rotating rune ring
        const bladeCount = isLegend ? 5 : isEpic ? 4 : 3;
        const baseRot = s.angle + prog * Math.PI * (2.6 + tr * 0.35);
        if (isEpic) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = isLegend ? 'rgba(255,220,120,0.45)' : `${s.color}66`;
          ctx.lineWidth = 10 * alpha + 2;
          ctx.beginPath();
          ctx.arc(0, 0, s.radius * (0.76 + prog * 0.22), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        for (let i = 0; i < bladeCount; i += 1) {
          const a = baseRot + (i / bladeCount) * Math.PI * 2;
          ctx.strokeStyle = i === 0 ? '#FFFFFF' : isLegend && i % 2 === 1 ? '#FFE082' : s.color;
          ctx.lineWidth = (9 - (i % 3) * 1.5 + tr * 0.8) * alpha + 2;
          ctx.beginPath();
          ctx.arc(0, 0, s.radius * (0.7 + prog * 0.26), a, a + 1.45);
          ctx.stroke();
        }
        if (isEpic) {
          ctx.save();
          ctx.rotate(-prog * Math.PI * 1.8);
          ctx.strokeStyle = isLegend ? '#FFE885' : '#FFFFFF';
          ctx.lineWidth = 2.2;
          ctx.setLineDash([10, 8]);
          ctx.beginPath();
          ctx.arc(0, 0, s.radius * (0.9 + prog * 0.16), 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      } else if (s.kind === 'meteor') {
        // Falling boulder/seed meteor with blazing comet tail then double shockwave crater
        const impactT = 0.34;
        if (prog < impactT) {
          const fall = prog / impactT;
          ctx.fillStyle = `rgba(38, 22, 12, ${0.2 + fall * 0.42})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, s.radius * (0.95 - fall * 0.45), s.radius * 0.42 * (0.95 - fall * 0.45), 0, 0, Math.PI * 2);
          ctx.fill();
          const meteorY = -(1 - fall) * 175;
          // Fiery comet tail
          if (tr >= 1) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const tailG = ctx.createLinearGradient(0, meteorY - 75, 0, meteorY + 6);
            tailG.addColorStop(0, 'rgba(255,140,40,0)');
            tailG.addColorStop(1, isLegend ? 'rgba(255,228,120,0.9)' : 'rgba(255,130,50,0.75)');
            ctx.fillStyle = tailG;
            ctx.beginPath();
            ctx.moveTo(-18, meteorY);
            ctx.lineTo(0, meteorY - 82 - tr * 14);
            ctx.lineTo(18, meteorY);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
          ctx.fillStyle = isLegend ? '#FFD166' : '#FF9C4D';
          ctx.beginPath();
          ctx.arc(0, meteorY, 18 + tr * 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#5C3A21';
          ctx.beginPath();
          ctx.arc(-2, meteorY - 1, 13 + tr * 1.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFF2A8';
          ctx.beginPath();
          ctx.arc(-5, meteorY - 4, 5 + tr * 0.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const boomP = (prog - impactT) / (1 - impactT);
          ctx.globalAlpha = Math.max(0, 1 - boomP);
          if (isEpic && boomP < 0.3) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const fg = ctx.createRadialGradient(0, 0, 4, 0, 0, s.radius * 0.85);
            fg.addColorStop(0, 'rgba(255,232,160,0.48)');
            fg.addColorStop(1, 'rgba(255,140,40,0)');
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.arc(0, 0, s.radius * 0.9, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.strokeStyle = isLegend ? '#FFF2A8' : '#FFD166';
          ctx.lineWidth = (7 + tr * 1.4) * (1 - boomP) + 1.5;
          ctx.beginPath();
          ctx.ellipse(0, 0, s.radius * (0.3 + boomP * 0.85), s.radius * 0.62 * (0.3 + boomP * 0.85), 0, 0, Math.PI * 2);
          ctx.stroke();
          if (tr >= 1) {
            ctx.strokeStyle = '#FF9C4D';
            ctx.lineWidth = 4 * (1 - boomP) + 1;
            ctx.beginPath();
            ctx.ellipse(0, 0, s.radius * (0.15 + boomP * 1.1), s.radius * 0.72 * (0.15 + boomP * 1.1), 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(217, 167, 74, 0.34)';
          ctx.beginPath();
          ctx.ellipse(0, 0, s.radius * (0.25 + boomP * 0.65), s.radius * 0.48 * (0.25 + boomP * 0.65), 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (s.kind === 'nova') {
        // Jagged flame star ring + counter-rotating white-gold core + heatwave ring
        const outerR = s.radius * (0.35 + prog * (0.82 + tr * 0.08));
        const innerR = outerR * 0.56;
        if (isEpic) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = 'rgba(255, 160, 60, 0.65)';
          ctx.lineWidth = 8 * alpha + 2;
          ctx.beginPath();
          ctx.arc(0, 0, outerR * 1.12, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.save();
        ctx.rotate((s.seed ?? 0) * 0.1 + prog * 0.55);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        const spikes = isLegend ? 18 : 14;
        for (let i = 0; i < spikes * 2; i += 1) {
          const rr = i % 2 === 0 ? outerR : innerR;
          const a = (i / (spikes * 2)) * Math.PI * 2;
          if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
          else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        if (tr >= 1) {
          ctx.save();
          ctx.rotate(-prog * 1.2);
          ctx.fillStyle = '#FFF2A8';
          ctx.beginPath();
          for (let i = 0; i < 16; i += 1) {
            const rr = i % 2 === 0 ? innerR * 1.05 : innerR * 0.45;
            const a = (i / 16) * Math.PI * 2;
            if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
            else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          ctx.fillStyle = '#FFF099';
          ctx.beginPath();
          ctx.arc(0, 0, innerR * (0.9 - prog * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (s.kind === 'vine') {
        // Coiling green vine tendrils (3 -> 5 lanes on Epic/Legend) with glowing blossoms
        ctx.rotate(s.angle);
        const reach = s.radius * Math.min(1, prog * 2.1);
        const halfLanes = isEpic ? 2 : 1;
        for (let lane = -halfLanes; lane <= halfLanes; lane += 1) {
          ctx.strokeStyle = lane === 0 ? '#358044' : isLegend && Math.abs(lane) === 2 ? '#FFE082' : '#5AB864';
          ctx.lineWidth = lane === 0 ? 5.5 + tr * 0.5 : 3.5;
          ctx.beginPath();
          ctx.moveTo(6, lane * 5);
          const steps = 6;
          for (let k = 1; k <= steps; k += 1) {
            const t = k / steps;
            const px = 6 + reach * t;
            const wave = Math.sin(t * Math.PI * 3 + lane * 1.4 + (s.seed ?? 0)) * (10 + lane * 2.5);
            ctx.lineTo(px, lane * 13 * t + wave);
          }
          ctx.stroke();
          ctx.fillStyle = isEpic && lane % 2 === 0 ? '#FFB8D6' : '#8CF096';
          for (let k = 2; k <= 5; k += 2) {
            const t = k / steps;
            const lx = 6 + reach * t;
            const ly = lane * 13 * t + Math.sin(t * Math.PI * 3 + lane * 1.4 + (s.seed ?? 0)) * 10;
            ctx.beginPath();
            ctx.ellipse(lx, ly - 5, 5 + (isEpic ? 1 : 0), 2.8, -0.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (s.kind === 'spirit') {
        // Radiant 8-point + counter-rotating 4-point arcane star + rune halo
        const r = s.radius * (0.4 + prog * (0.74 + tr * 0.08));
        if (isEpic) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const sg = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.25);
          sg.addColorStop(0, 'rgba(255,255,255,0.65)');
          sg.addColorStop(1, 'rgba(118,181,255,0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.save();
        ctx.rotate(prog * 0.9);
        ctx.fillStyle = isLegend ? '#FFE885' : s.color;
        ctx.beginPath();
        for (let i = 0; i < 8; i += 1) {
          const rr = i % 2 === 0 ? r : r * 0.24;
          const a = (i / 8) * Math.PI * 2;
          if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
          else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        if (tr >= 1) {
          ctx.save();
          ctx.rotate(-prog * 1.3 + Math.PI / 4);
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          for (let i = 0; i < 8; i += 1) {
            const rr = i % 2 === 0 ? r * 0.72 : r * 0.18;
            const a = (i / 8) * Math.PI * 2;
            if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
            else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
        ctx.stroke();
        if (isEpic) {
          ctx.strokeStyle = isLegend ? '#FFE885' : s.color;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.12, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      } else if (s.kind === 'launch') {
        // Layered erupting earth spikes + upward shockwave crescent
        const spikeCount = isEpic ? 5 : 3;
        const half = Math.floor(spikeCount / 2);
        const spikeH = s.radius * (0.55 + tr * 0.08) * (1 - prog * 0.32);
        for (let i = -half; i <= half; i += 1) {
          const sx = i * (isEpic ? 15 : 20);
          const h = i === 0 ? spikeH : spikeH * (Math.abs(i) === 1 ? 0.74 : 0.52);
          ctx.fillStyle = i === 0 ? (isLegend ? '#FFE082' : '#C98F36') : '#8A6030';
          ctx.beginPath();
          ctx.moveTo(sx - 9, 8);
          ctx.lineTo(sx, 8 - h);
          ctx.lineTo(sx + 9, 8);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = '#FFE082';
        ctx.lineWidth = (4 + tr * 0.8) * alpha + 1.5;
        ctx.beginPath();
        ctx.arc(0, 4, s.radius * (0.68 + prog * 0.18), Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else if (s.kind === 'dash') {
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
      } else if (s.kind === 'ring' || s.kind === 'parry') {
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.kind === 'parry' ? 6 : 5;
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * (1.15 - alpha * 0.25), 0, Math.PI * 2);
        ctx.stroke();
      } else if (s.kind === 'boom') {
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * (1.1 - alpha * 0.4), 0, Math.PI * 2);
        ctx.fill();
      } else if (s.kind === 'thrust') {
        // Sharp tapered lance flash + stacked expanding shock rings
        ctx.rotate(s.angle);
        if (isEpic) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = isLegend ? 'rgba(255, 224, 122, 0.45)' : `${s.color}55`;
          ctx.beginPath();
          ctx.moveTo(4, -18 * alpha - 2);
          ctx.lineTo(s.radius + 24, 0);
          ctx.lineTo(4, 18 * alpha + 2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.moveTo(8, -(10 + tr * 1.5) * alpha - 2);
        ctx.lineTo(s.radius + 14 + tr * 4, 0);
        ctx.lineTo(8, (10 + tr * 1.5) * alpha + 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(12, -4.5 * alpha);
        ctx.lineTo(s.radius + 8, 0);
        ctx.lineTo(12, 4.5 * alpha);
        ctx.closePath();
        ctx.fill();
        const ringCount = isLegend ? 3 : isEpic ? 2 : 1;
        for (let r = 0; r < ringCount; r += 1) {
          ctx.strokeStyle = r === 0 ? '#FFFFFF' : isLegend ? '#FFE885' : s.color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(24 + r * 22 + prog * 30, 0, 5, 13 + prog * 9 - r * 2, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        // Dynamic sweeping crescent arc slash scaled by tierRank!
        const startA = s.angle - s.spread / 2;
        const headA = startA + s.spread * Math.min(1, prog * 2.4 + 0.35);
        const tailA = startA + s.spread * Math.max(0, prog - 0.15) * 0.5;
        if (isEpic) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = isLegend ? 'rgba(255, 224, 122, 0.45)' : `${s.color}55`;
          ctx.lineWidth = (18 + tr * 3) * alpha + 4;
          ctx.beginPath();
          ctx.arc(0, 0, s.radius * 0.86, tailA, headA);
          ctx.stroke();
          ctx.restore();
        }
        ctx.strokeStyle = s.color;
        ctx.lineWidth = (11 + tr * 1.8) * alpha + 3;
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * 0.85, tailA, headA);
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = (3.5 + tr * 0.5) * alpha + 1;
        ctx.beginPath();
        ctx.arc(0, 0, s.radius * 0.88, tailA, headA);
        ctx.stroke();
        if (tr >= 1) {
          ctx.globalAlpha = alpha * 0.55;
          ctx.strokeStyle = isLegend ? '#FFE885' : s.color;
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.arc(0, 0, s.radius * 0.65, tailA, headA);
          ctx.stroke();
        }
        // Bright star flash racing along the slash leading edge for Epic/Legend!
        if (isEpic) {
          const tipX = Math.cos(headA) * s.radius * 0.87;
          const tipY = Math.sin(headA) * s.radius * 0.87;
          ctx.fillStyle = '#FFFFFF';
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc(tipX, tipY, 5 + tr, 0, Math.PI * 2);
          ctx.fill();
        }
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
      if (p.kind === 'capture_orb') {
        ctx.strokeStyle = 'rgba(255,180,210,0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 11 + Math.sin(this.elapsed * 14) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#FF5C8D';
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('♥', 0, 6);
      } else if (p.kind === 'arrow') {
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
        ctx.fillStyle = '#261D19';
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(2, -2, p.radius * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D) {
    const viewW = this.canvas.width / this.camZoom;
    const viewH = this.canvas.height / this.camZoom;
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
      ctx.font = t.big ? '800 13px "Plus Jakarta Sans", sans-serif' : '700 11px "Plus Jakarta Sans", sans-serif';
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
