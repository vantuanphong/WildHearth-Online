import type { ClothesId, GearSet, PlayerSave } from './types';
import { getWornId, readWorn } from './wardrobe';
import { WEAPONS, WEAPON_IDS, WeaponId, getHeld, holdWeapon } from './weapons';

export const getGear = (save: PlayerSave): GearSet => ({ weapon: getHeld(save).id, worn: save.worn });

export const isSameGear = (a: GearSet, b: GearSet): boolean =>
  a.weapon === b.weapon && getWornId(a.worn) === getWornId(b.worn) && a.worn?.hat === b.worn?.hat;

export const putOnGear = (save: PlayerSave, set: GearSet): PlayerSave => ({ ...save, ...holdWeapon(save, set.weapon), worn: set.worn });

export function keepGear(save: PlayerSave, place: 0 | 1): PlayerSave {
  const sets: [GearSet | null, GearSet | null] = [save.gearSets?.[0] ?? null, save.gearSets?.[1] ?? null];
  sets[place] = getGear(save);
  return { ...save, gearSets: sets };
}

export function readGearSets(raw: unknown, arms: WeaponId[], clothes: ClothesId[]): PlayerSave['gearSets'] {
  if (!Array.isArray(raw)) return undefined;
  const read = (set: Partial<GearSet> | null | undefined): GearSet | null => {
    const weapon = WEAPON_IDS.find((id) => id === set?.weapon && (!WEAPONS[id].forge || arms.includes(id)));
    return weapon ? { weapon, worn: readWorn(set?.worn, clothes) } : null;
  };
  return [read(raw[0]), read(raw[1])];
}
