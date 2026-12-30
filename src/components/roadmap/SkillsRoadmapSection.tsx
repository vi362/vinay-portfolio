import { CheckCircle2, Circle, Compass } from 'lucide-react';
import { useEffect, useState } from 'react';
import { publicApi } from '../../api/portfolioApi';
import type { RoadmapItem, RoadmapStatus } from '../../types/portfolio';
import { SectionReveal } from '../common/MotionPrimitives';

const STATUS_LABELS: Record<RoadmapStatus, string> = {
  PLANNED: 'Planned',
  CURRENTLY_LEARNING: 'Currently Learning',
  COMPLETED: 'Completed',
};

export function SkillsRoadmapSection() {
  const [items, setItems] = useState<RoadmapItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    publicApi
      .getRoadmap({
        category: category !== 'all' ? category : undefined,
        status: status !== 'ALL' ? status : undefined,
      })
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        if (res.categories) setCategories(res.categories);
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to load the skills roadmap right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, status]);

  return (
    <section id="roadmap" className="border-t border-line">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8 py-16 lg:py-24">
        <SectionReveal sectionKey="skills">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                Skills Roadmap
              </h2>
              <p className="mt-2 text-sm text-muted max-w-xl">
                Active learning goals, technology tracks, and milestone progress managed from the Admin Control Panel.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'CURRENTLY_LEARNING', 'PLANNED', 'COMPLETED'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatus(st)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    status === st
                      ? 'bg-accent text-accent-ink'
                      : 'bg-surface border border-line text-muted hover:text-ink'
                  }`}
                >
                  {st === 'ALL' ? 'All' : STATUS_LABELS[st]}
                </button>
              ))}
            </div>
          </div>

          {categories.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              {['all', ...categories].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    category === cat
                      ? 'bg-surface-elevated border border-accent text-ink'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {cat === 'all' ? 'All Categories' : cat}
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
              {[0, 1].map((i) => (
                <div key={i} className="h-44 rounded-xl border border-line bg-surface animate-pulse" />
              ))}
            </div>
          ) : error ? (
            <div className="mt-8 p-6 rounded-xl border border-rose-500/30 bg-surface text-sm text-muted">
              {error}
            </div>
          ) : items.length === 0 ? (
            <div className="mt-8 p-8 rounded-xl border border-line bg-surface flex flex-col sm:flex-row sm:items-center gap-4">
              <Compass className="w-6 h-6 text-muted shrink-0" aria-hidden="true" />
              <div>
                <h3 className="font-display text-sm font-semibold text-ink">
                  No roadmap milestones published yet
                </h3>
                <p className="mt-1 text-xs text-muted">
                  Add technologies, learning goals, and milestones inside the Roadmap Manager in the Admin Control Panel.
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="p-6 rounded-xl border border-line bg-surface flex flex-col gap-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-muted">
                        {item.category}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className={item.status === 'COMPLETED' ? 'text-emerald-500 font-medium' : item.status === 'CURRENTLY_LEARNING' ? 'text-accent-light font-medium' : ''}>
                          {STATUS_LABELS[item.status]}
                        </span>
                      </p>
                      <h3 className="mt-1 font-display text-lg font-bold text-ink">{item.technology}</h3>
                    </div>
                    <span className="font-mono text-sm font-semibold text-ink tabular-nums">
                      {item.progress}%
                    </span>
                  </div>

                  <div className="h-2 w-full rounded-full bg-surface-subtle overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        item.status === 'COMPLETED' ? 'bg-emerald-500' : 'bg-accent'
                      }`}
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>

                  {item.goal && <p className="text-sm text-muted leading-relaxed">{item.goal}</p>}

                  {item.milestones.length > 0 && (
                    <ul className="space-y-1.5 pt-2 border-t border-line">
                      {item.milestones.map((m) => (
                        <li key={m.id} className="flex items-start gap-2 text-xs text-muted">
                          {m.completed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
                          ) : (
                            <Circle className="w-3.5 h-3.5 text-subtle shrink-0 mt-0.5" aria-hidden="true" />
                          )}
                          <span className={m.completed ? 'text-ink/85 line-through' : ''}>{m.title}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {item.targetDate && (
                    <p className="text-[11px] text-subtle">Target: {item.targetDate}</p>
                  )}
                </article>
              ))}
            </div>
          )}
        </SectionReveal>
      </div>
    </section>
  );
}
