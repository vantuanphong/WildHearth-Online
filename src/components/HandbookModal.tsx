import { ReactNode, useState } from 'react';
import { Variant } from '../game/bestiary';
import { localize } from '../game/content';
import { ELEMENT_META } from '../game/data';
import { BEASTS, BOSS_FIGHTS, BOSS_IDS, FIGHTS, FINDS, getBossZone, getSlain, isBeastKnown, isKnown } from '../game/handbook';
import { BOSSES } from '../game/bestiary';
import { MOST_HEARTS, TASTES, getHearts } from '../game/friends';
import { getQuestTitle, getZoneLabel, t } from '../game/i18n';
import { SKILL_NAMES, TEACHERS } from '../game/lessons';
import { getThingName } from '../game/things';
import { ORES } from '../game/trades';
import { MonsterSpecies, OreId, PlayerSave, ZoneId } from '../game/types';
import { TOWN_NPCS } from '../game/village';
import { getZoneAt } from '../game/zones';
import { PixelItemIcon, PixelItemKind } from './CardArt';
import { Face } from './Counter';
import { FishBook } from './FishBook';
import { Panel, Section } from './Panel';
import { PixelPortrait } from './PixelPortrait';

type Page = 'todo' | 'people' | 'beasts' | 'fish' | 'finds';

/** The traveller's notebook. It only knows what its owner has come across. */
export function HandbookModal({ save, todo, onClose }: { save: PlayerSave; todo: string[]; onClose: () => void }) {
  const [page, setPage] = useState<Page>('todo');
  const lang = save.language ?? 'en';
  const tr = (en: string, vi: string) => t(lang, en, vi);
  const met = TOWN_NPCS.filter((n) => isKnown(save, `met_${n.id}`));
  const beasts = BEASTS.filter((b) => isBeastKnown(save, b)).length;
  const places = (zones: ZoneId[]) => zones.map((z) => getZoneLabel(z, lang)).join(', ');

  return (
    <Panel<Page>
      title={tr('Notebook', 'Sổ tay')}
      lang={lang}
      tabs={[
        { id: 'todo', label: tr('To do', 'Việc') },
        { id: 'people', label: tr('People', 'Dân làng') },
        { id: 'beasts', label: tr('Monsters', 'Quái') },
        { id: 'fish', label: tr('Fish', 'Cá') },
        { id: 'finds', label: tr('Things', 'Đồ nhặt') },
      ]}
      tab={page}
      onTab={setPage}
      narrow
      onClose={onClose}
    >
      {page === 'todo' && (
        <>
          <Section title={tr('In hand', 'Đang làm')}>
            {todo.length ? <ul>{todo.map((line) => <li key={line} className="panel-row">{line}</li>)}</ul>
              : <p className="text-soft">{tr('Nothing in hand. People with a yellow mark over their head need something.', 'Chưa có việc gì. Ai có dấu vàng trên đầu là đang cần nhờ bạn.')}</p>}
          </Section>
          <Section title={tr("Today's work", 'Việc hôm nay')}>
            <ul>
              {save.dailyQuests.map((q) => (
                <li key={q.id} className="panel-row justify-between">
                  <span>{getQuestTitle(q.kind, lang)}</span>
                  <b className="tabular-nums">{q.claimed ? tr('Done', 'Xong') : q.progress >= q.target ? tr('See Maple', 'Tới bà Maple nhận quà') : `${q.progress}/${q.target}`}</b>
                </li>
              ))}
            </ul>
          </Section>
        </>
      )}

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
                    <span className="block"><b>{n.name}</b><span className="text-soft">, {tr(...n.role)}, {getZoneLabel(getZoneAt(n.x, n.y), lang)}</span></span>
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
            <ul className="book-list">
              {BEASTS.map((b) => (
                <BeastLine
                  key={b.id} species={b.species} variant={b.variant} known={isBeastKnown(save, b)} name={tr(...b.name)}
                  about={tr(...FIGHTS[b.species as keyof typeof FIGHTS])}
                  where={`${places(b.zones)}, ${tr('level', 'cấp')} ${b.levels.join('–')}`}
                  slain={getSlain(save, b.id)} tr={tr}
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

function BeastLine({ species, variant, known, name, about, where, slain, tr }: {
  species: MonsterSpecies; variant?: Variant; known: boolean; name: string; about: ReactNode; where: string; slain: number; tr: (en: string, vi: string) => string;
}) {
  return (
    <li className={known ? '' : 'book-unseen'}>
      <PixelPortrait species={species} variant={variant} tamed={false} size={52} />
      <span className="min-w-0">
        <b>{known ? name : '???'}</b>
        {slain > 0 && <span className="text-soft tabular-nums">, {tr(`beaten ${slain} times`, `đã hạ ${slain} lần`)}</span>}
        {known && <span className="block">{about}</span>}
        <span className="text-soft block">{where}</span>
      </span>
    </li>
  );
}
