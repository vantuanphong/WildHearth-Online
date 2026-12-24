import { useState } from 'react';
import { sfx } from '../game/audio';
import { localize } from '../game/content';
import {
  BOSS_MATERIAL_META, CARD_ACTIONS, COOKING_RECIPES, COTTAGE_UPGRADES, CROP_META, CookingRecipe, FISH_META,
  MAX_WEAPON_LEVEL, RELIC_WEAPONS, TIER_META, generateCard, getWeaponDamageBonus, getWeaponUpgradeCost,
} from '../game/data';
import { FRUITS, FRUIT_META, readFruits } from '../game/fruit';
import { getQuestTitle, getWeaponLabel, t } from '../game/i18n';
import { BossMaterialId, CookingRecipeId, CropId, DailyQuestKind, FishId, FruitId, PlayerSave, RelicWeaponId, WeaponType } from '../game/types';
import { PixelItemIcon, PixelItemKind, WeaponGlyph } from './CardArt';
import { HudIcon } from './HudIcons';
import { Panel, Price, Row, Section, useNotice } from './Panel';

export type TownTab = 'market' | 'forge' | 'kitchen' | 'home' | 'quests';

/** Which tab each way into the village screen starts on. */
export const TOWN_TAB: Record<string, TownTab> = {
  shop: 'market', forge: 'forge', kitchen: 'kitchen', home: 'home', quests: 'quests',
};

interface TownModalProps {
  save: PlayerSave;
  initialTab?: TownTab;
  onUpdate: (next: PlayerSave) => void;
  onSleep: () => void;
  onClose: () => void;
  onClaimQuest: (questId: string) => void;
  onUpgradeWeapon: (weapon: WeaponType) => void;
  onCookRecipe: (recipeId: CookingRecipeId) => void;
  onCraftRelic: (relicId: RelicWeaponId) => void;
  onEquipRelic: (weapon: WeaponType, relicId: RelicWeaponId | null) => void;
}

const WEAPONS: WeaponType[] = ['sword', 'bow', 'staff'];
const CROPS = Object.keys(CROP_META) as CropId[];
const FISHES = Object.keys(FISH_META) as FishId[];
const RELICS = Object.keys(RELIC_WEAPONS) as RelicWeaponId[];
const MATERIALS = Object.keys(BOSS_MATERIAL_META) as BossMaterialId[];

const QUEST_ICON: Record<DailyQuestKind, PixelItemKind | 'sword'> = {
  defeat_monsters: 'sword',
  harvest_crops: 'moon_berry',
  catch_fish: 'golden_carp',
};

export function TownModal({
  save, initialTab = 'market', onUpdate, onSleep, onClose, onClaimQuest, onUpgradeWeapon, onCookRecipe, onCraftRelic, onEquipRelic,
}: TownModalProps) {
  const lang = save.language ?? 'en';
  const tr = (en: string, vi: string) => t(lang, en, vi);
  const loc = (text: string) => localize(text, lang);
  const [tab, setTab] = useState<TownTab>(initialTab);
  const [notice, flash] = useNotice();
  const purse = { gold: save.gold, dust: save.dust };

  const buy = (cost: number, apply: (s: PlayerSave) => PlayerSave) => {
    if (save.gold < cost) return;
    sfx.pickup();
    onUpdate(apply({ ...save, gold: save.gold - cost }));
  };

  const buyCard = () => {
    const card = generateCard();
    buy(75, (s) => ({ ...s, cards: [...s.cards, card] }));
    flash(`${loc(CARD_ACTIONS[card.actionId].name)}, ${loc(TIER_META[card.tier].name).toLowerCase()}`);
  };

  const goods = [
    ...CROPS.map((id) => ({ id, field: 'harvested' as const, meta: CROP_META[id], qty: save.harvested[id] ?? 0 })),
    ...FRUITS.map((id) => ({ id, field: 'fruits' as const, meta: FRUIT_META[id], qty: save.fruits?.[id] ?? 0 })),
    ...FISHES.map((id) => ({ id, field: 'fishCaught' as const, meta: FISH_META[id], qty: save.fishCaught[id] ?? 0 })),
  ].filter((g) => g.qty > 0);
  const worth = (list: typeof goods) => list.reduce((sum, g) => sum + g.qty * g.meta.sellPrice, 0);

  const sell = (list: typeof goods) => {
    const harvested = { ...save.harvested };
    const fishCaught = { ...save.fishCaught };
    const fruits = readFruits(save.fruits);
    for (const g of list) {
      if (g.field === 'harvested') harvested[g.id as CropId] = 0;
      else if (g.field === 'fruits') fruits[g.id as FruitId] = 0;
      else fishCaught[g.id as FishId] = 0;
    }
    sfx.pickup();
    onUpdate({ ...save, gold: save.gold + worth(list), harvested, fruits, fishCaught });
    flash(tr(`+${worth(list)} gold`, `+${worth(list)} vàng`));
  };

  const ingredientsOf = (recipe: CookingRecipe) => [
    ...(Object.entries(recipe.crops) as Array<[CropId, number]>).map(([id, need]) => ({
      id, need, name: CROP_META[id].name, have: save.harvested[id] ?? 0,
    })),
    ...(Object.entries(recipe.fish) as Array<[FishId, number]>).map(([id, need]) => ({
      id, need, name: FISH_META[id].name, have: save.fishCaught[id] ?? 0,
    })),
  ];

  const nextHome = COTTAGE_UPGRADES[save.cottageLevel] ?? null;
  const readyQuests = save.dailyQuests.filter((q) => q.progress >= q.target && !q.claimed).length;

  const shopItems: Array<{ id: string; icon: PixelItemKind; name: string; detail: string; cost: number; buy: () => void }> = [
    {
      id: 'orb', icon: 'heart_orb', cost: 30,
      name: tr('3 Heart Orbs', '3 Cầu Tim'),
      detail: tr(`You have ${save.heartOrbs}`, `Đang có ${save.heartOrbs}`),
      buy: () => buy(30, (s) => ({ ...s, heartOrbs: s.heartOrbs + 3 })),
    },
    {
      id: 'potion', icon: 'potion', cost: 25,
      name: tr('2 potions', '2 bình máu'),
      detail: tr(`You have ${save.potions}`, `Đang có ${save.potions}`),
      buy: () => buy(25, (s) => ({ ...s, potions: s.potions + 2 })),
    },
    {
      id: 'seed', icon: 'moon_berry', cost: 18,
      name: tr('2 Moon Berry seeds', '2 hạt Dâu Trăng'),
      detail: tr(`You have ${save.seeds.moon_berry ?? 0}`, `Đang có ${save.seeds.moon_berry ?? 0}`),
      buy: () => buy(18, (s) => ({ ...s, seeds: { ...s.seeds, moon_berry: (s.seeds.moon_berry ?? 0) + 2 } })),
    },
    {
      id: 'card', icon: 'card_pack', cost: 75,
      name: tr('Skill card', 'Thẻ kỹ năng'),
      detail: tr('A random one', 'Ngẫu nhiên'),
      buy: buyCard,
    },
  ];

  return (
    <Panel
      title={tr('Hearthwood Village', 'Làng Lửa Ấm')}
      lang={lang}
      purse={purse}
      tabs={[
        { id: 'market', label: tr('Market', 'Chợ') },
        { id: 'forge', label: tr('Forge', 'Lò rèn') },
        { id: 'kitchen', label: tr('Kitchen', 'Bếp') },
        { id: 'home', label: tr('Home', 'Nhà') },
        { id: 'quests', label: tr('Quests', 'Nhiệm vụ'), count: readyQuests },
      ]}
      tab={tab}
      onTab={setTab}
      notice={notice}
      onClose={onClose}
    >
      {tab === 'market' && (
        <div className="grid gap-x-10 md:grid-cols-2">
          <Section title={tr('Buy', 'Mua')}>
            <ul>
              {shopItems.map((item) => (
                <Row key={item.id} icon={<PixelItemIcon kind={item.icon} />} name={item.name} detail={item.detail}>
                  <button type="button" className="btn" disabled={save.gold < item.cost} onClick={item.buy} aria-label={`${tr('Buy', 'Mua')} ${item.name}`}>
                    <Price gold={item.cost} have={purse} />
                  </button>
                </Row>
              ))}
            </ul>
          </Section>
          <Section
            title={tr('Sell', 'Bán')}
            aside={
              goods.length > 1 && (
                <button type="button" className="btn btn-main" onClick={() => sell(goods)}>
                  {tr('Sell all', 'Bán hết')} <Price gold={worth(goods)} />
                </button>
              )
            }
          >
            {goods.length === 0 ? (
              <p className="text-soft border-t border-[#C9A56B] py-3">
                {tr('Your bag is empty. Mina buys crops and fish.', 'Túi đang trống. Mina mua nông sản và cá.')}
              </p>
            ) : (
              <ul>
                {goods.map((g) => (
                  <Row
                    key={g.id}
                    icon={<PixelItemIcon kind={g.id} />}
                    name={`${loc(g.meta.name)} ×${g.qty}`}
                    detail={tr(`${g.meta.sellPrice} gold each`, `${g.meta.sellPrice} vàng mỗi cái`)}
                  >
                    <button type="button" className="btn" onClick={() => sell([g])} aria-label={`${tr('Sell', 'Bán')} ${loc(g.meta.name)}`}>
                      <Price gold={worth([g])} />
                    </button>
                  </Row>
                ))}
              </ul>
            )}
          </Section>
        </div>
      )}

      {tab === 'forge' && (
        <>
          <Section title={tr('Weapons', 'Vũ khí')}>
            <ul>
              {WEAPONS.map((w) => {
                const level = save.weaponLevels?.[w] ?? 1;
                const cost = getWeaponUpgradeCost(level);
                const maxed = level >= MAX_WEAPON_LEVEL;
                const gain = getWeaponDamageBonus(level + 1) - getWeaponDamageBonus(level);
                return (
                  <Row
                    key={w}
                    icon={<WeaponGlyph weapon={w} className="h-7 w-7" />}
                    name={`${getWeaponLabel(w, lang)} Lv.${level}`}
                    detail={
                      maxed
                        ? tr('Highest level', 'Đã đạt cấp tối đa')
                        : tr(`Next level: +${gain} damage`, `Cấp sau: +${gain} sát thương`)
                    }
                  >
                    {save.weapon !== w && (
                      <button
                        type="button"
                        className="btn"
                        onClick={() => {
                          sfx.pickup();
                          onUpdate({ ...save, weapon: w });
                        }}
                      >
                        {tr('Use', 'Dùng')}
                      </button>
                    )}
                    {!maxed && (
                      <button
                        type="button"
                        className="btn btn-main"
                        disabled={save.gold < cost.gold || save.dust < cost.dust}
                        onClick={() => onUpgradeWeapon(w)}
                        aria-label={`${tr('Upgrade', 'Nâng cấp')} ${getWeaponLabel(w, lang)}`}
                      >
                        <Price gold={cost.gold} dust={cost.dust} have={purse} />
                      </button>
                    )}
                  </Row>
                );
              })}
            </ul>
          </Section>
          <Section title={tr('Relic weapons', 'Thần khí')}>
            <p className="text-soft mb-2 text-sm">
              {MATERIALS.map((id) => {
                const m = BOSS_MATERIAL_META[id];
                return `${tr(m.name, m.nameVi)} ×${save.bossMaterials?.[id] ?? 0} (${loc(m.source)})`;
              }).join(', ')}
            </p>
            <ul>
              {RELICS.map((id) => {
                const relic = RELIC_WEAPONS[id];
                const unlocked = (save.unlockedRelics ?? []).includes(id);
                const equipped = save.equippedRelic?.[relic.weapon] === id;
                const needs = Object.entries(relic.materials) as Array<[BossMaterialId, number]>;
                const ready = save.gold >= relic.goldCost && needs.every(([m, n]) => (save.bossMaterials?.[m] ?? 0) >= n);
                return (
                  <Row
                    key={id}
                    icon={<WeaponGlyph weapon={relic.weapon} className="h-7 w-7" />}
                    name={tr(relic.name, relic.nameVi)}
                    detail={
                      <>
                        +{relic.dmgBonus} {tr('damage', 'sát thương')}, +{relic.critBonus}% {tr('crit', 'chí mạng')}. {tr(relic.passiveText, relic.passiveTextVi)}.
                        {!unlocked && (
                          <span className="block">
                            {tr('Needs', 'Cần')}{' '}
                            {needs.map(([m, n]) => `${n} ${tr(BOSS_MATERIAL_META[m].name, BOSS_MATERIAL_META[m].nameVi)}`).join(', ')}
                          </span>
                        )}
                      </>
                    }
                  >
                    {unlocked ? (
                      <button type="button" className="btn" onClick={() => onEquipRelic(relic.weapon, equipped ? null : id)}>
                        {equipped ? tr('Take off', 'Tháo') : tr('Equip', 'Trang bị')}
                      </button>
                    ) : (
                      <button type="button" className="btn btn-main" disabled={!ready} onClick={() => onCraftRelic(id)} aria-label={`${tr('Forge', 'Rèn')} ${tr(relic.name, relic.nameVi)}`}>
                        <Price gold={relic.goldCost} have={purse} />
                      </button>
                    )}
                  </Row>
                );
              })}
            </ul>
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
          <ul>
            {COOKING_RECIPES.map((recipe) => {
              const ingredients = ingredientsOf(recipe);
              const ready = ingredients.every((i) => i.have >= i.need);
              return (
                <Row
                  key={recipe.id}
                  icon={<PixelItemIcon kind={ingredients[0].id} />}
                  name={loc(recipe.name)}
                  detail={
                    <>
                      {loc(recipe.desc)}, {tr(`${recipe.durationSec}s`, `${recipe.durationSec} giây`)}
                      <span className="mt-1 flex flex-wrap gap-x-3">
                        {ingredients.map((i) => (
                          <span key={i.id} className={`inline-flex items-center gap-1 tabular-nums ${i.have < i.need ? 'text-short' : ''}`}>
                            <PixelItemIcon kind={i.id} className="h-4 w-4" />
                            {loc(i.name)} {i.have}/{i.need}
                          </span>
                        ))}
                      </span>
                    </>
                  }
                >
                  <button type="button" className="btn btn-main" disabled={!ready} onClick={() => onCookRecipe(recipe.id)}>
                    {tr('Cook', 'Nấu')}
                  </button>
                </Row>
              );
            })}
          </ul>
        </>
      )}

      {tab === 'home' && (
        <>
          <Section
            title={tr('Home', 'Nhà')}
            aside={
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
            }
          >
            <ul>
              {COTTAGE_UPGRADES.map((home) => (
                <Row
                  key={home.level}
                  icon={
                    <span className={home.level > save.cottageLevel ? 'brightness-0 opacity-40' : ''}>
                      <HudIcon name="house" className="h-7 w-7" />
                    </span>
                  }
                  name={loc(home.name)}
                  detail={loc(home.bonus)}
                >
                  {home.level === save.cottageLevel && <span className="text-sm font-bold">{tr('You live here', 'Đang ở')}</span>}
                  {home === nextHome && (
                    <button
                      type="button"
                      className="btn btn-main"
                      disabled={save.gold < home.cost}
                      aria-label={`${tr('Build', 'Xây')} ${loc(home.name)}`}
                      onClick={() => {
                        sfx.levelUp();
                        onUpdate({ ...save, gold: save.gold - home.cost, cottageLevel: home.level });
                      }}
                    >
                      <Price gold={home.cost} have={purse} />
                    </button>
                  )}
                </Row>
              ))}
            </ul>
          </Section>
        </>
      )}

      {tab === 'quests' && (
        <Section title={tr(`Day ${save.dayCount}`, `Ngày ${save.dayCount}`)}>
          <ul>
            {save.dailyQuests.map((q) => {
              const icon = QUEST_ICON[q.kind];
              const done = q.progress >= q.target;
              return (
                <Row
                  key={q.id}
                  icon={icon === 'sword' ? <WeaponGlyph weapon="sword" className="h-7 w-7" /> : <PixelItemIcon kind={icon} />}
                  name={`${getQuestTitle(q.kind, lang)} ${q.progress}/${q.target}`}
                  detail={
                    <span className="mt-0.5 inline-flex items-center gap-2.5">
                      <Price gold={q.rewardGold} dust={q.rewardDust} />
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <PixelItemIcon kind="heart_orb" className="h-4 w-4" />
                        {q.rewardOrbs}
                      </span>
                    </span>
                  }
                >
                  {q.claimed ? (
                    <span className="text-soft text-sm font-bold">{tr('Claimed', 'Đã nhận')}</span>
                  ) : (
                    <button type="button" className="btn btn-main" disabled={!done} onClick={() => onClaimQuest(q.id)}>
                      {tr('Claim', 'Nhận')}
                    </button>
                  )}
                </Row>
              );
            })}
          </ul>
          <p className="text-soft mt-3 text-sm">{tr('New quests arrive every morning.', 'Mỗi sáng có nhiệm vụ mới.')}</p>
        </Section>
      )}
    </Panel>
  );
}
