import { CSSProperties, useState } from 'react';
import cottageUrl from '../assets/sprites/cottage.png';
import { sfx } from '../game/audio';
import { formatHour, getHour } from '../game/clock';
import { localize } from '../game/content';
import {
  BOSS_MATERIAL_META, CARD_ACTIONS, COOKING_RECIPES, COTTAGE_UPGRADES, CROP_META, CookingRecipe, FISH_META,
  MAX_WEAPON_LEVEL, RELIC_WEAPONS, TIER_META, generateCard, getWeaponDamageBonus, getWeaponUpgradeCost,
} from '../game/data';
import { FRUITS, FRUIT_META } from '../game/fruit';
import { getQuestTitle, getWeaponLabel, t } from '../game/i18n';
import { Goods, takeItem } from '../game/petFood';
import { BAITS, BAIT_PACK, BaitId, RODS, getRodLevel } from '../game/fish';
import { getFriendPrice, isClose } from '../game/friends';
import { ROPES, ROPE_NOTES, ROPE_RECIPES, canMakeRope, countRopes, listNeeds, makeRope } from '../game/ropes';
import { WOOL_PRICE } from '../game/petWork';
import { getThingName } from '../game/things';
import { ORES, getForgeOre } from '../game/trades';
import { FAVORS, getDoneFavors, getFavorLine, getOpenFavors } from '../game/favors';
import { CHAPTERS, getStoryLine, getStoryStep } from '../game/story';
import { BossMaterialId, CookingRecipeId, CropId, DailyQuestKind, FishId, PlayerSave, RelicWeaponId, WeaponType } from '../game/types';
import { fillKeys } from '../game/settings';
import { JUICE_IDS, PRESS_COST, countJuice, getJuicePrice } from '../game/press';
import { YARD, YARD_IDS, addYard, countYard } from '../game/yard';
import { HONEY_PRICE, SHELLS, SHELL_IDS, countShells } from '../game/gather';
import { WOODS, WOOD_IDS, countWood, hasWood, payWood } from '../game/wood';
import { WEAPONS as ARMS, WEAPON_IDS, WeaponId, getHeld, holdWeapon, ownsWeapon } from '../game/weapons';
import { SADDLE } from '../game/riding';
import { TOWN_NPCS, WorldNpc } from '../game/village';
import { PixelItemIcon, PixelItemKind, WeaponGlyph } from './CardArt';
import { Keeper, Needs, Shelf } from './Counter';
import { Detail, Panel, Price, Section, useNotice } from './Panel';

export type TownTab = 'market' | 'forge' | 'kitchen' | 'home' | 'quests';

/** Which tab each way into the village screen starts on. */
export const TOWN_TAB: Record<string, TownTab> = {
  shop: 'market', forge: 'forge', kitchen: 'kitchen', home: 'home', quests: 'quests',
};

interface TownModalProps {
  save: PlayerSave;
  initialTab?: TownTab;
  /** The villager being talked to, if any. */
  host?: string | null;
  timeOfDay: number;
  onUpdate: (next: PlayerSave) => void;
  onSleep: () => void;
  onClose: () => void;
  onClaimQuest: (questId: string) => void;
  onUpgradeWeapon: (weapon: WeaponType) => void;
  onForgeWeapon: (id: WeaponId) => void;
  onCookRecipe: (recipeId: CookingRecipeId) => void;
  onCraftRelic: (relicId: RelicWeaponId) => void;
  onEquipRelic: (weapon: WeaponType, relicId: RelicWeaponId | null) => void;
}

const WEAPONS: WeaponType[] = ['sword', 'bow', 'staff'];
const CROPS = Object.keys(CROP_META) as CropId[];
const FISHES = Object.keys(FISH_META) as FishId[];
const RELICS = Object.keys(RELIC_WEAPONS) as RelicWeaponId[];
const MATERIALS = Object.keys(BOSS_MATERIAL_META) as BossMaterialId[];

const KEEPER: Record<TownTab, string> = { market: 'mina', forge: 'bram', kitchen: 'hana', home: 'otto', quests: 'maple' };

type StockId = 'rod' | BaitId | 'rope' | 'potion' | 'card' | `seed_${CropId}`;

/** What each stall sells. They all buy the same things. */
const STOCK: Record<string, StockId[]> = {
  mina: ['rope', 'potion', 'seed_moon_berry', 'card'],
  poppy: ['seed_moon_berry', 'seed_gold_shroom', 'seed_ember_flower'],
  rowan: ['seed_moon_berry', 'seed_gold_shroom', 'seed_ember_flower'],
  finn: ['rod', 'worm', 'shiny', 'potion'],
};
/** For two seeds. */
const SEED_PRICE: Partial<Record<CropId, number>> = { moon_berry: 18, gold_shroom: 32, ember_flower: 52 };

const QUEST_ICON: Record<DailyQuestKind, PixelItemKind | 'sword'> = {
  defeat_monsters: 'sword',
  catch_pet: 'rope_hemp',
  perfect_block: 'sword',
  beat_elite: 'sword',
  harvest_crops: 'moon_berry',
  plant_seeds: 'seed_moon_berry',
  pick_fruit: 'apple',
  cook_meal: 'berry_pie',
  catch_fish: 'golden_carp',
  clean_catch: 'rod_1',
  give_gift: 'wool',
  stroke_pet: 'red_berry',
};

export function TownModal({
  save, initialTab = 'market', host, timeOfDay, onUpdate, onSleep, onClose, onClaimQuest, onUpgradeWeapon, onForgeWeapon, onCookRecipe, onCraftRelic, onEquipRelic,
}: TownModalProps) {
  const lang = save.language ?? 'en';
  const tr = (en: string, vi: string) => t(lang, en, vi);
  const loc = (text: string) => localize(text, lang);
  const [tab, setTab] = useState<TownTab>(initialTab);
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [picked, setPicked] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [notice, flash] = useNotice();
  const purse = { gold: save.gold, dust: save.dust };

  const buy = (cost: number, apply: (s: PlayerSave) => PlayerSave) => {
    const price = getFriendPrice(save, keeper.id, cost);
    if (save.gold < price) return;
    sfx.pickup();
    onUpdate(apply({ ...save, gold: save.gold - price }));
  };

  const buyCard = () => {
    const card = generateCard();
    buy(75, (s) => ({ ...s, cards: [...s.cards, card] }));
    flash(`${loc(CARD_ACTIONS[card.actionId].name)}, ${loc(TIER_META[card.tier].name).toLowerCase()}`);
  };

  const goods = [
    ...CROPS.map((id) => ({ food: { kind: 'crop' as const, id }, meta: CROP_META[id], qty: save.harvested[id] ?? 0 })),
    ...FRUITS.map((id) => ({ food: { kind: 'fruit' as const, id }, meta: FRUIT_META[id], qty: save.fruits?.[id] ?? 0 })),
    ...FISHES.map((id) => ({ food: { kind: 'fish' as const, id }, meta: FISH_META[id], qty: save.fishCaught[id] ?? 0 })),
    ...JUICE_IDS.map((id) => ({ food: { kind: 'juice' as const, id }, meta: { name: getThingName(id, lang), sellPrice: getJuicePrice(id) }, qty: countJuice(save, id) })),
    ...WOOD_IDS.map((id) => ({ food: { kind: 'wood' as const, id: `wood_${id}` as const }, meta: { name: tr(...WOODS[id].wood), sellPrice: WOODS[id].price }, qty: countWood(save, id) })),
    ...SHELL_IDS.map((id) => ({ food: { kind: 'shell' as const, id }, meta: { name: tr(...SHELLS[id].name), sellPrice: SHELLS[id].price }, qty: countShells(save, id) })),
    { food: { kind: 'honey' as const, id: 'honey' as const }, meta: { name: tr('Honey', 'Mật ong'), sellPrice: HONEY_PRICE }, qty: save.honey ?? 0 },
    { food: { kind: 'wool' as const, id: 'wool' as const }, meta: { name: 'Wool', sellPrice: WOOL_PRICE }, qty: save.wool ?? 0 },
  ].filter((g) => g.qty > 0);
  const good = goods.find((g) => g.food.id === picked) ?? goods[0] ?? null;
  const worth = goods.reduce((sum, g) => sum + g.qty * g.meta.sellPrice, 0);

  const sell = (list: Array<{ food: Goods; meta: { sellPrice: number }; qty: number }>) => {
    let next = save;
    for (const g of list) next = { ...next, ...takeItem(next, g.food, g.qty), gold: next.gold + g.meta.sellPrice * g.qty };
    sfx.pickup();
    onUpdate(next);
    flash(tr(`+${next.gold - save.gold} gold`, `+${next.gold - save.gold} vàng`));
  };

  const ingredientsOf = (recipe: CookingRecipe) => [
    ...(Object.entries(recipe.crops) as Array<[CropId, number]>).map(([id, need]) => ({
      id, need, name: CROP_META[id].name, have: save.harvested[id] ?? 0,
    })),
    ...(Object.entries(recipe.fish) as Array<[FishId, number]>).map(([id, need]) => ({
      id, need, name: FISH_META[id].name, have: save.fishCaught[id] ?? 0,
    })),
  ];

  const keeper = TOWN_NPCS.find((n) => n.id === (host && tab === initialTab ? host : KEEPER[tab])) ?? TOWN_NPCS[0];
  const hour = getHour(timeOfDay);
  const isOpen = (n: WorldNpc) => !n.hours || (hour >= n.hours[0] && hour < n.hours[1]);
  // Cooking, building and quests go on at any hour; buying, selling and smithing do not
  const closed = (tab === 'market' || tab === 'forge') && !isOpen(keeper);
  const stillOpen = tab === 'market' ? TOWN_NPCS.find((n) => n.service === 'shop' && isOpen(n)) : undefined;

  const nextHome = COTTAGE_UPGRADES[save.cottageLevel] ?? null;
  const readyQuests = save.dailyQuests.filter((q) => q.progress >= q.target && !q.claimed).length;

  const nextRod = getRodLevel(save) + 1;
  const allItems: Array<{ id: StockId; icon: PixelItemKind; name: string; detail: string; cost: number; buy: () => void }> = [
    {
      id: 'rope', icon: 'rope_hemp', cost: 30,
      name: tr('3 Hemp Ropes', '3 Dây Gai'),
      detail: tr(`You have ${save.heartOrbs}`, `Đang có ${save.heartOrbs}`),
      buy: () => buy(30, (s) => ({ ...s, heartOrbs: s.heartOrbs + 3 })),
    },
    {
      id: 'potion', icon: 'potion', cost: 25,
      name: tr('2 potions', '2 bình máu'),
      detail: tr(`You have ${save.potions}`, `Đang có ${save.potions}`),
      buy: () => buy(25, (s) => ({ ...s, potions: s.potions + 2 })),
    },
    ...(nextRod <= RODS.length ? [{
      id: 'rod' as const, icon: `rod_${nextRod as 2 | 3}` as const, cost: RODS[nextRod - 1].cost,
      name: tr(...RODS[nextRod - 1].name), detail: tr(...RODS[nextRod - 1].note),
      buy: () => buy(RODS[nextRod - 1].cost, (s) => ({ ...s, rod: nextRod })),
    }] : []),
    ...(Object.keys(BAITS) as BaitId[]).map((id) => ({
      id, icon: `bait_${id}` as const, cost: BAITS[id].cost,
      name: `${BAIT_PACK} ${tr(...BAITS[id].name).toLowerCase()}`,
      detail: `${tr(...BAITS[id].note)}. ${tr(`You have ${save.bait?.[id] ?? 0}`, `Đang có ${save.bait?.[id] ?? 0}`)}`,
      buy: () => buy(BAITS[id].cost, (s) => ({ ...s, bait: { worm: 0, shiny: 0, ...s.bait, [id]: (s.bait?.[id] ?? 0) + BAIT_PACK }, baitOn: s.baitOn ?? id })),
    })),
    ...(Object.entries(SEED_PRICE) as Array<[CropId, number]>).map(([crop, cost]) => ({
      id: `seed_${crop}` as const, icon: `seed_${crop}` as const, cost,
      name: tr(`2 ${CROP_META[crop].name} seeds`, `2 hạt ${loc(CROP_META[crop].name)}`),
      detail: tr(`You have ${save.seeds[crop] ?? 0}`, `Đang có ${save.seeds[crop] ?? 0}`),
      buy: () => buy(cost, (s) => ({ ...s, seeds: { ...s.seeds, [crop]: (s.seeds[crop] ?? 0) + 2 } })),
    })),
    {
      id: 'card', icon: 'card_pack', cost: 75,
      name: tr('Skill card', 'Thẻ kỹ năng'),
      detail: tr('A random one', 'Ngẫu nhiên'),
      buy: buyCard,
    },
  ];

  const shopItems = (STOCK[keeper.id] ?? STOCK.mina).flatMap((id) => allItems.filter((item) => item.id === id));
  // Talking to somebody shows only what they do. The village button shows it all.
  const visiting = TOWN_NPCS.find((n) => n.id === host) ?? null;
  const role = visiting?.role[1] ?? '';

  return (
    <Panel
      title={visiting ? tr(`${visiting.name}, ${visiting.role[0]}`, `${role.charAt(0).toUpperCase()}${role.slice(1)} ${visiting.name}`) : tr('Hearthwood Village', 'Làng Lửa Ấm')}
      lang={lang}
      purse={purse}
      tabs={visiting ? undefined : [
        { id: 'market', label: tr('Market', 'Chợ') },
        { id: 'forge', label: tr('Forge', 'Lò rèn') },
        { id: 'kitchen', label: tr('Kitchen', 'Bếp') },
        { id: 'home', label: tr('Home', 'Nhà') },
        { id: 'quests', label: tr('Quests', 'Nhiệm vụ'), count: readyQuests },
      ]}
      tab={tab}
      onTab={(next) => {
        setTab(next);
        setOpen(false);
      }}
      notice={notice}
      counter
      onClose={onClose}
    >
      <Keeper key={tab} npc={keeper} lang={lang}>
        {closed && tr('We are closed for today.', 'Hôm nay nghỉ bán rồi.')}
      </Keeper>

      {closed && keeper.hours && (
        <div className="note closed-sign">
          <h3 className="font-display text-3xl leading-none">{tr('Closed', 'Đóng cửa')}</h3>
          <p className="mt-2">{tr(`Open from ${keeper.hours[0]}:00 to ${keeper.hours[1]}:00.`, `Mở từ ${keeper.hours[0]}:00 đến ${keeper.hours[1]}:00.`)}</p>
          <p className="text-soft mt-1">
            {tr(`It is ${formatHour(hour)} now.`, `Bây giờ là ${formatHour(hour)}.`)}
            {stillOpen && ` ${tr(`${stillOpen.name} is still selling until ${stillOpen.hours?.[1]}:00.`, `${stillOpen.name} còn bán tới ${stillOpen.hours?.[1]}:00.`)}`}
          </p>
        </div>
      )}

      {tab === 'market' && !closed && (
        <>
          <div className="stall-sides" role="group" aria-label={tr('Buy or sell', 'Mua hay bán')}>
            <button type="button" className={`btn ${side === 'buy' ? 'btn-main' : ''}`} aria-pressed={side === 'buy'} onClick={() => setSide('buy')}>{tr('I want to buy', 'Mua đồ')}</button>
            <button type="button" className={`btn ${side === 'sell' ? 'btn-main' : ''}`} aria-pressed={side === 'sell'} onClick={() => setSide('sell')}>{tr('I want to sell', 'Bán đồ')}</button>
          </div>
          {side === 'buy' && (
            <Section title={tr('For sale', 'Hàng đang bán')} aside={isClose(save, keeper.id) && <span className="text-soft">{tr('10% off for a friend', 'Bạn thân, bớt 10%')}</span>}>
              <div className="note-row" style={{ '--note': '116px' } as CSSProperties}>
                {shopItems.map((item) => (
                  <div key={item.id} className="note good">
                    <span className="good-art"><PixelItemIcon kind={item.icon} /></span>
                    <b className="leading-tight">{item.name}</b>
                    <span className="text-soft mb-1 text-[13px]">{item.detail}</span>
                    <button type="button" className="btn btn-main" disabled={save.gold < getFriendPrice(save, keeper.id, item.cost)} onClick={item.buy} aria-label={`${tr('Buy', 'Mua')} ${item.name}`}>
                      {tr('Buy', 'Mua')} <Price gold={getFriendPrice(save, keeper.id, item.cost)} have={purse} />
                    </button>
                  </div>
                ))}
              </div>
            </Section>
          )}
          {side === 'sell' && (
        <div className="panel-split">
          <div className="min-w-0">
            <Section
              title={tr('In your bag', 'Đồ trong túi')}
              aside={
                goods.length > 1 && (
                  <button type="button" className="btn" onClick={() => sell(goods)}>
                    {tr('Sell everything', 'Bán hết túi')} <Price gold={worth} />
                  </button>
                )
              }
            >
              <Shelf
                label={tr('Sell', 'Bán')}
                items={goods.map((g) => ({ id: g.food.id, icon: g.food.id, name: loc(g.meta.name), qty: g.qty }))}
                picked={good?.food.id}
                least={12}
                onPick={(id) => {
                  setPicked(id);
                  setOpen(true);
                }}
              />
            </Section>
          </div>
          <Detail open={open && !!good} lang={lang} onClose={() => setOpen(false)}>
            {good ? (
              <>
                <div className="good">
                  <span className="good-art"><PixelItemIcon kind={good.food.id} /></span>
                  <h3 className="font-display text-2xl leading-none">{loc(good.meta.name)}</h3>
                  <p className="text-soft">{tr(`You have ${good.qty}`, `Đang có ${good.qty}`)}</p>
                </div>
                <div className="mt-3 grid gap-2">
                  <button type="button" className="btn btn-main" onClick={() => sell([good])}>
                    {tr(`Sell all ${good.qty}`, `Bán cả ${good.qty}`)} <Price gold={good.qty * good.meta.sellPrice} />
                  </button>
                  {good.qty > 1 && (
                    <button type="button" className="btn" onClick={() => sell([{ ...good, qty: 1 }])}>
                      {tr('Sell 1', 'Bán 1')} <Price gold={good.meta.sellPrice} />
                    </button>
                  )}
                </div>
              </>
            ) : (
              <p>{tr('You have nothing to sell yet. Crops, fruit and fish all fetch gold here.', 'Bạn chưa có gì để bán. Nông sản, trái cây và cá đều bán được ở đây.')}</p>
            )}
          </Detail>
        </div>
          )}
        </>
      )}

      {tab === 'forge' && !closed && (
        <>
          <Section title={tr('Weapons', 'Vũ khí')}>
            <div className="note-row">
              {WEAPONS.map((w) => {
                const level = save.weaponLevels?.[w] ?? 1;
                const cost = getWeaponUpgradeCost(level);
                const ore = getForgeOre(level);
                const lacksOre = ore !== null && (save.ores?.[ore.ore] ?? 0) < ore.qty;
                const maxed = level >= MAX_WEAPON_LEVEL;
                const gain = getWeaponDamageBonus(level + 1) - getWeaponDamageBonus(level);
                return (
                  <div key={w} className="note good">
                    <span className="good-art"><WeaponGlyph weapon={w} /></span>
                    <b>{getWeaponLabel(w, lang)} Lv.{level}</b>
                    <span className="text-soft mb-2 text-[13px]">
                      {maxed ? tr('Highest level', 'Đã đạt cấp tối đa') : tr(`Next level: +${gain} damage`, `Cấp sau: +${gain} sát thương`)}
                    </span>
                    {!maxed && ore && (
                      <span className={`mb-2 flex items-center justify-center gap-1.5 tabular-nums ${lacksOre ? 'text-[#A8322A]' : ''}`}>
                        <PixelItemIcon kind={ore.ore} className="h-6 w-6" /> {tr(...ORES[ore.ore].name)} {Math.min(ore.qty, save.ores?.[ore.ore] ?? 0)}/{ore.qty}
                      </span>
                    )}
                    <div className="mt-auto grid w-full gap-1.5">
                      {!maxed && (
                        <button
                          type="button"
                          className="btn btn-main"
                          disabled={save.gold < cost.gold || save.dust < cost.dust || lacksOre}
                          onClick={() => onUpgradeWeapon(w)}
                          aria-label={`${tr('Upgrade', 'Nâng cấp')} ${getWeaponLabel(w, lang)}`}
                        >
                          {tr('Upgrade', 'Nâng')} <Price gold={cost.gold} dust={cost.dust} have={purse} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn"
                        disabled={getHeld(save).id === w}
                        onClick={() => {
                          sfx.pickup();
                          onUpdate({ ...save, ...holdWeapon(save, w) });
                        }}
                      >
                        {getHeld(save).id === w ? tr('In hand', 'Đang cầm') : tr('Use', 'Dùng')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Section>
          <Section title={tr('Made to order', 'Đặt Bram rèn')}>
            <div className="note-row">
              {WEAPON_IDS.map((id) => {
                const { forge, name, family } = ARMS[id];
                if (!forge) return null;
                const owned = ownsWeapon(save, id);
                const have = save.ores?.[forge.ore] ?? 0;
                return (
                  <div key={id} className="note good sm:max-w-[17rem]">
                    <span className="good-art"><WeaponGlyph weapon={id} /></span>
                    <b>{tr(...name)}</b>
                    <span className="text-soft mb-2 text-[13px]">
                      {tr(...forge.note)} {tr(`Shares its level with the ${getWeaponLabel(family, 'en').toLowerCase()}.`, `Chung cấp với ${getWeaponLabel(family, 'vi').toLowerCase()}.`)}
                    </span>
                    {!owned && <Needs lang={lang} items={[{ id: forge.ore, icon: forge.ore, name: tr(...ORES[forge.ore].name), have, need: forge.qty }]} />}
                    <div className="mt-auto grid w-full gap-1.5">
                      {owned ? (
                        <button
                          type="button"
                          className="btn"
                          disabled={getHeld(save).id === id}
                          onClick={() => {
                            sfx.pickup();
                            onUpdate({ ...save, ...holdWeapon(save, id) });
                          }}
                        >
                          {getHeld(save).id === id ? tr('In hand', 'Đang cầm') : tr('Use', 'Dùng')}
                        </button>
                      ) : (
                        <button type="button" className="btn btn-main" disabled={save.gold < forge.gold || have < forge.qty} onClick={() => onForgeWeapon(id)}>
                          {tr('Order it', 'Đặt rèn')} <Price gold={forge.gold} have={purse} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Section>
          <Section title={tr('Ropes', 'Dây trói thú')}>
            <div className="note-row">
              {ROPE_RECIPES.map((recipe) => {
                const rope = ROPES[recipe.kind];
                return (
                  <div key={recipe.kind} className="note good">
                    <span className="good-art"><PixelItemIcon kind={rope.icon} /></span>
                    <b>{tr(...rope.name)}</b>
                    <span className="text-[13px]">
                      {ROPE_NOTES[recipe.kind].map((n) => <span key={n[0]} className="block">{tr(...n)}</span>)}
                    </span>
                    <span className="text-soft mb-2 text-[13px]">{tr(`You have ${countRopes(save, recipe.kind)}`, `Đang có ${countRopes(save, recipe.kind)}`)}</span>
                    <div className="mt-auto w-full">
                      <div className="mb-2 text-left">
                        <Needs lang={lang} items={listNeeds(save, recipe).map((n) => ({ ...n, icon: n.id, name: n.id === 'rope_leather' ? tr(...ROPES.silver.name) : getThingName(n.id, lang) }))} />
                      </div>
                      <button
                        type="button"
                        className="btn btn-main w-full"
                        disabled={!canMakeRope(save, recipe)}
                        onClick={() => {
                          sfx.upgrade();
                          onUpdate(makeRope(save, recipe));
                          flash(tr(`+1 ${rope.name[0]}`, `+1 ${rope.name[1]}`));
                        }}
                        aria-label={`${tr('Make', 'Làm')} ${tr(...rope.name)}`}
                      >
                        {tr('Make', 'Làm')} <Price gold={recipe.gold} dust={recipe.dust} have={purse} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Section>
          <Section title={tr('Relic weapons', 'Thần khí')}>
            <div className="note-row">
              {RELICS.map((id) => {
                const relic = RELIC_WEAPONS[id];
                const unlocked = (save.unlockedRelics ?? []).includes(id);
                const equipped = save.equippedRelic?.[relic.weapon] === id;
                const needs = Object.entries(relic.materials) as Array<[BossMaterialId, number]>;
                const ready = save.gold >= relic.goldCost && needs.every(([m, n]) => (save.bossMaterials?.[m] ?? 0) >= n);
                return (
                  <div key={id} className="note good">
                    <span className="good-art"><WeaponGlyph weapon={`relic_${relic.weapon}`} /></span>
                    <b>{tr(relic.name, relic.nameVi)}</b>
                    <span className="text-[13px]">+{relic.dmgBonus} {tr('damage', 'sát thương')}, +{relic.critBonus}% {tr('crit', 'chí mạng')}</span>
                    <span className="text-soft mb-2 text-[13px]">{tr(relic.passiveText, relic.passiveTextVi)}</span>
                    <div className="mt-auto w-full">
                      {!unlocked && (
                        <div className="mb-2 text-left">
                          <Needs lang={lang} items={needs.map(([m, need]) => ({
                            id: m, icon: m, need, have: save.bossMaterials?.[m] ?? 0, name: tr(BOSS_MATERIAL_META[m].name, BOSS_MATERIAL_META[m].nameVi),
                          }))} />
                        </div>
                      )}
                      {unlocked ? (
                        <button type="button" className="btn w-full" onClick={() => onEquipRelic(relic.weapon, equipped ? null : id)}>
                          {equipped ? tr('Take off', 'Tháo') : tr('Equip', 'Trang bị')}
                        </button>
                      ) : (
                        <button type="button" className="btn btn-main w-full" disabled={!ready} onClick={() => onCraftRelic(id)} aria-label={`${tr('Forge', 'Rèn')} ${tr(relic.name, relic.nameVi)}`}>
                          {tr('Forge', 'Rèn')} <Price gold={relic.goldCost} have={purse} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-soft mt-3 text-sm">
              {MATERIALS.map((id) => {
                const m = BOSS_MATERIAL_META[id];
                return tr(`${m.name}: from ${m.source}.`, `${m.nameVi}: hạ ${loc(m.source)}.`);
              }).join(' ')}
            </p>
          </Section>
        </>
      )}

      {tab === 'kitchen' && (
        <>
          <p className="mb-3">
            {save.activeMealBuff
              ? tr(
                  `You ate ${COOKING_RECIPES.find((r) => r.id === save.activeMealBuff?.recipeId)?.name}. ${Math.ceil(save.activeMealBuff.remainingSec)}s left.`,
                  `Bạn đã ăn ${loc(COOKING_RECIPES.find((r) => r.id === save.activeMealBuff?.recipeId)?.name ?? '')}, còn ${Math.ceil(save.activeMealBuff.remainingSec)} giây.`
                )
              : tr('One meal works at a time.', 'Mỗi lần chỉ một món có tác dụng.')}
          </p>
          <div className="note-row" style={{ '--note': '290px' } as CSSProperties}>
            {COOKING_RECIPES.map((recipe) => {
              const ingredients = ingredientsOf(recipe);
              const ready = ingredients.every((i) => i.have >= i.need);
              return (
                <div key={recipe.id} className="note flex gap-3">
                  <span className="good-art shrink-0"><PixelItemIcon kind={recipe.id} /></span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <b className="leading-tight">{loc(recipe.name)}</b>
                    <span className="text-soft mb-1.5 text-[13px]">{loc(recipe.desc)}, {tr(`${recipe.durationSec}s`, `${recipe.durationSec} giây`)}</span>
                    <Needs lang={lang} items={ingredients.map((i) => ({ ...i, icon: i.id, name: loc(i.name) }))} />
                    <button type="button" className="btn btn-main mt-2" disabled={!ready} onClick={() => onCookRecipe(recipe.id)}>
                      {tr('Cook', 'Nấu')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {tab === 'home' && (
        <div className="note-row" style={{ '--note': '290px' } as CSSProperties}>
          <div className="note good">
            <img src={cottageUrl} alt="" className="item-art w-[228px] max-w-full" />
            <h3 className="font-display text-2xl leading-none">{loc(COTTAGE_UPGRADES[save.cottageLevel - 1].name)}</h3>
            <p className="text-soft mb-3">{loc(COTTAGE_UPGRADES[save.cottageLevel - 1].bonus)}</p>
            <button
              type="button"
              className="btn"
              onClick={() => {
                onSleep();
                onClose();
              }}
            >
              {tr('Sleep until morning', 'Ngủ tới sáng')}
            </button>
          </div>
          <div className="note good">
            <span className="good-art"><PixelItemIcon kind="saddle" /></span>
            <b>{tr('Saddle', 'Yên cưỡi')}</b>
            <p className="text-soft mb-3 text-[13px]">{fillKeys(tr('To ride a big pet that knows you well ({ride}). Fits all of them.', 'Để cưỡi con thú cỡ lớn đã thân với bạn ({ride}). Con nào cũng vừa.'))}</p>
            {save.saddle ? (
              <b className="mt-auto">{tr('You have one', 'Bạn có rồi')}</b>
            ) : (
              <>
                <p className="mb-1.5 text-sm">{tr(`Needs ${SADDLE.wool} wool, you have ${save.wool ?? 0}`, `Cần ${SADDLE.wool} len, có ${save.wool ?? 0}`)}</p>
                <button
                  type="button"
                  className="btn btn-main"
                  disabled={save.gold < SADDLE.gold || (save.wool ?? 0) < SADDLE.wool}
                  onClick={() => {
                    sfx.levelUp();
                    onUpdate({ ...save, gold: save.gold - SADDLE.gold, wool: (save.wool ?? 0) - SADDLE.wool, saddle: true });
                  }}
                >
                  {tr('Have it made', 'Đặt đóng')} <Price gold={SADDLE.gold} have={purse} />
                </button>
              </>
            )}
          </div>
          <div className="note good">
            <span className="good-art"><PixelItemIcon kind="axe" /></span>
            <b>{tr('Axe', 'Rìu')}</b>
            <p className="text-soft mb-3 text-[13px]">
              {tr('For trees out in the woods. Not one in the village, those are ours. Put a seed in the stump and it is back in 3 days.', 'Để chặt cây ngoài rừng. Cây trong làng thì đừng đụng, của chung đó. Gieo hạt vào gốc, 3 ngày sau là có lại.')}
            </p>
            {save.axe ? (
              <b className="mt-auto">{tr('You have it', 'Bạn đang giữ')}</b>
            ) : (
              <button
                type="button"
                className="btn btn-main"
                onClick={() => {
                  sfx.levelUp();
                  onUpdate({ ...save, axe: true });
                  flash(fillKeys(tr('Stand by a tree and press {use}', 'Tới gần cây rồi bấm {use} để chặt')));
                }}
              >
                {tr('Borrow it', 'Mượn rìu')}
              </button>
            )}
          </div>
          <div className="note good">
            <span className="good-art"><PixelItemIcon kind="juice_apple" /></span>
            <b>{tr('Fruit press', 'Máy ép')}</b>
            <p className="text-soft mb-3 text-[13px]">{tr('Stands below your field. Three of a fruit make a bottle that sells for half as much again.', 'Đặt phía dưới ruộng. Ba trái cùng loại ép ra một chai, bán được gấp rưỡi.')}</p>
            {save.press ? (
              <b className="mt-auto">{tr('It stands below your field', 'Đang ở phía dưới ruộng')}</b>
            ) : (
              <>
                <div className="mb-2 text-left">
                  <Needs lang={lang} items={[{ id: 'pine', icon: 'wood_pine', name: tr(...WOODS.pine.wood), have: countWood(save, 'pine'), need: PRESS_COST.pine }]} />
                </div>
                <button
                  type="button"
                  className="btn btn-main"
                  disabled={save.gold < PRESS_COST.gold || countWood(save, 'pine') < PRESS_COST.pine}
                  onClick={() => {
                    sfx.levelUp();
                    onUpdate({ ...save, gold: save.gold - PRESS_COST.gold, wood: payWood(save, { pine: PRESS_COST.pine }), press: { juice: null, left: 0, done: 0, ready: 0 } });
                    flash(tr('Otto put it by the path below your field', 'Otto dựng xong rồi, ở cạnh lối đi phía dưới ruộng'));
                  }}
                >
                  {tr('Have it built', 'Đặt đóng')} <Price gold={PRESS_COST.gold} have={purse} />
                </button>
              </>
            )}
          </div>
          {YARD_IDS.map((id) => {
            const { name, about, gold, wood, makes } = YARD[id];
            return (
              <div key={id} className="note good">
                <span className="good-art"><PixelItemIcon kind={`yard_${id}`} /></span>
                <b>{tr(...name)}</b>
                <p className="text-soft mb-3 text-[13px]">{tr(...about)} {countYard(save, id) > 0 && tr(`You carry ${countYard(save, id)}.`, `Trong túi đang có ${countYard(save, id)}.`)}</p>
                <div className="mb-2 text-left">
                  <Needs lang={lang} items={WOOD_IDS.filter((w) => wood[w]).map((w) => ({ id: w, icon: `wood_${w}` as const, name: tr(...WOODS[w].wood), have: countWood(save, w), need: wood[w]! }))} />
                </div>
                <button
                  type="button"
                  className="btn btn-main"
                  disabled={save.gold < gold || !hasWood(save, wood)}
                  onClick={() => {
                    sfx.upgrade();
                    onUpdate({ ...save, gold: save.gold - gold, wood: payWood(save, wood), yardStock: addYard(save, id, makes) });
                    flash(tr('In your bag. Take it out where you want it.', 'Để trong túi rồi đó, ra ngoài mở túi là đặt được'));
                  }}
                >
                  {tr('Have it made', 'Đặt đóng')} <Price gold={gold} have={purse} />
                </button>
              </div>
            );
          })}
          <ol className="note home-steps">
            {COTTAGE_UPGRADES.map((home) => (
              <li key={home.level} className={home.level > save.cottageLevel + 1 ? 'opacity-60' : ''}>
                <span className="home-step" data-done={home.level <= save.cottageLevel || undefined}>{home.level}</span>
                <div className="min-w-0 flex-1">
                  <b>{loc(home.name)}</b>
                  <p className="text-soft text-[13px]">{loc(home.bonus)}</p>
                  {home === nextHome && home.wood && (
                    <Needs lang={lang} items={WOOD_IDS.filter((id) => home.wood?.[id]).map((id) => ({ id, icon: `wood_${id}` as const, name: tr(...WOODS[id].wood), have: countWood(save, id), need: home.wood![id]! }))} />
                  )}
                  {home === nextHome && (
                    <button
                      type="button"
                      className="btn btn-main mt-1.5"
                      disabled={save.gold < home.cost || !hasWood(save, home.wood)}
                      aria-label={`${tr('Build', 'Xây')} ${loc(home.name)}`}
                      onClick={() => {
                        sfx.levelUp();
                        onUpdate({ ...save, gold: save.gold - home.cost, wood: payWood(save, home.wood), cottageLevel: home.level });
                      }}
                    >
                      {tr('Build', 'Xây')} <Price gold={home.cost} have={purse} />
                    </button>
                  )}
                </div>
                {home.level === save.cottageLevel && <b className="text-sm">{tr('You live here', 'Đang ở')}</b>}
              </li>
            ))}
          </ol>
        </div>
      )}

      {tab === 'quests' && (
        <>
        <Section title={tr('The hearth', 'Chuyện bếp lửa')}>
          <ol className="grid gap-2">
            {CHAPTERS.slice(0, (getStoryStep(save)?.chapter ?? CHAPTERS.length - 1) + 1).map((c, i) => {
              const now = getStoryStep(save)?.chapter === i;
              return (
                <li key={c.name[0]} className={`note ${now ? '' : 'opacity-75'}`}>
                  <b className="block">{tr(`Chapter ${i + 1}: ${c.name[0]}`, `Chương ${i + 1}: ${c.name[1]}`)}</b>
                  {now ? getStoryLine(save, lang === 'vi') : tr(...c.told)}
                </li>
              );
            })}
          </ol>
        </Section>
        <Section title={tr(`Day ${save.dayCount}`, `Ngày ${save.dayCount}`)} aside={<span className="text-soft text-sm">{tr('New quests every morning', 'Mỗi sáng có việc mới')}</span>}>
          <div className="note-row">
            {save.dailyQuests.map((q) => {
              const icon = QUEST_ICON[q.kind];
              const done = q.progress >= q.target;
              return (
                <div key={q.id} className="note good">
                  <span className="good-art">{icon === 'sword' ? <WeaponGlyph weapon="sword" /> : <PixelItemIcon kind={icon} />}</span>
                  <b>{getQuestTitle(q.kind, lang)}</b>
                  <div className="hud-bar my-1 h-4 w-full">
                    <div className="h-full bg-[#7FA848]" style={{ width: `${Math.min(100, (q.progress / q.target) * 100)}%` }} />
                  </div>
                  <span className="tabular-nums">{q.progress}/{q.target}</span>
                  <span className="mb-2 flex flex-wrap items-center justify-center gap-2.5 font-bold">
                    <Price gold={q.rewardGold} dust={q.rewardDust} />
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <PixelItemIcon kind="rope_hemp" className="h-5 w-5" />
                      {q.rewardOrbs}
                    </span>
                  </span>
                  {q.claimed ? (
                    <span className="text-soft mt-auto min-h-9 font-bold">{tr('Claimed', 'Đã nhận')}</span>
                  ) : (
                    <button type="button" className="btn btn-main" disabled={!done} onClick={() => onClaimQuest(q.id)}>
                      {done ? tr('Claim', 'Nhận') : tr('Not done yet', 'Chưa xong')}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </Section>
        <Section title={tr('For friends', 'Chuyện trong xóm')} aside={<span className="text-soft text-sm tabular-nums">{getDoneFavors(save).length}/{Object.keys(FAVORS).length}</span>}>
          {getOpenFavors(save).length + getDoneFavors(save).length === 0 && (
            <p className="text-soft">{tr('People ask for more once you are close. Three hearts will do.', 'Thân rồi người ta mới nhờ. Được ba tim là có chuyện để nghe.')}</p>
          )}
          <ul className="grid gap-2">
            {[...getOpenFavors(save), ...getDoneFavors(save)].map((id) => {
              const done = save.favors?.[id]?.done;
              return (
                <li key={id} className={`note ${done ? 'opacity-75' : ''}`}>
                  <b className="block">{TOWN_NPCS.find((n) => n.id === id)?.name}: {tr(...FAVORS[id].title)}</b>
                  {done ? tr(...FAVORS[id].thanks) : getFavorLine(save, id, lang === 'vi')}
                </li>
              );
            })}
          </ul>
        </Section>
        </>
      )}
    </Panel>
  );
}
