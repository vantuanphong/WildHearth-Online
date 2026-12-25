import { useEffect, useRef } from 'react';
import { sfx } from '../game/audio';
import { t } from '../game/i18n';
import { ASKS, NEED_NAMES, WORKS, beginTower, countOwn, getGiven, getMissing, getTowerStage, getWork, handOver, isStocked } from '../game/tower';
import { getTowerImage } from '../game/towerScene';
import { PlayerSave, TowerNeed } from '../game/types';
import { TOWN_NPCS } from '../game/village';
import { PixelItemIcon, PixelItemKind } from './CardArt';
import { Keeper } from './Counter';
import { Panel, useNotice } from './Panel';

const ICONS: Record<TowerNeed, PixelItemKind> = { pine: 'wood_pine', maple: 'wood_maple', juice: 'juice_apple', wool: 'wool', honey: 'honey', copper: 'copper', gold: 'gold' };

/** The tower as it stands today, with the finished one behind it as a shade. */
function TowerPicture({ stage }: { stage: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    const [now, whole] = [getTowerImage(stage, false), getTowerImage(4, false)];
    if (!ctx || !now || !whole) return;
    ctx.clearRect(0, 0, 112, 184);
    ctx.globalAlpha = 0.16;
    ctx.drawImage(whole, 56 - whole.width / 2, 180 - whole.height);
    ctx.globalAlpha = 1;
    ctx.drawImage(now, 56 - now.width / 2, 180 - now.height);
  }, [stage]);
  return <canvas ref={ref} width={112} height={184} className="mx-auto" style={{ imageRendering: 'pixelated' }} aria-hidden="true" />;
}

/** Otto speaks of the tower; after that, the place where things for it are handed over. */
export function TowerModal({ save, onUpdate, onService, onClose }: {
  save: PlayerSave; onUpdate: (next: PlayerSave) => void;
  /** Goes on to what Otto does otherwise. */
  onService: () => void;
  onClose: () => void;
}) {
  const lang = save.language ?? 'en';
  const tr = (en: string, vi: string) => t(lang, en, vi);
  const [notice, flash] = useNotice();
  const otto = TOWN_NPCS.find((n) => n.id === 'otto')!;
  const stage = getTowerStage(save);
  const work = getWork(save);

  if (!stage) {
    return (
      <Panel title={tr('Lantern Tower', 'Tháp Đèn')} lang={lang} counter fit narrow onClose={onClose}>
        <Keeper npc={otto} lang={lang}>{t(lang, ...ASKS)}</Keeper>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn btn-main"
            onClick={() => {
              sfx.catchSuccess();
              onUpdate(beginTower(save));
              onClose();
            }}
          >
            {tr('Let us build it', 'Dựng lại đi')}
          </button>
          <button type="button" className="btn" onClick={onService}>{tr('Something else', 'Để sau, mình có việc khác')}</button>
        </div>
      </Panel>
    );
  }
  if (!work) return null;
  const full = isStocked(save);

  const give = (id: TowerNeed, most: number) => {
    const next = handOver(save, id, most);
    if (next === save) return;
    if (isStocked(next)) sfx.levelUp();
    else sfx.farmPop();
    flash(isStocked(next) ? tr('That is everything. Come and look in the morning.', 'Đủ hết rồi! Sáng mai ra coi nha.') : `+${getGiven(next, id) - getGiven(save, id)} ${tr(...NEED_NAMES[id]).split(',')[0]}`);
    onUpdate(next);
  };

  return (
    <Panel title={tr('Lantern Tower', 'Tháp Đèn')} purse={{ gold: save.gold, dust: save.dust }} lang={lang} notice={notice} counter fit narrow onClose={onClose}>
      <Keeper npc={otto} lang={lang}>{full ? tr('That is all of it. We work through the night; come and look in the morning.', 'Đủ hết rồi. Tối nay tụi tôi làm luôn, sáng mai bạn ra coi.') : t(lang, ...work.says)}</Keeper>
      <div className="grid gap-3 sm:grid-cols-[150px_1fr]">
        <div className="note hidden text-center sm:block">
          <TowerPicture stage={stage} />
          <b className="mt-1 block leading-tight">{tr(...work.name)}</b>
          <span className="text-soft text-sm">{tr(`Part ${stage} of ${WORKS.length}`, `Phần ${stage}/${WORKS.length}`)}</span>
        </div>
        <ul className="grid content-start gap-2">
          {(Object.keys(work.needs) as TowerNeed[]).map((id) => {
            const missing = getMissing(save, id);
            const own = countOwn(save, id);
            const all = Math.min(missing, own);
            const few = id === 'gold' ? Math.min(50, all) : 1;
            const name = tr(...NEED_NAMES[id]);
            return (
              <li key={id} className="note press-row">
                <PixelItemIcon kind={ICONS[id]} className="press-icon" />
                <span className="min-w-0 flex-1">
                  <b className="block leading-tight">{name}</b>
                  <span className="text-soft block text-sm tabular-nums">
                    {missing ? tr(`${getGiven(save, id)}/${work.needs[id]}, you have ${own}`, `${getGiven(save, id)}/${work.needs[id]}, bạn có ${own}`) : tr('Enough', 'Đủ rồi')}
                  </span>
                </span>
                {missing > 0 && (
                  <span className="flex shrink-0 gap-1">
                    {all > few && <button type="button" className="btn" aria-label={tr(`Give ${few}: ${name}`, `Góp ${few}: ${name}`)} onClick={() => give(id, few)}>{few}</button>}
                    <button type="button" className="btn btn-main" disabled={!all} aria-label={tr(`Give ${all}: ${name}`, `Góp ${all}: ${name}`)} onClick={() => give(id, all)}>{all > 1 ? tr(`Give ${all}`, `Góp ${all}`) : tr('Give', 'Góp')}</button>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <p className="text-soft mt-3 text-sm">{tr('Bring as much as you like at a time. Otto, Jun and Timo work here on dry mornings.', 'Có bao nhiêu góp bấy nhiêu, không cần đủ một lần. Sáng nào không mưa, Otto, Jun với Timo ra đây làm.')}</p>
    </Panel>
  );
}
