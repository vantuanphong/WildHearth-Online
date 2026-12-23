import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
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
  PASSIVE_SKILLS,
  ROLE_META,
  TIER_META,
  WEAPON_META,
  findElementReaction,
  findMergeCandidates,
  generateCard,
  getCardMilestoneBonus,
  getCardPowerMultiplier,
  getCardRerollCost,
  getCardSlotCooldown,
  getCardUpgradeCost,
  getNextTier,
  getUnlockedSlots,
  isPassiveCardAction,
  rollAffix,
} from '../game/data';
import { AffixType, CardActionId, CardElement, CardRole, CardTier, ComboCard, ControlMode, PassiveSkillId, PlayerSave, WeaponType } from '../game/types';
import { CardSkillGlyph, PassiveSkillGlyph, PixelItemIcon, WeaponGlyph } from './CardArt';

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
  const [roleFilter, setRoleFilter] = useState<'all' | CardRole>('all');
  const [sortBy, setSortBy] = useState<'tier' | 'level' | 'action'>('tier');
  const [confirmSalvageUid, setConfirmSalvageUid] = useState<string | null>(null);
  const [editingPresetIdx, setEditingPresetIdx] = useState<0 | 1 | null>(null);
  const [presetDraft, setPresetDraft] = useState('');
  const [activeTab, setActiveTab] = useState<'deck' | 'passives' | 'collection'>('deck');
  const [codexSelectedId, setCodexSelectedId] = useState<CardActionId>('sweep');
  const [codexGroup, setCodexGroup] = useState<'all' | 'active' | 'aura' | 'passive' | 'owned' | 'missing'>('all');
  const [codexElement, setCodexElement] = useState<'all' | CardElement>('all');
  const [notice, setNotice] = useState<string | null>(null);

  const allActionIds = useMemo(() => Object.keys(CARD_ACTIONS) as CardActionId[], []);
  const ownedActionCount = useMemo(
    () => allActionIds.filter((id) => save.cards.some((c) => c.actionId === id)).length,
    [allActionIds, save.cards]
  );
  const codexFilteredIds = useMemo(() => {
    return allActionIds.filter((id) => {
      const meta = CARD_ACTIONS[id];
      const hasAny = save.cards.some((c) => c.actionId === id);
      if (codexElement !== 'all' && meta.element !== codexElement) return false;
      if (codexGroup === 'active' && isPassiveCardAction(id)) return false;
      if (codexGroup === 'aura' && meta.role !== 'aura') return false;
      if (codexGroup === 'passive' && meta.role !== 'passive') return false;
      if (codexGroup === 'owned' && !hasAny) return false;
      if (codexGroup === 'missing' && hasAny) return false;
      return true;
    });
  }, [allActionIds, codexElement, codexGroup, save.cards]);

  const getOwnedCardsForSkill = (id: PassiveSkillId): ComboCard[] =>
    save.cards
      .filter((c) => c.actionId === id)
      .sort((a, b) => TIER_ORDER[b.tier] - TIER_ORDER[a.tier] || b.level - a.level);

  const getEquippedSlotForSkill = (id: PassiveSkillId): number => {
    for (let i = 0; i < unlockedSlots; i += 1) {
      const uid = preset[i];
      if (!uid) continue;
      const found = save.cards.find((c) => c.uid === uid);
      if (found && found.actionId === id) return i;
    }
    return -1;
  };

  const ownedPassiveTypesCount = PASSIVE_SKILLS.filter((s) =>
    save.cards.some((c) => c.actionId === s.id)
  ).length;

  const craftPassiveCard = (id: PassiveSkillId) => {
    const meta = PASSIVE_SKILLS.find((p) => p.id === id);
    if (!meta) return;
    if (save.gold < meta.goldCost || save.dust < meta.dustCost) {
      flash(`Cần ${meta.goldCost} vàng và ${meta.dustCost} bụi để rèn thẻ ${meta.name}.`);
      return;
    }
    const rolledTier: CardTier = Math.random() < 0.25 ? 'rare' : 'common';
    const forged = generateCard(id, rolledTier);
    sfx.levelUp();
    onUpdate({
      ...save,
      gold: save.gold - meta.goldCost,
      dust: save.dust - meta.dustCost,
      cards: [...save.cards, forged],
    });
    setSelectedCardUid(forged.uid);
    flash(
      `Đã rèn thẻ ${meta.name} (${TIER_META[rolledTier].name})! Kéo vào Ô Combo để tự kích hoạt.`
    );
  };

  const quickEquipSkill = (id: PassiveSkillId) => {
    const owned = getOwnedCardsForSkill(id);
    if (owned.length === 0) return;
    const targetSlot = preset.slice(0, unlockedSlots).findIndex((u) => u === null);
    const slotToUse = targetSlot >= 0 ? targetSlot : selectedSlot;
    assignCardToSlot(slotToUse, owned[0].uid);
    setActiveTab('deck');
    flash(`Đã lắp ${CARD_ACTIONS[id].name} vào Ô ${slotToUse + 1}!`);
  };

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
    if (roleFilter !== 'all') {
      list = list.filter((c) => CARD_ACTIONS[c.actionId].role === roleFilter);
    }
    list.sort((a, b) => {
      if (sortBy === 'level') return b.level - a.level || TIER_ORDER[b.tier] - TIER_ORDER[a.tier];
      if (sortBy === 'action') return a.actionId.localeCompare(b.actionId) || TIER_ORDER[b.tier] - TIER_ORDER[a.tier];
      return TIER_ORDER[b.tier] - TIER_ORDER[a.tier] || b.level - a.level;
    });
    return list;
  }, [save.cards, tierFilter, elementFilter, roleFilter, sortBy]);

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

        {/* Sub-tab bar: Combo Deck vs Aura & Passive Skills */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D9A74A]/25 bg-[#331D10]/90 px-4 py-2 sm:px-5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('deck')}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                activeTab === 'deck' ? 'rpg-btn-gold' : 'text-[#EAD8B5] hover:bg-white/10'
              }`}
            >
              Bộ Thẻ & Lò Rèn
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('passives')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                activeTab === 'passives' ? 'rpg-btn-gold' : 'text-[#EAD8B5] hover:bg-white/10'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Rèn Hào Quang & Nội Tại
              <span className="rounded bg-[#2A180D]/80 px-1.5 py-0.5 text-[10px] font-black text-[#FFE082] tabular-nums">
                {ownedPassiveTypesCount}/{PASSIVE_SKILLS.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('collection')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                activeTab === 'collection' ? 'rpg-btn-gold' : 'text-[#EAD8B5] hover:bg-white/10'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              Sổ Tay Thẻ
              <span className="rounded bg-[#2A180D]/80 px-1.5 py-0.5 text-[10px] font-black text-[#FFE082] tabular-nums">
                {ownedActionCount}/{allActionIds.length}
              </span>
            </button>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-bold tabular-nums">
            <span className="inline-flex items-center gap-1 text-[#FFE082]">
              <PixelItemIcon kind="gold" className="h-4 w-4" />
              {save.gold}
            </span>
            <span className="inline-flex items-center gap-1 text-[#DFB8FF]">
              <PixelItemIcon kind="dust" className="h-4 w-4" />
              {save.dust}
            </span>
          </div>
        </div>

        <div className="flex-1 space-y-3.5 overflow-y-auto px-4 py-3.5 sm:px-5">
          {activeTab === 'collection' && (
            <div key="collection" className="rpg-tab-panel space-y-3.5">
              {/* Top summary & progress bar */}
              <div className="rpg-parchment flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#D9A74A] bg-[#3B2518] text-[#FFE082]">
                    <BookOpen className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg leading-tight font-bold text-[#2B180A]">
                      Sổ Tay Thẻ & Kỹ Năng
                    </h3>
                    <p className="text-[11px] font-semibold text-[#6B4423] tabular-nums">
                      Đã sưu tầm {ownedActionCount}/{allActionIds.length} loại · Tổng {save.cards.length} lá trong túi
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="rpg-bar-track h-2.5 w-36 overflow-hidden rounded-full sm:w-44">
                    <div
                      className="h-full bg-gradient-to-r from-[#D9822B] via-[#F5C156] to-[#FFE885] transition-all duration-300"
                      style={{ width: `${Math.round((ownedActionCount / Math.max(1, allActionIds.length)) * 100)}%` }}
                    />
                  </div>
                  <span className="text-xs font-black text-[#4A2C12] tabular-nums">
                    {Math.round((ownedActionCount / Math.max(1, allActionIds.length)) * 100)}%
                  </span>
                </div>
              </div>

              {/* Filters */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#2B190E]/75 px-3 py-2">
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      ['all', 'Tất cả'],
                      ['active', 'Chủ động'],
                      ['aura', 'Hào quang'],
                      ['passive', 'Nội tại'],
                      ['owned', 'Đã có'],
                      ['missing', 'Chưa có'],
                    ] as Array<[typeof codexGroup, string]>
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCodexGroup(key)}
                      className={`rounded-md px-2.5 py-1 text-[10px] font-bold transition-colors ${
                        codexGroup === key ? 'rpg-btn-gold' : 'bg-white/10 text-[#F0E2C4] hover:bg-white/20'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => setCodexElement('all')}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      codexElement === 'all' ? 'rpg-btn-green' : 'bg-white/10 text-[#EADBC0] hover:bg-white/20'
                    }`}
                  >
                    Mọi hệ
                  </button>
                  {(['wind', 'earth', 'nature', 'spirit', 'fire'] as CardElement[]).map((el) => {
                    const em = ELEMENT_META[el];
                    const active = codexElement === el;
                    return (
                      <button
                        key={el}
                        type="button"
                        onClick={() => setCodexElement(el)}
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                          active ? 'ring-1 ring-white' : 'opacity-85 hover:opacity-100'
                        }`}
                        style={{
                          backgroundColor: active ? em.color : 'rgba(255,255,255,0.08)',
                          borderColor: em.border,
                          color: active ? '#FFFFFF' : em.bg,
                        }}
                      >
                        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: active ? '#FFFFFF' : em.color }} />
                        {em.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Open-book 2-page spread */}
              <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-5">
                {/* Left page: All cards grid */}
                <div className="rpg-parchment-inset rounded-2xl p-3 lg:col-span-3">
                  <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-[#5C3A20]">
                    <span>Danh mục ({codexFilteredIds.length}/{allActionIds.length})</span>
                    <span className="text-[10px] opacity-80">Bấm thẻ để mở trang chi tiết</span>
                  </div>
                  {codexFilteredIds.length === 0 ? (
                    <div className="py-10 text-center text-xs font-semibold text-[#6B4423]">
                      Không có thẻ nào khớp bộ lọc hiện tại.
                    </div>
                  ) : (
                    <div className="grid max-h-[360px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4">
                      {codexFilteredIds.map((id) => {
                        const meta = CARD_ACTIONS[id];
                        const owned = save.cards
                          .filter((c) => c.actionId === id)
                          .sort((a, b) => TIER_ORDER[b.tier] - TIER_ORDER[a.tier] || b.level - a.level);
                        const best = owned[0] ?? null;
                        const tier = best ? TIER_META[best.tier] : null;
                        const isSel = codexSelectedId === id;
                        const isPas = isPassiveCardAction(id);
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => {
                              sfx.pickup();
                              setCodexSelectedId(id);
                            }}
                            className={`relative flex flex-col justify-between rounded-xl border-2 p-2 text-left transition-all ${
                              isSel ? 'ring-2 ring-[#B4690E] scale-[1.02]' : 'hover:scale-[1.01]'
                            } ${!best ? 'opacity-65 grayscale-[0.55]' : ''}`}
                            style={{
                              background: tier
                                ? `linear-gradient(180deg, #FFF9EB 0%, #EFE0BE 70%, ${tier.border}48 100%)`
                                : 'linear-gradient(180deg, #EFE5CE 0%, #DFD1B5 100%)',
                              borderColor: tier ? tier.border : '#A38B6A',
                            }}
                          >
                            <div className="flex items-start justify-between gap-1">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#3B2518]">
                                <CardSkillGlyph actionId={id} className="h-4 w-4" color={meta.accent} />
                              </div>
                              {best ? (
                                <span className="rounded bg-[#3B2518] px-1.5 py-0.5 text-[9px] font-bold text-[#FFE082] tabular-nums">
                                  ×{owned.length}
                                </span>
                              ) : (
                                <span className="rounded bg-[#6B5740]/80 px-1 py-0.5 text-[8px] font-bold text-[#F5EBDC]">
                                  Chưa có
                                </span>
                              )}
                            </div>
                            <div className="mt-1.5">
                              <p className="flex items-center gap-1 truncate text-[11px] font-extrabold text-[#2B180A]">
                                {isPas && (
                                  <span className="shrink-0 rounded bg-[#3B2518] px-1 text-[8px] font-black text-[#FFE082]">
                                    ∞
                                  </span>
                                )}
                                <span className="truncate">{meta.name}</span>
                              </p>
                              <p className="mt-0.5 flex items-center gap-1 text-[9px] font-semibold text-[#6B4423]">
                                <span
                                  className="inline-block h-2 w-2 shrink-0 rounded-full"
                                  style={{ backgroundColor: ELEMENT_META[meta.element].color }}
                                />
                                <span className="truncate">
                                  {ELEMENT_META[meta.element].name} · {ROLE_META[meta.role].name}
                                </span>
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Right page: Full Skill & Card Detail Codex Page */}
                <div className="rpg-parchment flex flex-col justify-between gap-3 rounded-2xl p-4 lg:col-span-2">
                  {(() => {
                    const meta = CARD_ACTIONS[codexSelectedId];
                    const isPas = isPassiveCardAction(codexSelectedId);
                    const owned = save.cards
                      .filter((c) => c.actionId === codexSelectedId)
                      .sort((a, b) => TIER_ORDER[b.tier] - TIER_ORDER[a.tier] || b.level - a.level);
                    const best = owned[0] ?? null;
                    const bestSlot = best ? preset.slice(0, unlockedSlots).findIndex((u) => u === best.uid) : -1;
                    const cdSec = getCardSlotCooldown(codexSelectedId);
                    const reactions = ELEMENT_REACTIONS.filter(
                      (r) => r.a === meta.element || r.b === meta.element
                    );
                    const passiveMeta = isPas ? PASSIVE_SKILLS.find((p) => p.id === codexSelectedId) : null;
                    return (
                      <>
                        <div className="space-y-2.5">
                          <div className="flex items-start gap-3">
                            <div
                              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 bg-[#3B2518]"
                              style={{ borderColor: ELEMENT_META[meta.element].color }}
                            >
                              <CardSkillGlyph actionId={codexSelectedId} className="h-6 w-6" color={meta.accent} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1 text-[9px] font-bold">
                                <span
                                  className="rounded border px-1.5 py-[1px]"
                                  style={{
                                    backgroundColor: ELEMENT_META[meta.element].bg,
                                    borderColor: ELEMENT_META[meta.element].border,
                                    color: ELEMENT_META[meta.element].text,
                                  }}
                                >
                                  Hệ {ELEMENT_META[meta.element].name}
                                </span>
                                <span className="rounded bg-[#E6D4B0] px-1.5 py-[1px] text-[#4A2C12]">
                                  {ROLE_META[meta.role].name}
                                </span>
                                {best ? (
                                  <span
                                    className="rounded px-1.5 py-[1px] text-white"
                                    style={{ backgroundColor: TIER_META[best.tier].border }}
                                  >
                                    Cao nhất: {TIER_META[best.tier].name} +{best.level}
                                  </span>
                                ) : (
                                  <span className="rounded bg-[#78654C] px-1.5 py-[1px] text-[#FFF4DE]">
                                    Chưa sở hữu
                                  </span>
                                )}
                              </div>
                              <h4 className="mt-1 font-display text-lg leading-tight font-bold text-[#2B180A]">
                                {meta.name}
                              </h4>
                            </div>
                          </div>

                          {/* Core stats */}
                          {isPas ? (
                            <div className="rounded-xl border border-[#D9A74A]/45 bg-[#FFF3CF] p-2.5 text-[11px] text-[#4A2C12]">
                              <p className="font-extrabold text-[#7A3516]">
                                ∞ {passiveMeta?.shortStat ?? 'Tự kích hoạt khi lắp vào bộ'}
                              </p>
                              <p className="mt-0.5 text-[10px] leading-snug text-[#5C3B1E]">
                                {passiveMeta?.desc ?? meta.weaponEffects.sword} Bỏ qua khỏi nhịp đánh combo, hiệu ứng tăng theo bậc và cấp thẻ.
                              </p>
                            </div>
                          ) : (
                            <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] tabular-nums">
                              <div className="rounded-lg border border-[#8B6037]/25 bg-white/60 px-2 py-1.5">
                                <p className="text-[#7A5430]">Lực chiêu</p>
                                <p className="font-extrabold text-[#2B180A]">×{meta.dmgMul.toFixed(2)}</p>
                              </div>
                              <div className="rounded-lg border border-[#8B6037]/25 bg-white/60 px-2 py-1.5">
                                <p className="text-[#7A5430]">Hồi thẻ</p>
                                <p className="font-extrabold text-[#2B180A]">{cdSec.toFixed(1)}s</p>
                              </div>
                              <div className="rounded-lg border border-[#8B6037]/25 bg-white/60 px-2 py-1.5">
                                <p className="text-[#7A5430]">Thể lực</p>
                                <p className="font-extrabold text-[#2B180A]">{meta.staminaCost}</p>
                              </div>
                            </div>
                          )}

                          {/* Weapon Transformations (for active skills) */}
                          {!isPas && (
                            <div className="space-y-1 border-t border-[#8B6037]/25 pt-2">
                              <p className="text-[10px] font-extrabold text-[#5C3A20]">
                                Biến hóa theo vũ khí:
                              </p>
                              {(['sword', 'bow', 'staff'] as WeaponType[]).map((w) => (
                                <div
                                  key={w}
                                  className={`flex items-start gap-2 rounded-lg border px-2 py-1.5 text-[10px] ${
                                    save.weapon === w
                                      ? 'border-[#C99A3B] bg-[#FFF4D6]'
                                      : 'border-[#8B6037]/20 bg-white/50'
                                  }`}
                                >
                                  <span className="mt-0.5 shrink-0 text-[#4A2C12]">
                                    <WeaponGlyph weapon={w} className="h-3.5 w-3.5" />
                                  </span>
                                  <div className="min-w-0">
                                    <span className="font-extrabold text-[#2B180A]">
                                      {WEAPON_META[w].short}: {meta.weaponNames[w]}
                                    </span>
                                    <p className="text-[#5C3B1E]">{meta.weaponEffects[w]}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Synergy & Elemental Reactions */}
                          {meta.synergyFrom && (
                            <div className="rounded-lg bg-[#FFE7A6] px-2.5 py-1.5 text-[10px] font-bold text-[#5C3409]">
                              ✦ Liên kích sau {CARD_ACTIONS[meta.synergyFrom.prev].name}: {meta.synergyFrom.bonusText}
                            </div>
                          )}

                          {!isPas && reactions.length > 0 && (
                            <div className="space-y-1 border-t border-[#8B6037]/25 pt-2">
                              <p className="text-[10px] font-extrabold text-[#5C3A20]">
                                Phản ứng hệ liên quan:
                              </p>
                              <div className="flex flex-wrap gap-1">
                                {reactions.map((r) => {
                                  const other = r.a === meta.element ? r.b : r.a;
                                  return (
                                    <span
                                      key={r.name}
                                      className="inline-flex items-center gap-1 rounded-md border border-[#8B6037]/25 bg-white/65 px-2 py-0.5 text-[9px] font-bold text-[#2B180A]"
                                      title={r.bonusText}
                                    >
                                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: ELEMENT_META[other].color }} />
                                      <span>+ {ELEMENT_META[other].name} =</span>
                                      <span style={{ color: r.color === '#FFE066' ? '#8A5D00' : '#7A250E' }}>{r.name}</span>
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Action footer */}
                        <div className="space-y-1.5 border-t border-[#8B6037]/25 pt-2.5">
                          <p className="text-center text-[10px] font-semibold text-[#6B4423]">
                            {isPas
                              ? 'Nguồn: Rớt từ quái/Boss, gói thẻ Tiệm hoặc Rèn trực tiếp.'
                              : 'Nguồn: Rớt từ quái, Boss Rừng/Hang & gói thẻ tại Tiệm.'}
                          </p>
                          {best ? (
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedCardUid(best.uid);
                                  setActiveTab('deck');
                                }}
                                className="rpg-btn-wood rounded-xl px-2 py-1.5 text-[11px] font-bold"
                              >
                                Xem trong Lò Rèn
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const emptyIdx = preset.slice(0, unlockedSlots).findIndex((u) => u === null);
                                  const target = emptyIdx >= 0 ? emptyIdx : selectedSlot;
                                  assignCardToSlot(target, best.uid);
                                  setActiveTab('deck');
                                  flash(`Đã lắp ${meta.name} vào Ô ${target + 1}!`);
                                }}
                                className="rpg-btn-green rounded-xl px-2 py-1.5 text-[11px] font-bold"
                              >
                                {bestSlot >= 0 ? `Đang lắp Ô ${bestSlot + 1}` : `Lắp vào bộ`}
                              </button>
                            </div>
                          ) : isPas ? (
                            <button
                              type="button"
                              onClick={() => setActiveTab('passives')}
                              className="rpg-btn-gold w-full rounded-xl px-3 py-1.5 text-xs font-bold"
                            >
                              Tới tab Rèn Hào Quang & Nội Tại
                            </button>
                          ) : (
                            <div className="rounded-xl border border-[#8B6037]/30 bg-[#EFE4CC] px-3 py-1.5 text-center text-[11px] font-bold text-[#6B4423]">
                              Đi săn quái hoặc mở gói thẻ để sưu tầm!
                            </div>
                          )}
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>

              {/* Compact Elemental Reaction Quick Matrix */}
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-[#2B190E]/80 px-3 py-2 text-[10px] text-[#F0E2C4]">
                <span className="font-bold text-[#FFE082]">Phản ứng hệ:</span>
                {ELEMENT_REACTIONS.map((r) => (
                  <span
                    key={r.name}
                    className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-0.5"
                    title={r.bonusText}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: ELEMENT_META[r.a].color }} />
                    <span>+</span>
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: ELEMENT_META[r.b].color }} />
                    <span className="font-bold text-white">{r.name}</span>
                    <span className="text-[#FFE082]">({r.bonusText.replace(/^.*!\s*/, '')})</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'passives' && (
            <div key="passives" className="rpg-tab-panel space-y-5">
              <div className="rounded-xl border border-[#D9A74A]/35 bg-[#2B190E]/80 px-3.5 py-2.5 text-xs text-[#F2E3C6]">
                <span className="font-bold text-[#FFE082]">Mẹo phối thẻ:</span> Thẻ Hào Quang & Nội Tại có thể rớt từ quái/Boss hoặc rèn ở đây để nâng cấp (<span className="font-bold text-[#FFE082]">+1..+10</span>), ghép <span className="font-bold text-[#D39BFF]">3→1</span> và ép dòng phụ. Khi lắp vào Ô Combo, hiệu ứng tự kích hoạt và <span className="font-bold text-[#9CF0A6]">bỏ qua khỏi nhịp đánh</span>!
              </div>

              {/* Section 1: 3 Aura Cards */}
              <div>
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#FFE493]">
                      Bản Rèn Thẻ Hào Quang (Tự phát vòng phép dưới chân)
                    </h3>
                    <p className="text-xs text-[#DFCBA4]">
                      Lắp 1 thẻ Hào Quang vào Ô Combo — ưu tiên lá mạnh nhất, lực tăng theo bậc & cấp thẻ.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {PASSIVE_SKILLS.filter((s) => s.kind === 'aura').map((skill) => {
                    const owned = getOwnedCardsForSkill(skill.id);
                    const eqSlot = getEquippedSlotForSkill(skill.id);
                    const isEquipped = eqSlot >= 0;
                    const canAfford = save.gold >= skill.goldCost && save.dust >= skill.dustCost;
                    return (
                      <div
                        key={skill.id}
                        className={`rpg-parchment flex flex-col justify-between gap-3 rounded-2xl p-4 transition-all ${
                          isEquipped ? 'ring-2 ring-[#FFD166] shadow-[0_0_20px_rgba(255,209,102,0.28)]' : ''
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div
                              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 bg-[#2A170C]"
                              style={{ borderColor: skill.color }}
                            >
                              <PassiveSkillGlyph id={skill.id} className="h-7 w-7" color={skill.color} />
                            </div>
                            <div className="flex flex-col items-end gap-1">
                              <span
                                className="rounded-md border px-2 py-0.5 text-[10px] font-bold"
                                style={{
                                  backgroundColor: ELEMENT_META[skill.element].bg,
                                  borderColor: ELEMENT_META[skill.element].border,
                                  color: ELEMENT_META[skill.element].text,
                                }}
                              >
                                {isEquipped ? `Đang lắp Ô ${eqSlot + 1}` : 'Thẻ Hào quang'}
                              </span>
                              <span className="text-[10px] font-bold text-[#6B4423] tabular-nums">
                                Đang có: {owned.length} lá
                              </span>
                            </div>
                          </div>
                          <div>
                            <h4 className="font-display text-base font-bold text-[#2B180A]">{skill.name}</h4>
                            <p className="mt-0.5 text-[11px] font-extrabold text-[#7A3516]">{skill.shortStat}</p>
                            <p className="mt-1 text-xs leading-snug text-[#5B3A1E]">{skill.desc}</p>
                          </div>
                        </div>

                        <div className="space-y-1.5 border-t border-[#9C6C3A]/30 pt-2.5">
                          {owned.length > 0 && !isEquipped && (
                            <button
                              type="button"
                              onClick={() => quickEquipSkill(skill.id)}
                              className="rpg-btn-green w-full rounded-xl px-3 py-1.5 text-xs font-bold"
                            >
                              Lắp lá mạnh nhất vào bộ
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => craftPassiveCard(skill.id)}
                            className={`${owned.length === 0 ? 'rpg-btn-gold' : 'rpg-btn-wood'} inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold tabular-nums disabled:opacity-45`}
                          >
                            <span>{owned.length > 0 ? 'Rèn thêm để ghép' : 'Rèn thẻ'}</span>
                            <span className={`inline-flex items-center gap-0.5 ${owned.length > 0 ? 'text-[#FFE082]' : ''}`}>
                              <PixelItemIcon kind="gold" className="h-3.5 w-3.5" />{skill.goldCost}
                            </span>
                            <span className={`inline-flex items-center gap-0.5 ${owned.length > 0 ? 'text-[#DFB8FF]' : ''}`}>
                              <PixelItemIcon kind="dust" className="h-3.5 w-3.5" />{skill.dustCost}
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Section 2: 3 Passive Cards */}
              <div>
                <div className="mb-2.5">
                  <h3 className="font-display text-lg font-bold text-[#FFE493]">
                    Bản Rèn Thẻ Nội Tại (Lắp vào bộ để cộng dồn chỉ số)
                  </h3>
                  <p className="text-xs text-[#DFCBA4]">
                    Không tốn nhịp combo — bạn tự chọn lắp thêm nội tại hay dồn thêm chiêu chủ động!
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {PASSIVE_SKILLS.filter((s) => s.kind === 'passive').map((skill) => {
                    const owned = getOwnedCardsForSkill(skill.id);
                    const eqSlot = getEquippedSlotForSkill(skill.id);
                    const isEquipped = eqSlot >= 0;
                    const canAfford = save.gold >= skill.goldCost && save.dust >= skill.dustCost;
                    return (
                      <div
                        key={skill.id}
                        className={`rpg-parchment flex flex-col justify-between gap-3 rounded-2xl p-4 transition-all ${
                          isEquipped ? 'ring-2 ring-[#5EB56D]/85' : ''
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div
                              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 bg-[#2A170C]"
                              style={{ borderColor: skill.color }}
                            >
                              <PassiveSkillGlyph id={skill.id} className="h-7 w-7" color={skill.color} />
                            </div>
                            <div className="flex flex-col items-end gap-1">
                              <span
                                className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                                  isEquipped
                                    ? 'border-[#5EB56D] bg-[#E6F7E8] text-[#1D5726]'
                                    : 'border-[#9C6C3A]/40 bg-[#F4E6C9] text-[#5C3B1E]'
                                }`}
                              >
                                {isEquipped ? `Đang lắp Ô ${eqSlot + 1}` : 'Thẻ Nội tại'}
                              </span>
                              <span className="text-[10px] font-bold text-[#6B4423] tabular-nums">
                                Đang có: {owned.length} lá
                              </span>
                            </div>
                          </div>
                          <div>
                            <h4 className="font-display text-base font-bold text-[#2B180A]">{skill.name}</h4>
                            <p className="mt-0.5 text-[11px] font-extrabold text-[#215B2E]">{skill.shortStat}</p>
                            <p className="mt-1 text-xs leading-snug text-[#5B3A1E]">{skill.desc}</p>
                          </div>
                        </div>

                        <div className="space-y-1.5 border-t border-[#9C6C3A]/30 pt-2.5">
                          {owned.length > 0 && !isEquipped && (
                            <button
                              type="button"
                              onClick={() => quickEquipSkill(skill.id)}
                              className="rpg-btn-green w-full rounded-xl px-3 py-1.5 text-xs font-bold"
                            >
                              Lắp lá mạnh nhất vào bộ
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => craftPassiveCard(skill.id)}
                            className={`${owned.length === 0 ? 'rpg-btn-gold' : 'rpg-btn-wood'} inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold tabular-nums disabled:opacity-45`}
                          >
                            <span>{owned.length > 0 ? 'Rèn thêm để ghép' : 'Rèn thẻ'}</span>
                            <span className={`inline-flex items-center gap-0.5 ${owned.length > 0 ? 'text-[#FFE082]' : ''}`}>
                              <PixelItemIcon kind="gold" className="h-3.5 w-3.5" />{skill.goldCost}
                            </span>
                            <span className={`inline-flex items-center gap-0.5 ${owned.length > 0 ? 'text-[#DFB8FF]' : ''}`}>
                              <PixelItemIcon kind="dust" className="h-3.5 w-3.5" />{skill.dustCost}
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'deck' && (<>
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
              const isPassiveCard = card ? isPassiveCardAction(card.actionId) : false;
              const prevIsPassive = prevCard ? isPassiveCardAction(prevCard.actionId) : false;
              const hasSynergy =
                !isPassiveCard &&
                !prevIsPassive &&
                meta?.synergyFrom &&
                prevCard &&
                prevCard.actionId === meta.synergyFrom.prev;
              const elemReaction =
                !isPassiveCard && !prevIsPassive && meta && prevCard
                  ? findElementReaction(CARD_ACTIONS[prevCard.actionId].element, meta.element)
                  : null;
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
                    borderColor: locked
                      ? undefined
                      : hasSynergy || elemReaction || isPassiveCard
                      ? '#FFD166'
                      : tier
                      ? tier.border
                      : '#7E5A38',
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
                      {isPassiveCard && meta ? (
                        <span
                          className="rounded bg-[#3B2518] px-1.5 py-[1px] text-[9px] font-bold text-[#FFE082]"
                          title="Tự kích hoạt khi lắp — bỏ qua khỏi nhịp đánh combo"
                        >
                          ∞ {meta.role === 'aura' ? 'Hào quang' : 'Nội tại'}
                        </span>
                      ) : (hasSynergy || elemReaction) ? (
                        <span
                          className="inline-flex items-center gap-0.5 text-[#B4690E]"
                          title={hasSynergy ? meta?.synergyFrom?.bonusText : elemReaction?.bonusText}
                        >
                          <Sparkles className="h-3 w-3" /> {hasSynergy ? 'Liên kích' : elemReaction?.name}
                        </span>
                      ) : null}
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
              <div className="mb-1.5 flex flex-wrap gap-1">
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
              <div className="mb-2 flex flex-wrap gap-1">
                {(['all', 'attack', 'control', 'mobility', 'support', 'aura', 'passive'] as Array<'all' | CardRole>).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoleFilter(r)}
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      roleFilter === r
                        ? r === 'aura' || r === 'passive'
                          ? 'rpg-btn-gold'
                          : 'rpg-btn-green'
                        : 'bg-white/60 text-[#5C3A20] hover:bg-white'
                    }`}
                  >
                    {r === 'all' ? 'Mọi loại' : ROLE_META[r].name}
                  </button>
                ))}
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
                      <p className="mt-1 flex items-center gap-1 truncate text-xs font-extrabold text-[#2B180A]">
                        {isPassiveCardAction(card.actionId) && (
                          <span className="shrink-0 rounded bg-[#3B2518] px-1 text-[8px] font-black text-[#FFE082]">
                            ∞
                          </span>
                        )}
                        <span className="truncate">{meta.name}</span>
                      </p>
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
                      {isPassiveCardAction(activeCard.actionId) && (
                        <p className="mt-1 rounded-md border border-[#D9A74A]/50 bg-[#FFF2CC] px-2 py-1 text-[10px] font-bold text-[#5C3409]">
                          ∞ Thẻ bị động: tự kích hoạt khi lắp vào bộ combo, không chiếm nhịp đánh và mạnh lên theo bậc/cấp!
                        </p>
                      )}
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
          </>)}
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
