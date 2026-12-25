import { LoadedPoseKey, LoadedSpriteKey, MonsterPose, getLoadedSprite } from './assetLoader';
import { BossId, Variant } from './bestiary';
import { noise } from './noise';
import { bake, step } from './scenery';
import { SpriteTint, tintSprite } from './spriteTint';
import { MonsterSpecies, PetRarity } from './types';

const tinted = new Map<string, HTMLCanvasElement>();

/** Green moss and grey stone, repainted. */
const golem = (stone: string, moss: string): SpriteTint[] => [
  { hue: [165, 58], sat: 0, light: [0.13, 0.92], y: [0, 1], to: stone },
  { hue: [58, 165], sat: 0.16, light: [0.1, 0.92], y: [0, 1], to: moss },
];
const slime = (to: string): SpriteTint[] => [{ hue: [80, 210], sat: 0.15, light: [0.12, 0.9], y: [0, 1], to }];
const coat = (to: string): SpriteTint[] => [{ hue: [8, 48], sat: 0.42, light: [0.16, 0.8], y: [0, 1], to }];

const cap = (to: string): SpriteTint[] => [{ hue: [340, 22], sat: 0.35, light: [0.15, 0.72], y: [0, 0.65], to }];
const wool = (to: string): SpriteTint[] => [{ hue: [180, 250], sat: 0.08, light: [0.55, 0.985], y: [0, 1], to }];

const pelt = (to: string): SpriteTint[] => [{ hue: [8, 32], sat: 0.38, light: [0.14, 0.6], y: [0, 1], to }];
/** The cream coat; horns and hooves keep their brown. */
const fleece = (to: string): SpriteTint[] => [{ hue: [28, 66], sat: 0.1, light: [0.62, 0.99], y: [0, 1], to }];

const TINTS: Record<string, SpriteTint[]> = {
  'ember-golem': golem('#6B4A48', '#E8602A'),
  'frost-golem': golem('#7FA3C2', '#BFE9F8'),
  'boss-cavern': golem('#54373C', '#F0622A'),
  'boss-frost': golem('#6E97BC', '#D3F2FC'),
  'boss-forest': golem('#8A8B7C', '#4E8F3C'),
  'ember-slime': slime('#F0702E'),
  'frost-slime': slime('#74C4EE'),
  'ember-mushroom': [{ hue: [340, 22], sat: 0.35, light: [0.15, 0.72], y: [0, 0.65], to: '#5A464E' }],
  'frost-fox': coat('#8DB9DE'),
  'mist-fox': coat('#B9C7C4'),
  'mist-mushroom': cap('#8FB8AC'),
  'mist-golem': golem('#56645E', '#8FBFA0'),
  'boss-night_alpha': coat('#7A6CC8'),
  // Evolved pets, first and second stage; the red scarf and the faces keep their colours
  'evo1-slime': slime('#5FB4F2'),
  'evo2-slime': slime('#F2C24A'),
  // Precious and legendary finds
  'rare2-slime': slime('#F08CB4'),
  'rare3-slime': slime('#8A5BE0'),
  'rare2-mushroom': cap('#4FA8C8'),
  'rare3-mushroom': cap('#2FA37A'),
  'rare2-fox': coat('#A9B8C8'),
  'rare3-fox': coat('#4A5488'),
  'rare2-sheep': wool('#F5B6CC'),
  'rare3-sheep': wool('#F2CB62'),
  'rare2-golem': golem('#A08C9C', '#E884AC'),
  'rare3-golem': golem('#454060', '#9C6CF0'),
  'evo1-mushroom': cap('#F0A02E'),
  'evo2-mushroom': cap('#7A54D8'),
  'evo1-fox': coat('#E0405E'),
  'evo2-fox': coat('#B9A2F2'),
  'evo1-sheep': wool('#8FE3EE'),
  'evo2-sheep': wool('#A6EBB4'),
  'frost-goat': fleece('#BFDDF2'),
  'rare2-otter': pelt('#C8A27E'),
  'rare3-otter': pelt('#5A5FA8'),
  'evo1-otter': pelt('#4F8A9A'),
  'evo2-otter': pelt('#B8842E'),
  'rare2-goat': fleece('#F2C0B4'),
  'rare3-goat': fleece('#F0CE6A'),
  'evo1-goat': fleece('#B4DCC0'),
  'evo2-goat': fleece('#C9B8F0'),
  'evo1-golem': golem('#7C8FA8', '#46C8E8'),
  'evo2-golem': golem('#8C7A5E', '#F0B838'),
};

type Look = Variant | 'evo1' | 'evo2' | 'rare2' | 'rare3';
const FUR: Record<Look, string[]> = {
  evo1: ['#2E1F4A', '#4A3372', '#6B4C9E', '#9676CC'],
  evo2: ['#1C1B2C', '#34324E', '#524E78', '#D8A93A'],
  rare2: ['#8A8078', '#B8AC9E', '#DDD2C2', '#FBF4E6'],
  rare3: ['#5A3410', '#96601E', '#D09030', '#FFD166'],
  ember: ['#3A1F26', '#5C2F33', '#80433D', '#A85C48'],
  frost: ['#2F4A6C', '#4C7097', '#76A0C6', '#B4D6EC'],
  mist: ['#3C4A48', '#5E706C', '#8A9E98', '#C4D4CE'],
};
const EYES: Record<Look, string> = { evo1: '#FF9ECF', evo2: '#FFE27A', rare2: '#E0405E', rare3: '#D8FBFF', ember: '#FFD24A', frost: '#E9FBFF', mist: '#D8FF9A' };

function getBat(variant: Look, frame: number): HTMLCanvasElement {
  const lift = [-9, -2, 5][frame];
  const fur = FUR[variant];
  return bake(`bat-${variant}-${frame}`, 36, 24, '#160D16', (x, y) => {
    const dx = x - 17.5;
    const dy = y - 12;
    const side = Math.abs(dx);
    if (Math.abs(side - 2.5) < 1 && Math.abs(dy + 1.5) < 1) return EYES[variant];
    if (Math.abs(side - 1.5) < 0.6 && dy === 2) return '#FFFFFF';
    if (Math.hypot(dx / 5.6, dy / 6.4) < 1) return step(fur, 0.72 - dy * 0.07 - dx * 0.03);
    if (side > 1.6 && side < 5 && dy < -3 && dy > -10 + Math.abs(side - 3.6) * 2.4) return side < 3.4 ? fur[3] : fur[1];
    if (side < 4 || side > 17) return null;
    const f = (side - 4) / 13;
    const top = -2 + lift * f - 3.4 * Math.sin(Math.PI * f);
    const depth = 8.5 * (1 - f * 0.62) - 2.4 * Math.abs(Math.sin(f * 9.4));
    if (dy < top || dy > top + Math.max(1.4, depth)) return null;
    if (dy < top + 1.2 || Math.abs(Math.sin(f * 9.4)) < 0.16) return fur[1];
    return dy < top + depth * 0.5 ? fur[2] : fur[0];
  });
}

const FLAME: Record<Look, string[]> = {
  evo1: ['#A8641A', '#E09A2C', '#FFC94F', '#FFE9A0', '#FFFBE6'],
  evo2: ['#5B3FB0', '#8E6AE0', '#C09BFF', '#E8D6FF', '#FFFFFF'],
  rare2: ['#B0427A', '#E070A4', '#F7A6C8', '#FFD9E8', '#FFFFFF'],
  rare3: ['#1E7A5A', '#38B07C', '#74DEA0', '#C4F9CE', '#FFFFFF'],
  ember: ['#A9321E', '#E8602A', '#FFA63F', '#FFE08A', '#FFF7DA'],
  mist: ['#3E7A54', '#6CB46E', '#A8E08A', '#DCF8B8', '#FFFFFF'],
  frost: ['#2E6EA8', '#4BA5DA', '#86D3F5', '#C9F1FF', '#FFFFFF'],
};

function getWisp(variant: Look, frame: number): HTMLCanvasElement {
  return bake(`wisp-${variant}-${frame}`, 22, 28, { ember: '#5A1A18', frost: '#173A62', mist: '#1C3A2C', evo1: '#5A3410', evo2: '#2C1D62', rare2: '#5A1A40', rare3: '#0E3E30' }[variant], (x, y) => {
    const up = Math.max(0, (18 - y) / 18);
    const mid = 10.5 + Math.sin(y * 0.42 + frame * 2.1) * 3.4 * up;
    const half = y > 18 ? Math.sqrt(Math.max(0, 64 - (y - 18) ** 2)) : 8 * Math.pow(1 - up, 0.75);
    const d = Math.abs(x - mid);
    if (half < 0.7 || d > half) return null;
    if (y >= 15 && y <= 18 && Math.abs(Math.abs(x - 10.5) - 3) < 1.1) return '#1B2036';
    if (y === 21 && Math.abs(x - 10.5) < 1.6) return '#1B2036';
    const heart = 1 - Math.hypot((x - 10.5) / 8.4, (y - 19) / (y > 19 ? 9 : 17));
    return step(FLAME[variant], heart * 1.05 + (noise(x * 14 + frame * 60, y * 9) - 0.5) * 0.3);
  });
}

/** The monster's picture, or null while the drawings are still loading. */
export function getMonsterImage(species: MonsterSpecies, look?: { variant?: Variant; bossId?: BossId; time?: number; pose?: MonsterPose | null; stage?: 0 | 1 | 2; rarity?: PetRarity }): HTMLCanvasElement | null {
  const time = look?.time ?? 0;
  const grown = look?.stage ? (`evo${look.stage}` as Look) : undefined;
  const find = (look?.rarity ?? 0) >= 2 ? (`rare${look?.rarity}` as Look) : undefined;
  if (species === 'bat') return getBat(find ?? grown ?? look?.variant ?? 'ember', [0, 1, 2, 1][Math.floor(time * 11) % 4]);
  if (species === 'wisp') return getWisp(find ?? grown ?? look?.variant ?? 'frost', Math.floor(time * 7) % 3);
  const pose = look?.pose === 'Raise' && species !== 'golem' && species !== 'hawk' ? 'Windup' : look?.pose;
  // Without a drawing of its own, a pose falls back to the standing picture
  const posed = pose ? getLoadedSprite(`${species}${pose}` as LoadedPoseKey) : null;
  const sprite = posed ?? getLoadedSprite(species as LoadedSpriteKey);
  const rare = (look?.rarity ?? 0) >= 2 ? `rare${look?.rarity}-${species}` : '';
  const id = TINTS[rare] ? rare : look?.bossId ? `boss-${look.bossId}` : `${grown ?? look?.variant}-${species}`;
  if (!sprite || !TINTS[id]) return sprite;
  const key = posed ? `${id}-${pose}` : id;
  const known = tinted.get(key);
  if (known) return known;
  const result = tintSprite(sprite, TINTS[id]);
  tinted.set(key, result);
  return result;
}

const STEPS: MonsterPose[] = ['Step1', 'Step2', 'Step3', 'Step4'];

/** Species drawn walking; the others hop along on their single picture. */
export const hasPoses = (species: MonsterSpecies): boolean => species === 'golem' || species === 'fox' || species === 'mushroom' || species === 'sheep' || species === 'otter' || species === 'goat' || species === 'hawk';

/** Which leg is forward after walking this far. */
export const getStep = (walked: number): MonsterPose => STEPS[Math.floor(walked / 9) % 4];

/** Height on screen of the standing picture, in world units. */
export const MONSTER_HEIGHT: Record<MonsterSpecies, number> = {
  slime: 44, mushroom: 45, fox: 50, sheep: 48, golem: 62, bat: 46, wisp: 52, otter: 48, goat: 56, hawk: 74, crab: 46, jelly: 60, puffer: 46, shark: 62,
};

/** Half the width of the body where a rope goes round it, as a part of the height. */
export const GIRTH: Record<MonsterSpecies, number> = {
  slime: 0.47, mushroom: 0.32, fox: 0.34, sheep: 0.42, golem: 0.4, bat: 0.2, wisp: 0.26, otter: 0.24, goat: 0.34, hawk: 0.3, crab: 0.5, jelly: 0.3, puffer: 0.4, shark: 0.4,
};

/** How high up its two turns lie, where the usual place would cover the face. */
export const ROPE_AT: Partial<Record<MonsterSpecies, [number, number]>> = { mushroom: [0.12, 0.24], fox: [0.19, 0.31], wisp: [0.1, 0.22] };

/** Off the ground: flyers bob higher and their shadow stays below. */
export const HOVER: Partial<Record<MonsterSpecies, number>> = { bat: 20, wisp: 10, hawk: 24 };

const white = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();

/** The same shape in plain white, for the flash when something is hit. */
export function whiten(image: HTMLCanvasElement): HTMLCanvasElement {
  const known = white.get(image);
  if (known) return known;
  const out = document.createElement('canvas');
  out.width = image.width;
  out.height = image.height;
  const ctx = out.getContext('2d')!;
  ctx.drawImage(image, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, out.width, out.height);
  white.set(image, out);
  return out;
}
