import { LoadedSpriteKey, getLoadedSprite } from './assetLoader';
import { drawSnowCap } from './groundCover';
import { Light } from './lighting';
import { hash2 } from './noise';
import { bake } from './scenery';
import { DARK, FLAME, LIT, PILE, TOWER, getGiven, getHammer, getHaul, getTowerStage } from './tower';
import { PlayerSave } from './types';

const LOOKS: Record<number, LoadedSpriteKey> = { 1: 'towerRuin', 2: 'towerBase', 3: 'towerOpen', 4: 'towerDark', 5: 'towerLit' };
/** `glows` when the flame burns right now; by day the glass is only glass. */
export const getTowerImage = (stage: number, glows: boolean) => getLoadedSprite(LOOKS[stage === LIT && !glows ? DARK : Math.max(1, stage)]);

interface View {
  snow: number;
  /** 0 dark, 1 burning. */
  flame: number;
  hero: { x: number; y: number };
  isVisible: (x: number, y: number) => boolean;
}

/** A length of timber seen from the end and the side. */
const getBeam = () => bake('tower-beam', 26, 5, '#2B180A', (x, y) => (x > 22 ? (y === 2 && x === 24 ? '#A8713E' : '#E2B87E') : y === 0 ? '#C08A50' : y > 3 ? '#7A4C28' : hash2(x >> 2, y) > 0.72 ? '#8C5A31' : '#A46D3C'));
/** On Timo's shoulder. */
const getBoard = () => bake('tower-board', 40, 5, '#2B180A', (x, y) => (x > 37 ? '#E2B87E' : y === 0 ? '#C08A50' : y > 3 ? '#7A4C28' : hash2(x >> 3, y) > 0.72 ? '#8C5A31' : '#A46D3C'));
const getHammerImage = () => bake('hammer', 12, 21, '#1E1410', (x, y) => (y < 7 ? (y === 0 ? '#D3DBE0' : x < 3 || x > 9 ? '#A9B4BB' : y < 4 ? '#8C98A1' : '#6C7780') : x > 4 && x < 7 ? (x === 5 ? '#B57B45' : '#85552D') : null));

export function getTowerItems(ctx: CanvasRenderingContext2D, save: PlayerSave, { snow, flame, hero, isVisible }: View): Array<{ y: number; draw: () => void }> {
  const stage = getTowerStage(save);
  const items: Array<{ y: number; draw: () => void }> = [];
  // The ruin has always stood there
  if (isVisible(TOWER.x, TOWER.y - 60)) {
    items.push({
      y: TOWER.y,
      draw: () => {
        const sprite = getTowerImage(stage, flame > 0);
        if (!sprite) return;
        const { width: w, height: h } = sprite;
        const [x, y] = [TOWER.x - w / 2, TOWER.y + 8 - h];
        ctx.fillStyle = 'rgba(40, 28, 14, 0.3)';
        ctx.beginPath();
        ctx.ellipse(TOWER.x, TOWER.y - 2, 41, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        const hides = hero.y < TOWER.y - 8 && hero.y > TOWER.y - h + 24 && Math.abs(hero.x - TOWER.x) < 44;
        ctx.globalAlpha = hides ? 0.45 : 1;
        ctx.drawImage(sprite, x, y);
        drawSnowCap(ctx, sprite, x, y, w, h, snow, stage > 3 ? 0.3 : 0.5);
        ctx.globalAlpha = 1;
      },
    });
  }
  const beams = stage >= 1 && stage < DARK ? Math.ceil((getGiven(save, 'pine') + getGiven(save, 'maple')) / 4) : 0;
  if (beams && isVisible(PILE.x, PILE.y)) {
    items.push({
      y: PILE.y,
      draw: () => {
        ctx.fillStyle = 'rgba(40, 28, 14, 0.28)';
        ctx.beginPath();
        ctx.ellipse(PILE.x + 8, PILE.y + 5, 32, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        const beam = getBeam();
        for (let i = 0; i < beams; i += 1) {
          const row = i < 2 ? 0 : i < 4 ? 1 : 2;
          ctx.drawImage(beam, PILE.x - 22 + (i % 2) * 7 + row * 3, PILE.y - 4 - row * 10 - (i % 2 ? 0 : 5), beam.width * 2, beam.height * 2);
        }
      },
    });
  }
  return items;
}

/** How a helper leans while at it. */
export function getCrewLean(id: string, does: 'hammer' | 'carry', elapsed: number): number {
  return does === 'hammer' ? getHammer(id, elapsed).lean : getHaul(elapsed).stoop * 0.3;
}

/** What is in their hands; the origin is between the feet, and they look to the right. */
export function drawCrewTool(ctx: CanvasRenderingContext2D, id: string, does: 'hammer' | 'carry', elapsed: number, tall: number) {
  if (does === 'hammer') {
    const image = getHammerImage();
    ctx.save();
    ctx.translate(tall * 0.17, -tall * 0.36);
    ctx.rotate(getHammer(id, elapsed).angle);
    ctx.drawImage(image, -Math.round(image.width / 2), 4 - image.height);
    ctx.restore();
  } else if (getHaul(elapsed).carries) {
    // On the shoulder, a little nose-up
    const board = getBoard();
    ctx.save();
    ctx.translate(2, -tall * 0.5);
    ctx.rotate(-0.08);
    ctx.drawImage(board, -Math.round(board.width / 2), -board.height);
    ctx.restore();
  }
}

/** Once round in this many seconds. */
const TURN = 15;
/** The flame, and the beam lying over the sand and the water as it goes round. */
export function getTowerLights(elapsed: number, flame: number): Light[] {
  if (flame <= 0) return [];
  const flicker = 0.95 + Math.sin(elapsed * 8.3) * 0.03 + Math.sin(elapsed * 13.1) * 0.02;
  const lights: Light[] = [
    { x: FLAME.x, y: FLAME.y, radius: 96, color: '#FFC46A', power: flame * flicker },
    { x: TOWER.x, y: TOWER.y + 4, radius: 240, color: '#FFB765', power: 0.4 * flame },
  ];
  const a = getBeamAngle(elapsed);
  for (let i = 0; i < 7; i += 1) {
    const far = 96 + i * 62;
    lights.push({ x: TOWER.x + Math.cos(a) * far, y: TOWER.y - 40 + Math.sin(a) * far * 0.62, radius: 62 + i * 13, color: '#FFE2A6', power: flame * 0.62 * (1 - i * 0.09) });
  }
  return lights;
}
const getBeamAngle = (elapsed: number) => (elapsed / TURN) * Math.PI * 2;

/** Drawn over the dark: the shaft of light in the air between the lantern and where it falls. */
export function drawBeam(ctx: CanvasRenderingContext2D, elapsed: number, flame: number, darkness: number) {
  const power = flame * darkness;
  if (power < 0.05) return;
  const a = getBeamAngle(elapsed);
  const [ex, ey] = [TOWER.x + Math.cos(a) * 430, TOWER.y - 40 + Math.sin(a) * 430 * 0.62];
  const [dx, dy] = [ex - FLAME.x, ey - FLAME.y];
  const long = Math.hypot(dx, dy);
  const [nx, ny] = [-dy / long, dx / long];
  const g = ctx.createLinearGradient(FLAME.x, FLAME.y, ex, ey);
  g.addColorStop(0, `rgba(255, 226, 160, ${0.34 * power})`);
  g.addColorStop(0.35, `rgba(255, 226, 160, ${0.14 * power})`);
  g.addColorStop(1, 'rgba(255, 226, 160, 0)');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  // A wide faint shaft with a narrow brighter one in it
  for (const wide of [62, 30]) {
    ctx.beginPath();
    ctx.moveTo(FLAME.x + nx * 5, FLAME.y + ny * 5);
    ctx.lineTo(ex + nx * wide, ey + ny * wide);
    ctx.lineTo(ex - nx * wide, ey - ny * wide);
    ctx.lineTo(FLAME.x - nx * 5, FLAME.y - ny * 5);
    ctx.fill();
  }
  ctx.restore();
}

/** Far out, too far to reach: somebody answers. Nine of them, on what must be islands. */
const FAR: Array<[x: number, y: number]> = [[-506, 402], [-492, 434], [-514, 372], [-476, 466], [-520, 446], [-498, 344], [-468, 420], [-524, 324], [-484, 502]];
/** `since` seconds after the first one showed; they come one by one. */
export function drawFarLights(ctx: CanvasRenderingContext2D, elapsed: number, since: number, darkness: number) {
  if (darkness < 0.2) return;
  ctx.save();
  FAR.forEach(([x, y], i) => {
    const on = Math.max(0, Math.min(1, (since - i * 0.75) / 0.7)) * Math.min(1, (darkness - 0.2) * 1.8);
    if (on <= 0) return;
    const glow = on * (0.72 + Math.sin(elapsed * (1.1 + hash2(i, 4)) + i * 2) * 0.2);
    ctx.fillStyle = '#FF8A2E';
    ctx.globalAlpha = glow * 0.22;
    ctx.fillRect(x - 3, y - 1, 8, 4);
    ctx.fillRect(x - 1, y - 3, 4, 8);
    ctx.globalAlpha = glow * 0.5;
    ctx.fillRect(x - 1, y - 1, 4, 4);
    ctx.globalAlpha = glow;
    ctx.fillStyle = i % 3 ? '#FFC65C' : '#FFA54A';
    ctx.fillRect(x, y, 2, 2);
    // Its light, broken up on the water
    for (let k = 1; k < 6; k += 1) {
      ctx.globalAlpha = glow * 0.5 * (1 - k / 6);
      const w = 2 + (k % 2) * 2;
      ctx.fillRect(x + Math.round(Math.sin(elapsed * 2.2 + k * 1.7 + i) * 2) - w / 2 + 1, y + 3 + k * 4, w, 1);
    }
  });
  ctx.restore();
}
