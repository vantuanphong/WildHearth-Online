import { CLIFFS } from './mountain';
import { getMist } from './places';
import { ZoneId } from './types';

/** The part of the world a spot belongs to. */
export function getZoneAt(x: number, y: number): ZoneId {
  if (y < CLIFFS[3].foot) return 'peak';
  if (y < CLIFFS[0].foot) return 'foothill';
  if (y < 0 && getMist(x, y) > 0.5) return 'mistwood';
  if (y < -4180) return 'falls';
  if (y < -1470) return 'pinewood';
  if (y < 0) return 'meadow';
  if (x < -330) return 'sea';
  if (x < 85) return 'beach';
  if (x >= 1120 && y >= 865) return 'frost_cavern';
  if (x >= 1560) return 'cavern';
  if (x >= 660) return 'forest';
  if (y >= 825) return 'lakeside';
  if (y >= 520) return 'farm';
  return 'town';
}
