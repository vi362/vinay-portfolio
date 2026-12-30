import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Award, BadgeCheck, Check, Copy } from 'lucide-react';
import { useState } from 'react';
import type { AchievementItem, CertificationItem } from '../../types/portfolio';
import { safeExternalHref } from '../../utils/url';
import { EASE_SMOOTH, SectionReveal } from '../common/MotionPrimitives';

export function CredentialsSection({
  certifications,
  achievements,
}: {
  certifications: CertificationItem[];
  achievements: AchievementItem[];
}) {
  const reduce = useReducedMotion();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyId = async (id: string, credentialId: string) => {
    try {
      await navigator.clipboard.writeText(credentialId);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 1800);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  };

  return (
    <>
      <section id="certifications" className="border-t border-line">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8 py-16 lg:py-20">
          <SectionReveal sectionKey="certificates">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                Certifications
              </h2>
              <p className="mt-2 text-sm text-muted max-w-xl">
                Verified certificates, credential IDs, and PDFs published via the Admin Control Panel.
              </p>
            </div>

            {certifications.length === 0 ? (
              <div className="mt-8 p-8 rounded-xl border border-line bg-surface flex flex-col sm:flex-row sm:items-center gap-4">
                <BadgeCheck className="w-6 h-6 text-muted shrink-0" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-sm font-semibold text-ink">
                    No certificates uploaded yet
                  </h3>
                  <p className="mt-1 text-xs text-muted">
                    To keep credentials authentic, this section stays empty until verified certificates and links are added in the Admin Control Panel.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
                {certifications.map((cert, idx) => {
                  const hasFooter = Boolean(cert.credentialId || cert.credentialUrl || cert.fileUrl);
                  const isCopied = copiedId === cert.id;
                  return (
                    <motion.article
                      key={cert.id}
                      initial={reduce ? false : { opacity: 0, y: 12 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      whileHover={reduce ? undefined : { y: -2 }}
                      viewport={{ once: true, amount: 0.25 }}
                      transition={{ duration: 0.32, delay: idx * 0.06, ease: EASE_SMOOTH }}
                      className="p-6 rounded-xl border border-line bg-surface hover:bg-surface-elevated transition-colors flex flex-col justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs text-muted">
                          {cert.issuingOrganization}
                          {cert.issueDate && (
                            <>
                              <span className="mx-2 text-line" aria-hidden="true">·</span>
                              {cert.issueDate}
                            </>
                          )}
                        </p>
                        <h3 className="mt-1.5 font-display text-lg font-bold text-ink">{cert.title}</h3>
                        {cert.credentialId && (
                          <p className="mt-1.5 text-xs font-mono text-muted break-all">
                            Credential ID: <span className="text-ink/90">{cert.credentialId}</span>
                          </p>
                        )}
                        {cert.description && (
                          <p className="mt-2.5 text-sm text-muted leading-relaxed">{cert.description}</p>
                        )}
                        {cert.relatedSkills && cert.relatedSkills.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {cert.relatedSkills.map((skill) => (
                              <span
                                key={skill}
                                className="px-2.5 py-0.5 rounded-md border border-line bg-surface-subtle text-[11px] font-medium text-muted"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      {hasFooter && (
                        <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-line text-xs font-semibold">
                          {cert.credentialId && (
                            <button
                              type="button"
                              onClick={() => handleCopyId(cert.id, cert.credentialId)}
                              className="inline-flex items-center gap-1.5 text-ink hover:text-accent transition-colors cursor-pointer"
                            >
                              {isCopied ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                                  <span className="text-emerald-500">Copied ID</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Copy Credential ID</span>
                                </>
                              )}
                            </button>
                          )}
                          {cert.credentialUrl && (
                            <a
                              href={safeExternalHref(cert.credentialUrl)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-accent hover:text-accent-hover transition-colors"
                            >
                              Verify Credential
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </a>
                          )}
                          {cert.fileUrl && (
                            <a
                              href={safeExternalHref(cert.fileUrl)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-ink hover:text-accent transition-colors"
                            >
                              Open Certificate
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      )}
                    </motion.article>
                  );
                })}
              </div>
            )}
          </SectionReveal>
        </div>
      </section>

      <section id="achievements" className="border-t border-line bg-surface/40">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8 py-16 lg:py-20">
          <SectionReveal sectionKey="certificates">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                Achievements
              </h2>
              <p className="mt-2 text-sm text-muted max-w-xl">
                Verified academic, technical, hackathon, and leadership milestones.
              </p>
            </div>

            {achievements.length === 0 ? (
              <div className="mt-8 p-8 rounded-xl border border-line bg-surface flex flex-col sm:flex-row sm:items-center gap-4">
                <Award className="w-6 h-6 text-muted shrink-0" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-sm font-semibold text-ink">
                    No additional achievements listed yet
                  </h3>
                  <p className="mt-1 text-xs text-muted">
                    Add verified competition rankings, project milestones, or awards through the Admin Control Panel.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5">
                {achievements.map((ach, idx) => (
                  <motion.article
                    key={ach.id}
                    initial={reduce ? false : { opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    whileHover={reduce ? undefined : { y: -2 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.32, delay: idx * 0.06, ease: EASE_SMOOTH }}
                    className="p-6 rounded-xl border border-line bg-surface hover:bg-surface-elevated transition-colors flex flex-col justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs text-muted">
                        {ach.category || 'Milestone'}
                        {ach.organization && (
                          <>
                            <span className="mx-2 text-line" aria-hidden="true">·</span>
                            {ach.organization}
                          </>
                        )}
                        {ach.achievementDate && (
                          <>
                            <span className="mx-2 text-line" aria-hidden="true">·</span>
                            {ach.achievementDate}
                          </>
                        )}
                      </p>
                      <h3 className="mt-1.5 font-display text-lg font-bold text-ink">{ach.title}</h3>
                      {ach.description && (
                        <p className="mt-2.5 text-sm text-muted leading-relaxed">{ach.description}</p>
                      )}
                    </div>
                    {ach.documentUrl && (
                      <a
                        href={safeExternalHref(ach.documentUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:text-accent-hover transition-colors"
                      >
                        Supporting Document
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </motion.article>
                ))}
              </div>
            )}
          </SectionReveal>
        </div>
      </section>
    </>
  );
}
