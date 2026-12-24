import { ensureSpritesLoaded, getSpritesLeft, getTileRevision, subscribeSpritesLoaded } from './assetLoader';
import { WORLD_HEIGHT, WORLD_MIN_X, WORLD_WIDTH } from './data';
import { paintWorldGround } from './terrain';
import { HOUSES, TOWN_NPCS, VILLAGE_STALLS } from './village';
import { getHouseImage, getNpcImage, getStallImage } from './villageScene';

interface WorldGround {
  ground: HTMLCanvasElement;
  /** The same, small enough for the corner of the screen. */
  mini: HTMLCanvasElement;
  tiles: number;
}

let painted: WorldGround | null = null;

/** The ground of the village and the woods. Painted once, and again only if a tile arrived since. */
export function getWorldGround(): WorldGround {
  if (painted?.tiles === getTileRevision()) return painted;
  const ground = document.createElement('canvas');
  ground.width = WORLD_WIDTH - WORLD_MIN_X;
  ground.height = WORLD_HEIGHT;
  const ctx = ground.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  ctx.translate(-WORLD_MIN_X, 0);
  paintWorldGround(ctx);
  ctx.restore();

  const mini = document.createElement('canvas');
  mini.width = 368;
  mini.height = Math.round((368 * ground.height) / ground.width);
  const small = mini.getContext('2d')!;
  small.imageSmoothingQuality = 'high';
  small.drawImage(ground, 0, 0, mini.width, mini.height);
  painted = { ground, mini, tiles: getTileRevision() };
  return painted;
}

/** Gets the slow pictures ready behind the title, a piece at a time, so that the game opens at once. */
export function prepareWorld(): () => void {
  const jobs: Array<() => unknown> = [
    ...TOWN_NPCS.map((npc) => () => getNpcImage(npc)),
    ...HOUSES.map((h) => () => getHouseImage(h.roof)),
    ...VILLAGE_STALLS.map((s) => () => getStallImage(s.awning)),
    getWorldGround,
  ];
  let timer = 0;
  const work = () => {
    jobs.shift()?.();
    if (jobs.length) timer = window.setTimeout(work, 30);
  };
  const begin = () => {
    if (getSpritesLeft() > 0 || timer) return;
    timer = window.setTimeout(work, 60);
  };
  const stopListening = subscribeSpritesLoaded(begin);
  ensureSpritesLoaded();
  begin();
  return () => {
    stopListening();
    window.clearTimeout(timer);
  };
}
