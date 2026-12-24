import { useState } from 'react';
import { sfx } from '../game/audio';
import { FAVORS, acceptFavor, finishFavor, getFavorTalk } from '../game/favors';
import { t } from '../game/i18n';
import { PlayerSave } from '../game/types';
import { TOWN_NPCS } from '../game/village';
import { Keeper } from './Counter';
import { Panel } from './Panel';

/** A friend asks for something, or hears that it is done. */
export function FavorModal({ save, from, onUpdate, onService, onClose }: {
  save: PlayerSave; from: string; onUpdate: (next: PlayerSave) => void;
  /** Goes on to their shop, forge or whatever they do. */
  onService: (service: string) => void;
  onClose: () => void;
}) {
  const lang = save.language ?? 'en';
  // Kept while the window is open: the save has moved on once they have been thanked
  const [ready] = useState(() => getFavorTalk(save, from) === 'ready');
  const npc = TOWN_NPCS.find((n) => n.id === from);
  const favor = FAVORS[from];
  if (!npc || !favor) return null;
  const answer = () => {
    if (ready) sfx.levelUp();
    else sfx.catchSuccess();
    onUpdate(ready ? finishFavor(save, from) : acceptFavor(save, from));
    onClose();
  };
  return (
    <Panel title={t(lang, ...favor.title)} lang={lang} counter fit narrow onClose={onClose}>
      <Keeper npc={npc} lang={lang}>{t(lang, ...(ready ? favor.thanks : favor.asks))}</Keeper>
      <p className="text-soft mb-4">{t(lang, ready ? 'For you: ' : 'In return: ', ready ? 'Tặng bạn: ' : 'Xong sẽ có: ')}{t(lang, ...favor.gives)}</p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-main" onClick={answer}>{ready ? t(lang, 'Thank you', 'Cảm ơn nha') : t(lang, ...favor.yes)}</button>
        {!ready && (
          <button type="button" className="btn" onClick={() => (npc.service ? onService(npc.service) : onClose())}>
            {npc.service ? t(lang, 'Something else', 'Để sau, mình có việc khác') : t(lang, 'Not now', 'Để sau nha')}
          </button>
        )}
      </div>
    </Panel>
  );
}
