import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Flame,
  NotebookPen,
  Search,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { publicApi } from '../../api/portfolioApi';
import type { LearningAnalytics, LearningEntry, LearningStatus } from '../../types/portfolio';
import { formatShortDate } from '../../utils/url';
import { SectionReveal } from '../common/MotionPrimitives';

const STATUS_LABELS: Record<LearningStatus, string> = {
  PLANNED: 'Planned',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
};

function heatColor(count: number): string {
  if (count <= 0) return 'bg-surface-subtle border-line/60';
  if (count === 1) return 'bg-[#1d4ed8]/35 border-[#3b82f6]/40';
  if (count === 2) return 'bg-[#2563eb]/65 border-[#60a5fa]/50';
  return 'bg-[#3979E8] border-[#93c5fd]/70';
}

export function LearningJourneySection() {
  const [entries, setEntries] = useState<LearningEntry[]>([]);
  const [analytics, setAnalytics] = useState<LearningAnalytics | null>(null);
  const [technologies, setTechnologies] = useState<string[]>([]);
  const [technology, setTechnology] = useState('all');
  const [status, setStatus] = useState('ALL');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [summaryMode, setSummaryMode] = useState<'monthly' | 'yearly'>('monthly');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    publicApi
      .getLearningAnalytics()
      .then((data) => {
        if (active) setAnalytics(data);
      })
      .catch(() => {
        // Keep empty without fabricating stats
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    publicApi
      .getLearningEntries({
        q: query.trim() || undefined,
        technology: technology !== 'all' ? technology : undefined,
        status: status !== 'ALL' ? status : undefined,
        page,
        pageSize: 6,
      })
      .then((res) => {
        if (!active) return;
        setEntries(res.items);
        setTotalPages(res.totalPages);
        if (res.technologies) setTechnologies(res.technologies);
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to load learning journal entries right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, technology, status, page]);

  // Arrange last 182 days into 26 weekly columns of 7 rows for the heatmap
  const heatmapWeeks: Array<Array<{ date: string; count: number; titles: string[]; dayNumbers: number[] }>> = [];
  if (analytics?.heatmap?.length) {
    for (let i = 0; i < analytics.heatmap.length; i += 7) {
      heatmapWeeks.push(analytics.heatmap.slice(i, i + 7));
    }
  }

  const summaries =
    summaryMode === 'monthly' ? analytics?.monthlySummary ?? [] : analytics?.yearlySummary ?? [];

  return (
    <section id="learning" className="border-t border-line">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8 py-16 lg:py-24">
        <SectionReveal sectionKey="experience">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                Learning Journey
              </h2>
              <p className="mt-2 text-sm text-muted max-w-xl">
                Daily engineering log and real database-computed progress analytics across backend, AI, and system design.
              </p>
            </div>
            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search notes or topics..."
                aria-label="Search learning entries"
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-line bg-surface text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          {/* Real Computed Analytics Summary Strip */}
          <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { label: 'Days Logged', value: analytics?.totalDaysLogged ?? 0 },
              { label: 'Completed Goals', value: analytics?.completedGoals ?? 0 },
              { label: 'Pending Goals', value: analytics?.pendingGoals ?? 0 },
              { label: 'Current Streak', value: `${analytics?.currentStreak ?? 0}d`, icon: true },
              { label: 'Longest Streak', value: `${analytics?.longestStreak ?? 0}d` },
            ].map((stat) => (
              <div key={stat.label} className="p-4 rounded-xl border border-line bg-surface">
                <p className="text-xs text-muted flex items-center gap-1">
                  {stat.icon && <Flame className="w-3.5 h-3.5 text-[#3979E8]" aria-hidden="true" />}
                  {stat.label}
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-ink tabular-nums">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          {/* GitHub-Style Contribution Heatmap + Tech/Period Summaries */}
          {analytics && analytics.totalEntries > 0 && (
            <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 p-5 rounded-xl border border-line bg-surface overflow-x-auto">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display text-sm font-bold text-ink">
                    Activity Heatmap (Last 26 Weeks)
                  </h3>
                  <span className="text-[11px] text-muted tabular-nums">
                    {analytics.totalEntries} logged entries
                  </span>
                </div>
                <div className="flex gap-1 min-w-max">
                  {heatmapWeeks.map((week, wIdx) => (
                    <div key={wIdx} className="flex flex-col gap-1">
                      {week.map((day) => (
                        <div
                          key={day.date}
                          title={
                            day.count > 0
                              ? `${day.date}: ${day.count} entry (${day.dayNumbers
                                  .map((n) => `Day ${n}`)
                                  .join(', ')})`
                              : `${day.date}: No entry logged`
                          }
                          className={`w-3.5 h-3.5 rounded-[3px] border transition-colors ${heatColor(
                            day.count
                          )}`}
                        />
                      ))}
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-muted">
                  <span>Less</span>
                  {[0, 1, 2, 3].map((lvl) => (
                    <span key={lvl} className={`w-3 h-3 rounded-[2px] border ${heatColor(lvl)}`} />
                  ))}
                  <span>More</span>
                </div>
              </div>

              <div className="lg:col-span-5 p-5 rounded-xl border border-line bg-surface flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-ink">Period Summary</h3>
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-surface-subtle border border-line">
                    {(['monthly', 'yearly'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setSummaryMode(mode)}
                        className={`px-2.5 py-1 rounded text-[11px] font-medium capitalize cursor-pointer ${
                          summaryMode === mode
                            ? 'bg-surface text-ink shadow-xs'
                            : 'text-muted hover:text-ink'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2.5 max-h-40 overflow-y-auto pr-1">
                  {summaries.slice(0, 6).map((s) => (
                    <div key={s.period} className="flex items-center justify-between text-xs border-b border-line/60 pb-2">
                      <div>
                        <p className="font-semibold text-ink tabular-nums">{s.period}</p>
                        <p className="text-[11px] text-muted truncate max-w-[200px]">
                          {s.technologies.join(', ')}
                        </p>
                      </div>
                      <span className="font-mono text-ink tabular-nums">
                        {s.completedCount}/{s.entriesCount}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Technology-wise Progress Breakdown */}
          {analytics && analytics.technologyProgress.length > 0 && (
            <div className="mt-5 p-5 rounded-xl border border-line bg-surface">
              <h3 className="font-display text-sm font-bold text-ink mb-4">
                Technology-wise Progress
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {analytics.technologyProgress.map((t) => (
                  <div key={t.technology} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-ink truncate">{t.technology}</span>
                      <span className="font-mono text-muted tabular-nums">
                        {t.completedCount}/{t.entriesCount} ({t.completionRate}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-surface-subtle overflow-hidden">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${t.completionRate}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Filters */}
          {(technologies.length > 0 || entries.length > 0) && (
            <div className="mt-6 flex flex-wrap items-center gap-2">
              {(['ALL', 'COMPLETED', 'IN_PROGRESS', 'PLANNED'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatus(st);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                    status === st
                      ? 'bg-accent text-accent-ink'
                      : 'bg-surface border border-line text-muted hover:text-ink'
                  }`}
                >
                  {st === 'ALL' ? 'All Status' : STATUS_LABELS[st]}
                </button>
              ))}
              {technologies.length > 0 && (
                <select
                  value={technology}
                  onChange={(e) => {
                    setTechnology(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter by technology"
                  className="px-3 py-1.5 rounded-md border border-line bg-surface text-xs font-medium text-ink focus:border-accent focus:outline-none"
                >
                  <option value="all">All Technologies</option>
                  {technologies.map((tech) => (
                    <option key={tech} value={tech}>
                      {tech}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Entries / Timeline */}
          {loading ? (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
              {[0, 1].map((i) => (
                <div key={i} className="h-36 rounded-xl border border-line bg-surface animate-pulse" />
              ))}
            </div>
          ) : error ? (
            <div className="mt-8 p-6 rounded-xl border border-rose-500/30 bg-surface text-sm text-muted">
              {error}
            </div>
          ) : entries.length === 0 ? (
            <div className="mt-8 p-8 rounded-xl border border-line bg-surface flex flex-col sm:flex-row sm:items-center gap-4">
              <NotebookPen className="w-6 h-6 text-muted shrink-0" aria-hidden="true" />
              <div>
                <h3 className="font-display text-sm font-semibold text-ink">
                  {query || technology !== 'all' || status !== 'ALL'
                    ? 'No learning entries match your filters'
                    : 'No learning journal entries logged yet'}
                </h3>
                <p className="mt-1 text-xs text-muted">
                  Analytics remain at zero until real Day 1, Day 2, ... entries are logged in the Learning Journal Manager inside the Admin Control Panel.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
                {entries.map((entry) => (
                  <article
                    key={entry.id}
                    className="p-6 rounded-xl border border-line bg-surface hover:bg-surface-elevated transition-colors flex flex-col justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs text-muted flex flex-wrap items-center gap-x-2">
                        <span className="font-mono font-semibold text-accent-light">
                          Day {entry.dayNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" aria-hidden="true" />
                          {formatShortDate(entry.learningDate)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{entry.technology}</span>
                        <span aria-hidden="true">·</span>
                        <span className={entry.status === 'COMPLETED' ? 'text-emerald-500' : ''}>
                          {STATUS_LABELS[entry.status]}
                        </span>
                      </p>
                      <h3 className="mt-2 font-display text-lg font-bold text-ink">
                        <Link
                          to={`/learning/${entry.id}`}
                          className="hover:text-accent-light transition-colors"
                        >
                          {entry.title}
                        </Link>
                      </h3>
                      {(entry.whatILearned || entry.notes) && (
                        <p className="mt-2 text-sm text-muted line-clamp-2 leading-relaxed">
                          {entry.whatILearned || entry.notes}
                        </p>
                      )}
                      {entry.topics.length > 0 && (
                        <p className="mt-2.5 text-xs text-subtle">
                          Topics: {entry.topics.join(' · ')}
                        </p>
                      )}
                    </div>
                    <div className="pt-3 border-t border-line flex justify-end">
                      <Link
                        to={`/learning/${entry.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-accent-light hover:text-accent"
                      >
                        View Day {entry.dayNumber} Notes
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-end gap-2 text-xs">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-line bg-surface text-ink disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-line bg-surface text-ink disabled:opacity-40 cursor-pointer"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </>
          )}
        </SectionReveal>
      </div>
    </section>
  );
}
