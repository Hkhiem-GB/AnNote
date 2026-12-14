import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, X } from 'lucide-react';
import { useRegisterBackOverlay } from '../../hooks/useBackRegistry';
import { AppImage } from '../common/AppImage';

export interface LightboxSlide {
  src: string;
  title?: string;
  subtitle?: string;
  onOpenDetail?: () => void;
  detailLabel?: string;
}

interface LightboxProps {
  slides: LightboxSlide[];
  initialIndex?: number;
  isOpen: boolean;
  onClose: () => void;
}

function LightboxStage({
  slides,
  initialIndex,
  onClose,
}: {
  slides: LightboxSlide[];
  initialIndex: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(() =>
    Math.max(0, Math.min(initialIndex, Math.max(0, slides.length - 1)))
  );
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(slides.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [slides.length, onClose]);

  const current = slides[index] ?? slides[0];

  return (
    <div className="lightbox-overlay" role="dialog" aria-modal="true" aria-label="Xem ảnh toàn màn hình">
      <div className="lightbox-topbar">
        <span className="lightbox-counter">
          {index + 1} / {slides.length}
        </span>
        <button type="button" className="icon-circle-btn" onClick={onClose} aria-label="Đóng">
          <X size={20} />
        </button>
      </div>

      <div
        className="lightbox-stage"
        onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchStartX === null) return;
          const delta = touchStartX - e.changedTouches[0].clientX;
          if (delta > 45 && index < slides.length - 1) setIndex((i) => i + 1);
          if (delta < -45 && index > 0) setIndex((i) => i - 1);
          setTouchStartX(null);
        }}
      >
        {index > 0 && (
          <button
            type="button"
            className="lightbox-nav prev"
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            aria-label="Ảnh trước"
          >
            <ChevronLeft size={22} />
          </button>
        )}

        <AppImage
          src={current.src}
          alt={current.title ?? 'Ảnh'}
          className="lightbox-img"
          fallback={<div className="lightbox-fallback">Không thể tải ảnh</div>}
        />

        {index < slides.length - 1 && (
          <button
            type="button"
            className="lightbox-nav next"
            onClick={() => setIndex((i) => Math.min(slides.length - 1, i + 1))}
            aria-label="Ảnh tiếp theo"
          >
            <ChevronRight size={22} />
          </button>
        )}
      </div>

      {(current.title || current.subtitle || current.onOpenDetail) && (
        <div className="lightbox-footer">
          <div className="lightbox-meta">
            {current.title && <strong>{current.title}</strong>}
            {current.subtitle && <span>{current.subtitle}</span>}
          </div>
          {current.onOpenDetail && (
            <button
              type="button"
              className="btn-primary btn-sm"
              onClick={() => {
                onClose();
                current.onOpenDetail?.();
              }}
            >
              <span>{current.detailLabel ?? 'Mở chi tiết'}</span>
              <ExternalLink size={14} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function Lightbox({
  slides,
  initialIndex = 0,
  isOpen,
  onClose,
}: LightboxProps) {
  useRegisterBackOverlay(isOpen && slides.length > 0, onClose);

  if (!isOpen || slides.length === 0) return null;

  return (
    <LightboxStage
      key={`lb-${initialIndex}-${slides.length}`}
      slides={slides}
      initialIndex={initialIndex}
      onClose={onClose}
    />
  );
}
