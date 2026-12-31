import { useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { Sparkles, Volume2, VolumeX } from 'lucide-react';

interface StartScreenProps {
  title: string;
  yearLabel: string;
  startButtonText: string;
  muted: boolean;
  onToggleMute: () => void;
  onButtonClick: () => void;
  onDodge: () => void;
  onStart: () => void;
}

const DODGE_OFFSETS: ReadonlyArray<{ x: number; y: number; scale: number }> = [
  { x: 0, y: 0, scale: 1 },
  { x: 76, y: -36, scale: 0.92 },
  { x: -82, y: -28, scale: 0.84 },
  { x: 84, y: 26, scale: 0.76 },
  { x: -74, y: 30, scale: 0.66 },
];

export function StartScreen({
  title,
  yearLabel,
  startButtonText,
  muted,
  onToggleMute,
  onButtonClick,
  onDodge,
  onStart,
}: StartScreenProps) {
  const [verified, setVerified] = useState(false);
  const [dodgeCount, setDodgeCount] = useState(0);

  const noVanished = dodgeCount >= DODGE_OFFSETS.length;
  const currentOffset = DODGE_OFFSETS[Math.min(dodgeCount, DODGE_OFFSETS.length - 1)];

  const triggerDodge = () => {
    onDodge();
    setDodgeCount((c) => Math.min(c + 1, DODGE_OFFSETS.length));
  };

  const handleNoPointerEnter = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && !noVanished) {
      triggerDodge();
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8">
      {/* Top Row: Year Pill & Audio Toggle */}
      <div className="flex items-center justify-between">
        <div className="glass-pill pointer-events-auto inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold text-[#5C5569]">
          <span className="h-2 w-2 rounded-full bg-[#FFB8B1]" />
          <span>{yearLabel}</span>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'เปิดเสียงเพลง' : 'ปิดเสียงเพลง'}
          className="glass-pill pointer-events-auto flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[#322E3B] transition-transform duration-150 hover:scale-105 active:scale-95"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>

      {/* Bottom Frosted Card */}
      <div className="mx-auto mb-4 w-full max-w-md sm:mb-8">
        <div className="glass-card pointer-events-auto rounded-[28px] px-6 py-6 text-center sm:px-8 sm:py-7">
          {!verified ? (
            <>
              <h1 className="text-2xl font-bold tracking-tight text-[#322E3B] sm:text-3xl">
                คุณใช่ Venus หรือไม่
              </h1>

              <div className="relative mt-6 flex min-h-[52px] items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onButtonClick();
                    setVerified(true);
                  }}
                  className="z-10 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#322E3B] px-7 py-3 text-sm font-semibold text-white shadow-[0_12px_28px_rgba(50,46,59,0.2)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#443E50] active:translate-y-0 active:scale-[0.98]"
                >
                  <span>ใช่ 🤍</span>
                </button>

                {!noVanished && (
                  <button
                    type="button"
                    onPointerEnter={handleNoPointerEnter}
                    onClick={triggerDodge}
                    style={{
                      transform: `translate(${currentOffset.x}px, ${currentOffset.y}px) scale(${currentOffset.scale})`,
                      opacity: Math.max(0.35, 1 - dodgeCount * 0.14),
                    }}
                    className="glass-pill inline-flex cursor-pointer items-center justify-center rounded-full px-6 py-3 text-sm font-semibold text-[#6E677A] transition-all duration-200 ease-out hover:text-[#322E3B]"
                  >
                    <span>ไม่ใช่</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-bold tracking-tight text-[#322E3B] sm:text-3xl">
                {title}
              </h1>

              <button
                type="button"
                onClick={onStart}
                className="mt-5 inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#322E3B] px-7 py-3 text-sm font-semibold text-white shadow-[0_12px_28px_rgba(50,46,59,0.2)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#443E50] active:translate-y-0 active:scale-[0.98]"
              >
                <Sparkles className="h-4 w-4 text-[#FFE69B]" />
                <span>{startButtonText}</span>
              </button>

              <p className="mt-3.5 text-[11px] text-[#90889E]">
                เดินได้ด้วย WASD / ปุ่มลูกศร หรือแตะบนทางเดิน
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
