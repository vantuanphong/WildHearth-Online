import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { WORLD_HEIGHT, WORLD_MIN_X, WORLD_WIDTH } from '../game/data';
import { getZoneLabel, t } from '../game/i18n';
import { LanguageCode, ZoneId } from '../game/types';

interface WorldMapModalProps {
  language: LanguageCode;
  currentZone: ZoneId;
  hero: { x: number; y: number };
  paint: (canvas: HTMLCanvasElement) => void;
  onTravel: (zone: ZoneId) => void;
  onClose: () => void;
}

const ZONES: Array<{ id: ZoneId; x: number; y: number }> = [
  { id: 'beach', x: -120, y: 600 },
  { id: 'town', x: 372, y: 530 },
  { id: 'farm', x: 370, y: 700 },
  { id: 'lakeside', x: 372, y: 1330 },
  { id: 'forest', x: 1110, y: 520 },
  { id: 'cavern', x: 1850, y: 440 },
  { id: 'frost_cavern', x: 1640, y: 1270 },
];

const place = (x: number, y: number) => ({
  left: `${((x - WORLD_MIN_X) / (WORLD_WIDTH - WORLD_MIN_X)) * 100}%`,
  top: `${(y / WORLD_HEIGHT) * 100}%`,
});

export function WorldMapModal({ language, currentZone, hero, paint, onTravel, onClose }: WorldMapModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (canvasRef.current) paint(canvasRef.current);
    // The game is paused while the map is open, so one paint is enough
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const zoneButton = (id: ZoneId, className: string) => (
    <button
      type="button"
      onClick={() => onTravel(id)}
      aria-current={id === currentZone ? 'location' : undefined}
      className={`hud-tag ${id === currentZone ? 'hud-tag-current' : ''} ${className}`}
    >
      {getZoneLabel(id, language)}
    </button>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t(language, 'World map', 'Bản đồ')}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#140E0A]/75 p-3"
      onClick={onClose}
    >
      <div
        className="hud-frame max-h-full w-full max-w-[min(1080px,118vh)] overflow-y-auto p-3 text-[#FFF1D0]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-3xl leading-none">{t(language, 'Where to?', 'Đi đâu?')}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(language, 'Close', 'Đóng')}
            className="flex h-11 w-11 items-center justify-center hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="relative border-2 border-[#2A170C]">
          <canvas ref={canvasRef} width={1350} height={950} className="block w-full" style={{ imageRendering: 'auto' }} />
          <span
            className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 border-2 border-[#2A170C] bg-white"
            style={place(hero.x, hero.y)}
            aria-hidden="true"
          />
          {ZONES.map((z) => (
            <div key={z.id} className="absolute hidden -translate-x-1/2 -translate-y-1/2 sm:block" style={place(z.x, z.y)}>
              {zoneButton(z.id, '')}
            </div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:hidden">
          {ZONES.map((z) => (
            <div key={z.id}>{zoneButton(z.id, 'w-full')}</div>
          ))}
        </div>
      </div>
    </div>
  );
}
