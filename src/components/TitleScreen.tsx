import { useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import titleHeroArt from '../assets/images/pixel_town_farm_1797708852771.jpg';

interface TitleScreenProps {
  hasSave: boolean;
  level: number;
  petsCount: number;
  onStart: () => void;
  onReset: () => void;
}

export function TitleScreen({ hasSave, level, petsCount, onStart, onReset }: TitleScreenProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-between overflow-hidden bg-[#1D1610] px-4 py-8 md:py-10">
      <img
        src={titleHeroArt}
        alt="Thị trấn và nông trại WildHearth Online phong cách Pixel 2D"
        className="absolute inset-0 h-full w-full scale-[1.02] object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#1A120C]/65 via-transparent to-[#1A120C]/80" />

      <div className="relative z-10 mt-6 flex flex-col items-center text-center md:mt-10">
        <h1 className="font-display text-balance text-5xl font-bold tracking-tight text-[#FFF8E2] drop-shadow-[0_5px_0_#2A170C] sm:text-6xl md:text-7xl">
          WildHearth{' '}
          <span className="text-[#FFE07D]">Online</span>
        </h1>
        <p className="mt-2.5 text-sm font-semibold tracking-wide text-[#F6E4B8] drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
          Săn quái · Thuần hóa · Vun trồng mái ấm
        </p>
      </div>

      <div className="relative z-10 mb-4 flex flex-col items-center gap-3 md:mb-8">
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onStart}
            className="rpg-btn-gold inline-flex items-center gap-2.5 rounded-xl px-10 py-3.5 text-base font-extrabold shadow-[0_8px_24px_rgba(0,0,0,0.5)]"
          >
            <Play className="h-4.5 w-4.5 fill-current" aria-hidden="true" />
            {hasSave ? `Chơi tiếp · Cấp ${level}` : 'Bắt đầu phiêu lưu'}
          </button>

          {hasSave && !confirmReset && (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="rpg-btn-wood inline-flex items-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Chơi mới
            </button>
          )}
        </div>

        {hasSave && confirmReset && (
          <div className="flex items-center gap-2.5 rounded-xl border-2 border-[#E05A47] bg-[#3B1611]/95 px-4 py-2 shadow-xl">
            <span className="text-xs font-bold text-[#FFD5CE]">Xóa tiến độ cũ?</span>
            <button
              type="button"
              onClick={() => {
                setConfirmReset(false);
                onReset();
              }}
              className="rounded-lg bg-[#E05A47] px-3 py-1 text-xs font-extrabold text-white hover:bg-[#EE6C59]"
            >
              Xóa & chơi mới
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-lg bg-[#3B2518] px-2.5 py-1 text-xs font-bold text-[#F0E2C4] hover:bg-[#4D3222]"
            >
              Hủy
            </button>
          </div>
        )}

        {hasSave && !confirmReset && (
          <span className="text-xs font-semibold text-[#F6E4B8]/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] tabular-nums">
            {petsCount} pet đồng hành · Phím tắt xem trong Cài đặt
          </span>
        )}
      </div>
    </div>
  );
}
