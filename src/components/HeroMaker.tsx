import { useEffect, useState } from 'react';
import { PixelIcon } from './PixelIcon';
import { sfx } from '../game/audio';
import { NAMELESS } from '../game/content';
import { DYES, LOOK_PARTS, PART_NAMES, readLook, rollLook } from '../game/heroLook';
import { t } from '../game/i18n';
import { HeroLook, LanguageCode, Worn } from '../game/types';
import { HeroStage } from './HeroStage';
import { Panel } from './Panel';

interface HeroMakerProps {
  lang: LanguageCode;
  /** Given for a hero who already exists: only the colours change. */
  look?: HeroLook;
  clothes?: Worn;
  onDone: (look: HeroLook, name: string) => void;
  onClose: () => void;
}

/** Names a new hero and picks the colours. */
export function HeroMaker({ lang, look: worn, clothes, onDone, onClose }: HeroMakerProps) {
  const [look, setLook] = useState<HeroLook>(() => readLook(worn));
  const [name, setName] = useState('');
  const tr = (en: string, vi: string) => t(lang, en, vi);
  useEffect(() => {
    // In the game Escape is looked after already
    if (worn) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const change = (next: HeroLook) => {
    sfx.pickup();
    setLook(next);
  };
  const done = () => onDone(look, name.trim() || tr(...NAMELESS));

  return (
    <Panel title={worn ? tr('Change colours', 'Đổi màu') : tr('Who are you?', 'Bạn là ai?')} lang={lang} narrow fit onClose={onClose}>
      <div className="maker">
        <HeroStage look={look} worn={clothes} className="maker-stage" />
        <div className="min-w-0">
          {!worn && (
            <input
              type="text"
              maxLength={18}
              value={name}
              placeholder={tr('Your name', 'Tên của bạn')}
              aria-label={tr('Your name', 'Tên của bạn')}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== 'Escape') e.stopPropagation();
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) done();
              }}
              className="panel-input font-display mb-3 w-full text-2xl"
            />
          )}
          {LOOK_PARTS.map((part) => (
            <div key={part} role="group" aria-label={tr(...PART_NAMES[part])} className="maker-row">
              <p className="flex justify-between gap-2 leading-tight">
                <span className="font-bold">{tr(...PART_NAMES[part])}</span>
                <span className="maker-named text-soft">{tr(...DYES[part][look[part]].name)}</span>
              </p>
              <div className="flex flex-wrap gap-1">
                {DYES[part].map((dye, i) => (
                  <button
                    key={dye.swatch}
                    type="button"
                    aria-label={tr(...dye.name)}
                    aria-pressed={look[part] === i}
                    onClick={() => change({ ...look, [part]: i })}
                    className="maker-dye"
                    style={{ backgroundColor: dye.swatch }}
                  />
                ))}
              </div>
            </div>
          ))}
          <div className="mt-4 flex gap-2">
            <button type="button" className="btn flex items-center gap-2" onClick={() => change(rollLook())}>
              <PixelIcon name="dice" />
              {tr('Random', 'Ngẫu nhiên')}
            </button>
            <button type="button" className="btn btn-main flex-1" onClick={done} data-testid="hero-done">
              {worn ? tr('Keep it', 'Chọn màu này') : tr('Start', 'Bắt đầu')}
            </button>
          </div>
        </div>
      </div>
    </Panel>
  );
}
