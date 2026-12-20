import {
  AffixType,
  CardActionId,
  CardAffix,
  CardElement,
  CardRole,
  CardTier,
  ComboCard,
  CropId,
  DailyQuest,
  FarmPlot,
  FishId,
  MonsterSpecies,
  PlayerSave,
  WeatherType,
  WeaponType,
  WorldNpc,
} from './types';

export const WORLD_WIDTH = 1560;
export const WORLD_HEIGHT = 960;
export const MAX_COMBO_SLOTS = 10;
export const MAX_CARD_LEVEL = 10;

export function getUnlockedSlots(level: number): number {
  return Math.min(MAX_COMBO_SLOTS, Math.max(3, 2 + level));
}

export function getXpForNextLevel(level: number): number {
  return Math.round(60 + (level - 1) * 45 + Math.pow(level - 1, 1.35) * 18);
}

export function getMaxHp(level: number, cottageLevel: number, petBonusHp = 0): number {
  return 100 + (level - 1) * 14 + (cottageLevel - 1) * 28 + petBonusHp;
}

export function getMaxStamina(level: number): number {
  return 100 + (level - 1) * 6;
}

export const WEAPON_META: Record<
  WeaponType,
  {
    name: string;
    short: string;
    blockName: string;
    color: string;
    baseDmg: number;
    range: number;
    speedMul: number;
    desc: string;
  }
> = {
  sword: {
    name: 'Kiếm Sắt',
    short: 'Kiếm',
    blockName: 'Khiên Thép',
    color: '#D4A373',
    baseDmg: 17,
    range: 70,
    speedMul: 1.0,
    desc: 'Cận chiến chắc tay, phạm vi quét rộng, chặn đòn bền.',
  },
  bow: {
    name: 'Cung Gió',
    short: 'Cung',
    blockName: 'Lá Chắn Gió',
    color: '#6BBF73',
    baseDmg: 14,
    range: 240,
    speedMul: 1.15,
    desc: 'Tầm xa cơ động, dễ rút máu quái để bắt pet.',
  },
  staff: {
    name: 'Trượng Lá',
    short: 'Trượng',
    blockName: 'Vòng Bảo Hộ Lá',
    color: '#65AFFF',
    baseDmg: 15,
    range: 205,
    speedMul: 0.96,
    desc: 'Sát thương phép & hỗ trợ, làm cây gần nhà lớn nhanh.',
  },
};

export const ELEMENT_META: Record<
  CardElement,
  { name: string; color: string; bg: string; border: string; text: string }
> = {
  wind: { name: 'Gió', color: '#4FB098', bg: '#E3F7F2', border: '#54B8A0', text: '#175447' },
  earth: { name: 'Đất', color: '#C98F36', bg: '#FAF0DA', border: '#D49E48', text: '#5C3B0E' },
  nature: { name: 'Thiên Nhiên', color: '#4FA85A', bg: '#E6F7E8', border: '#5AB864', text: '#1D5726' },
  spirit: { name: 'Linh Hồn', color: '#4D8CE8', bg: '#E5F0FF', border: '#5E9CF0', text: '#1A4380' },
  fire: { name: 'Hỏa', color: '#E8633A', bg: '#FFEBE4', border: '#F0754D', text: '#7A250E' },
};

export const ROLE_META: Record<CardRole, { name: string; desc: string }> = {
  attack: { name: 'Tấn công', desc: 'Sát thương chính & dọn quái' },
  control: { name: 'Khống chế', desc: 'Choáng, trói chậm & hỗ trợ bắt pet' },
  mobility: { name: 'Cơ động', desc: 'Lướt áp sát, né đòn & đổi vị trí' },
  support: { name: 'Hỗ trợ', desc: 'Hồi máu & thúc cây trồng lớn nhanh' },
};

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
    name: 'Bùng Cháy',
    bonusText: 'BÙNG CHÁY! +35% ST',
    dmgMul: 1.35,
    critBonus: 15,
    color: '#FF8547',
    impactKind: 'fire',
  },
  {
    a: 'wind',
    b: 'fire',
    name: 'Lốc Lửa',
    bonusText: 'LỐC LỬA! +25% ST',
    dmgMul: 1.25,
    critBonus: 12,
    color: '#FFA24C',
    impactKind: 'fire',
  },
  {
    a: 'earth',
    b: 'wind',
    name: 'Bão Đá',
    bonusText: 'BÃO ĐÁ! +25% ST',
    dmgMul: 1.25,
    critBonus: 10,
    color: '#E6BA65',
    impactKind: 'crack',
  },
  {
    a: 'spirit',
    b: 'wind',
    name: 'Xuyên Phá',
    bonusText: 'XUYÊN PHÁ! +30% CM',
    dmgMul: 1.18,
    critBonus: 30,
    color: '#80BAFF',
    impactKind: 'wind',
  },
  {
    a: 'nature',
    b: 'earth',
    name: 'Rừng Gai',
    bonusText: 'RỪNG GAI! +20% ST',
    dmgMul: 1.2,
    critBonus: 10,
    color: '#7CE08A',
    impactKind: 'bloom',
  },
];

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
  cooldown: number; // cast interval
  dmgMul: number;
  staminaCost: number;
  accent: string;
  weaponNames: Record<WeaponType, string>;
  weaponEffects: Record<WeaponType, string>;
  synergyFrom?: { prev: CardActionId; bonusText: string; dmgMul: number; critBonus: number };
}

export const CARD_ACTIONS: Record<CardActionId, CardActionMeta> = {
  sweep: {
    id: 'sweep',
    name: 'Quét Ngang',
    tag: 'Cơ bản',
    element: 'wind',
    role: 'attack',
    cooldown: 0.34,
    dmgMul: 1.0,
    staminaCost: 8,
    accent: '#E9C46A',
    weaponNames: {
      sword: 'Chém Vòng Cung',
      bow: 'Bắn Tản 3 Tên',
      staff: 'Sóng Lá Quét',
    },
    weaponEffects: {
      sword: 'Chém ngang rộng phía trước',
      bow: 'Bắn 3 mũi tên hình quạt',
      staff: 'Quét làn sóng lá ma thuật',
    },
  },
  thrust: {
    id: 'thrust',
    name: 'Đâm Xuyên',
    tag: 'Tốc độ',
    element: 'wind',
    role: 'attack',
    cooldown: 0.3,
    dmgMul: 1.25,
    staminaCost: 10,
    accent: '#F4A261',
    weaponNames: {
      sword: 'Đâm Thẳng Xuyên',
      bow: 'Tên Xuyên Gió',
      staff: 'Tia Năng Lượng',
    },
    weaponEffects: {
      sword: 'Đâm nhanh tầm xa, đẩy lùi nhẹ',
      bow: 'Mũi tên bay xuyên mọi quái',
      staff: 'Bắn tia xuyên thẳng hàng',
    },
    synergyFrom: {
      prev: 'launch',
      bonusText: 'Liên kích +40% chí mạng',
      dmgMul: 1.15,
      critBonus: 40,
    },
  },
  launch: {
    id: 'launch',
    name: 'Hất Tung',
    tag: 'Khống chế',
    element: 'earth',
    role: 'control',
    cooldown: 0.44,
    dmgMul: 1.15,
    staminaCost: 14,
    accent: '#E76F51',
    weaponNames: {
      sword: 'Kiếm Hất Trời',
      bow: 'Tên Bật Gió',
      staff: 'Cột Nấm Nảy',
    },
    weaponEffects: {
      sword: 'Hất tung làm choáng ngắn',
      bow: 'Đẩy lùi và làm choáng quái',
      staff: 'Nổ sóng hất nhẹ diện nhỏ',
    },
  },
  spin: {
    id: 'spin',
    name: 'Xoay Tròn',
    tag: 'Diện rộng',
    element: 'spirit',
    role: 'attack',
    cooldown: 0.48,
    dmgMul: 1.32,
    staminaCost: 16,
    accent: '#F7B267',
    weaponNames: {
      sword: 'Lốc Kiếm 360°',
      bow: 'Mưa Tên Quanh Thân',
      staff: 'Bão Cánh Hoa',
    },
    weaponEffects: {
      sword: 'Chém xoay quanh thân trúng cả bầy',
      bow: 'Phóng 8 mũi tên tỏa tròn',
      staff: 'Gọi vòng gió lá xoay quanh',
    },
    synergyFrom: {
      prev: 'dash_strike',
      bonusText: 'Xoáy mạnh +35% sát thương',
      dmgMul: 1.35,
      critBonus: 15,
    },
  },
  dash_strike: {
    id: 'dash_strike',
    name: 'Lao Chém',
    tag: 'Áp sát',
    element: 'wind',
    role: 'mobility',
    cooldown: 0.36,
    dmgMul: 1.2,
    staminaCost: 12,
    accent: '#72C2A8',
    weaponNames: {
      sword: 'Lướt Kiếm Nhanh',
      bow: 'Nhảy Bắn Lùi',
      staff: 'Dịch Chuyển Mầm',
    },
    weaponEffects: {
      sword: 'Lao lên chém mạnh xuyên kẽ',
      bow: 'Lùi nhanh và bắn tên trả đũa',
      staff: 'Lướt nhẹ để lại đạn phép',
    },
  },
  meteor_slam: {
    id: 'meteor_slam',
    name: 'Bổ Hạt Giống',
    tag: 'Trọng kích',
    element: 'earth',
    role: 'attack',
    cooldown: 0.56,
    dmgMul: 1.68,
    staminaCost: 20,
    accent: '#C97B63',
    weaponNames: {
      sword: 'Cú Bổ Đại Địa',
      bow: 'Tên Sao Rơi',
      staff: 'Thiên Thạch Rừng',
    },
    weaponEffects: {
      sword: 'Đập đất nổ lớn, +25% rớt hạt',
      bow: 'Nổ sóng tại điểm rơi, làm choáng',
      staff: 'Gọi quả nặng nổ lan diện rộng',
    },
  },
  heal_bloom: {
    id: 'heal_bloom',
    name: 'Hoa Hồi Sinh',
    tag: 'Hỗ trợ',
    element: 'nature',
    role: 'support',
    cooldown: 0.5,
    dmgMul: 0.85,
    staminaCost: 14,
    accent: '#84D98E',
    weaponNames: {
      sword: 'Hơi Thở Rừng',
      bow: 'Gió Dịu Lành',
      staff: 'Vòng Hoa Hồi Máu',
    },
    weaponEffects: {
      sword: 'Hồi máu & quét nhẹ xung quanh',
      bow: 'Hồi máu & tăng tốc nhẹ',
      staff: 'Hồi máu lớn + thúc cây lớn nhanh',
    },
  },
  bind_vine: {
    id: 'bind_vine',
    name: 'Dây Leo Trói',
    tag: 'Bắt pet',
    element: 'nature',
    role: 'control',
    cooldown: 0.44,
    dmgMul: 0.95,
    staminaCost: 12,
    accent: '#56AB91',
    weaponNames: {
      sword: 'Trói Rễ Sát Đất',
      bow: 'Tên Mạng Dây',
      staff: 'Rừng Leo Khóa Chân',
    },
    weaponEffects: {
      sword: 'Làm chậm & dễ bắt quái hơn',
      bow: 'Bắn dây trói quái từ xa',
      staff: 'Khóa chân quái vùng trước mặt',
    },
  },
  spirit_burst: {
    id: 'spirit_burst',
    name: 'Bộc Phá Tâm',
    tag: 'Chí mạng',
    element: 'spirit',
    role: 'attack',
    cooldown: 0.46,
    dmgMul: 1.5,
    staminaCost: 16,
    accent: '#76B5FF',
    weaponNames: {
      sword: 'Kiếm Khí Bùng Nổ',
      bow: 'Tên Tập Trung',
      staff: 'Cầu Linh Hồn',
    },
    weaponEffects: {
      sword: 'Phóng luồng kiếm khí tầm trung',
      bow: 'Mũi tên chí mạng sát thương cao',
      staff: 'Cầu phép nổ tung khi chạm quái',
    },
    synergyFrom: {
      prev: 'thrust',
      bonusText: 'Bùng nổ +35% sát thương',
      dmgMul: 1.35,
      critBonus: 20,
    },
  },
  ember_nova: {
    id: 'ember_nova',
    name: 'Hỏa Bùng Nổ',
    tag: 'Tuyệt kỹ',
    element: 'fire',
    role: 'attack',
    cooldown: 0.58,
    dmgMul: 1.85,
    staminaCost: 22,
    accent: '#FF7D4D',
    weaponNames: {
      sword: 'Vòng Lửa Phán Quyết',
      bow: 'Loạt Tên Hỏa Long',
      staff: 'Tân Tinh Lửa Ấm',
    },
    weaponEffects: {
      sword: 'Nổ vòng lửa lớn quanh thân',
      bow: 'Bắn 5 tên lửa xuyên phá',
      staff: 'Cầu lửa lớn phát nổ lan rộng',
    },
    synergyFrom: {
      prev: 'bind_vine',
      bonusText: 'Cháy rừng +45% sát thương',
      dmgMul: 1.45,
      critBonus: 25,
    },
  },
};

export const TIER_META: Record<
  CardTier,
  { name: string; color: string; bg: string; border: string; powerMul: number; affixCount: number; salvageDust: number }
> = {
  common: {
    name: 'Thường',
    color: '#D6D3CD',
    bg: '#3B3A36',
    border: '#6C6961',
    powerMul: 1.0,
    affixCount: 1,
    salvageDust: 10,
  },
  rare: {
    name: 'Hiếm',
    color: '#7EC4FF',
    bg: '#1F3448',
    border: '#4D96D8',
    powerMul: 1.18,
    affixCount: 2,
    salvageDust: 24,
  },
  epic: {
    name: 'Cực Phẩm',
    color: '#D39BFF',
    bg: '#342246',
    border: '#9B5DE5',
    powerMul: 1.38,
    affixCount: 3,
    salvageDust: 55,
  },
  legend: {
    name: 'Huyền Thoại',
    color: '#FFD166',
    bg: '#4A3615',
    border: '#E9B44C',
    powerMul: 1.62,
    affixCount: 4,
    salvageDust: 110,
  },
};

export const AFFIX_META: Record<
  AffixType,
  { label: string; min: number; max: number; unit: string }
> = {
  dmg_pct: { label: 'Sát thương', min: 6, max: 18, unit: '%' },
  crit_pct: { label: 'Chí mạng', min: 4, max: 14, unit: '%' },
  speed_pct: { label: 'Tốc đánh', min: 5, max: 15, unit: '%' },
  lifesteal: { label: 'Hút máu', min: 2, max: 6, unit: ' HP' },
  seed_drop: { label: 'Rớt hạt', min: 8, max: 22, unit: '%' },
  catch_bonus: { label: 'Bắt pet', min: 6, max: 18, unit: '%' },
  stamina_gain: { label: 'Hồi thể lực', min: 3, max: 9, unit: '' },
  area_pct: { label: 'Phạm vi', min: 8, max: 22, unit: '%' },
};

const ALL_AFFIXES = Object.keys(AFFIX_META) as AffixType[];
const ALL_ACTIONS = Object.keys(CARD_ACTIONS) as CardActionId[];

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

export function generateCard(
  forcedAction?: CardActionId,
  forcedTier?: CardTier
): ComboCard {
  let tier: CardTier = forcedTier ?? 'common';
  if (!forcedTier) {
    const r = Math.random();
    if (r < 0.04) tier = 'legend';
    else if (r < 0.16) tier = 'epic';
    else if (r < 0.45) tier = 'rare';
    else tier = 'common';
  }
  const actionId =
    forcedAction ?? ALL_ACTIONS[Math.floor(Math.random() * ALL_ACTIONS.length)];
  const count = TIER_META[tier].affixCount;
  const affixes: CardAffix[] = [];
  const used: AffixType[] = [];
  for (let i = 0; i < count; i += 1) {
    const af = rollAffix(tier, used);
    used.push(af.type);
    affixes.push(af);
  }
  return {
    uid: createUid('card'),
    actionId,
    tier,
    level: 1,
    affixes,
  };
}

export function getCardMilestoneBonus(card: ComboCard): {
  dmgMul: number;
  critBonus: number;
  label: string | null;
} {
  if (card.level >= 9) return { dmgMul: 1.24, critBonus: 12, label: 'Mốc +9: +24% sát thương · +12% chí mạng' };
  if (card.level >= 6) return { dmgMul: 1.15, critBonus: 7, label: 'Mốc +6: +15% sát thương · +7% chí mạng' };
  if (card.level >= 3) return { dmgMul: 1.08, critBonus: 4, label: 'Mốc +3: +8% sát thương · +4% chí mạng' };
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
    (c) =>
      c.uid !== target.uid &&
      !c.locked &&
      c.actionId === target.actionId &&
      c.tier === target.tier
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
  return {
    gold: 20 + lockedCount * 25,
    dust: 15 + lockedCount * 18,
  };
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
    name: 'Slime Lá',
    role: 'Làm vườn & hồi máu',
    ability: 'Tự tưới nước ô đất gần nhà & hồi nhẹ HP khi đi săn.',
    hp: 62,
    dmg: 9,
    speed: 62,
    radius: 17,
    xp: 22,
    gold: 12,
    seed: 'moon_berry',
    petBonusDmg: 4,
    petBonusHp: 18,
    color: '#63D297',
  },
  mushroom: {
    name: 'Nấm Đốm',
    role: 'Nhặt đồ tự động',
    ability: 'Tự chạy gom vàng, hạt giống và thẻ rơi quanh sân.',
    hp: 78,
    dmg: 12,
    speed: 68,
    radius: 17,
    xp: 28,
    gold: 16,
    seed: 'gold_shroom',
    petBonusDmg: 6,
    petBonusHp: 14,
    color: '#E05A47',
  },
  fox: {
    name: 'Cáo Lửa',
    role: 'Tấn công chính',
    ability: 'Bắn tia lửa hỗ trợ đánh quái đang săn.',
    hp: 94,
    dmg: 16,
    speed: 88,
    radius: 18,
    xp: 36,
    gold: 22,
    seed: 'ember_flower',
    petBonusDmg: 10,
    petBonusHp: 10,
    color: '#F48C3B',
  },
  sheep: {
    name: 'Cừu Mây',
    role: 'Phòng thủ mềm',
    ability: 'Giảm sát thương nhận vào và tăng sức chứa thể lực.',
    hp: 105,
    dmg: 13,
    speed: 58,
    radius: 20,
    xp: 34,
    gold: 20,
    seed: 'moon_berry',
    petBonusDmg: 5,
    petBonusHp: 30,
    color: '#9BC8F5',
  },
  golem: {
    name: 'Golem Rêu',
    role: 'Cận vệ làm choáng',
    ability: 'Đập đất làm choáng nhẹ quái cạnh bên khi đi săn.',
    hp: 155,
    dmg: 22,
    speed: 50,
    radius: 23,
    xp: 60,
    gold: 38,
    seed: 'moss_fruit',
    petBonusDmg: 11,
    petBonusHp: 38,
    color: '#9DA59A',
  },
};

export const CROP_META: Record<
  CropId,
  { name: string; growSeconds: number; sellPrice: number; dustReward: number; healValue: number; color: string }
> = {
  moon_berry: {
    name: 'Dâu Ánh Trăng',
    growSeconds: 18,
    sellPrice: 22,
    dustReward: 6,
    healValue: 25,
    color: '#5B9DF9',
  },
  gold_shroom: {
    name: 'Nấm Vàng',
    growSeconds: 24,
    sellPrice: 36,
    dustReward: 10,
    healValue: 35,
    color: '#F3C95B',
  },
  ember_flower: {
    name: 'Hoa Lửa',
    growSeconds: 30,
    sellPrice: 52,
    dustReward: 16,
    healValue: 45,
    color: '#F9704F',
  },
  moss_fruit: {
    name: 'Quả Hồn Đá',
    growSeconds: 36,
    sellPrice: 78,
    dustReward: 24,
    healValue: 60,
    color: '#7DD181',
  },
};

export const COTTAGE_UPGRADES = [
  { level: 1, name: 'Nhà Tranh Nhỏ', cost: 0, plots: 6, bonus: 'Khởi đầu ấm cúng' },
  { level: 2, name: 'Nhà Gỗ Ấm', cost: 160, plots: 8, bonus: '+28 HP tối đa · +2 ô đất' },
  { level: 3, name: 'Trang Viên Hoa', cost: 340, plots: 10, bonus: '+56 HP tối đa · +4 ô đất' },
  { level: 4, name: 'Pháo Đài Thảo Mộc', cost: 620, plots: 12, bonus: '+84 HP tối đa · +6 ô đất' },
];

export const TOWN_NPCS: WorldNpc[] = [
  {
    id: 'merchant',
    name: 'Cô Mây',
    role: 'Tiệm Thị Trấn',
    x: 248,
    y: 230,
    color: '#D96B52',
    hair: '#4A2C2A',
  },
  {
    id: 'blacksmith',
    name: 'Bác Sắt',
    role: 'Lò Rèn Card',
    x: 492,
    y: 224,
    color: '#4F6D7A',
    hair: '#2E3138',
  },
  {
    id: 'farmer',
    name: 'Chú Rơm',
    role: 'Hội Nông Dân',
    x: 196,
    y: 530,
    color: '#6C8E53',
    hair: '#7A5438',
  },
];

// Farm plot grid coordinates in world pixels
export function getFarmPlotPosition(index: number): { x: number; y: number } {
  const col = index % 4;
  const row = Math.floor(index / 4);
  return {
    x: 280 + col * 62,
    y: 620 + row * 60,
  };
}

export function createInitialSave(): PlayerSave {
  const starter1 = generateCard('sweep', 'common');
  const starter2 = generateCard('launch', 'rare');
  const starter3 = generateCard('thrust', 'common');
  const starter4 = generateCard('bind_vine', 'common');
  const starter5 = generateCard('heal_bloom', 'rare');

  const preset1: Array<string | null> = Array(MAX_COMBO_SLOTS).fill(null);
  preset1[0] = starter1.uid;
  preset1[1] = starter2.uid;
  preset1[2] = starter3.uid;

  const preset2: Array<string | null> = Array(MAX_COMBO_SLOTS).fill(null);
  preset2[0] = starter4.uid;
  preset2[1] = starter5.uid;
  preset2[2] = starter1.uid;

  const starterPet = {
    uid: createUid('pet'),
    species: 'slime' as MonsterSpecies,
    nickname: 'Slime Mầm',
    level: 1,
    bond: 20,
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
    controlMode: 'auto_combo',
    activePreset: 0,
    presets: [preset1, preset2],
    cards: [starter1, starter2, starter3, starter4, starter5],
    pets: [starterPet],
    activePetUid: starterPet.uid,
    seeds: {
      moon_berry: 3,
      gold_shroom: 2,
      ember_flower: 1,
      moss_fruit: 0,
    },
    harvested: {
      moon_berry: 1,
      gold_shroom: 0,
      ember_flower: 0,
      moss_fruit: 0,
    },
    plots,
    monstersDefeated: 0,
    petsCaught: 1,
    perfectBlocks: 0,
    dayCount: 1,
    timeOfDay: 0.28,
    weather: 'sunny',
    fishCaught: {
      golden_carp: 0,
      koi_flower: 0,
      moon_fish: 0,
      forest_eel: 0,
    },
    dailyQuests: createDailyQuests(1),
    bossDefeats: 0,
    heroName: 'Lữ Khách',
    heroTint: '#F2C864',
    presetNames: ['Bộ 1 · Farm', 'Bộ 2 · Bắt pet'],
    caughtSpecies: ['slime'],
    caughtFishSpecies: [],
  };
}

export const HERO_TINTS: Array<{ id: string; label: string; color: string }> = [
  { id: '#F2C864', label: 'Nắng vàng', color: '#F2C864' },
  { id: '#74D176', label: 'Lá rừng', color: '#74D176' },
  { id: '#7EC4FF', label: 'Suối xanh', color: '#7EC4FF' },
  { id: '#FF92B7', label: 'Anh đào', color: '#FF92B7' },
  { id: '#D39BFF', label: 'Trăng tím', color: '#D39BFF' },
  { id: '#FF8562', label: 'Lửa ấm', color: '#FF8562' },
];

export const MONSTER_HABITATS: Record<MonsterSpecies, string> = {
  slime: 'Bãi cỏ ven Rừng Săn (dễ gặp)',
  mushroom: 'Gốc cây giữa Rừng Săn',
  fox: 'Rìa đông Rừng Săn (bắn xa)',
  sheep: 'Đồi xanh phía Bắc Rừng Săn',
  golem: 'Sâu phía Đông & Boss Rừng Săn',
};

export const WEATHER_META: Record<WeatherType, { label: string }> = {
  sunny: { label: 'Nắng ấm' },
  rain: { label: 'Mưa phùn' },
  autumn: { label: 'Gió lá thu' },
};

export const FISH_META: Record<FishId, { name: string; sellPrice: number; color: string; petXp: number }> = {
  golden_carp: { name: 'Cá Chép Vàng', sellPrice: 24, color: '#FFD466', petXp: 15 },
  koi_flower: { name: 'Cá Koi Hoa', sellPrice: 40, color: '#FF8562', petXp: 25 },
  moon_fish: { name: 'Cá Ánh Trăng', sellPrice: 62, color: '#9AD4FF', petXp: 35 },
  forest_eel: { name: 'Lươn Rừng Xanh', sellPrice: 48, color: '#7AE09B', petXp: 28 },
};

export function createDailyQuests(day: number): DailyQuest[] {
  return [
    {
      id: `q_hunt_${day}`,
      kind: 'defeat_monsters',
      title: 'Dọn dẹp Rừng Săn',
      progress: 0,
      target: 4,
      rewardGold: 60,
      rewardDust: 20,
      rewardOrbs: 1,
      claimed: false,
    },
    {
      id: `q_farm_${day}`,
      kind: 'harvest_crops',
      title: 'Thu hoạch Nông trại',
      progress: 0,
      target: 2,
      rewardGold: 45,
      rewardDust: 15,
      rewardOrbs: 1,
      claimed: false,
    },
    {
      id: `q_fish_${day}`,
      kind: 'catch_fish',
      title: 'Câu cá bên cầu gỗ',
      progress: 0,
      target: 2,
      rewardGold: 55,
      rewardDust: 18,
      rewardOrbs: 1,
      claimed: false,
    },
  ];
}
