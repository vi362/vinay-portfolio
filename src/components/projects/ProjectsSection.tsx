import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, BookOpen, Github, Layers, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { ProjectItem } from '../../types/portfolio';
import { safeExternalHref } from '../../utils/url';
import { EASE_SMOOTH, SectionReveal } from '../common/MotionPrimitives';

const FILTERS = ['All Projects', 'Java', 'Spring Boot', 'Backend', 'Microservices', 'AI / ML', 'Python'];

export function ProjectsSection({ projects }: { projects: ProjectItem[] }) {
  const reduce = useReducedMotion();
  const [filter, setFilter] = useState('All Projects');
  const [selected, setSelected] = useState<ProjectItem | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'All Projects') return projects;
    return projects.filter(
      (p) =>
        p.category.toLowerCase() === filter.toLowerCase() ||
        p.technologies.some((t) => t.toLowerCase() === filter.toLowerCase())
    );
  }, [projects, filter]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <section id="projects" className="border-t border-line bg-surface/40">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8 py-16 lg:py-24">
        <SectionReveal sectionKey="projects">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                Featured Projects
              </h2>
              <p className="mt-2 text-sm text-muted max-w-xl">
                Database-driven project showcases managed directly through the Admin Control Panel.
              </p>
            </div>
            <p className="text-xs text-muted tabular-nums whitespace-nowrap">
              {filtered.length} {filtered.length === 1 ? 'project' : 'projects'}
            </p>
          </div>

          <div role="tablist" aria-label="Filter projects by technology" className="mt-8 flex flex-wrap gap-2">
            {FILTERS.map((cat) => {
              const active = filter === cat;
              return (
                <button
                  key={cat}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setFilter(cat)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-accent text-accent-ink border-accent'
                      : 'bg-surface border-line text-muted hover:text-ink hover:bg-surface-subtle'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {filtered.length === 0 ? (
            <div className="mt-10 p-10 rounded-xl border border-line bg-surface text-center">
              <Layers className="w-6 h-6 text-muted mx-auto" aria-hidden="true" />
              <p className="mt-3 font-display text-sm font-semibold text-ink">
                No published projects under {filter}
              </p>
              <p className="mt-1 text-xs text-muted">
                Add or publish projects with this category inside the Admin Control Panel.
              </p>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={filter}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: EASE_SMOOTH }}
                className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6"
              >
                {filtered.map((proj, idx) => (
                  <motion.article
                    key={proj.id}
                    initial={reduce ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={reduce ? undefined : { y: -3 }}
                    transition={{ duration: 0.26, delay: idx * 0.05, ease: EASE_SMOOTH }}
                    className="group rounded-2xl border border-line bg-surface overflow-hidden flex flex-col justify-between transition-colors duration-200 hover:bg-surface-elevated"
                  >
                  <div>
                    <div className="aspect-[16/10] bg-surface-subtle overflow-hidden relative">
                      {proj.thumbnailUrl ? (
                        <img
                          src={safeExternalHref(proj.thumbnailUrl)}
                          alt={proj.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-surface-subtle to-canvas">
                          <Layers className="w-8 h-8 text-muted" aria-hidden="true" />
                        </div>
                      )}
                    </div>

                    <div className="p-6">
                      <p className="text-xs text-muted">
                        {proj.category}
                        <span className="mx-2 text-line" aria-hidden="true">·</span>
                        {proj.projectType}
                        {proj.isEditablePlaceholder && (
                          <>
                            <span className="mx-2 text-line" aria-hidden="true">·</span>
                            <span className="text-accent font-medium">Editable Template</span>
                          </>
                        )}
                      </p>

                      <h3 className="mt-2 font-display text-xl font-bold tracking-tight text-ink">
                        {proj.title}
                      </h3>

                      <p className="mt-2.5 text-sm text-muted leading-relaxed">
                        {proj.shortDescription}
                      </p>

                      {proj.technologies.length > 0 && (
                        <p className="mt-4 text-xs font-mono text-muted">
                          {proj.technologies.join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="px-6 py-4 border-t border-line flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => setSelected(proj)}
                      className="text-sm font-semibold text-accent hover:text-accent-hover transition-colors cursor-pointer"
                    >
                      Inspect Architecture
                    </button>
                    <div className="flex items-center gap-4 text-xs font-medium text-muted">
                      {proj.githubUrl && (
                        <a
                          href={safeExternalHref(proj.githubUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 hover:text-ink transition-colors"
                        >
                          <Github className="w-3.5 h-3.5" aria-hidden="true" />
                          Code
                        </a>
                      )}
                      {proj.liveDemoUrl && (
                        <a
                          href={safeExternalHref(proj.liveDemoUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 hover:text-ink transition-colors"
                        >
                          Demo
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </motion.article>
                ))}
              </motion.div>
            </AnimatePresence>
          )}
        </SectionReveal>
      </div>

      {/* Accessible Project Detail Modal */}
      <AnimatePresence>
        {selected && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelected(null)}
              className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            />
            <motion.div
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.22, ease: EASE_SMOOTH }}
              className="relative w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl border border-line bg-surface p-6 sm:p-8 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-line">
                <div>
                  <p className="text-xs text-muted">
                    {selected.category}
                    <span className="mx-2 text-line" aria-hidden="true">·</span>
                    {selected.projectType}
                    {selected.startDate && (
                      <>
                        <span className="mx-2 text-line" aria-hidden="true">·</span>
                        {selected.startDate}
                        {selected.completionDate ? ` – ${selected.completionDate}` : ''}
                      </>
                    )}
                  </p>
                  <h3 id="project-modal-title" className="mt-1.5 font-display text-2xl font-bold text-ink">
                    {selected.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close project details"
                  className="h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-lg border border-line text-muted hover:text-ink hover:bg-surface-subtle cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-6 space-y-6 text-sm text-muted leading-relaxed">
                {selected.detailedDescription && (
                  <div>
                    <h4 className="font-display text-sm font-semibold text-ink">Overview</h4>
                    <p className="mt-1.5">{selected.detailedDescription}</p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {selected.problemStatement && (
                    <div>
                      <h4 className="font-display text-sm font-semibold text-ink">Problem Statement</h4>
                      <p className="mt-1.5">{selected.problemStatement}</p>
                    </div>
                  )}
                  {selected.solutionSummary && (
                    <div>
                      <h4 className="font-display text-sm font-semibold text-ink">Solution</h4>
                      <p className="mt-1.5">{selected.solutionSummary}</p>
                    </div>
                  )}
                </div>

                {selected.architectureOverview && (
                  <div>
                    <h4 className="font-display text-sm font-semibold text-ink">Architecture Overview</h4>
                    <p className="mt-1.5 font-mono text-xs bg-surface-subtle border border-line rounded-lg p-3.5 text-ink">
                      {selected.architectureOverview}
                    </p>
                  </div>
                )}

                {selected.technicalImplementation && (
                  <div>
                    <h4 className="font-display text-sm font-semibold text-ink">Technical Implementation</h4>
                    <p className="mt-1.5">{selected.technicalImplementation}</p>
                  </div>
                )}

                {selected.challengesAndSolutions && (
                  <div>
                    <h4 className="font-display text-sm font-semibold text-ink">Challenges &amp; Solutions</h4>
                    <p className="mt-1.5">{selected.challengesAndSolutions}</p>
                  </div>
                )}

                {selected.keyFeatures.length > 0 && (
                  <div>
                    <h4 className="font-display text-sm font-semibold text-ink">Key Features</h4>
                    <ul className="mt-2 space-y-1.5 list-disc pl-5">
                      {selected.keyFeatures.map((feat, idx) => (
                        <li key={idx}>{feat}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {selected.technologies.length > 0 && (
                  <div>
                    <h4 className="font-display text-sm font-semibold text-ink">Technology Stack</h4>
                    <p className="mt-1.5 font-mono text-xs text-ink">{selected.technologies.join(' · ')}</p>
                  </div>
                )}
              </div>

              <div className="mt-8 pt-5 border-t border-line flex flex-wrap items-center gap-3">
                {selected.githubUrl && (
                  <a
                    href={safeExternalHref(selected.githubUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover transition-colors"
                  >
                    <Github className="w-4 h-4" />
                    View Repository
                  </a>
                )}
                {selected.liveDemoUrl && (
                  <a
                    href={safeExternalHref(selected.liveDemoUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-line text-ink text-xs font-semibold hover:bg-surface-subtle transition-colors"
                  >
                    Live Demo
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                )}
                {selected.documentationUrl && (
                  <a
                    href={safeExternalHref(selected.documentationUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-line text-ink text-xs font-semibold hover:bg-surface-subtle transition-colors"
                  >
                    <BookOpen className="w-4 h-4" />
                    Documentation
                  </a>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
