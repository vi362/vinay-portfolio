import { ArrowUpRight, GitFork, Github, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { publicApi } from '../../api/portfolioApi';
import type { GithubActivityResponse } from '../../types/portfolio';
import { formatShortDate, safeExternalHref } from '../../utils/url';
import { SectionReveal } from '../common/MotionPrimitives';

export function GithubActivitySection({ githubUrl }: { githubUrl: string }) {
  const [data, setData] = useState<GithubActivityResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    publicApi
      .getGithubActivity()
      .then((res) => {
        if (mounted) setData(res);
      })
      .catch(() => {
        if (mounted) {
          setData({
            available: false,
            source: 'fallback',
            message: 'Unable to reach GitHub right now. Open the profile directly to browse repositories.',
            profile: null,
            repos: [],
            fetchedAt: new Date().toISOString(),
          });
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <section id="github" className="border-t border-line">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8 py-16 lg:py-24">
        <SectionReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
                GitHub Developer Activity
              </h2>
              <p className="mt-2 text-sm text-muted max-w-xl">
                Public profile and repositories retrieved directly from the GitHub REST API. No statistics are fabricated.
              </p>
            </div>
            <a
              href={safeExternalHref(githubUrl || 'https://github.com/vi362')}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-line bg-surface text-xs font-semibold text-ink hover:bg-surface-subtle transition-colors whitespace-nowrap shrink-0"
            >
              <Github className="w-4 h-4" aria-hidden="true" />
              Visit GitHub Profile
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>

          {loading ? (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-36 rounded-xl border border-line bg-surface animate-pulse" />
              ))}
            </div>
          ) : data?.available && data.profile ? (
            <>
              <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-4 pb-8 border-b border-line">
                <div>
                  <p className="text-xs text-muted">Account</p>
                  <p className="mt-1 font-mono text-sm font-semibold text-ink">@{data.profile.login}</p>
                </div>
                <div>
                  <p className="text-xs text-muted">Public Repositories</p>
                  <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                    {data.profile.public_repos}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted">Followers</p>
                  <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                    {data.profile.followers}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted">Following</p>
                  <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                    {data.profile.following}
                  </p>
                </div>
              </div>

              {data.repos.length > 0 ? (
                <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {data.repos.map((repo) => (
                    <a
                      key={repo.id}
                      href={safeExternalHref(repo.html_url)}
                      target="_blank"
                      rel="noreferrer"
                      className="p-5 rounded-xl border border-line bg-surface hover:bg-surface-elevated transition-colors flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display text-sm font-bold text-ink break-words">
                            {repo.name}
                          </h3>
                          <ArrowUpRight className="w-3.5 h-3.5 text-muted shrink-0 mt-0.5" aria-hidden="true" />
                        </div>
                        <p className="mt-2 text-xs text-muted leading-relaxed line-clamp-3">
                          {repo.description || 'No description provided on GitHub.'}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-3 text-xs text-muted font-mono tabular-nums pt-3 border-t border-line">
                        <span>{repo.language || 'Code'}</span>
                        <span className="inline-flex items-center gap-3">
                          <span className="inline-flex items-center gap-1">
                            <Star className="w-3 h-3" aria-hidden="true" />
                            {repo.stargazers_count}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <GitFork className="w-3 h-3" aria-hidden="true" />
                            {repo.forks_count}
                          </span>
                        </span>
                      </div>
                    </a>
                  ))}
                </div>
              ) : (
                <div className="mt-8 p-8 rounded-xl border border-line bg-surface text-sm text-muted">
                  Connected to GitHub (@{data.profile.login}). No non-fork public repositories were returned.
                </div>
              )}

              <p className="mt-5 text-[11px] text-muted">
                Last fetched from api.github.com: {formatShortDate(data.fetchedAt)}
              </p>
            </>
          ) : (
            <div className="mt-8 p-8 rounded-xl border border-line bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="flex items-start gap-3">
                <Github className="w-5 h-5 text-muted shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-sm font-semibold text-ink">
                    Live GitHub data unavailable right now
                  </h3>
                  <p className="mt-1 text-xs text-muted max-w-xl">
                    {data?.message || 'GitHub API access is currently unavailable from this environment. View repositories directly on GitHub.'}
                  </p>
                </div>
              </div>
              <a
                href={safeExternalHref(githubUrl || 'https://github.com/vi362')}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:text-accent-hover whitespace-nowrap shrink-0"
              >
                github.com/vi362
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          )}
        </SectionReveal>
      </div>
    </section>
  );
}
