import { ArrowLeft, ArrowUpRight, Calendar, NotebookPen } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { publicApi } from '../api/portfolioApi';
import { CodeBlock, MarkdownRenderer } from '../components/common/MarkdownRenderer';
import type { LearningEntry } from '../types/portfolio';
import { formatShortDate, safeExternalHref } from '../utils/url';

export function LearningDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [entry, setEntry] = useState<LearningEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError('');
    publicApi
      .getLearningEntryById(id)
      .then((data) => {
        if (!active) return;
        setEntry(data);
        document.title = `Day ${data.dayNumber}: ${data.title} — Learning Journey`;
      })
      .catch(() => {
        if (!active) return;
        setError('This learning entry could not be found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <div className="mx-auto max-w-3xl px-5 sm:px-6 lg:px-8 py-12 lg:py-16">
        <Link
          to="/#learning"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Learning Journey
        </Link>

        {loading ? (
          <div className="mt-10 h-64 rounded-xl bg-surface animate-pulse" />
        ) : error || !entry ? (
          <div className="mt-12 p-8 rounded-xl border border-line bg-surface text-center space-y-3">
            <NotebookPen className="w-8 h-8 text-muted mx-auto" />
            <h1 className="font-display text-xl font-bold text-ink">Entry Unavailable</h1>
            <p className="text-sm text-muted">{error}</p>
          </div>
        ) : (
          <article className="mt-8 space-y-8">
            <header className="pb-6 border-b border-line space-y-3">
              <p className="text-xs text-muted flex flex-wrap items-center gap-x-2">
                <span className="font-mono font-semibold text-accent-light">
                  Day {entry.dayNumber}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatShortDate(entry.learningDate)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{entry.technology}</span>
                <span aria-hidden="true">·</span>
                <span>{entry.status.replace('_', ' ')}</span>
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
                {entry.title}
              </h1>
              {entry.topics.length > 0 && (
                <p className="text-xs text-subtle">Topics covered: {entry.topics.join(' · ')}</p>
              )}
            </header>

            {entry.whatILearned && (
              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-ink">What I Learned</h2>
                <p className="text-sm sm:text-base text-muted leading-relaxed whitespace-pre-line">
                  {entry.whatILearned}
                </p>
              </section>
            )}

            {entry.notes && (
              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-ink">Detailed Notes</h2>
                <MarkdownRenderer content={entry.notes} />
              </section>
            )}

            {entry.codeExample && (
              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-ink">Code Example</h2>
                <CodeBlock code={entry.codeExample} language={entry.codeLanguage} />
              </section>
            )}

            {entry.challenges && (
              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-ink">Challenges Faced</h2>
                <p className="text-sm sm:text-base text-muted leading-relaxed whitespace-pre-line">
                  {entry.challenges}
                </p>
              </section>
            )}

            {entry.resources.length > 0 && (
              <section className="space-y-2 pt-4 border-t border-line">
                <h2 className="font-display text-lg font-bold text-ink">Resources & References</h2>
                <ul className="space-y-1.5">
                  {entry.resources.map((r, i) => (
                    <li key={i}>
                      <a
                        href={safeExternalHref(r.url)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm text-accent-light hover:underline"
                      >
                        {r.label}
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {entry.attachments.length > 0 && (
              <section className="space-y-3 pt-4 border-t border-line">
                <h2 className="font-display text-lg font-bold text-ink">Attachments</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {entry.attachments.map((url, idx) =>
                    /\.(png|jpe?g|webp|gif)$/i.test(url) ? (
                      <img
                        key={idx}
                        src={safeExternalHref(url)}
                        alt={`Day ${entry.dayNumber} attachment ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-48 object-cover rounded-xl border border-line bg-surface-subtle"
                      />
                    ) : (
                      <a
                        key={idx}
                        href={safeExternalHref(url)}
                        target="_blank"
                        rel="noreferrer"
                        className="p-4 rounded-xl border border-line bg-surface text-sm text-accent-light hover:underline flex items-center justify-between"
                      >
                        <span>Attachment {idx + 1}</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </a>
                    )
                  )}
                </div>
              </section>
            )}
          </article>
        )}
      </div>
    </div>
  );
}
