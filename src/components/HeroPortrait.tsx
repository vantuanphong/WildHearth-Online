import { useEffect, useRef } from 'react';
import { ensureSpritesLoaded, subscribeSpritesLoaded } from '../game/assetLoader';
import { getDressedHero } from '../game/heroLook';
import { HeroLook, Worn } from '../game/types';
import { getWornId } from '../game/wardrobe';

/** The hero's head and shoulders, cropped from the walking sprite. */
export function HeroPortrait({ look, worn: clothes }: { look?: HeroLook; worn?: Worn }) {
  const worn = `${look && Object.values(look).join()}/${getWornId(clothes)}`;
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const paint = () => {
      const ctx = ref.current?.getContext('2d');
      const sprite = getDressedHero('hero', look, clothes);
      if (!ctx || !sprite) return;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 48, 48);
      const side = Math.round(sprite.height * 0.56);
      ctx.drawImage(sprite, Math.round((sprite.width - side) / 2), 0, side, side, 0, 0, 48, 48);
    };
    ensureSpritesLoaded();
    paint();
    return subscribeSpritesLoaded(paint);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [worn]);

  return <canvas ref={ref} width={48} height={48} className="h-full w-full" aria-hidden="true" />;
}
