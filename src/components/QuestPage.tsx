import { useSyncExternalStore } from 'react';
import { isTouchLayout, subscribeLayout } from '../game/layout';
import { getQuestTitle, t } from '../game/i18n';
import { LessonCounts, Quest, describePlace, getTracked, listDone, listQuests } from '../game/quests';
import { PlayerSave } from '../game/types';
import { TOWN_NPCS } from '../game/village';
import { PixelItemIcon } from './CardArt';
import { Face } from './Counter';
import { Section } from './Panel';

const Who = ({ id }: { id: string }) => {
  const npc = TOWN_NPCS.find((n) => n.id === id);
  return <span className="panel-icon">{npc && <Face npc={npc} />}</span>;
};

/** Everything there is to do, in one place. The one followed leads on the map. */
export function QuestPage({ save, counts, onTrack, onClaim }: { save: PlayerSave; counts: LessonCounts; onTrack: (id: string) => void; onClaim: (id: string) => void }) {
  const lang = save.language ?? 'en';
  const tr = (en: string, vi: string) => t(lang, en, vi);
  const touch = useSyncExternalStore(subscribeLayout, isTouchLayout);
  const quests = listQuests(save, lang, counts, touch);
  const tracked = getTracked(save, quests);
  const done = listDone(save, lang);

  const row = (q: Quest) => {
    const followed = q === tracked;
    const where = describePlace(q, lang);
    return (
      <li key={q.id} className="panel-row">
        <Who id={q.from} />
        <span className="min-w-0 flex-1">
          <b className="block">{q.name}</b>
          <span className="block tabular-nums">{q.line}</span>
          {where && <span className="text-soft block text-[13px]">{where}</span>}
        </span>
        {followed
          ? <b className="quest-followed">{tr('Following', 'Đang theo')}</b>
          : <button type="button" className="btn" onClick={() => onTrack(q.id)} aria-label={`${tr('Follow', 'Theo dõi')}: ${q.name}`}>{tr('Follow', 'Theo dõi')}</button>}
      </li>
    );
  };
  const open = quests.filter((q) => !q.fresh);
  const fresh = quests.filter((q) => q.fresh);

  return (
    <>
      <Section title={tr('To do', 'Việc đang làm')}>
        <p className="text-soft mb-1 text-sm">{tr('The one you follow is marked on the map.', 'Việc đang theo có dấu vàng trên bản đồ.')}</p>
        {open.length ? <ul>{open.map(row)}</ul> : <p>{tr('Nothing is waiting for you. Go and enjoy the day.', 'Không còn việc gì đợi bạn. Cứ thong thả đi chơi.')}</p>}
      </Section>
      {fresh.length > 0 && <Section title={tr('Somebody wants a word', 'Có người muốn gặp')}><ul>{fresh.map(row)}</ul></Section>}
      <Section title={tr('Today', 'Việc hôm nay')} aside={<span className="text-soft text-sm">{tr('New ones every morning', 'Mỗi sáng có việc mới')}</span>}>
        <ul>
          {save.dailyQuests.map((q) => {
            const ready = q.progress >= q.target;
            return (
              <li key={q.id} className={`panel-row ${q.claimed ? 'opacity-60' : ''}`}>
                <span className="min-w-0 flex-1">
                  <b className="block">{getQuestTitle(q.kind, lang)} <span className="tabular-nums">{q.progress}/{q.target}</span></b>
                  <span className="text-soft flex flex-wrap items-center gap-x-3 text-[13px] tabular-nums">
                    {tr(`${q.rewardGold} gold, ${q.rewardDust} dust`, `${q.rewardGold} vàng, ${q.rewardDust} bụi`)}
                    <span className="inline-flex items-center gap-1"><PixelItemIcon kind="rope_hemp" className="h-4 w-4" />{q.rewardOrbs}</span>
                  </span>
                </span>
                {q.claimed
                  ? <b className="text-soft">{tr('Claimed', 'Đã nhận')}</b>
                  : ready && <button type="button" className="btn btn-main" onClick={() => onClaim(q.id)}>{tr('Claim', 'Nhận')}</button>}
              </li>
            );
          })}
        </ul>
      </Section>
      {done.length > 0 && (
        <Section title={tr('Done', 'Đã xong')}>
          <ul>
            {done.map((d) => (
              <li key={d.id} className="panel-row">
                <Who id={d.from} />
                <span className="min-w-0 flex-1"><b className="block">{d.name}</b><span className="text-soft block text-[13px]">{d.told}</span></span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
