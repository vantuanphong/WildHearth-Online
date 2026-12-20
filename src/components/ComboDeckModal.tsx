import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  GitMerge,
  Lock,
  RefreshCw,
  Sparkles,
  Star,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { sfx } from '../game/audio';
import {
  AFFIX_META,
  CARD_ACTIONS,
  ELEMENT_META,
  ELEMENT_REACTIONS,
  MAX_CARD_LEVEL,
  MAX_COMBO_SLOTS,
  ROLE_META,
  TIER_META,
  WEAPON_META,
  findElementReaction,
  findMergeCandidates,
  generateCard,
  getCardMilestoneBonus,
  getCardPowerMultiplier,
  getCardRerollCost,
  getCardUpgradeCost,
  getNextTier,
  getUnlockedSlots,
  rollAffix,
} from '../game/data';
import { AffixType, CardElement, CardTier, ComboCard, ControlMode, PlayerSave, WeaponType } from '../game/types';
import { CardSkillGlyph, WeaponGlyph } from './CardArt';

interface ComboDeckModalProps {
  save: PlayerSave;
  onUpdate: (next: PlayerSave) => void;
  onClose: () => void;
}

const TIER_ORDER: Record<CardTier, number> = {
  legend: 4,
  epic: 3,
  rare: 2,
  common: 1,
};

export function ComboDeckModal({ save, onUpdate, onClose }: ComboDeckModalProps) {
  const unlockedSlots = getUnlockedSlots(save.level);
  const preset = save.presets[save.activePreset];
  const presetNames = save.presetNames ?? ['Bộ 1 · Farm', 'Bộ 2 · Bắt pet'];
  const [selectedSlot, setSelectedSlot] = useState<number>(0);
  const [selectedCardUid, setSelectedCardUid] = useState<string>(
    preset[0] ?? save.cards[0]?.uid ?? ''
  );
  const [dragCardUid, setDragCardUid] = useState<string | null>(null);
  const [tierFilter, setTierFilter] = useState<'all' | CardTier>('all');
  const [elementFilter, setElementFilter] = useState<'all' | CardElement>('all');
  const [sortBy, setSortBy] = useState<'tier' | 'level' | 'action'>('tier');
  const [confirmSalvageUid, setConfirmSalvageUid] = useState<string | null>(null);
  const [editingPresetIdx, setEditingPresetIdx] = useState<0 | 1 | null>(null);
  const [presetDraft, setPresetDraft] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((cur) => (cur === msg ? null : cur)), 2800);
  };

  const activeCard = save.cards.find((c) => c.uid === selectedCardUid) ?? null;

  const filteredCards = useMemo(() => {
    let list = tierFilter === 'all' ? [...save.cards] : save.cards.filter((c) => c.tier === tierFilter);
    if (elementFilter !== 'all') {
      list = list.filter((c) => CARD_ACTIONS[c.actionId].element === elementFilter);
    }
    list.sort((a, b) => {
      if (sortBy === 'level') return b.level - a.level || TIER_ORDER[b.tier] - TIER_ORDER[a.tier];
      if (sortBy === 'action') return a.actionId.localeCompare(b.actionId) || TIER_ORDER[b.tier] - TIER_ORDER[a.tier];
      return TIER_ORDER[b.tier] - TIER_ORDER[a.tier] || b.level - a.level;
    });
    return list;
  }, [save.cards, tierFilter, elementFilter, sortBy]);

  const getEquippedBadge = (uid: string): string | null => {
    const in0 = save.presets[0].includes(uid);
    const in1 = save.presets[1].includes(uid);
    if (in0 && in1) return 'B1·2';
    if (in0) return 'B1';
    if (in1) return 'B2';
    return null;
  };

  const setControlMode = (mode: ControlMode) => {
    sfx.pickup();
    onUpdate({ ...save, controlMode: mode });
    flash(
      mode === 'auto_combo'
        ? 'Giữ chuột trái sẽ tự nối cả chuỗi combo.'
        : mode === 'manual'
        ? 'Đánh tay: chuột trái đánh thường, phím 1–0 tung thẻ.'
        : 'Canh nhịp: bấm đúng vòng sáng vàng để +32% sát thương & +16 thể lực.'
    );
  };

  const assignCardToSlot = (slotIdx: number, cardUid: string) => {
    if (slotIdx >= unlockedSlots) {
      flash(`Cần đạt cấp ${slotIdx - 1} để mở ô này.`);
      return;
    }
    const nextPresets: [Array<string | null>, Array<string | null>] = [
      [...save.presets[0]],
      [...save.presets[1]],
    ];
    nextPresets[save.activePreset][slotIdx] = cardUid;
    sfx.pickup();
    onUpdate({ ...save, presets: nextPresets });
    setSelectedSlot(slotIdx);
    setSelectedCardUid(cardUid);
  };

  const clearSlot = (slotIdx: number) => {
    const nextPresets: [Array<string | null>, Array<string | null>] = [
      [...save.presets[0]],
      [...save.presets[1]],
    ];
    nextPresets[save.activePreset][slotIdx] = null;
    onUpdate({ ...save, presets: nextPresets });
  };

  const moveSlot = (slotIdx: number, dir: -1 | 1) => {
    const target = slotIdx + dir;
    if (target < 0 || target >= unlockedSlots) return;
    const nextPresets: [Array<string | null>, Array<string | null>] = [
      [...save.presets[0]],
      [...save.presets[1]],
    ];
    const cur = nextPresets[save.activePreset];
    const tmp = cur[target];
    cur[target] = cur[slotIdx];
    cur[slotIdx] = tmp;
    sfx.pickup();
    onUpdate({ ...save, presets: nextPresets });
    setSelectedSlot(target);
  };

  const toggleCardLock = (card: ComboCard) => {
    sfx.pickup();
    onUpdate({
      ...save,
      cards: save.cards.map((c) => (c.uid === card.uid ? { ...c, locked: !c.locked } : c)),
    });
    setConfirmSalvageUid(null);
    flash(!card.locked ? 'Đã khóa bảo vệ thẻ!' : 'Đã mở khóa thẻ.');
  };

  const upgradeCard = (card: ComboCard) => {
    if (card.level >= MAX_CARD_LEVEL) {
      flash(`Thẻ đã đạt cấp tối đa +${MAX_CARD_LEVEL}!`);
      return;
    }
    const cost = getCardUpgradeCost(card);
    if (save.gold < cost.gold || save.dust < cost.dust) {
      flash(`Thiếu tài nguyên! Cần ${cost.gold} vàng và ${cost.dust} bụi.`);
      return;
    }
    sfx.upgrade();
    onUpdate({
      ...save,
      gold: save.gold - cost.gold,
      dust: save.dust - cost.dust,
      cards: save.cards.map((c) => (c.uid === card.uid ? { ...c, level: c.level + 1 } : c)),
    });
    flash(`Đã nâng ${CARD_ACTIONS[card.actionId].name} lên +${card.level + 1}!`);
  };

  const mergeCard = (card: ComboCard) => {
    const nextTier = getNextTier(card.tier);
    if (!nextTier) {
      flash('Thẻ Huyền Thoại đã đạt bậc cao nhất!');
      return;
    }
    const candidates = findMergeCandidates(save.cards, card);
    if (candidates.length < 2) {
      flash('Cần thêm 2 thẻ cùng loại & cùng bậc (chưa khóa) để ghép!');
      return;
    }
    const consumeUids = new Set([card.uid, candidates[0].uid, candidates[1].uid]);
    const upgraded = generateCard(card.actionId, nextTier);
    upgraded.level = Math.max(card.level, candidates[0].level, candidates[1].level);
    upgraded.locked = true;

    const remaining = save.cards.filter((c) => !consumeUids.has(c.uid));
    const nextCards = [...remaining, upgraded];
    const nextPresets: [Array<string | null>, Array<string | null>] = [
      save.presets[0].map((uid) => (uid === card.uid ? upgraded.uid : uid && consumeUids.has(uid) ? null : uid)),
      save.presets[1].map((uid) => (uid === card.uid ? upgraded.uid : uid && consumeUids.has(uid) ? null : uid)),
    ];
    sfx.levelUp();
    onUpdate({ ...save, cards: nextCards, presets: nextPresets });
    setSelectedCardUid(upgraded.uid);
    flash(`Ghép thành công! Nhận ${CARD_ACTIONS[upgraded.actionId].name} (${TIER_META[nextTier].name})!`);
  };

  const toggleLockAffix = (card: ComboCard, affixId: string) => {
    if (card.affixes.length <= 1) {
      flash('Thẻ 1 dòng không thể khóa — cần chừa ít nhất 1 dòng để ép mới.');
      return;
    }
    const lockedCount = card.affixes.filter((a) => a.locked).length;
    let blocked = false;
    const nextCards = save.cards.map((c) => {
      if (c.uid !== card.uid) return c;
      return {
        ...c,
        affixes: c.affixes.map((a) => {
          if (a.id !== affixId) return a;
          if (!a.locked && lockedCount >= c.affixes.length - 1) {
            blocked = true;
            return a;
          }
          return { ...a, locked: !a.locked };
        }),
      };
    });
    if (blocked) {
      flash('Cần chừa lại ít nhất 1 dòng không khóa để ép mới.');
      return;
    }
    onUpdate({ ...save, cards: nextCards });
  };

  const rerollCardAffixes = (card: ComboCard) => {
    if (!card.affixes.some((a) => !a.locked)) {
      flash('Tất cả dòng đều đang khóa — hãy mở ít nhất 1 dòng để ép lại.');
      return;
    }
    const cost = getCardRerollCost(card);
    if (save.gold < cost.gold || save.dust < cost.dust) {
      flash(`Cần ${cost.gold} vàng và ${cost.dust} bụi để ép lại dòng.`);
      return;
    }
    const lockedTypes: AffixType[] = card.affixes.filter((a) => a.locked).map((a) => a.type);
    const used = [...lockedTypes];
    const nextAffixes = card.affixes.map((a) => {
      if (a.locked) return a;
      const rolled = rollAffix(card.tier, used);
      used.push(rolled.type);
      return rolled;
    });
    sfx.upgrade();
    onUpdate({
      ...save,
      gold: save.gold - cost.gold,
      dust: save.dust - cost.dust,
      cards: save.cards.map((c) => (c.uid === card.uid ? { ...c, affixes: nextAffixes } : c)),
    });
    flash(`Đã ép lại dòng mới cho ${CARD_ACTIONS[card.actionId].name}!`);
  };

  const salvageCard = (card: ComboCard) => {
    if (card.locked) {
      flash('Thẻ đang được khóa bảo vệ — mở khóa (★) trước khi phân giải.');
      return;
    }
    if (save.cards.length <= 2) {
      flash('Cần giữ lại ít nhất 2 thẻ trong túi.');
      return;
    }
    const gain = TIER_META[card.tier].salvageDust + (card.level - 1) * 8;
    const nextCards = save.cards.filter((c) => c.uid !== card.uid);
    const nextPresets: [Array<string | null>, Array<string | null>] = [
      save.presets[0].map((uid) => (uid === card.uid ? null : uid)),
      save.presets[1].map((uid) => (uid === card.uid ? null : uid)),
    ];
    sfx.farmPop();
    onUpdate({ ...save, dust: save.dust + gain, cards: nextCards, presets: nextPresets });
    setSelectedCardUid(nextCards[0]?.uid ?? '');
    setConfirmSalvageUid(null);
    flash(`Đã phân giải lấy +${gain} bụi.`);
  };

  const commitPresetName = () => {
    if (editingPresetIdx === null) return;
    const clean = presetDraft.trim().slice(0, 18) || `Bộ ${editingPresetIdx + 1}`;
    const nextNames: [string, string] = [presetNames[0], presetNames[1]];
    nextNames[editingPresetIdx] = clean;
    onUpdate({ ...save, presetNames: nextNames });
    setEditingPresetIdx(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Xưởng Combo Card"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#140E0A]/75 p-2.5 md:p-5 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="rpg-wood-panel rpg-gold-trim relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl text-[#FFF5DF]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#D9A74A]/35 px-5 py-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#FFE082]">
              Bộ Combo Card & Lò Rèn
            </h2>
            <p className="text-xs text-[#E5D4B2] tabular-nums">
              Đã mở {unlockedSlots}/{MAX_COMBO_SLOTS} ô · {save.gold} vàng · {save.dust} bụi · Ghép 3 thẻ trùng để lên bậc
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

        <div className="flex-1 space-y-3.5 overflow-y-auto px-4 py-3.5 sm:px-5">
          {/* Controls bar */}
          <div className="rpg-parchment flex flex-wrap items-center justify-between gap-2.5 rounded-xl px-3.5 py-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-[#5C3A20]">Kiểu đánh:</span>
              {([['auto_combo', '1 nút'], ['rhythm', 'Canh nhịp'], ['manual', 'Đánh tay']] as Array<[ControlMode, string]>).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setControlMode(m)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                    save.controlMode === m ? 'rpg-btn-green' : 'bg-[#E6D4B0] text-[#4C2F18] hover:bg-[#DEC699]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-[#5C3A20]">Vũ khí:</span>
              {(['sword', 'bow', 'staff'] as WeaponType[]).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => { sfx.pickup(); onUpdate({ ...save, weapon: w }); }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                    save.weapon === w ? 'rpg-btn-gold' : 'bg-[#E6D4B0] text-[#4C2F18] hover:bg-[#DEC699]'
                  }`}
                >
                  <WeaponGlyph weapon={w} />
                  {WEAPON_META[w].short}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              {([0, 1] as const).map((idx) =>
                editingPresetIdx === idx ? (
                  <input
                    key={idx}
                    type="text"
                    maxLength={18}
                    value={presetDraft}
                    autoFocus
                    onChange={(e) => setPresetDraft(e.target.value)}
                    onBlur={commitPresetName}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitPresetName();
                    }}
                    className="w-28 rounded-lg border-2 border-[#D9A74A] bg-white px-2 py-0.5 text-xs font-bold text-[#2B180A]"
                  />
                ) : (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => { sfx.pickup(); onUpdate({ ...save, activePreset: idx }); }}
                    onDoubleClick={() => {
                      setEditingPresetIdx(idx);
                      setPresetDraft(presetNames[idx]);
                    }}
                    title="Nhấn đúp để đổi tên bộ"
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                      save.activePreset === idx ? 'rpg-btn-wood text-[#FFE082]' : 'bg-[#E6D4B0] text-[#4C2F18]'
                    }`}
                  >
                    {presetNames[idx]}
                  </button>
                )
              )}
            </div>
          </div>

          {/* 10 Combo Slots */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {Array.from({ length: MAX_COMBO_SLOTS }, (_, idx) => {
              const locked = idx >= unlockedSlots;
              const uid = preset[idx];
              const card = uid ? save.cards.find((c) => c.uid === uid) ?? null : null;
              const meta = card ? CARD_ACTIONS[card.actionId] : null;
              const tier = card ? TIER_META[card.tier] : null;
              const prevUid = idx > 0 ? preset[idx - 1] : null;
              const prevCard = prevUid ? save.cards.find((c) => c.uid === prevUid) ?? null : null;
              const hasSynergy = meta?.synergyFrom && prevCard && prevCard.actionId === meta.synergyFrom.prev;
              const elemReaction =
                meta && prevCard ? findElementReaction(CARD_ACTIONS[prevCard.actionId].element, meta.element) : null;
              const isSelected = selectedSlot === idx && !locked;

              return (
                <div
                  key={idx}
                  onDragOver={(e) => { if (!locked) e.preventDefault(); }}
                  onDrop={() => {
                    if (!locked && dragCardUid) {
                      assignCardToSlot(idx, dragCardUid);
                      setDragCardUid(null);
                    }
                  }}
                  className={`relative flex min-h-[104px] flex-col justify-between rounded-xl border-2 p-2 transition-all ${
                    locked
                      ? 'border-[#5C412E] bg-[#2B1D14]/80 opacity-65'
                      : isSelected
                      ? 'ring-2 ring-[#FFE082] shadow-[0_0_16px_rgba(255,216,122,0.45)]'
                      : ''
                  }`}
                  style={{
                    background: locked
                      ? undefined
                      : tier
                      ? `linear-gradient(180deg, #FDF6E4 0%, #EFE0BE 68%, ${tier.border}55 100%)`
                      : 'rgba(25, 16, 11, 0.5)',
                    borderColor: locked ? undefined : hasSynergy || elemReaction ? '#FFD166' : tier ? tier.border : '#7E5A38',
                  }}
                >
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => {
                      setSelectedSlot(idx);
                      if (card) setSelectedCardUid(card.uid);
                    }}
                    className="flex flex-1 flex-col items-start text-left"
                  >
                    <div className="flex w-full items-center justify-between text-[10px] font-bold tabular-nums">
                      <span className={locked || !card ? 'text-[#DFCFAF]' : 'text-[#6B4423]'}>Ô {idx + 1}</span>
                      {(hasSynergy || elemReaction) && (
                        <span
                          className="inline-flex items-center gap-0.5 text-[#B4690E]"
                          title={hasSynergy ? meta?.synergyFrom?.bonusText : elemReaction?.bonusText}
                        >
                          <Sparkles className="h-3 w-3" /> {hasSynergy ? 'Liên kích' : elemReaction?.name}
                        </span>
                      )}
                    </div>
                    {locked ? (
                      <div className="mt-3 flex w-full flex-col items-center gap-1 text-[11px] text-[#C8B08F]">
                        <Lock className="h-4 w-4" />
                        <span>Cấp {idx - 1}</span>
                      </div>
                    ) : meta && card ? (
                      <div className="mt-1 flex w-full items-center gap-2">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#3B2518] shadow-inner">
                          <CardSkillGlyph actionId={card.actionId} className="h-4 w-4" color={meta.accent} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-extrabold text-[#2B180A]">
                            {meta.weaponNames[save.weapon]}
                          </p>
                          <p className="flex items-center gap-1 text-[10px] font-semibold text-[#6B4423]">
                            <span
                              className="inline-block h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: ELEMENT_META[meta.element].color }}
                              title={ELEMENT_META[meta.element].name}
                            />
                            <span className="truncate">
                              {ELEMENT_META[meta.element].name} · +{card.level}
                            </span>
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-4 w-full text-center text-[11px] font-semibold text-[#E5D4B2]/60">
                        + Lắp thẻ
                      </p>
                    )}
                  </button>

                  {!locked && card && (
                    <div className="mt-1.5 flex items-center justify-between border-t border-[#8B6037]/25 pt-1">
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => moveSlot(idx, -1)}
                          disabled={idx === 0}
                          className="rounded bg-[#3B2518]/10 p-0.5 text-[#4A2C12] hover:bg-[#3B2518]/20 disabled:opacity-30"
                          aria-label="Đẩy sang trái"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSlot(idx, 1)}
                          disabled={idx >= unlockedSlots - 1}
                          className="rounded bg-[#3B2518]/10 p-0.5 text-[#4A2C12] hover:bg-[#3B2518]/20 disabled:opacity-30"
                          aria-label="Đẩy sang phải"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => clearSlot(idx)}
                        className="text-[10px] font-bold text-[#B33A2E] hover:underline"
                      >
                        Tháo
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Compact Elemental Reaction quick guide */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#2B190E]/75 px-3 py-1.5 text-[10px] text-[#F0E2C4]">
            <span className="font-bold text-[#FFE082]">Phản ứng hệ:</span>
            {ELEMENT_REACTIONS.map((r) => (
              <span
                key={r.name}
                className="inline-flex items-center gap-1 rounded-md bg-white/10 px-1.5 py-0.5"
                title={r.bonusText}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: ELEMENT_META[r.a].color }} />
                <span>+</span>
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: ELEMENT_META[r.b].color }} />
                <span className="font-bold text-white">{r.name}</span>
              </span>
            ))}
          </div>

          {/* Bag + Workshop */}
          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-5">
            <div className="rpg-parchment-inset rounded-xl p-3 lg:col-span-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold text-[#4A2C12]">
                  Túi thẻ ({filteredCards.length}/{save.cards.length}) · bấm để xem, nhấn đúp/kéo để lắp Ô {selectedSlot + 1}
                </h3>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'tier' | 'level' | 'action')}
                  className="rounded-md border border-[#8B6037]/50 bg-[#FFF7E2] px-2 py-0.5 text-[10px] font-bold text-[#3B2311]"
                >
                  <option value="tier">Sắp xếp: Hiếm nhất</option>
                  <option value="level">Sắp xếp: Cấp cao</option>
                  <option value="action">Sắp xếp: Chiêu thức</option>
                </select>
              </div>
              {/* Tier + Element filter pills */}
              <div className="mb-1.5 flex flex-wrap gap-1">
                {(['all', 'common', 'rare', 'epic', 'legend'] as Array<'all' | CardTier>).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setTierFilter(f)}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      tierFilter === f ? 'rpg-btn-wood text-[#FFE082]' : 'bg-white/60 text-[#5C3A20] hover:bg-white'
                    }`}
                  >
                    {f === 'all' ? 'Mọi bậc' : TIER_META[f].name}
                  </button>
                ))}
              </div>
              <div className="mb-2 flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => setElementFilter('all')}
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                    elementFilter === 'all' ? 'rpg-btn-gold' : 'bg-white/60 text-[#5C3A20] hover:bg-white'
                  }`}
                >
                  Mọi hệ
                </button>
                {(['wind', 'earth', 'nature', 'spirit', 'fire'] as CardElement[]).map((el) => {
                  const em = ELEMENT_META[el];
                  const active = elementFilter === el;
                  return (
                    <button
                      key={el}
                      type="button"
                      onClick={() => setElementFilter(el)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold transition-colors ${
                        active ? 'ring-1 ring-[#3B2311] brightness-95' : 'opacity-85 hover:opacity-100'
                      }`}
                      style={{
                        backgroundColor: active ? em.color : em.bg,
                        borderColor: em.border,
                        color: active ? '#FFFFFF' : em.text,
                      }}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: active ? '#FFFFFF' : em.color }}
                      />
                      {em.name}
                    </button>
                  );
                })}
              </div>
              <div className="grid max-h-[250px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
                {filteredCards.map((card) => {
                  const meta = CARD_ACTIONS[card.actionId];
                  const tier = TIER_META[card.tier];
                  const isSel = activeCard?.uid === card.uid;
                  const eqBadge = getEquippedBadge(card.uid);
                  return (
                    <button
                      key={card.uid}
                      type="button"
                      draggable
                      onDragStart={() => setDragCardUid(card.uid)}
                      onClick={() => {
                        setSelectedCardUid(card.uid);
                        setConfirmSalvageUid(null);
                      }}
                      onDoubleClick={() => assignCardToSlot(selectedSlot, card.uid)}
                      className={`relative flex flex-col rounded-xl border-2 p-2 text-left transition-transform ${
                        isSel ? 'ring-2 ring-[#B4690E] scale-[1.02]' : 'hover:scale-[1.01]'
                      }`}
                      style={{
                        background: `linear-gradient(180deg, #FFF9EB 0%, #EFE0BE 70%, ${tier.border}55 100%)`,
                        borderColor: tier.border,
                      }}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#3B2518]">
                          <CardSkillGlyph actionId={card.actionId} className="h-4 w-4" color={meta.accent} />
                        </div>
                        <div className="flex items-center gap-1">
                          {card.locked && <Star className="h-3 w-3 fill-[#E9A018] text-[#B4690E]" />}
                          {eqBadge && (
                            <span className="rounded bg-[#3B2518] px-1 text-[9px] font-bold text-[#FFE082]">
                              {eqBadge}
                            </span>
                          )}
                          <span className="text-[11px] font-extrabold text-[#3B2311] tabular-nums">+{card.level}</span>
                        </div>
                      </div>
                      <p className="mt-1 truncate text-xs font-extrabold text-[#2B180A]">{meta.name}</p>
                      <p className="mt-0.5 flex items-center gap-1 truncate text-[10px] font-semibold text-[#6B4423]">
                        <span
                          className="inline-block h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: ELEMENT_META[meta.element].color }}
                        />
                        <span className="truncate">
                          {ELEMENT_META[meta.element].name} · {ROLE_META[meta.role].name}
                        </span>
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rpg-parchment rounded-xl p-3.5 lg:col-span-2">
              {activeCard ? (() => {
                const meta = CARD_ACTIONS[activeCard.actionId];
                const tier = TIER_META[activeCard.tier];
                const isMaxLv = activeCard.level >= MAX_CARD_LEVEL;
                const upCost = getCardUpgradeCost(activeCard);
                const rerollCost = getCardRerollCost(activeCard);
                const salvageVal = tier.salvageDust + (activeCard.level - 1) * 8;
                const curPower = getCardPowerMultiplier(activeCard);
                const nextPower = isMaxLv ? curPower : getCardPowerMultiplier({ ...activeCard, level: activeCard.level + 1 });
                const milestone = getCardMilestoneBonus(activeCard);
                const mergeCandidates = findMergeCandidates(save.cards, activeCard);
                const nextTier = getNextTier(activeCard.tier);
                return (
                  <div className="flex h-full flex-col justify-between gap-2.5">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#D9A74A] bg-[#3B2518]">
                            <CardSkillGlyph actionId={activeCard.actionId} className="h-5 w-5" color={meta.accent} />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-1 text-[10px] font-bold">
                              <span className="text-[#7A4E24]">
                                {tier.name} · +{activeCard.level}/{MAX_CARD_LEVEL}
                              </span>
                              <span
                                className="rounded px-1.5 py-0.2 text-[9px] font-extrabold"
                                style={{
                                  backgroundColor: ELEMENT_META[meta.element].bg,
                                  color: ELEMENT_META[meta.element].text,
                                  border: `1px solid ${ELEMENT_META[meta.element].border}`,
                                }}
                              >
                                {ELEMENT_META[meta.element].name}
                              </span>
                              <span className="rounded bg-[#E6D4B0] px-1.5 py-0.2 text-[9px] text-[#4A2C12]">
                                {ROLE_META[meta.role].name}
                              </span>
                            </div>
                            <h4 className="font-display text-base font-bold text-[#2B180A]">
                              {meta.weaponNames[save.weapon]}
                            </h4>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleCardLock(activeCard)}
                          className={`rounded-lg p-1.5 ${
                            activeCard.locked ? 'bg-[#F6C85F] text-[#2B180A]' : 'bg-[#E6D4B0] text-[#5C3A20]'
                          }`}
                          title={activeCard.locked ? 'Đang khóa bảo vệ' : 'Khóa thẻ chống xóa nhầm'}
                        >
                          <Star className={`h-4 w-4 ${activeCard.locked ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                      <p className="mt-1.5 text-xs text-[#4C2F18]">{meta.weaponEffects[save.weapon]}</p>
                      <p className="mt-1 text-[11px] font-bold text-[#6E4926] tabular-nums">
                        Hệ số lực: ×{curPower.toFixed(2)}{!isMaxLv && <span className="text-[#2D753A]"> → ×{nextPower.toFixed(2)}</span>}
                      </p>
                      {milestone.label && (
                        <p className="mt-1 rounded-md bg-[#E6F7E8] px-2 py-0.5 text-[10px] font-bold text-[#245C2E]">
                          {milestone.label}
                        </p>
                      )}
                      {meta.synergyFrom && (
                        <p className="mt-1 rounded-md bg-[#FFE7A6] px-2 py-0.5 text-[10px] font-bold text-[#5C3409]">
                          Liên kích sau {CARD_ACTIONS[meta.synergyFrom.prev].name}: {meta.synergyFrom.bonusText}
                        </p>
                      )}

                      <div className="mt-2 space-y-1 border-t border-[#8B6037]/25 pt-2">
                        {activeCard.affixes.map((af) => (
                          <div
                            key={af.id}
                            className="flex items-center justify-between rounded-lg border border-[#8B6037]/25 bg-white/60 px-2 py-1 text-xs"
                          >
                            <span className="font-bold text-[#2B180A] tabular-nums">
                              {AFFIX_META[af.type].label} +{af.value}{AFFIX_META[af.type].unit}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleLockAffix(activeCard, af.id)}
                              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                af.locked ? 'bg-[#F6C85F] text-[#2B180A]' : 'bg-[#E6D4B0] text-[#5C3A20]'
                              }`}
                            >
                              {af.locked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                              {af.locked ? 'Đã giữ' : 'Giữ'}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5 border-t border-[#8B6037]/25 pt-2">
                      <button
                        type="button"
                        onClick={() => assignCardToSlot(selectedSlot, activeCard.uid)}
                        className="rpg-btn-green w-full rounded-xl px-3 py-1.5 text-xs font-bold"
                      >
                        Lắp vào Ô {selectedSlot + 1}
                      </button>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          disabled={isMaxLv}
                          onClick={() => upgradeCard(activeCard)}
                          className="rpg-btn-gold rounded-xl px-2 py-1.5 text-[11px] font-bold disabled:opacity-45 tabular-nums"
                        >
                          {isMaxLv ? 'Đã tối đa' : `Nâng (${upCost.gold}v/${upCost.dust}b)`}
                        </button>
                        <button
                          type="button"
                          onClick={() => rerollCardAffixes(activeCard)}
                          className="rpg-btn-wood inline-flex items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-bold tabular-nums"
                        >
                          <RefreshCw className="h-3 w-3" />
                          Ép ({rerollCost.gold}v/{rerollCost.dust}b)
                        </button>
                      </div>
                      {nextTier && (
                        <button
                          type="button"
                          disabled={mergeCandidates.length < 2}
                          onClick={() => mergeCard(activeCard)}
                          className="inline-flex w-full items-center justify-center gap-1 rounded-xl border-2 border-[#7E43B8] bg-[#EFE3FF] py-1.5 text-[11px] font-bold text-[#4B1D7A] hover:bg-[#E4CEFF] disabled:opacity-45 tabular-nums"
                        >
                          <GitMerge className="h-3.5 w-3.5" />
                          Ghép 3→1 lên {TIER_META[nextTier].name} ({mergeCandidates.length + 1}/3)
                        </button>
                      )}
                      {confirmSalvageUid === activeCard.uid ? (
                        <div className="flex items-center justify-center gap-2 rounded-lg bg-[#FFE5E0] px-2 py-1">
                          <span className="text-[10px] font-bold text-[#8A2418]">Chắc chắn xóa?</span>
                          <button
                            type="button"
                            onClick={() => salvageCard(activeCard)}
                            className="rounded bg-[#C93B2B] px-2 py-0.5 text-[10px] font-bold text-white"
                          >
                            Phân giải
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmSalvageUid(null)}
                            className="rounded bg-white px-2 py-0.5 text-[10px] font-bold text-[#4A2C12]"
                          >
                            Hủy
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={Boolean(activeCard.locked)}
                          onClick={() => setConfirmSalvageUid(activeCard.uid)}
                          className="inline-flex items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-bold text-[#9B2F23] hover:bg-[#E05A47]/15 disabled:opacity-40 tabular-nums"
                        >
                          <Trash2 className="h-3 w-3" />
                          {activeCard.locked ? 'Đang khóa bảo vệ' : `Phân giải lấy +${salvageVal} bụi`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })() : (
                <p className="text-xs text-[#6B4423]">Chọn một thẻ trong túi để xem và nâng cấp.</p>
              )}
            </div>
          </div>
        </div>

        {/* Always-visible floating toast inside modal */}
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
