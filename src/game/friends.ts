import { generateCard } from './data';
import { countDaily } from './daily';
import { addRopes } from './ropes';
import { Goods, takeItem } from './petFood';
import { JUICES } from './press';
import { PlayerSave } from './types';

const HEART = 20;
export const MOST_HEARTS = 5;
/** From this many hearts on, shopkeepers sell to you for less and people tell you more. */
export const CLOSE_FRIEND = 3;

interface Taste {
  likes: Array<Goods['id']>;
  /** What they only tell a close friend. English, then Vietnamese. */
  secret: [string, string];
}

export const TASTES: Record<string, Taste> = {
  mina: { likes: ['apple', 'red_berry'], secret: ['I came here with one crate of apples. Now look at this stall.', 'Hồi mới tới đây mình chỉ có đúng một thùng táo. Giờ có cả cái quầy rồi nè.'] },
  bram: { likes: ['ember_flower', 'forest_eel'], secret: ['My first sword snapped in a day. I still keep it under the anvil.', 'Thanh kiếm đầu tay của tôi gãy ngay trong ngày. Tôi còn cất dưới đe đó.'] },
  rowan: { likes: ['moss_fruit', 'gold_shroom'], secret: ['The slimes used to eat my crops. Then I shared some, and they started watering.', 'Hồi trước slime phá ruộng tôi hoài. Tôi chia cho tụi nó ít quả, vậy là nó tưới giúp luôn.'] },
  maple: { likes: ['wool', 'orange'], secret: ['The hearth in the square has not gone out in sixty years. I carry the wood myself.', 'Bếp lửa giữa làng sáu mươi năm chưa tắt. Bà tự tay thêm củi đó.'] },
  poppy: { likes: ['ember_flower', 'blue_berry'], secret: ['I name every flower. Do not tell anyone which one is called Bram.', 'Bông nào mình cũng đặt tên. Đừng nói ai biết có một bông tên Bram nha.'] },
  hana: { likes: ['moon_fish', 'gold_shroom'], secret: ['The stew is my grandmother’s. She never wrote it down, so I guess each time.', 'Món hầm là của bà mình. Bà không ghi lại nên lần nào mình cũng đoán.'] },
  nora: { likes: ['orange', 'golden_carp'], secret: ['I have not lost one traveller at this gate. I count them, out and in.', 'Chưa có ai đi qua cổng này mà không về. Ra vào mấy người tôi đều đếm.'] },
  doran: { likes: ['coral_bream', 'honey'], secret: ['I am scared of bats. Sela knows. Nobody else does.', 'Tôi sợ dơi. Sela biết, ngoài ra không ai biết hết.'] },
  sela: { likes: ['red_berry', 'gold_shroom'], secret: ['Some nights a bell rings behind the old gate. Doran says it is the wind. There is no wind in there.', 'Có đêm tôi nghe chuông kêu sau cái cổng cũ. Doran nói là gió. Mà trong đó làm gì có gió.'] },
  otto: { likes: ['moon_berry', 'wood_oak'], secret: ['Your house leans a little to the left. I thought you should know.', 'Nhà của bạn hơi nghiêng qua trái. Tôi nghĩ bạn nên biết.'] },
  iris: { likes: ['moon_berry', 'shell_pearl'], secret: ['The cards are drawn, not made. Somebody drew yours before you were born.', 'Thẻ là do người ta vẽ ra. Thẻ của bạn có người vẽ từ trước khi bạn sinh ra rồi.'] },
  finn: { likes: ['coral_bream', 'forest_eel'], secret: ['There is one big fish under the lake dock. I let it go every year.', 'Dưới cầu hồ có một con cá to lắm. Năm nào tôi cũng câu được rồi thả.'] },
  kelda: { likes: ['red_salmon', 'moon_berry'], secret: ['I fell off this river forty times. I only tell people about the last run.', 'Tôi té xuống sông này bốn chục lần rồi. Kể cho người ta thì chỉ kể lần chạy được thôi.'] },
  sage: { likes: ['frost_koi', 'orange'], secret: ['I learned to fly because I was afraid of the steps. Tell no one.', 'Hồi đó tôi học bay là vì sợ mấy bậc thang trên vách. Đừng kể ai nghe.'] },
  lila: { likes: ['wool', 'moon_berry'], secret: ['The wild ones follow you because you wait for them. Most people do not.', 'Tụi nó chịu theo bạn vì bạn biết chờ. Ít người chờ được lắm.'] },
  timo: { likes: ['red_berry', 'honey'], secret: ['I dug a tunnel behind the elder’s house! It goes nowhere yet.', 'Em đào hầm sau nhà bà Maple đó! Mà chưa thông đi đâu hết.'] },
  bee: { likes: ['blue_berry', 'shell_star'], secret: ['When I grow up I will ride a golem to the sea.', 'Lớn lên em sẽ cưỡi golem ra biển.'] },
  wren: { likes: ['shell_spiral', 'blue_berry'], secret: ['Most stings are my fault. The bees are only surprised.', 'Bị chích toàn là lỗi của mình thôi. Tụi ong nó giật mình ấy mà.'] },
  orla: { likes: ['wool', 'orange'], secret: ['Some nights something big turns over under the swells, and the lamp sways. I write down the hour.', 'Có đêm con gì to lắm trở mình dưới sóng, làm cái đèn đung đưa. Lần nào tôi cũng ghi lại giờ.'] },
  bo: { likes: ['wood_oak', 'apple'], secret: ['I get seasick. I have never told a customer.', 'Tôi bị say sóng. Khách nào tôi cũng giấu.'] },
  runa: { likes: ['wood_maple', 'coral_bream'], secret: ['Pip was asleep in a fish crate when I found that boat. Best catch of my life.', 'Hồi mình gặp chiếc thuyền đó, Pip đang ngủ trong thùng cá. Mẻ cá đáng giá nhất đời mình.'] },
  pip: { likes: ['red_berry', 'shell_star'], secret: ['I named the biggest shark Biscuit. Runa does not know we are friends.', 'Con cá mập bự nhất em đặt tên là Bánh Quy. Runa không biết em chơi với nó đâu.'] },
  jun: { likes: ['koi_flower', 'moss_fruit'], secret: ['I was only going to stay one night. That was in spring.', 'Mình định ở lại một đêm thôi. Mà đó là từ hồi mùa xuân.'] },
};

export const getHearts = (save: PlayerSave, id: string): number => Math.min(MOST_HEARTS, Math.floor((save.friends?.[id] ?? 0) / HEART));
export const isClose = (save: PlayerSave, id: string): boolean => getHearts(save, id) >= CLOSE_FRIEND;
export const canGiveToday = (save: PlayerSave, id: string): boolean => save.giftDay?.[id] !== save.dayCount;
/** What a shopkeeper asks of this hero. */
export const getFriendPrice = (save: PlayerSave, id: string, cost: number): number => (isClose(save, id) ? Math.round(cost * 0.9) : cost);

/** What they give back on reaching each heart. */
const THANKS: Array<{ text: [string, string]; give: (save: PlayerSave) => PlayerSave }> = [
  { text: ['2 potions', '2 bình máu'], give: (s) => ({ ...s, potions: s.potions + 2 }) },
  { text: ['40 dust', '40 bụi'], give: (s) => ({ ...s, dust: s.dust + 40 }) },
  { text: ['100 gold', '100 vàng'], give: (s) => ({ ...s, gold: s.gold + 100 }) },
  { text: ['a Silver Rope', '1 Dây Bạc'], give: (s) => ({ ...s, ...addRopes(s, 'gold', 1) }) },
  { text: ['an epic card', '1 thẻ sử thi'], give: (s) => ({ ...s, cards: [...s.cards, generateCard(undefined, 'epic')] }) },
];

/** One gift a day each. Returns the thanks when it brings a new heart. */
export function giveGift(save: PlayerSave, id: string, gift: Goods): { save: PlayerSave; liked: boolean; thanks: [string, string] | null } {
  // Whoever likes the fruit likes the juice
  const taste = gift.kind === 'juice' ? JUICES[gift.id].from.id : gift.id;
  const liked = TASTES[id]?.likes.includes(taste) ?? false;
  if (!canGiveToday(save, id)) return { save, liked, thanks: null };
  const before = getHearts(save, id);
  let next: PlayerSave = {
    ...save, ...takeItem(save, gift, 1),
    friends: { ...save.friends, [id]: Math.min(HEART * MOST_HEARTS, (save.friends?.[id] ?? 0) + (liked ? 20 : 8)) },
    giftDay: { ...save.giftDay, [id]: save.dayCount },
    dailyQuests: countDaily(save, 'give_gift').quests,
  };
  const reached = getHearts(next, id);
  if (reached === before) return { save: next, liked, thanks: null };
  next = THANKS[reached - 1].give(next);
  return { save: next, liked, thanks: THANKS[reached - 1].text };
}
