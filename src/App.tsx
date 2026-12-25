import { useEffect, useRef, useState } from 'react';
import { BagModal } from './components/BagModal';
import { ComboDeckModal } from './components/ComboDeckModal';
import { LessonModal } from './components/LessonModal';
import { FavorModal } from './components/FavorModal';
import { SettingsModal } from './components/SettingsModal';
import { StoryModal } from './components/StoryModal';
import { GiftModal } from './components/GiftModal';
import { HeroMaker } from './components/HeroMaker';
import { HandbookModal } from './components/HandbookModal';
import { HeroProfileModal } from './components/HeroProfileModal';
import { HudOverlay } from './components/HudOverlay';
import { SlowOffer } from './components/SlowOffer';
import { PetsModal } from './components/PetsModal';
import { PressModal } from './components/PressModal';
import { TitleScreen } from './components/TitleScreen';
import { TOWN_TAB, TownModal } from './components/TownModal';
import { TowerModal } from './components/TowerModal';
import { TvModal } from './components/TvModal';
import { WorldMapModal } from './components/WorldMapModal';
import { useGamepad } from './components/useGamepad';
import { sfx } from './game/audio';
import { WildHearthEngine } from './game/engine';
import { prepareGround } from './game/groundCover';
import { prepareWorld } from './game/worldGround';
import {
  AudioPrefs,
  hasSavedGame,
  loadAudioPrefs,
  loadSave,
  loadScreenShake,
  parseSave,
  resetSave,
  saveAudioPrefs,
  saveLanguage,
  saveScreenShake,
  writeSave,
} from './game/storage';
import { HeroLook, LanguageCode, LiveHudSnapshot, PlayerSave } from './game/types';

type ActiveModal = null | 'bag' | 'deck' | 'pets' | 'shop' | 'forge' | 'kitchen' | 'home' | 'profile' | 'settings' | 'quests' | 'map' | 'tv' | 'gift' | 'lesson' | 'story' | 'favor' | 'press' | 'tower' | 'book';

const SCREENS: Array<{ id: ActiveModal; name: [en: string, vi: string] }> = [
  { id: 'bag', name: ['Bag', 'Túi đồ'] },
  { id: 'deck', name: ['Cards', 'Thẻ'] },
  { id: 'pets', name: ['Pets', 'Thú cưng'] },
  { id: 'profile', name: ['Hero', 'Nhân vật'] },
  { id: 'book', name: ['Notebook', 'Sổ tay'] },
  { id: 'map', name: ['Map', 'Bản đồ'] },
  { id: 'settings', name: ['Settings', 'Cài đặt'] },
];
function getScreenBeside(now: ActiveModal, by: number): ActiveModal {
  const at = SCREENS.findIndex((s) => s.id === now);
  return at < 0 ? null : SCREENS[(at + by + SCREENS.length) % SCREENS.length].id;
}

export default function App() {
  const [screen, setScreen] = useState<'title' | 'making' | 'playing'>('title');
  const [hasSave, setHasSave] = useState<boolean>(() => hasSavedGame());
  const [save, setSave] = useState<PlayerSave>(() => loadSave());
  const [hud, setHud] = useState<LiveHudSnapshot | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [host, setHost] = useState<string | null>(null);
  const [audioPrefs, setAudioPrefs] = useState<AudioPrefs>(() => {
    const prefs = loadAudioPrefs();
    sfx.setMuted(prefs.muted);
    sfx.setBgmVolume(prefs.bgmVolume);
    sfx.setSfxVolume(prefs.sfxVolume);
    return prefs;
  });

  const [screenShake, setScreenShake] = useState<boolean>(loadScreenShake);

  const [slow, setSlow] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<WildHearthEngine | null>(null);

  useEffect(prepareGround, []);
  useEffect(() => {
    document.documentElement.lang = save.language ?? 'en';
  }, [save.language]);
  useEffect(prepareWorld, []);
  /** The triggers of a controller leaf through the player's own screens, never into a shop. */
  const turnScreen = (by: number) => setActiveModal((now) => getScreenBeside(now, by) ?? now);
  useGamepad(engineRef, screen !== 'playing' || activeModal !== null, turnScreen);

  useEffect(() => {
    if (screen !== 'playing' || !canvasRef.current) return;

    const engine = new WildHearthEngine(canvasRef.current, save, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onSaveChange: (nextSave) => {
        setSave({ ...nextSave });
        setHasSave(true);
      },
      onOpenModal: (modal, npcId) => {
        setHost(npcId ?? null);
        setActiveModal(modal);
      },
      onSlow: () => setSlow(true),
    });
    engineRef.current = engine;
    engine.setScreenShake(screenShake);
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

  /** Nothing is erased until the new hero sets out. */
  const handleReset = () => {
    setActiveModal(null);
    setHud(null);
    setScreen('making');
  };
  const handleMade = (look: HeroLook, heroName: string) => {
    const fresh = { ...resetSave(), look, heroName };
    writeSave(fresh);
    startFrom(fresh);
  };
  const startFrom = (fresh: PlayerSave) => {
    setSave(fresh);
    setHasSave(true);
    setActiveModal(null);
    if (engineRef.current) {
      engineRef.current.resetToFresh(fresh);
    } else {
      setScreen('playing');
    }
  };

  /** Swaps the whole game for one from a file. False when the file is no save. */
  const handleImport = (text: string): boolean => {
    const read = parseSave(text);
    if (!read) return false;
    writeSave(read);
    startFrom(read);
    return true;
  };

  const handleScreenShake = (enabled: boolean) => {
    setScreenShake(enabled);
    saveScreenShake(enabled);
    engineRef.current?.setScreenShake(enabled);
  };

  const handleToggleLanguage = () => {
    const nextLang: LanguageCode = (save.language ?? 'en') === 'en' ? 'vi' : 'en';
    saveLanguage(nextLang);
    setSave({ ...save, language: nextLang });
    engineRef.current?.setLanguage(nextLang);
  };

  if (screen !== 'playing') {
    return (
      <>
        <TitleScreen
          hasSave={hasSave}
          level={save.level}
          language={save.language ?? 'en'}
          onToggleLanguage={handleToggleLanguage}
          onStart={hasSave ? handleStart : handleReset}
          onReset={handleReset}
        />
        {screen === 'making' && <HeroMaker lang={save.language ?? 'en'} onDone={handleMade} onClose={() => setScreen('title')} />}
      </>
    );
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#2E4F2C] select-none">
      <canvas
        ref={canvasRef}
        className="block h-full w-full cursor-crosshair"
        aria-label="Bring Back the Wind"
      />

      {hud && (
        <HudOverlay
          hud={hud}
          save={save}
          covered={activeModal !== null}
          onOpenModal={(modal) => {
            setHost(null);
            setActiveModal(modal);
          }}
          onSetWeapon={(w) => engineRef.current?.setWeapon(w)}
          onAttackHeld={(held) => engineRef.current?.setAttackHeld(held)}
          onManualCard={(slot) => engineRef.current?.triggerManualCard(slot)}
          onDash={() => engineRef.current?.triggerDash()}
          onJump={() => engineRef.current?.triggerJump()}
          onArt={() => engineRef.current?.triggerArt()}
          onBlockStart={() => engineRef.current?.setBlockingState(true)}
          onBlockEnd={() => engineRef.current?.setBlockingState(false)}
          onTame={() => engineRef.current?.triggerTame()}
          onRide={() => engineRef.current?.toggleRide()}
          onSwitchHeld={() => engineRef.current?.cycleHeld()}
          onUsePotion={() => engineRef.current?.triggerPotion()}
          onInteract={() => engineRef.current?.triggerInteract()}
          onStopPlacing={() => engineRef.current?.stopPlacing()}
          onClaimQuest={(id) => engineRef.current?.claimQuest(id)}
          onSkipTutorial={() => engineRef.current?.skipTutorial()}
          onJoystick={(x, y) => engineRef.current?.setJoystick(x, y)}
        />
      )}

      {slow && !activeModal && hud && !hud.quiet && <SlowOffer lang={hud.language} onDone={() => setSlow(false)} />}

      {activeModal === 'map' && hud && engineRef.current && (
        <WorldMapModal
          language={hud.language}
          currentZone={hud.zone}
          hero={engineRef.current.getHeroPosition()}
          goal={engineRef.current.getGoal()}
          camps={save.camps ?? []}
          paint={(canvas, region) => engineRef.current?.paintWorldMap(canvas, region)}
          onTravel={(zone) => {
            engineRef.current?.teleportZone(zone);
            setActiveModal(null);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'bag' && hud && (
        <BagModal
          save={save}
          hp={hud.hp}
          maxHp={hud.maxHp}
          onUpdate={handleSaveUpdate}
          onUsePotion={() => engineRef.current?.triggerPotion()}
          onDrink={(id) => engineRef.current?.drinkJuice(id)}
          onPlace={(id) => {
            setActiveModal(null);
            engineRef.current?.startPlacing(id);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'press' && (
        <PressModal save={save} timeOfDay={hud?.timeOfDay ?? save.timeOfDay} onUpdate={handleSaveUpdate} onClose={() => setActiveModal(null)} />
      )}

      {activeModal === 'deck' && (
        <ComboDeckModal
          save={save}
          onUpdate={handleSaveUpdate}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'pets' && (
        <PetsModal
          save={save}
          host={host}
          onUpdate={handleSaveUpdate}
          onEvolvePet={(uid) => engineRef.current?.evolvePet(uid)}
          onRide={() => engineRef.current?.toggleRide()}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'gift' && host && <GiftModal save={save} to={host} onUpdate={handleSaveUpdate} onClose={() => setActiveModal(null)} />}

      {activeModal === 'lesson' && host && (
        <LessonModal
          save={save}
          teacher={host}
          onUpdate={handleSaveUpdate}
          onService={setActiveModal}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'favor' && host && (
        <FavorModal
          save={save}
          from={host}
          onUpdate={handleSaveUpdate}
          onService={(service) => setActiveModal(service as ActiveModal)}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'story' && (
        <StoryModal
          save={save}
          onAnswer={() => {
            setActiveModal(null);
            engineRef.current?.answerStory();
          }}
          onService={(service, who) => {
            setHost(who);
            setActiveModal(service as ActiveModal);
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {[-1, 1].map((by) => {
        const beside = SCREENS.find((s) => s.id === getScreenBeside(activeModal, by));
        return beside && (
          <p key={by} className={`pad-turn ${by < 0 ? 'left-3' : 'right-3'}`}>
            <kbd className="hud-kbd">{by < 0 ? 'LT' : 'RT'}</kbd> {beside.name[save.language === 'vi' ? 1 : 0]}
          </p>
        );
      })}

      {activeModal === 'book' && hud && <HandbookModal save={save} counts={hud.lessonCounts} onClaimQuest={(id) => engineRef.current?.claimQuest(id)} onUpdate={handleSaveUpdate} onClose={() => setActiveModal(null)} />}

      {activeModal === 'tower' && <TowerModal save={save} onUpdate={handleSaveUpdate} onService={() => setActiveModal('home')} onClose={() => setActiveModal(null)} />}

      {activeModal === 'tv' && <TvModal save={save} timeOfDay={hud?.timeOfDay ?? save.timeOfDay} onClose={() => setActiveModal(null)} />}

      {activeModal && activeModal in TOWN_TAB && (
        <TownModal
          key={activeModal}
          save={save}
          initialTab={TOWN_TAB[activeModal]}
          host={host}
          timeOfDay={hud?.timeOfDay ?? save.timeOfDay}
          onUpdate={handleSaveUpdate}
          onSleep={() => engineRef.current?.sleepUntilMorning()}
          onClose={() => setActiveModal(null)}
          onClaimQuest={(id) => engineRef.current?.claimQuest(id)}
          onUpgradeWeapon={(w) => engineRef.current?.upgradeWeapon(w)}
          onForgeWeapon={(id) => engineRef.current?.forgeWeapon(id)}
          onCookRecipe={(r) => engineRef.current?.cookRecipe(r)}
          onCraftRelic={(r) => engineRef.current?.craftRelic(r)}
          onEquipRelic={(w, r) => engineRef.current?.equipRelic(w, r)}
        />
      )}

      {activeModal === 'profile' && <HeroProfileModal save={save} onUpdate={handleSaveUpdate} onClose={() => setActiveModal(null)} />}

      {activeModal === 'settings' && (
        <SettingsModal
          save={save}
          audioPrefs={audioPrefs}
          onAudioChange={handleAudioChange}
          screenShake={screenShake}
          onScreenShakeChange={handleScreenShake}
          onToggleLanguage={handleToggleLanguage}
          onZoom={(delta) => engineRef.current?.adjustZoom(delta)}
          onReset={handleReset}
          onImport={handleImport}
          onClose={() => setActiveModal(null)}
        />
      )}
    </div>
  );
}
