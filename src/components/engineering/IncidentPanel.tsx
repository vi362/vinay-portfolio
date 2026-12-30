import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import {
  FAILURE_SCENARIOS,
  ILLUSTRATIVE_RCA,
  INCIDENT_STAGES,
} from '../../data/engineeringData';
import { EASE_SMOOTH } from '../common/MotionPrimitives';

export function IncidentPanel() {
  const reduce = useReducedMotion();
  const [activeStage, setActiveStage] = useState<number>(1);
  const [openScenario, setOpenScenario] = useState<string | null>(null);
  const [rcaOpen, setRcaOpen] = useState(false);

  const stageObj = INCIDENT_STAGES.find((s) => s.number === activeStage) || INCIDENT_STAGES[0];

  return (
    <div className="space-y-12">
      {/* 10-Stage Interactive Investigation Timeline */}
      <div>
        <div className="pb-5 border-b border-line">
          <h3 className="font-display text-xl font-bold text-ink">
            Production Incident Debugging: What Happens When Production Goes Down?
          </h3>
          <p className="mt-1.5 text-sm text-muted max-w-3xl">
            Structured 10-stage incident response workflow separating calm root-cause diagnosis (Stages 1–9) from safe mitigation and recovery (Stage 10).
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Interactive stage selector */}
          <ol className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
            {INCIDENT_STAGES.map((stage) => {
              const selected = stage.number === activeStage;
              return (
                <li key={stage.number}>
                  <button
                    type="button"
                    onClick={() => setActiveStage(stage.number)}
                    aria-expanded={selected}
                    className={`w-full text-left px-4 py-3 rounded-xl border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                      selected
                        ? 'border-accent bg-accent-soft text-ink'
                        : 'border-line bg-surface text-muted hover:text-ink hover:bg-surface-subtle'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs font-semibold tabular-nums text-accent shrink-0 w-5">
                        {String(stage.number).padStart(2, '0')}
                      </span>
                      <span className="text-sm font-medium truncate">{stage.title}</span>
                    </span>
                    <span className="text-[11px] text-muted shrink-0 hidden sm:inline">
                      {stage.phase === 'Diagnosis' ? 'Diagnosis' : 'Recovery'}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          {/* Active stage detail panel */}
          <div className="lg:col-span-6 lg:sticky lg:top-24">
            <AnimatePresence mode="wait">
              <motion.div
                key={stageObj.number}
                initial={reduce ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: EASE_SMOOTH }}
                className="p-6 sm:p-7 rounded-2xl border border-line bg-surface"
              >
                <p className="text-xs font-mono text-accent">
                  Stage {String(stageObj.number).padStart(2, '0')} of 10 · {stageObj.phase}
                </p>
                <h4 className="mt-2 font-display text-xl font-bold text-ink">{stageObj.title}</h4>
                <p className="mt-2.5 text-sm text-muted leading-relaxed">{stageObj.summary}</p>
                <ul className="mt-5 pt-5 border-t border-line space-y-2.5 text-sm text-ink">
                  {stageObj.checks.map((c, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="font-mono text-xs text-accent mt-0.5 shrink-0">
                        {idx + 1}.
                      </span>
                      <span className="text-muted">{c}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* 5 Expandable Failure Scenarios */}
      <div className="pt-8 border-t border-line">
        <div>
          <h3 className="font-display text-xl font-bold text-ink">
            Real-World Production Failure Scenarios
          </h3>
          <p className="mt-1 text-xs text-muted">
            Illustrative engineering case studies demonstrating structured troubleshooting — not personal production incidents or employment claims.
          </p>
        </div>

        <div className="mt-6 space-y-3">
          {FAILURE_SCENARIOS.map((sc) => {
            const expanded = openScenario === sc.id;
            return (
              <div key={sc.id} className="rounded-xl border border-line bg-surface overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenScenario(expanded ? null : sc.id)}
                  aria-expanded={expanded}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-surface-subtle transition-colors cursor-pointer"
                >
                  <span className="font-display text-sm sm:text-base font-semibold text-ink">
                    {sc.title}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-muted shrink-0 transition-transform duration-200 ${
                      expanded ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div
                      initial={reduce ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={reduce ? undefined : { opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="px-5 pb-6 pt-2 border-t border-line space-y-5 text-sm text-muted"
                    >
                      <p className="text-ink leading-relaxed">{sc.problem}</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                          <h4 className="font-display text-xs font-semibold text-ink mb-2">Symptoms</h4>
                          <ul className="list-disc pl-4 space-y-1 text-xs leading-relaxed">
                            {sc.symptoms.map((s, i) => <li key={i}>{s}</li>)}
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-display text-xs font-semibold text-ink mb-2">Investigation Steps</h4>
                          <ul className="list-disc pl-4 space-y-1 text-xs leading-relaxed">
                            {sc.investigationSteps.map((s, i) => <li key={i}>{s}</li>)}
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-display text-xs font-semibold text-ink mb-2">Possible Root Causes</h4>
                          <ul className="list-disc pl-4 space-y-1 text-xs leading-relaxed">
                            {sc.possibleCauses.map((s, i) => <li key={i}>{s}</li>)}
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-display text-xs font-semibold text-ink mb-2">Immediate Mitigation</h4>
                          <ul className="list-disc pl-4 space-y-1 text-xs leading-relaxed">
                            {sc.immediateMitigation.map((s, i) => <li key={i}>{s}</li>)}
                          </ul>
                        </div>
                      </div>
                      <div className="pt-3 border-t border-line">
                        <h4 className="font-display text-xs font-semibold text-ink mb-2">Long-Term Prevention</h4>
                        <ul className="list-disc pl-4 space-y-1 text-xs leading-relaxed">
                          {sc.longTermPrevention.map((s, i) => <li key={i}>{s}</li>)}
                        </ul>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>

      {/* Expandable Illustrative Root Cause Analysis (RCA) */}
      <div className="pt-8 border-t border-line">
        <div className="rounded-2xl border border-line bg-surface overflow-hidden">
          <button
            type="button"
            onClick={() => setRcaOpen((v) => !v)}
            aria-expanded={rcaOpen}
            className="w-full px-6 py-5 flex items-start justify-between gap-4 text-left hover:bg-surface-subtle transition-colors cursor-pointer"
          >
            <div>
              <p className="text-xs font-mono text-accent">{ILLUSTRATIVE_RCA.severity}</p>
              <h3 className="mt-1 font-display text-lg font-bold text-ink">
                Root Cause Analysis — {ILLUSTRATIVE_RCA.title}
              </h3>
              <p className="mt-1 text-xs text-muted">{ILLUSTRATIVE_RCA.summary}</p>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-muted shrink-0 mt-2 transition-transform duration-200 ${
                rcaOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {rcaOpen && (
            <div className="px-6 pb-7 pt-5 border-t border-line space-y-6 text-sm text-muted">
              <div>
                <h4 className="font-display text-xs font-semibold text-ink mb-3">
                  Sample Incident Timeline (Illustrative)
                </h4>
                <ol className="space-y-2">
                  {ILLUSTRATIVE_RCA.timeline.map((step, i) => (
                    <li key={i} className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 text-xs">
                      <span className="sm:col-span-2 font-mono text-ink tabular-nums">{step.time}</span>
                      <span className="sm:col-span-10 text-muted">{step.event}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-line">
                <div>
                  <h4 className="font-display text-xs font-semibold text-ink mb-1.5">Root Cause</h4>
                  <p className="text-xs leading-relaxed">{ILLUSTRATIVE_RCA.rootCause}</p>
                </div>
                <div>
                  <h4 className="font-display text-xs font-semibold text-ink mb-1.5">Impact Assessment</h4>
                  <p className="text-xs leading-relaxed">{ILLUSTRATIVE_RCA.impact}</p>
                </div>
                <div>
                  <h4 className="font-display text-xs font-semibold text-ink mb-1.5">Immediate Resolution</h4>
                  <p className="text-xs leading-relaxed">{ILLUSTRATIVE_RCA.immediateResolution}</p>
                </div>
                <div>
                  <h4 className="font-display text-xs font-semibold text-ink mb-1.5">Contributing Factors</h4>
                  <ul className="list-disc pl-4 space-y-1 text-xs leading-relaxed">
                    {ILLUSTRATIVE_RCA.contributingFactors.map((f, i) => <li key={i}>{f}</li>)}
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-line">
                <div>
                  <h4 className="font-display text-xs font-semibold text-ink mb-1.5">Preventive Actions</h4>
                  <ul className="list-disc pl-4 space-y-1 text-xs leading-relaxed">
                    {ILLUSTRATIVE_RCA.preventiveActions.map((f, i) => <li key={i}>{f}</li>)}
                  </ul>
                </div>
                <div>
                  <h4 className="font-display text-xs font-semibold text-ink mb-1.5">Monitoring Improvements</h4>
                  <ul className="list-disc pl-4 space-y-1 text-xs leading-relaxed">
                    {ILLUSTRATIVE_RCA.monitoringImprovements.map((f, i) => <li key={i}>{f}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
