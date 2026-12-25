import { ReactNode, useEffect, useState, useSyncExternalStore } from 'react';
import { localize } from '../game/content';
import { CARD_ACTIONS, PASSIVE_SKILLS, TIER_META, isPassiveCardAction, isStrikeCard } from '../game/data';
import { formatHour, getHour } from '../game/clock';
import { getQuestTitle, getWeatherLabel, getZoneLabel, t } from '../game/i18n';
import { Action, CARD_KEYS, getCodeLabel } from '../game/keys';
import { useSettings } from '../game/settings';
import { getMinimapRect, isTouchLayout, subscribeLayout } from '../game/layout';
import { BELL_REST } from '../game/bell';
import { BAITS } from '../game/fish';
import { WEAPONS as HELD } from '../game/weapons';
import { SKILL_NAMES } from '../game/lessons';
import { getThingName } from '../game/things';
import { ROPES } from '../game/ropes';
import { getTutorialText } from '../game/tutorial';
import { ComboCard, LiveHudSnapshot, PlayerSave, WeaponType } from '../game/types';
import { CardSkillGlyph, PixelItemIcon, WaterGlyph, WeaponGlyph } from './CardArt';
import { HeroPortrait } from './HeroPortrait';
import { GainList } from './GainList';
import { HudIcon } from './HudIcons';
import { PixelPortrait } from './PixelPortrait';

export type HudModal = 'bag' | 'deck' | 'pets' | 'profile' | 'settings' | 'book' | 'quests' | 'map';

interface HudOverlayProps {
  hud: LiveHudSnapshot;
  save: PlayerSave;
  /** A screen is open on top, so nothing in here may be used. */
  covered: boolean;
  onOpenModal: (modal: HudModal) => void;
  onSetWeapon: (w: WeaponType) => void;
  onAttackHeld: (held: boolean) => void;
  onManualCard: (slot: number) => void;
  onDash: () => void;
  onJump: () => void;
  onArt: () => void;
  onBlockStart: () => void;
  onBlockEnd: () => void;
  onTame: () => void;
  onSwitchHeld: () => void;
  onRide: () => void;
  onUsePotion: () => void;
  onInteract: () => void;
  onStopPlacing: () => void;
  onClaimQuest: (questId: string) => void;
  onSkipTutorial: () => void;
  onJoystick: (x: number, y: number) => void;
}

const WEAPONS: WeaponType[] = ['sword', 'bow', 'staff'];

const percent = (value: number, max: number) => Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));

function Slot({
  label,
  hotkey,
  count,
  cooldown,
  cooldownMax,
  className = '',
  onClick,
  onHoldStart,
  onHoldEnd,
  children,
}: {
  label: string;
  hotkey?: string;
  count?: number;
  cooldown?: number;
  cooldownMax?: number;
  className?: string;
  onClick?: () => void;
  onHoldStart?: () => void;
  onHoldEnd?: () => void;
  children: ReactNode;
}) {
  const waiting = cooldown !== undefined && cooldown > 0.05;
  return (
    <button
      type="button"
      aria-label={label}
      title={hotkey ? `${label} (${hotkey})` : label}
      onClick={onClick}
      onPointerDown={
        onHoldStart &&
        ((e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          onHoldStart();
        })
      }
      onPointerUp={onHoldEnd}
      onPointerCancel={onHoldEnd}
      className={`hud-slot ${hotkey ? 'hud-slot-keyed' : ''} ${className}`}
    >
      {children}
      {hotkey && <span className={`hud-key ${hotkey.length > 2 ? 'hud-key-long' : ''}`}>{hotkey}</span>}
      {count !== undefined && <span className="hud-count">{count}</span>}
      {waiting && (
        <>
          <span className="hud-cooldown" style={{ height: `${percent(cooldown, cooldownMax ?? cooldown)}%` }} />
          <span className="hud-outline hud-wait">
            {cooldown >= 1 ? Math.ceil(cooldown) : cooldown.toFixed(1)}
          </span>
        </>
      )}
    </button>
  );
}

function Joystick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const reach = 40;

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    let x = (e.clientX - rect.left - rect.width / 2) / reach;
    let y = (e.clientY - rect.top - rect.height / 2) / reach;
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    setKnob({ x, y });
    onMove(x, y);
  };
  const release = () => {
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div
      data-testid="joystick"
      className="hud-joystick pointer-events-auto absolute bottom-4 left-4"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div className="hud-joystick-knob" style={{ transform: `translate(${knob.x * reach}px, ${knob.y * reach}px)` }} />
    </div>
  );
}

export function HudOverlay({
  hud,
  save,
  covered,
  onOpenModal,
  onSetWeapon,
  onAttackHeld,
  onManualCard,
  onDash,
  onJump,
  onArt,
  onBlockStart,
  onBlockEnd,
  onTame,
  onSwitchHeld,
  onRide,
  onUsePotion,
  onInteract,
  onStopPlacing,
  onClaimQuest,
  onSkipTutorial,
  onJoystick,
}: HudOverlayProps) {
  const lang = hud.language;
  const { keys } = useSettings();
  const touch = useSyncExternalStore(subscribeLayout, isTouchLayout);
  const key = (id: Action) => (touch ? undefined : getCodeLabel(keys[id]));
  const minimap = getMinimapRect(0, touch);

  const hpPct = percent(hud.hp, hud.maxHp);
  const lowHp = hud.hp > 0 && hpPct <= 25;

  // The lost chunk of HP lingers for a moment before draining
  const [hpTrail, setHpTrail] = useState(hpPct);
  useEffect(() => {
    const timer = window.setTimeout(() => setHpTrail(hpPct), hpPct < hpTrail ? 180 : 0);
    return () => window.clearTimeout(timer);
  }, [hpPct, hpTrail]);

  const preset = save.presets[save.activePreset];
  // One free slot is enough to show there is room for more
  const lastUsed = preset.reduce((last, uid, i) => (uid ? i : last), -1);
  const slots = Array.from({ length: Math.min(hud.comboSlotCount, lastUsed + 2) }, (_, slot) => {
    const uid = preset[slot];
    const card: ComboCard | null = (uid && save.cards.find((c) => c.uid === uid)) || null;
    return { slot, card };
  });
  const attackSlots = slots.filter(({ card }) => card && isStrikeCard(card.actionId));
  const nextSlot =
    hud.controlMode !== 'manual' && attackSlots.length > 0
      ? attackSlots[hud.comboCursor % attackSlots.length].slot
      : -1;

  const openQuests = hud.dailyQuests.filter((q) => !q.claimed);
  const aura = PASSIVE_SKILLS.find((p) => p.id === hud.activeAura);
  const inWilds = hud.zone === 'forest' || hud.zone === 'cavern' || hud.zone === 'frost_cavern';

  const skillSlots = slots.map(({ slot, card }) => {
    const hotkey = key(CARD_KEYS[slot]);
    if (!card) {
      return (
        <Slot
          key={slot}
          label={t(lang, 'Empty slot', 'Ô trống')}
          hotkey={hotkey}
          className="hud-slot-empty"
          onClick={() => onOpenModal('deck')}
        >
          {null}
        </Slot>
      );
    }
    const action = CARD_ACTIONS[card.actionId];
    const passive = isPassiveCardAction(card.actionId);
    const justFired = hud.lastCardSlot === slot && hud.slotCooldowns[slot] > hud.slotMaxCooldowns[slot] - 0.25;
    return (
      <Slot
        key={slot}
        label={localize(action.weaponNames[hud.weapon], lang)}
        hotkey={passive ? undefined : hotkey}
        cooldown={passive ? undefined : hud.slotCooldowns[slot]}
        cooldownMax={hud.slotMaxCooldowns[slot]}
        className={`${passive ? 'hud-slot-passive' : ''} ${slot === nextSlot ? 'hud-slot-next' : ''} ${
          justFired && !passive ? 'rpg-pop' : ''
        }`}
        onClick={() => onManualCard(slot)}
      >
        <span className="absolute inset-x-1 bottom-0.5 h-[3px]" style={{ background: TIER_META[card.tier].border }} />
        <CardSkillGlyph actionId={card.actionId} className="skill-art" />
      </Slot>
    );
  });

  const weaponSlot = (
    <Slot
      label={t(lang, ...HELD[hud.heldWeapon].name)}
      hotkey={key('weapon')}
      onClick={() => onSetWeapon(WEAPONS[(WEAPONS.indexOf(hud.weapon) + 1) % WEAPONS.length])}
    >
      <WeaponGlyph weapon={hud.heldWeapon} className="hud-glyph" />
    </Slot>
  );
  const blockSlot = (
    <Slot
      label={t(lang, 'Block', 'Đỡ')}
      hotkey={key('block')}
      className={hud.blocking ? 'hud-slot-next' : ''}
      onHoldStart={onBlockStart}
      onHoldEnd={onBlockEnd}
    >
      <HudIcon name="shield" className="hud-glyph" />
    </Slot>
  );
  const dashSlot = (
    <Slot
      label={t(lang, 'Dash', 'Lướt')}
      hotkey={key('dash')}
      cooldown={hud.dashCooldownSec}
      cooldownMax={0.85}
      onClick={onDash}
    >
      <HudIcon name="boot" className="hud-glyph" />
    </Slot>
  );
  const jumpSlot = (
    <Slot label={t(lang, 'Jump', 'Nhảy')} hotkey={key('jump')} onClick={onJump}>
      <HudIcon name="jump" className="hud-glyph" />
    </Slot>
  );
  const artSlot = hud.art && (
    <Slot
      label={hud.art.sitting ? t(lang, 'Stand up', 'Đứng dậy') : hud.art.skill === 'bell' && !hud.art.ready ? t(lang, 'Falling Bell, jump first', 'Chuông Rơi, nhảy lên đã') : t(lang, ...SKILL_NAMES[hud.art.skill])}
      hotkey={key('art')}
      cooldown={hud.art.rest}
      cooldownMax={BELL_REST}
      className={`hud-slot-art ${hud.art.sitting ? 'hud-slot-next' : ''} ${hud.art.ready ? '' : 'hud-slot-off'}`}
      onClick={onArt}
    >
      <WaterGlyph skill={hud.art.skill} className="skill-art" />
    </Slot>
  );
  const potionSlot = (
    <Slot
      label={t(lang, 'Drink potion', 'Uống bình máu')}
      hotkey={key('potion')}
      count={hud.potions}
      className={lowHp && hud.potions > 0 ? 'hud-slot-next' : ''}
      onClick={onUsePotion}
    >
      <PixelItemIcon kind="potion" className="hud-glyph" />
    </Slot>
  );

  const prompt =
    hud.fishingState === 'bite' ? (
      <button type="button" onClick={onInteract} className="hud-frame pointer-events-auto block w-64 px-3 py-2 text-left">
        <span className="mb-1.5 flex items-center gap-2 text-sm font-bold">
          {!touch && <kbd className="hud-kbd">{key('use')}</kbd>}
          {hud.fishingPulls > 1
            ? t(lang, `Pull in the green, ${hud.fishingPulls} more times`, `Kéo ở vùng xanh, còn ${hud.fishingPulls} lần`)
            : t(lang, 'Pull when the line is in the green', 'Kéo khi vạch vào vùng xanh')}
        </span>
        <span className="hud-bar relative block h-4">
          <span
            className="absolute inset-y-0 bg-[#6FA85A]"
            style={{
              left: `${Math.max(0, hud.fishingReelTarget - hud.fishingReelWidth / 2) * 100}%`,
              width: `${hud.fishingReelWidth * 100}%`,
            }}
          />
          <span className="absolute inset-y-0 w-1 bg-white" style={{ left: `${hud.fishingReelCursor * 100}%` }} />
        </span>
        <span className="mt-1 block text-[13px]">
          {hud.fishingSlips > 0
            ? t(lang, `The line can stand ${hud.fishingSlips} slips`, `Còn được trượt ${hud.fishingSlips} lần`)
            : t(lang, 'One more slip and it is gone', 'Trượt nữa là đứt dây')}
        </span>
      </button>
    ) : hud.tame ? (
      <span className="flex gap-2">
        {!hud.tame.tied ? (
          <>
          <button type="button" onClick={onTame} className="hud-frame pointer-events-auto flex min-h-9 items-center gap-2 px-3 text-sm font-bold pointer-coarse:min-h-11">
            {!touch && <kbd className="hud-kbd">{key('tie')}</kbd>}
            {t(lang, `Tie up ${hud.tame.name}`, `Trói ${hud.tame.name}`)}
            <PixelItemIcon kind={ROPES[hud.orbKind].icon} className="h-6 w-6" />({hud.heartOrbs})
          </button>
          {hud.tame.ropes > 1 && (
            <button type="button" onClick={onSwitchHeld} className="hud-frame pointer-events-auto flex min-h-9 items-center gap-2 px-3 text-sm font-bold pointer-coarse:min-h-11">
              {!touch && <kbd className="hud-kbd">{key('other')}</kbd>}
              {t(lang, 'Other rope', 'Đổi dây')}
            </button>
          )}
          </>
        ) : hud.tame.opening ? (
          <span className="hud-frame flex min-h-9 items-center px-3 text-sm font-bold">{t(lang, 'Taking the rope off…', 'Đang cởi dây…')}</span>
        ) : (
          <>
            <button type="button" onClick={onTame} className="hud-frame pointer-events-auto flex min-h-9 items-center gap-2 px-3 text-sm font-bold pointer-coarse:min-h-11">
              {!touch && <kbd className="hud-kbd">{key('tie')}</kbd>}
              {hud.tame.food ? (
                <>
                  <PixelItemIcon kind={hud.tame.food.id} className="h-6 w-6" />
                  {t(lang, 'Feed', 'Cho ăn')} {getThingName(hud.tame.food.id, lang)} ({hud.tame.food.count}){hud.tame.food.liked && <span className="text-[#FF9EC6]">♥</span>}
                </>
              ) : t(lang, 'Nothing to feed it', 'Hết đồ ăn')}
            </button>
            {hud.tame.choices > 1 && (
              <button type="button" onClick={onSwitchHeld} className="hud-frame pointer-events-auto flex min-h-9 items-center gap-2 px-3 text-sm font-bold pointer-coarse:min-h-11">
                {!touch && <kbd className="hud-kbd">{key('other')}</kbd>}
                {t(lang, 'Other food', 'Đổi món')}
              </button>
            )}
          </>
        )}
      </span>
    ) : hud.interactHint ? (
      <span className="flex gap-2">
      <button
        type="button"
        onClick={onInteract}
        className="hud-prompt hud-frame pointer-events-auto flex min-h-9 items-center gap-2 px-3 text-sm font-bold pointer-coarse:min-h-11"
      >
        {!touch && <kbd className="hud-kbd">{key('use')}</kbd>}
        {hud.interactHint}
      </button>
      {hud.placing && (
        <button type="button" onClick={onStopPlacing} className="hud-frame pointer-events-auto flex min-h-9 items-center gap-2 px-3 text-sm font-bold pointer-coarse:min-h-11">
          {!touch && <kbd className="hud-kbd">Esc</kbd>}
          {t(lang, 'Done', 'Xong')}
        </button>
      )}
      {hud.fishingBait && (
        <button
          type="button"
          onClick={onSwitchHeld}
          className="hud-frame pointer-events-auto flex min-h-9 items-center gap-2 px-3 text-sm font-bold pointer-coarse:min-h-11"
        >
          {!touch && <kbd className="hud-kbd">{key('other')}</kbd>}
          {hud.fishingBait.id
            ? `${t(lang, 'Bait', 'Mồi')}: ${t(lang, ...BAITS[hud.fishingBait.id].name)} (${hud.fishingBait.count})`
            : t(lang, 'No bait', 'Không mồi')}
        </button>
      )}
      {hud.giftTo && (
        <button
          type="button"
          onClick={onTame}
          className="hud-frame pointer-events-auto flex min-h-9 items-center gap-2 px-3 text-sm font-bold pointer-coarse:min-h-11"
        >
          {!touch && <kbd className="hud-kbd">{key('tie')}</kbd>}
          {t(lang, 'Give a gift', 'Tặng quà')}
        </button>
      )}
      </span>
    ) : null;

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-20 text-[#FFF1D0] select-none ${touch ? 'hud-touch' : ''} ${hud.quiet ? 'hud-quiet' : ''}`}
      inert={covered}
      onContextMenu={(e) => e.preventDefault()}
    >
      {lowHp && <div className="hud-hurt rpg-low-hp-pulse" aria-hidden="true" />}
      {hud.hurtFlash > 0.02 && (
        <div className="hud-hurt" style={{ opacity: Math.min(0.85, hud.hurtFlash * 0.8) }} aria-hidden="true" />
      )}

      {/* Hero */}
      <div className={`absolute ${touch ? 'top-1.5 left-1.5' : 'top-3 left-3'}`}>
        <div className={`hud-frame flex w-max gap-2 p-2 ${hud.hurtFlash > 0.7 ? 'rpg-hurt-shake' : ''}`}>
          <button
            type="button"
            onClick={() => onOpenModal('profile')}
            title={t(lang, 'Hero', 'Nhân vật')}
            aria-label={t(lang, 'Hero', 'Nhân vật')}
            className={`pointer-events-auto hud-slot hud-portrait ${touch ? 'h-11 w-11' : 'h-14 w-14'}`}
          >
            <HeroPortrait look={hud.look} worn={hud.worn} />
            {hud.freePoints > 0 && (
              <span
                className="absolute -right-2 -bottom-2 border-2 border-[#2A170C] bg-[#E89A3C] px-1 text-xs leading-4 font-bold text-[#2A170C]"
                title={t(lang, 'Stat points to spend', 'Điểm chưa cộng')}
              >
                +{hud.freePoints}
              </span>
            )}
          </button>
          <div className={touch ? 'w-[112px]' : 'w-[184px]'}>
            <div className="flex items-baseline justify-between gap-2 text-sm leading-tight font-bold">
              <span className="truncate">{hud.heroName}</span>
              <span className="shrink-0 text-xs tabular-nums">Lv.{hud.level}</span>
            </div>
            <div className={`hud-bar relative mt-1 ${touch ? 'h-3.5' : 'h-[18px]'}`} title={t(lang, 'Health', 'Máu')}>
              <div className="absolute inset-y-0 left-0 bg-[#F2D9A6]" style={{ width: `${hpTrail}%` }} />
              <div className="absolute inset-y-0 left-0 bg-[#C9412F]" style={{ width: `${hpPct}%` }} />
              <span className="hud-outline absolute inset-0 flex items-center justify-center text-xs leading-none font-bold tabular-nums">
                {hud.hp}/{hud.maxHp}
              </span>
            </div>
            <div className="hud-bar mt-0.5 h-2" title={`${t(lang, 'Stamina', 'Thể lực')} ${hud.stamina}/${hud.maxStamina}`}>
              <div className="h-full bg-[#4FA3A5]" style={{ width: `${percent(hud.stamina, hud.maxStamina)}%` }} />
            </div>
            <div className="mt-0.5 h-[3px] bg-[#2A170C]" title={`${t(lang, 'Experience', 'Kinh nghiệm')} ${hud.xp}/${hud.xpNext}`}>
              <div className="h-full bg-[#E5B44C]" style={{ width: `${percent(hud.xp, hud.xpNext)}%` }} />
            </div>
          </div>
        </div>

        <div className="hud-outline mt-1.5 flex items-center gap-3 pl-1 text-sm font-bold tabular-nums">
          <span className="flex items-center gap-1" title={t(lang, 'Gold', 'Vàng')}>
            <PixelItemIcon kind="gold" className="h-4 w-4" />
            {hud.gold}
          </span>
          <span className="flex items-center gap-1" title={t(lang, 'Upgrade dust', 'Bụi nâng cấp')}>
            <PixelItemIcon kind="dust" className="h-4 w-4" />
            {hud.dust}
          </span>
          {aura && (
            <span title={localize(aura.name, lang)}>
              <CardSkillGlyph actionId={aura.id} className="h-5 w-5" />
            </span>
          )}
          {hud.activeMealBuff && (
            <span className="text-[#FFE082]">
              {t(lang, 'Meal', 'Món ăn')} {Math.ceil(hud.activeMealBuff.remainingSec)}s
            </span>
          )}
        </div>

        {hud.tutorial && (
          <div className="hud-tasks">
            <p key={hud.tutorial} className={`hud-outline rpg-pop leading-snug font-bold text-[#FFE082] ${touch ? 'text-[13px]' : 'text-[15px]'}`}>
              {getTutorialText(hud.tutorial, touch, lang)}
            </p>
            <button
              type="button"
              onClick={onSkipTutorial}
              className={`hud-outline pointer-events-auto text-[13px] font-semibold underline underline-offset-2 hover:text-white ${touch ? 'min-h-11 pr-4' : 'mt-1'}`}
            >
              {t(lang, 'Skip the guide', 'Bỏ qua hướng dẫn')}
            </button>
          </div>
        )}
        {!hud.tutorial && hud.quests.length + openQuests.length > 0 && (
          <ul className="hud-tasks tabular-nums">
            {hud.quests.map((q) => (
              <li key={q.id} className={`text-[#FFE082] ${q.followed ? 'hud-followed' : ''}`}>
                {touch ? q.line : <button type="button" className="pointer-events-auto text-left hover:text-white" onClick={() => onOpenModal('book')}>{q.line}</button>}
              </li>
            ))}
            {openQuests.map((q) => {
              const done = q.progress >= q.target;
              const title = getQuestTitle(q.kind, lang);
              const text = done
                ? `${t(lang, 'Claim', 'Nhận thưởng')}: ${title}`
                : `${title} ${q.progress}/${q.target}`;
              return (
                <li key={q.id}>
                  {touch && !done ? (
                    text
                  ) : (
                    <button
                      type="button"
                      onClick={() => (done ? onClaimQuest(q.id) : onOpenModal('book'))}
                      className={`pointer-events-auto text-left hover:text-white ${touch ? 'min-h-11' : ''} ${
                        done ? 'text-[#FFE082] underline underline-offset-2' : ''
                      }`}
                    >
                      {text}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <GainList gains={hud.gains} touch={touch} />
      </div>

      {/* Map, day and menus */}
      <button
        type="button"
        onClick={() => onOpenModal('map')}
        aria-label={t(lang, 'Open map', 'Mở bản đồ')}
        title={`${t(lang, 'Map', 'Bản đồ')}${touch ? '' : ` (${key('map')})`}`}
        className={`map-frame pointer-events-auto absolute cursor-pointer ${hud.indoors ? 'hidden' : ''}`}
        style={{ top: minimap.y - 10, right: minimap.y - 10, width: minimap.w + 20, height: minimap.h + 20 }}
      />
      <div className="absolute flex flex-col items-end" style={{ top: hud.indoors ? 10 : minimap.y + minimap.h + 14, right: minimap.y - 8 }}>
        <p className="hud-outline text-[13px] font-semibold">
          {t(lang, 'Day', 'Ngày')} {hud.dayCount}, <span className="tabular-nums">{formatHour(getHour(hud.timeOfDay))}</span>, {getWeatherLabel(hud.weather, lang).toLowerCase()}
        </p>
        <div className={`pointer-events-auto mt-1.5 flex flex-wrap justify-end gap-1 ${touch ? 'w-[156px]' : ''}`}>
          <Slot label={t(lang, 'Bag', 'Túi đồ')} hotkey={key('bag')} onClick={() => onOpenModal('bag')}>
            <HudIcon name="bag" className="hud-glyph" />
          </Slot>
          <Slot label={t(lang, 'Combo cards', 'Thẻ combo')} hotkey={key('deck')} onClick={() => onOpenModal('deck')}>
            <PixelItemIcon kind="card_pack" className="hud-glyph" />
          </Slot>
          <Slot label={t(lang, 'Pets', 'Thú cưng')} hotkey={key('pets')} onClick={() => onOpenModal('pets')}>
            <PixelPortrait species={hud.activePet?.species ?? 'slime'} variant={hud.activePet?.variant} stage={hud.activePet?.evolutionStage} rarity={hud.activePet?.rarity} size={30} />
          </Slot>
          {hud.ride && (
            <Slot label={hud.ride === 'up' ? t(lang, 'Ride', 'Cưỡi') : t(lang, 'Get off', 'Xuống')} hotkey={key('ride')} onClick={onRide}>
              <PixelItemIcon kind="saddle" className="hud-glyph" />
            </Slot>
          )}
          <Slot label={t(lang, 'Notebook', 'Sổ tay')} hotkey={key('book')} onClick={() => onOpenModal('book')}>
            <HudIcon name="book" className="hud-glyph" />
          </Slot>
          <Slot label={t(lang, 'Settings', 'Cài đặt')} onClick={() => onOpenModal('settings')}>
            <HudIcon name="gear" className="hud-glyph" />
          </Slot>
        </div>
      </div>

      {/* Boss, zone name and messages */}
      <div
        className={`absolute left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 ${touch ? 'top-52 sm:top-2' : 'top-3'}`}
      >
        {inWilds && hud.bossAlive && (
          <div className="w-60 text-center">
            <p className="hud-outline text-sm font-bold">{localize(hud.bossName ?? '', lang)}</p>
            <div className="hud-bar mt-0.5 h-3">
              <div
                className={`h-full ${hud.bossPhase2 ? 'bg-[#E0662B]' : 'bg-[#A82F3C]'}`}
                style={{ width: `${hud.bossHpPct}%` }}
              />
            </div>
          </div>
        )}
        {inWilds && !hud.bossAlive && hud.bossRespawnSec > 0 && (
          <p className="hud-outline text-[13px] font-semibold tabular-nums">
            {localize(hud.bossName ?? '', lang)} {t(lang, 'returns in', 'trở lại sau')} {Math.floor(hud.bossRespawnSec / 60)}:
            {String(hud.bossRespawnSec % 60).padStart(2, '0')}
          </p>
        )}
        <div className="grid justify-items-center *:col-start-1 *:row-start-1">
          <p
            key={hud.place?.[0] ?? hud.zone}
            className={`hud-zone-title font-display hud-outline text-2xl font-bold whitespace-nowrap ${hud.toast ? 'invisible' : ''}`}
          >
            {hud.place ? t(lang, ...hud.place) : getZoneLabel(hud.zone, lang)}
          </p>
          <p role="status" className={hud.toast ? 'hud-note w-max max-w-[80vw]' : ''}>
            {hud.toast?.text}
          </p>
        </div>
      </div>

      <div className={`boss-bars ${hud.bars ? 'is-on' : ''}`} />
      {hud.nameCard && (
        <div className="boss-name" role="status">
          <p className="font-display">{hud.nameCard.name}</p>
          <p>{hud.nameCard.told}</p>
        </div>
      )}

      {hud.caption && (
        <p key={hud.caption} role="status" className="hud-note hud-caption absolute bottom-[22%] max-sm:bottom-[34%] [@media(max-height:500px)]:bottom-[36%] left-1/2 w-max max-w-[min(88vw,620px)] -translate-x-1/2 text-center">
          {hud.caption}
        </p>
      )}

      {hud.hitCombo >= 3 && (
        <p className="hud-outline absolute top-[42%] right-4 text-right leading-none font-bold">
          <span key={hud.hitCombo} className="rpg-pop inline-block text-4xl tabular-nums">
            {hud.hitCombo}
          </span>
          <span className="ml-1.5 text-sm">{t(lang, 'hits', 'đòn')}</span>
        </p>
      )}

      {/* Controls */}
      {touch ? (
        <>
          <div className="absolute inset-x-0 bottom-[222px] flex justify-center sm:bottom-20">{prompt}</div>
          <div className="hud-skill-strip pointer-events-auto absolute right-3 bottom-[158px] left-3 flex gap-1.5 overflow-x-auto sm:right-[216px] sm:bottom-4 sm:left-[144px]">
            {!hud.indoors && skillSlots}
          </div>
          <Joystick onMove={onJoystick} />
          <div className={`pointer-events-auto absolute right-4 bottom-4 grid grid-cols-[48px_48px_72px] items-end gap-2 ${hud.indoors ? 'hidden' : ''}`}>
            {artSlot && <div className="absolute top-0 right-full mr-2">{artSlot}</div>}
            {jumpSlot}
            <div>{potionSlot}</div>
            <div className="justify-self-end">{blockSlot}</div>
            {weaponSlot}
            {dashSlot}
            <Slot
              label={t(lang, 'Attack', 'Đánh')}
              className="hud-slot-attack"
              onHoldStart={() => onAttackHeld(true)}
              onHoldEnd={() => onAttackHeld(false)}
            >
              <WeaponGlyph weapon={hud.heldWeapon} className="h-11 w-11" />
            </Slot>
          </div>
        </>
      ) : (
        <div className="absolute inset-x-0 bottom-3 flex flex-col items-center gap-2">
          {prompt}
          <div className="hud-frame pointer-events-auto flex gap-3 p-2">
            {weaponSlot}
            {!hud.indoors && <div className="flex gap-1">{skillSlots}</div>}
            <div className="flex gap-1">
              {!hud.indoors && blockSlot}
              {!hud.indoors && dashSlot}
              {!hud.indoors && jumpSlot}
              {!hud.indoors && artSlot}
              {potionSlot}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
