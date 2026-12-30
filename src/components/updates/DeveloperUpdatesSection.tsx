import { ArrowUpRight, ChevronLeft, ChevronRight, Newspaper, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { publicApi } from '../../api/portfolioApi';
import type { DeveloperUpdate, DeveloperUpdateCategory } from '../../types/portfolio';
import { formatShortDate, safeExternalHref } from '../../utils/url';
import { SectionReveal } from '../common/MotionPrimitives';

const CATEGORY_LABELS: Record<DeveloperUpdateCategory, string> = {
  PROJECT_UPDATE: 'Project Update',
  ACHIEVEMENT: 'Achievement',
  CERTIFICATION: 'Certification',
  CODING_MILESTONE: 'Coding Milestone',
  TECHNICAL_DISCOVERY: 'Technical Discovery',
  GENERAL: 'General',
};

export function DeveloperUpdatesSection() {
  const [items, setItems] = useState<DeveloperUpdate[]>([]);
  const [category, setCategory] = useState('ALL');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    publicApi
      .getDeveloperUpdates({
        q: query.trim() || undefined,
        category: category !== 'ALL' ? category : undefined,
        page,
        pageSize: 6,
      })
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setTotalPages(res.totalPages);
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to load developer updates right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, query, page]);

  return (
    <section id="updates" className="border-t border-line bg-surface/35">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8 py-16 lg:py-24">
        <SectionReveal sectionKey="experience">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                Developer Updates
              </h2>
              <p className="mt-2 text-sm text-muted max-w-xl">
                Short activity notes covering project releases, certifications, coding milestones, and engineering discoveries.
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
                placeholder="Search updates..."
                aria-label="Search developer updates"
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-line bg-surface text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-1.5">
            {(['ALL', ...Object.keys(CATEGORY_LABELS)] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  category === cat
                    ? 'bg-accent text-accent-ink'
                    : 'bg-surface border border-line text-muted hover:text-ink'
                }`}
              >
                {cat === 'ALL' ? 'All Updates' : CATEGORY_LABELS[cat as DeveloperUpdateCategory]}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="mt-8 space-y-3">
              {[0, 1].map((i) => (
                <div key={i} className="h-24 rounded-xl border border-line bg-surface animate-pulse" />
              ))}
            </div>
          ) : error ? (
            <div className="mt-8 p-6 rounded-xl border border-rose-500/30 bg-surface text-sm text-muted">
              {error}
            </div>
          ) : items.length === 0 ? (
            <div className="mt-8 p-8 rounded-xl border border-line bg-surface flex flex-col sm:flex-row sm:items-center gap-4">
              <Newspaper className="w-6 h-6 text-muted shrink-0" aria-hidden="true" />
              <div>
                <h3 className="font-display text-sm font-semibold text-ink">
                  No developer updates posted yet
                </h3>
                <p className="mt-1 text-xs text-muted">
                  Post lightweight milestones, project notes, or discoveries from the Developer Updates Manager in Admin.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="mt-8 divide-y divide-line border-t border-b border-line">
                {items.map((u) => (
                  <article key={u.id} className="py-5 flex flex-col sm:flex-row gap-4 justify-between">
                    <div className="space-y-1.5 flex-1">
                      <p className="text-xs text-muted">
                        <span>{CATEGORY_LABELS[u.category]}</span>
                        <span className="mx-2" aria-hidden="true">·</span>
                        <span>{formatShortDate(u.updateDate)}</span>
                      </p>
                      <h3 className="font-display text-base font-bold text-ink">{u.title}</h3>
                      <p className="text-sm text-muted leading-relaxed max-w-2xl">{u.summary}</p>
                      {u.externalUrl && (
                        <a
                          href={safeExternalHref(u.externalUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-accent-light hover:text-accent"
                        >
                          View Link
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                    {u.imageUrl && (
                      <img
                        src={safeExternalHref(u.imageUrl)}
                        alt={u.title}
                        referrerPolicy="no-referrer"
                        className="w-full sm:w-40 h-28 object-cover rounded-lg border border-line bg-surface-subtle shrink-0"
                      />
                    )}
                  </article>
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-6 flex items-center justify-end gap-2 text-xs">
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
