import { useState } from 'react';
import { sfx } from '../game/audio';
import { localize } from '../game/content';
import {
  CROP_META, FISH_META, MONSTER_HABITATS, MONSTER_META, PET_EVOLUTION_REQUIREMENTS, PET_EVOLVED_META,
} from '../game/data';
import { FRUITS, FRUIT_META, readFruits } from '../game/fruit';
import { t } from '../game/i18n';
import { CaughtPet, CropId, FishId, FruitId, MonsterSpecies, PlayerSave } from '../game/types';
import { PixelItemIcon } from './CardArt';
import { Panel, Row, useNotice } from './Panel';
import { PixelPortrait } from './PixelPortrait';

interface PetsModalProps {
  save: PlayerSave;
  onUpdate: (next: PlayerSave) => void;
  onEvolvePet: (petUid: string) => void;
  onClose: () => void;
}

type FoodChoice = { kind: 'crop'; id: CropId } | { kind: 'fish'; id: FishId } | { kind: 'fruit'; id: FruitId };

const CROP_BOND: Record<CropId, number> = { moon_berry: 25, gold_shroom: 35, ember_flower: 45, moss_fruit: 60 };
const CROPS = Object.keys(CROP_META) as CropId[];
const FISHES = Object.keys(FISH_META) as FishId[];
const SPECIES = Object.keys(MONSTER_META) as MonsterSpecies[];

export function PetsModal({ save, onUpdate, onEvolvePet, onClose }: PetsModalProps) {
  const lang = save.language ?? 'en';
  const tr = (en: string, vi: string) => t(lang, en, vi);
  const [tab, setTab] = useState<'roster' | 'collection'>('roster');
  const [notice, flash] = useNotice();
  const [selectedUid, setSelectedUid] = useState(save.activePetUid ?? save.pets[0]?.uid ?? null);
  const pet = save.pets.find((p) => p.uid === selectedUid) ?? save.pets[0] ?? null;

  const updatePet = (uid: string, patch: Partial<CaughtPet>, extra: Partial<PlayerSave> = {}) =>
    onUpdate({ ...save, ...extra, pets: save.pets.map((p) => (p.uid === uid ? { ...p, ...patch } : p)) });

  const rename = (target: CaughtPet, draft: string) => {
    const nickname = draft.trim().slice(0, 18) || localize(MONSTER_META[target.species].name, lang);
    if (nickname === target.nickname) return;
    updatePet(target.uid, { nickname });
    sfx.pickup();
  };

  const feed = (target: CaughtPet, food: FoodChoice) => {
    const gain = food.kind === 'crop' ? CROP_BOND[food.id] : food.kind === 'fruit' ? FRUIT_META[food.id].bond : FISH_META[food.id].petXp;
    const total = target.bond + gain;
    const levels = Math.floor(total / 100);
    sfx.catchSuccess();
    updatePet(
      target.uid,
      {
        level: target.level + levels,
        bond: total % 100,
        bonusDmg: target.bonusDmg + levels * 3,
        bonusHp: target.bonusHp + levels * 10,
      },
      food.kind === 'crop'
        ? { harvested: { ...save.harvested, [food.id]: save.harvested[food.id] - 1 } }
        : food.kind === 'fruit'
        ? { fruits: { ...readFruits(save.fruits), [food.id]: (save.fruits?.[food.id] ?? 0) - 1 } }
        : { fishCaught: { ...save.fishCaught, [food.id]: save.fishCaught[food.id] - 1 } }
    );
    flash(
      levels > 0
        ? tr(`${target.nickname} reached Lv.${target.level + levels}`, `${target.nickname} lên Lv.${target.level + levels}`)
        : tr(`Bond +${gain}`, `Thân thiết +${gain}`)
    );
  };

  const foods: Array<{ food: FoodChoice; name: string; qty: number; bond: number }> = [
    ...CROPS.map((id) => ({
      food: { kind: 'crop' as const, id }, name: CROP_META[id].name, qty: save.harvested[id] ?? 0, bond: CROP_BOND[id],
    })),
    ...FRUITS.map((id) => ({
      food: { kind: 'fruit' as const, id }, name: FRUIT_META[id].name, qty: save.fruits?.[id] ?? 0, bond: FRUIT_META[id].bond,
    })),
    ...FISHES.map((id) => ({
      food: { kind: 'fish' as const, id }, name: FISH_META[id].name, qty: save.fishCaught[id] ?? 0, bond: FISH_META[id].petXp,
    })),
  ].filter((f) => f.qty > 0);

  const caught = new Set([...(save.caughtSpecies ?? []), ...save.pets.map((p) => p.species)]);

  const renderPet = (p: CaughtPet) => {
    const evo = PET_EVOLVED_META[p.species];
    const stage = p.evolutionStage ?? 0;
    const next = stage < 2 ? PET_EVOLUTION_REQUIREMENTS[(stage + 1) as 1 | 2] : null;
    const canEvolve = next !== null && p.level >= next.reqLevel && p.bond >= next.reqBond;
    const isActive = save.activePetUid === p.uid;
    return (
      <div className="min-w-0 flex-1">
        <div className="flex items-end gap-4">
          <span className="panel-icon h-24 w-24">
            <PixelPortrait species={p.species} variant={p.variant} size={76} />
          </span>
          <div className="min-w-0 flex-1">
            <input
              key={p.uid + p.nickname}
              type="text"
              maxLength={18}
              defaultValue={p.nickname}
              aria-label={tr('Name', 'Tên')}
              onBlur={(e) => rename(p, e.target.value)}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === 'Enter') e.currentTarget.blur();
              }}
              className="panel-input font-display w-full text-2xl"
            />
            <p className="text-soft mt-1 text-sm">
              {(lang === 'vi' ? evo.titlesVi : evo.titles)[stage]}, Lv.{p.level}
            </p>
          </div>
        </div>

        <p className="mt-4">{(lang === 'vi' ? evo.skillsVi : evo.skills)[stage]}</p>
        <p className="mt-1 font-bold tabular-nums">
          {tr(`You get +${p.bonusDmg} damage and +${p.bonusHp} HP`, `Bạn được +${p.bonusDmg} sát thương, +${p.bonusHp} máu`)}
        </p>

        <div className="mt-4 flex justify-between text-sm font-bold">
          <span>{tr('Bond', 'Thân thiết')}</span>
          <span className="tabular-nums">{p.bond}/100</span>
        </div>
        <div className="hud-bar mt-1 h-3">
          <div className="h-full bg-[#D8567A]" style={{ width: `${p.bond}%` }} />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className="btn"
            disabled={isActive}
            onClick={() => {
              sfx.pickup();
              onUpdate({ ...save, activePetUid: p.uid });
            }}
          >
            {isActive ? tr('With you', 'Đang đi cùng') : tr('Take along', 'Cho đi cùng')}
          </button>
          {next && (
            <button type="button" className="btn btn-main" disabled={!canEvolve} onClick={() => onEvolvePet(p.uid)}>
              {canEvolve
                ? tr('Evolve', 'Tiến hóa')
                : tr(`Evolves at Lv.${next.reqLevel}, bond ${next.reqBond}`, `Tiến hóa khi Lv.${next.reqLevel}, thân thiết ${next.reqBond}`)}
            </button>
          )}
        </div>

        <h3 className="font-display mt-6 mb-2 text-2xl leading-none">{tr('Feed', 'Cho ăn')}</h3>
        {foods.length === 0 ? (
          <p className="text-soft text-sm">
            {tr('Nothing to feed yet. Harvest a crop or catch a fish first.', 'Chưa có gì để cho ăn. Thu hoạch hoặc câu cá trước nhé.')}
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {foods.map(({ food, name, qty, bond }) => (
              <button
                key={food.id}
                type="button"
                className="hud-slot"
                onClick={() => feed(p, food)}
                title={`${localize(name, lang)}: ${tr('bond', 'thân thiết')} +${bond}`}
                aria-label={`${localize(name, lang)} +${bond}`}
              >
                <PixelItemIcon kind={food.id} className="hud-glyph" />
                <span className="hud-count">{qty}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <Panel
      title={tr('Pets', 'Thú cưng')}
      lang={lang}
      tabs={[
        { id: 'roster', label: tr('Yours', 'Của bạn') },
        { id: 'collection', label: `${tr('Field guide', 'Sổ tay')} ${caught.size}/${SPECIES.length}` },
      ]}
      tab={tab}
      onTab={setTab}
      notice={notice}
      narrow
      onClose={onClose}
    >
      {tab === 'roster' && (
        <div className="flex flex-col gap-5 sm:flex-row">
          <div className="flex shrink-0 flex-wrap content-start gap-1.5 sm:w-[172px]">
            {save.pets.map((p) => (
              <button
                key={p.uid}
                type="button"
                onClick={() => setSelectedUid(p.uid)}
                aria-pressed={p.uid === pet?.uid}
                aria-label={p.nickname}
                title={p.nickname}
                className={`hud-slot ${p.uid === pet?.uid ? 'hud-slot-next' : ''}`}
              >
                <PixelPortrait species={p.species} variant={p.variant} size={38} />
                {p.uid === save.activePetUid && <span className="absolute top-1 left-1 h-2.5 w-2.5 border-2 border-[#2A170C] bg-[#6FA85A]" />}
              </button>
            ))}
          </div>
          {pet ? renderPet(pet) : <p>{tr('No pets yet.', 'Chưa có thú cưng.')}</p>}
        </div>
      )}

      {tab === 'collection' && (
        <ul>
          {SPECIES.map((species) => {
            const known = caught.has(species);
            return (
              <Row
                key={species}
                icon={
                  <span className={known ? '' : 'brightness-0 opacity-50'}>
                    <PixelPortrait species={species} size={36} />
                  </span>
                }
                name={known ? localize(MONSTER_META[species].name, lang) : '???'}
                detail={localize(MONSTER_HABITATS[species], lang)}
              >
                <span className="text-soft text-right text-sm">{known && localize(MONSTER_META[species].role, lang)}</span>
              </Row>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
