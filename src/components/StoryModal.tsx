import { sfx } from '../game/audio';
import { t } from '../game/i18n';
import { CHAPTERS, getStoryStep } from '../game/story';
import { PlayerSave } from '../game/types';
import { TOWN_NPCS } from '../game/village';
import { Keeper } from './Counter';
import { Panel } from './Panel';

/** One turn of the main story: somebody speaks, or you stand at the hearth, and you answer. */
export function StoryModal({ save, onAnswer, onService, onClose }: {
  save: PlayerSave; onAnswer: () => void;
  /** Opens what this person usually does for you. */
  onService: (service: string, who: string) => void;
  onClose: () => void;
}) {
  const lang = save.language ?? 'en';
  const step = getStoryStep(save);
  if (!step || (step.kind !== 'talk' && step.kind !== 'hearth')) return null;
  const npc = step.kind === 'talk' ? TOWN_NPCS.find((n) => n.id === step.who) : null;
  return (
    <Panel title={t(lang, ...CHAPTERS[step.chapter].name)} lang={lang} counter fit narrow onClose={onClose}>
      {npc ? <Keeper npc={npc} lang={lang}>{t(lang, ...step.says)}</Keeper> : <p className="note mb-4">{t(lang, ...step.says)}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn btn-main"
          onClick={() => {
            sfx.catchSuccess();
            onAnswer();
          }}
        >
          {t(lang, ...step.action)}
        </button>
        {npc?.service && (
          <button type="button" className="btn" onClick={() => onService(npc.service!, npc.id)}>
            {npc.service === 'quests' ? t(lang, "Today's work", 'Việc hôm nay') : npc.service === 'forge' ? t(lang, 'See the forge', 'Xem lò rèn') : t(lang, 'See the cards', 'Xem bộ thẻ')}
          </button>
        )}
      </div>
    </Panel>
  );
}
