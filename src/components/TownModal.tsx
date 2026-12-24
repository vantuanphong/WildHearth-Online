import { useState } from 'react';
import {
  Anvil,
  ArrowRight,
  Award,
  CheckCircle2,
  CloudFog,
  CloudRain,
  Coins,
  Compass,
  Crown,
  Fish,
  Flame,
  FlaskConical,
  Hammer,
  Heart,
  Home,
  Leaf,
  Lock,
  Moon,
  PawPrint,
  ScrollText,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Sprout,
  Sun,
  Swords,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { sfx } from '../game/audio';
import {
  BOSS_MATERIAL_META,
  CARD_ACTIONS,
  COOKING_RECIPES,
  COTTAGE_UPGRADES,
  CROP_META,
  FISH_META,
  MAX_WEAPON_LEVEL,
  RELIC_WEAPONS,
  TIER_META,
  TOWN_NPCS,
  WEAPON_META,
  WEATHER_META,
  generateCard,
  getDayPhase,
  getWeaponDamageBonus,
  getWeaponUpgradeCost,
} from '../game/data';
import { t } from '../game/i18n';
import { BossMaterialId, CookingRecipeId, CropId, DailyQuestKind, FishId, PlayerSave, RelicWeaponId, WeaponType } from '../game/types';
import { PixelItemIcon, WeaponGlyph } from './CardArt';

export type TownTab = 'village' | 'cottage' | 'buy' | 'sell' | 'craft' | 'quests';

interface TownModalProps {
  save: PlayerSave;
  initialTab?: TownTab;
  onUpdate: (next: PlayerSave) => void;
  onSleep: () => void;
  onClose: () => void;
  onOpenDeck?: () => void;
  onOpenPets?: () => void;
  onClaimQuest?: (questId: string) => void;
  onUpgradeWeapon?: (weapon: WeaponType) => void;
  onCookRecipe?: (recipeId: CookingRecipeId) => void;
  onCraftRelic?: (relicId: RelicWeaponId) => void;
  onEquipRelic?: (weapon: WeaponType, relicId: RelicWeaponId | null) => void;
}

const ROMAN_TIERS = ['I', 'II', 'III', 'IV'];

function getTimeLabel(t: number): string {
  return getDayPhase(t).label;
}

function getQuestMeta(kind: DailyQuestKind) {
  if (kind === 'defeat_monsters') {
    return {
      label: 'Hunt',
      giver: 'Bram',
      hint: 'Defeat monsters in the Hunting Woods east of town.',
      accent: 'bg-[#5E231D] text-[#FFB8A8] border-[#C95E48]',
      Icon: Swords,
    };
  }
  if (kind === 'harvest_crops') {
    return {
      label: 'Farm',
      giver: 'Rowan',
      hint: 'Water and harvest ripe crops from your farm plots.',
      accent: 'bg-[#1F4A2B] text-[#A8F2B2] border-[#5EB56D]',
      Icon: Sprout,
    };
  }
  return {
    label: 'Fishing',
    giver: 'Mina',
    hint: 'Stand on the wooden bridge by the stream and cast your line.',
    accent: 'bg-[#1D3E63] text-[#A6D4FF] border-[#5E9CF0]',
    Icon: Fish,
  };
}

export function TownModal({
  save,
  initialTab = 'village',
  onUpdate,
  onSleep,
  onClose,
  onOpenDeck,
  onOpenPets,
  onClaimQuest,
  onUpgradeWeapon,
  onCookRecipe,
  onCraftRelic,
  onEquipRelic,
}: TownModalProps) {
  const lang = save.language ?? 'en';
  const [tab, setTab] = useState<TownTab>(initialTab);
  const [notice, setNotice] = useState<string | null>(null);

  const currentCottage = COTTAGE_UPGRADES[save.cottageLevel - 1] ?? COTTAGE_UPGRADES[0];
  const nextCottage = COTTAGE_UPGRADES[save.cottageLevel] ?? null;
  const villageRoman = ROMAN_TIERS[Math.min(ROMAN_TIERS.length - 1, Math.max(0, save.cottageLevel - 1))];

  const merchantNpc = TOWN_NPCS.find((n) => n.id === 'merchant');
  const blacksmithNpc = TOWN_NPCS.find((n) => n.id === 'blacksmith');
  const farmerNpc = TOWN_NPCS.find((n) => n.id === 'farmer');

  const weaponLevels = save.weaponLevels ?? { sword: 1, bow: 1, staff: 1 };

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((cur) => (cur === msg ? null : cur)), 2600);
  };

  const buyItem = (cost: number, label: string, apply: (s: PlayerSave) => PlayerSave) => {
    if (save.gold < cost) {
      flash(`Not enough gold! Need ${cost}g.`);
      return;
    }
    sfx.pickup();
    onUpdate(apply({ ...save, gold: save.gold - cost }));
    flash(`Purchased ${label}!`);
  };

  const sellCrop = (cropId: CropId) => {
    const qty = save.harvested[cropId] ?? 0;
    if (qty <= 0) return;
    const price = CROP_META[cropId].sellPrice;
    sfx.pickup();
    onUpdate({
      ...save,
      gold: save.gold + price * qty,
      harvested: { ...save.harvested, [cropId]: 0 },
    });
    flash(`Sold ${qty} ${CROP_META[cropId].name} for +${price * qty}g.`);
  };

  const sellFish = (fishId: FishId) => {
    const qty = save.fishCaught[fishId] ?? 0;
    if (qty <= 0) return;
    const price = FISH_META[fishId].sellPrice;
    sfx.pickup();
    onUpdate({
      ...save,
      gold: save.gold + price * qty,
      fishCaught: { ...save.fishCaught, [fishId]: 0 },
    });
    flash(`Sold ${qty} ${FISH_META[fishId].name} for +${price * qty}g.`);
  };

  const sellAllCrops = () => {
    let total = 0;
    let count = 0;
    const nextHarvested = { ...save.harvested };
    (Object.keys(CROP_META) as CropId[]).forEach((id) => {
      const qty = save.harvested[id] ?? 0;
      if (qty > 0) {
        total += qty * CROP_META[id].sellPrice;
        count += qty;
        nextHarvested[id] = 0;
      }
    });
    if (count === 0) return;
    sfx.pickup();
    onUpdate({ ...save, gold: save.gold + total, harvested: nextHarvested });
    flash(`Sold all ${count} crops for +${total}g!`);
  };

  const sellAllFish = () => {
    let total = 0;
    let count = 0;
    const nextFish = { ...save.fishCaught };
    (Object.keys(FISH_META) as FishId[]).forEach((id) => {
      const qty = save.fishCaught[id] ?? 0;
      if (qty > 0) {
        total += qty * FISH_META[id].sellPrice;
        count += qty;
        nextFish[id] = 0;
      }
    });
    if (count === 0) return;
    sfx.pickup();
    onUpdate({ ...save, gold: save.gold + total, fishCaught: nextFish });
    flash(`Sold all ${count} fish for +${total}g!`);
  };

  const buyRandomCard = () => {
    const cost = 75;
    if (save.gold < cost) {
      flash(`Need ${cost}g to buy a Random Card Pack.`);
      return;
    }
    const card = generateCard();
    sfx.upgrade();
    onUpdate({ ...save, gold: save.gold - cost, cards: [...save.cards, card] });
    flash(`Got ${CARD_ACTIONS[card.actionId].name} (${TIER_META[card.tier].name})!`);
  };

  const upgradeCottage = () => {
    if (!nextCottage) return;
    if (save.gold < nextCottage.cost) {
      flash(`Need ${nextCottage.cost}g to upgrade to ${nextCottage.name}.`);
      return;
    }
    sfx.levelUp();
    onUpdate({ ...save, gold: save.gold - nextCottage.cost, cottageLevel: nextCottage.level });
    flash(`Upgraded home to ${nextCottage.name}!`);
  };

  const handleUpgradeWeapon = (weapon: WeaponType) => {
    const curLv = weaponLevels[weapon] ?? 1;
    if (curLv >= MAX_WEAPON_LEVEL) {
      flash(`${WEAPON_META[weapon].name} is already max level!`);
      return;
    }
    const cost = getWeaponUpgradeCost(curLv);
    if (save.gold < cost.gold || save.dust < cost.dust) {
      flash(`Need ${cost.gold}g and ${cost.dust} dust to upgrade.`);
      return;
    }
    if (onUpgradeWeapon) {
      onUpgradeWeapon(weapon);
    } else {
      sfx.levelUp();
      onUpdate({
        ...save,
        gold: save.gold - cost.gold,
        dust: save.dust - cost.dust,
        weaponLevels: { ...weaponLevels, [weapon]: curLv + 1 },
      });
    }
    flash(`Forged ${WEAPON_META[weapon].name} to Lv.${curLv + 1}!`);
  };

  const canCookRecipe = (recipeId: CookingRecipeId): boolean => {
    const recipe = COOKING_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return false;
    for (const [cropId, need] of Object.entries(recipe.crops) as Array<[CropId, number]>) {
      if ((save.harvested[cropId] ?? 0) < need) return false;
    }
    for (const [fishId, need] of Object.entries(recipe.fish) as Array<[FishId, number]>) {
      if ((save.fishCaught[fishId] ?? 0) < need) return false;
    }
    return true;
  };

  const handleCook = (recipeId: CookingRecipeId) => {
    const recipe = COOKING_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return;
    if (!canCookRecipe(recipeId)) {
      flash(`Missing ingredients for ${recipe.name}.`);
      return;
    }
    if (onCookRecipe) {
      onCookRecipe(recipeId);
    } else {
      const nextHarvested = { ...save.harvested };
      const nextFish = { ...save.fishCaught };
      for (const [cropId, need] of Object.entries(recipe.crops) as Array<[CropId, number]>) {
        nextHarvested[cropId] = Math.max(0, (nextHarvested[cropId] ?? 0) - need);
      }
      for (const [fishId, need] of Object.entries(recipe.fish) as Array<[FishId, number]>) {
        nextFish[fishId] = Math.max(0, (nextFish[fishId] ?? 0) - need);
      }
      sfx.levelUp();
      onUpdate({
        ...save,
        harvested: nextHarvested,
        fishCaught: nextFish,
        activeMealBuff: {
          recipeId: recipe.id,
          remainingSec: recipe.durationSec,
          maxSec: recipe.durationSec,
          dmgPct: recipe.dmgPct,
          hpBonus: recipe.hpBonus,
          catchBonus: recipe.catchBonus,
          speedPct: recipe.speedPct,
        },
      });
    }
    flash(`Cooked ${recipe.name}! Buff active for ${Math.round(recipe.durationSec)}s.`);
  };

  const totalCropQty = (Object.keys(CROP_META) as CropId[]).reduce(
    (sum, id) => sum + (save.harvested[id] ?? 0),
    0
  );
  const totalFishQty = (Object.keys(FISH_META) as FishId[]).reduce(
    (sum, id) => sum + (save.fishCaught[id] ?? 0),
    0
  );
  const totalCropValue = (Object.keys(CROP_META) as CropId[]).reduce(
    (sum, id) => sum + (save.harvested[id] ?? 0) * CROP_META[id].sellPrice,
    0
  );
  const totalFishValue = (Object.keys(FISH_META) as FishId[]).reduce(
    (sum, id) => sum + (save.fishCaught[id] ?? 0) * FISH_META[id].sellPrice,
    0
  );
  const totalSellValue = totalCropValue + totalFishValue;

  const unlockedPlots = save.plots.slice(0, currentCottage.plots);
  const plantedPlots = unlockedPlots.filter((p) => p.cropId !== null).length;
  const readyCropsCount = unlockedPlots.filter((p) => p.cropId !== null && p.progress >= 1).length;

  const readyQuestsCount = save.dailyQuests.filter((q) => q.progress >= q.target && !q.claimed).length;
  const claimedQuestsCount = save.dailyQuests.filter((q) => q.claimed).length;
  const totalQuestsCount = save.dailyQuests.length;
  const remainingGoldReward = save.dailyQuests
    .filter((q) => !q.claimed)
    .reduce((sum, q) => sum + q.rewardGold, 0);
  const remainingDustReward = save.dailyQuests
    .filter((q) => !q.claimed)
    .reduce((sum, q) => sum + q.rewardDust, 0);
  const remainingOrbsReward = save.dailyQuests
    .filter((q) => !q.claimed)
    .reduce((sum, q) => sum + q.rewardOrbs, 0);

  const cookableCount = COOKING_RECIPES.filter((r) => canCookRecipe(r.id)).length;
  const upgradableWeaponCount = (['sword', 'bow', 'staff'] as WeaponType[]).filter((w) => {
    const lv = weaponLevels[w] ?? 1;
    if (lv >= MAX_WEAPON_LEVEL) return false;
    const cost = getWeaponUpgradeCost(lv);
    return save.gold >= cost.gold && save.dust >= cost.dust;
  }).length;
  const craftReadyCount = cookableCount + upgradableWeaponCount;

  const dayPhase = getDayPhase(save.timeOfDay);
  const weatherMeta = WEATHER_META[save.weather];
  const isNight = dayPhase.isNight;
  const timeLabel = getTimeLabel(save.timeOfDay);
  const cropRatePct = Math.round(weatherMeta.cropMul * dayPhase.cropMul * 100);
  const spawnRatePct = Math.round(weatherMeta.spawnRateMul * dayPhase.spawnRateMul * 100);

  const handleClaim = (questId: string, title: string) => {
    if (onClaimQuest) {
      onClaimQuest(questId);
      flash(`Claimed reward for "${title}"!`);
    } else {
      const target = save.dailyQuests.find((q) => q.id === questId);
      if (!target || target.claimed || target.progress < target.target) return;
      sfx.levelUp();
      onUpdate({
        ...save,
        gold: save.gold + target.rewardGold,
        dust: save.dust + target.rewardDust,
        heartOrbs: save.heartOrbs + target.rewardOrbs,
        dailyQuests: save.dailyQuests.map((q) => (q.id === questId ? { ...q, claimed: true } : q)),
      });
      flash(`Claimed reward for "${title}"!`);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hearthwood Village - Town hub, forge, kitchen, and quests"
      className="rpg-modal-backdrop fixed inset-0 z-40 flex items-center justify-center bg-[#120C08]/80 p-3 md:p-5 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="rpg-wood-panel rpg-gold-trim rpg-modal-enter relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl text-[#FFF5DF] shadow-[0_24px_64px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Village Header Banner */}
        <div className="relative border-b border-[#D9A74A]/40 bg-gradient-to-r from-[#3D2212] via-[#563119] to-[#3B2112] px-5 py-4 md:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                className="rpg-level-crest flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl text-[#2B180A]"
                title={`Village Tier ${save.cottageLevel}/4 — ${currentCottage.name}`}
              >
                <Crown className="h-3.5 w-3.5 text-[#5C3105]" aria-hidden="true" />
                <span className="font-display text-xl leading-none font-black tracking-tight">
                  {villageRoman}
                </span>
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-2xl font-bold tracking-tight text-[#FFE493] md:text-[26px]">
                    {t(lang, 'Hearthwood Village', 'Làng Lửa Ấm')}
                  </h2>
                  <span className="rpg-level-crest inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-black text-[#2B180A] tabular-nums">
                    Lv.{save.level}
                  </span>
                  <span className="rounded-md border border-[#D9A74A]/40 bg-[#2A180D]/80 px-2 py-0.5 text-[11px] font-bold text-[#F5DFB0]">
                    {currentCottage.name}
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-[#EAD8B5]">
                  <span
                    className="inline-flex items-center gap-1 tabular-nums"
                    title={`${weatherMeta.effectHint} · Crop rate: ${cropRatePct}% · Spawn rate: ${spawnRatePct}%`}
                  >
                    {save.weather === 'rain' ? (
                      <CloudRain className="h-3.5 w-3.5 text-[#9ECBFF]" aria-hidden="true" />
                    ) : save.weather === 'snow' ? (
                      <Snowflake className="h-3.5 w-3.5 text-[#DCEEFF]" aria-hidden="true" />
                    ) : save.weather === 'fog' ? (
                      <CloudFog className="h-3.5 w-3.5 text-[#C8D8E0]" aria-hidden="true" />
                    ) : save.weather === 'autumn' ? (
                      <Leaf className="h-3.5 w-3.5 text-[#FF9B54]" aria-hidden="true" />
                    ) : isNight ? (
                      <Moon className="h-3.5 w-3.5 text-[#9ECBFF]" aria-hidden="true" />
                    ) : (
                      <Sun className="h-3.5 w-3.5 text-[#FFD87A]" aria-hidden="true" />
                    )}
                    Day {save.dayCount} · {timeLabel} · {weatherMeta.label}
                  </span>
                  <span className="hidden text-[#D9A74A]/40 sm:inline">•</span>
                  <span className="inline-flex items-center gap-1 text-[#B7F2BE] tabular-nums">
                    Crops {cropRatePct}%
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#FFB8A8] tabular-nums">
                    Spawns {spawnRatePct}%
                  </span>
                  <span className="hidden text-[#D9A74A]/40 sm:inline">•</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Sprout className="h-3.5 w-3.5 text-[#9CF0A6]" aria-hidden="true" />
                    {currentCottage.plots} plots ({plantedPlots} planted)
                  </span>
                  <span className="hidden text-[#D9A74A]/40 sm:inline">•</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Users className="h-3.5 w-3.5 text-[#FFD591]" aria-hidden="true" />
                    {TOWN_NPCS.length} villagers
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Resource Strip */}
              <div className="hidden items-center gap-3 rounded-xl border border-[#D9A74A]/35 bg-[#2A180D]/80 px-3.5 py-2 text-xs font-bold tabular-nums sm:flex">
                <span className="inline-flex items-center gap-1 text-[#FFE082]" title="Gold">
                  <PixelItemIcon kind="gold" className="h-4 w-4" />
                  {save.gold}
                </span>
                <span className="inline-flex items-center gap-1 text-[#DFB8FF]" title="Enhancement Dust">
                  <PixelItemIcon kind="dust" className="h-4 w-4" />
                  {save.dust}
                </span>
                <span className="inline-flex items-center gap-1 text-[#FFB0CB]" title="Heart Orbs">
                  <PixelItemIcon kind="heart_orb" className="h-4 w-4" />
                  {save.heartOrbs}
                </span>
                <span className="inline-flex items-center gap-1 text-[#9CF0A6]" title="Potions">
                  <PixelItemIcon kind="potion" className="h-4 w-4" />
                  {save.potions}
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="rpg-btn-wood inline-flex h-10 w-10 items-center justify-center rounded-xl"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Mobile Resource Row */}
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-[#D9A74A]/25 bg-[#2A180D]/75 px-3 py-1.5 text-[11px] font-bold tabular-nums sm:hidden">
            <span className="inline-flex items-center gap-1 text-[#FFE082]">
              <Coins className="h-3 w-3" /> {save.gold}
            </span>
            <span className="inline-flex items-center gap-1 text-[#DFB8FF]">
              <Sparkles className="h-3 w-3" /> {save.dust}
            </span>
            <span className="inline-flex items-center gap-1 text-[#FFB0CB]">
              <Heart className="h-3 w-3 fill-current" /> {save.heartOrbs}
            </span>
            <span className="inline-flex items-center gap-1 text-[#9CF0A6]">
              <FlaskConical className="h-3 w-3" /> {save.potions}
            </span>
          </div>
        </div>

        {/* Navigation Tab Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[#D9A74A]/25 bg-[#331D10]/90 px-4 py-2.5 md:px-6">
          {(
            [
              { id: 'village', label: t(lang, 'Town Square', 'Quảng trường'), Icon: Compass, badge: null },
              {
                id: 'cottage',
                label: t(lang, 'Home & Rest', 'Nhà & Nghỉ'),
                Icon: Home,
                badge: nextCottage && save.gold >= nextCottage.cost ? t(lang, 'Upgrade', 'Nâng cấp') : null,
                badgeTone: 'gold',
              },
              {
                id: 'craft',
                label: t(lang, 'Forge & Kitchen', 'Rèn & Bếp'),
                Icon: UtensilsCrossed,
                badge: craftReadyCount > 0 ? `${craftReadyCount}` : null,
                badgeTone: 'gold',
              },
              { id: 'buy', label: t(lang, "Mina's Market", 'Chợ Mina'), Icon: ShoppingBag, badge: null },
              {
                id: 'sell',
                label: t(lang, 'Sell Goods', 'Bán hàng'),
                Icon: Coins,
                badge: totalSellValue > 0 ? `+${totalSellValue}g` : null,
                badgeTone: 'green',
              },
              {
                id: 'quests',
                label: t(lang, 'Notice Board', 'Bảng NV'),
                Icon: ScrollText,
                badge: readyQuestsCount > 0 ? `${readyQuestsCount}` : `${claimedQuestsCount}/${totalQuestsCount}`,
                badgeTone: readyQuestsCount > 0 ? 'seal' : 'muted',
              },
            ] as Array<{
              id: TownTab;
              label: string;
              Icon: typeof Home;
              badge: string | null;
              badgeTone?: 'gold' | 'green' | 'seal' | 'muted';
            }>
          ).map(({ id, label, Icon, badge, badgeTone }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                  active
                    ? 'rpg-btn-gold -translate-y-0.5 shadow-md'
                    : 'text-[#EAD8B5] hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{label}</span>
                {badge && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-black tabular-nums ${
                      badgeTone === 'seal'
                        ? 'rpg-wax-seal animate-pulse text-[#FFF4DE]'
                        : badgeTone === 'green'
                          ? 'bg-[#1F5A2E] text-[#C8FFD0]'
                          : badgeTone === 'gold'
                            ? 'bg-[#5A3408] text-[#FFE89E]'
                            : 'bg-[#2A180D]/80 text-[#DFCBA4]'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4 md:px-6 md:py-5">
          {/* TAB 1: VILLAGE SQUARE */}
          {tab === 'village' && (
            <div key="village" className="rpg-tab-panel space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D9A74A]/30 bg-[#2C190E]/75 px-4 py-3">
                <div>
                  <p className="font-display text-base font-bold text-[#FFE493]">
                    Central Square · 6 village districts
                  </p>
                  <p className="text-xs text-[#DFCBA4]">
                    Visit a district to trade goods, upgrade weapons, cook meal buffs, refine cards, or claim daily quests.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSleep();
                    onClose();
                  }}
                  className="rpg-btn-wood inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-[#FFE082] hover:brightness-110"
                >
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  Rest until dawn
                </button>
              </div>

              {/* Quick Forge & Kitchen Banner */}
              <button
                type="button"
                onClick={() => setTab('craft')}
                className="rpg-parchment group flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border-[#D99B29] px-4 py-3 text-left transition-all hover:-translate-y-0.5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#D9822B] bg-gradient-to-br from-[#6B3312] to-[#3B1908] text-[#FFD88A]">
                    <Flame className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-[#2B180A]">
                      Hearth Kitchen & Weapon Forge
                    </h3>
                    <p className="text-xs text-[#5B3A1E]">
                      Upgrade Sword, Bow & Staff up to Lv.{MAX_WEAPON_LEVEL} and cook crop & fish buffs for combat and taming.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs font-bold text-[#7A3516]">
                  {save.activeMealBuff && (
                    <span className="rounded-md bg-[#1F5A2E] px-2 py-0.5 text-[10px] font-bold text-[#C8FFD0] tabular-nums">
                      Buff · {Math.ceil(save.activeMealBuff.remainingSec)}s
                    </span>
                  )}
                  {craftReadyCount > 0 && (
                    <span className="rounded-md bg-[#7A3516] px-2 py-0.5 text-[10px] font-bold text-[#FFE89E] tabular-nums">
                      {craftReadyCount} ready
                    </span>
                  )}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </button>

              {/* 6-District Grid */}
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
                {/* 1. Cottage & Hearth */}
                <button
                  type="button"
                  onClick={() => setTab('cottage')}
                  className="rpg-parchment group relative flex flex-col justify-between gap-3 rounded-2xl p-4 text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(0,0,0,0.35)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#C98F36] bg-gradient-to-br from-[#54321D] to-[#2F1B0F] text-[#FFE493] shadow-inner">
                      <Home className="h-6 w-6" />
                    </div>
                    <span className="rpg-level-crest rounded-md px-2 py-0.5 text-[10px] font-black text-[#2B180A] tabular-nums">
                      Tier {save.cottageLevel}/4
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#2B180A]">
                      Cottage & Hearth
                    </h3>
                    <p className="mt-0.5 text-xs text-[#5B3A1E]">
                      {currentCottage.name} · {currentCottage.plots} farm plots · Rest to restore HP and advance the day.
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#9C6C3A]/30 pt-2.5 text-[11px] font-bold">
                    <span className={nextCottage && save.gold >= nextCottage.cost ? 'text-[#216E2F]' : 'text-[#6B4423]'}>
                      {nextCottage
                        ? save.gold >= nextCottage.cost
                          ? `Ready to upgrade (${nextCottage.cost}g)`
                          : `Next: ${nextCottage.cost}g`
                        : 'Max tier reached'}
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#7A4E24] transition-transform group-hover:translate-x-1" />
                  </div>
                </button>

                {/* 2. Mina's Market */}
                <button
                  type="button"
                  onClick={() => setTab('buy')}
                  className="rpg-parchment group relative flex flex-col justify-between gap-3 rounded-2xl p-4 text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(0,0,0,0.35)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#D96B52] bg-gradient-to-br from-[#6D2E20] to-[#3B1810] text-[#FFD0C4] shadow-inner">
                      <ShoppingBag className="h-6 w-6" />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#A85D4B]/50 bg-[#FBEAE4] px-2 py-0.5 text-[10px] font-bold text-[#6E2A1C]">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: merchantNpc?.color ?? '#D96B52' }}
                      />
                      {merchantNpc?.name ?? 'Mina'}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#2B180A]">
                      Mina&apos;s Market
                    </h3>
                    <p className="mt-0.5 text-xs text-[#5B3A1E]">
                      Buy Heart Orbs, healing potions, rare Moonberry seeds, and random card packs.
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#9C6C3A]/30 pt-2.5 text-[11px] font-bold text-[#6B4423]">
                    <span className="tabular-nums">Balance: {save.gold}g</span>
                    <ArrowRight className="h-4 w-4 text-[#7A4E24] transition-transform group-hover:translate-x-1" />
                  </div>
                </button>

                {/* 3. Bram's Forge & Deck */}
                <button
                  type="button"
                  onClick={() => (onOpenDeck ? onOpenDeck() : setTab('craft'))}
                  className="rpg-parchment group relative flex flex-col justify-between gap-3 rounded-2xl p-4 text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(0,0,0,0.35)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#4F6D7A] bg-gradient-to-br from-[#2B4350] to-[#1A2A33] text-[#BDE6FF] shadow-inner">
                      <Anvil className="h-6 w-6" />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#4F6D7A]/45 bg-[#E6F1F6] px-2 py-0.5 text-[10px] font-bold text-[#25404D]">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: blacksmithNpc?.color ?? '#4F6D7A' }}
                      />
                      {blacksmithNpc?.name ?? 'Bram'}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#2B180A]">
                      Card Forge & Deck
                    </h3>
                    <p className="mt-0.5 text-xs text-[#5B3A1E]">
                      Enhance cards, reroll affixes, fuse 3-to-1 upgrades, and arrange combo chains.
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#9C6C3A]/30 pt-2.5 text-[11px] font-bold text-[#25404D]">
                    <span className="tabular-nums">{save.cards.length} cards · {save.dust} dust</span>
                    <ArrowRight className="h-4 w-4 text-[#25404D] transition-transform group-hover:translate-x-1" />
                  </div>
                </button>

                {/* 4. Rowan's Farm & Ledger */}
                <button
                  type="button"
                  onClick={() => setTab('sell')}
                  className="rpg-parchment group relative flex flex-col justify-between gap-3 rounded-2xl p-4 text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(0,0,0,0.35)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#6C8E53] bg-gradient-to-br from-[#3A5A2B] to-[#203318] text-[#B8F2A6] shadow-inner">
                      <Sprout className="h-6 w-6" />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#6C8E53]/45 bg-[#EAF5E4] px-2 py-0.5 text-[10px] font-bold text-[#2C4F1E]">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: farmerNpc?.color ?? '#6C8E53' }}
                      />
                      {farmerNpc?.name ?? 'Rowan'}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#2B180A]">
                      Rowan&apos;s Farm & Dock
                    </h3>
                    <p className="mt-0.5 text-xs text-[#5B3A1E]">
                      Track harvests from {currentCottage.plots} plots and sell extra crops or fish for gold.
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#9C6C3A]/30 pt-2.5 text-[11px] font-bold">
                    <span className={totalSellValue > 0 ? 'text-[#216E2F] tabular-nums' : 'text-[#6B4423] tabular-nums'}>
                      {totalSellValue > 0
                        ? `Ready to sell +${totalSellValue}g`
                        : `${totalCropQty} crops · ${totalFishQty} fish`}
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#3A5A2B] transition-transform group-hover:translate-x-1" />
                  </div>
                </button>

                {/* 5. Pet Sanctuary */}
                <button
                  type="button"
                  onClick={() => (onOpenPets ? onOpenPets() : setTab('village'))}
                  className="rpg-parchment group relative flex flex-col justify-between gap-3 rounded-2xl p-4 text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(0,0,0,0.35)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#C7658A] bg-gradient-to-br from-[#612741] to-[#361324] text-[#FFC0D8] shadow-inner">
                      <PawPrint className="h-6 w-6" />
                    </div>
                    <span className="rounded-md border border-[#C7658A]/45 bg-[#FCEBF2] px-2 py-0.5 text-[10px] font-bold text-[#7A2146] tabular-nums">
                      {save.pets.length} pets
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#2B180A]">
                      Pet Sanctuary
                    </h3>
                    <p className="mt-0.5 text-xs text-[#5B3A1E]">
                      Feed fish to raise bond, manage companions, and press Tab anytime to quick-swap pets.
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#9C6C3A]/30 pt-2.5 text-[11px] font-bold text-[#7A2146]">
                    <span className="tabular-nums">Tamed: {save.petsCaught} · Slain: {save.monstersDefeated}</span>
                    <ArrowRight className="h-4 w-4 text-[#7A2146] transition-transform group-hover:translate-x-1" />
                  </div>
                </button>

                {/* 6. Notice Board */}
                <button
                  type="button"
                  onClick={() => setTab('quests')}
                  className={`rpg-parchment group relative flex flex-col justify-between gap-3 rounded-2xl p-4 text-left transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(0,0,0,0.35)] ${
                    readyQuestsCount > 0 ? 'ring-2 ring-[#E89B3C]' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#B8523A] bg-gradient-to-br from-[#61271A] to-[#3B160D] text-[#FFE0A6] shadow-inner">
                      <ScrollText className="h-6 w-6" />
                    </div>
                    {readyQuestsCount > 0 ? (
                      <span className="rpg-wax-seal animate-pulse rounded-full px-2.5 py-0.5 text-[10px] font-black text-[#FFF5E2] tabular-nums">
                        {readyQuestsCount} ready!
                      </span>
                    ) : (
                      <span className="rounded-md border border-[#9C6C3A]/40 bg-[#F4E6C9] px-2 py-0.5 text-[10px] font-bold text-[#5C3B1E] tabular-nums">
                        {claimedQuestsCount}/{totalQuestsCount} done
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#2B180A]">
                      Notice Board
                    </h3>
                    <p className="mt-0.5 text-xs text-[#5B3A1E]">
                      Daily village commissions — earn gold, enhancement dust, and Heart Orbs.
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#9C6C3A]/30 pt-2.5 text-[11px] font-bold text-[#7A3516]">
                    <span className="tabular-nums">
                      {remainingGoldReward > 0
                        ? `Left: +${remainingGoldReward}g · +${remainingDustReward} dust`
                        : 'All rewards claimed today!'}
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#7A3516] transition-transform group-hover:translate-x-1" />
                  </div>
                </button>
              </div>

              {/* Status Footer Strip */}
              <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-[#D9A74A]/30 bg-[#2C190E]/75 p-3 text-xs sm:grid-cols-4">
                <div className="rounded-lg bg-[#3B2314]/80 px-3 py-2">
                  <p className="text-[10px] font-semibold text-[#D5BFA0]">Farm Plots</p>
                  <p className="mt-0.5 font-bold text-[#A8F2B2] tabular-nums">
                    {readyCropsCount > 0 ? `${readyCropsCount} ready to pick` : `${plantedPlots}/${currentCottage.plots} planted`}
                  </p>
                </div>
                <div className="rounded-lg bg-[#3B2314]/80 px-3 py-2">
                  <p className="text-[10px] font-semibold text-[#D5BFA0]">Goods Value</p>
                  <p className="mt-0.5 font-bold text-[#FFE082] tabular-nums">
                    {totalSellValue > 0 ? `+${totalSellValue}g` : 'Empty'}
                  </p>
                </div>
                <div className="rounded-lg bg-[#3B2314]/80 px-3 py-2">
                  <p className="text-[10px] font-semibold text-[#D5BFA0]">Daily Quests</p>
                  <p className="mt-0.5 font-bold text-[#FFD0C4] tabular-nums">
                    {readyQuestsCount > 0
                      ? `${readyQuestsCount} ready to claim`
                      : `${claimedQuestsCount}/${totalQuestsCount} done`}
                  </p>
                </div>
                <div className="rounded-lg bg-[#3B2314]/80 px-3 py-2">
                  <p className="text-[10px] font-semibold text-[#D5BFA0]">{t(lang, 'Bosses (W · F · I · N)', 'Boss (Rừng·Lửa·Băng·Đêm)')}</p>
                  <p className="mt-0.5 font-bold text-[#C8DEFF] tabular-nums">
                    {save.bossDefeats} · {save.cavernBossDefeats ?? 0} · {save.frostBossDefeats ?? 0} · {save.nightMiniBossDefeats ?? 0}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: HOME & REST */}
          {tab === 'cottage' && (
            <div key="cottage" className="rpg-tab-panel space-y-4">
              <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
                <div className="rpg-parchment flex flex-col justify-between gap-4 rounded-2xl p-5 lg:col-span-2 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-4">
                    <div className="rpg-level-crest flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl text-[#2B180A]">
                      <Home className="h-5 w-5" />
                      <span className="font-display text-sm leading-none font-black">{villageRoman}</span>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#7A4E24] tabular-nums">
                        Current Home · Tier {currentCottage.level}/4 · {currentCottage.plots} farm plots
                      </p>
                      <h3 className="font-display text-2xl font-bold text-[#2B180A]">
                        {currentCottage.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#4C2F18]">
                        {nextCottage
                          ? `Next upgrade: ${nextCottage.name} (${nextCottage.bonus})`
                          : 'Your homestead has reached maximum prosperity!'}
                      </p>
                    </div>
                  </div>
                  {nextCottage && (
                    <button
                      type="button"
                      disabled={save.gold < nextCottage.cost}
                      onClick={upgradeCottage}
                      className="rpg-btn-gold inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-3 text-xs font-bold tabular-nums disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Hammer className="h-4 w-4" aria-hidden="true" />
                      Upgrade ({nextCottage.cost}g)
                    </button>
                  )}
                </div>

                <div className="rpg-parchment flex flex-col justify-between gap-3 rounded-2xl p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#65AFFF] bg-[#1F3448] text-[#9ECBFF]">
                      <Moon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#2B180A]">Sleep till Dawn</h3>
                      <p className="text-[11px] leading-snug text-[#4C2F18]">
                        Restore HP & stamina, grow crops +45%, gain +25g & +1 Heart Orb, and refresh quests.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onSleep();
                      onClose();
                    }}
                    className="rpg-btn-wood inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-[#FFE082]"
                  >
                    <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                    Rest by the hearth
                  </button>
                </div>
              </div>

              {/* 4-Tier Upgrade Roadmap */}
              <div>
                <h3 className="mb-2.5 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FFE082]">
                  <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                  Homestead Upgrade Roadmap (4 Tiers)
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {COTTAGE_UPGRADES.map((tier, idx) => {
                    const isBuilt = save.cottageLevel > tier.level;
                    const isCurrent = save.cottageLevel === tier.level;
                    const isNext = save.cottageLevel + 1 === tier.level;
                    const canAfford = save.gold >= tier.cost;
                    return (
                      <div
                        key={tier.level}
                        className={`relative flex flex-col justify-between gap-3 rounded-2xl border-2 p-4 transition-all ${
                          isCurrent
                            ? 'rpg-parchment border-[#D99B29] ring-2 ring-[#FFE082]/60'
                            : isBuilt
                              ? 'rpg-parchment-inset border-[#5EB56D]/70 opacity-95'
                              : isNext
                                ? 'rpg-parchment border-[#C98F36]'
                                : 'border-[#5E412A] bg-[#2D1B10]/85 text-[#D8C5A2]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg font-display text-sm font-black ${
                                isCurrent || isBuilt
                                  ? 'rpg-level-crest text-[#2B180A]'
                                  : isNext
                                    ? 'border border-[#C98F36] bg-[#4A2D18] text-[#FFE082]'
                                    : 'border border-[#5E412A] bg-[#21130B] text-[#9A8468]'
                              }`}
                            >
                              {ROMAN_TIERS[idx]}
                            </span>
                            {isBuilt && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-[#1F5A2E] px-2 py-0.5 text-[10px] font-bold text-[#C8FFD0]">
                                <CheckCircle2 className="h-3 w-3" /> Built
                              </span>
                            )}
                            {isCurrent && (
                              <span className="rounded-md bg-[#5C3408] px-2 py-0.5 text-[10px] font-bold text-[#FFE89E]">
                                Current
                              </span>
                            )}
                            {isNext && (
                              <span className="rounded-md bg-[#7A3516] px-2 py-0.5 text-[10px] font-bold text-[#FFE0B5]">
                                Next
                              </span>
                            )}
                            {!isBuilt && !isCurrent && !isNext && (
                              <Lock className="h-3.5 w-3.5 text-[#9A8468]" aria-hidden="true" />
                            )}
                          </div>

                          <h4
                            className={`mt-3 font-display text-base font-bold ${
                              isBuilt || isCurrent || isNext ? 'text-[#2B180A]' : 'text-[#EBDABA]'
                            }`}
                          >
                            {tier.name}
                          </h4>
                          <p
                            className={`mt-1 text-xs font-semibold tabular-nums ${
                              isBuilt || isCurrent || isNext ? 'text-[#6B4423]' : 'text-[#B5A082]'
                            }`}
                          >
                            {tier.plots} farm plots
                          </p>
                          <p
                            className={`mt-0.5 text-[11px] ${
                              isBuilt || isCurrent || isNext ? 'text-[#4C2F18]' : 'text-[#A08A6C]'
                            }`}
                          >
                            {tier.bonus}
                          </p>
                        </div>

                        <div className="border-t border-current/15 pt-2.5">
                          {isNext ? (
                            <button
                              type="button"
                              disabled={!canAfford}
                              onClick={upgradeCottage}
                              className="rpg-btn-gold w-full rounded-lg px-3 py-2 text-xs font-bold tabular-nums disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {canAfford ? `Build (${tier.cost}g)` : `Need ${tier.cost}g`}
                            </button>
                          ) : (
                            <span
                              className={`block text-center text-[11px] font-bold tabular-nums ${
                                isBuilt
                                  ? 'text-[#256632]'
                                  : isCurrent
                                    ? 'text-[#7A4E24]'
                                    : 'text-[#A08A6C]'
                              }`}
                            >
                              {tier.cost === 0 ? 'Starter' : `${tier.cost}g`}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: WEAPON FORGE & HEARTH KITCHEN */}
          {tab === 'craft' && (
            <div key="craft" className="rpg-tab-panel space-y-5">
              {/* Active Meal Buff Banner */}
              {save.activeMealBuff && (() => {
                const activeRecipe = COOKING_RECIPES.find((r) => r.id === save.activeMealBuff?.recipeId);
                return (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#5EB56D]/70 bg-gradient-to-r from-[#1D4025] via-[#265432] to-[#1D4025] px-4 py-3 text-xs text-[#E8FFEC]">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#8CF09E]/60 bg-[#142D1A] text-[#9CF0A6]">
                        <UtensilsCrossed className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-display text-sm font-bold text-[#C8FFD0]">
                          Active Meal: {activeRecipe?.name ?? 'Hearty Meal'}
                        </p>
                        <p className="text-[11px] text-[#A8E8B5]">
                          {activeRecipe?.desc}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-lg border border-[#8CF09E]/45 bg-[#122617] px-3 py-1.5 text-xs font-black text-[#FFE082] tabular-nums">
                      {Math.ceil(save.activeMealBuff.remainingSec)}s left
                    </span>
                  </div>
                );
              })()}

              {/* Weapon Forge Section */}
              <section className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="inline-flex items-center gap-1.5 font-display text-lg font-bold text-[#FFE493]">
                      <Anvil className="h-5 w-5 text-[#9ECBFF]" aria-hidden="true" />
                      Bram&apos;s Weapon Forge
                    </h3>
                    <p className="text-xs text-[#DFCBA4]">
                      Temper your Sword, Bow, and Staff up to Lv.{MAX_WEAPON_LEVEL} for permanent base damage bonuses.
                    </p>
                  </div>
                  <div className="flex items-center gap-3 rounded-xl border border-[#D9A74A]/35 bg-[#2A180D]/80 px-3 py-1.5 text-xs font-bold tabular-nums">
                    <span className="inline-flex items-center gap-1 text-[#FFE082]">
                      <PixelItemIcon kind="gold" className="h-4 w-4" /> {save.gold}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#DFB8FF]">
                      <PixelItemIcon kind="dust" className="h-4 w-4" /> {save.dust}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {(['sword', 'bow', 'staff'] as WeaponType[]).map((w) => {
                    const meta = WEAPON_META[w];
                    const lv = weaponLevels[w] ?? 1;
                    const isMax = lv >= MAX_WEAPON_LEVEL;
                    const curBonus = getWeaponDamageBonus(lv);
                    const nextBonus = isMax ? curBonus : getWeaponDamageBonus(lv + 1);
                    const cost = getWeaponUpgradeCost(lv);
                    const canAfford = save.gold >= cost.gold && save.dust >= cost.dust;
                    const isEquipped = save.weapon === w;
                    return (
                      <div
                        key={w}
                        className={`rpg-parchment flex flex-col justify-between gap-3 rounded-2xl p-4 ${
                          isEquipped ? 'ring-2 ring-[#E89B3C]' : ''
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 bg-[#2B1B10]"
                              style={{ borderColor: meta.color, color: meta.color }}
                            >
                              <WeaponGlyph weapon={w} className="h-6 w-6" />
                            </div>
                            <div className="flex flex-col items-end gap-1">
                              <span className="rpg-level-crest rounded-md px-2 py-0.5 text-[10px] font-black text-[#2B180A] tabular-nums">
                                Lv.{lv}/{MAX_WEAPON_LEVEL}
                              </span>
                              {isEquipped && (
                                <span className="rounded bg-[#1F5A2E] px-1.5 py-0.5 text-[9px] font-bold text-[#C8FFD0]">
                                  Equipped
                                </span>
                              )}
                            </div>
                          </div>

                          <div>
                            <h4 className="font-display text-base font-bold text-[#2B180A]">
                              {meta.name}
                            </h4>
                            <p className="mt-0.5 text-[11px] leading-snug text-[#5B3A1E]">
                              {meta.desc}
                            </p>
                          </div>

                          <div className="rounded-lg border border-[#8B6037]/25 bg-white/55 px-2.5 py-1.5 text-xs font-bold text-[#4A2C12] tabular-nums">
                            Base DMG: {meta.baseDmg + curBonus}
                            {!isMax && (
                              <span className="text-[#1F6A2E]"> → {meta.baseDmg + nextBonus} (+{nextBonus - curBonus})</span>
                            )}
                          </div>
                        </div>

                        <div className="space-y-1.5 border-t border-[#9C6C3A]/30 pt-2.5">
                          <button
                            type="button"
                            disabled={isMax || !canAfford}
                            onClick={() => handleUpgradeWeapon(w)}
                            className="rpg-btn-gold inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold tabular-nums disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <Hammer className="h-3.5 w-3.5" aria-hidden="true" />
                            {isMax ? (
                              <span>Max Tier Reached</span>
                            ) : (
                              <>
                                <span>Upgrade</span>
                                <span>({cost.gold}g · {cost.dust} dust)</span>
                              </>
                            )}
                          </button>
                          {!isEquipped && (
                            <button
                              type="button"
                              onClick={() => {
                                sfx.pickup();
                                onUpdate({ ...save, weapon: w });
                                flash(`Equipped ${meta.name}.`);
                              }}
                              className="rpg-btn-wood w-full rounded-lg px-3 py-1 text-[11px] font-bold text-[#F5DFB0]"
                            >
                              Equip {meta.short}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Relic Forge Section (Boss Materials & Rare Relic Weapons) */}
              <section className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="inline-flex items-center gap-1.5 font-display text-lg font-bold text-[#FFE493]">
                      <Sparkles className="h-5 w-5 text-[#B494FF]" aria-hidden="true" />
                      {t(lang, 'Relic Forge', 'Lò Rèn Thần Binh')}
                    </h3>
                    <p className="text-xs text-[#DFCBA4]">
                      {t(
                        lang,
                        'Forge or equip legendary relics using cores dropped by Cavern, Frost, and Night bosses.',
                        'Rèn hoặc trang bị thần binh hiếm từ nguyên liệu rơi ra khi hạ Boss Hang Lửa, Hang Băng và Đêm.'
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#D9A74A]/35 bg-[#2A180D]/80 px-3 py-1.5 text-[11px] font-bold tabular-nums">
                    {(['ember_core', 'frost_core', 'moonfang_shard'] as BossMaterialId[]).map((mId) => {
                      const bm = BOSS_MATERIAL_META[mId];
                      const qty = save.bossMaterials?.[mId] ?? 0;
                      return (
                        <span
                          key={mId}
                          className="inline-flex items-center gap-1"
                          style={{ color: bm.color }}
                          title={bm.source}
                        >
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: bm.color }} />
                          {lang === 'vi' ? bm.nameVi : bm.name}: {qty}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {(['ember_blade', 'glacier_bow', 'storm_staff'] as RelicWeaponId[]).map((rId) => {
                    const relic = RELIC_WEAPONS[rId];
                    const unlocked = (save.unlockedRelics ?? []).includes(rId);
                    const equipped = save.equippedRelic?.[relic.weapon] === rId;
                    const mats = save.bossMaterials ?? { ember_core: 0, frost_core: 0, moonfang_shard: 0 };
                    const hasMats = (Object.entries(relic.materials) as Array<[BossMaterialId, number]>).every(
                      ([k, need]) => (mats[k] ?? 0) >= need
                    );
                    const canCraft = !unlocked && save.gold >= relic.goldCost && hasMats;
                    return (
                      <div
                        key={rId}
                        className={`rpg-parchment flex flex-col justify-between gap-2.5 rounded-2xl p-4 ${
                          equipped ? 'ring-2 ring-[#B494FF]' : unlocked ? 'ring-1 ring-[#D9A74A]' : ''
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 bg-[#231710]"
                              style={{ borderColor: relic.color, color: relic.color }}
                            >
                              <WeaponGlyph weapon={relic.weapon} className="h-5 w-5" />
                            </div>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[9px] font-black ${
                                equipped
                                  ? 'bg-[#3B215D] text-[#E9D5FF]'
                                  : unlocked
                                    ? 'bg-[#1F5A2E] text-[#C8FFD0]'
                                    : 'bg-[#3B2518] text-[#FFE082]'
                              }`}
                            >
                              {equipped
                                ? t(lang, 'Equipped', 'Đang dùng')
                                : unlocked
                                  ? t(lang, 'Owned', 'Đã sở hữu')
                                  : `${relic.goldCost}g`}
                            </span>
                          </div>
                          <h4 className="font-display text-base font-bold text-[#2B180A]">
                            {lang === 'vi' ? relic.nameVi : relic.name}
                          </h4>
                          <p className="text-[11px] font-bold text-[#5B3A1E] tabular-nums">
                            +{relic.dmgBonus} DMG · +{relic.critBonus}% Crit
                          </p>
                          <p className="text-[11px] leading-snug text-[#4C2F18]">
                            {lang === 'vi' ? relic.passiveTextVi : relic.passiveText}
                          </p>
                          {!unlocked && (
                            <div className="flex flex-wrap gap-1 pt-1">
                              {(Object.entries(relic.materials) as Array<[BossMaterialId, number]>).map(([mKey, need]) => {
                                const bm = BOSS_MATERIAL_META[mKey];
                                const have = mats[mKey] ?? 0;
                                return (
                                  <span
                                    key={mKey}
                                    className={`rounded border px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                                      have >= need
                                        ? 'border-[#5EB56D]/60 bg-[#E6F7E8] text-[#1D5726]'
                                        : 'border-[#B8523A]/45 bg-[#FFEBE6] text-[#7A2518]'
                                    }`}
                                  >
                                    {lang === 'vi' ? bm.nameVi : bm.name} {have}/{need}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={equipped || (!unlocked && !canCraft)}
                          onClick={() => {
                            if (unlocked && onEquipRelic) {
                              onEquipRelic(relic.weapon, rId);
                              flash(t(lang, `Equipped ${relic.name}`, `Đã trang bị ${relic.nameVi}`));
                            } else if (!unlocked && onCraftRelic) {
                              onCraftRelic(rId);
                              flash(t(lang, `Forged ${relic.name}!`, `Đã rèn ${relic.nameVi}!`));
                            }
                          }}
                          className={`${unlocked ? 'rpg-btn-green' : 'rpg-btn-gold'} inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45`}
                        >
                          {equipped
                            ? t(lang, 'Equipped', 'Đang dùng')
                            : unlocked
                              ? t(lang, 'Equip Relic', 'Trang bị')
                              : t(lang, 'Forge Relic', 'Rèn Thần Binh')}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Hearth Kitchen Section */}
              <section className="space-y-2.5">
                <div>
                  <h3 className="inline-flex items-center gap-1.5 font-display text-lg font-bold text-[#FFE493]">
                    <UtensilsCrossed className="h-5 w-5 text-[#FF9B6A]" aria-hidden="true" />
                    Hearth Kitchen
                  </h3>
                  <p className="text-xs text-[#DFCBA4]">
                    Cook fresh crops and river fish into timed meal buffs. Only one meal buff is active at a time.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {COOKING_RECIPES.map((recipe) => {
                    const ready = canCookRecipe(recipe.id);
                    const isActive = save.activeMealBuff?.recipeId === recipe.id;
                    return (
                      <div
                        key={recipe.id}
                        className={`rpg-parchment flex flex-col justify-between gap-3 rounded-2xl p-4 ${
                          isActive ? 'ring-2 ring-[#5EB56D]' : ''
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <div
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 bg-[#3B2112]"
                                style={{ borderColor: recipe.color, color: recipe.color }}
                              >
                                <Flame className="h-5 w-5" />
                              </div>
                              <div>
                                <h4 className="font-display text-base font-bold text-[#2B180A]">
                                  {recipe.name}
                                </h4>
                                <p className="text-[11px] font-bold text-[#7A3516] tabular-nums">
                                  {recipe.desc} · {recipe.durationSec}s
                                </p>
                              </div>
                            </div>
                            {isActive && (
                              <span className="rounded-md bg-[#1F5A2E] px-2 py-0.5 text-[10px] font-bold text-[#C8FFD0]">
                                Active
                              </span>
                            )}
                          </div>

                          {/* Ingredients */}
                          <div className="flex flex-wrap gap-1.5">
                            {(Object.entries(recipe.crops) as Array<[CropId, number]>).map(([cropId, need]) => {
                              const have = save.harvested[cropId] ?? 0;
                              const ok = have >= need;
                              return (
                                <span
                                  key={cropId}
                                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-bold tabular-nums ${
                                    ok
                                      ? 'border-[#5EB56D]/60 bg-[#E6F7E8] text-[#1D5726]'
                                      : 'border-[#B8523A]/45 bg-[#FFEBE6] text-[#7A2518]'
                                  }`}
                                >
                                  <PixelItemIcon kind={cropId} className="h-4 w-4" />
                                  {CROP_META[cropId].name} {have}/{need}
                                </span>
                              );
                            })}
                            {(Object.entries(recipe.fish) as Array<[FishId, number]>).map(([fishId, need]) => {
                              const have = save.fishCaught[fishId] ?? 0;
                              const ok = have >= need;
                              return (
                                <span
                                  key={fishId}
                                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-bold tabular-nums ${
                                    ok
                                      ? 'border-[#5E9CF0]/60 bg-[#E5F2FF] text-[#1A4380]'
                                      : 'border-[#B8523A]/45 bg-[#FFEBE6] text-[#7A2518]'
                                  }`}
                                >
                                  <PixelItemIcon kind={fishId} className="h-4 w-4" />
                                  {FISH_META[fishId].name} {have}/{need}
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!ready}
                          onClick={() => handleCook(recipe.id)}
                          className={`${ready ? 'rpg-btn-green' : 'rpg-btn-wood'} inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45`}
                        >
                          <UtensilsCrossed className="h-3.5 w-3.5" aria-hidden="true" />
                          {ready ? (isActive ? 'Refresh Meal Buff' : `Cook ${recipe.name}`) : 'Need More Ingredients'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* TAB 4: MARKET */}
          {tab === 'buy' && (
            <div key="buy" className="rpg-tab-panel space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D96B52]/40 bg-[#3B2114]/85 px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#FFD0C4] bg-[#8C3927] text-sm font-black text-[#FFF5DF]">
                    M
                  </div>
                  <div>
                    <p className="font-display text-sm font-bold text-[#FFE493]">
                      {merchantNpc?.name ?? 'Mina'}&apos;s Stall
                    </p>
                    <p className="text-xs text-[#E5D4B2]">
                      &ldquo;Fresh supplies every morning — stock up before heading east!&rdquo;
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#D9A74A]/40 bg-[#2A180D] px-3 py-1.5 text-xs font-bold text-[#FFE082] tabular-nums">
                  <Coins className="h-3.5 w-3.5" /> {save.gold}g available
                </span>
              </div>

              <div>
                <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#FFE082]">
                  Hunting & Farm Supplies
                </h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <button
                    type="button"
                    disabled={save.gold < 30}
                    onClick={() => buyItem(30, '3 Heart Orbs', (s) => ({ ...s, heartOrbs: s.heartOrbs + 3 }))}
                    className="rpg-parchment flex items-center justify-between gap-3 rounded-2xl px-4 py-4 text-left transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#FF85AE]/50 bg-[#5E1D34]">
                        <PixelItemIcon kind="heart_orb" className="h-7 w-7" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#2B180A]">3 Heart Orbs</p>
                        <p className="text-xs text-[#6B4423]">Throw at weakened monsters to tame companions</p>
                        <p className="mt-0.5 text-[11px] font-bold text-[#8A2C4D] tabular-nums">
                          Owned: {save.heartOrbs}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold tabular-nums ${
                        save.gold < 30 ? 'bg-[#6E231D] text-[#FFD5CE]' : 'bg-[#3B2518] text-[#FFE082]'
                      }`}
                    >
                      30g
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={save.gold < 25}
                    onClick={() => buyItem(25, '2 Healing Potions', (s) => ({ ...s, potions: s.potions + 2 }))}
                    className="rpg-parchment flex items-center justify-between gap-3 rounded-2xl px-4 py-4 text-left transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#76EB88]/45 bg-[#1F4A2B]">
                        <PixelItemIcon kind="potion" className="h-7 w-7" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#2B180A]">2 Healing Potions</p>
                        <p className="text-xs text-[#6B4423]">Restore 45% HP instantly in battle (R key)</p>
                        <p className="mt-0.5 text-[11px] font-bold text-[#1F5A2E] tabular-nums">
                          Owned: {save.potions}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold tabular-nums ${
                        save.gold < 25 ? 'bg-[#6E231D] text-[#FFD5CE]' : 'bg-[#3B2518] text-[#FFE082]'
                      }`}
                    >
                      25g
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={save.gold < 18}
                    onClick={() =>
                      buyItem(18, '2 Moonberry Seeds', (s) => ({
                        ...s,
                        seeds: { ...s.seeds, moon_berry: (s.seeds.moon_berry ?? 0) + 2 },
                      }))
                    }
                    className="rpg-parchment flex items-center justify-between gap-3 rounded-2xl px-4 py-4 text-left transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#7DB5FF]/45 bg-[#27466E]">
                        <PixelItemIcon kind="moon_berry" className="h-7 w-7" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#2B180A]">2 Moonberry Seeds</p>
                        <p className="text-xs text-[#6B4423]">Fast-growing crop used for selling & cooking</p>
                        <p className="mt-0.5 text-[11px] font-bold text-[#234A78] tabular-nums">
                          Seeds owned: {save.seeds.moon_berry ?? 0}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold tabular-nums ${
                        save.gold < 18 ? 'bg-[#6E231D] text-[#FFD5CE]' : 'bg-[#3B2518] text-[#FFE082]'
                      }`}
                    >
                      18g
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={save.gold < 75}
                    onClick={buyRandomCard}
                    className="rpg-parchment flex items-center justify-between gap-3 rounded-2xl border-[#9B5DE5] px-4 py-4 text-left transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#D39BFF]/50 bg-[#342246]">
                        <PixelItemIcon kind="card_pack" className="h-7 w-7" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#4B1D7A]">Random Card Pack</p>
                        <p className="text-xs text-[#6B4423]">Chance to pull Epic or Legendary combo cards</p>
                        <p className="mt-0.5 text-[11px] font-bold text-[#5A298D] tabular-nums">
                          Deck size: {save.cards.length} cards
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold tabular-nums ${
                        save.gold < 75 ? 'bg-[#6E231D] text-[#FFD5CE]' : 'bg-[#3B2518] text-[#FFE082]'
                      }`}
                    >
                      75g
                    </span>
                  </button>
                </div>
              </div>

              {onOpenDeck && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#4F6D7A]/45 bg-[#20333D]/80 px-4 py-3">
                  <div className="flex items-center gap-2.5 text-xs text-[#DCECF5]">
                    <Anvil className="h-4 w-4 text-[#9ECBFF]" />
                    <span>Want to upgrade or reroll new cards? Stop by {blacksmithNpc?.name ?? 'Bram'}&apos;s Card Forge.</span>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenDeck}
                    className="rpg-btn-wood inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-[#BDE6FF]"
                  >
                    Open Card Forge
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: SELL GOODS */}
          {tab === 'sell' && (
            <div key="sell" className="rpg-tab-panel space-y-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[#D9A74A]/30 bg-[#2C190E]/80 px-4 py-3">
                  <p className="text-[11px] font-semibold text-[#D5BFA0]">Harvested Crops</p>
                  <p className="mt-0.5 font-display text-lg font-bold text-[#A8F2B2] tabular-nums">
                    {totalCropQty} pcs · +{totalCropValue}g
                  </p>
                </div>
                <div className="rounded-xl border border-[#D9A74A]/30 bg-[#2C190E]/80 px-4 py-3">
                  <p className="text-[11px] font-semibold text-[#D5BFA0]">Fresh Fish</p>
                  <p className="mt-0.5 font-display text-lg font-bold text-[#A6D4FF] tabular-nums">
                    {totalFishQty} fish · +{totalFishValue}g
                  </p>
                </div>
                <div className="rounded-xl border border-[#D9A74A]/45 bg-[#3D2512]/85 px-4 py-3">
                  <p className="text-[11px] font-semibold text-[#F5DFB0]">Estimated Value</p>
                  <p className="mt-0.5 font-display text-lg font-bold text-[#FFE082] tabular-nums">
                    +{totalSellValue}g
                  </p>
                </div>
              </div>

              {/* Crops */}
              <div>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <h3 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FFE082]">
                    <Sprout className="h-4 w-4 text-[#9CF0A6]" /> Crop Storage
                  </h3>
                  <button
                    type="button"
                    disabled={totalCropValue <= 0}
                    onClick={sellAllCrops}
                    className="rpg-btn-gold rounded-lg px-3.5 py-1.5 text-xs font-bold tabular-nums disabled:opacity-40"
                  >
                    Sell All Crops (+{totalCropValue}g)
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {(Object.keys(CROP_META) as CropId[]).map((id) => {
                    const meta = CROP_META[id];
                    const qty = save.harvested[id] ?? 0;
                    return (
                      <div
                        key={id}
                        className="rpg-parchment-inset flex items-center justify-between gap-3 rounded-xl px-4 py-3"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#8B6037]/40 bg-[#FFF8E6]">
                            <PixelItemIcon kind={id} className="h-6 w-6" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-[#2B180A]">
                              {meta.name} <span className="text-[#6B4423] tabular-nums">×{qty}</span>
                            </p>
                            <p className="text-[11px] text-[#6B4423] tabular-nums">
                              {meta.sellPrice}g each · Seeds: {save.seeds[id] ?? 0}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={qty <= 0}
                          onClick={() => sellCrop(id)}
                          className="rpg-btn-green shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-bold tabular-nums disabled:opacity-40"
                        >
                          Sell (+{qty * meta.sellPrice})
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Fish */}
              <div>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <h3 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FFE082]">
                    <Fish className="h-4 w-4 text-[#9ECBFF]" /> River Fish Basket
                  </h3>
                  <button
                    type="button"
                    disabled={totalFishValue <= 0}
                    onClick={sellAllFish}
                    className="rpg-btn-gold rounded-lg px-3.5 py-1.5 text-xs font-bold tabular-nums disabled:opacity-40"
                  >
                    Sell All Fish (+{totalFishValue}g)
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {(Object.keys(FISH_META) as FishId[]).map((id) => {
                    const meta = FISH_META[id];
                    const qty = save.fishCaught[id] ?? 0;
                    return (
                      <div
                        key={id}
                        className="rpg-parchment-inset flex items-center justify-between gap-3 rounded-xl px-4 py-3"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#5A88B5]/40 bg-[#ECF5FF]">
                            <PixelItemIcon kind={id} className="h-6 w-6" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-[#2B180A]">
                              {meta.name} <span className="text-[#6B4423] tabular-nums">×{qty}</span>
                            </p>
                            <p className="text-[11px] text-[#6B4423] tabular-nums">
                              {meta.sellPrice}g each · Pet +{meta.petXp} bond
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={qty <= 0}
                          onClick={() => sellFish(id)}
                          className="rpg-btn-green shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-bold tabular-nums disabled:opacity-40"
                        >
                          Sell (+{qty * meta.sellPrice})
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: NOTICE BOARD */}
          {tab === 'quests' && (
            <div key="quests" className="rpg-tab-panel space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-[#8C5B32] bg-gradient-to-r from-[#402413] via-[#543018] to-[#3B2112] p-4 shadow-inner">
                <div className="flex items-center gap-3.5">
                  <div className="rpg-level-crest flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-[#2B180A]">
                    <Award className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#FFE493]">
                      Day {save.dayCount} Notice Board
                    </h3>
                    <p className="text-xs text-[#E5D4B2] tabular-nums">
                      Claimed {claimedQuestsCount}/{totalQuestsCount} quests · Refreshes each morning after resting
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-bold tabular-nums">
                  {remainingGoldReward > 0 || remainingDustReward > 0 || remainingOrbsReward > 0 ? (
                    <>
                      <span className="inline-flex items-center gap-1 rounded-lg border border-[#D9A74A]/40 bg-[#2A180D]/80 px-2.5 py-1 text-[#FFE082]">
                        <PixelItemIcon kind="gold" className="h-3.5 w-3.5" /> +{remainingGoldReward}g
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-lg border border-[#A87CE0]/40 bg-[#2A180D]/80 px-2.5 py-1 text-[#DFB8FF]">
                        <PixelItemIcon kind="dust" className="h-3.5 w-3.5" /> +{remainingDustReward} dust
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-lg border border-[#E07DA0]/40 bg-[#2A180D]/80 px-2.5 py-1 text-[#FFB0CB]">
                        <PixelItemIcon kind="heart_orb" className="h-3.5 w-3.5" /> +{remainingOrbsReward}
                      </span>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#5EB56D]/50 bg-[#1F4A2B]/85 px-3 py-1.5 text-[#C8FFD0]">
                      <CheckCircle2 className="h-4 w-4" /> Daily board cleared!
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {save.dailyQuests.map((q) => {
                  const meta = getQuestMeta(q.kind);
                  const QuestIcon = meta.Icon;
                  const done = q.progress >= q.target;
                  const pct = Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100));

                  return (
                    <div
                      key={q.id}
                      className={`rpg-parchment relative flex flex-col justify-between gap-4 rounded-2xl p-5 pt-6 transition-all ${
                        done && !q.claimed
                          ? 'ring-2 ring-[#E89B3C] shadow-[0_12px_28px_rgba(232,155,60,0.25)]'
                          : q.claimed
                            ? 'opacity-75'
                            : ''
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-[#3B180E] bg-gradient-to-br from-[#D96B52] to-[#7F2414] shadow"
                      />

                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold ${meta.accent}`}
                          >
                            <QuestIcon className="h-3 w-3" aria-hidden="true" />
                            {meta.label}
                          </span>
                          <span className="text-[11px] font-semibold text-[#7A4E24]">
                            From {meta.giver}
                          </span>
                        </div>

                        <div>
                          <h4
                            className={`font-display text-lg leading-tight font-bold ${
                              q.claimed ? 'text-[#6E563D] line-through' : 'text-[#2B180A]'
                            }`}
                          >
                            {q.title}
                          </h4>
                          <p className="mt-1 text-xs leading-relaxed text-[#5B3A1E]">
                            {meta.hint}
                          </p>
                        </div>

                        <div>
                          <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-[#4C2F18] tabular-nums">
                            <span>Progress</span>
                            <span>
                              {Math.min(q.progress, q.target)} / {q.target} ({pct}%)
                            </span>
                          </div>
                          <div className="rpg-bar-track h-2.5 w-full overflow-hidden rounded-full">
                            <div
                              className={`h-full transition-all duration-300 ${
                                q.claimed
                                  ? 'bg-gradient-to-r from-[#5EB56D] to-[#9CF0A6]'
                                  : done
                                    ? 'bg-gradient-to-r from-[#E6AA35] to-[#FFE885]'
                                    : 'bg-gradient-to-r from-[#D9822B] to-[#F5C156]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold tabular-nums">
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#C99A3B]/45 bg-[#FFF3CF] px-2 py-0.5 text-[#6E4409]">
                            <PixelItemIcon kind="gold" className="h-3.5 w-3.5" /> +{q.rewardGold}g
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#9B6BD1]/40 bg-[#F2E8FF] px-2 py-0.5 text-[#522485]">
                            <PixelItemIcon kind="dust" className="h-3.5 w-3.5" /> +{q.rewardDust} dust
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#D46F92]/40 bg-[#FFEBF2] px-2 py-0.5 text-[#852144]">
                            <PixelItemIcon kind="heart_orb" className="h-3.5 w-3.5" /> +{q.rewardOrbs}
                          </span>
                        </div>
                      </div>

                      <div className="border-t border-[#9C6C3A]/30 pt-3">
                        {q.claimed ? (
                          <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#5EB56D]/50 bg-[#E6F7E8] px-3 py-2 text-xs font-bold text-[#1D5726]">
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            Reward Claimed
                          </div>
                        ) : done ? (
                          <button
                            type="button"
                            onClick={() => handleClaim(q.id, q.title)}
                            className="rpg-wax-seal inline-flex w-full animate-pulse items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-black tracking-wide text-[#FFF5E2] transition-transform hover:scale-[1.02] active:scale-95"
                          >
                            <Award className="h-4 w-4" aria-hidden="true" />
                            Claim Reward
                          </button>
                        ) : (
                          <div className="rounded-xl bg-[#EADBC0] px-3 py-2 text-center text-xs font-bold text-[#6B4423] tabular-nums">
                            {Math.max(0, q.target - q.progress)} more to go
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D9A74A]/30 bg-[#2C190E]/75 px-4 py-3 text-xs text-[#DFCBA4]">
                <span>
                  Tip: Once today&apos;s board is cleared, rest at your cottage to get fresh quests and a dawn bonus.
                </span>
                <button
                  type="button"
                  onClick={() => setTab('cottage')}
                  className="rpg-btn-wood inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-[#FFE082]"
                >
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  Go to Cottage
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Floating Feedback Toast */}
        {notice && (
          <div className="pointer-events-none absolute right-0 bottom-4 left-0 flex justify-center px-4">
            <div className="rpg-drawer-in rounded-xl border-2 border-[#D9A74A] bg-[#FFF4D2] px-4 py-2 text-xs font-bold text-[#4A2C12] shadow-xl">
              {notice}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
