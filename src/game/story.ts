import { BOSSES, BossId } from './bestiary';
import { generateCard } from './data';
import { SUMMIT } from './mountain';
import { CAMPS } from './north';
import { PlayerSave, StoryState } from './types';

/** The fire in the middle of the Lake Hamlet that must not go out. */
export const HEARTH = { x: 436, y: 1216 };

type Text = [en: string, vi: string];
interface Say { says: Text; action: Text }
type Step = { chapter: number; line: Text } & (
  | ({ kind: 'talk'; who: string } & Say)
  | ({ kind: 'hearth'; hint: Text } & Say)
  | { kind: 'boss'; boss: BossId; got: Text }
  | { kind: 'embers'; need: number }
  | { kind: 'ice_fish'; need: number }
  | { kind: 'camp'; camp: string }
);

export const CHAPTERS: Array<{ name: Text; told: Text }> = [
  { name: ['The fire is sinking', 'Bếp lửa sắp tàn'], told: ['You brought the Forest Stone back from the Elder Moss Golem.', 'Bạn lấy Đá Rừng từ Golem Rêu Cổ về cho bếp.'] },
  { name: ['Coals from Ember Cavern', 'Than trong Hang Lửa'], told: ['Bram made you gloves, and you took the Ember Stone out of the cavern.', 'Bram may cho đôi găng, bạn mang được Đá Lửa ra khỏi hang.'] },
  { name: ['Ice that keeps warm', 'Viên đá băng biết giữ lửa'], told: ['Iris read the way in the scales of a fish. The Glacier Warden was asleep on the third stone.', 'Iris nhìn vảy cá mà đọc ra đường. Kẻ Canh Băng ngủ ngay trên viên đá thứ ba.'] },
  { name: ['The wind on the summit', 'Ngọn gió trên đỉnh'], told: ['You set the wind free, and the whole village came out to see the fire rise.', 'Bạn thả gió về, cả làng ra xem lửa bùng lên.'] },
];

const toHearth: Text = ['Take it to the hearth in the Lake Hamlet', 'Mang về bếp lửa ở Xóm Hồ'];

export const STORY: Step[] = [
  {
    chapter: 0, kind: 'talk', who: 'maple', line: ['Maple has something to ask you', 'Bà Maple có chuyện muốn nhờ'],
    says: ['You see the hearth out in the square? Sixty years and it has not gone out. But since last week it sinks, however much wood I give it. Go and look, will you? My eyes are not what they were.', 'Cháu thấy bếp lửa ngoài quảng trường không? Sáu mươi năm chưa tắt lần nào. Vậy mà từ tuần trước, bà thêm bao nhiêu củi nó cũng cứ lịm đi. Mắt bà kém rồi, cháu ra coi giúp bà.'],
    action: ['I will have a look', 'Để cháu ra coi'],
  },
  {
    chapter: 0, kind: 'hearth', line: ['Look at the hearth in the square', 'Ra coi bếp lửa giữa quảng trường'], hint: ['Look at the hearth', 'Xem bếp lửa'],
    says: ['The coals still glow, but the flames are no higher than your hand. The fresh wood on top is cold. Down among the ashes there are three hollows in the stone, all empty. A great bird is carved on the slab behind.', 'Than còn đỏ mà lửa chỉ cao bằng bàn tay. Củi mới xếp ở trên nguội ngắt. Bới lớp tro ra thì thấy đáy bếp có ba cái hốc, cái nào cũng trống. Tấm đá phía sau khắc hình một con chim lớn.'],
    action: ['Ask Maple about the hollows', 'Về hỏi bà Maple'],
  },
  {
    chapter: 0, kind: 'talk', who: 'maple', line: ['Tell Maple about the three hollows', 'Kể cho bà Maple về ba cái hốc'],
    says: ['So they are gone. There were three stones in there that hold the heat. One came from the forest, one from the fire cave, one from the ice. The old golem in the Hunting Woods carries a forest stone in its chest. Do not go before you are ready. Finn at the lake will teach you to swim meanwhile, it makes strong lungs.', 'Vậy là mòn hết rồi. Trong đó vốn có ba viên đá giữ lửa: một viên của rừng, một viên của hang lửa, một viên của băng. Con golem già trong Rừng Săn có một viên trong ngực đó. Thấy sức mình chưa đủ thì khoan đi nghe cháu. Ghé Finn ở bờ hồ học bơi trước đã, bơi giỏi thì dai sức.'],
    action: ['I will get it', 'Cháu đi lấy'],
  },
  { chapter: 0, kind: 'boss', boss: 'forest', line: ['Beat the Elder Moss Golem in the Hunting Woods', 'Hạ Golem Rêu Cổ trong Rừng Săn'], got: ['You have the Forest Stone', 'Lấy được Đá Rừng rồi'] },
  {
    chapter: 0, kind: 'hearth', line: toHearth, hint: ['Set the Forest Stone', 'Đặt Đá Rừng vào bếp'],
    says: ['The stone fits the first hollow. It smokes green for a moment, then the wood catches and the fire comes up to your knee.', 'Viên đá vừa khít cái hốc thứ nhất. Khói xanh bốc lên một lúc, rồi củi bén, lửa cao tới đầu gối.'],
    action: ['Set the stone', 'Đặt đá vào'],
  },
  {
    chapter: 1, kind: 'talk', who: 'bram', line: ['Ask Bram about Ember Cavern', 'Hỏi Bram về Hang Lửa'],
    says: ['Ember Cavern? It will melt the soles off your boots, never mind your hands. The things in there carry live coals. Bring me five and I will cure a pair of gloves over them that can hold a hot stone.', 'Hang Lửa hả? Đế giày còn chảy, nói gì tay không. Quái trong đó con nào cũng ngậm than hồng. Đem về cho tôi năm cục, tôi hơ da may cho bạn đôi găng, cầm được đá nóng.'],
    action: ['Five coals, then', 'Để tôi đi lấy'],
  },
  { chapter: 1, kind: 'embers', need: 5, line: ['Take live coals from monsters in Ember Cavern', 'Hạ quái trong Hang Lửa lấy than hồng'] },
  {
    chapter: 1, kind: 'talk', who: 'bram', line: ['Take the coals to Bram', 'Mang than hồng về cho Bram'],
    says: ['Here, still warm. The big one sits at the far end. When it swings, the ground splits in front of it. So do not stand in front of it.', 'Găng đây, còn nóng hổi. Con lớn nằm ở cuối hang. Nó vung tay là đất nứt ra trước mặt nó, nên đừng có đứng trước mặt nó.'],
    action: ['Take the gloves', 'Nhận găng'],
  },
  { chapter: 1, kind: 'boss', boss: 'cavern', line: ['Beat the Emberclaw Behemoth in Ember Cavern', 'Hạ Quái Thú Vuốt Lửa trong Hang Lửa'], got: ['You have the Ember Stone', 'Lấy được Đá Lửa rồi'] },
  {
    chapter: 1, kind: 'hearth', line: toHearth, hint: ['Set the Ember Stone', 'Đặt Đá Lửa vào bếp'],
    says: ['The second hollow takes the stone with a hiss. The fire jumps to your waist, and somebody opens a window to look.', 'Đặt vào hốc thứ hai, nghe xèo một tiếng. Lửa bật lên ngang hông, có người mở cửa sổ ra nhìn.'],
    action: ['Set the stone', 'Đặt đá vào'],
  },
  {
    chapter: 2, kind: 'talk', who: 'iris', line: ['Ask Iris about a stone in the ice', 'Hỏi Iris về viên đá trong băng'],
    says: ['A stone of ice that keeps a fire. Yes, I know how it sounds. Catch me one fish from the spring in the Frost Cavern. What lives beside that stone has it written on its scales.', 'Đá băng mà giữ được lửa, mình biết nghe kỳ lắm. Bạn câu giúp mình một con cá ở suối trong Hang Băng đi. Con gì sống gần viên đá đó thì trên vảy có dấu hết.'],
    action: ['One fish from the ice', 'Để mình đi câu'],
  },
  { chapter: 2, kind: 'ice_fish', need: 1, line: ['Catch a fish in the spring in the Frost Cavern', 'Câu một con cá ở suối trong Hang Băng'] },
  {
    chapter: 2, kind: 'talk', who: 'iris', line: ['Show the fish to Iris', 'Đưa cá cho Iris xem'],
    says: ['Cold at the edge and warm in the middle, feel that? So it is true. The Glacier Warden sleeps on your stone. Keep moving once it wakes. It aims for people who stand still. And take the fish back, I only wanted to read it.', 'Rìa vảy lạnh mà ở giữa lại ấm, sờ thử coi. Vậy là đúng rồi, Kẻ Canh Băng ngủ trên viên đá đó. Nó thức rồi thì chạy liên tục nha, nó toàn nhắm người đứng yên. Cá trả bạn nè, mình chỉ đọc thôi.'],
    action: ['Go and wake it', 'Đi đánh thức nó'],
  },
  { chapter: 2, kind: 'boss', boss: 'frost', line: ['Beat the Glacier Warden in the Frost Cavern', 'Hạ Kẻ Canh Băng trong Hang Băng'], got: ['You have the Ice Stone', 'Lấy được Đá Băng rồi'] },
  {
    chapter: 2, kind: 'hearth', line: toHearth, hint: ['Set the Ice Stone', 'Đặt Đá Băng vào bếp'],
    says: ['All three are in. The fire stands as high as your chest. Yet it leans and gutters, as if it could not get its breath.', 'Đủ ba viên. Lửa cao tới ngực. Mà nó cứ ngả nghiêng, chập chờn, như người bị hụt hơi.'],
    action: ['Set the stone', 'Đặt đá vào'],
  },
  {
    chapter: 3, kind: 'talk', who: 'maple', line: ['Ask Maple why the fire gutters', 'Hỏi bà Maple sao lửa cứ chập chờn'],
    says: ['The day it was lit, the wind blew down off the mountain for three days. I was seven. It has not come down for a long while now. The bird on the slab is real, you know. It sits on the summit and keeps the wind for itself. It is far: up the river, past the falls, and then you climb.', 'Hôm nhóm cái bếp này, gió trên núi thổi xuống suốt ba ngày. Hồi đó bà bảy tuổi. Lâu lắm rồi gió đó không về nữa. Con chim khắc trên tấm đá là có thật đó cháu. Nó nằm trên đỉnh, giữ hết gió cho mình nó. Đường xa lắm: đi ngược sông, qua khỏi thác rồi còn phải leo.'],
    action: ['I will go up there', 'Cháu sẽ lên đó'],
  },
  { chapter: 3, kind: 'camp', camp: 'foot', line: ['Go north past Silver Falls and light the camp at the foot of the mountain', 'Lên phía bắc, qua Thác Bạc, nhóm lửa trại dưới chân núi'] },
  { chapter: 3, kind: 'boss', boss: 'summit', line: ['Beat the Storm Hawk on the summit', 'Hạ Chim Ưng Bão trên đỉnh núi'], got: ['The wind is free. It is blowing down to the village.', 'Gió được thả ra rồi, đang thổi về phía làng'] },
  {
    chapter: 3, kind: 'talk', who: 'maple', line: ['Go home to Maple', 'Về gặp bà Maple'],
    says: ['Do you hear it in the cherry tree? That is the wind I remember. Everybody is coming to the square tonight. You carried the stones, you wake the fire.', 'Cháu nghe tiếng cây anh đào không? Đúng là gió hồi đó. Tối nay cả làng ra quảng trường. Đá là cháu mang về, vậy lửa cũng để cháu thổi.'],
    action: ['See you at the hearth', 'Hẹn bà ở bếp lửa'],
  },
  {
    chapter: 3, kind: 'hearth', line: ['The village is waiting at the hearth', 'Cả làng đang đợi ở bếp lửa'], hint: ['Wake the fire', 'Thổi bùng bếp lửa'],
    says: ['They have all come out, even Timo and Bee, who should be in bed. The wind stands behind you.', 'Mọi người ra đủ cả, có Timo với Bee giờ này đáng lẽ ngủ rồi. Gió đang thổi sau lưng bạn.'],
    action: ['Wake the fire', 'Thổi bùng bếp lửa'],
  },
];

/** What is said while the whole village stands round the fire. */
export const FEAST: Text[] = [
  ['The wind goes in under the wood. For a moment it is quite dark.', 'Gió lùa vào dưới đống củi. Tối om một lúc.'],
  ['Then the fire comes up, higher than the roofs.', 'Rồi lửa bùng lên, cao hơn cả mái nhà.'],
  ['Maple: "There it is. Just as it was."', 'Bà Maple: "Đó, đúng y như hồi xưa."'],
  ['Nobody goes home until late.', 'Khuya lắm mọi người mới chịu về.'],
  ['The story ends here. The village goes on, and so can you.', 'Chuyện chính tới đây là hết. Làng vẫn còn đó, bạn cứ ở lại chơi tiếp nhé.'],
];
export const FEAST_LINE = 4.6;

const DEFEATS = { forest: 'bossDefeats', cavern: 'cavernBossDefeats', frost: 'frostBossDefeats', summit: 'hawkDefeats' } as const;

export const getStory = (save: PlayerSave): StoryState => save.story ?? { step: 0, count: 0 };
export const getStoryStep = (save: PlayerSave): Step | null => STORY[getStory(save).step] ?? null;
export const isStoryDone = (save: PlayerSave): boolean => getStory(save).step >= STORY.length;
/** Stones in the hearth so far, 4 once the wind is back. */
export const getHearthLevel = (save: PlayerSave): number =>
  isStoryDone(save) ? 4 : STORY.slice(0, getStory(save).step).filter((s, i) => s.kind === 'hearth' && i > 1).length;

const REWARDS: Array<{ gold: number; dust: number; card: 'epic' | 'legend' }> = [
  { gold: 200, dust: 50, card: 'epic' }, { gold: 350, dust: 80, card: 'epic' }, { gold: 500, dust: 120, card: 'epic' }, { gold: 1000, dust: 250, card: 'legend' },
];
export const getReward = (chapter: number) => REWARDS[chapter];

/** Moves on, paying at the end of a chapter and passing over what was done before anybody asked for it. */
export function advanceStory(save: PlayerSave): { save: PlayerSave; ended: number | null; skipped: Text | null } {
  const now = getStoryStep(save);
  if (!now) return { save, ended: null, skipped: null };
  let step = getStory(save).step + 1;
  let next = save;
  const ended = STORY[step]?.chapter !== now.chapter ? now.chapter : null;
  if (ended !== null) {
    const { gold, dust, card } = REWARDS[ended];
    next = { ...next, gold: next.gold + gold, dust: next.dust + dust, cards: [...next.cards, generateCard(undefined, card)] };
  }
  let skipped: Text | null = null;
  for (let s = STORY[step]; s; s = STORY[step]) {
    if (s.kind === 'boss' && (next[DEFEATS[s.boss as keyof typeof DEFEATS]] ?? 0) > 0) skipped = s.got;
    else if (!(s.kind === 'camp' && next.camps?.includes(s.camp))) break;
    step += 1;
  }
  return { save: { ...next, story: { step, count: 0 } }, ended, skipped };
}

export const getStoryLine = (save: PlayerSave, vi: boolean): string | null => {
  const s = getStoryStep(save);
  if (!s) return null;
  const n = 'need' in s && s.need > 1 ? ` ${getStory(save).count}/${s.need}` : '';
  return s.line[vi ? 1 : 0] + n;
};

/** Where to go next; a person is looked up by whoever knows where they stand. */
export function getStoryPlace(save: PlayerSave): { x: number; y: number } | { who: string } | null {
  const s = getStoryStep(save);
  if (!s) return null;
  if (s.kind === 'talk') return { who: s.who };
  if (s.kind === 'hearth') return HEARTH;
  if (s.kind === 'boss') return s.boss === 'summit' ? SUMMIT : { x: BOSSES[s.boss].x, y: BOSSES[s.boss].y };
  if (s.kind === 'embers') return { x: 1720, y: 420 };
  if (s.kind === 'ice_fish') return { x: 1320, y: 1070 };
  return CAMPS.find((c) => c.id === s.camp) ?? null;
}

export function readStory(raw: unknown): StoryState {
  const from = (raw ?? {}) as Partial<StoryState>;
  const whole = (v: unknown, most: number) => Math.max(0, Math.min(most, Math.floor(Number(v) || 0)));
  return { step: whole(from.step, STORY.length), count: whole(from.count, 99) };
}
