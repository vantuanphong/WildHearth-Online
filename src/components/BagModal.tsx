import { ReactNode, useState } from 'react';
import { sfx } from '../game/audio';
import { localize } from '../game/content';
import { BOSS_MATERIAL_META, COOKING_RECIPES, CROP_META, FISH_META, RELIC_WEAPONS } from '../game/data';
import { FRUITS, FRUIT_META } from '../game/fruit';
import { t } from '../game/i18n';
import { FoodChoice, feedPet, getFoodBond, takeItem } from '../game/petFood';
import { BossMaterialId, CropId, FishId, PlayerSave, RelicWeaponId } from '../game/types';
import { PixelItemIcon, PixelItemKind } from './CardArt';
import { Chips, Detail, Panel, Price, useNotice } from './Panel';

type Group = 'gear' | 'crops' | 'fruit' | 'fish' | 'seeds' | 'cores';

interface Item {
  id: string;
  group: Group;
  name: string;
  qty: number;
  icon: ReactNode;
  /** What it is for, one line each. */
  notes: string[];
  food?: FoodChoice;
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

/** A boss core: one crystal in the core's own colour. */
function CoreIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M5 0h2v1h1v1h1v2h1v4H9v2H8v1H7v1H5v-1H4v-1H3V8H2V4h1V2h1V1h1z" fill="#2B180A" />
      <path d="M5 1h2v1h1v2h1v4H8v2H7v1H5v-1H4V8H3V4h1V2h1z" fill={color} />
      <path d="M5 2h1v6H5V6H4V4h1z" fill="#FFF6E0" opacity="0.75" />
      <path d="M8 5h1v3H8v2H7V8h1z" fill="#2B180A" opacity="0.3" />
    </svg>
  );
}

/** Seeds: a paper packet with a picture of what grows from them. */
function SeedIcon({ crop }: { crop: CropId }) {
  return (
    <span className="relative block">
      <svg viewBox="0 0 12 12" shapeRendering="crispEdges" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path d="M2 0h8v1h1v10h-1v1H2v-1H1V1h1z" fill="#2B180A" />
        <path d="M2 1h8v10H2z" fill="#FFF6E0" />
        <path d="M2 1h8v2H2z" fill="#6FA85A" />
      </svg>
      <span className="absolute inset-x-[22%] top-[28%] bottom-[10%]">
        <PixelItemIcon kind={crop} className="h-full w-full" />
      </span>
    </span>
  );
}

export function BagModal({ save, hp, maxHp, onUpdate, onUsePotion, onOpen, onClose }: BagModalProps) {
  const lang = save.language ?? 'en';
  const tr = (en: string, vi: string) => t(lang, en, vi);
  const loc = (text: string) => localize(text, lang);
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const [group, setGroup] = useState<'all' | Group>('all');
  const [picked, setPicked] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [notice, flash] = useNotice();
  const pet = save.pets.find((p) => p.uid === save.activePetUid) ?? null;

  const usedIn = (id: string) =>
    COOKING_RECIPES.filter((r) => id in r.crops || id in r.fish).map((r) => loc(r.name));
  const goods = (food: FoodChoice, group: Group, name: string, qty: number, price: number): Item => {
    const dishes = usedIn(food.id);
    return {
      id: food.id, group, name: loc(name), qty, price, food, cooks: dishes.length > 0,
      icon: <PixelItemIcon kind={food.id as PixelItemKind} />,
      notes: dishes.length ? [tr(`Cooks into ${dishes.join(', ')}`, `Nấu được ${dishes.join(', ')}`)] : [],
    };
  };

  const items: Item[] = ([
    {
      id: 'potion', group: 'gear', name: tr('Healing potion', 'Bình máu'), qty: save.potions, icon: <PixelItemIcon kind="potion" />,
      notes: [tr('Restores 45% of your health', 'Hồi 45% máu'), ...(touch ? [] : [tr('Shortcut: R', 'Phím tắt: R')])],
    },
    {
      id: 'heart_orb', group: 'gear', name: tr('Heart Orb', 'Cầu Tim'), qty: save.heartOrbs, icon: <PixelItemIcon kind="heart_orb" />,
      notes: [tr('Throw it at a weakened monster to catch it', 'Ném vào quái đã yếu để bắt nó'), ...(touch ? [] : [tr('Shortcut: F', 'Phím tắt: F')])],
    },
    ...(Object.keys(CROP_META) as CropId[]).map((id) => goods({ kind: 'crop', id }, 'crops', CROP_META[id].name, save.harvested[id] ?? 0, CROP_META[id].sellPrice)),
    ...FRUITS.map((id) => goods({ kind: 'fruit', id }, 'fruit', FRUIT_META[id].name, save.fruits?.[id] ?? 0, FRUIT_META[id].sellPrice)),
    ...(Object.keys(FISH_META) as FishId[]).map((id) => goods({ kind: 'fish', id }, 'fish', FISH_META[id].name, save.fishCaught[id] ?? 0, FISH_META[id].sellPrice)),
    ...(Object.keys(CROP_META) as CropId[]).map((id): Item => ({
      id: `seed_${id}`, group: 'seeds', name: tr(`${CROP_META[id].name} seeds`, `Hạt ${loc(CROP_META[id].name)}`), qty: save.seeds[id] ?? 0,
      icon: <SeedIcon crop={id} />,
      notes: [
        tr('Plant it in an empty plot on the farm', 'Gieo vào ô đất trống ở Nông Trại'),
        tr(`The harvest sells for ${CROP_META[id].sellPrice} gold`, `Thu hoạch bán được ${CROP_META[id].sellPrice} vàng`),
      ],
    })),
    ...(Object.keys(BOSS_MATERIAL_META) as BossMaterialId[]).map((id): Item => {
      const m = BOSS_MATERIAL_META[id];
      const relics = (Object.keys(RELIC_WEAPONS) as RelicWeaponId[]).filter((r) => RELIC_WEAPONS[r].materials[id]).map((r) => tr(RELIC_WEAPONS[r].name, RELIC_WEAPONS[r].nameVi));
      return {
        id, group: 'cores', name: tr(m.name, m.nameVi), qty: save.bossMaterials?.[id] ?? 0, icon: <CoreIcon color={m.color} />,
        notes: [
          tr(`Dropped by ${m.source}`, `Rơi ra từ ${loc(m.source)}`),
          ...(relics.length ? [tr(`Forges ${relics.join(', ')}`, `Rèn được ${relics.join(', ')}`)] : []),
        ],
      };
    }),
  ] as Item[]).filter((i) => i.qty > 0);

  const GROUPS: Array<[Group, string]> = [
    ['gear', tr('Supplies', 'Đồ dùng')], ['crops', tr('Crops', 'Nông sản')], ['fruit', tr('Fruit', 'Trái cây')],
    ['fish', tr('Fish', 'Cá')], ['seeds', tr('Seeds', 'Hạt giống')], ['cores', tr('Boss cores', 'Lõi boss')],
  ];
  const present = GROUPS.filter(([g]) => items.some((i) => i.group === g));
  // The last of a kind may just have been sold
  const shownGroup = group !== 'all' && present.some(([g]) => g === group) ? group : 'all';
  const shown = present.filter(([g]) => shownGroup === 'all' || g === shownGroup);
  const visible = items.filter((i) => shownGroup === 'all' || i.group === shownGroup);
  const item = visible.find((i) => i.id === picked) ?? visible[0] ?? null;

  const sell = (i: Item, qty: number) => {
    if (!i.food || !i.price) return;
    sfx.pickup();
    onUpdate({ ...save, ...takeItem(save, i.food, qty), gold: save.gold + i.price * qty });
    flash(tr(`+${i.price * qty} gold`, `+${i.price * qty} vàng`));
  };
  const feed = (i: Item) => {
    if (!i.food || !pet) return;
    const fed = feedPet(save, pet, i.food);
    sfx.catchSuccess();
    onUpdate(fed.save);
    flash(
      fed.levels > 0
        ? tr(`${pet.nickname} reached Lv.${pet.level + fed.levels}`, `${pet.nickname} lên Lv.${pet.level + fed.levels}`)
        : tr(`${pet.nickname}: bond +${getFoodBond(i.food)}`, `${pet.nickname}: thân thiết +${getFoodBond(i.food)}`)
    );
  };

  return (
    <Panel title={tr('Bag', 'Túi đồ')} lang={lang} purse={{ gold: save.gold, dust: save.dust }} notice={notice} onClose={onClose}>
      {items.length === 0 ? (
        <p className="text-soft">{tr('Your bag is empty. Pick some berries or harvest a crop.', 'Túi đang trống. Đi hái dâu hoặc thu hoạch cây nhé.')}</p>
      ) : (
        <div className="panel-split">
          <div className="min-w-0">
            <Chips
              label={tr('Kind of item', 'Loại đồ')}
              value={shownGroup}
              options={[['all', tr('All', 'Tất cả')], ...present]}
              onChange={(g) => {
                setGroup(g);
                setPicked(null);
              }}
            />
            {shown.map(([g, title]) => (
              <section key={g} className="mt-4">
                {shownGroup === 'all' && <h3 className="font-display mb-1.5 text-xl leading-none">{title}</h3>}
                <div className="tile-grid">
                  {items.filter((i) => i.group === g).map((i) => (
                    <button
                      key={i.id}
                      type="button"
                      className="tile"
                      aria-pressed={item?.id === i.id}
                      onClick={() => {
                        setPicked(i.id);
                        setOpen(true);
                      }}
                    >
                      <span className="panel-icon">{i.icon}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block leading-tight font-bold">{i.name}</span>
                        <span className="text-soft block text-[13px] tabular-nums">x{i.qty}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
          {item && (
            <Detail open={open} lang={lang} onClose={() => setOpen(false)}>
              <div className="flex items-center gap-3 panel-detail-head">
                <span className="panel-icon panel-icon-big">{item.icon}</span>
                <div>
                  <h3 className="font-display text-2xl leading-none">{item.name}</h3>
                  <p className="text-soft mt-1">{tr(`You have ${item.qty}`, `Đang có ${item.qty}`)}</p>
                </div>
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
                {item.food && pet && (
                  <button type="button" className="btn btn-main" onClick={() => feed(item)}>
                    {tr(`Feed ${pet.nickname}`, `Cho ${pet.nickname} ăn`)}
                  </button>
                )}
                {item.cooks && (
                  <button type="button" className="btn" onClick={() => onOpen('kitchen')}>{tr('Cook with it', 'Mang đi nấu')}</button>
                )}
                {item.group === 'cores' && (
                  <button type="button" className="btn" onClick={() => onOpen('forge')}>{tr('Go to the forge', 'Tới lò rèn')}</button>
                )}
                {item.group === 'gear' && (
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
      )}
    </Panel>
  );
}
