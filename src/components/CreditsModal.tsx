import { useEffect } from 'react';
import { t } from '../game/i18n';
import { LanguageCode } from '../game/types';
import { Panel, Section } from './Panel';

const PARTS: Array<[name: string, licence: string]> = [
  ['React, React DOM', 'MIT'],
  ['Lucide', 'ISC'],
  ['Tailwind CSS', 'MIT'],
  ['VT323, © 2011 The VT323 Project Authors', 'SIL OFL'],
];

/** Who and what the game is made with. */
export function CreditsModal({ lang, onClose }: { lang: LanguageCode; onClose: () => void }) {
  const tr = (en: string, vi: string) => t(lang, en, vi);

  // Over the settings, Escape comes back to them and no further
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  return (
    <Panel title={tr('Credits', 'Ghi công')} lang={lang} narrow fit onClose={onClose}>
      <Section title={tr('Pictures', 'Hình ảnh')}>
        <p>
          {tr(
            'The pictures were made with AI tools. The first ones the author made with Gemini, later ones with FLUX.2 klein 4B. They were then cut, recoloured and animated for the game. Small things, like rocks, smoke and fire, are drawn by the game itself.',
            'Hình trong game làm bằng công cụ AI. Những hình đầu tiên tác giả tạo bằng Gemini, các hình sau bằng FLUX.2 klein 4B, rồi mới cắt, chỉnh màu và làm chuyển động cho game. Vài thứ nhỏ như đá, khói, lửa thì game tự vẽ.'
          )}
        </p>
      </Section>
      <Section title={tr('Music and sounds', 'Nhạc và âm thanh')}>
        <p>{tr('Played live by the game, note by note. There are no recordings in it.', 'Game tự phát ra từng nốt, không dùng bản thu nào.')}</p>
      </Section>
      <Section title={tr('Made with', 'Dùng kèm')}>
        <ul>
          {PARTS.map(([name, licence]) => (
            <li key={name} className="panel-row justify-between">
              <span className="font-bold">{name}</span>
              <span className="text-soft text-right">{licence}</span>
            </li>
          ))}
        </ul>
      </Section>
    </Panel>
  );
}
