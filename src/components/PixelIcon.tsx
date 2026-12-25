import { useMemo } from 'react';

/** Drawn by hand, one letter per pixel. */
const ICONS = {
  close: ['XX.....XX', 'XXX...XXX', '.XXX.XXX.', '..XXXXX..', '...XXX...', '..XXXXX..', '.XXX.XXX.', 'XXX...XXX', 'XX.....XX'],
  left: ['....X....', '...XX....', '..XXX....', '.XXXXXXXX', 'XXXXXXXXX', '.XXXXXXXX', '..XXX....', '...XX....', '....X....'],
  right: ['....X....', '....XX...', '....XXX..', 'XXXXXXXX.', 'XXXXXXXXX', 'XXXXXXXX.', '....XXX..', '....XX...', '....X....'],
  lock: ['..XXXXX..', '.XX...XX.', '.XX...XX.', 'XXXXXXXXX', 'XXXXXXXXX', 'XXXX.XXXX', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX'],
  unlock: ['..XXXXX..', '.XX...XX.', '.XX......', 'XXXXXXXXX', 'XXXXXXXXX', 'XXXX.XXXX', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX'],
  dice: ['.XXXXXXX.', 'XXXXXXXXX', 'XX.XXX.XX', 'XXXXXXXXX', 'XXXX.XXXX', 'XXXXXXXXX', 'XX.XXX.XX', 'XXXXXXXXX', '.XXXXXXX.'],
} as const;

export function PixelIcon({ name, size = 18, className = '' }: { name: keyof typeof ICONS; size?: number; className?: string }) {
  const path = useMemo(
    () => ICONS[name].flatMap((row, y) => [...row.matchAll(/X+/g)].map((run) => `M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`)).join(''),
    [name]
  );
  return (
    <svg viewBox="0 0 9 9" width={size} height={size} shapeRendering="crispEdges" fill="currentColor" className={`shrink-0 ${className}`} aria-hidden="true">
      <path d={path} />
    </svg>
  );
}
