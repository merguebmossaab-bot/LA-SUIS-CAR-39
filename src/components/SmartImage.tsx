import { useEffect, useState } from 'react';
import { sanitizeImageUrl } from '../utils/security';

interface SmartImageProps {
  src: string;
  fallbackSrc?: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  loading?: 'eager' | 'lazy';
}

export default function SmartImage({
  src,
  fallbackSrc,
  alt,
  className = '',
  imgClassName = '',
  loading = 'lazy',
}: SmartImageProps) {
  const safePrimary = sanitizeImageUrl(src);
  const safeFallback = sanitizeImageUrl(fallbackSrc);
  const [currentSrc, setCurrentSrc] = useState(safePrimary || safeFallback);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setCurrentSrc(sanitizeImageUrl(src) || sanitizeImageUrl(fallbackSrc));
    setLoaded(false);
    setFailed(false);
  }, [src, fallbackSrc]);

  const handleError = () => {
    if (safeFallback && currentSrc !== safeFallback) {
      setCurrentSrc(safeFallback);
      return;
    }
    setFailed(true);
  };

  if (failed || !currentSrc) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-slate-100 dark:bg-[#16161B] ${className}`}
      >
        <svg
          viewBox="0 0 240 100"
          className="w-40 h-20 text-[#B89328] dark:text-[#D4AF37] opacity-80"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M28 66H212M42 66L58 43C63 36 71 32 80 32H144C154 32 163 37 169 45L194 49C204 51 210 58 210 66"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="70" cy="68" r="13" stroke="currentColor" strokeWidth="2.2" />
          <circle cx="172" cy="68" r="13" stroke="currentColor" strokeWidth="2.2" />
        </svg>
        <span className="mt-1 px-3 text-center text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-slate-100 dark:bg-[#121216] ${className}`}
    >
      {!loaded && (
        <div className="absolute inset-0 animate-pulse bg-slate-200/80 dark:bg-zinc-800/60" />
      )}
      <img
        src={currentSrc}
        alt={alt}
        loading={loading}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={handleError}
        className={`h-full w-full object-cover transition-opacity duration-500 ${
          loaded ? 'opacity-100' : 'opacity-0'
        } ${imgClassName}`}
      />
    </div>
  );
}
