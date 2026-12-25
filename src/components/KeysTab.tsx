import { ReactNode, useEffect, useState } from 'react';
import { sfx } from '../game/audio';
import { t } from '../game/i18n';
import { ACTIONS, ACTION_IDS, Action, CARD_KEYS, DEFAULT_KEYS, getCodeLabel, isFreeKey, plainCode, swapKey } from '../game/keys';
import { changeSettings, getSettings, resetKeys, useSettings } from '../game/settings';
import { LanguageCode } from '../game/types';

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="panel-row min-h-12 justify-between">
      <span className="min-w-0">{label}</span>
      <span className="flex shrink-0 items-center gap-2">{children}</span>
    </div>
  );
}

/** Every key, each one a button that waits for another. */
export function KeysTab({ lang, flash }: { lang: LanguageCode; flash: (message: string) => void }) {
  const tr = (en: string, vi: string) => t(lang, en, vi);
  const { keys } = useSettings();
  const [asking, setAsking] = useState<Action | null>(null);
  const changed = ACTION_IDS.some((id) => keys[id] !== DEFAULT_KEYS[id]);

  useEffect(() => {
    if (!asking) return;
    const stop = () => setAsking(null);
    const onKey = (e: KeyboardEvent) => {
      // Neither the panel nor the button in focus may have this one
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      const code = plainCode(e.code);
      if (code === 'Escape') {
        stop();
        return;
      }
      if (code.startsWith('Arrow')) {
        flash(tr('The arrows always walk. Pick another key.', 'Phím mũi tên luôn dùng để đi. Chọn phím khác nhé.'));
        return;
      }
      if (!isFreeKey(code)) {
        flash(tr('The browser keeps that key. Pick another.', 'Phím đó trình duyệt giữ rồi. Chọn phím khác nhé.'));
        return;
      }
      const { keys: next, other } = swapKey(getSettings().keys, asking, code);
      changeSettings({ keys: next });
      sfx.pickup();
      if (other) {
        const [en, vi] = ACTIONS[other].name;
        flash(tr(`${getCodeLabel(code)} was in use. "${en}" is now ${getCodeLabel(next[other])}`, `${getCodeLabel(code)} đang dùng rồi. "${vi}" chuyển qua ${getCodeLabel(next[other])}`));
      }
      stop();
    };
    window.addEventListener('keydown', onKey, true);
    // The button itself was let go before this, so any press now is a change of mind
    window.addEventListener('pointerdown', stop);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pointerdown', stop);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asking]);

  const key = (id: Action) => (
    <button
      type="button"
      className={`key-cap ${asking === id ? 'key-cap-asking' : ''}`}
      aria-label={`${tr(...ACTIONS[id].name)}: ${getCodeLabel(keys[id])}`}
      onClick={() => setAsking(id)}
    >
      {asking === id ? '?' : getCodeLabel(keys[id])}
    </button>
  );

  return (
    <>
      <div className="mb-2 flex min-h-11 flex-wrap items-center justify-between gap-2">
        <p className={asking ? 'font-bold' : 'text-soft'}>
          {asking
            ? tr('Now press the new key. Esc to leave it.', 'Giờ bấm phím mới đi. Esc thì thôi.')
            : tr('Pick a key here to change it', 'Bấm vào phím nào muốn đổi')}
        </p>
        {changed && <button type="button" className="btn" onClick={resetKeys}>{tr('Put them all back', 'Về phím ban đầu')}</button>}
      </div>
      <div className="grid gap-x-10 sm:grid-cols-2">
        {ACTION_IDS.filter((id) => !CARD_KEYS.includes(id)).map((id) => <Line key={id} label={tr(...ACTIONS[id].name)}>{key(id)}</Line>)}
        <Line label={tr('Attack', 'Đánh')}><kbd className="hud-kbd">{tr('Left mouse', 'Chuột trái')}</kbd></Line>
        <Line label={tr('Block', 'Đỡ')}><kbd className="hud-kbd">{tr('Right mouse', 'Chuột phải')}</kbd></Line>
        <Line label={tr('Walk, as well', 'Cũng để đi')}><kbd className="hud-kbd">{tr('Arrow keys', 'Phím mũi tên')}</kbd></Line>
        <Line label={tr('Close, go back', 'Đóng, quay lại')}><kbd className="hud-kbd">Esc</kbd></Line>
      </div>
      <h3 className="font-display mt-6 mb-2 text-2xl leading-none">{tr('Cards', 'Thẻ')}</h3>
      <ol className="key-cards">
        {CARD_KEYS.map((id, i) => (
          <li key={id}>
            <span className="text-soft">{tr('Slot', 'Ô')} {i + 1}</span>
            {key(id)}
          </li>
        ))}
      </ol>
    </>
  );
}
