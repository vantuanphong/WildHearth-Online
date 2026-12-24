import { useState } from 'react';
import { sfx } from '../game/audio';
import { localize } from '../game/content';
import { BOSS_MATERIAL_META, COOKING_RECIPES, CROP_META, FISH_META, RELIC_WEAPONS } from '../game/data';
import { FRUITS, FRUIT_META } from '../game/fruit';
import { t } from '../game/i18n';
import { Goods, takeItem } from '../game/petFood';
import { ORBS, ORB_KINDS, countOrbs, getOrbInHand } from '../game/orbs';
import { WOOL_PRICE } from '../game/petWork';
import { feedPet, getMealsLeft } from '../game/pets';
import { BossMaterialId, CropId, FishId, PlayerSave, RelicWeaponId } from '../game/types';
import { PixelItemIcon, PixelItemKind } from './CardArt';
import { Shelf } from './Counter';
import { Detail, Panel, Price, useNotice } from './Panel';

type Group = 'gear' | 'crops' | 'fruit' | 'fish' | 'wool' | 'seeds' | 'cores';
type Pocket = 'all' | 'use' | 'food' | 'farm';
const POCKET: Record<Group, Pocket> = { gear: 'use', cores: 'use', crops: 'food', fruit: 'food', fish: 'food', wool: 'farm', seeds: 'farm' };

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
  onOpen: (screen: 'kitchen' | 'forge' | 'shop') => void;
  onClose: () => void;
}

export function BagModal({ save, hp, maxHp, onUpdate, onUsePotion, onOpen, onClose }: BagModalProps) {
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
      notes: [tr('Restores 45% of your health', 'Hồi 45% máu'), ...(touch ? [] : [tr('Shortcut: R', 'Phím tắt: R')])],
    },
    {
      id: 'heart_orb', group: 'gear', name: tr('Heart Orb', 'Cầu Tim'), qty: save.heartOrbs, icon: 'heart_orb',
      notes: [tr('Throw it at a weakened monster to catch it', 'Ném vào quái đã yếu để bắt nó'), ...(touch ? [] : [tr('Shortcut: F', 'Phím tắt: F')])],
    },
    ...(['silver', 'gold'] as const).map((kind): Item => ({
      id: ORBS[kind].icon, group: 'gear', name: tr(...ORBS[kind].name), qty: countOrbs(save, kind), icon: ORBS[kind].icon,
      notes: [
        tr(`+${ORBS[kind].bonus * 100}% chance to catch`, `Tỉ lệ bắt +${ORBS[kind].bonus * 100}%`),
        tr(`Works on monsters with up to ${ORBS[kind].below * 100}% health`, `Ném được khi quái còn tới ${ORBS[kind].below * 100}% máu`),
        ...(touch ? [] : [tr('G switches orbs', 'Bấm G để đổi loại cầu')]),
      ],
    })),
    ...(Object.keys(CROP_META) as CropId[]).map((id) => goods({ kind: 'crop', id }, 'crops', CROP_META[id].name, save.harvested[id] ?? 0, CROP_META[id].sellPrice)),
    ...FRUITS.map((id) => goods({ kind: 'fruit', id }, 'fruit', FRUIT_META[id].name, save.fruits?.[id] ?? 0, FRUIT_META[id].sellPrice)),
    ...(Object.keys(FISH_META) as FishId[]).map((id) => goods({ kind: 'fish', id }, 'fish', FISH_META[id].name, save.fishCaught[id] ?? 0, FISH_META[id].sellPrice)),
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

  const orb = ORB_KINDS.find((k) => ORBS[k].icon === item?.id);

  const sell = (i: Item, qty: number) => {
    if (!i.goods || !i.price) return;
    sfx.pickup();
    onUpdate({ ...save, ...takeItem(save, i.goods, qty), gold: save.gold + i.price * qty });
    flash(tr(`+${i.price * qty} gold`, `+${i.price * qty} vàng`));
  };
  const feed = (i: Item) => {
    if (!i.goods || i.goods.kind === 'wool' || !pet) return;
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
        { id: 'use', label: tr('Gear', 'Đồ dùng') },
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
                {item.goods && item.goods.kind !== 'wool' && pet && (
                  <button type="button" className="btn btn-main" disabled={getMealsLeft(pet, save.dayCount) <= 0} onClick={() => feed(item)}>
                    {getMealsLeft(pet, save.dayCount) > 0 ? tr(`Feed ${pet.nickname}`, `Cho ${pet.nickname} ăn`) : tr(`${pet.nickname} is full for today`, `${pet.nickname} no rồi`)}
                  </button>
                )}
                {item.cooks && (
                  <button type="button" className="btn" onClick={() => onOpen('kitchen')}>{tr('Cook with it', 'Mang đi nấu')}</button>
                )}
                {orb && (
                  <button
                    type="button"
                    className="btn btn-main"
                    disabled={getOrbInHand(save) === orb}
                    onClick={() => {
                      sfx.pickup();
                      onUpdate({ ...save, orbKind: orb });
                    }}
                  >
                    {getOrbInHand(save) === orb ? tr('In hand', 'Đang dùng') : tr('Throw this kind', 'Dùng loại này')}
                  </button>
                )}
                {orb && orb !== 'heart' && <button type="button" className="btn" onClick={() => onOpen('forge')}>{tr('Make more at the forge', 'Tới lò rèn làm thêm')}</button>}
                {item.group === 'cores' && (
                  <button type="button" className="btn" onClick={() => onOpen('forge')}>{tr('Go to the forge', 'Tới lò rèn')}</button>
                )}
                {item.group === 'gear' && (!orb || orb === 'heart') && (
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
