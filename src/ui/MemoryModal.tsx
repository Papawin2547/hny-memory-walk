import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Maximize2, X } from 'lucide-react';
import { getPlaceholderSvg } from '../data/placeholderArt';
import type { MemoryChapter } from '../data/types';
import { useModalDialog } from './useModalDialog';

interface MemoryModalProps {
  chapter: MemoryChapter | null;
  chapterIndex: number;
  onClose: () => void;
}

export function MemoryModal({ chapter, chapterIndex, onClose }: MemoryModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [failedUrls, setFailedUrls] = useState<Set<string>>(() => new Set());
  const [isFullscreen, setIsFullscreen] = useState(false);

  useModalDialog(dialogRef, chapter !== null, onClose);

  useEffect(() => {
    setPhotoIndex(0);
    setFailedUrls(new Set());
    setIsFullscreen(false);
  }, [chapter?.id]);

  // If fullscreen lightbox is open, pressing Esc closes the lightbox first instead of the whole modal
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !isFullscreen) return;

    const handleCancel = (e: Event) => {
      e.preventDefault();
      setIsFullscreen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && (chapter?.photos.length ?? 0) > 1) {
        setPhotoIndex((i) => (i + 1) % (chapter?.photos.length ?? 1));
      } else if (e.key === 'ArrowLeft' && (chapter?.photos.length ?? 0) > 1) {
        const len = chapter?.photos.length ?? 1;
        setPhotoIndex((i) => (i - 1 + len) % len);
      }
    };

    dialog.addEventListener('cancel', handleCancel);
    window.addEventListener('keydown', handleKey);
    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      window.removeEventListener('keydown', handleKey);
    };
  }, [isFullscreen, chapter?.photos.length]);

  const photos = chapter?.photos ?? [];
  const currentPhoto = photos[photoIndex];
  const fallbackSrc =
    currentPhoto?.fallbackSvg ?? getPlaceholderSvg(Math.max(0, chapterIndex));
  const resolvedSrc =
    currentPhoto && !failedUrls.has(currentPhoto.url) ? currentPhoto.url : fallbackSrc;

  const hasMultiple = photos.length > 1;

  const handleImageError = () => {
    if (!currentPhoto) return;
    setFailedUrls((prev) => {
      const next = new Set(prev);
      next.add(currentPhoto.url);
      return next;
    });
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: isFullscreen ? 'none' : 'any' } as Record<string, string>)}
      aria-labelledby={chapter?.title.trim() ? 'memory-modal-title' : 'memory-modal-period'}
      className="cute-dialog w-full"
    >
      {chapter && (
        <div className="glass-card relative max-h-[86dvh] overflow-y-auto rounded-[30px] p-5 sm:p-6">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-3">
            <div
              id="memory-modal-period"
              className="inline-flex items-center gap-2 rounded-full bg-[#F6F4FA] px-3.5 py-1 text-xs font-semibold text-[#5E576B]"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: chapter.accentColor }}
              />
              <span>{chapter.periodLabel}</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่างความทรงจำ"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#F4F2F8] text-[#5E576B] transition-colors hover:bg-[#EAE6F2] hover:text-[#322E3B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Polaroid Photo Frame with Carousel + Click to Zoom Fullscreen */}
          <div className="relative mt-4 overflow-hidden rounded-[22px] bg-[#FAF8F5] p-2.5 shadow-[inset_0_0_0_1px_rgba(50,46,59,0.06)]">
            <div className="group relative aspect-[4/3] w-full overflow-hidden rounded-[16px] bg-[#F3F1F7]">
              <img
                src={resolvedSrc}
                alt={currentPhoto?.caption ?? chapter.periodLabel}
                onError={handleImageError}
                onClick={() => setIsFullscreen(true)}
                className="h-full w-full cursor-zoom-in object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />

              {/* Subtle Click-to-Expand Hint Badge */}
              <button
                type="button"
                aria-label="ดูรูปขนาดเต็ม"
                onClick={() => setIsFullscreen(true)}
                className="glass-pill absolute right-2.5 bottom-2.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#322E3B] opacity-85 transition-all hover:scale-105 hover:opacity-100"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>

              {hasMultiple && (
                <>
                  <button
                    type="button"
                    aria-label="รูปก่อนหน้า"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPhotoIndex((i) => (i - 1 + photos.length) % photos.length);
                    }}
                    className="glass-pill absolute top-1/2 left-2.5 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#322E3B] transition-transform hover:scale-105"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="รูปถัดไป"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPhotoIndex((i) => (i + 1) % photos.length);
                    }}
                    className="glass-pill absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#322E3B] transition-transform hover:scale-105"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>

            {currentPhoto?.caption && (
              <p className="mt-2.5 text-center text-xs text-[#766F82]">
                {currentPhoto.caption}
              </p>
            )}

            {hasMultiple && (
              <div className="mt-2 flex justify-center gap-1.5">
                {photos.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`ดูรูปที่ ${idx + 1}`}
                    onClick={() => setPhotoIndex(idx)}
                    className={`h-1.5 cursor-pointer rounded-full transition-all ${
                      idx === photoIndex ? 'w-5 bg-[#322E3B]' : 'w-1.5 bg-[#D4CFDF]'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Story Title & Natural Thai Copy */}
          {chapter.title.trim() && (
            <h1
              id="memory-modal-title"
              className="mt-4 text-xl font-bold tracking-tight text-[#322E3B]"
            >
              {chapter.title}
            </h1>
          )}
          <p
            className={`${
              chapter.title.trim() ? 'mt-2.5' : 'mt-4'
            } whitespace-pre-line text-sm leading-7 text-[#4E485B]`}
          >
            {chapter.story}
          </p>

          {chapter.link && (
            <a
              href={chapter.link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#FFF2F0] px-4 py-2 text-xs font-semibold text-[#A14D4A] ring-1 ring-[#FFB8B1]/50 transition-transform hover:-translate-y-0.5 hover:bg-[#FFE8E4]"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              <span>{chapter.link.label}</span>
            </a>
          )}

          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-full bg-[#322E3B] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#464054]"
            >
              เดินต่อกันเลย
            </button>
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox Overlay (renders cleanly inside native top-layer <dialog>) */}
      {chapter && isFullscreen && (
        <div
          onClick={() => setIsFullscreen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B1822]/92 p-4 backdrop-blur-md"
        >
          {/* Top Bar: Photo Counter & Close Button */}
          <div className="fixed inset-x-0 top-0 flex items-center justify-between p-4 sm:p-6">
            <div className="rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
              {chapter.periodLabel}
              {hasMultiple ? ` • ${photoIndex + 1} / ${photos.length}` : ''}
            </div>

            <button
              type="button"
              aria-label="ปิดรูปขนาดเต็ม"
              onClick={(e) => {
                e.stopPropagation();
                setIsFullscreen(false);
              }}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition-colors hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Full Uncropped Image */}
          <img
            src={resolvedSrc}
            alt={currentPhoto?.caption ?? chapter.periodLabel}
            onError={handleImageError}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[86dvh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
          />

          {/* Prev / Next Navigation in Fullscreen */}
          {hasMultiple && (
            <>
              <button
                type="button"
                aria-label="รูปก่อนหน้า"
                onClick={(e) => {
                  e.stopPropagation();
                  setPhotoIndex((i) => (i - 1 + photos.length) % photos.length);
                }}
                className="fixed top-1/2 left-3 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition-colors hover:bg-white/25 sm:left-6"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                aria-label="รูปถัดไป"
                onClick={(e) => {
                  e.stopPropagation();
                  setPhotoIndex((i) => (i + 1) % photos.length);
                }}
                className="fixed top-1/2 right-3 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition-colors hover:bg-white/25 sm:right-6"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}
        </div>
      )}
    </dialog>
  );
}
