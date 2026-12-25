import { useState } from 'react';
import titleHeroArt from '../assets/title.webp';
import { t } from '../game/i18n';
import { LanguageCode } from '../game/types';
import { CreditsModal } from './CreditsModal';

interface TitleScreenProps {
  hasSave: boolean;
  level: number;
  language: LanguageCode;
  onToggleLanguage: () => void;
  onStart: () => void;
  onReset: () => void;
}

export function TitleScreen({ hasSave, level, language, onToggleLanguage, onStart, onReset }: TitleScreenProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [credits, setCredits] = useState(false);
  const tr = (en: string, vi: string) => t(language, en, vi);

  return (
    <div className="relative flex h-dvh w-full flex-col items-center justify-between overflow-hidden bg-[#1D1610] p-4 text-[#FFF1D0]">
      <img src={titleHeroArt} alt="" className="absolute inset-0 h-full w-full object-cover" />

      <h1 className="font-display title-logo relative mt-[7vh] text-center text-[min(4.5rem,18vw)] leading-[0.8] text-[#FFF1D0] sm:text-8xl md:text-9xl">
        {language === 'vi' ? 'Mang Gió Về' : 'Bring Back'}
        <span className={`block text-[#FFD56B] ${language === 'vi' ? 'mt-[0.25em] text-[0.42em]' : ''}`}>{language === 'vi' ? 'Bring Back the Wind' : 'the Wind'}</span>
      </h1>

      <div className="hud-frame relative mb-[5vh] flex w-72 flex-col gap-2 p-3">
        {confirmReset ? (
          <>
            <p className="px-1 pb-1 font-bold">{tr('This erases your current save.', 'Tiến trình hiện tại sẽ bị xóa.')}</p>
            <button type="button" className="btn btn-danger" onClick={onReset}>
              {tr('Erase and start over', 'Xóa và chơi lại')}
            </button>
            <button type="button" className="btn" onClick={() => setConfirmReset(false)}>
              {tr('Go back', 'Quay lại')}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn btn-main min-h-13 text-lg" onClick={onStart} data-testid="start">
              {hasSave ? tr(`Continue, level ${level}`, `Chơi tiếp, cấp ${level}`) : tr('Play', 'Chơi')}
            </button>
            {hasSave && (
              <button type="button" className="btn" onClick={() => setConfirmReset(true)}>
                {tr('New game', 'Chơi mới')}
              </button>
            )}
            <div className="flex gap-2">
              <button type="button" className="btn flex-1" onClick={onToggleLanguage} data-testid="language">
                {language === 'vi' ? 'English' : 'Tiếng Việt'}
              </button>
              <button type="button" className="btn flex-1" onClick={() => setCredits(true)} data-testid="credits">
                {tr('Credits', 'Ghi công')}
              </button>
            </div>
          </>
        )}
      </div>
      {credits && <CreditsModal lang={language} onClose={() => setCredits(false)} />}
    </div>
  );
}
