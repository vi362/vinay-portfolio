import { motion } from 'framer-motion';

export function PlanetHorizon({ animate = true }: { animate?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[220px] sm:h-[260px] lg:h-[300px] overflow-hidden z-[1]"
    >
      {/* Subtle glowing planetary horizon rising at bottom-center */}
      <div
        className="absolute left-1/2 -translate-x-1/2 -bottom-[340px] sm:-bottom-[370px] lg:-bottom-[395px] w-[155%] sm:w-[130%] lg:w-[108%] h-[490px] sm:h-[530px] lg:h-[570px] rounded-[50%] blur-[38px] opacity-40 dark:opacity-75"
        style={{
          background:
            'radial-gradient(ellipse at 50% 8%, rgba(57, 121, 232, 0.55) 0%, rgba(29, 78, 216, 0.28) 38%, rgba(2, 3, 9, 0) 72%)',
        }}
      />

      <div
        className="absolute left-1/2 -translate-x-1/2 -bottom-[365px] sm:-bottom-[395px] lg:-bottom-[420px] w-[160%] sm:w-[135%] lg:w-[112%] h-[490px] sm:h-[530px] lg:h-[570px] rounded-[50%] overflow-hidden border-t border-[#60a5fa]/50 shadow-[0_-10px_50px_rgba(37,99,235,0.35),inset_0_24px_70px_rgba(29,78,216,0.28)]"
        style={{
          background:
            'radial-gradient(ellipse at 50% 6%, #0b2452 0%, #051128 34%, #02040b 75%)',
        }}
      />

      {/* Luminous flowing blue wave ribbons extending from left to right */}
      <motion.svg
        viewBox="0 0 1440 300"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full opacity-55 dark:opacity-95"
        animate={animate ? { y: [0, -3, 0] } : undefined}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
      >
        <defs>
          <linearGradient id="vk-ribbon-1" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.65" />
            <stop offset="28%" stopColor="#60a5fa" stopOpacity="0.32" />
            <stop offset="55%" stopColor="#2563eb" stopOpacity="0.18" />
            <stop offset="82%" stopColor="#3979E8" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#60a5fa" stopOpacity="0.72" />
          </linearGradient>
          <linearGradient id="vk-ribbon-2" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.5" />
            <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0.6" />
          </linearGradient>
          <linearGradient id="vk-ribbon-fill" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Soft luminous filled wave sheet */}
        <path
          d="M -20 265 C 190 155 340 275 560 220 C 780 165 980 285 1190 205 C 1310 158 1390 120 1465 92 L 1465 310 L -20 310 Z"
          fill="url(#vk-ribbon-fill)"
        />

        {/* Flowing parallel wave curves (left -> right luminous silk lines) */}
        {[0, 6, 12, 18, 24, 30, 36].map((offset, i) => (
          <path
            key={`l-${i}`}
            d={`M -30 ${220 + offset} C ${170 + i * 8} ${128 + offset * 1.1} ${360 - i * 4} ${275 - offset * 0.45} ${620} ${212 + offset * 0.55} C ${860} ${155 + offset * 0.85} ${1090} ${278 - offset * 0.35} ${1470} ${105 + offset * 1.2}`}
            fill="none"
            stroke="url(#vk-ribbon-1)"
            strokeWidth={i === 2 ? 1.5 : 0.9}
            opacity={0.78 - i * 0.08}
          />
        ))}

        {/* Secondary counter-sweeping luminous curves */}
        {[0, 8, 16, 24].map((offset, i) => (
          <path
            key={`r-${i}`}
            d={`M -20 ${282 - offset * 0.5} C 260 ${245 + offset * 0.4} 500 ${160 + offset * 0.8} 760 ${235 - offset * 0.35} C 1020 ${300 - offset * 0.6} 1230 ${185 + offset * 0.5} 1460 ${150 + offset * 0.9}`}
            fill="none"
            stroke="url(#vk-ribbon-2)"
            strokeWidth={i === 1 ? 1.2 : 0.8}
            opacity={0.55 - i * 0.09}
          />
        ))}
      </motion.svg>
    </div>
  );
}
