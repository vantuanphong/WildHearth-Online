import { CaughtPet, PetSpecies, PetSize, PlayerSave } from './types';
import { isResting } from './pets';

/** How each kind carries the hero. `seat` is where the rider sits: right of centre and above the ground, in pet heights. */
export const MOUNTS: Record<PetSpecies, { from: PetSize; speed: number; seat: [number, number]; knack: [string, string] }> = {
  fox: { from: 2, speed: 1.6, seat: [-0.2, 0.58], knack: ['The fastest runner', 'Chạy nhanh nhất'] },
  sheep: { from: 2, speed: 1.35, seat: [-0.1, 0.72], knack: ['Jumps over fences', 'Nhảy qua được hàng rào'] },
  golem: { from: 2, speed: 1.2, seat: [-0.1, 0.76], knack: ['Dash to ram monsters', 'Lướt để húc văng quái'] },
  goat: { from: 2, speed: 1.35, seat: [-0.16, 0.6], knack: ['Climbs straight up cliffs', 'Leo thẳng lên vách đá'] },
  otter: { from: 3, speed: 1.25, seat: [-0.1, 0.74], knack: ['Carries you over water, once you can swim', 'Biết bơi rồi thì nó chở bạn qua sông'] },
  slime: { from: 3, speed: 1.35, seat: [-0.06, 0.74], knack: ['Bounces along at a good pace', 'Nhún nhảy mà đi khá nhanh'] },
  mushroom: { from: 3, speed: 1.3, seat: [-0.04, 0.84], knack: ['A soft seat', 'Ngồi êm'] },
  bat: { from: 3, speed: 1.5, seat: [0, 0.66], knack: ['Fast on the wing', 'Bay nhanh'] },
  wisp: { from: 3, speed: 1.45, seat: [0, 0.72], knack: ['Glides along quietly', 'Lướt đi êm ru'] },
};

export const SADDLE = { gold: 320, wool: 2 };
export const RIDE_BOND = 40;

/** Why this pet cannot be ridden now, or null when it can. */
export function whyNotRide(save: PlayerSave, pet: CaughtPet): [string, string] | null {
  if ((pet.size ?? 1) < MOUNTS[pet.species].from) {
    return MOUNTS[pet.species].from === 3 ? ['Only a giant one can carry you', 'Phải cỡ khổng lồ mới chở nổi bạn'] : ['It has to be large to carry you', 'Phải cỡ lớn trở lên mới chở nổi bạn'];
  }
  if (!save.saddle) return ['You need a saddle. Otto makes them.', 'Cần có yên. Otto đóng yên được đó.'];
  if (pet.bond < RIDE_BOND) return [`It is not close enough to you yet (bond ${Math.floor(pet.bond)}/${RIDE_BOND})`, `Nó chưa đủ thân với bạn (thân thiết ${Math.floor(pet.bond)}/${RIDE_BOND})`];
  if (isResting(pet)) return ['It is resting', 'Nó đang nghỉ'];
  return null;
}
