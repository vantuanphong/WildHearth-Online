// Smart offscreen sprite loader with exterior-only floodfill white background removal.
// Keeps white eyes, cream blossoms, and glowing flame highlights 100% intact,
// and pre-scales assets down to crisp game dimensions for blazing 60 FPS blitting.

export type LoadedSpriteKey =
  | 'hero'
  | 'heroWalk'
  | 'heroAttack'
  | 'cottage'
  | 'cherryTree'
  | 'pineTree'
  | 'oakTree'
  | 'autumnTree'
  | 'palmTree'
  | 'lanternPost'
  | 'slime'
  | 'fox'
  | 'fountain'
  | 'stall'
  | 'greenhouse'
  | 'merchant'
  | 'blacksmith'
  | 'farmer'
  | 'mushroom'
  | 'golem'
  | 'sheep'
  | 'bush'
  | 'well'
  | 'bench'
  | 'crate'
  | 'barrel'
  | 'flowerPot'
  | 'weaponSword'
  | 'weaponBow'
  | 'weaponStaff';

export type LoadedTileKey =
  | 'meadowTile'
  | 'cobbleTile'
  | 'forestTile'
  | 'soilTile'
  | 'sandTile'
  | 'oceanTile';

const ASSET_CONFIG: Record<LoadedSpriteKey, { url: string; maxDim: number }> = {
  hero: { url: '/src/assets/images/sprite_hero_rpg_1797710119280.jpg', maxDim: 84 },
  heroWalk: { url: '/src/assets/images/sprite_hero_walk_1797780070104.jpg', maxDim: 84 },
  heroAttack: { url: '/src/assets/images/sprite_hero_attack_1797780067991.jpg', maxDim: 88 },
  cottage: { url: '/src/assets/images/cottage_front_rpg_1797964301205.jpg', maxDim: 228 },
  cherryTree: { url: '/src/assets/images/sprite_cherry_tree_1797710119514.jpg', maxDim: 164 },
  pineTree: { url: '/src/assets/images/sprite_pine_tree_1797710119112.jpg', maxDim: 168 },
  oakTree: { url: '/src/assets/images/sprite_oak_tree_1797777575077.jpg', maxDim: 164 },
  autumnTree: { url: '/src/assets/images/sprite_autumn_tree_1797777899083.jpg', maxDim: 164 },
  palmTree: { url: '/src/assets/images/sprite_palm_tree_1798018399894.jpg', maxDim: 172 },
  lanternPost: { url: '/src/assets/images/sprite_lantern_post_1797777898138.jpg', maxDim: 92 },
  slime: { url: '/src/assets/images/sprite_slime_pet_1797710122113.jpg', maxDim: 60 },
  fox: { url: '/src/assets/images/sprite_fox_pet_1797710121373.jpg', maxDim: 72 },
  fountain: { url: '/src/assets/images/sprite_fountain_rpg_1797710661755.jpg', maxDim: 132 },
  stall: { url: '/src/assets/images/stall_front_rpg_1797964300910.jpg', maxDim: 152 },
  greenhouse: { url: '/src/assets/images/greenhouse_front_rpg_1797964304082.jpg', maxDim: 172 },
  merchant: { url: '/src/assets/images/sprite_npc_merchant_1797710663194.jpg', maxDim: 70 },
  blacksmith: { url: '/src/assets/images/sprite_npc_blacksmith_1797777569752.jpg', maxDim: 70 },
  farmer: { url: '/src/assets/images/sprite_npc_farmer_1797777572157.jpg', maxDim: 70 },
  mushroom: { url: '/src/assets/images/sprite_mushroom_pet_1797710664247.jpg', maxDim: 60 },
  golem: { url: '/src/assets/images/sprite_golem_pet_1797710663810.jpg', maxDim: 82 },
  sheep: { url: '/src/assets/images/sprite_sheep_pet_1797777571896.jpg', maxDim: 68 },
  bush: { url: '/src/assets/images/sprite_bush_rpg_1797777576486.jpg', maxDim: 62 },
  well: { url: '/src/assets/images/sprite_well_rpg_1797777576260.jpg', maxDim: 92 },
  bench: { url: '/src/assets/images/bench_front_rpg_1797964301318.jpg', maxDim: 78 },
  crate: { url: '/src/assets/images/crate_front_rpg_1797964305075.jpg', maxDim: 54 },
  barrel: { url: '/src/assets/images/sprite_oak_barrel_1797780071639.jpg', maxDim: 48 },
  flowerPot: { url: '/src/assets/images/sprite_flower_pot_1797780075595.jpg', maxDim: 44 },
  weaponSword: { url: '/src/assets/images/sprite_weapon_sword_1797783825843.jpg', maxDim: 42 },
  weaponBow: { url: '/src/assets/images/sprite_weapon_bow_1797783826156.jpg', maxDim: 42 },
  weaponStaff: { url: '/src/assets/images/sprite_weapon_staff_1797783829853.jpg', maxDim: 44 },
};

const TILE_CONFIG: Record<LoadedTileKey, { url: string; size: number; filter: string }> = {
  meadowTile: { url: '/src/assets/images/tile_meadow_grass_1797777897489.jpg', size: 192, filter: 'brightness(1.14) saturate(1.22)' },
  cobbleTile: { url: '/src/assets/images/tile_cobble_plaza_1797777897768.jpg', size: 128, filter: 'brightness(1.07) saturate(1.06)' },
  forestTile: { url: '/src/assets/images/tile_forest_grass_1797777897834.jpg', size: 192, filter: 'brightness(1.26) saturate(1.2)' },
  soilTile: { url: '/src/assets/images/tile_farm_soil_1797777897276.jpg', size: 96, filter: 'brightness(1.06) saturate(1.08)' },
  sandTile: { url: '/src/assets/images/tile_beach_sand_1798018400715.jpg', size: 192, filter: 'brightness(1.05) saturate(1.12)' },
  oceanTile: { url: '/src/assets/images/tile_ocean_water_1798018402479.jpg', size: 192, filter: 'brightness(1.04) saturate(1.18)' },
};

const cache = new Map<LoadedSpriteKey, HTMLCanvasElement>();
const tileCache = new Map<LoadedTileKey, HTMLCanvasElement>();
const listeners = new Set<() => void>();
let tileRevision = 0;
let started = false;

function processWhiteCutout(img: HTMLImageElement, maxDim: number): HTMLCanvasElement {
  // Work at a balanced intermediate resolution (fast load, ultra-crisp cutout!)
  const workSize = 256;
  const work = document.createElement('canvas');
  work.width = workSize;
  work.height = workSize;
  const wctx = work.getContext('2d', { willReadFrequently: true })!;
  wctx.imageSmoothingEnabled = false;
  wctx.drawImage(img, 0, 0, workSize, workSize);

  const imgData = wctx.getImageData(0, 0, workSize, workSize);
  const data = imgData.data;

  // Exterior-only BFS floodfill starting from all 4 border edges
  const visited = new Uint8Array(workSize * workSize);
  const queue = new Int32Array(workSize * workSize);
  let head = 0;
  let tail = 0;

  const isBg = (idx: number): boolean => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    // Pure white or near-white JPEG background compression fringe
    const lum = r * 0.299 + g * 0.587 + b * 0.114;
    const spread = Math.max(r, g, b) - Math.min(r, g, b);
    return lum > 228 && spread < 28;
  };

  const enqueue = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= workSize || y >= workSize) return;
    const idx = y * workSize + x;
    if (visited[idx]) return;
    if (!isBg(idx)) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < workSize; x += 1) {
    enqueue(x, 0);
    enqueue(x, workSize - 1);
  }
  for (let y = 0; y < workSize; y += 1) {
    enqueue(0, y);
    enqueue(workSize - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0; // transparent
    const x = idx % workSize;
    const y = (idx - x) / workSize;
    enqueue(x + 1, y);
    enqueue(x - 1, y);
    enqueue(x, y + 1);
    enqueue(x, y - 1);
  }

  // Gently soften 1px white JPEG halo right next to dark outlines
  for (let y = 1; y < workSize - 1; y += 1) {
    for (let x = 1; x < workSize - 1; x += 1) {
      const idx = y * workSize + x;
      const p = idx * 4;
      if (data[p + 3] === 0) continue;
      const lum = data[p] * 0.299 + data[p + 1] * 0.587 + data[p + 2] * 0.114;
      if (lum > 235) {
        const touchesBg =
          data[(idx - 1) * 4 + 3] === 0 ||
          data[(idx + 1) * 4 + 3] === 0 ||
          data[(idx - workSize) * 4 + 3] === 0 ||
          data[(idx + workSize) * 4 + 3] === 0;
        if (touchesBg) {
          data[p + 3] = 0;
        }
      }
    }
  }

  wctx.putImageData(imgData, 0, 0);

  // Tightly crop transparent padding so feet/trunks align sharply on shadows
  let minX = workSize;
  let minY = workSize;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < workSize; y += 1) {
    for (let x = 0; x < workSize; x += 1) {
      if (data[(y * workSize + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX <= minX || maxY <= minY) return work;

  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const scale = maxDim / Math.max(cw, ch);
  const outW = Math.max(1, Math.round(cw * scale));
  const outH = Math.max(1, Math.round(ch * scale));

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const octx = out.getContext('2d')!;
  octx.imageSmoothingEnabled = false;
  octx.drawImage(work, minX, minY, cw, ch, 0, 0, outW, outH);
  return out;
}

function loadOpaqueTile(img: HTMLImageElement, size: number, filter: string): HTMLCanvasElement {
  // 1. Draw raw filtered tile
  const raw = document.createElement('canvas');
  raw.width = size;
  raw.height = size;
  const rctx = raw.getContext('2d')!;
  rctx.imageSmoothingEnabled = false;
  rctx.filter = filter;
  rctx.drawImage(img, 0, 0, size, size);
  rctx.filter = 'none';

  // 2. Build a half-shifted copy whose borders live safely in the center
  const half = Math.floor(size / 2);
  const srcData = rctx.getImageData(0, 0, size, size).data;
  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const octx = out.getContext('2d')!;
  const dstImg = octx.createImageData(size, size);
  const dst = dstImg.data;

  // 3. Smooth diamond/cosine weight: 1.0 at tile center, 0.0 at outer edges
  // Blending between original and half-shifted copy forces opposite edges to match 100% seamlessly!
  const edgeWeight = (coord: number): number => {
    const t = Math.min(coord, size - 1 - coord) / (size * 0.36);
    if (t >= 1) return 1;
    if (t <= 0) return 0;
    return 0.5 - 0.5 * Math.cos(Math.PI * t);
  };

  for (let y = 0; y < size; y += 1) {
    const wy = edgeWeight(y);
    const sy = (y + half) % size;
    for (let x = 0; x < size; x += 1) {
      const wx = edgeWeight(x);
      const sx = (x + half) % size;
      const w = wx * wy; // 1 in center, 0 along every border
      const inv = 1 - w;
      const i0 = (y * size + x) * 4;
      const i1 = (sy * size + sx) * 4;
      dst[i0] = Math.round(srcData[i0] * w + srcData[i1] * inv);
      dst[i0 + 1] = Math.round(srcData[i0 + 1] * w + srcData[i1 + 1] * inv);
      dst[i0 + 2] = Math.round(srcData[i0 + 2] * w + srcData[i1 + 2] * inv);
      dst[i0 + 3] = 255;
    }
  }
  octx.putImageData(dstImg, 0, 0);
  return out;
}

export function ensureSpritesLoaded(): void {
  if (started || typeof window === 'undefined') return;
  started = true;

  (Object.keys(ASSET_CONFIG) as LoadedSpriteKey[]).forEach((key) => {
    const cfg = ASSET_CONFIG[key];
    const img = new Image();
    img.onload = () => {
      try {
        cache.set(key, processWhiteCutout(img, cfg.maxDim));
        listeners.forEach((cb) => cb());
      } catch {
        // Silently keep procedural fallback if canvas readback fails
      }
    };
    img.src = cfg.url;
  });

  (Object.keys(TILE_CONFIG) as LoadedTileKey[]).forEach((key) => {
    const cfg = TILE_CONFIG[key];
    const img = new Image();
    img.onload = () => {
      try {
        tileCache.set(key, loadOpaqueTile(img, cfg.size, cfg.filter));
        tileRevision += 1;
        listeners.forEach((cb) => cb());
      } catch {
        // Keep procedural tile fallback if canvas readback fails
      }
    };
    img.src = cfg.url;
  });
}

export function getLoadedSprite(key: LoadedSpriteKey): HTMLCanvasElement | null {
  return cache.get(key) ?? null;
}

export function getLoadedTile(key: LoadedTileKey): HTMLCanvasElement | null {
  return tileCache.get(key) ?? null;
}

export function getTileRevision(): number {
  return tileRevision;
}

export function subscribeSpritesLoaded(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
