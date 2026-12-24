import { LoadedSpriteKey, getLoadedSprite } from './assetLoader';
import { drawSnowCap } from './groundCover';
import { SpriteTint, tintSprite } from './spriteTint';
import { HOUSES, PEN_ANIMALS, VILLAGE_STALLS, WorldNpc } from './village';

const tinted = new Map<string, HTMLCanvasElement>();

function getTinted(id: string, key: LoadedSpriteKey, tints?: SpriteTint[]): HTMLCanvasElement | null {
  const ready = tinted.get(id);
  if (ready) return ready;
  const sprite = getLoadedSprite(key);
  if (!sprite || !tints) return sprite;
  const result = tintSprite(sprite, tints);
  tinted.set(id, result);
  return result;
}

const roofTint = (to: string): SpriteTint[] => [{ hue: [340, 19], sat: 0.3, light: [0.12, 0.62], y: [0, 0.62], to }];
// The picture leaves the back of the stall blank white, so shade it in
const stallBack: SpriteTint = { hue: [0, 360], sat: 0, light: [0.94, 1], y: [0.34, 0.75], to: '#5A3A22' };
const awningTint = (to: string): SpriteTint => ({ hue: [90, 170], sat: 0.2, light: [0.1, 0.6], y: [0, 0.42], to });

export function getStallImage(awning?: string): HTMLCanvasElement | null {
  return getTinted(`stall-${awning}`, 'stall', awning ? [stallBack, awningTint(awning)] : [stallBack]);
}

export function getHouseImage(roof?: string): HTMLCanvasElement | null {
  return getTinted(`house-${roof}`, 'cottage', roof ? roofTint(roof) : undefined);
}

export function getNpcImage(npc: WorldNpc): HTMLCanvasElement | null {
  return getTinted(`npc-${npc.id}`, npc.sprite, npc.tint);
}

export interface SceneItem {
  y: number;
  draw: () => void;
}

interface SceneView {
  elapsed: number;
  evening: number;
  /** Snow lying on roofs, 0 to 1. */
  snow: number;
  hero: { x: number; y: number };
  isVisible: (x: number, y: number) => boolean;
}

/** Houses, stalls and pen animals of the lakeside quarter, ready to be depth-sorted. */
export function getVillageItems(ctx: CanvasRenderingContext2D, view: SceneView): SceneItem[] {
  const { elapsed, evening, snow, hero, isVisible } = view;
  const items: SceneItem[] = [];

  const shadow = (x: number, y: number, w: number) => {
    ctx.fillStyle = 'rgba(24, 18, 10, 0.24)';
    ctx.fillRect(Math.round(x - w / 2), y - 4, w, 12);
  };

  HOUSES.forEach((house, i) => {
    if (!isVisible(house.x, house.y - 50)) return;
    const sprite = getHouseImage(house.roof);
    if (!sprite) return;
    const h = Math.round((sprite.height / sprite.width) * house.w);
    items.push({
      y: house.y,
      draw: () => {
        shadow(house.x, house.y, house.w - 6);
        if (evening > 0.08) {
          ctx.fillStyle = `rgba(255, 210, 120, ${evening * 0.26})`;
          ctx.beginPath();
          ctx.ellipse(house.x, house.y + 5, 40, 13, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        const hidesHero = hero.y < house.y - 8 && hero.y > house.y - h && Math.abs(hero.x - house.x) < house.w / 2;
        ctx.globalAlpha = hidesHero ? 0.45 : 1;
        ctx.drawImage(sprite, Math.round(house.x - house.w / 2), house.y - h, house.w, h);
        drawSnowCap(ctx, sprite, Math.round(house.x - house.w / 2), house.y - h, house.w, h, snow, 0.56);
        ctx.globalAlpha = 1;
        for (let puff = 0; puff < 3; puff += 1) {
          const rise = (elapsed * 0.3 + puff / 3 + i * 0.17) % 1;
          ctx.fillStyle = `rgba(250, 246, 238, ${(1 - rise) * 0.42})`;
          const size = 4 + Math.round(rise * 6);
          ctx.fillRect(
            Math.round(house.x + house.w * 0.27 + rise * 14 + Math.sin(elapsed + puff) * 3),
            Math.round(house.y - h * 0.94 - rise * 34),
            size,
            size
          );
        }
      },
    });
  });

  VILLAGE_STALLS.forEach((stall) => {
    if (!isVisible(stall.x, stall.y)) return;
    const sprite = getStallImage(stall.awning);
    if (!sprite) return;
    const w = 120;
    const h = Math.round((sprite.height / sprite.width) * w);
    items.push({
      y: stall.y,
      draw: () => {
        shadow(stall.x, stall.y + 6, w - 14);
        ctx.drawImage(sprite, stall.x - w / 2, stall.y + 8 - h, w, h);
        drawSnowCap(ctx, sprite, stall.x - w / 2, stall.y + 8 - h, w, h, snow, 0.34);
      },
    });
  });

  PEN_ANIMALS.forEach((animal, i) => {
    if (!isVisible(animal.x, animal.y)) return;
    const sprite = getLoadedSprite(animal.sprite);
    if (!sprite) return;
    // A slow stroll with a rest at both ends
    const walk = Math.max(-1, Math.min(1, Math.sin(elapsed * 0.4 + i * 2.1) * 1.6));
    const x = animal.x + walk * 14;
    const goingLeft = Math.cos(elapsed * 0.4 + i * 2.1) < 0;
    const hop = Math.abs(walk) < 1 ? Math.abs(Math.sin(elapsed * 6 + i)) * 2 : 0;
    const w = Math.round((sprite.width / sprite.height) * animal.h);
    items.push({
      y: animal.y,
      draw: () => {
        ctx.fillStyle = 'rgba(20, 26, 20, 0.24)';
        ctx.beginPath();
        ctx.ellipse(x, animal.y + 2, w * 0.36, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.save();
        ctx.translate(Math.round(x), Math.round(animal.y + 3 - hop));
        if (goingLeft) ctx.scale(-1, 1);
        ctx.drawImage(sprite, -w / 2, -animal.h, w, animal.h);
        ctx.restore();
      },
    });
  });

  return items;
}
