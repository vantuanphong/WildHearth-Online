import { useEffect, useRef } from 'react';
import { ensureSpritesLoaded, getLoadedSprite, getLoadedTile, LoadedSpriteKey } from '../game/assetLoader';
import { getDressedHero } from '../game/heroLook';
import { HeroLook, Worn } from '../game/types';
import { getRunFrame } from '../game/run';
import { canRun, getBody } from '../game/wardrobe';
import { WEAPONS, WeaponId } from '../game/weapons';

const WIDE = 116;
const TALL = 132;
/** Seconds for each part of the little show: stand, walk left, walk right, jump, strike. */
const STAND = 1.6;
const WALK = 1.1;
const JUMP = 0.75;
const STRIKE = 0.4;
const SHOW = STAND + WALK * 2 + JUMP + STRIKE;
/** Seconds for one breath, and how much of him stays still in it. */
const BREATH = 2.6;
const LEGS = 26;

interface Shot { key: LoadedSpriteKey; x: number; up: number; left: boolean; turn?: number; stride?: number }

function getShot(time: number): Shot {
  let s = time % SHOW;
  if (s < STAND) return { key: 'hero', x: 0, up: 0, left: false };
  s -= STAND;
  if (s < WALK * 2) {
    const p = s / WALK;
    return { key: Math.floor(s * 7) % 2 ? 'heroWalk' : 'hero', x: p < 1 ? -Math.sin(p * Math.PI) * 26 : Math.sin((p - 1) * Math.PI) * 26, up: Math.floor(s * 7) % 2, left: p < 0.5 || p > 1.5, stride: s * 12 };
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

/** The weapon as he holds it standing still, from the middle of his feet. A heavy one stands beside him. */
function drawInHand(ctx: CanvasRenderingContext2D, id: WeaponId) {
  const { sprite: key, grip, heavy } = WEAPONS[id];
  const sprite = getLoadedSprite(key);
  const [x, up] = heavy ? [28, 17] : [17, 25];
  if (sprite) ctx.drawImage(sprite, x - Math.round(sprite.width * grip[0]), -up - Math.round(sprite.height * grip[1]));
}

/**
 * The hero on a patch of meadow. With a weapon he stands and breathes; without one he moves about, so
 * that every colour is seen from more than one side.
 */
export function HeroStage({ look, worn, weapon, className }: { look?: HeroLook; worn?: Worn; weapon?: WeaponId; className: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const shown = useRef({ look, worn, weapon });
  shown.current = { look, worn, weapon };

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
      const time = still ? 0 : (now - began) / 1000;
      const { look: colours, worn: clothes, weapon: held } = shown.current;
      const shot = getShot(held ? 0 : time);
      if (shot.stride !== undefined && canRun(clothes)) Object.assign(shot, { key: getRunFrame(shot.stride).key, up: 0 });
      const sprite = getDressedHero(shot.key, colours, clothes);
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
        const middle = getBody(sprite).height / 2;
        ctx.translate(0, -middle);
        ctx.rotate(shot.turn);
        ctx.translate(0, middle);
      }
      const [left, top] = [-Math.round(sprite.width / 2), -sprite.height + 1];
      if (held) {
        const dip = time % BREATH > BREATH / 2 ? 1 : 0;
        const above = sprite.height - LEGS;
        ctx.translate(0, dip);
        ctx.drawImage(sprite, 0, above, sprite.width, LEGS, left, top + above - dip, sprite.width, LEGS);
        ctx.drawImage(sprite, 0, 0, sprite.width, above, left, top, sprite.width, above);
        drawInHand(ctx, held);
      } else ctx.drawImage(sprite, left, top);
      ctx.restore();
    };
    frame = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={ref} width={WIDE} height={TALL} className={`hero-stage map-frame ${className}`} aria-hidden="true" />;
}
