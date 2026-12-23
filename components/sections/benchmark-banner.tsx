'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ShieldCheck, X } from 'lucide-react';

/**
 * Top-of-page release & evaluations announcement banner.
 * All visible strings and accessibility labels read from the localized `benchmarks`
 * catalog across all 8 supported locales.
 */
const STORAGE_KEY = 'agentos-banner-2026-12-anti-gaslighting-evals';

export function BenchmarkBanner() {
  const locale = useLocale();
  const t = useTranslations('benchmarks');
  const prefix = locale === 'en' ? '' : `/${locale}`;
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
      aria-label={t('bannerAriaRegion')}
      className="relative w-full bg-indigo-50/90 text-slate-900 dark:bg-[#090d1a] dark:text-white"
      style={{
        borderBottom: '1.5px solid transparent',
        borderImage:
          'linear-gradient(90deg, var(--color-accent-primary), var(--color-accent-secondary), var(--color-accent-tertiary)) 1',
      }}
    >
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-2 px-4 py-1.5 sm:flex-row sm:gap-3.5">
        <span className="inline-flex flex-wrap items-center justify-center gap-1.5 text-center text-[13px] font-medium leading-snug sm:justify-start sm:text-left">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <strong className="font-semibold">{t('bannerLeadStrong')}</strong>
          <span>{t('bannerLeadBody')}</span>
        </span>
        <div className="inline-flex shrink-0 items-stretch overflow-hidden rounded-md border border-slate-300/90 bg-white/90 dark:border-white/20 dark:bg-white/[0.08]">
          <a
            href={`${prefix}/anti-gaslighting/`}
            className="inline-flex min-h-[30px] items-center whitespace-nowrap px-3 py-1 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-200/70 dark:text-white dark:hover:bg-white/15"
          >
            {t('bannerCtaWhatIsIt')}
          </a>
          <a
            href={`${prefix}/blog/active-false-premise-contradiction-guardrail-agentos/`}
            className="inline-flex min-h-[30px] items-center whitespace-nowrap border-l border-slate-300/90 px-3 py-1 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-200/70 dark:border-white/20 dark:text-white dark:hover:bg-white/15"
          >
            {t('bannerCtaGuardrail')}
          </a>
          <a
            href={`${prefix}/evals/`}
            className="inline-flex min-h-[30px] items-center whitespace-nowrap border-l border-slate-300/90 px-3 py-1 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-200/70 dark:border-white/20 dark:text-white dark:hover:bg-white/15"
          >
            {t('bannerCtaEvals')}
          </a>
          <button
            type="button"
            aria-label={t('bannerDismissAria')}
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
