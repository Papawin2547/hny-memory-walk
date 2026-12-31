import { Compass, RotateCcw, Sparkles } from 'lucide-react';
import type { FinaleConfig } from '../data/types';

interface FinaleCardProps {
  finale: FinaleConfig;
  onOpenSummary: () => void;
  onExplore: () => void;
  onReplay: () => void;
}

export function FinaleCard({
  finale,
  onOpenSummary,
  onExplore,
  onReplay,
}: FinaleCardProps) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center p-4 pb-5 sm:p-7">
      <div className="glass-card pointer-events-auto max-h-[66dvh] w-full max-w-xl overflow-y-auto rounded-[30px] px-6 py-5 text-center sm:px-8 sm:py-6">
        <p className="text-xs font-medium text-[#7D758C]">{finale.subheading}</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#322E3B] sm:text-3xl">
          {finale.heading}
        </h2>

        <p className="mt-3 text-sm leading-7 text-[#534D60]">{finale.message}</p>
        {finale.signature.trim() && (
          <p className="mt-2.5 text-xs font-medium text-[#8B829B]">— {finale.signature}</p>
        )}

        {/* Minimal Pill Actions */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onOpenSummary}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#322E3B] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_10px_24px_rgba(50,46,59,0.18)] transition-transform hover:-translate-y-0.5 hover:bg-[#464054] active:scale-95"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#FFE69B]" />
            <span>ดูการ์ดสรุปทั้งปี</span>
          </button>

          <button
            type="button"
            onClick={onExplore}
            className="glass-pill inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold text-[#322E3B] transition-transform hover:-translate-y-0.5 active:scale-95"
          >
            <Compass className="h-3.5 w-3.5 text-[#766F82]" />
            <span>เดินเล่นต่อ</span>
          </button>

          <button
            type="button"
            onClick={onReplay}
            className="glass-pill inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold text-[#322E3B] transition-transform hover:-translate-y-0.5 active:scale-95"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#766F82]" />
            <span>เริ่มใหม่</span>
          </button>
        </div>
      </div>
    </div>
  );
}
