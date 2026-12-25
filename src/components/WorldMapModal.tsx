import { useEffect, useRef, useState } from 'react';
import { WORLD_HEIGHT, WORLD_MIN_X, WORLD_WIDTH } from '../game/data';
import { NORTH_TOP, VALLEY_TOP } from '../game/north';
import { PLACES } from '../game/places';
import { ISLES, REEF, SEA_MIN_X } from '../game/sea';
import { getZoneLabel, t } from '../game/i18n';
import { LanguageCode, ZoneId } from '../game/types';
import { Panel } from './Panel';

interface WorldMapModalProps {
  language: LanguageCode;
  currentZone: ZoneId;
  hero: { x: number; y: number };
  /** Where the quest being followed leads. */
  goal: { x: number; y: number } | null;
  /** Camp fires already lit. */
  camps: string[];
  paint: (canvas: HTMLCanvasElement, region: Region) => void;
  onTravel: (zone: ZoneId) => void;
  onClose: () => void;
}

type Region = 'home' | 'valley' | 'mountain' | 'sea';
const REGIONS: Array<{ id: Region; name: [string, string]; top: number; bottom: number }> = [
  { id: 'home', name: ['Village and woods', 'Làng và rừng'], top: 0, bottom: WORLD_HEIGHT },
  { id: 'valley', name: ['The valley', 'Thung lũng'], top: VALLEY_TOP, bottom: 0 },
  { id: 'mountain', name: ['The mountain', 'Núi Bão'], top: NORTH_TOP, bottom: VALLEY_TOP },
  { id: 'sea', name: ['The sea', 'Biển khơi'], top: 0, bottom: WORLD_HEIGHT },
];

const ZONES: Array<{ id: ZoneId; x: number; y: number }> = [
  { id: 'beach', x: -120, y: 600 },
  { id: 'town', x: 372, y: 530 },
  { id: 'farm', x: 370, y: 700 },
  { id: 'lakeside', x: 372, y: 1330 },
  { id: 'forest', x: 1110, y: 520 },
  { id: 'cavern', x: 1850, y: 440 },
  { id: 'frost_cavern', x: 1640, y: 1270 },
];

const MOUNTAIN: Array<{ id: ZoneId; x: number; y: number; camp?: string }> = [
  { id: 'foothill', x: 1400, y: -5440, camp: 'foot' },
  { id: 'peak', x: 800, y: -8620, camp: 'peak' },
];
const NORTH: typeof MOUNTAIN = [
  { id: 'meadow', x: 560, y: -760 },
  { id: 'pinewood', x: 640, y: -2560, camp: 'river' },
  { id: 'falls', x: 1420, y: -4480, camp: 'falls' },
];
const SEA: typeof MOUNTAIN = [{ id: 'sea', x: -1240, y: 900, camp: 'rest' }];
const regionOf = (y: number, x = 0): Region => (y >= 0 && x < -330 ? 'sea' : null) ?? REGIONS.find((r) => y >= r.top && y < r.bottom)?.id ?? 'home';

export function WorldMapModal({ language, currentZone, hero, goal, camps, paint, onTravel, onClose }: WorldMapModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [region, setRegion] = useState<Region>(regionOf(hero.y, hero.x));
  const tr = (en: string, vi: string) => t(language, en, vi);
  const north = region === 'valley' || region === 'mountain';
  const [west, east] = region === 'sea' ? [SEA_MIN_X, WORLD_MIN_X] : [WORLD_MIN_X, WORLD_WIDTH];
  const { top, bottom } = REGIONS.find((r) => r.id === region)!;
  const place = (x: number, y: number) => ({
    left: `${Math.min(99, ((x - west) / (east - west)) * 100)}%`,
    top: `${((y - top) / (bottom - top)) * 100}%`,
  });
  const zones: typeof NORTH = region === 'home' ? ZONES : region === 'sea' ? SEA : region === 'valley' ? NORTH : MOUNTAIN;

  useEffect(() => {
    if (canvasRef.current) paint(canvasRef.current, region);
    // The game is paused while the map is open, so one paint is enough
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [region]);

  const isLocked = (camp?: string) => Boolean(camp && !camps.includes(camp));
  const zoneButton = ({ id, camp }: (typeof NORTH)[number], className = '') => (
    <button
      type="button"
      disabled={isLocked(camp)}
      title={isLocked(camp) ? tr('Light its camp fire first', 'Phải tới nhóm lửa trại trước') : undefined}
      onClick={() => onTravel(id)}
      aria-current={id === currentZone ? 'location' : undefined}
      className={`hud-tag disabled:opacity-60 ${id === currentZone ? 'hud-tag-current' : ''} ${className}`}
    >
      {getZoneLabel(id, language)}{isLocked(camp) && tr(' (no fire yet)', ' (chưa nhóm lửa)')}
    </button>
  );

  return (
    <Panel
      title={tr('Where to?', 'Đi đâu?')}
      lang={language}
      tabs={REGIONS.map(({ id, name }) => ({ id, label: tr(...name) }))}
      tab={region}
      onTab={setRegion}
      counter
      onClose={onClose}
    >
      <div className={`atlas ${north ? 'atlas-tall' : ''}`}>
        <div className="atlas-map">
          <canvas
            key={region}
            ref={canvasRef}
            width={region === 'sea' ? 336 : north ? 225 : 1350}
            height={region === 'sea' ? 159 : north ? 427 : 950}
            className="block w-full"
            style={{ imageRendering: region !== 'home' ? 'pixelated' : 'auto' }}
          />
          {regionOf(hero.y, hero.x) === region && (
            <span className="atlas-hero" style={place(hero.x, hero.y)} title={tr('You are here', 'Bạn đang ở đây')} />
          )}
          {goal && regionOf(goal.y, goal.x) === region && (
            <span className="atlas-goal" style={place(goal.x, goal.y)} title={tr('The quest you follow', 'Việc đang theo')} />
          )}
          {north && [...PLACES, { name: ['Mistwood', 'Rừng Sương Mù'] as [string, string], at: [1790, -3180] as [number, number] }]
            .filter(({ at }) => regionOf(at[1]) === region)
            .map(({ name, at }) => <span key={name[0]} className="atlas-name" style={place(at[0], at[1])}>{tr(name[0], name[1])}</span>)}
          {region === 'sea' && [...ISLES, REEF].filter((i) => i.name[0] !== 'Lantern Rest').map(({ name, x, y, ry }) => <span key={name[0]} className="atlas-name whitespace-nowrap" style={place(x, y + ry + 70)}>{tr(...name)}</span>)}
          {zones.map((z) => (
            <div key={z.id} className="atlas-tag" style={place(z.x, z.y)}>{zoneButton(z)}</div>
          ))}
        </div>
        {/* Where the map is too small to write on */}
        <div className="atlas-list">
          {zones.map((z) => <div key={z.id}>{zoneButton(z, 'w-full')}</div>)}
        </div>
      </div>
    </Panel>
  );
}
