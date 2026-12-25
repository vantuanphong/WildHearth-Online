import { useState } from 'react';
import { sfx } from '../game/audio';
import { localize } from '../game/content';
import { BOSS_MATERIAL_META, COOKING_RECIPES, CROP_META, FISH_META, RELIC_WEAPONS } from '../game/data';
import { FRUITS, FRUIT_META } from '../game/fruit';
import { t } from '../game/i18n';
import { Goods, isPetFood, takeItem } from '../game/petFood';
import { ROPES, ROPE_NOTES, ROPE_KINDS, countRopes, getRopeInHand } from '../game/ropes';
import { ORES, ORE_IDS } from '../game/trades';
import { WOOL_PRICE } from '../game/petWork';
import { JUICES, JUICE_IDS, countJuice, getJuicePrice } from '../game/press';
import { YARD, YARD_IDS, countYard } from '../game/yard';
import { HONEY_PRICE, SHELLS, SHELL_IDS, countShells } from '../game/gather';
import { WOODS, WOOD_IDS, countSeeds, countWood } from '../game/wood';
import { feedPet, getMealsLeft } from '../game/pets';
import { BossMaterialId, CropId, FishId, JuiceId, YardId, PlayerSave, RelicWeaponId } from '../game/types';
import { fillKeys } from '../game/settings';
import { PixelItemIcon, PixelItemKind } from './CardArt';
import { Shelf } from './Counter';
import { Detail, Panel, Price, useNotice } from './Panel';

type Group = 'gear' | 'crops' | 'fruit' | 'fish' | 'juice' | 'wool' | 'seeds' | 'cores' | 'ore' | 'wood' | 'cones' | 'yard' | 'honey' | 'shell';
type Pocket = 'all' | 'use' | 'food' | 'farm';
const POCKET: Record<Group, Pocket> = { gear: 'use', cores: 'use', ore: 'use', wood: 'use', cones: 'farm', yard: 'use', shell: 'use', honey: 'food', crops: 'food', fruit: 'food', fish: 'food', juice: 'food', wool: 'farm', seeds: 'farm' };

interface Item {
  id: string;
  group: Group;
  name: string;
  qty: number;
  icon: PixelItemKind;
  /** What it is for, one line each. */
  notes: string[];
  goods?: Goods;
  price?: number;
  cooks?: boolean;
}

interface BagModalProps {
  save: PlayerSave;
  hp: number;
  maxHp: number;
  onUpdate: (next: PlayerSave) => void;
  onUsePotion: () => void;
  onDrink: (id: JuiceId | 'honey') => void;
  onPlace: (id: YardId) => void;
  onOpen: (screen: 'kitchen' | 'forge' | 'shop') => void;
  onClose: () => void;
}

export function BagModal({ save, hp, maxHp, onUpdate, onUsePotion, onDrink, onPlace, onOpen, onClose }: BagModalProps) {
  const lang = save.language ?? 'en';
  const tr = (en: string, vi: string) => t(lang, en, vi);
  const loc = (text: string) => localize(text, lang);
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const [pocket, setPocket] = useState<Pocket>('all');
  const [picked, setPicked] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [notice, flash] = useNotice();
  const pet = save.pets.find((p) => p.uid === save.activePetUid) ?? null;

  const usedIn = (id: string) =>
    COOKING_RECIPES.filter((r) => id in r.crops || id in r.fish).map((r) => loc(r.name));
  const goods = (food: Goods, group: Group, name: string, qty: number, price: number): Item => {
    const dishes = usedIn(food.id);
    return {
      id: food.id, group, name: loc(name), qty, price, goods: food, cooks: dishes.length > 0,
      icon: food.id,
      notes: dishes.length ? [tr(`Cooks into ${dishes.join(', ')}`, `Nấu được ${dishes.join(', ')}`)] : [],
    };
  };

  const items: Item[] = ([
    {
      id: 'potion', group: 'gear', name: tr('Healing potion', 'Bình máu'), qty: save.potions, icon: 'potion',
      notes: [tr('Restores 45% of your health', 'Hồi 45% máu'), ...(touch ? [] : [fillKeys(tr('Shortcut: {potion}', 'Phím tắt: {potion}'))])],
    },
    ...ROPE_KINDS.map((kind): Item => ({
      id: ROPES[kind].icon, group: 'gear', name: tr(...ROPES[kind].name), qty: countRopes(save, kind), icon: ROPES[kind].icon,
      notes: [...ROPE_NOTES[kind].map((n) => tr(...n)), ...(touch ? [] : [fillKeys(tr('{tie} ties up, {other} switches ropes', 'Bấm {tie} để trói, {other} để đổi dây'))])],
    })),
    ...(Object.keys(CROP_META) as CropId[]).map((id) => goods({ kind: 'crop', id }, 'crops', CROP_META[id].name, save.harvested[id] ?? 0, CROP_META[id].sellPrice)),
    ...FRUITS.map((id) => goods({ kind: 'fruit', id }, 'fruit', FRUIT_META[id].name, save.fruits?.[id] ?? 0, FRUIT_META[id].sellPrice)),
    ...(Object.keys(FISH_META) as FishId[]).map((id) => goods({ kind: 'fish', id }, 'fish', FISH_META[id].name, save.fishCaught[id] ?? 0, FISH_META[id].sellPrice)),
    ...JUICE_IDS.map((id): Item => ({
      ...goods({ kind: 'juice', id }, 'juice', JUICES[id].name[0], countJuice(save, id), getJuicePrice(id)), name: tr(...JUICES[id].name),
      notes: [tr('Fills your stamina, and it comes back faster for a minute', 'Đầy thể lực ngay, và hồi nhanh hơn trong một phút')],
    })),
    {
      ...goods({ kind: 'honey', id: 'honey' }, 'honey', '', save.honey ?? 0, HONEY_PRICE), name: tr('Honey', 'Mật ong'),
      notes: [tr('Fills your stamina and brings back a fifth of your health', 'Đầy thể lực, hồi thêm một phần năm máu')],
    },
    ...SHELL_IDS.map((id): Item => ({
      ...goods({ kind: 'shell', id }, 'shell', '', countShells(save, id), SHELLS[id].price), name: tr(...SHELLS[id].name),
      notes: [tr('Washed up on the beach, more of them after rain', 'Sóng đánh lên bãi biển, sau hôm mưa có nhiều hơn')],
    })),
    { ...goods({ kind: 'wool', id: 'wool' }, 'wool', 'Wool', save.wool ?? 0, WOOL_PRICE), notes: [tr('From the sheep working on your farm', 'Do cừu làm việc ở nông trại cho')] },
    ...(Object.keys(CROP_META) as CropId[]).map((id): Item => ({
      id: `seed_${id}`, group: 'seeds', name: tr(`${CROP_META[id].name} seeds`, `Hạt ${loc(CROP_META[id].name)}`), qty: save.seeds[id] ?? 0,
      icon: `seed_${id}`,
      notes: [
        tr('Plant it in an empty plot on the farm', 'Gieo vào ô đất trống ở Nông Trại'),
        tr(`Ripe after about ${CROP_META[id].growHours} hours if watered every day`, `Tưới đều mỗi ngày thì khoảng ${CROP_META[id].growHours} tiếng là chín`),
        tr(`The harvest sells for ${CROP_META[id].sellPrice} gold`, `Thu hoạch bán được ${CROP_META[id].sellPrice} vàng`),
      ],
    })),
    ...ORE_IDS.map((id): Item => ({
      id, group: 'ore', name: tr(...ORES[id].name), qty: save.ores?.[id] ?? 0, icon: id,
      notes: [tr('Bram takes a weapon past level 2 with ore', 'Bram dùng quặng để nâng vũ khí từ cấp 2 trở lên')],
    })),
    ...YARD_IDS.map((id): Item => ({
      id: `yard_${id}`, group: 'yard', name: tr(...YARD[id].name), qty: countYard(save, id), icon: `yard_${id}`,
      notes: [tr(...YARD[id].about), tr('Stand by one to pick it up again', 'Muốn dời thì lại gần rồi cất vào túi')],
    })),
    ...WOOD_IDS.map((id): Item => ({
      ...goods({ kind: 'wood', id: `wood_${id}` }, 'wood', '', countWood(save, id), WOODS[id].price), name: tr(...WOODS[id].wood),
      notes: [tr('Otto builds with it', 'Otto dùng để dựng nhà, đóng đồ')],
    })),
    ...WOOD_IDS.map((id): Item => ({
      id: `cone_${id}`, group: 'cones', name: tr(...WOODS[id].seed), qty: countSeeds(save, id), icon: `cone_${id}`,
      notes: [tr(`Plant it in the stump of a ${WOODS[id].tree[0].toLowerCase()}, 3 days and the tree is back`, `Gieo vào gốc ${WOODS[id].tree[1].toLowerCase()} đã chặt, 3 ngày là có cây lại`)],
    })),
    ...(Object.keys(BOSS_MATERIAL_META) as BossMaterialId[]).map((id): Item => {
      const m = BOSS_MATERIAL_META[id];
      const relics = (Object.keys(RELIC_WEAPONS) as RelicWeaponId[]).filter((r) => RELIC_WEAPONS[r].materials[id]).map((r) => tr(RELIC_WEAPONS[r].name, RELIC_WEAPONS[r].nameVi));
      return {
        id, group: 'cores', name: tr(m.name, m.nameVi), qty: save.bossMaterials?.[id] ?? 0, icon: id,
        notes: [
          tr(`Dropped by ${m.source}`, `Rơi ra từ ${loc(m.source)}`),
          ...(relics.length ? [tr(`Forges ${relics.join(', ')}`, `Rèn được ${relics.join(', ')}`)] : []),
        ],
      };
    }),
  ] as Item[]).filter((i) => i.qty > 0);

  const visible = items.filter((i) => pocket === 'all' || POCKET[i.group] === pocket);
  const item = visible.find((i) => i.id === picked) ?? visible[0] ?? null;

  const rope = ROPE_KINDS.find((k) => ROPES[k].icon === item?.id);

  const sell = (i: Item, qty: number) => {
    if (!i.goods || !i.price) return;
    sfx.pickup();
    onUpdate({ ...save, ...takeItem(save, i.goods, qty), gold: save.gold + i.price * qty });
    flash(tr(`+${i.price * qty} gold`, `+${i.price * qty} vàng`));
  };
  const feed = (i: Item) => {
    if (!i.goods || !isPetFood(i.goods) || !pet) return;
    const fed = feedPet(save, pet, i.goods);
    if (!fed.gain) return;
    sfx.catchSuccess();
    onUpdate(fed.save);
    flash(tr(`${pet.nickname}: bond +${fed.gain}`, `${pet.nickname}: thân thiết +${fed.gain}`));
  };

  return (
    <Panel
      title={tr('Bag', 'Túi đồ')}
      lang={lang}
      purse={{ gold: save.gold, dust: save.dust }}
      tabs={[
        { id: 'all', label: tr('All', 'Tất cả') },
        { id: 'use', label: tr('Supplies', 'Đồ dùng') },
        { id: 'food', label: tr('Food', 'Đồ ăn') },
        { id: 'farm', label: tr('Farm', 'Nông trại') },
      ]}
      tab={pocket}
      onTab={(next) => {
        setPocket(next);
        setPicked(null);
        setOpen(false);
      }}
      notice={notice}
      counter
      fit
      onClose={onClose}
    >
      <div className="panel-split">
        <div className="min-w-0">
          <Shelf
            label={tr('Bag', 'Túi đồ')}
            items={visible}
            picked={item?.id}
            least={24}
            onPick={(id) => {
              setPicked(id);
              setOpen(true);
            }}
          />
          {visible.length === 0 && (
            <p className="text-soft mt-3">{tr('Nothing here yet.', 'Ngăn này đang trống.')}</p>
          )}
        </div>
          {item && (
            <Detail open={open} lang={lang} onClose={() => setOpen(false)}>
              <div className="good">
                <span className="good-art"><PixelItemIcon kind={item.icon} /></span>
                <h3 className="font-display text-2xl leading-none">{item.name}</h3>
                <p className="text-soft">{tr(`You have ${item.qty}`, `Đang có ${item.qty}`)}</p>
              </div>
              <ul className="mt-3 space-y-1">
                {item.notes.map((note) => <li key={note}>{note}</li>)}
                {item.price !== undefined && <li className="flex items-center gap-1.5">{tr('Sells for', 'Giá bán')} <Price gold={item.price} /></li>}
              </ul>
              <div className="mt-4 grid gap-2">
                {item.id === 'potion' && (
                  <button type="button" className="btn btn-main" disabled={hp >= maxHp} onClick={onUsePotion}>
                    {hp >= maxHp ? tr('Health is full', 'Máu đang đầy') : tr(`Drink (${hp}/${maxHp})`, `Uống (${hp}/${maxHp})`)}
                  </button>
                )}
                {item.group === 'yard' && (
                  <button type="button" className="btn btn-main" onClick={() => onPlace(item.id.slice(5) as YardId)}>{tr('Set it down', 'Đem ra đặt')}</button>
                )}
                {item.goods?.kind === 'juice' && (
                  <button type="button" className="btn btn-main" onClick={() => item.goods?.kind === 'juice' && onDrink(item.goods.id)}>{tr('Drink', 'Uống')}</button>
                )}
                {item.goods && isPetFood(item.goods) && pet && (
                  <button type="button" className="btn btn-main" disabled={getMealsLeft(pet, save.dayCount) <= 0} onClick={() => feed(item)}>
                    {getMealsLeft(pet, save.dayCount) > 0 ? tr(`Feed ${pet.nickname}`, `Cho ${pet.nickname} ăn`) : tr(`${pet.nickname} is full for today`, `${pet.nickname} no rồi`)}
                  </button>
                )}
                {item.id === 'honey' && (
                  <button type="button" className="btn btn-main" onClick={() => onDrink('honey')}>{tr('Eat it', 'Ăn')}</button>
                )}
                {item.cooks && (
                  <button type="button" className="btn" onClick={() => onOpen('kitchen')}>{tr('Cook with it', 'Mang đi nấu')}</button>
                )}
                {rope && (
                  <button
                    type="button"
                    className="btn btn-main"
                    disabled={getRopeInHand(save) === rope}
                    onClick={() => {
                      sfx.pickup();
                      onUpdate({ ...save, orbKind: rope });
                    }}
                  >
                    {getRopeInHand(save) === rope ? tr('In hand', 'Đang dùng') : tr('Use this kind', 'Dùng loại này')}
                  </button>
                )}
                {rope && rope !== 'heart' && <button type="button" className="btn" onClick={() => onOpen('forge')}>{tr('Make more at the forge', 'Tới lò rèn làm thêm')}</button>}
                {(item.group === 'cores' || item.group === 'ore') && (
                  <button type="button" className="btn" onClick={() => onOpen('forge')}>{tr('Go to the forge', 'Tới lò rèn')}</button>
                )}
                {item.group === 'gear' && (!rope || rope === 'heart') && (
                  <button type="button" className="btn" onClick={() => onOpen('shop')}>{tr('Buy more', 'Mua thêm')}</button>
                )}
                {item.price !== undefined && (
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" className="btn" onClick={() => sell(item, 1)}>
                      {tr('Sell 1', 'Bán 1')}
                    </button>
                    <button type="button" className="btn" disabled={item.qty < 2} onClick={() => sell(item, item.qty)}>
                      {tr(`Sell all ${item.qty}`, `Bán cả ${item.qty}`)}
                    </button>
                  </div>
                )}
              </div>
            </Detail>
          )}
      </div>
    </Panel>
  );
}
