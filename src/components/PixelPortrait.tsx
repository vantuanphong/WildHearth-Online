import { useEffect, useRef, useState } from 'react';
import { ensureSpritesLoaded, subscribeSpritesLoaded } from '../game/assetLoader';
import { Variant } from '../game/bestiary';
import { getMonsterImage } from '../game/monsterArt';
import { getMonsterSprite } from '../game/sprites';
import { MonsterSpecies, PetRarity } from '../game/types';

export function PixelPortrait({
  species,
  variant,
  stage,
  rarity,
  tamed = true,
  size = 44,
}: {
  species: MonsterSpecies;
  variant?: Variant;
  /** How far a pet has evolved. */
  stage?: 0 | 1 | 2;
  rarity?: PetRarity;
  tamed?: boolean;
  size?: number;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    ensureSpritesLoaded();
    return subscribeSpritesLoaded(() => setTick((t) => t + 1));
  }, []);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const loaded = getMonsterImage(species, { variant, stage, rarity });

    if (loaded) {
      const ratio = Math.min(canvas.width / loaded.width, canvas.height / loaded.height);
      const dw = Math.round(loaded.width * ratio);
      const dh = Math.round(loaded.height * ratio);
      ctx.drawImage(
        loaded,
        Math.round((canvas.width - dw) / 2),
        Math.round((canvas.height - dh) / 2),
        dw,
        dh
      );
      return;
    }

    const sprite = getMonsterSprite(species, tamed, 2);
    ctx.drawImage(sprite, 0, 0, sprite.width, sprite.height, 0, 0, canvas.width, canvas.height);
  }, [species, variant, stage, rarity, tamed, tick]);

  return (
    <canvas
      ref={ref}
      width={64}
      height={64}
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
      className="shrink-0"
      aria-hidden="true"
    />
  );
}
