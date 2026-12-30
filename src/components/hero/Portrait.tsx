import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { safeExternalHref } from '../../utils/url';
import { EASE_SMOOTH } from '../common/MotionPrimitives';

const DEFAULT_PORTRAIT_SRC = '/assets/aistudio/vnuuu_b04692e0.png';

interface PortraitProps {
  imageUrl?: string;
  name: string;
  animate?: boolean;
  variant: 'desktop' | 'tablet' | 'mobile';
}

export function Portrait({ imageUrl, name, animate = true, variant }: PortraitProps) {
  const resolved = imageUrl ? safeExternalHref(imageUrl) : DEFAULT_PORTRAIT_SRC;
  const [src, setSrc] = useState(resolved);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setSrc(resolved);
    setFailed(false);
  }, [resolved]);

  const handleError = () => {
    if (src !== DEFAULT_PORTRAIT_SRC) {
      setSrc(DEFAULT_PORTRAIT_SRC);
    } else {
      setFailed(true);
    }
  };

  const sizeCls =
    variant === 'desktop'
      ? 'w-full max-w-[490px] xl:max-w-[540px] h-[min(78vh,680px)]'
      : variant === 'tablet'
      ? 'w-full max-w-[440px] h-[clamp(420px,54svh,570px)]'
      : 'w-full max-w-[300px] h-[360px]';

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <motion.div
      initial={animate ? { opacity: 0, y: 26, scale: 0.97 } : undefined}
      animate={animate ? { opacity: 1, y: 0, scale: 1 } : undefined}
      transition={{ duration: 0.85, ease: EASE_SMOOTH }}
      className={`relative flex items-end justify-center lg:justify-end ${sizeCls}`}
    >
      {/* Subtle dark-blue rim light behind suit and shoulders */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[12%] left-1/2 -translate-x-1/2 w-[78%] h-[68%] rounded-full bg-[#2563eb]/18 dark:bg-[#2563eb]/25 blur-[90px]"
      />

      {failed ? (
        <div
          role="img"
          aria-label={`${name} portrait placeholder`}
          className="relative flex items-center justify-center w-[72%] aspect-[3/4] rounded-3xl border border-slate-300/60 dark:border-white/15 bg-slate-200/60 dark:bg-[#0a1326]/80 font-display text-5xl font-extrabold text-[#2861B8] dark:text-[#60a5fa]"
        >
          {initials || 'VK'}
        </div>
      ) : (
        <div
          className="relative w-full h-full flex items-end justify-center lg:justify-end"
          style={{
            WebkitMaskImage: 'linear-gradient(to bottom, black 82%, transparent 100%)',
            maskImage: 'linear-gradient(to bottom, black 82%, transparent 100%)',
          }}
        >
          <img
            src={src}
            alt={`${name} — Java Backend Developer`}
            width={540}
            height={680}
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="async"
            onError={handleError}
            className="h-full w-auto max-w-full object-contain object-bottom drop-shadow-[0_12px_36px_rgba(29,78,216,0.22)] select-none"
          />
        </div>
      )}
    </motion.div>
  );
}
