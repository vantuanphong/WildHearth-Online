import { useState } from 'react';
import {
  Anvil,
  ArrowRight,
  Award,
  CheckCircle2,
  CloudRain,
  Coins,
  Compass,
  Crown,
  Fish,
  FlaskConical,
  Hammer,
  Heart,
  Home,
  Layers,
  Leaf,
  Lock,
  Moon,
  PawPrint,
  ScrollText,
  ShoppingBag,
  Sparkles,
  Sprout,
  Sun,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { sfx } from '../game/audio';
import {
  CARD_ACTIONS,
  COTTAGE_UPGRADES,
  CROP_META,
  FISH_META,
  TIER_META,
  TOWN_NPCS,
  WEATHER_META,
  generateCard,
} from '../game/data';
import { CropId, DailyQuestKind, FishId, PlayerSave } from '../game/types';
import { PixelItemIcon } from './CardArt';

export type TownTab = 'village' | 'cottage' | 'buy' | 'sell' | 'quests';

interface TownModalProps {
  save: PlayerSave;
  initialTab?: TownTab;
  onUpdate: (next: PlayerSave) => void;
  onSleep: () => void;
  onClose: () => void;
  onOpenDeck?: () => void;
  onOpenPets?: () => void;
  onClaimQuest?: (questId: string) => void;
}

const ROMAN_TIERS = ['I', 'II', 'III', 'IV'];

function getTimeLabel(t: number): string {
  if (t < 0.2) return 'Bình minh';
  if (t < 0.65) return 'Ban ngày';
  if (t < 0.84) return 'Hoàng hôn';
  return 'Đêm khuya';
}

function getQuestMeta(kind: DailyQuestKind) {
  if (kind === 'defeat_monsters') {
    return {
      label: 'Săn bắt',
      giver: 'Bác Sắt',
      hint: 'Hạ quái trong Rừng Săn ở phía Đông làng.',
      accent: 'bg-[#5E231D] text-[#FFB8A8] border-[#C95E48]',
      Icon: Swords,
    };
  }
  if (kind === 'harvest_crops') {
    return {
      label: 'Nông trại',
      giver: 'Chú Rơm',
      hint: 'Tưới nước & thu hoạch các luống cây trưởng thành.',
      accent: 'bg-[#1F4A2B] text-[#A8F2B2] border-[#5EB56D]',
      Icon: Sprout,
    };
  }
  return {
    label: 'Bến cá',
    giver: 'Cô Mây',
    hint: 'Đứng cạnh cầu gỗ gần bờ suối và thả câu.',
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
}: TownModalProps) {
  const [tab, setTab] = useState<TownTab>(initialTab);
  const [notice, setNotice] = useState<string | null>(null);

  const currentCottage = COTTAGE_UPGRADES[save.cottageLevel - 1] ?? COTTAGE_UPGRADES[0];
  const nextCottage = COTTAGE_UPGRADES[save.cottageLevel] ?? null;
  const villageRoman = ROMAN_TIERS[Math.min(ROMAN_TIERS.length - 1, Math.max(0, save.cottageLevel - 1))];

  const merchantNpc = TOWN_NPCS.find((n) => n.id === 'merchant');
  const blacksmithNpc = TOWN_NPCS.find((n) => n.id === 'blacksmith');
  const farmerNpc = TOWN_NPCS.find((n) => n.id === 'farmer');

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((cur) => (cur === msg ? null : cur)), 2600);
  };

  const buyItem = (cost: number, label: string, apply: (s: PlayerSave) => PlayerSave) => {
    if (save.gold < cost) {
      flash(`Không đủ vàng! Cần ${cost} vàng.`);
      return;
    }
    sfx.pickup();
    onUpdate(apply({ ...save, gold: save.gold - cost }));
    flash(`Đã mua ${label}!`);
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
    flash(`Đã bán ${qty} ${CROP_META[cropId].name} lấy +${price * qty} vàng.`);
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
    flash(`Đã bán ${qty} ${FISH_META[fishId].name} lấy +${price * qty} vàng.`);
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
    flash(`Đã bán hết ${count} nông sản lấy +${total} vàng!`);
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
    flash(`Đã bán hết ${count} cá câu được lấy +${total} vàng!`);
  };

  const buyRandomCard = () => {
    const cost = 75;
    if (save.gold < cost) {
      flash(`Cần ${cost} vàng để mua Gói Thẻ Ngẫu Nhiên.`);
      return;
    }
    const card = generateCard();
    sfx.upgrade();
    onUpdate({ ...save, gold: save.gold - cost, cards: [...save.cards, card] });
    flash(`Nhận thẻ ${CARD_ACTIONS[card.actionId].name} (${TIER_META[card.tier].name})!`);
  };

  const upgradeCottage = () => {
    if (!nextCottage) return;
    if (save.gold < nextCottage.cost) {
      flash(`Cần ${nextCottage.cost} vàng để nâng cấp lên ${nextCottage.name}.`);
      return;
    }
    sfx.levelUp();
    onUpdate({ ...save, gold: save.gold - nextCottage.cost, cottageLevel: nextCottage.level });
    flash(`Đã nâng cấp nhà lên ${nextCottage.name}!`);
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

  const isNight = save.timeOfDay >= 0.72 || save.timeOfDay < 0.12;
  const timeLabel = getTimeLabel(save.timeOfDay);

  const handleClaim = (questId: string, title: string) => {
    if (onClaimQuest) {
      onClaimQuest(questId);
      flash(`Đã nhận thưởng nhiệm vụ "${title}"!`);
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
      flash(`Đã nhận thưởng nhiệm vụ "${title}"!`);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Làng Lửa Ấm - Quản lý thị trấn và bảng nhiệm vụ"
      className="rpg-modal-backdrop fixed inset-0 z-40 flex items-center justify-center bg-[#120C08]/80 p-3 md:p-5 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="rpg-wood-panel rpg-gold-trim rpg-modal-enter relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl text-[#FFF5DF] shadow-[0_24px_64px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Expansive Village Header Banner */}
        <div className="relative border-b border-[#D9A74A]/40 bg-gradient-to-r from-[#3D2212] via-[#563119] to-[#3B2112] px-5 py-4 md:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              {/* Ornate Village Tier Crest */}
              <div
                className="rpg-level-crest flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl text-[#2B180A]"
                title={`Cấp làng ${save.cottageLevel}/4 — ${currentCottage.name}`}
              >
                <Crown className="h-3.5 w-3.5 text-[#5C3105]" aria-hidden="true" />
                <span className="font-display text-xl leading-none font-black tracking-tight">
                  {villageRoman}
                </span>
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-2xl font-bold tracking-tight text-[#FFE493] md:text-[26px]">
                    Làng Lửa Ấm
                  </h2>
                  <span className="rpg-level-crest inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-black text-[#2B180A] tabular-nums">
                    Lv.{save.level}
                  </span>
                  <span className="rounded-md border border-[#D9A74A]/40 bg-[#2A180D]/80 px-2 py-0.5 text-[11px] font-bold text-[#F5DFB0]">
                    {currentCottage.name}
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-[#EAD8B5]">
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    {save.weather === 'rain' ? (
                      <CloudRain className="h-3.5 w-3.5 text-[#9ECBFF]" aria-hidden="true" />
                    ) : save.weather === 'autumn' ? (
                      <Leaf className="h-3.5 w-3.5 text-[#FF9B54]" aria-hidden="true" />
                    ) : isNight ? (
                      <Moon className="h-3.5 w-3.5 text-[#9ECBFF]" aria-hidden="true" />
                    ) : (
                      <Sun className="h-3.5 w-3.5 text-[#FFD87A]" aria-hidden="true" />
                    )}
                    Ngày {save.dayCount} · {timeLabel} · {WEATHER_META[save.weather].label}
                  </span>
                  <span className="hidden text-[#D9A74A]/40 sm:inline">•</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Sprout className="h-3.5 w-3.5 text-[#9CF0A6]" aria-hidden="true" />
                    {currentCottage.plots} ô đất ({plantedPlots} đang trồng)
                  </span>
                  <span className="hidden text-[#D9A74A]/40 sm:inline">•</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Users className="h-3.5 w-3.5 text-[#FFD591]" aria-hidden="true" />
                    {TOWN_NPCS.length} cư dân
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Resource Strip */}
              <div className="hidden items-center gap-3 rounded-xl border border-[#D9A74A]/35 bg-[#2A180D]/80 px-3.5 py-2 text-xs font-bold tabular-nums sm:flex">
                <span className="inline-flex items-center gap-1 text-[#FFE082]" title="Vàng">
                  <PixelItemIcon kind="gold" className="h-4 w-4" />
                  {save.gold}
                </span>
                <span className="inline-flex items-center gap-1 text-[#DFB8FF]" title="Bụi cường hóa">
                  <PixelItemIcon kind="dust" className="h-4 w-4" />
                  {save.dust}
                </span>
                <span className="inline-flex items-center gap-1 text-[#FFB0CB]" title="Tinh Thể Tim">
                  <PixelItemIcon kind="heart_orb" className="h-4 w-4" />
                  {save.heartOrbs}
                </span>
                <span className="inline-flex items-center gap-1 text-[#9CF0A6]" title="Thuốc hồi máu">
                  <PixelItemIcon kind="potion" className="h-4 w-4" />
                  {save.potions}
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="rpg-btn-wood inline-flex h-10 w-10 items-center justify-center rounded-xl"
                aria-label="Đóng"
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
              { id: 'village', label: 'Quảng trường', Icon: Compass, badge: null },
              {
                id: 'cottage',
                label: 'Nhà & Nghỉ',
                Icon: Home,
                badge: nextCottage && save.gold >= nextCottage.cost ? 'Nâng cấp' : null,
                badgeTone: 'gold',
              },
              { id: 'buy', label: 'Chợ Cô Mây', Icon: ShoppingBag, badge: null },
              {
                id: 'sell',
                label: 'Kho bán',
                Icon: Coins,
                badge: totalSellValue > 0 ? `+${totalSellValue}v` : null,
                badgeTone: 'green',
              },
              {
                id: 'quests',
                label: 'Bảng Nhiệm Vụ',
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
          {/* TAB 1: VILLAGE SQUARE OVERVIEW */}
          {tab === 'village' && (
            <div key="village" className="rpg-tab-panel space-y-4">
              {/* Courtyard Intro Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D9A74A]/30 bg-[#2C190E]/75 px-4 py-3">
                <div>
                  <p className="font-display text-base font-bold text-[#FFE493]">
                    Quảng trường trung tâm · 6 khu vực hoạt động
                  </p>
                  <p className="text-xs text-[#DFCBA4]">
                    Chọn một công trình trong làng để giao thương, nâng cấp nhà, rèn thẻ bài hoặc nhận thưởng nhiệm vụ ngày.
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
                  Nghỉ tới sáng
                </button>
              </div>

              {/* Interactive Village District Grid (Courtyard Layout) */}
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
                      Cấp {save.cottageLevel}/4
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#2B180A]">
                      Nhà Gỗ & Lò Sưởi
                    </h3>
                    <p className="mt-0.5 text-xs text-[#5B3A1E]">
                      {currentCottage.name} · {currentCottage.plots} ô đất · Ngủ hồi đầy máu & làm mới ngày.
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#9C6C3A]/30 pt-2.5 text-[11px] font-bold">
                    <span className={nextCottage && save.gold >= nextCottage.cost ? 'text-[#216E2F]' : 'text-[#6B4423]'}>
                      {nextCottage
                        ? save.gold >= nextCottage.cost
                          ? `Sẵn sàng nâng cấp (${nextCottage.cost}v)`
                          : `Kế tiếp: ${nextCottage.cost} vàng`
                        : 'Đã nâng cấp tối đa'}
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#7A4E24] transition-transform group-hover:translate-x-1" />
                  </div>
                </button>

                {/* 2. Market - Cô Mây */}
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
                      {merchantNpc?.name ?? 'Cô Mây'}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#2B180A]">
                      Chợ Cô Mây
                    </h3>
                    <p className="mt-0.5 text-xs text-[#5B3A1E]">
                      Mua Tinh Thể Tim, thuốc hồi máu, hạt giống quý và gói thẻ bài ngẫu nhiên.
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#9C6C3A]/30 pt-2.5 text-[11px] font-bold text-[#6B4423]">
                    <span className="tabular-nums">Hiện có: {save.gold} vàng</span>
                    <ArrowRight className="h-4 w-4 text-[#7A4E24] transition-transform group-hover:translate-x-1" />
                  </div>
                </button>

                {/* 3. Blacksmith & Combo Deck */}
                <button
                  type="button"
                  onClick={() => (onOpenDeck ? onOpenDeck() : setTab('buy'))}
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
                      {blacksmithNpc?.name ?? 'Bác Sắt'}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#2B180A]">
                      Lò Rèn & Bộ Thẻ
                    </h3>
                    <p className="mt-0.5 text-xs text-[#5B3A1E]">
                      Rèn cấp, đổi dòng thuộc tính và sắp xếp chuỗi kỹ năng combo chiến đấu.
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#9C6C3A]/30 pt-2.5 text-[11px] font-bold text-[#25404D]">
                    <span className="tabular-nums">{save.cards.length} thẻ · {save.dust} bụi</span>
                    <ArrowRight className="h-4 w-4 text-[#25404D] transition-transform group-hover:translate-x-1" />
                  </div>
                </button>

                {/* 4. Harvest & Fish Ledger */}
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
                      {farmerNpc?.name ?? 'Chú Rơm'}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#2B180A]">
                      Kho Nông Sản & Bến Cá
                    </h3>
                    <p className="mt-0.5 text-xs text-[#5B3A1E]">
                      Theo dõi thu hoạch từ {currentCottage.plots} luống đất và mẻ cá bên cầu gỗ.
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#9C6C3A]/30 pt-2.5 text-[11px] font-bold">
                    <span className={totalSellValue > 0 ? 'text-[#216E2F] tabular-nums' : 'text-[#6B4423] tabular-nums'}>
                      {totalSellValue > 0
                        ? `Có thể bán +${totalSellValue} vàng`
                        : `${totalCropQty} nông sản · ${totalFishQty} cá`}
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#3A5A2B] transition-transform group-hover:translate-x-1" />
                  </div>
                </button>

                {/* 5. Pets & Sanctuary */}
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
                      {save.pets.length} thú cưng
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#2B180A]">
                      Chuồng Pet & Săn Bắt
                    </h3>
                    <p className="mt-0.5 text-xs text-[#5B3A1E]">
                      Chăm sóc thú cưng, cho ăn cá tăng độ thân thiết và chọn bạn đồng hành.
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#9C6C3A]/30 pt-2.5 text-[11px] font-bold text-[#7A2146]">
                    <span className="tabular-nums">Đã bắt: {save.petsCaught} · Hạ: {save.monstersDefeated}</span>
                    <ArrowRight className="h-4 w-4 text-[#7A2146] transition-transform group-hover:translate-x-1" />
                  </div>
                </button>

                {/* 6. Village Noticeboard */}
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
                        {readyQuestsCount} thưởng chờ!
                      </span>
                    ) : (
                      <span className="rounded-md border border-[#9C6C3A]/40 bg-[#F4E6C9] px-2 py-0.5 text-[10px] font-bold text-[#5C3B1E] tabular-nums">
                        {claimedQuestsCount}/{totalQuestsCount} hoàn tất
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#2B180A]">
                      Bảng Nhiệm Vụ Làng
                    </h3>
                    <p className="mt-0.5 text-xs text-[#5B3A1E]">
                      Ủy thác hàng ngày của dân làng — hoàn thành nhận vàng, bụi và Tinh Thể Tim.
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#9C6C3A]/30 pt-2.5 text-[11px] font-bold text-[#7A3516]">
                    <span className="tabular-nums">
                      {remainingGoldReward > 0
                        ? `Còn lại: +${remainingGoldReward}v · +${remainingDustReward} bụi`
                        : 'Đã nhận hết thưởng hôm nay!'}
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#7A3516] transition-transform group-hover:translate-x-1" />
                  </div>
                </button>
              </div>

              {/* Cozy Village Status Footer Strip */}
              <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-[#D9A74A]/30 bg-[#2C190E]/75 p-3 text-xs sm:grid-cols-4">
                <div className="rounded-lg bg-[#3B2314]/80 px-3 py-2">
                  <p className="text-[10px] font-semibold text-[#D5BFA0]">Nông trại</p>
                  <p className="mt-0.5 font-bold text-[#A8F2B2] tabular-nums">
                    {readyCropsCount > 0 ? `${readyCropsCount} cây chín sẵn` : `${plantedPlots}/${currentCottage.plots} đang trồng`}
                  </p>
                </div>
                <div className="rounded-lg bg-[#3B2314]/80 px-3 py-2">
                  <p className="text-[10px] font-semibold text-[#D5BFA0]">Kho chờ bán</p>
                  <p className="mt-0.5 font-bold text-[#FFE082] tabular-nums">
                    {totalSellValue > 0 ? `+${totalSellValue} vàng` : 'Trống'}
                  </p>
                </div>
                <div className="rounded-lg bg-[#3B2314]/80 px-3 py-2">
                  <p className="text-[10px] font-semibold text-[#D5BFA0]">Nhiệm vụ ngày</p>
                  <p className="mt-0.5 font-bold text-[#FFD0C4] tabular-nums">
                    {readyQuestsCount > 0
                      ? `${readyQuestsCount} có thể nhận`
                      : `${claimedQuestsCount}/${totalQuestsCount} xong`}
                  </p>
                </div>
                <div className="rounded-lg bg-[#3B2314]/80 px-3 py-2">
                  <p className="text-[10px] font-semibold text-[#D5BFA0]">Hạ Boss (Rừng · Hang)</p>
                  <p className="mt-0.5 font-bold text-[#C8DEFF] tabular-nums">
                    {save.bossDefeats} · {save.cavernBossDefeats ?? 0} lần
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: COTTAGE & 4-TIER ROADMAP */}
          {tab === 'cottage' && (
            <div key="cottage" className="rpg-tab-panel space-y-4">
              {/* Current Highlight + Sleep */}
              <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
                <div className="rpg-parchment flex flex-col justify-between gap-4 rounded-2xl p-5 lg:col-span-2 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-4">
                    <div className="rpg-level-crest flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl text-[#2B180A]">
                      <Home className="h-5 w-5" />
                      <span className="font-display text-sm leading-none font-black">{villageRoman}</span>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#7A4E24] tabular-nums">
                        Dinh cơ hiện tại · Cấp {currentCottage.level}/4 · {currentCottage.plots} ô đất trồng
                      </p>
                      <h3 className="font-display text-2xl font-bold text-[#2B180A]">
                        {currentCottage.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#4C2F18]">
                        {nextCottage
                          ? `Mục tiêu kế tiếp: ${nextCottage.name} (${nextCottage.bonus})`
                          : 'Ngôi làng đã đạt cấp độ phồn vinh tối đa!'}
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
                      Nâng cấp ({nextCottage.cost}v)
                    </button>
                  )}
                </div>

                <div className="rpg-parchment flex flex-col justify-between gap-3 rounded-2xl p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#65AFFF] bg-[#1F3448] text-[#9ECBFF]">
                      <Moon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#2B180A]">Ngủ tới sáng</h3>
                      <p className="text-[11px] leading-snug text-[#4C2F18]">
                        Hồi đầy HP/thể lực, cây lớn +45%, nhận +25 vàng, +1 Tim & làm mới nhiệm vụ.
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
                    Nghỉ ngơi bên lò sưởi
                  </button>
                </div>
              </div>

              {/* 4-Tier Visual Village Upgrade Roadmap */}
              <div>
                <h3 className="mb-2.5 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FFE082]">
                  <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                  Lộ trình phát triển làng (4 cấp)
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
                                <CheckCircle2 className="h-3 w-3" /> Đã qua
                              </span>
                            )}
                            {isCurrent && (
                              <span className="rounded-md bg-[#5C3408] px-2 py-0.5 text-[10px] font-bold text-[#FFE89E]">
                                Hiện tại
                              </span>
                            )}
                            {isNext && (
                              <span className="rounded-md bg-[#7A3516] px-2 py-0.5 text-[10px] font-bold text-[#FFE0B5]">
                                Kế tiếp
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
                            {tier.plots} ô đất nông trại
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
                              {canAfford ? `Xây dựng (${tier.cost}v)` : `Cần ${tier.cost} vàng`}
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
                              {tier.cost === 0 ? 'Khởi đầu' : `${tier.cost} vàng`}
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

          {/* TAB 3: MARKET (Chợ Cô Mây) */}
          {tab === 'buy' && (
            <div key="buy" className="rpg-tab-panel space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D96B52]/40 bg-[#3B2114]/85 px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#FFD0C4] bg-[#8C3927] text-sm font-black text-[#FFF5DF]">
                    M
                  </div>
                  <div>
                    <p className="font-display text-sm font-bold text-[#FFE493]">
                      Sạp hàng {merchantNpc?.name ?? 'Cô Mây'}
                    </p>
                    <p className="text-xs text-[#E5D4B2]">
                      &ldquo;Đồ đi săn tươi mới mỗi ngày — cần chuẩn bị gì cứ chọn nhé!&rdquo;
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#D9A74A]/40 bg-[#2A180D] px-3 py-1.5 text-xs font-bold text-[#FFE082] tabular-nums">
                  <Coins className="h-3.5 w-3.5" /> {save.gold} vàng khả dụng
                </span>
              </div>

              <div>
                <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#FFE082]">
                  Vật tư đi săn & nông trại
                </h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <button
                    type="button"
                    disabled={save.gold < 30}
                    onClick={() => buyItem(30, '3 Tinh Thể Tim', (s) => ({ ...s, heartOrbs: s.heartOrbs + 3 }))}
                    className="rpg-parchment flex items-center justify-between gap-3 rounded-2xl px-4 py-4 text-left transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#FF85AE]/50 bg-[#5E1D34]">
                        <PixelItemIcon kind="heart_orb" className="h-7 w-7" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#2B180A]">3 Tinh Thể Tim</p>
                        <p className="text-xs text-[#6B4423]">Ném bắt quái yếu máu thành pet đồng hành</p>
                        <p className="mt-0.5 text-[11px] font-bold text-[#8A2C4D] tabular-nums">
                          Đang có: {save.heartOrbs} viên
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold tabular-nums ${
                        save.gold < 30 ? 'bg-[#6E231D] text-[#FFD5CE]' : 'bg-[#3B2518] text-[#FFE082]'
                      }`}
                    >
                      30 vàng
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={save.gold < 25}
                    onClick={() => buyItem(25, '2 Thuốc Hồi Máu', (s) => ({ ...s, potions: s.potions + 2 }))}
                    className="rpg-parchment flex items-center justify-between gap-3 rounded-2xl px-4 py-4 text-left transition-all hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#76EB88]/45 bg-[#1F4A2B]">
                        <PixelItemIcon kind="potion" className="h-7 w-7" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#2B180A]">2 Thuốc Hồi Máu</p>
                        <p className="text-xs text-[#6B4423]">Hồi 45% HP tức thì trong trận (phím R)</p>
                        <p className="mt-0.5 text-[11px] font-bold text-[#1F5A2E] tabular-nums">
                          Đang có: {save.potions} bình
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold tabular-nums ${
                        save.gold < 25 ? 'bg-[#6E231D] text-[#FFD5CE]' : 'bg-[#3B2518] text-[#FFE082]'
                      }`}
                    >
                      25 vàng
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={save.gold < 18}
                    onClick={() =>
                      buyItem(18, '2 Hạt Dâu Ánh Trăng', (s) => ({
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
                        <p className="text-sm font-bold text-[#2B180A]">2 Hạt Dâu Ánh Trăng</p>
                        <p className="text-xs text-[#6B4423]">Lớn nhanh, bán được giá và cho pet ăn ngon</p>
                        <p className="mt-0.5 text-[11px] font-bold text-[#234A78] tabular-nums">
                          Hạt hiện có: {save.seeds.moon_berry ?? 0}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold tabular-nums ${
                        save.gold < 18 ? 'bg-[#6E231D] text-[#FFD5CE]' : 'bg-[#3B2518] text-[#FFE082]'
                      }`}
                    >
                      18 vàng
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
                        <p className="text-sm font-bold text-[#4B1D7A]">Gói Thẻ Ngẫu Nhiên</p>
                        <p className="text-xs text-[#6B4423]">Cơ hội mở ra thẻ Cực Phẩm hoặc Huyền Thoại</p>
                        <p className="mt-0.5 text-[11px] font-bold text-[#5A298D] tabular-nums">
                          Kho thẻ: {save.cards.length} lá
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold tabular-nums ${
                        save.gold < 75 ? 'bg-[#6E231D] text-[#FFD5CE]' : 'bg-[#3B2518] text-[#FFE082]'
                      }`}
                    >
                      75 vàng
                    </span>
                  </button>
                </div>
              </div>

              {onOpenDeck && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#4F6D7A]/45 bg-[#20333D]/80 px-4 py-3">
                  <div className="flex items-center gap-2.5 text-xs text-[#DCECF5]">
                    <Anvil className="h-4 w-4 text-[#9ECBFF]" />
                    <span>Muốn cường hóa hoặc xoay dòng thuộc tính thẻ bài mới mua? Ghé Lò Rèn {blacksmithNpc?.name ?? 'Bác Sắt'}.</span>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenDeck}
                    className="rpg-btn-wood inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-[#BDE6FF]"
                  >
                    Tới Lò Rèn
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: HARVEST & FISH LEDGER (Kho bán) */}
          {tab === 'sell' && (
            <div key="sell" className="rpg-tab-panel space-y-5">
              {/* Ledger Summary Bar */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[#D9A74A]/30 bg-[#2C190E]/80 px-4 py-3">
                  <p className="text-[11px] font-semibold text-[#D5BFA0]">Tổng nông sản</p>
                  <p className="mt-0.5 font-display text-lg font-bold text-[#A8F2B2] tabular-nums">
                    {totalCropQty} quả · +{totalCropValue}v
                  </p>
                </div>
                <div className="rounded-xl border border-[#D9A74A]/30 bg-[#2C190E]/80 px-4 py-3">
                  <p className="text-[11px] font-semibold text-[#D5BFA0]">Tổng cá câu được</p>
                  <p className="mt-0.5 font-display text-lg font-bold text-[#A6D4FF] tabular-nums">
                    {totalFishQty} con · +{totalFishValue}v
                  </p>
                </div>
                <div className="rounded-xl border border-[#D9A74A]/45 bg-[#3D2512]/85 px-4 py-3">
                  <p className="text-[11px] font-semibold text-[#F5DFB0]">Giá trị ước tính</p>
                  <p className="mt-0.5 font-display text-lg font-bold text-[#FFE082] tabular-nums">
                    +{totalSellValue} vàng
                  </p>
                </div>
              </div>

              {/* Crops */}
              <div>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <h3 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FFE082]">
                    <Sprout className="h-4 w-4 text-[#9CF0A6]" /> Kho nông sản thu hoạch
                  </h3>
                  <button
                    type="button"
                    disabled={totalCropValue <= 0}
                    onClick={sellAllCrops}
                    className="rpg-btn-gold rounded-lg px-3.5 py-1.5 text-xs font-bold tabular-nums disabled:opacity-40"
                  >
                    Bán hết nông sản (+{totalCropValue}v)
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
                              {meta.sellPrice}v / quả · Hạt giống: {save.seeds[id] ?? 0}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={qty <= 0}
                          onClick={() => sellCrop(id)}
                          className="rpg-btn-green shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-bold tabular-nums disabled:opacity-40"
                        >
                          Bán (+{qty * meta.sellPrice})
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
                    <Fish className="h-4 w-4 text-[#9ECBFF]" /> Bến cá bên cầu gỗ
                  </h3>
                  <button
                    type="button"
                    disabled={totalFishValue <= 0}
                    onClick={sellAllFish}
                    className="rpg-btn-gold rounded-lg px-3.5 py-1.5 text-xs font-bold tabular-nums disabled:opacity-40"
                  >
                    Bán hết cá (+{totalFishValue}v)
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
                              {meta.sellPrice}v / con · Pet +{meta.petXp} thân thiết
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={qty <= 0}
                          onClick={() => sellFish(id)}
                          className="rpg-btn-green shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-bold tabular-nums disabled:opacity-40"
                        >
                          Bán (+{qty * meta.sellPrice})
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: SPACIOUS VILLAGE NOTICEBOARD (Bảng Nhiệm Vụ) */}
          {tab === 'quests' && (
            <div key="quests" className="rpg-tab-panel space-y-4">
              {/* Noticeboard Summary Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-[#8C5B32] bg-gradient-to-r from-[#402413] via-[#543018] to-[#3B2112] p-4 shadow-inner">
                <div className="flex items-center gap-3.5">
                  <div className="rpg-level-crest flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-[#2B180A]">
                    <Award className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#FFE493]">
                      Bảng Ủy Thác Ngày {save.dayCount}
                    </h3>
                    <p className="text-xs text-[#E5D4B2] tabular-nums">
                      Đã nhận {claimedQuestsCount}/{totalQuestsCount} nhiệm vụ · Làm mới mỗi khi ngủ tới sáng
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-bold tabular-nums">
                  {remainingGoldReward > 0 || remainingDustReward > 0 || remainingOrbsReward > 0 ? (
                    <>
                      <span className="inline-flex items-center gap-1 rounded-lg border border-[#D9A74A]/40 bg-[#2A180D]/80 px-2.5 py-1 text-[#FFE082]">
                        <PixelItemIcon kind="gold" className="h-3.5 w-3.5" /> +{remainingGoldReward}v
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-lg border border-[#A87CE0]/40 bg-[#2A180D]/80 px-2.5 py-1 text-[#DFB8FF]">
                        <PixelItemIcon kind="dust" className="h-3.5 w-3.5" /> +{remainingDustReward} bụi
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-lg border border-[#E07DA0]/40 bg-[#2A180D]/80 px-2.5 py-1 text-[#FFB0CB]">
                        <PixelItemIcon kind="heart_orb" className="h-3.5 w-3.5" /> +{remainingOrbsReward}
                      </span>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#5EB56D]/50 bg-[#1F4A2B]/85 px-3 py-1.5 text-[#C8FFD0]">
                      <CheckCircle2 className="h-4 w-4" /> Hoàn thành trọn vẹn ngày!
                    </span>
                  )}
                </div>
              </div>

              {/* Pinned Parchment Quest Contracts */}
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
                      {/* Wooden Noticeboard Pin */}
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
                            Từ {meta.giver}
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

                        {/* Progress Track */}
                        <div>
                          <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-[#4C2F18] tabular-nums">
                            <span>Tiến độ</span>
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

                        {/* Ornate Reward Chips */}
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold tabular-nums">
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#C99A3B]/45 bg-[#FFF3CF] px-2 py-0.5 text-[#6E4409]">
                            <PixelItemIcon kind="gold" className="h-3.5 w-3.5" /> +{q.rewardGold}v
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#9B6BD1]/40 bg-[#F2E8FF] px-2 py-0.5 text-[#522485]">
                            <PixelItemIcon kind="dust" className="h-3.5 w-3.5" /> +{q.rewardDust} bụi
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#D46F92]/40 bg-[#FFEBF2] px-2 py-0.5 text-[#852144]">
                            <PixelItemIcon kind="heart_orb" className="h-3.5 w-3.5" /> +{q.rewardOrbs}
                          </span>
                        </div>
                      </div>

                      {/* Claim Wax Seal / Status */}
                      <div className="border-t border-[#9C6C3A]/30 pt-3">
                        {q.claimed ? (
                          <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#5EB56D]/50 bg-[#E6F7E8] px-3 py-2 text-xs font-bold text-[#1D5726]">
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            Đã đóng dấu nhận thưởng
                          </div>
                        ) : done ? (
                          <button
                            type="button"
                            onClick={() => handleClaim(q.id, q.title)}
                            className="rpg-wax-seal inline-flex w-full animate-pulse items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-black tracking-wide text-[#FFF5E2] transition-transform hover:scale-[1.02] active:scale-95"
                          >
                            <Award className="h-4 w-4" aria-hidden="true" />
                            Nhận thưởng ngay
                          </button>
                        ) : (
                          <div className="rounded-xl bg-[#EADBC0] px-3 py-2 text-center text-xs font-bold text-[#6B4423] tabular-nums">
                            Còn thiếu {Math.max(0, q.target - q.progress)} lượt nữa
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Refresh Notice Tip */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D9A74A]/30 bg-[#2C190E]/75 px-4 py-3 text-xs text-[#DFCBA4]">
                <span>
                  Mẹo: Hoàn thành xong bảng ủy thác hôm nay, bạn có thể về Nhà Gỗ nghỉ tới sáng để nhận bộ nhiệm vụ mới và quà bình minh.
                </span>
                <button
                  type="button"
                  onClick={() => setTab('cottage')}
                  className="rpg-btn-wood inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-[#FFE082]"
                >
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  Tới Nhà Gỗ
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Always-visible floating feedback toast inside modal */}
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
