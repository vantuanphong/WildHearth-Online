import { ReactNode, useEffect, useRef, useState } from 'react';
import { ensureSpritesLoaded, getLoadedSprite, subscribeSpritesLoaded } from '../game/assetLoader';
import { t } from '../game/i18n';
import { tintSprite } from '../game/spriteTint';
import { LanguageCode } from '../game/types';
import { WorldNpc, getNpcName } from '../game/village';
import { PixelItemIcon, PixelItemKind } from './CardArt';

export interface ShelfItem {
  id: string;
  name: string;
  icon: PixelItemKind;
  qty: number;
}

/** A tray of square slots, filled up with empty ones so it always looks like a tray. */
export function Shelf({ items, picked, least, label, onPick }: {
  items: ShelfItem[]; picked?: string; least: number; label: string; onPick: (id: string) => void;
}) {
  // Rows hold 6 or 4, so any multiple of 12 ends on a full row
  const slots = Math.max(least, Math.ceil(items.length / 12) * 12);
  return (
    <div className="shelf" role="group" aria-label={label}>
      {items.map((i) => (
        <button
          key={i.id}
          type="button"
          className="shelf-slot"
          aria-pressed={picked === i.id}
          aria-label={`${i.name} x${i.qty}`}
          title={i.name}
          onClick={() => onPick(i.id)}
        >
          <PixelItemIcon kind={i.icon} />
          <span className="shelf-count">{i.qty}</span>
        </button>
      ))}
      {Array.from({ length: slots - items.length }, (_, n) => <span key={n} className="shelf-slot shelf-slot-empty" />)}
    </div>
  );
}

/** Head and shoulders of a villager. */
export function Face({ npc }: { npc: WorldNpc }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    ensureSpritesLoaded();
    return subscribeSpritesLoaded(() => setTick((n) => n + 1));
  }, []);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    const plain = getLoadedSprite(npc.sprite);
    if (!ctx || !plain) return;
    const sprite = npc.tint ? tintSprite(plain, npc.tint) : plain;
    ctx.clearRect(0, 0, 36, 36);
    // Taller drawings are made smaller, so that the whole face shows
    const k = sprite.height > 90 ? 0.62 : 1;
    ctx.imageSmoothingEnabled = k < 1;
    ctx.drawImage(sprite, Math.round((36 - sprite.width * k) / 2), k < 1 ? 0 : 2, Math.round(sprite.width * k), Math.round(sprite.height * k));
  }, [npc, tick]);
  return <canvas ref={ref} width={36} height={36} aria-hidden="true" />;
}

/** Whoever stands behind the counter, and what they have to say. */
export function Keeper({ npc, lang, children }: { npc: WorldNpc; lang: LanguageCode; children?: ReactNode }) {
  const [pick] = useState(() => Math.random());
  const line = npc.lines[Math.floor(pick * npc.lines.length)];
  return (
    <div className="keeper">
      <span className="keeper-face"><Face npc={npc} /></span>
      <div className="note keeper-says">
        <b>{getNpcName(npc, lang)}</b>
        <span className="text-soft">, {t(lang, ...npc.role)}{npc.hours && `, ${npc.hours[0]}:00–${npc.hours[1]}:00`}</span>
        <p>{children || t(lang, ...line)}</p>
      </div>
    </div>
  );
}

/** What a recipe asks for, and how many of each the player has. */
export function Needs({ items, lang }: { lang: LanguageCode; items: Array<{ id: string; icon: PixelItemKind; name: string; have: number; need: number }> }) {
  return (
    <ul className="needs">
      {items.map((i) => (
        <li key={i.id} title={i.name} className={i.have < i.need ? 'text-short' : ''}>
          <PixelItemIcon kind={i.icon} />
          <span>
            <span className="block leading-tight">{i.name}</span>
            <b className="tabular-nums">{t(lang, `Needs ${i.need}, have ${i.have}`, `Cần ${i.need}, có ${i.have}`)}</b>
          </span>
        </li>
      ))}
    </ul>
  );
}
