import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { publicApi } from '../../api/portfolioApi';
import type { BlogPost } from '../../types/portfolio';
import { formatShortDate, safeExternalHref } from '../../utils/url';
import { EASE_SMOOTH, SectionReveal } from '../common/MotionPrimitives';

export function BlogSection() {
  const reduce = useReducedMotion();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    publicApi
      .getBlogs({
        q: query.trim() || undefined,
        category: category !== 'all' ? category : undefined,
        page,
        pageSize: 6,
      })
      .then((res) => {
        if (!active) return;
        setPosts(res.items);
        setTotal(res.total);
        setTotalPages(res.totalPages);
        if (res.categories) setCategories(res.categories);
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to load blog articles right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, query, page]);

  return (
    <section id="blog" className="border-t border-line bg-surface/35">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8 py-16 lg:py-24">
        <SectionReveal sectionKey="projects">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                Engineering Blog
              </h2>
              <p className="mt-2 text-sm text-muted max-w-xl">
                Technical write-ups on Java, Spring Boot, distributed systems, databases, and backend architecture.
              </p>
            </div>
            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search articles..."
                aria-label="Search blog articles"
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-line bg-surface text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          {categories.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center gap-1.5">
              {['all', ...categories].map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategory(cat);
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-accent text-accent-ink'
                        : 'bg-surface border border-line text-muted hover:text-ink'
                    }`}
                  >
                    {cat === 'all' ? 'All Articles' : cat}
                  </button>
                );
              })}
            </div>
          )}

          {loading ? (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-64 rounded-xl border border-line bg-surface animate-pulse" />
              ))}
            </div>
          ) : error ? (
            <div className="mt-8 p-6 rounded-xl border border-rose-500/30 bg-surface text-sm text-muted">
              {error}
            </div>
          ) : posts.length === 0 ? (
            <div className="mt-8 p-8 rounded-xl border border-line bg-surface flex flex-col sm:flex-row sm:items-center gap-4">
              <BookOpen className="w-6 h-6 text-muted shrink-0" aria-hidden="true" />
              <div>
                <h3 className="font-display text-sm font-semibold text-ink">
                  {query || category !== 'all' ? 'No matching articles found' : 'No blog posts published yet'}
                </h3>
                <p className="mt-1 text-xs text-muted">
                  Articles authored and published through the Admin Control Panel appear here automatically with full Markdown and syntax-highlighted code blocks.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {posts.map((post, idx) => (
                  <motion.article
                    key={post.id}
                    initial={reduce ? false : { opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.3, delay: idx * 0.04, ease: EASE_SMOOTH }}
                    className="rounded-xl border border-line bg-surface hover:bg-surface-elevated overflow-hidden flex flex-col transition-colors"
                  >
                    {post.coverImageUrl ? (
                      <div className="aspect-[16/9] w-full overflow-hidden bg-surface-subtle">
                        <img
                          src={safeExternalHref(post.coverImageUrl)}
                          alt={post.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="aspect-[16/9] w-full bg-gradient-to-br from-[#0f1f40] via-[#131d30] to-[#1a2230] flex items-center justify-center border-b border-line">
                        <BookOpen className="w-8 h-8 text-[#60a5fa]/60" aria-hidden="true" />
                      </div>
                    )}

                    <div className="p-5 flex flex-col flex-1 justify-between gap-4">
                      <div>
                        <p className="text-xs text-muted flex flex-wrap items-center gap-x-2">
                          <span>{post.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{post.readingTimeMinutes} min read</span>
                          {post.featured && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-accent-light font-medium">Featured</span>
                            </>
                          )}
                        </p>
                        <h3 className="mt-2 font-display text-lg font-bold text-ink leading-snug">
                          <Link
                            to={`/blog/${post.slug}`}
                            className="hover:text-accent-light transition-colors"
                          >
                            {post.title}
                          </Link>
                        </h3>
                        {post.excerpt && (
                          <p className="mt-2 text-sm text-muted leading-relaxed line-clamp-3">
                            {post.excerpt}
                          </p>
                        )}
                      </div>

                      <div className="pt-3 border-t border-line flex items-center justify-between text-xs">
                        <span className="text-muted">
                          {post.publishedAt ? formatShortDate(post.publishedAt) : formatShortDate(post.createdAt)}
                        </span>
                        <Link
                          to={`/blog/${post.slug}`}
                          className="inline-flex items-center gap-1 font-semibold text-accent-light hover:text-accent transition-colors"
                        >
                          Read Article
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-between text-xs text-muted">
                  <span className="tabular-nums">
                    Page {page} of {totalPages} · {total} articles
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-line bg-surface text-ink disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-line bg-surface text-ink disabled:opacity-40 cursor-pointer"
                    >
                      Next
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </SectionReveal>
      </div>
    </section>
  );
}
