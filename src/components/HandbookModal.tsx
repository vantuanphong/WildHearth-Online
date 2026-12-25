import { ReactNode, useState } from 'react';
import { sfx } from '../game/audio';
import { Variant } from '../game/bestiary';
import { localize } from '../game/content';
import { ELEMENT_META } from '../game/data';
import { BEASTS, BOSS_FIGHTS, BOSS_IDS, FIGHTS, FINDS, getBossZone, getSlain, isBeastKnown, isKnown } from '../game/handbook';
import { BOSSES } from '../game/bestiary';
import { MOST_HEARTS, TASTES, getHearts } from '../game/friends';
import { getZoneLabel, t } from '../game/i18n';
import { SKILL_NAMES, TEACHERS } from '../game/lessons';
import { FAVOURITE_FOOD } from '../game/pets';
import { JOBS } from '../game/petWork';
import { GUIDE_GOAL, GUIDE_GOLD, claimGuide, isGuideReady } from '../game/ropes';
import { LessonCounts } from '../game/quests';
import { getThingName } from '../game/things';
import { ORES } from '../game/trades';
import { MonsterSpecies, OreId, PetSpecies, PlayerSave, ZoneId } from '../game/types';
import { TOWN_NPCS, getNpcName } from '../game/village';
import { getZoneAt } from '../game/zones';
import { PixelItemIcon, PixelItemKind } from './CardArt';
import { Face } from './Counter';
import { FishBook } from './FishBook';
import { Panel, Section, useNotice } from './Panel';
import { PixelPortrait } from './PixelPortrait';
import { QuestPage } from './QuestPage';

type Page = 'quests' | 'people' | 'beasts' | 'fish' | 'finds';

const TAMEABLE = Object.keys(JOBS) as PetSpecies[];

/** The traveller's notebook. It only knows what its owner has come across. */
export function HandbookModal({ save, counts, onUpdate, onClaimQuest, onClose }: {
  save: PlayerSave; counts: LessonCounts; onUpdate: (next: PlayerSave) => void; onClaimQuest: (id: string) => void; onClose: () => void;
}) {
  const [page, setPage] = useState<Page>('quests');
  const [notice, flash] = useNotice();
  const lang = save.language ?? 'en';
  const tr = (en: string, vi: string) => t(lang, en, vi);
  const met = TOWN_NPCS.filter((n) => isKnown(save, `met_${n.id}`));
  const beasts = BEASTS.filter((b) => isBeastKnown(save, b)).length;
  const places = (zones: ZoneId[]) => zones.map((z) => getZoneLabel(z, lang)).join(', ');

  const tameNotes = (species: PetSpecies, known: boolean) => {
    const caught = save.caughtCount?.[species] ?? 0;
    const paid = (save.guidePaid ?? []).includes(species);
    const [food, job] = [getThingName(FAVOURITE_FOOD[species], lang), JOBS[species].name];
    return (
      <>
        <span className="block">
          {known ? tr(`Loves ${food}. On the farm: ${job[0].toLowerCase()}.`, `Thích ăn ${food}. Ở nông trại: ${job[1].toLowerCase()}.`) : tr(`Loves ${food}.`, `Thích ăn ${food}.`)}
        </span>
        {isGuideReady(save, species) ? (
          <button
            type="button"
            className="btn btn-main mt-1"
            onClick={() => {
              sfx.upgrade();
              onUpdate(claimGuide(save, species));
              flash(tr(`+${GUIDE_GOLD} gold, +1 Silver Rope`, `+${GUIDE_GOLD} vàng, +1 Dây Bạc`));
            }}
          >
            {tr('Take the reward', 'Nhận thưởng')}
          </button>
        ) : (
          <span className="block tabular-nums">
            {paid ? tr(`Caught ${caught}, reward taken`, `Đã bắt ${caught} con, đã nhận thưởng`) : tr(`Caught ${caught}/${GUIDE_GOAL}`, `Đã bắt ${caught}/${GUIDE_GOAL}`)}
          </span>
        )}
      </>
    );
  };

  return (
    <Panel<Page>
      title={tr('Notebook', 'Sổ tay')}
      lang={lang}
      tabs={[
        { id: 'quests', label: tr('To do', 'Việc'), count: save.dailyQuests.filter((q) => !q.claimed && q.progress >= q.target).length },
        { id: 'people', label: tr('People', 'Dân làng') },
        { id: 'beasts', label: tr('Monsters', 'Quái'), count: TAMEABLE.filter((s) => isGuideReady(save, s)).length },
        { id: 'fish', label: tr('Fish', 'Cá') },
        { id: 'finds', label: tr('Things', 'Đồ nhặt') },
      ]}
      tab={page}
      onTab={setPage}
      narrow
      notice={notice}
      onClose={onClose}
    >
      {page === 'quests' && <QuestPage save={save} counts={counts} onTrack={(id) => onUpdate({ ...save, tracked: id })} onClaim={onClaimQuest} />}

      {page === 'people' && (
        <Section title={`${tr('People you know', 'Người quen')} ${met.length}/${TOWN_NPCS.length}`}>
          <ul>
            {met.map((n) => {
              const hearts = getHearts(save, n.id);
              const skill = TEACHERS[n.id];
              const notes = [
                n.hours && tr(`Open ${n.hours[0]}:00 to ${n.hours[1]}:00`, `Mở ${n.hours[0]}:00 tới ${n.hours[1]}:00`),
                skill && tr(`Teaches ${SKILL_NAMES[skill][0]}`, `Dạy ${SKILL_NAMES[skill][1]}`),
                hearts > 0 && tr(`Likes ${TASTES[n.id].likes.map((id) => getThingName(id, 'en')).join(', ')}`, `Thích ${TASTES[n.id].likes.map((id) => getThingName(id, 'vi').toLowerCase()).join(', ')}`),
              ].filter(Boolean);
              return (
                <li key={n.id} className="panel-row">
                  <span className="panel-icon"><Face npc={n} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block"><b>{getNpcName(n, lang)}</b><span className="text-soft">, {tr(...n.role)}, {getZoneLabel(getZoneAt(n.x, n.y), lang)}</span></span>
                    {notes.length > 0 && <span className="text-soft block text-[13px]">{notes.join('. ')}.</span>}
                  </span>
                  <span className="hearts" role="img" aria-label={tr(`${hearts} of ${MOST_HEARTS} hearts`, `${hearts}/${MOST_HEARTS} tim`)}>
                    {Array.from({ length: MOST_HEARTS }, (_, i) => <i key={i} className={i < hearts ? 'on' : ''}>♥</i>)}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="text-soft mt-2 text-sm">
            {met.length < TOWN_NPCS.length
              ? tr('Say hello to somebody and they get a line here. One heart, and you learn what they like.', 'Bắt chuyện với ai thì người đó vào sổ. Được một tim là biết họ thích gì.')
              : tr('You know everybody.', 'Ai bạn cũng quen hết rồi.')}
          </p>
        </Section>
      )}

      {page === 'beasts' && (
        <>
          <Section title={`${tr('Monsters', 'Quái')} ${beasts}/${BEASTS.length}`}>
            <p className="mb-2">{tr(`Catch ${GUIDE_GOAL} of a kind for ${GUIDE_GOLD} gold and a Silver Rope.`, `Bắt đủ ${GUIDE_GOAL} con mỗi loài được thưởng ${GUIDE_GOLD} vàng và 1 Dây Bạc.`)}</p>
            <ul className="book-list">
              {BEASTS.map((b, i) => (
                <BeastLine
                  key={b.id} species={b.species} variant={b.variant} known={isBeastKnown(save, b)} name={tr(...b.name)}
                  about={tr(...FIGHTS[b.species as keyof typeof FIGHTS])}
                  where={`${places(b.zones)}, ${tr('level', 'cấp')} ${b.levels.join('–')}`}
                  slain={getSlain(save, b.id)} tr={tr}
                  // A kind is counted whole, so its cave cousins have no line of their own
                  tame={BEASTS.findIndex((o) => o.species === b.species) === i && b.species in JOBS ? tameNotes(b.species as PetSpecies, isBeastKnown(save, b)) : undefined}
                />
              ))}
            </ul>
          </Section>
          <Section title={tr('The big ones', 'Quái trùm')}>
            <ul className="book-list">
              {BOSS_IDS.map((id) => {
                const { species, name, weak } = BOSSES[id];
                const slain = getSlain(save, `boss_${id}`);
                return (
                  <BeastLine
                    key={id} species={species} variant={id === 'cavern' ? 'ember' : id === 'frost' ? 'frost' : undefined} known={slain > 0} name={tr(...name)}
                    about={<>{tr(...BOSS_FIGHTS[id])}{weak && <> {tr(`Weak to ${ELEMENT_META[weak].name}.`, `Sợ hệ ${localize(ELEMENT_META[weak].name, 'vi')}.`)}</>}</>}
                    where={places([getBossZone(id)])} slain={slain} tr={tr}
                  />
                );
              })}
            </ul>
          </Section>
        </>
      )}

      {page === 'fish' && <FishBook save={save} />}

      {page === 'finds' && FINDS.map(({ title, items }) => (
        <Section key={title[0]} title={`${tr(...title)} ${items.filter((i) => isKnown(save, i.id)).length}/${items.length}`}>
          <ul className="fish-book">
            {items.map(({ id, where }) => {
              const known = isKnown(save, id);
              const ore = id.startsWith('ore_') ? (id.slice(4) as OreId) : null;
              return (
                <li key={id} className={known ? '' : 'fish-unseen'}>
                  <PixelItemIcon kind={(ore ?? id) as PixelItemKind} />
                  <b className="book-name">{known ? (ore ? tr(...ORES[ore].name) : getThingName(id, lang)) : '???'}</b>
                  <span className="text-soft">{tr(...where)}</span>
                </li>
              );
            })}
          </ul>
        </Section>
      ))}
    </Panel>
  );
}

function BeastLine({ species, variant, known, name, about, where, slain, tame, tr }: {
  species: MonsterSpecies; variant?: Variant; known: boolean; name: string; about: ReactNode; where: string; slain: number; tame?: ReactNode; tr: (en: string, vi: string) => string;
}) {
  return (
    <li className={known ? '' : 'book-unseen'}>
      <PixelPortrait species={species} variant={variant} tamed={false} size={52} />
      <span className="min-w-0">
        <b>{known ? name : '???'}</b>
        {slain > 0 && <span className="text-soft tabular-nums">, {tr(`beaten ${slain} times`, `đã hạ ${slain} lần`)}</span>}
        {known && <span className="block">{about}</span>}
        <span className="text-soft block">{where}</span>
        {tame}
      </span>
    </li>
  );
}
