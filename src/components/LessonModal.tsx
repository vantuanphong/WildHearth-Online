import { useState } from 'react';
import { sfx } from '../game/audio';
import { t } from '../game/i18n';
import { BLADE_ORES, SKILL_NAMES, TEACHERS, answerTeacher, getSkillEffect, getLessonStep, getTalk, knows } from '../game/lessons';
import { PlayerSave } from '../game/types';
import { TOWN_NPCS } from '../game/village';
import { Keeper } from './Counter';
import { Panel } from './Panel';

/** A word with one of the teachers: what they want next, and handing it over. */
export function LessonModal({ save, teacher, onUpdate, onShop, onClose }: {
  save: PlayerSave; teacher: string; onUpdate: (next: PlayerSave) => void; onShop: () => void; onClose: () => void;
}) {
  const lang = save.language ?? 'en';
  const tr = (en: string, vi: string) => t(lang, en, vi);
  const [began] = useState(() => getLessonStep(save, TEACHERS[teacher]));
  const npc = TOWN_NPCS.find((n) => n.id === teacher);
  if (!npc) return null;
  const skill = TEACHERS[teacher];
  const talk = getTalk(save, skill);
  const learned = knows(save, skill);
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
          {skill === 'fly' && <p>{tr('It is a card. Open your cards (C) if it is not on the bar yet.', 'Kỹ năng này là một thẻ. Nếu chưa thấy trên thanh thì mở bảng Thẻ (C) để đặt vào.')}</p>}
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
        {npc.service === 'shop' && <button type="button" className="btn" onClick={onShop}>{tr('See the shop', 'Xem quầy hàng')}</button>}
      </div>
    </Panel>
  );
}
