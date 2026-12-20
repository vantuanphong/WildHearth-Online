import { useState } from 'react';
import { Coins, Fish, FlaskConical, Heart, Home, Layers, Moon, ShoppingBag, Sprout, X } from 'lucide-react';
import { sfx } from '../game/audio';
import {
  CARD_ACTIONS,
  COTTAGE_UPGRADES,
  CROP_META,
  FISH_META,
  TIER_META,
  generateCard,
} from '../game/data';
import { CropId, FishId, PlayerSave } from '../game/types';

type TownTab = 'cottage' | 'buy' | 'sell';

interface TownModalProps {
  save: PlayerSave;
  onUpdate: (next: PlayerSave) => void;
  onSleep: () => void;
  onClose: () => void;
}

export function TownModal({ save, onUpdate, onSleep, onClose }: TownModalProps) {
  const [tab, setTab] = useState<TownTab>('cottage');
  const [notice, setNotice] = useState<string | null>(null);
  const currentCottage = COTTAGE_UPGRADES[save.cottageLevel - 1] ?? COTTAGE_UPGRADES[0];
  const nextCottage = COTTAGE_UPGRADES[save.cottageLevel] ?? null;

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

  const totalCropValue = (Object.keys(CROP_META) as CropId[]).reduce(
    (sum, id) => sum + (save.harvested[id] ?? 0) * CROP_META[id].sellPrice,
    0
  );
  const totalFishValue = (Object.keys(FISH_META) as FishId[]).reduce(
    (sum, id) => sum + (save.fishCaught[id] ?? 0) * FISH_META[id].sellPrice,
    0
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tiệm Thị Trấn và Nâng Cấp Nhà"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#140E0A]/75 p-3 md:p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="rpg-wood-panel rpg-gold-trim relative flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl text-[#FFF5DF]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#D9A74A]/35 px-5 py-3.5">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#FFE082]">
              Tiệm Thị Trấn & Nhà Gỗ
            </h2>
            <p className="text-xs text-[#E5D4B2] tabular-nums">
              {save.gold} vàng · {save.dust} bụi · {save.heartOrbs} Tim · {save.potions} thuốc · Esc để đóng
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rpg-btn-wood inline-flex h-9 w-9 items-center justify-center rounded-lg"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Clean tabs */}
        <div className="flex items-center gap-1.5 border-b border-[#D9A74A]/25 bg-[#3B2212]/60 px-5 py-2">
          {([
            ['cottage', 'Nhà & Ngủ', Home],
            ['buy', 'Mua vật phẩm', ShoppingBag],
            ['sell', `Bán hàng${totalCropValue + totalFishValue > 0 ? ` (+${totalCropValue + totalFishValue}v)` : ''}`, Coins],
          ] as Array<[TownTab, string, typeof Home]>).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                tab === id ? 'rpg-btn-gold' : 'text-[#E5D4B2] hover:bg-white/10'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {tab === 'cottage' && (
            <div className="space-y-4">
              <div className="rpg-parchment flex flex-col justify-between gap-4 rounded-xl p-5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-[#D9A74A] bg-[#3B2518] text-[#FFE082]">
                    <Home className="h-7 w-7" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#7A4E24] tabular-nums">
                      Nhà hiện tại · Cấp {currentCottage.level}/4 · {currentCottage.plots} ô đất trồng
                    </p>
                    <h3 className="font-display text-xl font-bold text-[#2B180A]">{currentCottage.name}</h3>
                    <p className="text-xs text-[#4C2F18]">
                      {nextCottage ? `Lên cấp: ${nextCottage.name} (${nextCottage.bonus})` : 'Đã nâng cấp tối đa!'}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {nextCottage && (
                    <button
                      type="button"
                      onClick={upgradeCottage}
                      className="rpg-btn-gold rounded-xl px-4 py-2.5 text-xs font-bold tabular-nums"
                    >
                      Nâng cấp ({nextCottage.cost}v)
                    </button>
                  )}
                </div>
              </div>

              <div className="rpg-parchment flex flex-col items-start justify-between gap-4 rounded-xl p-5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#65AFFF] bg-[#1F3448] text-[#9ECBFF]">
                    <Moon className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#2B180A]">Ngủ nghỉ tới sáng</h3>
                    <p className="text-xs text-[#4C2F18]">
                      Hồi đầy máu & thể lực, cây trồng lớn +45%, nhận quà sáng (+25 vàng & +1 Tinh Thể Tim), làm mới thời tiết & nhiệm vụ ngày.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSleep();
                    onClose();
                  }}
                  className="rpg-btn-wood inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-[#FFE082]"
                >
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  Ngủ tới sáng
                </button>
              </div>
            </div>
          )}

          {tab === 'buy' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => buyItem(30, '3 Tinh Thể Tim', (s) => ({ ...s, heartOrbs: s.heartOrbs + 3 }))}
                className="rpg-parchment flex items-center justify-between gap-3 rounded-xl px-4 py-3.5 text-left transition-transform hover:-translate-y-0.5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#5E1D34] text-[#FFB0CB]">
                    <Heart className="h-5 w-5 fill-current" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#2B180A]">3 Tinh Thể Tim</p>
                    <p className="text-[11px] text-[#6B4423]">Ném bắt quái yếu máu</p>
                  </div>
                </div>
                <span className="rounded bg-[#3B2518] px-2.5 py-1 text-xs font-bold text-[#FFE082] tabular-nums">30v</span>
              </button>

              <button
                type="button"
                onClick={() => buyItem(25, '2 Thuốc Hồi Máu', (s) => ({ ...s, potions: s.potions + 2 }))}
                className="rpg-parchment flex items-center justify-between gap-3 rounded-xl px-4 py-3.5 text-left transition-transform hover:-translate-y-0.5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1F4A2B] text-[#9CF0A6]">
                    <FlaskConical className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#2B180A]">2 Thuốc Hồi Máu</p>
                    <p className="text-[11px] text-[#6B4423]">Hồi 45% HP tức thì (R)</p>
                  </div>
                </div>
                <span className="rounded bg-[#3B2518] px-2.5 py-1 text-xs font-bold text-[#FFE082] tabular-nums">25v</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  buyItem(18, '2 Hạt Dâu Ánh Trăng', (s) => ({
                    ...s,
                    seeds: { ...s.seeds, moon_berry: (s.seeds.moon_berry ?? 0) + 2 },
                  }))
                }
                className="rpg-parchment flex items-center justify-between gap-3 rounded-xl px-4 py-3.5 text-left transition-transform hover:-translate-y-0.5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#27466E] text-[#8CC2FF]">
                    <Sprout className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#2B180A]">2 Hạt Dâu Ánh Trăng</p>
                    <p className="text-[11px] text-[#6B4423]">Lớn nhanh, cho pet ăn ngon</p>
                  </div>
                </div>
                <span className="rounded bg-[#3B2518] px-2.5 py-1 text-xs font-bold text-[#FFE082] tabular-nums">18v</span>
              </button>

              <button
                type="button"
                onClick={buyRandomCard}
                className="rpg-parchment flex items-center justify-between gap-3 rounded-xl border-[#9B5DE5] px-4 py-3.5 text-left transition-transform hover:-translate-y-0.5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#342246] text-[#D39BFF]">
                    <Layers className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#4B1D7A]">Gói Thẻ Ngẫu Nhiên</p>
                    <p className="text-[11px] text-[#6B4423]">Cơ hội ra Cực Phẩm / Huyền Thoại</p>
                  </div>
                </div>
                <span className="rounded bg-[#3B2518] px-2.5 py-1 text-xs font-bold text-[#FFE082] tabular-nums">75v</span>
              </button>
            </div>
          )}

          {tab === 'sell' && (
            <div className="space-y-4">
              {/* Crops */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FFE082]">
                    <Sprout className="h-3.5 w-3.5 text-[#9CF0A6]" /> Nông sản thu hoạch
                  </h3>
                  <button
                    type="button"
                    disabled={totalCropValue <= 0}
                    onClick={sellAllCrops}
                    className="rpg-btn-gold rounded-lg px-3 py-1 text-[11px] font-bold disabled:opacity-40 tabular-nums"
                  >
                    Bán hết (+{totalCropValue}v)
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(Object.keys(CROP_META) as CropId[]).map((id) => {
                    const meta = CROP_META[id];
                    const qty = save.harvested[id] ?? 0;
                    return (
                      <div
                        key={id}
                        className="rpg-parchment-inset flex items-center justify-between rounded-xl px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="h-4 w-4 rounded-full border border-[#2B180A]/40" style={{ backgroundColor: meta.color }} />
                          <div>
                            <p className="text-xs font-bold text-[#2B180A]">
                              {meta.name} <span className="text-[#6B4423] tabular-nums">×{qty}</span>
                            </p>
                            <p className="text-[11px] text-[#6B4423] tabular-nums">
                              {meta.sellPrice}v / quả · Hạt: {save.seeds[id] ?? 0}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={qty <= 0}
                          onClick={() => sellCrop(id)}
                          className="rpg-btn-green rounded-lg px-3 py-1.5 text-xs font-bold disabled:opacity-40 tabular-nums"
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
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FFE082]">
                    <Fish className="h-3.5 w-3.5 text-[#9ECBFF]" /> Cá câu được bên cầu gỗ
                  </h3>
                  <button
                    type="button"
                    disabled={totalFishValue <= 0}
                    onClick={sellAllFish}
                    className="rpg-btn-gold rounded-lg px-3 py-1 text-[11px] font-bold disabled:opacity-40 tabular-nums"
                  >
                    Bán hết (+{totalFishValue}v)
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(Object.keys(FISH_META) as FishId[]).map((id) => {
                    const meta = FISH_META[id];
                    const qty = save.fishCaught[id] ?? 0;
                    return (
                      <div
                        key={id}
                        className="rpg-parchment-inset flex items-center justify-between rounded-xl px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="h-4 w-4 rounded-full border border-[#2B180A]/40" style={{ backgroundColor: meta.color }} />
                          <div>
                            <p className="text-xs font-bold text-[#2B180A]">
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
                          className="rpg-btn-green rounded-lg px-3 py-1.5 text-xs font-bold disabled:opacity-40 tabular-nums"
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
        </div>

        {/* Always-visible floating feedback toast inside modal */}
        {notice && (
          <div className="pointer-events-none absolute right-0 bottom-4 left-0 flex justify-center px-4">
            <div className="rounded-xl border-2 border-[#D9A74A] bg-[#FFF4D2] px-4 py-1.5 text-xs font-bold text-[#4A2C12] shadow-lg">
              {notice}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
