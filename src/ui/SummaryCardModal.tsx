import { useRef } from 'react';
import { Heart, Sparkles, X } from 'lucide-react';
import { getPlaceholderSvg } from '../data/placeholderArt';
import type { AppConfig } from '../data/types';
import { useModalDialog } from './useModalDialog';

interface SummaryCardModalProps {
  isOpen: boolean;
  config: AppConfig;
  visitedCount: number;
  onClose: () => void;
}

export function SummaryCardModal({
  isOpen,
  config,
  visitedCount,
  onClose,
}: SummaryCardModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useModalDialog(dialogRef, isOpen, onClose);

  const totalChapters = config.chapters.length;

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="summary-card-title"
      className="cute-dialog w-full"
    >
      {isOpen && (
        <div className="glass-card relative max-h-[88dvh] overflow-y-auto rounded-[32px] p-6">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF5E6] px-3.5 py-1 text-xs font-semibold text-[#6F5841]">
              <Sparkles className="h-3.5 w-3.5 text-[#E8A944]" />
              <span>{config.yearLabel}</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดการ์ดสรุปทั้งปี"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#F4F2F8] text-[#5E576B] transition-colors hover:bg-[#EAE6F2] hover:text-[#322E3B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 text-center">
            <h1
              id="summary-card-title"
              className="text-2xl font-bold tracking-tight text-[#322E3B]"
            >
              {config.title}
            </h1>
            <p className="mt-1 text-xs text-[#766F82]">
              เก็บความทรงจำระหว่างทางไปแล้ว {visitedCount} / {totalChapters} ช่วงเวลา
            </p>
          </div>

          {/* Mini Polaroid Filmstrip Preview */}
          <div className="mt-4 grid grid-cols-3 gap-2">
            {config.chapters.slice(0, 6).map((ch, idx) => {
              const photo = ch.photos[0];
              const fallback = photo?.fallbackSvg ?? getPlaceholderSvg(idx);
              return (
                <div
                  key={ch.id}
                  className="rounded-2xl bg-white p-1.5 shadow-[0_4px_14px_rgba(50,46,59,0.06)] ring-1 ring-[#322E3B]/5"
                >
                  <div className="aspect-square overflow-hidden rounded-xl bg-[#F5F3F9]">
                    <img
                      src={photo?.url ?? fallback}
                      alt={ch.title}
                      onError={(e) => {
                        if (e.currentTarget.src !== fallback) {
                          e.currentTarget.src = fallback;
                        }
                      }}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <p className="mt-1 truncate text-center text-[10px] font-medium text-[#6B6478]">
                    {ch.periodLabel}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Steam / Discord Recap Highlight Grid */}
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {config.summaryHighlights.map((item, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-[#FAF8FC] px-3.5 py-3 ring-1 ring-[#322E3B]/5"
              >
                <div className="text-[11px] text-[#7D768B]">{item.label}</div>
                <div className="mt-0.5 text-sm font-bold text-[#322E3B]">{item.value}</div>
              </div>
            ))}
          </div>

          {/* Closing Heart Note */}
          <div className="mt-4 rounded-2xl bg-[#FFF4F3] px-4 py-3.5 text-center">
            <Heart className="mx-auto h-4 w-4 fill-[#FF9AA6] text-[#FF9AA6]" />
            <p className="mt-1.5 text-xs leading-6 font-medium text-[#5B4950]">
              {config.summaryNote}
            </p>
          </div>
        </div>
      )}
    </dialog>
  );
}
