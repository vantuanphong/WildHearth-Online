import type { LoadedSpriteKey } from './assetLoader';
import { OreId, PlayerSave, WeaponType } from './types';

export type WeaponId = 'sword' | 'bow' | 'staff' | 'greatsword';

/**
 * One weapon. The family decides how cards behave with it, which relic it takes and which upgrade
 * level counts; everything else is its own.
 */
export interface Weapon {
  id: WeaponId;
  family: WeaponType;
  name: [en: string, vi: string];
  does: [en: string, vi: string];
  dmg: number;
  /** How often it strikes, against the plain sword. */
  speed: number;
  /** Walking speed with it in hand. */
  walk: number;
  sprite: LoadedSpriteKey;
  /** Drawn this tall; the width follows from the picture. */
  tall: number;
  /** Where the hand holds the picture, from its top left corner, 0 to 1. The bow is held at arm's length. */
  grip: [x: number, y: number];
  /** How far the picture is turned from pointing right. */
  turn: number;
  /**
   * Swung from overhead into the ground, see heavy.ts. How much harder one blow lands, plain or with
   * a card (those come round just as often, so they gain less), how far out, and how wide.
   */
  heavy?: { power: number; cards: number; reach: number; radius: number };
  /** What Bram asks for one. Without this everybody has it from the start. */
  forge?: { ore: OreId; qty: number; gold: number };
}

export const WEAPONS: Record<WeaponId, Weapon> = {
  sword: { id: 'sword', family: 'sword', name: ['Iron Sword', 'Kiếm Sắt'], does: ['Cuts everyone in front of you. Good for blocking.', 'Chém trúng cả đám trước mặt. Đỡ đòn tốt.'], dmg: 17, speed: 1, walk: 210, sprite: 'weaponSword', tall: 28, grip: [0.22, 0.78], turn: Math.PI / 4 },
  bow: { id: 'bow', family: 'bow', name: ['Wind Bow', 'Cung Gió'], does: ['Three arrows from far off. Light on your feet.', 'Bắn ba mũi từ xa. Cầm chạy nhanh hơn.'], dmg: 14, speed: 1.15, walk: 231, sprite: 'weaponBow', tall: 34, grip: [-0.3, 0.5], turn: 0 },
  staff: { id: 'staff', family: 'staff', name: ['Leaf Staff', 'Gậy Lá'], does: ['Sends out a wave that goes through every monster.', 'Phóng luồng phép xuyên qua cả hàng quái.'], dmg: 15, speed: 0.96, walk: 210, sprite: 'weaponStaff', tall: 30, grip: [0.22, 0.78], turn: Math.PI / 4 },
  greatsword: {
    id: 'greatsword', family: 'sword', name: ['Boulder Greatsword', 'Đại Kiếm Đá Tảng'],
    does: ['Slow to lift. Small monsters go flying when it lands.', 'Nhấc lên chậm. Bổ xuống là quái nhỏ văng xa.'],
    dmg: 17, speed: 0.85, walk: 196, sprite: 'weaponGreatsword', tall: 66, grip: [0.5, 0.84], turn: Math.PI / 2,
    heavy: { power: 2.4, cards: 1.85, reach: 50, radius: 58 },
    forge: { ore: 'iron', qty: 8, gold: 450 },
  },
};

export const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[];

export const ownsWeapon = (save: PlayerSave, id: WeaponId): boolean => !WEAPONS[id].forge || Boolean(save.arms?.includes(id));

/** The weapon of a family that gets drawn when that family is picked. */
export function getChosen(save: PlayerSave, family: WeaponType): Weapon {
  const id = save.held?.[family];
  return WEAPONS[id && WEAPONS[id].family === family && ownsWeapon(save, id) ? id : family];
}

export const getHeld = (save: PlayerSave): Weapon => getChosen(save, save.weapon);

/** The changes to a save that put this weapon in hand. */
export const holdWeapon = (save: PlayerSave, id: WeaponId): Pick<PlayerSave, 'weapon' | 'held'> => ({
  weapon: WEAPONS[id].family,
  held: { ...save.held, [WEAPONS[id].family]: id },
});

export const readFamily = (raw: unknown): WeaponType => (raw === 'bow' || raw === 'staff' ? raw : 'sword');

export const readArms = (raw: unknown): WeaponId[] => (Array.isArray(raw) ? WEAPON_IDS.filter((id) => WEAPONS[id].forge && raw.includes(id)) : []);

export function readHeld(raw: unknown, arms: WeaponId[]): Partial<Record<WeaponType, WeaponId>> {
  const out: Partial<Record<WeaponType, WeaponId>> = {};
  for (const family of ['sword', 'bow', 'staff'] as const) {
    const id = WEAPON_IDS.find((w) => w === (raw as Record<string, unknown> | null | undefined)?.[family]);
    if (id && WEAPONS[id].family === family && (!WEAPONS[id].forge || arms.includes(id))) out[family] = id;
  }
  return out;
}
