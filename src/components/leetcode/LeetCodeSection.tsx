import { motion } from 'framer-motion';
import { ArrowUpRight, CalendarDays, Code2, Flame, Globe2, Trophy } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useAnimationSettings } from '../../contexts/AnimationContext';
import type { PublicLeetCodeProfile } from '../../types/portfolio';
import { formatShortDate, safeExternalHref } from '../../utils/url';
import { CountUpNumber, EASE_SMOOTH, SectionReveal } from '../common/MotionPrimitives';

const DIFFICULTY_META = [
  { key: 'easySolved' as const, label: 'Easy', color: '#10b981', barClass: 'bg-emerald-500' },
  { key: 'mediumSolved' as const, label: 'Medium', color: '#f59e0b', barClass: 'bg-amber-500' },
  { key: 'hardSolved' as const, label: 'Hard', color: '#f43f5e', barClass: 'bg-rose-500' },
];

function formatNumber(val: number): string {
  return new Intl.NumberFormat('en-IN').format(val);
}

function formatRanking(ranking: number | null): string {
  if (ranking === null || ranking <= 0) return 'Unranked';
  if (ranking >= 5000000) return 'Unranked';
  return `#${formatNumber(ranking)}`;
}

export function LeetCodeSection({ profile }: { profile: PublicLeetCodeProfile }) {
  const { isGlobalEnabled } = useAnimationSettings();
  const allowHover = isGlobalEnabled('hover');
  const allowCharts = isGlobalEnabled('charts');
  const reduce = !isGlobalEnabled('scroll');
  const profileUrl = safeExternalHref(profile.profileUrl || `https://leetcode.com/u/${profile.username}/`);

  const difficultySum = profile.easySolved + profile.mediumSolved + profile.hardSolved;
  const totalSolved = Math.max(profile.totalSolved, difficultySum);
  const hasSolved = difficultySum > 0;

  const chartData = hasSolved
    ? DIFFICULTY_META.map((item) => ({
        name: item.label,
        value: profile[item.key],
        color: item.color,
      })).filter((d) => d.value > 0)
    : [{ name: 'No solved problems yet', value: 1, color: '#94a3b8' }];

  const metrics = [
    {
      label: 'Total Solved',
      value: formatNumber(totalSolved),
      sub: 'Accepted problems',
      icon: Code2,
    },
    {
      label: 'Contest Rating',
      value: profile.contestRating !== null ? Math.round(profile.contestRating).toString() : 'Unrated',
      sub:
        profile.attendedContests > 0
          ? `${profile.attendedContests} contest${profile.attendedContests === 1 ? '' : 's'} attended`
          : 'No rated contests yet',
      icon: Trophy,
    },
    {
      label: 'Global Ranking',
      value: formatRanking(profile.globalRanking),
      sub:
        profile.topPercentage !== null
          ? `Top ${profile.topPercentage}%`
          : profile.globalRanking !== null && profile.globalRanking >= 5000000
          ? 'Updates after first solve'
          : 'LeetCode global rank',
      icon: Globe2,
    },
    {
      label: 'Max Streak',
      value: `${formatNumber(profile.maxStreak)}`,
      sub: profile.maxStreak === 1 ? 'Day streak' : 'Days max streak',
      icon: Flame,
    },
    {
      label: 'Active Days',
      value: `${formatNumber(profile.activeDays)}`,
      sub: 'Active coding days',
      icon: CalendarDays,
    },
  ];

  const lastUpdated = profile.lastSyncedAt || profile.updatedAt;

  return (
    <section id="leetcode" className="border-t border-line bg-surface/40">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8 py-16 lg:py-24">
        <SectionReveal sectionKey="leetcode">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                LeetCode Problem Solving
              </h2>
              <p className="mt-2 text-sm text-muted max-w-xl">
                Algorithmic practice and contest metrics synced from{' '}
                <a
                  href={profileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono font-semibold text-ink hover:text-accent transition-colors"
                >
                  @{profile.username}
                </a>
                .
              </p>
            </div>
            <a
              href={profileUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-line bg-surface text-xs font-semibold text-ink hover:bg-surface-subtle transition-colors whitespace-nowrap shrink-0"
            >
              <Code2 className="w-4 h-4 text-accent" aria-hidden="true" />
              Visit LeetCode Profile
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>

          {/* Primary KPI Strip */}
          <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {metrics.map((m, idx) => {
              const Icon = m.icon;
              return (
                <motion.div
                  key={m.label}
                  initial={reduce ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.35, delay: idx * 0.05, ease: EASE_SMOOTH }}
                  whileHover={allowHover ? { y: -2 } : undefined}
                  className="p-5 rounded-xl border border-line bg-surface transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 text-muted">
                    <span className="text-xs font-medium">{m.label}</span>
                    <Icon className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                  </div>
                  <p className="mt-3 font-mono text-2xl font-bold text-ink tabular-nums tracking-tight">
                    {m.value}
                  </p>
                  <p className="mt-1 text-[11px] text-muted">{m.sub}</p>
                </motion.div>
              );
            })}
          </div>

          {/* Distribution Chart + Difficulty Breakdown */}
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 p-6 rounded-xl border border-line bg-surface flex flex-col items-center justify-center">
              <div className="w-full flex items-center justify-between mb-3">
                <h3 className="font-display text-sm font-bold text-ink">
                  Problem-Solving Distribution
                </h3>
                <span className="font-mono text-xs text-muted tabular-nums">
                  {formatNumber(totalSolved)} total
                </span>
              </div>
              <div className="relative w-full h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={88}
                      paddingAngle={hasSolved ? 3 : 0}
                      stroke="none"
                      isAnimationActive={allowCharts}
                    >
                      {chartData.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={entry.color}
                          fillOpacity={hasSolved ? 1 : 0.22}
                        />
                      ))}
                    </Pie>
                    {hasSolved && (
                      <Tooltip
                        formatter={(value, name) => [`${value} solved`, String(name)]}
                        contentStyle={{
                          backgroundColor: 'var(--vk-surface-elevated)',
                          borderColor: 'var(--vk-line)',
                          borderRadius: '0.5rem',
                          color: 'var(--vk-ink)',
                          fontSize: '12px',
                        }}
                      />
                    )}
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-3xl font-bold text-ink tabular-nums">
                    <CountUpNumber value={totalSolved} />
                  </span>
                  <span className="text-[11px] text-muted">Solved</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 p-6 rounded-xl border border-line bg-surface flex flex-col justify-between gap-6">
              <div>
                <h3 className="font-display text-sm font-bold text-ink">
                  Difficulty Breakdown
                </h3>
                <p className="mt-1 text-xs text-muted">
                  Accepted submissions grouped by LeetCode problem difficulty.
                </p>

                <div className="mt-6 space-y-5">
                  {DIFFICULTY_META.map((item) => {
                    const count = profile[item.key];
                    const share = totalSolved > 0 ? Math.round((count / totalSolved) * 100) : 0;
                    return (
                      <div key={item.key}>
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-sm shrink-0"
                              style={{ backgroundColor: item.color }}
                              aria-hidden="true"
                            />
                            <span className="font-medium text-ink">{item.label}</span>
                          </div>
                          <div className="flex items-baseline gap-2 font-mono tabular-nums">
                            <span className="text-base font-bold text-ink">{formatNumber(count)}</span>
                            <span className="text-xs text-muted">{share}%</span>
                          </div>
                        </div>
                        <div className="mt-2 h-2 w-full rounded-full bg-surface-subtle overflow-hidden">
                          <motion.div
                            initial={!allowCharts ? false : { width: 0 }}
                            whileInView={{ width: `${share}%` }}
                            viewport={{ once: true, amount: 0.2 }}
                            transition={{ duration: 0.6, ease: EASE_SMOOTH }}
                            className={`h-full rounded-full ${item.barClass}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-muted">
                <span>
                  {hasSolved
                    ? `Profile synced from leetcode.com/u/${profile.username}`
                    : `Connected to leetcode.com/u/${profile.username}. Counts update automatically as new problems are solved.`}
                </span>
                <span className="font-mono whitespace-nowrap shrink-0">
                  Last updated: {formatShortDate(lastUpdated)}
                </span>
              </div>
            </div>
          </div>
        </SectionReveal>
      </div>
    </section>
  );
}
