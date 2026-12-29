'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Check, Copy, Github, Star } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { loadPublicStats } from '@/lib/public-stats';
import { HomeRuntimeReplay } from '@/components/replay/HomeRuntimeReplay';

const INSTALL_CMD = 'npm install @framers/agentos';

/**
 * Block 1 of the AgentOS homepage (`DECISIONS.md` Section 6, `COPY_AND_BLOG_AUDIT.md` Part 1 #1).
 *
 * Paracosm grammar: one crisp heading, a two-sentence lead, one filled primary key,
 * Star on GitHub with live star count, copyable install command with transparent unit cost
 * directly below it, full-column deterministic 4-turn runtime replay, and a single-line
 * trust ledger. Zero canvas animations or decorative spheres.
 */
export function HeroSection() {
  const t = useTranslations('hero');
  const locale = useLocale();
  const { copied, copy: copyToClipboard } = useCopyToClipboard();
  const [githubStars, setGithubStars] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadPublicStats().then((blob) => {
      if (cancelled || !blob) return;
      const repo = blob.repos?.['framerslab/agentos'];
      if (repo && typeof repo.stars === 'number') {
        setGithubStars(repo.stars);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const copyCommand = useCallback(() => {
    copyToClipboard(INSTALL_CMD);
  }, [copyToClipboard]);

  const prefix = locale === 'en' ? '' : `/${locale}`;

  return (
    <section
      className="bg-[var(--color-background-primary)] pt-5 pb-12 sm:pt-7 sm:pb-16"
      itemScope
      itemType="https://schema.org/SoftwareApplication"
    >
      <meta itemProp="name" content="AgentOS" />
      <meta itemProp="applicationCategory" content="DeveloperApplication" />
      <meta itemProp="operatingSystem" content="Any" />

      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        {/* Heading: compact so the working session stage gets >= 62% of the 1440x900 desktop viewport */}
        <h1
          className="m-0 max-w-4xl text-[30px] sm:text-[38px] lg:text-[42px] font-semibold leading-[1.12] tracking-[-0.02em] text-[var(--color-text-primary)]"
          itemProp="headline"
        >
          {t('title')}
        </h1>

        {/* Two-sentence lead: 18px body floor, >= 12:1 contrast */}
        <p
          className="m-0 mt-2.5 max-w-4xl text-[18px] font-normal leading-[1.5] text-[var(--color-text-secondary)]"
          itemProp="abstract"
        >
          {t('subtitle')}
        </p>

        {/* Clean non-overlapping action bar (`flex-wrap`, zero collision on desktop, zero clipping at 390px) */}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <a
            href="https://docs.agentos.sh/getting-started"
            className="btn-primary min-h-[44px]"
          >
            <span>{t('getStarted')}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>

          <a
            href="https://github.com/framerslab/agentos"
            target="_blank"
            rel="noopener noreferrer"
            itemProp="codeRepository"
            className="btn-secondary min-h-[44px]"
          >
            <Github className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('ctaSecondary')}</span>
            {githubStars !== null && (
              <span className="inline-flex items-center gap-1 border-l border-[var(--color-border-primary)] pl-2 font-mono text-[14px] font-semibold text-[var(--color-text-primary)] tabular-nums">
                <Star className="h-3.5 w-3.5 text-[var(--color-accent-primary)]" aria-hidden="true" />
                <span>{githubStars.toLocaleString()}</span>
              </span>
            )}
          </a>

          <div className="inline-flex max-w-full min-h-[44px] items-center justify-between gap-2.5 rounded-[6px] border border-[var(--ao-edge)] bg-[var(--color-background-secondary)] px-3 py-1.5">
            <code className="font-mono text-[14px] sm:text-[15px] text-[var(--color-text-primary)] whitespace-nowrap">
              <span className="mr-1.5 text-[var(--ao-glyph)]" aria-hidden="true">
                $
              </span>
              {INSTALL_CMD}
            </code>
            <button
              type="button"
              onClick={copyCommand}
              aria-label={copied ? t('copiedToClipboard') : `${t('copyAria')}: ${INSTALL_CMD}`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-[4px] border border-[var(--color-border-primary)] bg-[var(--color-background-tertiary)] px-2.5 py-1 text-[14px] font-semibold text-[var(--color-text-primary)] transition-colors duration-[120ms] hover:border-[var(--color-accent-primary)]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--ao-good)]" aria-hidden="true" />
                  <span>{t('copiedShort')}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[var(--ao-glyph)]" aria-hidden="true" />
                  <span>{t('copyShort')}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Compact unit-cost + standalone premise-guard link on one sub-line underneath */}
        <p className="m-0 mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[15px] leading-[1.45] text-[var(--color-text-secondary)] tabular-nums">
          <span>{t('costLine')}</span>
          <span aria-hidden="true">·</span>
          <a
            href={`${prefix}/anti-gaslighting/#quickstart`}
            className="font-medium text-[var(--color-text-link)] hover:underline underline-offset-4"
          >
            {t('standaloneLinkUnderKeys')} →
          </a>
        </p>

        {/* Full-column deterministic 4-turn runtime replay */}
        <HomeRuntimeReplay />

        {/* Single-line trust facts under the replay (`COPY_AND_BLOG_AUDIT.md` Part 1 #1) */}
        <p className="m-0 mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[15px] leading-[1.45] text-[var(--color-text-secondary)]">
          <a
            href="https://github.com/framerslab/agentos/blob/master/LICENSE"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--color-text-primary)] hover:underline underline-offset-4"
          >
            Apache-2.0
          </a>
          <span aria-hidden="true">·</span>
          <span>{t('trustNode')}</span>
          <span aria-hidden="true">·</span>
          <a
            href="https://github.com/framerslab/agentos-bench"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--color-text-link)] hover:underline underline-offset-4"
          >
            {t('trustBenchmarks')}
          </a>
        </p>
      </div>
    </section>
  );
}
