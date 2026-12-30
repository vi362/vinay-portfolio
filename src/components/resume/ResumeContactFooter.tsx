import {
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  FileText,
  Github,
  Linkedin,
  Lock,
  Mail,
  MapPin,
  Phone,
  Send,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { extractApiError } from '../../api/axiosInstance';
import { publicApi } from '../../api/portfolioApi';
import type { PersonalInfo, WebsiteSettings } from '../../types/portfolio';
import {
  extractGoogleDriveId,
  formatShortDate,
  getGmailComposeUrl,
  getGoogleDriveDownloadUrl,
  safeExternalHref,
} from '../../utils/url';
import { SectionReveal } from '../common/MotionPrimitives';

export function ResumeContactFooter({
  profile,
  settings,
}: {
  profile: PersonalInfo;
  settings: WebsiteSettings;
}) {
  const driveResumeId = extractGoogleDriveId(profile.resumeUrl);
  const downloadHref = getGoogleDriveDownloadUrl(profile.resumeUrl);

  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (form.name.trim().length < 2) {
      setFeedback({ kind: 'error', text: 'Please enter your name (at least 2 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setFeedback({ kind: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    if (form.subject.trim().length < 2) {
      setFeedback({ kind: 'error', text: 'Please enter a subject.' });
      return;
    }
    if (form.message.trim().length < 10) {
      setFeedback({ kind: 'error', text: 'Please write a message of at least 10 characters.' });
      return;
    }
    setSubmitting(true);
    try {
      const resp = await publicApi.submitContact(form);
      setFeedback({ kind: 'success', text: resp.message });
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: `${extractApiError(err)} You can also reach out directly at ${profile.email}.`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const gmailDirectUrl = getGmailComposeUrl(profile.email);
  const gmailComposeUrl = getGmailComposeUrl(
    profile.email,
    form.subject || 'Portfolio Inquiry',
    form.message ? `Hi ${profile.fullName},\n\n${form.message}` : `Hi ${profile.fullName},\n\n`
  );

  return (
    <>
      {/* Resume Section */}
      <section id="resume" className="border-t border-line">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8 py-16 lg:py-24">
          <SectionReveal>
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                Resume
              </h2>
              <p className="mt-2 text-sm text-muted max-w-xl">
                Always serves the active resume published from the Admin Control Panel.
              </p>
            </div>

            {profile.resumeUrl ? (
              <article className="mt-8 rounded-2xl border border-line bg-surface p-6 sm:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-accent shrink-0" aria-hidden="true" />
                    <div>
                      <p className="font-display text-sm font-semibold text-ink">
                        {profile.fullName} — Curriculum Vitae
                      </p>
                      <p className="text-xs text-muted mt-0.5">
                        Last updated: {formatShortDate(profile.resumeUpdatedAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <a
                      href={safeExternalHref(downloadHref)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent text-accent-ink text-xs font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      Download Resume PDF
                    </a>
                    <a
                      href={safeExternalHref(profile.resumeUrl)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-line text-ink text-xs font-semibold hover:bg-surface-subtle transition-colors whitespace-nowrap"
                    >
                      Open in new tab
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>

                <details className="mt-6 pt-5 border-t border-line">
                  <summary className="py-2 text-sm font-semibold text-ink cursor-pointer select-none">
                    Preview resume inline
                  </summary>
                  <div className="mt-4">
                    {driveResumeId ? (
                      <iframe
                        title="Resume preview"
                        src={`https://drive.google.com/file/d/${driveResumeId}/preview`}
                        loading="lazy"
                        className="h-[clamp(300px,65dvh,560px)] w-full rounded-xl border border-line bg-surface-subtle"
                      />
                    ) : (
                      <object
                        data={safeExternalHref(profile.resumeUrl)}
                        type="application/pdf"
                        className="h-[clamp(300px,65dvh,560px)] w-full rounded-xl border border-line bg-surface-subtle"
                      >
                        <p className="p-6 text-sm text-muted">
                          Inline PDF preview is unavailable in this browser. Use the download or open-in-new-tab buttons above.
                        </p>
                      </object>
                    )}
                  </div>
                </details>
              </article>
            ) : (
              <div className="mt-8 p-8 rounded-xl border border-line bg-surface flex items-center gap-3">
                <FileText className="w-5 h-5 text-muted shrink-0" aria-hidden="true" />
                <p className="text-sm text-muted">
                  A preview and download link will appear here once a resume PDF is published in the Admin Control Panel.
                </p>
              </div>
            )}
          </SectionReveal>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="border-t border-line bg-surface/40">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8 py-16 lg:py-24">
          <SectionReveal sectionKey="contact">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              <div className="lg:col-span-5">
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                  Contact
                </h2>
                <p className="mt-3 text-sm text-muted leading-relaxed">
                  Open to Java Backend Developer roles, internships, and engineering discussions. Feel free to write directly or submit a message to my portfolio inbox.
                </p>

                <div className="mt-8 space-y-4 text-sm">
                  <div className="flex items-center justify-between gap-3 py-3 border-b border-line">
                    <a
                      href={gmailDirectUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2.5 text-ink hover:text-accent transition-colors min-w-0"
                    >
                      <Mail className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                      <span className="truncate">{profile.email}</span>
                    </a>
                    <button
                      type="button"
                      onClick={copyEmail}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-line text-xs font-medium text-muted hover:text-ink hover:bg-surface-subtle transition-colors shrink-0 cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>

                  {profile.phone && (
                    <a
                      href={`tel:${profile.phone}`}
                      className="flex items-center gap-2.5 py-3 border-b border-line text-ink hover:text-accent transition-colors"
                    >
                      <Phone className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                      <span className="font-mono tabular-nums">{profile.phone}</span>
                    </a>
                  )}

                  <div className="flex items-center gap-2.5 py-3 border-b border-line text-muted">
                    <MapPin className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                    <span>{profile.location}</span>
                  </div>

                  <div className="pt-2 flex flex-wrap gap-3">
                    {profile.githubUrl && (
                      <a
                        href={safeExternalHref(profile.githubUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-line bg-surface text-xs font-semibold text-ink hover:bg-surface-subtle transition-colors"
                      >
                        <Github className="w-3.5 h-3.5" aria-hidden="true" />
                        GitHub
                      </a>
                    )}
                    {profile.linkedinUrl && (
                      <a
                        href={safeExternalHref(profile.linkedinUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-line bg-surface text-xs font-semibold text-ink hover:bg-surface-subtle transition-colors"
                      >
                        <Linkedin className="w-3.5 h-3.5" aria-hidden="true" />
                        LinkedIn
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7">
                {settings.contactFormEnabled ? (
                  <form
                    onSubmit={handleSubmit}
                    className="rounded-2xl border border-line bg-surface p-6 sm:p-8 space-y-5"
                    noValidate
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="contact-name" className="block text-xs font-semibold text-ink mb-1.5">
                          Name
                        </label>
                        <input
                          id="contact-name"
                          type="text"
                          required
                          value={form.name}
                          onChange={(e) => setForm({ ...form, name: e.target.value })}
                          placeholder="Your full name"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-canvas text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="contact-email" className="block text-xs font-semibold text-ink mb-1.5">
                          Email
                        </label>
                        <input
                          id="contact-email"
                          type="email"
                          required
                          value={form.email}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                          placeholder="you@example.com"
                          className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-canvas text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="contact-subject" className="block text-xs font-semibold text-ink mb-1.5">
                        Subject
                      </label>
                      <input
                        id="contact-subject"
                        type="text"
                        required
                        value={form.subject}
                        onChange={(e) => setForm({ ...form, subject: e.target.value })}
                        placeholder="Backend Developer Opportunity"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-canvas text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="contact-message" className="block text-xs font-semibold text-ink mb-1.5">
                        Message
                      </label>
                      <textarea
                        id="contact-message"
                        rows={5}
                        required
                        value={form.message}
                        onChange={(e) => setForm({ ...form, message: e.target.value })}
                        placeholder="Share role details, project context, or a question..."
                        className="w-full px-3.5 py-2.5 rounded-lg border border-line bg-canvas text-sm text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none resize-y"
                      />
                    </div>

                    {feedback && (
                      <div
                        role="status"
                        className={`p-3.5 rounded-lg border text-xs leading-relaxed ${
                          feedback.kind === 'success'
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {feedback.text}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-accent-ink text-sm font-semibold hover:bg-accent-hover disabled:opacity-60 transition-colors cursor-pointer"
                      >
                        <Send className="w-4 h-4" aria-hidden="true" />
                        {submitting ? 'Sending...' : 'Send Message'}
                      </button>
                      <a
                        href={gmailComposeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-muted hover:text-ink underline underline-offset-4 transition-colors"
                      >
                        Or open in Gmail
                      </a>
                    </div>
                  </form>
                ) : (
                  <div className="rounded-2xl border border-line bg-surface p-8">
                    <p className="text-sm text-muted">
                      Direct contact form submissions are currently paused. Please email{' '}
                      <a
                        href={gmailDirectUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-accent underline"
                      >
                        {profile.email}
                      </a>
                      .
                    </p>
                  </div>
                )}
              </div>
            </div>
          </SectionReveal>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line bg-canvas">
        <SectionReveal sectionKey="footer" className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-8 border-b border-line">
            <div>
              <p className="font-display text-lg font-bold text-ink">{profile.fullName}</p>
              <p className="text-xs text-muted mt-0.5">{profile.professionalTitle}</p>
              <p className="mt-3 text-sm text-muted max-w-md">
                {settings.footerTagline || 'Building reliable backend solutions, one line of code at a time.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
              <a href="#about" className="hover:text-ink transition-colors">About</a>
              <a href="#skills" className="hover:text-ink transition-colors">Skills</a>
              <a href="#projects" className="hover:text-ink transition-colors">Projects</a>
              <a href="#engineering" className="hover:text-ink transition-colors">Engineering</a>
              <a href="#resume" className="hover:text-ink transition-colors">Resume</a>
              <a href="#contact" className="hover:text-ink transition-colors">Contact</a>
              <Link
                to="/admin"
                className="inline-flex items-center gap-1 hover:text-ink transition-colors"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                Admin
              </Link>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-muted">
            <p>&copy; {new Date().getFullYear()} {settings.copyrightText || `${profile.fullName}. All rights reserved.`}</p>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1.5 text-muted hover:text-ink transition-colors cursor-pointer self-start sm:self-auto"
            >
              Back to top
              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </SectionReveal>
      </footer>
    </>
  );
}
