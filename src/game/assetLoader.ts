import type { RunKey } from './run';
import { rememberOriginal } from './tileAverage';
import type { ShellId, WildOnly, WoodId } from './types';

// Sprites and terrain tiles, already cut out and sized by tools/bakeSprites.ts.
// To add one: put the picture in src/assets/images, list it in that tool, and run it.

/** Cut by tools/cut_poses.py. "Bare" is the same plant after picking. */
export type DrawnPlantKey =
  | 'birchTree'
  | 'appleTree'
  | 'appleTreeBare'
  | 'appleTreeUnripe'
  | 'orangeTree'
  | 'orangeTreeBare'
  | 'orangeTreeUnripe'
  | 'berryBush'
  | 'berryBushBare'
  | 'berryBushUnripe'
  | 'blueberryBush'
  | 'blueberryBushBare'
  | 'blueberryBushUnripe';

/** Things inside the houses, cut by tools/cut_furniture.py. */
export type FurnitureSpriteKey =
  | 'inBed' | 'inStove' | 'inTable' | 'inChair' | 'inShelf' | 'inChest' | 'inWardrobe' | 'inWorkbench' | 'inCardtable'
  | 'inBasket' | 'inRack' | 'inCounter' | 'inPlant' | 'inWindow' | 'inWheel' | 'inBarrels' | 'inTv';

/** Things the pets use on the farm, cut by tools/cut_farm.py. */
export type FarmSpriteKey = 'farmChest' | 'farmTrough' | 'farmTroughFull' | 'farmNest' | 'farmRock' | 'farmPress';

/** Cut by tools/cut_wood.py. */
export type WoodSpriteKey =
  | 'axe' | 'stumpWood' | 'stumpBirch' | 'saplingPine' | 'saplingLeaf' | 'saplingMaple'
  | `${'woodBit' | 'seedBit'}_${WoodId}`;

/** Cut by tools/cut_shore.py. */
export type ShoreSpriteKey = 'beehive' | `bit_${ShellId | 'honey'}`;

/** Cut by tools/cut_tower.py. */
export type TowerSpriteKey = `tower${'Ruin' | 'Base' | 'Open' | 'Dark' | 'Lit'}`;

export type LoadedSpriteKey =
  | TowerSpriteKey
  | ShoreSpriteKey
  | WoodSpriteKey
  | FurnitureSpriteKey
  | FarmSpriteKey
  | 'hero'
  | 'heroWalk'
  | 'heroAttack'
  /** Built by tools/cut_run.py. */
  | RunKey
  /** Cut by tools/cut_jump.py. */
  | 'heroUp'
  | 'heroTuck'
  | 'heroFall'
  | 'heroLand'
  | 'heroStomp'
  | 'heroSit'
  | 'heroRide'
  | 'heroFly'
  | 'flySword'
  | 'sage'
  | 'cottage'
  | 'cherryTree'
  | 'pineTree'
  | 'oakTree'
  | 'autumnTree'
  | DrawnPlantKey
  | 'palmTree'
  | 'lanternPost'
  | 'slime'
  | 'fox'
  | 'fountain'
  | 'hearth'
  | 'pickaxe'
  | `ore${'Copper' | 'Iron' | 'Crystal'}${'' | 'Bit'}`
  | 'stall'
  | 'greenhouse'
  | 'merchant'
  | 'blacksmith'
  | 'farmer'
  | 'mushroom'
  | 'golem'
  | 'sheep'
  | 'otter'
  | 'goat'
  | WildOnly
  | 'boat'
  | 'boatFront'
  | 'boatBare'
  | 'boatFrontBare'
  | 'boatBackBare'
  | 'boatBack'
  | 'bush'
  | 'well'
  | 'bench'
  | 'crate'
  | 'barrel'
  | 'flowerPot'
  | 'weaponSword'
  | 'weaponBow'
  | 'weaponStaff'
  /** Cut by tools/cut_blades.py, standing upright. */
  | 'weaponGreatsword';

/** Drawn poses of a monster, cut by tools/cut_poses.py. Same scale as its standing picture. Not every species has them all. */
export type MonsterPose = 'Step1' | 'Step2' | 'Step3' | 'Step4' | 'Windup' | 'Raise' | 'Slam' | 'Hurt';
export type LoadedPoseKey = `${'golem' | 'fox' | 'mushroom' | 'sheep' | 'slime' | 'otter' | 'goat' | WildOnly}${MonsterPose}`;

export type LoadedTileKey =
  | 'meadowTile'
  | 'cobbleTile'
  | 'forestTile'
  | 'soilTile'
  | 'sandTile'
  | 'oceanTile';

const spriteUrls = import.meta.glob<string>('../assets/sprites/*.png', { eager: true, query: '?url', import: 'default' });
/** Which part of the hero each pixel is, see tools/hero_masks.py. */
const maskUrls = import.meta.glob<string>('../assets/masks/*.png', { eager: true, query: '?url', import: 'default' });
/** Outfits, their masks and hats, see wardrobe.ts. */
const clothUrls = import.meta.glob<string>(['../assets/outfits/*/*.png', '../assets/hats/*.png'], { eager: true, query: '?url', import: 'default' });
const tileUrls = import.meta.glob<string>('../assets/tiles/*.png', { eager: true, query: '?url', import: 'default' });

const cache = new Map<LoadedSpriteKey | LoadedPoseKey, HTMLCanvasElement>();
const tileCache = new Map<LoadedTileKey, HTMLCanvasElement>();
const maskCache = new Map<string, HTMLCanvasElement>();
const clothCache = new Map<string, HTMLCanvasElement>();
const listeners = new Set<() => void>();
let tileRevision = 0;
let started = false;
let left = Object.keys(spriteUrls).length + Object.keys(maskUrls).length + Object.keys(clothUrls).length + Object.keys(tileUrls).length;

const getFileName = (path: string) => path.slice(path.lastIndexOf('/') + 1, -4);

function loadAll(urls: Record<string, string>, done: (key: string, canvas: HTMLCanvasElement) => void, toKey = getFileName) {
  for (const [path, url] of Object.entries(urls)) {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      canvas.getContext('2d')!.drawImage(img, 0, 0);
      rememberOriginal(canvas, img);
      done(toKey(path), canvas);
      left -= 1;
      listeners.forEach((cb) => cb());
    };
    img.onerror = () => {
      left -= 1;
      listeners.forEach((cb) => cb());
    };
    img.src = url;
  }
}

export function ensureSpritesLoaded(): void {
  if (started || typeof window === 'undefined') return;
  started = true;
  loadAll(spriteUrls, (key, canvas) => cache.set(key as LoadedSpriteKey | LoadedPoseKey, canvas));
  loadAll(maskUrls, (key, canvas) => maskCache.set(key, canvas));
  loadAll(clothUrls, (key, canvas) => clothCache.set(key, canvas), (path) => path.slice('../assets/'.length, -4));
  loadAll(tileUrls, (key, canvas) => {
    tileCache.set(key as LoadedTileKey, canvas);
    tileRevision += 1;
  });
}

export function getLoadedSprite(key: LoadedSpriteKey | LoadedPoseKey): HTMLCanvasElement | null {
  return cache.get(key) ?? null;
}

export function getLoadedMask(key: LoadedSpriteKey): HTMLCanvasElement | null {
  return maskCache.get(key) ?? null;
}

/** By its path under src/assets, like "outfits/farmer/hero". */
export function getClothing(path: string): HTMLCanvasElement | null {
  return clothCache.get(path) ?? null;
}

export function getLoadedTile(key: LoadedTileKey): HTMLCanvasElement | null {
  return tileCache.get(key) ?? null;
}

/** How many pictures are still on their way. */
export const getSpritesLeft = () => left;

export function getTileRevision(): number {
  return tileRevision;
}

export function subscribeSpritesLoaded(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
