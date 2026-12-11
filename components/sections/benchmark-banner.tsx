'use client';

import { useEffect, useState } from 'react';
import { useLocale } from 'next-intl';
import { X } from 'lucide-react';

/**
 * Top-of-page featured case study announcement banner.
 * Highlights Paracosm AI digital twin playtesting with theme-aware contrast
 * across light and dark modes and compact single-line controls.
 */
const STORAGE_KEY = 'agentos-banner-2026-12-paracosm-playtesting';
const BLOG_SLUG = 'paracosm-playtesting-ai-digital-twins';

export function BenchmarkBanner() {
  const locale = useLocale();
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (window.localStorage.getItem(STORAGE_KEY) === 'dismissed') {
        setHidden(true);
      }
    } catch {
      // localStorage unavailable
    }
  }, []);

  if (hidden) return null;

  return (
    <aside
      role="region"
      aria-label="Featured Paracosm case study"
      className="relative w-full bg-indigo-50/90 text-slate-900 dark:bg-[#090d1a] dark:text-white"
      style={{
        borderBottom: '1.5px solid transparent',
        borderImage:
          'linear-gradient(90deg, var(--color-accent-primary), var(--color-accent-secondary), var(--color-accent-tertiary)) 1',
      }}
    >
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-2 px-4 py-1.5 sm:flex-row sm:gap-3.5">
        <span className="text-center text-[13px] font-medium leading-snug sm:text-left">
          <strong className="font-semibold">AI playtesting with Paracosm:</strong> Five HEXACO digital twins simulated a first week in{' '}
          <a
            href="https://wilds.ai/@wildsai/drug-wars-1984"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline decoration-1 underline-offset-2 text-[var(--color-text-link)] hover:opacity-85"
          >
            Drug Wars: 1984
          </a>{' '}
          for $7.57.
        </span>
        <div className="inline-flex shrink-0 items-stretch overflow-hidden rounded-md border border-slate-300/90 bg-white/90 dark:border-white/20 dark:bg-white/[0.08]">
          <a
            href={locale === 'en' ? `/blog/${BLOG_SLUG}/` : `/${locale}/blog/${BLOG_SLUG}/`}
            className="inline-flex min-h-[30px] items-center whitespace-nowrap px-3 py-1 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-200/70 dark:text-white dark:hover:bg-white/15"
          >
            Read the case study →
          </a>
          <button
            type="button"
            aria-label="Dismiss announcement banner"
            onClick={() => {
              try {
                window.localStorage.setItem(STORAGE_KEY, 'dismissed');
              } catch {
                // ignore
              }
              setHidden(true);
            }}
            className="inline-flex min-h-[30px] min-w-[30px] items-center justify-center border-l border-slate-300/90 text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 dark:border-white/20 dark:text-white/75 dark:hover:bg-white/15 dark:hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
