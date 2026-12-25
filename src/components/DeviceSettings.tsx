import { useState } from 'react';
import { t } from '../game/i18n';
import { changeSettings, useSettings } from '../game/settings';
import { LanguageCode } from '../game/types';
import { CreditsModal } from './CreditsModal';
import { useFullscreen } from './useFullscreen';

interface Props {
  lang: LanguageCode;
  screenShake: boolean;
  onScreenShakeChange: (enabled: boolean) => void;
  flash: (message: string) => void;
}

function Tick({ label, note, checked, onChange }: { label: string; note?: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="panel-row min-h-12 justify-between">
      <span>
        {label}
        {note && <span className="text-soft block text-sm">{note}</span>}
      </span>
      <input type="checkbox" checked={checked} aria-label={label} onChange={(e) => onChange(e.target.checked)} className="h-6 w-6 shrink-0 accent-[#C8702A]" />
    </label>
  );
}

/** What is kept with this device rather than in the save. */
export function DeviceSettings({ lang, screenShake, onScreenShakeChange, flash }: Props) {
  const tr = (en: string, vi: string) => t(lang, en, vi);
  const { bigText, lowGraphics, flashes } = useSettings();
  const { full, allowed, toggle } = useFullscreen();
  const [credits, setCredits] = useState(false);
  const refused = tr('This page will not allow it. Try F11, or open the game in its own tab.', 'Trang này không cho mở. Thử F11, hoặc mở game ở tab riêng.');

  return (
    <>
      <div className="panel-row min-h-12 justify-between">
        <span>
          {tr('Full screen', 'Toàn màn hình')}
          {!allowed && <span className="text-soft block text-sm">{refused}</span>}
        </span>
        {allowed && (
          <button type="button" className="btn" onClick={async () => (await toggle()) || flash(refused)}>
            {full ? tr('Leave', 'Thu lại') : tr('Open', 'Mở')}
          </button>
        )}
      </div>
      <Tick label={tr('Larger text', 'Chữ lớn')} checked={bigText} onChange={(on) => changeSettings({ bigText: on })} />
      <Tick
        label={tr('Low graphics', 'Đồ họa thấp')}
        note={tr('Runs lighter: coarser picture, no long shadows, thinner fog and rain', 'Chạy nhẹ hơn: hình thô hơn, bỏ bóng đổ dài, sương và mưa thưa hơn')}
        checked={lowGraphics}
        onChange={(on) => changeSettings({ lowGraphics: on, offered: true })}
      />
      <Tick label={tr('Screen shake', 'Rung màn hình')} checked={screenShake} onChange={onScreenShakeChange} />
      <Tick
        label={tr('Bright flashes', 'Chớp sáng')}
        note={tr('When something is hit', 'Lúc đánh trúng và lúc bị thương')}
        checked={flashes}
        onChange={(on) => changeSettings({ flashes: on })}
      />
      <div className="panel-row min-h-12 justify-between">
        <span>{tr('Who made this', 'Ai làm game này')}</span>
        <button type="button" className="btn" onClick={() => setCredits(true)}>{tr('Credits', 'Ghi công')}</button>
      </div>
      {credits && <CreditsModal lang={lang} onClose={() => setCredits(false)} />}
    </>
  );
}
