import { useState } from 'react';
import { sfx } from '../game/audio';
import { t } from '../game/i18n';
import { BLADE_ORES, SKILL_NAMES, TEACHERS, answerTeacher, getSkillEffect, getLessonStep, getTalk, knows } from '../game/lessons';
import { PlayerSave } from '../game/types';
import { fillKeys } from '../game/settings';
import { TOWN_NPCS } from '../game/village';
import { Keeper } from './Counter';
import { Panel } from './Panel';

/** A word with one of the teachers: what they want next, and handing it over. */
export function LessonModal({ save, teacher, onUpdate, onService, onClose }: {
  save: PlayerSave; teacher: string; onUpdate: (next: PlayerSave) => void; onService: (id: 'shop' | 'quests' | 'map') => void; onClose: () => void;
}) {
  const lang = save.language ?? 'en';
  const tr = (en: string, vi: string) => t(lang, en, vi);
  const [began] = useState(() => getLessonStep(save, TEACHERS[teacher]));
  const npc = TOWN_NPCS.find((n) => n.id === teacher);
  if (!npc) return null;
  const skill = TEACHERS[teacher];
  const talk = getTalk(save, skill);
  const learned = knows(save, skill);
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const name = tr(...SKILL_NAMES[skill]);

  const answer = () => {
    const next = answerTeacher(save, skill);
    if (knows(next, skill)) sfx.levelUp();
    else sfx.catchSuccess();
    onUpdate(next);
  };

  return (
    <Panel title={name} lang={lang} counter fit narrow onClose={onClose}>
      <Keeper npc={npc} lang={lang}>{tr(...talk.says)}</Keeper>
      {learned && (
        <div className="note mb-4">
          <b>{tr(`You learned ${name}`, `Bạn đã học được ${name}`)}</b>
          <p>{tr(...getSkillEffect(skill, 1))}</p>
          {skill === 'fly' && <p>{fillKeys(tr('It is a card. Open your cards ({deck}) if it is not on the bar yet.', 'Kỹ năng này là một thẻ. Nếu chưa thấy trên thanh thì mở bảng Thẻ ({deck}) để đặt vào.'))}</p>}
          {skill === 'bell' && <p>{touch ? tr('Jump, then tap the bell button.', 'Nhảy lên rồi bấm nút hình chuông.') : fillKeys(tr('Jump, then press {art} in the air.', 'Nhảy lên rồi bấm {art} khi đang ở trên không.'))}</p>}
          {skill === 'breath' && <p>{touch ? tr('Stand still and tap the button with the sitting figure.', 'Đứng yên rồi bấm nút hình người ngồi.') : fillKeys(tr('Press {art} while standing on the ground.', 'Đứng dưới đất rồi bấm {art}.'))}</p>}
          <p className="text-soft">{tr('It grows as you use it.', 'Dùng nhiều thì lên cấp.')}</p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {talk.action && (
          <button type="button" className="btn btn-main" disabled={!talk.ready} onClick={answer}>
            {tr(...talk.action)}{talk.fish && ` ${talk.fish.have}/${talk.fish.need}`}
            {talk.ores && ` (${tr('iron', 'sắt')} ${save.ores?.iron ?? 0}/${BLADE_ORES.iron}, ${tr('crystal', 'pha lê')} ${save.ores?.crystal ?? 0}/${BLADE_ORES.crystal})`}
          </button>
        )}
        {!talk.action && !learned && began !== getLessonStep(save, skill) && (
          <button type="button" className="btn btn-main" onClick={onClose}>{tr('On my way', 'Đi liền')}</button>
        )}
        {npc.service === 'shop' && <button type="button" className="btn" onClick={() => onService('shop')}>{tr('See the shop', 'Xem quầy hàng')}</button>}
        {npc.service === 'quests' && <button type="button" className="btn" onClick={() => onService('quests')}>{tr('Any work today?', 'Hôm nay có việc gì không?')}</button>}
        {npc.service === 'map' && <button type="button" className="btn" onClick={() => onService('map')}>{tr('Look at the map', 'Xem bản đồ')}</button>}
      </div>
    </Panel>
  );
}
