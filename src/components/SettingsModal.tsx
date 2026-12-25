import { useRef, useState } from 'react';
import { t } from '../game/i18n';
import { AudioPrefs } from '../game/storage';
import { PlayerSave } from '../game/types';
import { DeviceSettings } from './DeviceSettings';
import { KeysTab } from './KeysTab';
import { Line, Panel, useNotice } from './Panel';

type SettingsTab = 'settings' | 'controls';

interface SettingsModalProps {
  save: PlayerSave;
  audioPrefs: AudioPrefs;
  onAudioChange: (next: AudioPrefs) => void;
  screenShake: boolean;
  onScreenShakeChange: (enabled: boolean) => void;
  onToggleLanguage: () => void;
  onZoom: (delta: number) => number | undefined;
  onReset: () => void;
  /** Takes the text of a save file; false when it is not one. */
  onImport: (text: string) => boolean;
  onClose: () => void;
}

const DEFAULT_ZOOM = 1.65;

export function SettingsModal({
  save, audioPrefs, onAudioChange, screenShake, onScreenShakeChange, onToggleLanguage, onZoom, onReset, onImport, onClose,
}: SettingsModalProps) {
  const lang = save.language ?? 'en';
  const tr = (en: string, vi: string) => t(lang, en, vi);
  const [tab, setTab] = useState<SettingsTab>('settings');
  const [zoom, setZoom] = useState(() => onZoom(0) ?? DEFAULT_ZOOM);
  const [confirmReset, setConfirmReset] = useState(false);
  const [found, setFound] = useState<string | null>(null);
  const [notice, flash] = useNotice();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const exportSave = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(save)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `bring-back-the-wind-day${save.dayCount}-lv${save.level}.json`;
    link.click();
    URL.revokeObjectURL(url);
    flash(tr('Save file downloaded', 'Đã tải bản lưu về máy'));
  };

  const changeZoom = (delta: number) => setZoom(onZoom(delta) ?? zoom);

  const volume = (label: string, key: 'bgmVolume' | 'sfxVolume') => (
    <Line label={label}>
      <input
        type="range"
        min={0}
        max={100}
        aria-label={label}
        value={Math.round(audioPrefs[key] * 100)}
        onChange={(e) => onAudioChange({ ...audioPrefs, [key]: Number(e.target.value) / 100 })}
        className="h-8 w-32 accent-[#C8702A] sm:w-52"
      />
      <span className="w-11">{Math.round(audioPrefs[key] * 100)}%</span>
    </Line>
  );

  const pad: Array<[string, string]> = [
    ['A', tr('Talk, farm, pick; jump when there is nothing to use', 'Nói chuyện, làm vườn, chọn; không có gì để dùng thì nhảy')],
    ['X', tr('Attack, hold for a combo', 'Đánh, giữ để ra combo')],
    ['B', tr('Dash, or go back', 'Lướt né, hoặc quay lại')],
    ['Y', tr('Tie up and feed a worn-out monster, give a gift; otherwise Falling Bell or Still Breath', 'Trói và cho quái ăn, tặng quà; không có gì thì ra Chuông Rơi, Tĩnh Tức')],
    ['LT', tr('Block; previous screen', 'Đỡ; bảng trước')],
    ['RT', tr('Drink a potion; next screen', 'Uống bình máu; bảng kế')],
    ['LB', tr('Next weapon, tab to the left', 'Đổi vũ khí, sang mục bên trái')],
    ['RB', tr('Next pet, tab to the right', 'Đổi thú cưng, sang mục bên phải')],
    ['D-pad', tr('Cards 1 to 4', 'Thẻ 1 tới 4')],
    ['Start', tr('Bag; from there LT and RT reach every screen', 'Túi đồ; từ đó bấm LT, RT để qua các bảng khác')],
    ['Back', tr('Map', 'Bản đồ')],
    ['L3 / R3', tr('Next rope or food / Pets', 'Đổi dây, đổi món / Thú cưng')],
  ];
  return (
    <Panel
      title={tr('Settings', 'Cài đặt')}
      lang={lang}
      tabs={[
        { id: 'settings', label: tr('Game', 'Chung') },
        { id: 'controls', label: tr('Keys', 'Phím tắt') },
      ]}
      tab={tab}
      onTab={setTab}
      middling
      notice={notice}
      onClose={onClose}
    >
      {tab === 'settings' && (
        <>
          <Line label={tr('Language', 'Ngôn ngữ')}>
            <button type="button" className="btn btn-choice" aria-pressed={lang === 'vi'} onClick={() => lang !== 'vi' && onToggleLanguage()}>
              Tiếng Việt
            </button>
            <button type="button" className="btn btn-choice" aria-pressed={lang === 'en'} onClick={() => lang !== 'en' && onToggleLanguage()}>
              English
            </button>
          </Line>
          <Line label={tr('Camera zoom', 'Thu phóng')}>
            <button type="button" className="btn btn-square" onClick={() => changeZoom(-0.18)} aria-label={tr('Zoom out', 'Thu nhỏ')}>
              −
            </button>
            <span className="w-12 text-center">{Math.round((zoom / DEFAULT_ZOOM) * 100)}%</span>
            <button type="button" className="btn btn-square" onClick={() => changeZoom(0.18)} aria-label={tr('Zoom in', 'Phóng to')}>
              +
            </button>
          </Line>
          <Line label={tr('Sound', 'Âm thanh')}>
            <input
              type="checkbox"
              checked={!audioPrefs.muted}
              aria-label={tr('Sound', 'Âm thanh')}
              onChange={(e) => onAudioChange({ ...audioPrefs, muted: !e.target.checked })}
              className="h-6 w-6 accent-[#C8702A]"
            />
          </Line>
          {volume(tr('Music', 'Nhạc'), 'bgmVolume')}
          {volume(tr('Effects', 'Hiệu ứng'), 'sfxVolume')}
          <DeviceSettings lang={lang} screenShake={screenShake} onScreenShakeChange={onScreenShakeChange} flash={flash} />
          <h3 className="font-display mt-6 text-2xl leading-none">{tr('Save file', 'Bản lưu')}</h3>
          <p className="text-soft mt-1 mb-2 text-sm">
            {tr('The game saves itself in this browser. Keep a file too, in case the browser is cleared or you change computers.', 'Game tự lưu trong trình duyệt này. Nên giữ thêm một file, phòng khi xóa dữ liệu trình duyệt hoặc đổi máy.')}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {found ? (
              <>
                <span className="w-full font-bold">{tr('Replace the game you are playing with the one in the file?', 'Thay game đang chơi bằng bản trong file?')}</span>
                <button type="button" className="btn btn-danger" onClick={() => {
                  if (!onImport(found)) flash(tr('That file is not a save of this game', 'File này không phải bản lưu của game'));
                  setFound(null);
                }}>
                  {tr('Replace', 'Thay luôn')}
                </button>
                <button type="button" className="btn" onClick={() => setFound(null)}>{tr('Never mind', 'Thôi')}</button>
              </>
            ) : (
              <>
                <button type="button" className="btn" onClick={exportSave}>{tr('Download', 'Tải về máy')}</button>
                <button type="button" className="btn" onClick={() => fileRef.current?.click()}>{tr('Open a file', 'Mở file đã lưu')}</button>
              </>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              aria-label={tr('Save file', 'Bản lưu')}
              onChange={async (e) => {
                const input = e.target;
                const text = await input.files?.[0]?.text();
                input.value = '';
                if (text) setFound(text);
              }}
            />
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {confirmReset ? (
              <>
                <span className="w-full font-bold">{tr('This erases your whole save.', 'Toàn bộ tiến trình sẽ bị xóa.')}</span>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => {
                    onReset();
                    onClose();
                  }}
                >
                  {tr('Erase and start over', 'Xóa và chơi lại')}
                </button>
                <button type="button" className="btn" onClick={() => setConfirmReset(false)}>
                  {tr('Keep playing', 'Chơi tiếp')}
                </button>
              </>
            ) : (
              <button type="button" className="btn" onClick={() => setConfirmReset(true)}>
                {tr('Start over', 'Chơi lại từ đầu')}
              </button>
            )}
          </div>
        </>
      )}

      {tab === 'controls' && (
        <>
        <KeysTab lang={lang} flash={flash} />
        <h3 className="font-display mt-6 mb-1 text-2xl leading-none">{tr('Controller', 'Tay cầm')}</h3>
        <div className="grid gap-x-10 sm:grid-cols-2">
          {pad.map(([key, action]) => (
            <Line key={key} label={action}>
              <kbd className="hud-kbd">{key}</kbd>
            </Line>
          ))}
        </div>
        </>
      )}
    </Panel>
  );
}
