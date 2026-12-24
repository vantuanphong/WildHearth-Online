/** The way up from the falls to the summit: terraces with a cliff between each, and steps cut through the cliffs. */
export interface Stair { x: number; /** Fallen rock lies across it until something strong enough runs into it. */ rubble?: true }
export interface Cliff { foot: number; rim: number; stairs: Stair[] }

export const CLIFFS: Cliff[] = [
  { foot: -4800, rim: -5052, stairs: [{ x: 1350 }] },
  { foot: -5900, rim: -6080, stairs: [{ x: 640 }, { x: 1350, rubble: true }] },
  { foot: -6860, rim: -7040, stairs: [{ x: 1330 }] },
  { foot: -7820, rim: -8000, stairs: [{ x: 620 }] },
  { foot: -8800, rim: -8960, stairs: [{ x: 1040 }] },
];
export const STAIR_HALF = 34;
export const RUBBLE = { x: 1350, y: -5852 };
export const SUMMIT = { x: 1030, y: -9400, top: -9860 };

let passable = false;
/** Told by the save whether the rubble has been cleared. */
export const setRubbleCleared = (cleared: boolean) => {
  passable = cleared;
};

const smooth = (from: number, to: number, v: number) => {
  const f = Math.max(0, Math.min(1, (v - from) / (to - from)));
  return f * f * (3 - 2 * f);
};
/** 0 in the meadows at the foot, 1 where hardly any grass is left. */
export const getRockiness = (y: number): number => smooth(-5250, -6900, y);
/** 0 below the snow line, 1 where the snow never goes. */
export const getSnowline = (y: number): number => (y > -6700 ? 0 : smooth(-6700, -8250, y));

export const isByCliff = (y: number, above = 0, below = 0): boolean => CLIFFS.some((c) => y < c.foot + below && y > c.rim - above);

/** On the face of a cliff, away from the steps. */
export const isOnCliff = (x: number, y: number): boolean =>
  CLIFFS.some((c) => y < c.foot + 34 && y > c.rim - 14 && !c.stairs.some((s) => Math.abs(x - s.x) < STAIR_HALF && (passable || !s.rubble)));

/** Keeps a point on the terraces and the steps between them. */
export function keepOnTerraces(x: number, y: number, radius: number, climbs = false): { x: number; y: number } {
  for (const c of CLIFFS) {
    const bottom = c.foot + 34;
    const top = c.rim - 14;
    if (y >= bottom || y <= top) continue;
    // Not through the falls
    if (climbs && (c !== CLIFFS[0] || Math.abs(x - 1030) > 130)) return { x, y };
    const stair = c.stairs.find((s) => Math.abs(x - s.x) < STAIR_HALF + 16 && (passable || !s.rubble));
    if (stair) {
      const room = STAIR_HALF - Math.min(16, radius * 0.7);
      return { x: Math.max(stair.x - room, Math.min(stair.x + room, x)), y };
    }
    return { x, y: y - top < bottom - y ? top : bottom };
  }
  return { x, y: Math.max(SUMMIT.top + 30, y) };
}
