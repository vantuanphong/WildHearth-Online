import { useEffect, useRef, useState } from 'react';
import {
  CloudFog,
  CloudRain,
  Coins,
  FlaskConical,
  Hand,
  Heart,
  Layers,
  Leaf,
  Moon,
  PawPrint,
  ScrollText,
  Settings,
  Shield,
  Snowflake,
  Sparkles,
  Store,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
  Wind,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ensureSpritesLoaded, getLoadedSprite, subscribeSpritesLoaded } from '../game/assetLoader';
import { CARD_ACTIONS, ELEMENT_META, PASSIVE_SKILLS, RELIC_WEAPONS, ROLE_META, TIER_META, WEATHER_META, WEAPON_META, isPassiveCardAction } from '../game/data';
import { getDayPhaseLabel, getWeatherLabel, getZoneLabel, t } from '../game/i18n';
import { ComboCard, LiveHudSnapshot, PlayerSave, WeaponType, ZoneId } from '../game/types';
import { CardSkillGlyph, PassiveSkillGlyph, WeaponGlyph } from './CardArt';
import { PixelPortrait } from './PixelPortrait';

interface HudOverlayProps {
  hud: LiveHudSnapshot;
  save: PlayerSave;
  muted: boolean;
  onToggleMute: () => void;
  onToggleLanguage?: () => void;
  onOpenModal: (modal: 'deck' | 'pets' | 'shop' | 'blacksmith' | 'farm' | 'profile' | 'settings' | 'quests') => void;
  onTeleportZone: (zone: ZoneId) => void;
  onSetWeapon: (w: WeaponType) => void;
  onAttack: () => void;
  onManualCard: (slot: number) => void;
  onDash: () => void;
  onBlockStart: () => void;
  onBlockEnd: () => void;
  onThrowOrb: () => void;
  onUsePotion: () => void;
  onInteract: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onClaimQuest: (questId: string) => void;
  onCyclePet: () => void;
  onJoystick: (x: number, y: number) => void;
}

const ZONE_ORDER: ZoneId[] = ['beach', 'town', 'farm', 'forest', 'cavern', 'frost_cavern'];

const MODE_LABELS = {
  auto_combo: '1-Btn',
  manual: 'Manual',
  rhythm: 'Rhythm',
};

function MiniHeroBadge({ tint }: { tint: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    ensureSpritesLoaded();
    return subscribeSpritesLoaded(() => setTick((t) => t + 1));
  }, []);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 56, 56);
    const grad = ctx.createRadialGradient(28, 30, 3, 28, 30, 26);
    grad.addColorStop(0, `${tint}55`);
    grad.addColorStop(1, `${tint}00`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 56, 56);
    const sp = getLoadedSprite('hero');
    if (sp) {
      const ratio = Math.min(48 / sp.width, 48 / sp.height);
      const dw = Math.round(sp.width * ratio);
      const dh = Math.round(sp.height * ratio);
      ctx.drawImage(sp, Math.round((56 - dw) / 2), Math.round((56 - dh) / 2), dw, dh);
    }
  }, [tint, tick]);

  return (
    <canvas
      ref={ref}
      width={56}
      height={56}
      className="h-11 w-11 shrink-0"
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    />
  );
}

export function HudOverlay({
  hud,
  save,
  muted,
  onToggleMute,
  onToggleLanguage,
  onOpenModal,
  onTeleportZone,
  onSetWeapon,
  onAttack,
  onManualCard,
  onDash,
  onBlockStart,
  onBlockEnd,
  onThrowOrb,
  onUsePotion,
  onInteract,
  onZoomIn,
  onZoomOut,
  onClaimQuest,
  onCyclePet,
  onJoystick,
}: HudOverlayProps) {
  const lang = hud.language ?? save.language ?? 'en';
  const [showQuests, setShowQuests] = useState(false);
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const stamPct = Math.max(0, Math.min(100, (hud.stamina / Math.max(1, hud.maxStamina)) * 100));
  const xpPct = Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpNext)) * 100));
  const isEvening = hud.nightActive || hud.timeOfDay >= 0.62;
  const readyQuests = hud.dailyQuests.filter((q) => !q.claimed && q.progress >= q.target).length;

  // HP damage lag bar
  const [hpTrail, setHpTrail] = useState(hpPct);
  useEffect(() => {
    if (hpPct >= hpTrail) {
      setHpTrail(hpPct);
      return;
    }
    const timer = window.setTimeout(() => setHpTrail(hpPct), 140);
    return () => window.clearTimeout(timer);
  }, [hpPct, hpTrail]);

  // Currency pop animations when values increase
  const prevResRef = useRef({ gold: hud.gold, dust: hud.dust, orbs: hud.heartOrbs, potions: hud.potions });
  const [popKeys, setPopKeys] = useState({ gold: 0, dust: 0, orbs: 0, potions: 0 });
  useEffect(() => {
    const prev = prevResRef.current;
    const next = { ...popKeys };
    let changed = false;
    if (hud.gold > prev.gold) { next.gold += 1; changed = true; }
    if (hud.dust > prev.dust) { next.dust += 1; changed = true; }
    if (hud.heartOrbs > prev.orbs) { next.orbs += 1; changed = true; }
    if (hud.potions > prev.potions) { next.potions += 1; changed = true; }
    prevResRef.current = { gold: hud.gold, dust: hud.dust, orbs: hud.heartOrbs, potions: hud.potions };
    if (changed) setPopKeys(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hud.gold, hud.dust, hud.heartOrbs, hud.potions]);

  // Fired card slot flash/bounce
  const lastFiredRef = useRef(hud.lastCardFiredAt);
  const [firedFlash, setFiredFlash] = useState<{ slot: number; key: number } | null>(null);
  useEffect(() => {
    if (hud.lastCardFiredAt > 0 && hud.lastCardFiredAt !== lastFiredRef.current && hud.lastCardSlot >= 0) {
      lastFiredRef.current = hud.lastCardFiredAt;
      const nextKey = Date.now();
      setFiredFlash({ slot: hud.lastCardSlot, key: nextKey });
      const timer = window.setTimeout(() => {
        setFiredFlash((curr) => (curr && curr.key === nextKey ? null : curr));
      }, 260);
      return () => window.clearTimeout(timer);
    }
    lastFiredRef.current = hud.lastCardFiredAt;
  }, [hud.lastCardFiredAt, hud.lastCardSlot]);

  // Hurt shake retrigger on each incoming hit without remounting the portrait canvas
  const prevHurtRef = useRef(0);
  const [isHurtShaking, setIsHurtShaking] = useState(false);
  useEffect(() => {
    if (hud.hurtFlash > 0.7 && hud.hurtFlash > prevHurtRef.current + 0.15) {
      setIsHurtShaking(false);
      const raf = window.requestAnimationFrame(() => setIsHurtShaking(true));
      const timer = window.setTimeout(() => setIsHurtShaking(false), 280);
      prevHurtRef.current = hud.hurtFlash;
      return () => {
        window.cancelAnimationFrame(raf);
        window.clearTimeout(timer);
      };
    }
    prevHurtRef.current = hud.hurtFlash;
  }, [hud.hurtFlash]);

  const handleJoyMove = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = 28;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyKnob({ x: dx, y: dy });
    onJoystick(dx / maxR, dy / maxR);
  };
  const resetJoy = () => {
    setJoyKnob({ x: 0, y: 0 });
    onJoystick(0, 0);
  };

  const preset = save.presets[save.activePreset];
  const equippedSlots: Array<{ slot: number; card: ComboCard | null }> = [];
  for (let i = 0; i < hud.comboSlotCount; i += 1) {
    const uid = preset[i];
    const card = uid ? save.cards.find((c) => c.uid === uid) ?? null : null;
    equippedSlots.push({ slot: i, card });
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 md:p-3.5">
      {/* Low-HP Pulsing Red Edge Vignette */}
      {hpPct <= 25 && hud.hp > 0 && (
        <div
          className="rpg-low-hp-pulse pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(circle,transparent_48%,rgba(196,26,22,0.72)_100%)]"
          aria-hidden="true"
        />
      )}

      {/* Damage Impact Red Edge Flash */}
      {hud.hurtFlash > 0.02 && (
        <div
          className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(circle,transparent_40%,rgba(220,38,28,0.82)_100%)]"
          style={{ opacity: Math.min(0.85, hud.hurtFlash * 0.8) }}
          aria-hidden="true"
        />
      )}

      {/* Floating Hit Combo Counter (right-center margin) */}
      {hud.hitCombo >= 2 && (
        <div
          key={hud.hitCombo}
          className={`rpg-pop pointer-events-none fixed top-1/2 right-3 -translate-y-1/2 text-right select-none sm:right-5 ${
            hud.hitCombo >= 20
              ? 'text-[#FF8552] drop-shadow-[0_0_14px_rgba(255,110,48,0.85)]'
              : hud.hitCombo >= 10
                ? 'text-[#FFD166] drop-shadow-[0_0_12px_rgba(255,209,102,0.78)]'
                : 'text-[#FFF2CC] drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]'
          }`}
          aria-live="polite"
        >
          <div className="font-display text-3xl font-black leading-none tracking-tight tabular-nums sm:text-4xl">
            ×{hud.hitCombo}
          </div>
          <div className="text-[10px] font-extrabold tracking-widest uppercase">HIT</div>
        </div>
      )}

      {/* Top Bar */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-left Hero Identity Frame */}
        <div className="relative pointer-events-auto">
          <div
            className={`rpg-wood-panel rpg-gold-trim rounded-xl p-2 text-[#FFF6E0] ${
              isHurtShaking ? 'rpg-hurt-shake' : ''
            }`}
          >
            <div className="flex items-center gap-2">
              {/* Hero Portrait button -> opens Profile */}
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenModal('profile')}
                  className="rpg-parchment flex h-12 w-12 items-center justify-center rounded-lg transition-transform hover:scale-105"
                  title={`${hud.heroName} — Click for Hero Profile & Stats`}
                >
                  <MiniHeroBadge tint={hud.heroTint} />
                </button>
                {hud.activePet && (
                  <button
                    type="button"
                    onClick={onCyclePet}
                    className="absolute -right-1.5 -bottom-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#E5B44C] bg-[#3B2518] shadow-md transition-transform hover:scale-110"
                    title={`Pet: ${hud.activePet.nickname} (Lv.${hud.activePet.level}) · Click or press Tab to quick-swap`}
                  >
                    <PixelPortrait species={hud.activePet.species} tamed size={18} />
                  </button>
                )}
              </div>

              <div className="flex flex-col">
                <div className="flex items-center gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => onOpenModal('profile')}
                    className="max-w-[92px] truncate font-extrabold text-[#FFE082] hover:underline"
                    title="Open hero profile"
                  >
                    {hud.heroName}
                  </button>
                  <span
                    className="rpg-level-crest inline-flex items-center rounded px-1.5 py-[1px] text-[10px] leading-tight font-black text-[#2B180A] tabular-nums"
                    title={`Level ${hud.level}`}
                  >
                    Lv.{hud.level}
                  </span>
                  <span aria-hidden="true" className="hidden text-[#D9A74A]/50 sm:inline">·</span>
                  <span
                    className="inline-flex items-center gap-1"
                    title={`Day ${hud.dayCount} · ${hud.dayPhaseLabel} · ${WEATHER_META[hud.weather].label} — Crops ${hud.cropGrowthRate}% · Spawns ${hud.spawnRatePct}% (${WEATHER_META[hud.weather].effectHint})`}
                  >
                    <span className="hidden text-[#F0E2C4] tabular-nums sm:inline">D{hud.dayCount}</span>
                    {hud.weather === 'rain' ? (
                      <CloudRain className="h-3.5 w-3.5 text-[#9ECBFF]" aria-hidden="true" />
                    ) : hud.weather === 'snow' ? (
                      <Snowflake className="h-3.5 w-3.5 text-[#DCEEFF]" aria-hidden="true" />
                    ) : hud.weather === 'fog' ? (
                      <CloudFog className="h-3.5 w-3.5 text-[#C8D8E0]" aria-hidden="true" />
                    ) : hud.weather === 'autumn' ? (
                      <Leaf className="h-3.5 w-3.5 text-[#FF9B54]" aria-hidden="true" />
                    ) : hud.dayPhaseLabel === 'Sunset' ? (
                      <Sunset className="h-3.5 w-3.5 text-[#FF9E57]" aria-hidden="true" />
                    ) : isEvening ? (
                      <Moon className="h-3.5 w-3.5 text-[#9ECBFF]" aria-hidden="true" />
                    ) : (
                      <Sun className="h-3.5 w-3.5 text-[#FFD87A]" aria-hidden="true" />
                    )}
                    <span className="hidden text-[10px] text-[#E5D4B2]/85 lg:inline">
                      {getDayPhaseLabel(hud.dayPhaseLabel, lang)} · {getWeatherLabel(hud.weather, lang)}
                    </span>
                  </span>
                </div>

                {/* HP Bar with trailing damage lag bar */}
                <div className="rpg-bar-track relative mt-1 h-3.5 w-36 overflow-hidden rounded-md sm:w-44">
                  <div
                    className="absolute inset-y-0 left-0 bg-[#FFD591]/85 transition-all duration-500 ease-out"
                    style={{ width: `${hpTrail}%` }}
                  />
                  <div
                    className="relative h-full bg-gradient-to-b from-[#FF8B73] via-[#E24E3E] to-[#B63226] transition-all duration-150"
                    style={{ width: `${hpPct}%` }}
                  />
                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[9px] font-bold text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)] tabular-nums">
                    {hud.hp} / {hud.maxHp} HP
                  </span>
                </div>

                {/* Stamina Bar */}
                <div
                  className="rpg-bar-track relative mt-1 h-2 w-36 overflow-hidden rounded-md sm:w-44"
                  title={`Stamina: ${hud.stamina}/${hud.maxStamina}`}
                >
                  <div
                    className="h-full bg-gradient-to-b from-[#8CE6E6] to-[#3B9EA8] transition-all duration-100"
                    style={{ width: `${stamPct}%` }}
                  />
                  <span className="pointer-events-none absolute inset-0 hidden items-center justify-end pr-1 text-[8px] font-bold text-[#0F2A2D] sm:flex tabular-nums">
                    {hud.stamina}
                  </span>
                </div>

                {/* XP Bar */}
                <div
                  className="relative mt-1 h-1.5 w-36 overflow-hidden rounded-full bg-[#1C120C] sm:w-44"
                  title={`XP: ${hud.xp}/${hud.xpNext}`}
                >
                  <div
                    className="h-full bg-gradient-to-r from-[#E6AA35] to-[#FFE885]"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Currency row */}
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-[#D9A74A]/25 pt-1 text-[10px] font-semibold tabular-nums sm:text-[11px]">
              <span
                key={`g-${popKeys.gold}`}
                className={`inline-flex items-center gap-1 text-[#FFE082] ${popKeys.gold > 0 ? 'rpg-pop' : ''}`}
                title="Gold"
              >
                <Coins className="h-3 w-3" aria-hidden="true" />{hud.gold}
              </span>
              <span
                key={`d-${popKeys.dust}`}
                className={`inline-flex items-center gap-1 text-[#DFB8FF] ${popKeys.dust > 0 ? 'rpg-pop' : ''}`}
                title="Upgrade Dust"
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />{hud.dust}
              </span>
              <span
                key={`o-${popKeys.orbs}`}
                className={`inline-flex items-center gap-1 text-[#FFB0CB] ${popKeys.orbs > 0 ? 'rpg-pop' : ''}`}
                title="Heart Orbs"
              >
                <Heart className="h-3 w-3 fill-current" aria-hidden="true" />{hud.heartOrbs}
              </span>
              <span
                key={`p-${popKeys.potions}`}
                className={`inline-flex items-center gap-1 text-[#9CF0A6] ${popKeys.potions > 0 ? 'rpg-pop' : ''}`}
                title="HP Potions"
              >
                <FlaskConical className="h-3 w-3" aria-hidden="true" />{hud.potions}
              </span>
              <button
                type="button"
                onClick={() => setShowQuests((v) => !v)}
                className={`ml-auto inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold transition-colors ${
                  readyQuests > 0 ? 'rpg-btn-gold' : 'text-[#FFE082] hover:bg-white/10'
                }`}
                title="Daily Quests"
              >
                <ScrollText className="h-3 w-3" aria-hidden="true" />
                Q{readyQuests > 0 ? ` (${readyQuests})` : ''}
              </button>
            </div>
          </div>

          {/* Active Hero Buff / Status Chips */}
          {(hud.activeAura || hud.activeMealBuff || hud.parryBuff || hud.invulnActive || hud.blocking || hud.fishingState === 'bite') && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {hud.activeAura && (() => {
                const auraMeta = PASSIVE_SKILLS.find((p) => p.id === hud.activeAura);
                if (!auraMeta) return null;
                return (
                  <span
                    className="inline-flex items-center gap-1 rounded-md border bg-[#2A170C]/92 px-1.5 py-0.5 text-[10px] font-bold text-[#FFF5DF]"
                    style={{ borderColor: auraMeta.color }}
                    title={`${auraMeta.name}: ${auraMeta.shortStat}`}
                  >
                    <PassiveSkillGlyph id={auraMeta.id} className="h-3.5 w-3.5" color={auraMeta.color} />
                    <span>{auraMeta.name.replace(' Aura', '')}</span>
                  </span>
                );
              })()}
              {hud.activeMealBuff && (
                <span className="rounded-md border border-[#E5B44C] bg-[#4A2B11]/95 px-2 py-0.5 text-[10px] font-bold text-[#FFE885] tabular-nums">
                  Meal · {Math.ceil(hud.activeMealBuff.remainingSec)}s
                </span>
              )}
              {hud.parryBuff && (
                <span className="rounded-md border border-[#FFD166] bg-[#5C3A09]/95 px-2 py-0.5 text-[10px] font-bold text-[#FFE885]">
                  Parry +50%
                </span>
              )}
              {hud.blocking && (
                <span className="rounded-md border border-[#7EC4FF] bg-[#16344F]/95 px-2 py-0.5 text-[10px] font-bold text-[#B8E0FF]">
                  Guarding
                </span>
              )}
              {hud.invulnActive && !hud.blocking && (
                <span className="rounded-md border border-white/50 bg-[#2C1F17]/90 px-2 py-0.5 text-[10px] font-bold text-[#FFF6E0]">
                  I-Frame
                </span>
              )}
              {hud.fishingState === 'bite' && (
                <span className="animate-pulse rounded-md border border-[#FFD166] bg-[#5C3A09]/95 px-2 py-0.5 text-[10px] font-bold text-[#FFE885]">
                  Bite!!
                </span>
              )}
            </div>
          )}

          {/* Floating Daily Quest Noticeboard Drawer */}
          {showQuests && (
            <div className="rpg-wood-panel rpg-gold-trim rpg-drawer-in absolute top-full left-0 z-30 mt-2 w-80 space-y-2 rounded-2xl p-3 text-[#FFF6E0] shadow-[0_18px_40px_rgba(0,0,0,0.55)]">
              <div className="flex items-center justify-between border-b border-[#D9A74A]/30 pb-2">
                <div className="flex items-center gap-2">
                  <span className="rpg-level-crest inline-flex h-6 w-6 items-center justify-center rounded-md text-[#2B180A]">
                    <ScrollText className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-display text-xs leading-tight font-bold text-[#FFE493]">
                      Quest Board · Day {hud.dayCount}
                    </p>
                    <p className="text-[9px] text-[#DFCBA4] tabular-nums">
                      {hud.dailyQuests.filter((q) => q.claimed).length}/{hud.dailyQuests.length} claimed
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowQuests(false)}
                  className="rounded-md px-2 py-0.5 text-[10px] font-bold text-[#E5D4B2] hover:bg-white/10 hover:text-white"
                >
                  Hide
                </button>
              </div>

              <div className="space-y-2">
                {hud.dailyQuests.map((q) => {
                  const done = q.progress >= q.target;
                  const pct = Math.min(100, (q.progress / Math.max(1, q.target)) * 100);
                  return (
                    <div
                      key={q.id}
                      className={`rpg-parchment rounded-xl px-3 py-2 text-[11px] transition-all ${
                        done && !q.claimed ? 'ring-2 ring-[#E89B3C]' : q.claimed ? 'opacity-75' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className={`truncate font-bold ${q.claimed ? 'text-[#6E563D] line-through' : 'text-[#2B180A]'}`}>
                          {q.title}
                        </p>
                        {done && !q.claimed ? (
                          <button
                            type="button"
                            onClick={() => onClaimQuest(q.id)}
                            className="rpg-wax-seal shrink-0 animate-pulse rounded-lg px-2.5 py-1 text-[9px] font-black tracking-wide text-[#FFF5E2] transition-transform hover:scale-105"
                          >
                            Claim
                          </button>
                        ) : q.claimed ? (
                          <span className="shrink-0 rounded bg-[#E6F7E8] px-1.5 py-0.5 text-[9px] font-bold text-[#1D5726]">
                            Done
                          </span>
                        ) : (
                          <span className="shrink-0 text-[10px] font-bold text-[#6B4423] tabular-nums">
                            {q.progress}/{q.target}
                          </span>
                        )}
                      </div>
                      <div className="rpg-bar-track mt-1.5 h-1.5 w-full overflow-hidden rounded-full">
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
                      <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[9px] font-bold tabular-nums">
                        <span className="inline-flex items-center gap-0.5 rounded border border-[#C99A3B]/40 bg-[#FFF3CF] px-1.5 py-[1px] text-[#6E4409]">
                          <Coins className="h-2.5 w-2.5 text-[#C48414]" />+{q.rewardGold}g
                        </span>
                        <span className="inline-flex items-center gap-0.5 rounded border border-[#9B6BD1]/35 bg-[#F2E8FF] px-1.5 py-[1px] text-[#522485]">
                          <Sparkles className="h-2.5 w-2.5 text-[#8246C4]" />+{q.rewardDust}
                        </span>
                        <span className="inline-flex items-center gap-0.5 rounded border border-[#D46F92]/35 bg-[#FFEBF2] px-1.5 py-[1px] text-[#852144]">
                          <Heart className="h-2.5 w-2.5 fill-current text-[#D44675]" />+{q.rewardOrbs}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowQuests(false);
                  onOpenModal('quests');
                }}
                className="rpg-btn-gold inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold"
              >
                <ScrollText className="h-3.5 w-3.5" aria-hidden="true" />
                Open Notice Board
              </button>
            </div>
          )}
        </div>

        {/* Top-center: Zone Switcher + Pinned Boss Bar + Pinned Toast */}
        <div className="pointer-events-none flex flex-col items-center gap-1.5">
          <div className="rpg-wood-panel pointer-events-auto hidden items-center gap-1 rounded-xl p-1 md:flex">
            {ZONE_ORDER.map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => onTeleportZone(z)}
                className={`whitespace-nowrap shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  hud.zone === z ? 'rpg-btn-gold' : 'text-[#EADBC0] hover:bg-white/10 hover:text-white'
                }`}
              >
                {getZoneLabel(z, lang)}
              </button>
            ))}
          </div>

          {hud.nightMiniBossAlive && (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#C084FC]/80 bg-[#2E1647]/92 px-3 py-1 text-[10px] font-extrabold text-[#F3E8FF] shadow-lg">
              <Moon className="h-3 w-3 text-[#C084FC]" aria-hidden="true" />
              <span>{t(lang, 'Moonfang Alpha prowls the Woods!', 'Moonfang Alpha đang tuần tra Rừng Săn!')}</span>
            </div>
          )}

          {(hud.zone === 'forest' || hud.zone === 'cavern' || hud.zone === 'frost_cavern') && hud.bossAlive && (
            <div className="rpg-wood-panel rpg-gold-trim w-56 rounded-xl px-3 py-1.5 sm:w-64">
              <div className="flex items-center justify-between text-[10px] font-bold text-[#FFD87A]">
                <span>
                  {hud.bossName ??
                    (hud.zone === 'cavern'
                      ? 'Emberclaw Behemoth'
                      : hud.zone === 'frost_cavern'
                        ? 'Glacier Warden'
                        : 'Elder Moss Golem')}
                  {hud.bossPhase2 && <span className="ml-1 text-[#FF8562]">· P2</span>}
                </span>
                <span className="tabular-nums">{Math.round(hud.bossHpPct)}%</span>
              </div>
              <div className="rpg-bar-track mt-1 h-2.5 w-full overflow-hidden rounded-full">
                <div
                  className={`h-full transition-all duration-150 ${
                    hud.zone === 'cavern'
                      ? 'bg-gradient-to-r from-[#8C1D3B] via-[#E84545] to-[#FF9E57]'
                      : hud.zone === 'frost_cavern'
                        ? 'bg-gradient-to-r from-[#1E6091] via-[#3AA6E8] to-[#9BE8FF]'
                        : 'bg-gradient-to-r from-[#C93B2B] via-[#E86F38] to-[#FFD166]'
                  }`}
                  style={{ width: `${hud.bossHpPct}%` }}
                />
              </div>
            </div>
          )}

          {(hud.zone === 'forest' || hud.zone === 'cavern' || hud.zone === 'frost_cavern') && !hud.bossAlive && hud.bossRespawnSec > 0 && (
            <div className="rpg-wood-panel flex items-center gap-2 rounded-xl border border-[#D9A74A]/45 px-3 py-1 text-[10px] font-bold text-[#F3E2BE]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#FFD166]" aria-hidden="true" />
              <span>{hud.bossName}</span>
              <span className="text-[#FFE082] tabular-nums">
                · {t(lang, 'Respawn', 'Hồi sinh')} {Math.floor(hud.bossRespawnSec / 60)}:{String(hud.bossRespawnSec % 60).padStart(2, '0')}
              </span>
            </div>
          )}

          {hud.toast && (
            <div className="rpg-parchment rpg-gold-trim max-w-[82vw] rounded-xl px-3.5 py-1 text-center text-[11px] font-bold text-[#3B2311] shadow-md">
              {hud.toast.text}
            </div>
          )}
        </div>

        {/* Top-right Actions */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex flex-wrap items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => onOpenModal('deck')}
              className="rpg-btn-gold inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-xl px-2.5 py-1.5 text-[11px] font-bold sm:px-3 sm:py-2 sm:text-xs"
              title="Combo Card (C)"
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Combo (C)</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('pets')}
              className="rpg-btn-wood inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold sm:px-3 sm:py-2 sm:text-xs"
              title="Pet (P)"
            >
              <PawPrint className="h-3.5 w-3.5 text-[#FFB0CB]" aria-hidden="true" />
              <span className="hidden sm:inline">Pet (P)</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('shop')}
              className="rpg-btn-wood inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold sm:px-3 sm:py-2 sm:text-xs"
              title="Town (B)"
            >
              <Store className="h-3.5 w-3.5 text-[#FFE082]" aria-hidden="true" />
              <span className="hidden sm:inline">Town (B)</span>
            </button>
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-[#2A170C]/65 p-1 backdrop-blur-sm">
            {onToggleLanguage && (
              <button
                type="button"
                onClick={onToggleLanguage}
                className="inline-flex h-7 items-center justify-center rounded-lg px-2 text-[10px] font-black text-[#FFE082] hover:bg-white/15"
                title="Switch language / Đổi ngôn ngữ"
              >
                {lang === 'vi' ? 'VI' : 'EN'}
              </button>
            )}
            <button
              type="button"
              onClick={onZoomOut}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#F0E2C4] hover:bg-white/15"
              aria-label="Zoom out"
              title="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onZoomIn}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#F0E2C4] hover:bg-white/15"
              aria-label="Zoom in"
              title="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#F0E2C4] hover:bg-white/15"
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('settings')}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#FFE082] hover:bg-white/15"
              aria-label="Settings and controls"
              title="Settings & Controls"
            >
              <Settings className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Zone Switcher strip (compact) */}
      <div className="pointer-events-auto flex justify-center md:hidden">
        <div className="rpg-wood-panel flex max-w-full items-center gap-1 overflow-x-auto rounded-xl p-1">
          {ZONE_ORDER.map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => onTeleportZone(z)}
              className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-bold ${
                hud.zone === z ? 'rpg-btn-gold' : 'text-[#EADBC0]'
              }`}
            >
              {getZoneLabel(z, lang)}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Interact Prompt + Active Fishing Reel-In Gauge + Sleek Combo Action Dock */}
      <div className="flex flex-col items-center gap-1">
        {hud.fishingState === 'bite' && (
          <div className="rpg-wood-panel rpg-gold-trim pointer-events-auto flex w-64 flex-col items-center gap-1 rounded-xl px-3 py-2 shadow-xl">
            <span className="text-[10px] font-black tracking-wide text-[#FFE082]">
              PRESS E / TAP TO REEL IN!
            </span>
            <button
              type="button"
              onClick={onInteract}
              className="relative h-4 w-full overflow-hidden rounded-full border border-[#E5B44C]/70 bg-[#1B120C]"
              aria-label="Reel in fish"
            >
              <span
                className="absolute inset-y-0 rounded-full bg-gradient-to-r from-[#E6AA35] via-[#FFE885] to-[#E6AA35]"
                style={{
                  left: `${Math.max(0, (hud.fishingReelTarget - hud.fishingReelWidth / 2) * 100)}%`,
                  width: `${hud.fishingReelWidth * 100}%`,
                }}
              />
              <span
                className="absolute inset-y-0 w-1.5 -translate-x-1/2 rounded-full bg-white shadow-[0_0_8px_#fff]"
                style={{ left: `${hud.fishingReelCursor * 100}%` }}
              />
            </button>
          </div>
        )}

        {/* Stable prompt slot prevents layout shift during intense combat */}
        <div className="flex min-h-[28px] flex-wrap items-center justify-center gap-1.5">
          {hud.interactHint && (
            <button
              type="button"
              onClick={onInteract}
              className="rpg-btn-gold pointer-events-auto rounded-lg px-3.5 py-1 text-[11px] font-bold shadow-lg"
            >
              {hud.interactHint}
            </button>
          )}
          {hud.nearbyCatchable && (
            <span className="rpg-float rounded-lg border border-[#FF85AE] bg-[#5E1D34]/92 px-3 py-0.5 text-[10px] font-bold text-[#FFE0EB] shadow-md">
              ♥ Low HP — press F to tame!
            </span>
          )}
          {(hud.parryBuff || hud.lastSynergy) && (
            <div className="rpg-btn-gold inline-flex items-center gap-1 rounded-lg px-2.5 py-0.5 text-[10px] font-bold">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>{hud.parryBuff ? 'Parry! Next hit +50%' : hud.lastSynergy}</span>
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-2xl border-2 border-[#D9A74A]/85 bg-[#2A170C]/88 px-2 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.52)] sm:flex-nowrap sm:gap-2 sm:px-2.5">
          {/* Weapon Switcher */}
          <div className="flex items-center gap-0.5 border-r border-[#D9A74A]/25 pr-1.5">
            {(['sword', 'bow', 'staff'] as WeaponType[]).map((w) => {
              const wl = hud.weaponLevels?.[w] ?? 1;
              const relicId = save.equippedRelic?.[w] ?? null;
              const relic = relicId ? RELIC_WEAPONS[relicId] : null;
              return (
                <button
                  key={w}
                  type="button"
                  onClick={() => onSetWeapon(w)}
                  className={`relative inline-flex h-10 w-8 items-center justify-center rounded-lg transition-all sm:h-11 sm:w-auto sm:gap-1 sm:px-2 ${
                    hud.weapon === w ? 'rpg-btn-green' : 'text-[#EADBC0]/85 hover:bg-white/10'
                  }`}
                  title={`${WEAPON_META[w].name} Lv.${wl}${relic ? ` · ${lang === 'vi' ? relic.nameVi : relic.name}` : ''} (Q)`}
                >
                  <WeaponGlyph weapon={w} className="h-3.5 w-3.5" />
                  <span className="hidden text-[10px] font-bold xl:inline">
                    {WEAPON_META[w].short}
                    {wl > 1 ? ` +${wl - 1}` : ''}
                  </span>
                  {relic && (
                    <span
                      className="absolute top-0.5 right-0.5 text-[9px] leading-none"
                      style={{ color: relic.color }}
                      aria-hidden="true"
                    >
                      ★
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* All Unlocked Combo Cards Visible At A Glance (no desktop scrollbar!) */}
          <div className="flex items-center gap-1">
            <div className="flex max-w-[68vw] items-center gap-1 overflow-x-auto py-0.5 sm:max-w-none sm:overflow-visible">
              {(() => {
                const activeAttackSlots = equippedSlots.filter(
                  (e) => e.card !== null && !isPassiveCardAction(e.card.actionId)
                );
                const nextComboSlot =
                  activeAttackSlots.length > 0 && hud.controlMode !== 'manual'
                    ? activeAttackSlots[hud.comboCursor % activeAttackSlots.length].slot
                    : -1;
                return equippedSlots.map(({ slot, card }, idx) => {
                  const isPassive = card ? isPassiveCardAction(card.actionId) : false;
                  const isCurrent = slot === nextComboSlot;
                  const meta = card ? CARD_ACTIONS[card.actionId] : null;
                  const tier = card ? TIER_META[card.tier] : null;
                  const isSynergyNext = hud.activeSynergySlots.includes(slot);
                  const isJustFired = firedFlash?.slot === slot;
                  const cdRem = hud.slotCooldowns[slot] ?? 0;
                  const cdMax = hud.slotMaxCooldowns[slot] ?? 0;
                  const onCooldown = Boolean(card && !isPassive && cdRem > 0.05);
                  const cdPct = onCooldown && cdMax > 0 ? Math.min(100, (cdRem / cdMax) * 100) : 0;
                  const compactMode = hud.comboSlotCount >= 8;
                  return (
                    <div key={slot} className="flex shrink-0 items-center gap-0.5">
                      {idx > 0 && isSynergyNext && (
                        <span
                          className="hidden text-[9px] font-bold text-[#FFD166] lg:inline"
                          title="Synergy or elemental reaction!"
                          aria-hidden="true"
                        >
                          ✦
                        </span>
                      )}
                      <button
                        key={isJustFired ? `fired-${firedFlash.key}` : `slot-${slot}`}
                        type="button"
                        onClick={() => (card ? onManualCard(slot) : onOpenModal('deck'))}
                        className={`relative flex h-11 flex-col items-center justify-center overflow-hidden rounded-lg border-2 text-center transition-all sm:h-12 ${
                          compactMode ? 'w-10 sm:w-[46px] lg:w-[52px]' : 'w-11 sm:w-[52px] lg:w-[58px]'
                        } ${
                          isJustFired
                            ? 'rpg-pop -translate-y-1 scale-105 ring-2 ring-[#FFF8D6] shadow-[0_0_16px_rgba(255,244,186,0.9)]'
                            : isCurrent && !onCooldown
                              ? '-translate-y-0.5 ring-2 ring-[#FFE885] shadow-[0_0_10px_rgba(255,216,122,0.65)]'
                              : onCooldown
                                ? 'opacity-80'
                                : 'hover:-translate-y-0.5'
                        }`}
                        style={{
                          background: tier
                            ? `linear-gradient(180deg, #FDF6E4 0%, #EFE0BE 65%, ${tier.border}55 100%)`
                            : 'rgba(26,18,12,0.5)',
                          borderColor: isJustFired
                            ? '#FFFFFF'
                            : isCurrent && !onCooldown
                              ? '#FFD166'
                              : isPassive
                                ? '#E5B44C'
                                : tier
                                  ? tier.border
                                  : 'rgba(217,167,74,0.28)',
                        }}
                        title={
                          meta
                            ? isPassive
                              ? `${meta.weaponNames[hud.weapon]} (${ROLE_META[meta.role].name}) — Auto-active while equipped`
                              : `${meta.weaponNames[hud.weapon]} (${ELEMENT_META[meta.element].name}) — ${meta.weaponEffects[hud.weapon]}${onCooldown ? ` · CD ${cdRem.toFixed(1)}s` : ''}`
                            : `Slot ${slot + 1} empty — click to equip`
                        }
                      >
                        {/* Keycap badge */}
                        <span className="absolute top-0.5 left-1 z-10 text-[8px] font-extrabold text-[#5C3A20] tabular-nums">
                          {slot === 9 ? 0 : slot + 1}
                        </span>

                        {meta && card ? (
                          <>
                            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#3B2518]/92">
                              <CardSkillGlyph actionId={card.actionId} className="h-3.5 w-3.5" color={meta.accent} />
                            </div>
                            <span className="mt-0.5 hidden max-w-[46px] truncate text-[8px] font-bold leading-none text-[#2E1C10] lg:block">
                              {meta.weaponNames[hud.weapon]}
                            </span>
                            <span className="absolute top-0.5 right-0.5 z-10 text-[7px] font-extrabold text-[#3B2311] tabular-nums">
                              +{card.level}
                            </span>
                            {isPassive && (
                              <span
                                className="absolute bottom-0.5 left-0.5 z-10 rounded bg-[#3B2518] px-1 text-[7px] leading-[10px] font-black text-[#FFE082]"
                                title="Auto-active while equipped"
                              >
                                ∞
                              </span>
                            )}
                            <span
                              className="absolute right-0.5 bottom-0.5 z-10 h-1.5 w-1.5 rounded-full border border-[#2B180A]/60"
                              style={{ backgroundColor: ELEMENT_META[meta.element].color }}
                              title={`${ELEMENT_META[meta.element].name} Element`}
                            />
                          </>
                        ) : (
                          <span className="text-[11px] font-medium text-[#E0CFAF]/45">+</span>
                        )}

                        {/* Vertical Cooldown Sweep Overlay + Remaining Seconds */}
                        {onCooldown && (
                          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-[#1A100A]/55">
                            <div
                              className="absolute inset-x-0 bottom-0 bg-[#1A100A]/65 transition-all duration-75"
                              style={{ height: `${cdPct}%` }}
                            />
                            <span className="relative text-[10px] font-extrabold text-[#FFE8B0] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] tabular-nums">
                              {cdRem >= 1 ? `${cdRem.toFixed(0)}s` : `${cdRem.toFixed(1)}`}
                            </span>
                          </div>
                        )}
                      </button>
                    </div>
                  );
                });
              })()}
            </div>
            <button
              type="button"
              onClick={() => onOpenModal('deck')}
              className="rpg-btn-wood hidden h-10 shrink-0 rounded-lg px-2 text-[9px] font-bold text-[#FFE082] md:inline-flex md:items-center"
              title="Change combo control mode"
            >
              {MODE_LABELS[hud.controlMode]}
            </button>
          </div>

          {/* Core Action Buttons with keycaps + cooldown seconds */}
          <div className="flex items-center gap-1 border-l border-[#D9A74A]/30 pl-2">
            <button
              type="button"
              onClick={onAttack}
              className="rpg-btn-gold rounded-lg px-2.5 py-1.5 text-[11px] font-bold md:hidden"
            >
              Hit
            </button>
            <button
              type="button"
              onClick={onInteract}
              className="rpg-btn-wood inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold md:hidden"
              title="Interact (E)"
            >
              <Hand className="h-3.5 w-3.5 text-[#FFE082]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onPointerDown={onBlockStart}
              onPointerUp={onBlockEnd}
              onPointerLeave={onBlockEnd}
              className={`relative inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-bold sm:px-2.5 sm:text-[11px] ${
                hud.blocking ? 'rpg-btn-gold' : 'rpg-btn-wood'
              }`}
              title={`Block (${WEAPON_META[hud.weapon].blockName} · Right Click)`}
            >
              <Shield className="h-3.5 w-3.5 text-[#A6CEF7]" aria-hidden="true" />
              <span className="hidden lg:inline">Block</span>
            </button>
            <button
              type="button"
              onClick={onDash}
              disabled={hud.dashCooldown > 0.05}
              className="rpg-btn-wood relative inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-bold disabled:opacity-55 sm:px-2.5 sm:text-[11px]"
              title="Dash dodge (Space)"
            >
              <Wind className="h-3.5 w-3.5 text-[#B4F0C8]" aria-hidden="true" />
              <span className="tabular-nums">
                {hud.dashCooldownSec > 0.05 ? `${hud.dashCooldownSec.toFixed(1)}s` : <span className="hidden lg:inline">Space</span>}
              </span>
            </button>
            <button
              type="button"
              onClick={onThrowOrb}
              disabled={hud.orbCooldown > 0.05}
              className={`relative inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-bold disabled:opacity-55 sm:px-2.5 sm:text-[11px] ${
                hud.nearbyCatchable ? 'rpg-btn-gold' : 'rpg-btn-wood'
              }`}
              title="Throw Heart Orb to tame (F)"
            >
              <Heart className="h-3.5 w-3.5 fill-[#FF75A0] text-[#FF75A0]" aria-hidden="true" />
              <span className="tabular-nums">
                {hud.orbCooldownSec > 0.05 ? `${hud.orbCooldownSec.toFixed(1)}s` : hud.heartOrbs}
              </span>
            </button>
            <button
              type="button"
              onClick={onUsePotion}
              className="rpg-btn-green inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[10px] font-bold sm:px-2.5 sm:text-[11px]"
              title="Drink HP Potion (R)"
            >
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="tabular-nums">{hud.potions}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Compact mobile touch joystick positioned cleanly above bottom deck bar */}
      <div
        ref={joyBaseRef}
        className="pointer-events-auto fixed bottom-36 left-3 z-30 flex h-18 w-18 touch-none items-center justify-center rounded-full border-2 border-[#E5B44C]/65 bg-[#2A170C]/55 backdrop-blur-sm md:hidden"
        onPointerDown={(e) => {
          (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
          handleJoyMove(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0) handleJoyMove(e.clientX, e.clientY);
        }}
        onPointerUp={resetJoy}
        onPointerCancel={resetJoy}
      >
        <div
          className="h-8 w-8 rounded-full border-2 border-[#FFE082] bg-[#985E33]/90 shadow-md"
          style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
        />
      </div>
    </div>
  );
}
