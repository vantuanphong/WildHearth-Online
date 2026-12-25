import { ReactNode, useRef, useState } from 'react';
import { sfx } from '../game/audio';
import { localize } from '../game/content';
import { FISH_META, HERO_TINTS, WEAPON_META, getUnlockedSlots, getWeaponDamageBonus } from '../game/data';
import { JOBS } from '../game/petWork';
import { NO_STATS, STAT_META, StatId, getFreePoints, getHeroMaxHp, getHeroMaxStamina, getResetCost, getStatBonus } from '../game/stats';
import { getWeaponLabel, t } from '../game/i18n';
import { AudioPrefs } from '../game/storage';
import { PlayerSave } from '../game/types';
import { readLook } from '../game/heroLook';
import { HeroMaker } from './HeroMaker';
import { HeroPortrait } from './HeroPortrait';
import { hasChoiceLeft } from '../game/trades';
import { TradesTab } from './TradesTab';
import { FishBook } from './FishBook';
import { Panel, Section, useNotice } from './Panel';

type ProfileTab = 'profile' | 'trades' | 'fish' | 'settings' | 'controls';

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
  /** Takes the text of a save file; false when it is not one. */
  onImport: (text: string) => boolean;
  onClose: () => void;
}

const DEFAULT_ZOOM = 1.65;

function Line({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="panel-row min-h-12 justify-between">
      <span>{label}</span>
      <span className="flex items-center gap-2 text-right font-bold tabular-nums">{children}</span>
    </div>
  );
}

export function HeroProfileModal({
  save, audioPrefs, initialTab = 'profile', onUpdate, onAudioChange, screenShake, onScreenShakeChange, onToggleLanguage, onZoom, onReset, onImport, onClose,
}: HeroProfileModalProps) {
  const lang = save.language ?? 'en';
  const tr = (en: string, vi: string) => t(lang, en, vi);
  const [tab, setTab] = useState<ProfileTab>(initialTab);
  const [zoom, setZoom] = useState(() => onZoom(0) ?? DEFAULT_ZOOM);
  const [confirmReset, setConfirmReset] = useState(false);
  const [dyeing, setDyeing] = useState(false);
  const [found, setFound] = useState<string | null>(null);
  const [notice, flash] = useNotice();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const exportSave = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(save)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `wildhearth-day${save.dayCount}-lv${save.level}.json`;
    link.click();
    URL.revokeObjectURL(url);
    flash(tr('Save file downloaded', 'Đã tải bản lưu về máy'));
  };

  const pet = save.pets.find((p) => p.uid === save.activePetUid);
  const weaponLevel = save.weaponLevels?.[save.weapon] ?? 1;
  const attack = Math.round(
    (WEAPON_META[save.weapon].baseDmg + getWeaponDamageBonus(weaponLevel) + (pet?.bonusDmg ?? 0)) * (1 + (save.level - 1) * 0.12) * getStatBonus(save).damage
  );
  const block = (save.weapon === 'sword' ? 78 : 72) + (pet?.species === 'sheep' ? 5 : 0);
  const species = new Set([...(save.caughtSpecies ?? []), ...save.pets.map((p) => p.species)]).size;

  const rename = (draft: string) => {
    const heroName = draft.trim().slice(0, 18) || 'Wayfarer';
    if (heroName === save.heroName) return;
    sfx.pickup();
    onUpdate({ ...save, heroName });
  };
  const stats = save.stats ?? NO_STATS;
  const free = getFreePoints(save);
  const spent = stats.str + stats.vit + stats.agi + stats.spi;
  const resetCost = getResetCost(save.level);
  const addPoint = (id: StatId) => {
    sfx.upgrade();
    onUpdate({ ...save, stats: { ...stats, [id]: stats[id] + 1 } });
  };
  const resetStats = () => {
    sfx.pickup();
    onUpdate({ ...save, gold: save.gold - resetCost, stats: { ...NO_STATS } });
  };
  const changeZoom = (delta: number) => setZoom(onZoom(delta) ?? zoom);

  const volume = (label: string, key: 'bgmVolume' | 'sfxVolume') => (
    <Line label={label}>
      <input
        type="range"
        min={0}
        max={100}
        aria-label={label}
        value={Math.round(audioPrefs[key] * 100)}
        onChange={(e) => onAudioChange({ ...audioPrefs, [key]: Number(e.target.value) / 100 })}
        className="h-8 w-32 accent-[#C8702A] sm:w-52"
      />
      <span className="w-11">{Math.round(audioPrefs[key] * 100)}%</span>
    </Line>
  );

  if (dyeing) {
    return (
      <HeroMaker
        lang={lang}
        look={readLook(save.look)}
        onDone={(look) => {
          onUpdate({ ...save, look });
          setDyeing(false);
        }}
        onClose={() => setDyeing(false)}
      />
    );
  }

  const pad: Array<[string, string]> = [
    ['A', tr('Talk, farm, pick; jump when there is nothing to use', 'Nói chuyện, làm vườn, chọn; không có gì để dùng thì nhảy')],
    ['X', tr('Attack, hold for a combo', 'Đánh, giữ để ra combo')],
    ['B', tr('Dash, or go back', 'Lướt né, hoặc quay lại')],
    ['Y', tr('Tie up and feed a worn-out monster, give a gift; otherwise Falling Bell or Still Breath', 'Trói và cho quái ăn, tặng quà; không có gì thì ra Chuông Rơi, Tĩnh Tức')],
    ['LT', tr('Block', 'Đỡ')],
    ['RT', tr('Drink a potion', 'Uống bình máu')],
    ['LB', tr('Next weapon, tab to the left', 'Đổi vũ khí, sang mục bên trái')],
    ['RB', tr('Next pet, tab to the right', 'Đổi thú cưng, sang mục bên phải')],
    ['D-pad', tr('Cards 1 to 4', 'Thẻ 1 tới 4')],
    ['Start', tr('Bag', 'Túi đồ')],
    ['Back', tr('Map', 'Bản đồ')],
    ['L3 / R3', tr('Next rope or food / Pets', 'Đổi dây, đổi món / Thú cưng')],
  ];
  const keys: Array<[string, string]> = [
    ['W A S D', tr('Move', 'Di chuyển')],
    [tr('Left mouse', 'Chuột trái'), tr('Attack, hold for a combo', 'Đánh, giữ để ra combo')],
    [tr('Right mouse', 'Chuột phải'), tr('Block, time it to parry', 'Đỡ, đúng lúc sẽ phản đòn')],
    ['Space', tr('Dash', 'Lướt né')],
    ['V', tr('Jump; again in the air to go higher, up onto roofs', 'Nhảy; bấm lần nữa trên không để lên cao hơn, lên được mái nhà')],
    ['X', tr('In the air: Falling Bell. On the ground: Still Breath', 'Trên không: Chuông Rơi. Dưới đất: Tĩnh Tức')],
    ['1 - 0', tr('Use a card', 'Dùng thẻ')],
    ['Q', tr('Next weapon', 'Đổi vũ khí')],
    ['E', tr('Talk, farm, fish', 'Nói chuyện, làm vườn, câu cá')],
    ['F', tr('Tie up and feed a worn-out monster, give a gift', 'Trói và cho quái ăn, tặng quà')],
    ['G', tr('Next rope, food or bait', 'Đổi dây, món ăn, mồi câu')],
    ['R', tr('Drink a potion', 'Uống bình máu')],
    ['Tab', tr('Next pet', 'Đổi thú cưng')],
    ['H', tr('Ride your pet, get off', 'Cưỡi thú, xuống')],
    ['M', tr('Map', 'Bản đồ')],
    ['I', tr('Bag', 'Túi đồ')],
    ['C', tr('Skill cards', 'Thẻ kỹ năng')],
    ['P', tr('Pets', 'Thú cưng')],
    ['B', tr('Village', 'Làng')],
  ];

  return (
    <Panel
      title={tab === 'settings' ? tr('Settings', 'Cài đặt') : tab === 'controls' ? tr('Keys', 'Phím tắt') : tr('Hero', 'Nhân vật')}
      lang={lang}
      tabs={[
        { id: 'profile', label: tr('Hero', 'Nhân vật') },
        { id: 'trades', label: `${tr('Trades', 'Nghề')}${hasChoiceLeft(save) ? ' (!)' : ''}` },
        { id: 'fish', label: tr('Fish', 'Sổ cá') },
        { id: 'settings', label: tr('Settings', 'Cài đặt') },
        { id: 'controls', label: tr('Keys', 'Phím tắt') },
      ]}
      tab={tab}
      onTab={setTab}
      narrow
      notice={notice}
      onClose={onClose}
    >
      {tab === 'profile' && (
        <>
          <div className="mb-6 flex items-end gap-4">
            <span className="panel-icon h-24 w-24 p-1">
              <HeroPortrait look={save.look} />
            </span>
            <div className="min-w-0 flex-1">
              <input
                type="text"
                maxLength={18}
                defaultValue={save.heroName ?? 'Wayfarer'}
                aria-label={tr('Name', 'Tên')}
                onBlur={(e) => rename(e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === 'Enter') e.currentTarget.blur();
                }}
                className="panel-input font-display w-full text-2xl"
              />
              <button type="button" className="btn mt-2" onClick={() => setDyeing(true)}>
                {tr('Hair, skin and clothes', 'Đổi màu tóc, da, áo')}
              </button>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-soft mr-1 text-sm">{tr('Aura', 'Vòng sáng')}</span>
                {HERO_TINTS.map((tint) => (
                  <button
                    key={tint.id}
                    type="button"
                    aria-label={localize(tint.label, lang)}
                    title={localize(tint.label, lang)}
                    aria-pressed={(save.heroTint ?? HERO_TINTS[0].color) === tint.color}
                    onClick={() => {
                      sfx.pickup();
                      onUpdate({ ...save, heroTint: tint.color });
                    }}
                    className="h-8 w-8 shrink-0 border-2 border-[#C9A56B] aria-pressed:border-[3px] aria-pressed:border-[#2A170C]"
                    style={{ backgroundColor: tint.color }}
                  />
                ))}
              </div>
            </div>
          </div>
          <Section title={free > 0 ? tr(`Stats, ${free} points to spend`, `Chỉ số, còn ${free} điểm`) : tr('Stats', 'Chỉ số')}>
            {(Object.keys(STAT_META) as StatId[]).map((id) => (
              <Line
                key={id}
                label={
                  <>
                    {tr(...STAT_META[id].name)}
                    <span className="text-soft block text-sm">{tr(...STAT_META[id].effect)}</span>
                  </>
                }
              >
                <span className="font-display w-8 text-right text-2xl">{stats[id]}</span>
                <button
                  type="button"
                  className="btn btn-square"
                  disabled={free <= 0}
                  aria-label={tr(`Add a point to ${STAT_META[id].name[0]}`, `Cộng điểm ${STAT_META[id].name[1]}`)}
                  onClick={() => addPoint(id)}
                >
                  +
                </button>
              </Line>
            ))}
            {spent > 0 && (
              <Line label={tr('Take all points back', 'Lấy lại toàn bộ điểm')}>
                <button type="button" className="btn" disabled={save.gold < resetCost} onClick={resetStats}>
                  {resetCost} {tr('gold', 'vàng')}
                </button>
              </Line>
            )}
          </Section>
          <div className="mt-6 grid gap-x-10 sm:grid-cols-2">
            <Section title={`Lv.${save.level}`}>
              <Line label={tr('Health', 'Máu')}>
                {getHeroMaxHp(save)}
              </Line>
              <Line label={tr('Stamina', 'Thể lực')}>{getHeroMaxStamina(save)}</Line>
              <Line label={`${tr('Attack', 'Tấn công')}, ${getWeaponLabel(save.weapon, lang).toLowerCase()} Lv.${weaponLevel}`}>{attack}</Line>
              <Line label={tr('Crit chance', 'Chí mạng')}>{10 + getStatBonus(save).crit}%</Line>
              <Line label={tr('Damage blocked', 'Sát thương đỡ được')}>{block}%</Line>
              <Line label={tr('Card slots', 'Ô thẻ')}>{getUnlockedSlots(save.level)}/10</Line>
            </Section>
            <Section title={tr('So far', 'Đã làm được')}>
              <Line label={tr('Monsters defeated', 'Quái đã hạ')}>{save.monstersDefeated}</Line>
              <Line label={tr('Bosses defeated', 'Boss đã hạ')}>
                {save.bossDefeats + (save.cavernBossDefeats ?? 0) + (save.frostBossDefeats ?? 0) + (save.nightMiniBossDefeats ?? 0) + (save.hawkDefeats ?? 0)}
              </Line>
              <Line label={tr('Parries', 'Phản đòn')}>{save.perfectBlocks}</Line>
              <Line label={tr('Pet species', 'Loài thú cưng')}>
                {species}/{Object.keys(JOBS).length}
              </Line>
              <Line label={tr('Fish species', 'Loài cá')}>
                {new Set(save.caughtFishSpecies ?? []).size}/{Object.keys(FISH_META).length}
              </Line>
            </Section>
          </div>
        </>
      )}

      {tab === 'settings' && (
        <>
          <Line label={tr('Language', 'Ngôn ngữ')}>
            <button type="button" className="btn btn-choice" aria-pressed={lang === 'vi'} onClick={() => lang !== 'vi' && onToggleLanguage()}>
              Tiếng Việt
            </button>
            <button type="button" className="btn btn-choice" aria-pressed={lang === 'en'} onClick={() => lang !== 'en' && onToggleLanguage()}>
              English
            </button>
          </Line>
          <Line label={tr('Camera zoom', 'Thu phóng')}>
            <button type="button" className="btn btn-square" onClick={() => changeZoom(-0.18)} aria-label={tr('Zoom out', 'Thu nhỏ')}>
              −
            </button>
            <span className="w-12 text-center">{Math.round((zoom / DEFAULT_ZOOM) * 100)}%</span>
            <button type="button" className="btn btn-square" onClick={() => changeZoom(0.18)} aria-label={tr('Zoom in', 'Phóng to')}>
              +
            </button>
          </Line>
          <Line label={tr('Screen shake', 'Rung màn hình')}>
            <input
              type="checkbox"
              checked={screenShake}
              aria-label={tr('Screen shake', 'Rung màn hình')}
              onChange={(e) => onScreenShakeChange(e.target.checked)}
              className="h-6 w-6 accent-[#C8702A]"
            />
          </Line>
          <Line label={tr('Sound', 'Âm thanh')}>
            <input
              type="checkbox"
              checked={!audioPrefs.muted}
              aria-label={tr('Sound', 'Âm thanh')}
              onChange={(e) => onAudioChange({ ...audioPrefs, muted: !e.target.checked })}
              className="h-6 w-6 accent-[#C8702A]"
            />
          </Line>
          {volume(tr('Music', 'Nhạc'), 'bgmVolume')}
          {volume(tr('Effects', 'Hiệu ứng'), 'sfxVolume')}
          <h3 className="font-display mt-6 text-2xl leading-none">{tr('Save file', 'Bản lưu')}</h3>
          <p className="text-soft mt-1 mb-2 text-sm">
            {tr('The game saves itself in this browser. Keep a file too, in case the browser is cleared or you change computers.', 'Game tự lưu trong trình duyệt này. Nên giữ thêm một file, phòng khi xóa dữ liệu trình duyệt hoặc đổi máy.')}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {found ? (
              <>
                <span className="w-full font-bold">{tr('Replace the game you are playing with the one in the file?', 'Thay game đang chơi bằng bản trong file?')}</span>
                <button type="button" className="btn btn-danger" onClick={() => {
                  if (!onImport(found)) flash(tr('That file is not a WildHearth save', 'File này không phải bản lưu của game'));
                  setFound(null);
                }}>
                  {tr('Replace', 'Thay luôn')}
                </button>
                <button type="button" className="btn" onClick={() => setFound(null)}>{tr('Never mind', 'Thôi')}</button>
              </>
            ) : (
              <>
                <button type="button" className="btn" onClick={exportSave}>{tr('Download', 'Tải về máy')}</button>
                <button type="button" className="btn" onClick={() => fileRef.current?.click()}>{tr('Open a file', 'Mở file đã lưu')}</button>
              </>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              aria-label={tr('Save file', 'Bản lưu')}
              onChange={async (e) => {
                const input = e.target;
                const text = await input.files?.[0]?.text();
                input.value = '';
                if (text) setFound(text);
              }}
            />
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {confirmReset ? (
              <>
                <span className="w-full font-bold">{tr('This erases your whole save.', 'Toàn bộ tiến trình sẽ bị xóa.')}</span>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => {
                    onReset();
                    onClose();
                  }}
                >
                  {tr('Erase and start over', 'Xóa và chơi lại')}
                </button>
                <button type="button" className="btn" onClick={() => setConfirmReset(false)}>
                  {tr('Keep playing', 'Chơi tiếp')}
                </button>
              </>
            ) : (
              <button type="button" className="btn" onClick={() => setConfirmReset(true)}>
                {tr('Start over', 'Chơi lại từ đầu')}
              </button>
            )}
          </div>
        </>
      )}

      {tab === 'trades' && <TradesTab save={save} onUpdate={onUpdate} />}

      {tab === 'fish' && <FishBook save={save} />}

      {tab === 'controls' && (
        <>
        <div className="grid gap-x-10 sm:grid-cols-2">
          {keys.map(([key, action]) => (
            <Line key={key} label={action}>
              <kbd className="hud-kbd">{key}</kbd>
            </Line>
          ))}
        </div>
        <h3 className="font-display mt-6 mb-1 text-2xl leading-none">{tr('Controller', 'Tay cầm')}</h3>
        <div className="grid gap-x-10 sm:grid-cols-2">
          {pad.map(([key, action]) => (
            <Line key={key} label={action}>
              <kbd className="hud-kbd">{key}</kbd>
            </Line>
          ))}
        </div>
        </>
      )}
    </Panel>
  );
}
