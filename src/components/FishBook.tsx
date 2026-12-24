import { localize } from '../game/content';
import { BITES_A_DAY, FISH_META, FISH_PLACES, PLACE_NAME, getBitesToday, getFishHint, getSetPrize, listFishOf } from '../game/fish';
import { t } from '../game/i18n';
import { PlayerSave } from '../game/types';
import { PixelItemIcon } from './CardArt';
import { Section } from './Panel';

/** Every fish there is, by the water it lives in. The ones not caught yet are only a shape. */
export function FishBook({ save }: { save: PlayerSave }) {
  const lang = save.language ?? 'en';
  const known = new Set(save.caughtFishSpecies ?? []);
  return (
    <>
      {FISH_PLACES.map((place) => {
        const all = listFishOf(place);
        const got = all.filter((id) => known.has(id)).length;
        const left = Math.max(0, BITES_A_DAY - getBitesToday(save, place));
        return (
          <Section key={place} title={`${t(lang, ...PLACE_NAME[place])} ${got}/${all.length}`} aside={
            <span className="text-soft text-sm">{left > 0 ? t(lang, `${left} good bites left today`, `Hôm nay còn ${left} con dễ câu`) : t(lang, 'Wary until tomorrow', 'Cá nhát rồi, mai quay lại')}</span>
          }>
            <ul className="fish-book">
              {all.map((id) => {
                const seen = known.has(id);
                return (
                  <li key={id} className={seen ? '' : 'fish-unseen'}>
                    <PixelItemIcon kind={id} />
                    <b>{seen ? localize(FISH_META[id].name, lang) : '???'}</b>
                    {seen && save.fishBest?.[id] ? <span className="tabular-nums">{t(lang, `Longest ${save.fishBest[id]} cm`, `Dài nhất ${save.fishBest[id]} cm`)}</span> : null}
                    <span className="text-soft">{getFishHint(id, lang)}</span>
                  </li>
                );
              })}
            </ul>
            <p className="text-soft mt-2 mb-4 text-sm">
              {save.fishSets?.includes(place) ? t(lang, 'All found. Well done!', 'Đủ bộ rồi, giỏi quá!') : t(lang, `Catch them all for ${getSetPrize(place)[0]}.`, `Câu đủ bộ được ${getSetPrize(place)[1]}.`)}
            </p>
          </Section>
        );
      })}
    </>
  );
}
