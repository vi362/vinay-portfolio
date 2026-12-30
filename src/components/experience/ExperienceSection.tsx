import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Briefcase } from 'lucide-react';
import type { ExperienceItem } from '../../types/portfolio';
import { safeExternalHref } from '../../utils/url';
import { EASE_SMOOTH, SectionReveal } from '../common/MotionPrimitives';

const TYPE_LABEL: Record<ExperienceItem['employmentType'], string> = {
  INTERNSHIP: 'Internship',
  LEADERSHIP: 'Leadership Role',
  FULL_TIME: 'Full-Time Employment',
  PART_TIME: 'Part-Time',
  FREELANCE: 'Freelance',
};

export function ExperienceSection({ experiences }: { experiences: ExperienceItem[] }) {
  const reduce = useReducedMotion();
  return (
    <section id="experience" className="border-t border-line">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8 py-16 lg:py-24">
        <SectionReveal sectionKey="experience">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              Experience &amp; Leadership
            </h2>
            <p className="mt-2 text-sm text-muted max-w-xl">
              Internships and university technical leadership are explicitly distinguished from full-time employment.
            </p>
          </div>

          {experiences.length === 0 ? (
            <div className="mt-10 p-10 rounded-xl border border-line bg-surface text-center">
              <Briefcase className="w-6 h-6 text-muted mx-auto" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-ink">No experience records published yet.</p>
            </div>
          ) : (
            <ol className="mt-10 relative border-l border-line ml-2.5 sm:ml-3 space-y-10">
              {experiences.map((item, idx) => (
                <motion.li
                  key={item.id}
                  initial={reduce ? false : { opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.4, delay: idx * 0.08, ease: EASE_SMOOTH }}
                  className="pl-7 sm:pl-9 relative"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -left-[5px] top-1.5 w-[9px] h-[9px] rounded-full bg-accent ring-4 ring-canvas"
                  />
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                    <div>
                      <p className="text-xs text-muted">
                        <span className="text-accent font-medium">{TYPE_LABEL[item.employmentType]}</span>
                        <span className="mx-2 text-line" aria-hidden="true">·</span>
                        {item.location}
                      </p>
                      <h3 className="mt-1 font-display text-lg font-bold text-ink">
                        {item.jobTitle}
                      </h3>
                      <p className="text-sm font-medium text-muted flex items-center gap-1.5 mt-0.5">
                        {item.companyWebsite ? (
                          <a
                            href={safeExternalHref(item.companyWebsite)}
                            target="_blank"
                            rel="noreferrer"
                            className="hover:text-ink inline-flex items-center gap-1 transition-colors"
                          >
                            {item.companyName}
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        ) : (
                          item.companyName
                        )}
                      </p>
                    </div>
                    <p className="text-xs font-mono text-muted shrink-0">
                      {item.startDate}
                      {item.isCurrent ? ' – Present' : item.endDate ? ` – ${item.endDate}` : ''}
                    </p>
                  </div>

                  {item.description && (
                    <p className="mt-3 text-sm text-muted leading-relaxed max-w-3xl">
                      {item.description}
                    </p>
                  )}

                  {item.responsibilities.length > 0 && (
                    <ul className="mt-3 space-y-1.5 text-sm text-muted list-disc pl-5 max-w-3xl">
                      {item.responsibilities.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  )}

                  {item.technologies.length > 0 && (
                    <p className="mt-3 text-xs font-mono text-muted">
                      {item.technologies.join(' · ')}
                    </p>
                  )}
                </motion.li>
              ))}
            </ol>
          )}
        </SectionReveal>
      </div>
    </section>
  );
}
