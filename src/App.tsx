import { useEffect, useRef, useState } from 'react';
import { ComboDeckModal } from './components/ComboDeckModal';
import { HeroProfileModal } from './components/HeroProfileModal';
import { HudOverlay } from './components/HudOverlay';
import { PetsModal } from './components/PetsModal';
import { TitleScreen } from './components/TitleScreen';
import { TownModal } from './components/TownModal';
import { sfx } from './game/audio';
import { WildHearthEngine } from './game/engine';
import {
  AudioPrefs,
  hasSavedGame,
  loadAudioPrefs,
  loadSave,
  resetSave,
  saveAudioPrefs,
} from './game/storage';
import { LanguageCode, LiveHudSnapshot, PlayerSave, WeaponType, ZoneId } from './game/types';

type ActiveModal = null | 'deck' | 'pets' | 'shop' | 'blacksmith' | 'farm' | 'profile' | 'settings' | 'quests';

export default function App() {
  const [screen, setScreen] = useState<'title' | 'playing'>('title');
  const [hasSave, setHasSave] = useState<boolean>(() => hasSavedGame());
  const [save, setSave] = useState<PlayerSave>(() => loadSave());
  const [hud, setHud] = useState<LiveHudSnapshot | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [audioPrefs, setAudioPrefs] = useState<AudioPrefs>(() => {
    const prefs = loadAudioPrefs();
    sfx.setMuted(prefs.muted);
    sfx.setBgmVolume(prefs.bgmVolume);
    sfx.setSfxVolume(prefs.sfxVolume);
    return prefs;
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<WildHearthEngine | null>(null);

  useEffect(() => {
    if (screen !== 'playing' || !canvasRef.current) return;

    const engine = new WildHearthEngine(canvasRef.current, save, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onSaveChange: (nextSave) => {
        setSave({ ...nextSave });
        setHasSave(true);
      },
      onOpenModal: (modal) => {
        if (modal === 'farm') {
          setActiveModal('shop');
        } else {
          setActiveModal(modal);
        }
      },
    });
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // Intentionally initialize engine once when entering play mode
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  useEffect(() => {
    engineRef.current?.setPaused(activeModal !== null);
  }, [activeModal]);

  useEffect(() => {
    if (!activeModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveModal(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeModal]);

  const handleSaveUpdate = (next: PlayerSave) => {
    setSave(next);
    setHasSave(true);
    engineRef.current?.replaceSave(next);
  };

  const handleAudioChange = (next: AudioPrefs) => {
    setAudioPrefs(next);
    saveAudioPrefs(next);
    sfx.setMuted(next.muted);
    sfx.setBgmVolume(next.bgmVolume);
    sfx.setSfxVolume(next.sfxVolume);
  };

  const handleStart = () => {
    setSave(loadSave());
    setActiveModal(null);
    setScreen('playing');
  };

  const handleReset = () => {
    const fresh = resetSave();
    setSave(fresh);
    setHasSave(true);
    setActiveModal(null);
    if (engineRef.current) {
      engineRef.current.resetToFresh(fresh);
    } else {
      setScreen('playing');
    }
  };

  const handleToggleMute = () => {
    handleAudioChange({ ...audioPrefs, muted: !audioPrefs.muted });
  };

  const handleToggleLanguage = () => {
    const nextLang: LanguageCode = (save.language ?? 'en') === 'en' ? 'vi' : 'en';
    const next: PlayerSave = { ...save, language: nextLang };
    setSave(next);
    if (engineRef.current) {
      engineRef.current.setLanguage(nextLang);
    } else {
      handleSaveUpdate(next);
    }
  };

  if (screen === 'title') {
    return (
      <TitleScreen
        hasSave={hasSave}
        level={save.level}
        petsCount={save.pets.length}
        language={save.language ?? 'en'}
        onToggleLanguage={handleToggleLanguage}
        onStart={handleStart}
        onReset={handleReset}
      />
    );
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#2E4F2C] select-none">
      <canvas
        ref={canvasRef}
        className="block h-full w-full cursor-crosshair"
        aria-label="WildHearth Online game world"
      />

      {hud && (
        <HudOverlay
          hud={hud}
          save={save}
          muted={audioPrefs.muted}
          onToggleMute={handleToggleMute}
          onOpenModal={(m) => setActiveModal(m === 'farm' ? 'shop' : m)}
          onTeleportZone={(z: ZoneId) => engineRef.current?.teleportZone(z)}
          onSetWeapon={(w: WeaponType) => engineRef.current?.setWeapon(w)}
          onAttack={() => engineRef.current?.triggerAttack()}
          onManualCard={(slot) => engineRef.current?.triggerManualCard(slot)}
          onDash={() => engineRef.current?.triggerDash()}
          onBlockStart={() => engineRef.current?.setBlockingState(true)}
          onBlockEnd={() => engineRef.current?.setBlockingState(false)}
          onThrowOrb={() => engineRef.current?.triggerThrowHeartOrb()}
          onUsePotion={() => engineRef.current?.triggerPotion()}
          onInteract={() => engineRef.current?.triggerInteract()}
          onZoomIn={() => engineRef.current?.adjustZoom(0.18)}
          onZoomOut={() => engineRef.current?.adjustZoom(-0.18)}
          onClaimQuest={(id) => engineRef.current?.claimQuest(id)}
          onCyclePet={() => engineRef.current?.cyclePet()}
          onToggleLanguage={handleToggleLanguage}
          onJoystick={(x, y) => engineRef.current?.setJoystick(x, y)}
        />
      )}

      {(activeModal === 'deck' || activeModal === 'blacksmith') && (
        <ComboDeckModal
          save={save}
          onUpdate={handleSaveUpdate}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'pets' && (
        <PetsModal
          save={save}
          onUpdate={handleSaveUpdate}
          onEvolvePet={(uid) => engineRef.current?.evolvePet(uid)}
          onClose={() => setActiveModal(null)}
        />
      )}

      {(activeModal === 'shop' || activeModal === 'quests') && (
        <TownModal
          key={activeModal}
          save={save}
          initialTab={activeModal === 'quests' ? 'quests' : 'village'}
          onUpdate={handleSaveUpdate}
          onSleep={() => engineRef.current?.sleepUntilMorning()}
          onClose={() => setActiveModal(null)}
          onOpenDeck={() => setActiveModal('deck')}
          onOpenPets={() => setActiveModal('pets')}
          onClaimQuest={(id) => engineRef.current?.claimQuest(id)}
          onUpgradeWeapon={(w) => engineRef.current?.upgradeWeapon(w)}
          onCookRecipe={(r) => engineRef.current?.cookRecipe(r)}
          onCraftRelic={(r) => engineRef.current?.craftRelic(r)}
          onEquipRelic={(w, r) => engineRef.current?.equipRelic(w, r)}
        />
      )}

      {(activeModal === 'profile' || activeModal === 'settings') && (
        <HeroProfileModal
          save={save}
          audioPrefs={audioPrefs}
          initialTab={activeModal === 'settings' ? 'settings' : 'profile'}
          onUpdate={handleSaveUpdate}
          onAudioChange={handleAudioChange}
          onReset={handleReset}
          onClose={() => setActiveModal(null)}
        />
      )}
    </div>
  );
}
