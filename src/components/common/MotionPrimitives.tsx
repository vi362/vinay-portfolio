import { animate, motion, useInView, useScroll, useSpring } from 'framer-motion';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useAnimationSettings } from '../../contexts/AnimationContext';
import type {
  AnimationIntensity,
  AnimationSectionKey,
  AnimationType,
} from '../../types/portfolio';

export const EASE_SMOOTH = [0.16, 1, 0.3, 1] as const;

function intensityDistance(intensity: AnimationIntensity): number {
  if (intensity === 'expressive') return 28;
  if (intensity === 'balanced') return 18;
  return 10;
}

export function getMotionInitial(
  type: AnimationType,
  intensity: AnimationIntensity = 'subtle'
): Record<string, number> {
  const d = intensityDistance(intensity);
  switch (type) {
    case 'fade-in':
      return { opacity: 0 };
    case 'fade-up':
      return { opacity: 0, y: d };
    case 'fade-down':
      return { opacity: 0, y: -d };
    case 'fade-left':
      return { opacity: 0, x: d };
    case 'fade-right':
      return { opacity: 0, x: -d };
    case 'scale-in':
      return { opacity: 0, scale: intensity === 'expressive' ? 0.94 : 0.97 };
    case 'slide-reveal':
      return { opacity: 0, x: -Math.round(d * 1.15) };
    case 'stagger-reveal':
      return { opacity: 0, y: Math.round(d * 0.85) };
    case 'none':
    default:
      return { opacity: 1 };
  }
}

export function getMotionAnimate(type: AnimationType): Record<string, number> {
  switch (type) {
    case 'scale-in':
      return { opacity: 1, scale: 1 };
    case 'fade-left':
    case 'fade-right':
    case 'slide-reveal':
      return { opacity: 1, x: 0 };
    case 'fade-up':
    case 'fade-down':
    case 'stagger-reveal':
      return { opacity: 1, y: 0 };
    case 'fade-in':
    case 'none':
    default:
      return { opacity: 1 };
  }
}

export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 });
  const { isGlobalEnabled } = useAnimationSettings();
  if (!isGlobalEnabled('scroll')) return null;
  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[2px] bg-accent origin-left z-50 pointer-events-none"
    />
  );
}

export function SectionReveal({
  children,
  className = '',
  delay = 0,
  sectionKey,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  sectionKey?: AnimationSectionKey;
}) {
  const { isGlobalEnabled, getSectionConfig } = useAnimationSettings();

  const sectionConfig = sectionKey ? getSectionConfig(sectionKey) : null;
  const triggerMode = sectionConfig?.trigger ?? 'viewport';
  const globalAllowed =
    triggerMode === 'load' ? isGlobalEnabled('entrance') : isGlobalEnabled('scroll');
  const sectionAllowed = sectionConfig
    ? sectionConfig.enabled && sectionConfig.animationType !== 'none'
    : true;

  if (!globalAllowed || !sectionAllowed) {
    return <div className={className}>{children}</div>;
  }

  const animType: AnimationType = sectionConfig?.animationType ?? 'fade-up';
  const intensity: AnimationIntensity = sectionConfig?.intensity ?? 'subtle';
  const durationSec = Math.max(0.05, (sectionConfig?.duration ?? 500) / 1000);
  const delaySec = Math.max(0, ((sectionConfig?.delay ?? 0) + delay * 1000) / 1000);
  const initial = getMotionInitial(animType, intensity);
  const target = getMotionAnimate(animType);

  if (triggerMode === 'load') {
    return (
      <motion.div
        initial={initial}
        animate={target}
        transition={{ duration: durationSec, delay: delaySec, ease: EASE_SMOOTH }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={initial}
      whileInView={target}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: durationSec, delay: delaySec, ease: EASE_SMOOTH }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function CountUpNumber({
  value,
  durationMs = 700,
  format = (n) => new Intl.NumberFormat('en-IN').format(Math.round(n)),
}: {
  value: number;
  durationMs?: number;
  format?: (n: number) => string;
}) {
  const { isGlobalEnabled } = useAnimationSettings();
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const shouldAnimate = isGlobalEnabled('countUp') && value > 0;
  const [display, setDisplay] = useState(() => (shouldAnimate ? 0 : value));

  useEffect(() => {
    if (!shouldAnimate) {
      setDisplay(value);
      return;
    }
    if (!inView) return;
    const controls = animate(0, value, {
      duration: Math.max(0.25, durationMs / 1000),
      ease: EASE_SMOOTH,
      onUpdate: (latest) => setDisplay(latest),
    });
    return () => controls.stop();
  }, [value, durationMs, inView, shouldAnimate]);

  return <span ref={ref}>{format(shouldAnimate ? display : value)}</span>;
}
