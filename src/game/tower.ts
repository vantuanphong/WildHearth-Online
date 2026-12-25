import { getHour } from './clock';
import { generateCard } from './data';
import { JUICE_IDS } from './press';
import { getStory } from './story';
import { PlayerSave, TowerNeed, TowerState } from './types';
import { readWoods } from './wood';

type Text = [en: string, vi: string];

/** The old lantern tower south of the pier. The foot of its door. */
export const TOWER = { x: 28, y: 526, tall: 176 };
/** The flame, up in the lantern. */
export const FLAME = { x: TOWER.x, y: TOWER.y - 118 };
/** Where the timber for it is stacked. */
export const PILE = { x: 118, y: 556 };

/** 0 not spoken of yet, 1 a ruin, 2 half built, 3 up to the gallery, 4 finished but dark, 5 lit. */
export const DARK = 4;
export const LIT = 5;
export const getTowerStage = (save: PlayerSave): number => save.tower?.stage ?? 0;
export const isTowerLit = (save: PlayerSave): boolean => getTowerStage(save) === LIT;

/** Otto speaks of it once the first stone is back in the hearth. */
const TOLD_AFTER = 5;
export const isTowerDue = (save: PlayerSave, npcId: string): boolean => npcId === 'otto' && getTowerStage(save) === 0 && getStory(save).step >= TOLD_AFTER;

export const ASKS: Text = [
  'Down by the pier there is a ring of stones. That was the Lantern Tower. My grandfather kept it until a storm took the top off, and no boat has come in at night since. I can build. I cannot carry it all alone. Shall we put it up again?',
  'Gần cầu tàu có đống đá cũ, bạn thấy chưa? Hồi xưa là Tháp Đèn đó. Ông nội tôi giữ đèn, tới năm bão lớn thổi bay cái nóc, từ đó ban đêm không còn tàu nào ghé. Xây thì tôi xây được, mà một mình lo không xuể. Mình dựng lại nha?',
];

export interface TowerWork { name: Text; says: Text; needs: Partial<Record<TowerNeed, number>> }
/** What each stage waits for, from the ruin on. */
export const WORKS: TowerWork[] = [
  {
    name: ['Walls and scaffold', 'Dựng giàn, xây lại tường'],
    says: ['The stones are good, they only fell down. Pine for the scaffold, and something to drink for whoever carries.', 'Đá còn tốt, xếp lại là được. Cần gỗ thông làm giàn giáo, với nước ép cho mấy người khuân đá.'],
    needs: { pine: 12, juice: 3, gold: 150 },
  },
  {
    name: ['Stairs and gallery', 'Cầu thang và ban công'],
    says: ['Now the stairs and the gallery. Maple for the railing, so that it does not splinter in the salt wind.', 'Giờ tới cầu thang với ban công. Lan can phải gỗ phong mới chịu được gió biển.'],
    needs: { pine: 10, maple: 8, juice: 4, gold: 250 },
  },
  {
    name: ['The lantern', 'Làm cái đèn'],
    says: ['The last of it. Copper for the frame, wool for the wick, and wax. Bring the honey as it is, we press the wax out of the comb.', 'Khúc cuối nè. Đồng làm khung, len bện tim đèn. Còn sáp thì cứ đem mật ong nguyên tảng, tôi lọc ra.'],
    needs: { maple: 4, copper: 4, wool: 4, honey: 3, gold: 300 },
  },
];
export const getWork = (save: PlayerSave): TowerWork | null => WORKS[getTowerStage(save) - 1] ?? null;
export const NEED_NAMES: Record<TowerNeed, Text> = {
  pine: ['Pine wood', 'Gỗ thông'], maple: ['Maple wood', 'Gỗ phong'], juice: ['Juice, any kind', 'Nước ép, loại nào cũng được'],
  wool: ['Wool', 'Cuộn len'], honey: ['Honey', 'Mật ong'], copper: ['Copper ore', 'Quặng đồng'], gold: ['Gold', 'Vàng'],
};
const NEEDS = Object.keys(NEED_NAMES) as TowerNeed[];

export const getGiven = (save: PlayerSave, id: TowerNeed): number => save.tower?.given[id] ?? 0;
/** What the work still lacks, 0 when there is enough. */
export const getMissing = (save: PlayerSave, id: TowerNeed): number => Math.max(0, (getWork(save)?.needs[id] ?? 0) - getGiven(save, id));
export const isStocked = (save: PlayerSave): boolean => Boolean(getWork(save)) && NEEDS.every((id) => getMissing(save, id) === 0);
const isBegun = (save: PlayerSave): boolean => Boolean(getWork(save)) && NEEDS.some((id) => getGiven(save, id) > 0);

export function countOwn(save: PlayerSave, id: TowerNeed): number {
  if (id === 'gold') return save.gold;
  if (id === 'wool') return save.wool ?? 0;
  if (id === 'honey') return save.honey ?? 0;
  if (id === 'copper') return save.ores?.copper ?? 0;
  if (id === 'juice') return JUICE_IDS.reduce((n, j) => n + (save.juice?.[j] ?? 0), 0);
  return save.wood?.[id] ?? 0;
}

/** Hands over up to `most`, never more than is there or needed. */
export function handOver(save: PlayerSave, id: TowerNeed, most: number): PlayerSave {
  const n = Math.min(most, countOwn(save, id), getMissing(save, id));
  if (n < 1 || !save.tower) return save;
  const next: PlayerSave = { ...save, tower: { ...save.tower, given: { ...save.tower.given, [id]: getGiven(save, id) + n } } };
  if (id === 'gold') next.gold -= n;
  else if (id === 'wool') next.wool = save.wool! - n;
  else if (id === 'honey') next.honey = save.honey! - n;
  else if (id === 'copper') next.ores = { ...save.ores!, copper: save.ores!.copper - n };
  else if (id === 'juice') {
    const juice = { ...save.juice };
    let left = n;
    // Whatever there is most of goes first
    while (left > 0) {
      const j = JUICE_IDS.reduce((a, b) => ((juice[b] ?? 0) > (juice[a] ?? 0) ? b : a));
      juice[j] = juice[j]! - 1;
      left -= 1;
    }
    next.juice = juice;
  } else next.wood = { ...readWoods(save.wood), [id]: save.wood![id] - n };
  return next;
}

/** On its site: nothing set down there earlier may be built over. */
export const isOnSite = (x: number, y: number): boolean => Math.abs(x - TOWER.x - 22) < 116 && y > TOWER.y - 60 && y < TOWER.y + 62;

export function beginTower(save: PlayerSave): PlayerSave {
  const next: PlayerSave = { ...save, tower: { stage: 1, given: {} } };
  const cleared = (save.yard ?? []).filter((p) => isOnSite(p.x, p.y));
  if (!cleared.length) return next;
  const yardStock = { fence: 0, bench: 0, lamp: 0, ...save.yardStock };
  for (const p of cleared) yardStock[p.id] += 1;
  return { ...next, yardStock, yard: save.yard!.filter((p) => !cleared.includes(p)) };
}

/** Overnight, when everything is there. Says whether anything was built. */
export function buildOvernight(save: PlayerSave): boolean {
  if (!isStocked(save)) return false;
  save.tower = { stage: getTowerStage(save) + 1, given: {} };
  return true;
}
export const BUILT: Record<number, Text> = {
  2: ['The tower has walls again. Go and see, down by the pier.', 'Tháp Đèn có tường lại rồi. Ra gần cầu tàu coi đi.'],
  3: ['The gallery is up. Only the lantern is missing now.', 'Ban công xong rồi. Giờ chỉ còn thiếu cái đèn.'],
  4: ['The lantern hangs in the tower. Tonight we light it.', 'Đèn treo lên tháp rồi. Tối nay thắp thử.'],
};

/** From dusk until the small hours. */
export const LIGHTING_HOUR = 18;
export const canLight = (save: PlayerSave): boolean => getTowerStage(save) === DARK && getHour(save.timeOfDay) >= LIGHTING_HOUR;
export const THANKS = { gold: 300, dust: 100 };
export const lightTower = (save: PlayerSave): PlayerSave => ({
  ...save, gold: save.gold + THANKS.gold, dust: save.dust + THANKS.dust, cards: [...save.cards, generateCard(undefined, 'epic')], tower: { stage: LIT, given: {}, litOn: save.dayCount },
});

/** What is said on the night. The flame catches after the first line, the sea answers after the third. */
export const NIGHT: Text[] = [
  ['Otto hands you the taper. For once nobody says a word.', 'Otto đưa bạn cây mồi lửa. Cả làng im re.'],
  ['The wick catches, and the light swings out over the water.', 'Tim đèn bén lửa, ánh sáng quét ra tận ngoài biển.'],
  ['Maple: "When I was small, every boat came home by this light."', 'Bà Maple: "Hồi bà còn nhỏ, tàu nào cũng nhìn đèn này mà về."'],
  ['Timo: "Look! Out there!"', 'Timo: "Coi kìa! Ngoài kia kìa!"'],
  ['One small light. Then two. Then a whole string of them.', 'Một đốm sáng. Rồi hai. Rồi cả một chuỗi.'],
  ['Finn: "There is nothing out there on my map."', 'Finn: "Trên bản đồ của tôi, chỗ đó có gì đâu."'],
];
export const ANSWER_LINE = 3;

/** Where everybody stands that night, clear of the palms and with the sea in view. */
export const PLACES: Record<string, [x: number, y: number]> = {
  otto: [68, 548], maple: [100, 562], timo: [-26, 560], bee: [-34, 516], finn: [-62, 494], hana: [134, 556], mina: [88, 592],
  bram: [122, 596], rowan: [156, 588], poppy: [58, 602], iris: [-60, 456], nora: [-28, 446], jun: [4, 430], lila: [-30, 484], wren: [168, 560], sage: [34, 420], kelda: [66, 424],
};
export const TORCH = { x: 8, y: 566 };

/** Hours less waiting for a bite off the pier at night, once the light brings the fish in. */
export const NIGHT_BITE = 0.65;
/** Shells the light helps ashore by morning, from the day after. */
export const getLitShells = (save: PlayerSave): number => (isTowerLit(save) && (save.tower?.litOn ?? 0) < save.dayCount ? 2 : 0);

/** Said now and then by people passing, by stage. */
const TALK: Record<number, Record<string, Text[]>> = {
  1: {
    otto: [['Good stones, those. My grandfather cut them.', 'Đá đó tốt lắm, ông nội tôi đẽo đó.']], finn: [['I row in before dark. No light, no landing.', 'Trời tối là tôi chèo vô liền. Không có đèn, sao cập bến.']],
    timo: [['There are crabs in the tower!', 'Trong tháp có cua đó!']], maple: [['The Lantern Tower. I can still see it lit.', 'Tháp Đèn hả. Nhắm mắt lại bà còn thấy nó sáng.']],
  },
  2: {
    otto: [['Mind the ladder.', 'Coi chừng cái thang.']], jun: [['I came to look, and Otto gave me a hammer.', 'Tôi ra coi thôi, ai dè Otto dúi cho cây búa.']],
    timo: [['I carried ten planks! Well, six.', 'Em khuân mười tấm ván đó! À, sáu.']], hana: [['They come back hungry as wolves.', 'Đi làm về ai cũng đói meo.']], bee: [['Timo is not allowed up the ladder.', 'Timo không được leo thang đâu.']],
  },
  3: {
    otto: [['You can see the falls from up there.', 'Đứng trên đó thấy tới thác luôn.']], jun: [['I was only passing through, you know.', 'Tôi định đi ngang qua đây thôi đó chớ.']],
    maple: [['I will knit the wick myself.', 'Tim đèn để bà bện cho.']], wren: [['Wax for the lantern? The bees will like that.', 'Lấy sáp làm đèn hả? Tụi ong chắc khoái lắm.']], mina: [['Boats mean customers.', 'Có tàu là có khách.']],
  },
  4: {
    otto: [['Tonight, then. You light it.', 'Tối nay nha. Bạn thắp.']], maple: [['I have my good shawl ready.', 'Bà soạn sẵn cái khăn đẹp rồi.']], timo: [['Is it dark yet? Is it dark now?', 'Tối chưa? Giờ tối chưa?']],
    bee: [['I get to stay up late!', 'Tối nay em được thức khuya!']], finn: [['I left the boat out, just to see it from there.', 'Tối nay tôi để thuyền ngoài kia, coi có thấy đường về không.']], poppy: [['I hung flowers on the door.', 'Mình treo hoa lên cửa tháp rồi.']],
  },
  5: {
    otto: [['Still burning. I go up and look every night.', 'Vẫn cháy ngon. Đêm nào tôi cũng leo lên coi.']], finn: [['The fish come to the light. Try the pier after dark.', 'Cá thấy đèn là bu vô. Tối ra cầu tàu câu thử đi.']],
    maple: [['Somebody out there lit theirs for us.', 'Ngoài đó cũng có người thắp đèn cho mình đó.']], timo: [['I counted them. Nine lights!', 'Em đếm rồi, chín cái đèn!']], jun: [['Those lights. I may need a boat.', 'Mấy đốm sáng đó... chắc tôi phải kiếm chiếc thuyền.']],
    mina: [['Who lives out there, and what do they buy?', 'Ai ở ngoài đó vậy ta, họ cần mua gì không?']], nora: [['I watch the gate. Now I watch the sea too.', 'Canh cổng chưa đủ, giờ tôi canh luôn mặt biển.']],
  },
};
export const getTowerTalk = (save: PlayerSave, npcId: string): Text[] => TALK[getTowerStage(save)]?.[npcId] ?? [];

/** What to do about it, for the list on the left of the screen. */
export function getTowerLine(save: PlayerSave, vi: boolean): string | null {
  const stage = getTowerStage(save);
  if (stage === DARK) return canLight(save) ? (vi ? 'Ra Tháp Đèn thắp lửa' : 'Light the Lantern Tower') : vi ? 'Tối nay thắp Tháp Đèn' : 'Light the tower tonight';
  if (stage < 1 || stage > DARK) return null;
  if (isStocked(save)) return vi ? 'Tháp Đèn: sáng mai xây xong' : 'Lantern Tower: ready by morning';
  const needs = Object.keys(getWork(save)!.needs) as TowerNeed[];
  const done = needs.filter((id) => getMissing(save, id) === 0).length;
  return vi ? `Góp đồ cho Tháp Đèn ${done}/${needs.length}` : `Bring things to the tower ${done}/${needs.length}`;
}

/** Who helps, the corners on the way there from where their day begins, and what they do. */
export const CREW: Record<string, { way: Array<[x: number, y: number]>; does: 'hammer' | 'carry'; left?: boolean }> = {
  otto: { way: [[222, 1474], [330, 1494], [330, 1130], [372, 1092], [372, 520], [330, 492], [160, 498], [104, 566], [-14, 566], [-24, 534]], does: 'hammer' },
  jun: { way: [[372, 860], [372, 520], [330, 492], [160, 498], [84, 536]], does: 'hammer', left: true },
  timo: { way: [[250, 1130], [330, 1110], [372, 1092], [372, 520], [330, 492], [160, 498], [PILE.x - 12, PILE.y + 4]], does: 'carry' },
};
/** They set out in the morning; the day everything is there they stay longer. */
export function isWorkTime(save: PlayerSave): boolean {
  const hour = getHour(save.timeOfDay);
  return isBegun(save) && save.weather !== 'rain' && hour >= 8 && hour < (isStocked(save) ? 17 : 13);
}

const RAISE = 0.42;
const HOLD = 0.52;
export const STRIKE = 0.62;
const BLOW = 1.05;
const BLOWS = 4;
/** After a few blows, a step back to look at it. */
const LOOK = 1.6;
const ROUND = BLOW * BLOWS + LOOK;
const smooth = (v: number) => {
  const f = Math.max(0, Math.min(1, v));
  return f * f * (3 - 2 * f);
};
const LATE: Record<string, number> = { otto: 0, jun: 0.57 };
/** How the hammer is held: lifted, held, brought down, resting on the peg. */
export function getHammer(npcId: string, elapsed: number): { angle: number; lean: number } {
  const t = (elapsed + (LATE[npcId] ?? 0)) % ROUND;
  if (t >= BLOW * BLOWS) return { angle: 0.95 + 0.6 * smooth((t - BLOW * BLOWS) / 0.3) * (1 - smooth((t - ROUND + 0.3) / 0.3)), lean: -0.04 };
  const p = t % BLOW;
  if (p < RAISE) return { angle: 0.95 - 1.75 * smooth(p / RAISE), lean: -0.1 * smooth(p / RAISE) };
  if (p < HOLD) return { angle: -0.8, lean: -0.1 };
  if (p < STRIKE) {
    const f = ((p - HOLD) / (STRIKE - HOLD)) ** 2;
    return { angle: -0.8 + 1.9 * f, lean: -0.1 + 0.24 * f };
  }
  const back = smooth((p - STRIKE) / 0.3);
  return { angle: 1.1 - 0.15 * back, lean: 0.14 * (1 - back) };
}
/** Whether the hammer came down between two frames. */
export function isBlow(npcId: string, before: number, after: number): boolean {
  const at = (v: number) => {
    const t = v + (LATE[npcId] ?? 0);
    const round = Math.floor(t / ROUND);
    const p = t - round * ROUND;
    return round * BLOWS + Math.min(BLOWS, Math.floor((p + BLOW - STRIKE) / BLOW));
  };
  return at(after) > at(before);
}

/** Boards from the pile to the wall and back empty-handed. 0..1 along the way, and the pause at each end. */
const HAUL = 9;
export function getHaul(elapsed: number): { x: number; y: number; carries: boolean; walking: boolean; left: boolean; stoop: number } {
  const t = elapsed % HAUL;
  const [from, to] = [PILE.x - 14, TOWER.x + 42];
  const there = t < 4.5;
  const p = there ? t : t - 4.5;
  // Bends down for 0.9 s, then walks
  const f = Math.max(0, Math.min(1, (p - 0.9) / 3.2));
  const x = there ? from + (to - from) * f : to + (from - to) * f;
  return { x, y: PILE.y + 4 - (there ? f : 1 - f) * 8, carries: there ? p > 0.45 : p < 0.45, walking: f > 0 && f < 1, left: there, stoop: p < 0.9 ? Math.sin((p / 0.9) * Math.PI) : 0 };
}

export function readTower(raw: unknown): TowerState | undefined {
  const from = raw as Partial<TowerState> | null | undefined;
  const stage = Math.floor(Number(from?.stage));
  if (!from || !(stage >= 1)) return undefined;
  const at = Math.min(LIT, stage);
  const needs: TowerWork['needs'] = WORKS[at - 1]?.needs ?? {};
  const said = (from.given && typeof from.given === 'object' ? from.given : {}) as Record<string, unknown>;
  const given = Object.fromEntries((Object.keys(needs) as TowerNeed[]).map((id) => [id, Math.max(0, Math.min(needs[id]!, Math.floor(Number(said[id]) || 0)))]));
  return { stage: at, given, ...(at === LIT ? { litOn: Number.isFinite(from.litOn) ? from.litOn : 0 } : {}) };
}
