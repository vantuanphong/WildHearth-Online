import { useEffect, useRef } from 'react';
import { ensureSpritesLoaded, getLoadedSprite, subscribeSpritesLoaded } from '../game/assetLoader';

/** The hero's head and shoulders, cropped from the walking sprite. */
export function HeroPortrait() {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const paint = () => {
      const ctx = ref.current?.getContext('2d');
      const sprite = getLoadedSprite('hero');
      if (!ctx || !sprite) return;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 48, 48);
      const side = Math.round(sprite.height * 0.56);
      ctx.drawImage(sprite, Math.round((sprite.width - side) / 2), 0, side, side, 0, 0, 48, 48);
    };
    ensureSpritesLoaded();
    paint();
    return subscribeSpritesLoaded(paint);
  }, []);

  return <canvas ref={ref} width={48} height={48} className="h-full w-full" aria-hidden="true" />;
}
