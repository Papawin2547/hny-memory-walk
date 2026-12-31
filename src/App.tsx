import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SoundEngine } from './audio/soundEngine';
import { APP_CONFIG } from './data/memories';
import type { AppPhase } from './data/types';
import { ExperienceCanvas } from './scene/ExperienceCanvas';
import type { JoystickVector } from './scene/ExperienceCanvas';
import { FinaleCard } from './ui/FinaleCard';
import { HudOverlay } from './ui/HudOverlay';
import { MemoryModal } from './ui/MemoryModal';
import { StartScreen } from './ui/StartScreen';
import { SummaryCardModal } from './ui/SummaryCardModal';

export function App() {
  const [phase, setPhase] = useState<AppPhase>('start');
  const [progress, setProgress] = useState(0);
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const [openModalChapterId, setOpenModalChapterId] = useState<string | null>(null);
  const [visitedIds, setVisitedIds] = useState<Set<string>>(() => new Set());
  const [hasReachedFinale, setHasReachedFinale] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [muted, setMuted] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  const joystickRef = useRef<JoystickVector>({ x: 0, y: 0 });
  const soundRef = useRef<SoundEngine | null>(null);

  if (!soundRef.current) {
    soundRef.current = new SoundEngine(APP_CONFIG.bgmUrl);
  }

  useEffect(() => {
    const engine = soundRef.current;

    const unlockOnFirstGesture = () => {
      void engine?.unlock();
    };
    window.addEventListener('pointerdown', unlockOnFirstGesture, { once: true });
    window.addEventListener('keydown', unlockOnFirstGesture, { once: true });

    return () => {
      window.removeEventListener('pointerdown', unlockOnFirstGesture);
      window.removeEventListener('keydown', unlockOnFirstGesture);
      engine?.dispose();
    };
  }, []);

  const activeChapter = useMemo(
    () => APP_CONFIG.chapters.find((c) => c.id === activeChapterId) ?? null,
    [activeChapterId]
  );

  const openModalChapterIndex = useMemo(
    () => APP_CONFIG.chapters.findIndex((c) => c.id === openModalChapterId),
    [openModalChapterId]
  );

  const openModalChapter =
    openModalChapterIndex >= 0 ? APP_CONFIG.chapters[openModalChapterIndex] : null;

  const controlsLocked = openModalChapter !== null || showSummary;

  const handleButtonClick = useCallback(() => {
    void soundRef.current?.unlock().then(() => {
      soundRef.current?.playButtonClick();
    });
  }, []);

  const handleDodgeSound = useCallback(() => {
    void soundRef.current?.unlock().then(() => {
      soundRef.current?.playDodge();
    });
  }, []);

  const handleTapTargetSound = useCallback(() => {
    void soundRef.current?.unlock();
    soundRef.current?.playTapTarget();
  }, []);

  const handleStart = useCallback(() => {
    void soundRef.current?.unlock().then(() => {
      soundRef.current?.playMemoryOpen();
    });
    setPhase('walking');
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundRef.current?.setMuted(next);
      if (!next) {
        void soundRef.current?.unlock();
      }
      return next;
    });
  }, []);

  const handleActiveChapterChange = useCallback((id: string | null) => {
    setActiveChapterId(id);
    if (id) {
      setVisitedIds((prev) => {
        if (prev.has(id)) return prev;
        const next = new Set(prev);
        next.add(id);
        return next;
      });
    }
  }, []);

  const handleOpenChapter = useCallback((id: string) => {
    soundRef.current?.playMemoryOpen();
    setOpenModalChapterId(id);
    setVisitedIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const handleCloseChapter = useCallback(() => {
    soundRef.current?.playButtonClick();
    setOpenModalChapterId(null);
  }, []);

  const handleReachFinale = useCallback(() => {
    setHasReachedFinale(true);
    setPhase('finale');
    soundRef.current?.playFinaleChime();
  }, []);

  const handleExplore = useCallback(() => {
    soundRef.current?.playButtonClick();
    setPhase('walking');
  }, []);

  const handleReopenFinale = useCallback(() => {
    setPhase('finale');
    soundRef.current?.playFinaleChime();
  }, []);

  const handleReplay = useCallback(() => {
    soundRef.current?.playButtonClick();
    setShowSummary(false);
    setOpenModalChapterId(null);
    setHasReachedFinale(false);
    setVisitedIds(new Set());
    setActiveChapterId(null);
    setProgress(0);
    setResetSignal((n) => n + 1);
    setPhase('walking');
  }, []);

  const handleStepSound = useCallback(() => {
    soundRef.current?.playStep();
  }, []);

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#FBFBFD]">
      <ExperienceCanvas
        chapters={APP_CONFIG.chapters}
        finale={APP_CONFIG.finale}
        phase={phase}
        progress={progress}
        controlsLocked={controlsLocked}
        activeChapterId={activeChapterId}
        visitedIds={visitedIds}
        joystickRef={joystickRef}
        resetSignal={resetSignal}
        onProgressChange={setProgress}
        onActiveChapterChange={handleActiveChapterChange}
        onOpenChapter={handleOpenChapter}
        onReachFinale={handleReachFinale}
        onStepSound={handleStepSound}
        onTapTargetSound={handleTapTargetSound}
      />

      {phase === 'start' && (
        <StartScreen
          title={APP_CONFIG.title}
          yearLabel={APP_CONFIG.yearLabel}
          startButtonText={APP_CONFIG.startButtonText}
          muted={muted}
          onToggleMute={handleToggleMute}
          onButtonClick={handleButtonClick}
          onDodge={handleDodgeSound}
          onStart={handleStart}
        />
      )}

      {phase !== 'start' && (
        <HudOverlay
          chapters={APP_CONFIG.chapters}
          phase={phase}
          progress={progress}
          activeChapter={activeChapter}
          visitedIds={visitedIds}
          hasReachedFinale={hasReachedFinale}
          muted={muted}
          controlsLocked={controlsLocked}
          joystickRef={joystickRef}
          onToggleMute={handleToggleMute}
          onOpenChapter={handleOpenChapter}
          onOpenSummary={() => {
            handleButtonClick();
            setShowSummary(true);
          }}
          onReopenFinale={handleReopenFinale}
        />
      )}

      {phase === 'finale' && !showSummary && (
        <FinaleCard
          finale={APP_CONFIG.finale}
          onOpenSummary={() => {
            handleButtonClick();
            setShowSummary(true);
          }}
          onExplore={handleExplore}
          onReplay={handleReplay}
        />
      )}

      <MemoryModal
        chapter={openModalChapter}
        chapterIndex={openModalChapterIndex}
        onClose={handleCloseChapter}
      />

      <SummaryCardModal
        isOpen={showSummary}
        config={APP_CONFIG}
        visitedCount={visitedIds.size}
        onClose={() => {
          handleButtonClick();
          setShowSummary(false);
        }}
      />
    </main>
  );
}
