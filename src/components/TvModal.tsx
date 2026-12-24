import { DayWeather, formatHour, getDayWeather, getHour } from '../game/clock';
import { localize } from '../game/content';
import { FISH_META, getFishNews } from '../game/fish';
import { getWeatherLabel, t } from '../game/i18n';
import { PlayerSave, WeatherType } from '../game/types';
import { PixelItemIcon } from './CardArt';
import { Panel } from './Panel';

const TIPS: Record<WeatherType, [string, string]> = {
  sunny: ['Crops grow a little faster.', 'Cây lớn nhanh hơn một chút.'],
  rain: ['No watering needed, and crops shoot up.', 'Khỏi tưới, cây lớn rất nhanh.'],
  autumn: ['Windy. A few more monsters about.', 'Gió lớn, quái ra nhiều hơn chút.'],
  snow: ['Crops slow down. Sheep and golems come out.', 'Cây lớn chậm. Cừu và golem ra nhiều.'],
  fog: ['Many monsters, but they see you late.', 'Quái đông nhưng khó thấy bạn.'],
};

/** The forecast, on the television at home. */
export function TvModal({ save, timeOfDay, onClose }: { save: PlayerSave; timeOfDay: number; onClose: () => void }) {
  const lang = save.language ?? 'en';
  const hour = getHour(timeOfDay);
  const names = [t(lang, 'Today', 'Hôm nay'), t(lang, 'Tomorrow', 'Ngày mai'), t(lang, 'The day after', 'Ngày kia')];

  const column = (w: DayWeather, i: number) => {
    // Today's morning is no news once it has passed
    const turned = i === 0 && hour >= w.turnsAt;
    const first = turned ? w.later : w.first;
    const turns = !turned && w.later !== w.first;
    return (
      <li key={i} className="tv-day">
        <b className="text-lg leading-none">{names[i]}</b>
        <span className="good-art"><PixelItemIcon kind={`weather_${first}`} /></span>
        <b>{getWeatherLabel(first, lang)}</b>
        <span className="text-[13px] leading-snug">{t(lang, ...TIPS[first])}</span>
        {turns && (
          <span className="tv-later">
            <PixelItemIcon kind={`weather_${w.later}`} className="h-8 w-8" />
            {t(lang, `${getWeatherLabel(w.later, lang)} from ${w.turnsAt}:00`, `${w.turnsAt}:00 chuyển ${getWeatherLabel(w.later, lang).toLowerCase()}`)}
          </span>
        )}
      </li>
    );
  };

  const today = getDayWeather(save.weatherSeed ?? 0, save.dayCount);
  const biting = getFishNews(hour >= today.turnsAt ? [today.later] : [today.first, today.later]);

  return (
    <Panel title={t(lang, 'Weather forecast', 'Dự báo thời tiết')} lang={lang} narrow counter fit onClose={onClose}>
      <div className="tv">
        <p className="tv-bar">
          <span>{t(lang, 'Hearthwood TV', 'Đài Làng Lửa Ấm')}</span>
          <span className="tabular-nums">{formatHour(hour)}</span>
        </p>
        <ol className="tv-days">{[0, 1, 2].map((i) => column(getDayWeather(save.weatherSeed ?? 0, save.dayCount + i), i))}</ol>
        <p className="tv-fish">
          <b>{t(lang, 'Fishing today', 'Câu cá hôm nay')}</b>
          {biting.map((id) => (
            <span key={id}><PixelItemIcon kind={id} className="h-7 w-7" />{localize(FISH_META[id].name, lang)}</span>
          ))}
          {biting.length === 0 && <span>{t(lang, 'Nothing out of the ordinary.', 'Không có gì lạ.')}</span>}
        </p>
      </div>
    </Panel>
  );
}
