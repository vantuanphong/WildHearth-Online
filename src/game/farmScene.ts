import { FarmSpriteKey, getLoadedSprite } from './assetLoader';
import { getFarmPlotPosition } from './data';
import { drawSnowCap } from './groundCover';
import { HOVER, MONSTER_HEIGHT, getMonsterImage, getStep, hasPoses } from './monsterArt';
import { WorkDone, getPlotInHand, getPressHand, getWorkers, isOnShift, listBox } from './petWork';
import { drawPressWork } from './press';
import { CaughtPet, PlayerSave } from './types';

export const CHEST = { x: 214, y: 784 };
export const TROUGH = { x: 462, y: 838 };
export const PRESS = { x: 306, y: 936 };
export const PRESS_SOLID: [number, number, number] = [PRESS.x, PRESS.y - 7, 19];
const ROCK = { x: 316, y: 830 };
const NESTS: Array<[number, number]> = [[176, 822], [212, 834], [248, 822], [172, 852], [604, 806], [630, 836]];
/** Things on the farm the hero walks around: x, y, radius. */
export const FARM_SOLIDS: Array<[number, number, number]> = [[CHEST.x, CHEST.y - 6, 15], [TROUGH.x, TROUGH.y - 6, 18], [ROCK.x, ROCK.y - 6, 17]];

const GATE = { x: 372, inside: 780, outside: 816 };
const inField = (x: number, y: number) => x > 238 && y < 798;

interface Hand {
  x: number;
  y: number;
  tx: number;
  ty: number;
  walked: number;
  moving: boolean;
  left: boolean;
  /** When a pet with no fixed place strolls on. */
  strollIn: number;
  /** Shows a jump of joy after finishing something. */
  cheer: number;
}

/** The pets at work on the farm, and the things they use there. */
export class FarmScene {
  private hands = new Map<string, Hand>();

  public update(dt: number, save: PlayerSave, hour: number) {
    const workers = getWorkers(save);
    for (const uid of this.hands.keys()) if (!workers.some((p) => p.uid === uid)) this.hands.delete(uid);
    workers.forEach((pet, i) => {
      const [nx, ny] = NESTS[i];
      let hand = this.hands.get(pet.uid);
      if (!hand) {
        hand = { x: nx, y: ny, tx: nx, ty: ny, walked: 0, moving: false, left: false, strollIn: 0, cheer: 0 };
        this.hands.set(pet.uid, hand);
      }
      hand.cheer = Math.max(0, hand.cheer - dt);
      hand.strollIn -= dt;
      this.aim(hand, save, pet, hour, nx, ny);
      this.walk(hand, dt, HOVER[pet.species] ? 74 : 46);
    });
  }

  private aim(hand: Hand, save: PlayerSave, pet: CaughtPet, hour: number, nestX: number, nestY: number) {
    if (!isOnShift(pet, hour)) {
      hand.tx = nestX;
      hand.ty = nestY;
      return;
    }
    if (pet === getPressHand(save, hour)) {
      hand.tx = PRESS.x + 36;
      hand.ty = PRESS.y - 2;
      if (!hand.moving) hand.left = true;
      return;
    }
    const at = getPlotInHand(save, pet);
    if (at >= 0) {
      const plot = getFarmPlotPosition(at);
      hand.tx = plot.x - 22;
      hand.ty = plot.y + 20;
      return;
    }
    if (pet.species === 'golem') {
      hand.tx = ROCK.x + 26;
      hand.ty = ROCK.y + 4;
      return;
    }
    if (hand.strollIn > 0) return;
    hand.strollIn = 4 + Math.random() * 6;
    const between = (a: number, b: number) => a + Math.random() * (b - a);
    if (pet.species === 'sheep' || pet.species === 'goat') [hand.tx, hand.ty] = [between(186, 330), between(826, 852)];
    else if (pet.species === 'fox' || pet.species === 'otter') [hand.tx, hand.ty] = Math.random() < 0.5 ? [between(180, 330), between(818, 850)] : [between(585, 636), between(790, 850)];
    // Gardeners walk the rows
    else [hand.tx, hand.ty] = [between(262, 490), [650, 710, 770][Math.floor(Math.random() * 3)]];
  }

  private walk(hand: Hand, dt: number, speed: number) {
    let { tx, ty } = hand;
    // In and out of the field through the gate, not over the fence
    if (inField(hand.x, hand.y) !== inField(tx, ty)) {
      const inside = inField(hand.x, hand.y);
      tx = GATE.x;
      const near = Math.abs(hand.x - GATE.x) < 14;
      ty = near === inside ? GATE.outside : GATE.inside;
      if (!inside && !near) ty = GATE.outside;
      if (inside && !near) ty = GATE.inside;
    }
    const d = Math.hypot(tx - hand.x, ty - hand.y);
    hand.moving = d > 3;
    if (!hand.moving) return;
    const step = Math.min(d, speed * dt);
    if (Math.abs(tx - hand.x) > 2) hand.left = tx < hand.x;
    hand.x += ((tx - hand.x) / d) * step;
    hand.y += ((ty - hand.y) / d) * step;
    hand.walked += step;
  }

  /** Marks what was just finished. Returns where, for a word over it. */
  public cheer(done: WorkDone): { x: number; y: number } | null {
    const hand = this.hands.get(done.pet.uid);
    if (!hand) return null;
    hand.cheer = 0.5;
    return done.plot >= 0 ? getFarmPlotPosition(done.plot) : hand;
  }

  /** The farm hand within arm's reach, if any. */
  public getNear(save: PlayerSave, x: number, y: number): { pet: CaughtPet; x: number; y: number } | null {
    for (const pet of getWorkers(save)) {
      const hand = this.hands.get(pet.uid);
      if (hand && Math.hypot(hand.x - x, hand.y - y) < 46) return { pet, x: hand.x, y: hand.y };
    }
    return null;
  }

  public getItems(
    ctx: CanvasRenderingContext2D, save: PlayerSave, hour: number, elapsed: number, snow: number, isVisible: (x: number, y: number) => boolean,
  ): Array<{ y: number; draw: () => void }> {
    const items: Array<{ y: number; draw: () => void }> = [];
    const prop = (key: FarmSpriteKey, x: number, y: number, w: number, depth = y) => {
      const sprite = getLoadedSprite(key);
      if (!sprite || !isVisible(x, y)) return;
      const h = Math.round((sprite.height / sprite.width) * w);
      items.push({
        y: depth,
        draw: () => {
          ctx.fillStyle = 'rgba(20, 28, 20, 0.26)';
          ctx.beginPath();
          ctx.ellipse(x, y - 1, w * 0.52, w * 0.15, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.drawImage(sprite, Math.round(x - w / 2), Math.round(y + 3 - h), w, h);
          if (key !== 'farmNest') drawSnowCap(ctx, sprite, Math.round(x - w / 2), Math.round(y + 3 - h), w, h, snow, 0.3);
        },
      });
    };
    const workers = getWorkers(save);
    prop('farmChest', CHEST.x, CHEST.y, 38);
    prop((save.trough ?? 0) > 0 ? 'farmTroughFull' : 'farmTrough', TROUGH.x, TROUGH.y, 46);
    prop('farmRock', ROCK.x, ROCK.y, 42);
    const { press } = save;
    const machine = press && isVisible(PRESS.x, PRESS.y) ? getLoadedSprite('farmPress') : null;
    if (press && machine) {
      items.push({
        y: PRESS.y,
        draw: () => {
          const scale = 0.94;
          ctx.fillStyle = 'rgba(20, 28, 20, 0.26)';
          ctx.beginPath();
          ctx.ellipse(PRESS.x, PRESS.y - 2, 27, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.save();
          ctx.translate(Math.round(PRESS.x - (machine.width * scale) / 2), Math.round(PRESS.y + 3 - machine.height * scale));
          ctx.scale(scale, scale);
          drawPressWork(ctx, machine, press, elapsed, getPressHand(save, hour) ? 2 : 1);
          ctx.restore();
        },
      });
    }
    // Nests lie flat, under whoever stands in them
    workers.forEach((_, i) => prop('farmNest', NESTS[i][0], NESTS[i][1] + 8, 40, NESTS[i][1] - 14));

    if (listBox(save.farmBox).length && isVisible(CHEST.x, CHEST.y)) {
      items.push({
        y: CHEST.y + 1,
        draw: () => {
          const y = Math.round(CHEST.y - 48 + Math.sin(elapsed * 3) * 2);
          ctx.fillStyle = '#2A170C';
          ctx.fillRect(CHEST.x - 7, y - 1, 14, 14);
          ctx.fillStyle = '#FFD166';
          ctx.fillRect(CHEST.x - 5, y + 1, 10, 10);
          ctx.fillStyle = '#2A170C';
          ctx.fillRect(CHEST.x - 1, y + 2, 2, 5);
          ctx.fillRect(CHEST.x - 1, y + 8, 2, 2);
        },
      });
    }

    const turner = getPressHand(save, hour);
    for (const pet of workers) {
      const hand = this.hands.get(pet.uid);
      if (hand && isVisible(hand.x, hand.y)) items.push({ y: hand.y + 2, draw: () => this.drawHand(ctx, pet, hand, !hand.moving && !isOnShift(pet, hour), elapsed, pet === turner) });
    }
    return items;
  }

  private drawHand(ctx: CanvasRenderingContext2D, pet: CaughtPet, hand: Hand, asleep: boolean, elapsed: number, turning: boolean) {
    const look = { variant: pet.variant, stage: pet.evolutionStage, time: asleep ? 0 : elapsed };
    const standing = getMonsterImage(pet.species, look);
    if (!standing) return;
    const digging = pet.species === 'golem' && !turning && !hand.moving && !asleep && elapsed % 1.6 < 0.35;
    const pose = digging ? 'Slam' as const : hand.moving && hasPoses(pet.species) ? getStep(hand.walked) : null;
    const image = (pose && getMonsterImage(pet.species, { ...look, pose })) || standing;
    const scale = ((MONSTER_HEIGHT[pet.species] * 0.78) / standing.height) * (1 + (pet.evolutionStage ?? 0) * 0.08) * (pet.alpha ? 1.15 : 1);
    const w = Math.round(image.width * scale);
    const h = Math.round(image.height * scale * (asleep ? 0.88 + Math.sin(elapsed * 1.8) * 0.02 : 1));
    // Leans into the bar and back
    const push = turning && !hand.moving ? Math.sin(elapsed * 4.8) * 3 : 0;
    const hop = (hand.cheer > 0 ? Math.sin((0.5 - hand.cheer) * 2 * Math.PI) ** 2 * 9 : 0) + (hand.moving && !hasPoses(pet.species) ? Math.abs(Math.sin(hand.walked * 0.16)) * 4 : 0);
    const lift = (asleep ? 0 : (HOVER[pet.species] ?? 0) * 0.7) + hop;
    ctx.fillStyle = 'rgba(20, 26, 20, 0.24)';
    ctx.beginPath();
    ctx.ellipse(hand.x, hand.y + 2, w * 0.34, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(Math.round(hand.x + push), Math.round(hand.y + 4 - lift));
    if (hand.left || digging) ctx.scale(-1, 1);
    ctx.drawImage(image, Math.round(-w / 2), -h, w, h);
    ctx.restore();
    if (!asleep) return;
    ctx.font = '16px "VT323", monospace';
    ctx.textAlign = 'center';
    const rise = (elapsed * 0.5 + hand.x) % 1;
    ctx.globalAlpha = 1 - rise;
    ctx.fillStyle = '#2A170C';
    ctx.fillText('z', Math.round(hand.x + 13), Math.round(hand.y - h - rise * 12 + 1));
    ctx.fillStyle = '#D8E6FF';
    ctx.fillText('z', Math.round(hand.x + 12), Math.round(hand.y - h - rise * 12));
    ctx.globalAlpha = 1;
  }
}
