import { createDailyQuests } from './daily';
import {
  AffixType,
  BossMaterialId,
  CardActionId,
  CardAffix,
  CardElement,
  CardRole,
  CardTier,
  CaughtPet,
  ComboCard,
  CookingRecipeId,
  CropId,
  DailyQuest,
  FarmPlot,
  FishId,
  MonsterSpecies,
  PassiveSkillId,
  PetSpecies,
  PlayerSave,
  RelicWeaponId,
  WeatherType,
  WeaponType,
  WoodId,
} from './types';
import { FISHES } from './fish';

export const WORLD_MIN_X = -540;
export const WORLD_WIDTH = 2160;
export const WORLD_HEIGHT = 1900;
export const MAX_COMBO_SLOTS = 10;
export const MAX_CARD_LEVEL = 10;
export const MAX_WEAPON_LEVEL = 5;

export function getUnlockedSlots(level: number): number {
  return Math.min(MAX_COMBO_SLOTS, Math.max(3, 2 + level));
}

export function getXpForNextLevel(level: number): number {
  return Math.round(80 + (level - 1) * 95 + Math.pow(level - 1, 1.5) * 26);
}

export function getMaxHp(level: number, cottageLevel: number, petBonusHp = 0, mealHpBonus = 0): number {
  return 100 + (level - 1) * 14 + (cottageLevel - 1) * 28 + petBonusHp + mealHpBonus;
}

export function getMaxStamina(level: number): number {
  return 100 + (level - 1) * 6;
}

export function getWeaponUpgradeCost(level: number): { gold: number; dust: number } {
  return {
    gold: Math.round(75 + (level - 1) * 95),
    dust: Math.round(20 + (level - 1) * 24),
  };
}

export function getWeaponDamageBonus(level: number): number {
  return (Math.max(1, Math.min(MAX_WEAPON_LEVEL, level)) - 1) * 6;
}

export const WEAPON_META: Record<
  WeaponType,
  {
    name: string;
    short: string;
    blockName: string;
    color: string;
    desc: string;
  }
> = {
  sword: {
    name: 'Iron Blade',
    short: 'Sword',
    blockName: 'Steel Guard',
    color: '#D4A373',
    desc: 'Balanced melee strikes with wide sweeps and sturdy blocking.',
  },
  bow: {
    name: 'Wind Bow',
    short: 'Bow',
    blockName: 'Gale Ward',
    color: '#6BBF73',
    desc: 'Agile ranged shots ideal for weakening monsters to tame.',
  },
  staff: {
    name: 'Leaf Staff',
    short: 'Staff',
    blockName: 'Verdant Veil',
    color: '#65AFFF',
    desc: 'Arcane blasts and support magic that boosts nearby crops.',
  },
};

export const ELEMENT_META: Record<
  CardElement,
  { name: string; color: string; bg: string; border: string; text: string }
> = {
  wind: { name: 'Wind', color: '#4FB098', bg: '#E3F7F2', border: '#54B8A0', text: '#175447' },
  earth: { name: 'Earth', color: '#C98F36', bg: '#FAF0DA', border: '#D49E48', text: '#5C3B0E' },
  nature: { name: 'Nature', color: '#4FA85A', bg: '#E6F7E8', border: '#5AB864', text: '#1D5726' },
  spirit: { name: 'Spirit', color: '#4D8CE8', bg: '#E5F0FF', border: '#5E9CF0', text: '#1A4380' },
  fire: { name: 'Fire', color: '#E8633A', bg: '#FFEBE4', border: '#F0754D', text: '#7A250E' },
};

export const ROLE_META: Record<CardRole, { name: string; desc: string }> = {
  attack: { name: 'Attack', desc: 'Core damage & crowd clearing' },
  control: { name: 'Control', desc: 'Stun, slow & pet-taming setup' },
  mobility: { name: 'Mobility', desc: 'Dash, reposition & dodge strikes' },
  support: { name: 'Support', desc: 'Healing & crop growth boost' },
  aura: { name: 'Aura', desc: 'Passive — radiates an aura while slotted' },
  passive: { name: 'Passive', desc: 'Passive — permanent stats while slotted' },
};

export function isPassiveCardAction(actionId: CardActionId): actionId is PassiveSkillId {
  return (
    actionId === 'aura_ember' ||
    actionId === 'aura_spring' ||
    actionId === 'aura_wind' ||
    actionId === 'pas_iron_guard' ||
    actionId === 'pas_combo_flow' ||
    actionId === 'pas_lucky_harvest'
  );
}

export interface ElementReactionMeta {
  a: CardElement;
  b: CardElement;
  name: string;
  bonusText: string;
  dmgMul: number;
  critBonus: number;
  color: string;
  impactKind: 'fire' | 'crack' | 'bloom' | 'wind';
}

export const ELEMENT_REACTIONS: ElementReactionMeta[] = [
  {
    a: 'nature',
    b: 'fire',
    name: 'Wildfire',
    bonusText: 'WILDFIRE! +35% DMG',
    dmgMul: 1.35,
    critBonus: 15,
    color: '#FF8547',
    impactKind: 'fire',
  },
  {
    a: 'wind',
    b: 'fire',
    name: 'Firestorm',
    bonusText: 'FIRESTORM! +25% DMG',
    dmgMul: 1.25,
    critBonus: 12,
    color: '#FFA24C',
    impactKind: 'fire',
  },
  {
    a: 'earth',
    b: 'wind',
    name: 'Sandstorm',
    bonusText: 'SANDSTORM! +25% DMG',
    dmgMul: 1.25,
    critBonus: 10,
    color: '#E6BA65',
    impactKind: 'crack',
  },
  {
    a: 'spirit',
    b: 'wind',
    name: 'Pierce',
    bonusText: 'PIERCE! +30% CRIT',
    dmgMul: 1.18,
    critBonus: 30,
    color: '#80BAFF',
    impactKind: 'wind',
  },
  {
    a: 'nature',
    b: 'earth',
    name: 'Thornbloom',
    bonusText: 'THORNBLOOM! +20% DMG',
    dmgMul: 1.2,
    critBonus: 10,
    color: '#7CE08A',
    impactKind: 'bloom',
  },
];

/** Struck in turn while attacking. The rest are always on, or wait to be called. */
export const isStrikeCard = (actionId: CardActionId): boolean => !isPassiveCardAction(actionId) && actionId !== 'sword_flight';

export function findElementReaction(
  prev: CardElement | null,
  next: CardElement
): ElementReactionMeta | null {
  if (!prev || prev === next) return null;
  return (
    ELEMENT_REACTIONS.find(
      (r) => (r.a === prev && r.b === next) || (r.a === next && r.b === prev)
    ) ?? null
  );
}

export interface CardActionMeta {
  id: CardActionId;
  name: string;
  tag: string;
  element: CardElement;
  role: CardRole;
  cooldown: number;
  dmgMul: number;
  staminaCost: number;
  accent: string;
  weaponNames: Record<WeaponType, string>;
  weaponEffects: Record<WeaponType, string>;
  synergyFrom?: { prev: CardActionId; bonusText: string; dmgMul: number; critBonus: number };
}

export const CARD_ACTIONS: Record<CardActionId, CardActionMeta> = {
  sword_flight: {
    id: 'sword_flight',
    name: 'Sword Flight',
    tag: 'Taught',
    element: 'wind',
    role: 'mobility',
    cooldown: 0.3,
    dmgMul: 0,
    staminaCost: 12,
    accent: '#5FC9A0',
    weaponNames: { sword: 'Sword Flight', bow: 'Sword Flight', staff: 'Sword Flight' },
    weaponEffects: {
      sword: 'Step onto a flying sword. Use it again to land',
      bow: 'Step onto a flying sword. Use it again to land',
      staff: 'Step onto a flying sword. Use it again to land',
    },
  },
  sweep: {
    id: 'sweep',
    name: 'Wide Sweep',
    tag: 'Basic',
    element: 'wind',
    role: 'attack',
    cooldown: 0.34,
    dmgMul: 1.0,
    staminaCost: 8,
    accent: '#E9C46A',
    weaponNames: { sword: 'Arc Slash', bow: 'Tri-Shot Fan', staff: 'Leaf Wave' },
    weaponEffects: {
      sword: 'Broad horizontal swing ahead',
      bow: 'Fires 3 fanned wind arrows',
      staff: 'Sweeps a wave of magic leaves',
    },
  },
  thrust: {
    id: 'thrust',
    name: 'Swift Thrust',
    tag: 'Speed',
    element: 'wind',
    role: 'attack',
    cooldown: 0.3,
    dmgMul: 1.25,
    staminaCost: 10,
    accent: '#F4A261',
    weaponNames: { sword: 'Piercing Lunge', bow: 'Gale Piercer', staff: 'Prism Bolt' },
    weaponEffects: {
      sword: 'Fast long thrust with light knockback',
      bow: 'Arrow pierces through every enemy',
      staff: 'Fires a straight piercing beam',
    },
    synergyFrom: {
      prev: 'launch',
      bonusText: 'Chain strike +40% crit',
      dmgMul: 1.15,
      critBonus: 40,
    },
  },
  launch: {
    id: 'launch',
    name: 'Sky Launch',
    tag: 'Control',
    element: 'earth',
    role: 'control',
    cooldown: 0.44,
    dmgMul: 1.15,
    staminaCost: 14,
    accent: '#E76F51',
    weaponNames: { sword: 'Rising Fang', bow: 'Gust Shot', staff: 'Spore Pillar' },
    weaponEffects: {
      sword: 'Throws foes into the air, where they take 25% more damage',
      bow: 'Throws the target into the air, where it takes 25% more damage',
      staff: 'A pillar throws the target up, where it takes 25% more damage',
    },
  },
  spin: {
    id: 'spin',
    name: 'Whirlwind',
    tag: 'AoE',
    element: 'spirit',
    role: 'attack',
    cooldown: 0.48,
    dmgMul: 1.32,
    staminaCost: 16,
    accent: '#F7B267',
    weaponNames: { sword: '360° Blade Spin', bow: 'Arrow Nova', staff: 'Petal Tempest' },
    weaponEffects: {
      sword: 'Spins around hitting nearby packs',
      bow: 'Fires 8 arrows in a full ring',
      staff: 'Summons a swirling leaf vortex',
    },
    synergyFrom: {
      prev: 'dash_strike',
      bonusText: 'Vortex boost +35% dmg',
      dmgMul: 1.35,
      critBonus: 15,
    },
  },
  dash_strike: {
    id: 'dash_strike',
    name: 'Dash Strike',
    tag: 'Gap Closer',
    element: 'wind',
    role: 'mobility',
    cooldown: 0.36,
    dmgMul: 1.2,
    staminaCost: 12,
    accent: '#72C2A8',
    weaponNames: { sword: 'Flash Cut', bow: 'Vault Shot', staff: 'Seed Blink' },
    weaponEffects: {
      sword: 'Lunges forward through enemies',
      bow: 'Backsteps and fires a counter shot',
      staff: 'Dashes while leaving arcane orbs',
    },
  },
  meteor_slam: {
    id: 'meteor_slam',
    name: 'Seedbreaker',
    tag: 'Heavy',
    element: 'earth',
    role: 'attack',
    cooldown: 0.56,
    dmgMul: 1.68,
    staminaCost: 20,
    accent: '#C97B63',
    weaponNames: { sword: 'Earth Slam', bow: 'Starfall Arrow', staff: 'Forest Meteor' },
    weaponEffects: {
      sword: 'Heavy slam, +25% seed drop',
      bow: 'Explodes on impact and stuns',
      staff: 'Calls a massive splashing burst',
    },
  },
  heal_bloom: {
    id: 'heal_bloom',
    name: 'Bloom Heal',
    tag: 'Support',
    element: 'nature',
    role: 'support',
    cooldown: 0.5,
    dmgMul: 0.85,
    staminaCost: 14,
    accent: '#84D98E',
    weaponNames: { sword: 'Forest Breath', bow: 'Gentle Breeze', staff: 'Healing Ring' },
    weaponEffects: {
      sword: 'Heals HP & sweeps nearby foes',
      bow: 'Heals HP & refreshes stamina',
      staff: 'Big heal + accelerates nearby crops',
    },
  },
  bind_vine: {
    id: 'bind_vine',
    name: 'Binding Vine',
    tag: 'Taming',
    element: 'nature',
    role: 'control',
    cooldown: 0.44,
    dmgMul: 0.95,
    staminaCost: 12,
    accent: '#56AB91',
    weaponNames: { sword: 'Root Snare', bow: 'Vine Arrow', staff: 'Creeping Grip' },
    weaponEffects: {
      sword: 'Slows foes for easier pet capture',
      bow: 'Fires tangling vines from afar',
      staff: 'Locks enemies in front of you',
    },
  },
  spirit_burst: {
    id: 'spirit_burst',
    name: 'Spirit Burst',
    tag: 'Crit',
    element: 'spirit',
    role: 'attack',
    cooldown: 0.46,
    dmgMul: 1.5,
    staminaCost: 16,
    accent: '#76B5FF',
    weaponNames: { sword: 'Soul Wave', bow: 'Focus Shot', staff: 'Spirit Orb' },
    weaponEffects: {
      sword: 'Projects a mid-range blade wave',
      bow: 'High-crit precision arrow',
      staff: 'Arcane orb detonates on contact',
    },
    synergyFrom: {
      prev: 'thrust',
      bonusText: 'Burst +35% dmg',
      dmgMul: 1.35,
      critBonus: 20,
    },
  },
  ember_nova: {
    id: 'ember_nova',
    name: 'Ember Nova',
    tag: 'Ultimate',
    element: 'fire',
    role: 'attack',
    cooldown: 0.58,
    dmgMul: 1.85,
    staminaCost: 22,
    accent: '#FF7D4D',
    weaponNames: { sword: 'Judgment Ring', bow: 'Dragon Volley', staff: 'Hearth Nova' },
    weaponEffects: {
      sword: 'Massive ring of fire around you',
      bow: 'Fires 5 piercing flame arrows',
      staff: 'Huge fireball explodes in area',
    },
    synergyFrom: {
      prev: 'bind_vine',
      bonusText: 'Wildfire +45% dmg',
      dmgMul: 1.45,
      critBonus: 25,
    },
  },
  aura_ember: {
    id: 'aura_ember',
    name: 'Ember Aura',
    tag: 'Aura',
    element: 'fire',
    role: 'aura',
    cooldown: 0,
    dmgMul: 0,
    staminaCost: 0,
    accent: '#FF7D3B',
    weaponNames: { sword: 'Ember Aura', bow: 'Ember Aura', staff: 'Ember Aura' },
    weaponEffects: {
      sword: 'Slotted: scorches foes within 110px every 1.2s · +crit dmg',
      bow: 'Slotted: scorches foes within 110px every 1.2s · +crit dmg',
      staff: 'Slotted: scorches foes within 110px every 1.2s · +crit dmg',
    },
  },
  aura_spring: {
    id: 'aura_spring',
    name: 'Spring Aura',
    tag: 'Aura',
    element: 'nature',
    role: 'aura',
    cooldown: 0,
    dmgMul: 0,
    staminaCost: 0,
    accent: '#6CE08A',
    weaponNames: { sword: 'Spring Aura', bow: 'Spring Aura', staff: 'Spring Aura' },
    weaponEffects: {
      sword: 'Slotted: regens HP every 4s · +stamina recovery',
      bow: 'Slotted: regens HP every 4s · +stamina recovery',
      staff: 'Slotted: regens HP every 4s · +stamina recovery',
    },
  },
  aura_wind: {
    id: 'aura_wind',
    name: 'Gale Aura',
    tag: 'Aura',
    element: 'wind',
    role: 'aura',
    cooldown: 0,
    dmgMul: 0,
    staminaCost: 0,
    accent: '#6CE6D2',
    weaponNames: { sword: 'Gale Aura', bow: 'Gale Aura', staff: 'Gale Aura' },
    weaponEffects: {
      sword: 'Slotted: +move speed · -dash CD · wider loot magnet',
      bow: 'Slotted: +move speed · -dash CD · wider loot magnet',
      staff: 'Slotted: +move speed · -dash CD · wider loot magnet',
    },
  },
  pas_iron_guard: {
    id: 'pas_iron_guard',
    name: 'Iron Guard',
    tag: 'Passive',
    element: 'earth',
    role: 'passive',
    cooldown: 0,
    dmgMul: 0,
    staminaCost: 0,
    accent: '#E5B24C',
    weaponNames: { sword: 'Iron Guard', bow: 'Iron Guard', staff: 'Iron Guard' },
    weaponEffects: {
      sword: 'Slotted: reduced damage taken · wider parry window',
      bow: 'Slotted: reduced damage taken · wider parry window',
      staff: 'Slotted: reduced damage taken · wider parry window',
    },
  },
  pas_combo_flow: {
    id: 'pas_combo_flow',
    name: 'Combo Flow',
    tag: 'Passive',
    element: 'spirit',
    role: 'passive',
    cooldown: 0,
    dmgMul: 0,
    staminaCost: 0,
    accent: '#76B5FF',
    weaponNames: { sword: 'Combo Flow', bow: 'Combo Flow', staff: 'Combo Flow' },
    weaponEffects: {
      sword: 'Slotted: +crit chance per hit streak · -card cooldowns',
      bow: 'Slotted: +crit chance per hit streak · -card cooldowns',
      staff: 'Slotted: +crit chance per hit streak · -card cooldowns',
    },
  },
  pas_lucky_harvest: {
    id: 'pas_lucky_harvest',
    name: 'Lucky Harvest',
    tag: 'Passive',
    element: 'nature',
    role: 'passive',
    cooldown: 0,
    dmgMul: 0,
    staminaCost: 0,
    accent: '#FFE066',
    weaponNames: { sword: 'Lucky Harvest', bow: 'Lucky Harvest', staff: 'Lucky Harvest' },
    weaponEffects: {
      sword: 'Slotted: +gold & dust drops · +taming speed',
      bow: 'Slotted: +gold & dust drops · +taming speed',
      staff: 'Slotted: +gold & dust drops · +taming speed',
    },
  },
};

export function getCardSlotCooldown(actionId: CardActionId): number {
  switch (actionId) {
    case 'aura_ember':
    case 'aura_spring':
    case 'aura_wind':
    case 'pas_iron_guard':
    case 'pas_combo_flow':
    case 'pas_lucky_harvest':
      return 0;
    case 'ember_nova':
      return 4.6;
    case 'meteor_slam':
      return 4.0;
    case 'heal_bloom':
      return 5.2;
    case 'spirit_burst':
      return 2.8;
    case 'spin':
      return 2.6;
    case 'bind_vine':
      return 3.0;
    case 'launch':
      return 2.1;
    case 'dash_strike':
      return 1.8;
    case 'sword_flight':
      return 1.5;
    case 'thrust':
      return 1.25;
    case 'sweep':
    default:
      return 0.7;
  }
}

export const TIER_META: Record<
  CardTier,
  { name: string; color: string; bg: string; border: string; powerMul: number; affixCount: number; salvageDust: number }
> = {
  common: { name: 'Common', color: '#D6D3CD', bg: '#3B3A36', border: '#6C6961', powerMul: 1.0, affixCount: 1, salvageDust: 10 },
  rare: { name: 'Rare', color: '#7EC4FF', bg: '#1F3448', border: '#4D96D8', powerMul: 1.18, affixCount: 2, salvageDust: 24 },
  epic: { name: 'Epic', color: '#D39BFF', bg: '#342246', border: '#9B5DE5', powerMul: 1.38, affixCount: 3, salvageDust: 55 },
  legend: { name: 'Legendary', color: '#FFD166', bg: '#4A3615', border: '#E9B44C', powerMul: 1.62, affixCount: 4, salvageDust: 110 },
};

export const AFFIX_META: Record<AffixType, { label: string; min: number; max: number; unit: string }> = {
  dmg_pct: { label: 'Damage', min: 6, max: 18, unit: '%' },
  crit_pct: { label: 'Crit Rate', min: 4, max: 14, unit: '%' },
  speed_pct: { label: 'Attack Speed', min: 5, max: 15, unit: '%' },
  lifesteal: { label: 'Lifesteal', min: 2, max: 6, unit: ' HP' },
  seed_drop: { label: 'Seed Drop', min: 8, max: 22, unit: '%' },
  catch_bonus: { label: 'Taming Speed', min: 6, max: 18, unit: '%' },
  stamina_gain: { label: 'Stamina Regen', min: 3, max: 9, unit: '' },
  area_pct: { label: 'Area Size', min: 8, max: 22, unit: '%' },
};

const ALL_AFFIXES = Object.keys(AFFIX_META) as AffixType[];
/** Everything that turns up by chance: what a master teaches does not. */
const ALL_ACTIONS = (Object.keys(CARD_ACTIONS) as CardActionId[]).filter((id) => id !== 'sword_flight');

let idCounter = 1;
export function createUid(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter}_${Math.random().toString(36).slice(2, 6)}`;
}

export function rollAffix(tier: CardTier, exclude: AffixType[] = []): CardAffix {
  const pool = ALL_AFFIXES.filter((t) => !exclude.includes(t));
  const type = pool[Math.floor(Math.random() * pool.length)] ?? ALL_AFFIXES[0];
  const meta = AFFIX_META[type];
  const tierBoost = tier === 'legend' ? 1.45 : tier === 'epic' ? 1.25 : tier === 'rare' ? 1.1 : 1.0;
  const raw = meta.min + Math.random() * (meta.max - meta.min);
  const value = Math.round(raw * tierBoost);
  return { id: createUid('af'), type, value, locked: false };
}

export function generateCard(forcedAction?: CardActionId, forcedTier?: CardTier): ComboCard {
  let tier: CardTier = forcedTier ?? 'common';
  if (!forcedTier) {
    const r = Math.random();
    if (r < 0.04) tier = 'legend';
    else if (r < 0.16) tier = 'epic';
    else if (r < 0.45) tier = 'rare';
    else tier = 'common';
  }
  const actionId = forcedAction ?? ALL_ACTIONS[Math.floor(Math.random() * ALL_ACTIONS.length)];
  const count = TIER_META[tier].affixCount;
  const affixes: CardAffix[] = [];
  const used: AffixType[] = [];
  for (let i = 0; i < count; i += 1) {
    const af = rollAffix(tier, used);
    used.push(af.type);
    affixes.push(af);
  }
  return { uid: createUid('card'), actionId, tier, level: 1, affixes };
}

export function getCardMilestoneBonus(card: ComboCard): { dmgMul: number; critBonus: number; label: string | null } {
  if (card.level >= 9) return { dmgMul: 1.24, critBonus: 12, label: 'Tier +9: +24% dmg · +12% crit' };
  if (card.level >= 6) return { dmgMul: 1.15, critBonus: 7, label: 'Tier +6: +15% dmg · +7% crit' };
  if (card.level >= 3) return { dmgMul: 1.08, critBonus: 4, label: 'Tier +3: +8% dmg · +4% crit' };
  return { dmgMul: 1.0, critBonus: 0, label: null };
}

export function getCardPowerMultiplier(card: ComboCard): number {
  const milestone = getCardMilestoneBonus(card);
  return TIER_META[card.tier].powerMul * (1 + (Math.min(MAX_CARD_LEVEL, card.level) - 1) * 0.11) * milestone.dmgMul;
}

export function getNextTier(tier: CardTier): CardTier | null {
  if (tier === 'common') return 'rare';
  if (tier === 'rare') return 'epic';
  if (tier === 'epic') return 'legend';
  return null;
}

export function findMergeCandidates(cards: ComboCard[], target: ComboCard): ComboCard[] {
  if (!getNextTier(target.tier)) return [];
  return cards.filter(
    (c) => c.uid !== target.uid && !c.locked && c.actionId === target.actionId && c.tier === target.tier
  );
}

export function getCardUpgradeCost(card: ComboCard): { gold: number; dust: number } {
  const tierScale = card.tier === 'legend' ? 2.1 : card.tier === 'epic' ? 1.6 : card.tier === 'rare' ? 1.25 : 1;
  return {
    gold: Math.round((28 + card.level * 26) * tierScale),
    dust: Math.round((14 + card.level * 12) * tierScale),
  };
}

export function getCardRerollCost(card: ComboCard): { gold: number; dust: number } {
  const lockedCount = card.affixes.filter((a) => a.locked).length;
  return { gold: 20 + lockedCount * 25, dust: 15 + lockedCount * 18 };
}

export const MONSTER_META: Record<
  MonsterSpecies,
  {
    name: string;
    role: string;
    ability: string;
    hp: number;
    dmg: number;
    speed: number;
    radius: number;
    xp: number;
    gold: number;
    seed: CropId;
    petBonusDmg: number;
    petBonusHp: number;
    color: string;
  }
> = {
  slime: {
    name: 'Leaf Slime',
    role: 'Gardener & Healer',
    ability: 'Waters nearby crops and gently restores HP while hunting.',
    hp: 62, dmg: 9, speed: 62, radius: 17, xp: 22, gold: 12,
    seed: 'moon_berry', petBonusDmg: 4, petBonusHp: 18, color: '#63D297',
  },
  mushroom: {
    name: 'Spore Cap',
    role: 'Loot Collector',
    ability: 'Automatically scoops up nearby gold, seeds, and dropped cards.',
    hp: 78, dmg: 12, speed: 68, radius: 17, xp: 28, gold: 16,
    seed: 'gold_shroom', petBonusDmg: 6, petBonusHp: 14, color: '#E05A47',
  },
  fox: {
    name: 'Ember Fox',
    role: 'Ranged Striker',
    ability: 'Fires supportive firebolts at enemies you engage.',
    hp: 94, dmg: 16, speed: 88, radius: 18, xp: 36, gold: 22,
    seed: 'ember_flower', petBonusDmg: 10, petBonusHp: 10, color: '#F48C3B',
  },
  sheep: {
    name: 'Cloud Sheep',
    role: 'Soft Guardian',
    ability: 'Reduces incoming damage and expands max HP.',
    hp: 105, dmg: 13, speed: 58, radius: 20, xp: 34, gold: 20,
    seed: 'moon_berry', petBonusDmg: 5, petBonusHp: 30, color: '#9BC8F5',
  },
  golem: {
    name: 'Moss Golem',
    role: 'Stun Bruiser',
    ability: 'Slams the ground to stun nearby monsters in battle.',
    hp: 155, dmg: 22, speed: 50, radius: 23, xp: 60, gold: 38,
    seed: 'moss_fruit', petBonusDmg: 11, petBonusHp: 38, color: '#9DA59A',
  },
  bat: {
    name: 'Cave Bat',
    role: 'Swift Biter',
    ability: 'Bites nearby monsters and brings a little health back to you.',
    hp: 66, dmg: 14, speed: 104, radius: 16, xp: 32, gold: 18,
    seed: 'ember_flower', petBonusDmg: 9, petBonusHp: 12, color: '#A85C48',
  },
  wisp: {
    name: 'Wisp',
    role: 'Spell Caster',
    ability: 'Throws spirit orbs that slow monsters down.',
    hp: 82, dmg: 17, speed: 54, radius: 17, xp: 44, gold: 26,
    seed: 'moon_berry', petBonusDmg: 12, petBonusHp: 16, color: '#86D3F5',
  },
  otter: {
    name: 'River Otter',
    role: 'Stone Skipper',
    ability: 'Skips stones at monsters and swims with you on its back.',
    hp: 80, dmg: 13, speed: 86, radius: 17, xp: 34, gold: 21,
    seed: 'moon_berry', petBonusDmg: 8, petBonusHp: 16, color: '#A8683C',
  },
  goat: {
    name: 'Mountain Goat',
    role: 'Cliff Climber',
    ability: 'Butts monsters away and climbs cliffs with you on its back.',
    hp: 118, dmg: 18, speed: 74, radius: 20, xp: 46, gold: 29,
    seed: 'moss_fruit', petBonusDmg: 10, petBonusHp: 24, color: '#E6D8B4',
  },
  hawk: {
    name: 'Storm Hawk',
    role: '',
    ability: '',
    hp: 120, dmg: 20, speed: 96, radius: 34, xp: 70, gold: 44,
    seed: 'ember_flower', petBonusDmg: 0, petBonusHp: 0, color: '#5C86A0',
  },
  crab: { name: 'Lantern Crab', role: '', ability: '', hp: 62, dmg: 13, speed: 74, radius: 20, xp: 26, gold: 15, seed: 'gold_shroom', petBonusDmg: 0, petBonusHp: 0, color: '#3FA79A' },
  jelly: { name: 'Bell Jelly', role: '', ability: '', hp: 48, dmg: 12, speed: 46, radius: 18, xp: 25, gold: 14, seed: 'moon_berry', petBonusDmg: 0, petBonusHp: 0, color: '#C98BE0' },
  puffer: { name: 'Thorn Puffer', role: '', ability: '', hp: 54, dmg: 14, speed: 82, radius: 19, xp: 27, gold: 15, seed: 'ember_flower', petBonusDmg: 0, petBonusHp: 0, color: '#F2862E' },
  shark: { name: 'Sicklefin', role: '', ability: '', hp: 92, dmg: 19, speed: 150, radius: 25, xp: 46, gold: 28, seed: 'ember_flower', petBonusDmg: 0, petBonusHp: 0, color: '#2E4A6E' },
};

/** `growHours` is in hours of the game day, for a crop that is kept watered. */
export const CROP_META: Record<
  CropId,
  { name: string; growHours: number; sellPrice: number; dustReward: number; healValue: number; color: string }
> = {
  moon_berry: { name: 'Moon Berry', growHours: 12, sellPrice: 40, dustReward: 10, healValue: 25, color: '#5B9DF9' },
  gold_shroom: { name: 'Gold Shroom', growHours: 24, sellPrice: 70, dustReward: 18, healValue: 35, color: '#F3C95B' },
  ember_flower: { name: 'Ember Flower', growHours: 36, sellPrice: 115, dustReward: 30, healValue: 45, color: '#F9704F' },
  moss_fruit: { name: 'Moss Fruit', growHours: 48, sellPrice: 170, dustReward: 45, healValue: 60, color: '#7DD181' },
};

export interface CookingRecipe {
  id: CookingRecipeId;
  name: string;
  desc: string;
  durationSec: number;
  crops: Partial<Record<CropId, number>>;
  fish: Partial<Record<FishId, number>>;
  dmgPct: number;
  hpBonus: number;
  catchBonus: number;
  speedPct: number;
  color: string;
}

export const COOKING_RECIPES: CookingRecipe[] = [
  {
    id: 'berry_pie',
    name: 'Moonberry Pie',
    desc: '+15% Taming Speed & +12% Move Speed',
    durationSec: 120,
    crops: { moon_berry: 1 },
    fish: {},
    dmgPct: 0,
    hpBonus: 12,
    catchBonus: 15,
    speedPct: 12,
    color: '#73B4F5',
  },
  {
    id: 'shroom_stew',
    name: 'Golden Shroom Stew',
    desc: '+35 Max HP & +12% Damage',
    durationSec: 150,
    crops: { gold_shroom: 1 },
    fish: { golden_carp: 1 },
    dmgPct: 12,
    hpBonus: 35,
    catchBonus: 0,
    speedPct: 0,
    color: '#F3C95B',
  },
  {
    id: 'ember_skewer',
    name: 'Ember Spice Skewer',
    desc: '+22% Damage & +8% Move Speed',
    durationSec: 150,
    crops: { ember_flower: 1 },
    fish: { koi_flower: 1 },
    dmgPct: 22,
    hpBonus: 0,
    catchBonus: 0,
    speedPct: 8,
    color: '#FF7D4D',
  },
  {
    id: 'moon_sashimi',
    name: 'Moonlit Sashimi',
    desc: '+45 Max HP, +18% Damage & +15% Taming',
    durationSec: 180,
    crops: { moon_berry: 1 },
    fish: { moon_fish: 1 },
    dmgPct: 18,
    hpBonus: 45,
    catchBonus: 15,
    speedPct: 10,
    color: '#9AD4FF',
  },
];

export const COTTAGE_UPGRADES: Array<{ level: number; name: string; cost: number; plots: number; bonus: string; wood?: Partial<Record<WoodId, number>> }> = [
  { level: 1, name: 'Cozy Cottage', cost: 0, plots: 6, bonus: 'Humble hearth & garden' },
  { level: 2, name: 'Timber Lodge', cost: 160, plots: 8, bonus: '+28 Max HP · +2 farm plots' },
  { level: 3, name: 'Blossom Manor', cost: 340, wood: { pine: 9 }, plots: 10, bonus: '+56 Max HP · +4 farm plots' },
  { level: 4, name: 'Hearth Keep', cost: 620, wood: { pine: 9, maple: 8 }, plots: 12, bonus: '+84 Max HP · +6 farm plots' },
];

/** How much slower a dry crop grows. */
export const DRY_GROWTH = 0.35;

/** Hours until a crop is ripe if nothing changes, weather aside. */
export function getHoursToRipe(plot: FarmPlot): number {
  return plot.cropId ? Math.ceil(((1 - plot.progress) * CROP_META[plot.cropId].growHours) / (plot.watered ? 1 : DRY_GROWTH)) : 0;
}

export function getFarmPlotPosition(index: number): { x: number; y: number } {
  const col = index % 4;
  const row = Math.floor(index / 4);
  return { x: 280 + col * 62, y: 620 + row * 60 };
}

/** The beds that touch this one, out of the first `open`. */
export function getBedsBeside(index: number, open: number): number[] {
  const col = index % 4;
  return [col > 0 ? index - 1 : -1, col < 3 ? index + 1 : -1, index - 4, index + 4].filter((i) => i >= 0 && i < open);
}

export function createInitialSave(): PlayerSave {
  const starter1 = generateCard('sweep', 'common');
  const starter2 = generateCard('launch', 'rare');
  const starter3 = generateCard('thrust', 'common');
  const starter4 = generateCard('bind_vine', 'common');
  const starter5 = generateCard('heal_bloom', 'rare');
  const starterAura = generateCard('aura_ember', 'rare');
  const starterPassive = generateCard('pas_iron_guard', 'common');

  const preset1: Array<string | null> = Array(MAX_COMBO_SLOTS).fill(null);
  preset1[0] = starter1.uid;
  preset1[1] = starter2.uid;
  preset1[2] = starter3.uid;

  const preset2: Array<string | null> = Array(MAX_COMBO_SLOTS).fill(null);
  preset2[0] = starter4.uid;
  preset2[1] = starter5.uid;
  preset2[2] = starter1.uid;

  const starterPet: CaughtPet = {
    uid: createUid('pet'),
    species: 'slime',
    nickname: 'Sprout Slime',
    level: 1,
    bond: 20,
    traits: ['cuddly' as const],
    bonusDmg: MONSTER_META.slime.petBonusDmg,
    bonusHp: MONSTER_META.slime.petBonusHp,
  };

  const plots: FarmPlot[] = Array.from({ length: 12 }, (_, idx) => ({
    id: idx,
    cropId: idx === 0 ? 'moon_berry' : idx === 1 ? 'gold_shroom' : null,
    progress: idx === 0 ? 1 : idx === 1 ? 0.55 : 0,
    watered: idx === 0 || idx === 1,
  }));

  return {
    version: 1,
    level: 1,
    xp: 0,
    gold: 120,
    dust: 45,
    hp: getMaxHp(1, 1, starterPet.bonusHp),
    potions: 3,
    heartOrbs: 6,
    cottageLevel: 1,
    weapon: 'sword',
    weaponLevels: { sword: 1, bow: 1, staff: 1 },
    activeMealBuff: null,
    controlMode: 'auto_combo',
    activePreset: 0,
    presets: [preset1, preset2],
    cards: [starter1, starter2, starter3, starter4, starter5, starterAura, starterPassive],
    pets: [starterPet],
    team: [starterPet.uid],
    activePetUid: starterPet.uid,
    seeds: { moon_berry: 3, gold_shroom: 2, ember_flower: 1, moss_fruit: 0 },
    harvested: { moon_berry: 1, gold_shroom: 0, ember_flower: 0, moss_fruit: 0 },
    plots,
    tutorial: 0,
    monstersDefeated: 0,
    petsCaught: 1,
    perfectBlocks: 0,
    dayCount: 1,
    timeOfDay: 0.28,
    weather: 'sunny',
    fishCaught: Object.fromEntries(FISHES.map((id) => [id, 0])) as Record<FishId, number>,
    dailyQuests: createDailyQuests(1),
    bossDefeats: 0,
    heroName: 'Wayfarer',
    heroTint: '#F2C864',
    presetNames: ['Deck 1 · Hunt', 'Deck 2 · Tame'],
    caughtSpecies: ['slime'],
    caughtFishSpecies: [],
    unlockedPassives: ['aura_ember'],
    activeAura: 'aura_ember',
    cavernBossDefeats: 0,
    frostBossDefeats: 0,
    nightMiniBossDefeats: 0,
    bossMaterials: { ember_core: 0, frost_core: 0, moonfang_shard: 0 },
    unlockedRelics: [],
    equippedRelic: { sword: null, bow: null, staff: null },
    language: 'en',
  };
}

export const HERO_TINTS: Array<{ id: string; label: string; color: string }> = [
  { id: '#F2C864', label: 'Sun Gold', color: '#F2C864' },
  { id: '#74D176', label: 'Forest Leaf', color: '#74D176' },
  { id: '#7EC4FF', label: 'River Blue', color: '#7EC4FF' },
  { id: '#FF92B7', label: 'Blossom', color: '#FF92B7' },
  { id: '#D39BFF', label: 'Moon Violet', color: '#D39BFF' },
  { id: '#FF8562', label: 'Hearth Ember', color: '#FF8562' },
];

export interface WeatherMetaEntry {
  label: string;
  cropMul: number;
  spawnRateMul: number;
  eliteBonus: number;
  aggroMul: number;
  effectHint: string;
}

export const WEATHER_META: Record<WeatherType, WeatherMetaEntry> = {
  sunny: {
    label: 'Sunny',
    cropMul: 1.15,
    spawnRateMul: 1.0,
    eliteBonus: 0,
    aggroMul: 1.0,
    effectHint: 'Crops +15%',
  },
  autumn: {
    label: 'Autumn Wind',
    cropMul: 1.05,
    spawnRateMul: 1.1,
    eliteBonus: 0.04,
    aggroMul: 1.04,
    effectHint: 'Crops +5% · Spawns +10%',
  },
  rain: {
    label: 'Rain',
    cropMul: 1.35,
    spawnRateMul: 1.2,
    eliteBonus: 0.05,
    aggroMul: 1.05,
    effectHint: 'Auto-waters crops · +35% growth',
  },
  snow: {
    label: 'Snow',
    cropMul: 0.65,
    spawnRateMul: 1.15,
    eliteBonus: 0.08,
    aggroMul: 1.08,
    effectHint: 'Chills crops -35% · More Sheep & Golems',
  },
  fog: {
    label: 'Fog',
    cropMul: 0.85,
    spawnRateMul: 1.4,
    eliteBonus: 0.12,
    aggroMul: 0.76,
    effectHint: 'Crops -15% · More spawns, lower aggro',
  },
};

export type DayPhaseId = 'dawn' | 'day' | 'sunset' | 'dusk' | 'night';

export interface DayPhaseInfo {
  id: DayPhaseId;
  label: string;
  cropMul: number;
  spawnRateMul: number;
  eliteBonus: number;
  aggroMul: number;
  speedMul: number;
  isNight: boolean;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Shared smooth dusk/night/dawn darkness curve (0 = full day, 0.86 = deep moonlit night). */
export function getEveningGlowValue(timeOfDay: number): number {
  const t = ((timeOfDay % 1) + 1) % 1;
  // Gradual velvety sunrise (0.06 -> 0.26)
  if (t >= 0.06 && t < 0.26) return (1 - smoothstep(0.06, 0.26, t)) * 0.86;
  // Pure crystal-clear sunlit daylight (0.26 -> 0.56)
  if (t >= 0.26 && t < 0.56) return 0;
  // Luminous golden Sunset / Chiều Tà (0.56 -> 0.74 stays gently bright at max 0.26!)
  if (t >= 0.56 && t < 0.74) return smoothstep(0.56, 0.74, t) * 0.26;
  // Dusk deepening smoothly into dark moonlit sapphire night (0.74 -> 0.85 reaches 0.86)
  if (t >= 0.74 && t < 0.85) return 0.26 + smoothstep(0.74, 0.85, t) * 0.6;
  // Deep moonlit night (0.85 -> 0.06)
  return 0.86;
}

export function getDayPhase(timeOfDay: number): DayPhaseInfo {
  const t = ((timeOfDay % 1) + 1) % 1;
  if (t >= 0.06 && t < 0.26) {
    return { id: 'dawn', label: 'Dawn', cropMul: 1.12, spawnRateMul: 1.0, eliteBonus: 0.0, aggroMul: 0.95, speedMul: 0.96, isNight: false };
  }
  if (t >= 0.26 && t < 0.56) {
    return { id: 'day', label: 'Day', cropMul: 1.22, spawnRateMul: 1.0, eliteBonus: 0.0, aggroMul: 1.0, speedMul: 1.0, isNight: false };
  }
  if (t >= 0.56 && t < 0.74) {
    return { id: 'sunset', label: 'Sunset', cropMul: 1.05, spawnRateMul: 1.12, eliteBonus: 0.04, aggroMul: 1.06, speedMul: 1.02, isNight: false };
  }
  if (t >= 0.74 && t < 0.85) {
    return { id: 'dusk', label: 'Dusk', cropMul: 0.92, spawnRateMul: 1.28, eliteBonus: 0.08, aggroMul: 1.14, speedMul: 1.05, isNight: false };
  }
  return { id: 'night', label: 'Night', cropMul: 0.72, spawnRateMul: 1.55, eliteBonus: 0.16, aggroMul: 1.24, speedMul: 1.1, isNight: true };
}

export { FISH_META } from './fish';

export interface PetEvolutionTier {
  stage: 1 | 2;
  reqLevel: number;
  reqBond: number;
  bonusDmg: number;
  bonusHp: number;
  auraColor: string;
}

export const PET_EVOLUTION_REQUIREMENTS: Record<1 | 2, PetEvolutionTier> = {
  1: { stage: 1, reqLevel: 3, reqBond: 60, bonusDmg: 8, bonusHp: 22, auraColor: '#7CE8FF' },
  2: { stage: 2, reqLevel: 6, reqBond: 80, bonusDmg: 16, bonusHp: 42, auraColor: '#FFD166' },
};

export const PET_EVOLVED_META: Record<
  PetSpecies,
  { titles: [string, string, string]; titlesVi: [string, string, string]; skills: [string, string, string]; skillsVi: [string, string, string] }
> = {
  slime: {
    titles: ['Sprout Slime', 'Dewy Slime', 'Elder Meadow Slime'],
    titlesVi: ['Slime Mầm', 'Slime Sương Mai', 'Slime Cổ Đại'],
    skills: ['Waters crops & gentle heal', 'Auto-waters + double heal pulse', 'Cleansing spring wave & shield'],
    skillsVi: ['Tưới cây & hồi máu nhẹ', 'Tưới nhanh + hồi máu gấp đôi', 'Sóng suối hồi phục & tạo khiên'],
  },
  mushroom: {
    titles: ['Spore Cap', 'Lantern Shroom', 'Astral Mycelium'],
    titlesVi: ['Nấm Bào Tử', 'Nấm Đèn Lồng', 'Nấm Tinh Vân'],
    skills: ['Pulls nearby loot drops', 'Wider magnet + bonus gold', 'Magnetic burst + stun spores'],
    skillsVi: ['Hút vật phẩm gần bạn', 'Hút xa hơn + thêm vàng', 'Hút toàn vùng + bào tử choáng'],
  },
  fox: {
    titles: ['Ember Fox', 'Blaze Kitsune', 'Moonfire Ninetail'],
    titlesVi: ['Cáo Lửa', 'Kitsune Rực Cháy', 'Cửu Vĩ Nguyệt Hỏa'],
    skills: ['Fires flame bolts at foes', 'Twin burning firebolts', 'Piercing moonfire barrage'],
    skillsVi: ['Bắn tia lửa vào quái', 'Bắn đôi tia lửa thiêu đốt', 'Loạt cầu nguyệt hỏa xuyên phá'],
  },
  sheep: {
    titles: ['Cloud Sheep', 'Frost Wool', 'Aurora Ram'],
    titlesVi: ['Cừu Mây', 'Cừu Băng Tuyết', 'Dương Cực Quang'],
    skills: ['Restores hero stamina', 'Stamina surge + frost slow', 'Aurora barrier + area chill'],
    skillsVi: ['Hồi thể lực cho bạn', 'Hồi thể lực mạnh + làm chậm', 'Khiên cực quang + đóng băng vùng'],
  },
  golem: {
    titles: ['Moss Golem', 'Crystal Titan', 'Ancient Colossus'],
    titlesVi: ['Golem Rêu', 'Titan Tinh Thể', 'Cự Thần Cổ Đại'],
    skills: ['Heavy melee slam', 'Quake slam + brief stun', 'Titan shockwave + iron guard'],
    skillsVi: ['Đập đất sát thương nặng', 'Chấn địa + làm choáng ngắn', 'Sóng xung kích + giáp thép'],
  },
  bat: {
    titles: ['Cave Bat', 'Dusk Wing', 'Night Monarch'],
    titlesVi: ['Dơi Hang', 'Dơi Hoàng Hôn', 'Chúa Tể Đêm'],
    skills: ['Bites and returns some health', 'Stronger bite, more health', 'Bites two monsters at once'],
    skillsVi: ['Cắn quái, hồi ít máu cho bạn', 'Cắn đau hơn, hồi nhiều hơn', 'Cắn hai quái cùng lúc'],
  },
  wisp: {
    titles: ['Wisp', 'Lantern Wisp', 'Starlight'],
    titlesVi: ['Đốm Linh', 'Đốm Đèn Lồng', 'Ánh Sao'],
    skills: ['Throws a slowing orb', 'Two orbs', 'Three piercing orbs'],
    skillsVi: ['Ném cầu làm chậm', 'Ném hai cầu', 'Ném ba cầu xuyên quái'],
  },
  otter: {
    titles: ['River Otter', 'Rapids Otter', 'Otter of the Falls'],
    titlesVi: ['Rái Cá Sông', 'Rái Cá Ghềnh', 'Rái Cá Thác Lớn'],
    skills: ['Throws a stone that skips to a second monster', 'The stone skips to three', 'The stone skips to five'],
    skillsVi: ['Ném đá nảy sang con thứ hai', 'Đá nảy qua ba con', 'Đá nảy qua năm con'],
  },
  goat: {
    titles: ['Mountain Goat', 'Crag Goat', 'Lord of the Peaks'],
    titlesVi: ['Dê Núi', 'Dê Vách Đá', 'Chúa Đỉnh Núi'],
    skills: ['Butts a monster far away', 'Butts harder and dazes', 'Bowls over everything near'],
    skillsVi: ['Húc quái văng xa', 'Húc mạnh hơn, làm choáng', 'Húc văng cả đám xung quanh'],
  },
};

export const BOSS_MATERIAL_META: Record<BossMaterialId, { name: string; nameVi: string; color: string; source: string }> = {
  ember_core: { name: 'Ember Core', nameVi: 'Lõi Hỏa Diệm', color: '#FF6B4A', source: 'Emberclaw Behemoth' },
  frost_core: { name: 'Frost Core', nameVi: 'Lõi Băng Tâm', color: '#6CD4FF', source: 'Glacier Warden' },
  moonfang_shard: { name: 'Moonfang Shard', nameVi: 'Mảnh Nanh Trăng', color: '#B494FF', source: 'Moonfang Alpha (Night)' },
};

export interface RelicWeaponMeta {
  id: RelicWeaponId;
  weapon: WeaponType;
  name: string;
  nameVi: string;
  color: string;
  dmgBonus: number;
  critBonus: number;
  passiveText: string;
  passiveTextVi: string;
  goldCost: number;
  materials: Partial<Record<BossMaterialId, number>>;
}

export const RELIC_WEAPONS: Record<RelicWeaponId, RelicWeaponMeta> = {
  ember_blade: {
    id: 'ember_blade',
    weapon: 'sword',
    name: 'Emberfang Relic',
    nameVi: 'Thần Kiếm Hỏa Nha',
    color: '#FF7D4D',
    dmgBonus: 18,
    critBonus: 10,
    passiveText: 'Ignites enemies on every 3rd hit',
    passiveTextVi: 'Thiêu đốt quái mỗi 3 đòn chém',
    goldCost: 220,
    materials: { ember_core: 1, moonfang_shard: 1 },
  },
  glacier_bow: {
    id: 'glacier_bow',
    weapon: 'bow',
    name: 'Glacier Gale Bow',
    nameVi: 'Cung Hàn Băng',
    color: '#6CD4FF',
    dmgBonus: 15,
    critBonus: 14,
    passiveText: 'Chills & slows hit targets',
    passiveTextVi: 'Gây lạnh và làm chậm mục tiêu',
    goldCost: 220,
    materials: { frost_core: 1, moonfang_shard: 1 },
  },
  storm_staff: {
    id: 'storm_staff',
    weapon: 'staff',
    name: 'Astral Conduit Staff',
    nameVi: 'Trượng Tinh Vân',
    color: '#B494FF',
    dmgBonus: 16,
    critBonus: 12,
    passiveText: '+20% Stamina regen & bonus elemental mark',
    passiveTextVi: '+20% hồi thể lực & tăng lực phản ứng hệ',
    goldCost: 240,
    materials: { ember_core: 1, frost_core: 1 },
  },
};

export interface PassiveSkillMeta {
  id: PassiveSkillId;
  name: string;
  kind: 'aura' | 'passive';
  element: CardElement;
  color: string;
  goldCost: number;
  dustCost: number;
  shortStat: string;
  desc: string;
}

export const PASSIVE_SKILLS: PassiveSkillMeta[] = [
  { id: 'aura_ember', name: 'Ember Aura', kind: 'aura', element: 'fire', color: '#FF7D3B', goldCost: 0, dustCost: 0, shortStat: 'Burn 110px · +12% Crit DMG', desc: 'Scorches monsters inside your ember ring every 1.2s and amplifies crit hits.' },
  { id: 'aura_spring', name: 'Spring Aura', kind: 'aura', element: 'nature', color: '#6CE08A', goldCost: 110, dustCost: 30, shortStat: 'Heal 3% HP/4s · +18% Stamina', desc: 'Gently restores HP over time and speeds up stamina recovery.' },
  { id: 'aura_wind', name: 'Gale Aura', kind: 'aura', element: 'wind', color: '#6CE6D2', goldCost: 100, dustCost: 26, shortStat: '+14% Speed · -15% Dash CD', desc: 'Move faster, dodge sooner, and pull loot from a wider radius.' },
  { id: 'pas_iron_guard', name: 'Iron Guard', kind: 'passive', element: 'earth', color: '#E5B24C', goldCost: 100, dustCost: 28, shortStat: '-18% DMG Taken · Wider Parry', desc: 'Permanent passive: reduces damage taken and widens perfect block timing.' },
  { id: 'pas_combo_flow', name: 'Combo Flow', kind: 'passive', element: 'spirit', color: '#76B5FF', goldCost: 140, dustCost: 40, shortStat: '+12% Crit/5 hits · -10% Card CD', desc: 'Permanent passive: builds crit chance on hit streaks up to +36%.' },
  { id: 'pas_lucky_harvest', name: 'Lucky Harvest', kind: 'passive', element: 'nature', color: '#FFE066', goldCost: 120, dustCost: 32, shortStat: '+20% Gold/Dust · +10% Taming', desc: 'Permanent passive: richer monster drops and stronger Hemp Rope taming.' },
];
