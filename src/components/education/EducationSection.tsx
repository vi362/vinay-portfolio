import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, GraduationCap } from 'lucide-react';
import type { EducationItem } from '../../types/portfolio';
import { safeExternalHref } from '../../utils/url';
import { EASE_SMOOTH, SectionReveal } from '../common/MotionPrimitives';

export function EducationSection({ education }: { education: EducationItem[] }) {
  const reduce = useReducedMotion();
  return (
    <section id="education" className="border-t border-line bg-surface/40">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8 py-16 lg:py-24">
        <SectionReveal sectionKey="education">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              Academic Education
            </h2>
            <p className="mt-2 text-sm text-muted max-w-xl">
              Reverse chronological academic background. Scores and marksheets appear only when verified and uploaded.
            </p>
          </div>

          {education.length === 0 ? (
            <div className="mt-10 p-10 rounded-xl border border-line bg-surface text-center">
              <GraduationCap className="w-6 h-6 text-muted mx-auto" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-ink">No education records published yet.</p>
            </div>
          ) : (
            <div className="mt-10 divide-y divide-line border-y border-line">
              {education.map((edu, idx) => (
                <motion.article
                  key={edu.id}
                  initial={reduce ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.4, delay: idx * 0.08, ease: EASE_SMOOTH }}
                  className="py-7 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-start"
                >
                  <div className="md:col-span-3">
                    <p className="font-mono text-sm font-medium text-ink tabular-nums">
                      {edu.startYear} – {edu.graduationYear}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {edu.status}
                      {edu.scoreLabel && (
                        <>
                          <span className="mx-1.5 text-line" aria-hidden="true">·</span>
                          <span className="font-mono font-semibold text-accent tabular-nums">
                            {edu.scoreLabel}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="md:col-span-9">
                    <h3 className="font-display text-lg font-bold text-ink">
                      {edu.degree}
                      {edu.specialization ? ` — ${edu.specialization}` : ''}
                    </h3>
                    <p className="mt-1 text-sm text-muted">
                      {edu.institution}
                      <span className="mx-2 text-line" aria-hidden="true">·</span>
                      {edu.location}
                    </p>
                    {edu.description && (
                      <p className="mt-3 text-sm text-muted leading-relaxed max-w-3xl">
                        {edu.description}
                      </p>
                    )}
                    {edu.coursework.length > 0 && (
                      <p className="mt-3 text-xs font-mono text-muted">
                        Coursework: {edu.coursework.join(' · ')}
                      </p>
                    )}
                    {edu.documentUrl && (
                      <a
                        href={safeExternalHref(edu.documentUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-accent hover:text-accent-hover transition-colors"
                      >
                        View Document
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </motion.article>
              ))}
            </div>
          )}
        </SectionReveal>
      </div>
    </section>
  );
}
