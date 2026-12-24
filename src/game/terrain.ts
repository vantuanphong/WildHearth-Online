import { getZoneLabel } from './i18n';
import type { LanguageCode } from './types';
import { getLoadedTile } from './assetLoader';
import { CAVE_ART, CAVE_X, getCaveGround } from './caves';
import { POND, SPRING, paintArena, paintTrail, paintWater } from './groundPaint';
import { noiseTexture } from './noise';
import { HOUSES, LAKE, VILLAGE_FENCES_H, VILLAGE_FENCES_V } from './village';
import { WORLD_HEIGHT, WORLD_MIN_X, WORLD_WIDTH } from './data';
import { drawFenceSegmentH, drawFenceSegmentV, getCobbleTile, getGrassTile } from './sprites';

function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/** Organic meandering biome border separating Meadow (West) and Hunting Woods (East). */
export function getForestBorderX(y: number): number {
  return (
    675 +
    Math.sin(y * 0.0085 + 0.6) * 48 +
    Math.sin(y * 0.021 + 2.1) * 28 +
    Math.cos(y * 0.047 + 0.4) * 14 +
    Math.sin(y * 0.095) * 6
  );
}

/** Organic meandering coastline separating Western Ocean from Sunset Beach sand. */
export function getShorelineX(y: number): number {
  return (
    -195 +
    Math.sin(y * 0.008 + 0.9) * 32 +
    Math.cos(y * 0.019 + 0.3) * 16 +
    Math.sin(y * 0.041) * 7
  );
}

/** Footpaths through the woods. Without a context they are only made ready. */
export function paintWoodTrails(ctx: CanvasRenderingContext2D | null): void {
  paintTrail(ctx, [[700, 1156], [850, 1176], [955, 1240], [975, 1370], [905, 1530], [975, 1730]], 34);
  paintTrail(ctx, [[925, 370], [985, 480], [975, 640], [905, 800], [935, 960], [850, 1176]], 32);
  paintTrail(ctx, [[1290, 366], [1390, 470], [1385, 640], [1335, 760], [1350, 910]], 34);
  paintTrail(ctx, [[1250, 362], [1420, 366], [1600, 368]], 44);
}

/** Pre-bakes the entire world ground layer to an offscreen canvas for 60 FPS blitting. */
export function paintWorldGround(ctx: CanvasRenderingContext2D, language: LanguageCode = 'en'): void {
  const meadowImg = getLoadedTile('meadowTile');
  const forestImg = getLoadedTile('forestTile');
  const sandImg = getLoadedTile('sandTile');
  const oceanImg = getLoadedTile('oceanTile');
  const meadowFallback = getGrassTile('meadow');
  const forestFallback = getGrassTile('forest');
  const tileStep = meadowImg ? meadowImg.width : 96;
  const fTileStep = forestImg ? forestImg.width : 96;
  const sTileStep = sandImg ? sandImg.width : 128;
  const oTileStep = oceanImg ? oceanImg.width : 128;

  // 1. Seamless meadow floor starting far west underneath the beach sand so zero seam can ever appear
  for (let y = 0; y < WORLD_HEIGHT; y += tileStep) {
    for (let x = -140; x < 920; x += tileStep) {
      ctx.drawImage(meadowImg ?? meadowFallback, x, y);
    }
  }

  for (let i = 0; i < 74; i += 1) {
    const dx = (i * 173) % 780;
    const dy = (i * 257) % WORLD_HEIGHT;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(218, 244, 128, 0.18)' : 'rgba(142, 216, 98, 0.14)';
    ctx.beginPath();
    ctx.ellipse(dx, dy, 52 + (i % 3) * 18, 30 + (i % 2) * 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 1b. Sunset Beach golden sand & vibrant azure blue ocean (ZERO straight seams!)
  const sandStartX = WORLD_MIN_X;
  const sandEndX = 148;
  const sandLayer = document.createElement('canvas');
  sandLayer.width = sandEndX - sandStartX;
  sandLayer.height = WORLD_HEIGHT;
  const sctx = sandLayer.getContext('2d')!;
  sctx.imageSmoothingEnabled = false;

  // Fill entire sand layer with seamless sunlit golden sand tile (or warm sand fallback)
  if (sandImg) {
    for (let y = 0; y < WORLD_HEIGHT; y += sTileStep) {
      for (let x = 0; x < sandLayer.width; x += sTileStep) {
        sctx.drawImage(sandImg, x, y);
      }
    }
  } else {
    const sandGrad = sctx.createLinearGradient(250, 0, sandLayer.width, 0);
    sandGrad.addColorStop(0, '#D9B166');
    sandGrad.addColorStop(0.5, '#F2D99B');
    sandGrad.addColorStop(1, '#E8CA84');
    sctx.fillStyle = sandGrad;
    sctx.fillRect(0, 0, sandLayer.width, WORLD_HEIGHT);
  }

  // Soft sunlit warmth along the upper dry sand
  const warmSand = sctx.createLinearGradient(320, 0, sandLayer.width - 80, 0);
  warmSand.addColorStop(0, 'rgba(182, 134, 72, 0.18)');
  warmSand.addColorStop(0.35, 'rgba(255, 240, 188, 0.12)');
  warmSand.addColorStop(1, 'rgba(255, 244, 198, 0.04)');
  sctx.fillStyle = warmSand;
  sctx.fillRect(0, 0, sandLayer.width, WORLD_HEIGHT);

  // Soft wet-sand darkening right behind the lapping waterline
  sctx.save();
  sctx.beginPath();
  sctx.moveTo(0, 0);
  for (let y = 0; y <= WORLD_HEIGHT; y += 10) {
    const wx = getShorelineX(y) - sandStartX + 34 + Math.sin(y * 0.032) * 5;
    sctx.lineTo(wx, y);
  }
  sctx.lineTo(0, WORLD_HEIGHT);
  sctx.closePath();
  sctx.fillStyle = 'rgba(148, 102, 48, 0.34)';
  sctx.fill();
  sctx.restore();

  // Organic meandering sand-to-meadow fade mask (MUST build mask in source-over, then apply ONCE!)
  const sandMask = document.createElement('canvas');
  sandMask.width = sandLayer.width;
  sandMask.height = WORLD_HEIGHT;
  const smctx = sandMask.getContext('2d')!;
  for (let y = 0; y < WORLD_HEIGHT; y += 2) {
    const grassEdge =
      38 +
      Math.sin(y * 0.011 + 0.5) * 34 +
      Math.cos(y * 0.028 + 1.2) * 18 +
      Math.sin(y * 0.064) * 8;
    const localFadeStart = Math.max(0, grassEdge - 62 - sandStartX);
    const localFadeEnd = Math.min(sandLayer.width, grassEdge + 54 - sandStartX);
    smctx.fillStyle = 'rgba(0,0,0,1)';
    smctx.fillRect(0, y, localFadeStart, 2);
    const fg = smctx.createLinearGradient(localFadeStart, y, localFadeEnd, y);
    fg.addColorStop(0, 'rgba(0,0,0,1)');
    fg.addColorStop(0.28, 'rgba(0,0,0,0.86)');
    fg.addColorStop(0.55, 'rgba(0,0,0,0.52)');
    fg.addColorStop(0.8, 'rgba(0,0,0,0.18)');
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    smctx.fillStyle = fg;
    smctx.fillRect(localFadeStart, y, localFadeEnd - localFadeStart + 1, 2);
  }
  sctx.globalCompositeOperation = 'destination-in';
  sctx.drawImage(sandMask, 0, 0);
  sctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(sandLayer, sandStartX, 0);

  // Soft coastal sand drift pockets spilling gently onto the western meadow edge
  for (let i = 0; i < 18; i += 1) {
    const py = 40 + hash(i * 7.3 + 2) * (WORLD_HEIGHT - 80);
    if (py > 320 && py < 395) continue;
    const px = 38 + Math.sin(py * 0.011 + 0.5) * 34 + (hash(i * 4.1) - 0.35) * 60;
    const rx = 24 + hash(i * 3.7) * 26;
    const ry = 16 + hash(i * 5.9) * 18;
    const pg = ctx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
    pg.addColorStop(0, 'rgba(240, 214, 150, 0.42)');
    pg.addColorStop(1, 'rgba(240, 214, 150, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Coastal grass tufts sprouting naturally along the sand-meadow transition
  for (let i = 0; i < 64; i += 1) {
    const ty = 20 + hash(i * 3.7 + 9) * (WORLD_HEIGHT - 40);
    if (ty > 322 && ty < 392) continue;
    const baseEdge = 38 + Math.sin(ty * 0.011 + 0.5) * 34 + Math.cos(ty * 0.028 + 1.2) * 18;
    const tx = baseEdge + (hash(i * 9.1) - 0.5) * 86;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(84, 148, 62, 0.55)' : 'rgba(128, 194, 86, 0.48)';
    ctx.beginPath();
    ctx.ellipse(tx, ty, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6DBB52';
    ctx.fillRect(Math.round(tx - 2), Math.round(ty - 4), 2, 4);
    ctx.fillRect(Math.round(tx + 1), Math.round(ty - 3), 2, 3);
    if (i % 6 === 0) {
      ctx.fillStyle = '#FFF7D6';
      ctx.fillRect(Math.round(tx + 2), Math.round(ty - 4), 2, 2);
    }
  }

  // Separate crisp Ocean layer using vibrant azure blue oceanTile + organic shallow shoreline fade
  const oceanWidth = -110 - WORLD_MIN_X; // covers WORLD_MIN_X .. -110
  const oceanLayer = document.createElement('canvas');
  oceanLayer.width = oceanWidth;
  oceanLayer.height = WORLD_HEIGHT;
  const octx = oceanLayer.getContext('2d')!;
  octx.imageSmoothingEnabled = false;

  if (oceanImg) {
    for (let y = 0; y < WORLD_HEIGHT; y += oTileStep) {
      for (let x = 0; x < oceanWidth; x += oTileStep) {
        octx.drawImage(oceanImg, x, y);
      }
    }
  } else {
    const seaFallback = octx.createLinearGradient(0, 0, oceanWidth, 0);
    seaFallback.addColorStop(0, '#0C5CA8');
    seaFallback.addColorStop(0.55, '#1B8FE0');
    seaFallback.addColorStop(1, '#44C8F2');
    octx.fillStyle = seaFallback;
    octx.fillRect(0, 0, oceanWidth, WORLD_HEIGHT);
  }

  // Deep azure sapphire depth gradient on the far west blending into bright sunlit turquoise near shore
  const depthGrad = octx.createLinearGradient(0, 0, oceanWidth - 40, 0);
  depthGrad.addColorStop(0, 'rgba(6, 56, 128, 0.48)');
  depthGrad.addColorStop(0.52, 'rgba(18, 118, 210, 0.16)');
  depthGrad.addColorStop(0.84, 'rgba(66, 208, 248, 0.22)');
  depthGrad.addColorStop(1, 'rgba(178, 244, 255, 0.48)');
  octx.fillStyle = depthGrad;
  octx.fillRect(0, 0, oceanWidth, WORLD_HEIGHT);

  // Mask ocean smoothly along getShorelineX(y) using a dedicated mask canvas (apply ONCE in destination-in!)
  const oceanMask = document.createElement('canvas');
  oceanMask.width = oceanWidth;
  oceanMask.height = WORLD_HEIGHT;
  const omctx = oceanMask.getContext('2d')!;
  for (let y = 0; y < WORLD_HEIGHT; y += 2) {
    const shoreLocal = getShorelineX(y) - WORLD_MIN_X;
    const fStart = Math.max(0, shoreLocal - 22);
    const fEnd = Math.min(oceanWidth, shoreLocal + 14);
    omctx.fillStyle = 'rgba(0,0,0,1)';
    omctx.fillRect(0, y, fStart, 2);
    const og = omctx.createLinearGradient(fStart, y, fEnd, y);
    og.addColorStop(0, 'rgba(0,0,0,1)');
    og.addColorStop(0.45, 'rgba(0,0,0,0.82)');
    og.addColorStop(0.75, 'rgba(0,0,0,0.42)');
    og.addColorStop(1, 'rgba(0,0,0,0)');
    omctx.fillStyle = og;
    omctx.fillRect(fStart, y, fEnd - fStart + 1, 2);
  }
  octx.globalCompositeOperation = 'destination-in';
  octx.drawImage(oceanMask, 0, 0);
  octx.globalCompositeOperation = 'source-over';
  ctx.drawImage(oceanLayer, WORLD_MIN_X, 0);

  // Shells, starfish, pebbles & driftwood along the sunlit golden beach
  for (let i = 0; i < 64; i += 1) {
    const sy = 55 + hash(i * 6.7 + 1) * (WORLD_HEIGHT - 110);
    if (sy > 314 && sy < 402) continue;
    const shore = getShorelineX(sy);
    const sx = shore + 32 + hash(i * 3.9 + 5) * 145;
    if (i % 7 === 0) {
      ctx.fillStyle = i % 14 === 0 ? '#FF755A' : '#FFA67D';
      ctx.fillRect(Math.round(sx - 4), Math.round(sy - 1), 8, 2);
      ctx.fillRect(Math.round(sx - 1), Math.round(sy - 4), 2, 8);
    } else if (i % 5 === 0) {
      ctx.fillStyle = i % 10 === 0 ? '#FFE3EC' : '#FFF7DF';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.2, Math.PI, 0);
      ctx.fill();
    } else if (i % 9 === 0) {
      ctx.fillStyle = '#8F7153';
      ctx.beginPath();
      ctx.roundRect(sx - 10, sy - 3, 20, 5, 2);
      ctx.fill();
      ctx.fillStyle = '#C4A480';
      ctx.fillRect(Math.round(sx - 8), Math.round(sy - 2), 16, 1.5);
    } else {
      ctx.fillStyle = 'rgba(130, 108, 82, 0.35)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 3.5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 1c. Enchanted Forest offscreen layer with wide, never-clipped organic edge
  const fStartX = 460;
  const fEndX = 1720;
  const fLayer = document.createElement('canvas');
  fLayer.width = fEndX - fStartX;
  fLayer.height = WORLD_HEIGHT;
  const fctx = fLayer.getContext('2d')!;
  fctx.imageSmoothingEnabled = false;
  for (let y = 0; y < WORLD_HEIGHT; y += fTileStep) {
    for (let x = 0; x < fLayer.width; x += fTileStep) {
      fctx.drawImage(forestImg ?? forestFallback, x, y);
    }
  }
  // The tile is busy up close: pull it towards its own average, then add slow light and dark patches
  const average = document.createElement('canvas');
  average.width = 1;
  average.height = 1;
  const actx = average.getContext('2d')!;
  actx.imageSmoothingQuality = 'high';
  actx.drawImage(forestImg ?? forestFallback, 0, 0, 1, 1);
  const [ar, ag, ab] = actx.getImageData(0, 0, 1, 1).data;
  fctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, 0.46)`;
  fctx.fillRect(0, 0, fLayer.width, WORLD_HEIGHT);
  const sunlit = noiseTexture([150, 190, 84], 0.52, 0.86);
  const shaded = noiseTexture([16, 46, 40], 0.5, 0.88);
  for (let y = 0; y < WORLD_HEIGHT; y += 512) {
    for (let x = 0; x < fLayer.width; x += 512) {
      fctx.globalAlpha = 0.3;
      fctx.drawImage(sunlit, x, y, 512, 512);
      fctx.globalAlpha = 0.42;
      fctx.drawImage(shaded, 0, 0, 256, 256, x - 170, y - 230, 512, 512);
      fctx.drawImage(shaded, 0, 0, 256, 256, x + 342, y - 230, 512, 512);
    }
  }
  fctx.globalAlpha = 1;

  // Build forest edge mask in source-over, then apply ONCE via destination-in!
  const forestMask = document.createElement('canvas');
  forestMask.width = fLayer.width;
  forestMask.height = WORLD_HEIGHT;
  const fmEdgeCtx = forestMask.getContext('2d')!;
  for (let y = 0; y < WORLD_HEIGHT; y += 2) {
    const center = getForestBorderX(y) - fStartX;
    const halfBlend = 104 + Math.sin(y * 0.015 + 1.2) * 22;
    const edgeLeft = Math.max(10, center - halfBlend);
    const edgeRight = Math.min(fLayer.width, center + halfBlend);
    const g = fmEdgeCtx.createLinearGradient(edgeLeft, y, edgeRight, y);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.22, 'rgba(0,0,0,0.16)');
    g.addColorStop(0.45, 'rgba(0,0,0,0.48)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.82)');
    g.addColorStop(1, 'rgba(0,0,0,1)');
    fmEdgeCtx.fillStyle = g;
    fmEdgeCtx.fillRect(edgeLeft, y, edgeRight - edgeLeft + 1, 2);
    fmEdgeCtx.fillStyle = 'rgba(0,0,0,1)';
    fmEdgeCtx.fillRect(edgeRight, y, fLayer.width - edgeRight, 2);
  }
  fctx.globalCompositeOperation = 'destination-in';
  fctx.drawImage(forestMask, 0, 0);

  // Carve soft meadow pockets inside the forest border
  fctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 20; i += 1) {
    const py = 24 + hash(i * 4.7 + 2) * (WORLD_HEIGHT - 48);
    const px = getForestBorderX(py) - fStartX + 42 + (hash(i * 9.1 + 5) - 0.3) * 110;
    const rx = 38 + hash(i * 3.3) * 44;
    const ry = 26 + hash(i * 6.9) * 32;
    const pg = fctx.createRadialGradient(px, py, 4, px, py, Math.max(rx, ry));
    pg.addColorStop(0, 'rgba(0,0,0,0.58)');
    pg.addColorStop(0.55, 'rgba(0,0,0,0.28)');
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    fctx.fillStyle = pg;
    fctx.beginPath();
    fctx.ellipse(px, py, rx, ry, (hash(i * 2.3) - 0.5) * 0.6, 0, Math.PI * 2);
    fctx.fill();
  }
  fctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(fLayer, fStartX, 0);

  // Stamp feathered mossy forest islands spilling west onto sunny meadow
  const patchTile = forestImg ?? forestFallback;
  const patchCanvas = document.createElement('canvas');
  const pSize = 140;
  patchCanvas.width = pSize;
  patchCanvas.height = pSize;
  const pctx = patchCanvas.getContext('2d')!;
  for (let i = 0; i < 16; i += 1) {
    const py = 36 + hash(i * 8.3 + 11) * (WORLD_HEIGHT - 72);
    const px = getForestBorderX(py) - 38 - hash(i * 5.9 + 3) * 96;
    const rx = 28 + hash(i * 2.7) * 34;
    const ry = 20 + hash(i * 4.1) * 24;
    pctx.clearRect(0, 0, pSize, pSize);
    pctx.globalCompositeOperation = 'source-over';
    pctx.drawImage(patchTile, 0, 0, pSize, pSize);
    pctx.globalCompositeOperation = 'destination-in';
    const mg = pctx.createRadialGradient(pSize / 2, pSize / 2, 4, pSize / 2, pSize / 2, pSize / 2);
    mg.addColorStop(0, 'rgba(0,0,0,0.55)');
    mg.addColorStop(0.55, 'rgba(0,0,0,0.24)');
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    pctx.fillStyle = mg;
    pctx.fillRect(0, 0, pSize, pSize);
    ctx.drawImage(patchCanvas, Math.round(px - rx), Math.round(py - ry), Math.round(rx * 2), Math.round(ry * 2));
  }

  for (let i = 0; i < 128; i += 1) {
    const ty = hash(i * 3.1) * WORLD_HEIGHT;
    const tx = getForestBorderX(ty) + (hash(i * 7.3) - 0.5) * 210;
    const r = 8 + hash(i * 11.7) * 14;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(64, 124, 58, 0.28)'
        : i % 3 === 1
          ? 'rgba(136, 198, 86, 0.24)'
          : 'rgba(182, 224, 110, 0.18)';
    ctx.beginPath();
    ctx.ellipse(tx, ty, r * 1.4, r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    if (i % 2 === 0) {
      ctx.fillStyle = '#3E7A3A';
      ctx.fillRect(Math.round(tx), Math.round(ty), 2, 4);
      ctx.fillRect(Math.round(tx + 3), Math.round(ty + 1), 2, 3);
      ctx.fillStyle = '#7DC45F';
      ctx.fillRect(Math.round(tx), Math.round(ty - 1), 2, 2);
    } else if (tx > getForestBorderX(ty) - 25 && i % 5 === 0) {
      ctx.fillStyle = '#D9863B';
      ctx.fillRect(Math.round(tx - 1), Math.round(ty + 2), 3, 2);
    } else if (tx < getForestBorderX(ty) + 20 && i % 7 === 0) {
      ctx.fillStyle = '#FFFCE8';
      ctx.fillRect(Math.round(tx), Math.round(ty), 2, 2);
    }
  }

  // 1d. Footpaths through the woods, then both caves on top
  paintWoodTrails(ctx);

  const cave = getCaveGround();
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(cave, CAVE_X, 0, cave.width * CAVE_ART, cave.height * CAVE_ART);
  ctx.restore();
  paintArena(ctx, 1910, 470, 132, 88, ['#241920', '#4A363B', '#75595A'], '#E2582C');
  paintArena(ctx, 1860, 1065, 134, 86, ['#24405C', '#6E9FC0', '#CFE6F3'], '#7FDCFF');

  const spX = 1320;
  const spY = 1070;
  paintWater(ctx, spX, spY, 92, 58, SPRING);
  // Frost dock on north bank
  ctx.fillStyle = '#2A1E1B';
  ctx.fillRect(spX - 28, spY - 68, 56, 42);
  for (let by = spY - 66; by < spY - 28; by += 8) {
    ctx.fillStyle = by % 16 === 0 ? '#8DA9BD' : '#718CA0';
    ctx.fillRect(spX - 25, by, 50, 6);
    ctx.fillStyle = '#C6E2F5';
    ctx.fillRect(spX - 25, by, 50, 1.5);
  }
  ctx.fillStyle = '#475F70';
  ctx.fillRect(spX - 28, spY - 68, 5, 42);
  ctx.fillRect(spX + 23, spY - 68, 5, 42);

  // Top sunlit meadow canopy glow (faded out gracefully on the left so zero seam hits the beach!)
  const ridgeGrad = ctx.createLinearGradient(0, 0, 0, 126);
  ridgeGrad.addColorStop(0, 'rgba(255, 246, 198, 0.28)');
  ridgeGrad.addColorStop(0.55, 'rgba(168, 224, 122, 0.1)');
  ridgeGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = ridgeGrad;
  ctx.fillRect(110, 0, 1420, 126);

  // 2. Painterly soft-edged dirt paths & farm soil pad (NO boxy dark outline borders!)
  const drawSoftDirtPath = (x: number, y: number, w: number, h: number, r = 22) => {
    ctx.save();
    // Wide feathered outer dust blend so dirt melts naturally into grass tiles
    ctx.fillStyle = 'rgba(162, 122, 74, 0.28)';
    ctx.filter = 'blur(8px)';
    ctx.beginPath();
    ctx.roundRect(x - 6, y - 6, w + 12, h + 12, r + 8);
    ctx.fill();
    ctx.filter = 'none';

    ctx.fillStyle = 'rgba(186, 144, 88, 0.72)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();

    ctx.fillStyle = 'rgba(216, 178, 120, 0.85)';
    ctx.beginPath();
    ctx.roundRect(x + 6, y + 6, Math.max(8, w - 12), Math.max(8, h - 12), Math.max(6, r - 6));
    ctx.fill();

    // Subtle organic sandy grit speckles
    const area = Math.min(48, Math.round((w * h) / 720));
    for (let i = 0; i < area; i += 1) {
      const px = x + 8 + hash(x * 0.13 + i * 3.7) * Math.max(4, w - 16);
      const py = y + 8 + hash(y * 0.17 + i * 5.1) * Math.max(4, h - 16);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(246, 224, 178, 0.45)' : 'rgba(138, 98, 52, 0.24)';
      ctx.fillRect(Math.round(px), Math.round(py), 3, 2);
    }
    ctx.restore();
  };

  // Open West Road from Hearthwood Plaza softly melting into golden beach sand!
  ctx.save();
  ctx.filter = 'blur(6px)';
  const beachRoadGrad = ctx.createLinearGradient(-155, 358, 165, 358);
  beachRoadGrad.addColorStop(0, 'rgba(226, 192, 128, 0.0)');
  beachRoadGrad.addColorStop(0.35, 'rgba(220, 182, 118, 0.42)');
  beachRoadGrad.addColorStop(0.75, 'rgba(204, 162, 102, 0.78)');
  beachRoadGrad.addColorStop(1, 'rgba(196, 154, 96, 0.88)');
  ctx.fillStyle = beachRoadGrad;
  ctx.beginPath();
  ctx.roundRect(-150, 326, 310, 64, 24);
  ctx.fill();
  ctx.filter = 'none';
  ctx.restore();

  drawSoftDirtPath(574, 326, 228, 64, 22);
  drawSoftDirtPath(784, 336, 540, 48, 22);
  drawSoftDirtPath(338, 466, 68, 128, 20);
  drawSoftDirtPath(232, 574, 286, 224, 28);
  drawSoftDirtPath(500, 622, 102, 152, 24);

  // Lakeside quarter: main street, side roads and the yards in front of the houses
  drawSoftDirtPath(338, 780, 68, 250, 20);
  drawSoftDirtPath(338, 1276, 68, 330, 20);
  drawSoftDirtPath(536, 1126, 236, 60, 22);
  drawSoftDirtPath(96, 1130, 112, 52, 22);
  drawSoftDirtPath(214, 1548, 320, 44, 20);
  for (const house of HOUSES) {
    const inner = house.x < LAKE.x ? house.x - 30 : LAKE.x + 20;
    const length = house.x < LAKE.x ? LAKE.x - 20 - inner : house.x + 30 - inner;
    if (house.y < 1500) drawSoftDirtPath(inner, house.y + 2, length, 34, 15);
    else drawSoftDirtPath(house.x - 36, house.y - 2, 72, 40, 16);
  }

  // Stepping stones along the west beach road
  for (let sx = -126; sx <= 136; sx += 32) {
    const py = 350 + ((Math.abs(sx) * 7) % 16);
    ctx.fillStyle = 'rgba(140, 108, 68, 0.52)';
    ctx.beginPath();
    ctx.ellipse(sx, py + 2, 8.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = sx < -30 ? '#F5E4BF' : '#E8CE9E';
    ctx.beginPath();
    ctx.ellipse(sx, py, 7.5, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wooden coastal fishing pier extending out into the ocean (x: -295 .. -135, y: 334 .. 382)
  ctx.fillStyle = 'rgba(10, 28, 42, 0.36)';
  ctx.fillRect(-298, 338, 166, 52);
  // Dark wood shadow under deck + support pilings
  ctx.fillStyle = '#3B2314';
  ctx.fillRect(-296, 334, 162, 54);
  for (let px = -290; px <= -146; px += 48) {
    ctx.fillStyle = '#4A2C19';
    ctx.fillRect(px, 380, 9, 14);
    ctx.fillStyle = '#2B180C';
    ctx.fillRect(px + 2, 392, 7, 3);
  }
  // Planks
  for (let px = -294; px < -136; px += 9) {
    ctx.fillStyle = px % 18 === 0 ? '#B57B48' : '#966135';
    ctx.fillRect(px, 336, 7.5, 44);
    ctx.fillStyle = '#D9A46E';
    ctx.fillRect(px, 336, 7.5, 2);
  }
  // Top & bottom timber rope rails
  ctx.fillStyle = '#6E4021';
  ctx.fillRect(-296, 333, 162, 5);
  ctx.fillRect(-296, 379, 162, 5);
  for (let px = -292; px <= -144; px += 38) {
    ctx.fillStyle = '#4A2C19';
    ctx.fillRect(px, 329, 7, 10);
    ctx.fillRect(px, 376, 7, 10);
    ctx.fillStyle = '#E5B97C';
    ctx.fillRect(px + 1, 329, 5, 2);
    ctx.fillRect(px + 1, 376, 5, 2);
  }

  for (let sx = 602; sx < 1500; sx += 34) {
    const py = 352 + ((sx * 13) % 18);
    const stoneBlend = sx > 1400;
    ctx.fillStyle = stoneBlend ? '#3D3742' : '#9C7346';
    ctx.beginPath();
    ctx.ellipse(sx, py + 2, 9, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = stoneBlend ? (sx > 1520 ? '#686070' : '#8C817A') : '#E6C896';
    ctx.beginPath();
    ctx.ellipse(sx, py, 8, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let sy = 488; sy < 576; sy += 24) {
    const px = 362 + ((sy % 2) * 14);
    ctx.fillStyle = '#8C7A65';
    ctx.beginPath();
    ctx.ellipse(px, sy + 2, 11, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E4D6BE';
    ctx.beginPath();
    ctx.ellipse(px, sy, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 32; i += 1) {
    const gx = 590 + i * 24 + (hash(i * 4.3) - 0.5) * 10;
    const topSide = i % 2 === 0;
    const gy = topSide ? 333 + (hash(i * 2.1) - 0.5) * 6 : 388 + (hash(i * 2.7) - 0.5) * 6;
    ctx.fillStyle = 'rgba(72, 128, 56, 0.55)';
    ctx.beginPath();
    ctx.ellipse(gx, gy, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7DC45F';
    ctx.fillRect(Math.round(gx - 2), Math.round(gy - 3), 2, 3);
    ctx.fillRect(Math.round(gx + 1), Math.round(gy - 2), 2, 2);
  }

  // 3. Town cobblestone plaza
  const cobbleImg = getLoadedTile('cobbleTile');
  const cobbleFallback = getCobbleTile();
  const cobbleStep = cobbleImg ? cobbleImg.width : 64;

  ctx.fillStyle = 'rgba(28, 22, 14, 0.25)';
  ctx.beginPath();
  ctx.roundRect(142, 194, 456, 294, 18);
  ctx.fill();
  ctx.fillStyle = '#6B5844';
  ctx.beginPath();
  ctx.roundRect(144, 194, 452, 290, 16);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(150, 200, 440, 280, 12);
  ctx.clip();
  for (let y = 200; y < 480; y += cobbleStep) {
    for (let x = 150; x < 590; x += cobbleStep) {
      ctx.drawImage(cobbleImg ?? cobbleFallback, x, y);
    }
  }
  ctx.restore();
  ctx.strokeStyle = '#EFE3CC';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(150, 200, 440, 280, 12);
  ctx.stroke();
  ctx.strokeStyle = '#4A3B2D';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(148, 198, 444, 284, 13);
  ctx.stroke();

  // Open cobblestone gateway aprons so the west, east, and south dirt roads flow cleanly into the plaza
  const paintGatewayApron = (gx: number, gy: number, gw: number, gh: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(gx, gy, gw, gh, 8);
    ctx.clip();
    for (let y = Math.floor(gy / cobbleStep) * cobbleStep; y < gy + gh; y += cobbleStep) {
      for (let x = Math.floor(gx / cobbleStep) * cobbleStep; x < gx + gw; x += cobbleStep) {
        ctx.drawImage(cobbleImg ?? cobbleFallback, x, y);
      }
    }
    ctx.restore();
  };
  paintGatewayApron(138, 334, 24, 52); // West beach road gateway
  paintGatewayApron(578, 334, 24, 52); // East forest road gateway
  paintGatewayApron(344, 468, 56, 22); // South farmstead road gateway

  const plazaSprigs: Array<[number, number]> = [
    [154, 204], [192, 199], [288, 200], [420, 199], [540, 200], [584, 206],
    [152, 472], [218, 478], [312, 479], [442, 479], [560, 476], [584, 468],
    [149, 265], [149, 392], [589, 282], [589, 412],
  ];
  for (const [sx, sy] of plazaSprigs) {
    ctx.fillStyle = 'rgba(72, 130, 58, 0.55)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 8, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#82C863';
    ctx.fillRect(sx - 2, sy - 3, 2, 3);
    ctx.fillRect(sx + 1, sy - 2, 2, 2);
  }

  // 3b. Lakeside square, with a ring of earth left open for the old cherry tree
  const paintCobbles = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.fillStyle = '#6B5844';
    ctx.beginPath();
    ctx.roundRect(x - 5, y - 5, w + 10, h + 10, r + 4);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.clip();
    for (let ty = y; ty < y + h; ty += cobbleStep) {
      for (let tx = x; tx < x + w; tx += cobbleStep) ctx.drawImage(cobbleImg ?? cobbleFallback, tx, ty);
    }
    ctx.restore();
    ctx.strokeStyle = '#EFE3CC';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.stroke();
  };
  paintCobbles(196, 1020, 352, 268, 40);
  paintGatewayApron(346, 1008, 52, 24);
  paintGatewayApron(346, 1276, 52, 24);
  paintGatewayApron(184, 1132, 24, 48);
  paintGatewayApron(536, 1130, 24, 52);
  ctx.fillStyle = '#5F5142';
  ctx.beginPath();
  ctx.ellipse(372, 1180, 50, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6E9C48';
  ctx.beginPath();
  ctx.ellipse(372, 1180, 42, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 22; i += 1) {
    const a = (i / 22) * Math.PI * 2;
    ctx.fillStyle = i % 2 === 0 ? '#CFC2AC' : '#B3A58E';
    ctx.fillRect(Math.round(372 + Math.cos(a) * 46 - 4), Math.round(1180 + Math.sin(a) * 27 - 3), 8, 6);
  }

  // 4. Cobblestone spur leading to cottage doorway
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(130, 718, 108, 46, 12);
  ctx.clip();
  for (let x = 130; x < 248; x += cobbleStep) {
    ctx.drawImage(cobbleImg ?? cobbleFallback, x, 710);
  }
  ctx.restore();
  ctx.strokeStyle = '#6E5A46';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(130, 718, 108, 46, 12);
  ctx.stroke();

  // 5. Forest pond & timber footbridge
  const pondX = 810;
  const pondY = 560;
  paintWater(ctx, pondX, pondY, 84, 55, POND);

  const drawLily = (lx: number, ly: number, flower = false) => {
    ctx.fillStyle = '#2A552F';
    ctx.beginPath();
    ctx.ellipse(lx, ly + 1.5, 11, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#469F56';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 10, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78DA7E';
    ctx.fillRect(lx - 4, ly - 3, 6, 3);
    if (flower) {
      ctx.fillStyle = '#2A1A12';
      ctx.beginPath();
      ctx.arc(lx, ly - 3, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFB0CB';
      ctx.beginPath();
      ctx.arc(lx, ly - 3, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFE082';
      ctx.fillRect(lx - 1, ly - 4, 2, 2);
    }
  };
  drawLily(pondX - 42, pondY + 12, true);
  drawLily(pondX + 38, pondY - 16, false);
  drawLily(pondX + 22, pondY + 24, true);

  // 5b. Village lake with a fishing dock on the north bank
  paintWater(ctx, LAKE.x, LAKE.y, LAKE.rx + 2, LAKE.ry + 2, POND);
  drawLily(LAKE.x - 82, LAKE.y + 22, true);
  drawLily(LAKE.x - 60, LAKE.y + 38);
  drawLily(LAKE.x + 84, LAKE.y - 8);
  drawLily(LAKE.x + 66, LAKE.y + 34, true);
  // Reeds along the bank
  for (let i = 0; i < 26; i += 1) {
    const a = 0.25 + (i / 26) * Math.PI * 1.02;
    const rx = Math.round(LAKE.x + Math.cos(a) * (LAKE.rx + 8 + hash(i) * 8));
    const ry = Math.round(LAKE.y + Math.sin(a) * (LAKE.ry + 8 + hash(i + 40) * 8));
    const tall = 8 + Math.round(hash(i * 2.3) * 8);
    ctx.fillStyle = '#3E7A3A';
    ctx.fillRect(rx, ry - tall, 2, tall);
    ctx.fillStyle = '#6FAE4E';
    ctx.fillRect(rx + 3, ry - tall + 4, 2, tall - 4);
    if (i % 3 === 0) {
      ctx.fillStyle = '#7A4A26';
      ctx.fillRect(rx - 1, ry - tall - 5, 4, 6);
    }
  }
  const dockTop = LAKE.y - LAKE.ry - 18;
  ctx.fillStyle = '#2A1A12';
  ctx.fillRect(LAKE.x - 30, dockTop, 60, 74);
  for (let by = dockTop + 2; by < dockTop + 70; by += 8) {
    ctx.fillStyle = (by - dockTop) % 16 === 2 ? '#B57B48' : '#966135';
    ctx.fillRect(LAKE.x - 27, by, 54, 6);
    ctx.fillStyle = '#D19963';
    ctx.fillRect(LAKE.x - 27, by, 54, 1.5);
  }
  ctx.fillStyle = '#5E381E';
  ctx.fillRect(LAKE.x - 30, dockTop + 18, 6, 56);
  ctx.fillRect(LAKE.x + 24, dockTop + 18, 6, 56);

  ctx.fillStyle = 'rgba(20, 32, 42, 0.35)';
  ctx.fillRect(pondX - 28, pondY - 58, 60, 48);
  ctx.fillStyle = '#2A1A12';
  ctx.fillRect(pondX - 30, pondY - 64, 60, 48);
  for (let by = pondY - 62; by < pondY - 18; by += 8) {
    ctx.fillStyle = by % 16 === 0 ? '#B57B48' : '#966135';
    ctx.fillRect(pondX - 27, by, 54, 6);
    ctx.fillStyle = '#D19963';
    ctx.fillRect(pondX - 27, by, 54, 1.5);
  }
  ctx.fillStyle = '#5E381E';
  ctx.fillRect(pondX - 30, pondY - 64, 6, 48);
  ctx.fillRect(pondX + 24, pondY - 64, 6, 48);

  // 6. Timber rail fences
  drawFenceSegmentH(ctx, 148, 224, 194, 38);
  drawFenceSegmentH(ctx, 514, 594, 194, 40);
  drawFenceSegmentH(ctx, 238, 336, 576, 35);
  drawFenceSegmentH(ctx, 408, 520, 576, 38);
  drawFenceSegmentH(ctx, 238, 336, 798, 36);
  drawFenceSegmentH(ctx, 408, 520, 798, 36);
  for (const [x1, x2, y] of VILLAGE_FENCES_H) drawFenceSegmentH(ctx, x1, x2, y, 36);
  for (const [x, y1, y2] of VILLAGE_FENCES_V) drawFenceSegmentV(ctx, x, y1, y2, 46);
  drawFenceSegmentV(ctx, 238, 576, 798, 42);
  drawFenceSegmentV(ctx, 656, 152, 294, 46);
  drawFenceSegmentV(ctx, 656, 412, 876, 46);

  // 8. Carved wooden zone signposts
  const drawSign = (x: number, y: number, text: string) => {
    ctx.fillStyle = 'rgba(24, 18, 10, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y + 22, 14, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2A1A12';
    ctx.fillRect(x - 4, y - 2, 8, 25);
    ctx.fillStyle = '#7D4D28';
    ctx.fillRect(x - 2.5, y, 5, 22);
    ctx.fillStyle = '#2A1A12';
    ctx.beginPath();
    ctx.roundRect(x - 50, y - 20, 100, 24, 5);
    ctx.fill();
    ctx.fillStyle = '#C99660';
    ctx.beginPath();
    ctx.roundRect(x - 48, y - 18, 96, 20, 4);
    ctx.fill();
    ctx.fillStyle = '#F2DCB5';
    ctx.beginPath();
    ctx.roundRect(x - 47, y - 17, 94, 15, 3);
    ctx.fill();
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#2A170C';
    ctx.fillText(text, x, y - 5);
  };
  drawSign(82, 310, `← ${getZoneLabel('beach', language)}`);
  drawSign(625, 310, `→ ${getZoneLabel('forest', language)}`);
  drawSign(426, 524, `↓ ${getZoneLabel('farm', language)}`);
  drawSign(282, 850, `↓ ${getZoneLabel('lakeside', language)}`);
  drawSign(712, 1100, `→ ${getZoneLabel('forest', language)}`);
  drawSign(1424, 312, `→ ${getZoneLabel('cavern', language)}`);
  drawSign(1348, 845, `↓ ${getZoneLabel('frost_cavern', language)}`);
}
