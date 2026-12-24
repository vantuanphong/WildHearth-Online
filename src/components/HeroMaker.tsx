import { useEffect, useRef, useState } from 'react';
import { Dices } from 'lucide-react';
import { ensureSpritesLoaded, getLoadedTile, LoadedSpriteKey } from '../game/assetLoader';
import { sfx } from '../game/audio';
import { DYES, getDressedHero, LOOK_PARTS, PART_NAMES, readLook, rollLook } from '../game/heroLook';
import { t } from '../game/i18n';
import { HeroLook, LanguageCode } from '../game/types';
import { Panel } from './Panel';

const WIDE = 116;
const TALL = 132;
/** Seconds for each part of the little show: stand, walk left, walk right, jump, strike. */
const STAND = 1.6;
const WALK = 1.1;
const JUMP = 0.75;
const STRIKE = 0.4;
const SHOW = STAND + WALK * 2 + JUMP + STRIKE;

interface Shot { key: LoadedSpriteKey; x: number; up: number; left: boolean; turn?: number }

function getShot(time: number): Shot {
  let s = time % SHOW;
  if (s < STAND) return { key: 'hero', x: 0, up: 0, left: false };
  s -= STAND;
  if (s < WALK * 2) {
    const p = s / WALK;
    return { key: Math.floor(s * 7) % 2 ? 'heroWalk' : 'hero', x: p < 1 ? -Math.sin(p * Math.PI) * 26 : Math.sin((p - 1) * Math.PI) * 26, up: Math.floor(s * 7) % 2, left: p < 0.5 || p > 1.5 };
  }
  s -= WALK * 2;
  if (s < JUMP) {
    const p = s / JUMP;
    const up = p < 0.12 || p > 0.88 ? 0 : Math.sin(((p - 0.12) / 0.76) * Math.PI) * 32;
    if (!up) return { key: 'heroLand', x: 0, up, left: false };
    return p < 0.32 ? { key: 'heroUp', x: 0, up, left: false } : p < 0.7 ? { key: 'heroTuck', x: 0, up, left: false, turn: ((p - 0.32) / 0.38) * Math.PI * 2 } : { key: 'heroFall', x: 0, up, left: false };
  }
  return { key: 'heroAttack', x: 4, up: 0, left: false };
}

/** The hero on a patch of meadow, moving about, so that every colour is seen from more than one side. */
function Stage({ look }: { look: HeroLook }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const shown = useRef(look);
  shown.current = look;

  useEffect(() => {
    ensureSpritesLoaded();
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const began = performance.now();
    let frame = 0;
    const paint = (now: number) => {
      frame = requestAnimationFrame(paint);
      const ctx = ref.current?.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      const meadow = getLoadedTile('meadowTile');
      if (meadow) ctx.drawImage(meadow, 0, 0, WIDE, TALL, 0, 0, WIDE, TALL);
      // As deep a green as the meadow has under the game's own light
      ctx.fillStyle = 'rgba(28, 52, 44, 0.42)';
      ctx.fillRect(0, 0, WIDE, TALL);
      const shot = getShot(still ? 0 : (now - began) / 1000);
      const sprite = getDressedHero(shot.key, shown.current);
      if (!sprite) return;
      const [x, y] = [Math.round(WIDE / 2 + shot.x), TALL - 22];
      ctx.fillStyle = 'rgba(20, 26, 20, 0.3)';
      ctx.beginPath();
      ctx.ellipse(x, y, 19 - shot.up * 0.2, 5 - shot.up * 0.05, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(x, y - Math.round(shot.up));
      if (shot.left) ctx.scale(-1, 1);
      if (shot.turn) {
        ctx.translate(0, -sprite.height / 2);
        ctx.rotate(shot.turn);
        ctx.translate(0, sprite.height / 2);
      }
      ctx.drawImage(sprite, -Math.round(sprite.width / 2), -sprite.height + 1);
      ctx.restore();
    };
    frame = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={ref} width={WIDE} height={TALL} className="maker-stage map-frame" aria-hidden="true" />;
}

interface HeroMakerProps {
  lang: LanguageCode;
  /** Given for a hero who already exists: only the colours change. */
  look?: HeroLook;
  onDone: (look: HeroLook, name: string) => void;
  onClose: () => void;
}

/** Names a new hero and picks the colours. */
export function HeroMaker({ lang, look: worn, onDone, onClose }: HeroMakerProps) {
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
  const done = () => onDone(look, name.trim() || tr('Wayfarer', 'Lữ khách'));

  return (
    <Panel title={worn ? tr('Change colours', 'Đổi màu') : tr('Who are you?', 'Bạn là ai?')} lang={lang} narrow fit onClose={onClose}>
      <div className="maker">
        <Stage look={look} />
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
              <Dices className="h-5 w-5" />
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
