import type { Weapon } from './weapons';

export type RunKey = 'heroRun1' | 'heroRun2' | 'heroRun3' | 'heroRun4' | 'heroRun5' | 'heroRun6';

export interface RunFrame {
  key: RunKey;
  /** The fist with the weapon, from between the feet, in pixels of the drawing. Printed by tools/cut_run.py. */
  hand: [x: number, y: number];
  /** How much higher the trunk is than on average. */
  lift: number;
}

const FRAMES: RunFrame[] = [
  { key: 'heroRun1', hand: [-19, -33], lift: -3 },
  { key: 'heroRun2', hand: [-17, -33], lift: 0 },
  { key: 'heroRun3', hand: [-13, -34], lift: 3 },
  { key: 'heroRun4', hand: [-9, -28], lift: -3 },
  { key: 'heroRun5', hand: [-11, -31], lift: 0 },
  { key: 'heroRun6', hand: [-17, -37], lift: 3 },
];

/** One round is two steps. Feet come down at 0 and at half a round, when the footsteps sound. */
export function getRunFrame(round: number, backwards = false): RunFrame {
  const i = Math.floor((((round / (Math.PI * 2)) % 1) + 1) % 1 * 6) % 6;
  return FRAMES[backwards ? (6 - i) % 6 : i];
}

/** How a weapon is carried on the run: which way it points, and where the hand closes round the picture. */
interface Carry { angle: number; grip?: [x: number, y: number] }
const CARRY: Record<Weapon['family'], Carry> = {
  sword: { angle: 2.75 },
  bow: { angle: 1.25, grip: [0.72, 0.5] },
  staff: { angle: -0.22, grip: [0.44, 0.56] },
};
/** Leaning back over the shoulder. */
const HEAVY: Carry = { angle: -2.3 };

export const getCarry = ({ family, heavy }: Weapon): Carry => (heavy ? HEAVY : CARRY[family]);
