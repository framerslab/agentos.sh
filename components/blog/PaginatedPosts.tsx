'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import type { Route } from 'next';
import { Calendar, Clock, ArrowRight, Tag, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatUtcDate } from '@/lib/format-date';

export type PaginatedPost = {
  slug: string;
  title: string;
  excerpt?: string;
  date: string;
  category?: string;
  readingMinutes?: number;
};

const DEFAULT_PAGE_SIZE = 10;

const categoryColors: Record<string, string> = {
  Engineering: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/25',
  Announcements: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  Comparison: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/25',
  Tutorial: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/25',
  'Case Study': 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/25',
};

interface PaginatedPostsProps {
  posts: PaginatedPost[];
  locale: string;
  pageSize?: number;
}

export function PaginatedPosts({ posts, locale, pageSize = DEFAULT_PAGE_SIZE }: PaginatedPostsProps) {
  const [page, setPage] = useState(1);
  const [jumpInput, setJumpInput] = useState('1');
  const totalPages = Math.max(1, Math.ceil(posts.length / pageSize));

  useEffect(() => {
    const readHash = () => {
      const m = window.location.hash.match(/page=(\d+)/);
      if (m) {
        const n = Math.min(Math.max(1, Number(m[1])), totalPages);
        setPage(n);
        setJumpInput(String(n));
      } else {
        setPage(1);
        setJumpInput('1');
      }
    };
    readHash();
    window.addEventListener('hashchange', readHash);
    window.addEventListener('popstate', readHash);
    return () => {
      window.removeEventListener('hashchange', readHash);
      window.removeEventListener('popstate', readHash);
    };
  }, [totalPages]);

  const visiblePosts = useMemo(() => {
    const start = (page - 1) * pageSize;
    return posts.slice(start, start + pageSize);
  }, [posts, page, pageSize]);

  const goTo = (nextPage: number) => {
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    setJumpInput(String(clamped));
    if (clamped === page) return;
    setPage(clamped);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.hash = clamped === 1 ? '' : `page=${clamped}`;
      window.history.pushState({}, '', url.toString());
      const list = document.getElementById('blog-list-top');
      if (list) {
        list.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const pageNumbers = useMemo(() => buildPageNumbers(page, totalPages), [page, totalPages]);

  return (
    <>
      <div id="blog-list-top" className="grid grid-cols-1 gap-6 md:grid-cols-2 scroll-mt-24">
        {visiblePosts.map((post) => {
          const href = `/${locale}/blog/${post.slug}`;
          const colorClass =
            categoryColors[post.category || ''] ||
            'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/25';
          return (
            <article key={post.slug} className="group">
              <Link
                href={href as Route}
                className="flex h-full flex-col rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-background-card)] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--color-accent-primary)] hover:shadow-lg sm:p-7"
              >
                <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
                  {post.category && (
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm font-semibold ${colorClass}`}
                    >
                      <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                      {post.category}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 text-[var(--color-text-muted)] tabular-nums">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    {formatUtcDate(post.date, 'long')}
                  </span>
                  {post.readingMinutes && (
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--color-text-secondary)] tabular-nums">
                      <Clock className="h-3.5 w-3.5 text-[var(--color-text-link)]" aria-hidden="true" />
                      {post.readingMinutes} min read
                    </span>
                  )}
                </div>
                <h3 className="mb-2 text-xl font-bold leading-snug text-[var(--color-text-primary)] transition-colors group-hover:text-[var(--color-text-link)] sm:text-2xl">
                  {post.title}
                </h3>
                {post.excerpt && (
                  <p className="mb-4 text-base leading-relaxed text-[var(--color-text-secondary)]">
                    {post.excerpt}
                  </p>
                )}
                <span className="mt-auto inline-flex items-center gap-1.5 pt-2 text-sm font-semibold text-[var(--color-text-link)] transition-all group-hover:gap-2.5">
                  Read article
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
            </article>
          );
        })}
      </div>

      {totalPages > 1 && (
        <nav
          aria-label="Blog pagination"
          className="mt-10 flex flex-wrap items-center justify-center gap-2"
        >
          <button
            type="button"
            onClick={() => goTo(page - 1)}
            disabled={page === 1}
            aria-label="Previous page"
            className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[var(--color-border-subtle)] px-3.5 text-sm font-semibold text-[var(--color-text-secondary)] transition-all hover:border-[var(--color-accent-primary)] hover:text-[var(--color-text-link)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Previous</span>
          </button>
          {pageNumbers.map((n, i) =>
            n === '…' ? (
              <span
                key={`ellipsis-${i}`}
                aria-hidden="true"
                className="inline-flex h-11 min-w-[2rem] items-center justify-center text-sm text-[var(--color-text-muted)]"
              >
                …
              </span>
            ) : (
              <button
                key={n}
                type="button"
                onClick={() => goTo(n as number)}
                aria-label={`Go to page ${n}`}
                aria-current={n === page ? 'page' : undefined}
                className={`inline-flex h-11 min-w-[2.75rem] items-center justify-center rounded-lg px-3 text-sm font-semibold transition-all ${
                  n === page
                    ? 'border border-[var(--color-accent-primary)] bg-violet-500/15 text-[var(--color-text-link)]'
                    : 'border border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent-primary)] hover:text-[var(--color-text-link)]'
                }`}
              >
                {n}
              </button>
            ),
          )}
          <button
            type="button"
            onClick={() => goTo(page + 1)}
            disabled={page === totalPages}
            aria-label="Next page"
            className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[var(--color-border-subtle)] px-3.5 text-sm font-semibold text-[var(--color-text-secondary)] transition-all hover:border-[var(--color-accent-primary)] hover:text-[var(--color-text-link)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = Number.parseInt(jumpInput, 10);
              if (Number.isFinite(parsed)) goTo(parsed);
            }}
            className="ml-2 inline-flex items-center gap-2 text-sm text-[var(--color-text-secondary)]"
          >
            <label htmlFor="blog-jump-page" className="sr-only">
              Jump to page
            </label>
            <input
              id="blog-jump-page"
              type="number"
              min={1}
              max={totalPages}
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value)}
              className="h-11 w-16 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-background-secondary)] px-2 text-center text-sm font-semibold text-[var(--color-text-primary)] tabular-nums"
            />
            <span className="tabular-nums text-[var(--color-text-muted)]">of {totalPages}</span>
          </form>
        </nav>
      )}
    </>
  );
}

function buildPageNumbers(current: number, total: number): Array<number | '…'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const result: Array<number | '…'> = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  if (left > 2) result.push('…');
  for (let n = left; n <= right; n++) result.push(n);
  if (right < total - 1) result.push('…');
  result.push(total);
  return result;
}
