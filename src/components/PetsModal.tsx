import { ReactNode, useState } from 'react';
import { sfx } from '../game/audio';
import { getVariantName } from '../game/bestiary';
import { localize } from '../game/content';
import {
  CROP_META, FISH_META, MONSTER_HABITATS, MONSTER_META, PET_EVOLUTION_REQUIREMENTS, PET_EVOLVED_META,
} from '../game/data';
import { FRUITS } from '../game/fruit';
import { t } from '../game/i18n';
import { GUIDE_GOAL, GUIDE_GOLD, claimGuide, isGuideReady } from '../game/ropes';
import { FoodChoice } from '../game/petFood';
import {
  FAVOURITE_FOOD, SIZES, TEAM_SIZE, TRAITS, canPart, feedPet, getMealBond, getMealsLeft, getPenRoom, getPetHp, getPetMaxHp, getPetPrice,
  getPetXpNeeded, getReleaseDust, getTeam, isResting, joinTeam, leaveTeam, partWith,
} from '../game/pets';
import {
  JOBS, TROUGH_ROOM, emptyChest, fillTrough, getBelly, getMealsIn, getStars, getWorkRoom, getWorkers, listBox, setWorking,
} from '../game/petWork';
import { getThingName } from '../game/things';
import { CaughtPet, CropId, FishId, PetSpecies, PlayerSave } from '../game/types';
import { fillKeys } from '../game/settings';
import { TOWN_NPCS } from '../game/village';
import { PixelItemIcon } from './CardArt';
import { Keeper } from './Counter';
import { Detail, Panel, Price, useNotice } from './Panel';
import { MOUNTS, whyNotRide } from '../game/riding';
import { RARITY } from '../game/taming';
import { PixelPortrait } from './PixelPortrait';

type Tab = 'team' | 'work' | 'pen' | 'guide';

interface PetsModalProps {
  save: PlayerSave;
  /** The villager being talked to, if any. */
  host?: string | null;
  onUpdate: (next: PlayerSave) => void;
  onEvolvePet: (petUid: string) => void;
  /** Gets on the active pet, or off it. */
  onRide: () => void;
  onClose: () => void;
}

const CROPS = Object.keys(CROP_META) as CropId[];
const FISHES = Object.keys(FISH_META) as FishId[];
const SPECIES = Object.keys(JOBS) as PetSpecies[];

function Bar({ label, value, most, color }: { label: string; value: number; most: number; color: string }) {
  return (
    <div className="pet-bar">
      <span>{label}</span>
      <span className="hud-bar h-3"><span className="block h-full" style={{ width: `${Math.min(100, (value / most) * 100)}%`, background: color }} /></span>
      <span className="text-right tabular-nums">{Math.floor(value)}/{most}</span>
    </div>
  );
}

/** How good a pet is at its job, out of three. */
function Stars({ count }: { count: number }) {
  return <span className="pet-stars" aria-label={`${count}/3`}>{[1, 2, 3].map((i) => <i key={i} className={i <= count ? 'on' : ''} />)}</span>;
}

export function PetsModal({ save, host, onUpdate, onEvolvePet, onRide, onClose }: PetsModalProps) {
  const lang = save.language ?? 'en';
  const tr = (en: string, vi: string) => t(lang, en, vi);
  const lila = host ? TOWN_NPCS.find((n) => n.id === host) : undefined;
  const [tab, setTab] = useState<Tab>(lila ? 'pen' : host === 'farm' ? 'work' : 'team');
  const [notice, flash] = useNotice();
  const [pickedUid, setPickedUid] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  /** Pets ticked to leave together; null when picking just one. */
  const [ticked, setTicked] = useState<string[] | null>(null);
  const [asking, setAsking] = useState<{ how: 'sell' | 'release'; uids: string[] } | null>(null);
  const [swapping, setSwapping] = useState(false);

  const team = getTeam(save);
  const workers = getWorkers(save);
  const workRoom = getWorkRoom(save);
  const box = listBox(save.farmBox);
  const penned = save.pets
    .filter((p) => !team.includes(p) && !workers.includes(p))
    .sort((a, b) => SPECIES.indexOf(a.species) - SPECIES.indexOf(b.species) || b.level - a.level);
  const shown = tab === 'team' ? team : tab === 'work' ? workers : penned;
  const pet = shown.find((p) => p.uid === pickedUid) ?? shown[0] ?? null;

  const pick = (uid: string) => {
    setPickedUid(uid);
    setOpen(true);
    setSwapping(false);
    setAsking(null);
  };
  const patch = (uid: string, change: Partial<CaughtPet>) =>
    onUpdate({ ...save, pets: save.pets.map((p) => (p.uid === uid ? { ...p, ...change } : p)) });
  const change = (next: PlayerSave, to?: Tab) => {
    sfx.pickup();
    onUpdate(next);
    setSwapping(false);
    if (to) setTab(to);
  };

  const rename = (target: CaughtPet, draft: string) => {
    const nickname = draft.trim().slice(0, 18) || localize(MONSTER_META[target.species].name, lang);
    if (nickname === target.nickname) return;
    patch(target.uid, { nickname });
    sfx.pickup();
  };

  const feed = (target: CaughtPet, food: FoodChoice) => {
    const fed = feedPet(save, target, food);
    if (!fed.gain) return;
    sfx.catchSuccess();
    onUpdate(fed.save);
    flash(tr(`${target.nickname}: bond +${fed.gain}`, `${target.nickname}: thân thiết +${fed.gain}`));
  };

  const part = () => {
    if (!asking) return;
    const { save: next, gone, gold, dust, orbs } = partWith(save, asking.uids, asking.how);
    setAsking(null);
    setTicked(null);
    setOpen(false);
    if (!gone) return;
    sfx.pickup();
    onUpdate(next);
    flash(
      asking.how === 'sell'
        ? tr(`Sold ${gone}: +${gold} gold`, `Đã bán ${gone} con: +${gold} vàng`)
        : tr(`${gone} back in the wild: +${orbs} Hemp Ropes, +${dust} dust`, `Đã thả ${gone} con: +${orbs} Dây Gai, +${dust} bụi`)
    );
  };

  const foods: Array<{ food: FoodChoice; qty: number }> = [
    ...CROPS.map((id) => ({ food: { kind: 'crop' as const, id }, qty: save.harvested[id] ?? 0 })),
    ...FRUITS.map((id) => ({ food: { kind: 'fruit' as const, id }, qty: save.fruits?.[id] ?? 0 })),
    ...FISHES.map((id) => ({ food: { kind: 'fish' as const, id }, qty: save.fishCaught[id] ?? 0 })),
  ].filter((f) => f.qty > 0);

  /** Sell and let-go buttons, which ask first. */
  const partButtons = (uids: string[]): ReactNode => {
    const list = save.pets.filter((p) => uids.includes(p.uid));
    const gold = list.reduce((sum, p) => sum + getPetPrice(p), 0);
    const dust = list.reduce((sum, p) => sum + getReleaseDust(p), 0);
    if (asking && asking.uids.join() === uids.join()) {
      const who = list.length === 1 ? list[0].nickname : tr(`${list.length} pets`, `${list.length} con`);
      return (
        <div role="alertdialog" ref={(el) => el?.scrollIntoView({ block: 'nearest' })} aria-label={tr('Are you sure?', 'Chắc chưa?')}>
          <p className="mb-2 font-bold">
            {asking.how === 'sell'
              ? tr(`Sell ${who} for ${gold} gold? You cannot get them back.`, `Bán ${who} lấy ${gold} vàng? Bán rồi không lấy lại được.`)
              : tr(`Let ${who} go for ${list.length} Hemp Ropes and ${dust} dust?`, `Thả ${who} về rừng, nhận ${list.length} Dây Gai và ${dust} bụi?`)}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn btn-danger" onClick={part}>{asking.how === 'sell' ? tr('Sell', 'Bán') : tr('Let go', 'Thả')}</button>
            <button type="button" className="btn" onClick={() => setAsking(null)}>{tr('Keep', 'Giữ lại')}</button>
          </div>
        </div>
      );
    }
    return (
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn" disabled={!list.length} onClick={() => setAsking({ how: 'sell', uids })}>
          {tr('Sell', 'Bán')} <Price gold={gold} />
        </button>
        <button type="button" className="btn" disabled={!list.length} onClick={() => setAsking({ how: 'release', uids })}>{tr('Let go', 'Thả')}</button>
      </div>
    );
  };

  const card = (p: CaughtPet) => {
    const isTicked = ticked?.includes(p.uid);
    const stuck = ticked !== null && !canPart(save, p);
    return (
      <button
        key={p.uid}
        type="button"
        className={`skill-card pet-card ${['', 'tier-rare', 'tier-epic', 'tier-legend'][p.rarity ?? 0]} ${stuck ? 'opacity-50' : ''}`}
        aria-pressed={ticked ? isTicked : p.uid === pet?.uid}
        disabled={stuck}
        onClick={() => {
          if (!ticked) return pick(p.uid);
          setAsking(null);
          setTicked(isTicked ? ticked.filter((id) => id !== p.uid) : [...ticked, p.uid]);
        }}
      >
        <span className={`skill-card-art ${isResting(p) ? 'opacity-50' : ''}`}><PixelPortrait species={p.species} variant={p.variant} stage={p.evolutionStage} rarity={p.rarity} size={64} /></span>
        <b className="w-full truncate px-1">{p.nickname}</b>
        <span className="skill-card-tier">Lv.{p.level}, {t(lang, ...SIZES[p.size ?? 1].name).toLowerCase()}</span>
        {tab === 'work' ? (
          <span className="text-soft w-full truncate px-1 text-[13px]">{t(lang, ...JOBS[p.species].name)}</span>
        ) : <span className="text-soft w-full truncate px-1 text-[13px]">{(p.traits ?? []).map((id) => t(lang, ...TRAITS[id].name)).join(', ')}</span>}
        {tab === 'work' && getBelly(p) <= 0 && <span className="tag-use pet-tag">{tr('Hungry', 'Đang đói')}</span>}
        {p.uid === save.activePetUid && <span className="tag-use pet-tag">{tr('Out', 'Ra trận')}</span>}
        {isResting(p) && <span className="tag-use pet-tag">{tr('Resting', 'Đang nghỉ')}</span>}
        {p.alpha && p.uid !== save.activePetUid && !isResting(p) && <span className="tag-use pet-tag pet-tag-alpha">{tr('Leader', 'Đầu đàn')}</span>}
        {p.locked && <span className="tag-fuse pet-tag pet-tag-right">{tr('Kept', 'Đã khóa')}</span>}
      </button>
    );
  };

  const details = (p: CaughtPet) => {
    const evo = PET_EVOLVED_META[p.species];
    const stage = p.evolutionStage ?? 0;
    const next = stage < 2 ? PET_EVOLUTION_REQUIREMENTS[(stage + 1) as 1 | 2] : null;
    const canEvolve = next !== null && p.level >= next.reqLevel && p.bond >= next.reqBond;
    const inTeam = team.includes(p);
    const isOut = save.activePetUid === p.uid;
    const working = workers.includes(p);
    const job = JOBS[p.species];
    const meals = getMealsLeft(p, save.dayCount);
    const favourite = FAVOURITE_FOOD[p.species];
    const kind = p.variant && getVariantName(p.species, p.variant);
    return (
      <>
        <div className="flex items-center gap-3 pet-head">
          <PixelPortrait species={p.species} variant={p.variant} stage={p.evolutionStage} rarity={p.rarity} size={76} />
          <div className="min-w-0 flex-1">
            <input
              key={p.uid + p.nickname}
              type="text"
              maxLength={18}
              defaultValue={p.nickname}
              aria-label={tr('Name', 'Tên')}
              onBlur={(e) => rename(p, e.target.value)}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === 'Enter') e.currentTarget.blur();
              }}
              className="panel-input font-display w-full text-xl"
            />
            <p className="text-soft mt-1 text-sm">{stage === 0 && kind ? t(lang, ...kind) : (lang === 'vi' ? evo.titlesVi : evo.titles)[stage]}, Lv.{p.level}{p.alpha && tr(', leader', ', đầu đàn')}</p>
            <p className="text-sm">{p.rarity ? <b>{t(lang, ...RARITY[p.rarity].name)}, </b> : null}{tr('size', 'cỡ')} {t(lang, ...SIZES[p.size ?? 1].name).toLowerCase()}. <span className="text-soft">{t(lang, ...SIZES[p.size ?? 1].note)}</span></p>
          </div>
        </div>

        <div className="mt-3 space-y-1">
          <Bar label={tr('Health', 'Máu')} value={getPetHp(p)} most={getPetMaxHp(p)} color="#7CC45A" />
          <Bar label={tr('Growth', 'Kinh nghiệm')} value={p.xp ?? 0} most={getPetXpNeeded(p.level)} color="#E0A53A" />
          <Bar label={tr('Bond', 'Thân thiết')} value={p.bond} most={100} color="#D8567A" />
          {working && <Bar label={tr('Belly', 'No bụng')} value={getBelly(p)} most={100} color="#C98A4A" />}
        </div>
        {p.level >= save.level && (
          <p className="text-soft mt-1 text-[13px]">{tr('It cannot outgrow you. Level up first.', 'Pet không vượt cấp bạn được. Bạn lên cấp thì nó lên tiếp.')}</p>
        )}

        <p className="mt-3">{(lang === 'vi' ? evo.skillsVi : evo.skills)[stage]}</p>
        <p className="tabular-nums">{tr(`When out: +${p.bonusDmg} damage, +${p.bonusHp} health for you`, `Khi ra trận: bạn được +${p.bonusDmg} sát thương, +${p.bonusHp} máu`)}</p>
        <p className="mt-2">
          <b>{tr('On the farm', 'Ở nông trại')}, {t(lang, ...job.name).toLowerCase()} <Stars count={getStars(p)} />:</b> {t(lang, ...job.about).toLowerCase()}
        </p>
        <ul className="mt-2">
          {(p.traits ?? []).map((id) => (
            <li key={id}><b>{t(lang, ...TRAITS[id].name)}:</b> {t(lang, ...TRAITS[id].effect).toLowerCase()}</li>
          ))}
        </ul>

        <div className="mt-4 grid gap-2">
          {inTeam ? (
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="btn btn-main" disabled={isOut || isResting(p)} onClick={() => change({ ...save, activePetUid: p.uid })}>
                {isOut ? tr('Out now', 'Đang ra trận') : isResting(p) ? tr('Resting', 'Đang nghỉ') : tr('Send out', 'Cho ra trận')}
              </button>
              <button type="button" className="btn" disabled={team.length <= 1} onClick={() => change(leaveTeam(save, p.uid))}>{tr('To the pen', 'Về chuồng')}</button>
            </div>
          ) : swapping ? (
            <div>
              <p className="mb-1 font-bold">{tr('Swap with whom?', 'Đổi chỗ với con nào?')}</p>
              <div className="flex gap-2">
                {team.map((m) => (
                  <button key={m.uid} type="button" className="hud-slot" aria-label={m.nickname} title={m.nickname} onClick={() => change(joinTeam(save, p.uid, m.uid), 'team')}>
                    <PixelPortrait species={m.species} variant={m.variant} stage={m.evolutionStage} rarity={m.rarity} size={38} />
                  </button>
                ))}
                <button type="button" className="btn" onClick={() => setSwapping(false)}>{tr('Never mind', 'Thôi')}</button>
              </div>
            </div>
          ) : (
            <button type="button" className="btn btn-main" onClick={() => (team.length < TEAM_SIZE ? change(joinTeam(save, p.uid), 'team') : setSwapping(true))}>
              {tr('Add to the team', 'Cho vào đội')}
            </button>
          )}
          {working ? (
            <button type="button" className="btn" onClick={() => change(setWorking(save, p.uid, false))}>{tr('Stop working', 'Cho nghỉ, về chuồng')}</button>
          ) : !inTeam && !swapping && (
            <button type="button" className="btn" disabled={workers.length >= workRoom} onClick={() => change(setWorking(save, p.uid, true), 'work')}>
              {workers.length < workRoom ? tr('Put to work on the farm', 'Cho làm việc ở nông trại') : tr(`The farm is full (${workRoom})`, `Nông trại đủ ${workRoom} con rồi`)}
            </button>
          )}
          {save.activePetUid === p.uid && (p.size ?? 1) >= MOUNTS[p.species].from && (
            <div>
              <button type="button" className="btn w-full" disabled={Boolean(whyNotRide(save, p))} onClick={() => { onClose(); onRide(); }}>{tr('Ride, or get off', 'Cưỡi, hoặc xuống')}</button>
              <p className="text-soft mt-1 text-[13px]">{t(lang, ...(whyNotRide(save, p) ?? MOUNTS[p.species].knack))}</p>
            </div>
          )}
          {next && (
            <button type="button" className="btn" disabled={!canEvolve} onClick={() => onEvolvePet(p.uid)}>
              {canEvolve
                ? tr('Evolve', 'Tiến hóa')
                : tr(`Evolves at Lv.${next.reqLevel}, bond ${next.reqBond}`, `Tiến hóa: Lv.${next.reqLevel}, thân thiết ${next.reqBond}`)}
            </button>
          )}
        </div>

        <h3 className="font-display mt-4 mb-1 text-xl leading-none">{tr('Feed', 'Cho ăn')}</h3>
        <p className="text-soft mb-2 text-[13px]">
          {meals > 0 ? tr(`${meals} more meals today.`, `Hôm nay ăn được ${meals} bữa nữa.`) : tr('Full for today.', 'Hôm nay no rồi, mai cho ăn tiếp.')}{' '}
          {tr(`Loves ${getThingName(favourite, 'en')}.`, `Thích nhất ${getThingName(favourite, lang)}.`)}
        </p>
        {foods.length === 0 ? (
          <p className="text-soft text-sm">{tr('You have no food on you. Pick fruit, harvest or fish.', 'Bạn chưa có đồ ăn. Hái trái cây, thu hoạch hoặc câu cá nhé.')}</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {foods.map(({ food, qty }) => {
              const name = getThingName(food.id, lang);
              const gain = getMealBond(p, food);
              return (
                <button
                  key={food.id}
                  type="button"
                  className={`hud-slot ${food.id === favourite ? 'hud-slot-next' : ''}`}
                  disabled={meals <= 0}
                  onClick={() => feed(p, food)}
                  title={`${name}: ${tr('bond', 'thân thiết')} +${gain}`}
                  aria-label={`${name} +${gain}`}
                >
                  <PixelItemIcon kind={food.id} className="hud-glyph" />
                  <span className="hud-count">{qty}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-4 grid gap-2">
          <button type="button" className="btn" aria-pressed={Boolean(p.locked)} onClick={() => change({ ...save, pets: save.pets.map((o) => (o.uid === p.uid ? { ...o, locked: !o.locked } : o)) })}>
            {p.locked ? tr('Unlock', 'Mở khóa') : tr('Lock, so it is never sold', 'Khóa lại, tránh bán nhầm')}
          </button>
          {canPart(save, p) && partButtons([p.uid])}
          {(inTeam || working) && <p className="text-soft text-[13px]">{tr('To sell it or let it go, send it to the pen first.', 'Muốn bán hoặc thả thì cho nó về chuồng trước.')}</p>}
        </div>
      </>
    );
  };

  const caught = new Set([...(save.caughtSpecies ?? []), ...save.pets.map((p) => p.species)]);
  const go = (next: Tab) => {
    setTab(next);
    setPickedUid(null);
    setOpen(false);
    setTicked(null);
    setAsking(null);
    setSwapping(false);
  };

  return (
    <Panel
      title={tr('Pets', 'Thú cưng')}
      lang={lang}
      purse={{ gold: save.gold, dust: save.dust }}
      tabs={[
        { id: 'team', label: `${tr('Team', 'Đội')} ${team.length}/${TEAM_SIZE}` },
        { id: 'work', label: `${tr('Farm', 'Làm việc')} ${workers.length}/${workRoom}` },
        { id: 'pen', label: `${tr('Pen', 'Chuồng')} ${save.pets.length}/${getPenRoom(save)}` },
        { id: 'guide', label: tr('Guide', 'Sổ tay'), count: SPECIES.filter((id) => isGuideReady(save, id)).length },
      ]}
      tab={tab}
      onTab={go}
      notice={notice}
      counter
      onClose={onClose}
    >
      {tab !== 'guide' && (
        <>
          {lila && tab === 'pen' && <Keeper npc={lila} lang={lang}>{tr('Got one you cannot look after? I pay well, and they live well here.', 'Có con nào nuôi không xuể thì để chị mua lại, ở đây tụi nó sướng lắm.')}</Keeper>}
          <div className="panel-split">
            <div className="min-w-0">
              {tab === 'pen' && penned.length > 0 && (
                <div className="mb-2 flex min-h-10 flex-wrap items-center justify-between gap-2">
                  <span>{ticked ? tr(`${ticked.length} picked`, `Đã chọn ${ticked.length} con`) : tr('Tap a pet to see it', 'Bấm vào con muốn xem')}</span>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setTicked(ticked ? null : []);
                      setAsking(null);
                      setOpen(false);
                    }}
                  >
                    {ticked ? tr('Done', 'Thôi chọn') : tr('Pick several', 'Chọn nhiều con')}
                  </button>
                </div>
              )}
              {ticked && <div className="note mb-3">{partButtons(ticked)}</div>}
              <div className="pet-grid">
                {shown.map(card)}
                {tab !== 'pen' && Array.from({ length: tab === 'team' ? TEAM_SIZE - team.length : workRoom - workers.length }, (_, i) => (
                  <button key={i} type="button" className="pet-empty" onClick={() => go('pen')}>{tr('Add one from the pen', 'Thêm từ chuồng')}</button>
                ))}
              </div>
              {tab === 'work' && (
                <>
                  <div className="note mt-3">
                    <div className="flex items-center justify-between gap-2">
                      <b>{tr('In the chest', 'Trong rương')}</b>
                      <button type="button" className="btn btn-main" disabled={!box.length} onClick={() => change(emptyChest(save))}>{tr('Take it all', 'Lấy hết')}</button>
                    </div>
                    {box.length ? (
                      <ul className="things">
                        {box.map(({ id, qty }) => <li key={id} title={getThingName(id, lang)}><PixelItemIcon kind={id} /> {qty}</li>)}
                      </ul>
                    ) : <p className="text-soft text-sm">{tr('Nothing yet. What your pets gather ends up here.', 'Chưa có gì. Đồ pet kiếm được sẽ nằm ở đây.')}</p>}
                  </div>
                  <div className="note mt-3">
                    <b>{tr('Feeding trough', 'Máng ăn')}: {save.trough ?? 0}/{TROUGH_ROOM} {tr('meals', 'bữa')}</b>
                    <p className="text-soft mb-2 text-sm">
                      {tr('Pets eat from it when hungry. An empty belly makes them slow. Fruit is 1 meal, crops and fish 2.', 'Pet đói thì tự ra ăn, để đói là làm chậm hẳn. Trái cây được 1 bữa, nông sản và cá được 2 bữa.')}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {foods.map(({ food, qty }) => (
                        <button
                          key={food.id}
                          type="button"
                          className="hud-slot"
                          disabled={(save.trough ?? 0) + getMealsIn(food) > TROUGH_ROOM}
                          onClick={() => change(fillTrough(save, food))}
                          title={getThingName(food.id, lang)}
                          aria-label={tr(`Put ${getThingName(food.id, lang)} in the trough`, `Bỏ ${getThingName(food.id, lang)} vào máng`)}
                        >
                          <PixelItemIcon kind={food.id} className="hud-glyph" />
                          <span className="hud-count">{qty}</span>
                        </button>
                      ))}
                      {!foods.length && <span className="text-soft text-sm">{tr('You have no food on you.', 'Bạn đang không có đồ ăn.')}</span>}
                    </div>
                  </div>
                </>
              )}
              {tab === 'team' && (
                <p className="text-soft mt-3">{fillKeys(tr('One is out at a time; {pet} switches. The others learn by watching.', 'Mỗi lúc một con ra trận, bấm {pet} để đổi. Hai con còn lại đứng xem cũng lên cấp.'))}</p>
              )}
              {tab === 'pen' && penned.length === 0 && (
                <p className="text-soft">{tr('The pen is empty. Wear a monster down, tie it up and feed it.', 'Chuồng đang trống. Đánh quái mệt, trói lại rồi cho ăn.')}</p>
              )}
            </div>
            {pet && !ticked && <Detail open={open} lang={lang} onClose={() => setOpen(false)}>{details(pet)}</Detail>}
          </div>
        </>
      )}

      {tab === 'guide' && (
        <>
        <p className="mb-3">{tr(`Catch ${GUIDE_GOAL} of a kind for ${GUIDE_GOLD} gold and a Silver Rope.`, `Bắt đủ ${GUIDE_GOAL} con mỗi loài được thưởng ${GUIDE_GOLD} vàng và 1 Dây Bạc.`)}</p>
        <div className="note-row">
          {SPECIES.map((species) => {
            const known = caught.has(species);
            return (
              <div key={species} className="note flex items-center gap-3">
                <span className={known ? '' : 'brightness-0 opacity-50'}><PixelPortrait species={species} size={64} /></span>
                <span className="min-w-0">
                  <b className="block">{known ? localize(MONSTER_META[species].name, lang) : '???'}</b>
                  <span className="text-soft block text-[13px]">{localize(MONSTER_HABITATS[species], lang)}</span>
                  {<span className="block text-[13px]">{tr(`Loves ${getThingName(FAVOURITE_FOOD[species], 'en')}`, `Thích ăn ${getThingName(FAVOURITE_FOOD[species], lang)}`)}</span>}
                  {known && <span className="block text-[13px]">{tr(...JOBS[species].name)}</span>}
                  {isGuideReady(save, species) ? (
                    <button
                      type="button"
                      className="btn btn-main mt-1"
                      onClick={() => {
                        change(claimGuide(save, species));
                        flash(tr(`+${GUIDE_GOLD} gold, +1 Silver Rope`, `+${GUIDE_GOLD} vàng, +1 Dây Bạc`));
                      }}
                    >
                      {tr('Take the reward', 'Nhận thưởng')}
                    </button>
                  ) : (
                    <span className="block text-[13px] font-bold">
                      {(save.guidePaid ?? []).includes(species)
                        ? tr(`Caught ${save.caughtCount?.[species] ?? 0}, reward taken`, `Đã bắt ${save.caughtCount?.[species] ?? 0} con, đã nhận thưởng`)
                        : tr(`Caught ${save.caughtCount?.[species] ?? 0}/${GUIDE_GOAL}`, `Đã bắt ${save.caughtCount?.[species] ?? 0}/${GUIDE_GOAL}`)}
                    </span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
        </>
      )}
    </Panel>
  );
}
