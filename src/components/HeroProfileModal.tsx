import { useState } from 'react';
import { sfx } from '../game/audio';
import { NAMELESS, localize } from '../game/content';
import { FISH_META, HERO_TINTS, getUnlockedSlots, getWeaponDamageBonus } from '../game/data';
import { JOBS } from '../game/petWork';
import { NO_STATS, STAT_META, StatId, getFreePoints, getHeroMaxHp, getHeroMaxStamina, getResetCost, getStatBonus } from '../game/stats';
import { t } from '../game/i18n';
import { getHeld } from '../game/weapons';
import { PlayerSave } from '../game/types';
import { readLook } from '../game/heroLook';
import { HeroMaker } from './HeroMaker';
import { HeroPortrait } from './HeroPortrait';
import { GearTab } from './GearTab';
import { hasChoiceLeft } from '../game/trades';
import { TradesTab } from './TradesTab';
import { Line, Panel, Section, useNotice } from './Panel';

type ProfileTab = 'gear' | 'profile' | 'trades';

interface HeroProfileModalProps {
  save: PlayerSave;
  onUpdate: (next: PlayerSave) => void;
  onClose: () => void;
}

export function HeroProfileModal({ save, onUpdate, onClose }: HeroProfileModalProps) {
  const lang = save.language ?? 'en';
  const tr = (en: string, vi: string) => t(lang, en, vi);
  const [tab, setTab] = useState<ProfileTab>('gear');
  const [dyeing, setDyeing] = useState(false);
  const [notice, flash] = useNotice();
  const pet = save.pets.find((p) => p.uid === save.activePetUid);
  const weaponLevel = save.weaponLevels?.[save.weapon] ?? 1;
  const attack = Math.round(
    (getHeld(save).dmg + getWeaponDamageBonus(weaponLevel) + (pet?.bonusDmg ?? 0)) * (1 + (save.level - 1) * 0.12) * getStatBonus(save).damage * (getHeld(save).heavy?.power ?? 1)
  );
  const block = (save.weapon === 'sword' ? 78 : 72) + (pet?.species === 'sheep' ? 5 : 0);
  const species = new Set([...(save.caughtSpecies ?? []), ...save.pets.map((p) => p.species)]).size;

  const rename = (draft: string) => {
    const heroName = draft.trim().slice(0, 18) || tr(...NAMELESS);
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

  if (dyeing) {
    return (
      <HeroMaker
        lang={lang}
        look={readLook(save.look)}
        clothes={save.worn}
        onDone={(look) => {
          onUpdate({ ...save, look });
          setDyeing(false);
        }}
        onClose={() => setDyeing(false)}
      />
    );
  }

  return (
    <Panel
      title={tr('Hero', 'Nhân vật')}
      lang={lang}
      tabs={[
        { id: 'gear', label: tr('Gear', 'Trang bị') },
        { id: 'profile', label: `${tr('Stats', 'Chỉ số')}${free > 0 ? ' (!)' : ''}` },
        { id: 'trades', label: `${tr('Trades', 'Nghề')}${hasChoiceLeft(save) ? ' (!)' : ''}` },
      ]}
      tab={tab}
      onTab={setTab}
      middling
      notice={notice}
      onClose={onClose}
    >
      {tab === 'gear' && <GearTab save={save} onUpdate={onUpdate} onDye={() => setDyeing(true)} flash={flash} />}

      {tab === 'profile' && (
        <>
          <div className="mb-6 flex items-end gap-4">
            <span className="panel-icon h-24 w-24 p-1">
              <HeroPortrait look={save.look} worn={save.worn} />
            </span>
            <div className="min-w-0 flex-1">
              <input
                type="text"
                maxLength={18}
                defaultValue={save.heroName ?? tr(...NAMELESS)}
                aria-label={tr('Name', 'Tên')}
                onBlur={(e) => rename(e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === 'Enter') e.currentTarget.blur();
                }}
                className="panel-input font-display w-full text-2xl"
              />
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
              <Line label={`${tr('Attack', 'Tấn công')}, ${getHeld(save).name[lang === 'vi' ? 1 : 0].toLowerCase()} Lv.${weaponLevel}`}>{attack}</Line>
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

      {tab === 'trades' && <TradesTab save={save} onUpdate={onUpdate} />}

    </Panel>
  );
}
