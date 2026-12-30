import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, CheckSquare, ChevronDown, RotateCcw, Shield, Square } from 'lucide-react';
import { useState } from 'react';
import {
  BACKEND_FUNDAMENTALS,
  SECURITY_AUDIT_ITEMS,
  SECURITY_PRACTICES,
} from '../../data/engineeringData';
import { EASE_SMOOTH, SectionReveal } from '../common/MotionPrimitives';
import { IncidentPanel } from './IncidentPanel';
import { ObservabilityPanel } from './ObservabilityPanel';

type ShowcaseTab = 'reliability' | 'incidents' | 'security' | 'observability' | 'audit';

const TABS: Array<{ id: ShowcaseTab; label: string }> = [
  { id: 'reliability', label: 'Production Reliability' },
  { id: 'incidents', label: 'Incident Debugging' },
  { id: 'security', label: 'Backend Security' },
  { id: 'observability', label: 'Monitoring & Observability' },
  { id: 'audit', label: 'Security Audit' },
];

export function EngineeringShowcase() {
  const reduce = useReducedMotion();
  const [tab, setTab] = useState<ShowcaseTab>('reliability');
  const [openReliability, setOpenReliability] = useState<Record<string, boolean>>({});
  const [openSecurity, setOpenSecurity] = useState<Record<string, boolean>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const completedCount = SECURITY_AUDIT_ITEMS.filter((item) => checked[item.id]).length;
  const totalCount = SECURITY_AUDIT_ITEMS.length;
  const percentage = Math.round((completedCount / totalCount) * 100);
  const remainingCount = totalCount - completedCount;

  const toggleCheck = (id: string) => {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const allRelOpen =
    BACKEND_FUNDAMENTALS.length > 0 &&
    BACKEND_FUNDAMENTALS.every((item) => Boolean(openReliability[item.id]));

  const toggleAllRel = () => {
    const nextVal = !allRelOpen;
    const next: Record<string, boolean> = {};
    for (const item of BACKEND_FUNDAMENTALS) next[item.id] = nextVal;
    setOpenReliability(next);
  };

  const allSecOpen =
    SECURITY_PRACTICES.length > 0 &&
    SECURITY_PRACTICES.every((item) => Boolean(openSecurity[item.id]));

  const toggleAllSec = () => {
    const nextVal = !allSecOpen;
    const next: Record<string, boolean> = {};
    for (const item of SECURITY_PRACTICES) next[item.id] = nextVal;
    setOpenSecurity(next);
  };

  return (
    <section id="engineering" className="border-t border-line bg-surface/35">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8 py-16 lg:py-24">
        <SectionReveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                Backend Engineering Showcase
              </h2>
              <p className="mt-2.5 text-sm text-muted leading-relaxed">
                Practical reference across Java backend architecture, production incident debugging, security-by-design, observability concepts, and pre-launch hardening. Select a topic below to expand.
              </p>
            </div>

            {/* Clean dropdown switcher for showcase topics */}
            <div className="shrink-0">
              <label htmlFor="engineering-topic-select" className="sr-only">
                Select engineering showcase topic
              </label>
              <select
                id="engineering-topic-select"
                value={tab}
                onChange={(e) => setTab(e.target.value as ShowcaseTab)}
                className="w-full sm:w-64 px-3.5 py-2.5 rounded-xl border border-line bg-surface text-sm font-medium text-ink focus:border-accent focus:outline-none cursor-pointer"
              >
                {TABS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EASE_SMOOTH }}
              className="mt-8 pt-6 border-t border-line"
            >
              {tab === 'reliability' && (
                <div className="space-y-6">
                  {/* Clean Request Flow Diagram */}
                  <div className="p-6 rounded-2xl border border-line bg-surface">
                    <h3 className="font-display text-sm font-semibold text-ink">
                      Layered Spring Boot Request Lifecycle
                    </h3>
                    <div className="mt-5 flex flex-wrap items-center gap-3 text-xs font-mono">
                      {[
                        'Client / HTTPS',
                        'Rate Limit & Security Filter',
                        'Controller + @Valid DTO',
                        'Service Layer',
                        'Repository (JPA)',
                        'MySQL / Redis',
                      ].map((node, idx, arr) => (
                        <div key={node} className="flex items-center gap-3">
                          <span className="px-3 py-2 rounded-lg border border-line bg-surface-subtle text-ink whitespace-nowrap">
                            {node}
                          </span>
                          {idx < arr.length - 1 && (
                            <ArrowRight className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Header with Expand/Collapse All */}
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="font-display text-base font-bold text-ink">
                      Core Backend Topics ({BACKEND_FUNDAMENTALS.length})
                    </h3>
                    <button
                      type="button"
                      onClick={toggleAllRel}
                      className="px-3 py-1.5 rounded-lg border border-line bg-surface text-xs font-medium text-ink hover:bg-surface-subtle transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {allRelOpen ? 'Collapse All' : 'Expand All'}
                    </button>
                  </div>

                  {/* Collapsible Topic Dropdowns */}
                  <div className="space-y-2.5">
                    {BACKEND_FUNDAMENTALS.map((item, idx) => {
                      const isOpen = Boolean(openReliability[item.id]);
                      return (
                        <article
                          key={item.id}
                          className="rounded-xl border border-line bg-surface overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setOpenReliability((prev) => ({
                                ...prev,
                                [item.id]: !prev[item.id],
                              }))
                            }
                            aria-expanded={isOpen}
                            className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-surface-subtle/60 transition-colors cursor-pointer"
                          >
                            <span className="font-display text-sm sm:text-base font-semibold text-ink">
                              <span className="font-mono text-xs text-accent mr-2.5 tabular-nums">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              {item.title}
                            </span>
                            <ChevronDown
                              className={`w-4 h-4 text-muted shrink-0 transition-transform duration-200 ${
                                isOpen ? 'rotate-180 text-accent' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>

                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <motion.div
                                initial={reduce ? false : { opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={reduce ? undefined : { opacity: 0, height: 0 }}
                                transition={{ duration: 0.2, ease: EASE_SMOOTH }}
                                className="overflow-hidden border-t border-line"
                              >
                                <div className="p-5 space-y-3">
                                  <p className="text-sm text-muted leading-relaxed">{item.summary}</p>
                                  <ul className="space-y-1.5 text-xs text-muted list-disc pl-4">
                                    {item.keyPoints.map((kp, i) => (
                                      <li key={i}>{kp}</li>
                                    ))}
                                  </ul>
                                  {item.codeSnippet && (
                                    <pre className="mt-2 p-3.5 rounded-lg bg-canvas border border-line text-[11px] font-mono text-ink overflow-x-auto leading-relaxed">
                                      <code>{item.codeSnippet}</code>
                                    </pre>
                                  )}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}

              {tab === 'incidents' && <IncidentPanel />}

              {tab === 'security' && (
                <div className="space-y-6">
                  <div className="p-6 rounded-2xl border border-line bg-surface flex items-start gap-3.5">
                    <Shield className="w-6 h-6 text-accent shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <h3 className="font-display text-lg font-bold text-ink">
                        Secure Backend Development: Security by Design
                      </h3>
                      <p className="mt-1.5 text-sm text-muted leading-relaxed">
                        Security controls belong inside DTOs, filters, queries, and deployment pipelines — not patched after an incident.
                      </p>
                    </div>
                  </div>

                  {/* JWT Flow Illustration */}
                  <div className="p-6 rounded-2xl border border-line bg-surface">
                    <h4 className="font-display text-sm font-semibold text-ink">
                      JWT Access &amp; Refresh Token Verification Flow
                    </h4>
                    <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-mono">
                      {[
                        'POST /auth/login',
                        'Rate Limit Check',
                        'scrypt / BCrypt Verify',
                        'Short Access JWT + Refresh',
                        'Bearer Header Filter',
                        'RBAC ADMIN Guard',
                      ].map((step, idx, arr) => (
                        <div key={step} className="flex items-center gap-3">
                          <span className="px-3 py-2 rounded-lg border border-line bg-surface-subtle text-ink whitespace-nowrap">
                            {step}
                          </span>
                          {idx < arr.length - 1 && (
                            <ArrowRight className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <h3 className="font-display text-base font-bold text-ink">
                      Security Practices ({SECURITY_PRACTICES.length})
                    </h3>
                    <button
                      type="button"
                      onClick={toggleAllSec}
                      className="px-3 py-1.5 rounded-lg border border-line bg-surface text-xs font-medium text-ink hover:bg-surface-subtle transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {allSecOpen ? 'Collapse All' : 'Expand All'}
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {SECURITY_PRACTICES.map((prac) => {
                      const isOpen = Boolean(openSecurity[prac.id]);
                      return (
                        <article
                          key={prac.id}
                          className="rounded-xl border border-line bg-surface overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setOpenSecurity((prev) => ({
                                ...prev,
                                [prac.id]: !prev[prac.id],
                              }))
                            }
                            aria-expanded={isOpen}
                            className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-surface-subtle/60 transition-colors cursor-pointer"
                          >
                            <span className="font-display text-sm sm:text-base font-semibold text-ink">
                              {prac.title}
                            </span>
                            <ChevronDown
                              className={`w-4 h-4 text-muted shrink-0 transition-transform duration-200 ${
                                isOpen ? 'rotate-180 text-accent' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>

                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <motion.div
                                initial={reduce ? false : { opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={reduce ? undefined : { opacity: 0, height: 0 }}
                                transition={{ duration: 0.2, ease: EASE_SMOOTH }}
                                className="overflow-hidden border-t border-line"
                              >
                                <div className="p-5 space-y-3">
                                  <p className="text-sm text-muted leading-relaxed">{prac.summary}</p>
                                  <ul className="space-y-1.5 text-xs text-muted list-disc pl-4">
                                    {prac.details.map((d, i) => (
                                      <li key={i}>{d}</li>
                                    ))}
                                  </ul>
                                  {prac.codeSnippet && (
                                    <pre className="mt-2 p-3.5 rounded-lg bg-canvas border border-line text-[11px] font-mono text-ink overflow-x-auto leading-relaxed">
                                      <code>{prac.codeSnippet}</code>
                                    </pre>
                                  )}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}

              {tab === 'observability' && <ObservabilityPanel />}

              {tab === 'audit' && (
                <div className="space-y-6">
                  <div className="p-6 rounded-2xl border border-line bg-surface">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                      <div>
                        <h3 className="font-display text-xl font-bold text-ink">
                          Backend Security Pre-Launch Audit
                        </h3>
                        <p className="mt-1 text-xs text-muted">
                          Interactive checklist held in browser state. Mark each control verified before deploying a backend service.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setChecked({})}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line text-xs font-medium text-muted hover:text-ink hover:bg-surface-subtle transition-colors cursor-pointer self-start sm:self-auto"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        Reset Checklist
                      </button>
                    </div>

                    <div className="mt-6 flex items-baseline justify-between gap-4 text-sm">
                      <p className="font-mono font-semibold text-ink tabular-nums">
                        {completedCount} / {totalCount} completed ({percentage}%)
                      </p>
                      <p className="text-xs text-muted tabular-nums">
                        {remainingCount === 0
                          ? 'All pre-launch checks verified.'
                          : `${remainingCount} remaining`}
                      </p>
                    </div>

                    <div className="mt-2.5 h-2 w-full rounded-full bg-surface-subtle overflow-hidden">
                      <motion.div
                        initial={false}
                        animate={{ scaleX: percentage / 100 }}
                        transition={{ duration: 0.28, ease: EASE_SMOOTH }}
                        className="h-full w-full origin-left bg-accent"
                      />
                    </div>

                    {remainingCount === 0 && (
                      <p className="mt-4 p-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                        Pre-launch security audit checklist complete. Always re-verify whenever dependencies, auth flows, or infrastructure change.
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {SECURITY_AUDIT_ITEMS.map((item) => {
                      const isDone = Boolean(checked[item.id]);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="checkbox"
                          aria-checked={isDone}
                          onClick={() => toggleCheck(item.id)}
                          className={`p-4 rounded-xl border text-left transition-colors flex items-start gap-3 cursor-pointer ${
                            isDone
                              ? 'border-accent/50 bg-accent-soft'
                              : 'border-line bg-surface hover:bg-surface-subtle'
                          }`}
                        >
                          {isDone ? (
                            <CheckSquare className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
                          ) : (
                            <Square className="w-4 h-4 text-muted shrink-0 mt-0.5" aria-hidden="true" />
                          )}
                          <div>
                            <p className="text-sm font-semibold text-ink">{item.label}</p>
                            <p className="mt-1 text-xs text-muted leading-relaxed">{item.detail}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </SectionReveal>
      </div>
    </section>
  );
}
