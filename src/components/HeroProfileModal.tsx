import { useEffect, useRef, useState } from 'react';
import { Award, Keyboard, RotateCcw, Settings, Shield, Sparkles, Sword, User, Volume2, VolumeX, X } from 'lucide-react';
import { ensureSpritesLoaded, getLoadedSprite, subscribeSpritesLoaded } from '../game/assetLoader';
import { sfx } from '../game/audio';
import {
  FISH_META,
  HERO_TINTS,
  MONSTER_META,
  WEAPON_META,
  getMaxHp,
  getMaxStamina,
  getUnlockedSlots,
  getWeaponDamageBonus,
} from '../game/data';
import { getWeaponLabel, t } from '../game/i18n';
import { AudioPrefs } from '../game/storage';
import { FishId, MonsterSpecies, PlayerSave } from '../game/types';

type ProfileTab = 'profile' | 'settings' | 'controls';

interface HeroProfileModalProps {
  save: PlayerSave;
  audioPrefs: AudioPrefs;
  initialTab?: ProfileTab;
  onUpdate: (next: PlayerSave) => void;
  onAudioChange: (next: AudioPrefs) => void;
  screenShake: boolean;
  onScreenShakeChange: (enabled: boolean) => void;
  onToggleLanguage: () => void;
  onZoom: (delta: number) => number | undefined;
  onReset: () => void;
  onClose: () => void;
}

function HeroPortraitCanvas({ tint, size = 64 }: { tint: string; size?: number }) {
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
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Subtle personal aura behind hero portrait
    const grad = ctx.createRadialGradient(32, 34, 4, 32, 34, 28);
    grad.addColorStop(0, `${tint}66`);
    grad.addColorStop(1, `${tint}00`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    const sprite = getLoadedSprite('hero');
    if (sprite) {
      const ratio = Math.min(54 / sprite.width, 54 / sprite.height);
      const dw = Math.round(sprite.width * ratio);
      const dh = Math.round(sprite.height * ratio);
      ctx.drawImage(sprite, Math.round((64 - dw) / 2), Math.round((64 - dh) / 2), dw, dh);
    }
  }, [tint, tick]);

  return (
    <canvas
      ref={ref}
      width={64}
      height={64}
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
      className="shrink-0"
      aria-hidden="true"
    />
  );
}

export function HeroProfileModal({
  save,
  audioPrefs,
  initialTab = 'profile',
  onUpdate,
  onAudioChange,
  screenShake,
  onScreenShakeChange,
  onToggleLanguage,
  onZoom,
  onReset,
  onClose,
}: HeroProfileModalProps) {
  const tr = (en: string, vi: string) => t(save.language, en, vi);
  const [tab, setTab] = useState<ProfileTab>(initialTab);
  const [nameDraft, setNameDraft] = useState(save.heroName ?? 'Wanderer');
  const [zoom, setZoom] = useState(() => onZoom(0) ?? 1.65);
  const changeZoom = (delta: number) => setZoom(onZoom(delta) ?? zoom);
  const [confirmReset, setConfirmReset] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  };

  const activePet = save.pets.find((p) => p.uid === save.activePetUid) ?? null;
  const mealHp = save.activeMealBuff?.hpBonus ?? 0;
  const maxHp = getMaxHp(save.level, save.cottageLevel, activePet?.bonusHp ?? 0, mealHp);
  const maxStamina = getMaxStamina(save.level);
  const weaponMeta = WEAPON_META[save.weapon];
  const weaponLvl = save.weaponLevels?.[save.weapon] ?? 1;
  const baseAtk = Math.round(
    (weaponMeta.baseDmg + getWeaponDamageBonus(weaponLvl) + (activePet?.bonusDmg ?? 0)) * (1 + (save.level - 1) * 0.12)
  );
  const unlockedSlots = getUnlockedSlots(save.level);
  const moveSpeed = save.weapon === 'bow' ? 231 : 210;
  const blockPct = (save.weapon === 'sword' ? 78 : 72) + (activePet?.species === 'sheep' ? 5 : 0);
  const caughtSpeciesCount = new Set([...(save.caughtSpecies ?? []), ...save.pets.map((p) => p.species)]).size;
  const totalSpecies = (Object.keys(MONSTER_META) as MonsterSpecies[]).length;
  const caughtFishCount = new Set(save.caughtFishSpecies ?? []).size;
  const totalFish = (Object.keys(FISH_META) as FishId[]).length;

  const commitName = () => {
    const clean = nameDraft.trim().slice(0, 18) || 'Wanderer';
    setNameDraft(clean);
    if (clean !== save.heroName) {
      sfx.pickup();
      onUpdate({ ...save, heroName: clean });
      flash(tr(`Renamed to ${clean}`, `Đã đổi tên thành ${clean}`));
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hero profile and settings"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#140E0A]/75 p-3 md:p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="rpg-wood-panel rpg-gold-trim relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl text-[#FFF5DF]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#D9A74A]/35 px-5 py-3.5">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#FFE082]">
              {save.heroName ?? 'Wanderer'} · Lv.{save.level}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rpg-btn-wood inline-flex h-9 w-9 items-center justify-center rounded-lg"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Clean Tabs */}
        <div className="flex items-center gap-1.5 border-b border-[#D9A74A]/25 bg-[#3B2212]/60 px-5 py-2">
          {([
            ['profile', tr('Hero', 'Nhân vật'), User],
            ['settings', tr('Settings', 'Cài đặt'), Settings],
            ['controls', tr('Controls', 'Phím tắt'), Keyboard],
          ] as Array<[ProfileTab, string, typeof User]>).map(([id, label, Icon]) => (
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
          {tab === 'profile' && (
            <>
              {/* Hero Identity Card */}
              <div className="rpg-parchment flex flex-col gap-4 rounded-xl p-4 sm:flex-row sm:items-center">
                <div className="rpg-parchment-inset flex h-20 w-20 shrink-0 items-center justify-center rounded-xl">
                  <HeroPortraitCanvas tint={save.heroTint ?? '#F2C864'} size={68} />
                </div>
                <div className="flex-1 space-y-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-[#7A4E24]" htmlFor="hero-name-input">
                      {tr('Name', 'Tên')}
                    </label>
                    <div className="mt-0.5 flex gap-2">
                      <input
                        id="hero-name-input"
                        type="text"
                        maxLength={18}
                        value={nameDraft}
                        onChange={(e) => setNameDraft(e.target.value)}
                        onBlur={commitName}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitName();
                        }}
                        className="w-full rounded-lg border-2 border-[#8B6037]/50 bg-white/80 px-2.5 py-1.5 text-xs font-bold text-[#2B180A] outline-none focus:border-[#D9A74A]"
                      />
                      <button type="button" onClick={commitName} className="rpg-btn-green shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold">
                        {tr('Save', 'Lưu')}
                      </button>
                    </div>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-[#7A4E24]">{tr('Aura color', 'Màu vòng sáng')}</p>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {HERO_TINTS.map((tint) => {
                        const active = (save.heroTint ?? '#F2C864') === tint.color;
                        return (
                          <button
                            key={tint.id}
                            type="button"
                            onClick={() => {
                              sfx.pickup();
                              onUpdate({ ...save, heroTint: tint.color });
                              flash(tint.label);
                            }}
                            title={tint.label}
                            className={`h-6 w-6 rounded-full border-2 transition-transform ${
                              active ? 'scale-110 border-[#2B180A] ring-2 ring-[#FFE082]' : 'border-white/70 hover:scale-105'
                            }`}
                            style={{ backgroundColor: tint.color }}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Combat Stats */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <div className="rpg-parchment-inset rounded-xl p-3">
                  <p className="text-[10px] font-bold text-[#7A4E24]">{tr('Max HP', 'Máu tối đa')}</p>
                  <p className="text-lg font-extrabold text-[#B63226] tabular-nums">{maxHp} HP</p>
                </div>
                <div className="rpg-parchment-inset rounded-xl p-3">
                  <p className="text-[10px] font-bold text-[#7A4E24]">{tr('Max stamina', 'Thể lực tối đa')}</p>
                  <p className="text-lg font-extrabold text-[#2A7C85] tabular-nums">{maxStamina}</p>
                </div>
                <div className="rpg-parchment-inset rounded-xl p-3">
                  <p className="text-[10px] font-bold text-[#7A4E24]">{tr('Attack', 'Tấn công')}</p>
                  <p className="inline-flex items-center gap-1 text-lg font-extrabold text-[#8A4A10] tabular-nums">
                    <Sword className="h-4 w-4" />{baseAtk}
                  </p>
                </div>
                <div className="rpg-parchment-inset rounded-xl p-3">
                  <p className="text-[10px] font-bold text-[#7A4E24]">{tr('Block', 'Giảm khi đỡ')}</p>
                  <p className="inline-flex items-center gap-1 text-lg font-extrabold text-[#2A5A8A] tabular-nums">
                    <Shield className="h-4 w-4" />{blockPct}%
                  </p>
                </div>
                <div className="rpg-parchment-inset rounded-xl p-3">
                  <p className="text-[10px] font-bold text-[#7A4E24]">{tr('Speed', 'Tốc độ')}</p>
                  <p className="text-lg font-extrabold text-[#3B6B2E] tabular-nums">{moveSpeed}</p>
                </div>
                <div className="rpg-parchment-inset rounded-xl p-3">
                  <p className="text-[10px] font-bold text-[#7A4E24]">{tr('Combo slots', 'Ô combo')}</p>
                  <p className="inline-flex items-center gap-1 text-lg font-extrabold text-[#6E348A] tabular-nums">
                    <Sparkles className="h-4 w-4" />{unlockedSlots}/10
                  </p>
                </div>
              </div>

              {/* Weapon Mastery Passive Note */}
              <div className="rpg-parchment rounded-xl p-3.5 text-xs text-[#4C2F18]">
                <p className="font-extrabold text-[#2B180A]">{getWeaponLabel(save.weapon, save.language)} Lv.{weaponLvl}</p>
                <p className="mt-1">
                  {save.weapon === 'sword'
                    ? tr('Easier to parry, and blocks more damage.', 'Dễ phản đòn hơn và đỡ được nhiều sát thương hơn.')
                    : save.weapon === 'bow'
                      ? tr('+10% movement speed and pet capture rate.', '+10% tốc độ chạy và tỉ lệ thu phục.')
                      : tr('Bloom Heal restores more HP.', 'Bloom Heal hồi nhiều máu hơn.')}
                </p>
              </div>

              {/* Achievements & Collection */}
              <div className="rpg-parchment-inset rounded-xl p-4">
                <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold text-[#4A2C12]">
                  <Award className="h-4 w-4 text-[#B4690E]" /> {tr('Records', 'Thành tích')}
                </h3>
                <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                  <div className="rounded-lg bg-white/60 px-2.5 py-2">
                    <p className="text-[10px] font-bold text-[#7A4E24]">{tr('Monsters defeated', 'Quái đã hạ')}</p>
                    <p className="font-extrabold text-[#2B180A] tabular-nums">{save.monstersDefeated}</p>
                  </div>
                  <div className="rounded-lg bg-white/60 px-2.5 py-2">
                    <p className="text-[10px] font-bold text-[#7A4E24]">{tr('Bosses defeated', 'Boss đã hạ')}</p>
                    <p className="font-extrabold text-[#2B180A] tabular-nums">{save.bossDefeats}</p>
                  </div>
                  <div className="rounded-lg bg-white/60 px-2.5 py-2">
                    <p className="text-[10px] font-bold text-[#7A4E24]">{tr('Parries', 'Phản đòn')}</p>
                    <p className="font-extrabold text-[#2B180A] tabular-nums">{save.perfectBlocks}</p>
                  </div>
                  <div className="rounded-lg bg-white/60 px-2.5 py-2">
                    <p className="text-[10px] font-bold text-[#7A4E24]">{tr('Pet species', 'Loài thú cưng')}</p>
                    <p className="font-extrabold text-[#2B180A] tabular-nums">{caughtSpeciesCount}/{totalSpecies}</p>
                  </div>
                  <div className="rounded-lg bg-white/60 px-2.5 py-2">
                    <p className="text-[10px] font-bold text-[#7A4E24]">{tr('Fish species', 'Loài cá')}</p>
                    <p className="font-extrabold text-[#2B180A] tabular-nums">{caughtFishCount}/{totalFish}</p>
                  </div>
                  <div className="rounded-lg bg-white/60 px-2.5 py-2">
                    <p className="text-[10px] font-bold text-[#7A4E24]">{tr('Days', 'Số ngày')}</p>
                    <p className="font-extrabold text-[#2B180A] tabular-nums">{save.dayCount}</p>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'settings' && (
            <div className="space-y-4">
              <div className="rpg-parchment space-y-4 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-[#2B180A]">{tr('Sound', 'Âm thanh')}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = { ...audioPrefs, muted: !audioPrefs.muted };
                      onAudioChange(next);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                      audioPrefs.muted ? 'bg-[#E05A47] text-white' : 'rpg-btn-green'
                    }`}
                  >
                    {audioPrefs.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    {audioPrefs.muted ? tr('Off', 'Tắt') : tr('On', 'Bật')}
                  </button>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs font-bold text-[#4C2F18] tabular-nums">
                    <span>{tr('Music and ambience', 'Nhạc nền')}</span>
                    <span>{Math.round(audioPrefs.bgmVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(audioPrefs.bgmVolume * 100)}
                    onChange={(e) => onAudioChange({ ...audioPrefs, bgmVolume: Number(e.target.value) / 100 })}
                    className="w-full accent-[#D98A1F]"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs font-bold text-[#4C2F18] tabular-nums">
                    <span>{tr('Effects', 'Hiệu ứng')}</span>
                    <span>{Math.round(audioPrefs.sfxVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(audioPrefs.sfxVolume * 100)}
                    onChange={(e) => onAudioChange({ ...audioPrefs, sfxVolume: Number(e.target.value) / 100 })}
                    className="w-full accent-[#449D4E]"
                  />
                </div>
              </div>

              <div className="rpg-parchment divide-y divide-[#8B6037]/25 rounded-xl px-4 py-1 text-sm font-bold text-[#2B180A]">
                <div className="flex min-h-12 items-center justify-between gap-3">
                  <span>{tr('Language', 'Ngôn ngữ')}</span>
                  <button type="button" onClick={onToggleLanguage} className="rpg-btn-wood rounded-lg px-3 py-1.5 text-xs">
                    {save.language === 'vi' ? 'Tiếng Việt' : 'English'}
                  </button>
                </div>
                <div className="flex min-h-12 items-center justify-between gap-3">
                  <span>{tr('Camera zoom', 'Thu phóng')}</span>
                  <span className="flex items-center gap-2">
                    <button type="button" onClick={() => changeZoom(-0.18)} aria-label={tr('Zoom out', 'Thu nhỏ')} className="rpg-btn-wood w-10 rounded-lg py-1">
                      −
                    </button>
                    <span className="w-11 text-center tabular-nums">{Math.round((zoom / 1.65) * 100)}%</span>
                    <button type="button" onClick={() => changeZoom(0.18)} aria-label={tr('Zoom in', 'Phóng to')} className="rpg-btn-wood w-10 rounded-lg py-1">
                      +
                    </button>
                  </span>
                </div>
                <label className="flex min-h-12 items-center justify-between gap-3">
                  <span>{tr('Screen shake', 'Rung màn hình')}</span>
                  <input
                    type="checkbox"
                    checked={screenShake}
                    onChange={(e) => onScreenShakeChange(e.target.checked)}
                    className="h-5 w-5 accent-[#449D4E]"
                  />
                </label>
              </div>

              <div className="rpg-parchment-inset rounded-xl p-4">
                <p className="text-xs font-extrabold text-[#4A2C12]">{tr('Save data', 'Dữ liệu lưu')}</p>
                <p className="mt-1 text-[11px] text-[#6B4423]">
                  {tr('Your progress is saved automatically in this browser.', 'Tiến trình tự lưu trong trình duyệt này.')}
                </p>
                <div className="mt-3">
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#B33A2E] bg-[#FFF0ED] px-3.5 py-2 text-xs font-bold text-[#9B2F23] hover:bg-[#FFE0DA]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {tr('Start over', 'Chơi lại từ đầu')}
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#9B2F23]">{tr('Erase all progress?', 'Xóa toàn bộ tiến trình?')}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmReset(false);
                          onReset();
                          onClose();
                        }}
                        className="rounded-lg bg-[#C93B2B] px-3 py-1.5 text-xs font-bold text-white"
                      >
                        {tr('Erase', 'Xóa')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="rpg-btn-wood rounded-lg px-3 py-1.5 text-xs font-bold"
                      >
                        {tr('Cancel', 'Hủy')}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'controls' && (
            <div className="rpg-parchment grid grid-cols-1 gap-2 rounded-xl p-4 sm:grid-cols-2">
              {[
                ['WASD / Arrows', tr('Move', 'Di chuyển')],
                ['Left Click', tr('Attack, hold for combo', 'Đánh, giữ để ra combo')],
                ['Right Click / Shift', tr('Block, time it to parry', 'Đỡ, đúng lúc sẽ phản đòn')],
                ['Space', tr('Dash', 'Lướt né')],
                ['F', tr('Throw a Heart Orb', 'Ném Cầu Tim')],
                ['E', tr('Talk, farm, fish', 'Nói chuyện, làm vườn, câu cá')],
                ['Tab', tr('Next pet', 'Đổi thú cưng')],
                ['Q', tr('Next weapon', 'Đổi vũ khí')],
                ['R', tr('Drink a potion', 'Uống bình máu')],
                ['1 – 0', tr('Use a card', 'Dùng thẻ')],
                ['C / P / B', tr('Cards / Pets / Village', 'Thẻ / Thú cưng / Làng')],
                ['M', tr('Map', 'Bản đồ')],
                ['Esc', tr('Close', 'Đóng bảng')],
              ].map(([key, desc]) => (
                <div key={key} className="flex items-center justify-between gap-2 rounded-lg bg-white/60 px-3 py-2 text-xs">
                  <span className="shrink-0 rounded bg-[#3B2518] px-2 py-0.5 font-extrabold text-[#FFE082]">
                    {key}
                  </span>
                  <span className="text-right font-semibold text-[#3B2311]">{desc}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {toast && (
          <div className="pointer-events-none absolute right-0 bottom-4 left-0 flex justify-center px-4">
            <span className="rpg-btn-gold rounded-xl px-4 py-1.5 text-xs font-bold shadow-lg">{toast}</span>
          </div>
        )}
      </div>
    </div>
  );
}
