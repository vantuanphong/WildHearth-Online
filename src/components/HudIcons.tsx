const urls = import.meta.glob<string>('../assets/items/hud_*.png', { eager: true, query: '?url', import: 'default' });

export type HudIconName = 'shield' | 'boot' | 'jump' | 'bag' | 'house' | 'gear' | 'book';

/** The pictures on the round-the-screen buttons, drawn like the items. */
export function HudIcon({ name, className = '' }: { name: HudIconName; className?: string }) {
  return <img src={urls[`../assets/items/hud_${name}.png`]} alt="" draggable={false} className={`item-art ${className}`} />;
}
