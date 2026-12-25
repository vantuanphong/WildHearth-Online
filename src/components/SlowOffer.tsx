import { t } from '../game/i18n';
import { changeSettings, useSettings } from '../game/settings';
import { LanguageCode } from '../game/types';

/** Shown once in a lifetime, when the game has been running slowly for a while. */
export function SlowOffer({ lang, onDone }: { lang: LanguageCode; onDone: () => void }) {
  const tr = (en: string, vi: string) => t(lang, en, vi);
  // Settings may have been opened and seen to in the meantime
  const { offered } = useSettings();
  const answer = (lowGraphics: boolean) => {
    changeSettings({ offered: true, ...(lowGraphics ? { lowGraphics } : {}) });
    onDone();
  };
  if (offered) return null;
  return (
    <div role="status" className="slow-offer hud-note">
      <p>{tr('The game runs a little slowly here. Draw less so it moves smoothly? You can change it back in Settings.', 'Game chạy hơi chậm trên máy này. Giảm đồ họa cho mượt nhé? Vào Cài đặt đổi lại lúc nào cũng được.')}</p>
      <div className="mt-2 flex justify-center gap-2">
        <button type="button" className="btn btn-main" onClick={() => answer(true)}>{tr('Yes', 'Giảm đi')}</button>
        <button type="button" className="btn" onClick={() => answer(false)}>{tr('Leave it', 'Để vậy')}</button>
      </div>
    </div>
  );
}
