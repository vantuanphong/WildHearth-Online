import { FISH_META, generateCard, getUnlockedSlots } from './data';
import { listFishOf } from './fish';
import { CLOUD_GATES, getFlying } from './flight';
import { CHALK, getBell } from './bell';
import { getBreath } from './breath';
import { getTutorialStep } from './tutorial';
import { ISLAND } from './north';
import { FishId, LanguageCode, PlayerSave, WaterSkill } from './types';
import { LAKE } from './village';

/** Skills nobody sells. A teacher sets four tasks; after the last one the skill is there for good and grows with use. */
export const WATER_SKILLS: WaterSkill[] = ['swim', 'surf', 'fly', 'bell', 'breath'];
/** Step 0 is before the first word, 1 to 4 are the tasks, 5 is after the test. */
export const LEARNED = 5;
export const MAX_WATER_LEVEL = 10;
/** How far the hero wades before it gets too deep. */
export const WADE = 14;

export const getLessonStep = (save: PlayerSave, skill: WaterSkill): number => save.lessons?.[skill] ?? 0;
export const knows = (save: PlayerSave, skill: WaterSkill): boolean => getLessonStep(save, skill) >= LEARNED;

/** Seconds on the water behind each level. */
const practiceFor = (level: number) => 12.5 * (level - 1) * level;

export function getWaterLevel(save: PlayerSave, skill: WaterSkill): number {
  if (!knows(save, skill)) return 0;
  let level = 1;
  while (level < MAX_WATER_LEVEL && (save.practice?.[skill] ?? 0) >= practiceFor(level + 1)) level += 1;
  return level;
}

/** 0..1 on the way to the next level. */
export function getPracticePart(save: PlayerSave, skill: WaterSkill): number {
  const level = getWaterLevel(save, skill);
  if (!level || level >= MAX_WATER_LEVEL) return level ? 1 : 0;
  const from = practiceFor(level);
  return ((save.practice?.[skill] ?? 0) - from) / (practiceFor(level + 1) - from);
}

/** What a level of swimming is worth. Level 0 is a pupil. */
export const getSwimming = (level: number) => ({
  speed: 100 + level * 9,
  drain: level ? 7.4 - level * 0.42 : 12,
  dive: 0.16 + level * 0.022,
  drifts: level < 5,
});

/** What a level of running on water is worth. */
export const getSurfing = (level: number) => ({ drain: level >= MAX_WATER_LEVEL ? 0 : level ? 15 - level * 1.25 : 12, rides: level >= MAX_WATER_LEVEL });

export const SKILL_NAMES: Record<WaterSkill, [string, string]> = { swim: ['Swimming', 'Bơi Lội'], surf: ['Wave Running', 'Lướt Sóng'], fly: ['Sword Flight', 'Ngự Kiếm Phi Hành'], bell: ['Falling Bell', 'Chuông Rơi'], breath: ['Still Breath', 'Tĩnh Tức'] };

export const WHERE_TAUGHT: Record<WaterSkill, [string, string]> = {
  swim: ['Finn at the lake teaches this. It cannot be bought.', 'Finn ở Xóm Hồ dạy. Không mua được.'],
  surf: ['Someone behind Silver Falls teaches this. It cannot be bought.', 'Người sống sau Thác Bạc dạy. Không mua được.'],
  fly: ['An old man on the summit teaches this. It cannot be bought.', 'Ông lão sống trên đỉnh núi dạy. Không mua được.'],
  bell: ['Nora at the gate teaches this from level 3. It cannot be bought.', 'Nora gác cổng Xóm Hồ dạy, từ cấp 3. Không mua được.'],
  breath: ['Maple by the lake teaches this from level 2. It cannot be bought.', 'Bà Maple ở Xóm Hồ dạy, từ cấp 2. Không mua được.'],
};

export function getSkillEffect(skill: WaterSkill, level: number): [string, string] {
  if (skill === 'swim') {
    const { speed, drain } = getSwimming(level);
    const pace = Math.round((speed / getSwimming(1).speed - 1) * 100);
    const [en, vi] = [`Swim across deep water, ${drain.toFixed(1)} stamina a second.`, `Bơi được chỗ nước sâu, mỗi giây tốn ${drain.toFixed(1)} thể lực.`];
    return [`${en}${pace ? ` ${pace}% faster.` : ''}${level >= 5 ? ' The current no longer carries you.' : ''}`, `${vi}${pace ? ` Nhanh hơn ${pace}%.` : ''}${level >= 5 ? ' Nước không đẩy trôi nữa.' : ''}`];
  }
  if (skill === 'fly') {
    const { speed, drain } = getFlying(level);
    const pace = Math.round((speed / getFlying(1).speed - 1) * 100);
    return [`Fly over trees, water and cliffs, ${drain.toFixed(1)} stamina a second.${pace ? ` ${pace}% faster.` : ''} Your hands are busy up there: no fighting.`, `Bay qua cây, qua nước, qua vách đá, mỗi giây tốn ${drain.toFixed(1)} thể lực.${pace ? ` Nhanh hơn ${pace}%.` : ''} Đang bay thì không đánh được.`];
  }
  if (skill === 'bell') {
    const { reach, stun } = getBell(level);
    return [
      `Drop out of a jump or a flight and strike the ground. Monsters within ${reach} steps are hurt and stunned for ${stun.toFixed(1)} seconds. Breaks cracked ground.`,
      `Đang nhảy hay đang bay thì lao xuống dậm đất. Quái trong vòng ${reach} bước bị đau và choáng ${stun.toFixed(1)} giây. Dậm vỡ được đất nứt.`,
    ];
  }
  if (skill === 'breath') {
    const { regen, spare } = getBreath(level);
    return [
      `Sit down: stamina comes back faster by ${regen} a second, then up to ${spare} spare breath gathers. Calm animals come closer and can be tied up unhurt. Those already after you still come.`,
      `Ngồi xuống thở: thể lực hồi nhanh thêm ${regen} mỗi giây, rồi tích tối đa ${spare} hơi dự trữ. Thú đang yên sẽ lại gần, trói được mà không cần đánh. Con nào đang đuổi bạn thì vẫn đuổi.`,
    ];
  }
  const { drain, rides } = getSurfing(level);
  return rides
    ? ['Run on water for as long as you like, on a pet too.', 'Chạy trên mặt nước bao lâu cũng được, cưỡi pet cũng qua được.']
    : [`Run and fight on water, ${drain.toFixed(1)} stamina a second.`, `Chạy và đánh được trên mặt nước, mỗi giây tốn ${drain.toFixed(1)} thể lực.`];
}

export const BUOYS = [{ x: LAKE.x - 88, y: LAKE.y + 6 }, { x: LAKE.x + 4, y: LAKE.y + 52 }, { x: LAKE.x + 86, y: LAKE.y - 2 }];
export const BAIT_BOX = { x: ISLAND.x + 32, y: ISLAND.y + 12 };

const FISH_ASKED = 2;
/** Lake fish in the bag, the cheap ones first. Finn would never take a king. */
const listLakeFish = (save: PlayerSave): FishId[] =>
  listFishOf('lake').filter((id) => !FISH_META[id].king && (save.fishCaught[id] ?? 0) > 0).sort((a, b) => FISH_META[a].sellPrice - FISH_META[b].sellPrice);
const countLakeFish = (save: PlayerSave): number => Math.min(FISH_ASKED, listLakeFish(save).reduce((n, id) => n + save.fishCaught[id], 0));

/** Who teaches what. */
export const TEACHERS: Record<string, WaterSkill> = { finn: 'swim', kelda: 'surf', sage: 'fly', nora: 'bell', maple: 'breath' };
/** These two have other work: they only bring it up when the hero is ready for it, or has done what they asked. */
const FROM_LEVEL: Partial<Record<WaterSkill, number>> = { bell: 3, breath: 2 };
export const hasOtherWork = (skill: WaterSkill): boolean => FROM_LEVEL[skill] !== undefined;
/** From here on the move can be tried out, though it is not learned yet. */
export const PUPIL = 2;
export const KICKS = 3;

/** For the blade the old master works on. */
export const BLADE_ORES = { iron: 4, crystal: 2 };
const hasBladeOres = (save: PlayerSave): boolean => (save.ores?.iron ?? 0) >= BLADE_ORES.iron && (save.ores?.crystal ?? 0) >= BLADE_ORES.crystal;

/** Whether the teacher is waiting to hear from the hero. */
export function isLessonDue(save: PlayerSave, npcId: string): boolean {
  const skill = TEACHERS[npcId];
  if (!skill) return false;
  const step = getLessonStep(save, skill);
  const from = FROM_LEVEL[skill];
  if (from !== undefined) return step === 4 || (step === 0 && save.level >= from && !getTutorialStep(save.tutorial));
  if (skill === 'surf') return step < 2;
  if (skill === 'fly') return step === 0 || (step === 1 && hasBladeOres(save)) || step === 4;
  return step === 0 || (step === 1 && countLakeFish(save) >= FISH_ASKED) || (step === 4 && Boolean(save.baitBox));
}

export interface LessonTalk {
  says: [string, string];
  /** What the button does, when there is something to do. */
  action?: [string, string];
  ready?: boolean;
  fish?: { have: number; need: number };
  /** Asks for the ore of the flying blade. */
  ores?: boolean;
}

export function getTalk(save: PlayerSave, skill: WaterSkill): LessonTalk {
  const step = getLessonStep(save, skill);
  if (skill === 'swim') {
    if (step === 0) return { says: ['That lake is deeper than it looks. I can teach you to swim, but first I want to see you sit still. Catch me two lake fish.', 'Hồ này sâu hơn bạn tưởng đó. Tôi dạy bơi cho, nhưng phải xem bạn có ngồi yên được không đã. Câu cho tôi hai con cá hồ.'], action: ['Learn to swim', 'Xin học bơi'], ready: true };
    if (step === 1) return { says: ['Two lake fish, any kind. The dock right there will do.', 'Hai con cá hồ, loại nào cũng được. Câu ngay cầu này cũng có.'], action: ['Hand over the fish', 'Đưa cá'], ready: countLakeFish(save) >= FISH_ASKED, fish: { have: countLakeFish(save), need: FISH_ASKED } };
    if (step === 2) return { says: ['Breath comes before strokes. Wade in at the edge of the lake and hold it. Breathe out when the ring closes, not before.', 'Biết nín thở rồi mới bơi được. Lội xuống mép hồ mà tập. Vòng khép lại thì mới thở ra, đừng vội.'] };
    if (step === 3) return { says: ['Three floats out there. Swim past all of them in one go. If you go under, I pull you out and you start again.', 'Ngoài hồ có ba cái phao. Bơi qua hết trong một lượt, đừng lên bờ. Đuối thì tôi kéo vào, làm lại.'] };
    if (step === 4 && save.baitBox) return { says: ['That is my box! And you are dripping wet, so you did swim.', 'Đúng hộp mồi của tôi rồi! Người ướt nhẹp thế kia là bơi thật.'], action: ['Give back the box', 'Trả hộp mồi'], ready: true };
    if (step === 4) return { says: ['Last one. I lost my bait box on the island in the river, a good way north, past the wooden bridge. Swim out and get it.', 'Bài cuối. Tôi bỏ quên hộp mồi ở cái đảo giữa sông, lên phía bắc, qua khỏi cầu gỗ. Bơi ra lấy về đây.'] };
    return { says: ['Nothing left to teach you in the water. On it, though... Someone lives behind the falls who never gets their feet wet.', 'Dưới nước thì tôi hết bài dạy rồi. Còn trên mặt nước thì... sau Thác Bạc có một người chạy trên sông mà không ướt chân.'] };
  }
  if (skill === 'fly') {
    if (step === 0 && save.openings?.includes('feather')) return { says: ['So that is where my feather went! And you followed it all the way up on foot. Sit, sit. The next blade is not finished. Bring me ore and it is half yours.', 'Thì ra cái lông của tôi rơi trúng bạn! Rồi bạn lần theo nó, leo bộ lên tận đây à? Ngồi xuống đã. Tôi đang rèn dở một thanh nữa. Mang quặng lên đây, tôi chia cho một nửa.'], action: ['Learn to fly', 'Xin học bay'], ready: true };
    if (step === 0) return { says: ['You walked all the way up? With your feet? Sit, sit. I have a better way, but the blade is not finished. Bring me ore and it is half yours.', 'Leo bộ lên tận đây à? Bằng chân á? Ngồi xuống đã. Tôi có cách khỏe hơn, mà thanh kiếm rèn chưa xong. Mang quặng lên đây, tôi chia cho một nửa.'], action: ['Learn to fly', 'Xin học bay'], ready: true };
    if (step === 1) return { says: [`${BLADE_ORES.iron} iron and ${BLADE_ORES.crystal} crystal. The caves and this mountain have both.`, `${BLADE_ORES.iron} quặng sắt với ${BLADE_ORES.crystal} pha lê. Trong hang với trên núi này đều có.`], action: ['Hand over the ore', 'Đưa quặng'], ready: hasBladeOres(save), ores: true };
    if (step === 2) return { says: ['There it is. First you stand on it, one hand above the snow. Lean against the sway. If you fall, you fall in snow.', 'Xong rồi đó. Trước hết đứng lên đã, cách mặt tuyết một gang thôi. Kiếm chao bên nào thì nghiêng ngược lại. Có té cũng té trên tuyết.'] };
    if (step === 3) return { says: ['Now up. Six rings of cloud around the summit, in order, without touching the ground.', 'Giờ thì lên. Quanh đỉnh núi có sáu vòng mây, bay qua hết theo thứ tự, không được chạm đất.'] };
    if (step === 4) return { says: ['Ha! You flew like a goose, but you flew. The blade comes when you call it now.', 'Ha! Bay như con ngỗng, nhưng mà bay được. Từ giờ gọi là kiếm tới.'], action: ['Take the card', 'Nhận thẻ'], ready: true };
    return { says: ['Go and look at the world from above. Come back for tea.', 'Đi ngắm thế gian từ trên cao đi. Rảnh thì về uống trà.'] };
  }
  if (skill === 'bell') {
    if (step === 0) return { says: ['I guard this gate alone, so I hit the ground, not one monster at a time. They all sit down. Want to learn?', 'Tôi gác cổng có một mình, nên tôi không đánh từng con. Tôi dậm một phát cho tụi nó ngồi hết. Muốn học không?'], action: ['Learn', 'Học chứ'], ready: true };
    if (step === 1) return { says: ['You need height first. Jump, then kick off the air. Three times.', 'Phải có độ cao đã. Nhảy lên rồi đạp thêm một nhịp trên không. Ba lần cho tôi xem.'] };
    if (step === 2) return { says: ['I drew three chalk rings on the lane, either side of the gate. Jump over each and drop.', 'Tôi vẽ ba vòng phấn trên đường đất, hai bên cổng. Nhảy lên ngay trên vòng rồi lao xuống.'] };
    if (step === 3) return { says: ['Now something real. Out in the woods the ground is cracked in places. Break one open.', 'Giờ thử thiệt. Ngoài rừng có chỗ đất nứt. Dậm vỡ một chỗ đi.'] };
    if (step === 4) return { says: ['I heard that from here. The chickens did too.', 'Đứng đây còn nghe. Gà trong xóm cũng nghe.'], action: ['Thank you', 'Cảm ơn Nora'], ready: true };
    return { says: ['Do not do it on a roof. Otto will come to me about it.', 'Đừng dậm trên mái nhà nha. Otto lại qua mắng vốn tôi.'] };
  }
  if (skill === 'breath') {
    if (step === 0) return { says: ['Always running, you young ones. Sit with me a moment. There is something to learn in it.', 'Tụi trẻ các cháu chạy suốt. Ngồi xuống đây với bà một chút. Ngồi cũng phải học đó.'], action: ['Sit with Maple', 'Ngồi với bà'], ready: true };
    if (step === 1) return { says: ['Here, beside me. In, and out when the ring closes.', 'Ngồi cạnh bà đây. Hít vào, vòng khép lại thì thở ra.'] };
    if (step === 2 || step === 3) return { says: ['Now sit out in the woods, away from the noise. If you are truly still, something will come and look at you.', 'Giờ ra rừng, tìm chỗ vắng mà ngồi. Cháu ngồi yên thật thì sẽ có con vật lại gần xem.'] };
    if (step === 4) return { says: ['It came right up to you? Then you have it, child.', 'Nó lại sát bên cháu luôn hả? Vậy là cháu biết ngồi rồi đó.'], action: ['Thank you', 'Con cảm ơn bà'], ready: true };
    return { says: ['Tired? Sit. The world waits.', 'Mệt thì ngồi xuống. Trời đất chờ được mà.'] };
  }
  if (step < 2) return { says: ['You came through the water to get here. Most turn back. Do you want to walk on it as well?', 'Bạn dám đi xuyên màn nước vào đây. Người ta toàn quay về. Có muốn đi luôn trên mặt nước không?'], action: ['Learn to run on water', 'Xin học Lướt Sóng'], ready: true };
  if (step === 2) return { says: ['First, stand. Go under the edge of the falls and let it push you. Lean back against it.', 'Trước hết là đứng. Ra mép thác cho nước dội vào người. Nước đẩy bên nào thì nghiêng ngược lại bên đó.'] };
  if (step === 3) return { says: ['Now step. There are stones in the pool. Jump when the ring closes. Stop to think and you sink.', 'Giờ thì bước. Trong vực có mấy tảng đá. Vòng khép lại là nhảy. Đứng nghĩ là chìm.'] };
  if (step === 4) return { says: ['From the pool to the wooden bridge, on the river, without falling in. Do not run slower because you are afraid.', 'Từ vực này chạy trên sông xuống tới cầu gỗ, không được ngã. Đừng vì sợ mà chạy chậm lại.'] };
  return { says: ['The river knows your feet now. The rest is only running. If water bores you, there is an old man on the summit who stands on a sword.', 'Con sông quen chân bạn rồi. Còn lại chỉ là chạy nhiều thôi. Chán nước rồi thì lên đỉnh núi, trên đó có ông lão đứng trên kiếm.'] };
}

/** Does what the button in the talk says. */
export function answerTeacher(save: PlayerSave, skill: WaterSkill): PlayerSave {
  const step = getLessonStep(save, skill);
  if (!getTalk(save, skill).ready) return save;
  if (skill === 'surf') return setStep(save, 'surf', 2);
  if (skill === 'bell' || skill === 'breath') return setStep(save, skill, step + 1);
  if (skill === 'fly') {
    const next = setStep(save, 'fly', step + 1);
    if (step === 1) return { ...next, ores: { ...save.ores!, iron: save.ores!.iron - BLADE_ORES.iron, crystal: save.ores!.crystal - BLADE_ORES.crystal } };
    return step === 4 ? giveFlightCard(next) : next;
  }
  if (step === 1) {
    const fishCaught = { ...save.fishCaught };
    let left = FISH_ASKED;
    for (const id of listLakeFish(save)) {
      const n = Math.min(left, fishCaught[id]);
      fishCaught[id] -= n;
      left -= n;
    }
    return setStep({ ...save, fishCaught }, 'swim', 2);
  }
  const next = setStep(save, 'swim', step + 1);
  // Finn's last word is where to find the next teacher
  return step === 4 ? { ...setStep(next, 'surf', Math.max(1, getLessonStep(save, 'surf'))), baitBox: false } : next;
}

/** Into the first empty slot, when there is one. */
function giveFlightCard(save: PlayerSave): PlayerSave {
  if (save.cards.some((c) => c.actionId === 'sword_flight')) return save;
  const card = { ...generateCard('sword_flight', 'legend'), affixes: [], locked: true };
  const presets: PlayerSave['presets'] = [[...save.presets[0]], [...save.presets[1]]];
  for (const slots of presets) {
    const gap = slots.findIndex((uid, i) => !uid && i < getUnlockedSlots(save.level));
    if (gap >= 0) slots[gap] = card.uid;
  }
  return { ...save, cards: [...save.cards, card], presets };
}

export const setStep = (save: PlayerSave, skill: WaterSkill, step: number): PlayerSave => ({ ...save, lessons: { ...save.lessons, [skill]: step } });

/** What to do next with each teacher. */
export function getLessonLines(save: PlayerSave, lang: LanguageCode, floats: number, gates = 0, tries = 0): Partial<Record<WaterSkill, string>> {
  const vi = lang === 'vi';
  const out: Partial<Record<WaterSkill, string>> = {};
  const tell = (skill: WaterSkill, line: string) => { out[skill] = line; };
  const swim = getLessonStep(save, 'swim');
  if (swim === 1) {
    const n = countLakeFish(save);
    tell('swim', n >= FISH_ASKED ? (vi ? 'Mang cá về cho Finn' : 'Take the fish to Finn') : vi ? `Câu cá hồ cho Finn ${n}/${FISH_ASKED}` : `Lake fish for Finn ${n}/${FISH_ASKED}`);
  } else if (swim === 2) tell('swim', vi ? 'Lội xuống mép hồ, tập nín thở' : 'Wade into the lake and hold your breath');
  else if (swim === 3) tell('swim', vi ? `Bơi qua phao một lượt ${floats}/${BUOYS.length}` : `Swim past the floats ${floats}/${BUOYS.length}`);
  else if (swim === 4) tell('swim', save.baitBox ? (vi ? 'Mang hộp mồi về cho Finn' : 'Take the bait box to Finn') : vi ? 'Bơi ra đảo giữa sông, tìm hộp mồi' : 'Find the bait box on the river island');
  const surf = getLessonStep(save, 'surf');
  if (surf === 1) tell('surf', vi ? 'Tìm người sống sau Thác Bạc' : 'Find who lives behind Silver Falls');
  else if (surf === 2) tell('surf', vi ? 'Đứng vững ở mép thác' : 'Keep your feet at the edge of the falls');
  else if (surf === 3) tell('surf', vi ? 'Nhảy qua đá trong vực thác' : 'Jump the stones in the pool');
  else if (surf === 4) tell('surf', vi ? 'Chạy trên sông từ vực xuống cầu gỗ' : 'Run the river from the pool to the bridge');
  const fly = getLessonStep(save, 'fly');
  if (fly === 1) {
    const [iron, crystal] = [Math.min(BLADE_ORES.iron, save.ores?.iron ?? 0), Math.min(BLADE_ORES.crystal, save.ores?.crystal ?? 0)];
    tell('fly', hasBladeOres(save) ? (vi ? 'Mang quặng lên đỉnh núi cho Hạc' : 'Take the ore up to Crane') : vi ? `Quặng cho Hạc: sắt ${iron}/${BLADE_ORES.iron}, pha lê ${crystal}/${BLADE_ORES.crystal}` : `Ore for Crane: iron ${iron}/${BLADE_ORES.iron}, crystal ${crystal}/${BLADE_ORES.crystal}`);
  } else if (fly === 2) tell('fly', vi ? 'Đứng vững trên kiếm của Hạc' : 'Keep your feet on the sword');
  else if (fly === 3) tell('fly', vi ? `Bay qua vòng mây ${gates}/${CLOUD_GATES.length}` : `Fly through the clouds ${gates}/${CLOUD_GATES.length}`);
  else if (fly === 4) tell('fly', vi ? 'Về gặp Hạc nhận thẻ' : 'Go back to Crane');
  const bell = getLessonStep(save, 'bell');
  if (bell === 1) tell('bell', vi ? `Nhảy rồi đạp thêm nhịp trên không ${tries}/${KICKS}` : `Jump, then again in the air ${tries}/${KICKS}`);
  else if (bell === 2) tell('bell', vi ? `Dậm trúng vòng phấn gần cổng Nora ${tries}/${CHALK.length}` : `Land the bell on the chalk rings ${tries}/${CHALK.length}`);
  else if (bell === 3) tell('bell', vi ? 'Dậm vỡ một chỗ đất nứt ngoài rừng' : 'Break cracked ground in the woods');
  else if (bell === 4) tell('bell', vi ? 'Về gặp Nora ở cổng' : 'Go back to Nora at the gate');
  const breath = getLessonStep(save, 'breath');
  if (breath === 1) tell('breath', vi ? 'Ngồi thở cạnh bà Maple' : 'Sit and breathe beside Maple');
  else if (breath === 2 || breath === 3) tell('breath', vi ? 'Ngồi yên ngoài rừng, chờ thú lại gần' : 'Sit still in the woods until an animal comes');
  else if (breath === 4) tell('breath', vi ? 'Về kể cho bà Maple' : 'Go and tell Maple');
  return out;
}

/** Reads what a save file says, and nothing else it might say. */
export function readLessons(value: unknown): Partial<Record<WaterSkill, number>> {
  const from = (value ?? {}) as Record<string, unknown>;
  return Object.fromEntries(WATER_SKILLS.map((s) => [s, Math.max(0, Math.min(LEARNED, Math.floor(Number(from[s]) || 0)))]));
}
export function readPractice(value: unknown): Partial<Record<WaterSkill, number>> {
  const from = (value ?? {}) as Record<string, unknown>;
  return Object.fromEntries(WATER_SKILLS.map((s) => [s, Math.max(0, Math.min(1e6, Number(from[s]) || 0))]));
}
