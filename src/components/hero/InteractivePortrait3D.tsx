import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { MapPin, User } from 'lucide-react';
import { useEffect, useState, type MouseEvent } from 'react';
import type { PersonalInfo } from '../../types/portfolio';
import { safeExternalHref } from '../../utils/url';
import { EASE_SMOOTH } from '../common/MotionPrimitives';

const BACKDROP_URL = '/src/assets/images/portrait_stage_bg_1798369883546.jpg';

export function InteractivePortrait3D({ profile }: { profile: PersonalInfo }) {
  const reduce = useReducedMotion();
  const [canHover, setCanHover] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [profile.profileImageUrl]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => setCanHover(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const smoothX = useSpring(rawX, { stiffness: 160, damping: 24, mass: 0.6 });
  const smoothY = useSpring(rawY, { stiffness: 160, damping: 24, mass: 0.6 });

  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-6, 6]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [5, -5]);
  const bgX = useTransform(smoothX, [-0.5, 0.5], [-10, 10]);
  const bgY = useTransform(smoothY, [-0.5, 0.5], [-8, 8]);
  const fgX = useTransform(smoothX, [-0.5, 0.5], [6, -6]);
  const fgY = useTransform(smoothY, [-0.5, 0.5], [5, -5]);

  const interactive = canHover && !reduce;

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    rawX.set((e.clientX - rect.left) / rect.width - 0.5);
    rawY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  const hasPhoto = Boolean(profile.profileImageUrl && !imgError);
  const initials = (profile.fullName || 'VK')
    .split(/\s+/)
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 16, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.65, ease: EASE_SMOOTH }}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="relative w-full h-full min-h-[380px] sm:min-h-[440px] lg:min-h-[500px] flex items-center justify-center"
      style={{ perspective: 1200 }}
    >
      <motion.div
        animate={reduce ? undefined : { y: [0, -7, 0] }}
        transition={reduce ? undefined : { duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
        style={interactive ? { rotateX, rotateY, transformStyle: 'preserve-3d' } : undefined}
        className="relative w-full max-w-[440px] h-full min-h-[380px] sm:min-h-[440px] lg:min-h-[500px] rounded-2xl overflow-hidden border border-line bg-[#0B111C] shadow-[0_30px_70px_-24px_rgba(2,6,23,0.55)]"
      >
        {/* Depth Layer 1: Architectural studio louvers backdrop */}
        <motion.img
          src={BACKDROP_URL}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          style={interactive ? { x: bgX, y: bgY, scale: 1.07 } : { scale: 1.03 }}
          className="absolute inset-0 w-full h-full object-cover opacity-90 select-none pointer-events-none"
        />

        {/* Restrained cool rim light gradient */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-tr from-[#0A0E17]/80 via-transparent to-sky-500/15 pointer-events-none"
        />

        {/* Depth Layer 2: Actual uploaded portrait OR refined architectural monogram frame */}
        {hasPhoto ? (
          <motion.img
            src={safeExternalHref(profile.profileImageUrl)}
            alt={`Portrait photograph of ${profile.fullName}, ${profile.professionalTitle}`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            style={interactive ? { x: fgX, y: fgY, scale: 1.03, translateZ: 28 } : undefined}
            className="absolute inset-0 w-full h-full object-cover object-top"
          />
        ) : (
          <motion.div
            style={interactive ? { x: fgX, y: fgY, translateZ: 24 } : undefined}
            className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center"
          >
            <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-2xl border border-white/15 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center shadow-2xl">
              <span className="font-display text-5xl font-bold tracking-tight text-slate-100 select-none">
                {initials}
              </span>
            </div>
            <p className="mt-6 text-xs font-medium text-slate-300/90 max-w-[230px] leading-relaxed">
              Portrait frame ready for your real headshot — upload anytime in Admin &rarr; Profile &amp; Images.
            </p>
            <div className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-slate-400">
              <User className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Preserves original aspect &amp; proportions</span>
            </div>
          </motion.div>
        )}

        {/* Measured bottom scrim for crisp caption contrast */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#05080F]/90 via-[#05080F]/45 to-transparent pointer-events-none"
        />

        {/* Subtle bottom caption */}
        <motion.div
          style={interactive ? { translateZ: 36 } : undefined}
          className="absolute inset-x-0 bottom-0 p-6 flex items-end justify-between gap-4"
        >
          <div>
            <p className="font-display text-lg font-semibold text-white leading-tight">
              {profile.fullName}
            </p>
            <p className="text-xs text-slate-300 mt-0.5">{profile.professionalTitle}</p>
          </div>
          {profile.location && (
            <p className="hidden sm:inline-flex items-center gap-1 text-xs text-slate-300 shrink-0">
              <MapPin className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
              <span>{profile.location.split(',')[0]}</span>
            </p>
          )}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
