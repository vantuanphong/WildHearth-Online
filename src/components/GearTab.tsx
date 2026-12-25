import { ReactNode, useEffect, useRef, useState } from 'react';
import { ensureSpritesLoaded, getClothing, subscribeSpritesLoaded } from '../game/assetLoader';
import { sfx } from '../game/audio';
import { getGear, isSameGear, keepGear, putOnGear } from '../game/gear';
import { getDressedHero } from '../game/heroLook';
import { t } from '../game/i18n';
import { ORES, TRADES, getTradeLevel } from '../game/trades';
import { ClothesId, HatId, HeroLook, OutfitId, PlayerSave } from '../game/types';
import { CLOTHES, HATS, OUTFITS, ownsClothes } from '../game/wardrobe';
import { WEAPONS, WEAPON_IDS, getHeld, holdWeapon, ownsWeapon } from '../game/weapons';
import { WeaponGlyph } from './CardArt';
import { HeroStage } from './HeroStage';

type SlotId = 'hat' | 'outfit' | 'weapon' | 'charm';
const SLOTS: Record<SlotId, [en: string, vi: string]> = {
  hat: ['Hat', 'Nón'], outfit: ['Outfit', 'Áo'], weapon: ['Weapon', 'Vũ khí'], charm: ['Charm', 'Bùa'],
};
const ART = 52;
/** Clothes are pictured from the collar down. */
const COLLAR = 34;

function ClothesArt({ hat, outfit, look }: { hat?: HatId; outfit?: OutfitId; look?: HeroLook }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const dyes = look && Object.values(look).join();
  useEffect(() => {
    const paint = () => {
      const ctx = ref.current?.getContext('2d');
      const sprite = hat ? getClothing(`hats/${hat}`) : getDressedHero('hero', look, outfit && { outfit });
      if (!ctx || !sprite) return;
      ctx.clearRect(0, 0, ART, ART);
      const from = hat ? 0 : COLLAR;
      const tall = sprite.height - from;
      ctx.drawImage(sprite, 0, from, sprite.width, tall, Math.round((ART - sprite.width) / 2), Math.round((ART - tall) / 2), sprite.width, tall);
    };
    ensureSpritesLoaded();
    paint();
    return subscribeSpritesLoaded(paint);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hat, outfit, dyes]);
  return <canvas ref={ref} width={ART} height={ART} className="gear-art" aria-hidden="true" />;
}

interface Choice {
  id: string;
  art: ReactNode;
  name: string;
  does: string;
  on: boolean;
  /** How to come by it, for what is not owned. */
  how?: string;
  wear: () => PlayerSave;
}

/** What the hero has on, and what else there is to put on. */
export function GearTab({ save, onUpdate, onDye, flash }: {
  save: PlayerSave; onUpdate: (next: PlayerSave) => void; onDye: () => void; flash: (message: string) => void;
}) {
  const lang = save.language ?? 'en';
  const tr = (en: string, vi: string) => t(lang, en, vi);
  const [slot, setSlot] = useState<SlotId>('weapon');
  const { worn, look } = save;
  const held = getHeld(save);
  const gear = getGear(save);
  const wear = (next: PlayerSave) => {
    sfx.pickup();
    onUpdate(next);
  };
  const howToGet = (id: ClothesId) => {
    if (ownsClothes(save, id)) return undefined;
    const { trade, level } = CLOTHES[id].from;
    const [en, vi] = TRADES[trade].name;
    const now = getTradeLevel(save, trade);
    return tr(`Comes with ${en} level ${level}. You are at ${now}.`, `${vi} lên cấp ${level} là có, giờ cấp ${now}.`);
  };

  const getChoices = (): Choice[] => {
    if (slot === 'weapon') {
      return WEAPON_IDS.map((id) => {
        const { name, does, forge } = WEAPONS[id];
        return {
          id, art: <WeaponGlyph weapon={id} className="gear-art" />, name: tr(...name), does: tr(...does), on: held.id === id,
          how: forge && !ownsWeapon(save, id)
            ? tr(`Bram forges it for ${forge.qty} ${ORES[forge.ore].name[0].toLowerCase()} and ${forge.gold} gold.`, `Nhờ Bram rèn, tốn ${forge.qty} ${ORES[forge.ore].name[1].toLowerCase()} và ${forge.gold} vàng.`)
            : undefined,
          wear: () => ({ ...save, ...holdWeapon(save, id) }),
        };
      });
    }
    if (slot === 'outfit') {
      return [
        {
          id: 'traveller', art: <ClothesArt look={look} />, name: tr("Traveller's cloak", 'Áo choàng lữ khách'),
          does: tr('What you came here in. The hood is up, so no hat shows.', 'Áo mặc từ lúc tới đây. Trùm đầu nên không thấy nón.'),
          on: !worn?.outfit, wear: () => ({ ...save, worn: { ...worn, outfit: undefined } }),
        },
        ...(Object.keys(OUTFITS) as OutfitId[]).map((id): Choice => ({
          id, art: <ClothesArt outfit={id} look={look} />, name: tr(...OUTFITS[id].name), does: tr(...OUTFITS[id].does),
          on: worn?.outfit === id, how: howToGet(id), wear: () => ({ ...save, worn: { ...worn, outfit: id } }),
        })),
      ];
    }
    if (slot === 'hat') {
      return (Object.keys(HATS) as HatId[]).map((id) => ({
        id, art: <ClothesArt hat={id} />, name: tr(...HATS[id].name), does: tr(...HATS[id].does),
        on: worn?.hat === id && !worn.hatHidden, how: howToGet(id), wear: () => ({ ...save, worn: { ...worn, hat: id, hatHidden: undefined } }),
      }));
    }
    return [];
  };

  const slotArt: Record<SlotId, ReactNode> = {
    weapon: <WeaponGlyph weapon={held.id} className="gear-art" />,
    outfit: <ClothesArt outfit={worn?.outfit} look={look} />,
    hat: worn?.hat && <ClothesArt hat={worn.hat} />,
    charm: null,
  };
  const slotName: Record<SlotId, string> = {
    weapon: tr(...held.name),
    outfit: worn?.outfit ? tr(...OUTFITS[worn.outfit].name) : tr("Traveller's cloak", 'Áo choàng lữ khách'),
    hat: worn?.hat ? tr(...HATS[worn.hat].name) : tr('empty', 'trống'),
    charm: tr('empty', 'trống'),
  };
  const unseen = Boolean(worn?.hat && (worn.hatHidden || !worn.outfit));
  const slotButton = (id: SlotId) => (
    <button
      type="button"
      className={`gear-slot ${slotArt[id] ? '' : 'gear-slot-empty'} ${id === 'hat' && unseen ? 'gear-off' : ''}`}
      aria-pressed={slot === id}
      aria-label={`${tr(...SLOTS[id])}: ${slotName[id]}`}
      onClick={() => {
        sfx.pickup();
        setSlot(id);
      }}
    >
      <span className="gear-frame">{slotArt[id]}</span>
      <span>{tr(...SLOTS[id])}</span>
    </button>
  );

  return (
    <>
      <div className="gear">
        <div className="gear-doll">
          <div className="gear-side">{slotButton('hat')}{slotButton('outfit')}</div>
          <HeroStage look={look} worn={worn} weapon={held.id} className="gear-stage" />
          <div className="gear-side">{slotButton('weapon')}{slotButton('charm')}</div>
        </div>
        <button type="button" className="btn gear-dye" onClick={onDye}>{tr('Hair, skin and clothes', 'Đổi màu tóc, da, áo')}</button>
        <div className="gear-list">
          <h3 className="font-display mb-2 text-2xl leading-none">{tr(...SLOTS[slot])}</h3>
          {slot === 'charm' && <p>{tr('There are no charms yet. Later on, bosses will carry them.', 'Chưa có bùa nào. Sau này các trùm sẽ giữ bùa.')}</p>}
          <ul className="grid gap-1.5">
            {getChoices().map((c) => {
              const words = (
                <>
                  <span className="gear-frame">{c.art}</span>
                  <span className="min-w-0 flex-1">
                    <b className="block leading-tight">{c.name}</b>
                    <span className="block text-[13px] leading-tight">{c.how ?? c.does}</span>
                  </span>
                </>
              );
              return (
                <li key={c.id}>
                  {c.how ? <div className="gear-item gear-off">{words}</div> : (
                    <button type="button" className={`btn gear-item ${c.on ? 'btn-main' : ''}`} aria-pressed={c.on} onClick={() => !c.on && wear(c.wear())}>{words}</button>
                  )}
                </li>
              );
            })}
          </ul>
          {slot === 'hat' && worn?.hat && (
            <>
              {!worn.outfit && <p className="mt-2 leading-tight">{tr("The traveller's hood covers the hat. Wear another outfit to see it.", 'Áo lữ khách trùm đầu nên che mất nón. Mặc áo khác là thấy.')}</p>}
              <button type="button" className="btn mt-2" onClick={() => wear({ ...save, worn: { ...worn, hatHidden: !worn.hatHidden } })}>
                {worn.hatHidden ? tr('Show the hat', 'Hiện nón') : tr('Hide the hat', 'Ẩn nón')}
              </button>
            </>
          )}
        </div>
      </div>
      <div className="gear-sets">
        {([0, 1] as const).map((i) => {
          const set = save.gearSets?.[i];
          const on = Boolean(set && isSameGear(set, gear));
          return (
            <section key={i} className="gear-set" aria-label={tr(`Set ${i + 1}`, `Bộ ${i + 1}`)}>
              <b className="flex-1">{tr(`Set ${i + 1}`, `Bộ ${i + 1}`)}</b>
              {set ? (
                <span className="flex">
                  <WeaponGlyph weapon={set.weapon} className="gear-art" />
                  <ClothesArt outfit={set.worn?.outfit} look={look} />
                  {set.worn?.hat && !set.worn.hatHidden && <ClothesArt hat={set.worn.hat} />}
                </span>
              ) : <span className="text-soft">{tr('Nothing saved', 'Chưa lưu gì')}</span>}
              <span className="flex w-full gap-1.5">
                {set && (
                  <button type="button" className={`btn flex-1 ${on ? 'btn-main' : ''}`} aria-pressed={on} onClick={() => !on && wear(putOnGear(save, set))}>
                    {on ? tr('Wearing it', 'Đang mặc') : tr('Put on', 'Mặc')}
                  </button>
                )}
                <button
                  key="keep"
                  type="button"
                  className="btn flex-1"
                  onClick={() => {
                    wear(keepGear(save, i));
                    flash(tr(`Saved as set ${i + 1}`, `Đã lưu vào bộ ${i + 1}`));
                  }}
                >
                  {tr('Save what I wear', 'Lưu đồ đang mặc')}
                </button>
              </span>
            </section>
          );
        })}
      </div>
    </>
  );
}
