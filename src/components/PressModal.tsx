import { useEffect, useRef } from 'react';
import { getLoadedSprite } from '../game/assetLoader';
import { sfx } from '../game/audio';
import { getHour } from '../game/clock';
import { t } from '../game/i18n';
import { getPressHand } from '../game/petWork';
import { FRUIT_PER_BOTTLE, JUICES, JUICE_IDS, LOAD, countFruitFor, drawPressWork, emptyPress, fillPress, getJuicePrice, getRoom, getSecondsLeft, isPressing } from '../game/press';
import { PlayerSave, PressState } from '../game/types';
import { PixelItemIcon } from './CardArt';
import { Panel, Price, useNotice } from './Panel';

/** The press itself, standing still while the panel is open. */
function PressPicture({ press }: { press: PressState }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    const sprite = getLoadedSprite('farmPress');
    if (!ctx || !sprite) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, 96, 84);
    ctx.translate(4, 4);
    drawPressWork(ctx, sprite, press, 0.2, 1);
  }, [press]);
  return <canvas ref={ref} width={96} height={84} className="press-picture" aria-hidden="true" />;
}

export function PressModal({ save, timeOfDay, onUpdate, onClose }: { save: PlayerSave; timeOfDay: number; onUpdate: (next: PlayerSave) => void; onClose: () => void }) {
  const lang = save.language ?? 'en';
  const tr = (en: string, vi: string) => t(lang, en, vi);
  const [notice, flash] = useNotice();
  const { press } = save;
  if (!press) return null;
  const hand = getPressHand(save, getHour(timeOfDay));
  const seconds = getSecondsLeft(press, hand ? 2 : 1);
  const held = press.left + press.ready;

  const take = () => {
    sfx.catchSuccess();
    flash(`+${press.ready} ${tr(...JUICES[press.juice!].name)}`);
    onUpdate(emptyPress(save));
  };

  return (
    <Panel title={tr('Fruit press', 'Máy ép')} lang={lang} notice={notice} counter fit narrow onClose={onClose}>
      <div className="press">
        <div className="note good">
          <PressPicture press={press} />
          <b>
            {isPressing(press)
              ? tr(`${tr(...JUICES[press.juice!].name)}, ${press.left} to go`, `${tr(...JUICES[press.juice!].name)}, còn ${press.left} chai`)
              : press.ready ? tr('All done', 'Ép xong rồi') : tr('Empty', 'Đang trống')}
          </b>
          <p className="text-soft text-sm">
            {isPressing(press)
              ? tr(`Done in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`, `Xong sau ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`)
              : tr(`${FRUIT_PER_BOTTLE} of a kind make a bottle`, `${FRUIT_PER_BOTTLE} trái cùng loại ra 1 chai`)}
          </p>
          {hand && isPressing(press) && <p className="text-sm">{tr(`${hand.nickname} is turning it, twice as fast`, `${hand.nickname} đang quay giúp, nhanh gấp đôi`)}</p>}
          {press.ready > 0 && (
            <button type="button" className="btn btn-main mt-2" onClick={take}>{tr(`Take ${press.ready}`, `Lấy ${press.ready} chai`)}</button>
          )}
        </div>
        <ul className="grid content-start gap-2">
          {JUICE_IDS.map((id) => {
            const have = countFruitFor(save, id);
            const room = getRoom(save, id);
            const other = press.juice && press.juice !== id;
            return (
              <li key={id} className="note press-row">
                <PixelItemIcon kind={id} className="press-icon" />
                <span className="min-w-0 flex-1">
                  <b className="block leading-tight">{tr(...JUICES[id].name)}</b>
                  <span className="text-soft flex flex-wrap items-center gap-x-2 text-sm">
                    <span className={have < FRUIT_PER_BOTTLE ? 'text-short' : ''}>{tr(`Fruit ${have}/${FRUIT_PER_BOTTLE}`, `Trái ${have}/${FRUIT_PER_BOTTLE}`)}</span>
                    <Price gold={getJuicePrice(id)} />
                  </span>
                </span>
                <button
                  type="button"
                  className="btn"
                  disabled={room < 1}
                  title={other ? tr('Take out the other juice first', 'Lấy hết nước đang ép ra đã') : undefined}
                  onClick={() => {
                    sfx.farmPop();
                    onUpdate(fillPress(save, id, room));
                  }}
                >
                  {room > 1 ? tr(`Press ${room}`, `Ép ${room} chai`) : tr('Press', 'Ép')}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="text-soft mt-3 text-sm">
        {tr(
          `Holds ${LOAD} bottles, ${held} in it now. A Golem or a Goat at work on the farm turns it twice as fast. A bottle fills your stamina, and it comes back faster for a minute.`,
          `Chứa ${LOAD} chai, đang có ${held}. Golem hoặc Dê làm ở nông trại sẽ quay giúp, nhanh gấp đôi. Uống một chai thì đầy thể lực, và hồi nhanh hơn trong một phút.`
        )}
      </p>
    </Panel>
  );
}
