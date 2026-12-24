import type { ReactElement } from 'react';

// 12x12 pixel icons, drawn with the same dark outline as the item icons in CardArt.
const PALETTE: Record<string, string> = {
  k: '#2B180A',
  w: '#FFF6E0',
  s: '#C9D3DC',
  d: '#8593A1',
  b: '#5B86B5',
  B: '#3D6290',
  r: '#C4513A',
  R: '#923524',
  t: '#E2B878',
  T: '#B07C45',
  g: '#6FA85A',
};

const ICONS = {
  shield: [
    '............',
    '.kkkkkkkkkk.',
    '.kssssddddk.',
    '.ksbbbBBBdk.',
    '.ksbbbBBBdk.',
    '.ksbbbBBBdk.',
    '.ksbbbBBBdk.',
    '.kssbbBBddk.',
    '..kssbBddk..',
    '...kssddk...',
    '....kkkk....',
    '............',
  ],
  boot: [
    '............',
    '....kkkkkk..',
    '....kttTTk..',
    '....kttTTk..',
    'ww..kttTTk..',
    '....kttTTk..',
    'www.kttTTkk.',
    '....ktttTTTk',
    'ww..kttttTTk',
    '....kkkkkkkk',
    '....kRRRRRRk',
    '....kkkkkkkk',
  ],
  house: [
    '.....kk.....',
    '....krrk....',
    '...krrRRk...',
    '..krrrRRRk..',
    '.krrrrRRRRk.',
    'kkkkkkkkkkkk',
    '.kwwwwwttk..',
    '.kwkkwwkkk..',
    '.kwkkwkTTk..',
    '.kwwwwkTTk..',
    '.kkkkkkkkk..',
    '............',
  ],
  bag: [
    '....kkkk....',
    '...kTkkTk...',
    '...kTk.kTk..',
    '..kkkkkkkk..',
    '.kttttttTTk.',
    '.ktTTTTTTTk.',
    '.kkkkwwkkkk.',
    '.kttkwwkTTk.',
    '.ktttkkTTTk.',
    '.kttttTTTTk.',
    '.kTTTTTTTRk.',
    '..kkkkkkkk..',
  ],
  gear: [
    '....kkkk....',
    '.kk.kssk.kk.',
    '.kskksskksk.',
    '..kssssssk..',
    'kkkssddsskkk',
    'kssdk..kdssk',
    'kssdk..kdddk',
    'kkkssddddkkk',
    '..kssddddk..',
    '.kskkddkkdk.',
    '.kk.kddk.kk.',
    '....kkkk....',
  ],
} as const;

export type HudIconName = keyof typeof ICONS;

export function HudIcon({ name, className }: { name: HudIconName; className?: string }) {
  const cells: ReactElement[] = [];
  ICONS[name].forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      const start = x;
      const ch = row[x];
      while (row[x + 1] === ch) x += 1;
      if (ch !== '.') {
        cells.push(<rect key={`${start}-${y}`} x={start} y={y} width={x - start + 1} height={1} fill={PALETTE[ch]} />);
      }
    }
  });
  return (
    <svg viewBox="0 0 12 12" className={className} shapeRendering="crispEdges" aria-hidden="true">
      {cells}
    </svg>
  );
}
