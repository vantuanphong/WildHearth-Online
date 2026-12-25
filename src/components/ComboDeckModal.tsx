import { DragEvent, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Lock, LockOpen } from 'lucide-react';
import { sfx } from '../game/audio';
import { localize } from '../game/content';
import {
  AFFIX_META, CARD_ACTIONS, ELEMENT_META, ELEMENT_REACTIONS, MAX_CARD_LEVEL, PASSIVE_SKILLS, TIER_META,
  findMergeCandidates, generateCard, getCardMilestoneBonus, getCardPowerMultiplier, getCardRerollCost, getCardSlotCooldown,
  getCardUpgradeCost, getNextTier, getUnlockedSlots, isPassiveCardAction, rollAffix,
} from '../game/data';
import { MAX_WATER_LEVEL, SKILL_NAMES, WATER_SKILLS, WHERE_TAUGHT, getPracticePart, getSkillEffect, getWaterLevel } from '../game/lessons';
import { t } from '../game/i18n';
import { CardActionId, CardTier, ComboCard, ControlMode, PassiveSkillId, PlayerSave, WaterSkill } from '../game/types';
import { fillKeys } from '../game/settings';
import { CardSkillGlyph, WaterGlyph } from './CardArt';
import { Chips, Detail, Panel, Price, Section, useNotice } from './Panel';

interface ComboDeckModalProps {
  save: PlayerSave;
  onUpdate: (next: PlayerSave) => void;
  onClose: () => void;
}

type Presets = PlayerSave['presets'];

const TIER_ORDER: Record<CardTier, number> = { legend: 4, epic: 3, rare: 2, common: 1 };
/** Sword flight is listed with what teachers show. */
const isTaught = (id: CardActionId | WaterSkill): id is WaterSkill => (WATER_SKILLS as string[]).includes(id);
const ACTIONS = (Object.keys(CARD_ACTIONS) as CardActionId[]).filter((id) => id !== 'sword_flight');
const MODES: ControlMode[] = ['auto_combo', 'manual', 'rhythm'];

type Kind = 'attack' | 'support' | 'passive';
const KINDS: Kind[] = ['attack', 'support', 'passive'];
const kindOf = (id: CardActionId): Kind =>
  isPassiveCardAction(id) ? 'passive' : CARD_ACTIONS[id].role === 'attack' ? 'attack' : 'support';

const byStrength = (a: ComboCard, b: ComboCard) =>
  TIER_ORDER[b.tier] - TIER_ORDER[a.tier] || b.level - a.level || a.actionId.localeCompare(b.actionId);

export function ComboDeckModal({ save, onUpdate, onClose }: ComboDeckModalProps) {
  const lang = save.language ?? 'en';
  const tr = (en: string, vi: string) => t(lang, en, vi);
  const loc = (text: string) => localize(text, lang);
  const [tab, setTab] = useState<'deck' | 'skills'>('deck');
  const [notice, flash] = useNotice();
  const preset = save.presets[save.activePreset];
  const unlocked = getUnlockedSlots(save.level);
  // Where the next card goes: the first gap, or slot 1 when the row is full
  const [slot, setSlot] = useState(() => Math.max(0, preset.slice(0, unlocked).indexOf(null)));
  const [open, setOpen] = useState(false);
  const [cardUid, setCardUid] = useState(preset[0] ?? save.cards[0]?.uid ?? '');
  const [show, setShow] = useState<'all' | 'fuse' | Kind>('all');
  const [skillId, setSkillId] = useState<CardActionId | WaterSkill>('sweep');
  const [salvageUid, setSalvageUid] = useState<string | null>(null);

  const purse = { gold: save.gold, dust: save.dust };
  const card = save.cards.find((c) => c.uid === cardUid) ?? null;
  const fusable = useMemo(
    () => new Set(save.cards.filter((c) => findMergeCandidates(save.cards, c).length >= 2).map((c) => c.uid)),
    [save.cards]
  );
  // Fusing the last set of three empties that list
  const filter = show === 'fuse' && fusable.size === 0 ? 'all' : show;
  const cards = useMemo(
    () => save.cards
      .filter((c) => filter === 'all' || (filter === 'fuse' ? fusable.has(c.uid) : kindOf(c.actionId) === filter))
      .sort(byStrength),
    [save.cards, filter, fusable]
  );
  const kindName: Record<Kind, string> = {
    attack: tr('Attack', 'Tấn công'), support: tr('Support', 'Hỗ trợ'), passive: tr('Passive', 'Bị động'),
  };
  const slotOf = (uid: string) => preset.slice(0, unlocked).indexOf(uid);

  const cooldownText = (id: CardActionId) =>
    isPassiveCardAction(id)
      ? tr('Always on', 'Luôn có tác dụng')
      : tr(`${getCardSlotCooldown(id)}s cooldown`, `Hồi ${getCardSlotCooldown(id)} giây`);

  const effectText = (id: CardActionId) => {
    const passive = PASSIVE_SKILLS.find((p) => p.id === id);
    return loc(passive ? passive.shortStat : CARD_ACTIONS[id].weaponEffects[save.weapon]);
  };

  const modeText: Record<ControlMode, [string, string]> = {
    auto_combo: [tr('Automatic', 'Tự động'), tr('Hold attack and your cards play in order.', 'Giữ nút đánh, thẻ sẽ ra lần lượt.')],
    manual: [tr('Manual', 'Tự bấm'), tr('Attack is a basic hit. Play cards with their own buttons.', 'Nút đánh là đòn thường. Thẻ bấm bằng nút riêng.')],
    rhythm: [tr('Rhythm', 'Theo nhịp'), tr('Attack as the ring closes for 32% more damage.', 'Đánh đúng lúc vòng khép lại để thêm 32% sát thương.')],
  };

  const pay = (cost: { gold: number; dust: number }) => ({ gold: save.gold - cost.gold, dust: save.dust - cost.dust });
  const canPay = (cost: { gold: number; dust: number }) => save.gold >= cost.gold && save.dust >= cost.dust;
  const replaceCard = (next: ComboCard, extra: Partial<PlayerSave> = {}) =>
    onUpdate({ ...save, ...extra, cards: save.cards.map((c) => (c.uid === next.uid ? next : c)) });

  const writePreset = (change: (slots: Array<string | null>) => void) => {
    const presets: Presets = [[...save.presets[0]], [...save.presets[1]]];
    change(presets[save.activePreset]);
    sfx.pickup();
    onUpdate({ ...save, presets });
  };

  const equip = (uid: string, target: number) => {
    writePreset((slots) => {
      const from = slots.indexOf(uid);
      if (from >= 0) slots[from] = slots[target];
      slots[target] = uid;
    });
    const gap = preset.findIndex((x, i) => i < unlocked && i !== target && x === null);
    setSlot(gap >= 0 ? gap : target);
    setCardUid(uid);
  };

  const move = (from: number, step: -1 | 1) => {
    const to = from + step;
    if (to < 0 || to >= unlocked) return;
    writePreset((slots) => {
      [slots[from], slots[to]] = [slots[to], slots[from]];
    });
    setSlot(to);
  };

  const upgrade = (c: ComboCard) => {
    sfx.upgrade();
    replaceCard({ ...c, level: c.level + 1 }, pay(getCardUpgradeCost(c)));
  };

  const merge = (c: ComboCard) => {
    const tier = getNextTier(c.tier);
    const copies = findMergeCandidates(save.cards, c);
    if (!tier || copies.length < 2) return;
    const used = [c, copies[0], copies[1]];
    const usedUids = new Set(used.map((u) => u.uid));
    const result = { ...generateCard(c.actionId, tier), level: Math.max(...used.map((u) => u.level)), locked: true };
    const swap = (uid: string | null) => (uid === c.uid ? result.uid : uid && usedUids.has(uid) ? null : uid);
    sfx.levelUp();
    onUpdate({
      ...save,
      cards: [...save.cards.filter((x) => !usedUids.has(x.uid)), result],
      presets: [save.presets[0].map(swap), save.presets[1].map(swap)],
    });
    setCardUid(result.uid);
    flash(`${loc(CARD_ACTIONS[result.actionId].name)}: ${loc(TIER_META[tier].name)}`);
  };

  const reroll = (c: ComboCard) => {
    const used = c.affixes.filter((a) => a.locked).map((a) => a.type);
    const affixes = c.affixes.map((a) => {
      if (a.locked) return a;
      const rolled = rollAffix(c.tier, used);
      used.push(rolled.type);
      return rolled;
    });
    sfx.upgrade();
    replaceCard({ ...c, affixes }, pay(getCardRerollCost(c)));
  };

  const salvage = (c: ComboCard) => {
    const gain = TIER_META[c.tier].salvageDust + (c.level - 1) * 8;
    const cardsLeft = save.cards.filter((x) => x.uid !== c.uid);
    const drop = (uid: string | null) => (uid === c.uid ? null : uid);
    sfx.farmPop();
    onUpdate({
      ...save,
      dust: save.dust + gain,
      cards: cardsLeft,
      presets: [save.presets[0].map(drop), save.presets[1].map(drop)],
    });
    setSalvageUid(null);
    setCardUid([...cardsLeft].sort(byStrength)[0]?.uid ?? '');
    flash(tr(`+${gain} dust`, `+${gain} bụi`));
  };

  const forgePassive = (id: PassiveSkillId) => {
    const meta = PASSIVE_SKILLS.find((p) => p.id === id);
    if (!meta) return;
    const forged = generateCard(id, Math.random() < 0.25 ? 'rare' : 'common');
    sfx.levelUp();
    onUpdate({ ...save, ...pay({ gold: meta.goldCost, dust: meta.dustCost }), cards: [...save.cards, forged] });
    flash(`${loc(meta.name)}: ${loc(TIER_META[forged.tier].name)}`);
  };

  const drag = (uid: string) => ({
    draggable: true,
    onDragStart: (e: DragEvent) => e.dataTransfer.setData('text/plain', uid),
  });
  const pick = (uid: string) => {
    setCardUid(uid);
    setSalvageUid(null);
    setOpen(true);
  };
  const fullName = (c: ComboCard) => `${loc(CARD_ACTIONS[c.actionId].name)}, ${loc(TIER_META[c.tier].name)} +${c.level}`;

  const comboCell = (uid: string | null, i: number) => {
    const c = uid ? save.cards.find((x) => x.uid === uid) : undefined;
    const locked = i >= unlocked;
    const opens = tr(`Opens at level ${i - 1}`, `Mở ở cấp ${i - 1}`);
    return (
      <div
        key={i}
        className="combo-cell"
        onDragOver={(e) => {
          if (!locked) e.preventDefault();
        }}
        onDrop={(e) => {
          const dropped = e.dataTransfer.getData('text/plain');
          if (!locked && save.cards.some((x) => x.uid === dropped)) equip(dropped, i);
        }}
      >
        {c && !locked ? (
          <button
            type="button"
            {...drag(c.uid)}
            className={`hud-slot ${slot === i ? 'hud-slot-next' : ''}`}
            aria-pressed={c.uid === cardUid}
            aria-label={`${i + 1}. ${fullName(c)}`}
            onClick={() => {
              setSlot(i);
              pick(c.uid);
            }}
          >
            <CardSkillGlyph actionId={c.actionId} className="skill-art" />
            <span className="hud-key">{i + 1}</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={locked}
            onClick={() => setSlot(i)}
            title={locked ? opens : undefined}
            aria-label={locked ? opens : `${tr('Empty slot', 'Ô trống')} ${i + 1}`}
            className={`hud-slot hud-slot-empty ${slot === i ? 'hud-slot-aim' : ''}`}
          >
            {locked ? <Lock className="h-4 w-4 text-[#E8CF9E]" /> : <span className="hud-key">{i + 1}</span>}
          </button>
        )}
        <span className={c && !locked ? '' : 'text-soft'}>
          {locked ? `Lv.${i - 1}` : c ? loc(CARD_ACTIONS[c.actionId].name) : tr('Empty', 'Trống')}
        </span>
      </div>
    );
  };

  const cardTile = (c: ComboCard) => (
    <button
      key={c.uid}
      type="button"
      {...drag(c.uid)}
      className={`skill-card tier-${c.tier}`}
      aria-pressed={c.uid === cardUid}
      title={fullName(c)}
      onClick={() => pick(c.uid)}
    >
      <span className="skill-card-art">
        <CardSkillGlyph actionId={c.actionId} />
        {slotOf(c.uid) >= 0 && <span className="tag-use">{tr('Slot', 'Ô')} {slotOf(c.uid) + 1}</span>}
        {fusable.has(c.uid) && <span className="tag-fuse">{tr('Fuse', 'Ghép')}</span>}
        {c.actionId !== 'sword_flight' && <span className="tag-level">+{c.level}</span>}
      </span>
      <b>{loc(CARD_ACTIONS[c.actionId].name)}</b>
      <span className="skill-card-tier">{c.actionId === 'sword_flight' ? tr('Taught', 'Sư phụ dạy') : loc(TIER_META[c.tier].name)}</span>
    </button>
  );

  const renderCard = (c: ComboCard) => {
    const meta = CARD_ACTIONS[c.actionId];
    const inSlot = slotOf(c.uid);
    // Not made of dust: nothing to upgrade, fuse or break down
    const taught = c.actionId === 'sword_flight';
    const upgradeCost = getCardUpgradeCost(c);
    const rerollCost = getCardRerollCost(c);
    const nextTier = getNextTier(c.tier);
    const copies = findMergeCandidates(save.cards, c).length;
    const milestone = getCardMilestoneBonus(c);
    const replaced = save.cards.find((x) => x.uid === preset[slot]);
    return (
      <>
        <div className="flex items-start gap-3 panel-detail-head">
          <span className={`skill-frame tier-${c.tier}`}><CardSkillGlyph actionId={c.actionId} /></span>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-2xl leading-none">
              {loc(meta.name)} {taught ? '' : `+${c.level}`}
            </h3>
            <p className="mt-1 text-sm font-bold" style={{ color: ELEMENT_META[meta.element].text }}>
              {loc(TIER_META[c.tier].name)}, {tr('element', 'hệ')} {loc(ELEMENT_META[meta.element].name).toLowerCase()}
            </p>
            <p className="text-soft text-sm">{cooldownText(c.actionId)}</p>
          </div>
          {!taught && <button
            type="button"
            className="btn btn-square"
            aria-pressed={!!c.locked}
            title={c.locked ? tr('Protected. Tap to unlock.', 'Đang khóa. Bấm để mở.') : tr('Protect this card', 'Khóa thẻ này')}
            aria-label={c.locked ? tr('Unlock card', 'Mở khóa thẻ') : tr('Lock card', 'Khóa thẻ')}
            onClick={() => replaceCard({ ...c, locked: !c.locked })}
          >
            {c.locked ? <Lock className="h-4 w-4" /> : <LockOpen className="h-4 w-4" />}
          </button>}
        </div>

        <p className="mt-3">{effectText(c.actionId)}</p>
        {!taught && <p className="text-soft text-sm">
          {tr('Card power', 'Sức mạnh thẻ')} {Math.round(getCardPowerMultiplier(c) * 100)}%
          {milestone.critBonus > 0 && `, +${milestone.critBonus}% ${tr('crit', 'chí mạng')}`}
        </p>}
        {taught && <p className="text-soft text-sm">{tr(...getSkillEffect('fly', Math.max(1, getWaterLevel(save, 'fly'))))} {tr('It grows as you fly.', 'Bay nhiều thì lên cấp.')}</p>}
        {meta.synergyFrom && (
          <p className="text-soft text-sm">
            {tr('After', 'Sau')} {loc(CARD_ACTIONS[meta.synergyFrom.prev].name)}: {loc(meta.synergyFrom.bonusText)}
          </p>
        )}

        <div className="mt-3 flex gap-2">
          {inSlot >= 0 ? (
            <>
              <button type="button" className="btn btn-square" disabled={inSlot === 0} onClick={() => move(inSlot, -1)} aria-label={tr('Move earlier', 'Dời lên trước')}>
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button type="button" className="btn flex-1" onClick={() => {
                writePreset((slots) => (slots[inSlot] = null));
                setSlot(inSlot);
              }}>
                {tr(`Take out of slot ${inSlot + 1}`, `Gỡ khỏi ô ${inSlot + 1}`)}
              </button>
              <button type="button" className="btn btn-square" disabled={inSlot >= unlocked - 1} onClick={() => move(inSlot, 1)} aria-label={tr('Move later', 'Dời ra sau')}>
                <ArrowRight className="h-4 w-4" />
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-main flex-1" onClick={() => equip(c.uid, slot)}>
              {replaced
                ? tr(`Swap for ${CARD_ACTIONS[replaced.actionId].name} (slot ${slot + 1})`, `Thay ${loc(CARD_ACTIONS[replaced.actionId].name)} ở ô ${slot + 1}`)
                : tr(`Put in slot ${slot + 1}`, `Đặt vào ô ${slot + 1}`)}
            </button>
          )}
        </div>

        {!taught && <ul className="mt-4">
          <li className="panel-row">
            <span className="flex-1">
              <b>{tr('Upgrade', 'Nâng cấp')}</b>
            </span>
            {c.level >= MAX_CARD_LEVEL ? (
              <span className="text-soft text-sm">{tr('Highest level', 'Cấp tối đa')}</span>
            ) : (
              <button type="button" className="btn" disabled={!canPay(upgradeCost)} onClick={() => upgrade(c)} aria-label={tr('Upgrade', 'Nâng cấp')}>
                <Price {...upgradeCost} have={purse} />
              </button>
            )}
          </li>
          {nextTier && (
            <li className="panel-row">
              <span className="flex-1">
                <b>{tr('Fuse', 'Ghép')}</b>
                <span className="text-soft block text-[13px]">
                  {tr(`3 matching cards make one ${TIER_META[nextTier].name.toLowerCase()} card`, `3 thẻ giống nhau thành 1 thẻ ${loc(TIER_META[nextTier].name).toLowerCase()}`)}
                </span>
              </span>
              <button type="button" className="btn tabular-nums" disabled={copies < 2} onClick={() => merge(c)}>
                {tr('Fuse', 'Ghép')} {Math.min(3, copies + 1)}/3
              </button>
            </li>
          )}
          <li className="panel-row items-start">
            <span className="flex-1">
              <b>{tr('Bonuses', 'Chỉ số phụ')}</b>
              {c.affixes.map((a) => {
                const canLock = a.locked || c.affixes.filter((x) => !x.locked).length > 1;
                return (
                  <span key={a.id} className="flex min-h-8 items-center gap-2 text-sm">
                    {c.affixes.length > 1 && (
                      <button
                        type="button"
                        disabled={!canLock}
                        onClick={() =>
                          replaceCard({ ...c, affixes: c.affixes.map((x) => (x.id === a.id ? { ...x, locked: !x.locked } : x)) })
                        }
                        aria-pressed={!!a.locked}
                        aria-label={`${a.locked ? tr('Release', 'Bỏ giữ') : tr('Keep', 'Giữ')} ${loc(AFFIX_META[a.type].label)}`}
                        className="flex h-8 w-6 items-center justify-center disabled:opacity-30"
                      >
                        {a.locked ? <Lock className="h-3.5 w-3.5" /> : <LockOpen className="h-3.5 w-3.5 opacity-60" />}
                      </button>
                    )}
                    {loc(AFFIX_META[a.type].label)} +{a.value}
                    {AFFIX_META[a.type].unit}
                  </span>
                );
              })}
            </span>
            <button type="button" className="btn" disabled={!canPay(rerollCost)} onClick={() => reroll(c)} title={tr('Roll new bonuses', 'Đổi chỉ số phụ')}>
              {tr('Reroll', 'Đổi')} <Price {...rerollCost} have={purse} />
            </button>
          </li>
        </ul>}

        {!taught && !c.locked && save.cards.length > 2 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {salvageUid === c.uid ? (
              <>
                <button type="button" className="btn btn-danger" onClick={() => salvage(c)}>
                  {tr('Yes, break it', 'Phân rã luôn')}
                </button>
                <button type="button" className="btn" onClick={() => setSalvageUid(null)}>
                  {tr('Keep it', 'Giữ lại')}
                </button>
              </>
            ) : (
              <button type="button" className="text-soft min-h-9 text-sm underline underline-offset-2 hover:text-[#2A170C]" onClick={() => setSalvageUid(c.uid)}>
                {tr('Break down for', 'Phân rã lấy')} {TIER_META[c.tier].salvageDust + (c.level - 1) * 8} {tr('dust', 'bụi')}
              </button>
            )}
          </div>
        )}
      </>
    );
  };

  const renderSkill = (id: CardActionId) => {
    const meta = CARD_ACTIONS[id];
    const owned = save.cards.filter((c) => c.actionId === id).sort(byStrength);
    const passive = PASSIVE_SKILLS.find((p) => p.id === id);
    return (
      <>
        <div className="flex items-start gap-3 panel-detail-head">
          <span className="skill-frame"><CardSkillGlyph actionId={id} /></span>
          <div>
            <h3 className="font-display text-2xl leading-none">{loc(meta.name)}</h3>
            <p className="mt-1 text-sm font-bold" style={{ color: ELEMENT_META[meta.element].text }}>
              {tr('Element', 'Hệ')} {loc(ELEMENT_META[meta.element].name).toLowerCase()}
            </p>
            <p className="text-soft text-sm">{cooldownText(id)}</p>
          </div>
        </div>
        <p className="mt-3">{effectText(id)}</p>
        <p className="text-soft mt-1 text-sm">
          {owned.length > 0 ? tr(`You own ${owned.length}`, `Bạn có ${owned.length} thẻ`) : tr('You do not have this card yet', 'Bạn chưa có thẻ này')}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {owned.length > 0 && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                setCardUid(owned[0].uid);
                setShow('all');
                setTab('deck');
              }}
            >
              {tr('Show in my cards', 'Xem trong thẻ của tôi')}
            </button>
          )}
          {passive && (passive.goldCost > 0 || owned.length === 0) && (
            <button
              type="button"
              className="btn btn-main"
              disabled={!canPay({ gold: passive.goldCost, dust: passive.dustCost })}
              onClick={() => forgePassive(passive.id)}
            >
              {tr('Make one', 'Chế tạo')} <Price gold={passive.goldCost} dust={passive.dustCost} have={purse} />
            </button>
          )}
        </div>
        <h4 className="font-display mt-6 text-xl leading-none">{tr('Element reactions', 'Phản ứng hệ')}</h4>
        <p className="text-soft mt-1 text-sm">
          {tr('Hit a monster with one element, then the other.', 'Đánh quái bằng một hệ, rồi tới hệ kia.')}
        </p>
        <ul className="mt-1 text-sm">
          {ELEMENT_REACTIONS.map((r) => (
            <li key={r.name} className={r.a === meta.element || r.b === meta.element ? 'font-bold' : 'text-soft'}>
              {loc(ELEMENT_META[r.a].name)} + {loc(ELEMENT_META[r.b].name)}: {loc(r.bonusText)}
            </li>
          ))}
        </ul>
      </>
    );
  };

  const renderWaterSkill = (id: WaterSkill) => {
    const level = getWaterLevel(save, id);
    return (
      <>
        <div className="flex items-start gap-3 panel-detail-head">
          <span className="skill-frame"><WaterGlyph skill={id} /></span>
          <div>
            <h3 className="font-display text-2xl leading-none">{tr(...SKILL_NAMES[id])}</h3>
            <p className="text-soft mt-1 text-sm">{id === 'fly' ? tr('A card, used from its slot', 'Là thẻ, bấm từ ô thẻ để dùng') : id === 'bell' ? fillKeys(tr('Press {art} in the air (Y on a controller). Takes no slot', 'Đang ở trên không thì bấm {art} (tay cầm: Y). Không chiếm ô thẻ')) : id === 'breath' ? fillKeys(tr('Press {art} on the ground (Y on a controller). Takes no slot', 'Đứng dưới đất thì bấm {art} (tay cầm: Y). Không chiếm ô thẻ')) : tr('Always on, takes no slot', 'Luôn có tác dụng, không chiếm ô thẻ')}</p>
          </div>
        </div>
        <p className="mt-3">{tr(...getSkillEffect(id, Math.max(1, level)))}</p>
        {level === 0 ? (
          <p className="text-soft mt-2 text-sm">{tr(...WHERE_TAUGHT[id])}</p>
        ) : (
          <>
            <p className="mt-3 flex justify-between font-bold">
              <span>{tr('Level', 'Cấp')} {level}</span>
              <span className="text-soft tabular-nums">{level < MAX_WATER_LEVEL ? `${Math.floor(getPracticePart(save, id) * 100)}%` : tr('Highest level', 'Cấp tối đa')}</span>
            </p>
            <div className="hud-bar mt-1 h-3"><div className="h-full bg-[#4FA3A5]" style={{ width: `${getPracticePart(save, id) * 100}%` }} /></div>
            <p className="text-soft mt-1 text-sm">{id === 'swim' ? tr('Swim more to level up.', 'Bơi nhiều thì lên cấp.') : id === 'fly' ? tr('Fly more to level up.', 'Bay nhiều thì lên cấp.') : id === 'bell' ? tr('Strike more, and more monsters at once, to level up.', 'Dậm nhiều, trúng nhiều quái thì lên cấp.') : id === 'breath' ? tr('Sit when you are out of breath to level up.', 'Ngồi thở lúc mệt thì lên cấp.') : tr('Run on water more to level up.', 'Chạy trên nước nhiều thì lên cấp.')}</p>
            {level < MAX_WATER_LEVEL && <p className="mt-3 text-sm"><b>{tr('Next level', 'Cấp sau')}:</b> {tr(...getSkillEffect(id, level + 1))}</p>}
          </>
        )}
      </>
    );
  };

  return (
    <Panel
      title={tr('Skill cards', 'Thẻ kỹ năng')}
      lang={lang}
      purse={purse}
      tabs={[
        { id: 'deck', label: tr('My cards', 'Thẻ của tôi') },
        { id: 'skills', label: tr('All skills', 'Tất cả kỹ năng') },
      ]}
      tab={tab}
      onTab={(next) => {
        setTab(next);
        setOpen(false);
      }}
      notice={notice}
      counter
      onClose={onClose}
    >
      {tab === 'deck' && (
        <div className="panel-split">
          <div className="min-w-0">
            <Section
              title={tr('Attack order', 'Thứ tự ra đòn')}
              aside={
                <Chips
                  label={tr('Card set', 'Bộ thẻ')}
                  value={save.activePreset === 0 ? 'a' : 'b'}
                  options={[['a', tr('Set 1', 'Bộ 1')], ['b', tr('Set 2', 'Bộ 2')]]}
                  onChange={(id) => {
                    const i = id === 'a' ? 0 : 1;
                    sfx.pickup();
                    onUpdate({ ...save, activePreset: i });
                    setSlot(Math.max(0, save.presets[i].slice(0, unlocked).indexOf(null)));
                  }}
                />
              }
            >
              <div className="combo-row">{preset.map(comboCell)}</div>
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <Chips
                  label={tr('How cards play', 'Cách ra thẻ')}
                  value={save.controlMode}
                  options={MODES.map((mode) => [mode, modeText[mode][0]])}
                  onChange={(controlMode) => {
                    sfx.pickup();
                    onUpdate({ ...save, controlMode });
                  }}
                />
                <p className="text-soft text-sm">{modeText[save.controlMode][1]}</p>
              </div>
            </Section>

            <Section title={tr(`Your cards (${save.cards.length})`, `Thẻ đang có (${save.cards.length})`)}>
              <Chips
                label={tr('Kind of card', 'Loại thẻ')}
                value={filter}
                options={[
                  ['all', tr('All', 'Tất cả')],
                  ...KINDS.map((k): [Kind, string] => [k, kindName[k]]),
                  ...(fusable.size > 0 ? [['fuse', tr('Can fuse', 'Ghép được')] as ['fuse', string]] : []),
                ]}
                onChange={setShow}
              />
              <div className="skill-grid mt-3">{cards.map(cardTile)}</div>
              {cards.length === 0 && <p className="text-soft">{tr('No cards of this kind yet.', 'Chưa có thẻ loại này.')}</p>}
            </Section>
          </div>
          {card && (
            <Detail open={open} lang={lang} onClose={() => setOpen(false)}>
              {renderCard(card)}
            </Detail>
          )}
        </div>
      )}

      {tab === 'skills' && (
        <div className="panel-split">
          <div className="min-w-0">
            <Section title={tr('Learned from a teacher', 'Học từ sư phụ')}>
              <div className="skill-grid">
                {WATER_SKILLS.map((id) => {
                  const level = getWaterLevel(save, id);
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`skill-card ${level ? '' : 'skill-card-off'}`}
                      aria-pressed={skillId === id}
                      onClick={() => {
                        setSkillId(id);
                        setOpen(true);
                      }}
                    >
                      <span className="skill-card-art"><WaterGlyph skill={id} /></span>
                      <b>{tr(...SKILL_NAMES[id])}</b>
                      <span className="text-soft text-[13px]">{level ? tr(`Level ${level}`, `Cấp ${level}`) : tr('Not learned', 'Chưa học')}</span>
                    </button>
                  );
                })}
              </div>
            </Section>
            {KINDS.map((k) => (
              <Section key={k} title={kindName[k]}>
                <div className="skill-grid">
                  {ACTIONS.filter((id) => kindOf(id) === k).map((id) => {
                    const count = save.cards.filter((c) => c.actionId === id).length;
                    return (
                      <button
                        key={id}
                        type="button"
                        className={`skill-card ${count ? '' : 'skill-card-off'}`}
                        aria-pressed={skillId === id}
                        aria-label={loc(CARD_ACTIONS[id].name)}
                        onClick={() => {
                          setSkillId(id);
                          setOpen(true);
                        }}
                      >
                        <span className="skill-card-art"><CardSkillGlyph actionId={id} /></span>
                        <b>{loc(CARD_ACTIONS[id].name)}</b>
                        <span className="text-soft text-[13px]">{count ? tr(`You own ${count}`, `Có ${count} thẻ`) : tr('Not owned', 'Chưa có')}</span>
                      </button>
                    );
                  })}
                </div>
              </Section>
            ))}
          </div>
          <Detail open={open} lang={lang} onClose={() => setOpen(false)}>
            {isTaught(skillId) ? renderWaterSkill(skillId) : renderSkill(skillId)}
          </Detail>
        </div>
      )}
    </Panel>
  );
}
