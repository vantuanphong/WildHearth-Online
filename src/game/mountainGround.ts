import { CLIFFS, STAIR_HALF, SUMMIT, getRockiness, getSnowline } from './mountain';
import { hash2, noise } from './noise';
import { getTrailDistance, getValley } from './north';

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const pick = <T>(tones: T[], v: number): T => tones[Math.max(0, Math.min(tones.length - 1, Math.floor(v * tones.length)))];

const ROCK = ['#39404A', '#4E5862', '#69747B', '#87918F', '#A7AFA8'].map(rgb);
const SCREE = ['#7A7768', '#8F8B79', '#A39E8A', '#B7B29C'].map(rgb);
const SNOW = ['#C3D5E6', '#D8E6F0', '#E9F1F7', '#F6FAFC'].map(rgb);
const TRODDEN = ['#A9BACB', '#BCCBD9', '#CBD8E3'].map(rgb);
const DIRT = ['#75644B', '#8A775A', '#9E8A69', '#AF9C78'].map(rgb);
const CLOUD = ['#7FA9CB', '#93B9D6', '#AECDE2', '#CDE1EE', '#EAF3F8'].map(rgb);
const DRY = rgb('#9A9550');

const stepAt = (x: number, y: number): [Rgb, number] | null => {
  for (const c of CLIFFS) {
    if (y < c.rim - 6 || y > c.foot + 22) continue;
    for (const s of c.stairs) {
      const d = Math.abs(x - s.x);
      if (d > STAIR_HALF + 8 + (noise(y * 2, s.x) - 0.5) * 8) continue;
      if (d > STAIR_HALF) return [ROCK[x < s.x ? 0 : 1], 1];
      const row = (((y - c.rim) % 16) + 16) % 16;
      const worn = noise(x * 2.6, Math.floor((y - c.rim) / 16) * 40);
      if (row < 4) return [getSnowline(y) > 0.3 && worn > 0.42 ? SNOW[2] : pick(ROCK, 0.86 + (worn - 0.5) * 0.4), 1];
      if (row < 12) return [getSnowline(y) > 0.3 && worn > 0.6 ? SNOW[0] : pick(ROCK, 0.56 + (worn - 0.5) * 0.7), 1];
      return [ROCK[row < 14 ? 1 : 0], 1];
    }
  }
  return null;
};

/** Upright slabs, each lit on its left side, with ledges that hold moss or snow. */
function getWall(x: number, y: number, foot: number, rim: number): Rgb {
  const slab = noise(x * 1.6, y * 0.24);
  const lit = noise((x + 9) * 1.6, y * 0.24) - slab;
  const ledge = noise(x * 0.5, y * 2.2 + 30);
  const snowy = getSnowline(y);
  if (snowy > 0.05 && (ledge > 0.72 - snowy * 0.08 || y < rim + 10) && noise(x * 2.2, y * 2.2) > 0.4) return pick(SNOW, noise(x * 3, y * 3));
  if (ledge > 0.62 && ledge < 0.66) return ROCK[0];
  return pick(ROCK, 0.42 + lit * 2.4 + (slab - 0.5) * 0.5 - Math.max(0, 1 - (foot - y) / 70) * 0.22 + (y < rim + 10 ? 0.3 : 0));
}

/** The ground above the falls, or undefined where the valley's own rules hold. */
export function getMountainDetail(x: number, y: number): [Rgb, number] | null | undefined {
  const stair = stepAt(x, y);
  if (stair) return stair;
  if (y > CLIFFS[0].rim - 14) return undefined;

  const { left, right } = getValley(y);
  const out = Math.max(left - x, x - right) + (noise(x * 0.9, y * 0.9) - 0.5) * 60;
  const behind = SUMMIT.top - y + (noise(x * 1.1, 900) - 0.5) * 60;
  // Up here the ground ends, and the clouds lie below
  const high = y < CLIFFS[4].foot + (noise(x * 0.5, 40) - 0.5) * 160 - Math.max(0, 60 - out) * 3;
  const edge = Math.max(high ? out : -999, behind);
  if (edge > 0) {
    if (edge < 46) return [getWall(x, y + edge * 3, y + 46 - edge, y - 60), 1];
    const bank = noise(x * 0.42, y * 0.8 + 70) * 0.72 + noise(x * 1.3 + 40, y * 2.2) * 0.28;
    return [pick(CLOUD, bank * 1.5 - 0.22), 1];
  }

  for (const c of CLIFFS.slice(1)) {
    const foot = c.foot + (noise(x * 1.3, c.foot) - 0.5) * 34;
    const rim = c.rim + (noise(x * 1.1, c.rim) - 0.5) * 26;
    if (y < foot && y > rim) return [getWall(x, y, foot, rim), 1];
    if (y >= foot && y < foot + 24 && hash2(x, y) > (y - foot) / 24) return [pick(ROCK, noise(x * 2, y * 2) * 0.7), 1];
  }

  const rocky = getRockiness(y);
  if (out > 0 && y < -5950 + (noise(x, 77) - 0.5) * 200) {
    if (out < 10) return [ROCK[0], 1];
    return [getWall(x, y, y + 200, y - 200).map((v) => v * Math.max(0.62, 1 - out / 900)) as Rgb, 1];
  }
  return rocky > 0.04 ? null : undefined;
}

/** Where the snow lies first. */
const getDrift = (x: number, y: number) => noise(x * 0.29 + y * 0.06, y * 0.43) * 0.55 + noise(x * 0.71, y * 0.97 + 60) * 0.45;

/** What covers the terraces between the grass: loose stone, then snow. Asked last, after water and path. */
export function getHighCover(x: number, y: number): [Rgb, number] | null {
  const snowy = getSnowline(y);
  const drift = getDrift(x, y);
  const grain = (hash2(x, y) - 0.5) * 0.1;
  if (snowy > 0 && drift + grain < snowy * 1.12) return [pick(SNOW, 0.25 + noise(x * 1.1 + 40, y * 1.5) * 0.75 - (drift > snowy * 1.12 - 0.07 ? 0.3 : 0)), 1];
  const rocky = getRockiness(y);
  // Two sizes at odds with each other, so the patches never line up
  const loose = noise(x * 0.27 + 210, y * 0.41 + x * 0.05) * 0.58 + noise(x * 0.93 + y * 0.11, y * 1.17 + 90) * 0.42;
  if (rocky > 0.04 && loose + grain > 0.78 - rocky * 0.32) return [pick(SCREE, noise(x * 3, y * 3.4) * 1.1 - 0.04), 1];
  return rocky > 0.1 ? [DRY, rocky * 0.42] : null;
}

export function getHighTrail(x: number, y: number): [Rgb, number] | null {
  const trail = getTrailDistance(x + (noise(y * 0.5, 40) - 0.5) * 40, y) / 20 + (noise(x * 1.6, y * 1.6) - 0.5) * 0.9;
  if (trail >= 1 || (trail > 0.72 && hash2(x, y) < (trail - 0.72) / 0.28)) return null;
  const tone = noise(x * 1.4 + 20, y * 1.8) * 0.75 + (1 - trail) * 0.3;
  return [getDrift(x, y) < getSnowline(y) * 1.12 ? pick(TRODDEN, tone) : pick(DIRT, tone), 1];
}
