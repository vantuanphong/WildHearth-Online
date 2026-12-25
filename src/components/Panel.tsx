import { ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PixelIcon } from './PixelIcon';
import { t } from '../game/i18n';
import { LanguageCode } from '../game/types';
import { PixelItemIcon } from './CardArt';

interface PanelProps<T extends string> {
  title: ReactNode;
  lang: LanguageCode;
  /** Shows what the player can spend, next to the title. */
  purse?: { gold: number; dust: number };
  tabs?: Array<{ id: T; label: string; count?: number }>;
  tab?: T;
  onTab?: (tab: T) => void;
  notice?: string | null;
  narrow?: boolean;
  /** Between narrow and full width. */
  middling?: boolean;
  /** Lays the contents on a wooden counter instead of paper. */
  counter?: boolean;
  /** As tall as what is in it, up to the usual height. */
  fit?: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** The wooden frame with a sheet of paper that every in-game screen is laid out on. */
export function Panel<T extends string>({
  title, lang, purse, tabs, tab, onTab, notice, narrow, middling, counter, fit, onClose, children,
}: PanelProps<T>) {
  const label = typeof title === 'string' ? title : undefined;
  const sheet = useRef<HTMLDivElement | null>(null);
  // Every page starts at its top, however far down the last one was read
  useLayoutEffect(() => {
    if (sheet.current) sheet.current.scrollTop = 0;
  }, [tab]);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#140E0A]/70 sm:p-4"
      onClick={onClose}
    >
      <div className={`panel ${fit ? 'panel-fit' : ''} ${narrow ? 'sm:max-w-2xl' : middling ? 'sm:max-w-3xl' : 'sm:max-w-4xl'}`} onClick={(e) => e.stopPropagation()}>
        <header className="flex items-center gap-4 pr-1 pl-3">
          <h2 className="font-display flex-1 truncate py-2 text-3xl leading-none">{title}</h2>
          {purse && (
            <span className="flex gap-3 text-sm font-bold">
              <Price gold={purse.gold} dust={purse.dust} />
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'Close', 'Đóng')}
            className="btn btn-danger btn-square panel-close"
          >
            <PixelIcon name="close" />
          </button>
        </header>
        {tabs && (
          <nav className="panel-tabs">
            {tabs.map(({ id, label: tabLabel, count }) => (
              <button
                key={id}
                type="button"
                onClick={() => onTab?.(id)}
                aria-current={tab === id ? 'page' : undefined}
                className="panel-tab"
              >
                {tabLabel}
                {count ? <span className="panel-tab-count">{count}</span> : null}
              </button>
            ))}
          </nav>
        )}
        <div ref={sheet} className={`panel-sheet ${counter ? 'panel-counter' : ''}`}>{children}</div>
        <p role="status" className={notice ? 'hud-note panel-notice' : ''}>
          {notice}
        </p>
      </div>
    </div>
  );
}

/** What is picked in a list. Beside the list on a wide screen; on a phone it slides over it when `open`. */
export function Detail({ open, lang, onClose, children }: { open: boolean; lang: LanguageCode; onClose: () => void; children: ReactNode }) {
  return (
    <>
      {open && <div className="panel-shade" onClick={onClose} />}
      <aside className={`panel-detail ${open ? 'is-open' : ''}`}>
        <button type="button" className="btn btn-square panel-detail-close" onClick={onClose} aria-label={t(lang, 'Back to the list', 'Về danh sách')}>
          <PixelIcon name="close" />
        </button>
        {children}
      </aside>
    </>
  );
}

/** A row of buttons of which one is on. */
export function Chips<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: Array<[T, string]>; onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1">
      {options.map(([id, text]) => (
        <button key={id} type="button" className="btn btn-choice" aria-pressed={value === id} onClick={() => onChange(id)}>
          {text}
        </button>
      ))}
    </div>
  );
}

/** A short message at the bottom of a panel. */
export function useNotice(): [string | null, (message: string) => void] {
  const [notice, setNotice] = useState<string | null>(null);
  const timer = useRef(0);
  const flash = useCallback((message: string) => {
    window.clearTimeout(timer.current);
    setNotice(message);
    timer.current = window.setTimeout(() => setNotice(null), 2600);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return [notice, flash];
}

/** An amount in gold and dust. With `have`, whatever the player is short of turns red. */
export function Price({ gold, dust, have }: { gold?: number; dust?: number; have?: { gold: number; dust: number } }) {
  return (
    <span className="inline-flex items-center gap-2.5 tabular-nums">
      {gold !== undefined && (
        <span className={`inline-flex items-center gap-1 ${have && have.gold < gold ? 'text-short' : ''}`}>
          <PixelItemIcon kind="gold" className="h-4 w-4" />
          {gold}
        </span>
      )}
      {dust !== undefined && (
        <span className={`inline-flex items-center gap-1 ${have && have.dust < dust ? 'text-short' : ''}`}>
          <PixelItemIcon kind="dust" className="h-4 w-4" />
          {dust}
        </span>
      )}
    </span>
  );
}

export function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-6 last:mb-0">
      <div className="mb-1 flex min-h-10 items-center justify-between gap-3">
        <h3 className="font-display text-2xl leading-none">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** A label with its value or control at the far end. */
export function Line({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="panel-row min-h-12 justify-between">
      <span>{label}</span>
      <span className="flex items-center gap-2 text-right font-bold tabular-nums">{children}</span>
    </div>
  );
}

/** One line of a list: picture, name and detail, then an action. */
export function Row({ icon, name, detail, children }: { icon: ReactNode; name: ReactNode; detail?: ReactNode; children?: ReactNode }) {
  return (
    <li className="panel-row">
      <span className="panel-icon">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{name}</span>
        {detail && <span className="text-soft block text-[13px]">{detail}</span>}
      </span>
      {children}
    </li>
  );
}
