import { motion } from 'framer-motion';
import { Cpu, Github } from 'lucide-react';
import type { ReactNode } from 'react';

export type TechBadgeId =
  | 'java'
  | 'spring-boot'
  | 'mysql'
  | 'python'
  | 'docker'
  | 'github'
  | 'ai';

interface TechBadgeProps {
  id: TechBadgeId;
  label: string;
  tilt?: number;
  floatDelay?: number;
  floatDistance?: number;
  animate?: boolean;
  compact?: boolean;
  className?: string;
}

function TechLogo({ id }: { id: TechBadgeId }): ReactNode {
  switch (id) {
    case 'java':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
          <path
            d="M8.8 17.6c-1.4.4-2.2.9-2.2 1.4 0 .9 2.4 1.6 5.4 1.6s5.4-.7 5.4-1.6c0-.5-.8-1-2.2-1.4"
            fill="none"
            stroke="#f97316"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M8.5 14.3h6.9c.1 1.9-1.4 3.4-3.45 3.4S8.4 16.2 8.5 14.3Z"
            fill="#f97316"
            fillOpacity="0.18"
            stroke="#60a5fa"
            strokeWidth="1.4"
          />
          <path
            d="M15.4 14.7h1.1a1.5 1.5 0 0 1 0 3h-1.2"
            fill="none"
            stroke="#60a5fa"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M10.8 12.1c-.9-1.2.9-2 0-3.3M13.6 12c-.9-1.2.9-2.2 0-3.6"
            fill="none"
            stroke="#f97316"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'spring-boot':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
          <path
            d="M12 2.5 20.2 7.25v9.5L12 21.5l-8.2-4.75v-9.5L12 2.5Z"
            fill="#22c55e"
            fillOpacity="0.18"
            stroke="#4ade80"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M12 6.8v5.2"
            stroke="#ffffff"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M9.1 8.8a4.5 4.5 0 1 0 5.8 0"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'mysql':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
          <ellipse cx="12" cy="6.5" rx="7" ry="2.8" fill="#38bdf8" fillOpacity="0.2" stroke="#38bdf8" strokeWidth="1.5" />
          <path
            d="M5 6.5v5.2c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8V6.5"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1.5"
          />
          <path
            d="M5 11.7v5.3c0 1.55 3.13 2.8 7 2.8s7-1.25 7-2.8v-5.3"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="1.5"
          />
        </svg>
      );
    case 'python':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
          <path
            d="M12 3.2c-3.1 0-3 1.35-3 1.35V7h3.2v.8H7.2S4.5 7.5 4.5 11.5s2.35 3.85 2.35 3.85H8.5V13.4s-.1-2.3 2.3-2.3h3.35s2.25 0 2.25-2.2V5.35S16.75 3.2 12 3.2Z"
            fill="#3b82f6"
          />
          <circle cx="10.2" cy="5.2" r="0.85" fill="#ffffff" />
          <path
            d="M12 20.8c3.1 0 3-1.35 3-1.35V17h-3.2v-.8h5s2.7.3 2.7-3.7-2.35-3.85-2.35-3.85H15.5v1.95s.1 2.3-2.3 2.3H9.85s-2.25 0-2.25 2.2v3.55S7.25 20.8 12 20.8Z"
            fill="#facc15"
          />
          <circle cx="13.8" cy="18.8" r="0.85" fill="#0f172a" />
        </svg>
      );
    case 'docker':
      return (
        <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true">
          <g fill="#38bdf8">
            <rect x="6" y="10.2" width="2.4" height="2.2" rx="0.4" />
            <rect x="9" y="10.2" width="2.4" height="2.2" rx="0.4" />
            <rect x="12" y="10.2" width="2.4" height="2.2" rx="0.4" />
            <rect x="9" y="7.4" width="2.4" height="2.2" rx="0.4" />
            <rect x="12" y="7.4" width="2.4" height="2.2" rx="0.4" />
          </g>
          <path
            d="M3.2 13.4c.1 3.7 2.8 6.4 7.7 6.4 4.7 0 8.3-2.4 9.5-6.2.8.1 1.6-.2 2-1-.9-.5-2-.4-2.8-.1-.3-1-1.1-1.6-2-1.8-.3 1-.2 2 .3 2.7H3.2Z"
            fill="#0284c7"
          />
        </svg>
      );
    case 'github':
      return <Github className="w-5 h-5 sm:w-6 sm:h-6 text-slate-900 dark:text-white" strokeWidth={1.75} aria-hidden="true" />;
    case 'ai':
      return <Cpu className="w-5 h-5 sm:w-6 sm:h-6 text-cyan-500 dark:text-cyan-300" strokeWidth={1.75} aria-hidden="true" />;
  }
}

export function TechBadge({
  id,
  label,
  tilt = 0,
  floatDelay = 0,
  floatDistance = 6,
  animate = true,
  compact = false,
  className = '',
}: TechBadgeProps) {
  const isAi = id === 'ai';

  return (
    <motion.div
      initial={animate ? { opacity: 0, scale: 0.85, rotate: tilt } : { rotate: tilt }}
      animate={
        animate
          ? {
              opacity: 1,
              scale: 1,
              rotate: tilt,
              y: [0, -floatDistance, 0],
            }
          : { opacity: 1, scale: 1, rotate: tilt }
      }
      transition={
        animate
          ? {
              opacity: { duration: 0.55, delay: 0.3 + floatDelay * 0.2 },
              scale: { duration: 0.55, delay: 0.3 + floatDelay * 0.2 },
              y: {
                duration: 4.4 + (floatDelay % 3) * 0.7,
                delay: floatDelay,
                repeat: Infinity,
                ease: 'easeInOut',
              },
            }
          : undefined
      }
      whileHover={
        animate
          ? {
              scale: 1.07,
              rotate: 0,
              transition: { duration: 0.18 },
            }
          : undefined
      }
      className={`select-none flex items-center gap-2 rounded-2xl border backdrop-blur-md shadow-lg transition-shadow duration-200 ${
        compact ? 'px-2.5 py-2' : 'px-3.5 py-2.5'
      } ${
        isAi
          ? 'bg-cyan-500/10 dark:bg-white/6 border-cyan-400/30 shadow-[0_0_24px_rgba(34,211,238,0.18),0_0_32px_rgba(168,85,247,0.14)] hover:shadow-[0_0_30px_rgba(34,211,238,0.38)]'
          : 'bg-white/80 dark:bg-white/5 border-slate-300/60 dark:border-white/10 hover:border-[#3b82f6]/50 hover:shadow-[0_0_22px_rgba(59,130,246,0.32)]'
      } ${className}`}
    >
      <TechLogo id={id} />
      <span
        className={`font-display font-semibold tracking-tight text-slate-900 dark:text-white whitespace-nowrap ${
          compact ? 'text-[11px]' : 'text-xs'
        }`}
      >
        {label}
      </span>
    </motion.div>
  );
}
