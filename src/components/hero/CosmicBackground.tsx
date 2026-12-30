import { motion } from 'framer-motion';

interface StarSpec {
  id: number;
  top: string;
  left: string;
  size: number;
  opacity: number;
  delay: number;
  duration: number;
}

const STARS: StarSpec[] = [
  { id: 1, top: '7%', left: '9%', size: 1.5, opacity: 0.55, delay: 0.2, duration: 4.5 },
  { id: 2, top: '12%', left: '24%', size: 1.5, opacity: 0.35, delay: 1.4, duration: 5.8 },
  { id: 3, top: '9%', left: '43%', size: 2, opacity: 0.45, delay: 0.7, duration: 4.2 },
  { id: 4, top: '15%', left: '58%', size: 1.5, opacity: 0.35, delay: 2.1, duration: 6.1 },
  { id: 5, top: '8%', left: '77%', size: 2, opacity: 0.48, delay: 0.5, duration: 5.2 },
  { id: 6, top: '19%', left: '91%', size: 1.5, opacity: 0.42, delay: 1.8, duration: 4.9 },
  { id: 7, top: '26%', left: '16%', size: 1.5, opacity: 0.28, delay: 2.6, duration: 6.4 },
  { id: 8, top: '24%', left: '48%', size: 1.5, opacity: 0.38, delay: 1.1, duration: 5.0 },
  { id: 9, top: '31%', left: '69%', size: 1.5, opacity: 0.32, delay: 0.9, duration: 4.6 },
  { id: 10, top: '29%', left: '88%', size: 1.5, opacity: 0.36, delay: 2.3, duration: 5.5 },
  { id: 11, top: '42%', left: '6%', size: 1.5, opacity: 0.28, delay: 1.5, duration: 6.0 },
  { id: 12, top: '47%', left: '34%', size: 1.5, opacity: 0.25, delay: 0.4, duration: 5.4 },
  { id: 13, top: '39%', left: '62%', size: 1.5, opacity: 0.3, delay: 2.9, duration: 4.8 },
  { id: 14, top: '53%', left: '51%', size: 1.5, opacity: 0.24, delay: 1.2, duration: 5.7 },
  { id: 15, top: '61%', left: '11%', size: 1.5, opacity: 0.28, delay: 0.8, duration: 6.3 },
  { id: 16, top: '66%', left: '28%', size: 1.5, opacity: 0.26, delay: 2.0, duration: 5.1 },
  { id: 17, top: '58%', left: '94%', size: 1.5, opacity: 0.32, delay: 1.7, duration: 4.7 },
  { id: 18, top: '76%', left: '18%', size: 2.5, opacity: 0.6, delay: 0.6, duration: 5.9 },
  { id: 19, top: '6%', left: '67%', size: 1.5, opacity: 0.38, delay: 2.4, duration: 4.4 },
  { id: 20, top: '34%', left: '41%', size: 1, opacity: 0.3, delay: 1.0, duration: 6.2 },
  { id: 21, top: '21%', left: '84%', size: 1.5, opacity: 0.45, delay: 1.9, duration: 4.3 },
  { id: 22, top: '49%', left: '22%', size: 1, opacity: 0.25, delay: 2.8, duration: 5.6 },
  { id: 23, top: '72%', left: '44%', size: 1.5, opacity: 0.35, delay: 1.3, duration: 5.2 },
  { id: 24, top: '16%', left: '36%', size: 1.5, opacity: 0.3, delay: 0.3, duration: 6.0 },
];

const BLUE_PARTICLES = [
  { id: 'bp1', top: '20%', left: '31%', size: 3 },
  { id: 'bp2', top: '64%', left: '54%', size: 2.5 },
  { id: 'bp3', top: '36%', left: '72%', size: 2.5 },
  { id: 'bp4', top: '78%', left: '37%', size: 3 },
  { id: 'bp5', top: '11%', left: '92%', size: 2.5 },
];

export function CosmicBackground({ animate = true }: { animate?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-0"
    >
      {/* Almost-black deep space backdrop matching reference screenshot */}
      <div
        className="absolute inset-0 hidden dark:block"
        style={{
          background:
            'radial-gradient(ellipse 90% 70% at 50% 100%, #07193a 0%, #03091c 38%, #020309 78%)',
        }}
      />
      <div
        className="absolute inset-0 block dark:hidden"
        style={{
          background:
            'linear-gradient(135deg, #f8fafc 0%, #eef4ff 55%, #dce8ff 100%)',
        }}
      />

      {/* Subtle ambient deep-blue glow behind portrait and lower horizon */}
      <div className="absolute right-[6%] top-[18%] w-[480px] h-[480px] rounded-full bg-[#1d4ed8]/12 dark:bg-[#1e3a8a]/18 blur-[120px]" />
      <div className="absolute left-[10%] top-[28%] w-[400px] h-[400px] rounded-full bg-[#2563eb]/8 dark:bg-[#1d4ed8]/10 blur-[130px]" />

      {/* Scattered white stars */}
      <div className="hidden dark:block">
        {STARS.map((star) =>
          animate ? (
            <motion.span
              key={star.id}
              className="absolute rounded-full bg-white"
              style={{
                top: star.top,
                left: star.left,
                width: star.size,
                height: star.size,
                opacity: star.opacity,
              }}
              animate={{
                opacity: [star.opacity * 0.4, star.opacity, star.opacity * 0.4],
              }}
              transition={{
                duration: star.duration,
                delay: star.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          ) : (
            <span
              key={star.id}
              className="absolute rounded-full bg-white"
              style={{
                top: star.top,
                left: star.left,
                width: star.size,
                height: star.size,
                opacity: star.opacity * 0.8,
              }}
            />
          )
        )}

        {/* Tiny blue glowing particles */}
        {BLUE_PARTICLES.map((p, idx) => (
          <motion.span
            key={p.id}
            className="absolute rounded-full bg-[#60a5fa] shadow-[0_0_8px_rgba(96,165,250,0.85)]"
            style={{
              top: p.top,
              left: p.left,
              width: p.size,
              height: p.size,
              opacity: 0.45,
            }}
            animate={
              animate
                ? {
                    y: [0, -6, 0],
                    opacity: [0.3, 0.65, 0.3],
                  }
                : undefined
            }
            transition={{
              duration: 5 + idx * 0.7,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>

      {/* Subtle floating geometric shapes (matching reference upper-left polygon) */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full opacity-[0.18] dark:opacity-[0.26]"
      >
        <g fill="none" stroke="#3979E8" strokeWidth="1">
          {/* Upper-left subtle wireframe diamond/octahedron */}
          <motion.g
            animate={animate ? { y: [0, -5, 0] } : undefined}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <polygon
              points="146,56 168,78 158,118 128,108 122,74"
              fill="#1d4ed8"
              fillOpacity="0.16"
              stroke="#60a5fa"
              strokeOpacity="0.45"
            />
            <line x1="146" y1="56" x2="144" y2="112" strokeOpacity="0.3" />
          </motion.g>

          {/* Mid-left faint triangle accent */}
          <polygon
            points="214,265 234,296 196,298"
            fill="#1e3a8a"
            fillOpacity="0.14"
            stroke="#3979E8"
            strokeOpacity="0.28"
          />

          {/* Subtle right wireframe facet near shoulder */}
          <polygon
            points="1235,380 1265,368 1278,396 1252,412"
            fill="#1d4ed8"
            fillOpacity="0.18"
            stroke="#60a5fa"
            strokeOpacity="0.35"
          />

          {/* Distant tiny square */}
          <rect
            x="560"
            y="148"
            width="10"
            height="10"
            transform="rotate(24 565 153)"
            strokeOpacity="0.24"
          />
        </g>
      </svg>
    </div>
  );
}
