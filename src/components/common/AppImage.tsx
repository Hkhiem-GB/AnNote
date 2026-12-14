import { useEffect, useState, type ReactNode } from 'react';
import { imageService } from '../../services/imageService';

interface AppImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  fallback?: ReactNode;
  onClick?: () => void;
}

interface ImageResolutionState {
  src: string;
  url: string;
  hasError: boolean;
}

export function AppImage({ src, alt, className, fallback, onClick }: AppImageProps) {
  const [resolved, setResolved] = useState<ImageResolutionState>({
    src: '',
    url: '',
    hasError: false,
  });

  useEffect(() => {
    if (!src) return;
    let active = true;

    imageService
      .resolveDisplayUrl(src)
      .then((url) => {
        if (active) {
          setResolved({ src, url, hasError: !url });
        }
      })
      .catch(() => {
        if (active) {
          setResolved({ src, url: '', hasError: true });
        }
      });

    return () => {
      active = false;
    };
  }, [src]);

  if (!src || resolved.src !== src || resolved.hasError || !resolved.url) {
    return <>{fallback ?? null}</>;
  }

  return (
    <img
      src={resolved.url}
      alt={alt}
      className={className}
      onClick={onClick}
      onError={() => setResolved({ src, url: '', hasError: true })}
      loading="lazy"
    />
  );
}
