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

      <div className="relative z-10 flex flex-col items-center text-center">
        <h1 className="font-display text-balance text-5xl font-bold tracking-tight text-[#FFF8E2] drop-shadow-[0_4px_0_#2A170C] sm:text-6xl md:text-7xl">
          WildHearth{' '}
          <span className="text-[#FFE07D]">Online</span>
        </h1>
        <p className="mt-2 rounded-lg border-2 border-[#2A170C] bg-[#3B2212]/80 px-4 py-1 text-xs font-bold tracking-wide text-[#F6DF9C] shadow-[0_2px_0_#1D110A]">
          Pixel 2D · Săn quái · Bắt pet · Trồng cây · Combo 10 thẻ
        </p>
      </div>

      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center gap-3">
        <div className="rpg-wood-panel rpg-gold-trim flex w-full flex-col items-center gap-3 rounded-2xl px-6 py-4">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStart}
              className="rpg-btn-gold inline-flex items-center gap-2 rounded-xl px-8 py-3 text-sm font-extrabold"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              {hasSave ? `Chơi tiếp (Cấp ${level})` : 'Vào chơi ngay'}
            </button>

            {hasSave && !confirmReset && (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="rpg-btn-wood inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Chơi lại từ đầu
              </button>
            )}

            {hasSave && confirmReset && (
              <div className="flex items-center gap-2 rounded-xl border-2 border-[#E05A47] bg-[#4A1C16]/95 px-3 py-1.5">
                <span className="text-xs font-bold text-[#FFD5CE]">Xóa file lưu?</span>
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
              <span className="text-xs font-bold text-[#FFE8B0] tabular-nums">
                Cấp {level} · {petsCount} pet đồng hành
              </span>
            )}
          </div>

          <div className="grid w-full grid-cols-4 gap-x-2 gap-y-1.5 border-t border-[#E5B44C]/35 pt-3 text-center text-[11px] font-semibold text-[#F6E6C6] sm:grid-cols-6">
            <span><strong className="text-[#FFE07D]">WASD</strong> Di chuyển</span>
            <span><strong className="text-[#FFE07D]">Trái</strong> Đánh</span>
            <span><strong className="text-[#FFE07D]">Phải</strong> Đỡ</span>
            <span><strong className="text-[#FFE07D]">Space</strong> Lướt</span>
            <span><strong className="text-[#FFE07D]">F</strong> Bắt pet</span>
            <span><strong className="text-[#FFE07D]">E</strong> Tương tác</span>
            <span><strong className="text-[#FFE07D]">Q</strong> Đổi vũ khí</span>
            <span><strong className="text-[#FFE07D]">R</strong> Uống thuốc</span>
            <span><strong className="text-[#FFE07D]">C</strong> Combo</span>
            <span><strong className="text-[#FFE07D]">P</strong> Pet</span>
            <span><strong className="text-[#FFE07D]">B</strong> Tiệm</span>
            <span><strong className="text-[#FFE07D]">1–0</strong> Dùng thẻ</span>
          </div>
        </div>
      </div>
    </div>
  );
}
