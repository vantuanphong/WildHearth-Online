import { Gain } from '../game/drops';
import { CardSkillGlyph, PixelItemIcon, PixelItemKind } from './CardArt';

/** What has just gone into the bag, the newest at the bottom. */
export function GainList({ gains, touch }: { gains: Gain[]; touch: boolean }) {
  if (!gains.length) return null;
  return (
    <ul className="gain-list" aria-live="polite">
      {gains.slice(touch ? -3 : -6).map((g) => (
        <li key={g.id} className={g.left < 0.4 ? 'is-leaving' : ''}>
          {g.card ? <CardSkillGlyph actionId={g.card} className="gain-art" /> : <PixelItemIcon kind={g.icon as PixelItemKind} className="gain-art" />}
          <span className="truncate" style={g.color ? { color: g.color } : undefined}>{g.name}</span>
          <b key={g.qty} className="rpg-pop tabular-nums">+{g.qty}</b>
        </li>
      ))}
    </ul>
  );
}
