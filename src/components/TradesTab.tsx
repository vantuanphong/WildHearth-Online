import { sfx } from '../game/audio';
import { t } from '../game/i18n';
import {
  MAX_TRADE, RANK_LEVEL, RELEARN_COST, TRADES, TRADE_IDS, canChoose, chooseKnack, getTradeLevel, getTradePart,
} from '../game/trades';
import { PlayerSave, TradeId } from '../game/types';
import { PixelItemIcon, PixelItemKind } from './CardArt';

const ICON: Record<TradeId, PixelItemKind> = { fish: 'rod_1', farm: 'moon_berry', cook: 'shroom_stew', care: 'rope_hemp', mine: 'pickaxe', wood: 'axe' };

/** The trades: how far along each is, and the knack picked at levels 5 and 10. */
export function TradesTab({ save, onUpdate }: { save: PlayerSave; onUpdate: (next: PlayerSave) => void }) {
  const lang = save.language ?? 'en';
  return (
    <ul className="grid gap-3">
      {TRADE_IDS.map((id) => {
        const trade = TRADES[id];
        const level = getTradeLevel(save, id);
        return (
          <li key={id} className="note trade">
            <span className="trade-art"><PixelItemIcon kind={ICON[id]} /></span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <b>{t(lang, ...trade.name)}</b>
                <span className="tabular-nums">{t(lang, 'Level', 'Cấp')} {level}/{MAX_TRADE}</span>
              </div>
              <div className="hud-bar my-1 h-4 w-full" role="progressbar" aria-label={t(lang, ...trade.name)} aria-valuenow={Math.round(getTradePart(save, id) * 100)}>
                <div className="h-full bg-[#7FA848]" style={{ width: `${getTradePart(save, id) * 100}%` }} />
              </div>
              <p>{t(lang, ...(level > 1 ? trade.each(level) : trade.how))}</p>
              {(['five', 'ten'] as const).map((rank) => {
                if (level < RANK_LEVEL[rank]) {
                  // Only the next choice is announced
                  return rank === 'five' || level >= 5 ? <p key={rank} className="text-soft">{t(lang, `At level ${RANK_LEVEL[rank]} you pick a knack.`, `Cấp ${RANK_LEVEL[rank]} được chọn tài lẻ.`)}</p> : null;
                }
                const fresh = canChoose(save, id, rank);
                return (
                  <div key={rank} className="trade-pick" role="group" aria-label={t(lang, `Knack at level ${RANK_LEVEL[rank]}`, `Tài lẻ cấp ${RANK_LEVEL[rank]}`)}>
                    {trade[rank].map((knack, k) => {
                      const mine = save.trades?.[id]?.[rank] === k;
                      return (
                        <button
                          key={knack.name[0]}
                          type="button"
                          className={`btn ${mine ? 'btn-main' : ''}`}
                          aria-pressed={mine}
                          disabled={!mine && !fresh && save.gold < RELEARN_COST}
                          onClick={() => {
                            if (mine) return;
                            sfx.upgrade();
                            onUpdate(chooseKnack(save, id, rank, k as 0 | 1));
                          }}
                        >
                          <b>{t(lang, ...knack.name)}</b>
                          <span>{t(lang, ...knack.does)}</span>
                          {!mine && !fresh && <span className="opacity-75">{t(lang, `Change for ${RELEARN_COST} gold`, `Đổi mất ${RELEARN_COST} vàng`)}</span>}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
