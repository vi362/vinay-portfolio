import { ArrowLeft, BookOpen, Calendar, Clock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { publicApi } from '../api/portfolioApi';
import { MarkdownRenderer } from '../components/common/MarkdownRenderer';
import type { BlogPost } from '../types/portfolio';
import { formatShortDate, safeExternalHref } from '../utils/url';

export function BlogDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError('');
    publicApi
      .getBlogBySlug(slug)
      .then((data) => {
        if (!active) return;
        setPost(data);
        document.title = data.seoTitle || `${data.title} — Vinay Kumar`;
        const meta = document.querySelector('meta[name="description"]');
        if (meta && data.seoDescription) {
          meta.setAttribute('content', data.seoDescription);
        }
      })
      .catch(() => {
        if (!active) return;
        setError('This article could not be found or is no longer published.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <div className="mx-auto max-w-3xl px-5 sm:px-6 lg:px-8 py-12 lg:py-16">
        <Link
          to="/#blog"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Portfolio
        </Link>

        {loading ? (
          <div className="mt-10 space-y-4">
            <div className="h-8 w-3/4 rounded bg-surface animate-pulse" />
            <div className="h-4 w-1/3 rounded bg-surface animate-pulse" />
            <div className="h-72 w-full rounded-xl bg-surface animate-pulse mt-6" />
          </div>
        ) : error || !post ? (
          <div className="mt-12 p-8 rounded-xl border border-line bg-surface text-center space-y-3">
            <BookOpen className="w-8 h-8 text-muted mx-auto" />
            <h1 className="font-display text-xl font-bold text-ink">Article Unavailable</h1>
            <p className="text-sm text-muted">{error}</p>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 mt-2 px-4 py-2 rounded-lg bg-accent text-accent-ink text-xs font-semibold"
            >
              Return Home
            </Link>
          </div>
        ) : (
          <article className="mt-8">
            <header className="space-y-4 pb-8 border-b border-line">
              <p className="text-xs text-muted flex flex-wrap items-center gap-x-2">
                <span>{post.category}</span>
                {post.featured && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-accent-light font-medium">Featured</span>
                  </>
                )}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink leading-tight">
                {post.title}
              </h1>
              {post.excerpt && (
                <p className="text-base sm:text-lg text-muted leading-relaxed">{post.excerpt}</p>
              )}
              <div className="flex flex-wrap items-center gap-4 text-xs text-muted pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  {post.publishedAt ? formatShortDate(post.publishedAt) : formatShortDate(post.createdAt)}
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {post.readingTimeMinutes} min read
                </span>
              </div>
              {post.tags.length > 0 && (
                <p className="text-xs text-subtle">
                  Tags: {post.tags.join(' · ')}
                </p>
              )}
            </header>

            {post.coverImageUrl && (
              <div className="mt-8 overflow-hidden rounded-2xl border border-line bg-surface-subtle">
                <img
                  src={safeExternalHref(post.coverImageUrl)}
                  alt={post.title}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[460px] object-cover"
                />
              </div>
            )}

            <div className="mt-8">
              <MarkdownRenderer content={post.content} />
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
