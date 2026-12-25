import { useState } from 'react';
import { sfx } from '../game/audio';
import { CROP_META, FISH_META } from '../game/data';
import { MOST_HEARTS, TASTES, canGiveToday, getHearts, giveGift, isClose } from '../game/friends';
import { FRUITS } from '../game/fruit';
import { t } from '../game/i18n';
import { Goods } from '../game/petFood';
import { JUICE_IDS } from '../game/press';
import { SHELL_IDS, countShells } from '../game/gather';
import { WOOD_IDS, countWood } from '../game/wood';
import { getThingName } from '../game/things';
import { CropId, FishId, PlayerSave } from '../game/types';
import { TOWN_NPCS, getNpcName } from '../game/village';
import { Keeper, Shelf } from './Counter';
import { Panel } from './Panel';

/** Giving something to a villager, and how close you two are. */
export function GiftModal({ save, to, onUpdate, onClose }: { save: PlayerSave; to: string; onUpdate: (next: PlayerSave) => void; onClose: () => void }) {
  const lang = save.language ?? 'en';
  const tr = (en: string, vi: string) => t(lang, en, vi);
  const [reply, setReply] = useState<string | null>(null);
  const npc = TOWN_NPCS.find((n) => n.id === to);
  if (!npc) return null;
  const hearts = getHearts(save, to);
  const free = canGiveToday(save, to);
  const things: Array<{ gift: Goods; qty: number }> = [
    ...(Object.keys(CROP_META) as CropId[]).map((id) => ({ gift: { kind: 'crop' as const, id }, qty: save.harvested[id] ?? 0 })),
    ...FRUITS.map((id) => ({ gift: { kind: 'fruit' as const, id }, qty: save.fruits?.[id] ?? 0 })),
    ...(Object.keys(FISH_META) as FishId[]).map((id) => ({ gift: { kind: 'fish' as const, id }, qty: save.fishCaught[id] ?? 0 })),
    ...JUICE_IDS.map((id) => ({ gift: { kind: 'juice' as const, id }, qty: save.juice?.[id] ?? 0 })),
    ...WOOD_IDS.map((id) => ({ gift: { kind: 'wood' as const, id: `wood_${id}` as const }, qty: countWood(save, id) })),
    ...SHELL_IDS.map((id) => ({ gift: { kind: 'shell' as const, id }, qty: countShells(save, id) })),
    { gift: { kind: 'honey' as const, id: 'honey' as const }, qty: save.honey ?? 0 },
    { gift: { kind: 'wool' as const, id: 'wool' as const }, qty: save.wool ?? 0 },
  ].filter((g) => g.qty > 0);

  const give = (id: string) => {
    const gift = things.find((g) => g.gift.id === id)?.gift;
    if (!gift || !free) return;
    const { save: next, liked, thanks } = giveGift(save, to, gift);
    sfx.catchSuccess();
    onUpdate(next);
    const word = liked ? tr('My favourite! You remembered.', 'Đúng món mình mê luôn! Cảm ơn nha.') : tr('For me? Thank you.', 'Cho mình hả? Cảm ơn nhé.');
    setReply(thanks ? `${word} ${tr(`Here, take ${thanks[0]}.`, `Cầm ${thanks[1]} này đi.`)}` : word);
  };

  return (
    <Panel title={tr(`A gift for ${getNpcName(npc, 'en')}`, `Tặng quà cho ${getNpcName(npc, 'vi')}`)} lang={lang} counter fit narrow onClose={onClose}>
      <Keeper npc={npc} lang={lang}>{reply ?? (isClose(save, to) ? tr(...TASTES[to].secret) : undefined)}</Keeper>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <span className="hearts" role="img" aria-label={tr(`${hearts} of ${MOST_HEARTS} hearts`, `${hearts}/${MOST_HEARTS} tim`)}>
          {Array.from({ length: MOST_HEARTS }, (_, i) => <i key={i} className={i < hearts ? 'on' : ''}>♥</i>)}
        </span>
        <span className="text-soft">
          {hearts > 0
            ? tr(`Likes ${TASTES[to].likes.map((id) => getThingName(id, 'en')).join(' and ')}`, `Thích ${TASTES[to].likes.map((id) => getThingName(id, 'vi')).join(' và ')}`)
            : tr('Get to one heart to learn what they like', 'Được một tim sẽ biết người ta thích gì')}
        </span>
      </div>
      {!free ? (
        <p>{tr('That is enough for today. Come back tomorrow.', 'Hôm nay tặng rồi, mai ghé lại nhé.')}</p>
      ) : things.length ? (
        <Shelf label={tr('Your things', 'Đồ của bạn')} items={things.map(({ gift, qty }) => ({ id: gift.id, icon: gift.id, name: getThingName(gift.id, lang), qty }))} least={12} onPick={give} />
      ) : (
        <p>{tr('You have nothing to give. Crops, fruit, juice, fish and wool all make good gifts.', 'Bạn chưa có gì để tặng. Nông sản, trái cây, nước ép, cá và len đều tặng được.')}</p>
      )}
    </Panel>
  );
}
