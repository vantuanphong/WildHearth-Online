import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Lock, LockOpen } from 'lucide-react';
import { sfx } from '../game/audio';
import { localize } from '../game/content';
import {
  AFFIX_META, CARD_ACTIONS, ELEMENT_META, ELEMENT_REACTIONS, MAX_CARD_LEVEL, PASSIVE_SKILLS, TIER_META,
  findMergeCandidates, generateCard, getCardMilestoneBonus, getCardPowerMultiplier, getCardRerollCost, getCardSlotCooldown,
  getCardUpgradeCost, getNextTier, getUnlockedSlots, isPassiveCardAction, rollAffix,
} from '../game/data';
import { t } from '../game/i18n';
import { CardActionId, CardElement, CardTier, ComboCard, ControlMode, PassiveSkillId, PlayerSave } from '../game/types';
import { CardSkillGlyph } from './CardArt';
import { Panel, Price, Section, useNotice } from './Panel';

interface ComboDeckModalProps {
  save: PlayerSave;
  onUpdate: (next: PlayerSave) => void;
  onClose: () => void;
}

type Presets = PlayerSave['presets'];

const TIER_ORDER: Record<CardTier, number> = { legend: 4, epic: 3, rare: 2, common: 1 };
const ACTIONS = Object.keys(CARD_ACTIONS) as CardActionId[];
const ELEMENTS = Object.keys(ELEMENT_META) as CardElement[];
const MODES: ControlMode[] = ['auto_combo', 'manual', 'rhythm'];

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
  const [slot, setSlot] = useState(0);
  const [cardUid, setCardUid] = useState(preset[0] ?? save.cards[0]?.uid ?? '');
  const [element, setElement] = useState<'all' | CardElement>('all');
  const [skillId, setSkillId] = useState<CardActionId>('sweep');
  const [salvageUid, setSalvageUid] = useState<string | null>(null);

  const purse = { gold: save.gold, dust: save.dust };
  const card = save.cards.find((c) => c.uid === cardUid) ?? null;
  const cards = useMemo(
    () => save.cards.filter((c) => element === 'all' || CARD_ACTIONS[c.actionId].element === element).sort(byStrength),
    [save.cards, element]
  );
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
    setSlot(target);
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

  const cardButton = (c: ComboCard, selected: boolean, onClick: () => void, badge?: string) => (
    <button
      type="button"
      draggable
      onDragStart={(e) => e.dataTransfer.setData('text/plain', c.uid)}
      onClick={onClick}
      aria-pressed={selected}
      title={`${loc(CARD_ACTIONS[c.actionId].name)}, ${loc(TIER_META[c.tier].name)} +${c.level}`}
      aria-label={`${loc(CARD_ACTIONS[c.actionId].name)}, ${loc(TIER_META[c.tier].name)} +${c.level}`}
      className={`hud-slot ${selected ? 'hud-slot-next' : ''}`}
    >
      <CardSkillGlyph actionId={c.actionId} className="hud-glyph" color={CARD_ACTIONS[c.actionId].accent} />
      <span className="absolute inset-x-1 bottom-0.5 h-1" style={{ background: TIER_META[c.tier].border }} />
      {badge && <span className="hud-key">{badge}</span>}
      {c.level > 1 && <span className="hud-count bottom-2">+{c.level}</span>}
    </button>
  );

  const renderCard = (c: ComboCard) => {
    const meta = CARD_ACTIONS[c.actionId];
    const inSlot = slotOf(c.uid);
    const upgradeCost = getCardUpgradeCost(c);
    const rerollCost = getCardRerollCost(c);
    const nextTier = getNextTier(c.tier);
    const copies = findMergeCandidates(save.cards, c).length;
    const milestone = getCardMilestoneBonus(c);
    const usable = slot < unlocked;
    return (
      <>
        <div className="flex items-start gap-3">
          <span className="panel-icon h-16 w-16">
            <CardSkillGlyph actionId={c.actionId} className="h-11 w-11" color={meta.accent} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-2xl leading-none">
              {loc(meta.name)} +{c.level}
            </h3>
            <p className="mt-1 text-sm font-bold" style={{ color: ELEMENT_META[meta.element].text }}>
              {loc(TIER_META[c.tier].name)}, {tr('element', 'hệ')} {loc(ELEMENT_META[meta.element].name).toLowerCase()}
            </p>
            <p className="text-soft text-sm">{cooldownText(c.actionId)}</p>
          </div>
          <button
            type="button"
            className="btn btn-square"
            aria-pressed={!!c.locked}
            title={c.locked ? tr('Protected. Tap to unlock.', 'Đang khóa. Bấm để mở.') : tr('Protect this card', 'Khóa thẻ này')}
            aria-label={c.locked ? tr('Unlock card', 'Mở khóa thẻ') : tr('Lock card', 'Khóa thẻ')}
            onClick={() => replaceCard({ ...c, locked: !c.locked })}
          >
            {c.locked ? <Lock className="h-4 w-4" /> : <LockOpen className="h-4 w-4" />}
          </button>
        </div>

        <p className="mt-3">{effectText(c.actionId)}</p>
        <p className="text-soft text-sm">
          {tr('Card power', 'Sức mạnh thẻ')} {Math.round(getCardPowerMultiplier(c) * 100)}%
          {milestone.critBonus > 0 && `, +${milestone.critBonus}% ${tr('crit', 'chí mạng')}`}
        </p>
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
              <button type="button" className="btn flex-1" onClick={() => writePreset((slots) => (slots[inSlot] = null))}>
                {tr(`Take out of slot ${inSlot + 1}`, `Gỡ khỏi ô ${inSlot + 1}`)}
              </button>
              <button type="button" className="btn btn-square" disabled={inSlot >= unlocked - 1} onClick={() => move(inSlot, 1)} aria-label={tr('Move later', 'Dời ra sau')}>
                <ArrowRight className="h-4 w-4" />
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-main flex-1" disabled={!usable} onClick={() => equip(c.uid, slot)}>
              {tr(`Put in slot ${slot + 1}`, `Đặt vào ô ${slot + 1}`)}
            </button>
          )}
        </div>

        <ul className="mt-4">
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
        </ul>

        {!c.locked && save.cards.length > 2 && (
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
        <div className="flex items-start gap-3">
          <span className="panel-icon h-16 w-16">
            <CardSkillGlyph actionId={id} className="h-11 w-11" color={meta.accent} />
          </span>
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
                setElement('all');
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
      onTab={setTab}
      notice={notice}
      onClose={onClose}
    >
      {tab === 'deck' && (
        <div className="grid gap-x-8 gap-y-6 md:grid-cols-[1fr_320px]">
          <div className="min-w-0">
            <Section
              title={tr('In use', 'Đang dùng')}
              aside={
                <span className="flex gap-1">
                  {([0, 1] as const).map((i) => (
                    <button
                      key={i}
                      type="button"
                      className="btn btn-choice"
                      aria-pressed={save.activePreset === i}
                      onClick={() => {
                        sfx.pickup();
                        onUpdate({ ...save, activePreset: i });
                        setSlot(0);
                      }}
                    >
                      {tr(`Set ${i + 1}`, `Bộ ${i + 1}`)}
                    </button>
                  ))}
                </span>
              }
            >
              <div className="flex flex-wrap gap-1.5">
                {preset.map((uid, i) => {
                  const c = uid ? save.cards.find((x) => x.uid === uid) : undefined;
                  const locked = i >= unlocked;
                  return (
                    <span
                      key={i}
                      onDragOver={(e) => {
                        if (!locked) e.preventDefault();
                      }}
                      onDrop={(e) => {
                        const dropped = e.dataTransfer.getData('text/plain');
                        if (!locked && save.cards.some((x) => x.uid === dropped)) equip(dropped, i);
                      }}
                    >
                      {c && !locked ? (
                        cardButton(c, slot === i, () => {
                          setSlot(i);
                          setCardUid(c.uid);
                        }, String(i + 1))
                      ) : (
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => setSlot(i)}
                          title={locked ? tr(`Opens at level ${i - 1}`, `Mở ở cấp ${i - 1}`) : tr('Empty slot', 'Ô trống')}
                          aria-label={locked ? tr(`Opens at level ${i - 1}`, `Mở ở cấp ${i - 1}`) : `${tr('Empty slot', 'Ô trống')} ${i + 1}`}
                          className={`hud-slot hud-slot-empty ${slot === i ? 'hud-slot-aim' : ''}`}
                        >
                          {locked ? <span className="text-[11px] font-bold text-[#E8CF9E]">Lv.{i - 1}</span> : <span className="hud-key">{i + 1}</span>}
                        </button>
                      )}
                    </span>
                  );
                })}
              </div>
              <div className="mt-4 flex flex-wrap gap-1">
                {MODES.map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    className="btn btn-choice"
                    aria-pressed={save.controlMode === mode}
                    onClick={() => {
                      sfx.pickup();
                      onUpdate({ ...save, controlMode: mode });
                    }}
                  >
                    {modeText[mode][0]}
                  </button>
                ))}
              </div>
              <p className="text-soft mt-1.5 text-sm">{modeText[save.controlMode][1]}</p>
            </Section>

            <Section
              title={tr('In your bag', 'Trong túi')}
              aside={
                <select
                  value={element}
                  onChange={(e) => setElement(e.target.value as typeof element)}
                  aria-label={tr('Element', 'Hệ')}
                  className="panel-input text-sm font-bold"
                >
                  <option value="all">{tr('Every element', 'Mọi hệ')}</option>
                  {ELEMENTS.map((el) => (
                    <option key={el} value={el}>
                      {loc(ELEMENT_META[el].name)}
                    </option>
                  ))}
                </select>
              }
            >
              <div className="flex flex-wrap gap-1.5">
                {cards.map((c) => (
                  <span key={c.uid}>
                    {cardButton(c, c.uid === cardUid, () => setCardUid(c.uid), slotOf(c.uid) >= 0 ? String(slotOf(c.uid) + 1) : undefined)}
                  </span>
                ))}
              </div>
              {cards.length === 0 && <p className="text-soft">{tr('No cards of this element.', 'Không có thẻ hệ này.')}</p>}
            </Section>
          </div>
          <div className="min-w-0">{card && renderCard(card)}</div>
        </div>
      )}

      {tab === 'skills' && (
        <div className="grid gap-x-8 gap-y-6 md:grid-cols-[1fr_320px]">
          <div className="grid content-start gap-x-2 sm:grid-cols-2">
            {ACTIONS.map((id) => {
              const owned = save.cards.some((c) => c.actionId === id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSkillId(id)}
                  aria-pressed={skillId === id}
                  className="panel-pick"
                >
                  <CardSkillGlyph actionId={id} className={`h-7 w-7 shrink-0 ${owned ? '' : 'opacity-40 grayscale'}`} color={CARD_ACTIONS[id].accent} />
                  <span className={owned ? 'font-bold' : 'text-soft'}>{loc(CARD_ACTIONS[id].name)}</span>
                </button>
              );
            })}
          </div>
          <div className="min-w-0">{renderSkill(skillId)}</div>
        </div>
      )}
    </Panel>
  );
}
