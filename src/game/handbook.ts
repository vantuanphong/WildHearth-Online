import { BOSSES, BossId, Variant, getVariantName } from './bestiary';
import { SPAWN_POINTS } from './constants';
import { MONSTER_META } from './data';
import { FRUITS } from './fruit';
import { SHELL_IDS } from './gather';
import { localize } from './content';
import { JUICE_IDS } from './press';
import { CropId, MonsterSpecies, OreId, PlayerSave, WoodId, ZoneId } from './types';
import { TOWN_NPCS } from './village';
import { SEA_SPAWNS } from './seaLife';
import { WOOD_IDS } from './wood';
import { getZoneAt } from './zones';

type Text = [en: string, vi: string];

export interface Beast { id: string; species: MonsterSpecies; variant?: Variant; name: Text; zones: ZoneId[]; levels: [number, number] }

/** Every kind of monster there is and where it lives, read off the places they come out. */
export const BEASTS: Beast[] = [];
const HOMES = [...SPAWN_POINTS, ...SEA_SPAWNS.map((s) => ({ ...s, species: [s.species] as MonsterSpecies[], zone: 'sea' as const }))];
for (const { x, y, species, zone, level } of HOMES) {
  const place = getZoneAt(x, y);
  for (const s of species) {
    const cave: Variant | undefined = zone === 'cavern' ? 'ember' : zone === 'frost_cavern' ? 'frost' : zone === 'mist' ? 'mist' : undefined;
    const variant = getVariantName(s, cave) && cave;
    const id = getBeastId(s, variant);
    const known = BEASTS.find((b) => b.id === id);
    if (known) {
      if (!known.zones.includes(place)) known.zones.push(place);
      known.levels = [Math.min(known.levels[0], level[0]), Math.max(known.levels[1], level[1])];
    } else {
      const { name } = MONSTER_META[s];
      BEASTS.push({ id, species: s, variant, name: getVariantName(s, variant) ?? [name, localize(name, 'vi')], zones: [place], levels: [...level] });
    }
  }
}
export function getBeastId(species: MonsterSpecies, variant?: Variant): string {
  return getVariantName(species, variant) ? `${variant}-${species}` : species;
}
export const BOSS_IDS = Object.keys(BOSSES) as BossId[];
export const getBossZone = (id: BossId): ZoneId => getZoneAt(BOSSES[id].x, BOSSES[id].y);

/** What to watch for, in one breath. */
export const FIGHTS: Record<Exclude<MonsterSpecies, 'hawk'>, Text> = {
  slime: ['Squats, then leaps at you. Step aside.', 'Lún người xuống rồi nhảy chồm tới. Bước sang bên là hụt.'],
  mushroom: ['Puffs spores. Walk out of the red ring.', 'Phun bào tử. Thấy vòng đỏ thì bước ra ngoài.'],
  fox: ['Spits fire from afar. Come at it from the side.', 'Đứng xa phun lửa. Đi vòng sang bên mà áp sát.'],
  sheep: ['Charges in a straight line, then stops for breath.', 'Húc thẳng một đường, húc xong đứng thở.'],
  golem: ['Slow. Pounds the ground around it.', 'Chậm chạp. Đập đất quanh mình, lùi ra là trượt.'],
  bat: ['Swoops fast. Block just before it hits.', 'Bổ nhào rất nhanh. Đỡ ngay trước lúc nó tới.'],
  wisp: ['Lets go of slow orbs. Hit it right after.', 'Thả mấy quả cầu bay chậm. Vừa thả xong là lúc đánh.'],
  otter: ['Skips stones at you. Step off their line.', 'Lia đá nảy về phía bạn. Bước khỏi đường đá bay.'],
  crab: ['Lives where it can stand. Hides behind its claw, then pounds.', 'Sống ở bãi cạn. Giơ càng che mặt rồi nện xuống.'],
  jelly: ['Tolls like a bell: two rings, one after the other. Stay outside.', 'Ngân như chuông: hai vòng nối nhau. Đứng ngoài là yên.'],
  puffer: ['Swells up, then shoots thorns to every side.', 'Phồng lên rồi bắn gai ra tứ phía.'],
  shark: ['Only its fin shows. Leaps where you are heading. Lure it onto rocks.', 'Chỉ thấy cái vây. Nó phóng lên đớp. Dụ nó đâm vào đá.'],
  goat: ['Charges, or jumps over and lands on you.', 'Húc thẳng, hoặc nhảy bổng lên đáp xuống chỗ bạn.'],
};
export const BOSS_FIGHTS: Record<BossId, Text> = {
  forest: ['Throws boulders and pounds the ground. Keep to its side.', 'Ném đá và đập đất. Đứng lệch sang bên nó.'],
  night_alpha: ['Comes out at night. Never stops moving, so do not chase it.', 'Chỉ ra ban đêm. Nó chạy suốt, đừng đuổi theo.'],
  cavern: ['The ground splits in front of it. Do not stand there.', 'Nó vung tay là đất nứt trước mặt. Đừng đứng đó.'],
  frost: ['Aims for people who stand still. Keep moving.', 'Nhắm vào ai đứng yên. Chạy liên tục.'],
  summit: ['Dives from above and calls lightning. Hit it when it lands.', 'Từ trên cao lao xuống, gọi sét. Nó chạm đất thì đánh.'],
};

export type FindId = string;
interface Find { id: FindId; where: Text }
const CROP_IDS: CropId[] = ['moon_berry', 'gold_shroom', 'ember_flower', 'moss_fruit'];
const ORE_IDS: OreId[] = ['copper', 'iron', 'crystal'];
const seeds: Text = ['Grow it on the farm', 'Trồng ở nông trại'];
const WOOD_WHERE: Record<WoodId, Text> = {
  pine: ['Any forest', 'Rừng nào cũng có'], maple: ['Trees with red leaves', 'Cây lá đỏ trong rừng'], birch: ['Trees with white bark', 'Cây thân trắng trong rừng'], oak: ['The broad trees, few of them', 'Cây tán rộng, hơi hiếm'],
};
/** Things to find and make, by how one comes by them. */
export const FINDS: Array<{ title: Text; items: Find[] }> = [
  {
    title: ['Fruit', 'Trái cây'],
    items: FRUITS.map((id) => ({ id, where: id.endsWith('berry') ? ['Bushes', 'Hái ở bụi cây'] : ['Fruit trees', 'Hái trên cây'] })),
  },
  { title: ['Crops', 'Nông sản'], items: CROP_IDS.map((id) => ({ id, where: seeds })) },
  { title: ['From the farm', 'Làm ở nông trại'], items: [...JUICE_IDS.map((id): Find => ({ id, where: ['Fruit press', 'Máy ép'] })), { id: 'wool', where: ['Sheep at work on the farm', 'Cừu làm việc ở nông trại'] }] },
  { title: ['Sea and meadow', 'Biển và đồng hoa'], items: [...SHELL_IDS.map((id): Find => ({ id, where: ['Beach, in the morning', 'Bãi biển, buổi sáng'] })), { id: 'honey', where: ["Wren's hives", 'Tổ ong của Wren'] }] },
  { title: ['Wood', 'Gỗ'], items: WOOD_IDS.map((id) => ({ id: `wood_${id}`, where: WOOD_WHERE[id] })) },
  { title: ['Ore', 'Quặng'], items: ORE_IDS.map((id) => ({ id: `ore_${id}`, where: ['Rocks in the caves and on the mountain', 'Đá trong hang và trên núi'] })) },
];

const has = (save: PlayerSave, id: FindId): boolean => {
  if (id === 'wool') return (save.wool ?? 0) > 0;
  if (id === 'honey') return (save.honey ?? 0) > 0;
  if (id.startsWith('wood_')) return (save.wood?.[id.slice(5) as WoodId] ?? 0) > 0;
  if (id.startsWith('ore_')) return (save.ores?.[id.slice(4) as OreId] ?? 0) > 0;
  const bags = [save.fruits, save.harvested, save.juice, save.shells] as Array<Record<string, number> | undefined>;
  return bags.some((bag) => (bag?.[id] ?? 0) > 0);
};

export const isKnown = (save: PlayerSave, id: string): boolean => Boolean(save.book?.includes(id));
/** Writes something down. Says whether it was new. */
export function note(save: PlayerSave, id: string): boolean {
  if (isKnown(save, id)) return false;
  save.book = [...(save.book ?? []), id];
  return true;
}
/** Whatever is in the bag has been found. */
export function noteBag(save: PlayerSave): boolean {
  const before = save.book;
  for (const { items } of FINDS) for (const { id } of items) if (!isKnown(save, id) && has(save, id)) note(save, id);
  return save.book !== before;
}
export const getSlain = (save: PlayerSave, id: string): number => save.slain?.[id] ?? 0;
export const isBeastKnown = (save: PlayerSave, beast: Beast): boolean => getSlain(save, beast.id) > 0 || isKnown(save, `beast_${beast.id}`);
export function countSlain(save: PlayerSave, id: string) {
  save.slain = { ...save.slain, [id]: getSlain(save, id) + 1 };
}

const IDS = new Set([
  ...FINDS.flatMap((g) => g.items.map((i) => i.id)), ...BEASTS.map((b) => `beast_${b.id}`), ...TOWN_NPCS.map((n) => `met_${n.id}`),
]);
export const readBook = (raw: unknown): string[] => (Array.isArray(raw) ? [...new Set(raw.filter((id): id is string => typeof id === 'string' && IDS.has(id)))] : []);
export function readSlain(raw: unknown): Record<string, number> {
  const from = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const all = [...BEASTS.map((b) => b.id), ...BOSS_IDS.map((id) => `boss_${id}`)];
  return Object.fromEntries(all.filter((id) => Number(from[id]) >= 1).map((id) => [id, Math.floor(Math.min(1e6, Number(from[id])))]));
}
/** A save from before there was a book: what can still be told from it. */
export function writeBookFor(save: PlayerSave): PlayerSave {
  if (save.book && save.slain) return save;
  const next: PlayerSave = { ...save, book: save.book ?? [], slain: save.slain ?? {} };
  for (const npc of TOWN_NPCS) if (save.friends?.[npc.id]) note(next, `met_${npc.id}`);
  for (const s of save.caughtSpecies ?? []) if (BEASTS.some((b) => b.id === s)) note(next, `beast_${s}`);
  const wins: Partial<Record<BossId, number>> = { forest: save.bossDefeats, summit: save.hawkDefeats, cavern: save.cavernBossDefeats, frost: save.frostBossDefeats, night_alpha: save.nightMiniBossDefeats };
  for (const [id, n] of Object.entries(wins)) if (n) next.slain = { ...next.slain, [`boss_${id}`]: n };
  noteBag(next);
  return next;
}
