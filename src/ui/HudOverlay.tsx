import { useEffect, useRef, useState } from 'react';
import type { MutableRefObject, PointerEvent as ReactPointerEvent } from 'react';
import { BookOpen, Sparkles, Star, Volume2, VolumeX } from 'lucide-react';
import type { AppPhase, MemoryChapter } from '../data/types';
import type { JoystickVector } from '../scene/ExperienceCanvas';

interface HudOverlayProps {
  chapters: readonly MemoryChapter[];
  phase: AppPhase;
  progress: number;
  activeChapter: MemoryChapter | null;
  visitedIds: ReadonlySet<string>;
  hasReachedFinale: boolean;
  muted: boolean;
  controlsLocked: boolean;
  joystickRef: MutableRefObject<JoystickVector>;
  onToggleMute: () => void;
  onOpenChapter: (id: string) => void;
  onOpenSummary: () => void;
  onReopenFinale: () => void;
}

function VirtualJoystick({
  joystickRef,
  disabled,
}: {
  joystickRef: MutableRefObject<JoystickVector>;
  disabled: boolean;
}) {
  const baseRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxRadius = 32;

  useEffect(() => {
    if (disabled) {
      pointerIdRef.current = null;
      joystickRef.current.x = 0;
      joystickRef.current.y = 0;
      setKnob({ x: 0, y: 0 });
    }
  }, [disabled, joystickRef]);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    const kx = Math.cos(angle) * clampedDist;
    const ky = Math.sin(angle) * clampedDist;

    setKnob({ x: kx, y: ky });
    // Screen Y up is positive forward input
    joystickRef.current.x = kx / maxRadius;
    joystickRef.current.y = -ky / maxRadius;
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.stopPropagation();
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    pointerIdRef.current = null;
    joystickRef.current.x = 0;
    joystickRef.current.y = 0;
    setKnob({ x: 0, y: 0 });
  };

  return (
    <div
      ref={baseRef}
      role="group"
      aria-label="ปุ่มควบคุมทิศทางการเดิน"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      className="glass-pill pointer-events-auto relative flex h-24 w-24 touch-none items-center justify-center rounded-full opacity-85 transition-opacity hover:opacity-100"
    >
      <div className="h-14 w-14 rounded-full border border-[#322E3B]/8 bg-white/40" />
      <div
        className="absolute h-10 w-10 rounded-full bg-white shadow-[0_6px_16px_rgba(50,46,59,0.14)] ring-2 ring-[#FFB8B1]/60"
        style={{
          transform: `translate(${knob.x}px, ${knob.y}px)`,
        }}
      />
    </div>
  );
}

export function HudOverlay({
  chapters,
  phase,
  progress,
  activeChapter,
  visitedIds,
  hasReachedFinale,
  muted,
  controlsLocked,
  joystickRef,
  onToggleMute,
  onOpenChapter,
  onOpenSummary,
  onReopenFinale,
}: HudOverlayProps) {
  const [showHint, setShowHint] = useState(true);

  useEffect(() => {
    if (progress > 0.06) {
      setShowHint(false);
    }
  }, [progress]);

  const stopProp = (e: ReactPointerEvent) => {
    e.stopPropagation();
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar: Minimal Timeline Pill + Audio Button */}
      <div className="flex items-start justify-between gap-3">
        <div className="w-10 shrink-0 sm:w-32" />

        {/* Centered Pill Timeline Bar matching Concept Mockup #1 */}
        <div
          onPointerDown={stopProp}
          className="pointer-events-auto flex flex-col items-center gap-1.5"
        >
          <div className="glass-pill flex items-center gap-2.5 rounded-full px-4 py-2 sm:gap-3 sm:px-5">
            <div className="relative flex items-center gap-3.5 sm:gap-5">
              {/* Background Track */}
              <div className="absolute right-2 left-2 h-[2px] rounded-full bg-[#322E3B]/10" />
              {/* Filled Track */}
              <div
                className="absolute left-2 h-[2px] rounded-full bg-[#FFB8B1] transition-all duration-300"
                style={{ width: `calc((100% - 16px) * ${Math.min(1, Math.max(0, progress))})` }}
              />

              {chapters.map((ch) => {
                const isActive = activeChapter?.id === ch.id;
                const isVisited = visitedIds.has(ch.id);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    title={ch.title.trim() ? `${ch.periodLabel} — ${ch.title}` : ch.periodLabel}
                    aria-label={`ความทรงจำช่วง ${ch.periodLabel}`}
                    onClick={() => onOpenChapter(ch.id)}
                    className={`relative z-10 h-2.5 w-2.5 cursor-pointer rounded-full transition-transform duration-200 hover:scale-125 ${
                      isActive ? 'scale-125 ring-4 ring-[#FFB8B1]/35' : ''
                    }`}
                    style={{
                      backgroundColor: isVisited || isActive ? ch.accentColor : '#D9D4E2',
                    }}
                  />
                );
              })}

              {/* Finale Star */}
              <button
                type="button"
                title="ปลายทาง Happy New Year"
                aria-label="ฉากจบ Happy New Year"
                onClick={hasReachedFinale ? onReopenFinale : undefined}
                className={`relative z-10 flex h-4 w-4 items-center justify-center rounded-full transition-transform ${
                  hasReachedFinale
                    ? 'cursor-pointer bg-[#FFE69B] text-[#322E3B] hover:scale-110'
                    : 'bg-[#ECE9F2] text-[#A29BB0]'
                }`}
              >
                <Star className="h-2.5 w-2.5 fill-current" />
              </button>
            </div>
          </div>

          {/* Active Period Micro-Caption */}
          <div className="glass-pill rounded-full px-3 py-0.5 text-[11px] font-medium text-[#5F586D]">
            {phase === 'finale'
              ? 'ปลายทาง • Happy New Year'
              : activeChapter
                ? activeChapter.title.trim()
                  ? `${activeChapter.periodLabel} • ${activeChapter.title}`
                  : activeChapter.periodLabel
                : `${Math.round(progress * 100)}% ของปี 2026`}
          </div>
        </div>

        {/* Top-Right Controls */}
        <div
          onPointerDown={stopProp}
          className="pointer-events-auto flex shrink-0 items-center justify-end gap-2 sm:min-w-32"
        >
          {hasReachedFinale && (
            <button
              type="button"
              onClick={onOpenSummary}
              title="ดูการ์ดสรุปทั้งปี"
              aria-label="ดูการ์ดสรุปทั้งปี"
              className="glass-pill flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold text-[#322E3B] transition-transform hover:scale-105 active:scale-95"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#E5A93B]" />
              <span className="hidden sm:inline">สรุปปี</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'เปิดเสียงเพลง' : 'ปิดเสียงเพลง'}
            className="glass-pill flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[#322E3B] transition-transform hover:scale-105 active:scale-95"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Bottom Area: Joystick + Proximity Memory Button + Controls Hint */}
      {phase === 'walking' && (
        <div className="flex items-end justify-between gap-3 pb-1 sm:pb-2">
          {/* Left: Subtle Translucent Virtual Joystick */}
          <div onPointerDown={stopProp}>
            <VirtualJoystick joystickRef={joystickRef} disabled={controlsLocked} />
          </div>

          {/* Center: Contextual Memory Open Button or Initial Hint */}
          <div
            onPointerDown={stopProp}
            className="pointer-events-auto mb-2 flex flex-col items-center gap-2"
          >
            {activeChapter ? (
              <button
                type="button"
                onClick={() => onOpenChapter(activeChapter.id)}
                className="glass-card flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-[#322E3B] transition-transform hover:-translate-y-0.5 hover:scale-[1.02] active:scale-95 sm:text-sm"
              >
                <BookOpen className="h-4 w-4 text-[#E68A82]" />
                <span>เปิดดูความทรงจำ • {activeChapter.periodLabel}</span>
              </button>
            ) : hasReachedFinale ? (
              <button
                type="button"
                onClick={onReopenFinale}
                className="glass-pill flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-[#322E3B] transition-transform hover:scale-105 active:scale-95"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#E5A93B]" />
                <span>เปิดการ์ด Happy New Year</span>
              </button>
            ) : showHint ? (
              <div className="glass-pill rounded-full px-4 py-2 text-xs text-[#6B6478]">
                เดินไปข้างหน้าด้วยปุ่มลูกศร / WASD หรือแตะบนทางเดิน
              </div>
            ) : null}
          </div>

          {/* Right Spacer for Visual Balance */}
          <div className="w-10 shrink-0 sm:w-24" />
        </div>
      )}
    </div>
  );
}
